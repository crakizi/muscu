# Nutrition : les pas proposent un niveau d'activité dans le « Bilan de la semaine » (choix de Vuthy « C » puis « A », 05/12).
# La cible ne change jamais toute seule : seulement par le bouton « Passer à X ».
# Spec : docs/superpowers/specs/2026-12-05-pas-proposent-niveau-design.md
# Lancer depuis dev/ après `python3 build.py --local` : python3 teststeps.py  (serveur local lancé sur le port 8859, ou PORT=...)
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8859"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))

HELPERS = """
window.T_ = {
  reset(prof) {
    Store.ids('w-').forEach(k => Store.del(k)); Store.ids('d-').forEach(k => Store.del(k));
    ['stepLvlNo', 'checkinSeen', 'adjust'].forEach(k => Store.del(k));
    Store.set('profile', Object.assign({}, Store.get('profile', {}), { activity: 1.55, goal: 'recomp', manualKcal: null }, prof || {}));
  },
  // pas sur les n derniers jours finis (hier en arrière), en sautant `skip` jours au début
  steps(n, v, skip) { for (let i = 0; i < n; i++) { const k = addDays(todayKey(), -1 - (skip || 0) - i); Store.set('d-' + k, Object.assign({ entries: [], acts: [] }, Store.get('d-' + k, {}), { steps: v })); } },
  gym(k, live) { const t = parseKey(k).getTime() + 12 * 3600e3; Store.set('w-t' + k, live ? { live: true, name: 'Haut', start: t, ex: [] } : { live: false, name: 'Haut', start: t, end: t + 3600e3, ex: [] }); },
  sugg() { return stepLevelSuggest(); },
  dk(df) { const p = profile(); return Math.round(bmr(p, latestWeight()) * df * (1 + GOALS[p.goal].factor) / 10) * 10; },
};
"""

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT)], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}); errs = []
      pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
      pg.on("console", lambda m: m.type == "error" and errs.append("CONSOLE " + m.text))
      async def ev(expr): return json.loads(await pg.evaluate(f"JSON.stringify({expr})"))
      async def A(expr): await pg.evaluate(expr)
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await A("localStorage.clear(); localStorage.setItem('muscu_onb_hide', '1')"); await pg.reload(); await pg.wait_for_timeout(500)
      await A(HELPERS)
      t0 = await ev("todayKey()")
      S = lambda: ev("T_.sugg()")

      # ===== 1. calcul =====
      await A("T_.reset()")
      check("aucun pas noté → rien proposé", await S() is None, await S())
      await A("T_.reset(); T_.steps(6, 11500)")
      check("6 jours à 11 500 → rien (il en faut 7)", await S() is None, await S())
      await A("T_.reset(); T_.steps(7, 11500)")
      s = await S(); dk = await ev("T_.dk(1.7 - 1.55)")
      check("7 jours à 11 500, Modéré → propose Actif", s is not None and s["from"] == 1.55 and s["to"] == 1.7 and s["avg"] == 11500 and s["n"] == 7 and s["fromL"] == "Modéré" and s["toL"] == "Actif", s)
      check("écart en kcal = métabolisme × 0,15 × (1 − 5 %), arrondi à 10", s is not None and s["dKcal"] == dk and dk > 0, (s and s["dKcal"], dk))
      await A("T_.reset(); T_.steps(7, 11500); for (let i = 7; i < 14; i++) Store.set('d-' + addDays(todayKey(), -1 - i), { entries: [], acts: [] })")
      check("7 jours à 11 500 + 7 jours sans pas → moyenne 11 500 (jours sans pas ignorés)", ((await S()) or {}).get("avg") == 11500, await S())
      await A("T_.reset(); T_.steps(7, 10300)")
      check("7 jours à 10 300, Modéré → rien (marge de 500 pas)", await S() is None, await S())
      await A("T_.reset(); T_.steps(7, 12300)")
      check("7 jours à 12 300, Modéré → Actif (pas Très actif)", ((await S()) or {}).get("to") == 1.7, await S())
      await A("T_.reset(); T_.steps(7, 5000)")
      s = await S()
      check("7 jours à 5 000, Modéré → propose Peu actif, moins de calories", s is not None and s["to"] == 1.4 and s["dKcal"] < 0, s)
      await A("T_.reset({ activity: 1.7 }); T_.steps(7, 9700)")
      check("7 jours à 9 700, Actif → rien (marge de 500 pas vers le bas)", await S() is None, await S())

      # ===== 2. cran de la muscu =====
      await A("T_.reset(); T_.steps(7, 8500); for (let i = 1; i <= 6; i++) T_.gym(addDays(todayKey(), -i * 2))")
      s = await S()
      check("8 500 pas + 6 séances en 14 jours (3 par semaine) → Actif", s is not None and s["to"] == 1.7 and s["sess"] == 3, s)
      await A("T_.reset(); T_.steps(7, 8500); for (let i = 1; i <= 2; i++) T_.gym(addDays(todayKey(), -i * 2))")
      check("8 500 pas + 2 séances → rien (Modéré = déjà le niveau)", await S() is None, await S())
      await A("T_.reset(); T_.steps(7, 8500); for (let i = 1; i <= 5; i++) T_.gym(addDays(todayKey(), -i * 2)); T_.gym(addDays(todayKey(), -12), true)")
      check("5 séances terminées + 1 en cours → pas de cran (séance en cours pas comptée)", await S() is None, await S())

      # ===== 3. seulement pendant le calcul de départ =====
      await A("T_.reset({ manualKcal: 2500 }); T_.steps(7, 11500)")
      check("calories choisies à la main → rien proposé", await S() is None, await S())
      await A("""T_.reset(); T_.steps(7, 11500);
        for (let i = 1; i <= 14; i++) { const k = addDays(todayKey(), -i); const d = Store.get('d-' + k, { entries: [], acts: [] });
          Store.set('d-' + k, Object.assign({}, d, { entries: [{ id: 'e' + i, meal: '', name: 'test', g: 100, n: { kcal: 2500, p: 150, c: 250, f: 80 } }] })); }
        [13, 9, 5, 1].forEach(i => { const k = addDays(todayKey(), -i); Store.set('d-' + k, Object.assign({}, Store.get('d-' + k), { weight: 80 })); });""")
      check("dépense réelle déjà mesurée (assez de repas et de pesées) → rien proposé", (await ev("adaptiveTDEE().ok")) and await S() is None, await S())

      # ===== 4. cas limites =====
      await A("T_.reset({ activity: 1.5 }); T_.steps(7, 11500)")
      s = await S(); dk = await ev("T_.dk(1.7 - 1.5)")
      check("niveau hors liste (1,5) → « Modéré », kcal avec la vraie valeur", s is not None and s["fromL"] == "Modéré" and s["to"] == 1.7 and s["dKcal"] == dk, (s, dk))
      await A("T_.reset(); T_.steps(7, '11500')")
      check("pas notés en texte (« 11500 ») → comptés", ((await S()) or {}).get("avg") == 11500, await S())
      await A("T_.reset(); T_.steps(7, 11500); T_.steps(1, 115000, 7)")
      check("faute de frappe (115 000 pas) → jour ignoré", ((await S()) or {}).get("avg") == 11500, await S())
      await A(f"T_.reset(); T_.steps(6, 11500); Store.set('d-{t0}', {{ entries: [], acts: [], steps: 11500 }})")
      check("les pas d'aujourd'hui (jour pas fini) ne comptent pas", await S() is None, await S())

      # ===== 4 bis. points de la relecture indépendante (05/12) =====
      # Santé : le pont iPhone n'écrit que les pas d'aujourd'hui « jusqu'ici » ; un jour lu le matin n'est pas une journée entière
      await A("""T_.reset(); for (let i = 0; i < 14; i++) { const k = addDays(todayKey(), -1 - i), t0 = parseKey(k).getTime();
        Store.set('d-' + k, { entries: [], acts: [], steps: i < 7 ? 11500 : 1200, health: { active: 0, at: t0 + (i < 7 ? 22 : 8) * 3600e3 } }); }""")
      check("Santé : pas lus à 8 h (journée pas finie) → jour ignoré", ((await S()) or {}).get("avg") == 11500, await S())
      await A("""T_.reset(); for (let i = 0; i < 7; i++) { const k = addDays(todayKey(), -1 - i);
        Store.set('d-' + k, { entries: [], acts: [], steps: 11500, health: { active: 0, at: parseKey(addDays(k, 1)).getTime() + 9 * 3600e3 } }); }""")
      check("Santé : pas lus le lendemain (journée finie) → jour compté", ((await S()) or {}).get("avg") == 11500, await S())
      await A("""T_.reset(); T_.steps(7, 11500); for (let i = 7; i < 14; i++) Store.set('d-' + addDays(todayKey(), -1 - i), { entries: [], acts: [], steps: 1200, health: { active: 0 } })""")
      check("Santé sans heure de lecture → jour ignoré (même règle que l'Accueil, actSource.partial)", ((await S()) or {}).get("avg") == 11500, await S())
      # cran de la muscu : pas de va-et-vient (on le garde tant qu'il reste au moins 2 séances par semaine)
      await A("T_.reset({ activity: 1.7 }); T_.steps(7, 9000); for (let i = 1; i <= 5; i++) T_.gym(addDays(todayKey(), -i * 2))")
      check("Actif, 9 000 pas + 2,5 séances par semaine → rien (cran gardé)", await S() is None, await S())
      await A("T_.reset({ activity: 1.7 }); T_.steps(7, 9000); for (let i = 1; i <= 2; i++) T_.gym(addDays(todayKey(), -i * 2))")
      s = await S()
      check("Actif, 9 000 pas + 1 séance par semaine → propose Modéré", s is not None and s["to"] == 1.55, s)
      # moyenne affichée arrondie vers le bas : jamais « 10 000 par jour » pour proposer « Modéré »
      await A("T_.reset({ activity: 1.4 }); T_.steps(7, 9960)")
      s = await S()
      check("Peu actif, 9 960 pas → Modéré", s is not None and s["to"] == 1.55, s)
      await A("T_.reset(); T_.steps(7, 11500); for (let i = 7; i < 14; i++) Store.set('d-' + addDays(todayKey(), -1 - i), { entries: [], acts: [] }); Store.set('d-' + addDays(todayKey(), -15), { entries: [], acts: [], steps: 20000 })")
      check("un jour d'il y a 15 jours ne compte pas", ((await S()) or {}).get("n") == 7 and (await S())["avg"] == 11500, await S())
      await A("T_.reset(); T_.steps(7, 3000); window.actSource = k => ({ kind: 'main', steps: 12000, hasSteps: true }); window.__s = stepLevelSuggest(); delete window.actSource")
      check("avec l'Accueil (actSource), les pas viennent de lui", (await ev("window.__s && window.__s.avg")) == 12000, await ev("window.__s"))

      # ===== 5. écran : carte « Bilan de la semaine » =====
      card = lambda: pg.locator(".wkrev").first
      async def show(): await A(f"S.tab = 'today'; S.day = '{t0}'; render()"); await pg.wait_for_timeout(200)
      await A("T_.reset(); T_.steps(7, 11500)"); await show()
      txt = await card().inner_text() if await pg.locator(".wkrev").count() else ""
      dk = await ev("T_.dk(1.7 - 1.55)")
      check("sans pesée ni repas, la carte du bilan s'affiche quand même", "Bilan de la semaine" in txt, txt[:80])
      check("phrase exacte", "Tes pas : 11 500 par jour (7 j notés). Plutôt « Actif » que « Modéré »." in txt.replace(" ", " ").replace(" ", " "), txt)
      check("écart en kcal affiché", f"+{dk} kcal par jour" in txt.replace(" ", " ").replace(" ", " "), (dk, txt))
      check("bouton « Passer à Actif »", await pg.locator("[data-act=stepLvlYes]").inner_text() == "Passer à Actif" if await pg.locator("[data-act=stepLvlYes]").count() else False)
      if await pg.locator("[data-act=stepLvlNo]").count(): await pg.click("[data-act=stepLvlNo]"); await pg.wait_for_timeout(200)
      check("« Non » → la proposition disparaît", await pg.locator("[data-act=stepLvlYes]").count() == 0)
      check("« Non » → retenu (date du jour)", (await ev("Store.get('stepLvlNo', {})")).get("at") == t0, await ev("Store.get('stepLvlNo', {})"))
      check("« Non » → le niveau du Profil ne change pas", await ev("profile().activity") == 1.55, await ev("profile().activity"))
      await A("Store.set('stepLvlNo', { at: addDays(todayKey(), -27) })"); await show()
      check("« Non » il y a 27 jours → toujours rien", await pg.locator("[data-act=stepLvlYes]").count() == 0)
      await A("Store.set('stepLvlNo', { at: addDays(todayKey(), -28) })"); await show()
      check("« Non » il y a 28 jours → la proposition revient", await pg.locator("[data-act=stepLvlYes]").count() == 1)
      kc0 = await ev("targets().kcal"); dk = await ev("stepLevelSuggest().dKcal")
      if await pg.locator("[data-act=stepLvlYes]").count(): await pg.click("[data-act=stepLvlYes]"); await pg.wait_for_timeout(250)
      check("« Passer à Actif » → niveau du Profil = Actif (1,7)", await ev("profile().activity") == 1.7, await ev("profile().activity"))
      kc1 = await ev("targets().kcal")
      check("« Passer à Actif » → l'objectif bouge de l'écart annoncé (à 10 kcal près)", abs((kc1 - kc0) - dk) <= 10, (kc0, kc1, dk))
      check("après « Passer à Actif » → plus de proposition", await pg.locator("[data-act=stepLvlYes]").count() == 0)
      await A("T_.reset(); T_.steps(9, 8500); for (let i = 1; i <= 6; i++) T_.gym(addDays(todayKey(), -i * 2))"); await show()
      txt = (await card().inner_text() if await pg.locator(".wkrev").count() else "").replace(" ", " ").replace(" ", " ")
      check("avec le cran de la muscu : « et 3 séances par semaine »", "Tes pas : 8 500 par jour (9 j notés) et 3 séances par semaine. Plutôt « Actif » que « Modéré »." in txt, txt)
      await A("T_.reset({ activity: 1.7 }); T_.steps(7, 9000); for (let i = 1; i <= 2; i++) T_.gym(addDays(todayKey(), -i * 2))"); await show()
      txt = (await card().inner_text() if await pg.locator(".wkrev").count() else "").replace(" ", " ").replace(" ", " ")
      check("vers le bas, les séances sont dites : « et 1 séance par semaine »", "Tes pas : 9 000 par jour (7 j notés) et 1 séance par semaine. Plutôt « Modéré » que « Actif »." in txt, txt)
      await A("T_.reset({ activity: 1.4 }); T_.steps(7, 9960)"); await show()
      txt = (await card().inner_text() if await pg.locator(".wkrev").count() else "").replace(" ", " ").replace(" ", " ")
      check("moyenne affichée arrondie vers le bas (9 960 → « 9 900 par jour »)", "Tes pas : 9 900 par jour (7 j notés). Plutôt « Modéré » que « Peu actif »." in txt, txt)
      await A("T_.reset(); T_.steps(7, 11500)"); await show()
      if await pg.locator("[data-act=checkinSeen]").count(): await pg.click("[data-act=checkinSeen]"); await pg.wait_for_timeout(200)
      check("✕ de la carte → la proposition est cachée pour la semaine", await pg.locator("[data-act=stepLvlYes]").count() == 0)
      await A("T_.reset()"); await show()
      check("rien de noté → pas de carte du bilan (comme avant)", await pg.locator(".wkrev").count() == 0)
      check("cible inchangée par les pas (targets identiques avec ou sans pas)", await ev("(() => { T_.reset(); const a = targets().kcal; T_.steps(14, 20000); return a === targets().kcal; })()"))
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']}/{RES['ok'] + len(RES['bad'])} OK")
  if RES["bad"]: raise SystemExit(1)

asyncio.run(main())
