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
# faux amis (test seulement) : la forme des données de friends.js — FR, frOn, frFriends (comme testaccueil.py)
FAKE_FR = """(() => { window.FR = { me: { pseudo: 'moi' }, links: [], people: { u1: { user_id: 'u1', pseudo: 'Léo' }, u2: { user_id: 'u2', pseudo: 'Sarah' } }, mine: [],
  shares: { u1: [{ id: 's1', kind: 'workout', title: 'Push A', summary: '2 records', created_at: '2026-12-01T10:00:00Z' }, { id: 's4', kind: 'workout', title: 'Jambes', summary: '', created_at: '2026-11-28T10:00:00Z' }],
            u2: [{ id: 's2', kind: 'recipe', title: 'Wrap 42 g protéines', summary: '', created_at: '2026-12-01T11:00:00Z' },
                 { id: 's3', kind: 'diet', title: 'Sèche douce', summary: '', created_at: '2026-11-29T11:00:00Z' }] }, loaded: true };
  window.frOn = () => true; window.frFriends = () => [FR.people.u1, FR.people.u2]; window.frMeId = () => 'me'; render(); return true; })()"""
NOFR = "(() => { delete window.FR; window.frOn = undefined; window.frFriends = undefined; render(); return true; })()"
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
      await A("Store.set('profile', Object.assign({}, profile(), { autoClose: 0 }))")  # sinon la fermeture après 5 h termine cette vieille séance pendant l'essai (PC chargé)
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
      # (sans la séance de lundi : faite un jour non prévu, elle compterait pour ce mercredi, choix de Vuthy du 05/12)
      await A(f"Store.del('{lid}'); T_plan(['repos','repos','repos','repos','repos','repos','repos']); T_d('{WED}', {{ dayType: 'muscu' }})")
      check("raté : jour choisi « muscu » à la main, rien fait", await J(f"homeDayState('{WED}')") == "miss", await J(f"homeDayState('{WED}')"))
      check("homePlanned suit le choix manuel puis la semaine type", await J(f"[homePlanned('{WED}'), homePlanned('{THU}'), homePlanned('{TUE}')]") == [True, False, False])
      # séances prévues : 4 jours muscu dans la semaine type, 1 raté → 4 (le raté reste dans le total)
      await A(f"T_reset(); T_w(addDays('2026-12-04', -10)); T_plan(['muscu','repos','muscu','repos','muscu','muscu','repos']); T_w('{MON}')")
      check("prévues : 4 jours muscu, mercredi raté → 4", await J("homePlanCount()") == 4 and await J(f"homeDayState('{WED}')") == "miss", [await J("homePlanCount()"), await J(f"homeDayState('{WED}')")])
      await A(f"T_w('{TUE}'); T_w('{THU}'); T_w('{FRI}', 8); T_w('{FRI}', 10)")
      check("prévues : jamais moins que les faites (5 faites)", await J("homePlanCount()") == 5, await J("homePlanCount()"))
      # choix de Vuthy (05/12) : une séance faite un autre jour compte pour un jour prévu (« mardi au lieu de mercredi ») ;
      # s'il manque D séances dans la semaine, seuls les D jours prévus vides les plus récents sont ratés
      MWF = "['muscu','repos','muscu','repos','muscu','repos','repos']"
      await A(f"T_reset(); T_w(addDays('2026-12-04', -10)); T_plan({MWF}); T_w('{MON}'); T_w('{TUE}')")
      st = await J("homeWeek().map(d => d.state)")
      check("mardi au lieu de mercredi : mercredi pas raté", st[:4] == ["done", "done", "", ""], st)
      await A(f"T_reset(); T_w(addDays('2026-12-04', -10)); T_plan({MWF}); T_w('{TUE}')")
      st = await J("homeWeek().map(d => d.state)")
      check("1 séance (mardi) pour lundi et mercredi : seul mercredi (le plus récent) est raté", st[:4] == ["", "done", "miss", ""], st)
      await A(f"T_reset(); T_w(addDays('2026-12-04', -10)); T_plan({MWF}); T_w('{MON}'); T_w('{THU}')")
      st = await J("homeWeek().map(d => d.state)")
      check("séance jeudi après mercredi vide : mercredi pas raté", st[:4] == ["done", "", "", "done"], st)
      await A(f"T_reset(); T_w(addDays('2026-12-04', -10)); T_plan({MWF})")
      st = await J("homeWeek().map(d => d.state)")
      check("rien fait cette semaine : lundi et mercredi ratés", st[:4] == ["miss", "", "miss", ""], st)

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
      check("records : aucun → total 0, liste vide, aucun ancien record", await J("homeWeekRecords()") == {"total": 0, "all": 0, "list": []}, await J("homeWeekRecords()"))
      # ligne « Séance de mercredi pas faite » : seulement si Muscu fournit progSkipNext / progUnskip / progSkipInfo
      PLAN_MW = "['muscu','repos','muscu','repos','muscu','repos','repos']"
      await A(f"T_reset(); T_w(addDays('{FRI}', -10)); T_plan({PLAN_MW}); T_w('{MON}')")
      # fusion du 05/12 : les vraies fonctions de Muscu (progs.js) sont là → la ligne « pas faite » apparaît avec elles
      if await J("typeof progSkipNext === 'function'"):
        check("pas faite : avec les vraies fonctions de Muscu → mercredi", (await J("homeMissed()") or {}).get("jour") == "mercredi", await J("homeMissed()"))
      await A("window.progSkipNext = undefined; window.progUnskip = undefined; window.progSkipInfo = undefined")
      check("pas faite : sans les fonctions de Muscu → rien", await J("homeMissed()") is None, await J("homeMissed()"))
      await A("window.__skip = null; window.progSkipNext = () => ({ name: 'Haut', next: 'Bas' }); window.progUnskip = () => true; window.progSkipInfo = () => window.__skip")
      hm = await J("homeMissed()")
      check("pas faite : mercredi raté, rien depuis → « mercredi »", isinstance(hm, dict) and hm.get("jour") == "mercredi" and hm.get("k") == WED, hm)
      tid = await J(f"T_w('{THU}')")
      check("pas faite : séance faite jeudi → rien", await J("homeMissed()") is None, await J("homeMissed()"))
      await A(f"Store.del('{tid}')")
      tid = await J(f"T_w('{TUE}')")
      check("pas faite : séance mardi au lieu de mercredi → rien (choix de Vuthy)", await J("homeMissed()") is None, await J("homeMissed()"))
      await A(f"Store.del('{tid}')")
      await A(f"window.__skip = {{ name: 'Haut', at: parseKey('{THU}').getTime() + 9 * 36e5 }}")
      check("pas faite : « Passer » fait jeudi → rien", await J("homeMissed()") is None, await J("homeMissed()"))
      await A(f"window.__skip = {{ name: 'Haut', at: parseKey('{TUE}').getTime() + 9 * 36e5 }}")
      check("pas faite : « Passer » plus ancien que le jour raté → la ligne revient", dd(await J("homeMissed()")).get("jour") == "mercredi", await J("homeMissed()"))
      # « Passer » appuyé le mercredi matin vise un jour plus ancien (la ligne n'apparaît qu'après le jour raté) : mercredi reste à rattraper
      await A(f"window.__skip = {{ name: 'Haut', at: parseKey('{WED}').getTime() + 9 * 36e5 }}")
      check("pas faite : « Passer » fait le jour même du jour raté → la ligne revient", dd(await J("homeMissed()")).get("jour") == "mercredi", await J("homeMissed()"))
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
      await A("window.progSkipNext = undefined; window.progUnskip = undefined; window.progSkipInfo = undefined")  # « delete » ne retire pas une fonction déclarée (vraies fonctions de Muscu depuis la fusion du 05/12)

      # ===== Task 3 : l'écran =====
      async def txt(sel="#app"): return await pg.inner_text(sel) if await pg.locator(sel).count() else ""
      async def click(sel, wait=300): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def home(): await A("closeSheet && closeSheet(); S.homeDayOpen = null; S.homeMove = null; S.hstSheet = null; S.tab = 'home'; render(); window.scrollTo(0, 0)"); await pg.wait_for_timeout(150)
      async def shot(n, both=True, w=390):
        for dark in ([False, True] if both else [False]):
          await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); applyTheme()"); await home()
          h = await J("document.documentElement.scrollHeight"); await pg.set_viewport_size({"width": w, "height": max(844, h)}); await pg.wait_for_timeout(150)
          await pg.wait_for_timeout(250)  # juste après le changement de taille, Chrome refuse parfois la capture (vu sur le PC, 30/12)
          await pg.screenshot(path=SH + (n.replace(".png", "-sombre.png") if dark else n))
        await pg.set_viewport_size({"width": 390, "height": 844}); await A("localStorage.removeItem('muscu_theme'); applyTheme()"); await home()
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(700); await pg.evaluate("fgCfgSet({ ac: 1 })")  # « à finir vite » sur l'Accueil : seulement si choisi (25/12)
      await J(TOOLS)
      # semaine connue : séance lundi (record au couché), foot mardi, mercredi raté, jeudi repos, pesées
      await A(f"T_reset(); T_w(addDays('{FRI}', -10), 18, {BP(100, 5)}); T_plan({PLAN_MW}); T_w('{MON}', 18, {BP(105, 5)}); "
              f"T_d('{TUE}', {{ acts: [{{ type: 'Foot', min: 60 }}] }}); T_d('{MON}', {{ weight: 80.0 }}); T_d('{WED}', {{ weight: 80.4 }}); T_d(addDays('{MON}', -3), {{ weight: 80.6 }})")
      await A("window.__skip = null; window.__skips = 0; window.__unskips = 0; "
              "window.progSkipNext = () => { window.__skips++; window.__skip = { name: 'Haut', at: Date.now() }; return { name: 'Haut', next: 'Bas' }; }; "
              "window.progUnskip = () => { window.__unskips++; window.__skip = null; return true; }; window.progSkipInfo = () => window.__skip")
      keysB = await J("Store.ids('').sort()")
      await home()
      order = await J("[...document.querySelectorAll('#app .hweek, #app .hcal, #app .hsea, #app .hsc, #app .hstat, #app .hff, #app .hpt, #app .hwk, #app .hrecs, #app .hrecs0, #app .hcom, #app .hexp')].map(e => e.classList[0])")
      await shot("c-rate.png"); await shot("c-375.png", both=False, w=375)
      check("ordre (nouvel accueil, 29/12) : semaine, nutrition, séance, raccourcis, Stats du jour, à finir vite, Pour toi, Ta semaine, records", order == ["hweek", "hcal", "hsea", "hsc", "hstat", "hff", "hpt", "hwk", "hrecs"], order)
      dt = await J("new Date().toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })")
      check("en-tête : « Aujourd'hui », la date courte, le coach (le Profil est un onglet)", "Aujourd" in await txt(".hhead") and dt in await txt(".hhead") and await pg.locator(".hhead [data-v=coach]").count() == 1 and await pg.locator(".hhead [data-v=profile]").count() == 0, [dt, await txt(".hhead")])
      check("semaine fine : 7 jours, aujourd'hui marqué une fois, plus de « AUJ. »", await pg.locator(".hweek .hday").count() == 7 and await pg.locator(".hday.today[aria-current=date]").count() == 1 and "AUJ." not in await txt(".hweek"))
      check("semaine : lundi fait, mardi sport, mercredi raté", await J("[...document.querySelectorAll('.hday')].slice(0, 4).map(b => ['done', 'sport', 'miss'].find(c => b.classList.contains(c)) || '')") == ["done", "sport", "miss", ""])
      check("semaine : jour raté barré", "line-through" in (await J("getComputedStyle(document.querySelector('.hday.miss .hday-n')).textDecorationLine") or ""))
      check("semaine : nom lu « mercredi 2 : séance ratée »", await J(f"document.querySelector('.hday[data-v=\"{WED}\"]').getAttribute('aria-label')") == "mercredi 2 : séance ratée")
      check("semaine : plus de légende (29/12)", await pg.locator(".hleg").count() == 0)
      check("nutrition : anneau (parts de couleur quand on a mangé), barres P G L, icônes ＋ et scanner", await pg.locator(".hcal .hn2-ring").count() == 1 and await pg.locator(".hcal .hn2-m").count() == 3 and await pg.locator(".hcal [data-act=scanHub]").count() == 1 and await pg.locator(".hcal .hn2-add").count() == 1)
      # séance pas faite
      check("pas faite : « Séance de mercredi pas faite »", "Séance de mercredi pas faite" in await txt(".hs2[data-st=miss]"), await txt(".hsea"))
      check("pas faite : « La faire maintenant » (démarre la séance) et « Passer », plus de « Commencer »",
            await pg.locator(".hsea [data-start]").count() == 1 and "La faire maintenant" in await txt(".hsea [data-start]") and await pg.locator(".hsea [data-act=homeSkip]").count() == 1
            and "Commencer" not in await txt(".hsea"), await txt(".hsea"))
      await click(".hsea [data-act=homeSkip]")
      check("Passer : progSkipNext appelé une fois, la ligne disparaît", await J("window.__skips") == 1 and await pg.locator(".hs2[data-st=miss]").count() == 0)
      check("Passer : message avec « Annuler »", await pg.locator(".toast").count() == 1 and "Annuler" in await txt(".toast"), await txt(".toast"))
      await click(".toast [data-act=homeUndo]")
      check("Annuler : progUnskip appelé, la ligne revient", await J("window.__unskips") == 1 and await pg.locator(".hs2[data-st=miss]").count() == 1 and await pg.locator(".toast").count() == 0)
      await click(".hsea [data-act=homeSkip]"); await pg.wait_for_timeout(5300)
      check("Passer : le message part après 5 s", await pg.locator(".toast").count() == 0 and await J("window.__skips") == 2)
      await A("window.__skip = null"); await home()
      # Ta semaine
      wkT = {k: await txt(f".hwk-c[data-k={k}]") for k in ["seances", "records", "poids"]}
      check("Ta semaine : Séances « 1 / 3 », Records « 1 battus », Poids moy. « 80,2 » « −0,4 kg »", "1 / 3" in wkT["seances"] and "1" in wkT["records"] and "battu" in wkT["records"] and "80,2" in wkT["poids"] and "−0,4 kg" in wkT["poids"], wkT)
      await click(".hwk-c[data-k=seances]"); check("Ta semaine › Séances → Progrès › Séances", await J("[S.tab, S.progTab]") == ["progress", "seances"])
      await home(); await click(".hwk-c[data-k=records]"); check("Ta semaine › Records → écran Records", await J("[S.tab, S.progSub]") == ["progress", "records"])
      await home(); await click(".hwk-c[data-k=poids]"); check("Ta semaine › Poids → Progrès › Corps", await J("[S.tab, S.progTab]") == ["progress", "corps"])
      # records de la semaine
      await home()
      check("records : 1 ligne, « avant : 100 kg », la série « 105 kg × 5 »", await pg.locator(".hrecs .hrw").count() == 1 and "avant : 100 kg" in await txt(".hrw") and "105 kg × 5" in await txt(".hrw"), await txt(".hrecs"))
      # médaille (choix de Vuthy, 05/12) : la photo de l'exercice, un petit 🏆 dans son coin ; plus de rond 🏆 à la place de la photo
      RH = "(() => { const h = homeRecsHTML(homeWeekRecords()); return [h.includes('class=\"hrec-ph\"'), h.includes(exThumb(exImgOf('bench_press')))]; })()"
      check("records : la photo de l'exercice (vignette du catalogue)", await J(RH) == [True, True], await J(RH))
      check("records : un petit trophée sur la photo de chaque ligne", await pg.locator(".hrw .hrec-ph .hrec-bd").count() == 1 and "🏆" in await txt(".hrw .hrec-bd"), await J("document.querySelector('.hrw') && document.querySelector('.hrw').innerHTML"))
      check("records : plus de rond 🏆 à la place de la photo", await pg.locator(".hrec-i").count() == 0)
      L0 = await J("(() => { const b = document.querySelector('.hrw .hrec-ph b'); return b ? [b.textContent, getEx('bench_press').name.charAt(0).toUpperCase()] : null; })()")
      check("records : sous la photo, la 1re lettre de l'exercice (visible si la photo manque)", isinstance(L0, list) and L0[0] == L0[1], L0)
      UNK = "(() => { const h = homeRecsHTML({ total: 1, all: 1, list: [{ exId: 'zz_perso_test', name: 'mon exo', type: 'charge', label: 'charge max', k: todayKey(), setTxt: '10 kg × 5', before: '' }] }); return [h.includes('<img'), h.includes('>M</b>'), h.includes('hrec-bd')]; })()"
      check("records : exercice sans photo → la lettre « M », pas d'image, toujours la médaille", await J(UNK) == [False, True, True], await J(UNK))
      NW = "(() => { const e = [...document.querySelectorAll('.hrw .hrec-t span span')].find(x => x.textContent.startsWith('avant')); return e ? [e.textContent, getComputedStyle(e).whiteSpace] : null; })()"
      check("records : « avant : 100 kg » d'un seul morceau (pas coupé en fin de ligne)", await J(NW) == ["avant : 100 kg", "nowrap"], await J(NW))
      await click(".hrw"); check("records : toucher une ligne → la page de l'exercice (lot B, 31/12)", await J("[S.progSub, S.ppExId]") == ["ex", "bench_press"], await J("[S.progSub, S.ppExId]"))
      await home(); await click(".hrecsec [data-act=homeRecs]"); check("records : « Tout voir › » → écran Records", await J("[S.tab, S.progSub]") == ["progress", "records"])
      # Communauté et Explorer l'app (sans amis)
      await home()
      check("sans amis : ni Communauté, ni « Explorer l'app », ni ligne d'ami, ni raccourci Amis (29/12)", await pg.locator(".hcom, .hexp, .hfr, .hsc [data-act=amisOpen]").count() == 0)
      t = await txt()
      check("ni NaN ni undefined", "NaN" not in t and "undefined" not in t, t[:300])
      check("aucune clé du Store en plus", await J("Store.ids('').sort()") == keysB, [k for k in await J("Store.ids('')") if k not in keysB])
      await J(FAKE_FR); await home()
      check("avec amis : une ligne d'ami dans la carte et le raccourci Amis", await pg.locator(".hff .hfr").count() == 1 and await pg.locator(".hsc [data-act=amisOpen]").count() == 1, await txt(".hff"))
      await click(".hsc [data-act=amisOpen]"); check("raccourci Amis → page Amis", await J("S.tab") == "amis")
      await J(NOFR); await home()
      wid = await J(f"T_w('{WED}', 18, {BP(107.5, 5)})"); await home()
      check("semaine normale : mercredi fait, plus de ligne « pas faite »", await pg.locator(".hday.miss").count() == 0 and await pg.locator(".hs2[data-st=miss]").count() == 0)
      await shot("c-sans-amis.png")
      await J(FAKE_FR); await shot("c-normale-amis-TEST.png"); await J(NOFR)
      await A(f"Store.del('{wid}')"); await home()
      # débordement : 390, 375, grand texte
      OVER = "(() => { const W = innerWidth; return [document.documentElement.scrollWidth > W, [...document.querySelectorAll('#app *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('.hpt')).map(e => e.className).slice(0, 4)]; })()"
      check("pas de débordement à 390 px", await J(OVER) == [False, []], await J(OVER))
      await pg.set_viewport_size({"width": 375, "height": 812}); await home()
      check("pas de débordement à 375 px", await J(OVER) == [False, []], await J(OVER))
      # grand texte : le CSS est en px, donc on agrandit toute la page (zoom ×1,3, comme le zoom du texte d'un téléphone) et on vérifie que ça grossit vraiment
      h0 = await J("document.querySelector('.hweek').getBoundingClientRect().height")
      await A("document.body.style.zoom = '1.3'"); await home()
      h1 = await J("document.querySelector('.hweek').getBoundingClientRect().height")
      check("grand texte : la semaine est vraiment agrandie (×1,3)", isinstance(h0, (int, float)) and isinstance(h1, (int, float)) and h1 > h0 * 1.2, [h0, h1])
      check("pas de débordement en grand texte (×1,3) à 375 px", await J(OVER) == [False, []], await J(OVER))
      await A("document.body.style.zoom = ''"); await pg.set_viewport_size({"width": 390, "height": 844}); await home()
      # toucher un jour
      # lot 3 (§ 8) : une bulle sous le jour ; sa ligne de séance ouvre la séance, sa ligne de repas le Journal de ce jour
      await click(f".hday[data-v='{MON}']"); check("toucher lundi : la bulle, une ligne de séance", await J("[S.tab, document.querySelectorAll('.hdb [data-act=homeDayW]').length]") == ["home", 1])
      await click(".hdb [data-act=homeDayW]"); check("la ligne de séance de lundi → sa page", await J("S.tab") == "histw")
      await home(); await click(f".hday[data-v='{TUE}']")
      if await J("!!document.querySelector('.hdb [data-act=homeDayJ]')"):
        await click(".hdb [data-act=homeDayJ]"); check("mardi : la ligne des repas → le Journal à ce jour", await J("[S.tab, S.day]") == ["today", TUE])
      elif await J("/Foot/.test(document.querySelector('.hdb').textContent)"): check("mardi (foot noté) : une ligne pour le sport, pas de ligne de séance", await J("!document.querySelector('.hdb [data-act=homeDayW]')"))
      else: check("mardi (rien de noté) : « Rien de noté ce jour-là »", await J("/Rien de noté/.test(document.querySelector('.hdb').textContent)"), await J("document.querySelector('.hdb')?.textContent"))
      await A(f"T_w('{THU}', 8); T_w('{THU}', 18)"); await home()
      await click(f".hday[data-v='{THU}']"); check("toucher jeudi (2 séances) : une ligne par séance", await J("document.querySelectorAll('.hdb [data-act=homeDayW]').length") == 2)
      # sans record cette semaine
      await A(f"T_reset(); T_w(addDays('{FRI}', -10)); T_plan({PLAN_MW})"); await home()
      await shot("c-sans-record.png")
      check("sans record : la phrase, aucune ligne", await pg.locator(".hrw").count() == 0 and await txt(".hrecs0") == "Pas encore de record cette semaine : ta prochaine séance peut en apporter un.", await txt(".hrecs0"))
      await A("window.progSkipNext = undefined; window.progUnskip = undefined; window.progSkipInfo = undefined")  # « delete » ne retire pas une fonction déclarée (vraies fonctions de Muscu depuis la fusion du 05/12)
      await home()
      check("sans les fonctions de Muscu : pas de ligne « pas faite », « Commencer » revient", await pg.locator(".hs2[data-st=miss]").count() == 0 and ("Commencer" in await txt(".hsea") or await J("homeSession(todayKey()).kind") != "next"), await txt(".hsea"))

      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]
  raise SystemExit(1 if RES["bad"] or not RES["ok"] else 0)

asyncio.run(main())
