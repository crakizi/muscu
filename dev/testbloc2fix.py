# Bloc 2 : relecture complète (7 relecteurs indépendants + vérification de chaque point, 01/12).
# Chaque défaut confirmé est reproduit ici avant d'être corrigé. Lancer depuis dev/ après `python3 build.py --local` : python3 testbloc2fix.py
import asyncio, json, os, subprocess, time, re
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8839")); SH = f"{D}/shots/relecture/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

def source_part():
  # iPhone : la table des tailles de disques couvre tous les disques possibles (0,5 et 1 kg compris)
  P = open(os.path.join(D, "..", "mobile", "src", "data", "plates.ts"), encoding="utf-8").read()
  allp = re.search(r"PLATES_ALL = \[([^\]]*)\]", P); dim = re.search(r"PLATE_DIM[^=]*= \{([^}]*)\}", P)
  keys = set(float(k) for k in re.findall(r"([\d.]+):", dim.group(1))) if dim else set()
  check("iPhone : taille dessinée pour chaque disque (0,5 et 1 kg compris)", allp and keys >= set(float(x) for x in allp.group(1).split(",")), sorted(keys))
  B = open(os.path.join(D, "..", "mobile", "src", "data", "bridge.ts"), encoding="utf-8").read()
  check("iPhone : la cloche n'est plus forcée à « son » si le profil n'a rien choisi", "out.restAlert = pr.restAlert || 'son'" not in B)
  check("iPhone : la synchro de la cloche vit hors de l'écran Séance (toujours active)", "Rest.onAlertChange" in open(os.path.join(D, "..", "mobile", "src", "app", "index.tsx"), encoding="utf-8").read())
  check("iPhone : le moteur dit ce qu'il sait faire (pas de faux boutons avec une app web plus ancienne)", "out.caps" in B)
  # relecture des corrections : le profil n'est jamais réécrit tout seul (sinon un téléphone neuf écrase taille, poids, objectif du compte)
  I = open(os.path.join(D, "..", "mobile", "src", "app", "index.tsx"), encoding="utf-8").read()
  check("iPhone : le profil n'est écrit que quand on touche la cloche (jamais tout seul au démarrage)", "Rest.alertOn()" not in I and I.count("setRestAlert") == 1, I.count("setRestAlert"))
  check("iPhone : la synchro de la cloche ne redessine pas toute l'app à chaque changement", "function RestAlertSync" in I and "useWebVersion()" not in I.split("export default function Home")[1].split("function RestAlertSync")[0])

