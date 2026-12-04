# Nutrition : jour de séance ratée = repos (règle C choisie par Vuthy le 04/12).
# Un jour passé prévu « muscu » sans séance, sans activité et sans choix à la main → { type: "repos", src: "raté" } ;
# les objectifs des autres jours ne bougent pas (les calories de la séance ne sont pas redonnées).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testrate.py  (serveur local lancé sur le port 8851)
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8851"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))

# aides posées dans la page : jours vides, séances à une date, semaine type
HELPERS = """
window.T_ = {
  clearAll() { Store.ids('w-').forEach(k => Store.del(k)); Store.ids('d-').forEach(k => Store.del(k)); },
  plan(a) { Store.set('profile', Object.assign({}, Store.get('profile', {}), { weekPlan: a })); },
  prof(o) { Store.set('profile', Object.assign({}, Store.get('profile', {}), o)); },
  emptyDay(k) { Store.set('d-' + k, { entries: [], acts: [] }); },
  gym(k, live) { const t = parseKey(k).getTime() + 12 * 3600e3; Store.set('w-t' + k, live ? { live: true, name: 'Haut', start: t, ex: [] } : { live: false, name: 'Haut', start: t, end: t + 3600e3, ex: [] }); },
  wd(k) { return (parseKey(k).getDay() + 6) % 7; },
};
"""

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT)], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}); errs = []
      pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
      J = lambda expr: pg.evaluate(f"JSON.stringify({expr})")
      async def ev(expr): return json.loads(await J(expr))
      async def A(expr): await pg.evaluate(expr)
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await A("localStorage.clear(); localStorage.setItem('muscu_onb_hide', '1')"); await pg.reload(); await pg.wait_for_timeout(500)
      await A(HELPERS)
      t0, y, y2, tm = await ev("[todayKey(), addDays(todayKey(), -1), addDays(todayKey(), -2), addDays(todayKey(), 1)]")
      M7 = ["muscu"] * 7
      info = lambda k: ev(f"dayTypeInfo('{k}')")

      # ===== 1. dayTypeInfo : la règle =====
      await A(f"T_.clearAll(); T_.plan({json.dumps(M7)}); T_.emptyDay('{y}')")
      check("hier prévu muscu, rien fait → repos (raté)", await info(y) == {"type": "repos", "src": "raté"}, await info(y))
      check("aujourd'hui prévu muscu, rien fait → reste muscu (prévu)", await info(t0) == {"type": "muscu", "src": "prévu"}, await info(t0))
      check("demain prévu muscu → reste muscu (prévu)", await info(tm) == {"type": "muscu", "src": "prévu"}, await info(tm))
      await A(f"Store.set('d-{y}', {{ entries: [], acts: [], dayType: 'muscu' }})")
      check("hier, type « muscu » choisi à la main → manuel (gagne toujours)", await info(y) == {"type": "muscu", "src": "manuel"}, await info(y))
      await A(f"Store.set('d-{y}', {{ entries: [], acts: [{{ type: 'Foot', min: 90, kcal: 600 }}] }})")
      check("hier, foot noté → sport (fait)", await info(y) == {"type": "sport", "src": "fait"}, await info(y))
      await A(f"T_.emptyDay('{y}'); T_.gym('{y}')")
      check("hier, séance faite → muscu (fait)", await info(y) == {"type": "muscu", "src": "fait"}, await info(y))
      await A(f"Store.del('w-t{y}'); T_.gym('{y}', true)")
      check("hier, séance commencée jamais terminée → muscu (fait), pas raté", (await info(y))["src"] == "fait", await info(y))
      await A(f"Store.del('w-t{y}')")
      wy = await ev(f"T_.wd('{y}')")
      await A(f"T_.plan({json.dumps(['repos' if i == wy else 'muscu' for i in range(7)])})")
      check("hier prévu repos → repos (prévu), pas raté", await info(y) == {"type": "repos", "src": "prévu"}, await info(y))
      await A(f"T_.plan({json.dumps(['sport' if i == wy else 'muscu' for i in range(7)])})")
      check("hier prévu sport, rien fait → sport (prévu) : la règle ne vise que la muscu", await info(y) == {"type": "sport", "src": "prévu"}, await info(y))

      # ===== 2. dayTargets : règle C (les autres jours ne bougent pas) =====
      W = await ev("weekKey(parseKey(addDays(todayKey(), -14)))")
      wk = await ev(f"[0,1,2,3,4,5,6].map(i => addDays('{W}', i))")
      lun, mar, mer, ven = wk[0], wk[1], wk[2], wk[4]
      await A(f"T_.clearAll(); T_.plan(['muscu','repos','muscu','repos','muscu','repos','repos']); T_.gym('{lun}'); T_.gym('{mer}')")
      kc = lambda k: ev(f"dayTargets('{k}').kcal")
      week = lambda: ev(f"[0,1,2,3,4,5,6].reduce((s, i) => s + dayTargets(addDays('{W}', i)).kcal, 0)")
      v_ven, v_mar, m1, s1 = await kc(ven), await kc(mar), await kc(lun), await week()
      check("vendredi raté (semaine passée) = objectif d'un jour de repos", v_ven == v_mar, f"ven {v_ven} / mar {v_mar}")
      await A(f"T_.gym('{ven}')")
      m2, v_ven2, s2 = await kc(lun), await kc(ven), await week()
      check("règle C : le lundi (muscu fait) a le même objectif avec ou sans le vendredi raté", m1 == m2, f"{m1} / {m2}")
      check("séance du vendredi notée après coup → vendredi redevient un jour muscu", v_ven2 == m2, f"{v_ven2} / {m2}")
      check("total de la semaine : le jour raté n'est pas redonné (− écart muscu / repos)", abs((s2 - s1) - (m2 - v_mar)) <= 2, f"{s2} − {s1} vs {m2} − {v_mar}")
      await A(f"Store.del('w-t{ven}'); T_.prof({{ cycleOn: false }})")
      check("écart désactivé → objectif fixe, même le jour raté", await kc(ven) == await ev("targets().kcal"), [await kc(ven), await ev("targets().kcal")])
      await A("T_.prof({ cycleOn: true })")

      # ===== 3. jours fixes (programme réglé en jours fixes) =====
      await A(f"T_.clearAll(); T_.plan({json.dumps(M7)}); T_.emptyDay('{y}'); T_.emptyDay('{y2}')")
      await A(f"progWrite(doc => {{ const R = doc.progs[doc.active || 'mine']; R.adv = Object.assign({{}}, R.adv || {{}}, {{ fixed: true, fdays: {{ 'Haut': [{wy}] }} }}); }})")
      check("jours fixes : jour fixe passé sans séance → raté", await info(y) == {"type": "repos", "src": "raté"}, await info(y))
      check("jours fixes : jour hors jours fixes → repos prévu, jamais raté", await info(y2) == {"type": "repos", "src": "prévu"}, await info(y2))
      await A("progWrite(doc => { const R = doc.progs[doc.active || 'mine']; R.adv = Object.assign({}, R.adv, { fixed: false, fdays: {} }); })")

      # ===== 4. affichage =====
      check("libellé : daySrcLabel('raté') = « séance pas faite », les autres inchangés", await ev("typeof daySrcLabel === 'function' && [daySrcLabel('raté'), daySrcLabel('prévu'), daySrcLabel('fait'), daySrcLabel('manuel')]") == ["séance pas faite", "prévu", "fait", "manuel"])
      await A(f"T_.clearAll(); T_.plan({json.dumps(M7)}); T_.emptyDay('{y}'); S.tab = 'today'; S.day = '{y}'; render()"); await pg.wait_for_timeout(200)
      pill = await pg.inner_text(".dtpill") if await pg.locator(".dtpill").count() else ""
      check("pastille d'hier : « Jour repos · séance pas faite »", "Jour repos" in pill and "séance pas faite" in pill, pill)
      await pg.screenshot(path=f"{D}/shots/nutrition/rate-pastille.png")
      await A(f"S.day = '{t0}'; render()"); await pg.wait_for_timeout(150)
      pill0 = await pg.inner_text(".dtpill") if await pg.locator(".dtpill").count() else ""
      check("pastille d'aujourd'hui : « Jour muscu · prévu » (inchangé)", "Jour muscu" in pill0 and "prévu" in pill0, pill0)
      await A("S.tab = 'profile'; render()"); await pg.wait_for_timeout(200)
      body = await pg.inner_text("body")
      i = body.find("Objectifs selon le jour")
      PHRASE = "Mêmes protéines tous les jours. En moyenne sur la semaine, tu restes à ton objectif. Séance prévue pas faite = jour repos ; les autres jours ne changent pas."  # version courte choisie par Vuthy le 05/12
      check("Profil › Objectifs selon le jour : la phrase courte choisie par Vuthy", i >= 0 and PHRASE in body[i:i + 2000], body[i:i + 2000].strip().splitlines()[-1][:160] if i >= 0 else "carte absente")
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']}/{RES['ok'] + len(RES['bad'])} OK")
  if RES["bad"]: raise SystemExit(1)

asyncio.run(main())
