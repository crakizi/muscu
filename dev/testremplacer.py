# Remplacer (C6, C7), badge « conseillé », douleurs (4A, 4c, 2A, suivi, création de programme, Articulations sollicitées) — web.
# Cahier docs/superpowers/specs/2026-12-09-remplacer-conseille-douleurs-design.md. Lancer depuis dev/ : python3 testremplacer.py
# (compile d'abord : python3 build.py --local). Captures 390 × 844 dans dev/shots/remplacer/ (clair, et sombre pour quelques écrans).
# La charge des articulations vient du catalogue (13e colonne de EX_FICHE) ; si une fiche ne l'a pas, le test la complète
# des exercices utilisés (valeurs de tools/catalogue/s10_articulations.py).
import asyncio, html, json, os, subprocess, sys, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8893")); SH = os.path.join(D, "shots", "remplacer") + "/"
os.makedirs(SH, exist_ok=True)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:300]})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
ART = """(() => { const A = { bench_press: "e3c2p1", dips: "e3c2p1", db_incline_press: "e2c2p1", incline_press_machine: "e2c2p1", chest_press: "e1c1",
  pec_fly_machine: "e2c1", shoulder_press: "e3c2p1b1", lat_raise_cable: "e2", lat_raise_db: "e2", tri_oh_cable: "e2c3", hammer_rope: "c2p1",
  tri_push_uni: "c2p1", tri_push_rope: "c2p1", bayesian_curl: "c2p1", squat: "b2a2g3k1", leg_press: "b1a2g2", hack_squat: "b1a1g3" };
  const miss = []; Object.entries(A).forEach(([k, v]) => { const r = (window.EX_FICHE || {})[k]; if (r) { if (typeof r[12] !== "string") r[12] = v; } else miss.push(k); }); return miss; })()"""

