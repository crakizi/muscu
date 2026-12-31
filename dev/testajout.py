# « Ajouter un exercice » (bloc Exercices, livraison 2, maquette recherche décidée avec Vuthy le 29/11) :
# 1) moteur : liste des exercices trouvables, statistiques d'usage, ajout à la séance en cours ;
# 2) écran web : 3 lignes de commandes au plus, recherche, feuille Muscle, étiquettes, onglets ;
# 3) maquette B1 façon Hevy (validée par Vuthy le 09/12) : 2 petits boutons « Tous les muscles ▾ » · « Filtres ▾ », feuille Filtres
#    (catégorie, lieu, matériel), onglet Populaires trié par popularité, badge « ★ populaire », étiquettes ✕, 0 résultat ;
# 4) tri A → Z (maquette B validée par Vuthy le 09/12) : bouton ⇅, menu Populaires / A → Z, onglet renommé, titres de lettres,
#    colonne de lettres (toucher, glisser), ★ toujours affiché, choix retenu après rechargement, recherche non touchée.
# Lancer depuis dev/ après build.py --local : python3 testajout.py
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8813")); SH = f"{D}/shots/ajout/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
PARTS = os.environ.get("PARTS", "moteur,ecran").split(",")
async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
        except Exception as e: return f"ERREUR {str(e)[:120]}"
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      now = "Date.now()"
      await pg.evaluate(f"""(() => {{ const n = {now}, S2 = l => l.map(([w, r]) => ({{ w, r, rir: 1, wu: false }}));
        Store.set('w-a1', {{ live: false, name: 'Bras', start: n - 864e5 * 3, end: n - 864e5 * 3 + 3600e3, warm: {{}}, notes: '', ex: [{{ id: 'lat_raise_cable', sets: S2([[10, 8]]) }}, {{ id: 'hammer_rope', sets: [] }}] }});
        Store.set('w-a2', {{ live: false, name: 'Bras', start: n - 864e5, end: n - 864e5 + 3600e3, warm: {{}}, notes: '', ex: [{{ id: 'f_Barbell_Curl', sets: S2([[20, 10]]) }}] }});
        Store.set('w-live', {{ live: true, name: 'Bras', start: n, warm: {{}}, notes: '', ex: [{{ id: 'lat_raise_cable', sets: [] }}] }});
        const d = clone(Store.get('program', {{}})); d.customEx = {{ c_old: {{ id: 'c_old', name: 'Vieil exercice', cat: 'Mes exercices', prim: ['abs'], sec: [], focus: ['abs'], deleted: true }},
          c_mine: {{ id: 'c_mine', name: 'Rotation Panatta', cat: 'Mes exercices', prim: ['obliques'], sec: [], focus: ['obliques'] }} }}; Store.set('program', d); }})()""")
      if "moteur" in PARTS:
        items = await J("exPickItems()")
        ids = [x["id"] for x in items] if isinstance(items, list) else []
        check("liste : catalogue, nos exercices, exercices perso", all(i in ids for i in ["f_Barbell_Curl", "lat_raise_db", "c_mine"]), str(items)[:120])
        v = next((x for x in items if x["id"] == "v_lat_raise_db_assis"), None) if ids else None
        check("liste : variante pas encore prise, son nom complet, mannequin du parent", bool(v) and v["name"] == "Élévations latérales assis (haltères)" and "sub" not in v and v["anim"] and v["eq"] == "halteres", v)
        check("liste : exercice perso supprimé absent", "c_old" not in ids)
        check("liste : pas de doublon d'id", len(ids) == len(set(ids)), len(ids) - len(set(ids)))
        bc = next((x for x in items if x["id"] == "f_Barbell_Curl"), {}) if ids else {}
        check("liste : champs d'un exercice du catalogue", bc.get("name") == "Curl (barre droite)" and bc.get("en") == ["Barbell Curl"] and bc.get("eq") == "barre" and bc.get("img") == "Barbell_Curl" and bc.get("mine") is False and bc.get("anim") is False, bc)
        ld = next((x for x in items if x["id"] == "lat_raise_db"), {}) if ids else {}
        check("liste : nos exercices ont leurs noms anglais (doublons)", "Side Lateral Raise" in ld.get("en", []) and ld.get("mine") is True and ld.get("eq") == "halteres", ld)
        # filtres B1 (09/12) : popularité, catégorie, lieux, matériel précis sur chaque exercice
        meta = await J("(() => { const it = exPickItems(); return { pop: it.filter(x => typeof x.pop === 'number').length, n0: it.filter(x => x.popNiv === 0).length, rub: it.filter(x => x.rub).length, lieux: it.filter(x => x.lieux).length, kb: it.filter(x => x.eqx === 'kettlebell').length, el: it.filter(x => x.eqx === 'elastique').length, bench: it.find(x => x.id === 'bench_press') }; })()")
        check("liste : popularité, catégorie, lieux des fiches (~1 000), matériel précis", isinstance(meta, dict) and meta["pop"] > 950 and meta["n0"] > 100 and meta["rub"] > 950 and meta["lieux"] > 950 and meta["kb"] > 30 and meta["el"] > 30
          and meta["bench"]["pop"] == 1 and meta["bench"]["popNiv"] == 0 and meta["bench"]["rub"] == "muscu" and meta["bench"]["eq"] == "barre", {k: v for k, v in meta.items() if k != "bench"} if isinstance(meta, dict) else meta)
        # pont de l'iPhone (mobile/src/data/bridge.ts, exPick) : mêmes champs que le web, même si l'app web publiée ne les a pas encore
        br = open(os.path.join(D, "..", "mobile", "src", "data", "bridge.ts"), encoding="utf-8").read()
        i0 = br.index("exPick: function(){"); i1 = br.index("stats: exUseStats() }; }", i0) + len("stats: exUseStats() }; }")
        fn = br[i0 + len("exPick: "):i1].replace("\\\\", "\\")
        same = await J("(() => { const nat = (" + fn + ")().items, web = {}; exPickItems().forEach(x => web[x.id] = x); const k = ['pop', 'popNiv', 'rub', 'lieux', 'eqx'];"
          " const bad = nat.filter(x => k.some(f => JSON.stringify(x[f] ?? null) !== JSON.stringify(web[x.id][f] ?? null))); return { n: nat.length, bad: bad.length, ex: bad.slice(0, 2) }; })()")
        check("pont iPhone : popularité, catégorie, lieux, matériel précis identiques au web", isinstance(same, dict) and same["n"] > 1000 and same["bad"] == 0, same)
        st = await J("exUseStats()")
        check("stats : une séance avec séries compte", isinstance(st, dict) and st.get("lat_raise_cable", {}).get("n") == 1 and st.get("f_Barbell_Curl", {}).get("n") == 1, st)
        check("stats : un exercice sans série ne compte pas", isinstance(st, dict) and "hammer_rope" not in st, st)
        a1 = await J("addExToLive('v_lat_raise_db_assis')"); a2 = await J("addExToLive('v_lat_raise_db_assis')")
        lw = await J("liveWorkout().ex.map(e => e.id)")
        nvar = await J("Object.keys(customEx()).filter(k => k === 'v_lat_raise_db_assis').length")
        check("ajout d'une variante 2 fois : 2 cartes, 1 seul exercice créé", a1 == 1 and a2 == 2 and lw == ["lat_raise_cable", "v_lat_raise_db_assis", "v_lat_raise_db_assis"] and nvar == 1, (a1, a2, lw, nvar))
        check("ajout d'un exercice du catalogue", await J("addExToLive('f_Barbell_Curl')") == 3)
        check("ajout d'un id inconnu : refusé", await J("addExToLive('n_importe_quoi')") is None)
        # variante supprimée (livraison 3) : ni dans la liste, ni ajoutable
        await pg.evaluate("(() => { const d = clone(Store.get('program', {})); d.customEx.v_lat_raise_db_assis.deleted = true; Store.set('program', d); })()")
        check("variante supprimée : absente de la liste", "v_lat_raise_db_assis" not in [x["id"] for x in await J("exPickItems()")])
        check("variante supprimée : ajout refusé", await J("addExToLive('v_lat_raise_db_assis')") is None)
        # ajouter un exercice ne doit pas effacer les kg / reps déjà tapés dans les autres cartes
        await pg.evaluate("S.draft = { 0: { w: 42, r: 7 } }; addExToLive('f_Barbell_Curl')")
        check("ajout : les valeurs tapées des autres cartes restent", await J("S.draft[0] && S.draft[0].w") == 42)
      if "ecran" in PARTS:
        await pg.evaluate("S.tab = 'workout'; render(); S.exQ = ''; openSheet(exPickerSheet('add'))"); await pg.wait_for_timeout(400)
        sh = pg.locator("#sheet")
        rows = await pg.evaluate("""(() => { const l = document.querySelector('#exList'); if (!l) return -1; const top = l.getBoundingClientRect().top;
          return [...document.querySelectorAll('#sheet .exctl')].filter(e => e.getBoundingClientRect().bottom <= top + 1).length; })()""")
        check("au plus 3 lignes de commandes au-dessus de la liste", 1 <= rows <= 3, rows)
        check("onglets Récents / Plus utilisés / Populaires", await J("[...document.querySelectorAll('#sheet [data-act=exTabSet]')].map(b => b.textContent)") == ["Récents", "Plus utilisés", "Populaires"])
        geo = await J("""(() => { const r = e => e.getBoundingClientRect(), i = document.querySelector('#sheet input[data-input=exQ]'), bs = [...document.querySelectorAll('#sheet .exbtns button')], l = document.querySelector('#exList');
          return { iw: r(i).width, lw: r(l).width, b: bs.map(b => [Math.round(r(b).width), Math.round(r(b).height), b.textContent.trim()]) }; })()""")
        check("B1 : recherche sur toute la largeur", isinstance(geo, dict) and geo["iw"] >= geo["lw"] - 2, geo)
        check("B1 : 2 petits boutons de même largeur « Tous les muscles ▾ » · « Filtres ▾ » (+ le carré ⇅)", isinstance(geo, dict) and len(geo["b"]) == 3 and abs(geo["b"][0][0] - geo["b"][1][0]) <= 1
          and max(h for _, h, _ in geo["b"]) <= 40 and geo["b"][0][2] == "Tous les muscles ▾" and geo["b"][1][2] == "Filtres ▾", geo)
        check("B1 : plus de pastilles de matériel sur l'écran (déplacées dans Filtres)", await sh.locator(".expills, [data-act=exEqSet]").count() == 0)
        check("Récents par défaut : dernier fait en premier", await J("[...document.querySelectorAll('#exList .entry')].slice(0, 2).map(e => e.dataset.v)") == ["f_Barbell_Curl", "lat_raise_cable"])
        await sh.locator("input[data-input=exQ]").fill("lat raise"); await pg.wait_for_timeout(300)
        first = await J("[...document.querySelectorAll('#exList .entry')].slice(0, 3).map(e => e.dataset.v)")
        check("« lat raise » → élévations latérales", isinstance(first, list) and "lat_raise_cable" in first and "lat_raise_db" in first, first)
        check("pendant la recherche : nombre d'exercices affiché", "exercice" in (await sh.locator(".exfilt").inner_text() if await sh.locator(".exfilt").count() else ""))
        await sh.locator("input[data-input=exQ]").fill("tricpes"); await pg.wait_for_timeout(300)
        check("faute tolérée : « tricpes »", await J("[...document.querySelectorAll('#exList .entry')].some(e => e.dataset.v === 'tri_oh_cable')"))
        await sh.locator("input[data-input=exQ]").fill(""); await pg.wait_for_timeout(200)
        await sh.locator("[data-act=exFiltOpen]").click(); await pg.wait_for_timeout(200)
        check("feuille Filtres : Catégorie (8) · Lieu (4) · Matériel (8)", [await sh.locator(f"[data-act={a}]").count() for a in ["exCatSet", "exLieuSet", "exEqSet"]] == [8, 4, 8])
        check("feuille Filtres : « Voir N exercices » en bas", (await sh.locator("[data-act=exFiltOk]").inner_text()).startswith("Voir"))
        await sh.locator("[data-act=exEqSet][data-v=poulie]").click(); await pg.wait_for_timeout(150)
        check("feuille Filtres : « Tout effacer » en haut quand un filtre est actif", await sh.locator("[data-act=exFiltClear]").count() == 1)
        await sh.locator("[data-act=exFiltOk]").click(); await pg.wait_for_timeout(200)
        check("bouton « Filtres (1) ▾ » avec contour", (await sh.locator("[data-act=exFiltOpen]").inner_text()).strip() == "Filtres (1) ▾" and await sh.locator("[data-act=exFiltOpen].on").count() == 1)
        check("pastille Poulie → étiquette « Poulie ✕ » + nombre", "Poulie" in await sh.locator(".exfilt").inner_text() and "exercices" in await sh.locator(".exfilt").inner_text())
        check("pastille Poulie : seulement de la poulie", await J("[...document.querySelectorAll('#exList .entry')].every(e => e.dataset.eq === 'poulie')"))
        await sh.locator("[data-act=exMusOpen]").click(); await pg.wait_for_timeout(200)
        check("feuille Muscle : silhouette face et dos + 7 noms", await sh.locator(".exbody svg").count() == 2 and await sh.locator("[data-act=exMusSet][data-k=group]").count() == 7)
        await sh.locator("[data-act=exMusSet][data-v=epaules]").click(); await pg.wait_for_timeout(200)
        btn = await sh.locator("[data-act=exMusOk]").inner_text()
        check("bouton « Voir N exercices »", btn.startswith("Voir") and "exercice" in btn, btn)
        await sh.locator("[data-act=exMusOk]").click(); await pg.wait_for_timeout(200)
        tags = await sh.locator(".exfilt").inner_text()
        check("étiquettes « Épaules ✕ · Poulie ✕ »", "Épaules" in tags and "Poulie" in tags, tags)
        check("bouton muscle : affiche le muscle choisi « Épaules ▾ »", (await sh.locator("[data-act=exMusOpen]").inner_text()).strip() == "Épaules ▾")
        await pg.screenshot(path=SH + "filtres.png")
        await sh.locator("[data-act=exMusOpen]").click(); await pg.wait_for_timeout(200)
        await sh.locator(".exbody [data-act=exMusSet][data-v='Mollets']").first.click(); await pg.wait_for_timeout(100)
        await sh.locator("[data-act=exMusOk]").click(); await pg.wait_for_timeout(200)
        check("toucher le mollet sur la silhouette → « Mollets »", "Mollets" in await sh.locator(".exfilt").inner_text())
        # une partie du corps et un groupe peuvent avoir un nom proche : on les distingue
        await sh.locator("[data-act=exMusOpen]").click(); await pg.wait_for_timeout(200)
        await sh.locator(".exbody [data-act=exMusSet][data-k=part]").first.click(); await pg.wait_for_timeout(150)
        check("épaule de face touchée : le nom « Épaules » (groupe entier) n'est pas allumé", await sh.locator("[data-act=exMusSet][data-k=group][data-v=epaules].on").count() == 0)
        await sh.locator("[data-act=exMusSet][data-k=group][data-v=epaules]").click(); await pg.wait_for_timeout(150)
        check("puis toucher « Épaules » choisit le groupe entier (sans tout effacer)", await sh.locator("[data-act=exMusSet][data-k=group][data-v=epaules].on").count() == 1 and await J("S.exMus && S.exMus.muscles.length") == 4)
        await sh.locator("[data-act=exMusOk]").click(); await pg.wait_for_timeout(150)
        await sh.locator("[data-act=exFiltOpen]").click(); await pg.wait_for_timeout(150)
        await sh.locator("[data-act=exEqSet][data-v=machine]").click(); await pg.wait_for_timeout(100)
        await sh.locator("[data-act=exEqSet][data-v=corps]").click(); await pg.wait_for_timeout(100)
        check("matériel : une seule pastille à la fois", await sh.locator("[data-act=exEqSet].on").count() == 1)
        await sh.locator("[data-act=exFiltOk]").click(); await pg.wait_for_timeout(200)
        nores = await sh.locator("#exList").inner_text()
        await sh.locator(".exfilt [data-act=exFilterDel][data-v=eq]").click(); await pg.wait_for_timeout(200)
        check("« ✕ » enlève le filtre matériel", "Poids du corps" not in await sh.locator(".exfilt").inner_text())
        await sh.locator(".exfilt [data-act=exFilterDel][data-v=mus]").click(); await pg.wait_for_timeout(200)
        check("sans filtre : les onglets reviennent", await sh.locator("[data-act=exTabSet]").count() == 3)
        await sh.locator("[data-act=exTabSet][data-v=top]").click(); await pg.wait_for_timeout(200)
        check("Plus utilisés", await J("[...document.querySelectorAll('#exList .entry')].length") >= 2)
        # onglet Populaires : tous les exercices, rang de popularité croissant, ceux sans rang après
        await sh.locator("[data-act=exTabSet][data-v=all]").click(); await pg.wait_for_timeout(300)
        pops = await J("""(() => { const by = {}; exAddData().items.forEach(x => by[x.id] = x); return [...document.querySelectorAll('#exList .entry')].map(e => by[e.dataset.v].pop); })()""")
        fin = [x for x in pops if x is not None] if isinstance(pops, list) else []
        check("Populaires : tous les exercices, une seule ligne pour le même (31/12)", isinstance(pops, list) and len(pops) == await J("exUneLigne(exAddData().items, exAddData().stats).length"), len(pops) if isinstance(pops, list) else pops)
        check("Populaires : le plus populaire (rang 1) en premier, rangs croissants, sans rang après", bool(fin) and pops[0] == 1 and fin == sorted(fin) and pops[:len(fin)] == fin, pops[:5] if isinstance(pops, list) else pops)
        star = await J("""(() => { const by = {}; exAddData().items.forEach(x => by[x.id] = x); const r = [...document.querySelectorAll('#exList .entry')].slice(0, 400);
          return { ok: r.every(e => !!e.querySelector('.expop') === (by[e.dataset.v].popNiv === 0)), n: r.filter(e => e.querySelector('.expop')).length, txt: (r.find(e => e.querySelector('.expop')) || {}).textContent || '' }; })()""")
        check("badge « ★ populaire » seulement sur les exercices essentiels", isinstance(star, dict) and star["ok"] and star["n"] > 10 and "★ populaire" in star["txt"], star)
        # filtres de la feuille : catégorie, lieu maison, matériel
        async def filt(**k):
          await pg.evaluate(f"S.exQ = ''; S.exMus = null; S.exCat = {json.dumps(k.get('cat'))}; S.exLieu = {json.dumps(k.get('lieu'))}; S.exEq = {json.dumps(k.get('eq'))}; renderSheet()"); await pg.wait_for_timeout(200)
          return await J("""(() => { const by = {}; exAddData().items.forEach(x => by[x.id] = x); return [...document.querySelectorAll('#exList .entry')].map(e => by[e.dataset.v]); })()""")
        r = await filt(cat="cardio")
        check("catégorie Cardio : seulement du cardio", len(r) > 20 and all((x.get("rub") or {"etirement": "mobilite", "cardio": "cardio", "halterophilie": "halterophilie", "sauts": "hiit"}.get(x["kind"], "muscu")) == "cardio" for x in r), len(r))
        r2 = await filt(cat="mobilite")
        check("catégorie Mobilité : les étirements sans fiche y sont (genre)", any(x["kind"] == "etirement" and not x.get("rub") for x in r2), len(r2))
        r = await filt(lieu="maison")
        check("🏠 Maison : seulement des exercices faisables à la maison", len(r) > 100 and await J("(() => { const by = {}; exAddData().items.forEach(x => by[x.id] = x); return [...document.querySelectorAll('#exList .entry')].every(e => exLieuxOf(by[e.dataset.v]).includes('maison')); })()"), len(r))
        check("🏠 Maison : pas de machine guidée ni de poulie", not any(x["eq"] in ("machine", "poulie") and not x.get("lieux") for x in r))
        r = await filt(lieu="sans")
        check("Sans matériel : poids du corps", len(r) > 50 and all(x["eq"] == "corps" for x in r), len(r))
        r = await filt(eq="kettlebell")
        check("matériel Kettlebell", len(r) > 20 and all("kettlebell" in (x["name"] + " ".join(x["en"])).lower() for x in r), len(r))
        r = await filt(eq="elastique")
        check("matériel Élastique", len(r) > 20 and all(x.get("eqx") == "elastique" for x in r), len(r))
        r = await filt(cat="muscu", lieu="maison", eq="halteres")
        tags = await sh.locator(".exfilt").inner_text()
        check("3 filtres : étiquettes « Musculation ✕ · 🏠 Maison ✕ · Haltères ✕ » + nombre", all(t in tags for t in ["Musculation ✕", "🏠 Maison ✕", "Haltères ✕", f"{len(r)} exercices"]) and len(r) > 20, tags)
        check("bouton « Filtres (3) ▾ »", (await sh.locator("[data-act=exFiltOpen]").inner_text()).strip() == "Filtres (3) ▾")
        await sh.locator(".exfilt [data-act=exFilterDel][data-v=lieu]").click(); await pg.wait_for_timeout(200)
        check("✕ sur « 🏠 Maison » : enlève seulement ce filtre", "Maison" not in await sh.locator(".exfilt").inner_text() and await J("S.exCat") == "muscu" and await J("S.exEq") == "halteres")
        # 0 résultat : la phrase dit quel filtre enlever, et un bouton les enlève tous
        await filt(cat="sports", eq="machine")
        msg = await sh.locator("#exList").inner_text()
        check("0 résultat : phrase pour enlever un filtre (nommés)", "Aucun exercice" in msg and "Enlève un filtre" in msg and "Sports" in msg and "Machine" in msg, msg)
        await sh.locator("[data-act=exFiltAllDel]").click(); await pg.wait_for_timeout(200)
        check("« Enlever les filtres » : tout revient (onglets)", await sh.locator("[data-act=exTabSet]").count() == 3 and await J("[S.exCat, S.exEq, S.exLieu, S.exMus]") == [None, None, None, None])
        # « Tout effacer » de la feuille Filtres
        await filt(cat="cardio", lieu="salle")
        await sh.locator("[data-act=exFiltOpen]").click(); await pg.wait_for_timeout(150)
        await sh.locator("[data-act=exFiltClear]").click(); await pg.wait_for_timeout(150)
        check("« Tout effacer » : catégorie, lieu, matériel remis à zéro", await J("[S.exCat, S.exEq, S.exLieu]") == [None, None, None] and await sh.locator("[data-act=exCatSet][data-v=''].on").count() == 1)
        await sh.locator("[data-act=exFiltOk]").click(); await pg.wait_for_timeout(150)
        # recherche : cherche partout même avec l'onglet Populaires ; à pertinence égale, le plus populaire d'abord
        await sh.locator("input[data-input=exQ]").fill("développé couché"); await pg.wait_for_timeout(300)
        top = await J("[...document.querySelectorAll('#exList .entry')].slice(0, 3).map(e => e.dataset.v)")
        check("« développé couché » : le développé couché barre en tête", isinstance(top, list) and top[0] == "bench_press", top)
        await sh.locator("input[data-input=exQ]").fill(""); await pg.wait_for_timeout(200)
        await sh.locator("input[data-input=exQ]").fill("zzzz qqqq"); await pg.wait_for_timeout(200)
        check("aucun résultat : une phrase", "Aucun exercice" in await sh.locator("#exList").inner_text())
        check("aucun résultat sans filtre : pas de bouton « Enlever les filtres »", await sh.locator("[data-act=exFiltAllDel]").count() == 0)
        check("exercice qui n'est pas dans la liste : « Créer + » en haut", await sh.locator("[data-act=exNewOpen]").count() == 1)
        await sh.locator("input[data-input=exQ]").fill("curl barre"); await pg.wait_for_timeout(200)
        n0 = await J("liveWorkout().ex.length")
        await sh.locator("#exList .entry[data-v=f_Barbell_Curl]").click(); await pg.wait_for_timeout(300)
        check("toucher une ligne → carte ajoutée à la séance", await J("liveWorkout().ex.length") == n0 + 1 and await J("liveWorkout().ex.at(-1).id") == "f_Barbell_Curl")
        # ---------- tri A → Z (maquette B, 09/12) ----------
        SA = f"{D}/shots/ajout-az/"; os.makedirs(SA, exist_ok=True)
        async def reopen(tab="recent"):
          await pg.evaluate(f"S.tab = 'workout'; render(); ACT.addEx(); S.exTab = '{tab}'; renderSheet()"); await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(3000)  # le message « Ajouté : … » de l'étape d'avant disparaît (captures propres)
        await reopen()
        sb = await J("""(() => { const b = document.querySelector('#sheet [data-act=exSortOpen]'), bs = [...document.querySelectorAll('#sheet .exbtns > button')].map(e => Math.round(e.getBoundingClientRect().width));
          return b ? { t: b.textContent.trim(), a: b.getAttribute('aria-label'), w: Math.round(b.getBoundingClientRect().width), bs, last: document.querySelector('#sheet .exbtns > button:last-of-type') === b } : null; })()""")
        check("A → Z : petit carré « ⇅ » au bout de la rangée, ~36 px, « Trier la liste »", isinstance(sb, dict) and sb["t"] == "⇅" and sb["a"] == "Trier la liste" and 32 <= sb["w"] <= 40 and sb["last"] and sb["bs"][0] == sb["bs"][1], sb)
        await sh.locator("[data-act=exSortOpen]").click(); await pg.wait_for_timeout(200)
        mi = await J("[...document.querySelectorAll('#sheet .exsortmenu [role=menuitemradio]')].map(b => [b.textContent.replace('✓', '').trim(), b.getAttribute('aria-checked')])")
        check("menu : « Populaires » (coché par défaut) et « A → Z »", mi == [["Populaires", "true"], ["A → Z", "false"]], mi)
        await pg.screenshot(path=SA + "menu_clair.png")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(150)
        check("menu : Échap le ferme", await sh.locator(".exsortmenu").count() == 0)
        await sh.locator("[data-act=exSortOpen]").click(); await pg.wait_for_timeout(150)
        await sh.locator(".exsortbg").click(position={"x": 20, "y": 700}); await pg.wait_for_timeout(150)
        check("menu : toucher à côté le ferme (la feuille reste)", await sh.locator(".exsortmenu").count() == 0 and await sh.locator("[data-act=exSortOpen]").count() == 1)
        await sh.locator("[data-act=exSortOpen]").click(); await pg.wait_for_timeout(150)
        await sh.locator(".exsortmenu [data-v=az]").click(); await pg.wait_for_timeout(300)
        tabs = await J("[...document.querySelectorAll('#sheet [data-act=exTabSet]')].map(b => [b.textContent, b.getAttribute('aria-selected')])")
        check("A → Z choisi : toujours 3 onglets, le 3e s'appelle « A → Z » et s'ouvre", tabs == [["Récents", "false"], ["Plus utilisés", "false"], ["A → Z", "true"]] and await sh.locator(".exsortmenu").count() == 0, tabs)
        AZ = """(() => { const by = {}; exAddData().items.forEach(x => by[x.id] = x); const k = s => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          const rows = [...document.querySelectorAll('#exList .entry')], names = rows.map(e => by[e.dataset.v].name); let bad = 0, sec = 0, cur = null;
          for (let i = 1; i < names.length; i++) if (k(names[i - 1]).localeCompare(k(names[i]), 'fr') > 0) bad++;
          [...document.querySelectorAll('#exList .exazh, #exList .entry')].forEach(e => { if (e.classList.contains('exazh')) cur = e.dataset.azl; else { const c = k(by[e.dataset.v].name.trim())[0].toUpperCase(); if ((c >= 'A' && c <= 'Z' ? c : '#') !== cur) sec++; } });
          const iE = names.findIndex((n, i) => i > 0 && ((n[0] === 'É' && names[i - 1][0] === 'E') || (n[0] === 'E' && names[i - 1][0] === 'É')));
          return { n: rows.length, all: exUneLigne(exAddData().items, exAddData().stats).length, bad, sec, heads: [...document.querySelectorAll('#exList .exazh')].map(e => e.dataset.azl).join(''),
            col: [...document.querySelectorAll('#exList .exaz button')].map(e => e.textContent).join(''), accent: iE > 0 ? [names[iE - 1], names[iE], names[iE + 1]] : null,
            accentOk: iE > 0,
            star: rows.filter(e => e.querySelector('.expop')).length, starOk: rows.every(e => !!e.querySelector('.expop') === (by[e.dataset.v].popNiv === 0)) }; })()"""
        az = await J(AZ)
        check("A → Z : tous les exercices, ordre alphabétique français", isinstance(az, dict) and az["n"] == az["all"] and az["bad"] == 0, az if not isinstance(az, dict) else (az["n"], az["all"], az["bad"]))
        check("A → Z : accents ignorés (É rangé avec les E)", isinstance(az, dict) and az["accentOk"], az.get("accent") if isinstance(az, dict) else az)
        check("A → Z : un titre par lettre, chaque exercice sous sa lettre", isinstance(az, dict) and az["sec"] == 0 and len(az["heads"]) == len(set(az["heads"])) and "A" in az["heads"][:2], az.get("heads") if isinstance(az, dict) else az)
        check("A → Z : colonne de lettres = seulement les lettres présentes", isinstance(az, dict) and az["col"] == az["heads"] and len(az["col"]) >= 15, az.get("col") if isinstance(az, dict) else az)
        check("A → Z : le badge « ★ populaire » reste affiché (demande de Vuthy)", isinstance(az, dict) and az["starOk"] and az["star"] > 100, az.get("star") if isinstance(az, dict) else az)
        await pg.screenshot(path=SA + "liste_az_clair.png")
        # toucher une lettre : la section arrive en haut de la feuille
        top = "(l => { const h = [...document.querySelectorAll('#exList .exazh')].find(e => e.dataset.azl === l), s = document.querySelector('#sheet .sheet'); return Math.round(h.getBoundingClientRect().top - s.getBoundingClientRect().top); })"
        await sh.locator(".exaz button", has_text="M").first.click(); await pg.wait_for_timeout(250)
        tM = await J(top + "('M')"); stM = await J("document.querySelector('#sheet .sheet').scrollTop")
        check("colonne : toucher « M » saute aux exercices en M", isinstance(tM, int) and abs(tM) <= 2 and stM > 500, (tM, stM))
        colv = await J("(() => { const r = document.querySelector('#exList .exaz').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth; })()")
        check("colonne : reste visible à droite pendant le défilement", colv is True, colv)
        await pg.screenshot(path=SA + "liste_az_lettre_M_clair.png")
        # glisser le doigt de haut en bas sur la colonne : on passe de lettre en lettre jusqu'à la dernière
        bx = await J("(() => { const r = document.querySelector('#exList .exaz').getBoundingClientRect(); return [r.left + r.width / 2, r.top + 4, r.bottom - 4]; })()")
        await pg.mouse.move(bx[0], bx[1]); await pg.mouse.down(); await pg.wait_for_timeout(50)
        tA = await J(top + "('A')")
        for i in range(1, 11): await pg.mouse.move(bx[0], bx[1] + (bx[2] - bx[1]) * i / 10); await pg.wait_for_timeout(30)
        await pg.mouse.up(); await pg.wait_for_timeout(200)
        last = az["heads"][-1] if isinstance(az, dict) else "Z"
        st1 = await J("(() => { const s = document.querySelector('#sheet .sheet'); return [s.scrollTop, s.scrollHeight - s.clientHeight]; })()")
        tL = await J(top + f"('{last}')")
        check("colonne : glisser le doigt de A à la dernière lettre fait défiler", isinstance(tA, int) and abs(tA) <= 2 and (abs(tL) <= 2 or st1[0] >= st1[1] - 2), (tA, last, tL, st1))
        # filtres et muscle respectés, toujours de A à Z
        await pg.evaluate("S.exMus = { key: 'g:pecs', label: 'Pecs', muscles: ['pec_up', 'pec_mid'] }; renderSheet()"); await pg.wait_for_timeout(250)
        azm = await J(AZ)
        okm = await J("(() => { const by = {}; exAddData().items.forEach(x => by[x.id] = x); return [...document.querySelectorAll('#exList .entry')].every(e => by[e.dataset.v].prim.some(m => m === 'pec_up' || m === 'pec_mid')); })()")
        check("A → Z + muscle « Pecs » : seulement les pecs, de A à Z, avec les lettres", isinstance(azm, dict) and okm and azm["bad"] == 0 and azm["sec"] == 0 and 10 < azm["n"] < 400 and len(azm["col"]) > 3, (azm.get("n"), azm.get("bad"), azm.get("col")) if isinstance(azm, dict) else azm)
        await pg.evaluate("S.exMus = null; renderSheet()"); await pg.wait_for_timeout(200)
        # recherche tapée : tri par pertinence, pas de lettres
        await sh.locator("input[data-input=exQ]").fill("développé couché"); await pg.wait_for_timeout(300)
        top3 = await J("[...document.querySelectorAll('#exList .entry')].slice(0, 3).map(e => e.dataset.v)")
        check("A → Z : une recherche garde son tri par pertinence, sans colonne de lettres", isinstance(top3, list) and top3[0] == "bench_press" and await sh.locator(".exaz, .exazh").count() == 0, top3)
        await sh.locator("input[data-input=exQ]").fill(""); await pg.wait_for_timeout(250)
        check("recherche effacée : les lettres reviennent", await sh.locator("#exList .exaz").count() == 1)
        await sh.locator("[data-act=exTabSet][data-v=recent]").click(); await pg.wait_for_timeout(200)
        check("A → Z : Récents ne change pas (pas de lettres)", await sh.locator(".exaz").count() == 0 and await J("[...document.querySelectorAll('#exList .entry')].length") >= 1)
        # sombre
        await pg.evaluate("document.documentElement.classList.add('dark'); S.exTab = 'all'; S.exSortOpen = true; renderSheet()"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=SA + "menu_sombre.png")
        await pg.evaluate("S.exSortOpen = false; renderSheet()"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=SA + "liste_az_sombre.png")
        await pg.evaluate("document.documentElement.classList.remove('dark')")
        # choix retenu après rechargement
        await pg.reload(); await pg.wait_for_timeout(500); await reopen("all")
        check("A → Z retenu après rechargement", await J("localStorage.getItem('muscu_exsort')") == "az" and (await sh.locator("[data-act=exTabSet][data-v=all]").inner_text()) == "A → Z" and await sh.locator("#exList .exaz").count() == 1)
        # retour à Populaires
        await sh.locator("[data-act=exSortOpen]").click(); await pg.wait_for_timeout(150)
        check("menu : la coche est sur « A → Z »", await J("document.querySelector('#sheet .exsortmenu [aria-checked=true]').dataset.v") == "az")
        await sh.locator(".exsortmenu [data-v=pop]").click(); await pg.wait_for_timeout(300)
        pops = await J("""(() => { const by = {}; exAddData().items.forEach(x => by[x.id] = x); return [...document.querySelectorAll('#exList .entry')].slice(0, 5).map(e => by[e.dataset.v].pop); })()""")
        check("Populaires de nouveau : onglet « Populaires », rang 1 en tête, pas de lettres", (await sh.locator("[data-act=exTabSet][data-v=all]").inner_text()) == "Populaires" and isinstance(pops, list) and pops[0] == 1 and await sh.locator(".exaz").count() == 0, pops)
        # Récents vide : nouvelle page sans historique
        await pg.evaluate("Store.ids('w-').forEach(k => Store.del(k)); Store.set('w-live2', { live: true, name: 'Bras', start: Date.now(), warm: {}, notes: '', ex: [] }); S.exQ = ''; S.exEq = null; S.exMus = null; S.exTab = 'recent'; S.exItems = null; openSheet(exPickerSheet('add'))"); await pg.wait_for_timeout(300)
        t0 = await sh.locator("#exList").inner_text(); check("Récents sans historique : phrase d'aide", "Tes exercices récents" in t0, t0[:150])
        await pg.evaluate("document.documentElement.classList.add('dark'); S.exTab = 'all'; renderSheet()"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=SH + "liste_sombre.png")
        check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs" + (f" : {RES['bad']}" if RES['bad'] else ""))
  raise SystemExit(1 if RES["bad"] else 0)
asyncio.run(main())
