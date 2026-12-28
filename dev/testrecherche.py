# Recherche d'aliments et d'exercices dans toutes les langues, et avec des fautes de frappe (27/12).
# Lancer depuis dev/ après build.py --local : python3 testrecherche.py
import re, asyncio, json, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "tools"))
from i18n_page import CHROME, open_app
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + ("" if cond else f"  ({info})"))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# (langue de l'appli, pays des aliments, recherche, mot attendu dans un des 5 premiers noms français, pourquoi)
FOOD = [("es-ES", "GB", "pollo", "Poulet", "pas « Pollock »"), ("it-IT", "GB", "pollo", "Poulet", "pas « Pollock »"),
  ("fr-FR", "FR", "poulet", "poulet", "français : rien ne change"), ("fr-FR", "FR", "riz blanc", "riz blanc", "français, deux mots"),
  ("fr-FR", "FR", "poullet", "poulet", "faute de frappe"), ("fr-FR", "FR", "yaourth nature", "yaourt", "faute de frappe, deux mots"), ("fr-FR", "FR", "brocolli", "brocoli", "lettre doublée"),
  ("fr-FR", "FR", "chicken breast", "poulet", "anglais dans l'appli en français"), ("fr-FR", "FR", "pechuga de pollo", "poulet", "espagnol dans l'appli en français"),
  ("fr-FR", "FR", "kartoffel", "pomme de terre", "allemand"), ("fr-FR", "FR", "hähnchenbrust", "poulet", "allemand avec accent"), ("fr-FR", "FR", "frango", "poulet", "portugais"), ("fr-FR", "FR", "formaggio", "fromage", "italien"), ("fr-FR", "FR", "aardappel", "pomme de terre", "néerlandais"),
  ("fr-FR", "ES", "pollo", "poulet", "pays Espagne"), ("fr-FR", "ES", "arroz blanco", "riz blanc", "pays Espagne, deux mots"),
  ("en-US", "US", "chicken breast", "poulet", "base américaine en anglais"), ("en-US", "US", "chiken breast", "poulet", "anglais avec une faute"), ("en-US", "US", "ground beef", "haché", "viande hachée US"), ("en-US", "US", "oatmeal", "avoine", "flocons d'avoine"),
  ("es-ES", "ES", "pechuga de pollo", "poulet", "espagnol"), ("es-ES", "ES", "arroz blanco", "riz", "espagnol"), ("es-ES", "ES", "camarones", "crevette", "pluriel espagnol"), ("es-MX", "US", "crema de cacahuate", "cacah", "mot du Mexique"),
  ("it-IT", "FR", "petto di pollo", "poulet", "italien"), ("it-IT", "FR", "fiocchi d'avena", "avoine", "italien"), ("it-IT", "FR", "pomodori", "tomate", "pluriel italien"), ("it-IT", "FR", "melanzane", "aubergine", "pluriel italien"), ("it-IT", "US", "salmone", "saumon", "base américaine en italien"),
  ("de-DE", "DE", "hähnchenbrust", "poulet", "allemand"), ("de-DE", "DE", "haferflocken", "avoine", "allemand"), ("de-DE", "DE", "magerquark", "fromage blanc", "allemand"), ("de-DE", "DE", "kartofeln", "pomme", "allemand avec une faute"), ("de-DE", "FR", "vollkornbrot", "pain", "base française en allemand"),
  ("en-US", "FR", "chicken breast", "poulet", "base française en anglais"), ("en-US", "FR", "poulet", "poulet", "français dans l'appli en anglais"), ("en-US", "FR", "raisin", "raisin sec", "« raisin » en anglais = raisin sec"),
  ("en-GB", "FR", "courgette", "courgette", "mot britannique"), ("en-GB", "FR", "minced beef", "boeuf", "viande hachée UK")]
