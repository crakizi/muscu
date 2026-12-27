# Bilan du lundi avec « Accepter » (lot L4 Nutrition, décision de Vuthy du 18/12) : l'objectif ne change plus tout seul.
# 1) mêmes données → même objectif qu'avant la mise à jour (ancien calcul recopié ici, `oldKcal`) ;
# 2) lundi sans réponse : rien ne change ; « Accepter » change ; « Garder » et ✕ ne changent rien ;
# 3) plancher : un avertissement, jamais un blocage ; écart < 50 kcal, réglage coupé, objectif à la main : pas de question ;
# 4) le chiffre proposé ne bouge pas de la semaine ; phrases de l'Accueil ; captures web.
# Lancer depuis dev/ après build.py --local : python3 testbilan.py   (captures dans SH, par défaut shots/bilan/)
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8857")); SH = os.environ.get("SH", f"{D}/shots/bilan/"); os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

HELP = """
window.TB = {
  // remise à zéro : profil d'exemple (homme 80 kg, recomposition), aucun objectif accepté, aucune réponse
  reset(prof) {
    Store.ids('w-').forEach(k => Store.del(k)); Store.ids('d-').forEach(k => Store.del(k));
    ['adjust', 'checkinSeen', 'stepLvlNo'].forEach(k => Store.del(k));
    Store.set('profile', Object.assign({}, PROFILE_NEUTRAL, { sex: 'm', age: 34, height: 181, weight: 80, goal: 'recomp', weekPlan: null, manualKcal: null, autoAdjust: true }, prof || {}));
  },
  // 35 jours finis : `kcal` mangées par jour, une pesée par jour qui suit `slope` kg/jour
  data(kcal, w0, slope) { const t = todayKey(); for (let i = 1; i <= 35; i++) { const k = addDays(t, -i);
    Store.set('d-' + k, { entries: [quickEntry('Repas', kcal, 150, 250, 70, '')], acts: [], weight: Math.round((w0 + slope * (35 - i)) * 10) / 10 }); } },
  lastWeek() { return addDays(weekKey(), -7); },
  // ancien calcul (avant le 18/12, sans l'écriture du lundi) : pour vérifier que les mêmes données donnent le même objectif.
  // endK : dernier jour compté (défaut : hier, comme l'ancienne app) ; addDays(weekKey(), -1) = ce que l'ancienne app écrivait en l'ouvrant le lundi
  oldKcal(endK) { const p = profile(), w = latestWeight(), formula = bmr(p, w) * p.activity, ad = adaptiveTDEE(endK); let tdee = formula;
    if (ad.ok) tdee = Math.min(formula * 1.25, Math.max(formula * 0.75, ad.tdee));
    let kcal = tdee * (1 + GOALS[p.goal].factor);
    if (ad.ok && p.autoAdjust !== false) { const A = Store.get('adjust', {}) || {}; kcal = A.week === weekKey() && A.kcal ? A.kcal : Math.round(tdee * (1 + GOALS[p.goal].factor)); }
    if (p.manualKcal) kcal = +p.manualKcal; return Math.round(kcal); },
  journal() { S.tab = 'today'; S.day = todayKey(); S.sheet = null; render(); },
};
"""

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
        except Exception as e: return f"ERREUR {str(e)[:160]}"
      async def A(x): await pg.evaluate(x); await pg.wait_for_timeout(150)
      async def card(): return (await pg.inner_text(".wkrev")).replace("\u202f", " ").replace("\u00a0", " ") if await pg.locator(".wkrev").count() else ""
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.evaluate("try { localStorage.setItem('muscu_onb_hide', '1') } catch (e) {}"); await pg.add_script_tag(content=HELP)

      # 1) mêmes données → même objectif qu'avant la mise à jour
      await A("TB.reset(); TB.data(2600, 82, -0.05)")
      check("données suffisantes : dépense adaptative connue", await J("adaptiveTDEE().ok"))
      for name, setup in [("objectif écrit cette semaine (cas de toutes les données actuelles)", "Store.set('adjust', { week: weekKey(), kcal: 2444, tdee: 2600, prev: 2500, slope: -0.3, hist: [['2026-11-30', 2500]] })"),
                          ("réglage « chaque lundi » coupé", "Store.del('adjust'); Store.set('profile', Object.assign({}, profile(), { autoAdjust: false }))"),
                          ("objectif réglé à la main", "Store.set('profile', Object.assign({}, profile(), { autoAdjust: true, manualKcal: 2300 }))"),
                          ("pas assez de données (formule de départ)", "TB.reset(); TB.data(2600, 82, 0); for (let i = 1; i <= 35; i++) if (i > 3) { const k = 'd-' + addDays(todayKey(), -i); const d = Store.get(k); delete d.weight; Store.set(k, d); }")]:
        await A(setup)
        a, b2 = await J("TB.oldKcal()"), await J("targets().kcal")
        check(f"même objectif avant / après la mise à jour : {name}", a == b2, f"avant {a} / après {b2}")
      await A("TB.reset(); TB.data(2600, 82, -0.05); Store.set('adjust', { week: weekKey(), kcal: 2444, tdee: 2600, prev: 2500, slope: -0.3, hist: [] })")
      T = await J("targets()")
      check("objectif de la semaine : macros calculées sur le même chiffre", T["kcal"] == 2444 and T["c"] == round((2444 - T["p"] * 4 - T["f"] * 9) / 4), T)
      await A("TB.journal()")
      check("objectif déjà écrit cette semaine : pas de question", await pg.locator("[data-act=adjOk]").count() == 0)

      # 2) lundi sans réponse : rien ne change
      await A("TB.reset(); TB.data(2600, 82, -0.05); Store.set('adjust', { week: TB.lastWeek(), kcal: 2500, tdee: 2630, prev: null, slope: -0.2, hist: [['2026-11-23', 2480]] }); TB.journal()")
      before = await J("Store.get('adjust')")
      P = await J("adjProposal()")
      check("nouvelle semaine : un objectif proposé", P and P["kcal"] != 2500 and P["cur"] == 2500, P)
      await pg.wait_for_timeout(300); await A("render()"); await A("targets(); render()"); await pg.wait_for_timeout(200)
      check("sans réponse : l'objectif reste 2500", await J("targets().kcal") == 2500)
      check("sans réponse : rien n'est écrit (adjust identique)", await J("Store.get('adjust')") == before)
      # l'ancienne app écrivait l'objectif à la première ouverture de la semaine, d'après les repas et pesées jusqu'à la veille :
      # ouverte le lundi, elle comptait jusqu'au dimanche, comme le chiffre proposé. Un autre jour, la fenêtre de 28 j glisse et les pesées
      # arrondies à 0,1 kg font varier la pente : quelques kcal d'écart (2834 / 2837 selon le jour), d'où la comparaison à fenêtre égale.
      old = await J("TB.oldKcal(addDays(weekKey(), -1))")
      check("l'ancien calcul aurait changé l'objectif tout seul", old != 2500 and old == P["kcal"], f"ancien {old} / proposé {P['kcal']}")
      txt = await card()
      check("carte : 3 lignes (poids tendance, apport moyen, objectif proposé)", await pg.locator(".wkrev-l > div").count() == 3 and "Poids tendance" in txt and "Apport moyen" in txt and f"Objectif proposé {P['kcal']} kcal" in txt, txt)
      check("carte : la raison en une phrase", "Tu dépenses ≈" in txt and "pesées" in txt, txt)
      check("carte : 2 actions, « Accepter » et « Garder 2500 kcal »", await pg.locator(".wkrev [data-act=adjOk]").inner_text() == "Accepter" and await pg.locator(".wkrev [data-act=adjKeep]").inner_text() == "Garder 2500 kcal")
      check("carte : pas d'avertissement au-dessus du plancher", await pg.locator(".wkrev-warn").count() == 0)
      check("carte : chaque ligne tient sur une ligne (390 px)", await J("[...document.querySelectorAll('.wkrev-l > div')].every(x => x.getBoundingClientRect().height < 26)"))
      await pg.locator(".wkrev").scroll_into_view_if_needed(); await pg.screenshot(path=SH + "web-bilan-propose.png")
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); render()")
      await pg.screenshot(path=SH + "web-bilan-propose-sombre.png")
      await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); render()")
      # stable toute la semaine : un repas noté cette semaine ne change pas le chiffre proposé
      if await J("todayKey() > addDays(weekKey(), 1)"):
        await A("Store.set('d-' + addDays(todayKey(), -1), { entries: [quickEntry('Repas', 3500, 150, 250, 70, '')], acts: [], weight: 80 })")
        check("chiffre proposé stable dans la semaine (arrêté au dimanche)", (await J("adjProposal()"))["kcal"] == P["kcal"])
      else: check("chiffre proposé stable dans la semaine (lundi : rien à tester)", True)

      # Accepter
      await pg.click("[data-act=adjOk]"); await pg.wait_for_timeout(250)
      Aj = await J("Store.get('adjust')")
      check("« Accepter » : l'objectif devient le chiffre proposé", await J("targets().kcal") == P["kcal"], await J("targets().kcal"))
      check("« Accepter » : semaine, ancien objectif et historique gardés", Aj["week"] == await J("weekKey()") and Aj["prev"] == 2500 and Aj["hist"][-1] == [await J("TB.lastWeek()"), 2500] and Aj["hist"][0] == ["2026-11-23", 2480], Aj)
      check("« Accepter » : la carte disparaît jusqu'à lundi prochain", await pg.locator(".wkrev").count() == 0)
      await pg.reload(); await pg.wait_for_timeout(400); await pg.add_script_tag(content=HELP)
      check("après rechargement : objectif accepté gardé, pas de nouvelle question", await J("targets().kcal") == P["kcal"] and await J("adjProposal()") is None)

      # Garder
      await A("TB.reset(); TB.data(2600, 82, -0.05); Store.set('adjust', { week: TB.lastWeek(), kcal: 2500, tdee: 2630, prev: null, slope: -0.2, hist: [] }); TB.journal()")
      before = await J("Store.get('adjust')")
      await pg.click("[data-act=adjKeep]"); await pg.wait_for_timeout(250)
      check("« Garder » : l'objectif ne change pas", await J("targets().kcal") == 2500)
      check("« Garder » : adjust identique, réponse notée", await J("Store.get('adjust')") == before and await J("Store.get('checkinSeen')") == {"week": await J("weekKey()"), "ans": "keep"})
      check("« Garder » : plus de carte cette semaine", await pg.locator(".wkrev").count() == 0 and await J("adjProposal()") is None)
      # ✕ : pas de réponse
      await A("Store.del('checkinSeen'); TB.journal()")
      await pg.click(".wkrev [data-act=checkinSeen]"); await pg.wait_for_timeout(200)
      check("✕ : rien ne change, carte cachée", await J("targets().kcal") == 2500 and await J("Store.get('adjust')") == before and await pg.locator(".wkrev").count() == 0)
      check("✕ : la question revient la semaine prochaine (pas de réponse notée)", "ans" not in await J("Store.get('checkinSeen')"))

      # premier objectif (rien d'accepté encore) : formule de départ, proposition ; « Garder » garde le chiffre affiché
      await A("TB.reset(); TB.data(2600, 82, -0.05); TB.journal()")
      f0 = await J("targets().kcal"); P = await J("adjProposal()")
      check("premier objectif : la formule reste affichée, rien n'est écrit", f0 == round(await J("bmr(profile(), latestWeight()) * profile().activity * (1 + GOALS[profile().goal].factor)")) and await J("Store.get('adjust', null)") is None, f0)
      check("premier objectif : proposé dans la carte", P and P["cur"] == f0 and await pg.locator("[data-act=adjOk]").count() == 1, P)
      await pg.click("[data-act=adjKeep]"); await pg.wait_for_timeout(250)
      check("premier objectif, « Garder » : le chiffre affiché est gardé tel quel", await J("targets().kcal") == f0 and (await J("Store.get('adjust')"))["kcal"] == f0)

      # 3) plancher : avertissement, jamais un blocage
      await A("TB.reset({ sex: 'f', age: 26, height: 160, weight: 60, activity: 1.4, goal: 'seche' }); TB.data(1250, 60, 0); TB.journal()")
      P = await J("adjProposal()")
      txt = await card()
      check("sous le plancher : chiffre proposé quand même", P and P["kcal"] < 1200 and P["low"] == 1200, P)
      check("sous le plancher : avertissement visible", await pg.locator(".wkrev-warn").count() == 1 and "moins de 1200 kcal" in txt and "quand même" in txt, txt)
      check("sous le plancher : « Accepter » reste actif", await pg.locator("[data-act=adjOk]").is_enabled())
      await pg.locator(".wkrev").scroll_into_view_if_needed(); await pg.screenshot(path=SH + "web-bilan-plancher.png")
      await pg.click("[data-act=adjOk]"); await pg.wait_for_timeout(250)
      check("sous le plancher : accepté si la personne le veut", await J("targets().kcal") == P["kcal"])

      # pas de question : petit écart, réglage coupé, objectif à la main
      await A("TB.reset(); TB.data(2600, 82, -0.05)"); P = await J("adjProposal()")
      await A(f"Store.set('adjust', {{ week: TB.lastWeek(), kcal: {P['kcal'] + 30}, hist: [] }}); TB.journal()")
      txt = await card()
      check("écart < 50 kcal : pas de question, l'objectif reste", await pg.locator("[data-act=adjOk]").count() == 0 and await J("targets().kcal") == P["kcal"] + 30 and "Objectif " in txt, txt)
      await A("Store.set('adjust', { week: TB.lastWeek(), kcal: 2500, hist: [] }); Store.set('profile', Object.assign({}, profile(), { autoAdjust: false })); TB.journal()")
      check("« Me proposer un nouvel objectif » coupé : pas de question", await pg.locator("[data-act=adjOk]").count() == 0 and await J("adjProposal()") is None)
      await A("Store.set('profile', Object.assign({}, profile(), { autoAdjust: true, manualKcal: 2200 })); TB.journal()")
      check("objectif à la main : pas de question, 2200 gardé", await pg.locator("[data-act=adjOk]").count() == 0 and await J("targets().kcal") == 2200)

      # 4) textes : Mes besoins, Accueil (pas de nom d'autre appli)
      await A("TB.reset(); TB.data(2600, 82, -0.05)")
      nt = await J("needsHTML()")  # Cuisine › Plan › « Mes besoins du jour » (replié)
      check("Mes besoins : « Me proposer un nouvel objectif chaque lundi »", "Me proposer un nouvel objectif chaque lundi" in nt and "Recalculer mon objectif" not in nt)
      check("Mes besoins : « il ne change que si tu touches Accepter »", "il ne change que si tu touches « Accepter »" in nt)
      check("Accueil : phrase du bilan (« rien ne change sans ton accord »)", "rien ne change sans ton accord" in await J("hstDepHTML()") and "sera ajusté" not in await J("hstDepHTML()"))
      # pont iPhone : mêmes données, réponses
      await A("Store.set('adjust', { week: TB.lastWeek(), kcal: 2500, hist: [] })")
      R = await J("weekReviewData()")
      check("données de la carte (pont iPhone) : proposition et 3 lignes", R and R["prop"] and R["kcal"] == 2500 and "w1" in R and "avg" in R, R)
      check("réponse inconnue = ✕ (rien ne change)", await J("weekReviewAnswer('close') && targets().kcal") == 2500)
      check("aucune erreur JS", not errs, errs)
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs", RES["bad"])

asyncio.run(main())
