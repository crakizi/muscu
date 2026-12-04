# Accueil « ★ C revue » (04/12, maquette validée par Vuthy) : semaine en haut (fait / sport / raté / aujourd'hui), « Ta semaine »,
# « Records de la semaine », ligne « Séance de jeudi pas faite », Communauté, Explorer l'app.
# Spec : docs/superpowers/specs/2026-12-04-accueil-c-revue-design.md. Date figée : vendredi 4 déc. 2026 (semaine du 30 nov. au 6 déc.).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testaccueilc.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8832")); SH = f"{D}/shots/accueil/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def dd(v): return v if isinstance(v, dict) else {}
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

      # ===== Task 2 : « Ta semaine », « Records de la semaine », ligne « pas faite » =====
      # poids moyen : lundi → aujourd'hui, comparé à toute la semaine d'avant (gris neutre à l'écran)
      await A(f"T_reset(); T_d('{MON}', {{ weight: 80.0 }}); T_d('{WED}', {{ weight: 80.4 }}); T_d(addDays('{MON}', -3), {{ weight: 80.6 }})")
      hw = await J("homeWeight()")
      check("poids moyen : 80,0 et 80,4 → 80,2 ; semaine d'avant 80,6 → −0,4", isinstance(hw, dict) and hw.get("avg") == 80.2 and hw.get("diff") == -0.4, hw)
      await A(f"T_reset(); T_d(addDays('{MON}', -3), {{ weight: 80.6 }})")
      hw = await J("homeWeight()")
      check("poids moyen : sans pesée cette semaine → avg null", isinstance(hw, dict) and hw.get("avg") is None and hw.get("diff") is None, hw)
      await A(f"T_reset(); T_d('{TUE}', {{ weight: 79.9 }})")
      hw = await J("homeWeight()")
      check("poids moyen : sans pesée la semaine d'avant → diff null", isinstance(hw, dict) and hw.get("avg") == 79.9 and hw.get("diff") is None, hw)
      # records de la semaine : une ligne par record, l'ancien meilleur du même type
      BP = lambda w, r: f"{{ ex: [{{ id: 'bench_press', sets: [{{ w: {w}, r: {r}, wu: false }}] }}] }}"
      SQ = lambda w, r: f"{{ ex: [{{ id: 'squat', sets: [{{ w: {w}, r: {r}, wu: false }}] }}] }}"
      await A(f"T_reset(); T_w(addDays('{MON}', -12), 18, {BP(95, 5)}); T_w(addDays('{MON}', -5), 18, {BP(100, 5)}); T_w('{TUE}', 18, {BP(105, 5)})")
      R = await J("homeWeekRecords()")
      L = (R or {}).get("list") if isinstance(R, dict) else None
      check("records : 105×5 après 100×5 → 1 ligne (pas le record de la semaine d'avant)", isinstance(R, dict) and R.get("total") == 1 and isinstance(L, list) and len(L) == 1, R)
      r0 = L[0] if L else {}
      check("records : type « charge », avant « 100 kg »", r0.get("type") == "charge" and r0.get("before") == "100 kg", r0)
      check("records : la vraie série « 105 kg × 5 », le jour, le nom", "105 kg" in (r0.get("setTxt") or "") and r0.get("k") == TUE and bool(r0.get("name")) and r0.get("exId") == "bench_press" and bool(r0.get("label")), r0)
      await A(f"T_w(addDays('{MON}', -12), 17, {SQ(100, 5)}); T_w('{MON}', 18, {SQ(110, 5)}); T_w('{WED}', 18, {SQ(120, 5)}); T_w('{THU}', 18, {SQ(130, 5)})")
      R = await J("homeWeekRecords()")
      L = dd(R).get("list") or []
      check("records : 4 cette semaine → total 4, 3 lignes", isinstance(R, dict) and R.get("total") == 4 and len(L) == 3, R)
      check("records : le plus récent d'abord (jeudi, mercredi, mardi)", [x.get("k") for x in L] == [THU, WED, TUE], [x.get("k") for x in L])
      check("records : « avant » compte les séances d'avant de la semaine (mercredi : avant 110 kg)", len(L) > 1 and L[1].get("before") == "110 kg", L[1:2])
      check("records : n = 1 → 1 ligne, total inchangé", await J("[homeWeekRecords(todayKey(), 1).list.length, homeWeekRecords(todayKey(), 1).total]") == [1, 4])
      await A(f"T_reset(); T_w(addDays('{MON}', -5), 18, {BP(100, 5)}); T_w('{WED}', 18, {BP(80, 8)})")
      r0 = dd(await J("homeWeekRecords().list[0]"))
      check("records : reps max → avant « 5 reps »", r0.get("type") == "reps" and r0.get("before") == "5 reps", r0)
      await A("T_reset()")
      check("records : aucun → total 0, liste vide", await J("homeWeekRecords()") == {"total": 0, "list": []}, await J("homeWeekRecords()"))
      # ligne « Séance de mercredi pas faite » : seulement si Muscu fournit progSkipNext / progUnskip / progSkipInfo
      PLAN_MW = "['muscu','repos','muscu','repos','muscu','repos','repos']"
      await A(f"T_reset(); T_w(addDays('{FRI}', -10)); T_plan({PLAN_MW}); T_w('{MON}')")
      check("pas faite : sans les fonctions de Muscu → rien", await J("homeMissed()") is None, await J("homeMissed()"))
      await A("window.__skip = null; window.progSkipNext = () => ({ name: 'Haut', next: 'Bas' }); window.progUnskip = () => true; window.progSkipInfo = () => window.__skip")
      hm = await J("homeMissed()")
      check("pas faite : mercredi raté, rien depuis → « mercredi »", isinstance(hm, dict) and hm.get("jour") == "mercredi" and hm.get("k") == WED, hm)
      tid = await J(f"T_w('{THU}')")
      check("pas faite : séance faite jeudi → rien", await J("homeMissed()") is None, await J("homeMissed()"))
      await A(f"Store.del('{tid}')")
      await A(f"window.__skip = {{ name: 'Haut', at: parseKey('{THU}').getTime() + 9 * 36e5 }}")
      check("pas faite : « Passer » fait jeudi → rien", await J("homeMissed()") is None, await J("homeMissed()"))
      await A(f"window.__skip = {{ name: 'Haut', at: parseKey('{TUE}').getTime() + 9 * 36e5 }}")
      check("pas faite : « Passer » plus ancien que le jour raté → la ligne revient", dd(await J("homeMissed()")).get("jour") == "mercredi", await J("homeMissed()"))
      await A("window.__skip = null; window.__pd = JSON.stringify(progDocR()); const d = progDocR(), id = d.active || 'mine'; d.progs = d.progs || {}; "
              "d.progs[id] = Object.assign({}, d.progs[id], { adv: Object.assign({}, (d.progs[id] || {}).adv, { fixed: true, fdays: { 0: ['Haut'] } }) }); Store.set('program', d)")
      check("pas faite : programme « jours fixes » (vrai réglage) → rien", await J("progFixedOn(progAdv())") is True and await J("homeMissed()") is None, await J("homeMissed()"))
      await A("Store.set('program', JSON.parse(window.__pd))")
      lv = await J(f"T_w('{FRI}', 9, {{ live: true }})")
      check("pas faite : séance en cours → rien", await J("homeMissed()") is None, await J("homeMissed()"))
      await A(f"Store.del('{lv}')")
      td = await J(f"T_w('{FRI}', 8)")
      check("pas faite : séance faite aujourd'hui → rien", await J("homeMissed()") is None, await J("homeMissed()"))
      await A(f"Store.del('{td}')")
      check("pas faite : toujours là après nettoyage", dd(await J("homeMissed()")).get("jour") == "mercredi", await J("homeMissed()"))
      # fenêtre : aujourd'hui + les 6 jours d'avant (vendredi dernier aurait le même nom qu'aujourd'hui)
      await A(f"T_reset(); T_w(addDays('{FRI}', -20)); T_plan(['repos','repos','repos','repos','muscu','repos','repos'])")
      check("pas faite : vendredi dernier (il y a 7 jours) → rien", await J("homeMissed()") is None, await J("homeMissed()"))
      await A("T_plan(['repos','repos','repos','repos','repos','muscu','repos'])")
      check("pas faite : samedi dernier (il y a 6 jours) → « samedi »", dd(await J("homeMissed()")).get("jour") == "samedi", await J("homeMissed()"))
      # homeData : les nouveaux morceaux
      await A(f"T_reset(); T_w(addDays('{FRI}', -10), 18, {BP(100, 5)}); T_plan({PLAN_MW}); T_w('{MON}', 18, {BP(105, 5)}); T_d('{MON}', {{ weight: 81 }})")
      HD = await J("(() => { const H = homeData(); return { wl: H.week.length, wnum: H.wnum, rt: H.recs.total, miss: H.miss, keep: ['kcal','mac','next','sea','fin','amis'].every(x => x in H) }; })()")
      check("homeData : semaine, Ta semaine, records, pas faite", isinstance(HD, dict) and HD.get("wl") == 7 and HD.get("rt") == 1 and dd(HD.get("miss")).get("jour") == "mercredi" and HD.get("keep"), HD)
      wn = HD.get("wnum") if isinstance(HD, dict) else {}
      check("homeData.wnum : 1 faite / 3 prévues, 1 record, poids 81", isinstance(wn, dict) and wn.get("done") == 1 and wn.get("plan") == 3 and wn.get("rec") == 1 and dd(wn.get("w")).get("avg") == 81, wn)
      await A("delete window.progSkipNext; delete window.progUnskip; delete window.progSkipInfo")

      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]

asyncio.run(main())
