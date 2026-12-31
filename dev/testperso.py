# Exercice perso (bloc Exercices, livraison 3a, maquette « exercice perso » B + C décidée avec Vuthy le 29-30/11) :
# 1) moteur : créer / modifier / supprimer, modèle « Ressemble à » (mannequin, muscles, variantes, repos, mesure) ;
# 2) écran web : « Créer + », proposition d'après le nom, Plus d'options replié, Modifier / Supprimer dans la fiche.
# Lancer depuis dev/ après build.py --local : python3 testperso.py   (PARTS=moteur ou PARTS=ecran pour une partie)
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8814")); SH = f"{D}/shots/perso/"; os.makedirs(SH, exist_ok=True)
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
        except Exception as e: return f"ERREUR {str(e)[:140]}"
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.evaluate("Store.set('w-live', { live: true, name: 'Bras', start: Date.now(), warm: {}, notes: '', ex: [{ id: 'lat_raise_cable', sets: [] }] })")
      if "moteur" in PARTS:
        r = await J("saveCustomEx({ name: 'Élévation latérale Panatta', like: 'lat_raise_db', eq: 'machine' })")
        cid = r.get("id") if isinstance(r, dict) else None
        check("créer avec un modèle : id c_…", bool(cid) and cid.startswith("c_"), r)
        x = await J(f"getEx('{cid}')") if cid else {}
        check("modèle : muscles repris", isinstance(x, dict) and x.get("prim") == ["delt_lat"] and x.get("focus") == ["delt_lat"] and x.get("like") == "lat_raise_db", x)
        check("modèle : matériel choisi, mesure du modèle", isinstance(x, dict) and x.get("eq") == "machine" and x.get("mt") == "wr", x)
        check("modèle : même durée de repos", await J(f"restDefault('{cid}') === restDefault('lat_raise_db')") is True)
        check("modèle : même mannequin (🎬)", await J(f"animFor('{cid}') === animFor('lat_raise_db') && hasAnim('{cid}')") is True)
        check("modèle : ses variantes dans la fiche", await J(f"exVariants('{cid}').map(v => v.key).join() === exVariants('lat_raise_db').map(v => v.key).join() && exVariants('{cid}').length > 2") is True)
        r2 = await J("saveCustomEx({ name: 'Rotation Panatta', prim: ['obliques'], eq: 'machine', mt: 'r', note: 'Siège cran 4' })")
        c2 = r2.get("id") if isinstance(r2, dict) else None
        x2 = await J(f"getEx('{c2}')") if c2 else {}
        check("créer sans modèle : muscle choisi, catégorie Abdos, mesure et note gardées", isinstance(x2, dict) and x2.get("prim") == ["obliques"] and x2.get("cat") == "Abdos" and x2.get("mt") == "r" and x2.get("note") == "Siège cran 4", x2)
        check("sans modèle : mannequin immobile", await J(f"animFor('{c2}') === PATTERNS.still") is True)
        check("nom vide : refusé", isinstance(await J("saveCustomEx({ name: '  ', prim: ['abs'] })"), dict) and "error" in await J("saveCustomEx({ name: '  ', prim: ['abs'] })"))
        check("ni modèle ni muscle : refusé", "error" in await J("saveCustomEx({ name: 'Truc' })"))
        n_before = await J("Object.keys(customEx()).length")
        await J("saveCustomEx({ name: '' })")
        check("refus : rien créé", await J("Object.keys(customEx()).length") == n_before)
        # une séance passée avec l'exercice, puis on le renomme : l'historique suit (même id)
        await pg.evaluate(f"Store.set('w-old', {{ live: false, name: 'Bras', start: Date.now() - 864e5, end: Date.now() - 864e5 + 3600e3, warm: {{}}, notes: '', ex: [{{ id: '{c2}', sets: [{{ w: 0, r: 15, rir: 1, wu: false }}] }}] }})")
        r3 = await J(f"saveCustomEx({{ id: '{c2}', name: 'Rotation buste Panatta', prim: ['obliques'], eq: 'machine', mt: 'r' }})")
        check("modifier : même id, nouveau nom", isinstance(r3, dict) and r3.get("id") == c2 and await J(f"getEx('{c2}').name") == "Rotation buste Panatta", r3)
        check("modifier : l'historique suit", await J(f"exerciseHistory('{c2}').length") == 1)
        form = await J(f"customExForm('{cid}')")
        check("formulaire de modification : champs repris", isinstance(form, dict) and form.get("name") == "Élévation latérale Panatta" and form.get("like") == "lat_raise_db" and form.get("eq") == "machine", form)
        await J(f"deleteCustomEx('{c2}')")
        check("supprimer : absent de la liste d'ajout", c2 not in [i["id"] for i in await J("exPickItems()")])
        check("supprimer : ajout refusé", await J(f"addExToLive('{c2}')") is None)
        check("supprimer : l'historique garde son nom", await J(f"getEx('{c2}').name") == "Rotation buste Panatta")
        # --- relecture finale : modèle perso / variante / boucle, suppression dans les programmes, mesure, muscles secondaires ---
        a1 = (await J("saveCustomEx({ name: 'Élévation Panatta A', like: 'lat_raise_db', eq: 'machine' })")).get("id")
        b1 = await J(f"saveCustomEx({{ name: 'Élévation Panatta B', like: '{a1}', eq: 'machine' }})")
        b1 = b1.get("id") if isinstance(b1, dict) else None
        check("modèle = un exercice perso : on remonte au vrai modèle (🎬, variantes)", bool(b1) and await J(f"hasAnim('{b1}') && exVariants('{b1}').length > 2 && getEx('{b1}').like === 'lat_raise_db'") is True, b1)
        v1 = await J("saveCustomEx({ name: 'Élévation assise maison', like: 'v_lat_raise_db_assis', eq: 'halteres' })")
        check("modèle = variante pas encore prise : accepté, rattaché à son exercice d'origine", isinstance(v1, dict) and bool(v1.get("id")) and await J(f"getEx('{v1.get('id')}').like === 'lat_raise_db' && getEx('{v1.get('id')}').prim[0] === 'delt_lat'") is True, v1)
        cyc = await J(f"saveCustomEx({{ id: '{a1}', name: 'Élévation Panatta A', like: '{b1}', eq: 'machine' }})")
        check("boucle A → B → A impossible : la fiche s'ouvre", isinstance(cyc, dict) and await J(f"(() => {{ try {{ animFor('{a1}'); openSheet(exMuscleSheet('{a1}')); closeSheet(); return true; }} catch (e) {{ return String(e); }} }})()") is True, cyc)
        await pg.evaluate("(() => { const d = clone(Store.get('program', {})); d.customEx.c_loop1 = { id: 'c_loop1', name: 'L1', cat: 'Dos', prim: ['lats'], sec: [], focus: ['lats'], like: 'c_loop2' }; d.customEx.c_loop2 = { id: 'c_loop2', name: 'L2', cat: 'Dos', prim: ['lats'], sec: [], focus: ['lats'], like: 'c_loop1' }; Store.set('program', d); })()")
        check("boucle déjà dans les données (autre appareil) : pas de plantage", await J("(() => { try { animFor('c_loop1'); hasAnim('c_loop1'); varRoot('c_loop1'); return true; } catch (e) { return String(e); } })()") is True)
        mt = await J("(() => { const d = clone(Store.get('program', {})); d.customEx.c_plank = { id: 'c_plank', name: 'Planche maison', cat: 'Abdos', prim: ['abs'], sec: [], focus: ['abs'], mt: 'time' }; Store.set('program', d); return getEx(saveCustomEx({ name: 'Planche lestée', like: 'c_plank' }).id).mt; })()")
        check("mesure du modèle reprise quand on ne la change pas", mt == "time", mt)
        r4 = (await J("saveCustomEx({ name: 'Tirage Panatta', prim: ['lats'], sec: ['biceps_long'], eq: 'machine' })")).get("id")
        await J(f"saveCustomEx(Object.assign(customExForm('{r4}'), {{ name: 'Tirage Panatta 2' }}))")
        check("renommer ne change pas les muscles secondaires", await J(f"getEx('{r4}').sec") == ["biceps_long"], await J(f"getEx('{r4}').sec"))
        # supprimé : plus dans « Pas envie » ni dans les programmes
        await pg.evaluate(f"(() => {{ const d = clone(Store.get('program', {{}})); d.templates = Object.assign({{}}, d.templates, {{ Bras: Object.assign({{}}, program().Bras, {{ ex: program().Bras.ex.concat('{a1}') }}) }}); Store.set('program', d); }})()")
        check("avant suppression : dans « Pas envie » de l'élévation", await J(f"replacementsFor('lat_raise_db').includes('{a1}')") is True)
        await J(f"deleteCustomEx('{a1}')")
        check("supprimé : plus proposé dans « Pas envie »", await J(f"replacementsFor('lat_raise_db').includes('{a1}')") is False)
        check("supprimé : retiré des programmes", await J(f"program().Bras.ex.includes('{a1}')") is False)
        check("variante prise (v_…) : pas de Modifier / Supprimer dans sa fiche", await J("(() => { takeVar(0, 'v_lat_raise_cable_cable_derriere_le_dos', false); openSheet(exMuscleSheet('v_lat_raise_cable_cable_derriere_le_dos')); const n = document.querySelectorAll('#sheet [data-act=cxEdit]').length; closeSheet(); return n; })()") == 0)
        check("l'ancien « Créer et ajouter » du web passe par saveCustomEx", await J("(() => { document.body.insertAdjacentHTML('beforeend', '<input id=newExName value=\"Test web\"><select id=newExMuscle><option value=quads selected>q</option></select>'); ACT.createEx(); const id = liveWorkout().ex.at(-1).id; document.getElementById('newExName').remove(); document.getElementById('newExMuscle').remove(); return getEx(id).name === 'Test web' && getEx(id).prim[0] === 'quads' && getEx(id).mt === 'wr'; })()") is True)
      if "ecran" in PARTS:
        # partie indépendante : les exercices perso créés plus haut sont supprimés (sinon la proposition les reprend, à juste titre)
        await pg.evaluate("Object.keys(customEx()).forEach(id => deleteCustomEx(id))")
        await pg.evaluate("S.tab = 'workout'; render(); ACT.addEx()"); await pg.wait_for_timeout(300)
        sh = pg.locator("#sheet")
        await sh.locator("input[data-input=exQ]").fill("Élévation latérale Panatta"); await pg.wait_for_timeout(200)
        await sh.locator("[data-act=exNewOpen]").click(); await pg.wait_for_timeout(300)
        check("« Créer + » : nom pré-rempli avec la recherche", await sh.locator("#cxName").input_value() == "Élévation latérale Panatta")
        sug = await sh.locator(".cxsug").inner_text() if await sh.locator(".cxsug").count() else ""
        check("proposition « Ressemble à … ? »", "Élévations latérales (haltères)" in sug, sug)
        check("Plus d'options replié par défaut", await sh.locator("details.cxmore").get_attribute("open") is None)
        await sh.locator("[data-act=cxSugYes]").click(); await pg.wait_for_timeout(200)
        check("Oui → « Ressemble à » rempli", "Élévations latérales (haltères)" in await sh.locator(".cxlike").inner_text())
        await pg.screenshot(path=SH + "nouvel_exercice.png")
        n0 = await J("liveWorkout().ex.length")
        await sh.locator("[data-act=cxSave]").click(); await pg.wait_for_timeout(300)
        check("« Créer et ajouter à la séance » → carte ajoutée", await J("liveWorkout().ex.length") == n0 + 1 and await J("getEx(liveWorkout().ex.at(-1).id).name") == "Élévation latérale Panatta")
        cid = await J("liveWorkout().ex.at(-1).id")
        # « Autre… » puis fermeture par le fond : l'ajout suivant doit redevenir un ajout normal
        await pg.evaluate("ACT.addEx()"); await pg.wait_for_timeout(150)
        await sh.locator("[data-act=exNewOpen]").click(); await pg.wait_for_timeout(150)
        await sh.locator("[data-act=cxSugOther]").first.click(); await pg.wait_for_timeout(150)
        await pg.evaluate("closeSheet(); ACT.addEx()"); await pg.wait_for_timeout(200)
        n2 = await J("liveWorkout().ex.length")
        check("après « Autre… » abandonné : « Ajouter un exercice » normal (Créer + visible)", await sh.locator("[data-act=exNewOpen]").count() == 1)
        await pg.evaluate("S.exTab = 'all'; renderSheet()"); await pg.wait_for_timeout(150)
        await sh.locator("#exList .entry[data-v=lat_raise_db]").click(); await pg.wait_for_timeout(250)
        check("après « Autre… » abandonné : toucher une ligne ajoute à la séance", await J("liveWorkout().ex.length") == n2 + 1)
        # nom vide → message, rien créé
        await pg.evaluate("ACT.addEx()"); await pg.wait_for_timeout(200)
        await sh.locator("[data-act=exNewOpen]").click(); await pg.wait_for_timeout(200)
        await sh.locator("#cxName").fill(""); n1 = await J("Object.keys(customEx()).length")
        await sh.locator("[data-act=cxSave]").click(); await pg.wait_for_timeout(200)
        check("nom vide : message, rien créé", "nom" in (await sh.locator(".cxerr").inner_text()).lower() and await J("Object.keys(customEx()).length") == n1)
        # formulaire : la mesure du modèle est reprise si on n'y touche pas ; modifier un nom ne touche pas aux muscles secondaires
        await pg.evaluate("(() => { const d = clone(Store.get('program', {})); d.customEx.c_plank = { id: 'c_plank', name: 'Planche maison', cat: 'Abdos', prim: ['abs'], sec: [], focus: ['abs'], mt: 'time' }; Store.set('program', d); })()")
        await pg.evaluate("S.exItems = null; ACT.exNewOpen(); S.cx.name = 'Planche lestée maison'; S.cx.like = 'c_plank'; S.cx.likeName = 'Planche maison'; renderSheet()"); await pg.wait_for_timeout(150)
        await sh.locator("[data-act=cxSave]").click(); await pg.wait_for_timeout(250)
        check("formulaire : mesure du modèle reprise (durée)", await J("getEx(liveWorkout().ex.at(-1).id).mt") == "time", await J("getEx(liveWorkout().ex.at(-1).id).mt"))
        r5 = await J("saveCustomEx({ name: 'Tirage Panatta', prim: ['lats'], sec: ['biceps_long'], eq: 'machine' }).id")
        await pg.evaluate(f"openSheet(exMuscleSheet('{r5}'))"); await pg.wait_for_timeout(250)
        await sh.locator("[data-act=cxEdit]").click(); await pg.wait_for_timeout(200)
        await sh.locator("#cxName").fill("Tirage Panatta 2"); await sh.locator("[data-act=cxSave]").click(); await pg.wait_for_timeout(250)
        check("formulaire : renommer ne change pas les muscles secondaires", await J(f"getEx('{r5}').sec") == ["biceps_long"] and await J(f"getEx('{r5}').prim") == ["lats"], await J(f"[getEx('{r5}').prim, getEx('{r5}').sec]"))
        # fiche : Modifier / Supprimer
        await pg.evaluate(f"closeSheet(); openSheet(exMuscleSheet('{cid}'))"); await pg.wait_for_timeout(400)
        check("fiche d'un exercice perso : Modifier et Supprimer", await sh.locator("[data-act=cxEdit]").count() == 1 and await sh.locator("[data-act=cxDel]").count() == 1)
        await sh.locator("[data-act=cxEdit]").click(); await pg.wait_for_timeout(300)
        check("Modifier : formulaire rempli", await sh.locator("#cxName").input_value() == "Élévation latérale Panatta" and "Enregistrer" in await sh.locator("[data-act=cxSave]").inner_text())
        await sh.locator("#cxName").fill("Élévation Panatta"); await sh.locator("[data-act=cxSave]").click(); await pg.wait_for_timeout(300)
        check("Modifier : nom changé, même exercice", await J(f"getEx('{cid}').name") == "Élévation Panatta")
        await pg.evaluate(f"openSheet(exMuscleSheet('{cid}'))"); await pg.wait_for_timeout(300)
        await sh.locator("[data-act=cxDel]").click(); await pg.wait_for_timeout(200)
        check("Supprimer : demande une confirmation", await J(f"!customEx()['{cid}'].deleted") is True and await sh.locator("[data-act=cxDelOk]").count() == 1)
        await sh.locator("[data-act=cxDelOk]").click(); await pg.wait_for_timeout(300)
        check("Supprimer : confirmé → caché", await J(f"customEx()['{cid}'].deleted") is True)
        await pg.evaluate("document.documentElement.classList.add('dark'); ACT.addEx()"); await pg.wait_for_timeout(200)
        await sh.locator("[data-act=exNewOpen]").click(); await pg.wait_for_timeout(200)
        await sh.locator("#cxName").fill("Rotation Panatta"); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelector('details.cxmore').open = true"); await pg.wait_for_timeout(100)
        await pg.screenshot(path=SH + "nouvel_exercice_sombre.png")
        check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs" + (f" : {RES['bad']}" if RES['bad'] else ""))
  raise SystemExit(1 if RES["bad"] else 0)
asyncio.run(main())
