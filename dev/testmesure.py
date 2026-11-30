# Types de mesure en séance (livraison 3b du bloc Exercices, 30/11).
# Partie module : dev/src/measure.js dans Node, mêmes cas que l'app iPhone (mobile/src/data/measure.cases.json).
# Lancer depuis dev/ : python3 testmesure.py [module]
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

def module_part():
  code = open(os.path.join(D, "src", "measure.js"), encoding="utf-8").read()
  cases = json.load(open(os.path.join(D, "..", "mobile", "src", "data", "measure.cases.json"), encoding="utf-8"))
  js = code + "\nconst C = " + json.dumps(cases) + """;
const out = { dur: C.dur.map(d => fmtSec(d[0])), fmt: C.fmt.map(c => [fmtSet(c.s, c.mt), fmtShort(c.s, c.mt)]),
  cmp: C.cmp.map(c => setCmp(c.cur, c.prev, c.mt, C.bw)), score: C.score.map(c => { const v = setScore(c.s, c.mt, C.bw); return [v, scoreUnit(v, c.mt), recordNote(v, c.mt)]; }),
  labels: Object.keys(C.labels).map(k => curveLabel(k)), volLabels: Object.keys(C.volLabels).map(k => volLabel(k)),
  work: C.work.map(c => isWorkSet(c.s)), vol: C.vol.map(c => volM(c.sets, c.mt, C.bw)),
  sug: C.sug.map(c => { const s = sugM(c.mt, c.last, c.rr, c.inc), p = sugPillM(s, c.mt); return { kind: s.kind, goal: p.goal, up: p.up, w: s.w, sec: s.sec, km: s.km, why: p.why }; }) };
console.log(JSON.stringify(out));"""
  r = subprocess.run([NODE, "-e", js], capture_output=True, text=True)
  if r.returncode: print(r.stderr[-800:]); check("measure.js se charge dans Node", False); return
  o = json.loads(r.stdout)
  for d, got in zip(cases["dur"], o["dur"]): check(f"durée {d[0]}", got == d[1], got)
  for c, got in zip(cases["fmt"], o["fmt"]): check(f"affichage {c['mt']} {c['s']}", got == [c["set"], c["short"]], got)
  for c, got in zip(cases["cmp"], o["cmp"]): check(c["why"], got == c["g"], got)
  for c, got in zip(cases["score"], o["score"]): check(f"score {c['mt']}", abs(got[0] - c["v"]) < 0.01 and got[1] == c["unit"] and got[2] == c["note"], got)
  check("titres de la courbe", o["labels"] == list(cases["labels"].values()), o["labels"])
  check("titres du résumé", o["volLabels"] == list(cases["volLabels"].values()), o["volLabels"])
  for c, got in zip(cases["work"], o["work"]): check(c["why"], got == c["ok"], got)
  for c, got in zip(cases["vol"], o["vol"]): check(f"volume {c['mt']}", got == c["v"], got)
  for c, got in zip(cases["sug"], o["sug"]):
    exp = {k: c[k] for k in ("kind", "goal", "up", "w", "sec", "km")}
    check(c["why"], {k: got[k] for k in exp} == exp and len(got["why"]) > 10, got)

if __name__ == "__main__":
  parts = sys.argv[1:] or ["module"]
  if "module" in parts: module_part()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
  sys.exit(1 if RES["bad"] else 0)
