# Widgets de l'iPhone (24/12/2026) : le VRAI moteur (index.local.html) avec le VRAI pont, et les vraies règles (mobile/src/data/widgets-donnees.ts)
# jouées par Node. On vérifie que les chiffres des widgets sont ceux de l'app et que lire pour les widgets ne modifie RIEN.
# Ce test ne dit rien de l'iPhone. Lancer : cd dev && python3 build.py --local && PORT=8862 python3 testwidgets.py
import asyncio, json, os, socket, subprocess, sys, time

D = os.path.dirname(os.path.abspath(__file__)); CHROME = os.environ.get("CHROME") or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
_s = open(os.path.join(D, "testmodifseance.py"), encoding="utf-8").read(); exec(_s[_s.index("def pont():"):_s.index("async def main():")])
PORT = int(os.environ.get("PORT", "8862")); M = os.path.join(D, "..", "mobile", "src", "data"); RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:900]})" if not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
from noeud import noeud, uri
M = uri(M)
def vues(d):
  js = f"import {{ vue, moments }} from '{M}/widgets-donnees.ts'; const B = JSON.parse(process.argv[1]), n = Date.now(), o = {{}}; for (const w of 'ABCDEFGH') {{ o[w] = vue(w, B, n); moments(w, B, n); }} process.stdout.write(JSON.stringify(o));"
  r = noeud(js, json.dumps(d)); assert r.returncode == 0, r.stderr[-900:]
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
      await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(400); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)
      await pg.evaluate("window.ReactNativeWebView = { postMessage: () => {} }"); await pg.evaluate(pont())
      LIRE = "__mb.fn.widgetsDonnees()"; tout = "Object.keys(localStorage).sort().map(k => k + '=' + localStorage.getItem(k)).join('|')"
      d = await J(LIRE); v = vues(d); print("     app neuve :", {w: (x.get("vide") or {}).get("t") or x.get("n") or x.get("seances", [{}])[0].get("n") for w, x in v.items()})
      check("app neuve : aucune partie ne casse", all(k in d for k in ("jour", "u", "mode", "jours", "prog", "course", "nutri", "frigo", "recettes", "amis")), d)
      nx = await J("progNext()"); check("A : la séance proposée est celle de l'app", v["A"]["seances"][0]["n"] == nx["name"] and str(nx["ex"]) in v["A"]["seances"][0]["s"], (v["A"], nx))
      # une journée remplie : repas, frigo, course d'hier
      await pg.evaluate("""() => { const k = todayKey(), h = addDays(k, -1), t = parseKey(h).getTime() + 18 * 36e5;
        saveDay(k, Object.assign(clone(day(k)), { entries: [{ id: 'x1', name: 'Test', g: 100, n: { kcal: 700, p: 50, c: 60, f: 20 } }], acts: [] }));
        saveFridgeItems([{ id: 'f1', name: 'Poulet', qty: 500, unit: 'g', zone: 'frigo', exp: addDays(k, 1) }, { id: 'f2', name: 'Riz', qty: 1000, unit: 'g', zone: 'placard' }]);
        const id = 'w-' + t; Store.set(id, { name: 'Course', start: t, end: t + 30 * 6e4, ex: [{ id: 'f_cat_course_a_pied_exterieur', sets: [{ w: 0, r: 0, km: 5.2, sec: 1810, t }] }, { id: 'f_cat_velo_exterieur', sets: [{ w: 0, r: 0, km: 20, sec: 3000, t }] }] }); }""")
      av = await J(tout); d = await J(LIRE); await J(LIRE); check("lire pour les widgets n'écrit rien dans l'app", av == await J(tout)); v = vues(d)
      T = await J("dayTotals(todayKey())"); O = await J("dayTargets(todayKey())"); propre = lambda s: "".join(c for c in s if c.isdigit() or c == "-")
      check("D : mêmes calories restantes que l'app", d["mode"] == "muscu" or propre(v["D"]["n"]) == str(abs(round(O["kcal"] - T["kcal"]))), (v["D"], O, T["kcal"]))
      check("D : mêmes macros que l'app", [m["t"] for m in v["D"]["mac"]] == [f"{round(T[a])}/{round(O[a])}" for a in ("p", "c", "f")], v["D"])
      check("H : ce qui est à finir vite", v["H"].get("l") == [{"a": "Poulet", "b": "demain"}], v["H"])
      check("C : la course d'hier est lue, pas le vélo", d["course"] == [{"j": await J("addDays(todayKey(), -1)"), "km": 5.2, "sec": 1810}] and v["C"]["der"] == "5,2 km · 5:48/km", (d["course"], v["C"]))
      check("B : la séance d'hier compte", len(d["jours"]) >= 1 and v["B"]["n"] != "0", v["B"])
      ids = await J("EX_LIB.filter(a => a[7] === 'dist').map(a => 'f_' + a[0]).filter(i => mtOf(i) === 'dist' && /(^|[_ ])(run|running|jogging|course|footing|trail)([_ (]|$)/i.test(i))")
      check("les 9 courses du catalogue sont reconnues", len(ids) == 9 and not any("arch" in i or "elo" in i for i in ids), ids)
      # une recette gardée ; des amis simulés (l'app web n'a pas encore de comptes amis : amisOn() est faux partout)
      await pg.evaluate("""() => { Store.set('recipes', { items: [{ id: 'r1', name: 'Bowl poulet', portions: 2, ings: [{ name: 'Poulet', g: 400, per100: { kcal: 120, p: 24, c: 0, f: 2 } }, { name: 'Riz', g: 200, per100: { kcal: 350, p: 7, c: 78, f: 1 } }] }] });
        window.frOn = () => true; window.frFriends = () => [{ user_id: 'u1', pseudo: 'Mina' }]; }""")
      d = await J(LIRE); v = vues(d); check("F : la recette, par portion", d["recettes"] and d["recettes"][0]["n"] == "Bowl poulet" and d["recettes"][0]["kcal"] == 590 and d["recettes"][0]["p"] == 55 and d["recettes"][0]["have"] == 2, d["recettes"])
      check("F : « rentre dans ce qu'il te reste » suit les calories restantes", v["F"]["repas"][0]["ok"] == (590 <= O["kcal"] - T["kcal"]), v["F"])
      # nouvelles règles du 25/12 : allergies (pnJuge) et congélateur (fgUrgent)
      await pg.evaluate("""() => { const k = todayKey(); window._fr = clone(fridgeItems()); saveFridgeItems(window._fr.concat([{ id: 'f3', name: 'Saumon', qty: 200, unit: 'g', zone: 'congel', exp: addDays(k, 1) }]));
        const r = Store.get('recipes'); r.items.push({ id: 'r2', name: 'Riz cacahuète', portions: 1, ings: [{ name: 'Cacahuètes', g: 50, per100: { kcal: 600, p: 25, c: 16, f: 49 } }, { name: 'Riz', g: 80, per100: { kcal: 350, p: 7, c: 78, f: 1 } }] }); Store.set('recipes', r); }""")
      d2 = await J(LIRE); check("H : un produit congelé n'est jamais « à finir vite »", [x["n"] for x in d2["frigo"]["l"]] == ["Poulet"], d2["frigo"])
      check("F : sans allergie, la recette à la cacahuète est possible", "Riz cacahuète" in [x["n"] for x in d2["recettes"]], d2["recettes"])
      await pg.evaluate("() => { Store.set('profile', Object.assign({}, Store.get('profile', {}), { allergies: ['arachides'] })); }")
      etat = await J("pnJuge(czRecipes().find(r => r.name === 'Riz cacahuète')).etat"); d2 = await J(LIRE)
      check("F : allergie à l'arachide, l'app l'interdit et le widget ne la propose pas", etat == "interdit" and [x["n"] for x in d2["recettes"]] == ["Bowl poulet"], (etat, d2["recettes"]))
      await pg.evaluate("() => __mb.fn.lien('recettes')"); check("lien « recettes » : la page Recettes d'aujourd'hui s'ouvre", await J("S.tab") == "recettes", await J("[S.tab, S.kTab]"))
      check("lien « photo » : la feuille Ajouter s'ouvre sur la photo", await J("__mb.fn.lien('photo') && S.add.tab") == "photo", await J("S.add && S.add.tab"))
      await pg.evaluate("() => { S.sheet = null; }")
      # Amis : pas dans l'app (ou pas d'ami) → « Invite un ami » ; un ami sans séance du jour → personne ; une séance du jour → son nom
      if d["amis"]: check("G : un ami, pas de séance aujourd'hui", d["amis"] == {"n": 1, "l": []} and v["G"]["vide"]["t"] == "Personne pour l’instant", (d["amis"], v["G"]))
      d2 = dict(d, amis=None); check("G : sans ami, « Invite un ami »", vues(d2)["G"]["vide"]["b"] == "Inviter", vues(d2)["G"])
      if d["amis"]:
        await pg.evaluate("() => { FR.shares = { u1: [{ kind: 'workout', title: 'Dos', created_at: new Date().toISOString() }, { kind: 'workout', title: 'Vieux', created_at: new Date(Date.now() - 3 * 864e5).toISOString() }] }; }")
        d2 = await J(LIRE); g = vues(d2)["G"]; check("G : la séance du jour d'un ami, pas celle d'il y a trois jours", [x["s"] for x in d2["amis"]["l"]] == ["Dos"] and g.get("n") == "Mina a fait sa séance", (d2["amis"], g))
      print("     recettes proposées :", [r["n"] for r in d["recettes"]][:3], "| amis :", d["amis"])
      await pg.evaluate("n => __mb.act('start', { name: n })", nx["name"]); d = await J(LIRE); check("A : séance en cours", vues(d)["A"]["vide"]["b"] == "Reprendre", d["live"])
      await pg.evaluate("() => { delete window.czRecipes; window.progInfo = () => { throw new Error('x'); }; }"); d = await J(LIRE); check("une partie qui casse n'emporte pas les autres", d["prog"] is None and d["nutri"] is not None, d)
      check("aucune erreur dans la page", not errs, errs); await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} FAIL"); sys.exit(1 if RES["bad"] else 0)
if __name__ == "__main__": asyncio.run(main())
