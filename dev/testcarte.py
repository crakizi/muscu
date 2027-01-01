# Carte de l'écran verrouillé (iPhone, 24/12/2026) : le VRAI moteur (index.local.html) avec le VRAI pont de l'app iPhone, et les vraies règles
# de la carte (mobile/src/data/carte.ts, carte-gestes.ts) jouées par Node. On vérifie qu'une série notée depuis la carte arrive une seule
# fois dans la séance, à la bonne heure, même envoyée deux fois, après une fermeture automatique ou après « Terminer ».
# Ce test ne dessine pas la carte et ne dit rien de l'iPhone. Lancer : cd dev && python3 build.py --local && PORT=8861 python3 testcarte.py
import asyncio, json, os, socket, subprocess, sys, time

D = os.path.dirname(os.path.abspath(__file__)); CHROME = os.environ.get("CHROME") or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
# le pont de l'app iPhone : la même fabrique que testmodifseance.py (sa fonction pont, recopiée d'ici : ce fichier-là se lance tout seul)
_s = open(os.path.join(D, "testmodifseance.py"), encoding="utf-8").read(); exec(_s[_s.index("def pont():"):_s.index("async def main():")])

PORT = int(os.environ.get("PORT", "8861")); M = os.path.join(D, "..", "mobile", "src", "data"); RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:900]})" if not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# joue des appuis sur la carte : [bouton, minutes]. Rend le fichier, la carte après chaque appui et les ordres
from noeud import noeud, uri
M = uri(M)
def jouer(vm, appuis, fichier=None):
  js = f"""import {{ carte, carteOf }} from '{M}/carte.ts'; import {{ aEnvoyer, depuisApp, FICHIER0, lireFichier, recevoir }} from '{M}/carte-gestes.ts';
const {{ vm, appuis, fichier }} = JSON.parse(process.argv[1]); let f = fichier ? lireFichier(JSON.stringify(fichier)) : FICHIER0; const vues = [];
if (vm) f = depuisApp(f, {{ live: vm.live ? carteOf(vm.live, {{ inc: vm.inc, plateMin: vm.plateMin, u: vm.uW, auto: vm.restAuto, wu: vm.restWu }}) : null, rest: null, chrono: null }});
const voir = at => {{ const c = carte(f.etat, {{ now: at }}); vues.push(c); return c; }}; voir(vm?.live?.start ?? 0);
for (const [b, at] of appuis) {{ const c = carte(f.etat, {{ now: at }}); f = recevoir(f, [{{ id: 'g' + at + '-' + b, cible: c.v.b[b].c, at }}]); voir(at + 1); }}
process.stdout.write(JSON.stringify({{ f, vues, ordres: aEnvoyer(f, true) }}));"""
  r = noeud(js, json.dumps({"vm": vm, "appuis": appuis, "fichier": fichier})); assert r.returncode == 0, r.stderr[-900:]
  return json.loads(r.stdout)

