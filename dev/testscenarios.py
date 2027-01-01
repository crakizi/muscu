# Scénarios de bout en bout sur un jeu de données réaliste (dev/demo_seed.js, injecté seulement ici).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testscenarios.py  (serveur local lancé sur le port 8773)
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8773")); SH = f"{D}/shots/scenarios/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": [], "bad": []}; SECTION = [""]
def check(name, cond, info=""):
  (RES["ok"] if cond else RES["bad"]).append(f"[{SECTION[0]}] {name}")
  print(("OK   " if cond else "FAIL ") + f"[{SECTION[0]}] {name}" + (f"  ({info})" if info != "" else ""))
async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT)], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}); errs = []; cons = []
      pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
      pg.on("console", lambda m: cons.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
      J = lambda expr: pg.evaluate(f"JSON.stringify({expr})")
      async def ev(expr): return json.loads(await J(expr))
      async def tab(v):  # barre du bloc 2 (01/12) : Coach et Profil en haut de l'Accueil ; Journal et Cuisine dans Nutrition
        if v in ("progress", "amis", "profile"):  # rangement du 31/12 : le profil s'ouvre par la photo, en haut à droite
          await pg.click("nav button[data-v=home]"); await pg.wait_for_timeout(200); await pg.click("#app [data-act=raProfil]"); await pg.wait_for_timeout(250)
          if v == "profile": return
          await pg.click(".ppall" if v == "progress" else f"#app [data-v={v}]")  # 31/12 : Mes progrès s'ouvre par le bouton « Tous mes progrès » du profil
        elif v in ("today", "fridge"): await pg.click("nav button[data-v=nutrition]"); await pg.wait_for_timeout(200); await pg.click(f".nseg [data-v={v}]")
        elif await pg.locator(f"nav button[data-v={v}]").count() == 0: await pg.click("nav button[data-v=home]"); await pg.wait_for_timeout(250); await pg.click(f".dsh-ib[data-v={v}]")
        else: await pg.click(f"nav button[data-v={v}]")
        await pg.wait_for_timeout(350)
      async def shot(n, full=False): await pg.screenshot(path=SH + n, full_page=full)
      async def toast(): return " ".join(await pg.locator(".toast").all_inner_texts())
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.wait_for_timeout(500)
      await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)
      await pg.add_script_tag(path=f"{D}/demo_seed.js")
      n = await pg.evaluate("demoSeed()"); DEMO = await ev("DEMO")
      await pg.reload(); await pg.wait_for_timeout(700)  # les données doivent survivre au rechargement
      check("l'app s'ouvre sur l'Accueil « Aujourd'hui » (semaine, carte calories, séance, Ta semaine)", await pg.locator(".hweek").count() == 1 and await pg.locator(".hcal").count() == 1 and await pg.locator(".hsea").count() == 1 and await pg.locator(".hwk-c").count() == 3)
      await tab("today")
      await pg.add_script_tag(path=f"{D}/demo_seed.js")  # pour DEMO.foods (sans réinjecter)
      t = await pg.evaluate("todayKey()")
      SECTION[0] = "Données"
      check("jeu de données chargé après rechargement", await pg.evaluate("Store.ids('d-').length") == 29 and await pg.evaluate("Store.ids('w-').length") == len(DEMO["gymDays"]), f"{n} docs, {len(DEMO['gymDays'])} séances")
      check("seed absent du build", "demoSeed" not in open(f"{D}/index.local.html").read())

      # ===================== NUTRITION =====================
      SECTION[0] = "Nutrition"
      gym, foot = DEMO["gymDays"][-1], DEMO["footDays"][-1]
      sunday = await pg.evaluate("[1,2,3,4,5,6,7].map(i=>addDays(todayKey(),-i)).find(k=>parseKey(k).getDay()===0)")
      ti = await ev(f"[dayTypeInfo('{gym}'), dayTypeInfo('{foot}'), dayTypeInfo('{sunday}'), dayTypeInfo('{DEMO['skipped'][0]}')]")
      check("jour de séance → muscu (fait)", ti[0] == {"type": "muscu", "src": "fait"}, ti[0])
      check("jour de foot → sport (fait)", ti[1] == {"type": "sport", "src": "fait"}, ti[1])
      check("dimanche sans rien → repos (prévu)", ti[2] == {"type": "repos", "src": "prévu"}, ti[2])
      check("jeudi sauté (passé, muscu prévu, rien fait) → repos, séance ratée (règle C, 04/12)", ti[3] == {"type": "repos", "src": "raté"}, ti[3])
      # règle C (04/12) : un jour raté prend l'objectif repos sans redonner ses calories → compté ici comme le jour muscu prévu
      # (objectif repos × (1 + écart) / (1 − écart) : marche même si la semaine n'a encore aucun jour muscu)
      wk = await ev("(()=>{const ws=weekKey(parseKey(todayKey())), ks=[0,1,2,3,4,5,6].map(i=>addDays(ws,i)), C=nutCfg(), e=C.on&&C.pct?Math.max(0,Math.min(30,C.pct))/100:0;let s=0;ks.forEach(k=>{const v=dayTargets(k).kcal;s+=dayTypeInfo(k).src==='raté'?v*(1+e)/(1-e):v;});return [s/7, targets().kcal]})()")
      check("moyenne hebdo des objectifs = objectif (jours ratés comptés comme prévus)", wk[0] is not None and abs(wk[0] - wk[1]) <= 2, f"{wk[0]} vs {wk[1]}")
      T = await ev("[dayTargets(todayKey()), dayTotals(todayKey()).kcal, targets()]")
      check("protéines identiques chaque jour", T[0]["p"] == T[2]["p"])
      check("objectif adaptatif actif (28 j de données)", T[2]["adaptive"]["ok"], T[2]["source"])
      check("3 anneaux P/G/L", await pg.locator(".mrings .mring").count() == 3)
      ring = await pg.inner_text(".ring .in"); left = round(T[0]["kcal"] - T[1])
      check("anneau kcal = objectif du jour − mangé", str(left) in ring.replace(" ", "").replace(" ", ""), f"{ring.strip()[:30]} / attendu {left}")
      check("pastille type de jour", await pg.locator(".dtpill").count() == 1)
      # lot 2 : écran épuré + bilan de la semaine en 3 lignes
      # le sélecteur « Journal | Cuisine » (bloc 2, 01/12) compte comme la navigation : il remplace les boutons Cuisine et Scanner de la barre
      # La carte du matin « Hier : +N kcal » (lisser un écart, classe .ecoffer) ne compte pas : elle est passagère (une seule fois par
      # écart, elle se ferme dès qu'on répond) ; décision de la Coordination du 19/12. Les données d'exemple ont hier à +525 kcal.
      vis = await ev("[...document.querySelectorAll('#app button, #app summary')].filter(b=>b.checkVisibility()&&b.getBoundingClientRect().width>0&&!b.closest('.nseg')&&!b.closest('.tpi-row')&&!b.closest('.ecoffer')).length")
      # 31/12 (rangement lot A) : cloche, roue et photo en haut à droite comptent comme la navigation (elles remplacent l'onglet Profil)
      # 25/12 : checkVisibility() ne compte plus les boutons cachés dans un pli fermé (3 dans « ⋯ ») ; limite baissée d'autant, 20 → 17
      check("Aujourd'hui : 17 contrôles visibles au plus", vis <= 17, vis)
      check("Aujourd'hui : tuiles raccourcis et salutation retirées", await pg.locator("#app .qa, #app .hello").count() == 0)
      await pg.evaluate("Store.set('checkinSeen',{}); render()")
      wl = await ev("[...document.querySelectorAll('.wkrev-l > div')].map(x=>x.innerText)")
      check("bilan semaine : 3 lignes (poids tendance, apport, objectif)", len(wl) == 3 and "tendance" in wl[0] and "kcal" in wl[1] and "Objectif" in wl[2], wl)
      check("bilan semaine : chaque ligne tient sur une ligne", await ev("[...document.querySelectorAll('.wkrev-l > div')].every(x=>x.getBoundingClientRect().height<26)"))
      await pg.click(".wkrev button[data-act=checkinSeen]"); await pg.wait_for_timeout(150)
      check("bilan semaine : ✕ le masque", await pg.locator(".wkrev").count() == 0)
      await pg.evaluate("window.scrollTo(0, document.querySelector('.dstrip').getBoundingClientRect().top + scrollY - 60)"); await shot("01_journal_aujourdhui.png")
      # poids tendance
      W = await ev("weightTrendAt()"); check("poids tendance ≠ pesée brute", W["raw"] == 79.4 and W["trend"] != 79.4 and 79 < W["trend"] < 81, W)
      # objectif par repas
      await pg.click(".nmore summary"); await pg.click("button[data-act=byMeal][data-v='1']"); await pg.wait_for_timeout(200)
      sh = await ev("mealShares(todayKey())"); check("objectif par repas : petit-déj déjà fait exclu", "Petit-déj" not in sh and "Déjeuner" in sh, list(sh))
      check("indications sous les repas vides", await pg.locator(".mhint").count() >= 2)
      # portion auto
      await pg.evaluate("S.add.meal='Collation'; openSheet(addSheet); S.add.sel={name:'Skyr nature',per100:DEMO.foods.skyr[1]}; S.add.g=100; renderSheet()")
      await pg.fill("#pgV", "25"); await pg.click("button[data-act=pgGo][data-m=p]"); await pg.wait_for_timeout(150)
      check("portion auto : 25 g de protéines → 250 g de skyr", await pg.evaluate("S.add.g") == 250)
      # ajout rapide
      await pg.evaluate("closeSheet(); resetAdd(''); S.add.tab='quick'; openSheet(addSheet)")
      await pg.fill("#qaN", "Bocadillo"); await pg.fill("#qaP", "30"); await pg.fill("#qaC", "60"); await pg.fill("#qaF", "20")
      await (await pg.query_selector(".sheet")).screenshot(path=SH + "02_ajout_rapide.png")
      await pg.click("button[data-act=qaSave]"); await pg.wait_for_timeout(200)
      e = await ev("day(todayKey()).entries.find(e=>e.name==='Bocadillo')"); check("ajout rapide 4/4/9 = 540 kcal", e and round(e["n"]["kcal"]) == 540)
      # copier hier
      await pg.evaluate("S.day = addDays(todayKey(), -1); render()"); await pg.wait_for_timeout(100)
      y0 = await J("day(addDays(todayKey(),-1)).entries")  # la veille avant la ligne de bœuf ajoutée pour le test
      await pg.evaluate("updDay(d => d.entries.push(Object.assign(makeEntry({name: DEMO.foods.boeuf[0], per100: DEMO.foods.boeuf[1]}, 150, 'Déjeuner'), {id: 'tCopyBeef'}))); render()")
      ny = await pg.evaluate("day(addDays(todayKey(),-1)).entries.length"); n0 = await pg.evaluate("day(todayKey()).entries.length")
      await pg.evaluate("S.day = todayKey(); render()"); await pg.wait_for_timeout(100)
      fz0 = await pg.evaluate("JSON.stringify(Store.get('fridge'))"); bf0 = await pg.evaluate("pantryList().find(i=>i.name==='bœuf haché 5%').qty")
      await pg.click(".nmore summary"); await pg.click("button[data-act=copyYesterday] >> nth=0"); await pg.wait_for_timeout(250)
      n1 = await pg.evaluate("day(todayKey()).entries.length"); check("« Copier hier » ajoute tout hier", ny > 0 and n1 == n0 + ny, f"{n0}+{ny}→{n1}")
      bf1 = await pg.evaluate("pantryList().find(i=>i.name==='bœuf haché 5%').qty"); gy = await pg.evaluate("day(addDays(todayKey(),-1)).entries.filter(e=>e.name.startsWith('Bœuf')).reduce((t,e)=>t+e.g,0)")
      check("« Copier hier » retire du frigo (bœuf d'hier)", gy >= 150 and bf1 == bf0 - gy, f"{bf0}-{gy}→{bf1}")
      await pg.evaluate(f"Store.set('fridge', {fz0})")  # frigo remis comme avant : la suite du scénario garde ses chiffres
      ids = await ev("day(todayKey()).entries.map(e=>e.id)"); check("copies avec des id neufs", len(set(ids)) == len(ids))
      await pg.evaluate("updDay(d=>d.entries=d.entries.slice(0," + str(n0) + ")); render()")
      await pg.evaluate("S.day = addDays(todayKey(), -1); updDay(d => d.entries = d.entries.filter(e => e.id !== 'tCopyBeef')); S.day = todayKey(); render()")
      ny1 = await pg.evaluate("day(addDays(todayKey(),-1)).entries.length"); check("veille remise comme avant", ny1 == ny - 1 and await J("day(addDays(todayKey(),-1)).entries") == y0, f"{ny}→{ny1}")
      # journée oubliée
      fk = DEMO["forgotten"][0]
      await pg.evaluate(f"S.day='{fk}'; render()"); await pg.wait_for_timeout(150)
      check("journée oubliée : bouton d'estimation", await pg.locator("button[data-act=estimOpen]").count() == 1)
      check("journée oubliée : « même chose qu'hier » proposé", await pg.locator("#app button[data-act=copyYesterday]").count() >= 1)
      await pg.click("button[data-act=estimOpen]"); await pg.wait_for_timeout(150); await pg.fill("#estK", "2400"); await pg.fill("#estN", "resto")
      await (await pg.query_selector(".sheet")).screenshot(path=SH + "03_journee_oubliee.png")
      await pg.click("button[data-act=estimSave]"); await pg.wait_for_timeout(200)
      es = await ev(f"[dayTotals('{fk}').kcal, day('{fk}').entries[0].src]"); check("estimation enregistrée (2400 kcal)", round(es[0]) == 2400 and es[1] == "estim", es)
      inc = DEMO["incomplete"][0]; check("jour mal noté ignoré par le calcul adaptatif", await pg.evaluate(f"day('{inc}').incomplete") is True)
      await pg.evaluate("S.day = todayKey(); render()")

      # ===================== CUISINE =====================
      SECTION[0] = "Cuisine"
      await tab("fridge"); txt = await pg.inner_text("#app")
      check("frigo : 21 articles", await pg.evaluate("fridgeItems().length") == 21)
      soon = await ev("pantryList().filter(i=>i.daysLeft!=null&&i.daysLeft<=3).map(i=>i.name)")
      check("3 articles à finir vite", sorted(soon) == sorted(["blanc de poulet", "yaourt grec", "épinards frais"]), soon)
      st = await pg.inner_text(".czsoon") if await pg.locator(".czsoon").count() else ""
      check("bloc « À finir vite » avec les 3", "À finir vite" in txt and all(x in st.lower() for x in ["blanc de poulet", "yaourt grec", "épinards frais"]) and "aujourd'hui" in st, st[:80])
      await shot("04_frigo.png")
      # ajouter un article par l'interface
      await pg.click("button[data-act=fridgeAddOpen]"); await pg.fill("input[data-input=fq]", "courgettes"); await pg.click("[data-act=fridgePick][data-i='-1']"); await pg.wait_for_timeout(100)
      await pg.click("[data-act=fgNewQ][data-v=autre]"); await pg.fill("#fqQ", "3"); await pg.focus("#fqU"); await pg.select_option("#fqU", "pc"); await pg.wait_for_timeout(100); await pg.fill("#fqP", "200"); await pg.click("[data-act=fgNewD][data-v=date]"); await pg.fill("#fqE", await pg.evaluate("addDays(todayKey(),2)"))
      await pg.click("button[data-act=fridgeQtyGo]"); await pg.wait_for_timeout(250)
      c = await ev("pantryList().find(i=>i.name==='courgettes')"); check("ajout au frigo (3 courgettes, péremption J+2)", c and c["qty"] == 3 and c["unit"] == "pc" and c["daysLeft"] == 2, c)
      check("nouvel article → « À finir vite »", "courgettes" in (await pg.inner_text(".czsoon")).lower())
      # retirer un article
      fid = await pg.evaluate("pantryList().find(i=>i.name==='emmental râpé').id")
      await pg.click(f"[data-act=fridgeEdit][data-v='{fid}'] >> nth=0"); await pg.wait_for_timeout(150); await pg.click("[data-act=fgEdit]"); await pg.click(f"button[data-act=fridgeDel][data-v='{fid}']"); await pg.wait_for_timeout(200)
      check("retrait du frigo", not await pg.evaluate("pantryHas('emmental râpé')") and await pg.evaluate("fridgeItems().length") == 21)
      # avec ce que j'ai
      await tab("explore"); await pg.click("#xres [data-act=kTab][data-v=recettes]"); await pg.wait_for_timeout(300); txt = await pg.inner_text("#app")
      check("recette 3/4 il manque oignon", __import__("re").search(r"3/4 · il manque : \d+ g d'oignon", txt) is not None)
      check("recette 1/4 (lentilles chorizo)", "1/4 · il manque" in txt)
      check("omelette : emmental retiré → 2/3", __import__("re").search(r"2/3 · il manque : \d+ g d'emmental râpé", txt) is not None)
      await shot("05_avec_ce_que_jai.png")
      await pg.click(".rcrow[data-v=rDemo2]"); await pg.click("button[data-act=fiShop]"); await pg.wait_for_timeout(200)
      items = await ev("shopItems().map(s=>[s.name,s.qty,s.unit])"); check("« + courses » n'ajoute que l'oignon", items == [["oignon", 100, "g"]], items)
      # cocher → frigo + budget
      await tab("nutrition"); await pg.click(".nseg [data-v=fridge]"); await pg.click("button[data-act=kTab][data-v=courses]"); await pg.click("button[data-act=czFold][data-v=budget]"); await pg.wait_for_timeout(200); b0 = await pg.inner_text("#app")
      check("budget : oignon prévu 0,16 €", "0,00 € achetés + 0,16 € sur la liste" in b0)
      await pg.check("input[data-act=czShopChk] >> nth=0"); await pg.wait_for_timeout(300)
      check("coché → attend dans « Ranger mes courses », pas encore au frigo", await pg.evaluate("fgToStore().length") == 1 and not await pg.evaluate("pantryHas('oignon')"))
      await pg.click(".fgtorow"); await pg.click("[data-act=fgStoreAll]"); await pg.wait_for_timeout(250); await pg.click("button[data-act=kTab][data-v=courses]"); await pg.wait_for_timeout(200)
      o = await ev("pantryList().find(i=>i.name==='oignon')"); check("coché puis rangé → oignon à la maison (100 g)", o and o["qty"] == 100, o)
      await shot("06_courses.png")
      await pg.wait_for_timeout(100); b1 = await pg.inner_text("#app")
      check("budget recalculé (0,16 € achetés, reste 59,84 €)", "0,16 € achetés + 0,00 € sur la liste" in b1 and "reste 59,84 €" in b1, b1[b1.find("Budget"):b1.find("Budget")+400].replace(chr(10)," | "))
      await shot("07_budget.png")
      # batch
      await pg.click("button[data-act=kTab][data-v=plan]"); await pg.wait_for_timeout(200)
      k0 = await pg.evaluate("dayTotals(todayKey()).kcal")
      await pg.click("button[data-act=czBatchEat][data-v=bDemo1]"); await pg.wait_for_timeout(250)
      bl = await ev("[batchItems().find(b=>b.id==='bDemo1').left, dayTotals(todayKey()).kcal, day(todayKey()).entries.slice(-1)[0].name]")
      check("batch « Mangé » → portions 3→2", bl[0] == 2)
      check("batch « Mangé » → journal +560 kcal", round(bl[1] - k0) == 560 and bl[2] == "Chili con carne", bl)
      await shot("08_batch.png")
      # noter un repas avec un aliment du frigo
      await pg.evaluate("S.tab='today'; render(); resetAdd('Déjeuner'); openSheet(addSheet); S.add.sel={name:'Blanc de poulet (cuit)',per100:DEMO.foods.poulet[1]}; S.add.g=150; renderSheet()")
      await pg.wait_for_timeout(100); await pg.fill("#gIn", "150"); await pg.click("button[data-act=selAdd]"); await pg.wait_for_timeout(250)
      check("aliment noté → frigo baisse (poulet 600→450 g)", await pg.evaluate("pantryList().find(i=>i.name==='blanc de poulet').qty") == 450)
      # recette perso « Manger » → ingrédients retirés
      # placard sans pesée depuis le 25/12 : le riz passe de « Plein » à « Entamé », le frais perd ses grammes
      await pg.evaluate("() => { const d = clone(fridgeDoc()); d.items.find(i=>i.name==='riz basmati').lvl = 'plein'; Store.set('fridge', d); }")
      r0 = await ev("[pantryList().find(i=>i.name==='blanc de poulet').qty, pantryList().find(i=>i.name==='riz basmati').lvl]")
      await pg.evaluate("ACT.recPick({dataset:{v:'rDemo1'}})"); await pg.wait_for_timeout(150)
      if await pg.locator("button[data-act=recAdd]").count():
        await pg.click("button[data-act=recAdd]"); await pg.wait_for_timeout(250)
        r1 = await ev("[(pantryList().find(i=>i.name==='blanc de poulet')||{qty:0}).qty, pantryList().find(i=>i.name==='riz basmati').lvl]")
        check("recette mangée → poulet du frigo baisse, riz entamé", r1[0] < r0[0] and [r0[1], r1[1]] == ["plein", "entame"], [r0, r1])
      else: check("recette mangée (bouton recAdd introuvable)", False)
      await pg.evaluate("closeSheet()")
      # repas du plan « Mangé » : le frigo devrait baisser aussi
      # le lundi, ce repas tombe aujourd'hui, et la recette du même nom vient d'être notée : l'app répond « Déjà noté », sans retirer deux fois (28/12)
      if await pg.evaluate("smNoted(smPlan(), 0, 0)"):
        q = await pg.evaluate("(() => { const n = pantryList().find(i=>i.name==='brocoli').qty; ACT.mpEat({dataset:{d:'0',m:'0'}}); return [n, pantryList().find(i=>i.name==='brocoli').qty]; })()")
        if q[0] != q[1]: check("repas déjà noté : le frigo ne baisse pas deux fois", False, q)
        await pg.evaluate("() => { const p = clone(Store.get('mealplan')); p.days[0].meals[0].name = 'Poulet brocoli du plan'; Store.set('mealplan', p); }")
      fq0 = await pg.evaluate("pantryList().find(i=>i.name==='brocoli').qty")
      await pg.evaluate("ACT.mpEat({dataset:{d:'0',m:'0'}})"); await pg.wait_for_timeout(200)
      check("repas du plan « Mangé » → frigo baisse (brocoli)", await pg.evaluate("pantryList().find(i=>i.name==='brocoli').qty") < fq0)

      # ===================== MUSCU =====================
      SECTION[0] = "Muscu"
      pre = await ev("[dayTypeInfo(todayKey()), dayTargets(todayKey()).kcal]")
      await tab("workout"); await shot("09_seance_accueil.png")
      # onglet Séance pareil que l'iPhone (17/12) : « ⇄ Changer de séance » ouvre les autres séances ; tableau SÉRIE · PRÉCÉDENT · KG · RÉPS · ✓ et pavé
      # Bras peut être la prochaine séance (grande carte) ou dans « Changer de séance », selon le jour (18/12)
      await (pg.click(".svline[data-act=pChg]") if not await pg.locator("button[data-act=startW][data-v=Bras]").count() else pg.wait_for_timeout(0)); await pg.click("button[data-act=startW][data-v=Bras]"); await pg.wait_for_timeout(400)
      w = await ev("liveWorkout()"); check("séance Bras démarrée (6 exos)", w and len(w["ex"]) == 6)
      check("séance commencée, pas finie → déjà jour muscu", await ev("dayTypeInfo(todayKey())") == {"type": "muscu", "src": "fait"})
      k0 = await ev("svRows(0).findIndex(r => r.kind !== 'w')")
      wv = await ev(f"svRows(0)[{k0}].vals.w")
      check("charge pré-remplie (en gris) = dernière charge (10 kg)", wv == 10, wv)
      check("colonne « PRÉCÉDENT » : la dernière fois sur chaque ligne", "PRÉCÉDENT" in await pg.inner_text("#app") and (await pg.inner_text(f".svrw[data-i='0'][data-r='{k0}'] .svprev")).strip() not in ("", "—"))
      async def typ(i, r, f, txt):
        await pg.click(f"[data-act=svCell][data-i='{i}'][data-r='{r}'][data-f={f}]"); await pg.wait_for_timeout(120)
        for c in txt: await pg.click(f".svpad [data-act=svKey][data-v='{c}']")
      await pg.evaluate("updW(w => { w.rirOn = true; })"); await pg.wait_for_timeout(120) # RIR éteint au départ (29/12) : allumé pour cette séance
      await typ(0, k0, "r", "8")
      if await pg.locator(".svpad [data-act=svRir][data-v='2']").count(): await pg.click(".svpad [data-act=svRir][data-v='2']")
      await pg.click(f"[data-act=svOk][data-i='0'][data-r='{k0}']"); await pg.wait_for_timeout(300)
      check("record détecté (10×8)", "Nouveau record" in await toast())
      check("minuteur de repos affiché (durée de base de l'exercice : 2:30 gros, 1:45 petit)", await pg.locator("#restBar").count() == 1 and await pg.evaluate("REST.total === restDefault(liveWorkout().ex[0].id) && [105, 150].includes(REST.total)"))
      s = await ev("liveWorkout().ex[0].sets[0]"); check("série enregistrée avec RIR", s["w"] == 10 and s["r"] == 8 and s["rir"] == 2, s)
      k1 = await ev("svRows(0).findIndex(r => !r.logged)")
      check("reps proposées pour la série 2 (celles de la série d'avant)", await ev(f"svRows(0)[{k1}].vals.r") == 8)
      await typ(0, k1, "r", "7"); await pg.click(f"[data-act=svOk][data-i='0'][data-r='{k1}']"); await pg.wait_for_timeout(250)
      k2 = await ev("svRows(0).findIndex(r => !r.logged)")
      await typ(0, k2, "r", "5"); await pg.click(f"[data-act=svOk][data-i='0'][data-r='{k2}']"); await pg.wait_for_timeout(250)
      # comme l'iPhone : seulement ▲ quand c'est mieux que la dernière fois (le web avait aussi ＝ et ▼ : retirés de l'affichage, à valider)
      ups = await pg.evaluate("[...document.querySelectorAll('.svrw[data-i=\"0\"]')].filter(r => r.querySelector('.svok.on')).map(r => !!r.querySelector('.svup'))")
      check("▲ seulement quand c'est mieux (8>7 oui, 7=7 non, 5<6 non)", ups == [True, False, False], ups)
      check("séries notées : pend et marqueur pendV écrits comme l'iPhone", await ev("liveWorkout().pendV === 2 && Array.isArray(liveWorkout().ex[0].pend)"))
      await pg.evaluate("window.scrollTo(0,0)"); await shot("10_seance_live.png")
      # remplacer un exercice (C6, 09/12 : « Remplacer… » de la fiche à la place de « 🚫 Pas envie »), puis « Ne plus me le proposer » (C7)
      await pg.click("[data-act=exInfo][data-i='1']"); await pg.wait_for_timeout(300); await pg.click(".sheet button[data-act=rpOpen][data-i='1']"); await pg.wait_for_timeout(250)
      alts = await pg.locator(".sheet [data-act=rpTake]").count(); check("Remplacer propose des remplaçants (un « conseillé »)", alts >= 1 and await pg.locator(".sheet .rpbadge").count() == 1, alts)
      await (await pg.query_selector(".sheet")).screenshot(path=SH + "11_refus.png")
      await pg.click(".sheet [data-act=rpTake] >> nth=0"); await pg.wait_for_timeout(250)
      nid = await ev("liveWorkout().ex[1].id"); check("exercice remplacé (pas masqué)", nid != "tri_oh_cable" and "tri_oh_cable" not in await ev("[...banned()]"), nid)
      await pg.click("[data-act=exInfo][data-i='1']"); await pg.wait_for_timeout(300); await pg.click(".sheet button[data-act=hideAsk][data-i='1']"); await pg.wait_for_timeout(200)
      await pg.click(".sheet [data-act=hideOk]"); await pg.wait_for_timeout(250)
      r = await ev(f"[liveWorkout().ex.map(e => e.id).includes({nid!r}), [...banned()].includes({nid!r})]")
      check("« Ne plus me le proposer » : masqué et retiré de la séance", not r[0] and r[1], r)
      # fiche exercice
      await pg.click("[data-act=exInfo][data-v=lat_raise_cable] >> nth=0"); await pg.wait_for_timeout(600)
      ft = await pg.inner_text(".sheet"); check("fiche exercice (muscles ciblés, variantes)", "Ciblé" in ft and "Variantes" in ft)
      await shot("12_fiche_exercice.png"); await pg.evaluate("closeSheet()")
      # terminer → lien nutrition
      # « Terminer » (étape 2, 28/12) : au plus une petite fenêtre, la séance est enregistrée tout de suite ; les changements du jour
      # attendent dans « Ce qu'il restait », aucune case cochée : le programme ne doit pas bouger
      tpl0 = await pg.evaluate("JSON.stringify(program())")
      await pg.click("#app button[data-act=svFinish]"); await pg.wait_for_timeout(400)
      if await pg.locator(".sheet [data-act=fsGo]").count(): await pg.click(".sheet [data-act=fsGo]"); await pg.wait_for_timeout(400)
      n = await pg.evaluate("S.fin && S.fin.lines ? S.fin.lines.filter(l => l.k === 'ch').length : 0")
      check("fin de séance, rien de coché : programme inchangé", n > 0 and await pg.evaluate("JSON.stringify(program())") == tpl0 and not await pg.evaluate("!!liveWorkout()"), n)
      post = await ev("[dayTypeInfo(todayKey()), dayTargets(todayKey()).kcal, workouts()[0]]")
      check("séance terminée et enregistrée (sans pend ni pendV)", not post[2]["live"] and post[2]["end"] and len(post[2]["ex"]) == 1 and "pendV" not in post[2] and all("pend" not in e for e in post[2]["ex"]))
      check("séance faite → jour muscu (fait)", post[0] == {"type": "muscu", "src": "fait"}, f"avant {pre[0]}")
      check("objectif du jour mis à jour", post[1] > pre[1] if pre[0]["type"] == "repos" else post[1] == pre[1] if pre[0]["type"] in ("muscu", "sport") else post[1] > pre[1], f"{pre[1]} → {post[1]}")
      await pg.evaluate("setProfileKeys({ voiceAsked: true })")  # « Tu veux que l'appli te parle ? » s'ouvre 2,7 s après « Terminé » : sur un ordinateur lent, elle couvrait le clic suivant
      await pg.wait_for_timeout(650); await pg.click("[data-act=finNext]"); await pg.wait_for_timeout(700); await pg.click("[data-act=finEnd]"); await pg.wait_for_timeout(200) # « Bien joué ! » (24/12) : « Terminé » ramène les onglets
      await tab("today"); check("pastille « Jour muscu · fait »", "Jour muscu" in await pg.inner_text(".dtpill") and "fait" in await pg.inner_text(".dtpill"))
      # générateur de programme
      # bloc 2 (01/12) : le générateur est dans Explorer (« Fait pour moi ») et dans Mes programmes (« ＋ »)
      await tab("explore"); await pg.click(".xcard[data-act=genOpen]"); await pg.wait_for_timeout(200); await pg.click("button[data-act=genGo]"); await pg.wait_for_timeout(300)
      g = await ev("[S.gen.days.length, S.gen.days.flatMap(d=>d.ex.map(e=>e.id))]")
      check("générateur : 3 séances", g[0] == 3)
      check("générateur : exercice refusé absent", "tri_oh_cable" not in g[1])
      check("générateur : seulement des exos de la salle", await pg.evaluate("S.gen.days.flatMap(d=>d.ex).every(e=>gymExIds().has(e.id))"))
      await (await pg.query_selector(".sheet")).screenshot(path=SH + "13_generateur.png"); await pg.evaluate("closeSheet()")
      # Mes progrès (31/12 : Force = exercices et records ; Corps = poids, calories, muscles travaillés ; Séances)
      await tab("progress"); await pg.click(".pptabs [data-act=ppSec][data-v=corps]"); await pg.wait_for_timeout(500)
      check("Progrès → Corps : graphiques poids/kcal", await pg.evaluate("charts.length") >= 2 and await pg.locator("#chW").count() == 1)
      await shot("14_progres.png")
      wk = await pg.locator("#app .pgcard.pgweek .pgfig").count(); await pg.click(".pptabs [data-act=ppSec][data-v=force]"); await pg.wait_for_timeout(500)
      check("Progrès : les 3 cartes d'Exercices sont là (muscles de la semaine dans Corps, records et exercices dans Force)", [wk, await pg.locator("#app .pprec").count()] == [1, 1] and await pg.locator("#app .ppxrow").count() > 2)
      await shot("14b_progres_exercices.png")
      # la liste complète des records est derrière « Tous les records › » (bloc 3, 03/12)
      await pg.click("#app button[data-act=pgSub][data-v=records]"); await pg.wait_for_timeout(400)
      # livraison B (03/12) : l'ancienne liste « meilleure série par exercice » est repliée en bas de l'écran Records → on l'ouvre
      await pg.click("#app .pgold summary"); await pg.wait_for_timeout(400); pt = await pg.inner_text("#app")
      rec = await ev("(()=>{const h=exerciseHistory('squat').flatMap(x=>x.sets);const b=h.reduce((b,s)=>!b||e1rm(s)>e1rm(b)?s:b,null);return [b.w,b.r,Math.round(e1rm(b))]})()")
      check("records : squat cohérent", f"{rec[0]} kg × {rec[1]}" in pt and f"1RM estimé ≈ {rec[2]}" in pt, rec)
      check("record du jour (10 kg × 8)", "10 kg × 8" in pt)
      vol = await ev("weeklyVolume(8)")  # 8 : le jeudi après 18 h 30, les jambes d'exemple (jeudi d'avant, 18 h 30) ont plus de 7 jours
      check("volume des 7 jours (Coach, IA) : Quadriceps > 0", vol["Quadriceps"] > 0, vol["Quadriceps"])
      # tableau de volume derrière « Détail › » : la semaine de lundi à aujourd'hui (décidé avec Vuthy le 03/12)
      await pg.evaluate("S.progSub = 'semaine'; render()"); await pg.wait_for_timeout(400)
      # livraison D (03/12) : une ligne par grand groupe travaillé, « N séries » ; Quadriceps n'est pas réuni à un autre groupe → = volumeOf
      wv = await ev("pgWeekSummary().vol"); row = await pg.evaluate("(() => { const r = [...document.querySelectorAll('#app .pgvrow')].find(r => r.querySelector('.pgvn').textContent === 'Quadriceps'); return r ? r.querySelector('.pgvv').textContent : null; })()")
      qv = round(wv["Quadriceps"], 1); qtxt = (str(int(qv)) if qv == int(qv) else str(qv).replace(".", ",")) + (" séries" if qv >= 2 else " série")
      zero = await pg.evaluate("(document.querySelector('#app .pgvzero') || {}).textContent || ''")
      # muscle à 0 cette semaine : pas de ligne, il est dans « Pas travaillés cette semaine : … » (réponse de Vuthy, 03/12)
      check("volume par muscle = calcul de la semaine (Quadriceps)", (row == qtxt) if qv > 0 else (row is None and "Quadriceps" in zero), f"{row} / {qtxt} / {zero}")
      await pg.evaluate("S.progSub = 'exos'; render()"); await pg.wait_for_timeout(500)
      check("Progrès → Tous mes exercices : graphique 1RM", await pg.evaluate("charts.length") >= 1 and await pg.locator("#chE").count() == 1)
      await pg.evaluate("window.scrollTo(0, document.querySelector('#chE').getBoundingClientRect().top + scrollY - 80)"); await shot("15_progres_1rm.png")

      # ===================== IA sans clé =====================
      SECTION[0] = "IA"
      await tab("coach")
      if await pg.locator("[data-act=mspPass]").count(): await pg.click("[data-act=mspPass]") # question « autre sport », une seule fois (testmonsport.py)
      await pg.fill("#chatIn", "Je mange assez de protéines ?"); await pg.click("button[data-act=chatSend]"); await pg.wait_for_timeout(500)
      ct = await pg.inner_text("#app"); check("coach sans IA : message clair, pas de plantage", "pas disponible" in ct and "IA" not in ct.replace("Bilan IA de la semaine", ""), ct[-200:])
      await shot("16_coach_sans_ia.png")

      # ===================== ROBUSTESSE =====================
      SECTION[0] = "Robustesse"
      before = await pg.evaluate("JSON.stringify(Object.keys(Store.docs).sort().map(k=>[k,Store.docs[k]]))")
      await pg.reload(); await pg.wait_for_timeout(700)
      after = await pg.evaluate("JSON.stringify(Object.keys(Store.docs).sort().map(k=>[k,Store.docs[k]]))")
      check("rechargement : toutes les données identiques", before == after)
      for v in ["home", "today", "fridge", "workout", "progress", "coach", "profile"]: await tab(v)
      await tab("today"); await shot("17_apres_rechargement.png")
      check("aucune erreur JS", not errs, errs[:3])
      check("aucune erreur console", not cons, cons[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\nOK {len(RES['ok'])}/{len(RES['ok']) + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
  if RES["bad"]: raise SystemExit(1)
asyncio.run(main())
