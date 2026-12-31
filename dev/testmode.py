# « Mon app sert à : Nutrition · Les deux · Muscu » (05/12, décidé par Vuthy) : le choix ne change QUE l'Accueil.
# profile().appMode = "both" | "nutri" | "muscu" (absent = "both") ; carte du Profil `appModeCardHTML()` ; barre du bas inchangée.
# Date figée : vendredi 4 déc. 2026, 12 h 00. Lancer depuis dev/ après `python3 build.py --local` : python3 testmode.py
# DUMP=fichier : écrit l'Accueil « Les deux » (clair) dans ce fichier, pour le comparer avec la version d'avant.
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8842")); SH = f"{D}/shots/mode/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# outils du test (jamais dans l'app) : vider, une séance, un jour, des repas (kcal), la semaine type
TOOLS = """(() => {
  window.T_reset = () => { Store.ids('').forEach(k => { if (/^(w-|d-)/.test(k)) Store.del(k); }); const p = Object.assign({}, Store.get('profile', {}), { weekPlan: null }); delete p.appMode; Store.set('profile', p); };
  window.T_w = (k, h, sets) => { const t = parseKey(k).getTime() + (h || 18) * 36e5, id = 'w-' + t;
    Store.set(id, { live: false, name: 'Haut', start: t, end: t + 36e5, ex: [{ id: 'bench_press', sets: sets.map(([w, r]) => ({ w, r, wu: false, t })) }] }); return id; };
  window.T_d = (k, o) => saveDay(k, Object.assign(day(k), o));
  window.T_e = (k, kcal) => T_d(k, { entries: [{ name: 'Repas test', meal: 'Déjeuner', g: 100, n: { kcal, p: 30, c: 50, f: 10 }, t: parseKey(k).getTime() + 13 * 36e5 }] });
  window.T_noinc = (k) => { const d = day(k); delete d.incomplete; saveDay(k, d); };
  window.T_plan = (arr) => Store.set('profile', Object.assign({}, profile(), { weekPlan: arr }));
  return 1; })()"""
