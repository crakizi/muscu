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

PORT = int(os.environ.get("PORT", "8821")); SH = f"{D}/shots/modifier/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
# séance « Bras » commencée ; deux séries sur un exercice (helper de test, comme un « Valider »)
START = "(() => { Store.set('profile', Object.assign({}, Store.get('profile', {}), { weight: 80, increment: 2.5 })); ACT.startW({ dataset: { v: 'Bras' } }); return liveWorkout().ex.length; })()"
def LOG(i, n=2): return f"updW(w => {{ for (let k = 0; k < {n}; k++) w.ex[{i}].sets.push({{ w: 10, r: 8, rir: 1, wu: false, t: Date.now() }}); }})"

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
      async def fresh():
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
        return await J(START)
      if "moteur" in parts: await engine_part(J, fresh)
      if "ecran" in parts and "screen_part" in globals(): await screen_part(J, pg, fresh, errs)
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

async def engine_part(J, fresh):
  n = await fresh()
  check("séance « Bras » commencée avec au moins 4 exercices", isinstance(n, int) and n >= 4, n)
  ids = await J("liveWorkout().ex.map(e => e.id)")
  await J("(S.draft = { 1: { w: 5, r: 5 } }, 0)")
  ok = await J(f"setLiveOrder([1, 0, {', '.join(str(k) for k in range(2, n))}])")
  check("ordre : permutation appliquée", ok is True and await J("liveWorkout().ex.map(e => e.id)") == [ids[1], ids[0]] + ids[2:], ok)
  check("ordre : brouillons kg / reps remis à zéro", await J("Object.keys(S.draft).length") == 0)
  before = await J("liveWorkout().ex.map(e => e.id)")
  bad = await J(f"[setLiveOrder([0, 0, {', '.join(str(k) for k in range(2, n))}]), setLiveOrder([0, 1]), setLiveOrder('x')]")
  check("ordre : une fausse permutation est refusée", bad == [False, False, False] and await J("liveWorkout().ex.map(e => e.id)") == before, bad)
  # retrait sans série : il quitte la séance
  gone = before[n - 1]
  r = await J(f"removeExLive({n - 1})")
  check("retrait sans série : il quitte la séance", r == {"kind": "drop"} and await J("liveWorkout().ex.map(e => e.id)") == before[:-1], r)
  # retrait avec 2 séries : caché, séries gardées
  await J(LOG(1)); hid = before[1]
  r = await J("removeExLive(1)")
  e1 = await J("liveWorkout().ex[1]")
  check("retrait avec 2 séries : caché, séries gardées", r == {"kind": "hide"} and e1.get("hidden") is True and len(e1.get("sets", [])) == 2, e1)
  # terminé : refusé
  await J("updW(w => { w.ex[0].done = true; })")
  check("retrait d'un exercice terminé : refusé", await J("removeExLive(0)") is None and await J("liveWorkout().ex.length") == n - 1)
  check("retrait d'une place qui n'existe pas : refusé", await J("removeExLive(99)") is None)
  # chrono : arrêté si on retire son exercice ; jamais sur un caché
  await J(LOG(2, 1)); c2 = before[2]
  await J(f"(S.chrono = {{ i: 2, exId: '{c2}', wid: liveWorkout()._id, t0: Date.now() - 5000, goal: 0 }}, 0)")
  await J("removeExLive(2)")
  check("chrono de l'exercice retiré : arrêté, rien noté", await J("S.chrono") is None and await J("liveWorkout().ex[2].sets.length") == 1)
  await J(f"(S.chrono = {{ i: 2, exId: '{c2}', wid: liveWorkout()._id, t0: Date.now(), goal: 0 }}, 0)")
  check("chrono : un exercice caché n'est jamais visé", await J("chronoIdx(liveWorkout())") == -1)
  await J("(S.chrono = null, 0)")
  # ré-ajouter un exercice retiré avec des séries : la même entrée revient à la fin, pas de doublon
  k = await J(f"addExToLive('{hid}')")
  ex = await J("liveWorkout().ex")
  back = ex[-1] if isinstance(ex, list) else {}
  check("ré-ajout d'un exercice caché : même entrée, à la fin, séries gardées", k == len(ex) - 1 and back.get("id") == hid and not back.get("hidden") and len(back.get("sets", [])) == 2, back)
  check("ré-ajout : pas de doublon", [e["id"] for e in ex].count(hid) == 1, [e["id"] for e in ex])
  # fin de séance : les cachés avec séries sont enregistrés, sans « hidden »
  wid = await J("liveWorkout()._id")
  await J("ACT.finishW()")
  saved = await J(f"Store.get('{wid}')")
  sx = {e["id"]: e for e in saved.get("ex", [])} if isinstance(saved, dict) else {}
  check("fin : l'exercice caché est enregistré avec sa série", c2 in sx and len(sx[c2]["sets"]) == 1, list(sx))
  check("fin : plus aucun « hidden » dans la séance enregistrée", all("hidden" not in e for e in saved.get("ex", [])), saved.get("ex") if isinstance(saved, dict) else saved)
  check("fin : l'exercice sans série retiré n'y est pas", gone not in sx)

if __name__ == "__main__":
  parts = sys.argv[1:] or ["module", "moteur", "ecran"]
  if "module" in parts: module_part()
  if "moteur" in parts or "ecran" in parts: asyncio.run(web_parts(parts))
  print(f"{RES['ok']} OK, {len(RES['bad'])} échecs", RES["bad"][:6])
  sys.exit(1 if RES["bad"] else 0)
