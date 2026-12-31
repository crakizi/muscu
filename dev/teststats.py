# « Stats du jour » (05/12, maquette S2 + écran « Voir plus », choix A de Vuthy : 3 cases même sans pas).
# Spec : docs/superpowers/specs/2026-12-05-stats-du-jour-design.md. Date figée : vendredi 4 déc. 2026, 12 h 00.
# Lancer depuis dev/ après `python3 build.py --local` : python3 teststats.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8838")); SH = f"{D}/shots/stats/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# outils du test (jamais dans l'app) : vider, une séance (minutes), un jour
TOOLS = """(() => {
  window.T_reset = () => { Store.ids('').forEach(k => { if (/^(w-|d-)/.test(k)) Store.del(k); }); Store.set('profile', Object.assign({}, profile(), { weekPlan: null, manualKcal: null, autoAdjust: true })); };
  window.T_w = (k, h, min, o) => { o = o || {}; const t = parseKey(k).getTime() + (h || 9) * 36e5, id = 'w-' + t;
    Store.set(id, { live: !!o.live, name: o.name || 'Haut', start: t, end: o.live ? undefined : t + (min || 60) * 60000,
      ex: o.ex || [{ id: 'bench_press', sets: [{ w: 60, r: 8, wu: false, t }, { w: 60, r: 8, wu: false, t }, { w: 60, r: 8, wu: false, t }] }] }); return id; };
  window.T_d = (k, o) => saveDay(k, Object.assign(day(k), o));
  return 1; })()"""
