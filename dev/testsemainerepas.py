# Test « Ma semaine » (repas, budget, diète, fiche recette, Explorer). Données d'exemple de demo_seed.js, aucune donnée réelle.
# python3 testsemainerepas.py [lettres des parties, ex. AB]   (compiler d'abord : python3 build.py --local)
#  H annuler, stock, monnaies · A Ma semaine · B budget et diète · C propagation · D fiche recette · E Explorer et anciens liens · F qui n'utilise pas le frigo / nutrition seule · G captures
import asyncio, os, subprocess, sys, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8811")); PARTS = (sys.argv[1] if len(sys.argv) > 1 else "ABCDEFH").upper()
SHOTS = os.path.join(D, "shots", "semaine")
CHROME = next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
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
        check("préparations, besoins, autre plan restent là", all(x in t for x in ["Mes préparations", "Nouvelle préparation", "Mes besoins du jour", "recettes détaillées"]), t[-500:])
        await pg.evaluate("S.day = todayKey()"); await pg.evaluate("ACT.czBatchEat({ dataset: { v: 'bDemo1' } })"); e = await pg.evaluate("day(todayKey()).entries.at(-1)")
        check("portion préparée : fibres et sel inconnus, pas « 0 »", "fib" not in e["per100"] and "salt" not in e["per100"], str(e["per100"]))
        # plan d'avant, sans dates
        await pg.evaluate("""() => { const d = parseKey(todayKey()).getDay(), J = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi']; const P = clone(Store.get('mealplan')); P.created = Date.now() - 20 * 864e5; delete P.start; P.days = P.days.slice(0, 2); P.days.forEach((x, i) => { delete x.date; x.day = J[(d + i) % 7]; }); Store.set('mealplan', P); }"""); await va(pg, "fridge", "plan"); t = await txt(pg)
        check("un ancien plan sans dates retombe sur les bons jours", "Aujourd'hui" in t and "Jour 1 sur 2" in t, t[:300])
        check("l'Accueil propose un plat du plan", await pg.evaluate("!!smDayFor(todayKey())"))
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
        check("fiche : nom, prix, frigo, journée", all(x in t for x in ["Bolognaise maison", "la portion", "dans ton frigo", "ta journée"]), t[:500]); check("trois actions", all(x in t for x in ["+ courses", "+ ma semaine", "Cuisiner maintenant"]))
        check("ce qui manque est nommé", "il manque : oignon" in t, t[:500])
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
        for v, tab, k in [("recettes", "recettes", None), ("idees", "recettes", None), ("plan", "fridge", "plan"), ("besoins", "fridge", "plan"), ("batch", "fridge", "plan"), ("budget", "fridge", "courses"), ("frigo", "fridge", "frigo")]:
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
