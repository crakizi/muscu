# Onglet Séance du web pareil que l'iPhone (17/12/2026) : les règles du tableau et du pavé du web (dev/src/seancerows.js, objet SVR)
# doivent donner exactement les mêmes résultats que celles de l'app iPhone (mobile/src/data/seance-rows.ts, pad.ts, seance-extra.ts).
# Mêmes cas envoyés des deux côtés : node lit les fichiers .ts, Chrome (Playwright) lit l'app web construite (build.py --local).
# Lancer : cd dev && python3 build.py --local && python3 testseanceweb.py   (PORT=… pour changer de port ; node dans ~/.local/node/bin ou le PATH)
import asyncio, json, os, shutil, subprocess, sys, time

D = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(D, "..", "mobile", "src", "data"); PORT = int(os.environ.get("PORT", "8774"))
CHROME = (os.environ.get("CHROME") or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
NODE = shutil.which("node") or os.path.expanduser("~/.local/node/bin/node")

P = lambda **k: k
SETS = [P(w=60, r=8, wu=False, rir=2), P(w=60, r=7, wu=False), P(w=40, r=10, wu=True), P(w=50, r=12, wu=False, k="d")]
PREV = [P(w=20, r=10, wu=True), P(w=57.5, r=8, wu=False), P(w=57.5, r=8, wu=False), P(w=57.5, r=6, wu=False), P(w=45, r=12, wu=False, k="d")]
CASES = [
  P(name="sans historique, 3 séries prévues", x=P(sets=[], pend=None, prev=None, planK=None, planN=3, sug=None, rr=[8, 12], mt="wr", step=2.5, eq="barre", sib=None, bw=80, start=None, bar=20)),
  P(name="avec la dernière fois (échauffement + drop)", x=P(sets=[], pend=None, prev=PREV, planK=None, planN=3, sug=P(w=60, r=8), rr=[6, 8], mt="wr", step=2.5, eq="barre", sib=None, bw=80, start=None, bar=20)),
  P(name="séries notées + lignes à faire", x=P(sets=SETS[:2], pend=[P(k="n", w=62.5), P(k="f", r=6), P(k="w", cp=True)], prev=PREV, planK=["n", "n", "n", "f"], planN=4, sug=None, rr=[6, 8], mt="wr", step=2.5, eq="barre", sib=None, bw=80, start=None, bar=20)),
  P(name="poids de départ (variante jamais faite)", x=P(sets=[], pend=None, prev=None, planK=None, planN=3, sug=None, rr=[10, 12], mt="wr", step=1, eq="halteres", sib=None, bw=80, start=12.5, bar=None)),
  P(name="reps seules", x=P(sets=[P(w=0, r=12, wu=False)], pend=None, prev=[P(w=0, r=10, wu=False), P(w=0, r=9, wu=False)], planK=None, planN=3, sug=None, rr=[8, 15], mt="reps", step=2.5, eq=None, sib=None, bw=80, start=None, bar=None)),
  P(name="durée", x=P(sets=[], pend=[P(k="n", sec=41)], prev=[P(w=0, r=0, sec=30, wu=False)], planK=None, planN=2, sug=None, rr=[8, 12], mt="time", step=2.5, eq=None, sib=None, bw=80, start=None, bar=None)),
  P(name="course (km + temps)", x=P(sets=[P(w=0, r=0, km=2.35, sec=765, wu=False)], pend=None, prev=None, planK=None, planN=1, sug=None, rr=[8, 12], mt="dist", step=2.5, eq=None, sib=None, bw=80, start=None, bar=None)),
  P(name="assisté", x=P(sets=[], pend=None, prev=[P(w=20, r=8, wu=False)], planK=None, planN=2, sug=None, rr=[6, 10], mt="assist", step=5, eq="machine", sib=None, bw=80, start=None, bar=None)),
]
KEYS = [["1", "2", ",", "5"], ["⌫", "7"], [",", "5", "5", "5"], ["1", "2", ",", "3", "0"], ["0", "0", "8"]]

# même programme des deux côtés ; R = règles (SVR dans le web, imports TS sur l'iPhone)
BODY = r"""
const out = {};
for (const c of CASES) {
  const rows = R.buildRows(c.x), o = { rows: rows.map(r => ({ kind: r.kind, label: r.label, logged: r.logged, idx: r.idx, vals: r.vals, typed: r.typed, prev: r.prev || null, up: !!r.up, rir: r.rir ?? null })) };
  o.missing = R.missing(rows); o.addRow = R.addRow(rows); o.pendOf = R.pendOf(rows);
  const at = rows.findIndex(r => !r.logged);
  if (at >= 0) { o.canLog = R.canLog(rows[at].vals, c.x.mt); o.afterLog = R.afterLog(rows, at); o.removePending = R.removePending(rows, at);
    o.kindD = R.setKindPending(rows, at, 'd'); o.kindW = R.setKindPending(rows, at, 'w'); o.typeW = R.typePending(rows, at, 'w', 42.5); o.typeR = R.typePending(rows, at, 'r', null); }
  o.start = R.startLine(c.x.start, c.x.mt, c.x.sets, c.x.prev);
  o.more = R.moreLastTime(rows, c.x.prev, s => `${s.w}x${s.r}`);
  o.totals = R.liveTotals([{ sets: c.x.sets, mt: c.x.mt }]);
  out[c.name] = o;
}
out.steps = [['barre', 2.5, null], ['halteres', 2.5, 1], ['machine', 5, null], ['poulie', 2.5, 1.25], [null, 2.5, null]].map(a => R.stepFor(...a));
out.pad = KEYS.map(ks => ['w', 'r', 'min'].map(f => { let st = { text: '60', fresh: true }; for (const k of ks) st = R.padKey(st, k, f); return [st, R.cellVal(f, st.text)]; }));
out.time = [0, 59, 765, 3601].map(s => [R.fmtTime(s), R.parseTime(R.fmtTime(s))]);
out.next = [R.nextCell(['w', 'r'], [0, 1, 3], { row: 0, field: 'w' }), R.nextCell(['w', 'r'], [0, 1, 3], { row: 1, field: 'r' }), R.nextCell(['w', 'r'], [0, 1, 3], { row: 3, field: 'r' })];
out.goal = [R.goalTag('Série 1/3 · vise 8 reps', []), R.goalTag(null, []), R.nextGoal('Série 2/3 · 60 kg × 8', SETS)];
out.misc = [R.fmtNum(12.5), R.padNum('12,'), R.stepBy(57.5, 2.5, -1), R.stepLabel(1.25, 1), R.padStep('sec', 2.5)];
JSON.stringify(out)
"""
DATA = f"const CASES = {json.dumps(CASES)}, KEYS = {json.dumps(KEYS)}, SETS = {json.dumps(SETS)};"

def node_side():
  src = "import * as A from './seance-rows.ts'; import * as B from './pad.ts'; import * as C from './seance-extra.ts';\nconst R = { ...A, ...B, ...C };\n" + DATA + "\n" + BODY.replace("JSON.stringify(out)", "console.log(JSON.stringify(out));")
  f = os.path.join(M, "_parite_web.tmp.mjs")
  open(f, "w", encoding="utf-8").write(src)
  try:
    r = subprocess.run([NODE, "--experimental-strip-types", "--no-warnings", f], capture_output=True, text=True, cwd=M)
  finally:
    os.remove(f)
  if r.returncode: print(r.stderr[-1500:]); sys.exit(1)
  return json.loads(r.stdout.strip().splitlines()[-1])

async def web_side():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]); pg = await b.new_page()
      await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(500)
      res = json.loads(await pg.evaluate("(() => { const R = SVR; " + DATA + BODY.replace("JSON.stringify(out)", "return JSON.stringify(out);") + " })()"))
      await b.close(); return res
  finally: srv.terminate()

def main():
  n, web = node_side(), asyncio.run(web_side()); ok = fails = 0
  for k in n:
    if n[k] == web.get(k): ok += 1; print(f"OK   {k}")
    else:
      fails += 1; print(f"FAIL {k}\n  iPhone : {json.dumps(n[k], ensure_ascii=False)[:600]}\n  web    : {json.dumps(web.get(k), ensure_ascii=False)[:600]}")
  print(f"\n{ok} OK, {fails} échec(s)"); sys.exit(1 if fails else 0)

main()
