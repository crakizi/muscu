# Saisie d'une série (analyse concurrentielle du 28/11, point 1) : repère série par série, correction d'une série,
# note d'exercice qui revient, réglage « Dernière fois = même routine ». Lancer depuis dev/ après build.py --local.
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8798"))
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
      u = f"http://localhost:{PORT}/index.local.html"
      await pg.goto(u); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(600)
      await pg.click("nav button[data-v=workout]"); await pg.wait_for_timeout(300)
      await (pg.click(".plink") if not await pg.locator(".pchg").count() else pg.wait_for_timeout(0)); await pg.click(".pchg button[data-act=startW][data-v=Bras]")  # bloc 2 : « Changer de séance »; await pg.wait_for_timeout(400)
      card = pg.locator("#app .card").filter(has=pg.locator("[data-act=logSet][data-i='0']"))
      # 1) repère série par série
      last = await pg.evaluate("exerciseHistory(liveWorkout().ex[0].id, liveWorkout()._id)[0].sets.filter(s=>!s.wu)")
      t = await card.locator(".exnext").inner_text()
      n = await pg.evaluate("planSets(program()[liveWorkout().name], liveWorkout().ex[0].id)")  # bloc 2 : séries prévues (réglées, sinon celles de la dernière fois)
      check("repère « Série 1/N · la dernière fois W × R »", t == f"Série 1/{n} · la dernière fois {last[0]['w']} × {last[0]['r']}", t)
      check("kg pré-remplis ≠ 0 quand une valeur précédente existe", float(await pg.input_value("input[data-input=draft][data-i='0'][data-k=w]") or 0) > 0)
      await pg.click("button[data-act=logSet][data-i='0']"); await pg.wait_for_timeout(300); await pg.evaluate("restStop()")
      t = await card.locator(".exnext").inner_text()
      check("après une série : repère de la série 2", t.startswith("Série 2") and (len(last) < 2 or f"{last[1]['w']} × {last[1]['r']}" in t), t)
      # 2) corriger une série faite : tap → Enregistrer / Supprimer
      await card.locator(".set[data-act=editSet] >> nth=0").click(); await pg.wait_for_timeout(250)
      check("tap sur une série : mode correction (Enregistrer + Supprimer)", await card.locator(".set.editing").count() == 1 and "Enregistrer" in await card.locator("[data-act=logSet]").inner_text() and await card.locator("[data-act=delSet]").count() == 1)
      await pg.fill("input[data-input=draft][data-i='0'][data-k=r]", "11"); await card.locator("[data-act=logSet]").click(); await pg.wait_for_timeout(300)
      s = await pg.evaluate("liveWorkout().ex[0].sets.length + ':' + liveWorkout().ex[0].sets[0].r")
      check("Enregistrer corrige la série sans en ajouter", s == "1:11", s)
      await card.locator(".set[data-act=editSet] >> nth=0").click(); await pg.wait_for_timeout(200); await card.locator("[data-act=delSet]").click(); await pg.wait_for_timeout(300)
      check("Supprimer enlève la série", await pg.evaluate("liveWorkout().ex[0].sets.length") == 0)
      # 3) note d'exercice qui revient à la séance suivante
      await pg.click("[data-act=exInfo][data-i='0'] >> nth=0"); await pg.wait_for_timeout(500)
      await pg.fill("input[data-act=exNote]", "siège cran 4"); await pg.locator("input[data-act=exNote]").dispatch_event("change"); await pg.wait_for_timeout(200)
      await pg.click(".sheet [data-act=closeSheet] >> nth=0"); await pg.wait_for_timeout(200)
      check("note enregistrée dans la séance", await pg.evaluate("liveWorkout().ex[0].note") == "siège cran 4")
      await pg.click("button[data-act=logSet][data-i='0']"); await pg.wait_for_timeout(200); await pg.evaluate("restStop(); ACT.finishW()"); await pg.wait_for_timeout(300)
      await (pg.click(".plink") if not await pg.locator(".pchg").count() else pg.wait_for_timeout(0)); await pg.click(".pchg button[data-act=startW][data-v=Bras]")  # bloc 2 : « Changer de séance »; await pg.wait_for_timeout(400)
      check("la note revient sous l'exercice à la séance suivante", "siège cran 4" in await pg.locator("#app .exnote >> nth=0").inner_text())
      # 4) réglage « Dernière fois » : n'importe quelle séance (défaut) / même routine
      check("réglage par défaut : n'importe quelle séance", await pg.evaluate("lastScope()") == "any")
      exid = await pg.evaluate("liveWorkout().ex[0].id")
      await pg.evaluate(f"""(()=>{{ const id='w-autre'; Store.set(id, {{ live:false, name:'Autre', start: Date.now() + 1000, end: Date.now() + 2000, ex:[{{ id:'{exid}', sets:[{{w:99,r:3,t:1}}] }}] }}); }})()""")
      a = await pg.evaluate(f"exerciseHistory('{exid}', liveWorkout()._id, routineOf(liveWorkout()))[0].sets[0].w")
      await pg.evaluate("ACT.lastScope({dataset:{v:'routine'}})"); await pg.wait_for_timeout(100)
      r = await pg.evaluate(f"exerciseHistory('{exid}', liveWorkout()._id, routineOf(liveWorkout()))[0].sets[0].w")
      check("« n'importe quelle séance » prend la séance « Autre », « même routine » l'ignore", a == 99 and r != 99, f"{a} / {r}")
      await pg.click("nav button[data-v=home]"); await pg.wait_for_timeout(200); await pg.click(".dsh-ib[data-v=profile]"); await pg.wait_for_timeout(300)
      await pg.evaluate("rgGo('seance', 'comparer')"); check("réglage dans Réglages › Séance (pas sur l'écran Séance)", await pg.locator("#app [data-act=rglPick][data-id=comparer]").count() == 2)
      check("aucune erreur JS", not errs, errs[:2])
      await b.close()
  finally: srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
asyncio.run(main())
