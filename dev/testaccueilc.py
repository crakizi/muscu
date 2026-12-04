# Accueil « ★ C revue » (04/12, maquette validée par Vuthy) : semaine en haut (fait / sport / raté / aujourd'hui), « Ta semaine »,
# « Records de la semaine », ligne « Séance de jeudi pas faite », Communauté, Explorer l'app.
# Spec : docs/superpowers/specs/2026-12-04-accueil-c-revue-design.md. Date figée : vendredi 4 déc. 2026 (semaine du 30 nov. au 6 déc.).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testaccueilc.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8832")); SH = f"{D}/shots/accueil/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# outils du test (jamais dans l'app) : vider, créer une séance terminée, une activité, un jour, une pesée, une semaine type
TOOLS = """(() => {
  window.T_reset = () => { Store.ids('').forEach(k => { if (/^(w-|d-)/.test(k)) Store.del(k); }); Store.set('profile', Object.assign({}, profile(), { weekPlan: null })); };
  window.T_w = (k, h, o) => { o = o || {}; const t = parseKey(k).getTime() + (h || 18) * 36e5, id = 'w-' + t;
    Store.set(id, { live: !!o.live, name: o.name || 'Haut', start: t, end: o.live ? undefined : t + 36e5,
      ex: o.ex || [{ id: 'bench_press', sets: [{ w: 60, r: 8, wu: false, t }] }] }); return id; };
  window.T_d = (k, o) => saveDay(k, Object.assign(day(k), o));
  window.T_plan = (arr) => Store.set('profile', Object.assign({}, profile(), { weekPlan: arr }));
  return 1; })()"""
MON, TUE, WED, THU, FRI, SAT, SUN = "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"
ALL_MUSCU = "['muscu','muscu','muscu','muscu','muscu','muscu','muscu']"

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      await pg.clock.set_fixed_time("2026-12-04T12:00:00")
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:200]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      base = f"http://localhost:{PORT}/index.local.html"
      await pg.goto(base); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)
      await J(TOOLS)
      check("date figée : vendredi 4 déc. 2026", await J("todayKey()") == FRI, await J("todayKey()"))

      # ===== Task 1 : états des jours de la semaine =====
      wk = await J("homeWeek()")
      check("semaine : 7 jours", isinstance(wk, list) and len(wk) == 7, wk)
      check("semaine : lundi d'abord, lettres L M M J V S D", isinstance(wk, list) and [d.get("l") for d in wk] == ["L", "M", "M", "J", "V", "S", "D"], wk)
      check("semaine : du lundi 30 nov. au dimanche 6 déc. (deux mois)", isinstance(wk, list) and [d.get("k") for d in wk] == [MON, TUE, WED, THU, FRI, SAT, SUN] and [d.get("n") for d in wk] == [30, 1, 2, 3, 4, 5, 6], wk)
      check("semaine : aujourd'hui = vendredi, un seul", isinstance(wk, list) and [d.get("today") for d in wk] == [False, False, False, False, True, False, False], wk)
      # plancher : aucune séance terminée, semaine type tout « muscu » → aucun jour raté
      await A(f"T_reset(); T_plan({ALL_MUSCU})")
      check("plancher : sans aucune séance terminée, aucun jour raté", await J("homeWeek().map(d => d.state)") == ["", "", "", "", "", "", ""], await J("homeWeek().map(d => d.state)"))
      check("plancher : homeFloor() = null sans séance", await J("homeFloor()") is None)
      # une séance il y a 10 jours : les jours prévus non faits deviennent « ratés »
      old = await J("T_w(addDays('2026-12-04', -10))")
      check("plancher : homeFloor() = jour de la 1re séance terminée", await J("homeFloor()") == "2026-11-24", await J("homeFloor()"))
      lid = await J(f"T_w('{MON}')")
      await A(f"T_w('{MON}', 1, {{ live: true }})")  # une séance en cours ne rend aucun jour rose
      await A(f"T_d('{TUE}', {{ acts: [{{ type: 'Foot', min: 60 }}] }})")
      await A(f"T_d('{THU}', {{ dayType: 'repos' }})")
      st = await J("homeWeek().map(d => d.state)")
      check("fait : séance terminée lundi = « done »", st[0] == "done", st)
      check("fait : les ids des séances du jour", lid in (await J("homeWeek()[0].wids")), await J("homeWeek()[0].wids"))
      check("sport : foot mardi = « sport »", st[1] == "sport", st)
      check("raté : mercredi prévu muscu, rien fait = « miss »", st[2] == "miss", st)
      check("pas raté : jeudi choisi « repos » à la main", st[3] == "", st)
      check("aujourd'hui et les jours à venir : jamais « miss »", st[4:] == ["", "", ""], st)
      await A(f"T_d('{WED}', {{ acts: [{{ type: 'Vélo', min: 40 }}] }})")
      check("cardio fait (vélo) dessiné comme le sport", await J(f"homeDayState('{WED}')") == "sport", await J(f"homeDayState('{WED}')"))
      await A(f"T_d('{WED}', {{ acts: [] }})")
      check("séance en cours seule : pas « done »", await J(f"homeWeek()[0].wids.length") == 1)
      # planned : choix manuel « muscu » un jour où la semaine type dit repos
      await A(f"T_plan(['repos','repos','repos','repos','repos','repos','repos']); T_d('{WED}', {{ dayType: 'muscu' }})")
      check("raté : jour choisi « muscu » à la main, rien fait", await J(f"homeDayState('{WED}')") == "miss", await J(f"homeDayState('{WED}')"))
      check("homePlanned suit le choix manuel puis la semaine type", await J(f"[homePlanned('{WED}'), homePlanned('{THU}'), homePlanned('{TUE}')]") == [True, False, False])
      # séances prévues : 4 jours muscu dans la semaine type, 1 raté → 4 (le raté reste dans le total)
      await A(f"T_reset(); T_w(addDays('2026-12-04', -10)); T_plan(['muscu','repos','muscu','repos','muscu','muscu','repos']); T_w('{MON}')")
      check("prévues : 4 jours muscu, mercredi raté → 4", await J("homePlanCount()") == 4 and await J(f"homeDayState('{WED}')") == "miss", [await J("homePlanCount()"), await J(f"homeDayState('{WED}')")])
      await A(f"T_w('{TUE}'); T_w('{THU}'); T_w('{FRI}', 8); T_w('{FRI}', 10)")
      check("prévues : jamais moins que les faites (5 faites)", await J("homePlanCount()") == 5, await J("homePlanCount()"))

      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]

asyncio.run(main())