MON, TUE, WED, THU, FRI, SAT = "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"
ALL = "#app .hweek, #app .hcal, #app .hsea, #app .hsc, #app .hstat, #app .hff, #app .hpt, #app .hwk, #app .hrecs, #app .hrecs0"
ORDER = {
  "both": ["hweek", "hcal", "hsea", "hsc", "hstat", "hff", "hpt", "hwk", "hrecs"],  # nouvel accueil (cahier du 29/12, lot 1)
  "nutri": ["hweek", "hcal", "hsc", "hstat", "hff", "hpt", "hwk"],
  "muscu": ["hweek", "hsea", "hsc", "hstat", "hpt", "hwk", "hrecs"],
}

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
      async def txt(sel): return await J(f"(document.querySelector({json.dumps(sel)}) || {{}}).textContent || ''")
      base = f"http://localhost:{PORT}/index.local.html"
      await pg.goto(base); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(700); await pg.evaluate("fgCfgSet({ ac: 1 })")  # « à finir vite » sur l'Accueil : seulement si choisi (25/12)
      await J(TOOLS)
      check("date figée : vendredi 4 déc. 2026 à midi", await J("[todayKey(), new Date().getHours()]") == [FRI, 12])
      # la semaine : lundi séance (record) et 2 000 kcal ; mardi foot et 600 kcal ; mercredi prévu muscu, rien (raté) ;
      # jeudi 2 400 kcal ; aujourd'hui 1 000 kcal ; samedi (à venir) un repas prévu de 3 000 kcal ; 2 pesées
      await A(f"T_reset(); T_w(addDays('{FRI}', -10), 18, [[100, 5]]); T_plan(['muscu','repos','muscu','repos','muscu','repos','repos']); "
              f"T_w('{MON}', 18, [[105, 5], [100, 6], [100, 6]]); T_d('{TUE}', {{ acts: [{{ type: 'Foot', min: 60 }}] }}); "
              f"T_e('{MON}', 2000); T_e('{TUE}', 600); T_e('{THU}', 2400); T_e('{FRI}', 1000); T_e('{SAT}', 3000); "
              f"T_d('{MON}', {{ weight: 80.0 }}); T_d('{WED}', {{ weight: 80.4 }})")
      async def home(): await A("closeSheet && closeSheet(); S.homeDayOpen = null; S.homeMove = null; S.hstSheet = null; S.tab = 'home'; S.homeSub = null; render(); window.scrollTo(0, 0)"); await pg.wait_for_timeout(120)
      async def setMode(m): await A(f"Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ appMode: {json.dumps(m)} }}))")
      async def order(): return await J(f"[...document.querySelectorAll('{ALL}')].map(e => e.classList[0])")
      async def nav(): return await J("[...document.querySelectorAll('#nav button')].map(b => b.textContent.replace(' •', '').trim())")
      async def over(): return await J("[document.documentElement.scrollWidth > innerWidth, [...document.querySelectorAll('#app *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.hpt')).length]")  # « Pour toi » défile de côté : voulu
      async def shot(n, sel=None):
        for dark in (False, True):
          await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); applyTheme()")
          if sel: await A(sel)
          else: await home()
          h = await J("document.documentElement.scrollHeight"); await pg.set_viewport_size({"width": 390, "height": max(844, h)}); await pg.wait_for_timeout(150)
          check(f"{n} ({'sombre' if dark else 'clair'}) : 390 px sans débordement", await over() == [False, 0], await over())
          await pg.screenshot(path=SH + n + ("-sombre" if dark else "") + ".png")
        await pg.set_viewport_size({"width": 390, "height": 844}); await A("localStorage.removeItem('muscu_theme'); applyTheme()")
      docs = "JSON.stringify(Store.ids('').filter(k => /^(w-|d-)/.test(k)).sort().map(k => [k, Store.get(k)]))"
      data0 = await J(docs)

      # ===== sans réglage : « Les deux », l'Accueil d'avant =====
      await home()
      check("pas de réglage : appMode() = « both »", await J("typeof appMode === 'function' && appMode()") == "both", await J("typeof appMode === 'function' && appMode()"))
      check("pas de réglage : rien d'écrit dans le profil", await J("Store.get('profile', {}).appMode === undefined") is True)
      check("Les deux : semaine, nutrition, séance, raccourcis, Stats, à finir vite, Pour toi, Ta semaine, records", await order() == ORDER["both"], await order())
      html0 = await J("(() => { const c = document.querySelector('#app').cloneNode(true); c.querySelectorAll('.hrec-ph').forEach(e => e.innerHTML = ''); return c.innerHTML; })()")
      if os.environ.get("DUMP"): open(os.environ["DUMP"], "w").write(html0)
      wk0 = await J("[...document.querySelectorAll('.hwk-c')].map(c => [c.querySelector('.hwk-l').textContent, c.querySelector('.hwk-v').textContent, c.querySelector('.hwk-s').textContent])")
      check("Les deux : Ta semaine = Séances · Records · Poids moy.", [x[0] for x in wk0] == ["Séances", "Records", "Poids moy."], wk0)
      done_c = await J("getComputedStyle(document.querySelector('.hday.done .hday-n')).backgroundColor")
      week0 = await J("document.querySelector('.hweek').outerHTML")
      check("Les deux : semaine = séance faite, sport, raté", await J("[...document.querySelectorAll('.hday')].slice(0, 4).map(b => ['done', 'sport', 'miss'].find(c => b.classList.contains(c)) || '')") == ["done", "sport", "miss", ""])
      check("Les deux : Stats du jour à 3 cases (lot 3 : pas, kcal, eau au départ)", await J("[...document.querySelectorAll('.hst-c')].map(c => c.dataset.k)") == ["pas", "kcal", "eau"])
      check("Les deux : barre du bas à 5 onglets, Communauté toujours là, sans Profil (31/12)", await nav() == ["Accueil", "Nutrition", "Séance", "Communauté", "Explorer"], await nav())
      for bad in ["xyz", None, ""]:
        await setMode(bad); await home()
        check(f"réglage inconnu ({bad!r}) : « Les deux »", await J("appMode()") == "both" and await J("(() => { const c = document.querySelector('#app').cloneNode(true); c.querySelectorAll('.hrec-ph').forEach(e => e.innerHTML = ''); return c.innerHTML; })()") == html0)
      await A("const p = Store.get('profile', {}); delete p.appMode; Store.set('profile', p)")

      # ===== la carte du Profil =====
      await A("S.tab = 'profile'; render(); window.scrollTo(0, 0)"); await pg.wait_for_timeout(150)
      check("Profil : « Je m'en sers pour », dernière ligne, le choix à droite", await J("(r => [r.querySelector('.rgl').innerText, r.querySelector('.rgv').innerText])(document.querySelector('.rglrow[data-id=mode]'))") == ["Je m'en sers pour", "Les deux"])
      await pg.click(".rglrow[data-id=mode] .rgl"); await pg.wait_for_timeout(120)
      chips = await J("[...document.querySelectorAll('.rglsub [data-act=setAppMode]')].map(c => [c.textContent, c.dataset.v, c.getAttribute('aria-checked')])")
      check("Profil : 3 choix sous la ligne, « Les deux » choisi", chips == [["Nutrition", "nutri", "false"], ["Les deux", "both", "true"], ["Muscu", "muscu", "false"]], chips)
      check("Profil : la petite ligne grise", "Tes données sont gardées" in await txt(".rgpage"))
      prof0 = await J("(p => { delete p.appMode; return p; })(JSON.parse(JSON.stringify(Store.get('profile', {}))))")
      await shot("profil", "S.tab = 'profile'; render(); window.scrollTo(0, document.querySelector('.profhead').getBoundingClientRect().top + scrollY - 70)")
      await A("S.tab = 'profile'; S.rgO = 'mode'; render(); window.scrollTo(0, 0)")
      await pg.click("[data-act=setAppMode][data-v=nutri]"); await pg.wait_for_timeout(150)
      check("Profil : toucher « 🥗 Nutrition » enregistre tout de suite (appMode = « nutri »)", await J("[profile().appMode, appMode()]") == ["nutri", "nutri"], await J("profile().appMode"))
      check("Profil : « Nutrition » se lit à droite, les lignes de sport sont cachées", "Nutrition" in await txt(".rglrow[data-id=mode] .rgv") and await pg.locator(".rglrow[data-id=salle]").count() == 0)
      check("Profil : le reste du profil ne bouge pas", await J("(p => { delete p.appMode; return p; })(JSON.parse(JSON.stringify(Store.get('profile', {}))))") == prof0)
      check("Profil : l'app reste sur le Profil", await J("S.tab") == "profile")

      # ===== Nutrition =====
      await home()
      check("Nutrition : semaine, nutrition, raccourcis, Stats, à finir vite, Pour toi, Ta semaine (ni séance, ni records)", await order() == ORDER["nutri"], await order())
      check("Nutrition : pas de ligne « pas faite »", await pg.locator(".hmiss").count() == 0)
      check("Nutrition : rien de la Séance, ni onglet (§ 9 du 29/12)", await nav() == ["Accueil", "Nutrition", "Communauté", "Explorer"], await nav())
      st = await J("[...document.querySelectorAll('.hday')].map(b => [b.dataset.v, ['done', 'sport', 'miss', 'nut'].filter(c => b.classList.contains(c)).join()])")
      check("Nutrition : un jour marqué = repas notés (lun., mar., jeu., aujourd'hui), ni séance, ni sport, ni raté ; samedi prévu pas marqué",
            st == [[MON, "nut"], [TUE, "nut"], [WED, ""], [THU, "nut"], [FRI, "nut"], [SAT, ""], ["2026-12-06", ""]], st)
      check("Nutrition : plus de légende sous la semaine (29/12)", await pg.locator(".hleg").count() == 0)
      check("Nutrition : nom lu « lundi 30 : repas notés », aujourd'hui « vendredi 4 : aujourd'hui, repas notés »",
            await J(f"['{MON}', '{WED}', '{FRI}'].map(k => document.querySelector(`.hday[data-v=\"${{k}}\"]`).getAttribute('aria-label'))") == ["lundi 30 : repas notés", "mercredi 2", "vendredi 4 : aujourd'hui, repas notés"],
            await J(f"['{MON}', '{WED}', '{FRI}'].map(k => document.querySelector(`.hday[data-v=\"${{k}}\"]`).getAttribute('aria-label'))"))
      nutc = await J("getComputedStyle(document.querySelector('.hday.nut .hday-n')).backgroundColor")
      check("Nutrition : pastille différente du rose des séances",
            nutc != done_c and nutc not in ("rgba(0, 0, 0, 0)", ""), nutc)
      check("Nutrition : Stats du jour à 3 cases (pas, kcal brûlées, eau), sans la case séance",
            await J("[...document.querySelectorAll('.hst-c')].map(c => c.dataset.k)") == ["pas", "kcal", "eau"] and len(await J("getComputedStyle(document.querySelector('.hst-card')).gridTemplateColumns.split(' ')")) == 3,
            await J("getComputedStyle(document.querySelector('.hst-card')).gridTemplateColumns"))
      check("Nutrition : Stats du jour lu sans la séance", "séance" not in await J("[...document.querySelectorAll('.hst-c')].map(c => c.getAttribute('aria-label')).join(' | ')"), await J("[...document.querySelectorAll('.hst-c')].map(c => c.getAttribute('aria-label')).join(' | ')"))
      wkn = await J("[...document.querySelectorAll('.hwk-c')].map(c => [c.querySelector('.hwk-l').textContent, c.querySelector('.hwk-v').textContent, c.querySelector('.hwk-s').textContent])")
      # jours notés = jours de lundi à aujourd'hui avec au moins un repas (comme le Profil et la série « 🔥 ») ; kcal moyennes = jours
      # d'au moins 800 kcal, pas marqués incomplets, jusqu'à aujourd'hui (règle du Bilan de Nutrition, weekIntake) : (2 000 + 2 400 + 1 000) / 3
      check("Nutrition : Ta semaine = Jours notés « 4 / 7 » · Kcal moy. « 1 800 » · Poids moy. (inchangé)",
            wkn == [["Jours notés", "4 / 7", "cette semaine"], ["Kcal moy.", "1 800", "par jour"], wk0[2]], wkn)
      await A(f"T_d('{THU}', {{ incomplete: true }})"); await home()
      check("Nutrition : un jour marqué incomplet reste noté mais sort de la moyenne", await J("[...document.querySelectorAll('.hwk-v')].slice(0, 2).map(v => v.textContent)") == ["4 / 7", "1 500"], await J("[...document.querySelectorAll('.hwk-v')].map(v => v.textContent)"))
      await A(f"T_noinc('{THU}')")
      await A(f"['{MON}', '{THU}', '{FRI}'].forEach(k => T_d(k, {{ incomplete: true }}))"); await home()
      check("Nutrition : aucun jour complet cette semaine : « — » pour les kcal", await J("[...document.querySelectorAll('.hwk-v')].slice(0, 2).map(v => v.textContent)") == ["4 / 7", "—"], await J("[...document.querySelectorAll('.hwk-v')].map(v => v.textContent)"))
      await A(f"['{MON}', '{THU}', '{FRI}'].forEach(T_noinc)")
      await home()
      await pg.click(f".hday[data-v='{MON}']"); await pg.wait_for_timeout(150)
      check("Nutrition : la bulle de lundi sans la séance (lot 3)", await J("!document.querySelector('.hdb [data-act=homeDayW]') && !document.querySelector('.hdb [data-act=homeDayEdit]')"))
      if await J("!!document.querySelector('.hdb [data-act=homeDayJ]')"):
        await pg.click(".hdb [data-act=homeDayJ]"); await pg.wait_for_timeout(150)
        check("Nutrition : sa ligne des repas ouvre le Journal de lundi", await J("[S.tab, S.day, !!S.sheet]") == ["today", MON, False], await J("[S.tab, S.day, !!S.sheet]"))
      await home(); await pg.click(".hwk-c[data-k=jours]"); await pg.wait_for_timeout(120)
      check("Nutrition : « Jours notés » ouvre le Journal d'aujourd'hui", await J("[S.tab, S.day]") == ["today", FRI], await J("[S.tab, S.day]"))
      await home(); await A("ACT.tab({ dataset: { v: 'workout' } })")
      check("Nutrition : l'onglet Séance s'ouvre quand même", await J("S.tab") == "workout")
      await shot("nutrition")

      # ===== Muscu =====
      await setMode("muscu"); await home()
      check("Muscu : semaine, séance, raccourcis, Stats, Pour toi, Ta semaine, records (ni nutrition, ni à finir vite)", await order() == ORDER["muscu"], await order())
      check("Muscu : rien de la Nutrition, ni onglet (§ 9 du 29/12)", await nav() == ["Accueil", "Séance", "Communauté", "Explorer"], await nav())
      check("Muscu : semaine comme « Les deux » (séances, sport, ratés)", await J("document.querySelector('.hweek').outerHTML") == week0)
      check("Muscu : Stats du jour à 3 cases", await J("[...document.querySelectorAll('.hst-c')].map(c => c.dataset.k)") == ["pas", "kcal", "eau"])
      wkm = await J("[...document.querySelectorAll('.hwk-c')].map(c => [c.querySelector('.hwk-l').textContent, c.querySelector('.hwk-v').textContent, c.querySelector('.hwk-s').textContent])")
      sets = await J("pgWeekSummary(todayKey()).sets")
      check("Muscu : Ta semaine = Séances · Records (comme « Les deux ») · Séries de la semaine (3)", wkm == [wk0[0], wk0[1], ["Séries", "3", "cette semaine"]] and sets == 3, [wkm, sets])
      await A("window.__pw = pgWeekSummary; window.pgWeekSummary = undefined"); await home()
      check("Muscu : sans la fonction de Muscu, « — » (et pas d'erreur)", await J("document.querySelectorAll('.hwk-v')[2].textContent") == "—")
      await A("window.pgWeekSummary = window.__pw"); await home()
      await pg.click(".hwk-c[data-k=series]"); await pg.wait_for_timeout(150)
      check("Muscu : « Séries » ouvre Progrès › Cette semaine", await J("[S.tab, S.progSub]") == ["progress", "semaine"], await J("[S.tab, S.progTab, S.progSub]"))
      await shot("muscu")

      # ===== retour à « Les deux » =====
      await setMode("both"); await home()
      h1 = await J("(() => { const c = document.querySelector('#app').cloneNode(true); c.querySelectorAll('.hrec-ph').forEach(e => e.innerHTML = ''); return c.innerHTML; })()");  # la vignette d'un record peut tomber sur son repli (image pas chargée) entre deux lectures
      di = next((i for i in range(min(len(h1), len(html0))) if h1[i] != html0[i]), -1)
      check("retour à « Les deux » : exactement l'Accueil d'avant", h1 == html0, [html0[max(0, di - 80):di + 80], h1[max(0, di - 80):di + 80]] if h1 != html0 else "")
      check("aucune donnée changée (séances, jours, repas)", await J(docs) == data0)
      await shot("les-deux")
      check("aucune erreur JS", errs == [], errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)")
  for n in RES["bad"]: print("  -", n)

asyncio.run(main())
