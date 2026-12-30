# Profil nutrition (lot L3 Nutrition, décision de Vuthy du 18/12) : sexe, « Je ne mange pas », allergies, régime, budget, magasins, matériel.
# 1) Point sensible : un compte d'avant dont le profil est rempli garde exactement les mêmes objectifs (comparés à la calorie près avec
#    l'ANCIENNE version de l'app, construite depuis le commit d'avant : variable OLD, par défaut HEAD) ; depuis le 24/12, ce qui manque dans
#    son profil est demandé au lieu d'être inventé ; la marque « pv 2 » se pose une fois, jamais avant la 1re synchro ;
# 2) « Je ne mange pas » et régime : aliments rangés en bas, jamais retirés ; allergies : « contient : … » ; exceptions (lait de coco…) ;
# 3) écran Profil › Profil nutrition : enregistrement, sexe → objectifs ; captures web.
# Lancer depuis dev/ après build.py --local : python3 testprofilnut.py   (captures dans SH, par défaut shots/profilnut/)
import asyncio, json, subprocess, os, time, tempfile, shutil
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8893")); PORT_OLD = PORT + 1
SH = os.environ.get("SH", f"{D}/shots/profilnut/"); os.makedirs(SH, exist_ok=True); OLD = os.environ.get("OLD", "HEAD")
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# ancienne version : dev/ du commit OLD, construite à part (dossier temporaire)
def build_old():
  tmp = tempfile.mkdtemp(prefix="pn-old-"); root = subprocess.check_output(["git", "rev-parse", "--show-toplevel"], cwd=D, text=True).strip()
  arc = subprocess.run(["git", "archive", OLD, "dev"], cwd=root, capture_output=True, check=True).stdout
  subprocess.run(["tar", "-x", "-C", tmp], input=arc, check=True)
  od = os.path.join(tmp, "dev")
  for x in ["vendor", "icons"]:
    if os.path.exists(os.path.join(D, x)) and not os.path.exists(os.path.join(od, x)): os.symlink(os.path.join(D, x), os.path.join(od, x))
  subprocess.run(["python3", "build.py", "--local"], cwd=od, check=True, stdout=subprocess.DEVNULL)
  return tmp, od

# données d'un compte d'avant : profil enregistré sans « pv », 35 jours notés avec pesées
SEED = """
(function(prof, days){ const docs = {}; if (prof) docs.profile = prof;
  const t = new Date(); for (let i = 1; i <= days; i++) { const d = new Date(t); d.setDate(d.getDate() - i);
    const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    docs['d-' + k] = { entries: [{ id: 'e' + i, name: 'Repas', g: 100, n: { kcal: 2550 + (i % 3) * 40, p: 150, c: 260, f: 80 }, per100: { kcal: 2550, p: 150, c: 260, f: 80 }, t: 1 }], acts: [], weight: Math.round((81.5 - 0.03 * (days - i)) * 10) / 10 }; }
  localStorage.setItem('muscu_v1', JSON.stringify(docs)); localStorage.setItem('muscu_meta', '{}'); localStorage.setItem('muscu_onb_hide', '1'); })
"""
OBJ = "JSON.stringify((() => { const T = targets(), D = tDay(todayKey()); return { dbg: JSON.stringify([T.source, adaptiveTDEE().tdee, latestWeight(), Store.get('adjust', null), profile()]),  kcal: T.kcal, p: T.p, c: T.c, f: T.f, tdee: T.tdee, dk: D.kcal, dp: D.p, dc: D.c, df: D.f }; })())"

