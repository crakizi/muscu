# Captures du look de la séance (lot 1, 28/12) : python3 -X utf8 tools/captures_look.py avant|apres   (depuis dev/, après build.py --local)
# 390 × 844, clair et sombre, données d'exemple (demo_seed.js). Sortie : dev/shots/seance-look/<avant|apres>_<n>_<scene>_<mode>.png
import os, sys, subprocess, time
from playwright.sync_api import sync_playwright
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); TAG = sys.argv[1] if len(sys.argv) > 1 else "apres"; PORT = int(os.environ.get("PORT", "8791"))
CHROME = os.environ.get("CHROME", "C:/Program Files/Google/Chrome/Application/chrome.exe"); OUT = os.path.join(D, "shots", "seance-look"); os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
SET = "(i, n) => updW(o => { const e = o.ex[i]; for (let k = 0; k < n; k++) e.sets.push({ w: i ? 60 : 82.5, r: i ? 12 : 6, wu: false, t: Date.now() }); })"
try:
  time.sleep(1.5)
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    for mode in ("sombre", "clair"):
      pg = b.new_page(viewport={"width": 390, "height": 844}, locale="fr-FR"); pg.set_default_timeout(60000); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); pg.wait_for_timeout(800)
      pg.evaluate("document.querySelector('.langgo') && document.querySelector('.langgo').click()"); pg.wait_for_timeout(600)
      pg.add_script_tag(path=f"{D}/demo_seed.js"); pg.evaluate("demoSeed()"); pg.evaluate(f"localStorage.setItem('muscu_theme', '{mode}')"); pg.reload(); pg.wait_for_timeout(900)
      n = [0]
      def shot(name):
        n[0] += 1; pg.wait_for_timeout(350); pg.screenshot(path=os.path.join(OUT, f"{TAG}_{n[0]}_{name}_{mode}.png"))
      A = lambda js: (pg.evaluate(js), pg.wait_for_timeout(250))
      A("(() => { const w = liveWorkout(); if (w) Store.del(w._id); ACT.tab({ dataset: { v: 'workout' } }); })()"); shot("onglet")
      A("document.querySelector('[data-act=startW]').click()"); pg.wait_for_timeout(500)
      A("document.querySelector('#sheet [data-act=closeSheet]') && closeSheet()")
      A(f"({SET})(0, 2); render()"); A("restStop()"); shot("serie-en-cours")
      A("document.querySelector('[data-act=svCell][data-i=\"0\"][data-r=\"2\"]').click()"); shot("clavier")
      A("ACT.svPadClose && ACT.svPadClose()"); A("restStart(liveWorkout().ex[0].id, false)"); pg.wait_for_timeout(1200); shot("barre-de-repos")
      A("restStop(); ssLinkLive(0, 1); render()"); A(f"({SET})(1, 2); render()"); A("window.scrollTo(0, 0)"); shot("superset")
      A("restStart(liveWorkout().ex[0].id, false)"); pg.wait_for_timeout(1200); shot("superset-repos"); A("restStop()")
      A("(() => { const w = liveWorkout(); if (w) Store.del(w._id); render(); })()")
      print(mode, n[0], "captures", "erreurs JS :", errs[:3]); pg.close()
    b.close()
finally:
  srv.terminate()
