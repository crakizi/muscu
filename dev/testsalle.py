# « Ma salle » (11/12) — lot A : la liste du matériel, les trois lieux, les besoins de chaque exercice, la règle « faisable »
# (avec l'exercice déjà fait), et le branchement de Remplacer, du générateur et de la fiche d'un muscle. Aucun écran nouveau.
# Cahier docs/superpowers/specs/2026-12-11-ma-salle-design.md, exemples du § 14 (ceux des lots B à E arrivent avec leurs écrans).
# Lancer depuis dev/ : python3 testsalle.py (compile d'abord : python3 build.py --local).
import asyncio, json, os, subprocess, sys, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = 8898
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:400]})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# outils du test, posés dans la page : nom affiché (celui de la fiche pour une variante), identifiant d'après ce nom
OUTILS = """(() => {
  window.tNom = id => { const x = exAny(id), f = x.parent ? exFicheOf(id) : null; return (f && f.nom) || x.name; };
  window.tId = nom => { const k = Object.keys(window.EX_FICHE || {}).find(k => (exFicheOf(k) || {}).nom === nom); if (k) return k;
    const x = allEx().find(x => x.name === nom); return x ? x.id : null; };
  window.tFait = (id, lieu, quand) => Store.set("w-t" + Math.round(quand), Object.assign({ name: "Test", start: quand - 60000, end: quand, ex: [{ id, sets: [{ w: 40, r: 10, t: quand }] }] }, lieu ? { lieu } : {}));
  return true; })()"""

