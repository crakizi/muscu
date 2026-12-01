# Bloc 2, livraison B (01/12) : programmes — catalogue, Mes programmes (option 1 sans favoris), fiche, Modifier, réglages avancés,
# prochaine séance dans l'ordre, migration du programme actuel en « Mon programme » sans rien perdre.
# Lancer depuis dev/ après `python3 build.py --local` : python3 testprog2.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8833")); SH = f"{D}/shots/programmes/"; os.makedirs(SH, exist_ok=True)
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

def module_part():
  js = open(os.path.join(D, "src", "progrules.js"), encoding="utf-8").read() + """
console.log(JSON.stringify({
  w: [prWeek('2026-12-01', '2026-12-01'), prWeek('2026-11-30', '2026-12-06'), prWeek('2026-11-30', '2026-12-07'), prWeek('2026-11-29', '2026-11-30'), prWeek(null, '2026-12-01')],
  n: [prNext(['A','B','C'], 'B'), prNext(['A','B','C'], 'C'), prNext(['A','B','C'], 'X'), prNext([], 'A')],
  v: [1,2,3,4,5].map(k => prWave([6,8], k, 'prog')).concat([prWave([6,8], 4, 'fixe'), prWave([1,3], 4, 'prog')]),
  d: [prDeloadWeek(6,6), prDeloadWeek(5,6), prDeloadWeek(12,6), prDeloadWeek(2,2), prDeloadWeek(null,6)],
  s: [4,3,1,5,0].map(prDeloadSets),
  f: [prFixed({A:[0,3],B:[1]}, ['A','B'], 0), prFixed({A:[0,3],B:[1]}, ['A','B'], 2), prFixed({}, ['A'], 2)],
  r: [prRangeStep([6,8],1), prRangeStep([6,8],-1), prRangeStep([7,9],1), prRangeStep([15,20],1), prRangeStep([3,5],-1)]
}));"""
  r = subprocess.run([NODE, "-e", js], capture_output=True, text=True)
  if r.returncode: print(r.stderr[-600:]); check("progrules.js se charge dans Node", False); return
  o = json.loads(r.stdout)
  check("semaine du programme : 1 la semaine d'activation, 2 le lundi suivant", o["w"] == [1, 1, 2, 2, None], o["w"])
  check("prochaine séance dans l'ordre (après la dernière, puis on recommence)", o["n"] == ["C", "A", "A", None], o["n"])
  check("« Progressif » : +2, +1, 0, −1 rep puis on recommence ; « Fixes » inchangé ; jamais sous 1", o["v"] == [[8, 10], [7, 9], [6, 8], [5, 7], [8, 10], [6, 8], [1, 2]], o["v"])
  check("décharge : la dernière semaine de chaque bloc de N semaines (N ≥ 3)", o["d"] == [True, False, True, False, False], o["d"])
  check("décharge : environ moitié moins de séries, au moins 1", o["s"] == [2, 2, 1, 3, 2], o["s"])
  check("jours fixes : séance du jour, sinon la prochaine et dans combien de jours", o["f"] == [{"today": "A", "next": "A", "inDays": 0}, {"today": None, "next": "A", "inDays": 1}, {"today": None, "next": None, "inDays": None}], o["f"])
  check("reps visées − / ＋ : fourchette voisine", o["r"] == [[6, 10], [5, 8], [8, 10], [15, 20], [3, 5]], o["r"])

