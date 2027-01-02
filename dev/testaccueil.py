# Bloc 2, livraison A (01/12) : barre Accueil · Nutrition · Séance · Progrès · Explorer, Accueil « Aujourd'hui »,
# page Amis, Explorer. Maquettes accueil-valide et accueil-scanner-finir (décidées avec Vuthy le 30/11).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testaccueil.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8831")); SH = f"{D}/shots/accueil/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# faux amis (test seulement) : la forme des données de friends.js (branche sec/amis) — FR, frOn, frFriends, frMeId
FAKE_FR = """(() => { window.FR = { me: { pseudo: 'vuthy' }, links: [], people: { u1: { user_id: 'u1', pseudo: 'Léo' }, u2: { user_id: 'u2', pseudo: 'Sarah' } }, mine: [],
  shares: { u1: [{ id: 's1', kind: 'workout', title: 'Push A', summary: '2 records', created_at: '2026-12-01T10:00:00Z' }],
            u2: [{ id: 's2', kind: 'recipe', title: 'Wrap 42 g protéines', summary: '', created_at: '2026-12-01T11:00:00Z' },
                 { id: 's3', kind: 'diet', title: 'Sèche douce', summary: '', created_at: '2026-11-29T11:00:00Z' }] }, loaded: true };
  window.frOn = () => true; window.frFriends = () => [FR.people.u1, FR.people.u2]; window.frMeId = () => 'me'; render(); return true; })()"""
