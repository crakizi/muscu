# Frigo et base d'aliments (correctif après le lot L2 Nutrition, 18/12) : un aliment rangé au frigo sous l'ancien nom de l'app
# (« Blanc de poulet (cuit) », un des 86 anciens) est retiré quand on note la fiche de la base correspondante
# (« Poulet, filet sans peau grillé/poêlé », dev/tools/aliments_corresp.json), et l'inverse. Rien n'est renommé dans les données.
# Cas : ajout d'un aliment, « Copier hier », favori, recette, préparation (batch), pont de l'iPhone (pantryUse).
# Lancer depuis dev/ après build.py --local : python3 testfrigonoms.py
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8977"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
CORR = json.load(open(f"{D}/tools/aliments_corresp.json", encoding="utf-8"))["aliments"]
PAIRS = [(a["nom"], a["nom_nouveau"]) for a in CORR if a.get("nom_nouveau")]

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
  time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR")
      pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
        except Exception as e: return f"ERREUR {str(e)[:160]}"
      async def A(x): await pg.evaluate(f"(() => {{ {x}; }})()")
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload()
      t = time.time()
      while time.time() - t < 12 and await J("AL.state") not in ("ok", "err", "off"): await pg.wait_for_timeout(100)
      check("base d'aliments chargée (France)", await J("AL.state") == "ok" and await J("AL.pays") == "FR", await J("AL.state"))
      fr = lambda items: f"Store.set('fridge', {{ items: {json.dumps(items, ensure_ascii=False)} }})"
      qty = lambda n: J(f"(pantryList().find(i => i.name === {json.dumps(n, ensure_ascii=False)}) || {{ qty: 0 }}).qty")

      # 1. les 83 paires : fiche de la base → ancien nom au frigo, et ancien nom → fiche au frigo
      bad1, bad2 = [], []
      for old, new in PAIRS:
        await A(fr([{"id": "x", "name": old, "qty": 500, "unit": "g", "zone": "frigo"}]))
        if not await J(f"!!fridgeConsume({json.dumps(new, ensure_ascii=False)}, 100)") or await qty(old) != 400: bad1.append(old)
        await A(fr([{"id": "y", "name": new, "qty": 500, "unit": "g", "zone": "frigo"}]))
        if not await J(f"!!fridgeConsume({json.dumps(old, ensure_ascii=False)}, 100)") or await qty(new) != 400: bad2.append(new)
      check(f"fiche notée → l'ancien nom au frigo est retiré ({len(PAIRS)} aliments)", not bad1, bad1[:5])
      check(f"ancien nom noté → la fiche au frigo est retirée ({len(PAIRS)} aliments)", not bad2, bad2[:5])
      check("  … avant le correctif, il en manquait (ex. blanc de poulet ↔ filet de poulet)", await J("(() => { const s = alSameFood; alSameFood = () => []; " + fr([{"id": "x", "name": "Blanc de poulet (cuit)", "qty": 500, "unit": "g"}]) + "; const r = fridgeConsume('Poulet, filet sans peau grillé/poêlé', 100); alSameFood = s; return r; })()") is None)

      # 2. ce qui ne doit pas bouger : un autre aliment, les noms (frigo et journal)
      await A(fr([{"id": "a", "name": "Riz blanc (cuit)", "qty": 600, "unit": "g"}, {"id": "b", "name": "Pomme", "qty": 4, "unit": "pc", "gPerPc": 150}]))
      check("autre aliment : rien de retiré", await J("fridgeConsume('Boeuf, steak haché 5% MG cru', 100)") is None and await qty("Riz blanc (cuit)") == 600)
      await J("fridgeConsume('Pomme, chair et peau, crue', 150)")
      check("à la pièce : 1 pomme (150 g) retirée sous l'ancien nom « Pomme »", await qty("Pomme") == 3)
      check("les noms du frigo ne changent pas", await J("pantryList().map(i => i.name)") == ["Riz blanc (cuit)", "Pomme"])
      check("pantryHas (autres modules, pont iPhone) trouve la fiche", await J("pantryHas('Riz blanc, cuit, sans sel ajouté')") is True)
      check("pantryUse (pont iPhone) retire sous l'ancien nom", await J("!!pantryUse('Riz blanc, cuit, sans sel ajouté', 100)") and await qty("Riz blanc (cuit)") == 500)

      # 3. les chemins de l'app : ajout, Copier hier, favori, recette, préparation
      await A(fr([{"id": "c", "name": "Blanc de poulet (cuit)", "qty": 1000, "unit": "g"}, {"id": "d", "name": "Riz blanc (cuit)", "qty": 1000, "unit": "g"}]))
      await A("S.day = todayKey(); Store.set('d-' + todayKey(), { entries: [], acts: [] }); render(); resetAdd(''); S.add.sel = AL.byName.get('Poulet, filet sans peau grillé/poêlé'); S.add.g = 150; openSheet(addSheet); const gi = $('#gIn'); if (gi) gi.value = 150")
      await pg.wait_for_timeout(150)
      await A("ACT.selAdd()"); await pg.wait_for_timeout(100)
      ent = await J("day(todayKey()).entries.filter(e => e.src !== 'huile').map(e => e.name)") # huile de cuisson (19/12) : sa propre ligne, testée dans testhuile.py
      check("ajout d'une fiche : noté sous le nom de la fiche, 150 g retirés du frigo", ent == ["Poulet, filet sans peau grillé/poêlé"] and await qty("Blanc de poulet (cuit)") == 850, (ent, await qty("Blanc de poulet (cuit)")))
      y = "addDays(todayKey(), -1)"
      await A(f"Store.set('d-' + {y}, {{ entries: [makeEntry(AL.byName.get('Riz blanc, cuit, sans sel ajouté'), 200, 'Déjeuner'), makeEntry(AL.byName.get('Poulet, filet sans peau grillé/poêlé'), 100, 'Déjeuner')], acts: [] }}); render()")
      await A("ACT.copyYesterday()"); await pg.wait_for_timeout(100)
      check("« Copier hier » : riz (200 g) et poulet (100 g) retirés sous les anciens noms", await qty("Riz blanc (cuit)") == 800 and await qty("Blanc de poulet (cuit)") == 750, (await qty("Riz blanc (cuit)"), await qty("Blanc de poulet (cuit)")))
      await A("Store.set('favs', { items: [{ id: 'f1', name: 'Midi', entries: [{ name: 'Riz blanc, cuit, sans sel ajouté', g: 150, per100: { kcal: 130, p: 3, c: 28, f: 0 } }] }] }); resetAdd(''); ACT.addFav({ dataset: { v: 'f1' } })")
      check("favori : 150 g de riz retirés sous l'ancien nom", await qty("Riz blanc (cuit)") == 650, await qty("Riz blanc (cuit)"))
      await A("Store.set('recipes', { items: [] })")
      n = await J("entriesConsume([{ name: 'Riz blanc, cuit, sans sel ajouté', g: 50, src: '' }, { name: 'Poulet, filet sans peau grillé/poêlé', g: 50, src: 'batch' }])")
      check("lignes copiées (entriesConsume) : portion de batch jamais retirée deux fois", n == 1 and await qty("Riz blanc (cuit)") == 600 and await qty("Blanc de poulet (cuit)") == 750, (n, await qty("Riz blanc (cuit)")))
      check("journal : les noms notés ne changent pas", await J("day(todayKey()).entries.filter(e => e.src !== 'huile').map(e => e.name).sort()") == sorted(["Poulet, filet sans peau grillé/poêlé", "Riz blanc, cuit, sans sel ajouté", "Poulet, filet sans peau grillé/poêlé", "Riz blanc, cuit, sans sel ajouté"]))

      # 4. base pas encore chargée (ou pays États-Unis) : comme avant, rien ne casse
      st = await J("(() => { const s = AL.state; AL.state = 'loading'; const r = alSameFood('Riz blanc, cuit, sans sel ajouté'); AL.state = s; return r; })()")
      check("base pas encore là : pas d'autre nom, pas d'erreur", st == [])
      # 5. rayon deviné : « bœuf » n'est pas un œuf, « veau » et « poireau » ne sont pas de l'eau
      ry = await J("['Bœuf haché 5%','Œufs','Rôti de veau','Poireau','Eau minérale','Gâteau'].map(guessCat)")
      check("rayon deviné : bœuf et veau en viande, poireau en légume, eau en boisson", ry == ["viande", "oeufs", "viande", "legume", "boisson", "autre"], ry)
      ra = await J("[\"Huile d'olive\",'Sel','Farine','Bœuf haché','Tomates','Papier cuisson'].map(czAisle)")
      check("courses : huile, sel et farine en épicerie, le reste ne bouge pas", ra == ["epicerie", "epicerie", "epicerie", "viande", "fl", "autre"], ra)
      check("aucune erreur de page", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)" + (f" : {RES['bad']}" if RES["bad"] else ""))
  raise SystemExit(1 if RES["bad"] else 0)

asyncio.run(main())
