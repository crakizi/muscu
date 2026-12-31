# Bloc 2, livraison D (01/12) : les réglages de la séance, valables pour toute l'app. Rangés dans Réglages › Séance le 28/12 (testpagereglages.py).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testreglages.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8837")); SH = f"{D}/shots/reglages/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:220]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def click(sel, wait=250): await pg.click(sel); await pg.wait_for_timeout(wait)
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(600)
      p0 = await J("Store.get('profile')")
      # avant : comportement inchangé par défaut
      check("par défaut : disques jusqu'à 1,25 kg, cran du profil, échauffement hors stats, écran allumé, son, 5 h", await J("[platesList().slice(-1)[0], incOf('squat'), statSets({ sets: [{ w: 40, r: 8, wu: true }, { w: 80, r: 8, wu: false }] }).length, profile().keepAwake !== false, profile().restAlert !== 'vibr', autoCloseH()]") == [1.25, 2.5, 1, True, True, 5])
      await A("ACT.tab({ dataset: { v: 'home' } })") # la roue : en haut à droite de chaque onglet (rangement lot A, 31/12)
      await click("[data-act=rglOpen]"); await click(".rglrow[data-id=seance]"); await click(".rglrow[data-id=barres] .rgl")
      t = await pg.inner_text("#app")
      check("Réglages › Séance : tous les réglages d'avant y sont", all(x in t for x in ["Plus petit disque", "Cran de charge", "Compter l'échauffement", "Garder l'écran allumé", "Fermer si j'oublie", "Barre EZ", "Smith"]), t[:300])
      check("onglet d'où l'on vient allumé (rangement lot A, 31/12 : plus d'onglet Profil)", await J("document.querySelector('#nav .on')?.dataset.v") == "home")
      await pg.screenshot(path=SH + "d-reglages-muscu.png")
      await pg.select_option("select[data-sel=plate]", "2.5"); await pg.wait_for_timeout(150)
      check("plus petit disque 2,5 kg : charge conseillée à la barre +5 kg, disques sans 1,25", await J("[incOf('squat'), incOf('lat_raise_cable'), platesList().includes(1.25), platesFor(105, 20).out]") == [5, 2.5, False, [25, 15, 2.5]])
      await pg.select_option("select[data-sel=plate]", "0.5"); await pg.wait_for_timeout(150)
      check("plus petit disque 0,5 kg : 21 kg sur la barre = 0,5 par côté", await J("platesFor(21, 20).out") == [0.5] and await J("incOf('squat')") == 1)
      await click("[data-act=rgSw][data-v=wustats]")
      check("échauffement dans les stats : compté dans le volume et les records", await J("statSets({ sets: [{ w: 40, r: 8, wu: true }, { w: 80, r: 8, wu: false }] }).length") == 2)
      await click("[data-act=rgSw][data-v=awake]")
      check("écran allumé : désactivable", await J("profile().keepAwake") is False)
      # 06/12 : son et vibration du record (séance de l'app iPhone), allumés par défaut ; depuis le 19/12 dans Profil › Sons et vibrations
      await A("rgGo('repos')"); await click(".rglrow[data-id=sons]"); await click("[data-act=rgMoment]")
      check("Repos › Sons et vibrations", await J("[S.tab, S.rgP]") == ["reglages", "sons"])
      check("record : son et vibration allumés par défaut", await J("[profile().recSnd !== false, profile().recVib !== false, document.querySelector('[data-act=rgSnd][data-k=recSnd]').getAttribute('aria-checked'), document.querySelector('[data-act=rgSnd][data-k=recVib]').getAttribute('aria-checked')]") == [True, True, "true", "true"])
      await click("[data-act=rgSnd][data-k=recSnd]"); await click("[data-act=rgSnd][data-k=recVib]")
      check("record : son et vibration désactivables", await J("[profile().recSnd, profile().recVib]") == [False, False])
      await click("[data-act=rgSnd][data-k=recSnd]")
      check("record : son rallumé, vibration toujours coupée", await J("[profile().recSnd, profile().recVib]") == [True, False])
      await click("[data-act=rgSnd][data-k=alert]")
      check("fin du repos : vibration seule", await J("profile().restAlert") == "vibr")
      await A("rgGo('seance', 'oubli')"); await click("[data-act=rglPick][data-id=oubli][data-v='0']")
      check("fermeture auto : jamais", await J("autoCloseH()") == 0)
      p1 = await J("Store.get('profile')")
      check("profil : seulement des champs ajoutés, rien d'effacé", all(p1.get(k) == v for k, v in p0.items()), [k for k, v in p0.items() if p1.get(k) != v])
      for _ in range(5): await click("[data-act=rglBack]")
      check("« ‹ » revient à l'onglet d'où l'on vient (Accueil)", await J("S.tab") == "home")
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]

asyncio.run(main())
