# Calories de la séance (29/11) : les variantes créées depuis la fiche reprennent le calcul de leur exercice d'origine.
# Lancer depuis dev/ après build.py --local : python3 testcalories.py
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8806"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      check("squat 3 × 10 à 100 kg, 80 kg de corps ≈ 72 kcal", round(await J("3 * setKcal('squat', 100, 10, 80, 175)")) == 72, await J("3 * setKcal('squat', 100, 10, 80, 175)"))
      fs = await J("ensureVariant('squat', exVariants('squat').find(v => v.key === 'v_squat_front_squat').key)")
      check("variante créée « Front squat » → calcul du squat", await J(f"JSON.stringify(enInfo('{fs}')) === JSON.stringify(enInfo('squat'))"), fs)
      check("mêmes calories que le squat pour la même série", await J(f"Math.abs(setKcal('{fs}', 60, 8, 80, 175) - setKcal('squat', 60, 8, 80, 175)) < 1e-9"))
      check("exercice inconnu : calcul par défaut", await J("enInfo('inconnu_xyz').m") == "isoUp")
      check("aucune erreur JS", not errs, errs[:2])
      await b.close()
  finally:
    srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
  raise SystemExit(1 if RES["bad"] or not RES["ok"] else 0)
asyncio.run(main())