async def main():
  tmp, od = build_old()
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
  srv2 = subprocess.Popen(["python3", "-m", "http.server", str(PORT_OLD), "--bind", "127.0.0.1"], cwd=od, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.9)
  if srv.poll() is not None or srv2.poll() is not None: print(f"Ports {PORT} et {PORT_OLD} déjà pris : relancer avec PORT=…"); srv.terminate(); srv2.terminate(); return
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x, page=None):
        try: return json.loads(await (page or pg).evaluate(f"JSON.stringify({x})"))
        except Exception as e: return f"ERREUR {str(e)[:160]}"
      async def A(x): await pg.evaluate(x); await pg.wait_for_timeout(150)
      async def load(page, port, prof, days):
        # attendre la fin du démarrage (une écriture du démarrage réécrirait les données) avant de poser les données puis recharger
        await page.goto(f"http://localhost:{port}/index.local.html"); await page.wait_for_timeout(900)
        await page.evaluate(f"({SEED})({json.dumps(prof)}, {days})"); await page.reload(); await page.wait_for_timeout(600)
        n = await page.evaluate("Store.ids('d-').length")
        if n != days: print(f"  (données mal posées : {n} jours au lieu de {days})")

      # 1) compte d'avant : mêmes objectifs qu'avec l'ancienne version, à la calorie près
      old = await b.new_page(viewport={"width": 390, "height": 844})
      plein = {"sex": "f", "age": 31, "height": 168, "weight": 64}
      cases = [("profil rempli, recomposition", dict(plein, goal="recomp", activity=1.55, bars={"barre": 20}, restAlert="son", autoAdjust=True), 35),
               ("profil rempli, prise de masse", dict(plein, goal="masse", activity=1.7), 35),
               ("profil rempli, pas assez de jours (formule de départ)", dict(plein, goal="seche"), 6)]
      for name, prof, days in cases:
        await load(old, PORT_OLD, prof, days); before = json.loads(await old.evaluate(OBJ))
        await load(pg, PORT, prof, days); after = json.loads(await pg.evaluate(OBJ))
        if os.environ.get("DBG"): print("AVANT", before.get("dbg")); print("APRES", after.get("dbg"))
        before.pop("dbg"); after.pop("dbg")
        check(f"compte d'avant, {name} : mêmes objectifs", before == after, f"avant {before['kcal']} / après {after['kcal']}" if before != after else f"{after['kcal']} kcal")
        sp = await J("Store.get('profile')"); check("  … rien de changé dans son profil, marqué « pv 2 »", sp.get("pv") == 2 and all(sp.get(k) == v for k, v in prof.items()), json.dumps(sp)[:160])
        await pg.reload(); await pg.wait_for_timeout(400)
        x = json.loads(await pg.evaluate(OBJ)); x.pop("dbg"); check("  … après rechargement : toujours les mêmes objectifs", x == before)
      # compte d'avant au profil incomplet : rien d'inventé, tout ce qu'il avait enregistré reste, l'app demande le reste
      await load(pg, PORT, {"activity": 1.7, "bars": {"barre": 20}}, 35); sp = await J("profile()")
      check("compte d'avant incomplet : ce qu'il avait reste, l'objectif de départ aussi", sp.get("pv") == 2 and sp.get("activity") == 1.7 and sp.get("bars") == {"barre": 20} and sp.get("goal") == "recomp", json.dumps(sp)[:160])
      check("  … âge, taille, poids, sexe : vides et demandés, rien d'inventé", [sp.get(k) for k in ("age", "height", "weight", "sex")] == [None, None, None, ""] and await J("pnMissing().join(',')") == "sexe,âge,taille,poids")
      check("  … ses jours et ses pesées servent toujours aux objectifs", await J("Store.ids('d-').length === 35 && latestWeight() > 79 && targets().kcal > 1500"))
      await load(pg, PORT, None, 35); check("  … appareil sans compte et sans profil : rien d'écrit", await J("Store.get('profile', null)") is None and await J("profile().goal") == "recomp")
      await old.close()

      # recopie jamais avant la 1re synchro (compte en ligne) ; jamais sur un nouveau compte
      await load(pg, PORT, {"goal": "recomp"}, 10)
      await A("Store.meta = Store.meta || {}; Store.docs.profile = { goal: 'recomp' }")
      check("en ligne, avant la 1re synchro : rien d'écrit", await J("(() => { Store.mode = 'cloud'; Store.meta.lastPull = null; const r = pnMigrate(); Store.mode = 'local'; return r === false && !Store.get('profile').pv; })()"))
      check("en ligne, synchro en cours : rien d'écrit", await J("(() => { Store.mode = 'cloud'; Store.meta.lastPull = '2026-12-18T00:00:00Z'; Store.syncing = true; const r = pnMigrate(); Store.syncing = false; Store.mode = 'local'; return r === false; })()"))
      check("en ligne, après la 1re synchro : marqué une fois", await J("(() => { Store.mode = 'cloud'; const r = pnMigrate(), r2 = pnMigrate(); Store.mode = 'local'; return r === true && r2 === false && Store.get('profile').pv === 2 && !Store.get('profile').age; })()"))

      # nouveau compte : plus les chiffres d'avant
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear(); localStorage.setItem('muscu_onb_hide', '1')"); await pg.reload(); await pg.wait_for_timeout(500)
      np = await J("profile()")
      check("nouveau compte : ni âge, ni taille, ni poids, ni sexe d'exemple", np.get("age") is None and np.get("height") is None and np.get("weight") is None and np.get("sex") == "", json.dumps(np)[:120])
      check("nouveau compte : objectif « Maintien », objectifs calculés avec des moyennes", np.get("goal") == "maintien" and await J("targets().kcal > 1500 && targets().p > 0"), await J("targets().kcal"))
      check("nouveau compte : invitation à remplir (sexe, âge, taille, poids)", await J("pnMissing().join(',')") == "sexe,âge,taille,poids")
      await A("ACT.setGoal({ dataset: { v: 'masse' } })")
      check("nouveau compte : 1re écriture du profil marquée « pv 2 »", await J("Store.get('profile').pv") == 2)
      await A("Store.set('d-' + todayKey(), { entries: [quickEntry('Repas', 600, 30, 60, 20, '')], acts: [] })")
      check("nouveau compte : un repas noté ne ramène pas les chiffres d'avant", await J("profile().age") is None)
      await A("Store.del('profile'); Store.ids('d-').forEach(k => Store.del(k)); Store.set('d-2027-01-04', { entries: [quickEntry('Repas', 600, 30, 60, 20, '')], acts: [] })")
      check("nouveau compte sans profil, jours notés après la mise à jour : valeurs neutres", await J("profile().age === null && profileBase() === PROFILE_NEUTRAL"))

      # 2) repérage des aliments
      await A("Store.set('profile', { pv: 2, sex: 'm', age: 30, height: 175, weight: 75 })")
      base = await J("searchFoods('blanc').map(f => f.name)")
      await A("pnSave({ avoid: ['porc'] })")
      r = await J("searchFoods('blanc').map(f => f.name)")
      # base d'aliments (lot L2) : noms de la table officielle ou les 86 de secours ; on vérifie l'ordre, pas les noms exacts
      fl = await J("searchFoods('blanc').map(f => { const x = pnFlags(f); return x ? (x.al.length ? 'al' : 'av') : 'ok'; })")
      tail = fl[fl.index("av"):] if "av" in fl else []
      check("je ne mange pas « porc » : le jambon passe en bas, rien n'est retiré", "av" in fl and all(x == "av" for x in tail) and any("ambon" in x for x in r[-len(tail):]) and sorted(r) == sorted(base), " / ".join(r[-4:]))
      check("  … marqué « tu ne manges pas : porc »", await J("pnWarn({ name: 'Jambon blanc' }).txt") == "tu ne manges pas : porc")
      check("  … le jambon de dinde n'est pas du porc", await J("pnWarn({ name: 'Jambon de dinde' })") is None)
      await A("pnSave({ allergies: ['lait'] })")
      r = await J("searchFoods('blanc').map(f => f.name)")
      fl = await J("searchFoods('blanc').map(f => { const x = pnFlags(f); return x ? (x.al.length ? 'al' : 'av') : 'ok'; })")
      check("allergie au lait : fromage blanc tout en bas, après le porc", fl[-1] == "al" and "av" in fl and fl.index("av") < fl.index("al") and fl[fl.index("al"):] == ["al"] * (len(fl) - fl.index("al")) and any("romage blanc" in x for x in r[fl.index("al"):]), " / ".join(r[-3:]))
      check("  … « contient : lait » (alerte)", await J("pnWarn({ name: 'Fromage blanc 0%' })") == {"txt": "contient : lait", "al": True})
      for nm, exp in [("Lait de coco", None), ("Beurre de cacahuète", None), ("Skyr / yaourt protéiné", "contient : lait"), ("Biscuit X", None)]:
        w = await J(f"pnWarn({{ name: {json.dumps(nm)} }})")
        check(f"  … « {nm} » → {exp or 'rien'}", (w or {}).get("txt") == exp if exp else w is None, w)
      check("  … étiquette Open Food Facts « en:milk » reconnue", await J("pnWarn({ name: 'Biscuit X', allergens: ['en:milk'] }).txt") == "contient : lait")
      await A("pnSave({ allergies: ['arachides', 'coque', 'gluten', 'oeufs'], avoid: [] })")
      for nm, exp in [("Beurre de cacahuète", "arachides"), ("Noix de coco râpée", None), ("Amandes", "fruits à coque"), ("Pâtes (cuites)", "gluten"), ("Tortilla de blé (wrap)", "gluten"), ("Tortilla española", "œufs"), ("Riz blanc (cuit)", None), ("Pain sans gluten", None)]:
        w = await J(f"pnWarn({{ name: {json.dumps(nm)} }})")
        check(f"  … « {nm} » → {exp or 'rien'}", (w or {}).get("txt") == ("contient : " + exp) if exp else w is None, w)
      await A("pnSave({ allergies: [], diet: 'vegan' })")
      fl = await J("['Œuf entier', 'Yaourt nature', 'Blanc de poulet (cuit)', 'Saumon (cru)', 'Miel', 'Whey protéine'].map(n => !!pnFlags({ name: n }))")
      r = await J("searchFoods('b').map(f => f.name)"); flagged = await J("searchFoods('b').filter(f => pnFlags(f)).map(f => f.name)")
      check("régime végétalien : œuf, yaourt, poulet, saumon, miel, whey repérés et en bas", all(fl) and len(flagged) > 0 and r[-len(flagged):] == flagged, ", ".join(flagged[:6]))
      check("  … les lentilles et le tofu restent en haut", await J("!pnFlags({ name: 'Lentilles (cuites)' }) && !pnFlags({ name: 'Tofu nature' })"))
      check("  … le steak de thon compte comme poisson, pas comme bœuf", await J("pnWarn({ name: 'Steak de thon' }).txt") == "tu ne manges pas : poisson")
      await A("pnSave({ diet: 'tout', avoidTxt: 'olives, avocat' })")
      check("« Autre » : avocat rangé en bas", await J("pnWarn({ name: 'Avocat' }).txt") == "tu ne manges pas : avocat" and "avocat" in (await J("searchFoods('avo').map(f => f.name)"))[-1].lower())
      check("pnSave : refuse un allergène inconnu, garde le reste du profil", await J("(pnSave({ allergies: ['lait', 'xxx'] }), Store.get('profile').allergies.join() === 'lait' && Store.get('profile').age === 30)"))
      check("budget : nombre et monnaie du pays", await J("(pnSave({ budget: { amount: '45,5', per: 'semaine' } }), JSON.stringify(Store.get('profile').budget))") == json.dumps({"amount": 45.5, "per": "semaine", "cur": "EUR"}, separators=(",", ":")))

      # 3) écran
      await A("Store.set('profile', { pv: 2, age: 30, height: 175, weight: 75, goal: 'recomp' }); S.tab = 'profile'; S.sheet = null; render()")
      E = "#app [data-act=tab][data-v=profilnut]"  # depuis le 29/12 : une ligne de la partie « Nutrition » du Profil, sous « Objectif » (reglages.js, profilLignesHTML)
      check("Profil : ligne « Mon profil nutrition » dans la partie Nutrition, sous l'objectif", await J("(() => { const h = document.querySelector('#app').innerHTML, i = h.indexOf('data-v=\"profilnut\"'); return i > 0 && i > h.indexOf('data-v=\"objectif\"'); })()") and "Mon profil nutrition" in await pg.inner_text(E))
      check("  … « À compléter » tant que le sexe manque", "À compléter" in await pg.inner_text(E))
      await pg.locator(E).scroll_into_view_if_needed(); await pg.screenshot(path=SH + "web-profil-entree.png")
      await pg.click(E); await pg.wait_for_timeout(200)
      check("écran Profil nutrition ouvert", await J("S.tab") == "profilnut" and "Profil nutrition" in await pg.inner_text("h1"))
      check("  … invitation : « sexe » à indiquer", "sexe" in await pg.inner_text(".pninvite"))
      k0 = await J("targets().kcal"); await pg.click("[data-act=pnSex][data-v=f]"); await pg.wait_for_timeout(200)
      k1 = await J("targets().kcal")
      check("sexe « Femme » : dépense au repos et objectif recalculés", await J("profile().sex") == "f" and k1 < k0, f"{k0} → {k1} kcal")
      await pg.click("[data-act=pnSex][data-v=m]"); await pg.wait_for_timeout(150)
      check("  … plus d'invitation une fois tout rempli", await pg.locator(".pninvite").count() == 0)
      await pg.click("[data-act=pnTog][data-k=avoid][data-v=porc]"); await pg.wait_for_timeout(150)
      check("toucher « Porc » : enregistré", await J("Store.get('profile').avoid") == ["porc"])
      await pg.fill("#pnAvoidTxt", "olives"); await pg.locator("#pnAvoidTxt").blur(); await pg.wait_for_timeout(250)
      check("« Autre » enregistré en quittant le champ", await J("Store.get('profile').avoidTxt") == "olives")
      check("allergies et courses repliées au départ", await pg.locator(".pnbody").count() == 0)
      check("écran simple : 5 cartes visibles (avec « Pays des aliments », lot L2, et « Cuisson », 19/12) + 2 lignes repliées", await pg.locator("#app .card").count() == 7, await pg.locator("#app .card").count())
      await pg.screenshot(path=SH + "web-profil-nutrition.png", full_page=True)
      await pg.click("[data-act=pnFold][data-v=al]"); await pg.wait_for_timeout(150)
      await pg.click("[data-act=pnTog][data-k=allergies][data-v=lait]"); await pg.wait_for_timeout(150)
      txt = await pg.inner_text(".pnfold")
      check("allergies : lait enregistré, résumé à jour, repère sans conseil médical", await J("Store.get('profile').allergies") == ["lait"] and "Lait" in txt and "jamais une garantie" in txt and "pas un avis médical" in txt)
      await pg.locator(".pnfold").first.scroll_into_view_if_needed(); await pg.screenshot(path=SH + "web-profil-allergies.png")
      await pg.click("[data-act=pnFold][data-v=plus]"); await pg.wait_for_timeout(150)
      await pg.fill("#pnBudget", "50"); await pg.locator("#pnBudget").blur(); await pg.wait_for_timeout(200)
      await pg.click("[data-act=pnPer][data-v=mois]"); await pg.wait_for_timeout(150)
      await pg.click("[data-act=pnTog][data-k=stores][data-v=Lidl]"); await pg.wait_for_timeout(150)
      await pg.click("[data-act=pnTog][data-k=kitchen][data-v=four]"); await pg.wait_for_timeout(150)
      sp = await J("Store.get('profile')")
      check("courses et cuisine : budget, magasin, matériel enregistrés", sp.get("budget") == {"amount": 50, "per": "mois", "cur": "EUR"} and sp.get("stores") == ["Lidl"] and sp.get("kitchen") == ["four"], json.dumps(sp)[:200])
      await pg.locator(".pnfold").nth(1).scroll_into_view_if_needed(); await pg.screenshot(path=SH + "web-profil-courses.png")
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); render(); window.scrollTo(0, 0)")
      await pg.screenshot(path=SH + "web-profil-nutrition-sombre.png")
      await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); render()")
      # recherche du journal : la marque est visible
      await A("S.tab = 'today'; S.day = todayKey(); render(); openSheet(addSheet); S.add.q = 'blanc'; renderSheet()")
      tags = await J("[...document.querySelectorAll('#qres .pnwarn')].map(x => x.textContent)")
      check("recherche : « contient : lait » et « tu ne manges pas : porc » affichés", any("contient : lait" in x for x in tags) and any("porc" in x for x in tags), tags)
      await pg.screenshot(path=SH + "web-recherche-marques.png")
      await A("closeSheet(); S.tab = 'profile'; render()")
      check("aucune erreur de page", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate(); srv2.terminate(); shutil.rmtree(tmp, ignore_errors=True)
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs", RES["bad"])

asyncio.run(main())