FRI, MON = "2026-12-04", "2026-11-30"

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
      check("date figée : vendredi 4 déc. 2026 à midi", await J("[todayKey(), new Date().getHours()]") == [FRI, 12])

      # ===== Task 1 : la source d'activité et le calcul (activite.js) =====
      await A("T_reset()")
      W = await J("latestWeight()"); B = await J("bmr(profile(), latestWeight())")
      r = await J("actBurn(todayKey())")
      check("rien de noté : source vide", await J("actSource(todayKey())") == {"kind": None, "steps": 0, "hasSteps": False, "active": None, "at": None, "partial": False}, await J("actSource(todayKey())"))
      check("rien de noté : base = repos × la moitié de la journée (midi)", isinstance(r, dict) and abs(r.get("base", 0) - B / 2) <= 1, [r, B])
      check("rien de noté : total = base + digestion, pas = 0, séance = 0", isinstance(r, dict) and r.get("total") == r.get("base", 0) + r.get("dig", -99) and r.get("pas") == 0 and r.get("seance") == 0 and r.get("mode") == "pas", r)
      # digestion (choix 2 de Vuthy, 05/12) : 10 % de ce qu'on doit manger ce jour-là, répartie sur la journée comme le repos
      K0 = await J("tDay(todayKey()).kcal")
      check("digestion à midi = 10 % de l'objectif du jour × la moitié de la journée", isinstance(r, dict) and abs(r.get("dig", -99) - 0.10 * K0 / 2) <= 1 and r["dig"] > 0, [r, K0])
      check("jour à venir : ni repos ni digestion", await J("(x => [x.base, x.dig])(actBurn(addDays(todayKey(), 1)))") == [0, 0], await J("actBurn(addDays(todayKey(), 1))"))
      await A(f"T_d(todayKey(), {{ steps: 6240 }})")
      r = await J("actBurn(todayKey())")
      check("pas à la main : source « main », 6 240 pas", await J("actSource(todayKey())") == {"kind": "main", "steps": 6240, "hasSteps": True, "active": None, "at": None, "partial": False}, await J("actSource(todayKey())"))
      check("pas : 6 240 × 0,04 × poids / 70", isinstance(r, dict) and abs(r.get("pas", -1) - 6240 * 0.04 * W / 70) <= 1, [r, W])
      wid = await J("T_w(todayKey(), 9, 52)")
      r = await J("actBurn(todayKey())"); wk = await J(f"Math.round(workoutKcal(Store.get('{wid}')))")
      check("séance terminée : kcal = workoutKcal (le calcul de fin de séance)", isinstance(r, dict) and r.get("seance") == wk and wk > 0, [r, wk])
      check("séance terminée : 52 min, faite", isinstance(r, dict) and r.get("min") == 52 and r.get("done") is True and r.get("live") is False, r)
      await A("T_d(todayKey(), { acts: [{ type: 'Foot', min: 60, kcal: 500 }] })")
      r = await J("actBurn(todayKey())")
      check("sport noté (foot) : ajouté, 60 min", isinstance(r, dict) and r.get("sport") == 500 and r.get("sportMin") == 60, r)
      check("total = base + digestion + pas + séance + sport", isinstance(r, dict) and abs(r["total"] - (r["base"] + r.get("dig", -99) + r["pas"] + r["seance"] + r["sport"])) <= 1, r)
      # montre : seulement l'activité de la montre (×0,85), pas de double compte
      await A("T_d(todayKey(), { health: { active: 520, at: Date.now() - 5 * 60000 } })")
      r = await J("actBurn(todayKey())")
      check("Santé : source « sante », il y a 5 min", await J("(s => [s.kind, s.steps, s.active, Math.round((Date.now() - s.at) / 60000)])(actSource(todayKey()))") == ["sante", 6240, 520, 5])
      check("montre : 520 × 0,85 = 442, mode montre", isinstance(r, dict) and r.get("montre") == 442 and r.get("mode") == "montre", r)
      check("montre : total = base + digestion + montre (ni pas, ni séance, ni sport)", isinstance(r, dict) and abs(r["total"] - (r["base"] + r.get("dig", -99) + 442)) <= 1, r)
      # la cible ne bouge jamais avec ce qu'on brûle (règle MacroFactor) ; le type de jour (séance, sport) reste l'affaire de Nutrition
      T0 = await J("[targets().kcal, tDay(todayKey()).kcal]")
      await A("T_d(todayKey(), { steps: 15000, health: { active: 900, at: Date.now() } })")
      check("la cible ne bouge pas avec les pas et la montre", await J("[targets().kcal, tDay(todayKey()).kcal]") == T0, [T0, await J("[targets().kcal, tDay(todayKey()).kcal]")])
      await A("T_d(todayKey(), { steps: 6240, health: { active: 520, at: Date.now() - 5 * 60000 } })")
      # iPhone sans montre : Santé donne des pas mais 0 kcal actives → on retombe sur pas + séance + sport
      await A("T_d(todayKey(), { health: { active: 0, at: Date.now() } })")
      r = await J("actBurn(todayKey())")
      check("Santé sans montre (0 kcal actives) : mode pas, source Santé", isinstance(r, dict) and r.get("mode") == "pas" and r.get("pas", 0) > 0 and r["src"]["kind"] == "sante", r)
      # séance en cours : minutes comptées, kcal pas encore
      await A("T_reset(); T_w(todayKey(), 11, 0, { live: true })")
      r = await J("actBurn(todayKey())")
      check("séance en cours : 60 min, en cours, 0 kcal de séance", isinstance(r, dict) and r.get("live") is True and r.get("min") == 60 and r.get("seance") == 0 and r.get("done") is False, r)
      # un jour fini : base = journée entière
      await A(f"T_reset(); T_d('{MON}', {{ steps: 8000 }})")
      r = await J(f"actBurn('{MON}')")
      check("jour fini : base = repos sur toute la journée", isinstance(r, dict) and abs(r["base"] - B) <= 1, [r, B])
      KM = await J(f"tDay('{MON}').kcal")
      check("jour fini : digestion = 10 % de l'objectif de ce jour-là", isinstance(r, dict) and abs(r.get("dig", -99) - 0.10 * KM) <= 1, [r, KM])
      # jour passé lu par Santé trop tôt (dernière ouverture de l'app avant 20 h ce jour-là) : chiffres partiels, comptés comme non notés
      # (même règle que Nutrition, STEP_HEALTH_H = 20, remarque du 05/12)
      TUE = "2026-12-01"
      await A(f"T_reset(); T_d('{TUE}', {{ steps: 1200, health: {{ active: 300, at: parseKey('{TUE}').getTime() + 8 * 36e5 }} }})")
      s1 = await J(f"actSource('{TUE}')")
      check("jour passé lu à 8 h : partiel, ni pas ni montre", isinstance(s1, dict) and s1.get("partial") is True and s1.get("hasSteps") is False and s1.get("steps") == 0 and s1.get("active") is None and s1.get("kind") == "sante", s1)
      r = await J(f"actBurn('{TUE}')")
      check("jour passé lu à 8 h : mode pas, 0 kcal de pas (pas les 1 200 pas partiels)", isinstance(r, dict) and r.get("mode") == "pas" and r.get("pas") == 0, r)
      await A(f"T_d('{TUE}', {{ health: {{ active: 300, at: parseKey('{TUE}').getTime() + 21 * 36e5 }} }})")
      s1 = await J(f"actSource('{TUE}')")
      check("jour passé lu à 21 h : complet (1 200 pas, montre)", isinstance(s1, dict) and s1.get("partial") is False and s1.get("hasSteps") is True and s1.get("steps") == 1200 and await J(f"actBurn('{TUE}').mode") == "montre", s1)
      await A(f"T_d('{TUE}', {{ health: {{ active: 300, at: null }} }})")
      check("jour passé sans heure de lecture : partiel", await J(f"actSource('{TUE}').partial") is True, await J(f"actSource('{TUE}')"))
      await A("T_d(todayKey(), { steps: 900, health: { active: 50, at: parseKey(todayKey()).getTime() + 8 * 36e5 } })")
      check("aujourd'hui lu à 8 h : pas partiel (« jusqu'ici »)", await J("(s => [s.partial, s.steps, s.hasSteps])(actSource(todayKey()))") == [False, 900, True], await J("actSource(todayKey())"))
      check("moyenne : le jour lu trop tôt ne compte pas dans « pas notés »", await J("actAvg(7).withSteps") == 0, await J("actAvg(7)"))
      await A(f"T_reset(); T_d('{MON}', {{ steps: 8000 }})")
      # moyennes : derniers jours finis, jamais NaN (même sans rien)
      a7 = await J("actAvg(7)")
      check("moyenne 7 jours : nombres, n = 7", isinstance(a7, dict) and a7.get("n") == 7 and all(isinstance(a7.get(x), (int, float)) for x in ["base", "pas", "seance", "sport", "montre", "total"]), a7)
      check("moyenne 7 jours : digestion moyenne comprise dans le total", isinstance(a7, dict) and a7.get("dig", 0) > 0 and a7["total"] == a7["base"] + a7["dig"] + a7["pas"] + a7["seance"] + a7["sport"] + a7["montre"], a7)
      check("moyenne 7 jours : pas du lundi divisés par 7", isinstance(a7, dict) and abs(a7["pas"] - 8000 * 0.04 * W / 70 / 7) <= 1, a7)
      check("objectif de pas : 10 000", await J("ACT_STEP_GOAL") == 10000)

      # ===== Task 2 : la carte de l'Accueil et l'écran « Voir plus » =====
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(700)
      await J(TOOLS); await A("window.T_plan = a => Store.set('profile', Object.assign({}, profile(), { weekPlan: a }))")
      PLAN_MUSCU = "['muscu','repos','muscu','repos','muscu','repos','repos']"; PLAN_REPOS = "['muscu','repos','muscu','repos','repos','repos','repos']"
      SP = lambda x: x.replace(" ", " ").replace(" ", " ") if isinstance(x, str) else x
      async def txt(sel="#app"): return SP(await pg.inner_text(sel)).strip() if await pg.locator(sel).count() else ""
      async def click(sel, wait=300): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def home(): await A("closeSheet(); S.homeDayOpen = null; S.homeMove = null; S.hstSheet = null; S.tab = 'home'; S.homeSub = null; render(); window.scrollTo(0, 0)"); await pg.wait_for_timeout(150)
      async def col(k): return [await txt(f".hst-c[data-k={k}] .hst-v"), await txt(f".hst-c[data-k={k}] .hst-l"), await J(f"document.querySelector('.hst-c[data-k={k}] .hst-bar i')?.style.width")]
      FMT = "(n => Math.round(n).toLocaleString('fr-FR').replace(/[\\u202f\\u00a0]/g, ' '))"
      OVER = "(() => { const W = innerWidth; return [document.documentElement.scrollWidth > W, [...document.querySelectorAll('#app *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('.hpt')).map(e => e.className).slice(0, 4)]; })()"
      async def shot(n):
        for dark in (False, True):
          await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); applyTheme(); render(); window.scrollTo(0, 0); $$('.toast').forEach(x => x.remove())"); await pg.wait_for_timeout(200)
          check(f"390 px sans débordement : {n}{' (sombre)' if dark else ''}", await J(OVER) == [False, []], await J(OVER))
          await pg.screenshot(path=SH + (n.replace(".png", "-sombre.png") if dark else n))
        await A("localStorage.removeItem('muscu_theme'); applyTheme(); render()")
      # 1. Santé + séance faite (52 min)
      await A(f"T_reset(); T_plan({PLAN_MUSCU}); T_w(todayKey(), 9, 52); T_d(todayKey(), {{ steps: 6240, health: {{ active: 520, at: Date.now() - 5 * 60000 }} }})"); await home()
      check("la carte est sous la séance et les raccourcis (nouvel accueil, 29/12)", await J("(() => { const s = document.querySelector('#app .hstat'), c = document.querySelector('#app .hcal'); return !!s && !!c && !!(c.compareDocumentPosition(s) & 4) && ['hsc', 'hsea'].some(k => s.previousElementSibling && s.previousElementSibling.classList.contains(k)); })()"))
      check("titre « Stats du jour » et « Voir plus › »", [await txt(".hstat .hsect"), await txt(".hstat .hlink")] == ["Stats du jour", "Voir plus ›"], [await txt(".hstat .hsect"), await txt(".hstat .hlink")])
      await J("(() => { Store.set('homeStats', ['pas', 'kcal', 'seance']); render(); return 1; })()")  # lot 3 : la case séance se choisit (au départ : l'eau)
      check("3 cases : pas, kcal, séance", await J("[...document.querySelectorAll('.hst-c')].map(e => e.dataset.k)") == ["pas", "kcal", "seance"], await J("[...document.querySelectorAll('.hst-c')].map(e => e.dataset.k)"))
      check("pas : 6 240 / 10 000, barre 62 %", await col("pas") == ["6 240", "pas · / 10 000", "62%"], await col("pas"))
      tot = await J(f"{FMT}(actBurn(todayKey()).total)")
      check("kcal brûlées = le calcul (base + montre)", (await col("kcal"))[:2] == [tot, "kcal · brûlées"], [await col("kcal"), tot])
      check("séance faite : 52 min, barre pleine", await col("seance") == ["52", "min · séance", "100%"], await col("seance"))
      check("source : « Depuis Santé · il y a 5 min »", await txt(".hst-src") == "Depuis Santé · il y a 5 min", await txt(".hst-src"))
      check("chaque case se lit (VoiceOver)", "6 240 pas" in SP(await J("document.querySelector('.hst-c[data-k=pas]')?.getAttribute('aria-label')") or ""), await J("document.querySelector('.hst-c[data-k=pas]')?.getAttribute('aria-label')"))
      await shot("accueil-sante.png")
      # 2. pas à la main, jour de repos
      await A(f"T_reset(); T_plan({PLAN_REPOS}); T_d(todayKey(), {{ steps: 6240 }})"); await home()
      check("pas à la main : « Pas saisis à la main »", await txt(".hst-src") == "Pas saisis à la main", await txt(".hst-src"))
      check("jour de repos : « Repos · aujourd'hui », barre vide", await col("seance") == ["Repos", "aujourd'hui", "0%"], await col("seance"))
      await shot("accueil-main-repos.png")
      # 3. rien de noté, séance prévue : jamais de chiffre inventé, un seul lien
      await A(f"T_reset(); T_plan({PLAN_MUSCU}); S.day = '2026-12-01'"); await home()
      check("sans pas : « — », barre vide (choix A : 3 cases)", await col("pas") == ["—", "pas · / 10 000", "0%"] and await pg.locator(".hst-c").count() == 3, await col("pas"))
      sc = await col("seance")
      check("séance prévue pas faite : 0 min", sc[0] == "0" and sc[1].startswith("min · séance") and sc[2] == "0%", sc)
      check("un seul lien « ＋ Ajouter mes pas »", await pg.locator(".hst-add").count() == 1 and await txt(".hst-add") == "＋ Ajouter mes pas", await txt(".hst-src"))
      await shot("accueil-sans-pas.png")
      await click(".hst-add")
      check("« Ajouter mes pas » ouvre le Suivi du jour d'aujourd'hui", await J("[S.sheet === dailySheet, S.day === todayKey(), !!document.querySelector('#inSteps')]") == [True, True, True], await J("[S.sheet === dailySheet, S.day]"))
      await pg.fill("#inSteps", "7000"); await click("[data-act=saveDaily]")
      check("après la saisie : 7 000 pas, « Pas saisis à la main »", (await col("pas"))[0] == "7 000" and await txt(".hst-src") == "Pas saisis à la main", [await col("pas"), await txt(".hst-src")])
      # 4. sport noté sans séance ; 5. séance en cours
      await A(f"T_reset(); T_plan({PLAN_REPOS}); T_d(todayKey(), {{ acts: [{{ type: 'Foot', min: 90, kcal: 700 }}] }})"); await home()
      check("sport noté sans séance : 90 min · sport", (await col("seance"))[:2] == ["90", "min · sport"], await col("seance"))
      await A("T_reset(); T_w(todayKey(), 11, 0, { live: true })"); await home()
      check("séance en cours : 60 min · en cours", (await col("seance"))[:2] == ["60", "min · en cours"], await col("seance"))
      # 6. l'écran « Voir plus »
      await A(f"T_reset(); T_plan({PLAN_MUSCU}); T_w(todayKey(), 9, 52); for (let i = 1; i <= 200; i++) T_d(addDays(todayKey(), -i), {{ steps: 4000 + (i * 997) % 6000 }}); T_d(todayKey(), {{ steps: 6240, health: {{ active: 520, at: Date.now() - 5 * 60000 }} }})"); await home()
      await click(".hstat .hlink")
      check("« Voir plus › » ouvre l'écran", await J("S.homeSub") == "stats" and await txt("#app h1") == "Stats du jour", [await J("S.homeSub"), await txt("#app h1")])
      check("Jour / Semaine / Mois, Jour choisi", await J("[...document.querySelectorAll('.segtabs button')].map(b => [b.textContent, b.classList.contains('on')])") == [["Jour", True], ["Semaine", False], ["Mois", False]])
      check("Jour : 7 barres, aujourd'hui en avant", await pg.locator(".hst-bc").count() == 7 and await J("[...document.querySelectorAll('.hst-bc')].findIndex(e => e.classList.contains('on'))") == 4)
      check("Jour : la carte des pas se lit (VoiceOver)", "lun" in (await J("document.querySelector('.hst-bars')?.getAttribute('aria-label')") or ""), await J("document.querySelector('.hst-bars')?.getAttribute('aria-label')"))
      rows = lambda: J("[...document.querySelectorAll('.hst-row')].map(r => r.children[0].firstChild.textContent)")
      rep0 = lambda: J("(r => [r.querySelector('.hst-rs')?.textContent, r.querySelector('b').textContent])(document.querySelector('.hst-row'))")
      check("Jour avec montre : repos, montre, total", await rows() == ["Ton corps au repos (depuis minuit)", "Activité de la montre", "Total"], await rows())
      check("Jour : le total = le calcul", SP(await txt(".hst-kc > div:last-of-type b")) == tot, [await txt(".hst-kc > div:last-of-type b"), tot])
      check("source en bas : « Depuis Santé (montre) · il y a 5 min »", await txt(".hst-scr .hst-src") == "Depuis Santé (montre) · il y a 5 min", await txt(".hst-scr .hst-src"))
      await shot("voir-plus-jour-sante.png")
      await A("T_d(todayKey(), { health: undefined })"); await A("const d = day(todayKey()); delete d.health; saveDay(todayKey(), d); render()")
      check("Jour sans montre : repos, pas, séance, total", await rows() == ["Ton corps au repos (depuis minuit)", "Pas", "Séance Haut", "Total"], await rows())
      R1 = await J("actBurn(todayKey())")
      check("Jour : le repos comprend la digestion, dite en petit dessous", [SP(x) if isinstance(x, str) else x for x in (await rep0())] == [f"digestion comprise : {await J(f'{FMT}(actBurn(todayKey()).dig)')} kcal", await J(f"{FMT}(actBurn(todayKey()).base + actBurn(todayKey()).dig)")], [await rep0(), R1])
      check("Jour : le total = la somme des lignes affichées", SP(await txt(".hst-kc > div:last-of-type b")) == await J(f"{FMT}([...document.querySelectorAll('.hst-row:not(:last-of-type) b')].reduce((s, b) => s + +b.textContent.replace(/\\D/g, ''), 0))"), [await txt(".hst-kc > div:last-of-type b")])
      await shot("voir-plus-jour.png")
      await click(".segtabs button:nth-child(2)")
      check("Semaine : 6 barres, titre « 7 derniers jours »", await pg.locator(".hst-bc").count() == 6 and "7 derniers jours" in await txt(".hst-kc"), await txt(".hst-kc"))
      check("Semaine : total = moyenne des 7 derniers jours", SP(await txt(".hst-kc > div:last-of-type b")) == await J(f"{FMT}(actAvg(7).total)"))
      check("Semaine : « digestion comprise » sous le repos (moyenne)", [SP(x) for x in await rep0()] == [f"digestion comprise : {await J(f'{FMT}(actAvg(7).dig)')} kcal", await J(f"{FMT}(actAvg(7).base + actAvg(7).dig)")], await rep0())
      await shot("voir-plus-semaine.png")
      await click(".segtabs button:nth-child(3)")
      check("Mois : 6 barres, « 30 derniers jours »", await pg.locator(".hst-bc").count() == 6 and "30 derniers jours" in await txt(".hst-kc"), await txt(".hst-kc"))
      await shot("voir-plus-mois.png")
      check("dépense : ≈ X kcal / jour (targets().tdee)", f"≈ {await J(f'{FMT}(targets().tdee)')} kcal / jour" in await txt(".hst-dep"), await txt(".hst-dep"))
      check("dépense : jamais ajoutée à ce qu'on peut manger", "ne s'ajoutent pas à ce que tu peux manger" in await txt(".hst-dep"))
      await A("window.__ad = adaptiveTDEE; window.adaptiveTDEE = () => ({ ok: true, tdee: 2800, avgIntake: 2700, slopeWeek: 0, days: 20, weighs: 8 }); render()")
      check("dépense (données ok) : « rien ne change sans ton accord » (bilan du lundi, L4)", "rien ne change sans ton accord" in await txt(".hst-dep"), await txt(".hst-dep"))
      await A("Store.set('profile', Object.assign({}, profile(), { autoAdjust: false })); render()")
      check("dépense (ajustement coupé) : le dit", "coupé" in await txt(".hst-dep") and "rien ne change sans ton accord" not in await txt(".hst-dep"), await txt(".hst-dep"))
      await A("Store.set('profile', Object.assign({}, profile(), { autoAdjust: true, manualKcal: 2500 })); render()")
      check("dépense (objectif à la main) : le dit", "à la main" in await txt(".hst-dep") and "rien ne change sans ton accord" not in await txt(".hst-dep"), await txt(".hst-dep"))
      await A("window.adaptiveTDEE = () => ({ ok: false, days: 3, weighs: 1 }); Store.set('profile', Object.assign({}, profile(), { manualKcal: null })); render()")
      check("dépense (début) : « estimation de départ »", "Estimation de départ" in await txt(".hst-dep"), await txt(".hst-dep"))
      await A("window.adaptiveTDEE = window.__ad; render()")
      await click(".hst-scr .amback")
      check("‹ revient à l'Accueil", await J("S.homeSub") is None and await pg.locator("#app .hcal").count() == 1)
      await click(".hstat .hst-c[data-k=pas]"); check("toucher une case ouvre sa feuille (lot 3)", await J("[!!S.sheet, S.hstSheet]") == [True, "pas"])
      await click(".hsh [data-act=statsOpen]"); check("« Toutes mes stats » ouvre « Voir plus »", await J("S.homeSub") == "stats")
      await click("#nav button[data-v]:not([data-v=home])", 400); await click("#nav [data-v=home]", 400)
      check("changer d'onglet puis Accueil : on revient sur l'Accueil", await J("S.homeSub") is None and await pg.locator("#app .hcal").count() == 1, await J("S.homeSub"))

      # ===== Relecture finale (05/12) : corrections =====
      # glisser : sur « Stats du jour », vers la droite = retour ; quitter l'Accueil en glissant puis revenir = l'Accueil
      await A("T_reset()"); await home(); await click(".hstat .hlink")
      await A("swipeGo(-1)"); await pg.wait_for_timeout(500)
      check("glisser vers la droite sur Stats du jour = retour à l'Accueil", await J("[S.tab, S.homeSub || null]") == ["home", None], await J("[S.tab, S.homeSub]"))
      await A("S.homeSub = 'stats'; render()"); await A("swipeGo(1)"); await pg.wait_for_timeout(500); await A("swipeGo(-1)"); await pg.wait_for_timeout(500)
      check("glisser vers Nutrition puis revenir = l'Accueil, pas Stats du jour", await J("[S.tab, S.homeSub || null]") == ["home", None] and await pg.locator("#app .hcal").count() == 1, await J("[S.tab, S.homeSub]"))
      # séance en cours commencée la veille (23 h 30, il est 0 h 30)
      await pg.clock.set_fixed_time("2026-12-05T00:30:00"); await A("T_reset(); T_w('2026-12-04', 23.5, 0, { live: true })"); await home()
      check("séance en cours depuis la veille : 60 min · en cours", (await col("seance"))[:2] == ["60", "min · en cours"], await col("seance"))
      await pg.clock.set_fixed_time("2026-12-04T12:00:00")
      # barre d'une séance en cours = minutes / durée habituelle de cette séance (2 fois 45 min avant)
      await A("T_reset(); T_w(addDays(todayKey(), -7), 9, 45); T_w(addDays(todayKey(), -3), 9, 45); T_w(todayKey(), 11.5, 0, { live: true })"); await home()
      check("séance en cours : barre = 30 / 45 min habituelles", await col("seance") == ["30", "min · en cours", "67%"], await col("seance"))
      # Santé sans pas : « — », jamais « 0 »
      await A("T_reset(); T_d(todayKey(), { health: { active: 0, at: Date.now() } })"); await home()
      check("Santé sans pas : « — » et « Depuis Santé »", (await col("pas"))[0] == "—" and (await txt(".hst-src")).startswith("Depuis Santé"), [await col("pas"), await txt(".hst-src")])
      await A("T_reset()"); await home()
      check("le lien « Ajouter mes pas » fait au moins 44 px de haut", (await J("document.querySelector('.hst-add')?.getBoundingClientRect().height") or 0) >= 44, await J("document.querySelector('.hst-add')?.getBoundingClientRect().height"))
      # dépense : début (pas assez de données) et ajustement coupé → ne pas promettre lundi
      await A("window.__ad2 = adaptiveTDEE; window.adaptiveTDEE = () => ({ ok: false, days: 2, weighs: 1 }); Store.set('profile', Object.assign({}, profile(), { autoAdjust: false })); S.homeSub = 'stats'; render()")
      check("dépense (début + ajustement coupé) : ne promet pas lundi", "coupé" in await txt(".hst-dep") and "lundi viendra" not in await txt(".hst-dep"), await txt(".hst-dep"))
      await A("window.adaptiveTDEE = window.__ad2; Store.set('profile', Object.assign({}, profile(), { autoAdjust: true })); render()")
      # nom de séance très long : pas de débordement à 390 px
      await A("T_reset(); T_w(todayKey(), 9, 50, { name: 'Pecs_Dos_Epaules_Biceps_Triceps_Superset_Long' }); T_d(todayKey(), { steps: 5000 }); S.statsPer = 'jour'; render()")
      check("nom de séance très long : pas de débordement (Jour)", await J(OVER) == [False, []], await J(OVER))
      # moyennes : jours finis d'abord ; « pas notés N j sur 7 » ; la digestion est comptée (plus de phrase)
      await A(f"T_reset(); T_d('{MON}', {{ steps: 8000 }}); T_d(todayKey(), {{ steps: 2000 }}); render()")
      check("Jour : moyenne des jours finis (8 000), pas le matin d'aujourd'hui", "moyenne 8 000 / jour" in await txt(".hst-hh"), await txt(".hst-hh"))
      check("actAvg : nombre de jours avec des pas", await J("actAvg(7).withSteps") == 1, await J("actAvg(7)"))
      check("Jour : plus de phrase « sans la digestion » (elle est comptée)", "sans la digestion" not in (await txt(".hst-kc")).lower() and await pg.locator(".hst-kn").count() == 0, await txt(".hst-kc"))
      await click(".segtabs button:nth-child(2)")
      check("Semaine : « pas notés 1 j sur 7 »", "pas notés 1 j sur 7" in await txt(".hst-kc"), await txt(".hst-kc"))
      await A(f"T_reset(); T_d(todayKey(), {{ steps: 2000 }}); S.statsPer = 'jour'; render()")
      check("seul aujourd'hui a des pas : « aujourd'hui 2 000 pas »", "aujourd'hui 2 000 pas" in await txt(".hst-hh"), await txt(".hst-hh"))
      await A("S.homeSub = null; S.statsPer = 'jour'; render()")

      # ===== Task 3 : la carte « Santé » du Profil (bientôt) =====
      await A("closeSheet(); S.tab = 'profile'; render(); window.scrollTo(0, 0)"); await pg.wait_for_timeout(200)
      check("Profil : carte « Santé » juste après « Mes infos »", await J("(() => { const c = document.querySelector('#app .act-sante'), p = c && c.previousElementSibling; return !!c && /Mes infos/.test((p && p.querySelector('h2') || {}).textContent || ''); })()"))
      check("Santé : « Connecter Santé » et « bientôt »", "Connecter Santé" in await txt(".act-sante") and await txt(".act-sante .hsoon") == "bientôt", await txt(".act-sante"))
      check("interrupteur grisé, éteint, sans action", await J("(t => !!t && t.getAttribute('aria-disabled') === 'true' && t.getAttribute('aria-checked') === 'false' && !t.closest('[data-act]'))(document.querySelector('.act-sante [role=switch]'))"))
      await A("const c = document.querySelector('.act-sante'); window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 200)"); await pg.wait_for_timeout(150)
      await pg.locator(".act-sante").screenshot(path=SH + "profil-sante.png")

      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]

asyncio.run(main())