NOFR = "(() => { delete window.FR; window.frOn = undefined; window.frFriends = undefined; render(); return true; })()"

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:200]}"
      async def txt(sel="#app"): return await pg.inner_text(sel) if await pg.locator(sel).count() else ""
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def click(sel, wait=300): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def shot(n): await pg.screenshot(path=SH + n)
      base = f"http://localhost:{PORT}/index.local.html"

      # ---------- premier lancement, aucune donnée ----------
      await pg.goto(base); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500); await pg.add_init_script("window.addEventListener('load', () => { try { if (!sndCfg().voiceAsked) setSndKeys({ voiceAsked: true }); } catch (e) {} })"); await pg.reload(); await pg.wait_for_timeout(300)  # la question de la voix (une seule fois, fin de séance) est hors sujet ici
      t0 = await txt()
      check("vide : l'app s'ouvre sur l'Accueil « Aujourd'hui »", await J("S.tab") == "home" and "Aujourd" in t0, t0[:80])
      check("vide : ni NaN ni undefined", "NaN" not in t0 and "undefined" not in t0, t0[:300])
      check("vide : pas de ligne « à finir vite »", await pg.locator(".hff-r").count() == 0)
      check("vide : plus de Communauté ni de ligne d'ami (nouvel accueil, 29/12)", await pg.locator(".hcom, .hfr").count() == 0)
      check("premier lancement : « Découvre un programme » → Explorer (cahier du 29/12 : aucun programme choisi)", await J("homeSession(todayKey()).kind") == "next" and await pg.locator(".hs2[data-st=vide] [data-v=explore]").count() >= 1, await J("homeSession(todayKey())"))
      keys0 = await J("Object.keys(JSON.parse(localStorage.getItem('muscu_v1')||'{}')).sort()")

      # ---------- jeu de données réaliste ----------
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.evaluate("Store.set('fridgecfg', { on: true, look: true, ac: true })"); await pg.reload(); await pg.wait_for_timeout(700)
      keysA = await J("Store.ids('').sort()")

      # ===== A1 : barre d'onglets =====
      nav = await J("[...document.querySelectorAll('#nav button')].map(b => [b.dataset.v, b.innerText.trim()])")
      check("barre : Accueil · Nutrition · Séance · Communauté · Explorer, plus de Profil (31/12)", [n[1] for n in nav] == ["Accueil", "Nutrition", "Séance", "Communauté", "Explorer"], nav)
      check("barre : plus de bouton Scanner ni Cuisine", await pg.locator("#nav .scanbtn, #nav [data-act=scanHub], #nav [data-v=fridge]").count() == 0)
      check("barre : icône Explorer (trait 2 px)", await J("!!document.querySelector('#nav [data-v=explore] svg [stroke-width=\"2\"]')"))
      check("Accueil allumé", await J("document.querySelector('#nav .on')?.dataset.v") == "home")
      await click("#nav [data-v=nutrition]")
      check("Nutrition s'ouvre côté Journal par défaut", await J("S.tab") == "today")
      seg = await J("[...document.querySelectorAll('.nseg button')].map(b => [b.dataset.v, b.innerText.trim(), b.classList.contains('on')])")
      check("sélecteur « Journal | Cuisine » en haut, Journal allumé", seg == [["today", "Journal", True], ["fridge", "Cuisine", False]], seg)
      check("onglet Nutrition allumé", await J("document.querySelector('#nav .on')?.dataset.v") == "nutrition")
      await click(".nseg [data-v=fridge]")
      t = await txt()
      check("côté Cuisine = l'ancien onglet Cuisine (3 sous-onglets, frigo 3D en mode large)", await J("S.tab") == "fridge" and all(x in t for x in ["Frigo", "Ma semaine", "Courses"]) and await J("document.getElementById('app').classList.contains('wide')"), t[:120])
      check("côté Cuisine : Nutrition reste allumé", await J("document.querySelector('#nav .on')?.dataset.v") == "nutrition")
      await shot("a1-nutrition-cuisine.png")
      await click("#nav [data-v=workout]"); await click("#nav [data-v=nutrition]")
      check("Nutrition se souvient du dernier côté (Cuisine)", await J("S.tab") == "fridge")
      await pg.reload(); await pg.wait_for_timeout(500); await click("#nav [data-v=nutrition]")
      check("… même après avoir rouvert l'app", await J("S.tab") == "fridge")
      await click(".nseg [data-v=today]")
      check("retour côté Journal", await J("S.tab") == "today")
      await J("(() => { ACT.tab({ dataset: { v: 'fridge' } }); return 1; })()")
      check("ancien lien « fridge » → Nutrition côté Cuisine", await J("S.tab") == "fridge" and await J("document.querySelector('#nav .on')?.dataset.v") == "nutrition")
      check("glisser : les vues dans l'ordre de la barre (rangement lot A, 31/12)", await J("SWIPE_TABS") == ["home", "today", "fridge", "workout", "amis", "explore"], await J("SWIPE_TABS"))
      for v, lab, on in [("coach", "Coach", "home"), ("profile", "Profil ouvert depuis le Coach, lui-même ouvert depuis la Cuisine (lots A et B : le dernier vrai onglet)", "nutrition")]:
        await J(f"(() => {{ ACT.tab({{ dataset: {{ v: '{v}' }} }}); return 1; }})()")
        check(f"{lab} : {on} allumé", await J("document.querySelector('#nav .on')?.dataset.v") == on)
      await click("#nav [data-v=home]")

      # ===== A2 : Accueil =====
      H = await J("homeData()")
      tk = await J("todayKey()"); tot = await J(f"dayTotals('{tk}')"); T = await J(f"tDay('{tk}')")
      check("carte calories : kcal restantes = objectif − mangé", H["kcal"]["left"] == round(T["kcal"] - tot["kcal"]), [H["kcal"], T["kcal"], tot["kcal"]])
      check("carte calories : 3 macros (consommé / objectif)", [m["k"] for m in H["mac"]] == ["p", "c", "f"] and H["mac"][0]["v"] == round(tot["p"]) and H["mac"][0]["goal"] == round(T["p"]), H["mac"])
      t = await txt()
      check("titre « Aujourd'hui », l'icône du coach ou Kettle (le Profil est un onglet)", "Aujourd" in t and (await pg.locator(".hhead [data-v=coach]").count() == 1) != (await pg.locator("#app .hk-k").count() == 1) and await pg.locator(".hhead [data-v=profile]").count() == 0)
      check("carte calories : kcal restantes en grand et anneau en parts de couleur", f"{H['kcal']['left']:,}".replace(",", " ") in t.replace(" ", " ").replace("\xa0", " ") and await pg.locator(".hcal .hn2-arc").count() >= 1, t[:200])
      check("bouton scanner dans la carte (même action que l'ancien bouton central)", await pg.locator(".hcal [data-act=scanHub]").count() == 1)
      check("prochain repas : le plat du plan si on est le bon jour, sinon le repas suivant", bool(H["next"]) and H["next"]["meal"] in ["Déjeuner", "Collation", "Dîner"], H["next"])
      check("« Prochain repas » pour tous retiré : le plat prévu seulement avec une diète (29/12)", await pg.locator(".hcal-next").count() == (1 if (H["next"] or {}).get("dish") else 0), H["next"])
      await click(".hn2-add"); check("… ＋ : la feuille Ajouter s'ouvre", await J("S.sheet === addSheet")); await J("(() => { closeSheet(); return 1; })()")
      check("ligne séance : bord Muscu, une ligne", await pg.locator(".hsea[data-u=muscu]").count() == 1)
      await J("(() => { fgCfgSet({ ac: false }); render(); return 1; })()"); H = await J("homeData()")
      check("« à finir vite » absente tant qu'elle n'est pas choisie (Profil › Frigo)", H["fin"] is None and await pg.locator(".hff-r").count() == 0, H["fin"])
      await J("(() => { fgCfgSet({ ac: true }); render(); return 1; })()"); H = await J("homeData()")
      check("ligne « à finir vite » (3 aliments dans le jeu) avec Idées", H["fin"] and H["fin"]["n"] == 3 and await pg.locator(".hff-r[data-u=cuisine] [data-sub=recettes]").count() == 1, H["fin"])
      check("« à finir vite » : le plus urgent d'abord (épinards aujourd'hui)", "pinards" in (H["fin"] or {}).get("txt", "") and (H["fin"]["txt"].index("pinards") < H["fin"]["txt"].index("poulet")), (H["fin"] or {}).get("txt"))
      check("« Ta semaine » (remplace les 3 tuiles, 04/12) : Séances, Records, Poids moy.", await J("[...document.querySelectorAll('.hwk-c')].map(c => c.dataset.k)") == ["seances", "records", "poids"])
      wav = await J("(() => { const m = weekKey(parseKey(todayKey())), v = []; for (let x = m; x <= todayKey(); x = addDays(x, 1)) { const w = +(Store.get('d-' + x)?.weight || 0); if (w) v.push(w); } return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; })()")
      check("Poids moy. = moyenne des pesées depuis lundi", H["wnum"]["w"]["avg"] == wav, [H["wnum"]["w"], wav])
      wk = await J("(() => { const ws = weekKey(parseKey(todayKey())); return workouts().filter(w => !w.live && dateKey(new Date(w.start)) >= ws).length; })()")
      check("Séances = séances faites cette semaine", H["wnum"]["done"] == wk, [H["wnum"], wk])
      check("pas de ligne d'ami tant que les Amis ne sont pas actifs", await pg.locator(".hfr").count() == 0)
      check("les 4 grandes tuiles ont disparu", await pg.locator(".dsh-tile").count() == 0)
      await shot("a2-accueil.png")
      await click(".hwk-c[data-k=poids]"); check("tap Poids moy. → Progrès › Corps", await J("[S.tab, S.progTab]") == ["progress", "corps"])
      await click("#nav [data-v=home]"); await click(".hwk-c[data-k=seances]"); check("tap Séances → Progrès › Séances", await J("[S.tab, S.progTab]") == ["progress", "seances"])
      await click("#nav [data-v=home]"); await click(".hwk-c[data-k=records]"); check("tap Records → écran Records de Progrès", await J("[S.tab, S.progTab, S.progSub]") in (["progress", "exos", "records"], ["progress", "force", "records"]))  # lot B (31/12) : « exos » s'appelle « force »
      await click("#nav [data-v=home]"); await click(".hcal .hcal-big"); check("tap sur la carte → Nutrition (Journal)", await J("S.tab") == "today")
      await click("#nav [data-v=home]"); await click(".hff-r [data-sub=recettes]")
      check("« Idées » → page Recettes", await J("S.tab") == "recettes")
      first = await J("(() => { const el = document.querySelector('.rcrow b'); return el ? el.textContent : ''; })()")
      check("… recettes qui utilisent les aliments à finir d'abord", "pinards" in first or "Poulet" in first, first)
      await click("#nav [data-v=home]")
      # séance : 4 cas
      S1 = (await J("homeData()"))["sea"]
      check("séance prévue (ou repos) : jamais vide", S1["kind"] in ["next", "repos", "fait"] and S1["title"], S1)
      nx = await J("homeNextSession()")
      check("prochaine séance dans l'ordre : celle après la dernière faite", nx and nx["name"] in await J("Object.keys(program())") and nx["name"] != "Séance libre", nx)
      await J("(() => { const D = {}; for (let i = 0; i < 7; i++) D[i] = 'muscu'; Store.set('profile', Object.assign({}, profile(), { weekPlan: [0,1,2,3,4,5,6].map(() => 'muscu') })); return 1; })()")
      wtoday = await J("workouts().some(w => !w.live && dateKey(new Date(w.start)) === todayKey())")
      S2 = (await J("homeData()"))["sea"]
      check("jour de séance : « Séance · nom » + Commencer", wtoday or (S2["kind"] == "next" and S2["btn"] == "Commencer" and nx["name"] in S2["title"]), S2)
      if not wtoday:
        await click(".hsea [data-start]")
        check("« Commencer » démarre la séance et ouvre Séance", await J("[S.tab, !!liveWorkout(), liveWorkout() && liveWorkout().name]") == ["workout", True, nx["name"]])
        await click("#nav [data-v=home]")
        S3 = (await J("homeData()"))["sea"]
        check("séance en cours : « Reprendre »", S3["kind"] == "live" and S3["btn"] == "Reprendre", S3)
        check("point « • » sur Séance pendant la séance", "•" in await J("document.querySelector('#nav [data-v=workout]').innerText"))
        await J("(() => { updW(w => { w.ex[0].sets.push({ w: 10, r: 8, rir: 1, wu: false, t: Date.now() }); }); ACT.finishW(); return 1; })()"); await pg.wait_for_timeout(200)
        S4 = (await J("homeData()"))["sea"]
        check("séance déjà faite aujourd'hui : « Séance faite ✓ »", S4["kind"] == "fait" and "✓" in S4["title"], S4)
      await J("(() => { Store.set('profile', Object.assign({}, profile(), { weekPlan: ['repos','repos','repos','repos','repos','repos','repos'].map((x, i) => i === (new Date().getDay() + 7) % 7 ? 'muscu' : 'repos') })); workouts().filter(w => !w.live && dateKey(new Date(w.start)) === todayKey()).forEach(w => Store.del ? Store.del(w._id) : Store.set(w._id, null)); return 1; })()")
      S5 = (await J("homeData()"))["sea"]
      check("jour de repos : « Repos · prochaine séance demain »", S5["kind"] == "repos" and "demain" in S5["sub"], S5)
      await J("(() => { Store.set('fridge', { items: [] }); return 1; })()"); await pg.wait_for_timeout(100)
      check("jour sans rien à finir : la ligne n'existe pas", await pg.locator(".hff-r").count() == 0)

      # ===== A4 : Explorer =====
      await click("#nav [data-v=explore]")
      t = await txt()
      check("Explorer : titre, recherche « Programmes, diètes, recettes… »", "Explorer" in t and await J("document.querySelector('#xq')?.placeholder") == "Programmes, diètes, recettes…")
      rows = await J("[...document.querySelectorAll('.xrow h3')].map(h => h.textContent.trim())")
      check("rangées réelles : Diètes, Recettes, Programmes", rows == ["Diètes", "Recettes", "Programmes"], rows)
      check("Programmes : « Fait pour moi » (générateur) tant que le catalogue n'existe pas", await pg.locator(".xrow [data-act=genOpen]").count() == 1)
      check("Recettes : les 5 recettes du jeu d'essai", await pg.locator(".xrow .xcard[data-act=fiOpen]").count() == 5)
      check("rangées qui défilent (horizontal)", await J("getComputedStyle(document.querySelector('.xscroll')).overflowX") == "auto")
      check("le glisser dans une rangée ne change pas d'onglet", await J("swipeBlocked(document.querySelector('.xscroll .xcard')) || document.querySelector('.xscroll').scrollWidth <= document.querySelector('.xscroll').clientWidth"))
      check("plus de lien « 👥 Amis › » en bas (rangement lot A : l'onglet Communauté est dans la barre)", await pg.locator(".xamis").count() == 0)
      await shot("a4-explorer.png")
      await pg.fill("#xq", "bolo"); await pg.wait_for_timeout(250)
      r = await txt("#xres")
      check("recherche : trouve « Bolognaise maison »", "Bolognaise" in r and "Lentilles" not in r, r[:120])
      await pg.fill("#xq", "programme"); await pg.wait_for_timeout(250)
      check("recherche : « programme » trouve le générateur", "Fait pour moi" in await txt("#xres"))
      await pg.fill("#xq", "zzzz"); await pg.wait_for_timeout(250)
      check("recherche sans résultat : le dire", "Rien" in await txt("#xres"))
      await pg.fill("#xq", ""); await pg.wait_for_timeout(250)
      await click(".xcard[data-act=fiOpen] >> nth=0")
      check("tap sur une recette → sa fiche (portions)", await J("S.tab") == "recette" and "portions" in (await txt()).lower())
      await click("[data-act=fiBack]")

      # ===== A3 : Amis =====
      await A("ACT.tab({ dataset: { v: 'explore' } }); ACT.tab({ dataset: { v: 'amis' } })") # un ancien lien vers « amis »
      t = await txt()
      check("page Amis : titre « Communauté » et icônes du haut, plus l'ancien en-tête Profil à trois parties (rangement lot A)", await J("S.tab") == "amis" and await txt(".tth-h") == "Communauté" and await pg.locator("#app .tth .tpi-row").count() == 1 and await pg.locator(".pfseg").count() == 0 and await pg.locator("[data-act=amisBack]").count() == 0)
      check("Amis pas actifs : état vide honnête (« Bientôt, ajoute tes amis », 31/12)", "Bientôt, ajoute tes amis" in t and await pg.locator(".amcard").count() == 0, t[:200])
      check("Amis pas actifs : pas de « ＋ Inviter » qui ne marcherait pas", await pg.locator("[data-act=frInvite]").count() == 0)
      check("page Amis ouverte depuis Explorer : l'onglet Communauté est allumé (31/12)", await J("document.querySelector('#nav .on')?.dataset.v") == "amis")
      await shot("a3-amis-vide.png")
      await click("#nav [data-v=explore]"); check("la barre ramène à Explorer", await J("S.tab") == "explore")
      # adaptateur prêt pour friends.js (faux amis injectés par le test seulement)
      await J(FAKE_FR)
      feed = await J("amisFeed()")
      check("adaptateur : partages de tous les amis, les plus récents d'abord", [f["id"] for f in feed] == ["s2", "s1", "s3"] and feed[1]["who"] == "Léo", feed)
      await click("#nav [data-v=home]")
      check("Accueil : la ligne de l'ami (le dernier partage, avec 👏) dès que les amis existent", await pg.locator(".hff .hfr").count() == 1)
      await shot("a2b-accueil-avec-amis-TEST.png")
      check("Accueil : le raccourci Amis apparaît avec la partie Amis", await pg.locator(".hsc [data-act=amisOpen]").count() == 1)
      await click(".hsc [data-act=amisOpen]")
      check("Tout voir › → page Amis : cartes + pastilles Tout/Séances/Recettes/Diètes/Programmes/Astuces", await pg.locator(".amcard").count() == 3 and await J("[...document.querySelectorAll('.amchips .chip')].map(c => c.textContent.trim())") == ["Tout", "Séances", "Recettes", "Diètes", "Programmes", "Astuces"])
      await click(".amchips [data-v=recipe]")
      check("filtre Recettes", await pg.locator(".amcard").count() == 1 and "Wrap" in await txt())
      check("étiquette de type en couleur de l'univers", await pg.locator(".amcard[data-u=cuisine] .amtag").count() == 1)
      await click(".amchips [data-v=all]")
      await shot("a3b-amis-avec-amis-TEST.png")
      await J(NOFR)

      # ===== relecture finale (01/12) : chaque point reproduit avant d'être corrigé =====
      await A("ACT.tab({ dataset: { v: 'today' } }); S.day = addDays(todayKey(), -1); ACT.tab({ dataset: { v: 'home' } })")
      await click(".hn2-add")
      check("relecture : « ＋ » de l'Accueil note aujourd'hui même si le Journal montrait hier", await J("S.day") == await J("todayKey()"), await J("S.day"))
      await A("closeSheet()")
      check("relecture : le scanner de la carte vise aujourd'hui aussi", await J("document.querySelector('.hcal [data-act=scanHub]').dataset.home") == "1")
      await A("S.czUrgent = true; S.tab = 'workout'; render()")
      check("relecture : le tri « à finir vite » ne reste pas actif après la Cuisine", await J("S.czUrgent") is False)
      await A("(() => { const t0 = Math.max(Date.now() - 3600e3, new Date().setHours(0, 0, 1, 0)), id = 'w-' + t0; Store.set(id, { live: false, name: 'Bras', start: t0, ex: [{ id: 'cable_crunch', sets: [{ w: 10, r: 10, wu: false }] }] }); })()")
      sea = await J("homeSession(todayKey())")
      check("relecture : séance faite sans heure de fin : pas de « 0 min »", sea["kind"] == "fait" and "0 min" not in sea["sub"], sea)
      await A("workouts().filter(w => !w.live && !w.end && dateKey(new Date(w.start)) === todayKey()).forEach(w => Store.del(w._id))")
      check("relecture : « Commencer » d'une séance qui n'existe plus ne crée pas de séance vide", await J("(() => { tabResolve({ dataset: { v: 'workout', start: 'Séance disparue' } }); return liveWorkout() ? liveWorkout().name : null; })()") is None)
      check("relecture : un type de partage inconnu ne casse pas la page Amis", await J("(() => { window.FR = { shares: { u1: [{ id: 'x', kind: 'constructor', title: 'T' }] } }; window.frOn = () => true; window.frFriends = () => [{ user_id: 'u1', pseudo: 'A' }]; const h = viewAmis(); delete window.FR; window.frOn = undefined; window.frFriends = undefined; return h.includes('ASTUCE'); })()") is True)
      check("Ta semaine : le Poids moy. reste un nombre ou rien (jamais NaN)", (lambda v: v is None or isinstance(v, (int, float)))(await J("homeData().wnum.w.avg")), await J("homeData().wnum.w"))
      await A("ACT.tab({ dataset: { v: 'explore' } })")
      check("relecture : Explorer ne déborde pas sur le côté", await J("document.documentElement.scrollWidth <= innerWidth"), await J("[document.documentElement.scrollWidth, innerWidth]"))
      # ===== inventaire : rien de perdu =====
      await click("#nav [data-v=home]"); await click(".hhead [data-v=coach], .hk [data-v=coach]"); check("Coach joignable (icône de l'Accueil, ou Kettle quand il parle : l'après-midi s'il manque des protéines)", await J("S.tab") == "coach")
      await click("#nav [data-v=home]"); await click("#app .tpi-row [data-act=raProfil]"); check("Profil joignable (la photo en haut à droite, rangement lot A)", await J("S.tab") == "profile")
      await J("(() => { ACT.tab({ dataset: { v: 'today' } }); ACT.openAdd({ dataset: { v: '' } }); return 1; })()"); await pg.wait_for_timeout(200)
      check("Scanner toujours dans « Ajouter » (onglet Scanner)", "Scanner" in await txt("#sheet") or await pg.locator("#sheet [data-v=scan]").count() >= 1)
      await J("(() => { closeSheet(); return 1; })()")
      keysB = await J("Store.ids('').sort()")
      check("Store : aucune clé supprimée ou renommée", set(keysA) <= set(keysB), sorted(set(keysA) - set(keysB)))
      # mode sombre
      await J("(() => { localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); ACT.tab({ dataset: { v: 'home' } }); return 1; })()"); await pg.wait_for_timeout(200)
      await shot("a2c-accueil-sombre.png")
      await J("(() => { localStorage.setItem('muscu_theme', 'clair'); applyTheme(); return 1; })()")
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]
  raise SystemExit(1 if RES["bad"] or not RES["ok"] else 0)

asyncio.run(main())