async def main():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args=["--headless=new"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      ev = pg.evaluate
      async def wait(ms=250): await pg.wait_for_timeout(ms)
      async def boot():
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await wait(500)
        await ev("localStorage.clear()"); await pg.reload(); await wait(500)
        await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await ev("demoSeed()"); await pg.reload(); await wait(700)
        await ev("Store.set('profile', Object.assign({}, Store.get('profile', {}), { level: 2 }))"); await ev(OUTILS)

      # ---------- 0. la liste et les cases de départ (§ 4, § 5) ----------
      await boot()
      L = await ev("SALLE.lignes.map(l => ({ id: l.id, nom: l.nom, onglet: l.onglet, rare: !!l.rare }))")
      n = lambda o: len([l for l in L if l["onglet"] == o and not l["rare"]])
      check("liste : 46 lignes + 4 rares, en 3 onglets (Matériel 24, Machines 17, Cardio 5)", len(L) == 50 and len([l for l in L if l["rare"]]) == 4 and (n("materiel"), n("machines"), n("cardio")) == (24, 17, 5),
            (len(L), n("materiel"), n("machines"), n("cardio")))
      check("3 lieux fixes : En salle, À la maison, Dehors", await ev("SALLE_LIEUX.map(l => l[1])") == ["En salle", "À la maison", "Dehors"])
      dep = await ev("Object.fromEntries(SALLE_LIEUX.map(l => [l[0], SALLE.lignes.filter(x => salleCoche(l[0], x.id)).map(x => x.id)]))")
      check("cases de départ en salle : les 46, pas les 4 rares", len(dep["salle"]) == 46 and not set(dep["salle"]) & {l["id"] for l in L if l["rare"]}, len(dep["salle"]))
      check("cases de départ à la maison : haltères, élastiques, banc réglable", set(dep["maison"]) == {"halteres", "elastiques", "banc"}, dep["maison"])
      check("cases de départ dehors : barre de traction, barres de dips", set(dep["dehors"]) == {"barre_traction", "barres_dips"}, dep["dehors"])
      sans = await ev("allEx().filter(x => !SALLE.need(x.id)).map(x => x.id)")
      check("chaque exercice du catalogue a ses besoins dans la table", sans == [], sans[:10])
      check("chaque variante de nos exercices aussi", await ev("Object.keys(EX_DB).flatMap(r => EX_DB[r][2].map(v => varKey(r, v))).filter(k => !SALLE.need(k))") == [])

      # ---------- 12. une personne qui avait l'app avant ----------
      avant = await ev("({ w: workouts().length, p: JSON.stringify(Store.get('program', {})), s: Store.get('salle', null), sheet: !!document.querySelector('.sheet') })")
      check("ex. 12 : rien de noté, lieu habituel « En salle », aucune question au lancement", avant["s"] is None and not avant["sheet"] and await ev("lieuHabituel()") == "salle" and await ev("lieuDuJour()") == "salle")
      gym0 = await ev("[...new Set(GYM_MACHINES.flatMap(m => m.ex))]"); ok = set(await ev("[...salleExIds('salle')]"))
      tot = await ev("allEx().length")
      check("lot A : en salle, tout coché → tous les exercices d'avant, et bien plus", set(gym0) <= ok and len(ok) > 1400 and set(await ev("[...gymExIds()]")) == ok, (len(gym0), len(ok), tot))
      non = await ev("allEx().filter(x => !exFaisable(x.id, 'salle')).map(x => ({ n: x.name, b: SALLE.need(x.id) }))")
      rares = {l["id"] for l in L if l["rare"]}
      check("en salle, tout coché : seuls restent dehors les exercices des 4 lignes rares et ceux qui ne se font pas en salle (chaise, serviette…)",
            all(x["b"]["inc"] or any(set(g) <= rares for g in x["b"]["g"]) for x in non) and len(non) < 60, [x["n"] for x in non if not (x["b"]["inc"] or any(set(g) <= rares for g in x["b"]["g"]))][:8])

      # ---------- 1 et 2. Remplacer « Développé couché (barre) » en salle ----------
      await ev("S.tab = 'workout'; render()"); await ev("ACT.startW({ dataset: { v: 'Pecs/Dos' } })"); await wait(400)
      await ev("updW(w => { w.ex.unshift({ id: 'bench_press', sets: [] }); })"); await wait(200)   # la séance d'exemple n'a pas le développé couché
      ids = await ev("liveWorkout().ex.map(e => e.id)"); k = ids.index("bench_press") if "bench_press" in ids else -1
      check("la séance s'ouvre avec le lieu habituel (lieu du jour noté sur la séance)", k >= 0 and await ev("liveWorkout().lieu") == "salle", ids)
      await ev("tFait('bench_press', 'salle', Date.now() - 86400000)")   # une séance passée de développé couché : 40 kg × 10
      v = await ev(f"replaceView({k})"); noms = [r["name"] for r in v["sug"]]
      check("ex. 1 : tout coché → des variantes aux haltères, à la machine et à la Smith", any("haltères" in x for x in noms) and any("machine" in x.lower() and "smith" not in x.lower() for x in noms) and any("Smith" in x for x in noms), noms)
      check("ex. 1 : « Développé couché (haltères) » et « Développé couché (Smith machine) » en font partie", "Développé couché (haltères)" in noms and "Développé couché (Smith machine)" in noms, noms)
      await ev(f"rpOpen({k})"); await wait(350); st = await pg.inner_text(".sheet")
      check("ex. 1 : la fenêtre Remplacer les affiche, « 8 dans ta salle · Tout afficher › »", "Développé couché (Smith machine)" in st and "8 dans ta salle" in st and "Tout afficher ›" in st, st[:200])
      hal = next(r for r in v["sug"] if r["name"] == "Développé couché (haltères)")
      check("une variante jamais prise garde sa ligne « on part à environ … kg »", "on part à environ" in hal["line"], hal["line"])
      await ev("closeSheet()"); await wait(150)
      await ev("salleSet('salle', 'smith', false)")
      v2 = await ev(f"replaceView({k}, true)"); dedans = await ev(f"rankFor('bench_press', liveWorkout().ex.map(e => e.id), false, 'salle').list.map(c => tNom(c.id))")
      check("ex. 2 : « Smith machine » décochée → plus aucune variante à la Smith proposée", not [x for x in dedans if "smith" in x.lower()] and not [r for r in v2["sug"] + v2["risky"] if "smith" in r["name"].lower()], [x for x in dedans if "smith" in x.lower()])
      sm = [r for r in v2["out"] if "smith" in r["name"].lower()]
      check("ex. 2 : elles sont sous « Tout afficher », marquées « pas dans ta salle »", len(sm) >= 2 and all(r["line"].endswith("pas dans ta salle") for r in sm), [(r["name"], r["line"]) for r in v2["out"]])
      await ev(f"rpOpen({k})"); await wait(300); await pg.click(".sheet [data-act=rpAll]"); await wait(350); st = await pg.inner_text(".sheet")
      check("ex. 2 : à l'écran aussi", "Développé couché (Smith machine)" in st and "pas dans ta salle" in st)
      smid = next(r["id"] for r in sm if r["name"] == "Développé couché (Smith machine)")
      await pg.click(f".sheet [data-act=rpTake][data-v='{smid}']"); await wait(400)
      check("prendre une variante jamais prise la crée et la met dans la séance", await ev(f"liveWorkout().ex[{k}].id") == smid and await ev(f"!!customEx()[{smid!r}]"), smid)
      check("décocher n'a touché que « En salle »", await ev("salleCoche('salle', 'smith')") is False and await ev("Object.keys(Store.get('salle').c)") == ["salle"])
      await ev("salleSet('salle', 'smith', true)"); await ev("ACT.cancelW && (S.confirm = null)"); await ev("Store.del(liveWorkout()._id)"); await wait(200)

      # ---------- 3, 4, 5, 6. à la maison, dehors, un lieu sans rien ----------
      await boot()
      I = await ev("({ dch: tId('Développé couché (haltères)'), pompes: tId('Pompes'), course: (allEx().find(x => /course à pied/i.test(x.name) && exRubOf(x) === 'cardio') || {}).id })")
      check("les exercices des exemples existent", all(I.values()), I)
      f = lambda id, lieu: ev(f"exFaisable({id!r}, {lieu!r})")
      check("ex. 3 : à la maison, « Développé couché (haltères) » faisable", await f(I["dch"], "maison") is True)
      check("ex. 3 : à la maison, « Développé couché (barre) » pas faisable", await f("bench_press", "maison") is False)
      check("ex. 3 : à la maison, « Tractions » pas faisable, « Pompes » oui", await f("pull_up", "maison") is False and await f(I["pompes"], "maison") is True)
      nsalle = await ev("salleExIds('salle').size")
      await ev("salleSet('maison', 'barre_traction', true)")
      check("ex. 4 : on coche « Barre de traction » à la maison → « Tractions » faisable", await f("pull_up", "maison") is True)
      check("ex. 4 : rien ne change en salle ni dehors", await ev("salleExIds('salle').size") == nsalle and await ev("Object.keys(Store.get('salle').c)") == ["maison"] and await f("bench_press", "dehors") is False)
      check("ex. 5 : dehors, tractions, dips et pompes faisables", await f("pull_up", "dehors") is True and await f("dips", "dehors") is True and await f(I["pompes"], "dehors") is True)
      barre = await ev("allEx().filter(x => exEqOf(x) === 'barre' && exFaisable(x.id, 'dehors')).map(x => x.name)")
      check("ex. 5 : dehors, aucun exercice à la barre", barre == [], barre[:8])
      await ev("SALLE.lignes.forEach(l => salleSet('dehors', l.id, false))")
      r6 = await ev("allEx().filter(x => exFaisable(x.id, 'dehors')).map(x => ({ n: x.name, g: SALLE.need(x.id).g.length, rub: exRubOf(x) }))")
      check("ex. 6 : un lieu où rien n'est coché → seuls les exercices sans matériel (et le cardio, les sports)", len(r6) > 300 and all(x["g"] == 0 or x["rub"] in ("cardio", "sports") for x in r6), [x["n"] for x in r6 if x["g"] and x["rub"] not in ("cardio", "sports")][:8])
      check("ex. 6 : ni tractions ni dips", await f("pull_up", "dehors") is False and await f("dips", "dehors") is False)

      # ---------- 9, 10, 11. exercice perso, cardio et sports, recherche ----------
      await ev("(() => { const d = clone(Store.get('program', {})); d.customEx = d.customEx || {}; d.customEx.c_test = { id: 'c_test', name: 'Mon exercice à moi', cat: 'Autre', prim: ['pec_mid'], sec: [], focus: [] }; Store.set('program', d); })()")
      check("ex. 9 : un exercice créé par la personne est faisable dans les trois lieux", [await f("c_test", l) for l in ("salle", "maison", "dehors")] == [True, True, True])
      check("ex. 10 : « Course à pied (extérieur) » en salle : jamais retiré", await f(I["course"], "salle") is True and await f(I["course"], "maison") is True)
      libres = await ev("allEx().filter(x => ['cardio', 'sports'].includes(exRubOf(x)) && !SALLE.need(x.id).g.length && SALLE_LIEUX.some(l => !exFaisable(x.id, l[0]))).map(x => x.name)")
      check("le cardio sans appareil et les sports : faisables partout (natation, vélo dehors, football…)", libres == [], libres[:8])
      await ev("salleSet('salle', 'tapis', false)")
      tapis = await ev("allEx().filter(x => /tapis/i.test(x.name) && exRubOf(x) === 'cardio').map(x => exFaisable(x.id, 'salle'))")
      check("un appareil de cardio de la liste suit sa case (tapis décoché → plus de course sur tapis)", len(tapis) >= 3 and not any(tapis) and await f(I["course"], "salle") is True, tapis)
      await ev("salleSet('salle', 'tapis', true)")
      cnt = []
      for l in ("salle", "maison", "dehors"):
        await ev(f"setLieuHabituel({l!r})"); cnt.append(await ev("['curl', 'squat', ''].map(q => exSearch(allEx(), { q }, exUseStats()).length)"))
      check("ex. 11 : la recherche donne le même nombre de résultats quel que soit le lieu", cnt[0] == cnt[1] == cnt[2] and cnt[0][0] > 20, cnt)
      await ev("setLieuHabituel('salle')")

      # ---------- 16, 17. « déjà fait dans ce lieu » ----------
      await boot(); now = await ev("Date.now()")
      check("ex. 16 : à la maison, « Leg extension » pas faisable au départ", await f("leg_ext", "maison") is False)
      await ev(f"tFait('leg_ext', 'maison', {now - 5000})")
      check("ex. 16 : faite une fois avec le lieu du jour « À la maison » → faisable à la maison", await f("leg_ext", "maison") is True)
      check("ex. 16 : les autres machines ne le deviennent pas, et rien ne change dehors", await f("leg_curl", "maison") is False and await f("leg_press", "maison") is False and await f("leg_ext", "dehors") is False)
      sq = await ev("ensureVariant('squat', tId('Squat (Smith machine)'))")
      await ev(f"tFait({sq!r}, 'salle', {now - 4000})")
      check("ex. 17 : « Squat (Smith machine) » déjà fait en salle → faisable", sq and await f(sq, "salle") is True, sq)
      await ev("salleSet('salle', 'smith', false)")
      check("ex. 17 : on décoche « Smith machine » ensuite → plus faisable, plus proposé", await f(sq, "salle") is False and sq not in await ev("rankFor('leg_press', [], false, 'salle').list.map(c => c.id)"))
      await ev(f"tFait({sq!r}, 'salle', Date.now() + 2000)")
      check("ex. 17 : refait en salle → de nouveau faisable (la case reste décochée)", await f(sq, "salle") is True and await ev("salleCoche('salle', 'smith')") is False)
      check("… et les autres exercices à la Smith restent hors de sa salle", await f(await ev("tId('Développé couché (Smith machine)')"), "salle") is False)
      # les séances d'avant cette fonction comptent pour le premier lieu habituel choisi ; changer de lieu habituel plus tard ne les déplace pas
      await boot()
      check("séances d'avant : comptent pour le lieu habituel (en salle), pas pour la maison", await f("leg_press", "maison") is False and await ev("workouts().some(w => !w.lieu && w.ex.some(e => e.id === 'leg_press' && e.sets.length))"))
      await ev("setLieuHabituel('salle'); setLieuHabituel('maison')")
      check("changer de lieu habituel plus tard ne déplace pas son passé", await ev("lieuHabituel()") == "maison" and await f("leg_press", "maison") is False)
      await boot(); await ev("setLieuHabituel('maison')")
      check("première réponse « À la maison » : ce qu'elle faisait déjà y reste faisable", await f("leg_press", "maison") is True)

      # ---------- le lieu du jour : Remplacer ; le lieu habituel : générateur et fiche d'un muscle ----------
      await boot(); await ev("S.tab = 'workout'; render()"); await ev("ACT.startW({ dataset: { v: 'Pecs/Dos' } })"); await wait(400)
      await ev("updW(w => { w.ex.unshift({ id: 'bench_press', sets: [] }); })"); await wait(200)   # la séance d'exemple n'a pas le développé couché
      k = (await ev("liveWorkout().ex.map(e => e.id)")).index("bench_press")
      await ev("updW(w => { w.lieu = 'dehors'; })")
      vd = await ev(f"replaceView({k})"); pas = await ev(f"{json.dumps([r['id'] for r in vd['sug']])}.filter(id => !exFaisable(id, 'dehors')).map(tNom)")
      check("Remplacer suit le lieu du jour (dehors) : que du faisable dehors, pompes et dips en tête", vd["lieu"] == "dehors" and pas == [] and len(vd["sug"]) == 8 and any("Pompes" in r["name"] for r in vd["sug"]) and any(r["id"] == "dips" for r in vd["sug"]), [r["name"] for r in vd["sug"]])
      check("… sans toucher au lieu habituel ni à la séance", await ev("lieuHabituel()") == "salle" and await ev(f"liveWorkout().ex[{k}].id") == "bench_press")
      await ev("Store.del(liveWorkout()._id)"); await wait(150)
      g = await ev("genProgram({ days: 4, minutes: 60, prio: [], goal: 'hyp' }).days.flatMap(d => d.ex.map(e => e.id))")
      check("générateur en salle, tout coché : nos exercices seulement, comme avant", len(g) > 10 and await ev(f"{json.dumps(g)}.every(id => !getEx(id).lib)"), g[:6])
      await ev("workouts().forEach(w => Store.del(w._id)); Store.set('salle', { lieu: 'maison' })")
      gm = await ev("genProgram({ days: 4, minutes: 60, prio: [], goal: 'hyp' }).days.flatMap(d => d.ex.map(e => e.id))")
      pasm = await ev(f"{json.dumps(gm)}.filter(id => !exFaisable(id, 'maison')).map(tNom)")
      check("générateur à la maison (personne sans passé) : que du faisable à la maison, complété par le catalogue", len(gm) > 10 and pasm == [] and await ev(f"{json.dumps(gm)}.some(id => getEx(id).lib)"), pasm)
      check("le texte du générateur nomme le lieu", "faisable <b>à la maison</b>" in await ev("genSheet()"))
      fm = await ev("salleChoix(x => x.prim.includes('pec_mid'), 'maison', 6).map(x => x.id)")
      check("fiche d'un muscle : exercices faisables dans le lieu habituel", len(fm) >= 3 and await ev(f"{json.dumps(fm)}.every(id => exFaisable(id, 'maison'))"), fm)
      ban = await ev("(() => { banEx('bench_press'); return Object.values(program()).flatMap(t => t.ex).filter(id => !EX[id] && !customEx()[id]); })()")
      check("« Ne plus me le proposer » ne met jamais une variante pas encore créée dans un programme", ban == [], ban)
      # section ⚠ « Peuvent charger ton épaule » : jamais remplie par le reste du catalogue (squat → arrachés, épaulés-développés)
      rk = await ev("(() => { painAgree(); if (!pains().some(p => p.zone === 'epaule')) painAdd('epaule', 2, 'profil'); const st = exUseStats(), r = rankFor('squat', [], false, 'salle'); return { loin: r.risky.filter(c => exAny(c.id).lib && !st[c.id]).map(c => tNom(c.id)), liste: r.list.length, doux: r.list.every(c => !c.risk || !c.risk.length) }; })()")
      check("douleur à l'épaule, on remplace le squat : la section ⚠ ne contient aucun exercice inconnu du catalogue, la liste reste celle qui ménage l'épaule", rk["loin"] == [] and rk["liste"] >= 8 and rk["doux"], rk)

      # ---------- gardé hors ligne, prêt pour la synchro ----------
      await boot(); await ev("salleSet('salle', 'm_hack', false); setLieuHabituel('dehors')"); await wait(200)
      check("rangé avec les réglages de la personne (document « salle », comme « program » et « profile » : gardé sur l'appareil, synchronisé)", await ev("Store.meta ? !!Store.meta.dirty.salle : true") and await ev("JSON.parse(localStorage.getItem('muscu_v1')).salle.lieu") == "dehors")
      await pg.reload(); await wait(700)
      check("gardé après rechargement (hors ligne)", await ev("salleCoche('salle', 'm_hack')") is False and await ev("lieuHabituel()") == "dehors" and await ev("exFaisable('hack_squat', 'salle')") is False)
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
  sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
