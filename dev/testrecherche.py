# Recherche d'aliments et d'exercices dans toutes les langues, et avec des fautes de frappe (27/12).
# Lancer depuis dev/ après build.py --local : python3 testrecherche.py
import asyncio, json, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "tools"))
from i18n_page import CHROME, open_app
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + ("" if cond else f"  ({info})"))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# (langue de l'appli, pays des aliments, recherche, mot attendu dans un des 5 premiers noms français, pourquoi)
FOOD = [
  ("fr-FR", "FR", "poulet", "poulet", "français : rien ne change"), ("fr-FR", "FR", "riz blanc", "riz blanc", "français, deux mots"),
  ("fr-FR", "FR", "poullet", "poulet", "faute de frappe"), ("fr-FR", "FR", "yaourth nature", "yaourt", "faute de frappe, deux mots"), ("fr-FR", "FR", "brocolli", "brocoli", "lettre doublée"),
  ("fr-FR", "FR", "chicken breast", "poulet", "anglais dans l'appli en français"), ("fr-FR", "FR", "pechuga de pollo", "poulet", "espagnol dans l'appli en français"),
  ("fr-FR", "FR", "kartoffel", "pomme de terre", "allemand"), ("fr-FR", "FR", "hähnchenbrust", "poulet", "allemand avec accent"), ("fr-FR", "FR", "frango", "poulet", "portugais"), ("fr-FR", "FR", "formaggio", "fromage", "italien"), ("fr-FR", "FR", "aardappel", "pomme de terre", "néerlandais"),
  ("fr-FR", "ES", "pollo", "poulet", "pays Espagne"), ("fr-FR", "ES", "arroz blanco", "riz blanc", "pays Espagne, deux mots"),
  ("en-US", "US", "chicken breast", "poulet", "base américaine en anglais"), ("en-US", "US", "chiken breast", "poulet", "anglais avec une faute"), ("en-US", "US", "ground beef", "haché", "viande hachée US"), ("en-US", "US", "oatmeal", "avoine", "flocons d'avoine"),
  ("es-ES", "ES", "pechuga de pollo", "poulet", "espagnol"), ("es-ES", "ES", "arroz blanco", "riz", "espagnol"), ("es-ES", "ES", "camarones", "crevette", "pluriel espagnol"), ("es-MX", "US", "crema de cacahuate", "cacah", "mot du Mexique"),
  ("de-DE", "DE", "hähnchenbrust", "poulet", "allemand"), ("de-DE", "DE", "haferflocken", "avoine", "allemand"), ("de-DE", "DE", "magerquark", "fromage blanc", "allemand"), ("de-DE", "DE", "kartofeln", "pomme", "allemand avec une faute"), ("de-DE", "FR", "vollkornbrot", "pain", "base française en allemand"),
  ("en-US", "FR", "chicken breast", "poulet", "base française en anglais"), ("en-US", "FR", "poulet", "poulet", "français dans l'appli en anglais"), ("en-US", "FR", "raisin", "raisin sec", "« raisin » en anglais = raisin sec"),
  ("en-GB", "FR", "courgette", "courgette", "mot britannique"), ("en-GB", "FR", "minced beef", "boeuf", "viande hachée UK")]