async def web_part():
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
      async def click(sel, wait=250): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def shot(n): await pg.screenshot(path=SH + n)
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(600)
      keys0 = await J("Store.ids('').sort()"); doc0 = await J("Store.get('program', {})"); P0 = await J("(() => { const P = program(); delete P['Séance libre']; return P; })()")
      names0 = list(P0.keys())

      # ===== onglet Séance : prochaine séance dans l'ordre (rien n'est écrit tant qu'on ne touche à rien) =====
      await click("#nav [data-v=workout]")
      t = await txt()
      last = await J("workouts().find(w => !w.live && Object.keys(program()).includes(w.name)).name")
      nxt = await J("progNext().name"); exp = [n for n in names0 if P0[n]["ex"]]; exp = exp[(exp.index(last) + 1) % len(exp)] if last in exp else exp[0]
      check("Séance : la prochaine séance dans l'ordre (après la dernière faite)", nxt == exp, [last, nxt, exp])
      check("Séance : nom du programme en haut (un tap pour changer), carte « Prochaine séance » + Commencer", await pg.locator(".pchip").count() == 1 and "Mon programme" in t and "prochaine séance" in t.lower() and await pg.locator(".phero [data-act=startW]").count() == 1, t[:200])
      check("Séance : « Changer de séance » replié", await pg.locator(".pchg").count() == 0)
      await click(".plink")
      ch = await J("[...document.querySelectorAll('.pchg button')].map(b => b.dataset.v)")
      check("« Changer de séance » : toutes les séances + Séance libre", ch == names0 + ["Séance libre"], ch)
      check("rien n'est écrit dans les données tant qu'on ne touche à rien", "progs" not in await J("Store.get('program', {})"))
      await shot("b1-seance.png")

      # ===== Mes programmes, catalogue, fiche =====
      await click(".pchip")
      t = await txt()
      check("Mes programmes : « Mon programme » actif en haut, Découvrir des programmes", await J("S.tab") == "progs" and "programme actif" in t.lower() and "Mon programme" in t and "Découvrir des programmes" in t, t[:160])
      check("onglet Séance allumé dans Mes programmes", await J("document.querySelector('#nav .on')?.dataset.v") == "workout")
      await click("button[data-v=explore]")
      cards = await J("[...document.querySelectorAll('.xrow')][0].innerText")
      check("Explorer › Programmes : Fait pour moi + le catalogue (Full Body 3 j, Haut / Bas 4 j, PPL 6 j, Full Body 2 j)", all(x in cards for x in ["Fait pour moi", "Full Body · 3 jours", "Haut / Bas · 4 jours", "Push / Pull / Legs · 6 jours", "Full Body · 2 jours"]), cards)
      await click(".xcard[data-v='cat:hb4']")
      t = await txt()
      check("fiche : nom, « Chaque muscle 2×/semaine · intermédiaire · ~55 min », 4 séances avec leurs muscles", "Haut / Bas · 4 jours" in t and "intermédiaire · ~55 min" in t and await pg.locator(".pses").count() == 4 and "pecs" in t, t[:300])
      check("fiche : « Modifier » en haut, Rendre actif + ＋ Ajouter à mes programmes, sans graphique du cycle", await pg.locator("[data-act=progEdit]").count() == 1 and await pg.locator(".pgo2").count() == 1 and await pg.locator(".pgo3").count() == 1 and await pg.locator("canvas").count() == 0)
      await shot("b3-fiche.png")
      await click(".pgo3")
      doc1 = await J("Store.get('program', {})")
      check("Ajouter : « Mes programmes » créé, programme actuel = création active « Mon programme »", doc1.get("active") == "mine" and doc1["progs"]["mine"]["name"] == "Mon programme" and doc1["progs"]["mine"]["src"] == "perso", list(doc1.get("progs", {}).keys()))
      check("migration : copie de sécurité de l'ancien programme (templates, only)", doc1.get("migr2", {}).get("templates") == doc0.get("templates", {}) and doc1["migr2"]["only"] == bool(doc0.get("only")))
      check("migration : « Mon programme » garde toutes ses séances et leurs exercices", doc1["progs"]["mine"]["sessions"] == P0, [list(doc1["progs"]["mine"]["sessions"].keys()), names0])
      check("Ajouter ne change pas le programme proposé dans Séance", await J("(() => { const P = program(); delete P['Séance libre']; return P; })()") == P0)
      check("fiche : plus de « Ajouter » une fois dans la liste", await pg.locator(".pgo3").count() == 0)
      await click(".pgo2", 400)
      doc2 = await J("Store.get('program', {})")
      check("Rendre actif : le catalogue devient actif, ses séances dans Séance", doc2["active"] == "cat_hb4" and await J("Object.keys(program())") == ["Haut A", "Bas A", "Haut B", "Bas B", "Séance libre"], await J("Object.keys(program())"))
      check("Rendre actif : « Mon programme » garde ses séances dans sa fiche", doc2["progs"]["mine"]["sessions"] == P0)
      check("message « Remplace … dans Séance · ta progression est gardée »", "ta progression est gardée" in await J("[...document.querySelectorAll('.toast')].map(t => t.textContent).join(' ')"))
      await click("#nav [data-v=workout]")
      t = await txt()
      check("Séance : « Haut / Bas · 4 jours · semaine 1 » et prochaine = Haut A", "semaine 1" in t and await J("progNext().name") == "Haut A", t[:160])
      check("Accueil : la ligne séance suit le programme actif", "Haut A" in json.dumps(await J("homeSession(todayKey())")) or (await J("homeSession(todayKey()).kind")) in ["repos", "fait"])
      # séance du catalogue : séries, fourchette et repos de la séance
      await A("ACT.startW({ dataset: { v: 'Haut A' } })"); await pg.wait_for_timeout(200)
      check("séance : fourchette de la séance (bench 6-8, rowing 8-10)", await J("[repRange('bench_press'), repRange('row_neutral_close')]") == [[6, 8], [8, 10]])
      check("séance : repos de la séance (2 min 30 au développé couché)", await J("restDefault('bench_press')") == 150)
      check("séance : repère « Série 1/3 »", "Série 1/3" in await txt())
      await A("updW(w => { w.ex[0].sets.push({ w: 60, r: 8, rir: 2, wu: false, t: Date.now() }); w.ex.splice(5, 1); })")
      await A("finishLive(true)"); await pg.wait_for_timeout(300)
      doc3 = await J("Store.get('program', {})"); R3 = doc3["progs"]["cat_hb4"]
      check("« Terminer et garder » sur un programme du catalogue = ta version (création)", R3["src"] == "perso" and R3["name"] == "Haut / Bas · 4 jours (ma version)" and R3.get("from") == "hb4", [R3.get("src"), R3.get("name")])
      check("… et le catalogue garde l'original", len(await J("progCatSessions(progCat('hb4'))['Haut A'].ex")) == 6 and len(await J("program()['Haut A'].ex")) == 5)
      check("dernière utilisation notée", R3.get("used") and R3["used"] > 0)
      # Mes programmes : liste triée, créations
      await click("#nav [data-v=workout]"); await click(".pchip")
      rows = await J("[...document.querySelectorAll('.prow')].map(r => r.dataset.id)")
      check("liste : l'actif en haut, les autres avec « Activer »", rows == ["mine"] and await pg.locator(".prow [data-act=progAct]").count() == 1, rows)
      check("📁 Mes créations replié en bas", await pg.locator("details.pcrea:not([open])").count() == 1)
      await shot("b2-mes-programmes.png")
      await click(".prow [data-act=progAct]", 400)
      check("Activer « Mon programme » : ses séances reviennent exactement", await J("(() => { const P = program(); delete P['Séance libre']; return P; })()") == P0)
      doc4 = await J("Store.get('program', {})")
      check("… et « ta version » garde la séance modifiée", len(doc4["progs"]["cat_hb4"]["sessions"]["Haut A"]["ex"]) == 5)
      # retirer : catalogue (bandeau Annuler) puis création (confirmation, Mes créations, supprimer pour de bon)
      ppl = await J("progAddCat('ppl6')")
      await A("render()")
      await A("ACT.progRmOk({ dataset: { v: 'cat_ppl6' } })")
      check("retirer un programme : « Retiré de Mes programmes · Annuler »", await pg.locator(".pundo button[data-act=progUndo]").count() == 1 and await J("Store.get('program').progs.cat_ppl6.removed") is True)
      await click(".pundo button")
      check("Annuler : il revient", await J("Store.get('program').progs.cat_ppl6.removed") is False)
      box = await pg.locator(".prow[data-id='cat_hb4']").bounding_box()
      await pg.mouse.move(box["x"] + 200, box["y"] + box["height"] / 2); await pg.mouse.down(); await pg.mouse.move(box["x"] + 120, box["y"] + box["height"] / 2, steps=4); await pg.mouse.move(box["x"] + 20, box["y"] + box["height"] / 2, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(300)
      t = await txt()
      check("glisser ← une création : « Retirer … ? Il n'est pas supprimé : 📁 Mes créations »", "Il n'est pas supprimé" in t and await pg.locator("[data-act=progRmHard]").count() == 1, t[-300:])
      await shot("b2b-retirer-creation.png")
      await click("[data-act=progRmOk]")
      check("retirée : plus dans la liste, toujours dans Mes créations", await pg.locator(".prow[data-id='cat_hb4']").count() == 0 and "retiré" in await J("document.querySelector('.pcrea').textContent"))
      await A("ACT.progUnrm({ dataset: { v: 'cat_hb4' } })")
      box = await pg.locator(".prow[data-id='cat_ppl6']").bounding_box()
      await pg.mouse.move(box["x"] + 30, box["y"] + box["height"] / 2); await pg.mouse.down(); await pg.mouse.move(box["x"] + 120, box["y"] + box["height"] / 2, steps=4); await pg.mouse.move(box["x"] + 300, box["y"] + box["height"] / 2, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(400)
      check("glisser → : « Rendre actif »", await J("Store.get('program').active") == "cat_ppl6", await J("Store.get('program').active"))
      await A("progActivate('mine'); render()")
      await A("S.pRm = { id: 'cat_hb4' }; render()"); await click("[data-act=progRmHard]")
      check("« Supprimer pour de bon… » : 2e confirmation", "pour de bon ?" in await txt())
      await click("[data-act=progDel]")
      check("supprimé pour de bon (séances déjà faites gardées)", "cat_hb4" not in await J("Object.keys(Store.get('program').progs)") and await J("workouts().filter(w => w.name === 'Haut A').length") == 1)
      check("le programme actif ne peut pas être retiré", await J("progRemove('mine')") is False)

      # ===== Modifier le programme =====
      await A("ACT.progOpen({ dataset: { v: 'cat:fb3' } })"); await click("[data-act=progEdit]")
      check("Modifier un programme du catalogue : note « tes changements créent ta version »", "créent" in await txt() and "ta version" in await txt())
      await pg.fill("#peName", "Full Body · 3 jours"); await click("[data-act=peDays][data-v='1']")
      await A("ACT.peDropS(0, 1)")
      check("≡ glisser : ordre des séances", await J("S.pe.order") == ["Full Body B", "Full Body A"])
      await click("[data-act=peAddS]")
      check("＋ Ajouter une séance : séance vide, ouverte", await J("[S.pe.order.length, S.pe.sel]") == [3, "Séance C"])
      await click("[data-act=peAddEx]"); await A("ACT.pickEx({ dataset: { v: 'face_pull' } })")
      check("＋ Ajouter un exercice : même écran que pendant la séance, ajouté à la séance", await J("S.pe.sessions['Séance C'].ex") == ["face_pull"])
      await click("[data-act=peEx][data-v='0']")
      await click("[data-act=peSetsN][data-v='1']"); await click("[data-act=peReps][data-v='1']")
      await pg.select_option("#peRest", "90"); await pg.wait_for_timeout(100)
      t = await txt()
      check("exercice : Séries − 4 ＋, Reps visées, Repos, Charge de départ auto", "Séries" in t and "Reps visées" in t and "Repos" in t and "auto (dernière fois)" in t and await J("S.pe.sessions['Séance C'].sets.face_pull") == 4, await J("S.pe.sessions['Séance C']"))
      await shot("b4-exercice.png")
      await click("[data-act=peSetsOpen]")
      check("série par série : une ligne par série", await pg.locator(".psetrow").count() == 5)
      await click("[data-act=pePAdd]"); await pg.select_option(".psetrow:last-child select[data-input=pePt]", "d"); await pg.wait_for_timeout(100)
      pl = await J("S.pe.sessions['Séance C'].plan.face_pull")
      check("＋ Ajouter une série + type dégressive", len(pl) == 5 and pl[-1]["t"] == "d" and await J("S.pe.sessions['Séance C'].sets.face_pull") == 5, pl)
      await shot("b4b-serie-par-serie.png")
      await click("[data-act=peSetsUp]"); await click("[data-act=peExUp]"); await click("[data-act=peUp]")
      await click("[data-act=peRmS][data-v='Full Body A']")
      check("⊖ une séance : confirmation", "Retirer la séance" in await txt())
      await click("[data-act=peRmSOk]")
      await click(".padv summary")
      t = await txt()
      check("Réglages avancés (repliés) : Noter le RIR, Décharge, Reps chaque semaine, Échauffement auto, Jours fixes", all(x in t for x in ["Noter le RIR", "Décharge", "Reps chaque semaine", "Échauffement auto", "Jours fixes"]))
      await click("[data-act=peAdv][data-k=rir]"); await click("[data-act=peAdv][data-k=deload]"); await click("[data-act=peEvery][data-v='-1']"); await click("[data-act=peEvery][data-v='-1']"); await click("[data-act=peEvery][data-v='-1']")
      await click("[data-act=peWave][data-v=prog]")
      await shot("b5-reglages-avances.png")
      await click("[data-act=peSave]", 400)
      doc5 = await J("Store.get('program', {})"); ids = [k for k in doc5["progs"] if doc5["progs"][k].get("from") == "fb3"]
      check("Enregistrer un programme du catalogue = « ma version » dans Mes programmes", len(ids) == 1 and doc5["progs"][ids[0]]["name"] == "Full Body · 3 jours (ma version)" and doc5["progs"][ids[0]]["src"] == "perso", ids)
      R5 = doc5["progs"][ids[0]] if ids else {}
      check("… séances dans l'ordre, séance ajoutée, plan série par série gardé", list(R5.get("sessions", {}).keys()) == ["Full Body B", "Séance C"] and R5["sessions"]["Séance C"]["plan"]["face_pull"][-1]["t"] == "d" and R5["sessions"]["Séance C"]["rest"]["face_pull"] == 90)
      check("… réglages : RIR non, décharge toutes les 3 semaines, Progressif, 4 jours", R5.get("adv", {}).get("rir") is False and R5["adv"]["deload"] is True and R5["adv"]["every"] == 3 and R5["adv"]["wave"] == "prog" and R5.get("days") == 4, R5.get("adv"))
      await A(f"progActivate('{ids[0]}')")
      await A(f"(() => {{ const d = clone(Store.get('program')); d.progs['{ids[0]}'].actAt = addDays(todayKey(), -14); Store.set('program', d); }})()")
      check("semaine 3 : décharge programmée (toutes les 3 semaines)", await J("[progWeekNow(), isDeload()]") == [3, True])
      check("Progressif semaine 3 : fourchette de base", await J("repRange('face_pull')") == await J("repRangeBase('face_pull')"))
      await A(f"(() => {{ const d = clone(Store.get('program')); d.progs['{ids[0]}'].actAt = todayKey(); Store.set('program', d); }})()")
      check("Progressif semaine 1 : +2 reps", await J("(() => { const b = repRangeBase('rdl'); const r = repRange('rdl'); return r[0] - b[0]; })()") == 2)
      await A("ACT.startW({ dataset: { v: 'Séance C' } }); ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(200)
      check("RIR désactivé dans le programme : pas de pastilles RIR en séance", await pg.locator("[data-act=dRir]").count() == 0 and await pg.locator("[data-act=dWu]").count() >= 1)
      check("série par série en séance : « Série 1/5 »", "Série 1/5" in await txt(), [await J("progSetHint(liveWorkout(), liveWorkout().ex[0].id, 0)"), await J("liveWorkout().ex.map(e => e.id)"), (await txt())[:400]])
      await A("ACT.cancelW ? (liveWorkout() && Store.del(liveWorkout()._id)) : 0"); await pg.wait_for_timeout(200)
      # jours fixes
      wd = await J("(new Date().getDay() + 6) % 7")
      await A(f"(() => {{ const d = clone(Store.get('program')); const R = d.progs[d.active]; R.adv.fixed = true; R.adv.fdays = {{ 'Séance C': [{wd}], 'Full Body B': [{(wd + 2) % 7}] }}; Store.set('program', d); }})()")
      check("jours fixes : la séance du jour", await J("[progNext().name, progNext().rest]") == ["Séance C", None])
      check("jours fixes : jour muscu pour la nutrition, le lendemain repos", await J("[plannedType(todayKey()), plannedType(addDays(todayKey(), 1))]") == ["muscu", "repos"])
      await A(f"(() => {{ const d = clone(Store.get('program')); const R = d.progs[d.active]; R.adv.fdays = {{ 'Full Body B': [{(wd + 2) % 7}] }}; Store.set('program', d); }})()")
      nx = await J("progNext()")
      await A("ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(150)
      check("jours fixes, pas de séance aujourd'hui : « Repos aujourd'hui · prochaine séance … »", nx["name"] == "Full Body B" and nx["rest"] == 2 and "repos aujourd'hui" in (await txt()).lower(), nx)
      # générateur : « Remplacer mon programme » crée une création active, l'ancien reste
      before = await J("Store.get('program').active")
      await A("S.gen = { days: [{ name: 'Jour 1', ex: [{ id: 'squat', sets: 3 }] }, { name: 'Jour 2', ex: [{ id: 'bench_press', sets: 3 }] }] }; ACT.genSave({ dataset: { v: 'replace' } })"); await pg.wait_for_timeout(200)
      doc6 = await J("Store.get('program', {})")
      check("générateur « Remplacer mon programme » : nouvelle création active, l'ancien reste dans Mes programmes", doc6["progs"][doc6["active"]]["name"] == "Fait pour moi · 2 j" and before in doc6["progs"] and await J("Object.keys(program())") == ["Jour 1", "Jour 2", "Séance libre"])
      # données : rien de perdu
      keys1 = await J("Store.ids('').sort()")
      check("Store : aucune clé supprimée", set(keys0) <= set(keys1), sorted(set(keys0) - set(keys1)))
      check("document programme : ranges, rest, banned, customEx gardés", all(doc6.get(k) == doc0.get(k) for k in ["ranges", "banned", "customEx"] if k in doc0), [k for k in ["ranges", "banned", "customEx"] if doc6.get(k) != doc0.get(k)])
      # Explorer : recherche dans le catalogue ; sombre
      await A("ACT.tab({ dataset: { v: 'explore' } })"); await pg.fill("#xq", "haut"); await pg.wait_for_timeout(200)
      check("Explorer : la recherche trouve « Haut / Bas »", "Haut / Bas" in await txt("#xres"))
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); progActivate('mine'); ACT.tab({ dataset: { v: 'progs' } })"); await pg.wait_for_timeout(200)
      await shot("b2c-mes-programmes-sombre.png")
      await A("ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(200); await shot("b1b-seance-sombre.png")
      await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme()")
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

module_part()
asyncio.run(web_part())
print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]
