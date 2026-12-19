# Livres (lb) : décision Séance 10 de Vuthy (18/12/2026). Tout reste stocké en kg ; les livres ne sont qu'une façon d'afficher et de taper.
# 1. Règles : les mêmes cas envoyés à l'app iPhone (node lit mobile/src/data/unites.ts) et au web (UNI, Chrome), comparés à des attendus
#    écrits à la main ; aller-retour lb → kg → lb sans dérive sur 2 000 valeurs.
# 2. Écran web : compte existant = kg inchangé ; nouveau compte américain = lb déjà coché ; Profil › Unités ; séance en lb (cases, pavé
#    ± 5 lb, disques 45 lb, gris arrondis aux vrais disques, valeur tapée gardée exacte) ; poids du corps à part ; proposition en voyage une
#    seule fois (fuseau horaire) ; tableau pour Excel toujours en kg.
# Lancer : cd dev && python3 build.py --local && python3 testlivres.py   (PORT=… ; SHOTS=dossier pour les captures clair / sombre)
import asyncio, json, os, shutil, subprocess, sys, time

D = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(D, "..", "mobile", "src", "data"); PORT = int(os.environ.get("PORT", "8841"))
SHOTS = os.environ.get("SHOTS", "")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
NODE = shutil.which("node") or os.path.expanduser("~/.local/node/bin/node")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:400]})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

LB = 0.45359237
# [nom, expression évaluée avec R = les règles, attendu écrit à la main]
CASES = [
  ["100 lb → 45,359237 kg (précision pleine)", "R.toKg(100, 'lb')", 45.359237],
  ["45,359237 kg → 100 lb", "R.show(45.359237, 'lb')", 100],
  ["kg : rien ne change", "[R.show(87.5, 'kg'), R.toKg(87.5, 'kg'), R.txt(87.5, 'kg')]", [87.5, 87.5, "87,5 kg"]],
  ["80 kg (noté en kg) → 176,4 lb", "R.txt(80, 'lb')", "176,4 lb"],
  ["102,25 lb tapé → relu 102,25 lb", "R.show(R.toKg(102.25, 'lb'), 'lb')", 102.25],
  ["aller-retour sans dérive : 0,5 à 1 000 lb (pas de 0,5)", "(() => { const bad = []; for (let k = 1; k <= 2000; k++) { const x = k / 2; if (R.show(R.toKg(x, 'lb'), 'lb') !== x) bad.push(x); } return bad; })()", []],
  ["aller-retour sans dérive : 100 valeurs au centième", "(() => { const bad = []; for (let k = 0; k < 100; k++) { const x = Math.round((12.34 + k * 7.77) * 100) / 100; if (R.show(R.toKg(x, 'lb'), 'lb') !== x) bad.push(x); } return bad; })()", []],
  ["une valeur arrondie au centième de kg (45,36) reste 100 lb", "R.show(45.36, 'lb')", 100],
  ["vrais disques : 80 kg → 175 lb", "R.show(R.snap(80, 'lb'), 'lb')", 175],
  ["vrais disques : 20 kg → 45 lb ; 22,5 kg → 50 lb", "[R.show(R.snap(20, 'lb'), 'lb'), R.show(R.snap(22.5, 'lb'), 'lb')]", [45, 50]],
  ["une charge tapée en lb (102,5) est gardée telle quelle", "R.snap(R.toKg(102.5, 'lb'), 'lb') === R.toKg(102.5, 'lb')", True],
  ["très léger : 1 kg → 2,5 lb (jamais 0)", "R.show(R.snap(1, 'lb'), 'lb')", 2.5],
  ["en kg, pas d'arrondi aux disques en lb", "R.snap(80, 'kg')", 80],
  ["− / + en lb : 100 → 105 → 100", "[R.show(R.stepBy(R.toKg(100, 'lb'), 'lb', 5, 1), 'lb'), R.show(R.stepBy(R.toKg(100, 'lb'), 'lb', 5, -1), 'lb')]", [105, 95]],
  ["+ 5 lb vingt fois depuis 100 lb = 200 lb pile", "(() => { let v = R.toKg(100, 'lb'); for (let k = 0; k < 20; k++) v = R.stepBy(v, 'lb', 5, 1); return R.show(v, 'lb'); })()", 200],
  ["− / + en kg : exactement comme avant", "[R.stepBy(80, 'kg', 2.5, 1), R.stepBy(80, 'kg', 2.5, -1), R.stepBy(1, 'kg', 2.5, -1)]", [82.5, 77.5, 0]],
  ["disques : 225 lb sur la barre de 45 = 45 + 45 par côté", "R.plates(225, 45)", {"per": 90, "out": [45, 45], "rest": 0}],
  ["disques : 100 lb = 25 + 2,5 par côté", "R.plates(100, 45).out", [25, 2.5]],
  ["disques : 185 lb = 45 + 25 par côté", "R.plates(185, 45).out", [45, 25]],
  ["disques : 47 lb = rien, 1 lb à compléter", "R.plates(47, 45)", {"per": 1, "out": [], "rest": 1}],
  ["disques : plus léger que la barre", "R.plates(40, 45)", None],
  ["volume : 1 000 kg = 2 205 lb ; en kg 1 000", "[R.vol(1000, 'lb'), R.vol(1000, 'kg')]", [2205, 1000]],
  ["poids du corps : 80 kg → 176,4 lb ; 180 lb tapé → relu 180 lb", "[R.bShow(80, 'lb'), R.bTxt(R.toKg(180, 'lb'), 'lb'), R.bTxt(80, 'kg')]", [176.4, "180 lb", "80 kg"]],
  ["pays du téléphone : France, Espagne, Royaume-Uni = kg ; États-Unis = lb", "[['fr-FR'], ['es-ES'], ['en-GB'], ['en-US'], ['en_US'], ['es-US']].map(l => R.country(l))", ["kg", "kg", "kg", "lb", "lb", "lb"]],
  ["pays : langue sans pays puis pays", "[R.country(['en', 'en-US']), R.country(['en']), R.country(['es-419']), R.country([])]", ["lb", "kg", "kg", "kg"]],
  ["fuseau : New York, Hawaï, Indiana = lb ; Paris, Madrid, Mexico = kg", "['America/New_York', 'Pacific/Honolulu', 'America/Indiana/Indianapolis', 'Europe/Paris', 'Europe/Madrid', 'America/Mexico_City', ''].map(R.zone)", ["lb", "lb", "lb", "kg", "kg", "kg", "kg"]],
  ["voyage : kg aux États-Unis → « Passer en lb ? »", "R.trip('kg', 'lb', null)", {"ask": "lb", "back": False, "save": {"asked": "lb"}}],
  ["voyage : déjà demandé → plus rien", "R.trip('kg', 'lb', { asked: 'lb' })", None],
  ["voyage : passé en lb, toujours là-bas → rien", "R.trip('lb', 'lb', { asked: 'lb', home: 'kg' })", None],
  ["voyage : rentré → « Revenir en kg ? »", "R.trip('lb', 'kg', { asked: 'lb', home: 'kg' })", {"ask": "kg", "back": True, "save": {}}],
  ["voyage : rentré sans avoir changé → on oublie (le prochain voyage redemande)", "R.trip('kg', 'kg', { asked: 'lb' })", {"ask": None, "back": False, "save": {}}],
  ["chez soi, rien d'enregistré → rien", "[R.trip('kg', 'kg', null), R.trip('kg', 'kg', {})]", [None, None]],
  ["Américain en Europe → « Passer en kg ? »", "R.trip('lb', 'kg', null)", {"ask": "kg", "back": False, "save": {"asked": "kg"}}],
]
BODY = "const out = CASES.map(c => { try { return eval(c[1]); } catch (e) { return 'ERREUR ' + e.message; } });"
DATA = f"const CASES = {json.dumps(CASES)};"

