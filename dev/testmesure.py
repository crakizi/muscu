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
  sug: C.sug.map(c => { const s = sugM(c.mt, c.last, c.rr, c.inc), p = sugPillM(s, c.mt); return { kind: s.kind, goal: p.goal, up: p.up, w: s.w, sec: s.sec, km: s.km, why: p.why }; }),
  rec: C.rec.map(c => { const k = recordKind(c.s, c.prior ? recordPrior(c.prior) : null, c.mt); return [k, k ? recordLabel(k, c.s) : null]; }),
  recLive: C.recLive.map(c => typeof recordKindLive === "function" ? recordKindLive(c.s, c.base ? recordPrior(c.base) : null, c.today, c.mt) : "absent") };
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
  for c, got in zip(cases["rec"], o["rec"]): check("record : " + c["why"], got == [c["kind"], c["label"]], got)
  for c, got in zip(cases["recLive"], o["recLive"]): check("message de séance : " + c["why"], got == c["kind"], got)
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
  # --- relecture finale ---
  await pg.evaluate("Store.set('w-c', { live: false, name: 'Abdos', start: Date.now() - 3 * 864e5, end: Date.now() - 3 * 864e5 + 3600e3, warm: {}, notes: '', ex: [{ id: 'f_Crunches', sets: [{ w: 0, r: 20, wu: false }, { w: 0, r: 18, wu: false }] }] })")
  d = await J("(() => { const d = exDraft({ _id: 'x', name: 'Abdos' }, { id: 'f_Crunches', sets: [] }, 99); delete S.draft[99]; return d; })()")
  check("reps seules au-dessus de la fourchette : pré-rempli à 21 (pas au bas de la fourchette)", isinstance(d, dict) and d.get("r") == 21, d)
  ws = await J("JSON.stringify(weekSummary().seances)")
  check("résumé pour le coach IA : « 45 s », pas « 0kg×0 »", isinstance(ws, str) and "45 s" in ws and "0kg×0" not in ws, ws[:200] if isinstance(ws, str) else ws)
  sid = "f_90_90_Hamstring"; f0 = await J(f"muscleFatigue()['hamstrings']")
  await pg.evaluate(f"Store.set('w-s', {{ live: false, name: 'Souplesse', start: Date.now() - 3600e3, end: Date.now() - 1800e3, warm: {{}}, notes: '', ex: [{{ id: '{sid}', sets: [{{ w: 0, r: 0, sec: 30 }}, {{ w: 0, r: 0, sec: 30 }}, {{ w: 0, r: 0, sec: 30 }}] }}] }})")
  check("étirement chronométré : ne fatigue pas le muscle (récupération)", await J("muscleFatigue()['hamstrings']") == f0, (f0, await J("muscleFatigue()['hamstrings']")))
  await pg.evaluate("Store.del('w-s'); Store.del('w-c')")

