# Question de fin de séance (livraison 5 du bloc Exercices, option B choisie par Vuthy le 30/11).
# Partie module : dev/src/seanceend.js dans Node, mêmes cas que la copie iPhone (mobile/src/data/seance-end.cases.json).
# Partie moteur et partie écran : l'app web (Playwright), après build.py --local.
# Lancer depuis dev/ : python3 testfin.py [module] [moteur] [ecran]   (sans argument : tout)
import asyncio, json, os, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__))
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
CASES = os.path.join(D, "..", "mobile", "src", "data", "seance-end.cases.json")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

def module_part():
  path = os.path.join(D, "src", "seanceend.js")
  if not os.path.exists(path): check("seanceend.js existe", False); return
  cases = json.load(open(CASES, encoding="utf-8"))
  js = open(path, encoding="utf-8").read() + "\nconst C = " + json.dumps(cases) + """;
console.log(JSON.stringify({ ch: C.changes.map(c => sessionChanges(C.tpl, c.ex)), dup: sessionChanges(C.tplDup.tpl, C.tplDup.ex),
  lines: changeLines(C.lines.changes, id => C.names[id] || id) }));"""
  r = subprocess.run([NODE, "-e", js], capture_output=True, text=True)
  if r.returncode: print(r.stderr[-800:]); check("seanceend.js se charge dans Node", False); return
  o = json.loads(r.stdout)
  for c, got in zip(cases["changes"], o["ch"]): check(c["why"], got == c["got"], got)
  check(cases["tplDup"]["why"], o["dup"] == cases["tplDup"]["got"], o["dup"])
  check("lignes : « → », « + », « − », « Ordre changé »", o["lines"] == cases["lines"]["got"], o["lines"])

if __name__ == "__main__":
  parts = sys.argv[1:] or ["module", "moteur", "ecran"]
  if "module" in parts: module_part()
  if ("moteur" in parts or "ecran" in parts) and "web_parts" in globals(): asyncio.run(web_parts(parts))
  print(f"{RES['ok']} OK, {len(RES['bad'])} échecs", RES["bad"][:6])
  sys.exit(1 if RES["bad"] else 0)
