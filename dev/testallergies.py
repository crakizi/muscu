# Alertes allergie (27/12) : aucun poisson, fruit de mer, laitage, œuf ou pain de nos bases ne doit passer pour sûr.
# Lancer depuis dev/ après build.py --local : python3 testallergies.py [autre dossier dev/ à contrôler, ex. la version en ligne]
import asyncio, mimetypes, os, sys
from urllib.parse import urlparse, unquote
from playwright.async_api import async_playwright
D = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
CHROME = next((c for c in [os.environ.get("CHROME") or "", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"] if c and os.path.exists(c)), None)
RES = {"ok": 0, "bad": 0}
def ck(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + ("" if cond else f"  ({info})")); RES["ok" if cond else "bad"] += 1
async def serve(route):
  u = urlparse(route.request.url); p = os.path.normpath(os.path.join(D, unquote(u.path).lstrip("/")))
  if u.netloc != "muscu.test" or not p.startswith(D) or not os.path.isfile(p): return await route.fulfill(status=404, body="")
  await route.fulfill(status=200, body=open(p, "rb").read(), content_type=(mimetypes.guess_type(p)[0] or "application/octet-stream") + ("; charset=utf-8" if p.endswith((".html", ".json", ".js")) else ""))
OUI = [("Églefin", "Poisson"), ("Carpe", "Poisson"), ("Morue", "Poisson"), ("Saumon", "Poisson"), ("Calmar", "Mollusques"), ("Crevettes", "Crustacés"), ("Crème chantilly", "Lait"), ("Babeurre", "Lait"), ("Reblochon", "Lait"), ("Quiche lorraine", "Œufs"), ("Naan", "Gluten")]
NON = ["Poulet", "Brochette de poulet", "Brochettes de bœuf", "Riz basmati", "Banane", "Caviar d'aubergine", "Groseille à maquereau"]
FAM = """() => { const F = { poisson: ['Poisson', 'Crustacés', 'Mollusques'], fromage: ['Lait'], laitier: ['Lait'], oeuf: ['Œufs'], pain: ['Gluten'] }, r = {};
  AL.foods.filter(f => F[f.fam] && !/soja|coco|amande|avoine|riz|végétal|vegan|sans gluten|tortilla|grenouille/i.test(f.name) && !((pnFlags(f) || { al: [] }).al.some(a => F[f.fam].includes(a)))).forEach(f => (r[f.fam] = r[f.fam] || []).push(f.name)); return r; }"""
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]); cx = await b.new_context(viewport={"width": 390, "height": 844}, service_workers="block", locale="fr-FR"); await cx.route("**/*", serve)
    pg = await cx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200])); await pg.goto("http://muscu.test/index.local.html"); await pg.wait_for_function("typeof render==='function'"); J = pg.evaluate
    await J("Store.set('profile', Object.assign({}, Store.get('profile', {}), { allergies: PN().allergens.map(a => a.id) }))")
    for base in ("sans base", "FR", "US"):
      if base != "sans base": await J("async c => { alSet(c); await alLoad(); }", base); ck(f"base {base} chargée", await J("AL.state === 'ok' && AL.n > 1000"))
      for n, al in OUI:
        r = await J("n => pnJuge({ name: n })", n); ck(f"{base} : « {n} » → {al}", r["etat"] == "interdit" and al in r["al"], r)
      for n in NON:
        r = await J("n => pnJuge({ name: n }).al", n); ck(f"{base} : rien pour « {n} »", not r, r)
      if base == "sans base": continue
      r = await J(FAM); ck(f"base {base} : poissons, laitages, œufs et pains alertent tous", not r, {k: (len(v), v[:4]) for k, v in r.items()})
      r = await J("AL.foods.filter(f => /^(fruit|legume)$/.test(f.fam) && (pnFlags(f) || { al: [] }).al.includes('Poisson')).map(f => f.name)"); ck(f"base {base} : aucun fruit ni légume pris pour un poisson", not r, r[:8])
    r = await J("""() => ["Tourteau", "Crabe ou tourteau"].filter(n => pnJuge({ name: n }).al.includes("Gluten"))"""); ck("un tourteau n'est pas une tourte (pas de gluten)", not r, r)
    r = await J("""() => [["Brochet", "Poisson"], ["Brochets grillés", "Poisson"], ["Tourte au poulet", "Gluten"], ["Brochette de saumon", "Poisson"]].filter(([n, a]) => !pnJuge({ name: n }).al.includes(a))"""); ck("brochet, tourte et brochette de saumon alertent toujours", not r, r)
    # la sauce de poisson américaine s'appelait seulement « Sauce » (28/12) : l'ancien nom, noté au journal, alerte aussi
    r = await J("""() => { const f = AL.byId.get("usda:174531"); return [f && f.name, ...["Sauce de poisson (nuoc-mâm)", "Sauce pour nems à base de nuoc-mam dilué", "Nuoc-mâm"].map(n => pnJuge({ name: n }).al.includes("Poisson")), pnJuge(AL.byName.get("Sauce")).al.includes("Poisson")]; }"""); ck("la sauce de poisson alerte, ancien nom compris", r == ["Sauce de poisson (nuoc-mâm)", True, True, True, True], r)
    # plats dont l'allergène n'est pas dans le nom (28/12)
    r = await J("""() => { const L = [["Pâte phyllo ou pâte filo, crue", "Gluten"], ["Feuille de brick ou khatfa, préemballée", "Gluten"], ["Brick à la pomme de terre", "Gluten"], ["Samoussa aux légumes", "Gluten"], ["Bagel", "Gluten"], ["Crackers, complets", "Gluten"], ["Böhmische Knödel (quenelles bohémiennes), crues", "Gluten"], ["Böhmische Knödel (quenelles bohémiennes), crues", "Lait"], ["Böhmische Knödel (quenelles bohémiennes), crues", "Œufs"], ["Knödel de Bohême (tranches de pâte levée pochée)", "Gluten"], ["Pignon de pin", "Fruits à coque"], ["Pesto verde", "Lait"], ["Pesto verde", "Fruits à coque"], ["Tzatziki", "Lait"], ["Aïoli", "Œufs"], ["Sauce Worcestershire", "Poisson"], ["Bâtonnets de surimi", "Crustacés"], ["Mélange de fruits de mer, cru", "Mollusques"], ["Paëlla (poulet fruit de mer)", "Crustacés"], ["Sushi ou maki aux produits de la mer", "Poisson"], ["Sushi ou maki aux produits de la mer", "Mollusques"], ["Fruits à coque, mélange", "Fruits à coque"], ["Fruits à coques et cacahuète, salé", "Fruits à coque"], ["Muesli aux fruits, avec ou sans fruits à coque", "Fruits à coque"], ["Muesli sans fruits à coque, aux amandes", "Fruits à coque"], ["Porto", "Sulfites"], ["Salade grecque", "Lait"]]; return L.filter(([n, a]) => !pnJuge({ name: n }).al.includes(a)); }"""); ck("plats dont l'allergène n'est pas dans le nom : tous alertent", not r, r)
    r = await J("""() => [["Muesli croustillant (pépites), sans fruits à coque, non enrichi", "Fruits à coque"], ["Lait en brick", "Gluten"], ["Margarine de pâtisserie", "Gluten"], ["Champignon portobello", "Sulfites"], ["Champignon, pleurote, crue", "Mollusques"], ["Galette de riz", "Lait"]].filter(([n, a]) => pnJuge({ name: n }).al.includes(a))"""); ck("« sans fruits à coque », lait en brick, portobello : pas de fausse alerte", not r, r)
    # mots qui en contiennent un autre : « laitue » n'est pas du lait (27/12)
    r = await J("""() => [["Laitue, crue", "Lait"], ["Laitance de hareng", "Lait"], ["Haricot beurre", "Lait"], ["Haricots beurre", "Lait"], ["Sucre glace", "Lait"], ["Pétales de maïs glacés au sucre", "Lait"], ["Céréales de petit-déjeuner, riz soufflé glacé au sucre", "Lait"], ["Corn flakes, sucrés, glacés au sucre et aux cacahuètes", "Lait"], ["Marrons glacés", "Lait"], ["Paneer", "Gluten"], ["Courge spaghetti", "Gluten"], ["Fruit à pain", "Gluten"], ["Farine de manioc", "Gluten"], ["Courge d'été, saint-Jacques, crue", "Mollusques"]].filter(([n, a]) => pnJuge({ name: n }).al.includes(a))"""); ck("fausses alertes : laitue, haricot beurre, sucre glace, courge spaghetti…", not r, r)
    r = await J("""() => [["Laitue, sauce à la crème", "Lait"], ["Laitance de hareng", "Poisson"], ["Haricots beurre au beurre", "Lait"], ["Glace vanille", "Lait"], ["Paneer", "Lait"], ["Paneer pané", "Gluten"], ["Courge spaghetti et pain", "Gluten"], ["Farine de blé", "Gluten"], ["Pain au sucre glace", "Gluten"], ["Noix de Saint-Jacques", "Mollusques"], ["Chocolat au lait et sucre glace", "Lait"], ["Glace au sucre de canne", "Lait"], ["Glaces au sucre de coco", "Lait"], ["Donut glacé au sucre", "Lait"], ["Riz soufflé glacé au sucre et au lait", "Lait"], ["Glace marron glacé", "Lait"], ["Haricots beurre, beurre et ail", "Lait"], ["Farine de manioc et blé", "Gluten"]].filter(([n, a]) => !pnJuge({ name: n }).al.includes(a))"""); ck("  … et les vraies alertes restent", not r, r)
    # crème de sésame : seule, pas de lait ; dans un plat, le lait reste ; l'étiquette d'un produit scanné compte toujours (décision de Vuthy, 28/12)
    r = await J("""() => [["Crème de sésame", 0], ["crème de sesame", 0], ["Tarte à la crème de sésame", 1], ["Crème caramel au sésame noir", 1], ["Pâtes à la crème de sésame", 1], ["Crème de sésame et chantilly", 1], ["Crème dessert au sésame", 1]].filter(([n, lait]) => { const a = pnFlags({ name: n }).al; return a.includes("Lait") !== !!lait || !a.includes("Sésame"); })"""); ck("crème de sésame : sans lait seule, avec lait dans un plat", not r, r)
    r = await J("pnFlags({ name: 'Crème de sésame', allergens: ['en:milk'] }).al"); ck("crème de sésame dont l'étiquette annonce du lait : alerte", "Lait" in r and "Sésame" in r, r)
    r = await J("pnJuge({ name: 'Bol de légumes', ings: [{ name: 'Crème de sésame' }] }).al"); ck("recette avec de la crème de sésame en ingrédient : sésame, pas lait", "Sésame" in r and "Lait" not in r, r)
    r = await J("() => { const old = Store.get('profile', {}); Store.set('profile', { avoid: ['laitiers'] }); const r = ['Crème de sésame', 'Tarte à la crème de sésame'].map(n => !!(pnFlags({ name: n }) || {}).av); Store.set('profile', old); return r; }"); ck("« je ne mange pas de produits laitiers » : même règle", r == [False, True], r)
    r = await J("""() => ["Crème de sésame 牛奶", "Crème de sésame 🥛", "Crème de sésame, lait", "Crème de sésame (молоко)"].filter(n => !pnFlags({ name: n }).al.includes("Lait")).concat(["牛奶", "Молоко", "🥛"].filter(b => !pnFlags({ name: "Crème de sésame", brand: b }).al.includes("Lait")))"""); ck("crème de sésame avec une autre écriture ou un emoji, dans le nom ou la marque : le lait reste", not r, r)
    # le vrai chemin (28/12) : scanner, noter au journal, rechercher à nouveau ; un aliment récent n'a plus son étiquette
    # la version locale n'a pas la base de produits en ligne : deux produits au même format (offToFood, platform_pwa.js)
    await J("""() => { window.offBarcode = async code => ({ name: "Crème de sésame", brand: "Essai", barcode: code, per100: { kcal: 600, p: 18, c: 20, f: 50 }, unit: null, src: "off", allergens: code === "2000000000017" ? ["en:milk", "en:sesame-seeds"] : ["en:sesame-seeds"] }); }""")
    PROFILS = {"allergie au lait": {"allergies": ["lait"]}, "régime végétalien": {"diet": "vegan"}, "ne mange pas de produits laitiers": {"avoid": ["laitiers"]}, "« lactose » tapé": {"avoidTxt": "lactose"}, "« laitages » tapé": {"avoidTxt": "laitages"}}
    for code, lait in (("2000000000017", True), ("2000000000024", False)):
      for nom, prof in PROFILS.items():
        r = await J("""async ([code, prof]) => { const P0 = Store.get("profile", {}), F0 = Store.get("foods", { items: {} }), j = todayKey(), D0 = clone(day(j)), voit = l => l.map(f => { const x = pnFlags(f); return !!x && (x.al.includes("Lait") || !!x.av); }), cherche = () => searchFoods("crème de sésame").filter(f => f.name === "Crème de sésame");
          Store.set("profile", prof); S.day = j; resetAdd(""); S.add.tab = "scan"; openSheet(addSheet); await handleBarcode(code); const scan = voit([S.add.sel]), ecran = !!document.querySelector(".sheet .pnwarn"), avant = voit(cherche()); ACT.selAdd();
          const rec = voit(recentFoods().filter(f => f.name === "Crème de sésame")), apres = voit(cherche()), juge = pnJuge({ name: "Crème de sésame" }).etat === "interdit";
          Store.set("profile", P0); Store.set("foods", F0); updDay(d => { d.entries = D0.entries || []; }); return { scan, ecran, avant, rec, apres, juge }; }""", [code, prof])
        ck(f"scanné, noté, recherché — {nom} : " + ("l'étiquette annonce du lait, alerte partout" if lait else "étiquette sans lait, aucune alerte"), all(r[k] and all(x == lait for x in r[k]) for k in ("scan", "avant", "rec", "apres")) and r["juge"] == lait, r)
    # l'étiquette d'un produit scanné suit partout, même si son nom ne dit rien, et vaut aussi pour « je ne mange pas » (28/12)
    CAS = [("en:milk", {"allergies": ["lait"]}, True), ("en:milk", {"diet": "vegan"}, True), ("en:milk", {"avoid": ["laitiers"]}, True), ("en:milk", {"avoidTxt": "laitages"}, True), ("en:eggs", {"avoid": ["oeufs"]}, True), ("en:fish", {"avoid": ["poisson"]}, True), ("en:crustaceans", {"avoid": ["mer"]}, True), ("en:molluscs", {"diet": "vege"}, True), ("en:soybeans", {"diet": "vegan"}, False), ("en:milk", {"diet": "vege"}, False), ("en:milk", {"avoid": ["poisson", "viande", "alcool", "miel"]}, False)]
    for tag, prof, attendu in CAS:
      r = await J("""async ([tag, prof]) => { const P0 = Store.get("profile", {}), F0 = Store.get("foods", { items: {} }), V0 = Store.get("favs", { items: [] }), j = todayKey(), D0 = clone(day(j)), N = "Zorbix", voit = f => { const x = f && pnFlags(f); return !!f && !!x && (x.al.length > 0 || !!x.av); }, rec = () => recentFoods().find(f => f.name === N), ligne = () => day(j).entries.find(e => e.name === N);
        window.offBarcode = async code => ({ name: N, brand: "Essai", barcode: code, per100: { kcal: 400, p: 10, c: 50, f: 10 }, unit: null, src: "off", allergens: [tag] });
        Store.set("profile", prof); S.day = j; updDay(d => { d.entries = []; }); resetAdd(""); S.add.tab = "scan"; openSheet(addSheet); await handleBarcode("2000000000031"); const o = { scan: voit(S.add.sel) }; ACT.selAdd();
        o.recent = voit(rec()); o.recherche = searchFoods("zorbix").every(voit) && searchFoods("zorbix").length > 0; o.juge = pnJuge({ name: N }).etat === "interdit";
        const id = ligne().id; openSheet(() => '<input id="eg" value="80"><input id="em" value="">'); ACT.saveEntry({ dataset: { v: id } }); o.modifie = voit(rec()) && ligne().g === 80;
        updDay(d => d.entries.forEach(e => { delete e.allergens; })); o.ancienneLigne = voit(rec()); updDay(d => d.entries.forEach(e => { e.allergens = [tag]; }));
        openSheet(() => '<input id="favName" value="Essai">'); ACT.favSave({ dataset: { v: "__all" } }); Store.set("foods", { items: {} }); updDay(d => { d.entries = []; }); ACT.addFav({ dataset: { v: Store.get("favs").items[0].id } }); o.favori = voit(rec());
        ACT.entryToFood({ dataset: { v: ligne().id } }); o.mesAliments = Object.values(myFoods()).length === 1 && Object.values(myFoods()).every(voit);
        Store.set("profile", P0); Store.set("foods", F0); Store.set("favs", V0); updDay(d => { d.entries = D0.entries || []; }); closeSheet(); return o; }""", [tag, prof])
      ck(f"étiquette {tag}, profil {prof} : " + ("alerte partout" if attendu else "aucune alerte"), all(v == attendu or (not attendu and k == "modifie") for k, v in r.items()), r)
    r = await J("() => { const e = makeEntry({ name: 'Riz', per100: { kcal: 350 } }, 100, ''); return 'allergens' in e; }"); ck("un aliment sans étiquette : la ligne du journal ne change pas", r is False, r)
    # une seule allergie cochée : on ne reçoit pas les alertes des autres
    await J("Store.set('profile', Object.assign({}, Store.get('profile', {}), { allergies: ['poisson'] }))"); ck("allergie au poisson seulement : rien pour « Reblochon »", not await J("pnJuge({ name: 'Reblochon' }).al.length")); ck("  … mais « Églefin » alerte", await J("pnJuge({ name: 'Églefin' }).etat") == "interdit")
    ck("aucune erreur dans la page", not errs, errs); await b.close()
  print(f"\n{RES['ok']} OK, {RES['bad']} échecs"); sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