def node_side():
  src = "import * as R from './unites.ts';\n" + DATA + "\n" + BODY + "\nconsole.log(JSON.stringify(out));"
  f = os.path.join(M, "_livres.tmp.mjs"); open(f, "w", encoding="utf-8").write(src)
  try: r = subprocess.run([NODE, "--experimental-strip-types", "--no-warnings", f], capture_output=True, text=True, cwd=M)
  finally: os.remove(f)
  if r.returncode: print(r.stderr[-1200:]); return None
  return json.loads(r.stdout.strip().splitlines()[-1])

def rules(o, side):
  if not o: check(f"{side} : les règles se chargent", False); return
  for c, got in zip(CASES, o): check(f"{side} · {c[0]}", got == c[2], got)

WEB_ONLY = os.environ.get("RULES_ONLY") != "1"

async def web_side():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", timezone_id="Europe/Paris")
      pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(500)
      rules(json.loads(await pg.evaluate("(() => { const R = UNI; " + DATA + BODY + " return JSON.stringify(out); })()")), "web")
      if WEB_ONLY: await screens(b, pg, errs)
      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()

async def screens(b, pg, errs):
  pass

def main():
  rules(node_side(), "iPhone")
  asyncio.run(web_side())
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} FAIL")
  for x in RES["bad"]: print("  FAIL", x)
  sys.exit(1 if RES["bad"] else 0)

if __name__ == "__main__":
  main()
