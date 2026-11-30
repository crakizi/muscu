# « Modifier la séance en cours » (livraison 4 du bloc Exercices, 30/11).
# Partie module : dev/src/seanceedit.js dans Node, mêmes cas que l'app iPhone (mobile/src/data/seance-edit.cases.json).
# Partie moteur et partie écran : l'app web (Playwright), après build.py --local.
# Lancer depuis dev/ : python3 testmodifier.py [module] [moteur] [ecran]   (sans argument : tout)
import asyncio, json, os, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__))
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

def module_part():
  path = os.path.join(D, "src", "seanceedit.js")
  if not os.path.exists(path): check("seanceedit.js existe", False); return
  cases = json.load(open(os.path.join(D, "..", "mobile", "src", "data", "seance-edit.cases.json"), encoding="utf-8"))
  js = open(path, encoding="utf-8").read() + "\nconst C = " + json.dumps(cases) + """;
console.log(JSON.stringify({ visible: C.visible.map(c => visibleIdx(c.ex)), order: C.order.map(c => orderAfterMove(c.ex, c.from, c.to)),
  remove: C.remove.map(c => removeInfo(c.e)), text: C.text.map(c => removeText(c.name, c.n)) }));"""
  r = subprocess.run([NODE, "-e", js], capture_output=True, text=True)
  if r.returncode: print(r.stderr[-800:]); check("seanceedit.js se charge dans Node", False); return
  o = json.loads(r.stdout)
  for c, got in zip(cases["visible"], o["visible"]): check(c["why"], got == c["got"], got)
  for c, got in zip(cases["order"], o["order"]): check(c["why"], got == c["got"], got)
  for c, got in zip(cases["remove"], o["remove"]): check(c["why"], got == c["got"], got)
  for c, got in zip(cases["text"], o["text"]): check(f"texte de confirmation ({c['n']} série)", got == {"title": c["title"], "msg": c["msg"]}, got)

if __name__ == "__main__":
  parts = sys.argv[1:] or ["module", "moteur", "ecran"]
  if "module" in parts: module_part()
  print(f"{RES['ok']} OK, {len(RES['bad'])} échecs", RES["bad"][:6])
  sys.exit(1 if RES["bad"] else 0)
