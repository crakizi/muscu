# Huile de cuisson (Nutrition, nuit du 19/12, décision de Vuthy Q50 C · Q51 B · Q52 A) : départ Moyen / Rien (cuit à l'eau),
# pas de ligne sous un produit scanné, une recette, un aliment cru ou frit ; habitude par famille ; « Rien » 3 fois ; ligne à part
# dans le journal, liée à l'aliment (effacée avec lui) ; macros ; friture, four, autre quantité ; pont de l'app iPhone (bridge.ts).
# Résultats attendus écrits à la main (valeurs Ciqual de la base, pas la formule de l'app).
# Lancer depuis dev/ après build.py --local : python3 testhuile.py (serveur sur PORT, 8771 par défaut ; lancé ici s'il n'y en a pas)
import asyncio, json, subprocess, os, time, re, socket
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8771"))
SH = os.environ.get("SH", ""); CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
def near(a, b, tol=0.6): return isinstance(a, (int, float)) and abs(a - b) <= tol

BR = open(os.path.join(D, "..", "mobile", "src", "data", "bridge.ts"), encoding="utf-8").read()
def bridge_fn(name):
  m = re.search(r"\n\s+" + name + r": function\(", BR); assert m, name
  i = BR.index("function(", m.start()); j = BR.index("{", i); depth = 0
  for x in range(j, len(BR)):
    if BR[x] == "{": depth += 1
    elif BR[x] == "}":
      depth -= 1
      if depth == 0: return BR[i:x + 1].replace("\\\\", "\\")
def bridge_plain(name):  # function food(f){ … } (fonction simple du pont)
  i = BR.index("function " + name + "("); j = BR.index("{", i); depth = 0
  for x in range(j, len(BR)):
    if BR[x] == "{": depth += 1
    elif BR[x] == "}":
      depth -= 1
      if depth == 0: return BR[i:x + 1]
NAMES = ["day", "add", "del", "oilEdit", "oilSave", "oilStop", "oilKeep", "favAdd", "favSave"]
NAT = bridge_plain("food").replace("function food(", "window.__food = function(") + ";window.__nat = {" + ",".join(f"{n}: {bridge_fn(n)}" for n in NAMES) + "};"

POULET = "Poulet, filet sans peau grillé/poêlé"  # 141 kcal, 2 g lipides /100 g
STEAK = "Boeuf, steak ou bifteck grillé/poêlé"
SAUMON = "Saumon, grillé/poêlé"
RIZ = "Riz blanc, cuit, sans sel ajouté"
SOLE = "Sole, grillée/poêlée"  # 0 g lipides ; « Sole, frite » : 1 g

