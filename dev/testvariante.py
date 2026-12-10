# Variantes en séance (décidé avec Vuthy le 28/11) : remplacer sans série, ajouter dessous avec séries,
# « Garder » change le programme, variante « sans fiche » créée une seule fois avec son propre historique.
# Lancer depuis dev/ après build.py --local : python3 testvariante.py
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8802"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={"width": 390, "height": 844}); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      ev = lambda x: pg.evaluate(f"JSON.stringify({x})")
      async def J(x): return json.loads(await ev(x))
      u = f"http://localhost:{PORT}/index.local.html"
      await pg.goto(u); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(600)
      await pg.evaluate("ACT.startW({dataset:{v:'Bras'}})"); await pg.wait_for_timeout(300)
      ex0 = await J("liveWorkout().ex[0].id")
      vs = await J(f"exVariants('{ex0}')")
      check("exVariants : liste avec clé, matériel, nom, phrase", len(vs) > 3 and all(k in vs[0] for k in ["key", "eq", "name", "desc", "current"]), len(vs))
      noid = next(v for v in vs if not v["id"] and not v["current"])
      withid = next(v for v in vs if v["id"] and not v["current"])
      # 1) sans série : remplace
      r = await J(f"takeVar(0, '{withid['key']}', false)")
      w = await J("liveWorkout().ex.map(e=>[e.id, (e.sets||[]).length, !!e.done])")
      check("sans série : la variante remplace l'exercice", w[0][0] == withid["id"] and len(w) == 6 and not r["added"], w[:2])
      # 2) avec séries : l'ancien garde ses séries, passe terminé ; la variante s'ajoute dessous
      await pg.evaluate("updW(o => { o.ex[0].sets.push({w:10,r:8,rir:null,wu:false,t:1},{w:10,r:7,rir:null,wu:false,t:2}); })")
      r = await J(f"takeVar(0, '{noid['key']}', false)")
      w = await J("liveWorkout().ex.map(e=>[e.id, (e.sets||[]).length, !!e.done])")
      check("avec 2 séries : ancien terminé avec ses 2 séries", w[0] == [withid["id"], 2, True], w[0])
      check("la variante s'ajoute juste en dessous, vide", w[1][0] == r["id"] and w[1][1] == 0 and r["added"] and len(w) == 7, w[1])
      vid = r["id"]
      x = await J(f"getEx('{vid}')")
      p0 = await J(f"getEx('{ex0}')")
      check("variante « sans fiche » créée comme vrai exercice (nom, muscles du parent)", x["name"] == noid["name"] and x["prim"] == p0["prim"] and x.get("parent") == ex0, x.get("name"))
      check("historique propre (vide) pour la nouvelle variante", await J(f"exerciseHistory('{vid}', liveWorkout()._id).length") == 0)
      dw = await J("exDraft(liveWorkout(), liveWorkout().ex[1], 1).w")
      # 10/12 (Vuthy, « Oui, pré-remplir ») : jamais la charge de l'ancien recopiée telle quelle ; la case est vide, ou c'est le poids
      # de départ « environ » calculé pour le même mouvement avec un autre matériel (haltères 10 kg → poulie par main : 8 kg)
      st = await J("liveWorkout().ex[1].start || null")
      check("pas de recopie de la charge de l'ancien exercice (case vide, ou le poids de départ calculé)", dw == (st if st else "") and dw != 10, (dw, st))
      check("le mannequin de la variante = celui de l'exercice d'origine", await J(f"animFor('{vid}') === animFor('{ex0}')"))
      # 3) même variante reprise : pas de doublon
      n1 = await J("Object.keys(customEx()).length")
      r2 = await J(f"takeVar(1, '{noid['key']}', false)")
      check("variante reprise : même id, pas de doublon", r2["id"] == vid and await J("Object.keys(customEx()).length") == n1)
      # 4) A → B → C : chaque étape garde ses séries
      await pg.evaluate("updW(o => { o.ex[1].sets.push({w:12,r:8,rir:null,wu:false,t:3}); })")
      third = next(v for v in await J(f"exVariants('{vid}')") if not v["current"] and v["key"] not in (noid["key"],))
      await J(f"takeVar(1, '{third['key']}', false)")
      w = await J("liveWorkout().ex.map(e=>[e.id, (e.sets||[]).length, !!e.done])")
      check("A → B → C : séries de A et de B gardées, C ajoutée dessous", w[0][1] == 2 and w[1] == [vid, 1, True] and w[2][1] == 0, w[:3])
      # 5) « Garder » : le programme change ; sans « Garder » il ne change pas
      prog0 = await J("program()['Bras'].ex")
      check("sans « Garder » : programme inchangé", prog0[0] == ex0, prog0[0])
      await pg.evaluate("Store.del(liveWorkout()._id)"); await pg.evaluate("ACT.startW({dataset:{v:'Bras'}})"); await pg.wait_for_timeout(200)
      r = await J(f"takeVar(0, '{withid['key']}', true)")
      check("avec « Garder » : le programme prend la variante", await J("program()['Bras'].ex[0]") == withid["id"])
      # 6) exercice hors programme + Garder : pas d'erreur, programme inchangé
      await pg.evaluate("updW(o => o.ex.push({ id: 'shrug', sets: [] }))")
      n = await J("liveWorkout().ex.length")
      sv = next(v for v in await J("exVariants('shrug')") if not v["current"])
      before = await J("program()['Bras'].ex")
      await J(f"takeVar({n - 1}, '{sv['key']}', true)")
      check("exercice hors programme + « Garder » : séance changée, programme intact", await J(f"liveWorkout().ex[{n - 1}].id") != "shrug" and await J("program()['Bras'].ex") == before)
      check("aucune erreur JS", not errs, errs[:2])
      await b.close()
  finally: srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
asyncio.run(main())
