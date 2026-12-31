# Minuteur de repos (décidé avec Vuthy le 29/11) : durée de base par exercice (gros 2:30, petits 1:45, échauffement 1:00),
# réglable dans la fiche, gardée dans les données synchronisées ; ±15 s ne vaut que pour ce repos ;
# anciennes durées (localStorage muscu_rest) copiées à part une seule fois, sans servir de base, rien de supprimé.
# Lancer depuis dev/ après build.py --local : python3 testrepos.py
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8808"))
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
      async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()")
      # anciennes durées mémorisées par ±15 s sur cet appareil (comme sur l'iPhone de Vuthy)
      await pg.evaluate("localStorage.setItem('muscu_rest_v2', '1'); localStorage.setItem('muscu_rest', JSON.stringify({ lat_raise_cable: 150, incline_press_machine: 165 }))")
      await pg.reload(); await pg.wait_for_timeout(500)
      # 1) durées de départ
      gros = await J("['incline_press_machine', 'lat_pulldown_pron', 'row_neutral_close', 'squat', 'lunges'].map(restDefault)")
      petits = await J("['lat_raise_cable', 'tri_oh_cable', 'tri_push_uni', 'hammer_rope', 'bayesian_curl', 'cable_crunch', 'pec_fly_machine', 'rear_delt_fly'].map(restDefault)")
      check("gros exercices : 2 min 30 (fentes comprises)", gros == [150] * 5, gros)
      check("petits exercices : 1 min 45", petits == [105] * 8, petits)
      vb = await J("ensureVariant('incline_press_machine', exVariants('incline_press_machine').find(v => v.key === 'v_incline_press_machine_barre_inclinee').key)")
      vc = await J("ensureVariant('bayesian_curl', exVariants('bayesian_curl').find(v => v.key === 'v_bayesian_curl_curl_machine').key)")
      vp = await J("ensureVariant('lat_pulldown_pron', exVariants('lat_pulldown_pron').find(v => /pull_over$/.test(v.key)).key)")
      check("variante d'un gros (barre inclinée) : 2 min 30", await J(f"restDefault('{vb}')") == 150)
      check("variante d'un petit (curl machine) : 1 min 45", await J(f"restDefault('{vc}')") == 105)
      check("pull-over (variante du tirage) : 1 min 45", await J(f"restDefault('{vp}')") == 105)
      # 2) reprise douce : copiée à part une fois, ne sert pas de base, rien supprimé
      olds = await J("Store.ids('rest-old-').map(k => Store.get(k))")
      check("anciennes durées copiées dans les données synchronisées", len(olds) == 1 and olds[0]["values"] == {"lat_raise_cable": 150, "incline_press_machine": 165}, olds)
      check("elles ne remplacent pas les nouvelles durées de départ", await J("[restDefault('lat_raise_cable'), restDefault('incline_press_machine')]") == [105, 150])
      check("rien supprimé sur l'appareil", await J("JSON.parse(localStorage.getItem('muscu_rest'))") == {"lat_raise_cable": 150, "incline_press_machine": 165})
      await pg.reload(); await pg.wait_for_timeout(400)
      check("une seule copie, même après rechargement", await J("Store.ids('rest-old-').length") == 1)
      # 3) durée de base réglée (fiche), synchronisée, de 0:30 à 5:00 par pas de 15 s
      await pg.evaluate("setRest('lat_raise_cable', 120)")
      check("réglée à 2:00 : gardée dans le programme synchronisé", await J("restDefault('lat_raise_cable')") == 120 and await J("Store.get('program').rest.lat_raise_cable") == 120)
      check("bornes et pas de 15 s", await J("[setRest('x1', 10), setRest('x2', 400), setRest('x3', 127)].map(restDefault)") if False else await J("(setRest('cable_crunch', 10), setRest('tri_oh_cable', 400), setRest('hammer_rope', 127), ['cable_crunch','tri_oh_cable','hammer_rope'].map(restDefault))") == [30, 300, 120])
      # 4) ±15 s : seulement pour ce repos
      await pg.evaluate("restStart('lat_raise_cable', false)"); await pg.wait_for_timeout(300)
      await pg.locator("#restBar [data-r='15']").click(); await pg.wait_for_timeout(200)
      check("+15 s allonge ce repos", await J("REST.total") == 135)
      check("+15 s ne change plus la durée mémorisée", await J("restDefault('lat_raise_cable')") == 120)
      await pg.evaluate("restStop(); restStart('lat_raise_cable', true)")
      check("échauffement : 1 min", await J("REST.total") == 60)
      await pg.evaluate("restStop()")
      # 5) fiche web : ligne Repos
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(500)
      await pg.evaluate("ACT.startW({dataset:{v:'Bras'}}); S.tab='workout'; render()"); await pg.wait_for_timeout(300)
      ex0 = await J("liveWorkout().ex[0].id")
      await pg.evaluate("ACT.exInfo({dataset:{v: liveWorkout().ex[0].id, i: '0'}})"); await pg.wait_for_timeout(300)
      sel = pg.locator(".sheet select[data-act=restBase]")
      check("fiche web : choix « Repos » avec la durée de l'exercice", await sel.count() == 1 and await sel.input_value() == str(await J(f"restDefault('{ex0}')")), await sel.input_value() if await sel.count() else "")
      await sel.select_option("165"); await pg.wait_for_timeout(200)
      check("fiche web : 2:45 choisi → durée de base 2:45", await J(f"restDefault('{ex0}')") == 165)
      check("aucune erreur JS", not errs, errs[:2])
      await b.close()
  finally:
    srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
asyncio.run(main())