async def main():
  up = socket.socket().connect_ex(("127.0.0.1", PORT)) == 0
  srv = None if up else subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
  if srv: time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR")
      pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
        except Exception as e: return f"ERREUR {str(e)[:200]}"
      async def A(x): await pg.evaluate(f"(() => {{ {x}; }})()")
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear(); localStorage.setItem('muscu_onb_hide','1')"); await pg.reload()
      await pg.wait_for_function("typeof AL !== 'undefined' && AL.state === 'ok'", timeout=20000)
      T = await J("todayKey()")
      fd = lambda n: f"AL.byName.get({json.dumps(n)})"

      # 1. quand la ligne est proposée
      check("CUIT nature (poulet grillé/poêlé) : ligne proposée", await J(f"oilShow({fd(POULET)})") is True)
      check("riz cuit : ligne proposée", await J(f"oilShow({fd(RIZ)})") is True)
      cases = [("aliment CRU", "Poulet, filet sans peau cru"), ("nom « frite »", "Sole, frite"), ("« avec matière grasse »", "Pomme de terre poêlée, avec matière grasse"),
               ("« rissolée à la graisse »", "Pomme de terre sautée/poêlée/rissolée à la graisse de canard"), ("« cuisinée »", "Lentille, cuisinée, appertisée, égouttée"),
               ("l'huile elle-même", "Huile d'olive vierge extra")]
      for lab, n in cases:
        check(f"pas de ligne : {lab}", await J(f"!!{fd(n)} && oilShow({fd(n)}) === false"), n)
      check("pas de ligne : produit scanné (Open Food Facts)", await J(f"oilShow(Object.assign({{}}, {fd(POULET)}, {{ src: 'off', barcode: '123', brand: 'X' }}))") is False)
      check("pas de ligne : produit de mes aliments", await J(f"oilShow(Object.assign({{}}, {fd(POULET)}, {{ src: 'perso' }}))") is False)
      check("pas de ligne : recette", await J(f"oilShow({{ name: 'Curry de poulet', per100: {{ kcal: 150 }}, src: 'recette', etat: 'cuit' }})") is False)
      check("pas de ligne : nom « frites » (ancien aliment)", await J("oilShow({ name: 'Frites (cuites)', per100: { kcal: 300 }, src: 'base' })") is False)
      check("ancien aliment « Blanc de poulet (cuit) » : ligne proposée", await J("oilShow({ name: 'Blanc de poulet (cuit)', per100: { kcal: 165, p: 31, c: 0, f: 3.6 }, src: 'base' })") is True)
      check("récent pris dans la base : ligne proposée", await J(f"oilShow(Object.assign({{}}, {fd(POULET)}, {{ src: 'récent', osrc: 'ciq' }}))") is True)

      # 1 bis. relecture du 19/12 : pas de ligne sous un plat préparé, une conserve, ni quand le gras est déjà compté (V271, V272)
      EXCL = [("conserve (concentré de tomate)", "Tomate, concentré, appertisé"), ("conserve en sauce", "Maquereau, filet grillé, appertisé, en sauce, égoutté"),
              ("conserve au naturel", "Maquereau, filet (grillé ou non), au naturel, appertisé, égoutté"), ("conserve de légume sec", "Haricot rouge, appertisé, égoutté"),
              ("préemballé", "Crevettes, décortiquées, cuites, réfrigérées, préemballées"), ("pâte préemballée", "Pâte brisée, préemballée, cuite (aliment moyen)"),
              ("pâte à pizza préemballée", "Pâte à pizza, préemballée, cuite"), ("dauphine surgelée", "Pomme de terre dauphine, surgelée, cuite"),
              ("duchesse surgelée", "Pomme de terre duchesse, surgelée, cuite"), ("noisette surgelée", "Pomme de terre noisette, surgelée, cuite"),
              ("wedges surgelées", "Potatoes ou wedges ou quartiers de pommes de terre épicés, surgelées, cuites"),
              ("viande très grasse (travers 26,6 g de lipides)", "Porc, travers braisé"), ("viande et peau très grasses (canard 28,4 g)", "Canard, viande et peau rôties/cuites au four"),
              ("fruit cuit (rhubarbe)", "Rhubarbe, tige, cuite"), ("fruit cuit (pomme rôtie)", "Pomme, chair sans peau, rôtie/cuite au four")]
      for lab, n in EXCL:
        check(f"pas de ligne : {lab}", await J(f"!!{fd(n)} && oilShow({fd(n)}) === false"), n)
      KEEP = [POULET, STEAK, SAUMON, "Boeuf, steak haché 20% MG cuit", "Agneau, côtelette grillée/poêlée", "Haricot vert, surgelé, cuit", "Brocoli, cuit à la vapeur",
              "Poivron rouge, sauté/poêlé", "Pois chiche, bouilli/cuit à l'eau", "Banane plantain, cuite", "Pomme de terre, rôtie/cuite au four", "Oeuf, blanc (blanc d'oeuf), cuit"]
      for n in KEEP:
        check(f"ligne gardée (cuit nature) : {n}", await J(f"!!{fd(n)} && oilShow({fd(n)}) === true"), n)
      # seuil de lipides (V271) : légumes, légumes secs, féculents, pommes de terre au-dessus de 5 g pour 100 g ; viandes, poissons, œufs au-dessus de 20 g
      syn = lambda fam, f, nom="Aliment test, cuit": f"oilShow({{ name: {json.dumps(nom)}, fam: '{fam}', etat: 'cuit', per100: {{ kcal: 100, p: 5, c: 10, f: {f} }}, src: 'ciq' }})"
      check("seuil légume : 4,9 g → ligne ; 5,1 g → pas de ligne", await J(f"[{syn('legume', 4.9)}, {syn('legume', 5.1)}]") == [True, False])
      check("seuil pomme de terre : 5,1 g → pas de ligne", await J(syn('pdt', 5.1)) is False)
      check("seuil viande : 19,5 g → ligne ; 20,5 g → pas de ligne", await J(f"[{syn('viande', 19.5)}, {syn('viande', 20.5)}]") == [True, False])
      check("seuil poisson : 15,8 g (maquereau rôti) → ligne", await J(syn('poisson', 15.8)) is True)
      for lab, nom in [("nuggets", "Nuggets de poulet (cuits)"), ("croquettes", "Croquettes de pomme de terre (cuites)"), ("plat en sauce", "Poulet en sauce (cuit)"),
                       ("œufs brouillés", "Oeufs brouillés (cuits)"), ("purée", "Purée de pommes de terre (cuite)"), ("compote", "Compote de pommes (cuite)"), ("conserve", "Thon en conserve (cuit)")]:
        check(f"pas de ligne (ancien aliment) : {lab}", await J(f"oilShow({{ name: {json.dumps(nom)}, per100: {{ kcal: 120, p: 10, c: 5, f: 2 }}, src: 'base' }})") is False, nom)
      # sur toute la base Ciqual de l'app : 444 aliments CUIT, 422 avec la ligne avant la relecture ; 368 après (54 retirés, comptés à la main sur la liste : 41 conserves ou préemballés, 4 pommes de terre toutes prêtes, 3 fruits cuits, 6 au-dessus de 20 g de lipides : agneau collier, travers et échine de porc, canard et oie avec la peau, jaune d’œuf)
      cnt = await J("[AL.foods.filter(f => alInfo(f).etat === 'cuit').length, AL.foods.filter(f => alInfo(f).etat === 'cuit' && oilShow(f)).length]")
      check("base Ciqual : 444 aliments cuits, 368 avec la ligne (422 avant)", cnt == [444, 368], cnt)

      # 2. départ (Q50 C) : Moyen, Rien pour ce qui est cuit à l'eau
      check("départ poulet = Moyen (huile, poêle)", await J(f"oilDefault({fd(POULET)})") == {"t": "huile", "l": 2, "c": "poele", "q": None})
      for n in [RIZ, "Lentille verte, bouillie/cuite à l'eau", "Brocoli, cuit à la vapeur"]:
        check(f"départ « Rien » : {n}", await J(f"oilDefault({fd(n)}).l") == 0)
      check("départ saumon grillé/poêlé = Moyen", await J(f"oilDefault({fd(SAUMON)}).l") == 2)
      # relecture du 19/12 : pommes de terre, patate douce, manioc, taro, plantain cuits partent de « Rien » comme le riz
      for n in ["Pomme de terre, rôtie/cuite au four", "Pomme de terre, cuite (aliment moyen)", "Patate douce, cuite", "Manioc, racine cuite", "Taro, tubercule, cuit", "Banane plantain, cuite"]:
        check(f"départ « Rien » : {n}", await J(f"oilDefault({fd(n)}).l") == 0, await J(f"oilDefault({fd(n)})"))
      check("départ « Rien » : ancien aliment « Pommes de terre (cuites) »", await J("oilDefault({ name: 'Pommes de terre (cuites)', per100: { kcal: 80, p: 2, c: 17, f: 0.1 }, src: 'base' }).l") == 0)

      # 3. kcal de chaque cran (huile 0/40/120/240/360, beurre 100 la c. à soupe, spray 5)
      kc = await J(f"[0,1,2,3,4].map(l => oilCalc({fd(POULET)}, 150, {{ t: 'huile', l, c: 'poele' }}).kcal)")
      check("huile : Rien 0, Un peu 40, Moyen 120, Beaucoup 240, Très gras 360", kc == [0, 40, 120, 240, 360], kc)
      check("beurre Moyen = 100 kcal", await J(f"oilCalc({fd(POULET)}, 150, {{ t: 'beurre', l: 2, c: 'poele' }}).kcal") == 100)
      check("spray Un peu = 5 kcal", await J(f"oilCalc({fd(POULET)}, 150, {{ t: 'spray', l: 1, c: 'poele' }}).kcal") == 5)
      check("four / air fryer : moitié (Moyen → 60)", await J(f"oilCalc({fd(POULET)}, 150, {{ t: 'huile', l: 2, c: 'four' }}).kcal") == 60)
      check("autre quantité : 2 c. à café d'huile = 80", await J(f"oilCalc({fd(POULET)}, 150, {{ t: 'huile', c: 'poele', q: {{ n: 2, u: 'cc' }} }}).kcal") == 80)
      check("autre quantité : 10 g d'huile = 90", await J(f"oilCalc({fd(POULET)}, 150, {{ t: 'huile', c: 'poele', q: {{ n: 10, u: 'g' }} }}).kcal") == 90)
      # friture : sole grillée 0 g de lipides, sole frite 1 g → 150 g absorbent 1,5 g d'huile = 13 kcal ; sans version frite → Beaucoup (240)
      check("friture sole 150 g = 13 kcal (écart frite / grillée de la table)", await J(f"oilCalc({fd(SOLE)}, 150, {{ t: 'huile', c: 'friture' }}).kcal") == 13)
      check("friture sans version frite (steak) = Beaucoup 240", await J(f"oilCalc({fd(STEAK)}, 150, {{ t: 'huile', c: 'friture' }}).kcal") == 240)
      check("une seule information par cran : « Huile · Moyen »", await J("oilLineLabel({ t: 'huile', l: 2, c: 'poele', q: null })") == "Huile · Moyen")
      check("autre quantité affichée en cuillères seulement là : « Huile · 2 c. à café »", await J("oilLineLabel({ t: 'huile', l: null, c: 'poele', q: { n: 2, u: 'cc' } })") == "Huile · 2 c. à café")

      # 4. fiche d'ajout web : ligne déjà remplie, bouton avec le total
      await A(f"S.day = todayKey(); resetAdd(''); S.add.sel = {fd(POULET)}; S.add.g = 150; openSheet(addSheet)")
      row = await J("$('#oilRow') && $('#oilRow').innerText.replace(/\\s+/g, ' ').trim()")
      check("fiche : ligne « 🫒 Huile · Moyen +120 kcal › »", isinstance(row, str) and row.replace(" ", "") == "🫒Huile·Moyen+120kcal›", row)
      check("fiche : pas de « c. à soupe » sur la ligne (une seule information)", isinstance(row, str) and "soupe" not in row)
      # 150 g × 141 = 211,5 + 120 = 331,5 → 332 ; lipides 3 + 13,3 = 16,3
      check("fiche : bouton « Ajouter · 332 kcal »", await J("$('.sheet [data-act=selAdd]').textContent") == "Ajouter · 332 kcal")
      sn = await J("$('#selN').textContent")
      check("fiche : total avec l'huile (332 kcal, L 16.3 g)", isinstance(sn, str) and sn.startswith("332 kcal") and "L 16.3 g" in sn, sn)
      await pg.fill("#gIn", "200"); await pg.dispatch_event("#gIn", "input")
      check("fiche : quantité tapée 200 g → « Ajouter · 402 kcal » (282 + 120)", await J("$('.sheet [data-act=selAdd]').textContent") == "Ajouter · 402 kcal")
      await pg.fill("#gIn", "150"); await pg.dispatch_event("#gIn", "input")
      if SH: await pg.screenshot(path=f"{SH}/web-fiche.png")
      await pg.click("#oilRow")
      check("toucher la ligne : panneau « Huile pour la cuisson »", await J("!!$('.oilslide') && $('.sheet h2').textContent.includes('Huile pour la cuisson')"))
      words = await J("$$('.oilwords button').map(b => b.textContent)")
      check("curseur : 5 crans, un mot chacun", words == ["Rien", "Un peu", "Moyen", "Beaucoup", "Très gras"], words)
      ar = await J("[$('.oilwords').getAttribute('role'), $$('.oilwords button').map(b => [b.getAttribute('role'), b.getAttribute('aria-checked')])]")
      check("accessibilité : mots du curseur = boutons radio, « Moyen » coché", ar == ["radiogroup", [["radio", "false"], ["radio", "false"], ["radio", "true"], ["radio", "false"], ["radio", "false"]]], ar)
      check("panneau : aucun rouge", await J("!$('.sheet .danger') && !/red/.test($('.sheet').innerHTML)"))
      if SH: await pg.screenshot(path=f"{SH}/web-curseur.png")
      await pg.click(".oilwords button:nth-child(4)")
      check("Beaucoup → « OK · +240 kcal »", await J("$('#oilOk').textContent") == "OK · +240 kcal")
      check("accessibilité : « Beaucoup » coché après le toucher", await J("$$('.oilwords button').map(b => b.getAttribute('aria-checked'))") == ["false", "false", "false", "true", "false"])
      await pg.click("[data-act=oilMore][data-v=q]")
      check("autre quantité : part du cran (Beaucoup → « 2 c. à soupe »)", (await J("$('#oilQv').textContent")) == "2 c. à soupe")
      await pg.click("[data-act=oilQ][data-v='1']")
      check("autre quantité : + → 2,5 c. à soupe = +300 kcal", await J("[$('#oilQv').textContent, $('#oilOk').textContent]") == ["2,5 c. à soupe", "OK · +300 kcal"])
      await pg.click("[data-act=oilU][data-v=cc]")
      check("autre quantité : en c. à café → 7,5 c. à café, toujours 300 kcal", await J("[$('#oilQv').textContent, $('#oilOk').textContent]") == ["7,5 c. à café", "OK · +300 kcal"])
      await pg.click(".oilwords button:nth-child(4)")
      check("revenir au curseur (Beaucoup) efface la quantité choisie", await J("[S.add.oil.q, $('#oilOk').textContent]") == [None, "OK · +240 kcal"])
      await pg.click("#oilOk")
      check("retour à la fiche : « Huile · Beaucoup » et « Ajouter · 452 kcal »", await J("[$('#oilRow b').textContent, $('.sheet [data-act=selAdd]').textContent]") == ["Huile · Beaucoup", "Ajouter · 452 kcal"])
      await pg.click(".sheet [data-act=selAdd]")
      es = await J(f"day('{T}').entries")
      par = [e for e in es if e["src"] != "huile"]; oil = [e for e in es if e["src"] == "huile"]
      check("journal : 2 lignes (aliment + huile)", len(par) == 1 and len(oil) == 1, len(es))
      if oil and par:
        o = oil[0]
        check("huile liée à l'aliment (oilOf = oilK)", o.get("oilOf") and o["oilOf"] == par[0].get("oilK"))
        check("huile : 240 kcal, 26,7 g de lipides, nom « Huile d'olive »", near(o["n"]["kcal"], 240) and near(o["n"]["f"], 26.67, 0.05) and o["name"] == "Huile d'olive", o["n"])
        check("huile : même repas, juste après l'aliment", o["meal"] == par[0]["meal"] and o["t"] < par[0]["t"])
      tot = await J(f"dayTotals('{T}')")
      check("macros du jour : 211,5 + 240 = 451,5 kcal ; lipides 3 + 26,7", near(tot["kcal"], 451.5) and near(tot["f"], 29.67, 0.05), (tot["kcal"], tot["f"]))
      check("habitude « viande » retenue : Beaucoup", await J("profile().oil.hab.viande") == {"t": "huile", "l": 3, "c": "poele", "q": None})
      check("l'huile n'entre pas dans les « récents »", await J("recentFoods().every(f => f.name !== \"Huile d'olive\")"))

      # 5. ligne à part dans le journal (Journal A)
      await A("S.tab = 'today'; closeSheet(); render()")
      rows = await J("$$('.entry').filter(e => e.closest('.card') && /Mangé/.test(e.closest('.card').textContent)).map(e => [e.className, e.textContent.replace(/\\s+/g,' ').trim()])")
      ix = next((i for i, r in enumerate(rows) if "oilrow-j" in r[0]), -1)
      check("journal : petite ligne « ↳ 🫒 Huile d'olive · Beaucoup 240 » juste sous l'aliment", ix > 0 and rows[ix][1].replace(" ", "") == "↳🫒Huiled'olive·Beaucoup240" and "Poulet" in rows[ix - 1][1], rows)
      if SH: await pg.screenshot(path=f"{SH}/web-journal.png", full_page=True)
      # par repas : le total du repas compte l'huile
      await A("S.byMeal = true; render()")
      check("par repas : total « Sans repas · 452 kcal »", await J("$$('.xs.b.mut').map(x => x.textContent).some(t => /Sans repas · 452 kcal/.test(t))"))
      await A("S.byMeal = false; render()")

      # 6. modifier l'huile seule, puis changer le repas de l'aliment
      oid = oil[0]["id"] if oil else ""; pid = par[0]["id"] if par else ""
      await pg.click(f".oilrow-j[data-v='{oid}']")
      check("toucher l'huile : panneau avec « Supprimer »", await J("!!$('[data-act=oilDel]') && !!$('.oilslide')"))
      await pg.click(".oilwords button:nth-child(2)"); await pg.click("#oilOk")
      check("huile modifiée seule : Un peu = 40 kcal (l'aliment ne bouge pas)", await J(f"[Math.round(day('{T}').entries.find(e => e.id === '{oid}').n.kcal), day('{T}').entries.find(e => e.id === '{pid}').n.kcal]") == [40, 211.5], await J(f"day('{T}').entries.map(e => [e.name, e.n.kcal])"))
      await A(f"openSheet(editEntrySheet('{pid}'))"); await pg.wait_for_timeout(150); await pg.select_option("#em", "Dîner"); print("   (repas choisi :", await J("$('#em').value"), ")"); await pg.click("[data-act=saveEntry]"); await pg.wait_for_timeout(150)
      mm = await J(f"day('{T}').entries.map(e => e.meal)")
      check("repas de l'aliment changé : son huile suit (Dîner)", mm == ["Dîner", "Dîner"], mm)
      # 7. effacer l'aliment efface son huile
      await A(f"openSheet(editEntrySheet('{pid}'))"); await pg.click("[data-act=delEntry]")
      check("effacer l'aliment efface son huile", await J(f"day('{T}').entries.length") == 0)

      # 8. habitude par famille (Q51 B) : le steak part de « Beaucoup » (viande), le saumon reste « Moyen »
      check("habitude : steak (viande) part du dernier choix (Un peu, la correction du journal)", await J(f"oilDefault({fd(STEAK)}).l") == 1)
      check("habitude : saumon (poisson) reste Moyen", await J(f"oilDefault({fd(SAUMON)}).l") == 2)
      check("habitude : le riz (cuit à l'eau) reste à Rien", await J(f"oilDefault({fd(RIZ)}).l") == 0)

      # 9. « Rien » 3 fois de suite → proposer « Ne plus proposer » ; le riz nature ne compte pas
      await A(f"for (let i = 0; i < 5; i++) {{ updDay(d => {{ const e = makeEntry({fd(RIZ)}, 150, ''); d.entries.push(e); oilAttach(d, e, {fd(RIZ)}, 150, oilDefault({fd(RIZ)})); }}); oilCommit({fd(RIZ)}, oilDefault({fd(RIZ)})); }}")
      check("riz « Rien » 5 fois : compteur à 0, aucune ligne d'huile", await J(f"[profile().oil.rien || 0, day('{T}').entries.filter(e => e.src === 'huile').length]") == [0, 0])
      for i in range(3): await A(f"oilCommit({fd(POULET)}, {{ t: 'huile', l: 0, c: 'poele', q: null }})")
      check("poulet « Rien » 3 fois : on propose « Ne plus proposer »", await J(f"oilAskStop({fd(POULET)})") is True)
      await A(f"resetAdd(''); S.add.sel = {fd(POULET)}; S.add.g = 150; openSheet(addSheet)")
      check("fiche : « Ne plus proposer » visible", await J("!!$('[data-act=oilStopAsk]')"))
      if SH: await pg.screenshot(path=f"{SH}/web-ne-plus-proposer.png")
      await pg.click("[data-act=oilStopAsk]")
      check("« Ne plus proposer » : plus de ligne", await J("profile().oil.off === true && !$('#oilRow')"))
      check("« Ne plus proposer » : bouton redevient « Ajouter »", await J("$('.sheet [data-act=selAdd]').textContent") == "Ajouter")
      # Profil nutrition › Cuisson
      await A("closeSheet(); S.tab = 'profilnut'; render()")
      check("Profil nutrition › Cuisson : case décochée", await J("!!$('[data-act=oilProfil]') && !$('[data-act=oilProfil]').checked"))
      if SH: await pg.screenshot(path=f"{SH}/web-profil-cuisson.png", full_page=True)
      await pg.click("[data-act=oilProfil]")
      check("Cuisson cochée : la ligne revient (compteur remis à 0)", await J(f"[oilShow({fd(POULET)}), profile().oil.rien]") == [True, 0])
      check("pnState / pnSave (iPhone) : oilOn", await J(f"(pnSave({{ oilOn: false }}), [pnState().oilOn, oilShow({fd(POULET)}), (pnSave({{ oilOn: true }}), pnState().oilOn)])") == [False, False, True])
      check("l'habitude reste après off/on", await J("profile().oil.hab.viande.l") == 0)

      # 10. pont de l'app iPhone
      await A(NAT); await A(f"S.day = '{T}'; updDay(d => d.entries = [])")
      ff = await J(f"__food({fd(SAUMON)})")
      check("pont : fiche avec « oil » (départ Moyen, 5 mots, 3 types)", isinstance(ff, dict) and ff.get("oil") and ff["oil"]["set"]["l"] == 2 and len(ff["oil"]["words"]) == 5 and set(ff["oil"]["types"]) == {"huile", "beurre", "spray"}, ff.get("oil") if isinstance(ff, dict) else ff)
      check("pont : pas d'« oil » pour un aliment cru", await J("__food(AL.byName.get('Saumon, élevage, cru')).oil") is None)
      r = await J(f"__nat.add('{T}', __food({fd(SAUMON)}), 120, 'Déjeuner', {{ t: 'beurre', l: 2, c: 'poele', q: null }})")
      check("pont : ajout saumon 120 g + beurre Moyen → huile 100 kcal", isinstance(r, dict) and r.get("oil") == 100, r)
      dd = await J(f"__nat.day('{T}')")
      bo = [e for e in dd["entries"] if e.get("oilTxt")]; sa = [e for e in dd["entries"] if e["name"] == SAUMON]
      check("pont : journal, « Beurre · Moyen » sous le saumon", len(bo) == 1 and sa and bo[0]["oilTxt"] == "Beurre · Moyen" and bo[0].get("under") == sa[0]["id"] and bo[0]["ico"] == "🧈", bo)
      # 223 × 1,2 = 267,6 + 100 ; lipides 13,5 × 1,2 = 16,2 + 100 / 7,53 × 0,83 = 11,02
      check("pont : totaux 367,6 kcal, lipides 27,2", near(dd["totals"]["kcal"], 367.6) and near(dd["totals"]["f"], 27.22, 0.05), dd["totals"])
      check("pont : habitude « poisson » = beurre Moyen", await J(f"oilDefault({fd(SAUMON)})") == {"t": "beurre", "l": 2, "c": "poele", "q": None})
      ei = await J(f"__nat.oilEdit('{T}', '{bo[0]['id'] if bo else ''}')")
      check("pont : modifier l'huile → réglages et grammes de l'aliment", isinstance(ei, dict) and ei["set"]["t"] == "beurre" and ei["g"] == 120 and ei["kcal"] == 100, ei)
      await J(f"__nat.oilSave('{T}', '{bo[0]['id'] if bo else ''}', {{ t: 'huile', l: 1, c: 'poele', q: null }})")
      check("pont : enregistrer « Huile · Un peu » → 40 kcal, nom « Huile d'olive »", await J(f"day('{T}').entries.filter(e => e.src === 'huile').map(e => [e.name, Math.round(e.n.kcal)])") == [["Huile d'olive", 40]])
      await J(f"__nat.oilSave('{T}', '{bo[0]['id'] if bo else ''}', {{ t: 'huile', l: 0, c: 'poele', q: null }})")
      check("pont : « Rien » efface la ligne d'huile seule", await J(f"[day('{T}').entries.filter(e => e.src === 'huile').length, day('{T}').entries.some(e => e.name === {json.dumps(SAUMON)})]") == [0, True])
      r2 = await J(f"__nat.add('{T}', __food({fd(SAUMON)}), 100, '', {{ t: 'huile', l: 2, c: 'poele', q: null }})")
      sid = await J(f"day('{T}').entries.filter(e => e.name === {json.dumps(SAUMON)}).pop().id")
      await J(f"__nat.del('{T}', '{sid}')")
      check("pont : effacer l'aliment efface son huile", await J(f"day('{T}').entries.filter(e => e.src === 'huile').length") == 0)
      check("pont : ajout sans « oil » = comme avant (aucune huile)", await J(f"(__nat.add('{T}', __food({fd(SAUMON)}), 100, ''), day('{T}').entries.filter(e => e.src === 'huile').length)") == 0)
      await J("__nat.oilStop()")
      check("pont : « Ne plus proposer »", await J(f"profile().oil.off === true && __food({fd(SAUMON)}).oil === null"))
      await J("pnSave({ oilOn: true })")

      # 11. copier hier garde le lien (l'huile reste sous son aliment)
      Y = await J("addDays(todayKey(), -1)")
      await A(f"S.day = '{Y}'; updDay(d => {{ d.entries = []; const e = makeEntry({fd(POULET)}, 150, ''); d.entries.push(e); oilAttach(d, e, {fd(POULET)}, 150, {{ t: 'huile', l: 2, c: 'poele', q: null }}); }}); S.day = todayKey(); updDay(d => d.entries = []); ACT.copyYesterday()")
      pr = await J(f"(() => {{ const es = day('{T}').entries; const P = oilPairs(es); return [es.length, Object.keys(P.kids).length, P.linked.size]; }})()")
      check("copier hier : aliment + huile, toujours liés", pr == [2, 1, 1], pr)
      await A(f"ACT.copyYesterday()")
      pr = await J(f"(() => {{ const es = day('{T}').entries; const P = oilPairs(es); return [es.length, Object.values(P.kids).map(k => k.length)]; }})()")
      check("copié deux fois : une huile sous chaque aliment", pr == [4, [1, 1]], pr)
      first = await J(f"day('{T}').entries.find(e => e.src !== 'huile').id")
      await A(f"openSheet(editEntrySheet('{first}')); ACT.delEntry({{ dataset: {{ v: '{first}' }} }})")
      check("en effacer un : l'autre garde son huile", await J(f"(() => {{ const es = day('{T}').entries; return [es.length, oilPairs(es).linked.size]; }})()") == [2, 1])

      # 11 bis. relecture du 19/12 : un favori avec huile garde l'énergie exacte de l'huile (120 kcal, pas 117) ; les autres aliments ne changent pas
      await A(f"Store.set('favs', {{ items: [] }}); S.day = todayKey(); updDay(d => {{ d.entries = []; const e = makeEntry({fd(POULET)}, 150, ''); d.entries.push(e); oilAttach(d, e, {fd(POULET)}, 150, {{ t: 'huile', l: 2, c: 'poele', q: null }}); }})")
      await A("openSheet(() => '<input id=favName value=Test>'); ACT.favSave({ dataset: { v: '__all' } })")
      fid = await J("Store.get('favs').items[0].id")
      await A(f"updDay(d => d.entries = []); S.add = S.add || {{}}; S.add.meal = ''; ACT.addFav({{ dataset: {{ v: '{fid}' }} }})")
      fv = await J(f"day('{T}').entries.map(e => [e.name, e.g, Math.round(e.n.kcal * 10) / 10])")
      # 120 kcal / 8,99 = 13,35 g → 13,3 g gardés × 8,99 = 119,6 kcal (affiché 120) ; avant : 13 g × 8,99 = 116,9 (affiché 117)
      check("favori web : huile 13,3 g = 119,6 kcal, affiché 120 (avant : 13 g = 117), poulet 150 g = 211,5 kcal", sorted(fv) == sorted([["Huile d'olive", 13.3, 119.6], [POULET, 150, 211.5]]), fv)
      await A(f"updDay(d => d.entries = [])")
      await J(f"__nat.favAdd('{T}', '{fid}', '')")
      fv = await J(f"day('{T}').entries.filter(e => e.name === \"Huile d'olive\").map(e => Math.round(e.n.kcal))")
      check("favori iPhone (pont) : huile 120 kcal", fv == [120], fv)
      await A(f"updDay(d => {{ d.entries = []; const e = makeEntry({fd(POULET)}, 150, ''); d.entries.push(e); oilAttach(d, e, {fd(POULET)}, 150, {{ t: 'beurre', l: 2, c: 'poele', q: null }}); }}); Store.set('favs', {{ items: [] }})")
      await J(f"__nat.favSave('{T}', 'Test', null)")
      fid2 = await J("Store.get('favs').items[0].id"); await A("updDay(d => d.entries = [])"); await J(f"__nat.favAdd('{T}', '{fid2}', '')")
      fv = await J(f"day('{T}').entries.filter(e => e.name === 'Beurre').map(e => [e.g, Math.round(e.n.kcal)])")
      check("favori enregistré sur l'iPhone : beurre 13,3 g = 100 kcal", fv == [[13.3, 100]], fv)
      check("autres aliments : grammes toujours entiers (makeEntry 150,4 g → 150)", await J(f"makeEntry({fd(POULET)}, 150.4, '').g") == 150)
      await A(f"updDay(d => d.entries = []); Store.set('favs', {{ items: [] }})")

      # 12. rien ne casse : un jour d'avant sans huile s'affiche pareil, pas d'erreur
      old = {"entries": [{"id": "a1", "meal": "", "name": "Riz blanc (cuit)", "brand": "", "g": 200, "per100": {"kcal": 130, "p": 2.7, "c": 28, "f": 0.3}, "n": {"kcal": 260, "p": 5.4, "c": 56, "f": 0.6}, "src": "base", "t": 1}], "acts": []}
      await A(f"Store.set('d-2026-01-05', {json.dumps(old)}); document.activeElement && document.activeElement.blur(); S.day = '2026-01-05'; S.tab = 'today'; render()"); await pg.wait_for_timeout(400)
      jd = await J("[dayTotals('2026-01-05').kcal, $$('.oilrow-j').length, day('2026-01-05'), $$('.entry').filter(e => /Riz blanc/.test(e.textContent)).length]")
      check("jour d'avant : même ligne, mêmes totaux, rien d'ajouté", isinstance(jd, list) and jd[:2] == [260, 0] and jd[2] == old and jd[3] == 1, jd)
      check("aucune erreur de page", not errs, errs[:3])

      if SH:
        # captures : fiche et journal, clair puis sombre
        await A(f"S.day = todayKey(); updDay(d => d.entries = []); profile(); pnSave({{ oilOn: true }}); Store.set('profile', Object.assign(clone(Store.get('profile', {{}})), {{ oil: {{ hab: {{}}, rien: 0 }} }}))")
        for mode in ["clair", "sombre"]:
          await pg.evaluate(f"document.documentElement.classList.toggle('dark', {'true' if mode == 'sombre' else 'false'})")
          await pg.evaluate("document.activeElement && document.activeElement.blur(); $$('.toast').forEach(t => t.remove())")
          await A(f"closeSheet(); S.tab = 'today'; render(); resetAdd('Déjeuner'); S.add.sel = {fd(POULET)}; S.add.g = 150; openSheet(addSheet)")
          await pg.wait_for_timeout(200); await pg.screenshot(path=f"{SH}/web-{mode}-1-fiche.png")
          await pg.click("#oilRow"); await pg.wait_for_timeout(150); await pg.screenshot(path=f"{SH}/web-{mode}-2-curseur.png")
          await pg.click("[data-act=oilMore][data-v=c]"); await pg.click("[data-act=oilMore][data-v=q]"); await pg.wait_for_timeout(100); await pg.screenshot(path=f"{SH}/web-{mode}-3-options.png")
          await A("S.add.oilEdit = false; S.add.oil = oilDefault(S.add.sel); renderSheet()"); await pg.click(".sheet [data-act=selAdd]")
          await A(f"updDay(d => d.entries.push(makeEntry({fd(RIZ)}, 180, 'Déjeuner'))); S.byMeal = true; render()"); await pg.wait_for_timeout(200)
          await pg.evaluate("document.querySelector('nav') && (document.querySelector('nav').style.position = 'static'); $$('.toast').forEach(t => t.remove())")
          await pg.screenshot(path=f"{SH}/web-{mode}-4-journal.png", full_page=True)
          await A("S.day = todayKey(); updDay(d => d.entries = []); S.byMeal = false")
  finally:
    if srv: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)")
  for x in RES["bad"]: print("  -", x)
asyncio.run(main())
