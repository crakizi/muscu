# Test « Ma semaine » (repas, budget, diète, fiche recette, Explorer). Données d'exemple de demo_seed.js, aucune donnée réelle.
# python3 testsemainerepas.py [lettres des parties, ex. AB]   (compiler d'abord : python3 build.py --local)
#  H annuler, stock, monnaies · I allergies, exclusions et liens (les 15 défauts du 25/12) · A Ma semaine · B budget et diète · C propagation · D fiche recette · E Explorer et anciens liens · F qui n'utilise pas le frigo / nutrition seule · G captures
import asyncio, os, subprocess, sys, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8811")); PARTS = (sys.argv[1] if len(sys.argv) > 1 else "ABCDEFHI").upper()
SHOTS = os.path.join(D, "shots", "semaine")
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
SEMAINE = """(n = 5) => { const t = todayKey(), J = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
  const R = (meal, name, kcal, p, c, f, ings) => ({ meal, name, kcal, p, c, f, ingredients: ings.map(([name, g]) => ({ name, g })) });
  const j = i => { const k = addDays(t, i - 1); return { day: J[parseKey(k).getDay()], date: k, meals: [
    R("Petit-déj", "Flocons et skyr", 450, 30, 60, 8, [["flocons d'avoine", 70], ["skyr nature", 200]]),
    R("Déjeuner", "Poulet, riz, brocoli", 700, 55, 80, 14, [["blanc de poulet", 180], ["riz basmati", 100], ["brocoli", 200]]),
    R("Dîner", "Saumon, patate douce", 620, 38, 55, 24, [["saumon", 150], ["patate douce", 250]])] }; };
  Store.set("mealplan", { created: 1000, start: addDays(t, -1), title: "Ma semaine", days: Array.from({ length: n }, (_, i) => j(i)) }); }"""

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT)], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  ok = []; bad = []; errs = []
  def check(name, cond, info=""):
    (ok if cond else bad).append(name); print(("  ok   " if cond else "  RATÉ ") + name + (f" [{info}]" if info and not cond else ""))
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      async def neuf(seed=True, js=None):
        cx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1); pg = await cx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.wait_for_timeout(400)
        if seed:
          await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await pg.evaluate("demoSeed()")
        if js: await pg.evaluate(js)
        await pg.evaluate("async () => { await alLoad(); }"); await pg.wait_for_timeout(150)
        return pg
      async def va(pg, tab, k=None): await pg.evaluate("([t, k]) => { closeSheet(); S.tab = t; if (k) S.kTab = k; render(); window.scrollTo(0, 0); }", [tab, k]); await pg.wait_for_timeout(120)
      txt = lambda pg, s="#app": pg.inner_text(s)

      if "A" in PARTS:
        print("A. Ma semaine")
        pg = await neuf(js=f"({SEMAINE})()"); await va(pg, "fridge", "frigo")
        tabs = [x.split("\n")[-1] if False else x for x in await pg.locator(".cztabs .ktab").all_inner_texts()]
        check("trois onglets : Frigo, Ma semaine, Courses", len(tabs) == 3 and "Frigo" in tabs[0] and "Ma semaine" in tabs[1] and "Courses" in tabs[2], str(tabs))
        await pg.click(".cztabs [data-v=plan]"); await pg.wait_for_timeout(120); t = await txt(pg)
        check("jour en cours sur le nombre de jours", "Jour 2 sur 5" in t, t[:300])
        check("aujourd'hui puis demain", 0 < t.find("Aujourd'hui") < t.find("Demain"))
        check("à noter aujourd'hui, pas les jours suivants", await pg.locator(".smday [data-act=mpEat]").count() == 3, str(await pg.locator(".smday [data-act=mpEat]").count()))
        av = await pg.evaluate("[fridgeFind('blanc de poulet').qty, day(todayKey()).entries.length]")
        await pg.click(".smday [data-act=mpEat][data-d='1'][data-m='1']"); await pg.wait_for_timeout(150)
        ap = await pg.evaluate("[fridgeFind('blanc de poulet').qty, day(todayKey()).entries.length, day(todayKey()).entries.at(-1)]")
        check("mangé : une ligne au journal, frigo retiré une fois", ap[1] == av[1] + 1 and av[0] - ap[0] == 180, str([av, ap[:2]]))
        check("mangé : au bon repas", ap[2]["meal"] == "Déjeuner", str(ap[2].get("meal")))
        check("fibres, sucres, sel : inconnus ou calculés, jamais « 0 » inventé", all(ap[2]["per100"].get(k) != 0 for k in ["fib", "sugar", "salt"]), str(ap[2]["per100"]))
        t = await txt(pg); check("« ✓ noté » s'affiche", "✓ noté" in t)
        await pg.evaluate("ACT.mpEat({ dataset: { d: '1', m: '1' } })"); await pg.wait_for_timeout(100)
        check("noter deux fois ne compte qu'une fois", await pg.evaluate("[fridgeFind('blanc de poulet').qty, day(todayKey()).entries.length]") == [ap[0], ap[1]])
        await pg.click(".smday [data-act=mpEat][data-d='1'][data-m='2']"); await pg.wait_for_timeout(120); await pg.click(".htoast [data-act=smUndo]"); await pg.wait_for_timeout(120)
        check("annuler remet le journal et le frigo", await pg.evaluate("day(todayKey()).entries.length") == ap[1] and await pg.evaluate("fridgeFind('saumon').qty") == 2)
        await pg.evaluate("Store.set('mealplan', (P => (P.days[0].meals[0].ingredients = [{ name: 'inconnu du sud', g: 100 }], P))(clone(Store.get('mealplan'))))"); await pg.evaluate("ACT.czFold({ dataset: { v: 'smPast' } })"); await pg.wait_for_timeout(100)
        n0 = await pg.evaluate("day(addDays(todayKey(), -1)).entries.length"); await pg.click(".smday [data-act=mpEat][data-d='0'][data-m='0']"); await pg.wait_for_timeout(120)
        h = await pg.evaluate("day(addDays(todayKey(), -1)).entries"); check("un repas d'hier se note hier", len(h) == n0 + 1)
        check("ingrédient inconnu : fibres et sel absents", "fib" not in h[-1]["per100"] and "salt" not in h[-1]["per100"], str(h[-1]["per100"]))
        r = await pg.evaluate("""() => { const t = todayKey(), d = clone(day(t)); d.entries.push(makeEntry({ name: 'Flocons et skyr', per100: { kcal: 90, p: 1, c: 20, f: 0 } }, 100, 'Dîner')); saveDay(t, d); return smNoted(smPlan(), 1, 0); }""")
        check("le même nom noté à un autre repas ne coche pas ce repas", r is False)
        # remplacer un repas
        await pg.evaluate("ACT.smRepOpen({ dataset: { d: '2', m: '1' } })"); await pg.wait_for_timeout(250); s = await txt(pg, "#sheet")
        nopt = await pg.locator("#sheet .smopt").count(); check("remplacer : plusieurs idées", nopt >= 2, s[:200])
        a0 = await pg.evaluate("smPlan().days[2].meals[1].name"); await pg.click("#sheet .smopt >> nth=0"); await pg.wait_for_timeout(200)
        a1 = await pg.evaluate("smPlan().days[2]"); check("le repas est remplacé", a1["meals"][1]["name"] != a0, a1["meals"][1]["name"])
        check("sans liste déjà faite : pas de liste créée toute seule", await pg.evaluate("shopItems().length") == 0)
        await pg.click(".htoast [data-act=smUndo]"); await pg.wait_for_timeout(120); check("remplacement annulé", await pg.evaluate("smPlan().days[2].meals[1].name") == a0)
        # liste de courses
        t = await txt(pg); check("bouton liste avec le prix", "Faire ma liste de courses · ≈" in t, t[-600:])
        await pg.click("[data-act=smShop]"); await pg.wait_for_timeout(200); its = await pg.evaluate("shopItems().map(s => [s.name, s.qty])")
        check("liste : ce qui manque seulement", any(x[0] == "patate douce" and x[1] == 1000 for x in its) and not any("riz" in x[0] for x in its), str(its))
        check("on arrive sur Courses", await pg.locator(".cztabs .on[data-v=courses]").count() == 1)
        # replis : rien n'est caché
        await va(pg, "fridge", "plan"); t = await txt(pg)
        check("préparations, autre plan restent là ; besoins partis dans le Journal", all(x in t for x in ["Mes préparations", "Nouvelle préparation", "recettes détaillées"]) and "Mes besoins" not in t, t[-500:])
        await va(pg, "today"); t = await txt(pg); check("Journal : « Mes besoins » dans la carte, détail fermé", "Mes besoins : fibres" in t and "Tes besoins du jour" not in t, t[:400])
        await pg.click(".ndet summary"); await pg.click(".ndet [data-act=czSub][data-v=besoins]"); await pg.wait_for_timeout(150); t = await txt(pg); check("besoins ouverts : énergie, objectif du lundi, vitamines", all(x in t for x in ["Tes besoins du jour", "Protéines", "Objectif du lundi", "Vitamines et minéraux"]), t[-400:])
        await pg.click("[data-act=czFold][data-v=besoins]"); await pg.wait_for_timeout(100); check("besoins se replient", "Tes besoins du jour" not in await txt(pg)); await va(pg, "fridge", "plan")
        await pg.evaluate("S.day = todayKey()"); await pg.evaluate("ACT.czBatchEat({ dataset: { v: 'bDemo1' } })"); e = await pg.evaluate("day(todayKey()).entries.at(-1)")
        check("portion préparée : fibres et sel inconnus, pas « 0 »", "fib" not in e["per100"] and "salt" not in e["per100"], str(e["per100"]))
        # plan d'avant, sans dates
        await pg.evaluate("""() => { const d = parseKey(todayKey()).getDay(), J = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi']; const P = clone(Store.get('mealplan')); P.created = Date.now() - 20 * 864e5; delete P.start; P.days = P.days.slice(0, 2); P.days.forEach((x, i) => { delete x.date; x.day = J[(d + i) % 7]; }); Store.set('mealplan', P); }"""); await va(pg, "fridge", "plan"); t = await txt(pg)
        check("un ancien plan sans dates retombe sur les bons jours", "Aujourd'hui" in t and "Jour 1 sur 2" in t, t[:300])
        check("l'Accueil propose un plat du plan", await pg.evaluate("!!smPlat(todayKey(), 'Déjeuner')"))
        await pg.evaluate("Store.set('mealplan', {})"); await va(pg, "fridge", "plan"); t = await txt(pg)
        check("sans semaine : une invitation", "Créer ma semaine" in t); await pg.context.close()

      if "H" in PARTS:
        print("H. Annuler, stock et monnaies")
        # Annuler ne défait que le geste : ce qui arrive d'un autre appareil entre-temps reste
        pg = await neuf(js=f"({SEMAINE})()"); await va(pg, "fridge", "plan"); f0 = await pg.evaluate("(fridgeFind('brocoli') || {}).qty")
        await pg.click(".smday [data-act=mpEat][data-d='1'][data-m='1']"); await pg.wait_for_timeout(120)
        await pg.evaluate("""() => { const t = todayKey(), d = clone(day(t)); d.entries.push(Object.assign(makeEntry({ name: 'Autre appareil', per100: { kcal: 90, p: 1, c: 20, f: 0 } }, 100, 'Collation'), { id: 'loin' })); saveDay(t, d);
          const F = clone(fridgeDoc()); F.items.push({ id: 'loinF', name: 'mangue', qty: 1, unit: 'pc', zone: 'frigo' }); Store.set('fridge', F); }"""); await pg.click(".htoast [data-act=smUndo]"); await pg.wait_for_timeout(150)
        r = await pg.evaluate("[day(todayKey()).entries.some(e => e.id === 'loin'), day(todayKey()).entries.some(e => /Poulet, riz/.test(e.name)), !!fridgeFind('mangue'), (fridgeFind('brocoli') || {}).qty]")
        check("annuler un repas : le repas part, le frigo revient, le reste ne bouge pas", r == [True, False, True, f0], str([r, f0]))
        a0 = await pg.evaluate("smPlan().days[2].meals[1].name"); await pg.evaluate("ACT.smRepOpen({ dataset: { d: '2', m: '1' } })"); await pg.wait_for_timeout(250); await pg.click("#sheet .smopt >> nth=0"); await pg.wait_for_timeout(200)
        await pg.evaluate("(() => { const P = clone(Store.get('mealplan')); P.days[3].meals[0].name = 'Changé ailleurs'; Store.set('mealplan', P); })()"); await pg.click(".htoast [data-act=smUndo]"); await pg.wait_for_timeout(150)
        r = await pg.evaluate("[smPlan().days[2].meals[1].name, smPlan().days[3].meals[0].name]"); check("annuler un remplacement garde ce qui a changé un autre jour", r == [a0, "Changé ailleurs"], str(r))
        await pg.evaluate("Store.set('mealplan', {})"); await pg.evaluate("ACT.smGo({ dataset: { v: 'diete' } }); ACT.smBuild()"); await pg.wait_for_function("S.tab === 'fridge'", timeout=20000); await pg.click(".htoast [data-act=smUndo]"); await pg.wait_for_timeout(150)
        check("annuler la première semaine : plus de semaine, rien de cassé", await pg.evaluate("smPlan()") is None and "Créer ma semaine" in await txt(pg)); await pg.context.close()
        # stock : tous les paquets comptent, le budget dit la même chose que la liste
        pg = await neuf(js=f"({SEMAINE})()"); await pg.evaluate("Store.set('fridge', { items: [{ id: 'a', name: 'saumon', qty: 150, unit: 'g', zone: 'frigo', exp: addDays(todayKey(), 1) }, { id: 'b', name: 'saumon', qty: 300, unit: 'g', zone: 'congel' }, { id: 'c', name: 'riz basmati', qty: 100, unit: 'g', zone: 'placard', cat: 'feculent', lvl: 'plein' }] })")
        check("deux paquets du même aliment : le total compte", await pg.evaluate("smHave('saumon')") == 450, str(await pg.evaluate("smHave('saumon')")))
        r = await pg.evaluate("() => { const M = smMoney(smPlan()); Store.set('shoplist', { items: [], log: [] }); ACT.smShop({ dataset: {} }); return [M.cost, shopItems().filter(s => !s.done).reduce((t, s) => t + (shopCost(s) || 0), 0)]; }")
        check("« à acheter » = le total de la liste de courses", r[0] > 0 and abs(r[0] - r[1]) < 0.06, str(r))
        # monnaies : jamais additionnées ; achats sans prix nommés
        await pg.evaluate("""() => { const t = Date.now(), c = smCur(); saveShop(d => { d.items.push({ id: 'x3', name: 'tahini', done: true, rg: todayKey() }); d.log = [{ id: 'x1', t, cost: 7, cur: c }, { id: 'x2', t, cost: 5, cur: c === 'USD' ? 'GBP' : 'USD' }, { id: 'x4', t, cost: 3 }, { id: 'x3', t, np: true }]; }); S.bg = null; }""")
        check("dépensé : seulement dans la monnaie de la personne", await pg.evaluate("smMoney(smPlan()).spent") == 10, str(await pg.evaluate("smMoney(smPlan()).spent")))
        await pg.evaluate("ACT.smGo({ dataset: { v: 'budget' } })"); await pg.wait_for_timeout(300); t = await txt(pg)
        check("budget : un total par monnaie, et les achats sans prix nommés", "10 €" in t and "5,00 $" in t and "tahini" in t.lower(), t[:700]); await pg.context.close()

      if "I" in PARTS:
        print("I. Allergies, exclusions et liens")
        RECS = """() => { const f = (name, g, kcal = 100, p = 10) => ({ name, g, per100: { kcal, p, c: 10, f: 2 } });
          saveMyFood({ name: "Barre Croc", brand: "Test", barcode: "111", src: "off", per100: { kcal: 400, p: 20, c: 50, f: 12 }, allergens: ["en:milk"] });
          saveMyFood({ name: "Sauce mystère", brand: "Test", barcode: "222", src: "off", per100: { kcal: 90, p: 2, c: 10, f: 4 } });
          saveMyFood({ name: "Biscuit sûr", brand: "Test", barcode: "333", src: "off", per100: { kcal: 400, p: 8, c: 60, f: 12 }, allergens: ["en:gluten"] });
          Store.set("recipes", { items: [
            { id: "rCroc", name: "Goûter croquant", portions: 1, ings: [f("Barre Croc", 100, 400, 30), f("banane", 100)] },
            { id: "rMys", name: "Riz mystère", portions: 1, ings: [f("riz basmati", 100, 350, 8), f("Sauce mystère", 100), f("blanc de poulet", 150, 110, 23)] },
            { id: "rSur", name: "Poulet riz simple", portions: 1, ings: [f("riz basmati", 100, 350, 8), f("blanc de poulet", 150, 110, 23)] },
            { id: "rPorc", name: "Poêlée du dimanche", portions: 1, ings: [f("filet de porc", 150, 150, 25), f("riz basmati", 100, 350, 8)] },
            { id: "rLeger", name: "Salade légère", portions: 1, ings: [f("concombre", 300, 15, 1), f("tomate", 200, 18, 1)] } ] });
          Store.set("notes", { items: [] }); pnSave({ allergies: ["lait"], avoid: ["porc"], avoidTxt: "", diet: "tout" }); }"""
        def E(pg): return lambda js: pg.evaluate(js)
        async def fiche(pg, src, **d): await pg.evaluate("([s, d]) => { closeSheet(); ACT.fiOpen({ dataset: Object.assign({ src: s }, d) }); }", [src, d]); await pg.wait_for_timeout(120)
        pg = await neuf(js=f"({SEMAINE})()"); await pg.evaluate(RECS); J = E(pg)
        ns = await J("[smNo('Barre Croc', 'Barre Croc'), smNo('Biscuit sûr', 'Biscuit sûr'), smNo('riz', 'riz')]")
        check("1. l'étiquette du produit compte, pas seulement son nom", ns == ["Lait", None, None], str(ns))
        check("1. frigo « une recette pour le finir » : pas de recette avec l'allergie", await J("[...czRecipes()].map(r => [r.id, fgRecipeOk(r)])") == [["rCroc", False], ["rMys", True], ["rSur", True], ["rPorc", False], ["rLeger", True]])
        await fiche(pg, "rec", v="rCroc"); t = await txt(pg); check("1. la fiche dit « Contient du lait »", "Contient du lait" in t, t[:300])
        op = await J("mtOptions(smPlan(), 2, 1, smCtx(smPlan())).map(o => o.meal.rid).filter(Boolean)"); check("1. remplacer un repas : ni l'allergie ni ce que je ne mange pas", "rCroc" not in op and "rPorc" not in op, str(op))
        await pg.evaluate("S.rcV = 'frigo'"); await va(pg, "recettes"); t = await txt(pg); check("2. « Avec mon frigo » ne propose ni allergie ni exclusion", "Goûter croquant" not in t and "Poêlée du dimanche" not in t and "Poulet riz simple" in t, t[:600])
        await pg.click("[data-act=rcV][data-v=toutes]"); await pg.wait_for_timeout(120); ids = await pg.eval_on_selector_all(".rcrow", "l => l.map(x => x.dataset.v)"); t = await txt(pg)
        check("2. « Toutes » : rien d'effacé, exclusion puis allergie tout en bas", ids[-2:] == ["rPorc", "rCroc"] and len(ids) == 5, str(ids)); check("2. … avec la raison", "contient du lait" in t and "contient ce que tu ne manges pas : filet de porc" in t, t[-600:])
        await va(pg, "explore"); t = await txt(pg); check("2. Explorer ne les propose pas", "Goûter croquant" not in t and "Poêlée du dimanche" not in t and "Poulet riz simple" in t, t[:600])
        r = await J("(S.xq = 'croquant', exploreBodyHTML())"); check("2. cherchée par son nom dans Explorer : trouvée, avec la raison", "Goûter croquant" in r and "contient du lait" in r, r[:300]); await J("S.xq = ''")
        await J("openSheet(() => recipesTabHTML())"); await pg.wait_for_timeout(150); t = await txt(pg, "#sheet"); check("2. « Mes recettes » de la feuille Ajouter : en bas, avec la raison", t.rfind("Goûter croquant") > t.rfind("Salade légère") and "contient du lait" in t, t[-400:])
        # 3
        await fiche(pg, "rec", v="rCroc"); await pg.click("[data-act=fiShop]"); await pg.wait_for_timeout(100); m = await J("[shopAll().length, document.querySelector('.toast')?.textContent]")
        check("3. « + courses » avec une allergie : rien d'ajouté, et pourquoi", m[0] == 0 and "contient du lait" in (m[1] or ""), str(m))
        await pg.click("[data-act=fiWeek]"); await pg.wait_for_timeout(150); m = await J("[!!S.sheet, document.querySelector('.toast')?.textContent]"); check("3. « + ma semaine » avec une allergie : pas de choix de repas", not m[0] and "contient du lait" in (m[1] or ""), str(m))
        await J("ACT.fiWeekGo({ dataset: { d: '2', m: '1', ok: '1' } })"); check("3. même forcé, le repas de la semaine ne change pas", await J("smPlan().days[2].meals[1].name") == "Poulet, riz, brocoli")
        await J("shopSync('rec:x', 'x', [{ name: 'Barre Croc', g: 100 }, { name: 'riz', g: 5000 }])"); check("3. la liste elle-même refuse l'allergène", await J("shopAll().map(s => s.name)") == ["riz"]); await J("saveShop(d => { d.items = []; d.last = null; })")
        await fiche(pg, "rec", v="rPorc"); await pg.click("[data-act=fiShop]"); await pg.wait_for_timeout(200); t = await txt(pg, "#sheet") if await J("!!S.sheet") else ""; check("3. « je ne mange pas » : la personne choisit", "Ajouter quand même" in t and "filet de porc" in t and await J("shopAll().length") == 0, t)
        if t: await pg.click("#sheet [data-act=fiQuand]"); await pg.wait_for_timeout(150)
        check("3. … « Ajouter quand même » ajoute à la liste", "filet de porc" in await J("shopAll().map(s => s.name)")); await J("saveShop(d => { d.items = []; d.last = null; })")
        await J("Store.set('mealplan', (P => (P.days[2].meals[1].ingredients.push({ name: 'Barre Croc', g: 50 }), P))(clone(Store.get('mealplan'))))"); await va(pg, "fridge", "plan"); t = await txt(pg); check("3. repas déjà prévu qui contient l'allergie : dit dans Ma semaine", "contient du lait" in t, t[:700])
        await J("ACT.smShop()"); await pg.wait_for_timeout(100); n = await J("[shopAll().some(s => /croc/i.test(s.name)), shopAll().map(s => s.name)]"); check("3. … et jamais dans la liste de la semaine", n[0] is False and len(n[1]) > 0, str(n))
        # 4
        await J("saveShop(d => { d.items = []; d.last = null; })"); await J("shopSync('rec:a', 'Riz', [{ name: 'riz complet', g: 9000 }, { name: 'poulet', g: 9000 }])"); h = await J("shopHeadTxt(shopAll(), { k: 0, c: 0 })"); check("4. aliments bruts : « sans tes allergènes »", "sans tes allergènes" in h, h)
        await J("shopSync('rec:b', 'Mystère', [{ name: 'Sauce mystère', g: 200 }, { name: 'pain complet', g: 200 }])"); h = await J("shopHeadTxt(shopAll(), { k: 0, c: 0 })"); check("4. produit composé inconnu : « Allergènes à vérifier »", "Allergènes à vérifier : " in h and "sauce mystère" in h and "sans tes" not in h, h)
        await J("pnSave({ allergies: [] })"); h = await J("shopHeadTxt(shopAll(), { k: 0, c: 0 })"); check("4. sans allergie : rien à dire", "llerg" not in h, h)
        await fiche(pg, "rec", v="rMys"); check("4. sans allergie : pas de « à vérifier » dans la fiche", "à vérifier" not in await txt(pg)); await J("pnSave({ allergies: ['lait'] })"); await J("render()"); await pg.wait_for_timeout(80); check("4. la fiche nomme ce qu'il faut vérifier", "Allergènes à vérifier : sauce mystère" in await txt(pg), (await txt(pg))[:400])
        # 10
        cas = [("poulets", "Blanc de poulet", True), ("poulet", "Escalopes de poulets", True), ("haricots verts", "Haricot vert, cuit", True), ("beurre de cacahuètes", "Beurre cacahuète crunchy", True), ("épinard", "Épinards frais", True), ("crème fraîche", "Crèmes fraîches épaisses", True), ("champi", "Champignons", True), ("fruits de mer", "Crevettes", True), ("laitages", "Yaourt nature", True), ("les poissons", "Filet de cabillaud", True), ("gluten", "Pâtes", True), ("pois", "Poisson pané", False), ("haricots verts", "Haricots rouges", False), ("noix", "Noix", True), ("poulets", "Blanc de dinde", False)]
        r = await pg.evaluate("l => l.map(([w, n]) => { pnSave({ allergies: [], avoid: [], avoidTxt: w }); return !!pnFlags({ name: n }); })", [c[:2] for c in cas]); rate = [c for c, x in zip(cas, r) if x != c[2]]; check("10. singulier, pluriel, accents, expressions, noms de groupe", not rate, str(rate))
        # 5, 6 : cuisiner demain aujourd'hui, noter puis cuisiner
        pg = await neuf(js=f"({SEMAINE})()"); J = E(pg); stock = "fridgeStock('blanc de poulet').g"; CUIS = "([n, eat]) => { S.fiCook = { n, eat }; fiDone(); closeSheet(); }"
        async def cuis(d, m, n=1, eat=1): await fiche(pg, "plan", d=str(d), m=str(m)); await pg.evaluate(CUIS, [n, eat]); await pg.wait_for_timeout(80)
        await J("fridgeAdd([{ name: 'blanc de poulet', qty: 3000, unit: 'g', cat: 'viande', zone: 'frigo' }])"); s0 = await J(stock); e0 = await J("day(todayKey()).entries.length")
        await cuis(2, 1); a = [await J(stock), await J("day(todayKey()).entries.length")]; await cuis(2, 1); b2 = [await J(stock), await J("day(todayKey()).entries.length")]
        check("5. repas de demain cuisiné aujourd'hui : compté une fois", s0 - a[0] == 180 and a[1] == e0 + 1 and b2 == a, str([s0, e0, a, b2])); check("5. … et reconnu comme noté", await J("smNoted(smPlan(), 2, 1)"))
        await va(pg, "fridge", "plan"); check("5. Ma semaine dit quel jour il a été noté", "✓ noté aujourd'hui" in await txt(pg))
        await J("ACT.mpEat({ dataset: { d: '1', m: '1' } })"); a = [await J(stock), await J("day(todayKey()).entries.length")]; await cuis(1, 1); b2 = [await J(stock), await J("day(todayKey()).entries.length")]; check("6. « Mangé ? » puis « C'est prêt » : frigo retiré une seule fois", a == b2, str([a, b2]))
        await cuis(1, 1, 3); c = [await J(stock), await J("(Store.get('batch').items.find(b => b.name === 'Poulet, riz, brocoli') || {}).left")]; check("6. trois portions cuisinées, une déjà notée : deux retirées et gardées", a[0] - c[0] == 360 and c[1] == 2, str([a, c]))
        await cuis(1, 1, 3); check("6. valider encore ne retire rien", await J(stock) == c[0]); await J("ACT.smUndo && 0")
        await cuis(3, 1, 2, 0); a = await J(stock); check("6. préparé sans manger : pas noté", c[0] - a == 360 and not await J("smNoted(smPlan(), 3, 1)"), str([c, a])); await J("ACT.mpEat({ dataset: { d: '3', m: '1' } })"); check("6. … puis « Mangé ? » prend dans les préparations", await J(stock) == a and await J("Store.get('batch').items.find(b => b.pm).left") == 1, str(await J("Store.get('batch').items.slice(0, 2)")))
        await pg.click(".htoast [data-act=smUndo]"); await pg.wait_for_timeout(100); check("6. Annuler rend la portion et la ligne, rien d'autre", await J("Store.get('batch').items.find(b => b.pm).left") == 2 and not await J("smNoted(smPlan(), 3, 1)") and await J(stock) == a)
        # 9 : achat coché, pas rangé
        pg = await neuf(js=f"({SEMAINE})()"); J = E(pg); await J("Store.set('fridge', { items: [{ id: 'x', name: 'sel', qty: 1, unit: 'g', zone: 'placard' }] })"); await J("['blanc de poulet', 'riz basmati', 'brocoli', 'saumon', 'patate douce', \"flocons d'avoine\", 'skyr nature'].forEach(n => setPrice(normN(n), n, 10, 'kg'))"); await J("ACT.smShop()"); m0 = await J("smMoney(smPlan())")
        await J("saveShop(d => { const s = d.items.find(i => i.name === 'blanc de poulet'); s.done = true; s.tor = true; s.got = s.qty; d.log.push({ id: s.id, t: Date.now(), cost: s.qty / 100, cur: czCur() }); })"); m1 = await J("smMoney(smPlan())")
        check("9. achat coché pas rangé : dépensé + à acheter ne bouge pas", m1["spent"] > 0 and abs((m0["cost"] + m0["spent"]) - (m1["cost"] + m1["spent"])) < 0.15, str([m0["cost"], m0["spent"], m1["cost"], m1["spent"]]))
        check("9. … et la liste ne le redemande pas", await J("(shopSync('plan', 'x', smWant(smPlan())), shopItems().filter(s => !s.done && s.name === 'blanc de poulet').length)") == 0)
        # 7, 8
        pg = await neuf(js=f"({SEMAINE})()"); await pg.evaluate(RECS); J = E(pg); await J("pnSave({ allergies: [], avoid: [] })")
        await J("""(() => { const P = clone(Store.get('mealplan')), T = smTargets(P.days[2].date), k = [.25, .4, .35]; P.days.forEach((d, i) => { const T = smTargets(d.date); d.meals.forEach((m, j) => { ['kcal', 'p', 'c', 'f'].forEach(x => m[x] = Math.round(T[x] * k[j] * (x === 'p' ? 1.02 : 1))); }); }); Store.set('mealplan', P); })()""")
        await fiche(pg, "rec", v="rLeger"); await pg.click("[data-act=fiWeek]"); await pg.wait_for_timeout(250); await pg.click("#sheet [data-act=fiWeekGo][data-d='2'][data-m='1']"); await pg.wait_for_timeout(200); t = await txt(pg, "#sheet") if await J("!!S.sheet") else ""
        check("7. recette trop légère : le vrai écart est dit avant", "g de protéines en moins" in t and "Ajouter quand même" in t and await J("smPlan().days[2].meals[1].name") == "Poulet, riz, brocoli", t[:300])
        if t: await pg.click("#sheet [data-act=fiVoirNon]"); await pg.wait_for_timeout(120); check("7. choisir un autre repas revient à la liste", await pg.locator("#sheet .smopt").count() > 3); await J("ACT.fiWeekGo({ dataset: { d: '2', m: '1' } })"); await pg.wait_for_timeout(100); await pg.click("#sheet [data-act=fiWeekGo]"); await pg.wait_for_timeout(150)
        check("7. … puis la personne peut l'ajouter", await J("smPlan().days[2].meals[1].name") == "Salade légère"); await pg.click(".htoast [data-act=smUndo]"); await pg.wait_for_timeout(100); check("7. Annuler remet le repas", await J("smPlan().days[2].meals[1].name") == "Poulet, riz, brocoli")
        v = await J("""(() => { const P = smPlan(), m = P.days[2].meals[1], r = { id: 'z', name: 'Z', portions: 1, per: { kcal: m.kcal / 1.5, p: m.p / 1.5, c: m.c / 1.5, f: m.f / 1.5 }, ings: [{ name: 'riz', g: 100 }] }, v = mtMettre(P, 2, 1, r, smCtx(P)); return [v.ok, v.por, v.meal.ingredients[0].g]; })()"""); check("7. sinon la portion s'ajuste", v == [True, 1.5, 150], str(v))
        q = await J("""(() => { const P = clone(smPlan()); P.days[2].meals[1].other = 1; const X = smCtx(P), s = mtJour(P.days[2], 2, X), T = X.targets(2), c = mtCheck(P, X).days[2]; return [s.p < T.p * .7, c.okP, s.kcal, P.days[2].meals[0].kcal + P.days[2].meals[2].kcal]; })()"""); check("8. repas retiré : plus compté dans la journée", q[0] and q[1] is False and abs(q[2] - q[3]) < 0.01, str(q))
        q = await J("""(() => { const P = clone(smPlan()); P.days[1].meals[1].other = 1; const a = mtJour(P.days[1], 1, smCtx(P)).p, d = clone(day(todayKey())); d.entries.push(makeEntry({ name: 'Kebab', per100: { kcal: 200, p: 12, c: 20, f: 8 } }, 300, 'Déjeuner')); saveDay(todayKey(), d); return Math.round(mtJour(P.days[1], 1, smCtx(P)).p - a); })()"""); check("8. … ce qui a été mangé à la place compte", q == 36, str(q))
        await J("(() => { const P = clone(Store.get('mealplan')); P.days[2].meals[1].other = 1; Store.set('mealplan', P); })()"); await J("ACT.smRepOpen({ dataset: { d: '2', m: '2' } })"); await pg.wait_for_timeout(300); t = await txt(pg, "#sheet"); no = await J("(S.smRep.l || []).length"); check("8. remplacer un autre repas ce jour-là : jamais « gardent tes objectifs » si c'est faux", ("il te manque" in t) or await J("(() => { const P = smPlan(), X = smCtx(P); return S.smRep.l.every(o => { const t = mtJour(mtReplace(P, 2, 2, o.meal).days[2], 2, X); return t.p >= X.targets(2).p - .05; }); })()"), t[:300] + str(no))
        # 11
        await J("closeSheet()"); await J("Store.set('notes', { items: [{ id: 'n1', t: Date.now(), text: '🍽️ Bol inconnu\\nIngrédients :\\n- 150 g de riz\\n- 2 œufs\\nÉtapes :\\n1. Cuire' }, { id: 'n2', t: Date.now(), text: '🍽️ Bol sans protéines écrites\\nMacros : 500 kcal\\nIngrédients :\\n- 150 g de riz' }] })")
        i = await J("czRecipes().filter(r => r.kind === 'idee').map(r => r.per)"); check("11. idée sans chiffres : inconnu, pas 0", i[0]["kcal"] is None and i[0]["p"] is None and i[1]["kcal"] == 500 and i[1]["p"] is None, str(i))
        await fiche(pg, "rec", v="n2:0"); t = await txt(pg); check("11. la fiche écrit « ? »", "protéines inconnues" in t and "? g de protéines" in t and " 0 g de prot" not in t, t[:700]); await pg.evaluate(CUIS, [2, 1]); await pg.wait_for_timeout(100)
        e = await J("day(todayKey()).entries.at(-1)"); bt = await J("Store.get('batch').items[0].per"); check("11. notée : protéines absentes, pas « 0 »", round(e["n"].get("kcal") or 0) == 500 and "p" not in e["n"] and "p" not in bt, str([e["n"], bt])); await J("S.day = todayKey()"); await va(pg, "today"); check("11. le journal affiche « P ? »", "P ?" in await txt(pg))
        c = await J("(P => [P.days[0].meals[0].kcal, P.days[0].meals[0].p])(mpClean({ days: [{ meals: [{ name: 'Ancien', kcal: 400 }] }] }))"); check("11. ancien plan incomplet : protéines inconnues", c == [400, None], str(c))
        await fiche(pg, "rec", v="n1:0"); await J("ACT.fiWeek()"); await pg.wait_for_timeout(200); await pg.click("#sheet [data-act=fiWeekGo] >> nth=0"); await pg.wait_for_timeout(150); t = await txt(pg, "#sheet") if await J("!!S.sheet") else ""; check("11. valeurs inconnues dans la semaine : dit avant", "inconnues" in t and "Ajouter quand même" in t, t[:300])
        # 12
        pg = await neuf(js=f"({SEMAINE})()"); J = E(pg); await J("(() => { const P = clone(Store.get('mealplan')); P.days[1].meals[1].ingredients = [{ name: 'galette du chef', g: 0, pc: 2 }, { name: 'riz basmati', g: 100 }]; Store.set('mealplan', P); })()"); c = await J("smMoney(smPlan())"); check("12. pièces de poids inconnu : prix inconnu, dit", "galette du chef" in c["unknown"], str(c["unknown"]))
        await J("setPrice('galette du chef', 'galette du chef', 1.5, 'pc')"); c2 = await J("smMoney(smPlan())"); check("12. prix à la pièce connu : compté", "galette du chef" not in c2["unknown"] and abs(c2["cost"] - c["cost"] - 3) < 0.01, str([c["cost"], c2["cost"]]))
        await J("fridgeAdd([{ name: 'galette du chef', qty: 5, unit: 'pc', zone: 'frigo', cat: 'autre' }])"); await J("ACT.mpEat({ dataset: { d: '1', m: '1' } })"); check("12. « Mangé ? » retire les pièces du frigo", await J("fridgeFind('galette du chef').qty") == 3)
        # 13
        pg = await neuf(js=f"({SEMAINE})()"); J = E(pg); await J("(() => { const P = clone(Store.get('mealplan')); P.days[2].meals[1].ingredients.push({ name: 'fenouil', g: 400 }); Store.set('mealplan', P); })()"); await fiche(pg, "plan", d="2", m="1"); await pg.click("[data-act=fiShop]"); await pg.wait_for_timeout(120); a = await J("shopItems().map(s => s.name)")
        await J("ACT.smRepOpen({ dataset: { d: '2', m: '1' } })"); await pg.wait_for_timeout(300); await pg.click("#sheet .smopt >> nth=1"); await pg.wait_for_timeout(200); b2 = await J("[shopItems().map(s => s.name), smPlan().days[2].meals[1].ingredients.map(i => i.name)]"); check("13. repas remplacé : ses anciens ingrédients quittent la liste", "fenouil" in a and "fenouil" not in b2[0], str([a, b2]))
        await pg.click(".htoast [data-act=smUndo]"); await pg.wait_for_timeout(120); check("13. Annuler les remet", "fenouil" in await J("shopItems().map(s => s.name)")); await J("ACT.smOther({ dataset: { d: '2', m: '1' } })"); await pg.wait_for_timeout(120); check("13. repas retiré : enlevés aussi", "fenouil" not in await J("shopItems().map(s => s.name)"))
        # 14
        await J("closeSheet()"); await J("""Store.set('fridge', { items: [{ id: 'a', name: 'blanc de poulet', qty: 20, unit: 'g', zone: 'frigo', cat: 'viande' }, { id: 'b', name: 'riz basmati', qty: 1000, unit: 'g', zone: 'placard', cat: 'feculent', lvl: 'plein' }, { id: 'c', name: 'œufs', qty: 1, unit: 'pc', gPerPc: 60, zone: 'frigo', cat: 'oeufs' }] })"""); await J("""Store.set('recipes', { items: [{ id: 'q', name: 'Grand poulet riz', portions: 1, ings: [{ name: 'blanc de poulet', g: 300, per100: { kcal: 110, p: 23, c: 0, f: 1 } }, { name: 'riz basmati', g: 100, per100: { kcal: 350, p: 7, c: 78, f: 1 } }] }, { id: 'q2', name: 'Petit poulet', portions: 1, ings: [{ name: 'blanc de poulet', g: 10, per100: { kcal: 110, p: 23, c: 0, f: 1 } }] }] })""")
        await fiche(pg, "rec", v="q"); t = await txt(pg); check("14. 20 g pour 300 g : « il manque 280 g de poulet »", "il manque : 280 g de poulet" in t and "Tu as tout" not in t, t[:400])
        await fiche(pg, "rec", v="q2"); t1 = await txt(pg); await pg.click("[data-act=fiPor][data-v='1']"); await pg.wait_for_timeout(80); await pg.click("[data-act=fiPor][data-v='1']"); await pg.wait_for_timeout(80); t2 = await txt(pg); check("14. les portions choisies comptent", "Tu as tout chez toi" in t1 and "il manque : 10 g" in t2, t2[:300]); check("14. en pièces aussi", (await J("czAvail([{ name: 'œufs', pc: 3 }]).miss[0]")).get("manque") == 2)
        # 15
        pg = await neuf(js=f"({SEMAINE})()"); J = E(pg); await J("(() => { const P = clone(Store.get('mealplan')); P.days[1].meals[2].name = 'Poulet, riz, brocoli'; Store.set('mealplan', P); const d = clone(day(todayKey())); d.entries = []; saveDay(todayKey(), d); smEat(smPlan(), 1, 1); const x = clone(day(todayKey())); x.entries.push(makeEntry({ name: 'Pomme', per100: { kcal: 50, p: 0, c: 12, f: 0 } }, 100, 'Collation')); saveDay(todayKey(), x); })()"); h = await J("homeNextMeal(todayKey(), dayTargets(todayKey()))"); check("15. même plat midi et soir : le dîner reste proposé", h and h["meal"] == "Dîner" and h["dish"] == "Poulet, riz, brocoli" and await J("!smNoted(smPlan(), 1, 2)") and True, str(h))
        await J("(() => { const d = clone(day(todayKey())); d.entries = [makeEntry({ name: 'Poulet, riz, brocoli', per100: { kcal: 100, p: 5, c: 10, f: 2 } }, 100, '')]; saveDay(todayKey(), d); })()"); check("15. une ligne sans repas ne vaut que pour un seul des deux", await J("[1, 2].map(i => smNoted(smPlan(), 1, i))") == [True, False])
        await J("pnSave({ allergies: ['poisson'] })"); await J("(() => { const P = clone(Store.get('mealplan')); P.days[1].meals[1].ingredients.push({ name: 'thon', g: 50 }); Store.set('mealplan', P); const d = clone(day(todayKey())); d.entries = []; saveDay(todayKey(), d); })()"); check("1. l'Accueil ne propose pas un plat du plan avec une allergie", await J("smPlat(todayKey(), 'Déjeuner')") is None)
      if "B" in PARTS:
        print("B. Budget et diète")
        pg = await neuf(); await va(pg, "fridge", "plan"); await pg.click(".smhead [data-act=smGo][data-v=diete]"); await pg.wait_for_timeout(200); t = await txt(pg)
        check("Créer ma diète : part du journal et du profil", "ton journal des 4 dernières semaines" in t and "Depuis ton profil" in t, t[:300])
        check("ce qui n'est jamais mangé est dit, avec le compte", "0 fois sur" in t or "jamais" not in t, t[:900])
        await pg.evaluate("pnSave({ allergies: ['arachide'], avoid: ['poisson'] })"); await pg.evaluate("S.dt = null; render()"); t0 = await pg.evaluate("performance.now()")
        await pg.click("[data-act=smBuild]"); await pg.wait_for_function("S.tab === 'fridge'", timeout=20000); print("   (semaine faite en", round((await pg.evaluate("performance.now()") - t0) / 1000, 1), "s)"); await pg.wait_for_timeout(200)
        P = await pg.evaluate("smPlan()"); check("semaine de 7 jours, datée d'aujourd'hui", len(P["days"]) == 7 and P["days"][0]["date"] == await pg.evaluate("todayKey()"))
        R = await pg.evaluate("""() => { const P = smPlan(); return P.days.map(d => { const T = dayTargets(d.date), t = d.meals.reduce((a, m) => ({ k: a.k + m.kcal, p: a.p + m.p }), { k: 0, p: 0 }); return [Math.round(t.k), T.kcal, Math.round(t.p), T.p, T.type]; }); }""")
        check("chaque jour : calories du jour (±5 %) et protéines", all(abs(k - K) <= K * .055 and p >= q - 1 for k, K, p, q, _ in R), str(R))
        check("objectifs du jour de séance ou de repos", len({r[1] for r in R}) >= 1 and len({r[4] for r in R}) >= 2, str(R))
        check("pas de poisson, pas d'arachide", await pg.evaluate("smPlan().days.every(d => d.meals.every(m => (m.ingredients || []).every(i => !smNo(i.name))))"))
        await pg.click(".htoast [data-act=smUndo]"); await pg.wait_for_timeout(150); check("annuler remet l'ancienne semaine", await pg.evaluate("smPlan().days.length") == 2)
        await pg.evaluate("ACT.smGo({ dataset: { v: 'diete' } }); ACT.smBuild()"); await pg.wait_for_function("S.tab === 'fridge'", timeout=20000)
        await pg.evaluate("""() => { const d = clone(priceDoc()); [["filet de poulet",9],["dinde",11],["boeuf haché",12],["saumon",24],["riz",2],["pâtes",1.4],["pommes de terre",1.5],["lentilles",2.4],["pois chiches",2.6],["flocons d'avoine",2.2],["skyr",4.4],["fromage blanc",3],["banane",1.9],["pomme",2.6],["haricots verts",3],["carottes",1.4],["courgettes",2.4],["brocoli",2.8],["tomates",2.6],["huile d'olive",9],["amandes",14],["patate douce",2.8],["épinards",3.2],["jambon",14],["pain complet",3.4]].forEach(([n, v]) => { if (!d.items[normN(n)]) d.items[normN(n)] = { name: n, price: v, per: "kg" }; }); d.week = null; Store.set("prices", d); Store.set("fridge", { items: [] }); }"""); await va(pg, "fridge", "plan")
        await pg.click("[data-act=smGo][data-v=budget]"); await pg.wait_for_timeout(300); av = await pg.evaluate("JSON.stringify(Store.get('mealplan'))"); B = await pg.evaluate("[S.bg.min, S.bg.max, S.bg.tot]")
        cible = round(B[2] * .8); await pg.evaluate("v => { const r = document.getElementById('bgR'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }", cible); await pg.wait_for_timeout(700); t = await txt(pg)
        n = await pg.evaluate("S.bg.res.changes.length"); check("des remplacements montrés, chacun avec son économie", n > 0 and "→" in t and "−" in t, t[:600])
        check("objectifs annoncés gardés", "protéines par jour gardés" in t or "Au plus bas" in t, t[:400]); check("rien ne change avant « Garder »", await pg.evaluate("JSON.stringify(Store.get('mealplan'))") == av)
        await pg.click(".smbtns [data-act=smBack]"); await pg.wait_for_timeout(120); check("« Annuler » ne change rien", await pg.evaluate("JSON.stringify(Store.get('mealplan'))") == av and await pg.evaluate("priceDoc().week") is None)
        await pg.click("[data-act=smGo][data-v=budget]"); await pg.wait_for_timeout(200); await pg.evaluate("v => { smBgSet(v); }", cible); await pg.wait_for_timeout(700); vise = await pg.evaluate("S.bg.res.cost.after"); await pg.click("[data-act=smBgKeep]"); await pg.wait_for_timeout(200)
        check("« Garder » : semaine et budget enregistrés", abs(await pg.evaluate("smMoney(smPlan()).cost") - vise) < 0.05 and await pg.evaluate("priceDoc().week") == cible, str([vise, cible]))
        R = await pg.evaluate("""() => smPlan().days.map(d => { const T = dayTargets(d.date), t = d.meals.reduce((a, m) => ({ k: a.k + m.kcal, p: a.p + m.p }), { k: 0, p: 0 }); return [Math.round(t.k), T.kcal, Math.round(t.p), T.p]; })"""); check("après le budget : objectifs toujours tenus", all(abs(k - K) <= K * .055 and p >= q - 1 for k, K, p, q in R), str(R))
        await pg.click("[data-act=smGo][data-v=budget]"); await pg.wait_for_timeout(200); await pg.evaluate("smBgSet(S.bg.min)"); await pg.wait_for_timeout(900); t = await txt(pg); check("budget impossible : dit honnêtement", "Au plus bas" in t or await pg.evaluate("S.bg.res.reached"), t[:300])
        await pg.evaluate("pnSave({ budget: { amount: 200, per: 'mois', cur: 'EUR' } })"); check("budget du profil → Cuisine (une seule valeur)", await pg.evaluate("[priceDoc().week, smWeekBudget()]") == [46, 46]); await pg.context.close()

      if "C" in PARTS:
        print("C. Un changement se propage")
        pg = await neuf(js=f"({SEMAINE})()"); await va(pg, "fridge", "plan"); await pg.click("[data-act=smShop]"); await pg.wait_for_timeout(150)
        await pg.evaluate("saveShop(d => { d.items.push({ id: 'moi', name: 'café', qty: 1, unit: 'pc', aisle: 'epicerie', done: false, src: 'main' }); })"); await va(pg, "fridge", "plan")
        q0 = await pg.evaluate("shopItems().map(s => s.name + ':' + s.qty).sort().join()")
        await pg.evaluate("ACT.smRepOpen({ dataset: { d: '2', m: '2' } })"); await pg.wait_for_timeout(200); await pg.click("#sheet .smopt >> nth=0"); await pg.wait_for_timeout(250); q1 = await pg.evaluate("shopItems().map(s => s.name + ':' + s.qty).sort().join()")
        check("repas remplacé → liste changée", q0 != q1, q1); check("bandeau vert court", await pg.locator(".smflash").count() == 1 and "Liste mise à jour" in await txt(pg, ".smflash"), "")
        check("ce que la personne a ajouté reste", "café:1" in q1); check("le bandeau s'affiche aussi dans Courses", await pg.evaluate("(S.kTab = 'courses', render(), document.querySelectorAll('.smflash, .fgok').length)") == 1)
        await pg.click(".htoast [data-act=smUndo]"); await pg.wait_for_timeout(150); check("annuler remet la liste", await pg.evaluate("shopItems().map(s => s.name + ':' + s.qty).sort().join()") == q0)
        await pg.evaluate("S.kTab = 'plan'; render()"); g0 = await pg.evaluate("(shopItems().find(s => s.name === 'patate douce') || {}).qty || 0"); await pg.evaluate("ACT.smOther({ dataset: { d: '2', m: '2' } })"); await pg.wait_for_timeout(200)
        check("manger autre chose → moins d'achats", await pg.evaluate("(shopItems().find(s => s.name === 'patate douce') || {}).qty || 0") == g0 - 250, str(g0)); check("le repas retiré se remet", "Remettre" in await pg.evaluate("document.querySelector('#app').innerHTML"))
        n = await pg.evaluate("""async () => { let n = 0; const r = render; render = function () { n++; return r.apply(this, arguments); }; fridgeAdd([{ name: 'patate douce', qty: 400, unit: 'g', zone: 'frigo' }]); await new Promise(z => setTimeout(z, 1800)); render = r; return n; }"""); check("frigo changé : pas de boucle d'affichage", n <= 5, str(n))
        if await pg.evaluate("typeof shopHave === 'function'"): # avec la nouvelle liste de courses (branche du frigo)
          q = await pg.evaluate("""() => { const t = todayKey(), P = clone(Store.get('mealplan')); P.days.forEach(d => d.meals.forEach(m => { delete m.other; })); P.shop = 1; Store.set('mealplan', P);
            Store.set('shoplist', { items: [{ id: 'z', name: 'patate douce', qty: 500, got: 500, unit: 'g', aisle: 'fl', done: true, rg: t, src: 'plan' }], log: [] }); Store.set('fridge', { items: fridgeItems().filter(i => !/patate/.test(i.name)).concat([{ id: 'p', name: 'patate douce', qty: 500, unit: 'g', zone: 'frigo' }]) });
            const besoin = () => (smIngs(smPlan()).find(i => i.name === 'patate douce') || { g: 0 }).g, liste = () => { smSync(smPlan()); const s = shopItems().find(s => !s.done && s.name === 'patate douce'); return s ? s.qty : 0; }; const a = [besoin() - 500, liste()]; smEat(smPlan(), 1, 2); return [a, [besoin() - 250, liste()]]; }""")
          check("achats comptés juste, avant et après avoir mangé", q[0][0] == q[0][1] and q[1][0] == q[1][1], str(q))
          r = await pg.evaluate("""() => { const t = todayKey(); Store.set('fridge', { items: [{ id: 'q', name: 'blanc de poulet', qty: 600, unit: 'g', zone: 'frigo' }] }); const l = fgLog({ act: 'mange', name: 'blanc de poulet', g: 180, from: 'frigo' }); fgNoteFood({ name: 'blanc de poulet', per100: { kcal: 110, p: 23, c: 0, f: 1.5 } }, 180, 'Déjeuner', l && l.id || fgLogItems()[0].id); const n = day(t).entries.length; ACT.mpEat({ dataset: { d: '1', m: '1' } }); const q = !!S.fgDupQ; if (q) ACT.fgSame(); return [q, day(t).entries.length - n, fridgeFind('blanc de poulet').qty, day(t).entries.some(e => e.name === 'blanc de poulet')]; }""")
          check("mangé depuis le frigo puis dans la semaine : question posée, compté une fois", r == [True, 0, 600, False], str(r))
        await pg.evaluate("Store.set('shoplist', { items: [], log: [] }); Store.set('mealplan', (P => (delete P.shop, P))(clone(Store.get('mealplan'))))"); await pg.evaluate("ACT.smRepOpen({ dataset: { d: '3', m: '1' } })"); await pg.wait_for_timeout(200); await pg.click("#sheet .smopt >> nth=0"); await pg.wait_for_timeout(200)
        check("sans liste faite : rien n'est ajouté tout seul", await pg.evaluate("shopItems().length") == 0); await pg.context.close()

      if "D" in PARTS:
        print("D. La fiche recette")
        pg = await neuf(js=f"({SEMAINE})()"); await va(pg, "recettes"); await pg.click(".rcrow[data-v=rDemo2]"); await pg.wait_for_timeout(200); t = await txt(pg)
        check("fiche : nom, prix, frigo, journée", all(x in t for x in ["Bolognaise maison", "la portion", "chez toi", "ta journée"]), t[:500]); check("trois actions", all(x in t for x in ["+ courses", "+ ma semaine", "Cuisiner maintenant"]))
        check("ce qui manque est nommé", "il manque : " in t and "d'oignon" in t, t[:500])
        await pg.click("[data-act=fiShop]"); await pg.wait_for_timeout(150); check("+ courses : le manquant seulement", [x[0] for x in await pg.evaluate("shopItems().map(s => [s.name, s.qty])")] == ["oignon"], str(await pg.evaluate("shopItems()")))
        await pg.click("[data-act=fiWeek]"); await pg.wait_for_timeout(150); await pg.click("#sheet [data-act=fiWeekGo][data-d='2'][data-m='1']"); await pg.wait_for_timeout(150); check("+ ma semaine : au jour choisi", await pg.evaluate("smPlan().days[2].meals[1].name") == "Bolognaise maison")
        f0 = await pg.evaluate("[(fridgeFind('bœuf haché 5%') || {}).qty || 0, batchItems().length, day(todayKey()).entries.length]"); await pg.click("[data-act=fiCookGo]"); await pg.wait_for_timeout(150); await pg.click("#sheet [data-act=fiDone]"); await pg.wait_for_timeout(200)
        f1 = await pg.evaluate("[(fridgeFind('bœuf haché 5%') || {}).qty || 0, batchItems().length, day(todayKey()).entries.length, batchItems()[0].left]"); check("cuisiner : frigo retiré une fois, 1 portion notée, 3 gardées", f0[0] - f1[0] == 500 and f1[1] == f0[1] + 1 and f1[2] == f0[2] + 1 and f1[3] == 3, str([f0, f1]))
        fr = await pg.evaluate("JSON.stringify(fridgeItems())"); await pg.evaluate("ACT.czBatchEat({ dataset: { v: batchItems()[0].id } })"); check("manger une portion gardée ne retire plus rien du frigo", await pg.evaluate("JSON.stringify(fridgeItems())") == fr)
        await pg.click("[data-act=fiBack]"); await pg.wait_for_timeout(120); check("retour à Recettes", await pg.evaluate("S.tab") == "recettes")
        await va(pg, "fridge", "plan"); await pg.click(".smday [data-act=fiOpen][data-d='1'][data-m='1']"); await pg.wait_for_timeout(150); t = await txt(pg); check("la même fiche depuis Ma semaine", "Poulet, riz, brocoli" in t and "Remplacer" in t and "‹ Ma semaine" in t, t[:300])
        await pg.click("[data-act=fiCookGo]"); await pg.wait_for_timeout(120); await pg.click("#sheet [data-act=fiDone]"); await pg.wait_for_timeout(150); await pg.click("[data-act=fiBack]"); await pg.wait_for_timeout(120)
        check("cuisiné et mangé : noté dans la semaine", await pg.evaluate("smNoted(smPlan(), 1, 1)") and await pg.locator(".smday [data-act=mpEat][data-d='1'][data-m='1']").count() == 0)
        await pg.evaluate("S.tab = 'today'; S.day = todayKey(); render()"); await pg.evaluate("ACT.editEntry({ dataset: { v: day(todayKey()).entries.at(-1).id } })"); await pg.wait_for_timeout(200); await pg.click("#sheet [data-act=fiOpen]"); await pg.wait_for_timeout(150); t = await txt(pg); check("la même fiche depuis le journal", "Poulet, riz, brocoli" in t and "‹ Journal" in t and "déjà compté" in t, t[:300])
        await pg.evaluate("Store.set('notes', { items: [{ id: 'n1', t: Date.now(), text: '🍽️ Omelette <b>verte</b> | jolie\\nTemps : 15 min\\nIngrédients :\\n- 3 œufs\\n- 100 g d\\'épinards\\nÉtapes :\\n1. Bats les œufs.\\n2. Fais cuire 4 min.\\nMacros : 320 kcal · P 24 g · G 4 g · L 22 g' }] })"); await pg.evaluate("ACT.fiOpen({ dataset: { src: 'rec', v: 'n1:0' } })"); await pg.wait_for_timeout(120); t = await txt(pg)
        check("idée gardée : étapes et temps lus, texte protégé", "Bats les œufs." in t and "15 min" in t and "Macros" not in t.split("Étapes")[1] and await pg.locator("#app h1 b").count() == 0, t); await pg.context.close()

      if "E" in PARTS:
        print("E. Explorer et anciens liens")
        pg = await neuf(); await va(pg, "explore"); t = await txt(pg); low = t.lower()
        check("trois rangées : diètes, recettes, programmes", 0 < low.find("diètes") < low.find("recettes", low.find("diètes")) < low.find("programmes", low.find("diètes")), t[:500]); check("Faite pour moi, Avec mon frigo, favoris", all(x in t for x in ["Faite pour moi", "Avec mon frigo", "Mes favoris et mes recettes"]), t[:600])
        await pg.click("#xres [data-act=smGo][data-v=diete]"); await pg.wait_for_timeout(150); check("Faite pour moi → Créer ma diète", "Créer ma diète" in await txt(pg) and "‹ Explorer" in await txt(pg)); await pg.click("[data-act=smBack]"); await pg.wait_for_timeout(100); check("retour à Explorer", await pg.evaluate("S.tab") == "explore")
        await pg.click("#xres [data-act=kTab][data-v=recettes]"); await pg.wait_for_timeout(150); check("Avec mon frigo → Recettes", await pg.evaluate("S.tab") == "recettes" and "Nouvelles idées" in await txt(pg)); await va(pg, "explore")
        await pg.fill("#xq", "bolo"); await pg.wait_for_timeout(150); await pg.locator("#xres [data-act=fiOpen]").first.click(); await pg.wait_for_timeout(200); check("une recherche → la fiche", "Bolognaise maison" in await txt(pg)); await pg.evaluate("S.xq = ''")
        check("programmes toujours là", await pg.evaluate("exploreItems().find(r => r[0] === 'Programmes')[1].length") >= 1)
        for v, tab, k in [("recettes", "recettes", None), ("idees", "recettes", None), ("plan", "fridge", "plan"), ("besoins", "today", None), ("batch", "fridge", "plan"), ("budget", "fridge", "courses"), ("frigo", "fridge", "frigo")]:
          for how in [f"ACT.czSub({{ dataset: {{ v: '{v}' }} }})", f"ACT.kTab({{ dataset: {{ v: '{v}' }} }})", f"S.tab = 'fridge'; S.kTab = '{v}'; render()", f"ACT.tab({{ dataset: {{ v: 'fridge', sub: '{v}' }} }})"]:
            await pg.evaluate("S.tab = 'home'; S.kTab = 'frigo'; render()"); await pg.evaluate(how); r = await pg.evaluate("[S.tab, czTab()]")
            if r[0] != tab or (k and r[1] != k): check(f"ancien lien {v} ({how[:14]})", False, str(r))
        check("anciens liens : au bon endroit", True); await pg.evaluate("ACT.czSub({ dataset: { v: 'idees' } })"); check("Nouvelles idées ouvertes", await pg.locator("[data-act=ideaGo]").count() > 0)
        await va(pg, "home"); r = await pg.locator("[data-sub=recettes][data-urgent]").count()
        if r: await pg.click("[data-sub=recettes][data-urgent]"); await pg.wait_for_timeout(150); check("Accueil « à finir vite » → recettes qui les utilisent d'abord", await pg.evaluate("S.tab") == "recettes" and "à finir vite" in await txt(pg, ".rcrow >> nth=0"))
        await pg.context.close()

      if "F" in PARTS:
        print("F. Sans frigo, ou nutrition seule")
        pg = await neuf(seed=False, js="Store.set('profile', { sex: 'f', age: 30, height: 168, weight: 62, activity: 1.4, goal: 'recomp' })"); await va(pg, "fridge", "plan"); t = await txt(pg); check("compte vide : une invitation, pas d'erreur", "Créer ma semaine" in t, t[:200])
        await pg.click(".smvide [data-act=smGo]"); await pg.wait_for_timeout(150); t = await txt(pg); check("journal vide : dit franchement", "presque vide" in t and "jamais" not in t, t[:300]); await pg.click("[data-act=smBuild]"); await pg.wait_for_function("S.tab === 'fridge'", timeout=20000); await pg.wait_for_timeout(150); t = await txt(pg)
        check("sans prix : bouton sans faux montant", "Faire ma liste de courses" in t and "≈ 0" not in t, t[-400:]); await pg.click(".smday [data-act=fiOpen] >> nth=0"); await pg.wait_for_timeout(120); t = await txt(pg); check("sans frigo : la fiche n'en parle pas", "frigo" not in t.lower(), t[:400]); await pg.click("[data-act=fiBack]")
        await pg.click(".smday [data-act=mpEat] >> nth=0"); await pg.wait_for_timeout(120); check("noter marche sans frigo", await pg.evaluate("day(todayKey()).entries.length") == 1 and "retiré" not in await txt(pg, ".toast"))
        await pg.click("[data-act=smGo][data-v=budget]"); await pg.wait_for_timeout(150); t = await txt(pg); check("budget sans prix : explique quoi faire (ou prix moyens du pays)", ("Ajouter mes prix" in t or await pg.evaluate("typeof ppPrice === 'function'")) and "0,00" not in t, t[:300]); await va(pg, "recettes"); check("Recettes sans recette ni frigo", "Pas encore de recette" in await txt(pg))
        await pg.context.close(); pg = await neuf(); await pg.evaluate("Store.set('profile', Object.assign(clone(Store.get('profile')), { app: 'nutri', appMode: 'nutri', mode: 'nutri' }))"); m = await pg.evaluate("appMode()")
        if m != "nutri": await pg.evaluate("appMode = () => 'nutri'")
        await pg.evaluate("ACT.smGo({ dataset: { v: 'diete' } })"); await pg.wait_for_timeout(150); t = await txt(pg); check("nutrition seule : aucun mot de sport", "séance" not in t.lower() and "sport" not in t.lower(), t[:900]); await pg.click("[data-act=smBuild]"); await pg.wait_for_function("S.tab === 'fridge'", timeout=20000); await pg.wait_for_timeout(150)
        t = await txt(pg); K = await pg.evaluate("[...new Set(smPlan().days.map(d => smTargets(d.date).kcal))].length"); check("nutrition seule : mêmes objectifs chaque jour, pas de « jour de séance »", K == 1 and "jour de séance" not in t and "— repos" not in t, t[:300]); await pg.context.close()

      if "G" in PARTS:
        print("G. Captures (dev/shots/semaine)"); os.makedirs(SHOTS, exist_ok=True)
        pg = await neuf(); prix = "() => { const d = clone(priceDoc()); [['filet de poulet',9],['dinde',11],['boeuf haché',12],['saumon',24],['riz',2],['pâtes',1.4],['pommes de terre',1.5],['lentilles',2.4],['flocons d\\'avoine',2.2],['skyr',4.4],['fromage blanc',3],['banane',1.9],['pomme',2.6],['haricots verts',3],['carottes',1.4],['courgettes',2.4],['brocoli',2.8],['tomates',2.6],['huile d\\'olive',9],['amandes',14],['patate douce',2.8],['épinards',3.2],['jambon',14],['pain complet',3.4],['thon',12],['cabillaud',16],['champignons',6],['poivrons',4],['orange',2.4],['lait',1.1]].forEach(([n, v]) => { d.items[normN(n)] = { name: n, price: v, per: 'kg' }; }); d.week = 60; Store.set('prices', d); }"
        await pg.evaluate(prix); await pg.evaluate("ACT.smGo({ dataset: { v: 'diete' } })"); await pg.wait_for_timeout(200)
        async def cap(n, full=False):
          for c in ["clair", "sombre"]:
            await pg.evaluate("c => { document.documentElement.classList.toggle('dark', c === 'sombre'); document.querySelectorAll('.toast').forEach(t => t.remove()); if (typeof dsAfter === 'function') dsAfter(); }", c); await pg.wait_for_timeout(350)
            await pg.screenshot(path=os.path.join(SHOTS, f"{n}-{c}.png"), full_page=full)
            try: # captures légères (128 couleurs) si Pillow est là
              from PIL import Image; f = os.path.join(SHOTS, f"{n}-{c}.png"); Image.open(f).convert("RGB").quantize(128).save(f, optimize=True)
            except ImportError: pass
          await pg.evaluate("document.documentElement.classList.remove('dark')")
          w = await pg.evaluate("[document.documentElement.scrollWidth, [...document.querySelectorAll('#app button, #sheet button')].filter(b => { const r = b.getBoundingClientRect(); return r.width && r.height && r.height < 43.5 && !b.closest('nav') && /^(sm|fi|rc)/.test(b.dataset.act || ''); }).map(b => b.dataset.act + ':' + Math.round(b.getBoundingClientRect().height)), [...document.querySelectorAll('#app *')].filter(e => e.childElementCount === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12 && !e.closest('.banner')).length]")
          check(f"{n} : pas de débordement, cibles ≥ 44 px, texte ≥ 12 px", w[0] <= 390 and not w[1] and (not w[2] or n[:2] in ('5-', '10')), str(w))
        await cap("1-creer-ma-diete"); await pg.evaluate("ACT.smBuild()"); await pg.wait_for_function("S.tab === 'fridge'", timeout=20000); await pg.evaluate("ACT.mpEat({ dataset: { d: '0', m: '0' } })"); await pg.wait_for_timeout(200); await cap("2-ma-semaine"); await cap("2b-ma-semaine-entiere", True)
        await pg.evaluate("ACT.smRepOpen({ dataset: { d: '1', m: '1' } })"); await pg.wait_for_timeout(400); await cap("3-remplacer"); await pg.evaluate("closeSheet()")
        await pg.evaluate("ACT.smGo({ dataset: { v: 'budget' } })"); await pg.wait_for_timeout(300); await pg.evaluate("smBgSet(Math.round(S.bg.tot * .8))"); await pg.evaluate("document.getElementById('bgR').value = S.bg.v"); await pg.wait_for_timeout(900); await cap("4-budget"); await pg.evaluate("ACT.smBack()")
        await pg.evaluate("ACT.smShop()"); await pg.evaluate("ACT.kTab({ dataset: { v: 'plan' } })"); await pg.evaluate("ACT.smRepOpen({ dataset: { d: '2', m: '1' } })"); await pg.wait_for_timeout(300); await pg.click("#sheet .smopt >> nth=1"); await pg.evaluate("ACT.kTab({ dataset: { v: 'courses' } })"); await pg.wait_for_timeout(200); await pg.evaluate("S.smFlash && (S.smFlash.t += 60000); clearTimeout(smFlashSet.t); render()"); await cap("5-courses-bandeau")
        await pg.evaluate("ACT.kTab({ dataset: { v: 'recettes' } })"); await pg.wait_for_timeout(200); await cap("6-recettes"); await pg.click(".rcrow[data-v=rDemo2]"); await pg.wait_for_timeout(200); await cap("7-fiche"); await pg.evaluate("ACT.fiCookGo()"); await pg.wait_for_timeout(400); await cap("8-cuisiner"); await pg.evaluate("closeSheet(); S.xq = ''"); await va(pg, "explore"); await cap("9-explorer"); await va(pg, "fridge", "frigo"); await cap("10-frigo-onglets"); await pg.context.close()
      if errs: print("ERREURS DE PAGE", errs[:5])
      check("aucune erreur de page", not errs, str(errs[:3])); await b.close()
  finally:
    srv.terminate()
  print(f"{len(ok)}/{len(ok) + len(bad)}", "RATÉS :" if bad else "", bad if bad else "")
  sys.exit(1 if bad else 0)
asyncio.run(main())