async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]); pg = await (await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR")).new_page()
      errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
      J = lambda x: pg.evaluate(f"() => JSON.parse(JSON.stringify({x}) ?? 'null')")
      async def charger(): # la page se recharge : le pont est remis, comme dans l'app iPhone
        await pg.reload(); await pg.wait_for_timeout(500); await pg.evaluate("window.ReactNativeWebView = { postMessage: () => {} }"); await pg.evaluate(pont())
      envoyer = lambda o: pg.evaluate("o => JSON.parse(JSON.stringify(__mb.fn.carteGestes(o)))", o)
      await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(400); await pg.evaluate("localStorage.clear()"); await charger()
      nom = (await J("__mb.vm().programs"))[0]["name"]; await pg.evaluate("n => __mb.act('start', { name: n })", nom); vm = await J("__mb.vm()"); L = vm["live"]; t0 = L["start"]; MIN = 60000
      check("le moteur a commencé une séance et la carte sait la lire", bool(L) and len(L["ex"]) > 0, L)
      r = jouer(vm, []); v = r["vues"][0]["v"]; e0 = L["ex"][[x["name"] for x in L["ex"]].index(v["nom"])]
      check("la carte montre le premier exercice à faire", v["m"] in ("serie", "duree") and v["nom"] == e0["name"], v); print("     ", v["nom"], "|", v["sous"], "|", v.get("w"), "×", v.get("r"))
      # charge inconnue au départ : on la choisit avec + (la carte ne note jamais 0 kg)
      n = 0; ap = []
      while v["b"][1].get("c") is None and n < 9: ap.append([2, t0 + 1000 * (n + 1)]); n += 1; v = jouer(vm, ap)["vues"][-1]["v"]
      check("sans charge connue, pas de ✓ ; après +, le ✓ arrive", v["b"][1].get("c") is not None, v)
      ap += [[2, t0 + 30000], [1, t0 + MIN]]; r = jouer(vm, ap); O = r["ordres"]; s = O[-1]["set"]
      check("un seul ordre part, avec les valeurs réglées", [o["k"] for o in O] == ["log"] and s["t"] == t0 + MIN, O)
      check("la carte passe au repos", r["vues"][-1]["v"]["m"] == "repos", r["vues"][-1])
      check("le moteur répond ok", [x["r"] for x in await envoyer(O)] == ["ok"])
      E = await J("liveWorkout().ex.filter(e => e.sets.length)"); check("la série est dans la séance, à l'heure de l'appui", len(E) == 1 and len(E[0]["sets"]) == 1 and E[0]["sets"][0]["t"] == t0 + MIN and E[0]["sets"][0]["w"] == s["w"] and E[0]["sets"][0]["r"] == s["r"], E)
      check("renvoyée : déjà comptée, rien ne change", [x["r"] for x in await envoyer(O)] == ["deja"] and await J("liveWorkout().ex.reduce((t, e) => t + e.sets.length, 0)") == 1)
      vm2 = await J("__mb.vm()"); a = jouer(vm2, [])["vues"][0]["v"]; z = r["vues"][-1]["s"]
      check("la carte refaite d'après le moteur est la même que celle calculée sans lui", (a["nom"], a["sous"], a.get("w"), a.get("r")) == (z["nom"], z["sous"], z.get("w"), z.get("r")), (a, z))
      await charger(); check("page rechargée puis renvoi : toujours une seule série", [x["r"] for x in await envoyer(O)] == ["deja"] and await J("liveWorkout().ex.reduce((t, e) => t + e.sets.length, 0)") == 1)
      # toute la séance depuis la carte, sans moteur, puis envoi d'un coup
      f, t, k = r["f"], t0 + MIN, 0
      while k < 80:
        t += 3 * MIN; c = jouer(None, [], f)["vues"][0]["v"]
        c = json.loads(noeud(f"import {{ carte }} from '{M}/carte.ts'; const a = JSON.parse(process.argv[1]); process.stdout.write(JSON.stringify(carte(a.e, {{ now: a.t }})))", json.dumps({"e": f["etat"], "t": t})).stdout)["v"]
        if c["m"] == "fini": break
        i = next((i for i, x in enumerate(c["b"]) if x.get("ok") and x.get("c")), 2); f = jouer(None, [[i, t]], f)["f"]; k += 1
      nb = sum(len(e["sets"]) for e in f["etat"]["live"]["ex"]); check(f"toute la séance faite depuis la carte ({nb} séries), puis « Toutes tes séries sont faites »", c["m"] == "fini" and nb > 5, c)
      rep = await envoyer(jouer(None, [], f)["ordres"]); await envoyer(jouer(None, [], f)["ordres"]); W = await J("liveWorkout()")
      check("le moteur a exactement les mêmes séries, une fois chacune", sum(len(e["sets"]) for e in W["ex"]) == nb and all(x["r"] in ("ok", "deja", "fini") for x in rep), rep)
      check("dans l'ordre et aux bonnes heures", sorted(s["t"] for e in W["ex"] for s in e["sets"]) == sorted(s["t"] for e in f["etat"]["live"]["ex"] for s in e["sets"]))
      check("l'écran de fin ne voit aucune série oubliée", await J("uncheckedInfo()") is None, await J("uncheckedInfo()"))
      # pause reprise depuis la carte
      await pg.evaluate("__mb.fn.pause()"); vm = await J("__mb.vm()"); at = await J("Date.now()"); g = jouer(vm, [[0, at + 5000]], f)["ordres"]; g = [o for o in g if o["k"] == "reprise"]
      check("« Je continue » reprend la séance", [x["r"] for x in await envoyer(g)] == ["ok"] and await J("liveWorkout().paused || null") is None)
      # superset tour par tour : deux exercices liés, la carte alterne, un seul repos par tour ; l'écran du moteur désigne le même exercice
      await pg.evaluate("n => { updW(w => { w.live = false; w.end = Date.now(); }); __mb.act('start', { name: n }); }", nom)
      await pg.evaluate("updW(w => { const L = w.ex.filter(e => mtOf(e.id) === 'wr').slice(0, 2); L.forEach(e => { e.ss = 'A'; }); w.ex = L.concat(w.ex.filter(e => !L.includes(e))); L.forEach(e => { e.pend = [{ k: 'n', w: 40, r: 8 }, { k: 'n', w: 40, r: 8 }, { k: 'n', w: 40, r: 8 }]; }); w.pendV = 2; })")
      vm = await J("__mb.vm()"); A, B2 = [x["name"] for x in vm["live"]["ex"][:2]]; t = vm["live"]["start"]; f, suite = None, []
      for k in range(6):
        t += 3 * MIN; r = jouer(vm if f is None else None, [[1, t]], f); f, O = r["f"], r["ordres"]; suite.append((r["vues"][0]["v"]["nom"], r["vues"][-1]["v"]["m"]))
        c = json.loads(noeud(f"import {{ carte }} from '{M}/carte.ts'; const a = JSON.parse(process.argv[1]); process.stdout.write(JSON.stringify(carte(a.e, {{ now: a.t }})))", json.dumps({"e": f["etat"], "t": t + 2 * MIN + 59000})).stdout)
        await envoyer(r["ordres"]); cur = await J("(() => { const c = typeof svCur === 'function' ? svCur(liveWorkout()) : null; return c ? getEx(liveWorkout().ex[c.i].id).name : null; })()"); check(f"superset, série {k + 1} : la carte et l'écran montrent la même suite", cur is None or cur == c["v"]["nom"], (cur, c["v"]["nom"]))
      check("superset : on alterne, un repos à la fin de chaque tour seulement", [x[0] for x in suite] == [A, B2] * 3 and [x[1] for x in suite][:5] == ["serie", "repos", "serie", "repos", "serie"], suite)
      # superset avec un échauffement pas fait au 1er exercice : la carte et le moteur le montrent d'abord, et ✓ note la bonne ligne
      await pg.evaluate("updW(w => { const L = w.ex.filter(e => mtOf(e.id) === 'wr').slice(0, 2); w.ex.forEach(e => { e.sets = []; e.ss = null; e.pend = [{ k: 'n', w: 30, r: 10 }]; }); L.forEach(e => { e.ss = 'A'; }); L[0].pend = [{ k: 'w', w: 20, r: 10 }, { k: 'n', w: 60, r: 8 }]; w.pendV = 2; })")
      vm = await J("__mb.vm()"); f, suite = None, []; cur = await J("(() => { const c = svCur(liveWorkout()); return liveWorkout().ex[c.i].id; })()"); ids = [x["id"] for x in vm["live"]["ex"]]
      for k in range(3): t += 3 * MIN; r = jouer(vm if f is None else None, [[1, t]], f); f, O = r["f"], r["ordres"]; suite.append((ids.index(O[-1]["e"]), O[-1]["set"]["w"], bool(O[-1]["set"].get("wu")))); await envoyer(O)
      check("superset avec échauffement : d'abord lui, puis un tour complet", cur == ids[0] and suite == [(0, 20, True), (0, 60, False), (1, 30, False)], (cur, suite))
      # une série encore dans la file quand la séance se termine
      tard = dict(O[-1], g="tard", set=dict(O[-1]["set"], t=t + MIN)); idw = await J("liveWorkout()._id"); await pg.evaluate("__mb.act('finish')"); av = await J(f"Store.get('{idw}').ex.reduce((t, e) => t + e.sets.length, 0)")
      r1 = await envoyer([tard]); r2 = await envoyer([tard]); check("séance terminée avant l'envoi : la série y est ajoutée, une fois", (r1[0]["r"], r2[0]["r"]) == ("ok", "deja") and await J(f"Store.get('{idw}').ex.reduce((t, e) => t + e.sets.length, 0)") == av + 1, (r1, r2))
      check("séance inconnue : l'ordre attend, rien n'est créé", (await envoyer([dict(tard, g="x", s="w-inconnue")]))[0]["r"] == "absent" and await J("Store.get('w-inconnue') || null") is None)
      # fermée toute seule après 5 h, puis « Annuler »
      await pg.evaluate("n => __mb.act('start', { name: n })", nom); vm = await J("__mb.vm()"); L = vm["live"]; i = next(i for i, x in enumerate(L["ex"]) if x["mt"] == "wr"); H = 36e5
      o = lambda n, t: {"g": f"auto{n}", "s": L["id"], "at": t, "k": "log", "i": i, "e": L["ex"][i]["id"], "n": n, "set": {"w": 50, "r": 8, "t": t}, "pend": None}
      await pg.evaluate("([id, h]) => { const w = clone(Store.get(id)); w.start -= 7 * h; w.touch = Date.now(); /* sinon la fermeture automatique peut retirer la séance encore vide avant la 1re série */ Store.set(id, w); }", [L["id"], H]); d = await J(f"Store.get('{L['id']}').start"); await envoyer([o(0, int(d + H))])
      await pg.evaluate("([id, x]) => { const w = clone(Store.get(id)); w.touch = x; Store.set(id, w); autoCloseCheck(); }", [L["id"], d + H]); check("(la séance s'est bien fermée toute seule)", await J(f"!Store.get('{L['id']}').live"))
      await envoyer([o(1, int(d + 1.2 * H))]); w = await J(f"Store.get('{L['id']}')"); check("série en retard : dans la séance fermée, et la fin avance jusqu'à elle", sum(len(e["sets"]) for e in w["ex"]) == 2 and w["end"] == int(d + 1.2 * H), w.get("end"))
      await pg.evaluate("id => autoReopen(id)", L["id"]); check("« Annuler » la fermeture garde les deux séries", await J("liveWorkout() ? liveWorkout().ex.reduce((t, e) => t + e.sets.length, 0) : -1") == 2)
      check("aucune erreur dans la page", not errs, errs); await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} FAIL"); sys.exit(1 if RES["bad"] else 0)
if __name__ == "__main__": asyncio.run(main())
