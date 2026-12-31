# Historique (point 4, décidé avec Vuthy le 29/11) : fiche exercice à 2 onglets (Exercice / Historique : record, courbe du 1RM,
# toutes les séances avec ▲＝▼) ; Progrès à 3 onglets (Corps / Exercices / Séances : toutes les séances par mois, sans limite,
# records battus, calendrier du mois).
# Lancer depuis dev/ après build.py --local : python3 testhistorique.py
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8809")); SH = f"{D}/shots/historique/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# 40 séances de plus, une tous les 4 jours avant les données d'exemple : élévations latérales qui montent puis stagnent
OLD = """(() => { const day = 86400000, t0 = Date.now() - 40 * day; for (let k = 0; k < 40; k++) { const start = t0 - (k + 1) * 4 * day, w = 5 + Math.min(k, 20) * 0.25;
  Store.set('w-' + start, { live: false, name: k % 2 ? 'Bras' : 'Pecs/Dos', start, end: start + 3900000, warm: {}, notes: '',
    ex: [{ id: 'lat_raise_cable', sets: [{ w: 40 - w, r: 8, rir: 1, wu: false, t: start + 60000 }, { w: 40 - w, r: 7, rir: 1, wu: false, t: start + 240000 }] }] }); } })()"""
async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.evaluate(OLD); await pg.reload(); await pg.wait_for_timeout(600)
      nW = await J("workouts().filter(w => !w.live).length")
      # 1) calculs : record, courbe, ▲＝▼, séance en cours exclue
      await pg.evaluate("ACT.startW({dataset:{v:'Bras'}}); S.tab = 'workout'; render()"); await pg.wait_for_timeout(300)
      ex0 = await J("liveWorkout().ex[0].id")
      await pg.evaluate("updW(o => { o.ex[0].sets.push({w:99,r:12,rir:1,wu:false,t:Date.now()}); })")
      H = await J(f"exHistInfo('{ex0}', liveWorkout()._id)")
      full = await J(f"exerciseHistory('{ex0}', liveWorkout()._id)")
      best = await J(f"(() => {{ let b = null; exerciseHistory('{ex0}', liveWorkout()._id).forEach(x => x.sets.forEach(s => {{ if (!b || e1rm(s) > e1rm(b)) b = s; }})); return [b.w, b.r]; }})()")
      check("record = meilleure série au 1RM estimé", H["best"] and [H["best"]["w"], H["best"]["r"]] == best, H["best"])
      check("séance en cours exclue (99 kg × 12 absent)", all(s["w"] != 99 for r in H["rows"] for s in r["sets"]))
      check("toutes les séances, plus récente d'abord", len(H["rows"]) == len(full) and all(H["rows"][k]["date"] >= H["rows"][k + 1]["date"] for k in range(len(H["rows"]) - 1)))
      check("courbe : un point par séance, du plus ancien au plus récent", len(H["pts"]) == len(full) and H["pts"][0]["date"] <= H["pts"][-1]["date"])
      g = await J(f"(() => {{ const h = exHistInfo('{ex0}', liveWorkout()._id).rows; return h.map((r, k) => h[k + 1] ? histVerdict(r.sets, h[k + 1].sets) : null); }})()")
      check("▲＝▼ = verdict de la séance fantôme, rien pour la plus ancienne", g[-1] is None and all(v in (1, 0, -1) for v in g[:-1]), g[:6])
      lat = await J("exHistInfo('lat_raise_cable').rows.map(r => r.g)")
      check("même charge, mêmes reps → ＝ ; charge montée → ▲ ; plus ancienne → rien", lat[-1] is None and lat[-2] == 0 and 1 in lat, lat[-4:])
      # 2) records battus : la 1re fois ne compte pas
      recs = await J("(() => { const r = workoutRecords(), ws = workouts().filter(w => !w.live); return [r[ws[ws.length - 1]._id], ws.filter(w => r[w._id] > 0).length]; })()")
      check("la toute première séance : aucun record", recs[0] == 0, recs)
      check("des séances avec des records battus", recs[1] > 0, recs)
      # 3) fiche web : onglets Exercice / Historique
      await pg.evaluate("ACT.exInfo({dataset:{v: liveWorkout().ex[0].id, i: '0'}})"); await pg.wait_for_timeout(400)
      tabs = await pg.locator(".sheet .segtabs button").all_inner_texts()
      check("fiche : 2 onglets Exercice / Historique", tabs == ["Exercice", "Historique"], tabs)
      check("fiche : Exercice ouvert au départ", await pg.locator(".sheet .extp[data-p=ex]").is_visible() and not await pg.locator(".sheet .extp[data-p=hist]").is_visible())
      await pg.locator(".sheet [data-act=exTab][data-v=hist]").click(); await pg.wait_for_timeout(250)
      hp = pg.locator(".sheet .extp[data-p=hist]")
      # bloc 3, livraison C (03/12) : la carte « Record » devient « Records personnels » ; 2 dernières séances, puis « Toutes les séances (N) › »
      check("Historique : records personnels + courbe + 2 dernières séances, puis toutes", await hp.is_visible() and "Records personnels" in await hp.inner_text() and await hp.locator("svg.rmcurve").count() == 1
        and await hp.locator(".hrow").count() == min(2, len(full)) and (len(full) <= 2 or await hp.locator("[data-act=hcAll]").count() == 1))
      if len(full) > 2:
        await hp.locator("[data-act=hcAll]").click(); await pg.wait_for_timeout(200)
        check("« Toutes les séances › » : une ligne par séance", await hp.locator(".hrow").count() == len(full), await hp.locator(".hrow").count())
      await pg.locator(".sheet").screenshot(path=SH + "fiche_historique.png")
      await pg.evaluate("document.documentElement.classList.add('dark')"); await pg.wait_for_timeout(150); await pg.locator(".sheet").screenshot(path=SH + "fiche_historique_sombre.png")
      await pg.evaluate("document.documentElement.classList.remove('dark')")
      await pg.locator(".sheet [data-act=exTab][data-v=ex]").click(); await pg.wait_for_timeout(200)
      check("retour à Exercice : variantes et mannequin toujours là", await pg.locator(".sheet .extp[data-p=ex]").is_visible() and await pg.locator(".sheet .extp[data-p=ex] [data-act=exEq]").count() > 0)
      await pg.evaluate("closeSheet(); Store.del(liveWorkout()._id)"); await pg.wait_for_timeout(200)
      # onglet Séance : la liste « Historique » est retirée (choix A de Vuthy, 29/11), « Démarrer » reste
      await pg.evaluate("S.tab = 'workout'; render()"); await pg.wait_for_timeout(300)
      check("onglet Séance : plus de liste « Historique », « Démarrer » toujours là",
        await pg.locator("#app .card h2", has_text="Historique").count() == 0 and await pg.locator("#app [data-act=openHist]").count() == 0 and await pg.locator("#app [data-act=startW]").count() > 0)
      # 4) Mes progrès (rangement du 31/12, lot B) : 3 onglets Force / Corps / Séances, Force par défaut
      await pg.evaluate("S.tab = 'progress'; S.progTab = null; render()"); await pg.wait_for_timeout(500)
      t3 = await pg.locator("#app .pptabs button").all_inner_texts()
      check("Mes progrès : 3 onglets Force / Corps / Séances", t3 == ["Force", "Corps", "Séances"], t3)
      check("Force : « Mes records » puis une ligne par exercice", await pg.locator("#app .pprec").count() == 1 and await pg.locator("#app .ppxrow").count() > 0)
      await pg.locator("#app [data-act=ppSec][data-v=corps]").click(); await pg.wait_for_timeout(400)
      check("Corps : poids et calories (pas la progression)", await pg.locator("#chW").count() == 1 and await pg.locator("#chK").count() == 1 and await pg.locator("#chE").count() == 0)
      # bloc 3 (03/12) : les anciennes cartes restent à un tap (« Tous mes exercices › », « Détail › », « Tous les records › »)
      await pg.evaluate("S.progSub = 'exos'; render()"); await pg.wait_for_timeout(400); n_che = await pg.locator("#chE").count()
      await pg.evaluate("S.progSub = 'semaine'; render()"); await pg.wait_for_timeout(300); n_vol = await pg.locator("#app .pgvol").count()  # livraison D : séries par muscle
      await pg.evaluate("S.progSub = 'records'; render()"); await pg.wait_for_timeout(300); has_rec = "Records" in await pg.inner_text("#app")
      await pg.evaluate("S.progSub = null; render()"); await pg.wait_for_timeout(300)
      check("anciennes cartes à un tap : progression (#chE), volume (séries par muscle), records", n_che == 1 and n_vol == 1 and has_rec, [n_che, n_vol, has_rec])
      await pg.locator("#app [data-act=ppSec][data-v=seances]").click(); await pg.wait_for_timeout(400)
      rows = await pg.locator("#app .entry[data-act=openHist]").count()
      check(f"Séances : toutes ({nW}), sans limite de 30", rows == nW and nW > 30, f"{rows}/{nW}")
      heads = await pg.locator("#app .mhead").all_inner_texts()
      months = await J("[...new Set(workouts().filter(w => !w.live).map(w => monthOf(w.start)))].length")
      check("regroupées par mois (« Novembre 2026 · 12 séances »)", len(heads) == months and all(" · " in h and "séance" in h.lower() for h in heads), heads[:2])
      check("records battus affichés sur des lignes", await pg.locator("#app .recn").count() > 0)
      await pg.screenshot(path=SH + "progres_seances.png")
      await pg.evaluate("document.documentElement.classList.add('dark')"); await pg.wait_for_timeout(150); await pg.screenshot(path=SH + "progres_seances_sombre.png"); await pg.evaluate("document.documentElement.classList.remove('dark')")
      await pg.locator("#app .entry[data-act=openHist]").first.click(); await pg.wait_for_timeout(300)
      st = await pg.locator("#app").inner_text() # une page depuis le 23/12 (« Modifier », modifseance.js)
      check("un tap ouvre la séance (séries, kg soulevés, kcal)", "Modifier" in st and "kg soulevés" in st and "kcal" in st)
      await pg.locator("#app [data-act=mfBack]").click(); await pg.wait_for_timeout(200)
      # 5) calendrier du mois : toujours affiché dans Séances depuis le rangement du 31/12 (lot B), sans bouton liste / calendrier
      await pg.evaluate("S.tab = 'progress'; S.progTab = 'seances'; S.progSub = null; S.pfMonth = null; render(); window.scrollTo(0, 0)"); await pg.wait_for_timeout(400)
      check("› bloqué au mois en cours", not await pg.locator("#app [data-act=pfNav][data-v='1']").is_enabled())
      mk = await J("monthOf(workouts().filter(w => !w.live)[0].start)") # le mois de la dernière séance : le 1er du mois, le mois en cours est vide (01/01/2027)
      await pg.evaluate(f"S.pfMonth = '{mk}'; render()"); await pg.wait_for_timeout(200)
      exp = await J(f"[...new Set(workouts().filter(w => !w.live && monthOf(w.start) === '{mk}').map(w => dateKey(new Date(w.start))))].length")
      check("calendrier : jours d'entraînement en couleur", await pg.locator("#app .pfc.ses").count() == exp and exp > 0, f"{exp} jours")
      check("calendrier puis liste sur la même page", await pg.locator("#app .pfcal").count() == 1 and await pg.locator("#app .mhead").count() > 0)
      await pg.screenshot(path=SH + "calendrier.png")
      await pg.evaluate("document.documentElement.classList.add('dark')"); await pg.wait_for_timeout(150); await pg.screenshot(path=SH + "calendrier_sombre.png"); await pg.evaluate("document.documentElement.classList.remove('dark')")
      await pg.locator("#app .pfc.ses").first.click(); await pg.wait_for_timeout(300)
      check("tap sur un jour = ce jour choisi", bool(await J("S.pfDay")), await J("S.pfDay"))
      await pg.locator("#app [data-act=pfNav][data-v='-1']").click(); await pg.wait_for_timeout(250)
      check("‹ mois précédent, puis › possible", await J("S.pfMonth") < mk and await pg.locator("#app [data-act=pfNav][data-v='1']").is_enabled())
      check("aucune erreur JS", not errs, errs[:2])
      await b.close()
  finally:
    srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
asyncio.run(main())