async def main():
  source_part()
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:220]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def txt(sel="#app"): return await pg.inner_text(sel) if await pg.locator(sel).count() else ""
      async def fresh():
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(350)
        await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(500)
      RAW = "(f => { const w = liveWorkout(), o = clone(Store.get(w._id)); f(o); Store.set(w._id, o); })"

      # ===== disques de 0,5 et 1 kg : la séance s'affiche (web) =====
      await fresh()
      await A("setProfileKeys({ plateMin: 0.5 })")
      r1 = await J("(() => { try { return plateHTML(106, 'barre'); } catch (e) { return 'ERREUR ' + e.message; } })()")
      await A("setProfileKeys({ plateMin: 1 })")
      r2 = await J("(() => { try { return plateHTML(107, 'barre'); } catch (e) { return 'ERREUR ' + e.message; } })()")
      check("disques 0,5 / 1 kg : le dessin de la barre ne plante plus", "ERREUR" not in r1 and "ERREUR" not in r2 and "0,5" in r1 and "+ 1" in r2.replace("&nbsp;", " "), [r1[-80:], r2[-80:]])
      await A("setProfileKeys({ plateMin: 1.25 })")

      # ===== séries à rattraper : jamais dans le document programme ; pas d'accumulation ; retrouvées après « ma version » =====
      await fresh()
      await A("progActivate('cat:hb4'); ACT.startW({ dataset: { v: 'Haut A' } }); updW(o => { o.ex[0].sets.push({ w: 60, r: 8, rir: 2, wu: false, t: Date.now() }); })")
      doc0 = await J("JSON.stringify(Store.get('program'))")
      await A("finishLive(false, 'keep')")
      check("« garder pour la prochaine fois » n'écrit pas le document programme (pas de conflit entre appareils)", await J("JSON.stringify(Store.get('program'))") == doc0)
      await A("ACT.startW({ dataset: { v: 'Haut A' } })")
      ex1 = await J("liveWorkout().extra || {}")
      check("… la séance suivante reprend les séries à rattraper", ex1.get("bench_press") == 2 and ex1.get("row_neutral_close") == 3, ex1)
      doc1 = await J("JSON.stringify(Store.get('program'))")
      check("… sans écrire le document programme au départ non plus", doc1 == doc0)
      await A("finishLive(false, 'keep')")
      await A("ACT.startW({ dataset: { v: 'Haut A' } })")
      ex2 = await J("liveWorkout().extra || {}")
      check("pas d'accumulation : seules les séries du plan de base manquées sont reportées", ex2.get("bench_press") == 3 and ex2.get("row_neutral_close") == 3, ex2)
      await A("ACT.cancelWok ? ACT.cancelWok() : Store.del(liveWorkout()._id)")
      await A("ACT.startW({ dataset: { v: 'Haut A' } })")
      check("séance abandonnée : les séries à rattraper reviennent", (await J("liveWorkout().extra || {}")).get("bench_press") == 3)
      await A("updW(o => { o.ex.splice(5, 1); }); finishLive(true, 'keep')")
      vh = await J("Store.get('program').active")
      await A("ACT.startW({ dataset: { v: 'Haut A' } })")
      check("« Terminer et garder » (programme du catalogue → ma version) : les séries à rattraper suivent", vh != "cat_hb4" and (await J("liveWorkout().extra || {}")).get("bench_press") == 3, [vh, await J("liveWorkout().extra")])
      await A("Store.del(liveWorkout()._id)")

      # ===== fermeture automatique : séance vide retirée ; pause acceptée gardée =====
      await fresh()
      await A("ACT.startW({ dataset: { v: 'Bras' } })"); wid = await J("liveWorkout()._id")
      await A(RAW + "(o => { o.start -= 6 * 36e5; o.touch = o.start; })")
      await A("autoCloseCheck()")
      check("séance oubliée SANS série : retirée comme « Abandonner » (pas de fausse séance faite)", await J(f"Store.get('{wid}')") is None and not await J("!!liveWorkout()"))
      await A("ACT.startW({ dataset: { v: 'Bras' } }); updW(o => { o.ex[0].sets.push({ w: 10, r: 10, wu: false, t: Date.now() }); })"); wid = await J("liveWorkout()._id")
      await A(RAW + "(o => { const T = Date.now(); o.start = T - 7 * 36e5; o.ex[0].sets[0].t = T - 6.8 * 36e5; o.pauses = [{ a: T - 6.7 * 36e5 }]; o.paused = T - 6.7 * 36e5; o.touch = T - 6.7 * 36e5; })")
      await A("autoCloseCheck()")
      W = await J(f"Store.get('{wid}')")
      check("fermeture d'une séance en pause : la pause reste enlevée (durée ≈ 18 min)", W and not W["live"] and abs(await J(f"Math.round(wDurMs(Store.get('{wid}')) / 60000)") - 18) <= 1, W and await J(f"Math.round(wDurMs(Store.get('{wid}')) / 60000)"))

      # ===== proposition de pause : « Je continue » tient pour tout le trou =====
      await fresh()
      await A("ACT.startW({ dataset: { v: 'Bras' } }); ACT.tab({ dataset: { v: 'workout' } })")
      await A(RAW + "(o => { o.start -= 20 * 60000; o.touch = o.start; })")
      await A("wAskOff(); updW(o => { o.notes = 'x'; })")
      await A(RAW + "(o => { o.touch = Date.now() + 0; })")
      check("après « Je continue », une modification ne refait pas proposer la pause pour le même trou", await J("sxPauseAsk(liveWorkout(), Date.now() + 20 * 60000, 15)") is None, await J("sxPauseAsk(liveWorkout(), Date.now() + 20 * 60000, 15)"))
      await A("updW(o => { o.ex[0].sets.push({ w: 10, r: 10, wu: false, t: Date.now() }); })")
      ask = await J("sxPauseAsk(liveWorkout(), Date.now() + 16 * 60000, 15)")
      check("… une nouvelle série ouvre un nouveau trou (minutes justes)", ask and ask["min"] == 16, ask)
      await A("Store.del(liveWorkout()._id)")

      # ===== séries pas cochées pour « Mon programme » (pas de nombre de séries écrit) =====
      await fresh()
      await A("ACT.startW({ dataset: { v: 'Pecs/Dos' } }); updW(o => { o.ex[0].sets.push({ w: 65, r: 8, wu: false, t: Date.now() }); })")
      U = await J("uncheckedInfo()")
      last = await J("exerciseHistory(liveWorkout().ex[0].id, liveWorkout()._id)[0].sets.filter(s => !s.wu).length")
      id0 = await J("liveWorkout().ex[0].id")
      check("Mon programme : séries prévues = celles de la dernière fois (séries pas cochées signalées)", U and any(x["id"] == id0 and x["miss"] == last - 1 for x in U["items"]), U and U["items"][:2])
      check("… et « Modifier le programme » montre le même nombre", await J(f"peLine(program()['Pecs/Dos'], program()['Pecs/Dos'].ex[0]).startsWith('{last} ×')"), await J("peLine(program()['Pecs/Dos'], program()['Pecs/Dos'].ex[0])"))
      await A("Store.del(liveWorkout()._id)")

      # ===== superset dans « Modifier le programme » =====
      await fresh()
      await A("progEditStart('mine'); S.pe.sel = 'Bras'; S.pe.exi = 0; ACT.tab({ dataset: { v: 'progs' } })")
      check("Modifier le programme › exercice : « Superset »", await pg.locator("select[data-input=peSS]").count() == 1)
      await pg.select_option("select[data-input=peSS]", await J("S.pe.sessions['Bras'].ex[1]")); await pg.wait_for_timeout(150)
      await pg.screenshot(path=SH + "r1-superset-modifier.png")
      await A("ACT.peSave()")
      ss = await J("program()['Bras'].ss || {}")
      check("… le superset est gardé dans la séance du programme (2 exercices)", len(ss) == 2 and len(set(ss.values())) == 1, ss)
      await A("ACT.startW({ dataset: { v: 'Bras' } })")
      check("… et repris en séance", await J("liveWorkout().ex.filter(e => e.ss).length") == 2)
      await A("Store.del(liveWorkout()._id)")

      # ===== la pilule de repos ne cache pas les boutons des fenêtres =====
      await A("ACT.startW({ dataset: { v: 'Bras' } }); ACT.tab({ dataset: { v: 'workout' } }); restStart(liveWorkout().ex[0].id, false); ACT.wMore()"); await pg.wait_for_timeout(300)
      top = await J("document.getElementById('restBar').getBoundingClientRect().top")
      await pg.screenshot(path=SH + "r2-pilule-en-haut.png")
      check("fenêtre ouverte : la pilule de repos passe en haut (ne cache pas les boutons)", top < 120, top)
      await A("closeSheet(); restStop(); Store.del(liveWorkout()._id)")

      # ===== exercices bannis / supprimés : ne reviennent pas en changeant de programme =====
      await fresh()
      await A("progAddCat('hb4'); banEx('bench_press'); progActivate('cat_hb4')")
      check("exercice banni : absent du programme qu'on active", "bench_press" not in json.dumps(await J("program()['Haut A'].ex")), await J("program()['Haut A'].ex"))

      # ===== remplacer un exercice puis « Terminer et garder » : ses séries / reps / repos suivent =====
      await A("ACT.startW({ dataset: { v: 'Bas A' } }); takeAlt(0, 'hack_squat', false); finishLive(true)")
      t = await J("program()['Bas A']")
      check("remplacement gardé : séries, reps visées et repos suivent le nouvel exercice", t["ex"][0] == "hack_squat" and t["sets"].get("hack_squat") == 3 and t["reps"].get("hack_squat") == [6, 8] and t["rest"].get("hack_squat") == 150, [t["ex"][:2], t["sets"].get("hack_squat"), t["reps"].get("hack_squat"), t["rest"].get("hack_squat")])

      # ===== fiche du catalogue depuis Explorer = la copie déjà dans Mes programmes =====
      await A("ACT.progOpen({ dataset: { v: 'cat:fb3' } })")
      check("fiche d'un programme pas encore ajouté : « Rendre actif »", await pg.locator(".pgo2").count() == 1)
      await A("ACT.progOpen({ dataset: { v: 'cat:hb4' } })")
      check("fiche du catalogue déjà actif (ma version ou copie) : « ✓ Programme actif », pas de nouvelle copie", "Programme actif" in await txt() or await J("Store.get('program').active") != "cat_hb4", (await txt())[:200])

      # ===== « Créer + » dans Modifier le programme ajoute l'exercice à la séance modifiée =====
      await fresh()
      await A("progEditStart('mine'); S.pe.sel = 'Bras'; ACT.tab({ dataset: { v: 'progs' } }); ACT.peAddEx()"); await pg.wait_for_timeout(150)
      check("Modifier › Ajouter un exercice : « Créer + » présent", await pg.locator("#sheet [data-act=exNewOpen]").count() == 1)
      await pg.screenshot(path=SH + "r3-creer-dans-modifier.png")
      await A("ACT.exNewOpen(); S.cx.prim = { muscles: ['lats'] }; S.cx.noLike = true; renderSheet(); document.getElementById('cxName').value = 'Rowing perso test'; ACT.cxSave()")
      check("… l'exercice créé est ajouté à la séance modifiée (pas à une séance en cours)", "Rowing perso test" in await J("S.pe.sessions['Bras'].ex.map(x => getEx(x).name)"), await J("S.pe.sessions['Bras'].ex"))

      # ===== Explorer › recette et carte des calories : aujourd'hui =====
      await A("S.pe = null; ACT.tab({ dataset: { v: 'today' } }); S.day = addDays(todayKey(), -1); ACT.tab({ dataset: { v: 'explore' } })"); await pg.wait_for_timeout(150)
      await pg.click(".xcard[data-act=fiOpen] >> nth=0"); await pg.wait_for_timeout(150); await pg.click("[data-act=fiAte]"); await pg.wait_for_timeout(150)
      check("Explorer › recette : ajoutée à aujourd'hui (pas au jour ouvert dans le Journal)", await J("S.day") == await J("todayKey()"))
      await A("closeSheet(); S.day = addDays(todayKey(), -1); ACT.tab({ dataset: { v: 'home' } })"); await pg.click(".hcal .hcal-big"); await pg.wait_for_timeout(150)
      check("Accueil › carte des calories : ouvre le Journal d'aujourd'hui", await J("[S.tab, S.day === todayKey()]") == ["today", True])

      # ===== « Séance légère » désactivable même pendant une décharge =====
      await A("Store.set('deload', { until: addDays(todayKey(), 3), last: todayKey() }); ACT.startW({ dataset: { v: 'Bras' } }); updW(o => { o.light = false; })")
      check("« Séance légère : non » pour aujourd'hui l'emporte sur la décharge", await J("isDeload()") is False)
      await A("Store.del(liveWorkout()._id); Store.set('deload', {})")

      # ===== superset : le remplaçant garde le superset ; pas de superset d'un seul exercice =====
      await A("ACT.startW({ dataset: { v: 'Bras' } }); ssLinkLive(0, 1); takeAlt(1, 'tri_push_rope', false)")
      check("remplacer un exercice d'un superset : le remplaçant reste dans le superset", await J("liveWorkout().ex.filter(e => e.ss).map(e => e.id)") == [await J("liveWorkout().ex[0].id"), "tri_push_rope"])
      await A("Store.del(liveWorkout()._id)")
      await A("const d = clone(Store.get('program')); d.templates = d.templates || {}; d.templates.Bras = Object.assign({}, program().Bras, { ss: { lat_raise_cable: 'A', zzz_parti: 'A' } }); Store.set('program', d); ACT.startW({ dataset: { v: 'Bras' } })")
      check("modèle avec un superset cassé (exercice parti) : pas d'étiquette seule en séance ni de « Superset retiré »", await J("liveWorkout().ex.filter(e => e.ss).length") == 0 and not await J("liveChanges() && liveChanges().lines.some(l => l.sym === '⛓')"))
      await A("Store.del(liveWorkout()._id)")

      # ===== petits points =====
      check("« fait hier » compte les jours du calendrier", await J("agoFr(parseKey(addDays(todayKey(), -1)).getTime() + 23 * 36e5)") == "fait hier")
      check("même durée estimée sur la fiche du catalogue et dans Séance", await J("(() => { const c = progCat('hb4'); const s = progCatSessions(c); const m = Object.values(s).map(progEstMin); return Math.round(m.reduce((a, b) => a + b, 0) / m.length / 5) * 5 === progCatMin(c); })()"))
      # la dernière séance faite est « Bras » (les séances d'exemple changent selon le jour de la semaine : le samedi, la dernière est « Jambes »
      # et la prochaine est alors vraiment la 1re, « Bras 2 ») ; renommée, elle doit rester reconnue : la prochaine est celle d'après « Bras »
      await A("Store.set('w-alias', { live: false, name: 'Bras', start: Date.now() - 2 * 36e5, end: Date.now() - 36e5, warm: {}, notes: '', ex: [{ id: program().Bras.ex[0], sets: [{ w: 10, r: 8, wu: false, t: Date.now() - 2 * 36e5 }] }] })")
      nx0 = await J("progNext().name")
      await A("progEditStart('mine'); S.pe.sel = 'Bras'; ACT.tab({ dataset: { v: 'progs' } })")
      await pg.fill("#peSName", "Bras 2"); await pg.dispatch_event("#peSName", "change"); await pg.wait_for_timeout(100)
      check("renommer une séance ne redessine pas sous le doigt (le prochain toucher marche)", await J("S.pe.sel") in ("Bras", "Bras 2") and await pg.locator("#peSName").count() == 1)
      await A("ACT.peUp(); ACT.peSave()")
      check("séance renommée : la prochaine séance reste dans l'ordre (alias)", await J("workouts().find(w => !w.live).name") == "Bras" and nx0 not in (None, "Bras", "Bras 2") and await J("progNext().name") == nx0, [nx0, await J("progNext().name")])
      await A("Store.del('w-alias')")
      await A("ACT.startW({ dataset: { v: 'Pecs/Dos' } }); ACT.tab({ dataset: { v: 'workout' } }); wPauseNow(Date.now() - 3 * 60000)"); await pg.wait_for_selector(".pbanner", timeout=4000); await pg.wait_for_timeout(200)
      check("bandeau « en pause » : les minutes avancent (3 min)", "3 min" in await txt(".pbanner"), await txt(".pbanner"))
      # écran de séance du 17/12 (pareil que l'iPhone) : l'en-tête est « Nom ▾ » + temps dessous (#svClock), ⏱ et « Terminer » sur la même rangée
      hd = await J("(() => { const c = document.querySelector('#svClock'), h = document.querySelector('.svhdr'), lh = parseFloat(getComputedStyle(c).fontSize) * 1.5, kids = [...h.children].map(e => e.getBoundingClientRect()); return { clock: c.textContent, uneLigne: c.getBoundingClientRect().height <= lh, titreNowrap: getComputedStyle(document.querySelector('.svtitle b')).whiteSpace === 'nowrap', rangee: kids.every(r => r.top < kids[0].bottom && r.bottom > kids[0].top) }; })()")
      check("en-tête de séance sur une ligne (durée sans retour à la ligne)", isinstance(hd, dict) and hd["uneLigne"] and hd["titreNowrap"] and hd["rangee"] and "en pause" in hd["clock"], hd)
      await A("S.wMode = '3d'; render()"); await pg.wait_for_timeout(300)
      check("Salle 3D en pause : « Reprendre » présent", await pg.locator("[data-act=wResume]").count() >= 1)
      await A("S.wMode = 'list'; wResume(); Store.del(liveWorkout()._id); ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(200)
      t = await txt()
      check("onglet Séance : plus de « Séance conseillée » qui contredit la prochaine séance", "Séance conseillée aujourd'hui" not in t)
      await A("ACT.tab({ dataset: { v: 'progs' } })")
      check("bord gauche sur Mes programmes : pas de saut vers l'Accueil", await J("swipeBlocked(document.body)") is True)
      check("Réglages muscu : la cloche est dite « dans l'app iPhone »", "iPhone" in await J("viewRegMuscu()"))
      check("classes de l'Accueil séparées de l'historique d'exercice (.hrow)", await J("homeHTML().includes('hmrow') && !homeHTML().includes('class=\"hsea hrow')"))
      # ===== relecture des corrections (relecteur neuf, 01/12) =====
      await fresh()
      await A("ACT.startW({ dataset: { v: 'Pecs/Dos' } }); updW(o => { for (let k = 0; k < 2; k++) o.ex[0].sets.push({ w: 60, r: 8, wu: false, t: Date.now() }); })")
      plan0 = await J("planSets(program()['Pecs/Dos'], liveWorkout().ex[0].id)")
      alt = await J("replacementsFor(liveWorkout().ex[0].id, liveWorkout().ex.map(e => e.id))[0]")
      await A(f"takeAlt(0, '{alt}', false); updW(o => {{ o.ex[1].sets.push({{ w: 50, r: 8, wu: false, t: Date.now() }}); }})")
      U = await J("uncheckedInfo()")
      mA = next((x["miss"] for x in ((U or {}).get("items") or []) if x["id"] == alt), 0)
      check("remplacé après 2 séries : le remplaçant ne doit que le reste du plan (pas tout le plan)", mA == max(0, plan0 - 3), [plan0, mA])
      await A("Store.del(liveWorkout()._id)")
      await A("(() => { const id = program()['Pecs/Dos'].ex[0]; Store.set('w-test5', { _id: 'w-test5', start: Date.now() - 60000, end: Date.now() - 30000, name: 'Pecs/Dos', live: false, ex: [{ id, sets: Array.from({ length: 5 }, () => ({ w: 60, r: 8, wu: false, t: Date.now() - 60000 })) }] }); })()")
      await A("Store.set('deload', { until: addDays(todayKey(), 3), last: todayKey() }); ACT.startW({ dataset: { v: 'Pecs/Dos' } }); ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(200)
      nd = await J("prDeloadSets(planSets(program()['Pecs/Dos'], liveWorkout().ex[0].id))")
      # écran de séance du 17/12 (pareil que l'iPhone) : la ligne « 🔋 Décharge : environ N séries » de l'ancienne carte devient le nombre de lignes à faire
      nr = await J("document.querySelectorAll('#app .svblk')[0].querySelectorAll('.svrw').length")
      check("décharge : la carte dit le même nombre de séries que le repère (séries prévues partout pareil)", await J("isDeload()") is True and isinstance(nd, int) and 0 < nd < await J("planSets(program()['Pecs/Dos'], liveWorkout().ex[0].id)") and nr == nd, [nd, nr])
      await A("Store.del(liveWorkout()._id); Store.del('w-test5'); Store.set('deload', {})")
      await A("(() => { const id = program()['Bras'].ex[0]; Store.set('w-test12', { _id: 'w-test12', start: Date.now() - 60000, end: Date.now() - 30000, name: 'Bras', live: false, ex: [{ id, sets: Array.from({ length: 12 }, () => ({ w: 10, r: 10, wu: false, t: Date.now() - 60000 })) }] }); })()")
      await A("progEditStart('mine'); S.pe.sel = 'Bras'; S.pe.exi = 0; ACT.peSetsN({ dataset: { v: '-1' } })")
      check("Modifier › Séries − marche même si la dernière fois avait 12 séries", await J("planSets(S.pe.sessions['Bras'], S.pe.sessions['Bras'].ex[0])") == 11, await J("planSets(S.pe.sessions['Bras'], S.pe.sessions['Bras'].ex[0])"))
      await A("S.pe = null; Store.del('w-test12')")
      n1 = await J("(() => { progEditStart('mine'); ACT.peAddS(); const n = S.pe.order[S.pe.order.length - 1]; S.pe.sessions[n].ex = ['squat']; ACT.peSave(); return n; })()")
      await A(f"progEditStart('mine'); S.pe.sel = '{n1}'; peRename('Jambes perso'); S.pe.sel = null; ACT.peSave()")
      n2 = await J("(() => { progEditStart('mine'); delete S.pe.sessions['Jambes perso']; S.pe.order = S.pe.order.filter(x => x !== 'Jambes perso'); ACT.peAddS(); const n = S.pe.order[S.pe.order.length - 1]; S.pe.sessions[n].ex = ['bench_press']; ACT.peSave(); return n; })()")
      check("ancien nom réutilisé par une nouvelle séance (« ＋ Ajouter une séance ») : ses séances à elle ne sont plus prises pour l'ancienne", n1 == n2 and await J(f"progSesName(progRecords().mine, '{n2}')") == n2, [n1, n2, await J("progRecords().mine.renamed")])
      await A("progEditStart('mine'); S.pe.sel = 'Bras'; ACT.tab({ dataset: { v: 'progs' } })"); await pg.wait_for_timeout(150)
      await pg.fill("#peSName", "Pecs/Dos"); await pg.dispatch_event("#peSName", "change"); await pg.wait_for_timeout(100)
      check("renommer avec un nom déjà pris : le champ revient à l'ancien nom (refus visible)", await pg.input_value("#peSName") == "Bras", await pg.input_value("#peSName"))
      await A("S.pe = null")
      await A("Store.set('deload', { until: addDays(todayKey(), 3), last: todayKey() }); ACT.startW({ dataset: { v: 'Pecs/Dos' } }); updW(o => { o.light = false; })")
      check("« Séance légère : non » ne change que la séance (pas la carte « décharge » de l'Accueil / du Journal)", await J("isDeloadReal()") is True and await J("isDeload()") is False)
      await A("Store.del(liveWorkout()._id); Store.set('deload', {})")
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]

asyncio.run(main())