# recherche d'exercice : mot attendu dans un des 5 premiers noms français
EXO = [("fr-FR", "kniebeuge", "squat"), ("it-IT", "panca piana", "développé couché"), ("it-IT", "stacco da terra", "soulevé de terre"), ("it-IT", "trazioni", "traction"), ("it-IT", "affondi", "fente"), ("de-DE", "bankdrücken", "développé couché"), ("de-DE", "kreuzheben", "soulevé de terre"), ("de-DE", "klimmzüge", "traction"), ("de-DE", "latzug", "tirage"), ("fr-FR", "bankdrücken", "développé couché"), ("fr-FR", "press banca", "développé couché"), ("fr-FR", "supino reto", "développé couché"), ("fr-FR", "sentadilla", "squat"), ("fr-FR", "peso muerto", "soulevé de terre"), ("en-US", "dominadas", "traction"), ("fr-FR", "stacco da terra", "soulevé de terre"), ("fr-FR", "kniebuige", "squat"), ("fr-FR", "devloppe couche", "développé couché"), ("fr-FR", "bench press", "développé couché"), ("en-US", "bench press", "développé couché"), ("en-US", "bech press", "développé couché"), ("en-US", "développé couché", "développé couché"), ("en-US", "pull up", "traction"), ("en-GB", "press up", "pompe"), ("en-US", "rdl", "roumain"), ("en-US", "lat pulldown", "tirage vertical")]
plain = "(s=>s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\\u0300-\\u036f]/g,''))"
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    async def one(lang):
      cx, pg = await open_app(b, lang, demo=False); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200])); out = []
      for c in dict.fromkeys(x[1] for x in FOOD if x[0] == lang):
        await pg.evaluate("async c => { alSet(c); await alLoad(); await alMots(); }", c)
        for l, k, q, want, why in FOOD:
          if (l, k) != (lang, c): continue
          r = await pg.evaluate("q => { const t = performance.now(), r = searchFoods(q).slice(0, 5).map(f => f.name); return [r, performance.now() - t]; }", q)
          ok = await pg.evaluate("([l, w]) => l.some(n => " + plain + "(n).includes(" + plain + "(w)))", [r[0], want])
          out.append((f"{lang}, base {c} : « {q} » → {want} ({why})", ok, r[0])); out.append((f"  … en moins de 400 ms", r[1] < 400, f"{r[1]:.0f} ms"))
      for l, q, want in EXO:
        if l != lang: continue
        r = await pg.evaluate("q => exSearch(exAddData().items, { q, eq: null, mus: null, tab: 'all' }, {}).slice(0, 5).map(x => x.name)", q)
        out.append((f"{lang}, exercice « {q} » → {want}", await pg.evaluate("([l, w]) => l.some(n => " + plain + "(n).includes(" + plain + "(w)))", [r, want]), r))
      if lang.startswith("en"):
        await pg.evaluate("S.tab = 'today'; render(); ACT.openAdd({ dataset: {} })"); await pg.fill("#q", "chicken breast"); await pg.wait_for_timeout(300)
        t = await pg.inner_text("#qres"); out.append((f"{lang} : la liste s'affiche en anglais", "hicken" in t and "oulet" not in t, t[:300]))
        await pg.evaluate("I18N.miss.clear()"); await pg.fill("#q", "bread"); await pg.wait_for_timeout(300); m = await pg.evaluate("[...I18N.miss.keys()]"); out.append((f"{lang} : aucun mot français dans les résultats", not m, m))
        # nom tapé en anglais : catégorie du frigo, durée de conservation et allergies comme en français
        await pg.evaluate("Store.set('profile', Object.assign({}, Store.get('profile', {}), { allergies: PN().allergens.map(a => a.id) }))")
        for en, fr in [("Chicken breast", "Poulet"), ("Greek yogurt", "Yaourt grec"), ("Frozen spinach", "Épinards surgelés"), ("Eggs", "Oeufs"), ("Salmon", "Saumon"), ("Strawberries", "Fraises"), ("Tomatoes", "Tomates"), ("Rice", "Riz"), ("Ham", "Jambon")]:
          a = await pg.evaluate("([a, b]) => [a, b].map(x => [guessCat(x), csGroup(x, guessCat(x))].join(' / '))", [en, fr]); out.append((f"{lang}, frigo : « {en} » comme « {fr} »", a[0] == a[1], a))
        for en, al in [("Peanut butter", "Arachides"), ("Shrimp", "Crustacés"), ("Cheese", "Lait"), ("Scrambled eggs", "ufs"), ("Whole wheat bread", "Gluten"), ("Soy sauce", "Soja"), ("Mustard", "Moutarde"), ("Walnuts", "coque"), ("Salmon", "oisson"), ("Celery", "leri"), ("Tahini", "same"), ("Mussels", "ollusque")]:
          a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", en); out.append((f"{lang}, allergie : « {en} » → {al}", any(al in x for x in a), a))
      if lang != "fr-FR":  # chaque aliment, tapé sous son nom traduit, alerte comme en français (28/12)
        await pg.evaluate("Store.set('profile', Object.assign({}, Store.get('profile', {}), { allergies: PN().allergens.map(a => a.id) }))")
        r = await pg.evaluate("""() => { const J = n => pnJuge({ name: n }), out = []; let n = 0; AL.foods.forEach(f => { const e = alNom(f.name); if (e === f.name) return; n++; if (J(f.name).al.length && !J(e).al.length) out.push([f.name, e]); }); return [n, out.length, out.slice(0, 5)]; }"""); out.append((f"{lang}, allergies : aucune alerte perdue sur {r[0]} noms traduits", r[0] > 1000 and not r[1], r))
        # la lecture mot à mot d'avant le 28/12 ne doit rien perdre : ses alertes restent toutes, sur les 4 bases. EXCEPTIONS : [nom, allergène], écrites ici, aucune pour l'instant
        EXCEPTIONS = []
        for c in ("FR", "US", "GB", "DE"):
          r = await pg.evaluate("""async ([c, X]) => { alSet(c); await alLoad(); await alMots(); if (I18N.contentReady) await I18N.contentReady; const P = PN().allergens, out = []; let n = 0; AL.foods.forEach(f => { const e = alNom(f.name); if (e === f.name) return; n++; const m = alFrMots(e), s = pnNorm(pnColle(e) + " " + (m !== e ? m : "")), v = pnJuge({ name: e }).al; P.filter(a => pnHit(s, a.w, a.x) && !v.includes(a.l) && !X.some(x => x[0] === e && x[1] === a.l)).forEach(a => out.push([e, a.l])); }); return [n, out.length, out.slice(0, 5)]; }""", [c, EXCEPTIONS]); out.append((f"{lang}, base {c} : la lecture mot à mot ne perd aucune alerte ({r[0]} noms)", r[0] > 1000 and not r[1], r))
      # fausses alertes corrigées le 28/12, et vraies alertes voisines qui doivent rester
      OUI = {"en": [("Pan-fried dumplings with wheat flour", "Gluten")], "es": [("Pan", "Gluten"), ("Pasta", "Gluten"), ("Port wine", "Sulfites"), ("Crackers integrales", "Gluten"), ("Queso fresco", "Lait"), ("Lasaña", "Gluten"), ("Espaguetis", "Gluten"), ("Mazapán", "coque"), ("Turrón", "coque"), ("Yoghurt", "Lait"), ("Rape", "oisson"), ("Huachinango", "oisson"), ("Crema", "Lait")], "de": [("Port wine", "Sulfites"), ("Cracker", "Gluten"), ("Gebäck", "Gluten"), ("Zwei Eier", "ufs"), ("Vollmilch", "Lait"), ("Molkeneiweiß", "Lait"), ("Milcheiweiß", "Lait"), ("Garnelensalat", "Crustac"), ("Erdnusssoße", "Arachides"), ("Käsekuchen", "Lait"), ("Käsekuchen", "Gluten"), ("Fischbrötchen", "oisson"), ("Fischbrötchen", "Gluten")], "it": [("Pasta", "Gluten"), ("Pane", "Gluten"), ("Port wine", "Sulfites"), ("Noci", "coque"), ("Cracker, whole wheat", "Gluten")]}
      NON = {"en": [("Beef mince, fried without fat (pan)", "Gluten"), ("Chicken breast, pan-fried", "Gluten")], "es": [("Chicken breast, pan-fried", "Gluten"), ("Eneldo, fresco", "Lait"), ("Queso de pasta blanda", "Gluten"), ("Crema de cacahuete", "Lait")], "de": [("Kohlrabi gebacken", "Gluten"), ("Alkoholfreier Cocktail", "ufs"), ("Baguette glutenfrei", "Gluten"), ("Buchweizen", "Gluten"), ("Kokosmilch", "Lait"), ("Butternusskürbis", "Lait"), ("Rinder-Oberschale, roh", "Lait"), ("Lachsschinken", "oisson"), ("Weinblätter, roh", "Sulfites"), ("Austernpilze, roh", "Mollusques")], "it": [("Pane senza glutine", "Gluten"), ("Pomodori, secchi al sole", "oisson"), ("Noce di cocco", "coque")]}
      for d, veut in ((OUI, True), (NON, False)):
        for nom, al in d.get(lang[:2], []):
          a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", nom); out.append((f"{lang}, allergie : « {nom} » {'→' if veut else 'sans'} {al}", any(al in x for x in a) == veut, a))
      # l'alerte se lit dans la langue de l'app (28/12) : aucun nom d'allergène, d'aliment évité ni de phrase en français
      if not lang.startswith("fr"):
        r = await pg.evaluate("""() => { const P = PN(), FR = /\\b(contient|manges?|allergènes|vérifier)\\b/i, bad = [], old = Store.get("profile", {}); const id = { Gluten: 1, Lupin: 1, Halal: 1, Miel: 1, Sulfites: 1, Soja: 1, Alcool: 0 };
          P.allergens.forEach(a => { const x = [pnContient([a.l]), pnRaison({ al: [a.l], av: [], doute: [] })]; x.forEach(s => { if (FR.test(s) || (!id[a.l] && s.toLowerCase().includes(a.l.toLowerCase()))) bad.push(s); }); if (t(a.l) === a.l && !id[a.l]) bad.push(a.l); });
          P.avoid.forEach(a => { Store.set("profile", Object.assign({}, old, { allergies: [], avoid: [a.id], diet: "vege", avoidTxt: "" })); const s = pnSummary(), i = s.toLowerCase(); if (/ne mange|végétarien/.test(i) || (!id[a.l] && i.includes(a.l.toLowerCase()))) bad.push(s); });
          Store.set("profile", Object.assign({}, old, { avoid: [], avoidTxt: "", diet: "tout", allergies: P.allergens.map(a => a.id) })); const s = pnSummary(); if (/fruits à coque|œufs|arachides/i.test(s)) bad.push(s);
          const w = pnWarn({ name: "Pain au lait" }), d = pnDoute({ doute: [AL.foods[0].name] }); if (FR.test(w.txt) || FR.test(d)) bad.push(w.txt, d);
          const e = document.createElement("div"); e.innerHTML = pnFoodTag({ name: "Pain au lait et aux œufs" }); document.body.appendChild(e); return new Promise(ok => setTimeout(() => { const v = e.textContent; e.remove(); Store.set("profile", old); if (/contient|lait|œuf/i.test(v)) bad.push(v); ok([bad, v]); }, 300)); }""")
        out.append((f"{lang} : l'alerte allergie est dans la langue de l'app", not r[0], r))
        # la « noisette » de beurre est une portion, pas le fruit : essai sur l'écran de la quantité
        r = await pg.evaluate("""() => { const f = AL.foods.find(x => /^Beurre/.test(x.name) && portionsFor(x).some(p => p[0] === "Noisette")); if (!f) return null; const e = document.createElement("div"); e.innerHTML = portionsFor(f).map(p => "<span>" + portionNom(p[0]) + "</span>").join(""); document.body.appendChild(e); return new Promise(ok => setTimeout(() => { const v = [...e.children].map(x => x.textContent); e.remove(); ok([v, t("Noisette")]); }, 300)); }""")
        veut = {"en": "Pat", "es": "Cuadrito" if lang == "es-MX" else "Trocito", "de": "Flöckchen", "it": "Fiocchetto"}.get(lang[:2]); out.append((f"{lang} : portion de beurre « {veut or 'Noisette'} », pas le fruit", bool(r) and (veut or "Noisette") in r[0] and (not veut or r[1] not in r[0]), r))
        # champ libre « Je ne mange pas » : le mot de la langue est compris, sinon on le dit
        LIBRE = {"en": [("peanuts", "Peanut butter"), ("fish", "Salmon"), ("tree nuts", "Almond"), ("olives", "Olive oil")], "es": [("pescado", "Salmón"), ("frutos secos", "Almendra"), ("cacahuetes", "Crema de cacahuete"), ("aceitunas", "Aceituna")], "de": [("Erdnüsse", "Erdnussbutter"), ("Erdnuss", "Erdnussbutter"), ("Fisch", "Lachs"), ("Nüsse", "Mandel"), ("Milch", "Käse"), ("Thunfisch", "Thunfisch")], "it": [("pesce", "Salmone"), ("arachidi", "Burro di arachidi"), ("frutta a guscio", "Mandorla"), ("latte", "Formaggio")]}
        for mot, alim in LIBRE.get(lang[:2], []):
          a = await pg.evaluate("([m, n]) => { const old = Store.get('profile', {}); Store.set('profile', Object.assign({}, old, { allergies: [], avoid: [], avoidTxt: m })); const r = [!!(pnFlags({ name: n }) || {}).av, pnInconnus()]; Store.set('profile', old); return r; }", [mot, alim]); out.append((f"{lang}, « Je ne mange pas » : « {mot} » range « {alim} » en bas", a[0] and not a[1], a))
        a = await pg.evaluate("() => { const old = Store.get('profile', {}); Store.set('profile', Object.assign({}, old, { allergies: [], avoid: [], avoidTxt: 'zzqwx' })); const r = [pnIncTxt(), viewProfilNut().includes('id=\"pnInc\"')]; Store.set('profile', old); return r; }"); out.append((f"{lang}, mot inconnu : l'app le dit, dans sa langue", "zzqwx" in a[0] and "reconnu" not in a[0] and a[1], a))
      if lang.startswith("en"):
        await pg.evaluate("async () => { alSet('US'); await alLoad(); }")
        for en, al in [("Fish sauce", "oisson"), ("Crackers, whole wheat", "Gluten"), ("Nuts, mixed", "coque")]:
          a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", en); out.append((f"{lang}, allergie : « {en} » → {al}", any(al in x for x in a), a))
      if lang.startswith("es"):
        for es, al in [("Mantequilla de cacahuete", "Arachides"), ("Crema de cacahuate", "Arachides"), ("Camarones", "Crustacés"), ("Gambas a la plancha", "Crustacés"), ("Queso manchego", "Lait"), ("Crema agria", "Lait"), ("Huevos revueltos", "ufs"), ("Macarrones", "Gluten"), ("Pan integral", "Gluten"), ("Salsa de soya", "Soja"), ("Mostaza", "Moutarde"), ("Nueces", "coque"), ("Anacardos", "coque"), ("Merluza", "oisson"), ("Boquerones", "oisson"), ("Apio", "leri"), ("Ajonjolí", "same"), ("Mejillones", "ollusque"), ("Ostiones", "ollusque"), ("Altramuces", "upin")]:
          a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", es); out.append((f"{lang}, allergie : « {es} » → {al}", any(al in x for x in a), a))
      if lang.startswith("de"):
        for de, al in [("Erdnussbutter", "Arachides"), ("Erdnüsse", "Arachides"), ("Garnelen", "Crustacés"), ("Krabben", "Crustacés"), ("Käse", "Lait"), ("Magerquark", "Lait"), ("Schlagsahne", "Lait"), ("Buttermilch", "Lait"), ("Rührei", "ufs"), ("Spiegelei", "ufs"), ("Eier", "ufs"), ("Vollkornbrot", "Gluten"), ("Brötchen", "Gluten"), ("Weizenmehl", "Gluten"), ("Spätzle", "Gluten"), ("Nudeln", "Gluten"), ("Haferflocken", "Gluten"), ("Sojasauce", "Soja"), ("Sojasoße", "Soja"), ("Senf", "Moutarde"), ("Walnüsse", "coque"), ("Haselnüsse", "coque"), ("Mandeln", "coque"), ("Cashewkerne", "coque"), ("Lachs", "oisson"), ("Thunfisch", "oisson"), ("Kabeljau", "oisson"), ("Forelle", "oisson"), ("Hering", "oisson"), ("Sellerie", "leri"), ("Sesam", "same"), ("Muscheln", "ollusq"), ("Tintenfisch", "ollusq"), ("Lupinenmehl", "upin"), ("Rotwein", "ulfit"), ("Erdbeerjoghurt", "Lait"), ("Kräuterbutter", "Lait"), ("Zwiebelbrot", "Gluten"), ("Apfelkuchen", "Gluten"), ("Räucherlachs", "oisson"), ("Fischstäbchen", "oisson")]:
          a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", de); out.append((f"{lang}, allergie : « {de} » → {al}", any(al in x for x in a), a))
        for de, al in [("Hafermilch", "Lait"), ("Kokosmilch", "Lait"), ("Leberkäse", "Lait"), ("Buchweizen", "Gluten"), ("Butternusskürbis", "coque"), ("Muskatnuss", "coque"), ("Reis", "Lait"), ("Hähnchenbrust", "ufs")]:  # mots qui ressemblent à un allergène
          a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", de); out.append((f"{lang}, pas de fausse alerte : « {de} » sans {al}", not any(al in x for x in a), a))
      if lang.startswith("it"):
        for it, al in [("Burro di arachidi", "Arachides"), ("Arachidi tostate", "Arachides"), ("Gamberetti", "Crustacés"), ("Gamberoni alla griglia", "Crustacés"), ("Scampi", "Crustacés"), ("Parmigiano grattugiato", "Lait"), ("Stracchino", "Lait"), ("Panna montata", "Lait"), ("Latte intero", "Lait"), ("Tiramisù", "Lait"), ("Uova strapazzate", "ufs"), ("Albume", "ufs"), ("Tagliatelle", "Gluten"), ("Penne", "Gluten"), ("Focaccia", "Gluten"), ("Grissini", "Gluten"), ("Pangrattato", "Gluten"), ("Farina 00", "Gluten"), ("Salsa di soia", "Soja"), ("Senape", "Moutarde"), ("Noci", "coque"), ("Nocciole", "coque"), ("Mandorle", "coque"), ("Anacardi", "coque"), ("Tonno", "oisson"), ("Alici", "oisson"), ("Branzino", "oisson"), ("Merluzzo", "oisson"), ("Sedano", "leri"), ("Tahina", "same"), ("Cozze", "ollusq"), ("Seppie", "ollusq"), ("Polpo", "ollusq"), ("Vongole", "ollusq"), ("Lupini", "upin"), ("Vino bianco", "ulfit"), ("Prosecco", "ulfit")]:
          a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", it); out.append((f"{lang}, allergie : « {it} » → {al}", any(al in x for x in a), a))
        for it, al in [("Latte di mandorla", "Lait"), ("Latte di cocco", "Lait"), ("Latte d'avena", "Lait"), ("Latte di soia", "Lait"), ("Grano saraceno", "Gluten"), ("Noce moscata", "coque"), ("Riso", "Gluten"), ("Petto di pollo", "ufs")]:  # mots qui ressemblent à un allergène
          a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", it); out.append((f"{lang}, pas de fausse alerte : « {it} » sans {al}", not any(al in x for x in a), a))
      # porc (halal) dans la langue, prix à la façon de la langue, exemple d'un champ traduit sans toucher à ce qui est tapé (28/12)
      for nom, veut in {"en": [("Carnitas", 1), ("Spare ribs", 1), ("Turkey ham", 0)], "es": [("Butifarra", 1), ("Torreznos", 1), ("Cochinita pibil", 1), ("Carnitas", 1), ("Pollo asado", 0)], "de": [("Kassler", 1), ("Eisbein", 1), ("Hackepeter", 1), ("Leberwurst", 1), ("Schweinebraten", 1), ("Geflügelwurst", 1), ("Rindersalami", 1), ("Putenschinken", 0)], "it": [("Strutto", 1), ("Prosciutto cotto", 1), ("Bresaola", 0)], "fr": [("Rillettes", 1), ("Jambon de dinde", 0)]}[lang[:2]]:
        a = await pg.evaluate("n => { const old = Store.get('profile', {}); Store.set('profile', Object.assign({}, old, { diet: 'halal' })); const r = (pnFlags({ name: n }) || {}).av || ''; Store.set('profile', old); return r; }", nom)
        out.append((f"{lang}, halal : « {nom} » {'→ porc' if veut else 'sans alerte'}", ("Porc" in a) == bool(veut), a))
      a = await pg.evaluate("X => X.map(x => i18nTr(x, I18N.chain, I18N.lang).replace(/[\u00a0\u202f]/g, ' '))", ["≈ 1,68 $MX", "1 234,50 €", "Pour ta semaine · ≈ 46 $MX", "3 € · 2 £GB"])
      w = {"fr-FR": ["≈ 1,68 $MX", "1 234,50 €", "Pour ta semaine · ≈ 46 $MX", "3 € · 2 £GB"], "es-MX": ["≈ $1.68", "€1,234.50", "Para tu semana · ≈ $46", "€3 · £2"], "en-US": ["≈ MX$1.68", "€1,234.50", "For your week · ≈ MX$46", "€3 · £2"], "de-DE": ["≈ 1,68 MX$", "1.234,50 €", "Für deine Woche · ≈ 46 MX$", "3 € · 2 £"]}.get(lang)
      if w: out.append((f"{lang} : prix à la façon de la langue", a == w, a))
      a = await pg.evaluate("async () => { const i = document.createElement('input'); i.placeholder = 'Rechercher'; i.value = 'Poulet'; document.body.append(i); await new Promise(r => setTimeout(r, 250)); const r = [i.placeholder, i.value]; i.remove(); return r; }")
      out.append((f"{lang} : l'exemple d'un champ est traduit, pas ce qui est tapé", (a[0] == "Rechercher") == lang.startswith("fr") and a[1] == "Poulet", a))
      # « Créer ma diète » : ce qui vient du profil est dans la langue de l'app ; « Ei » (2 lettres) compte en allemand (28/12)
      a = await pg.evaluate("""async () => { const old = Store.get('profile', {}), tab = S.tab; Store.set('profile', { diet: 'halal', allergies: PN().allergens.map(a => a.id), avoid: PN().avoid.map(a => a.id) }); S.dt = null; S.tab = 'diete';
        const e = document.createElement('div'); e.innerHTML = viewDiete(); document.body.append(e); await new Promise(r => setTimeout(r, 400)); const r = e.innerText; e.remove(); Store.set('profile', old); S.dt = null; S.tab = tab; return r; }""")
      bas = a.lower(); fr = [x for x in ("sans :", "allergie\n" if lang != "de-DE" else "sans :", "sexe", "taille", "poids", "lait,", "fruits à coque", "il manque") if x in bas]
      out.append((f"{lang} : « Créer ma diète », profil {'en français' if lang.startswith('fr') else 'traduit'}", len(fr) >= 6 if lang.startswith("fr") else not fr, (fr, a[:600])))
      if lang.startswith("de"):
        a = await pg.evaluate("() => { const old = Store.get('profile', {}); Store.set('profile', Object.assign({}, old, { allergies: [], avoid: [], avoidTxt: 'Ei' })); const r = [(pnFlags({ name: 'Rührei' }) || {}).av || '', (pnFlags({ name: 'Reis' }) || {}).av || '', pnIncTxt()]; Store.set('profile', old); return r; }")
        out.append((f"{lang} : « Ei » dans « Je ne mange pas » compte", bool(a[0]) and not a[1] and not a[2], a))
      await pg.evaluate("async () => { alSet('FR'); await alLoad(); }")  # base fixée : une étape d'avant efface le pays du profil
      # liste de la 2e vérification (28/12) : fausses alertes parties, vraies alertes gardées, mots justes sans « Mot pas reconnu »
      for nom, oui, non in {"es": [("Colinabo", "", "oisson"), ("Leche de soya", "Soja", "Lait"), ("Trigo sarraceno", "", "Gluten"), ("Colín", "oisson", ""), ("Alioli", "ufs", ""), ("Salsa Perrins", "oisson", ""), ("Ensalada griega", "Lait", ""), ("Jerez", "ulfites", ""), ("Cava", "ulfites", ""), ("Piñones", "coque", "")], "de": [("Weinbergschnecken", "ollusques", "Sulfites"), ("Nuss-Schnecken", "coque", "ollusques"), ("Süßlupinen", "Lupin", ""), ("Filoteig", "Gluten", ""), ("Kräcker", "Gluten", ""), ("Windbeutel", "Gluten", ""), ("Zaziki", "Lait", ""), ("Worcestersauce", "oisson", "")], "en": [("Soy milk", "Soja", "Lait"), ("Crabsticks", "oisson", ""), ("Cream puff", "Gluten", ""), ("Sherry", "ulfites", "")],
                            "it": [("Piadina", "Gluten", ""), ("Toast", "Lait", ""), ("Cuscus", "Gluten", ""), ("Capesante", "ollusques", ""), ("Noccioline", "Arachides", ""), ("Sarde in saor", "oisson", ""), ("Bignè", "Gluten", ""), ("Insalata greca", "Lait", "")]}.get(lang[:2], []):
        a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", nom); out.append((f"{lang} : « {nom} »" + (f" → {oui}" if oui else "") + (f", sans {non}" if non else ""), (not oui or any(oui in x for x in a)) and not (non and any(non in x for x in a)), a))
      if not lang.startswith("fr"):
        a = await pg.evaluate("L => { const old = Store.get('profile', {}); const r = L.filter(m => { Store.set('profile', { avoidTxt: m }); return pnInconnus().length; }); Store.set('profile', old); return r; }", {"es": ["coles de Bruselas", "cilantro", "kiwi", "picante"], "en": ["goat cheese", "kiwi", "spicy", "cilantro"], "de": ["Kiwi", "Koriander", "Ziegenkäse"], "it": ["kiwi", "coriandolo", "piccante"]}[lang[:2]])
        out.append((f"{lang} : aucun mot juste dit « pas reconnu »", not a, a))
        a = await pg.evaluate("[i18nTr('46 kcal · P 3.3 · G 4.8 · L 3.6 /100 g · récent · ', I18N.chain, I18N.lang), portionNom('Moyenne'), i18nTr('Restauré : 3 ajoutés · 1 remplacé', I18N.chain, I18N.lang)]")
        out.append((f"{lang} : ligne d'un aliment avec alerte, portion moyenne et restauration traduites", "récent" not in a[0] and " L " not in a[0] and a[1] in ("Medium", "Mediana", "Mittel", "Media") and "remplacé" not in a[2] and "ajouté" not in a[2], a))
      # exclusions ajoutées le 28/12 : le lait de soja garde son alerte soja, « trigo » seul garde le gluten, « Süßlupinen » le lupin, dans toutes les langues
      a = await pg.evaluate("() => { const old = Store.get('profile', {}); Store.set('profile', { allergies: PN().allergens.map(a => a.id) }); const r = ['Leche de soya', 'Soy milk', 'Trigo', 'Süßlupinen'].map(n => ((pnFlags({ name: n }) || { al: [] }).al).join('+')); Store.set('profile', old); return r; }")
      veut = ["Soja", "Soja", "Gluten", "Lupin"]; ici = [i for i in range(4) if i != 1 or lang.startswith("en")]
      out.append((f"{lang} : soja, gluten et lupin gardés malgré les exclusions", all(veut[i] in a[i] for i in ici), a))
      # une traduction ne cache jamais un allergène, seule ou dans un plat (« crème de sésame » lue « purée de sésame » perdait le lait, 28/12) : chaque nom garde tous ces allergènes
      PLATS = {"en": [("Sesame cream", "Lait Sésame"), ("Sesame cream pie", "Lait Sésame"), ("Sesame cream puff", "Lait Sésame"), ("Pasta with sesame cream sauce", "Lait Sésame"), ("Sesame butter cookies", "Lait Sésame"), ("Sesame butter chicken", "Lait Sésame"), ("Sesame butter noodles", "Lait Sésame"), ("Milk chocolate cake", "Lait"), ("Milk chocolate", "Lait"), ("Pancakes", "Gluten"), ("Custard tart", "Lait ufs"), ("Plant-based milk", "Gluten Soja coque")],
               "es": [("Crema de sésamo", "Lait Sésame"), ("Tarta de crema de sésamo", "Lait Sésame"), ("Pay de crema de sésamo", "Lait Sésame"), ("Pasta con crema de sésamo", "Lait Sésame"), ("Bollo relleno de crema de sésamo", "Lait Sésame"), ("Soba de trigo sarraceno", "Gluten"), ("Blinis de trigo sarraceno", "Gluten"), ("Bizcocho de trigo sarraceno", "Gluten"), ("Magdalenas de trigo sarraceno", "Gluten"), ("Tallarines de trigo sarraceno", "Gluten"), ("Masa de trigo sarraceno", "Gluten"), ("Empanada de trigo sarraceno", "Gluten"), ("Base de trigo sarraceno", "Gluten"), ("Bollo de manteca de cerdo", "Lait"), ("Tarta de crema de avellanas", "Lait coque"), ("Tarta de crema de almendra", "Lait coque"), ("Panqueques", "Gluten"), ("Hot cakes", "Gluten"), ("Natillas", "Lait ufs")],
               "de": [("Kuchen mit Nuss-Nougat-Creme", "Lait coque"), ("Vollmilchschokolade", "Lait"), ("Pfannkuchen", "Gluten"), ("Eierkuchen", "Gluten ufs"), ("Pflanzendrink", "Gluten Soja coque")],
               "it": [("Crema di sesamo", "Lait Sésame"), ("Torta alla crema di sesamo", "Lait Sésame"), ("Cornetto con crema di sesamo", "Lait Sésame"), ("Pasta con crema di sesamo", "Lait Sésame"), ("Crema spalmabile alle nocciole", "Lait coque"), ("Cornetto con crema di nocciole", "Lait coque"), ("Torta con crema di mandorle", "Lait coque"), ("Pancake", "Gluten")]}
      for nom, veut in PLATS.get(lang[:2], []):
        a = await pg.evaluate("n => { const old = Store.get('profile', {}); Store.set('profile', { allergies: PN().allergens.map(a => a.id) }); const r = (pnFlags({ name: n }) || { al: [] }).al; Store.set('profile', old); return r; }", nom)
        out.append((f"{lang} : « {nom} » garde {veut}", all(any(v in x for x in a) for v in veut.split()), a))
      # « Je ne mange pas de porc / de viande » : un jambon de dinde seul est exclu, dans un plat l'alerte reste ; le chevreuil est une viande (28/12)
      for g, nom, veut in {"en": [("porc", "Turkey ham and cheese", True), ("porc", "Turkey ham", False)], "de": [("porc", "Brot mit Putenschinken", True), ("viande", "Rehkeule", True)]}.get(lang[:2], []):
        a = await pg.evaluate("([g, n]) => { const old = Store.get('profile', {}); Store.set('profile', { avoid: [g] }); const r = !!(pnFlags({ name: n }) || {}).av; Store.set('profile', old); return r; }", [g, nom])
        out.append((f"{lang}, sans {g} : « {nom} » {'alerte' if veut else 'sans alerte'}", a == veut, a))
      # lait de soja dans un plat : même résultat que le même plat en français
      if lang[:2] in ("en", "es"):
        L = {"en": ["Soy milk pancakes", "Soy milk custard", "Soy milk ice cream"], "es": ["Pastel de leche de soya", "Flan de leche de soya", "Helado de leche de soya"]}[lang[:2]]
        a = await pg.evaluate("L => { const old = Store.get('profile', {}); Store.set('profile', { allergies: PN().allergens.map(a => a.id) }); const r = L.map(n => ((pnFlags({ name: n }) || { al: [] }).al).includes('Lait')); Store.set('profile', old); return r; }", L)
        out.append((f"{lang} : lait de soja dans un plat, comme en français (crêpe non, flan et glace oui)", a == [False, True, True], a))
      # rang des mots simples : jamais plus bas que dans la version en ligne du 28/12, même quand la base écrit l'aliment au pluriel (« Apples, raw »)
      for base, q, veut, rang in {"en-US": [("US", "apple", "Apples?,", 1), ("US", "orange", "Oranges?,", 1), ("US", "egg", "Eggs?,", 2), ("US", "onion", "Onions?,", 2), ("US", "tomato", "Tomato(es)?,", 4), ("US", "honey", "Honey$", 1)], "en-GB": [("GB", "apple", "Apples?,", 1), ("GB", "banana", "Bananas?,", 1), ("GB", "egg", "Eggs?,", 1), ("GB", "onion", "Onions?,", 1), ("GB", "tomato", "Tomato(es)?,", 2), ("GB", "orange", "Oranges?,", 2)], "es-ES": [("FR", "judías", "Judía verde", 1), ("FR", "manzana", "Manzana,", 1)], "es-MX": [("US", "manzana", "Manzanas?,", 1)]}.get(lang, []):
        a = await pg.evaluate("async ([c, q]) => { alSet(c); await alLoad(); const old = Store.get('profile', {}); Store.set('profile', {}); const r = searchFoods(q).slice(0, 6).map(f => alNom(f.name)); Store.set('profile', old); return r; }", [base, q])
        out.append((f"{lang}, base {base} : « {q} », l'aliment simple au rang {rang} au plus", any(re.match(veut, x) for x in a[:rang]), a))
      # un signe entre deux mots : l'alerte reste (« Spaghetti, squash » perdait le gluten, 28/12)
      for nom, oui in {"en": [("Spaghetti, squash, garlic", "Gluten"), ("Spaghetti & squash with pesto", "Gluten"), ("Spaghetti + squash", "Gluten"), ("Baked spaghetti squash with breadcrumbs", "Gluten"), ("Sesame, butter", "Lait")],
                       "it": [("Zucca, spaghetti e pancetta", "Gluten"), ("Zucca (spaghetti)", "Gluten"), ("Crema, di sesamo", "Sésame"), ("Fregola sarda", "Gluten")], "es": [("Trigo, sarraceno", "Gluten"), ("Café con leche, de soya", "Lait"), ("Pan de trigo sarraceno", "Gluten"), ("Crepa de trigo sarraceno, natural, suave, envasada", "Gluten")]}.get(lang[:2], []):
        a = await pg.evaluate("n => { const old = Store.get('profile', {}); Store.set('profile', { allergies: PN().allergens.map(a => a.id) }); const r = (pnFlags({ name: n }) || { al: [] }).al; Store.set('profile', old); return r; }", nom)
        out.append((f"{lang} : « {nom} » garde {oui}", any(oui in x for x in a) and not (nom == "Fregola sarda" and any("oisson" in x for x in a)), a))
      # le nom affiché exact passe avant un mot traduit qui lui ressemble (« Milch » : du lait, pas du lait de coco, 28/12) ; profil sans allergie, sinon le lait descend exprès dans la liste
      for q, non in {"de": [("Milch", "Laitue"), ("Milch", "coco"), ("Butter", "ourge"), ("Butter", "cacah"), ("Zucker", "patate")], "es": [("leche", "Laitue"), ("helado", "arron"), ("mantequilla", "ourge"), ("manzana", "terre"), ("uva", "sec"), ("harina", "ortilla"), ("helado", "eau")], "it": [("latte", "Laitue"), ("burro", "ourge"), ("gelato", "arron"), ("mela", "terre"), ("uva", "sec"), ("sale", "romage"), ("banana", "lantain"), ("gelato", "eau")]}.get(lang[:2], []):
        a = await pg.evaluate("async q => { alSet('FR'); await alLoad(); const old = Store.get('profile', {}); Store.set('profile', {}); const r = searchFoods(q).slice(0, 4).map(f => f.name + ' = ' + alNom(f.name)); Store.set('profile', old); return r; }", q); out.append((f"{lang}, « {q} » : 1er résultat sans « {non} »", bool(a) and non not in a[0], a))
      # « Je ne mange pas », mots courts : le mot tapé se lit dans le nom traduit, sa traduction dans le nom français (« ajo » marquait « ajouté », 28/12)
      for mot, oui, non in {"es": [("ajo", "Pollo al ajo", "ajonjolí")], "de": [("Aal", "Aalfilet", ""), ("Reh", "Rehkeule", "")], "it": [("aglio", "Pollo all'aglio", "")], "en": [("garlic", "Garlic bread", "")]}.get(lang[:2], []):
        a = await pg.evaluate("""async ([m, o, n]) => { alSet('FR'); await alLoad(); const old = Store.get('profile', {}); Store.set('profile', { avoidTxt: m }); const r = [!!pnFlags({ name: o }), !!n && !!pnFlags({ name: n }), AL.foods.filter(f => pnFlags(f)).length]; Store.set('profile', old); return r; }""", [mot, oui, non])
        out.append((f"{lang}, « Je ne mange pas » : « {mot} » compte, sans faux ({a[2]} aliments)", a[0] and not a[1] and 0 < a[2] < 20, a))
      if not lang.startswith("fr"):
        a = await pg.evaluate("['hier', 'fait hier', \"fait aujourd'hui\", '3 séances · 4 j / semaine · ~55 min', 'Tour de taille (nombril) -1 cm'].filter(x => { const y = i18nTr(x, I18N.chain, I18N.lang); return y === x || /semaine|taille|séance/.test(y); })")
        out.append((f"{lang} : « hier », « j / semaine » et tour de taille traduits", not a, a))
      out.append((f"{lang} : aucune erreur", not errs, errs)); await cx.close(); return out
    sem = asyncio.Semaphore(3)  # 3 langues à la fois : au-delà, le PC est saturé et les pages expirent
    async def lot(l):
      async with sem: return await one(l)
    for o in await asyncio.gather(*[lot(l) for l in ("fr-FR", "en-US", "en-GB", "es-ES", "es-MX", "de-DE", "it-IT")]):
      for x in o: check(*x)
    await b.close()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs"); sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
