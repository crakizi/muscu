# Base d'aliments dans l'app (lot L2 Nutrition, 18/12) : dev/src/aliments.js + dev/aliments/*.json (lot L1).
# 1) moteur : chargement une fois (IndexedDB), une fiche par aliment et par état, source, anciens noms, rien ne se perd,
#    pays France / États-Unis / Espagne (« pollo » trouve le poulet), secours des 86 aliments sans réseau ;
# 2) écran web : recherche « riz » (pastilles CRU / CUIT), fiche avec « Source : … », bouton « Produits de marque (en ligne) »,
#    Profil nutrition › « Pays des aliments » et « Sources des données » ;
# 3) hors ligne : rechargement sans réseau (fichiers bloqués), et version publiée (dist, service worker) en mode avion.
# Lancer depuis dev/ après build.py --local (et build.py --pwa pour la partie 3) : python3 testaliments.py
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8961")); SH = os.environ.get("SH", f"{D}/shots/aliments/"); os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
PARTS = os.environ.get("PARTS", "moteur,ecran,horsligne").split(",")
FR = json.load(open(f"{D}/aliments/fr.json", encoding="utf-8"))

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
  srv2 = subprocess.Popen(["python3", "-m", "http.server", str(PORT + 1), "--bind", "127.0.0.1"], cwd=f"{D}/dist", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) if os.path.isdir(f"{D}/dist") and "horsligne" in PARTS else None
  time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR")
      pg = await ctx.new_page(); errs = []; reqs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      pg.on("request", lambda r: reqs.append(r.url) if "/aliments/" in r.url else None)
      async def J(x, page=None):
        try: return json.loads(await (page or pg).evaluate(f"JSON.stringify({x})"))
        except Exception as e: return f"ERREUR {str(e)[:160]}"
      async def A(x): await pg.evaluate(f"(() => {{ {x}; }})()")
      async def ready(page=None, ms=12000):
        t = time.time()
        while time.time() - t < ms / 1000:
          st = await J("AL.state", page)
          if st in ("ok", "err", "off"): return st
          await (page or pg).wait_for_timeout(100)
        return await J("AL.state", page)
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()")
      # un jour déjà noté avec un ancien aliment (avant la base) : il doit garder ses valeurs
      await A("Store.set('d-2026-12-01', { entries: [makeEntry(FOODS_BASE[6], 150, 'Déjeuner')], acts: [] }); saveMyFood({ name: 'Ma sauce maison', per100: { kcal: 90, p: 1, c: 8, f: 6 } })")
      before = await J("({ ids: Store.ids().sort(), day: Store.get('d-2026-12-01'), mine: Store.get('foods') })")
      reqs.clear(); await pg.reload()
      if "moteur" in PARTS:
        st = await ready()
        check("base chargée (France, deviné d'après le navigateur fr-FR)", st == "ok" and await J("AL.pays") == "FR" and await J("alState().devine") is True, st)
        check("  … toutes les fiches de fr.json", await J("AL.n") == len(FR["aliments"]), await J("AL.n"))
        check("  … un seul téléchargement (fr.json, pas us.json)", len([u for u in reqs if "fr.json" in u]) == 1 and not [u for u in reqs if "us.json" in u or "es.json" in u], reqs)
        check("  … gardée sur l'appareil (IndexedDB)", await pg.evaluate("alGet('fr').then(x => !!x && x.v === AL_VERSION.fr && x.doc.aliments.length)") == len(FR["aliments"]))
        r = await J("searchFoods('riz').slice(0, 12).map(f => [f.name, alInfo(f).etat, alInfo(f).source])")
        names = [x[0] for x in r]
        check("« riz » : riz blanc cuit et cru en tête, chacun sa fiche", "Riz blanc, cuit, sans sel ajouté" in names[:4] and "Riz blanc, cru" in names[:6], names[:6])
        check("  … pastille CRU / CUIT et source Ciqual", all(x[2] == "Anses, Table Ciqual 2025" for x in r) and dict((x[0], x[1]) for x in r).get("Riz blanc, cru") == "cru" and dict((x[0], x[1]) for x in r).get("Riz blanc, cuit, sans sel ajouté") == "cuit", r[:3])
        allr = await J("searchFoods('poulet').map(f => f.name + '|' + (f.brand || ''))")
        check("pas de doublon dans les résultats", len(allr) == len(set(allr)) and len(allr) > 10, len(allr))
        check("« poulet cuit » trouve aussi les fiches grillées/poêlées", "Poulet, filet sans peau grillé/poêlé" in await J("searchFoods('poulet cuit').map(f => f.name)"))
        check("ancien nom « blanc de poulet » → la fiche Ciqual du filet", "Poulet, filet sans peau grillé/poêlé" in await J("searchFoods('blanc de poulet').map(f => f.name)"))
        egg = await J("searchFoods('oeuf entier').find(f => f.ancien === 'Œuf entier')")
        check("  … l'œuf garde sa portion type (60 g)", isinstance(egg, dict) and egg.get("unit") == 60 and egg.get("src") == "ciq", egg and egg.get("name") if isinstance(egg, dict) else egg)
        check("  … le steak cuit (ancien) → « Boeuf, steak ou bifteck grillé/poêlé »", await J("AL.foods.find(f => f.ancien === 'Steak de bœuf (cuit)').name") == "Boeuf, steak ou bifteck grillé/poêlé")
        check("whey, créatine, queso fresco (sans fiche) toujours là", all([await J(f"searchFoods({json.dumps(q)}).some(f => f.name === {json.dumps(n)})") for q, n in [("whey", "Whey protéine"), ("creatine", "Créatine"), ("queso fresco", "Queso fresco (Burgos)")]]))
        check("les 83 autres anciens n'apparaissent plus en double", await J("searchFoods('riz blanc').filter(f => f.src === 'base').length") == 0)
        check("« Mes aliments » toujours trouvés", "Ma sauce maison" in await J("searchFoods('sauce maison').map(f => f.name)"))
        after = await J("({ ids: Store.ids().sort(), day: Store.get('d-2026-12-01'), mine: Store.get('foods') })")
        check("rien ne se perd : jour noté, mes aliments, aucune donnée ajoutée au compte", after == before, [k for k in after["ids"] if k not in before["ids"]] if isinstance(after, dict) else after)
        rec = await J("recentFoods().find(f => f.name === 'Steak de bœuf (cuit)')")
        check("  … le récent garde ses valeurs d'avant (200 kcal)", isinstance(rec, dict) and rec["per100"]["kcal"] == 200, rec)
        e = await J("(() => { const f = searchFoods('riz blanc cuit')[0]; return makeEntry(f, 150, ''); })()")
        check("ajout d'une fiche : valeurs de la base, source et micronutriments", e["name"] == "Riz blanc, cuit, sans sel ajouté" and e["src"] == "ciq" and round(e["n"]["kcal"]) == round(1.5 * 155) and e.get("micro100") and "calcium" in e["micro100"], {k: e[k] for k in ("name", "src", "per100")})
        check("  … plus tard, le récent dit encore « Source : Anses »", await J("(() => { const k = 'd-' + todayKey(); Store.set(k, { entries: [makeEntry(searchFoods('riz blanc cuit')[0], 150, '')], acts: [] }); const r = recentFoods().find(f => f.name === 'Riz blanc, cuit, sans sel ajouté'); Store.del(k); return alInfo(r); })()") == {"etat": "cuit", "source": "Anses, Table Ciqual 2025"})
        # pays
        await A("alSet('US')"); await pg.wait_for_timeout(50); st = await ready()
        us = await J("searchFoods('poulet').slice(0, 5).map(f => [f.name, alInfo(f).source])")
        check("pays États-Unis : base USDA (1 500 fiches), source USDA", st == "ok" and await J("AL.n") == 1500 and await J("Store.get('profile').country") == "US" and us and all(x[1] == "USDA FoodData Central" for x in us if not x[0].startswith("Whey")), us)
        await A("alSet('ES')"); await pg.wait_for_timeout(50); st = await ready()
        es = await J("searchFoods('pollo').slice(0, 8).map(f => f.name)")
        check("pays Espagne : valeurs françaises, « pollo » trouve le poulet", st == "ok" and await J("AL.n") == len(FR["aliments"]) and len(es) >= 5 and all("oulet" in n for n in es[:5]), es)
        check("  … « arroz blanco » trouve le riz blanc", any(n.startswith("Riz blanc") for n in (await J("searchFoods('arroz blanco').map(f => f.name)"))[:3]))
        check("  … « pechuga de pollo » trouve le filet de poulet", any("filet" in n.lower() and "oulet" in n for n in (await J("searchFoods('pechuga de pollo').map(f => f.name)"))[:3]))
        await A("alSet('FR')"); await ready()
        check("retour France ; ligne du profil", "aliments · Anses, Table Ciqual 2025" in await J("alState().ligne") and await J("alState().devine") is False)
        check("la base n'est jamais écrite dans Store (synchro)", await J("Store.ids().every(k => JSON.stringify(Store.get(k)).length < 200000)"))

      if "ecran" in PARTS:
        await pg.reload(); await ready()
        await A("S.tab = 'today'; render(); ACT.openAdd({ dataset: {} })"); await pg.wait_for_timeout(200)
        await pg.fill("#q", "riz"); await pg.wait_for_timeout(250)
        check("écran : liste « riz » avec pastilles CRU et CUIT", await pg.locator("#qres .alpill.cru").count() >= 2 and await pg.locator("#qres .alpill.cuit").count() >= 2)
        off = await pg.locator("[data-act=offSearch]").count()
        check("  … produits de marque derrière un bouton (version publiée), jamais à chaque lettre", off == 0 or "Produits de marque (en ligne)" in await pg.inner_text("[data-act=offSearch]"))
        await pg.screenshot(path=SH + "web-recherche-riz.png")
        await pg.click("#qres .entry >> text=Riz blanc, cuit, sans sel ajouté"); await pg.wait_for_timeout(200)
        sheet = await pg.inner_text("#sheet")
        check("fiche : pastille CUIT et « Source : Anses, Table Ciqual 2025 »", await pg.locator("#sheet h3 .alpill.cuit").count() == 1 and "Source : Anses, Table Ciqual 2025" in sheet, sheet[:120])
        await pg.screenshot(path=SH + "web-fiche-riz-cuit.png")
        await A("closeSheet(); S.tab = 'profilnut'; render()"); await pg.wait_for_timeout(200)
        card = pg.locator(".alcard")
        check("Profil nutrition : carte « Pays des aliments », France choisie", await card.count() == 1 and await pg.locator(".alcard [data-act=alPays].on").inner_text() == "France")
        await card.scroll_into_view_if_needed(); await pg.screenshot(path=SH + "web-pays-des-aliments.png")
        await pg.click(".alcard [data-act=alPays][data-v=ES]"); st = await ready(); await pg.wait_for_timeout(150)
        check("  … toucher « Espagne » : enregistré, base rechargée", await J("Store.get('profile').country") == "ES" and st == "ok" and "noms espagnols" in await pg.inner_text(".alcard"))
        await A("S.tab = 'today'; render(); ACT.openAdd({ dataset: {} })"); await pg.wait_for_timeout(200)
        await pg.fill("#q", "pollo"); await pg.wait_for_timeout(250)
        check("  … recherche « pollo » à l'écran", "Poulet" in await pg.inner_text("#qres"))
        await pg.screenshot(path=SH + "web-recherche-pollo.png")
        await A("closeSheet(); alSet('FR'); S.tab = 'profilnut'; render()"); await ready(); await pg.wait_for_timeout(150)
        await pg.click(".alcard [data-act=alSources]"); await pg.wait_for_timeout(200)
        src = await pg.inner_text("#sheet")
        check("« Sources des données » : Ciqual (licence, date), USDA, Open Food Facts ODbL", all(x in src for x in ["Anses. 2025. Table de composition nutritionnelle des aliments Ciqual", "03/11/2025", "Licence Ouverte 2.0", "USDA FoodData Central", "CC0", "ODbL"]))
        await pg.screenshot(path=SH + "web-sources-des-donnees.png")
        await A("closeSheet()")

      if "horsligne" in PARTS:
        # rechargement sans accès aux fichiers de la base : elle vient de l'appareil
        reqs.clear(); await pg.route("**/aliments/**", lambda r: r.abort()); await pg.reload(); st = await ready()
        check("hors ligne (fichiers bloqués) : base relue sur l'appareil, aucun téléchargement", st == "ok" and await J("AL.n") == len(FR["aliments"]) and not [u for u in reqs if "fr.json" in u], reqs)
        await pg.unroute("**/aliments/**")
        # 1er lancement sans réseau ni base gardée : les 86 aliments de secours
        c2 = await b.new_context(locale="fr-FR"); p2 = await c2.new_page(); await p2.route("**/aliments/**", lambda r: r.abort())
        await p2.goto(f"http://localhost:{PORT}/index.local.html"); st2 = await ready(p2)
        check("1er lancement sans base : secours des 86 aliments", st2 == "err" and "Blanc de poulet (cuit)" in await J("searchFoods('blanc de poulet').map(f => f.name)", p2), st2)
        check("  … le profil le dit", "86 aliments courants" in await J("alState().ligne", p2))
        await c2.close()
        # base gardée d'une ancienne version : remplacée quand le réseau est là
        await pg.evaluate("alPut('fr', { v: 'ancienne', doc: { aliments: [] } })"); reqs.clear(); await pg.reload(); st = await ready()
        check("nouvelle version de la base : téléchargée une fois, puis gardée", st == "ok" and len([u for u in reqs if "fr.json" in u]) == 1 and await pg.evaluate("alGet('fr').then(x => x.v === AL_VERSION.fr)"))
        if srv2:
          c3 = await b.new_context(locale="fr-FR", service_workers="allow"); p3 = await c3.new_page(); e3 = []; p3.on("pageerror", lambda e: e3.append(str(e)))
          await p3.goto(f"http://localhost:{PORT + 1}/"); st3 = await ready(p3, 20000)
          await p3.wait_for_timeout(1500)
          sw = await p3.evaluate("navigator.serviceWorker.getRegistration().then(r => !!(r && r.active))")
          check("version publiée (dist) : base chargée, service worker actif", st3 == "ok" and sw, [st3, sw])
          await c3.set_offline(True); await p3.reload(); st3 = await ready(p3, 20000)
          check("version publiée en mode avion : page et base là (3 323 aliments)", st3 == "ok" and await J("AL.n", p3) == len(FR["aliments"]) and "Riz blanc, cru" in await J("searchFoods('riz').map(f => f.name)", p3), st3)
          check("  … aucune erreur de page", not e3, e3[:2])
          await c3.close()
        else: print("(dist absent : partie « version publiée » sautée — lancer build.py --pwa)")
      check("aucune erreur de page", not errs, errs[:3])
  finally:
    srv.terminate()
    if srv2: srv2.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs {RES['bad']}")

asyncio.run(main())
