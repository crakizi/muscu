# Types de mesure en séance (livraison 3b du bloc Exercices, 30/11).
# Partie module : dev/src/measure.js dans Node, mêmes cas que l'app iPhone (mobile/src/data/measure.cases.json).
# Partie moteur et partie écran : l'app web (Playwright), après build.py --local.
# Lancer depuis dev/ : python3 testmesure.py [module] [moteur] [ecran]   (sans argument : tout)
import asyncio, json, os, subprocess, sys, time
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

PORT = int(os.environ.get("PORT", "8816")); SH = f"{D}/shots/mesure/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
DAY = 864e5
# séances passées : gainage (durée), tractions au poids du corps au haut de la fourchette, tractions assistées
SEED = """(() => { const t = Date.now(), d = 864e5, W = (id, name, ago, ex) => Store.set(id, { live: false, name, start: t - ago * d, end: t - ago * d + 3600e3, warm: {}, notes: '', ex });
  Store.set('profile', Object.assign({}, Store.get('profile', {}), { weight: 80, increment: 2.5 }));
  const hi = repRange('pull_up')[1];
  W('w-a', 'Dos', 9, [{ id: 'f_Plank', sets: [{ w: 0, r: 0, sec: 30, wu: false, t: t - 9 * d }, { w: 0, r: 0, sec: 35, wu: false, t: t - 9 * d }] }]);
  W('w-b', 'Dos', 2, [{ id: 'f_Plank', sets: [{ w: 0, r: 0, sec: 40, wu: false, t: t - 2 * d }, { w: 0, r: 0, sec: 45, wu: false, t: t - 2 * d }, { w: 0, r: 0, sec: 30, wu: false, t: t - 2 * d }] },
    { id: 'pull_up', sets: [{ w: 0, r: hi, rir: 1, wu: false, t: t - 2 * d }, { w: 0, r: hi, rir: 1, wu: false, t: t - 2 * d }] }]);
})()"""

async def web_parts(parts):
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
        except Exception as e: return f"ERREUR {str(e)[:160]}"
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.evaluate(SEED)
      if "moteur" in parts: await engine_part(J, pg)
      if "ecran" in parts: await screen_part(J, pg, errs)
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

async def engine_part(J, pg):
  check("type : tractions = lesté, dips = lesté", await J("[mtOf('pull_up'), mtOf('dips')]") == ["lest", "lest"])
  check("type : gainage du catalogue = durée, développé couché = poids × reps", await J("[mtOf('f_Plank'), mtOf('bench_press')]") == ["time", "wr"])
  keys = await J("Object.fromEntries(exVariants('pull_up').concat(exVariants('dips')).map(v => [v.name, v.key]))")
  ka, kc, km = keys.get("Tractions assistées"), keys.get("Chin-up (supination)"), keys.get("Dips machine")
  for k in (ka, kc, km): await J(f"ensureVariant('{'dips' if k == km else 'pull_up'}', '{k}')")
  check("type : variante « Tractions assistées » = assisté", await J(f"mtOf('{ka}')") == "assist", ka)
  check("type : variante « Chin-up » = lesté comme les tractions", await J(f"mtOf('{kc}')") == "lest", kc)
  check("type : variante « Dips machine » = poids × reps", await J(f"mtOf('{km}')") == "wr", km)
  cid = (await J("saveCustomEx({ name: 'Gainage lesté maison', prim: ['abs'], eq: 'corps', mt: 'time' })")).get("id")
  check("type : exercice perso en durée", await J(f"mtOf('{cid}')") == "time")
  check("historique : les séries chronométrées sont gardées", await J("exerciseHistory('f_Plank').map(h => h.sets.length)") == [3, 2])
  b = await J("exHistInfo('f_Plank').best")
  check("record en durée = meilleur temps", isinstance(b, dict) and b.get("sec") == 45 and b.get("rm") == 45, b)
  sg = await J("suggestion('f_Plank')")
  check("conseil gainage : meilleur temps + 5 s", isinstance(sg, dict) and sg.get("sec") == 50 and sg.get("kind") == "keep", sg)
  check("pastille gainage : « Objectif 50 s »", await J("sugPill(suggestion('f_Plank')).goal") == "Objectif 50 s")
  sp = await J("suggestion('pull_up')")
  check("tractions au poids du corps au haut : ▲ +2,5 kg de lest", isinstance(sp, dict) and sp.get("kind") == "up" and sp.get("w") == 2.5 and sp.get("up") is True, sp)
  check("pastille tractions : « ▲ Objectif +2,5 kg × … »", (await J("sugPill(suggestion('pull_up')).goal")).startswith("▲ Objectif +2,5 kg ×"))
  check("▲ assisté : moins d'aide, mêmes reps", await J("ghostCmp({ w: 15, r: 8 }, { w: 20, r: 8 }, 'assist')") == 1)
  check("▲ durée : 50 s contre 45 s", await J("ghostCmp({ w: 0, r: 0, sec: 50 }, { w: 0, r: 0, sec: 45 }, 'time')") == 1)
  check("▲ poids × reps inchangé", await J("[ghostCmp({ w: 80, r: 9 }, { w: 80, r: 8 }), ghostCmp({ w: 80, r: 7 }, { w: 80, r: 8 })]") == [1, -1])
  h = await J("exHistHTML('f_Plank')")
  check("historique en durée : « Meilleur temps », « 45 s », pas de kg", isinstance(h, str) and "Meilleur temps" in h and "45 s" in h and " kg" not in h, h[:200] if isinstance(h, str) else h)
  check("historique : la séance d'avant comparée (▲)", isinstance(h, str) and 'class="gh up"' in h)
  check("records par séance : le gainage de 45 s bat 35 s", await J("workoutRecords()['w-b']") == 1)
  s0 = await J("ghostSummary({ id: 'f_Plank', sets: [{ w: 0, r: 0, sec: 50 }] }, exerciseHistory('f_Plank')[0])")
  check("résumé de la séance fantôme en durée", isinstance(s0, str) and "durée" in s0 and "1▲" in s0, s0)
  check("tractions : historique lisible en reps", "reps" in await J("exHistHTML('pull_up')"))

async def screen_part(J, pg, errs):
  pass

if __name__ == "__main__":
  parts = sys.argv[1:] or ["module", "moteur", "ecran"]
  if "module" in parts: module_part()
  web = [x for x in parts if x in ("moteur", "ecran")]
  if web: asyncio.run(web_parts(web))
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
  sys.exit(1 if RES["bad"] else 0)