async def main():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"), args=["--headless=new"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      ev = pg.evaluate
      async def wait(ms=250): await pg.wait_for_timeout(ms)
      async def shot(name, sheet=False):
        el = await pg.query_selector(".sheet") if sheet else None
        await (el.screenshot(path=SH + name) if el else pg.screenshot(path=SH + name))
      async def boot():
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await wait(500)
        await ev("localStorage.clear()"); await pg.reload(); await wait(500)
        await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await ev("demoSeed()"); await pg.reload(); await wait(700)
        return await ev(ART)
      async def start(name):
        await ev(f"Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ level: 2 }}))")
        await ev("S.tab = 'workout'; render()"); await wait(200)
        await ev(f"ACT.startW({{ dataset: {{ v: {name!r} }} }})"); await wait(400)
        return await ev("liveWorkout() && liveWorkout().ex.map(e => e.id)")

      miss = await boot()
      check("charge des articulations posée sur les fiches du test", not miss, miss)
      # ---------- A. sans douleur : fiche → « Remplacer… » → C6 ----------
      ids = await start("Bras"); check("séance Bras commencée", bool(ids) and ids[1] == "tri_oh_cable", ids)
      await pg.click("[data-act=exInfo][data-i='1']"); await wait(500)
      ft = await pg.inner_text(".sheet")
      check("fiche (séance) : « ⇄ Remplacer… », plus de « Pas envie »", "Remplacer…" in ft and "Pas envie" not in ft)
      check("fiche : « Ne plus me le proposer » et « Retirer de la séance » à part", "Ne plus me le proposer" in ft and "Retirer de la séance" in ft)
      await pg.click(".sheet button[data-act=rpOpen][data-i='1']"); await wait(400)
      st = await pg.inner_text(".sheet")
      check("C6 : « Remplacer » + nom + Annuler", "Remplacer" in st and "Triceps" in st or "Extension" in st, st[:120])
      check("C6 : Chercher, Matériel, Muscle, onglets", await pg.locator(".sheet [data-input=rpQ]").count() == 1 and await pg.locator(".sheet [data-input=rpEq]").count() == 1
            and await pg.locator(".sheet [data-input=rpMus]").count() == 1 and "Suggestions" in st and "Récents" in st and "Tous" in st)
      check("C6 : pas de « Juste aujourd'hui / Pour de bon »", "Juste aujourd" not in st and "Pour de bon" not in st)
      nb = await pg.locator(".sheet .rpbadge").count(); rows = await pg.locator(".sheet [data-act=rpTake]").count()
      badge = await pg.inner_text(".sheet .rpbadge") if nb else ""
      check("C6 : des remplaçants, un seul « conseillé · raison »", rows >= 1 and nb == 1 and badge.startswith("conseillé"), (rows, badge))
      check("C6 : le conseillé est le 1er de la liste", nb == 1 and await ev("!!document.querySelector('.sheet .rprow').querySelector('.rpbadge')"))
      check("C6 : « J'ai mal à… » fermée par défaut", await pg.locator(".sheet .rphurt[aria-expanded=false]").count() == 1)
      # poids de départ (règles de Vuthy, 10/12) : un autre mouvement n'a pas de chiffre, seulement « jamais fait »
      lines = await ev("[...document.querySelectorAll('.sheet .rprow')].map(r => r.querySelector('.xs.mut').textContent)")
      check("C6 › Suggestions : un autre mouvement → « jamais fait », sans poids de départ", bool(lines) and lines[0] == "jamais fait" and all("on part" not in l for l in lines), lines)
      await shot("02_c6_suggestions.png")
      await pg.click(".sheet [data-act=rpTab][data-v=all]"); await wait(300)
      n_all = await pg.locator(".sheet [data-act=rpTake]").count(); check("C6 › Tous : beaucoup d'exercices (40 au plus)", 10 <= n_all <= 40, n_all)
      await pg.fill(".sheet [data-input=rpQ]", "curl"); await wait(300)
      names = await ev("[...document.querySelectorAll('.sheet .rprow .b')].map(e => e.textContent)")
      check("C6 : la recherche filtre (curl ; un synonyme peut répondre)", names and sum("curl" in n.lower() for n in names[:5]) >= 3, names[:5])
      check("C6 : la recherche ne propose pas un exercice de la séance", not any(n == "Curl Bayesian" for n in names), names[:8])
      # le même mouvement avec un autre matériel (une variante de la fiche) : « on part à environ … », d'après les séries de travail de la dernière séance
      await pg.fill(".sheet [data-input=rpQ]", "au-dessus de la tête"); await wait(300)
      pairs = await ev("[...document.querySelectorAll('.sheet .rprow')].map(r => [r.querySelector('.b').textContent, r.querySelector('.xs.mut').textContent])")
      var_h = [l for n, l in pairs if n.startswith("Extension au-dessus de la tête") and "haltère" in n]  # les variantes de sa fiche du catalogue
      check("C6 : variante du même mouvement (haltère) → « jamais fait · on part à environ … kg »", bool(var_h) and all(l.startswith("jamais fait · on part à environ ") and l.endswith(" kg") for l in var_h), var_h[:3])
      check("C6 › Tous : une élévation frontale (autre mouvement) n'a pas de poids de départ", all("on part" not in l for n, l in pairs if "frontale" in n.lower()), [p for p in pairs if "frontale" in p[0].lower()][:2])
      check("C6 › Tous : un autre mouvement jamais fait garde « muscle · matériel »", any(l == "Triceps · machine" for n, l in pairs) and all(l != "jamais fait" for n, l in pairs), pairs[:4])
      src = await ev("altFrom('tri_oh_cable')")
      check("poids de départ : part des séries de travail de la dernière séance (pas d'un record)", src["top"] == await ev("Math.max(...exerciseHistory('tri_oh_cable')[0].sets.filter(s => !s.wu && s.r >= 4).map(s => s.w))") and src["eq"] == "poulie", src)
      await ev("(() => { const h = exerciseHistory('tri_oh_cable')[0], w = clone(Store.get(h.wid)); w.ex.find(e => e.id === 'tri_oh_cable').sets.push({ w: 90, r: 2, rir: 0, wu: false }); Store.set(h.wid, w); })()")
      check("poids de départ : une série à 2 reps très lourde ne change rien", (await ev("altFrom('tri_oh_cable')"))["top"] == src["top"], await ev("altFrom('tri_oh_cable')"))
      await pg.fill(".sheet [data-input=rpQ]", ""); await wait(200)
      await pg.select_option(".sheet [data-input=rpEq]", "halteres"); await wait(300)
      check("C6 : filtre Matériel (haltères)", await pg.locator(".sheet [data-act=rpTake]").count() >= 1)
      await pg.select_option(".sheet [data-input=rpEq]", ""); await wait(200)
      await pg.select_option(".sheet [data-input=rpMus]", "biceps"); await wait(300)
      prims = await ev("(() => { const it = Object.fromEntries(exAddData().items.map(x => [x.id, x])), M = EX_GROUPS.find(g => g.key === 'biceps').muscles; return [...document.querySelectorAll('.sheet [data-act=rpTake]')].map(b => (it[b.dataset.v] || { prim: [] }).prim.some(m => M.includes(m))); })()")
      check("C6 : filtre Muscle (biceps) : seulement des exercices de biceps", len(prims) >= 5 and all(prims), prims[:10])
      await pg.select_option(".sheet [data-input=rpMus]", ""); await wait(200)
      await pg.click(".sheet [data-act=rpTab][data-v=recent]"); await wait(300)
      check("C6 › Récents : des exercices déjà faits ou le message", await pg.locator(".sheet [data-act=rpTake]").count() >= 1 or "Pas encore" in await pg.inner_text(".sheet"))
      await pg.click(".sheet [data-act=rpTab][data-v=sug]"); await wait(300)
      first = await ev("document.querySelector('.sheet [data-act=rpTake]').dataset.v")
      await pg.click(".sheet [data-act=rpTake] >> nth=0"); await wait(400)
      ex1 = await ev("liveWorkout().ex[1]")
      check("Prendre (sans série) : l'exercice est remplacé, sans question", ex1["id"] == first and await pg.locator(".sheet").count() == 0, ex1)
      check("Prendre ne masque rien", "tri_oh_cable" not in (await ev("[...banned()]")))
      # avec une série notée : on demande, puis l'ancien passe terminé et le nouveau s'ajoute dessous
      await ev("updW(o => { o.ex[0].sets = [{ w: 10, r: 12 }]; })"); await wait(150)
      await ev("rpOpen(0)"); await wait(300)
      await pg.click(".sheet [data-act=rpTake] >> nth=0"); await wait(300)
      ct = await pg.inner_text(".sheet")
      check("Prendre (1 série) : « Ta série de … reste notée. »", "reste notée" in ct, ct[:120])
      await pg.click(".sheet [data-act=varGo]"); await wait(400)
      e0, e1 = await ev("[liveWorkout().ex[0], liveWorkout().ex[1]]")
      check("… l'ancien terminé, le nouveau juste dessous", e0.get("done") and e0.get("swapped") and e1.get("from") == e0["id"], (e0, e1))
      # ---------- C7 « Ne plus me le proposer » ----------
      k = await ev("liveWorkout().ex.findIndex(e => e.id === 'hammer_rope')")
      await ev(f"ACT.hideAsk({{ dataset: {{ i: '{k}' }} }})"); await wait(300)
      c7 = await pg.inner_text(".sheet")
      check("C7 : titre « Ne plus te proposer « … » ? »", "Ne plus te proposer «" in c7 and "» ?" in c7, c7[:80])
      check("C7 : le texte de la maquette", "Il sera retiré de tes séances à venir et n'apparaîtra plus dans les suggestions. Tes anciennes séries restent dans l'historique. Tu peux le remettre dans Profil › Exercices masqués." in c7)
      check("C7 : « Ne plus le proposer » / « Annuler »", "Ne plus le proposer" in c7 and "Annuler" in c7)
      await shot("04_c7.png")
      await pg.click(".sheet [data-act=hideOk]"); await wait(400)
      r = await ev("[[...banned()], liveWorkout().ex.map(e => e.id), program()['Bras'].ex]")
      check("C7 : masqué, retiré de la séance et du programme", "hammer_rope" in r[0] and "hammer_rope" not in r[1] and "hammer_rope" not in r[2], r)
      lines = await ev("(liveChanges() || { lines: [] }).lines.map(l => l.sym + ' ' + l.text)")
      sub = await ev("program()['Bras'].ex.filter(id => !['lat_raise_cable','tri_oh_cable','hammer_rope','tri_push_uni','bayesian_curl','cable_crunch'].includes(id))")
      subn = await ev(f"{sub!r}.map(id => getEx(id).name)"); hn = await ev("getEx('hammer_rope').name")
      check("fin de séance : pas de « − » pour le remplaçant jamais fait", sub and not any(l.startswith("−") and any(n in l for n in subn) for l in lines), (lines, subn))
      check("fin de séance : « − » pour l'exercice masqué", any(l.startswith("−") and hn in l for l in lines), lines)
      await ev("S.tab = 'profile'; render()"); await wait(300)
      check("Profil : « Exercices masqués »", "Exercices masqués" in await pg.inner_text("#app") and "Exercices écartés" not in await pg.inner_text("#app"))
      check("Profil : « 🩹 Mes douleurs › »", "Mes douleurs" in await pg.inner_text("#app"))
      await ev("Store.del(liveWorkout()._id)"); await wait(150)

      # ---------- « Prendre » une variante jamais faite : son poids de départ pré-rempli, modifiable (Vuthy, 10/12) ----------
      ids = await start("Bras"); k = ids.index("tri_oh_cable") if "tri_oh_cable" in ids else -1
      await ev(f"rpOpen({k})"); await wait(300)
      await pg.click(".sheet [data-act=rpTab][data-v=all]"); await wait(250)
      await pg.fill(".sheet [data-input=rpQ]", "au-dessus de la tête"); await wait(300)
      row = await ev("(() => { const r = [...document.querySelectorAll('.sheet .rprow')].find(r => /^Extension au-dessus de la tête/.test(r.querySelector('.b').textContent) && /haltère/.test(r.querySelector('.b').textContent)); return r ? [r.querySelector('[data-act=rpTake]').dataset.v, r.querySelector('.xs.mut').textContent] : null; })()")
      g = float(row[1].split("environ ")[1].replace(" kg", "").replace(",", ".")) if row and "environ " in row[1] else None
      await pg.click(f".sheet [data-act=rpTake][data-v='{row[0]}']"); await wait(450)
      e = await ev(f"liveWorkout().ex[{k}]"); rr = await ev(f"repRange(liveWorkout().ex[{k}].id)")
      check("Prendre une variante jamais faite : le poids de départ est noté sur la ligne de la séance", g is not None and e.get("start") == g and e["id"] != "tri_oh_cable", (g, e))
      # onglet Séance pareil que l'iPhone (17/12) : la case kg de la ligne est proposée (en gris) et une ligne grise dit « Départ : environ … kg »
      val = await ev(f"(r => r ? (r.vals.w ?? '') : '')(svRows({k}).find(r => !r.logged && r.kind !== 'w'))")
      check("… la case kg de la 1re série est pré-remplie avec ce poids", g is not None and val != "" and float(val) == g, val)
      pill = await ev("[...document.querySelectorAll('.svgrey')].map(b => b.textContent).find(t => t.startsWith('Départ')) || ''")
      check("… une ligne grise dit « Départ : environ … kg »", g is not None and pill.startswith(f"Départ : environ {str(g).rstrip('0').rstrip('.').replace('.', ',')} kg"), pill)
      r0 = await ev(f"svRows({k}).findIndex(r => !r.logged && r.kind !== 'w')")
      await pg.evaluate(f"document.querySelector('.svrw[data-i=\"{k}\"][data-r=\"{r0}\"]').scrollIntoView({{ block: 'center' }})"); await wait(200)
      await shot("13_prendre_poids_depart.png")
      await pg.click(f"[data-act=svCell][data-i='{k}'][data-r='{r0}'][data-f=w]"); await wait(200); await pg.click(".svpad [data-act=svStep][data-v='-1']"); await wait(200)
      val2 = (await ev("document.querySelector('.svbox.on').textContent")).replace(",", ".")
      check("… il peut le changer (−)", val2 != "" and float(val2) < g, (val, val2))
      await pg.click(f"[data-act=svOk][data-i='{k}'][data-r='{r0}']"); await wait(400)
      e2 = await ev(f"liveWorkout().ex[{k}]")
      check("… la série notée garde ce qu'il a vraiment fait", len(e2["sets"]) == 1 and e2["sets"][0]["w"] == float(val2), e2["sets"])
      check("… une fois une série notée, plus de ligne « Départ »", not await ev("[...document.querySelectorAll('.svgrey')].some(b => b.textContent.startsWith('Départ'))"))
      # un autre mouvement : rien de pré-rempli, la pastille habituelle
      j = await ev("liveWorkout().ex.findIndex(e => e.id === 'lat_raise_cable')")
      await ev(f"rpOpen({j})"); await wait(300)
      other = await ev("(() => { const r = [...document.querySelectorAll('.sheet .rprow')].find(r => r.querySelector('.xs.mut').textContent === 'jamais fait'); return r ? r.querySelector('[data-act=rpTake]').dataset.v : null; })()")
      if other:
        await pg.click(f".sheet [data-act=rpTake][data-v='{other}']"); await wait(450)
        e3 = await ev(f"liveWorkout().ex[{j}]")
        val3 = await ev(f"(r => r ? (r.vals.w ?? '') : '')(svRows({j}).find(r => !r.logged && r.kind !== 'w'))")
        check("Prendre un autre mouvement jamais fait : rien de pré-rempli", "start" not in e3 and val3 == "", (e3, val3))
      else: check("Prendre un autre mouvement jamais fait : rien de pré-rempli", True, "pas de ligne « jamais fait » dans les suggestions")
      await ev("Store.del(liveWorkout()._id)"); await wait(150)

      # ---------- une variante jamais faite déjà dans la séance, sans « Prendre » : mêmes règles (Vuthy, 10/12 : « Oui, mêmes règles ») ----------
      vid = e["id"]; await start("Bras")
      await ev(f"addExToLive({vid!r}); render()"); await wait(400)
      m = await ev(f"liveWorkout().ex.findIndex(e => e.id === {vid!r})"); e4 = await ev(f"liveWorkout().ex[{m}]") if m >= 0 else {}
      val4 = await ev(f"(r => r ? (r.vals.w ?? '') : '')(svRows({m}).find(r => !r.logged && r.kind !== 'w'))")
      check("variante jamais faite ajoutée à la séance (sans « Prendre ») : le même poids de départ est pré-rempli", m >= 0 and "start" not in e4 and "from" not in e4 and g is not None and val4 != "" and float(val4) == g, (e4, val4, g))
      pill4 = await ev("[...document.querySelectorAll('.svgrey')].map(b => b.textContent).find(t => t.startsWith('Départ')) || ''")
      check("… avec la ligne grise « Départ : environ … kg »", g is not None and pill4.startswith(f"Départ : environ {str(g).rstrip('0').rstrip('.').replace('.', ',')} kg"), pill4)
      r4 = await ev(f"svRows({m}).findIndex(r => !r.logged && r.kind !== 'w')")
      await pg.evaluate(f"document.querySelector('.svrw[data-i=\"{m}\"][data-r=\"{r4}\"]').scrollIntoView({{ block: 'center' }})"); await wait(200)
      await shot("14_variante_dans_la_seance.png")
      await pg.click(f"[data-act=svOk][data-i='{m}'][data-r='{r4}']"); await wait(400)
      check("… une fois une série notée, plus de ligne « Départ »", not await ev("[...document.querySelectorAll('.svgrey')].some(b => b.textContent.startsWith('Départ'))"))
      await ev("Store.del(liveWorkout()._id)"); await wait(150)

      # ---------- D. « J'ai mal à… » (4A) : accord, ajout, Annuler ----------
      ids = await start("Pecs/Dos"); check("séance Pecs/Dos commencée", ids and ids[0] == "incline_press_machine", ids)
      check("sans douleur : pas de ligne ⚠", await pg.locator(".rpline").count() == 0)
      check("pas de douleur enregistrée sans accord", await ev("painAdd('epaule', 2, 'seance')") is None and await ev("pains().length") == 0)
      await ev("rpOpen(0)"); await wait(300)
      await pg.click(".sheet [data-act=rpHurt]"); await wait(250)
      pills = await ev("[...document.querySelectorAll('.sheet [data-act=rpPain]')].map(b => b.textContent)")
      check("4A : pastilles = zones chargées par l'exercice, puis « Autre… »", pills[:1] == ["Épaule"] and "Autre…" in await pg.inner_text(".sheet .rphurt"), pills)
      await shot("05_4a_jai_mal.png")
      await pg.click(".sheet [data-act=rpPain][data-v=epaule]"); await wait(250)
      ask = await pg.inner_text(".sheet .rpask")
      check("4A : l'accord la 1re fois (texte du cahier)", "On enregistre cette douleur dans ton compte pour adapter tes exercices. D'accord ?" in ask and "Pas un avis médical" in ask)
      await shot("06_accord.png")
      await pg.click(".sheet [data-act=rpAgree]"); await wait(350)
      P = await ev("pains()")
      check("4A : épaule ajoutée (moyenne, depuis la séance)", len(P) == 1 and P[0]["zone"] == "epaule" and P[0]["level"] == 2 and P[0]["source"] == "seance", P)
      st = await pg.inner_text(".sheet")
      check("4A : « Épaule ajoutée à Mes douleurs · Annuler »", "Épaule ajoutée à Mes douleurs" in st and "Annuler" in st, st[-120:])
      check("C6 : bande « On tient compte de ton épaule · Modifier »", "On tient compte de ton épaule" in st and "Modifier" in st)
      await pg.click(".sheet [data-act=rpUndo]"); await wait(250)
      check("Annuler : la douleur est retirée", await ev("pains().length") == 0)
      await pg.click(".sheet [data-act=rpHurt]"); await wait(200); await pg.click(".sheet [data-act=rpPain][data-v=epaule]"); await wait(300)
      check("2e fois : pas de nouvel accord, ajout direct (2 touches)", await ev("pains().length") == 1 and await pg.locator(".sheet .rpask").count() == 0)

      # ---------- E. avec l'épaule (moyenne) : classement, section ⚠, ligne ⚠ ----------
      sug = await ev("replaceView(0)")
      conseil = [r for r in sug["sug"] if r["why"] is not None]
      check("conseillé : jamais un exercice qui charge l'épaule", conseil and not conseil[0]["risk"], conseil)
      check("conseillé : raison « doux pour l'épaule » (machine)", conseil and conseil[0]["why"] == "doux pour l'épaule", conseil)
      check("section ⚠ « Peuvent charger ton épaule »", sug["riskTitle"] == "Peuvent charger ton épaule" and len(sug["risky"]) >= 1, (sug["riskTitle"], [r["id"] for r in sug["risky"]]))
      st = await pg.inner_text(".sheet")
      check("C6 : titre de la section ⚠ en majuscules", "PEUVENT CHARGER TON ÉPAULE" in st)
      check("C6 : jamais « dangereux »", "dangereu" not in st.lower())
      await shot("03_c6_douleur.png")
      bad = []
      for lvl in (1, 2, 3):
        for inten in (1, 2, 3):
          await ev(f"Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ level: {lvl} }})); painSet('epaule', {inten})")
          for src in ("incline_press_machine", "chest_press", "db_incline_press", "pec_fly_machine", "dips"):
            best = await ev(f"(rankFor({src!r}, []).best || {{}}).id || null")
            if best == "bench_press": bad.append((lvl, inten, src))
          v = await ev("replaceView(0)")
          if any(r["id"] == "bench_press" and r["why"] is not None for r in v["sug"]): bad.append((lvl, inten, "C6"))
      check("§ 3 : avec l'épaule, développé couché barre jamais conseillé (3 niveaux × 3 intensités)", not bad, bad)
      await ev("Store.set('profile', Object.assign({}, Store.get('profile', {}), { level: 2 })); painSet('epaule', 2)")
      await ev("closeSheet(); render()"); await wait(300)
      rl = await pg.locator(".rpline").count(); rtxt = await pg.inner_text(".rpline >> nth=0") if rl else ""
      check("4c : « ⚠ Peut charger ton épaule · Remplacer › » sous l'exercice", rl >= 1 and "Peut charger ton épaule" in rtxt and "Remplacer" in rtxt, rtxt)
      await ev("window.scrollTo(0, 0)"); await shot("07_4c_ligne.png")
      await pg.click(".rpline >> nth=0"); await wait(300)
      check("4c : la ligne ouvre Remplacer", await pg.locator(".sheet .rp").count() == 1)
      await ev("closeSheet()"); await wait(150)
      check("4c : le programme n'est pas réécrit tout seul", "incline_press_machine" in await ev("program()['Pecs/Dos'].ex"))
      # fiche › Bien le faire : Articulations sollicitées
      h = html.unescape(await ev("exInstrHTML('bench_press', 0, false).rest"))
      check("fiche : « Articulations sollicitées » (épaule, coude, poignet)", "Articulations sollicitées" in h and all(z in h for z in ("Épaule", "Coude", "Poignet")))
      check("fiche : cadre ambre « Tu as une douleur à l'épaule : … est plus doux »", "Tu as une douleur à l'épaule" in h and "est plus doux" in h, h[h.find("Articulations"):][:700])
      h2 = await ev("exInstrHTML('leg_press', 0, false).rest")
      check("fiche : pas de cadre si la douleur n'est pas chargée", "Articulations sollicitées" in h2 and "Tu as une douleur" not in h2)
      await ev("S.exTab = 'ex'; ACT.ficheOpen ? ACT.ficheOpen({ dataset: { v: 'bench_press' } }) : 0"); await wait(700)
      if await pg.locator(".sheet .artlist").count():
        await ev("document.querySelector('.sheet .artlist').scrollIntoView({ block: 'center' })"); await wait(200); await shot("09_fiche_articulations.png")
      await ev("closeSheet()"); await ev("Store.del(liveWorkout()._id)"); await wait(150)

      # ---------- F. Profil › Mes douleurs (2A) ----------
      await ev("S.tab = 'profile'; render()"); await wait(250)
      pt = await pg.inner_text("#app"); check("Profil : « Mes douleurs · 1 en cours »", "Mes douleurs" in pt and "1 en cours" in pt)
      await pg.click("[data-act=tab][data-v=douleurs]"); await wait(300)
      dt = await pg.inner_text("#app")
      check("Mes douleurs : la ligne « Épaule » et « moyenne · depuis le … »", "Épaule" in dt and "moyenne · depuis " in dt, dt[:200])
      check("Mes douleurs : pied « 🔒 Donnée de santé … Pas un avis médical. »", "Donnée de santé : seulement avec ton accord, dans ton compte. Pas un avis médical." in dt)
      await pg.click("[data-act=pnInfo]"); await wait(200)
      check("ⓘ : « Ce que ça change » en 3 points", "Ce que ça change" in await pg.inner_text("#app") and await pg.locator(".pnbubble li").count() == 3)
      await shot("08_mes_douleurs.png"); await pg.click("[data-act=pnInfo]"); await wait(150)
      await pg.click("[data-act=pnMore][data-v=epaule]"); await wait(300)
      mt = await pg.inner_text(".sheet")
      check("⋯ : « On évite » / « On privilégie », Modifier, Je n'ai plus mal", "On évite" in mt and "Modifier (intensité)" in mt and "Je n'ai plus mal" in mt, mt[:200])
      await shot("08b_douleur_menu.png", sheet=True)
      await pg.click(".sheet [data-act=pnEdit]"); await wait(200); await pg.click(".sheet [data-act=pnLvlSet][data-l='3']"); await wait(250)
      check("Modifier : intensité forte", await ev("pains()[0].level") == 3)
      await pg.click(".sheet [data-act=pnGone]"); await wait(300)
      check("Je n'ai plus mal : retirée, sans historique", await ev("pains().length") == 0 and await ev("JSON.stringify(Store.get('pains', {})).includes('epaule')") is False)
      check("vide : « Aucune douleur » + « ＋ Ajouter une douleur »", "Aucune douleur" in await pg.inner_text("#app") and "Ajouter une douleur" in await pg.inner_text("#app"))
      await shot("08c_mes_douleurs_vide.png")
      await pg.click(".card [data-act=pnAdd]"); await wait(250)
      at = await pg.inner_text("#app")
      check("＋ : zones et « C'est comment ? » (Légère, Moyenne, Forte)", all(t in at for t in ("Où ?", "C'est comment ?", "Légère", "Moyenne", "Forte")))
      await pg.click("[data-act=pnZone][data-v=genou]"); await wait(150); await pg.click("[data-act=pnLvl][data-v='1']"); await wait(150)
      await shot("08d_ajouter.png")
      await pg.click("[data-act=pnSave]"); await wait(250)
      P = await ev("pains()"); check("＋ : genou légère enregistrée depuis le profil", len(P) == 1 and P[0]["zone"] == "genou" and P[0]["level"] == 1 and P[0]["source"] == "profil", P)
      check("données de santé : dans le document « pains » du compte seulement", await ev("Object.keys(localStorage).filter(k => localStorage.getItem(k).includes('genou')).length") >= 1
            and await ev("JSON.stringify(Store.get('profile', {})).includes('genou')") is False)

      # ---------- G. le suivi « ça va mieux ? » (14 jours) ----------
      await ev("(() => { const d = clone(Store.get('pains', {})); const old = new Date(Date.now() - 15 * 864e5).toISOString().slice(0, 10); d.list = [{ zone: 'epaule', level: 2, since: old, source: 'profil' }]; Store.set('pains', d); })()")
      await ev("S.tab = 'workout'; render()"); await wait(300)
      ft = await pg.inner_text("#app")
      check("suivi : « 🩹 Ton épaule, ça va mieux ? · déclarée il y a 2 semaines »", "Ton épaule, ça va mieux ?" in ft and "il y a 2 semaines" in ft, ft[:200])
      await ev("window.scrollTo(0, 0)"); await shot("10_suivi.png")
      await pg.click(".pnfollow [data-act=pnLater] >> nth=-1"); await wait(250)
      check("« Encore un peu » : redemandé dans 14 jours", await pg.locator(".pnfollow").count() == 0 and await ev("pains()[0].lastAsk") == await ev("todayKey()"))
      await ev("(() => { const d = clone(Store.get('pains', {})); d.list[0].lastAsk = new Date(Date.now() - 15 * 864e5).toISOString().slice(0, 10); Store.set('pains', d); render(); })()"); await wait(250)
      await pg.click(".pnfollow [data-act=pnGone]"); await wait(250)
      check("« Je n'ai plus mal » : retirée", await ev("pains().length") == 0 and await pg.locator(".pnfollow").count() == 0)

      # ---------- H. création d'un programme (3) ----------
      await ev("painAdd('epaule', 2, 'profil')")
      await ev("ACT.genOpen()"); await wait(250); await pg.click(".sheet [data-act=genGo]"); await wait(500)
      gt = await pg.inner_text(".sheet")
      check("générateur : « 🩹 On tient compte de : épaule (moyenne) · Modifier »", "On tient compte de : épaule (moyenne)" in gt and "Modifier" in gt, gt[:300])
      gids = await ev("S.gen.days.flatMap(d => d.ex.map(e => e.id))")
      check("générateur : ni développé couché barre ni dips", "bench_press" not in gids and "dips" not in gids, gids)
      swaps = await ev("S.gen.pain")
      check("générateur : les échanges sont notés (3 au plus affichés, puis « +N »)", isinstance(swaps, list) and (len(swaps) <= 3 or "+" in gt), swaps)
      if await pg.locator(".sheet .pncard").count():
        await ev("document.querySelector('.sheet .pncard').scrollIntoView({ block: 'center' })"); await wait(150); await shot("11_generateur.png")
      await ev("closeSheet()"); await wait(150)
      cat = await ev("PROG_CAT.find(c => JSON.stringify(c.sessions).includes('bench_press')).id")
      fh = await ev(f"progFicheHTML('cat:{cat}')")
      check("programme du catalogue : la carte avant « Rendre actif »", "On tient compte de : épaule (moyenne)" in fh and fh.index("pncard") < fh.index("Rendre actif"))
      sw = await ev("painSwaps({ A: { ex: ['bench_press', 'lat_pulldown_pron'] } }, false)")
      # avec les vraies charges du catalogue, d'autres exercices peuvent aussi charger l'épaule : chacun a son échange (le tirage vertical, épaule 1, n'en a pas)
      bp = [x for x in sw if x["from"] == "bench_press"]
      check("échange : développé couché barre → un exercice sans risque", len(bp) == 1 and await ev(f"{json.dumps([x['to'] for x in sw])}.every(id => !exRisk(id))"), sw)
      await ev(f"progActivate('cat:{cat}')"); await wait(300)
      tids = await ev("Object.values(program()).flatMap(t => t.ex)")
      check("Rendre actif : le développé couché barre est échangé dans le programme", "bench_press" not in tids, tids)
      await ev("S.tab = 'progs'; render()"); await wait(250)
      await ev("painRemove('epaule')")
      check("sans douleur : pas de carte", "On tient compte" not in await ev(f"progFicheHTML('cat:{cat}')"))

      # ---------- J. « Tout afficher » (option B choisie par Vuthy le 10/12) : sa salle d'abord, puis les exercices proches hors de sa salle ----------
      # on repart des données d'exemple : la section H a rendu actif un programme du catalogue, « Bras » et « Pecs/Dos » n'existaient plus
      # (la capture sombre de la section I montrait une séance vide au lieu de la fenêtre Remplacer)
      # « Ma salle » (11/12) : avec tout coché, presque tout le catalogue est « dans ta salle » ; pour avoir des exercices hors de sa salle,
      # on décoche en salle les poids libres et les élastiques (une case décochée l'emporte, même sur un exercice déjà fait)
      await boot(); await ev("S.rpAll = false"); await ev("['halteres', 'barre', 'barre_ez', 'kettlebell', 'elastiques'].forEach(l => salleSet('salle', l, false))")
      ids = await start("Bras"); k = ids.index("tri_oh_cable")
      await ev(f"rpOpen({k})"); await wait(350)
      v0 = await ev(f"replaceView({k})"); bar = await pg.inner_text(".sheet .rpgym")
      check("B : ligne « N dans ta salle · Tout afficher › » sous les onglets", f"{v0['gym']} dans ta salle" in bar and "Tout afficher ›" in bar and v0["gym"] == len(v0["sug"]) + len(v0["risky"]) and v0["gym"] >= 1, bar)
      n0 = await pg.locator(".sheet [data-act=rpTake]").count()
      check("B : fermé, seulement sa salle (comme avant)", n0 == v0["gym"] and v0["out"] == [] and "pas dans ta salle" not in await pg.inner_text(".sheet"), n0)
      await shot("15_tout_afficher_ferme.png", True)
      await pg.click(".sheet [data-act=rpAll]"); await wait(350)
      v1 = await ev(f"replaceView({k}, true)"); st = await pg.inner_text(".sheet"); bar = await pg.inner_text(".sheet .rpgym")
      check("B : ouvert, « Tous les exercices proches · Ta salle seulement › »", "Tous les exercices proches" in bar and "Ta salle seulement ›" in bar, bar)
      check("B : jusqu'à 8 exercices en plus, marqués « pas dans ta salle »", 1 <= len(v1["out"]) <= 8 and all(r["line"].endswith("pas dans ta salle") for r in v1["out"])
            and st.count("pas dans ta salle") == len(v1["out"]), [r["line"] for r in v1["out"]])
      gym = set(await ev("[...gymExIds()]")); live = set(await ev("liveWorkout().ex.map(e => e.id)")); ban = set(await ev("[...banned()]"))
      check("B : aucun n'est dans sa salle, dans la séance ou masqué", all(r["id"] not in gym and r["id"] not in live and r["id"] not in ban for r in v1["out"]), [r["id"] for r in v1["out"]])
      check("B : sa salle reste en premier, dans le même ordre", [r["id"] for r in v1["sug"]] == [r["id"] for r in v0["sug"]] and await pg.locator(".sheet [data-act=rpTake]").count() == n0 + len(v1["out"])
            and await ev("[...document.querySelectorAll('.sheet [data-act=rpTake]')].map(b => b.dataset.v)") == [r["id"] for r in v1["sug"] + v1["out"] + v1["risky"]])
      check("B : toujours un seul « conseillé », sur un exercice de sa salle", await pg.locator(".sheet .rpbadge").count() == 1 and all(r["why"] is None for r in v1["out"])
            and await ev("!!document.querySelector('.sheet .rprow').querySelector('.rpbadge')"))
      sims = await ev(f"{json.dumps([r['id'] for r in v1['out']])}.map(id => exSimilarity({json.dumps(v0['id'])}, id))")
      check("B : ce sont des exercices proches (mêmes muscles)", all(x >= 1 for x in sims), sims)
      await shot("16_tout_afficher_ouvert.png", True)
      await ev("closeSheet()"); await wait(150); await ev("rpOpen(0)"); await wait(350)
      check("B : le choix est gardé pour le remplacement suivant", "Ta salle seulement ›" in await pg.inner_text(".sheet .rpgym") and "pas dans ta salle" in await pg.inner_text(".sheet"))
      await pg.fill(".sheet [data-input=rpQ]", "curl"); await wait(300)
      check("B : pendant une recherche, pas de ligne", await pg.locator(".sheet .rpgym").count() == 0)
      await pg.fill(".sheet [data-input=rpQ]", ""); await wait(300)
      check("B : recherche effacée, la ligne et les exercices en plus reviennent", await pg.locator(".sheet .rpgym").count() == 1 and "pas dans ta salle" in await pg.inner_text(".sheet"))
      await pg.click(".sheet [data-act=rpTab][data-v=all]"); await wait(250)
      check("B : onglet « Tous », pas de ligne", await pg.locator(".sheet .rpgym").count() == 0)
      await pg.click(".sheet [data-act=rpTab][data-v=sug]"); await wait(250)
      await pg.click(".sheet [data-act=rpAll]"); await wait(300)
      check("B : « Ta salle seulement › » referme", "Tout afficher ›" in await pg.inner_text(".sheet .rpgym") and "pas dans ta salle" not in await pg.inner_text(".sheet"))
      await ev("closeSheet()"); await wait(150); await ev(f"rpOpen({k})"); await wait(300); await pg.click(".sheet [data-act=rpAll]"); await wait(350)
      oid = v1["out"][0]["id"]; await pg.click(f".sheet [data-act=rpTake][data-v='{oid}']"); await wait(400)
      check("B : « Prendre » un exercice hors de sa salle le met dans la séance", await ev(f"liveWorkout().ex[{k}].id") == oid, oid)
      await ev("painAgree(); painAdd('coude', 3, 'profil')"); vp = await ev("replaceView(0, true)")
      check("B : avec une douleur, les exercices en plus la ménagent tous", len(vp["out"]) >= 1 and await ev(f"{json.dumps([r['id'] for r in vp['out']])}.every(id => !exRisk(id))"), [r["id"] for r in vp["out"]])
      await ev("painRemove('coude'); S.rpAll = false; closeSheet()"); await wait(150)
      # sa salle n'a rien : « Aucun dans ta salle », puis « conseillé » sur le meilleur des autres
      ve = await ev("(() => { const g = exFaisable; exFaisable = () => false; try { return [replaceView(0), replaceView(0, true)]; } finally { exFaisable = g; } })()")
      check("B : sa salle n'a rien → 0 dans sa salle, et « conseillé » va au meilleur des autres", ve[0]["gym"] == 0 and ve[0]["sug"] == [] and len(ve[1]["out"]) >= 1
            and ve[1]["out"][0]["why"] is not None and all(r["why"] is None for r in ve[1]["out"][1:]), [(r["id"], r["why"]) for r in ve[1]["out"][:3]])

      # ---------- I. sombre (2 écrans) ----------
      await ev("painAgree(); painAdd('epaule', 2, 'profil')")
      await ev("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); render(); document.querySelectorAll('.toast').forEach(x => x.remove())"); await wait(200)  # sans la bulle « Remplacé par … » de la section J
      await start("Pecs/Dos"); await ev("rpOpen(0)"); await wait(350); await shot("03_c6_douleur_sombre.png")
      await ev("closeSheet(); S.tab = 'douleurs'; render()"); await wait(250); await shot("08_mes_douleurs_sombre.png")
      check("0 erreur JavaScript", not errs, errs[:3])
    await b.close()
  finally: srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
  sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
