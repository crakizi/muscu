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
      check("rien de noté : source vide", await J("actSource(todayKey())") == {"kind": None, "steps": 0, "active": None, "at": None}, await J("actSource(todayKey())"))
      check("rien de noté : base = repos × la moitié de la journée (midi)", isinstance(r, dict) and abs(r.get("base", 0) - B / 2) <= 1, [r, B])
      check("rien de noté : total = base, pas = 0, séance = 0", isinstance(r, dict) and r.get("total") == r.get("base") and r.get("pas") == 0 and r.get("seance") == 0 and r.get("mode") == "pas", r)
      await A(f"T_d(todayKey(), {{ steps: 6240 }})")
      r = await J("actBurn(todayKey())")
      check("pas à la main : source « main », 6 240 pas", await J("actSource(todayKey())") == {"kind": "main", "steps": 6240, "active": None, "at": None}, await J("actSource(todayKey())"))
      check("pas : 6 240 × 0,04 × poids / 70", isinstance(r, dict) and abs(r.get("pas", -1) - 6240 * 0.04 * W / 70) <= 1, [r, W])
      wid = await J("T_w(todayKey(), 9, 52)")
      r = await J("actBurn(todayKey())"); wk = await J(f"Math.round(workoutKcal(Store.get('{wid}')))")
      check("séance terminée : kcal = workoutKcal (le calcul de fin de séance)", isinstance(r, dict) and r.get("seance") == wk and wk > 0, [r, wk])
      check("séance terminée : 52 min, faite", isinstance(r, dict) and r.get("min") == 52 and r.get("done") is True and r.get("live") is False, r)
      await A("T_d(todayKey(), { acts: [{ type: 'Foot', min: 60, kcal: 500 }] })")
      r = await J("actBurn(todayKey())")
      check("sport noté (foot) : ajouté, 60 min", isinstance(r, dict) and r.get("sport") == 500 and r.get("sportMin") == 60, r)
      check("total = base + pas + séance + sport", isinstance(r, dict) and abs(r["total"] - (r["base"] + r["pas"] + r["seance"] + r["sport"])) <= 1, r)
      # montre : seulement l'activité de la montre (×0,85), pas de double compte
      await A("T_d(todayKey(), { health: { active: 520, at: Date.now() - 5 * 60000 } })")
      r = await J("actBurn(todayKey())")
      check("Santé : source « sante », il y a 5 min", await J("(s => [s.kind, s.steps, s.active, Math.round((Date.now() - s.at) / 60000)])(actSource(todayKey()))") == ["sante", 6240, 520, 5])
      check("montre : 520 × 0,85 = 442, mode montre", isinstance(r, dict) and r.get("montre") == 442 and r.get("mode") == "montre", r)
      check("montre : total = base + montre (ni pas, ni séance, ni sport)", isinstance(r, dict) and abs(r["total"] - (r["base"] + 442)) <= 1, r)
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
      # moyennes : derniers jours finis, jamais NaN (même sans rien)
      a7 = await J("actAvg(7)")
      check("moyenne 7 jours : nombres, n = 7", isinstance(a7, dict) and a7.get("n") == 7 and all(isinstance(a7.get(x), (int, float)) for x in ["base", "pas", "seance", "sport", "montre", "total"]), a7)
      check("moyenne 7 jours : pas du lundi divisés par 7", isinstance(a7, dict) and abs(a7["pas"] - 8000 * 0.04 * W / 70 / 7) <= 1, a7)
      check("objectif de pas : 10 000", await J("ACT_STEP_GOAL") == 10000)

      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]

asyncio.run(main())
