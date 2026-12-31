# Catalogue d'exercices (bloc « Exercices », livraison 1, décidé avec Vuthy le 29-30/11) : les 768 exercices de
# free-exercise-db ajoutés à EX (noms FR, muscles de l'app), mannequin immobile s'il n'y a pas de mouvement connu,
# 🎬 et vignettes dans la liste d'ajout, photos et consignes dans la fiche, volume compté.
# Lancer depuis dev/ après build.py --local : python3 testcatalogue.py
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8811")); SH = f"{D}/shots/catalogue/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      for dark in (False, True):
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        async def J(x):
          try: return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
          except Exception as e: return f"ERREUR {str(e)[:80]}"
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
        # fiches complètes (09/12) : description, astuces, erreurs, popularité et catégorie sur nos exercices et les nouveaux
        fi = await J("[EX.bench_press.fiche && EX.bench_press.fiche.tips.length, EX.bench_press.pop, Object.keys(EX_FICHE).filter(function(k){return exFicheOf(k)}).length, (EX.f_cat_pompes_archer||{}).rub, (exFicheOf('v_bench_press_halteres')||{}).desc]")
        check(f"{'[sombre] ' if dark else ''}fiches complètes chargées (astuces, rang 1, ~1 000 fiches, catégorie)", fi[0] >= 2 and fi[1] == 1 and fi[2] > 990 and fi[3] == "calisthenie" and bool(fi[4]), fi)
        if dark: await pg.evaluate("document.documentElement.classList.add('dark')")
        if not dark:
          # 1) données
          bc = await J("getEx('f_Barbell_Curl')")
          check("Curl barre (f_Barbell_Curl) chargé, nom FR, marqué catalogue", bc.get("name") == "Curl (barre droite)" and bc.get("lib") is True and bc.get("en") == "Barbell Curl", bc.get("name"))
          check("768 exercices f_ de la base dans EX", await J("Object.keys(EX).filter(k => k.startsWith('f_') && !k.startsWith('f_cat_')).length") == 768)
          ncat = await J("Object.keys(EX).filter(k => k.startsWith('f_cat_')).length")
          check("fiches du catalogue (09/12) chargées", isinstance(ncat, int) and ncat >= 650, ncat)
          fp = await J("getEx('f_cat_fente_bulgare_halteres') && null || getEx('f_cat_pompes_archer')")
          check("fiche « Pompes archer » : sans image, avancé, calisthénie", fp.get("img") is None and fp.get("niv") == 3 and fp.get("cat2") == "calisthenie", [fp.get("img"), fp.get("niv"), fp.get("cat2")])
          check("étiquettes ajoutées à notre développé couché, nom complet (31/12)", await J("[EX.bench_press.name, EX.bench_press.fam]") == ["Développé couché (barre)", "Développé couché"])
          check("nos 44 exercices toujours là, avec leur nom complet (31/12)", await J("['lat_raise_cable','bench_press','squat'].map(k => EX[k].name)") == ["Élévations latérales unilatérales (poulie basse)", "Développé couché (barre)", "Squat (barre)"])
          check("muscles reliés aux nôtres + catégorie", await J("[getEx('f_Barbell_Curl').prim, getEx('f_Barbell_Curl').cat, getEx('f_Plank').cat, getEx('f_Hamstring_Stretch').cat]") == [["biceps_long", "biceps_short"], "Biceps", "Abdos", "Étirements"])
          check("doublon fusionné : la photo de « Side Lateral Raise » reste à notre exercice", await J("!EX.f_Side_Lateral_Raise && EX_EN.lat_raise_db.includes('Side Lateral Raise')"))
          # 2) mannequin : immobile si aucun mouvement connu (plus de mouvement deviné d'après le muscle)
          check("mannequin immobile pour la planche", await J("animFor('f_Plank') === PATTERNS.still"))
          check("mannequin d'un exercice perso sans modèle : immobile", await J("(() => { const d = clone(Store.get('program', {})); d.customEx = { c_t: { id: 'c_t', name: 'Test', cat: 'Mes exercices', prim: ['biceps_long'], sec: [], focus: ['biceps_long'] } }; Store.set('program', d); return animFor('c_t') === PATTERNS.still; })()"))
          check("nos mouvements inchangés", await J("animFor('lat_raise_cable') === PATTERNS.latRaiseCable && animFor('hammer_rope') === PATTERNS.hammer"))
          check("🎬 : nos exercices, leurs variantes ; pas la base", await J("[hasAnim('lat_raise_db'), hasAnim('v_hammer_rope_curl_marteau_halteres'), hasAnim('f_Plank')]") == [True, True, False])
          # 3) volume : une séance avec un exercice de la base compte pour les biceps
          await pg.evaluate("Store.set('w-t1', { live: false, name: 'Bras', start: Date.now() - 3600e3, end: Date.now(), warm: {}, notes: '', ex: [{ id: 'f_Barbell_Curl', sets: [{ w: 30, r: 8, rir: 1, wu: false }, { w: 30, r: 8, rir: 1, wu: false }] }] })")
          check("volume Biceps compté (2 séries)", await J("weeklyVolume().Biceps") == 2)
          # étirements et cardio : ni volume ni fatigue (revue finale, 30/11)
          await pg.evaluate("Store.set('w-t2', { live: false, name: 'Libre', start: Date.now() - 1800e3, end: Date.now() - 600e3, warm: {}, notes: '', ex: [{ id: 'f_Hamstring_Stretch', sets: [{ w: 0, r: 1, rir: null, wu: false }, { w: 0, r: 1, rir: null, wu: false }] }] })")
          check("un étirement ne compte pas dans le volume des ischios", await J("weeklyVolume().Ischios") == 0, await J("weeklyVolume().Ischios"))
          check("un étirement ne charge pas la récupération", await J("loadAt(Date.now(), [Store.get('w-t2')]).Ischios || 0") == 0)
          # 4) liste d'ajout (transitoire, remplacée en livraison 2) : vignettes en lazy, 🎬, pas d'image cassée
          await pg.evaluate("S.tab = 'workout'; render()"); await pg.wait_for_timeout(200)
          await pg.evaluate("startWorkout ? startWorkout('Bras') : null") if await J("typeof startWorkout === 'function'") else None
          # liste d'ajout (livraison 2) : onglet « Tous », tout le catalogue
          await pg.evaluate("S.exQ = ''; S.exEq = null; S.exMus = null; S.exTab = 'all'; S.exMusOpen = false; S.exItems = null; openSheet(exPickerSheet('add'))"); await pg.wait_for_timeout(400)
          row = pg.locator("#exList .entry[data-v='f_Barbell_Curl']")
          check("ligne « Curl barre » avec vignette lazy du site", await row.locator("img[loading=lazy]").get_attribute("src") == "exthumbs/Barbell_Curl.jpg")
          check("🎬 sur « Élévation latérale haltères »", "🎬" in await pg.locator("#exList .entry[data-v='lat_raise_db']").inner_text())
          check("pas de 🎬 sur « Curl barre »", "🎬" not in await row.inner_text())
          check("« Tous » montre tout le catalogue", await pg.locator("#exList .entry").count() > 900, await pg.locator("#exList .entry").count())
          check("exercice sans photo (Halo kettlebell) : pas d'image", await J("getEx('f_Kettlebell_Halo').img") is None)
          check("aucune balise img sur la ligne d'un exercice sans photo", await pg.locator("#exList .entry[data-v='f_Kettlebell_Halo'] img").count() == 0)
          check("aucune grande photo dans la liste", await pg.locator("#exList img[src*='free-exercise-db']").count() == 0)
          await pg.screenshot(path=SH + "liste.png")
        else:
          await pg.evaluate("S.tab = 'workout'; render(); S.exQ = 'curl'; S.exTab = 'recent'; S.exItems = null; openSheet(exPickerSheet('add'))"); await pg.wait_for_timeout(400)
          await pg.screenshot(path=SH + "liste_sombre.png")
        # 5) fiche d'un exercice de la base : 2 photos, consignes s'il y en a
        await pg.evaluate("closeSheet && closeSheet(); openSheet(exMuscleSheet('f_Barbell_Curl'))"); await pg.wait_for_timeout(500)
        sh = pg.locator("#sheet")
        check(("[sombre] " if dark else "") + "fiche : titre « Curl barre »", "Curl (barre droite)" in await sh.locator("h2").first.inner_text())
        check(("[sombre] " if dark else "") + "fiche : 2 photos début/fin", await sh.locator("img[src*='Barbell_Curl/0.jpg'], img[src*='Barbell_Curl/1.jpg']").count() == 2)
        if not dark:
          await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('f_Kettlebell_Halo'))"); await pg.wait_for_timeout(300)
          check("fiche d'un exercice sans photo : aucune photo ni mention de photos", await sh.locator("img[src*='free-exercise-db']").count() == 0 and "Photos : free-exercise-db" not in (await sh.text_content() or ""))
          await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('f_cat_pompes_archer'))"); await pg.wait_for_timeout(300)
          txt = await sh.text_content() or ""
          check("fiche du catalogue : titre, consignes et « À éviter », aucune photo", "Pompes archer" in txt and "À éviter" in txt and await sh.locator("img[src*='free-exercise-db']").count() == 0)
          await pg.screenshot(path=SH + "fiche_catalogue.png")
          await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('f_Barbell_Curl'))"); await pg.wait_for_timeout(300)
        check(("[sombre] " if dark else "") + "fiche : pas de boutons Pause / Lent sur un mannequin immobile", await sh.locator("[data-act=animSpeed]").count() == 0)
        cue0 = await J("getEx('f_Barbell_Curl').cues[0] || ''")
        check(("[sombre] " if dark else "") + "fiche : consignes françaises dans « Bien le faire »", bool(cue0) and cue0 in (await sh.text_content() or ""), cue0)
        await pg.screenshot(path=SH + ("fiche_sombre.png" if dark else "fiche.png"))
        # 6) fiche › « Bien le faire », maquette B validée par Vuthy le 09/12
        P = "[sombre] " if dark else ""
        await pg.evaluate("Store.ids('w-').forEach(k => Store.del(k)); closeSheet(); openSheet(exMuscleSheet('bench_press'))"); await pg.wait_for_timeout(400)
        aka = await sh.locator(".exaka").inner_text() if await sh.locator(".exaka").count() else ""
        check(P + "B : « Aussi appelé » sous le titre (4 au plus, sans le nom)", aka.startswith("Aussi appelé : DC · bench") and aka.count("·") == 3 and "développé couché" not in aka, aka)
        await pg.evaluate("document.querySelector('#sheet details.exhow').open = true"); await pg.wait_for_timeout(150)
        check(P + "B : description sous les photos", "Le grand classique pour les pectoraux" in (await sh.locator(".exdesc").inner_text()))
        check(P + "B : astuces avec coche (4)", await sh.locator(".extips li").count() == 4)
        errs_txt = await sh.locator(".exerrs").inner_text()
        check(P + "B : erreurs validées du 06/12 gardées pour le développé couché", "Décoller les fesses du banc" in errs_txt and "rebondir la barre sur la poitrine" not in errs_txt, errs_txt[:60])
        fold = sh.locator("details.exfold[data-fold=va]")
        check(P + "B : « Variantes et alternatives » replié, avec le nombre", await fold.get_attribute("open") is None and "variantes · " in (await fold.locator("summary").inner_text()) and not await fold.locator(".exvps").is_visible())
        check(P + "B : « Pourquoi ça marche » replié", await sh.locator("details.exfold[data-fold=why]").get_attribute("open") is None)
        await fold.locator("summary").click(); await pg.wait_for_timeout(150)
        nv = await J("exInstrInfo('bench_press').vars.length")
        vis = await J("[...document.querySelectorAll('#sheet .exvp')].filter(e => e.offsetParent).length")
        check(P + "B : déplié → 8 variantes visibles + « + N »", vis == 8 and await sh.locator(".exmore").inner_text() == f"+ {nv - 8}", [vis, nv])
        await sh.locator(".exmore").click(); await pg.wait_for_timeout(100)
        check(P + "B : « + N » montre toutes les variantes", await J("[...document.querySelectorAll('#sheet .exvp')].filter(e => e.offsetParent).length") == nv)
        check(P + "B : pas de « Remplacer » hors séance", await sh.locator("text=Remplacer").count() == 0)
        alt_txt = await sh.locator(".exalt").all_inner_texts()
        check(P + "B : alternative = nom de la fiche du catalogue, sans « variante de … »", any("Développé incliné (barre)" in a for a in alt_txt) and not any("variante de" in a or "Barre inclinée" in a for a in alt_txt), alt_txt)
        await pg.screenshot(path=SH + ("fiche_b_sombre.png" if dark else "fiche_b.png"))
        await sh.locator(".exalt .exaltgo", has_text="Pompes").click(); await pg.wait_for_timeout(400)
        check(P + "B : toucher une alternative ouvre sa fiche", "Pompes" in await sh.locator("h2").first.inner_text())
        if not dark:
          # variante pas encore créée : sa fiche s'ouvre (créée comme en séance)
          await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('bench_press')); document.querySelector('#sheet details.exhow').open = true; document.querySelector('#sheet details.exfold[data-fold=va]').open = true"); await pg.wait_for_timeout(300)
          await sh.locator(".exvp [data-act=ficheOpen][data-v=v_bench_press_halteres]").click(); await pg.wait_for_timeout(400)
          check("B : toucher une variante ouvre sa fiche", "(haltères)" in await sh.locator("h2").first.inner_text())
          # exercice perso : aucun ajout
          await pg.evaluate("(() => { const d = clone(Store.get('program', {})); d.customEx = Object.assign(d.customEx || {}, { c_b: { id: 'c_b', name: 'Mon exo', cat: 'Mes exercices', prim: ['biceps_long'], sec: [], focus: ['biceps_long'] } }); Store.set('program', d); closeSheet(); openSheet(exMuscleSheet('c_b')); })()"); await pg.wait_for_timeout(300)
          check("B : exercice perso → ni aussi appelé, ni description, ni astuces, ni variantes", await sh.locator(".exaka, .exdesc, .extips, details.exfold").count() == 0)
          # nos exercices de départ ont leur fiche (doublons du catalogue rangés sur eux, 09/12)
          check("nos 40 exercices de départ ont une fiche et un rang", await J("Object.keys(EX).filter(k => !/^(f_|v_)/.test(k) && !(EX[k].fiche && EX[k].pop))") == [])
          check("Élévation latérale haltères : fiche du catalogue, pas de doublon f_cat_", await J("[!!EX.lat_raise_db.fiche, EX.lat_raise_db.pop < 20, !EX.f_cat_elevations_laterales_halteres]") == [True, True, True])
          # en séance : « Remplacer » (alternative = chemin de « Pas envie », variante = « Prendre »)
          await pg.evaluate("Store.set('w-b', { live: true, name: 'Pecs', start: Date.now(), warm: {}, notes: '', ex: [{ id: 'bench_press', sets: [] }, { id: 'squat', sets: [] }] }); render()"); await pg.wait_for_timeout(300)
          await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('bench_press', 0)); document.querySelector('#sheet details.exhow').open = true; document.querySelector('#sheet details.exfold[data-fold=va]').open = true"); await pg.wait_for_timeout(300)
          nr = await sh.locator(".exfold button:text-is('Remplacer')").count()
          check("B en séance : « Remplacer » à côté de chaque variante et alternative", nr == await J("exInstrInfo('bench_press').vars.length + exInstrInfo('bench_press').alts.length"), nr)
          await sh.locator(".exalt", has_text="Pompes").locator("button:text-is('Remplacer')").click(); await pg.wait_for_timeout(300)
          check("B en séance : « Remplacer » par Pompes → l'exercice est remplacé", await J("liveWorkout().ex.map(e => e.id)") == ["f_Pushups", "squat"])
          await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('f_Pushups', 0))"); await pg.wait_for_timeout(200)
          await pg.evaluate("updW(o => { o.ex[0].sets = [{ w: 0, r: 10, wu: false }]; }); render()"); await pg.wait_for_timeout(300)
          await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('squat', 1)); document.querySelector('#sheet details.exhow').open = true; document.querySelector('#sheet details.exfold[data-fold=va]').open = true"); await pg.wait_for_timeout(300)
          vid = await J("exInstrInfo('squat').vars[0].id")
          await sh.locator(f".exvp:has([data-v='{vid}']) button:text-is('Remplacer')").click(); await pg.wait_for_timeout(300)
          check("B en séance : « Remplacer » par une variante (takeVar)", await J("liveWorkout().ex.map(e => e.id)") == ["f_Pushups", vid], vid)
          ok = subprocess.run(["node", "tools/extips_web.mjs", "--check"], cwd=D, capture_output=True).returncode == 0
          check("dev/src/extips.js à jour avec mobile/src/data/ex-tips.ts", ok)
        check(("[sombre] " if dark else "") + "aucune erreur JS", not errs, errs[:3])
        await pg.close()
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs" + (f" : {RES['bad']}" if RES['bad'] else ""))
  raise SystemExit(1 if RES["bad"] else 0)
asyncio.run(main())