# recherche d'exercice : mot attendu dans un des 5 premiers noms français
EXO = [("fr-FR", "kniebeuge", "squat"), ("de-DE", "bankdrücken", "développé couché"), ("de-DE", "kreuzheben", "soulevé de terre"), ("de-DE", "klimmzüge", "traction"), ("de-DE", "latzug", "tirage"), ("fr-FR", "bankdrücken", "développé couché"), ("fr-FR", "press banca", "développé couché"), ("fr-FR", "supino reto", "développé couché"), ("fr-FR", "sentadilla", "squat"), ("fr-FR", "peso muerto", "soulevé de terre"), ("en-US", "dominadas", "traction"), ("fr-FR", "stacco da terra", "soulevé de terre"), ("fr-FR", "kniebuige", "squat"), ("fr-FR", "devloppe couche", "développé couché"), ("fr-FR", "bench press", "développé couché"), ("en-US", "bench press", "développé couché"), ("en-US", "bech press", "développé couché"), ("en-US", "développé couché", "développé couché"), ("en-US", "pull up", "traction"), ("en-GB", "press up", "pompe"), ("en-US", "rdl", "roumain"), ("en-US", "lat pulldown", "tirage vertical")]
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
      if lang.startswith("es"):
        for es, al in [("Mantequilla de cacahuete", "Arachides"), ("Crema de cacahuate", "Arachides"), ("Camarones", "Crustacés"), ("Gambas a la plancha", "Crustacés"), ("Queso manchego", "Lait"), ("Crema agria", "Lait"), ("Huevos revueltos", "ufs"), ("Macarrones", "Gluten"), ("Pan integral", "Gluten"), ("Salsa de soya", "Soja"), ("Mostaza", "Moutarde"), ("Nueces", "coque"), ("Anacardos", "coque"), ("Merluza", "oisson"), ("Boquerones", "oisson"), ("Apio", "leri"), ("Ajonjolí", "same"), ("Mejillones", "ollusque"), ("Ostiones", "ollusque"), ("Altramuces", "upin")]:
          a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", es); out.append((f"{lang}, allergie : « {es} » → {al}", any(al in x for x in a), a))
      if lang.startswith("de"):
        for de, al in [("Erdnussbutter", "Arachides"), ("Erdnüsse", "Arachides"), ("Garnelen", "Crustacés"), ("Krabben", "Crustacés"), ("Käse", "Lait"), ("Magerquark", "Lait"), ("Schlagsahne", "Lait"), ("Buttermilch", "Lait"), ("Rührei", "ufs"), ("Spiegelei", "ufs"), ("Eier", "ufs"), ("Vollkornbrot", "Gluten"), ("Brötchen", "Gluten"), ("Weizenmehl", "Gluten"), ("Spätzle", "Gluten"), ("Nudeln", "Gluten"), ("Haferflocken", "Gluten"), ("Sojasauce", "Soja"), ("Sojasoße", "Soja"), ("Senf", "Moutarde"), ("Walnüsse", "coque"), ("Haselnüsse", "coque"), ("Mandeln", "coque"), ("Cashewkerne", "coque"), ("Lachs", "oisson"), ("Thunfisch", "oisson"), ("Kabeljau", "oisson"), ("Forelle", "oisson"), ("Hering", "oisson"), ("Sellerie", "leri"), ("Sesam", "same"), ("Muscheln", "ollusq"), ("Tintenfisch", "ollusq"), ("Lupinenmehl", "upin"), ("Rotwein", "ulfit"), ("Erdbeerjoghurt", "Lait"), ("Kräuterbutter", "Lait"), ("Zwiebelbrot", "Gluten"), ("Apfelkuchen", "Gluten"), ("Räucherlachs", "oisson"), ("Fischstäbchen", "oisson")]:
          a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", de); out.append((f"{lang}, allergie : « {de} » → {al}", any(al in x for x in a), a))
        for de, al in [("Hafermilch", "Lait"), ("Kokosmilch", "Lait"), ("Leberkäse", "Lait"), ("Buchweizen", "Gluten"), ("Butternusskürbis", "coque"), ("Muskatnuss", "coque"), ("Reis", "Lait"), ("Hähnchenbrust", "ufs")]:  # mots qui ressemblent à un allergène
          a = await pg.evaluate("n => (pnFlags({ name: n }) || { al: [] }).al", de); out.append((f"{lang}, pas de fausse alerte : « {de} » sans {al}", not any(al in x for x in a), a))
      out.append((f"{lang} : aucune erreur", not errs, errs)); await cx.close(); return out
    for o in await asyncio.gather(*[one(l) for l in ("fr-FR", "en-US", "en-GB", "es-ES", "es-MX", "de-DE")]):
      for x in o: check(*x)
    await b.close()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs"); sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