async def screen_part(J, pg, errs):
  keys = await J("Object.fromEntries(exVariants('pull_up').map(v => [v.name, v.key]))"); ka = keys.get("Tractions assistées")
  await J(f"ensureVariant('pull_up', '{ka}')")
  await pg.evaluate(f"""Store.set('w-live', {{ live: true, name: 'Dos', start: Date.now(), warm: {{}}, notes: '', ex: [
    {{ id: 'f_Plank', sets: [] }}, {{ id: 'pull_up', sets: [] }}, {{ id: 'f_Pushups', sets: [] }}, {{ id: '{ka}', sets: [] }}, {{ id: 'f_Rowing_Stationary', sets: [] }}] }}); S.draft = {{}}; S.tab = 'workout'; render()""")
  await pg.wait_for_timeout(300)
  card = lambda i: pg.locator(f"#app .card:has([data-i='{i}'])").first
  inp = lambda i, k: pg.locator(f"input[data-input=draft][data-i='{i}'][data-k='{k}']")
  sets = lambda i: J(f"liveWorkout().ex[{i}].sets.map(s => fmtSet(s, mtOf(liveWorkout().ex[{i}].id)))")
  # --- gainage : durée + chrono ---
  check("gainage : un champ Durée pré-rempli à l'objectif (50 s)", await inp(0, "sec").count() == 1 and await inp(0, "sec").input_value() == "50" and await inp(0, "w").count() == 0)
  check("gainage : « ▶ Lancer le chrono » et « Noter 50 s sans chrono »", await pg.locator("[data-act=chronoGo][data-i='0']").count() == 1 and "Noter 50 s sans chrono" in (await pg.locator("[data-act=logSet][data-i='0']").inner_text()))
  check("gainage : pas de RIR", await card(0).locator("[data-act=dRir]").count() == 0)
  await pg.screenshot(path=SH + "carte_duree.png")
  await pg.locator("[data-act=chronoGo][data-i='0']").click(); await pg.wait_for_timeout(1200)
  check("chrono : le compteur tourne", (await pg.locator(".chronoval").inner_text()) in ("0:01", "0:02"), await pg.locator(".chronoval").inner_text())
  check("chrono : « Arrêter et noter » et « Annuler », plus de « Noter sans chrono »", await pg.locator("[data-act=chronoStop]").count() == 1 and await pg.locator("[data-act=chronoCancel]").count() == 1 and await pg.locator("[data-act=logSet][data-i='0']").count() == 0)
  await pg.screenshot(path=SH + "chrono_en_marche.png")
  await pg.evaluate("render()"); await pg.wait_for_timeout(300)
  check("chrono : survit à un nouveau dessin de la carte", await pg.locator(".chronoval").count() == 1 and await J("!!S.chrono"))
  await pg.evaluate("S.chrono.t0 = Date.now() - 42000"); await pg.wait_for_timeout(300)
  check("chrono : objectif dépassé (42 s < 50 s : pas encore)", not await pg.locator(".chronoval.hit").count())
  await pg.evaluate("S.chrono.t0 = Date.now() - 51000"); await pg.wait_for_timeout(400)
  check("chrono : objectif atteint → compteur marqué", await pg.locator(".chronoval.hit").count() == 1)
  await pg.evaluate("S.chrono.t0 = Date.now() - 51000")  # juste avant le clic : l'attente plus haut pouvait faire arrondir à 52 s sur une machine chargée
  await pg.locator("[data-act=chronoStop]").click(); await pg.wait_for_timeout(300)
  check("Arrêter et noter : série de 51 s", await sets(0) == ["51 s"], await sets(0))
  check("Arrêter et noter : le repos démarre", await J("REST.end > Date.now()"))
  await pg.locator("[data-act=chronoGo][data-i='0']").click(); await pg.wait_for_timeout(300)
  await pg.locator("[data-act=chronoCancel]").click(); await pg.wait_for_timeout(300)
  check("Annuler : rien de noté, chrono arrêté", await sets(0) == ["51 s"] and not await J("S.chrono"))
  await inp(0, "sec").fill("40"); await pg.wait_for_timeout(100)
  check("Noter sans chrono : le bouton suit la saisie", "Noter 40 s sans chrono" in (await pg.locator("[data-act=logSet][data-i='0']").inner_text()))
  await pg.locator("[data-act=logSet][data-i='0']").click(); await pg.wait_for_timeout(300)
  check("Noter sans chrono : série de 40 s", await sets(0) == ["51 s", "40 s"], await sets(0))
  check("séries en durée affichées « 51 s », ▼ pour 40 s contre 45 s", "51 s" in await card(0).inner_text() and await card(0).locator(".gh.down").count() >= 1)
  await card(0).locator("[data-act=editSet][data-j='1']").click(); await pg.wait_for_timeout(200)
  await inp(0, "sec").fill("44"); await card(0).locator("[data-act=logSet]").click(); await pg.wait_for_timeout(300)
  check("corriger une série en durée", await sets(0) == ["51 s", "44 s"], await sets(0))
  # --- tractions : lesté ---
  check("tractions : champs « Lest +kg » et « Reps »", "Lest +kg" in await card(1).inner_text() and await inp(1, "w").count() == 1)
  check("tractions : objectif +2,5 kg (pré-rempli)", await inp(1, "w").input_value() == "2.5", await inp(1, "w").input_value())
  await pg.locator("[data-act=logSet][data-i='1']").click(); await pg.wait_for_timeout(300)
  check("tractions : série « +2,5 kg × 6 »", (await sets(1))[0].startswith("+2,5 kg × "), await sets(1))
  check("tractions : pas de barre de disques", await card(1).locator(".platebox").count() == 0)
  # --- pompes : reps seules ---
  check("pompes : un seul champ Reps", await inp(2, "r").count() == 1 and await inp(2, "w").count() == 0)
  await pg.locator("[data-act=logSet][data-i='2']").click(); await pg.wait_for_timeout(300)
  check("pompes : série « 8 reps »", await sets(2) == ["8 reps"], await sets(2))
  # --- tractions assistées ---
  check("assistées : champ « Aide −kg »", "Aide −kg" in await card(3).inner_text())
  await inp(3, "w").fill("20"); await inp(3, "r").fill("8"); await pg.locator("[data-act=logSet][data-i='3']").click(); await pg.wait_for_timeout(300)
  check("assistées : série « Aide 20 kg × 8 »", await sets(3) == ["Aide 20 kg × 8"], await sets(3))
  # --- rameur : distance ---
  check("rameur : champs km et min", await inp(4, "km").count() == 1 and await inp(4, "min").count() == 1 and await card(4).locator("[data-act=dRir]").count() == 0)
  await inp(4, "km").fill("2.5"); await inp(4, "min").fill("12.5"); await pg.wait_for_timeout(100)
  check("rameur : le bouton suit la saisie", "2,5 km · 12:30" in await pg.locator("[data-act=logSet][data-i='4']").inner_text())
  await pg.locator("[data-act=logSet][data-i='4']").click(); await pg.wait_for_timeout(300)
  check("rameur : série « 2,5 km · 12:30 »", await sets(4) == ["2,5 km · 12:30"], await sets(4))
  await pg.screenshot(path=SH + "cartes.png", full_page=True)
  # chrono suivi par exercice (relecture finale) : on le lance sur le gainage, puis on remonte les tractions au-dessus
  await pg.locator("[data-act=chronoGo][data-i='0']").click(); await pg.wait_for_timeout(200)
  await pg.evaluate("S.chrono.t0 = Date.now() - 20000; ACT.exUp({ dataset: { i: 1 } })"); await pg.wait_for_timeout(300)
  check("chrono : il suit le gainage quand il change de place", await card(1).locator(".chronoval").count() == 1 and await card(0).locator(".chronoval").count() == 0)
  await pg.locator("[data-act=chronoStop]").click(); await pg.wait_for_timeout(300)
  check("chrono : « Arrêter et noter » note sur le gainage, pas sur les tractions", await J("liveWorkout().ex[1].id") == "f_Plank" and (await sets(1))[-1] == "20 s" and await J("liveWorkout().ex[0].sets.every(s => !s.sec)"), await sets(1))
  await pg.evaluate("ACT.exUp({ dataset: { i: 1 } })"); await pg.wait_for_timeout(300)
  # --- carte repliée, fiche, détail de séance, Progrès ---
  await J("ACT.exDone({ dataset: { i: 0 } })"); await pg.wait_for_timeout(200)
  check("carte repliée : « 51 s · 44 s »", "51 s · 44 s" in await pg.locator("#app .exdone").first.inner_text())
  await J("ACT.exReopen({ dataset: { i: 0 } })")
  await pg.evaluate("S.bodyEx = 'f_Plank'; openSheet(exMuscleSheet('f_Plank', 0))"); await pg.wait_for_timeout(300)
  check("fiche gainage : pas de « Reps visées »", "Reps visées" not in await pg.locator(".sheet").inner_text())
  await pg.evaluate("closeSheet()")
  await pg.evaluate("ACT.finishW()"); await pg.wait_for_timeout(300)
  wid = await J("workouts().find(w => !w.live && w.ex.some(e => e.id === 'f_Plank') && w.start > Date.now() - 3600e3)._id")
  await pg.evaluate(f"openSheet(histSheet('{wid}'))"); await pg.wait_for_timeout(200)
  t = await pg.locator(".sheet").inner_text()
  check("détail de séance : « 51 s », « Aide 20 kg × 8 », pas de « 0 kg × 0 »", "51 s" in t and "Aide 20 kg × 8" in t and "0 kg × 0" not in t, t[:300])
  # bloc 3 (03/12) : la liste des records est derrière « Tous les records › », la courbe derrière « Tous mes exercices › »
  await pg.evaluate("closeSheet(); S.tab = 'progress'; S.progTab = 'exos'; S.progSub = null; render()"); await pg.wait_for_timeout(500)
  t0 = await pg.locator("#app").inner_text()
  check("Progrès › Exercices : pas de « 0 kg » ni de NaN", "0 kg × 0" not in t0 and "NaN" not in t0, t0[:300])
  await pg.evaluate("S.progSub = 'records'; render()"); await pg.wait_for_timeout(400)
  t = await pg.locator("#app").inner_text()
  check("Progrès : record du gainage « 51 s », pas de « 0 kg »", "51 s" in t and "0 kg × 0" not in t, t[:300])
  await pg.evaluate("S.progSub = 'exos'; S.progEx = 'f_Plank'; render()"); await pg.wait_for_timeout(500)
  t = await pg.locator("#app").inner_text()
  check("Progrès : légende de la courbe du gainage sans « 1RM » ni « Epley »", "Epley" not in t and "Meilleur temps" in t, t[t.find("Progression"):t.find("Progression") + 250])
  await pg.screenshot(path=SH + "progres.png", full_page=True)
  await pg.evaluate("document.documentElement.dataset.theme = 'dark'; S.tab = 'workout'; render()"); await pg.wait_for_timeout(300)

if __name__ == "__main__":
  parts = sys.argv[1:] or ["module", "moteur", "ecran"]
  if "module" in parts: module_part()
  web = [x for x in parts if x in ("moteur", "ecran")]
  if web: asyncio.run(web_parts(web))
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
  sys.exit(1 if RES["bad"] else 0)
