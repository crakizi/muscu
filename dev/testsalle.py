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
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []; pg.set_default_timeout(8000)
      pg.on("pageerror", lambda e: errs.append(str(e)))
      ev = pg.evaluate
      async def wait(ms=250): await pg.wait_for_timeout(ms)
      async def boot():
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await wait(500)
        await ev("localStorage.clear()"); await pg.reload(); await wait(500)
        await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await ev("demoSeed()"); await pg.reload(); await wait(700)
        await ev("Store.set('profile', Object.assign({}, Store.get('profile', {}), { level: 2 }))"); await ev(OUTILS)
      # la personne d'exemple a déjà vu la question du lieu (demo_seed.js) ; neuf() : quelqu'un qui ne l'a jamais vue (document « salle » absent)
      async def neuf():
        await boot(); await ev("Store.del('salle')"); await pg.reload(); await wait(700); await ev(OUTILS)

      # ---------- 0. la liste et les cases de départ (§ 4, § 5) ----------
      await neuf()   # quelqu'un qui avait l'app avant « Ma salle » : aucun document « salle »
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

      # ---------- lot B : les images (§ 9), l'écran « Ton matériel » (§ 8.2) et Profil › Ma salle (§ 8.3) ----------
      await boot()
      ids = [l["id"] for l in L]; imgs = await ev("window.SALLE_IMG")
      import base64
      dossier = os.path.join(os.path.dirname(D), "mobile", "assets", "salle")
      memes = all(os.path.exists(os.path.join(dossier, i + ".webp")) and open(os.path.join(dossier, i + ".webp"), "rb").read() == base64.b64decode(imgs.get(i, ",").split(",", 1)[1]) for i in ids)
      poids = [os.path.getsize(os.path.join(dossier, i + ".webp")) for i in ids if os.path.exists(os.path.join(dossier, i + ".webp"))]
      check("images : une par ligne (50), en petits fichiers, les mêmes pour le site et pour l'iPhone", sorted(imgs.keys()) == sorted(ids) and memes and len(poids) == 50 and max(poids) < 12000 and sum(poids) < 250000, [len(imgs), memes, max(poids or [0]), sum(poids)])
      await ev("S.tab = 'profile'; render()"); await wait(250)
      ent = await ev("(() => { const b = document.querySelector('#app [data-act=msOpen]'); return b ? b.textContent.replace(/\\s+/g, ' ').trim() : null; })()")
      check("Profil : une ligne « Ma salle › » avec le lieu habituel et le nombre de cases", ent is not None and "Ma salle" in ent and "en salle, 46 sur 46" in ent, ent)
      await pg.click("#app [data-act=msOpen]"); await wait(300)
      tete = await ev("({ h1: document.querySelector('#app h1').textContent, past: document.querySelector('.mspast').textContent.replace(/\\s+/g, ' ').trim(), sub: document.querySelector('#msSub').textContent, hab: !!document.querySelector('[data-act=msHabMenu]'), u: document.documentElement.dataset.u, canvas: document.querySelectorAll('canvas').length, enr: [...document.querySelectorAll('#app button')].some(b => /Enregistrer/.test(b.textContent)) })")
      check("Profil › Ma salle : le lieu dans une pastille avec un menu, « Lieu habituel · 46 sur 46 », « Changer », couleur Muscu", tete["h1"] == "Ma salle" and "En salle ▾" in tete["past"] and tete["sub"] == "Lieu habituel · 46 sur 46" and tete["hab"] and tete["u"] == "muscu", tete)
      # le haut sur une seule ligne (décision de Vuthy, 11/12 à 13 h 10) : plus de carte foncée ni de phrase d'aide, la liste commence plus haut
      li = await ev("(() => { const r = q => document.querySelector(q).getBoundingClientRect(), p = r('.msligne .mspast'), m = r('.msligne #msSub'), c = r('.msligne [data-act=msHabMenu]'), l = r('.msligne'), h = r('#app h1'), t = r('.mstabs'); return { memeLigne: Math.abs((p.top + p.bottom) / 2 - (m.top + m.bottom) / 2) < 4 && Math.abs((p.top + p.bottom) / 2 - (c.top + c.bottom) / 2) < 4 && p.right <= m.left + 1 && m.right <= c.left + 1, haut: l.height, changer: document.querySelector('.msligne [data-act=msHabMenu]').textContent, label: document.querySelector('.msligne [data-act=msHabMenu]').getAttribute('aria-label'), carte: !!document.querySelector('.mslieu, .card.mslieu'), aide: /Décoche seulement/.test(document.querySelector('#app').textContent), ecart: t.top - h.bottom, cible: Math.min(p.height, c.height), fond: getComputedStyle(document.querySelector('.msligne')).backgroundColor }; })()")
      check("le haut tient sur une seule ligne : pastille, mention, « Changer » côte à côte ; plus de carte foncée ni de phrase d'aide", li["memeLigne"] and li["haut"] <= 48 and li["changer"] == "Changer" and li["label"] == "Changer de lieu habituel" and not li["carte"] and not li["aide"] and li["fond"] in ("rgba(0, 0, 0, 0)", "transparent"), li)
      check("la liste commence plus haut : les onglets sont à moins de 70 px sous le titre (avant : plus de 150), et les deux boutons se touchent bien (38 px au moins)", li["ecart"] < 70 and li["cible"] >= 38, li)
      check("la liste n'allume pas le moteur 3D (aucun dessin 3D à l'écran) et n'a pas de bouton « Enregistrer »", tete["canvas"] == 0 and not tete["enr"], tete)
      LIRE = "(() => ({ tabs: [...document.querySelectorAll('.mstabs button')].map(b => b.textContent.replace(/\\s+/g, ' ').trim()), cats: [...document.querySelectorAll('.mscat')].map(c => c.children[0].textContent + ' : ' + c.children[1].textContent), rows: [...document.querySelectorAll('.msrow')].map(r => ({ id: r.dataset.v, nom: r.querySelector('.msnom').textContent, on: r.getAttribute('aria-checked') === 'true', off: r.classList.contains('off'), img: getComputedStyle(r.querySelector('.msimg')).backgroundImage.slice(0, 20), h: r.getBoundingClientRect().height })), cartes: [...document.querySelectorAll('.mscard')].map(c => c.textContent.replace(/\\s+/g, ' ').trim()) }))()"
      v = await ev(LIRE)
      check("trois onglets avec leur nombre : « Matériel 24 », « Machines 17 », « Cardio 5 »", v["tabs"] == ["Matériel 24", "Machines 17", "Cardio 5"], v["tabs"])
      check("onglet Matériel : 4 catégories avec leur compteur, 24 lignes toutes cochées", v["cats"] == ["Poids libres : 7 sur 7", "Bancs et racks : 4 sur 4", "Poids du corps : 5 sur 5", "Accessoires : 8 sur 8"] and len(v["rows"]) == 24 and all(r["on"] and not r["off"] for r in v["rows"]), v["cats"])
      check("une ligne : l'image de l'objet, le nom, une coche ; toute la ligne se touche (au moins 44 px de haut)", all(r["img"].startswith('url("data:image/webp') and r["h"] >= 44 for r in v["rows"]) and [r["nom"] for r in v["rows"]][:3] == ["Haltères", "Barre", "Disques"], v["rows"][:2])
      check("en bas de l'onglet Matériel : « Plus rare · 4 » replié, puis « Il manque quelque chose ? »", len(v["cartes"]) == 2 and v["cartes"][0].startswith("Plus rare · 4") and "Afficher ›" in v["cartes"][0] and v["cartes"][1] == "Il manque quelque chose ?Ajoute ta machine ou ton matériel, avec tes exercices.Ajouter ›", v["cartes"])
      # décocher : gardé tout de suite, compteurs à jour, l'écran ne remonte pas
      await ev("document.querySelector('.msrow[data-v=traineau]').scrollIntoView({ block: 'center' })"); await wait(150); y0 = await ev("scrollY")
      await pg.click(".msrow[data-v=traineau]"); await wait(200); v = await ev(LIRE); tr = [r for r in v["rows"] if r["id"] == "traineau"][0]
      check("toucher une ligne la décoche : rond vide, nom gris, compteur « 7 sur 8 », gardé tout de suite, l'écran ne remonte pas", (not tr["on"]) and tr["off"] and "Accessoires : 7 sur 8" in v["cats"] and await ev("salleCoche('salle', 'traineau')") is False and await ev("document.querySelector('#msSub').textContent") == "Lieu habituel · 45 sur 46" and abs(await ev("scrollY") - y0) < 2 and y0 > 200, [tr, y0, await ev("scrollY")])
      check("… et les exercices suivent : la poussée de traîneau n'est plus faisable en salle", await ev("(() => { const x = allEx().find(x => { const b = SALLE.need(x.id); return b && b.g.length === 1 && b.g[0].length === 1 && b.g[0][0] === 'traineau' && !b.inc; }); return x ? exFaisable(x.id, 'salle') : null; })()") is False)
      await pg.click(".msrow[data-v=traineau]"); await wait(200)
      check("la retoucher la recoche", await ev("salleCoche('salle', 'traineau')") is True and await ev("document.querySelector('#msSub').textContent") == "Lieu habituel · 46 sur 46")
      await pg.click("[data-act=msRare]"); await wait(200); v = await ev(LIRE)
      check("« Afficher › » déplie les 4 lignes rares, décochées", "Plus rare : 0 sur 4" in v["cats"] and [r["nom"] for r in v["rows"]][-4:] == ["Chaînes", "Sac de frappe", "Corde à grimper", "Matériel strongman"] and all(not r["on"] for r in v["rows"][-4:]), v["cats"])
      await pg.click(".msrow[data-v=chaines]"); await wait(200)
      check("cocher une ligne rare : elle compte (« 47 sur 47 »)", await ev("document.querySelector('#msSub').textContent") == "Lieu habituel · 47 sur 47")
      await pg.click(".msrow[data-v=chaines]"); await wait(150)
      await pg.click("[data-act=msTab][data-v=machines]"); await wait(200); v = await ev(LIRE)
      check("onglet Machines : 17 lignes par zone du corps", v["cats"] == ["Pecs et épaules : 4 sur 4", "Dos : 4 sur 4", "Jambes : 5 sur 5", "Bras : 1 sur 1", "Poulies : 2 sur 2", "Assistance : 1 sur 1"] and len(v["rows"]) == 17 and len(v["cartes"]) == 1, v["cats"])
      await pg.click("[data-act=msTab][data-v=cardio]"); await wait(200); v = await ev(LIRE)
      check("onglet Cardio : 5 lignes", v["cats"] == ["Cardio : 5 sur 5"] and [r["nom"] for r in v["rows"]] == ["Tapis de course", "Vélo", "Rameur", "Elliptique", "Escalier"], v["cats"])
      # le menu des lieux : chaque lieu a sa liste
      await pg.click("[data-act=msLieuMenu]"); await wait(250)
      m = await ev("[...document.querySelectorAll('.sheet .msopt')].map(b => b.textContent.replace(/\\s+/g, ' ').trim() + (b.getAttribute('aria-checked') === 'true' ? ' ●' : ''))")
      check("la pastille ouvre les trois lieux, « habituel » sur le lieu habituel", len(m) == 3 and "En salle" in m[0] and "habituel" in m[0] and "46 matériels cochés" in m[0] and m[0].endswith("●") and "À la maison" in m[1] and "habituel" not in m[1] and "3 matériels cochés" in m[1] and "Dehors" in m[2] and "2 matériels cochés" in m[2], m)
      await pg.click(".sheet [data-act=msLieu][data-v=maison]"); await wait(250); await pg.click("[data-act=msTab][data-v=materiel]"); await wait(200); v = await ev(LIRE)
      check("à la maison : haltères, banc réglable et élastiques cochés, le reste décoché ; le lieu habituel ne change pas", sorted(r["id"] for r in v["rows"] if r["on"]) == ["banc", "elastiques", "halteres"] and await ev("document.querySelector('#msSub').textContent") == "3 cochés · habituel : en salle" and "À la maison ▾" in await ev("document.querySelector('.mspast').textContent") and await ev("lieuHabituel()") == "salle", [r["id"] for r in v["rows"] if r["on"]])
      await pg.click(".msrow[data-v=kettlebell]"); await wait(150)
      check("cocher à la maison ne change pas la salle (et l'inverse)", await ev("salleCoche('maison', 'kettlebell')") is True and await ev("salleCompte('salle').n") == 46 and await ev("salleCompte('maison').n") == 4)
      await pg.click("[data-act=msLieuMenu]"); await wait(200); await pg.click(".sheet [data-act=msLieu][data-v=dehors]"); await wait(250); v = await ev(LIRE)
      check("dehors : barre de traction et barres de dips cochées", sorted(r["id"] for r in v["rows"] if r["on"]) == ["barre_traction", "barres_dips"], [r["id"] for r in v["rows"] if r["on"]])
      await pg.click("[data-act=msHabMenu]"); await wait(250)
      check("« Changer de lieu habituel » : une feuille avec les trois lieux, le lieu habituel choisi", await ev("document.querySelector('.sheet h2').textContent") == "Ton lieu habituel" and await ev("document.querySelector('.sheet .msopt[aria-checked=true]').dataset.v") == "salle")
      await pg.click(".sheet [data-act=msHab][data-v=maison]"); await wait(300)
      check("choisir « À la maison » : c'est le nouveau lieu habituel, affiché, et la ligne du Profil le dit", await ev("lieuHabituel()") == "maison" and await ev("document.querySelector('#msSub').textContent") == "Lieu habituel · 4 sur 46" and "à la maison, 4 sur 46" in await ev("(() => { S.tab = 'profile'; render(); return document.querySelector('#app [data-act=msOpen]').textContent; })()"))
      await ev("setLieuHabituel('salle'); ACT.msOpen()"); await wait(200)
      # « Il manque quelque chose ? Ajouter › » : la feuille « Ajouter un matériel » (§ 18, vérifiée en détail plus bas)
      await pg.click("[data-act=msAjout]"); await wait(300)
      check("ex. 24 : sans aucune séance en cours, « Ajouter › » ouvre la feuille « Ajouter un matériel » (plus de renvoi vers l'onglet Séance)", await ev("!liveWorkout() && S.tab === 'masalle'") and await ev("document.querySelector('.sheet h2').textContent") == "Ajouter un matériel" and await ev("document.activeElement && document.activeElement.id") == "msaNom")
      await ev("closeSheet()")
      # l'étape « Ton matériel » (elle s'ouvrira toute seule au premier besoin : lot C)
      await ev("window.tFin = null; S.ms = { lieu: 'salle', onglet: 'materiel', rare: false, q: true, fin: r => { window.tFin = r; } }; openSheet(() => salleEtapeMaterielHTML(S.ms.lieu, S.ms))"); await wait(350)
      e = await ev("(() => { const s = document.querySelector('.sheet'), b = s.querySelector('[data-act=msOk]'), r = b.getBoundingClientRect(); return { titre: s.querySelector('.mstitre').textContent, sub: s.querySelector('#msSub').textContent, tabs: s.querySelectorAll('.mstabs button').length, btns: [...s.querySelectorAll('.msfoot button')].map(x => x.textContent), bas: r.bottom, haut: r.top, note: s.querySelector('.msfoot p').textContent, rows: s.querySelectorAll('.msrow').length }; })()")
      check("étape « Ton matériel » : titre, sous-titre « tout est déjà coché (46 sur 46) », les trois onglets", e["titre"] == "Ton matériel" and e["sub"] == "En salle · tout est déjà coché (46 sur 46). Décoche seulement ce que ta salle n'a pas." and e["tabs"] == 3 and e["rows"] == 24, e)
      check("un seul bouton, « C'est bon », collé en bas et visible sans faire défiler, avec « Tu changes quand tu veux dans Profil › Ma salle. »", e["btns"] == ["C'est bon"] and e["haut"] > 600 and e["bas"] <= 844 and e["note"] == "Tu changes quand tu veux dans Profil › Ma salle.", e)
      await pg.click(".sheet .msrow[data-v=barre_ez]"); await wait(200)
      check("dans l'étape, décocher met le sous-titre à jour (« 45 cochés sur 46 ») sans fermer la fenêtre", await ev("document.querySelector('.sheet #msSub').textContent") == "En salle · 45 cochés sur 46. Décoche seulement ce que ta salle n'a pas." and await ev("salleCoche('salle', 'barre_ez')") is False)
      await pg.click(".sheet [data-act=msTab][data-v=machines]"); await wait(200); await pg.click(".sheet .msrow[data-v=m_hack]"); await wait(150); await pg.click(".sheet [data-act=msOk]"); await wait(250)
      check("« C'est bon » valide les trois onglets d'un coup et ferme l'étape", await ev("window.tFin") == "ok" and await ev("!document.querySelector('.sheet')") and await ev("salleCoche('salle', 'barre_ez')") is False and await ev("salleCoche('salle', 'm_hack')") is False)
      await ev("salleSet('salle', 'barre_ez', true); salleSet('salle', 'm_hack', true); Store.set('salle', Object.assign({}, Store.get('salle'), { c: { salle: Store.get('salle').c.salle } })); S.ms = { lieu: 'maison', onglet: 'materiel', rare: false, q: true }; openSheet(() => salleEtapeMaterielHTML(S.ms.lieu, S.ms))"); await wait(250)
      check("à la maison et dehors : même étape, sous-titre « on a coché le plus courant. Coche ce que tu as. »", await ev("document.querySelector('.sheet #msSub').textContent") == "À la maison · on a coché le plus courant. Coche ce que tu as." and await ev("(() => { S.ms.lieu = 'dehors'; renderSheet(); return document.querySelector('.sheet #msSub').textContent; })()") == "Dehors · on a coché le plus courant. Coche ce que tu as.")
      await ev("closeSheet(); localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); ACT.msOpen()"); await wait(300)
      lum = await ev("(() => { const m = getComputedStyle(document.querySelector('.msimg')).backgroundColor.match(/[\\d.]+/g).map(Number); return (m[0] + m[1] + m[2]) / 3; })()")
      check("en sombre, l'image reste sur une pastille claire (les objets noirs se voient)", lum > 180 or (lum <= 1 and lum > 0.7), lum)
      await ev("localStorage.setItem('muscu_theme', 'clair'); applyTheme()")

      # ---------- le nom affiché et le besoin disent la même chose (défaut vu au simulateur le 11/12 : « Fentes marchées (barre) » sans besoin) ----------
      ecarts = await ev("""(() => { const out = []; Object.keys(SALLE_DATA.ex).filter(k => k.startsWith('v_')).forEach(id => { const n = tNom(id) || '', m = n.match(/\\(([^)]*)\\)/), p = m ? m[1].toLowerCase() : '', f = SALLE.need(id).g.flat();
        const w = /smith/.test(p) ? 'smith' : /barre ez/.test(p) ? 'barre_ez' : /barre/.test(p) ? 'barre' : /halt/.test(p) ? 'halteres' : /kettlebell/.test(p) ? 'kettlebell' : /élastique/.test(p) ? 'elastiques' : null;
        if (w && !f.includes(w)) out.push(n); }); return out; })()""")
      check("une variante dont le nom affiché dit « (barre) », « (haltères) »… demande bien ce matériel", ecarts == [], ecarts)
      check("… « Fentes marchées (barre) » n'est plus proposée à la maison (pas de barre), « Fentes » oui", await ev("exFaisable('v_lunges_fentes_marchees', 'maison')") is False and await ev("exFaisable('lunges', 'maison')") is True and await ev("exFaisable('v_lunges_fentes_arriere', 'maison')") is True)

      # ---------- lot C : la question du lieu (§ 8.1) et son ouverture au premier besoin (§ 8.5) ----------
      Q = "document.querySelector('.sheet')?.innerText || ''"
      async def seance():
        await ev("S.tab = 'workout'; render()"); await ev("ACT.startW({ dataset: { v: 'Pecs/Dos' } })"); await wait(400)
      async def remplacer(i=1):   # le vrai chemin : la fiche de l'exercice, puis son bouton « Remplacer »
        await pg.click(f"[data-act=exInfo][data-i='{i}']"); await wait(300); await pg.click(f".sheet button[data-act=rpOpen][data-i='{i}']"); await wait(300)
      await boot(); await seance(); await remplacer()
      check("lot C : la personne d'exemple a déjà vu la question → Remplacer s'ouvre directement", await ev("!!S.rp && S.sheet === rpSheet") and "Où t'entraînes-tu" not in await ev(Q))
      await neuf()
      check("lot C : jamais vue → rien au lancement, la question attend le premier besoin", await ev("salleQuestionDue()") is True and not await ev("!!document.querySelector('.sheet')") and await ev("Store.get('salle', null)") is None)
      await ev("S.tab = 'profile'; render()"); await pg.click("[data-act=msOpen]"); await wait(200)
      check("… Profil › Ma salle reste ouvert à tout moment, sans déclencher la question", await ev("S.tab") == "masalle" and not await ev("!!document.querySelector('.sheet')") and await ev("salleQuestionDue()") is True)
      await seance(); nom1 = await ev("getEx(liveWorkout().ex[1].id).name"); await remplacer()
      t = await ev(Q)
      check("ex. 8.1 : au premier « Remplacer… », la question du lieu s'ouvre à la place", "Où t'entraînes-tu le plus souvent ?" in t and "C'est juste ton lieu habituel." in t and not await ev("!!S.rp"), t[:80])
      opts = await ev("[...document.querySelectorAll('.sheet .msqopt')].map(b => ({ v: b.dataset.v, n: b.querySelector('b').textContent, d: b.querySelector('.msx').textContent, on: b.getAttribute('aria-checked') }))")
      check("… trois choix, avec leurs mots", [(o["v"], o["n"], o["d"]) for o in opts] == [("salle", "En salle", "machines, poulies, barres, haltères"), ("maison", "À la maison", "ton matériel à toi"), ("dehors", "Dehors", "poids du corps, barre de traction")], opts)
      check("… « En salle » choisi d'avance", [o["on"] for o in opts] == ["true", "false", "false"])
      check("… la phrase « plusieurs endroits »", "Tu t'entraînes à plusieurs endroits ? Choisis le plus fréquent. Tu pourras changer de lieu pour une séance, et la recherche montre toujours tous les exercices." in t.replace("\n", " "))
      btn = await ev("[...document.querySelectorAll('.sheet .msetape > button')].map(b => b.textContent.trim())")
      check("… deux boutons : « Continuer », « Passer »", btn == ["Continuer", "Passer"], btn)
      check("… aucun nombre d'exercices sur cet écran", not any(ch.isdigit() for ch in t), t)
      bas = await ev("document.querySelector('.sheet [data-act=msqPasser]').getBoundingClientRect().bottom")
      check("… tout tient sur l'écran, sans défiler", bas <= 844, bas)
      d = await ev("Store.get('salle', null)")
      check("… notée comme vue, rien d'autre de noté", d and d.get("vu") and "lieu" not in d and "c" not in d, d)
      await pg.click(".sheet [data-act=msqLieu][data-v=maison]"); await wait(150)
      check("toucher « À la maison » le choisit (rien n'est encore noté)", await ev("[...document.querySelectorAll('.sheet .msqopt')].map(b => b.getAttribute('aria-checked')).join()") == "false,true,false" and await ev("lieuHabituel()") == "salle")
      await pg.click(".sheet [data-act=msqOk]"); await wait(250); t = await ev(Q)
      check("« Continuer » → l'étape « Ton matériel » du lieu choisi", "Ton matériel" in t and "À la maison · on a coché le plus courant. Coche ce que tu as." in t and "C'est bon" in t, t[:120])
      check("… le lieu habituel est noté (et gardé comme lieu des séances d'avant)", await ev("lieuHabituel()") == "maison" and await ev("Store.get('salle').avant") == "maison")
      check("… la séance en cours prend ce lieu", await ev("liveWorkout().lieu") == "maison" and await ev("lieuDuJour()") == "maison")
      await pg.click(".sheet [data-act=msToggle][data-v=barre_traction]"); await wait(150)
      check("… cocher dans l'étape est gardé tout de suite", await ev("salleCoche('maison', 'barre_traction')") is True and await ev("salleCoche('salle', 'barre_traction')") is True)
      await pg.click(".sheet [data-act=msOk]"); await wait(300)
      check("« C'est bon » → on arrive là où on allait : Remplacer, pour le même exercice", await ev("S.sheet === rpSheet && S.rp.i") == 1 and nom1 in await ev(Q), (await ev(Q))[:80])
      check("… Remplacer suit déjà le nouveau lieu", await ev("replaceView(1).lieu") == "maison")
      await ev("closeSheet()"); await remplacer()
      check("la deuxième fois : Remplacer directement, plus de question", await ev("S.sheet === rpSheet") and "Où t'entraînes-tu" not in await ev(Q))
      await ev("closeSheet(); ACT.genOpen()"); await wait(250)
      check("… et le générateur aussi", await ev("S.sheet === genSheet") and "Où t'entraînes-tu" not in await ev(Q))
      await pg.reload(); await wait(700); await ev(OUTILS)
      check("… même après rechargement", await ev("salleQuestionDue()") is False and await ev("lieuHabituel()") == "maison")
      # le générateur, et « Passer »
      await neuf(); await ev("S.tab = 'explore'; render()"); await wait(200); await pg.click(".xcard[data-act=genOpen]"); await wait(300); t = await ev(Q)
      check("première ouverture du générateur de programme : la question du lieu", "Où t'entraînes-tu le plus souvent ?" in t and await ev("S.sheet !== genSheet"), t[:60])
      await pg.click(".sheet [data-act=msqPasser]"); await wait(300)
      check("« Passer » → le générateur s'ouvre", await ev("S.sheet === genSheet") and "Où t'entraînes-tu" not in await ev(Q), (await ev(Q))[:60])
      d = await ev("Store.get('salle', null)")
      check("« Passer » = en salle, tout coché : aucun lieu ni case noté", "lieu" not in d and "c" not in d and await ev("lieuHabituel()") == "salle" and await ev("salleCompte('salle').n") == 46, d)
      await ev("closeSheet(); ACT.genOpen()"); await wait(200)
      check("… et elle ne revient pas", await ev("S.sheet === genSheet"))
      # toucher à côté de la feuille = « Passer »
      await neuf(); await seance(); await remplacer(); await pg.mouse.click(195, 20); await wait(300)
      check("toucher à côté de la question = « Passer » : Remplacer s'ouvre quand même", await ev("S.sheet === rpSheet") and await ev("salleQuestionDue()") is False, (await ev(Q))[:60])
      # « En salle » → « Continuer » : tout est déjà coché
      await neuf(); await ev("ACT.genOpen()"); await wait(250); await pg.click(".sheet [data-act=msqOk]"); await wait(250); t = await ev(Q)
      check("« Continuer » avec « En salle » : « tout est déjà coché (46 sur 46) »", "En salle · tout est déjà coché (46 sur 46). Décoche seulement ce que ta salle n'a pas." in t and await ev("Store.get('salle').lieu") == "salle", t[:120])
      await pg.click(".sheet [data-act=msTab][data-v=machines]"); await wait(150); await pg.click(".sheet [data-act=msToggle][data-v=smith]") if await ev("!!document.querySelector('.sheet [data-act=msToggle][data-v=smith]')") else await ev("salleSet('salle', 'smith', false)"); await wait(150)
      await pg.click(".sheet [data-act=msOk]"); await wait(300)
      check("… « C'est bon » → le générateur, qui tient compte de la case décochée", await ev("S.sheet === genSheet") and await ev("salleCoche('salle', 'smith')") is False)
      # quelqu'un qui a déjà réglé sa salle dans le Profil a déjà répondu
      await neuf(); await ev("salleSet('salle', 'm_hack', false)")
      check("déjà réglé dans Profil › Ma salle → pas de question", await ev("salleQuestionDue()") is False)
      await neuf(); await ev("setLieuHabituel('dehors')")
      check("lieu habituel déjà choisi dans le Profil → pas de question", await ev("salleQuestionDue()") is False)
      check("les deux étapes sont réutilisables (fonctions à part, pour le futur questionnaire du début)", await ev("typeof salleEtapeLieuHTML === 'function' && typeof salleEtapeMaterielHTML === 'function' && /msqOk/.test(salleEtapeLieuHTML({ choix: 'dehors' }))"))

      # ---------- lot D : le lieu du jour sur la séance (§ 8.4 ; exemples 7 et 8) ----------
      await boot(); await seance(); await ev("updW(w => { w.ex.unshift({ id: 'bench_press', sets: [] }); })"); await wait(250)
      pj = await ev("(() => { const b = document.querySelector('.msjour'), h = document.querySelector('#app h1'); return b ? { t: b.innerText.replace(/\\s+/g, ' ').trim(), sous: b.getBoundingClientRect().top >= h.getBoundingClientRect().bottom - 2, h: b.getBoundingClientRect().height } : null; })()")
      check("lot D : sous le titre de la séance, la pastille « Aujourd'hui : en salle ▾ »", pj and "Aujourd'hui : en salle ▾" in pj["t"] and pj["sous"] and pj["h"] >= 30, pj)
      check("… en salle, tout coché : aucune carte ne porte « Pas faisable »", await ev("document.querySelectorAll('.msnf').length") == 0)
      await pg.click(".msjour"); await wait(250); t = await ev(Q)
      check("un toucher : « Où t'entraînes-tu aujourd'hui ? » et la phrase « Seulement pour cette séance »", "Où t'entraînes-tu aujourd'hui ?" in t and "Seulement pour cette séance. Ton lieu habituel ne change pas." in t, t[:120])
      opts = await ev("[...document.querySelectorAll('.sheet .msopt')].map(b => ({ v: b.dataset.v, hab: !!b.querySelector('.msbadge'), on: b.getAttribute('aria-checked') }))")
      check("… les trois lieux, « habituel » sur le lieu habituel, le lieu du jour coché", [(o["v"], o["hab"], o["on"]) for o in opts] == [("salle", True, "true"), ("maison", False, "false"), ("dehors", False, "false")], opts)
      ids0 = await ev("liveWorkout().ex.map(e => e.id)")
      await pg.click(".sheet .msopt[data-v=dehors]"); await wait(300)
      check("choisir « Dehors » : la pastille dit « Aujourd'hui : dehors », la feuille se ferme", "Aujourd'hui : dehors" in await ev("document.querySelector('.msjour').innerText") and not await ev("!!document.querySelector('.sheet')"))
      check("… pour cette séance seulement : le lieu habituel ne change pas", await ev("liveWorkout().lieu") == "dehors" and await ev("lieuHabituel()") == "salle" and await ev("Store.get('salle').lieu === undefined"))
      cartes = await ev("""[...document.querySelectorAll('#app .card')].filter(c => c.querySelector('h3')).map(c => ({ n: c.querySelector('h3').textContent, nf: c.querySelector('.msnf') ? c.querySelector('.msnf').innerText.replace(/\\s+/g, ' ').trim() : null }))""")
      att = await ev("liveWorkout().ex.map(e => ({ n: getEx(e.id).name, nf: !exFaisable(e.id, 'dehors') }))")
      nfs = [c for c in cartes if c["nf"]]
      check("ex. 7 : la carte de « Développé couché (barre) » porte « Pas faisable dehors · Remplacer › »", any(c["n"].startswith("Développé couché") and c["nf"] == "Pas faisable dehors Remplacer ›" for c in cartes), cartes[:3])
      check("… seulement les exercices qui ne se font pas dehors (ni plus, ni moins)", sorted(c["n"] for c in nfs) == sorted(a["n"] for a in att if a["nf"]) and len(nfs) >= 1, (nfs, att))
      check("… rien n'est remplacé tout seul", await ev("liveWorkout().ex.map(e => e.id)") == ids0)
      await pg.click("#app .card .msnf"); await wait(300); vd = await ev("replaceView(S.rp.i)")
      check("… la ligne ouvre Remplacer, qui propose du faisable dehors", await ev("S.sheet === rpSheet") and vd["id"] == "bench_press" and vd["lieu"] == "dehors" and len(vd["sug"]) >= 3 and await ev(f"{json.dumps([r['id'] for r in vd['sug']])}.every(id => exFaisable(id, 'dehors'))"), [r["name"] for r in vd["sug"]])
      bar = await ev("document.querySelector('.rpgym').innerText.replace(/\\s+/g, ' ').trim()")
      check("… avec les mots du lieu : « 8 faisables dehors · Tout afficher › »", bar == f"{vd['gym']} faisables dehors Tout afficher ›", bar)
      await pg.click("[data-act=rpAll]"); await wait(200); bar = await ev("document.querySelector('.rpgym').innerText.replace(/\\s+/g, ' ').trim()"); va = await ev("replaceView(S.rp.i, true)")
      check("… « Tout afficher » : « Dehors seulement › », les autres marqués « pas faisable dehors »", bar.endswith("Dehors seulement ›") and len(va["out"]) >= 1 and all(r["line"].endswith("pas faisable dehors") for r in va["out"]), (bar, [r["line"] for r in va["out"]][:3]))
      await pg.click("[data-act=rpAll]"); await ev("closeSheet()")
      await ev("updW(w => { const c = allEx().find(x => /^Course à pied \\(extérieur\\)/.test(x.name)); w.lieu = 'salle'; w.ex.push({ id: c.id, sets: [] }); })"); await wait(250)
      check("ex. 10 : « Course à pied (extérieur) » dans une séance en salle : jamais signalée", await ev("document.querySelectorAll('.msnf').length") == 0 and "Course à pied" in await ev("document.querySelector('#app').innerText"))
      await ev("updW(w => { w.lieu = 'dehors'; const e = w.ex.find(x => x.id === 'bench_press'); e.sets.push({ w: 40, r: 10, t: Date.now() }); })"); await wait(250)
      check("un exercice fait dans le lieu du jour (une série validée) n'est plus signalé (règle « déjà fait ici »)", await ev("exFaisable('bench_press', 'dehors')") is True and not await ev("[...document.querySelectorAll('#app .card')].some(c => c.querySelector('h3') && c.querySelector('h3').textContent.startsWith('Développé couché') && c.querySelector('.msnf'))"))
      await ev("Store.del(liveWorkout()._id)"); await wait(150); await seance()
      check("ex. 8 : la séance suivante s'ouvre avec le lieu habituel", await ev("liveWorkout().lieu") == "salle" and "Aujourd'hui : en salle" in await ev("document.querySelector('.msjour').innerText"))
      await ev("updW(w => { w.lieu = 'maison'; })"); await wait(200); await remplacer()
      bar = await ev("document.querySelector('.rpgym').innerText.replace(/\\s+/g, ' ').trim()")
      check("à la maison, Remplacer dit « N faisables à la maison » (plus « dans ta salle »)", "à la maison" in bar and "dans ta salle" not in await ev(Q), bar)
      await ev("closeSheet(); Store.del(liveWorkout()._id)"); await wait(150)

      # ---------- lot E : dans Remplacer, « Pas cette machine ici ? Décocher › » (§ 8.6 ; exemples 13, 14, 15) ----------
      await boot(); await seance()
      ki = await ev("liveWorkout().ex.findIndex(e => /Développé incliné machine/.test(getEx(e.id).name))")
      if ki < 0:
        await ev("updW(w => { const x = allEx().find(y => /Développé incliné machine/.test(y.name)); w.ex.unshift({ id: x.id, sets: [] }); })"); await wait(200); ki = 0
      await ev(f"rpOpen({ki})"); await wait(300); v0 = await ev(f"replaceView({ki})"); doc0 = await ev("JSON.stringify(Store.get('salle', null))")
      lig = await ev("document.querySelector('.rpdec') ? document.querySelector('.rpdec').innerText.replace(/\\s+/g, ' ').trim() : null")
      check("ex. 13 : on remplace « Développé incliné machine » → la ligne nomme « Développé incliné »", v0["dec"] and v0["dec"]["id"] == "m_dev_incline" and lig == "Pas cette machine ici ? Décoche « Développé incliné » dans ta salle. Décocher ›", (v0["dec"], lig))
      pos = await ev("(() => { const d = document.querySelector('.rpdec').getBoundingClientRect(); return [d.bottom, innerHeight, getComputedStyle(document.querySelector('.rpdec')).position]; })()")
      check("… collée en bas de la fenêtre, visible sans défiler", pos[2] == "sticky" and pos[0] <= pos[1] + 1, pos)
      await pg.click(".rpdec [data-act=rpDec]"); await wait(300); v1 = await ev(f"replaceView({ki})"); v1a = await ev(f"replaceView({ki}, true)")
      check("… un toucher : la ligne est décochée en salle seulement", await ev("salleCoche('salle', 'm_dev_incline')") is False and list((await ev("Store.get('salle').c")).keys()) == ["salle"])
      ban = await ev("document.querySelector('.rpdecok') ? document.querySelector('.rpdecok').innerText.replace(/\\s+/g, ' ').trim() : null")
      check("… le bandeau « « Développé incliné » décoché en salle. » propose « Annuler »", ban == "« Développé incliné » décoché en salle. Annuler" and not await ev("!!document.querySelector('.rpdec')"), ban)
      partis = [r for r in v0["sug"] if r["id"] not in [x["id"] for x in v1["sug"]]]
      check("… la liste se met à jour tout de suite : plus rien qui demande cette machine", await ev(f"{json.dumps([r['id'] for r in v1['sug']])}.every(id => exFaisable(id, 'salle'))") and await ev("[...document.querySelectorAll('#rpList .rprow .b')].map(b => b.textContent)") == [r["name"] for r in v1["sug"]] + [r["name"] for r in v1["risky"]], [r["name"] for r in v1["sug"]])
      inc = await ev("allEx().filter(x => SALLE.need(x.id).g.some(g => g.length === 1 && g[0] === 'm_dev_incline')).map(x => x.id)")
      horsNoms = {r["id"]: r["line"] for r in v1a["out"]}
      check("… les exercices de cette machine passent sous « Tout afficher », avec « pas dans ta salle »", len(inc) >= 1 and await ev(f"{json.dumps(inc)}.every(id => !exFaisable(id, 'salle'))") and all(r["id"] in horsNoms and horsNoms[r["id"]].endswith("pas dans ta salle") for r in partis) and all(l.endswith("pas dans ta salle") for l in horsNoms.values()), (partis, list(horsNoms.items())[:3]))
      await pg.click(".rpdecok [data-act=rpDecUndo]"); await wait(300); v2 = await ev(f"replaceView({ki})")
      check("ex. 14 : « Annuler » → la ligne est recochée, la liste revient comme avant", await ev("salleCoche('salle', 'm_dev_incline')") is True and [r["id"] for r in v2["sug"]] == [r["id"] for r in v0["sug"]] and await ev("JSON.stringify(Store.get('salle', null))") == doc0 and await ev("!!document.querySelector('.rpdec')"))
      await ev("closeSheet()"); await ev("salleSet('salle', 'm_dev_incline', false); render()"); await wait(250)
      lc = await ev(f"(() => {{ const c = [...document.querySelectorAll('#app .card')].filter(c => c.querySelector('h3'))[{ki}], l = c && c.querySelector('.msnf'); return l ? l.innerText.replace(/\\s+/g, ' ').trim() : null; }})()")
      check("fermer sans rien prendre après avoir décoché : la carte dit « Pas dans ta salle · Remplacer › » (rien n'est remplacé tout seul)", lc == "Pas dans ta salle Remplacer ›", lc)
      await ev("salleRemet('salle', 'm_dev_incline', null); render()"); await wait(200)
      check("… et la case remise comme avant : plus de ligne, plus rien de noté", await ev("document.querySelectorAll('.msnf').length") == 0 and await ev("JSON.stringify(Store.get('salle', null))") == doc0)
      await ev("updW(w => { w.ex.push({ id: allEx().find(x => x.name === 'Pompes').id, sets: [] }); })"); await wait(200)
      kp = await ev("liveWorkout().ex.length - 1"); await ev(f"rpOpen({kp})"); await wait(250)
      check("ex. 15 : on remplace « Pompes » (aucun besoin) : pas de ligne", (await ev(f"replaceView({kp})"))["dec"] is None and not await ev("!!document.querySelector('.rpdec')"))
      await ev("closeSheet()"); await ev("updW(w => { w.ex.push({ id: 'bench_press', sets: [] }); })"); await wait(200); kb = await ev("liveWorkout().ex.length - 1"); vb = await ev(f"replaceView({kb})")
      check("un matériel qui n'est pas une machine : « Pas ce matériel ici ? »", vb["dec"] and vb["dec"]["q"] == "Pas ce matériel ici ?" and vb["dec"]["t"].startswith("Décoche « ") and vb["dec"]["t"].endswith(" dans ta salle."), vb["dec"])
      await ev("updW(w => { w.lieu = 'dehors'; })"); vb2 = await ev(f"replaceView({kb})")
      check("aucun besoin coché dans le lieu du jour (développé couché dehors) : pas de ligne", vb2["dec"] is None, vb2["dec"])
      await ev("updW(w => { w.ex.push({ id: allEx().find(x => x.name === 'Tractions').id, sets: [] }); })"); await wait(200); kt = await ev("liveWorkout().ex.length - 1"); await ev(f"rpOpen({kt})"); await wait(250); vt = await ev(f"replaceView({kt})")
      check("dehors : la ligne parle du lieu du jour (« Décoche « Barre de traction » dehors. »)", vt["dec"] and vt["dec"]["id"] == "barre_traction" and vt["dec"]["t"] == "Décoche « Barre de traction » dehors.", vt["dec"])
      await pg.click(".rpdec [data-act=rpDec]"); await wait(250)
      check("… et ne décoche que dehors (« décoché dehors. »)", await ev("salleCoche('dehors', 'barre_traction')") is False and await ev("salleCoche('salle', 'barre_traction')") is True and "décoché dehors." in await ev("document.querySelector('.rpdecok').innerText"))
      await pg.click(".rpdecok [data-act=rpDecUndo]"); await wait(200); await ev("closeSheet()")
      await ev("Store.del(liveWorkout()._id)"); await wait(150)

      # ---------- § 18 : ajouter son propre matériel (exemples 19 à 24, choix 14 à 16) ----------
      await boot(); await ev("ACT.msOpen()"); await wait(300)
      PERSO = "[...document.querySelectorAll('.msp')].map(r => ({ id: r.querySelector('.msp-t').dataset.v, txt: r.innerText.replace(/\\s+/g, ' ').trim(), on: r.querySelector('.msp-t').getAttribute('aria-checked') === 'true', neutre: !!r.querySelector('.msimg.msi-neutre'), photo: !!r.querySelector('.msimg.msphoto') }))"
      TETE = "({ sub: document.querySelector('#msSub').textContent, tabs: [...document.querySelectorAll('.mstabs button')].map(b => b.textContent.replace(/\\s+/g, ' ').trim()), cat1: (c => c ? c.children[0].textContent + ' : ' + c.children[1].textContent : null)(document.querySelector('.mscat')), y: scrollY })"
      F3 = lambda i: f"['salle', 'maison', 'dehors'].map(l => exFaisable('{i}', l))"
      await pg.click("[data-act=msTab][data-v=machines]"); await wait(200)
      await ev("document.querySelector('[data-act=msAjout]').scrollIntoView()"); await pg.click("[data-act=msAjout]"); await wait(300)
      await pg.type("#msaNom", "mollets", delay=20); await wait(250)
      sug = await ev("({ labs: [...document.querySelectorAll('#msaSug .mslab')].map(x => x.textContent), rows: [...document.querySelectorAll('#msaSug .msarow')].map(r => r.innerText.replace(/\\s+/g, ' ').trim()), focus: document.activeElement && document.activeElement.id, val: document.querySelector('#msaNom').value })")
      check("ex. 19 : on tape « mollets » → « On connaît déjà » propose une machine à mollets avec son nombre d'exercices, puis « Sinon : Créer « mollets » »", sug["labs"] == ["On connaît déjà", "Sinon"] and any(r.startswith("Machine à mollets assis 1 exercice relié tout seul") for r in sug["rows"]) and sug["rows"][-1].startswith("＋ Créer « mollets » avec ton nom, ta photo, tes exercices"), sug)
      check("… le champ garde le clavier pendant qu'on tape (il n'est pas redessiné)", sug["focus"] == "msaNom" and sug["val"] == "mollets", sug)
      await ev("salleSet('salle', 'k_mollets_assis', true)")   # une ligne qui n'existe pas : rien ne doit être noté
      avant = await ev(F3("calf_seated")); n_avant = await ev("allEx().filter(x => exFaisable(x.id, 'salle')).length")
      await pg.click("[data-act=msaConnu][data-v=k_mollets_assis]"); await wait(350); pe = await ev(PERSO); te = await ev(TETE)
      check("… « Ajouter » : la ligne arrive en haut de l'onglet Machines dans « Ajoutés par toi », cochée, avec l'image neutre (choix 15)", te["cat1"] == "Ajoutés par toi : 1 sur 1" and len(pe) == 1 and pe[0]["id"] == "k_mollets_assis" and pe[0]["on"] and pe[0]["neutre"] and pe[0]["txt"] == "Machine à mollets assis ajouté par toi · 1 exercice · Modifier" and te["y"] == 0 and await ev("!S.sheet"), [pe, te])
      check("… le compteur de l'onglet et « N sur M » la comptent : « Machines 18 », « 47 sur 47 »", te["tabs"] == ["Matériel 24", "Machines 18", "Cardio 5"] and te["sub"] == "Lieu habituel · 47 sur 47" and await ev("salleCompte('salle')") == {"n": 47, "tot": 47}, te)
      check("… cochée dans le lieu affiché, décochée dans les deux autres (choix 14)", await ev("['salle', 'maison', 'dehors'].map(l => salleCoche(l, 'k_mollets_assis'))") == [True, False, False])
      check("… ses exercices sont reliés tout seuls et faisables dans ce lieu seulement ; rien d'autre ne change", await ev("salleLiens().calf_seated") == ["k_mollets_assis"] and await ev(F3("calf_seated")) == [True, False, False] and await ev("allEx().filter(x => exFaisable(x.id, 'salle')).length") == n_avant, [avant, await ev(F3("calf_seated"))])
      check("… l'objet déjà ajouté n'est plus proposé", await ev("salleChercheMateriel('mollets').connus.map(c => c.id)") == ["k_mollets_debout", "k_mollets_ane"] and await ev("salleChercheMateriel('mollets assis').liste.map(l => l.id)") == ["k_mollets_assis"])
      # ex. 21 : décocher la ligne ajoutée
      await pg.click(".msp .msp-t"); await wait(250); pe = await ev(PERSO)
      check("ex. 21 : on décoche la ligne ajoutée → ses exercices ne sont plus proposés dans ce lieu (faisable, Remplacer, générateur)", (not pe[0]["on"]) and await ev(F3("calf_seated")) == [False, False, False] and await ev("!salleExIds('salle').has('calf_seated')") and await ev("document.querySelector('#msSub').textContent") == "Lieu habituel · 46 sur 47", [pe, await ev(F3("calf_seated"))])
      await pg.click(".msp .msp-t"); await wait(200)
      check("… on la recoche : ils reviennent", await ev(F3("calf_seated")) == [True, False, False])
      # « Pas cette machine ici ? » (lot E) marche aussi pour un matériel ajouté (§ 18.4)
      check("la ligne « Pas cette machine ici ? » propose de décocher le matériel ajouté, et « Annuler » le remet", await ev("exLigneCochee('calf_seated', 'salle').id") == "k_mollets_assis" and await ev("(() => { S.rp = S.rp || {}; const ok = rpDec('k_mollets_assis'), off = !salleCoche('salle', 'k_mollets_assis'), nom = S.rp.dec && S.rp.dec.nom; rpDecUndo(); return [ok, off, nom, salleCoche('salle', 'k_mollets_assis')]; })()") == [True, True, "Machine à mollets assis", True])
      await ev("S.rp = null")
      # ex. 20 : créer le sien, sans photo, relié à un exercice
      await ev("document.querySelector('[data-act=msAjout]').scrollIntoView()"); await pg.click("[data-act=msAjout]"); await wait(250)
      await pg.type("#msaNom", "Haltères", delay=10); await wait(200)
      dj = await ev("({ labs: [...document.querySelectorAll('#msaSug .mslab')].map(x => x.textContent), creer: !!document.querySelector('[data-act=msaCreer]'), t: document.querySelector('#msaSug').innerText.replace(/\\s+/g, ' ').trim() })")
      check("un nom qui est déjà dans la liste : « Déjà dans ta liste · onglet Matériel », pas de doublon proposé", dj["labs"] == ["Déjà dans ta liste"] and not dj["creer"] and "Haltères déjà dans ta liste · onglet Matériel" in dj["t"], dj)
      await pg.fill("#msaNom", ""); await pg.type("#msaNom", "Belt squat de ma salle", delay=5); await wait(200)
      check("« belt squat… » : l'app propose d'abord son « Belt squat », puis « Créer « Belt squat de ma salle » »", await ev("[...document.querySelectorAll('#msaSug .msarow b')].map(b => b.textContent)") == ["Créer « Belt squat de ma salle »"] or await ev("[...document.querySelectorAll('#msaSug .msarow b')].map(b => b.textContent).pop()") == "Créer « Belt squat de ma salle »")
      await pg.click("[data-act=msaCreer]"); await wait(250)
      fo = await ev("({ h: document.querySelector('.sheet h2').textContent, nom: document.querySelector('#msaNom2').value, labs: [...document.querySelectorAll('.sheet .mslab')].map(x => x.textContent), ong: [...document.querySelectorAll('.msaong button')].map(b => b.textContent + (b.getAttribute('aria-checked') === 'true' ? ' ●' : '')), neutre: !!document.querySelector('.msaphoto .msi-neutre'), aide: document.querySelector('.msaphoto .mut').textContent, liens: [...document.querySelectorAll('.msaliens button')].map(b => b.textContent), cta: document.querySelector('[data-act=msaSave]').textContent })")
      check("le formulaire : Nom, Où le ranger (Matériel / Machines / Cardio, l'onglet ouvert choisi), Photo facultative, « Tu fais quoi avec ? », « Ajouter à ma salle »", fo["h"] == "Ajouter un matériel" and fo["nom"] == "Belt squat de ma salle" and fo["labs"] == ["Nom", "Où le ranger", "Photo", "Tu fais quoi avec ?"] and fo["ong"] == ["Matériel", "Machines ●", "Cardio"] and fo["neutre"] and fo["aide"] == "Facultatif. Sans photo, une image neutre." and fo["liens"] == ["+ Choisir des exercices", "+ Créer un exercice"] and fo["cta"] == "Ajouter à ma salle", fo)
      await pg.click("[data-act=msaExos]"); await wait(250); await pg.type("#msaQ", "goblet", delay=10); await wait(250)
      gob = await ev("exAddData().items.find(x => x.name === 'Goblet squat').id")
      await pg.click(f"#msaRes .msaex[data-v={gob}]"); await wait(150)
      check("« + Choisir des exercices » : la recherche de l'app, on coche, le bouton compte (« C'est bon · 1 »)", await ev("document.querySelector('#msaExN').textContent") == "C'est bon · 1" and await ev(f"document.querySelector('#msaRes .msaex[data-v={gob}]').getAttribute('aria-checked')") == "true")
      await pg.click("#msaExN"); await wait(200)
      check("… de retour dans le formulaire, l'exercice est une étiquette qu'on peut retirer ; le nom tapé est gardé", await ev("[...document.querySelectorAll('.msachips .chip')].map(c => c.textContent.replace(/\\s+/g, ' ').trim())") == ["Goblet squat ✕"] and await ev("document.querySelector('#msaNom2').value") == "Belt squat de ma salle")
      # « + Créer un exercice » : le formulaire « Nouvel exercice », puis retour ici avec l'exercice relié
      await pg.click("[data-act=msaCxNew]"); await wait(250)
      check("« + Créer un exercice » ouvre « Nouvel exercice » (sans « Mes ajouts » : il sera relié à ce matériel)", await ev("document.querySelector('.sheet h2').textContent") == "Nouvel exercice" and await ev("!document.querySelector('.sheet .cxmats') && !document.querySelector('.sheet [data-act=cxMatAdd]')"))
      await pg.fill("#cxName", "Squat ceinture pieds serrés"); await ev("Object.assign(S.cx, { like: 'squat', likeName: 'Squat barre', noLike: false })"); await pg.click(".sheet [data-act=cxSave]"); await wait(300)
      cid = await ev("Object.values(customEx()).find(x => x.name === 'Squat ceinture pieds serrés').id")
      check("… l'exercice créé revient dans le formulaire du matériel, déjà relié", await ev("S.sheet === msaSheet") and await ev("[...document.querySelectorAll('.msachips .chip')].map(c => c.textContent.replace(/\\s+/g, ' ').trim())") == ["Goblet squat ✕", "Squat ceinture pieds serrés ✕"] and bool(cid))
      check("… avant d'être relié, un exercice créé par la personne est faisable partout", await ev(F3(cid)) == [True, True, True])
      await pg.click("[data-act=msaSave]"); await wait(350); pe = await ev(PERSO); te = await ev(TETE); bs = pe[0]["id"]
      check("ex. 20 : « Belt squat de ma salle » est créé dans Machines, sans photo : l'image neutre s'affiche, « ajouté par toi · 2 exercices · Modifier »", len(pe) == 2 and pe[0]["txt"] == "Belt squat de ma salle ajouté par toi · 2 exercices · Modifier" and pe[0]["neutre"] and not pe[0]["photo"] and pe[0]["on"] and bs.startswith("p_") and te["cat1"] == "Ajoutés par toi : 2 sur 2" and te["tabs"][1] == "Machines 19" and te["sub"] == "Lieu habituel · 48 sur 48", [pe, te])
      check("… ses exercices suivent la coche de cette ligne : faisables en salle, pas dans les autres lieux", await ev(F3(cid)) == [True, False, False] and await ev(f"exFaisable('{gob}', 'salle')") is True)
      await pg.click(".msp .msp-t >> nth=0"); await wait(200)
      check("… on décoche la ligne : ils ne sont plus faisables en salle ; on la recoche : ils reviennent", await ev(f"[exFaisable('{cid}', 'salle'), exFaisable('{gob}', 'salle')]") == [False, False] and await ev(f"(() => {{ salleSet('salle', '{bs}', true); return [exFaisable('{cid}', 'salle'), exFaisable('{gob}', 'salle')]; }})()") == [True, True])
      await ev("msDraw()")
      # « Modifier » : renommer, photo, exercices ; nom déjà pris refusé
      await pg.click(".msp [data-act=msEdit] >> nth=0"); await wait(250)
      mo = await ev("({ h: document.querySelector('.sheet h2').textContent, nom: document.querySelector('#msaNom2').value, cta: document.querySelector('[data-act=msaSave]').textContent, sup: !!document.querySelector('[data-act=msaDelArm]'), coche: salleCoche('salle', '" + bs + "') })")
      check("« Modifier » rouvre la feuille (le toucher ne coche pas la ligne) : « Modifier ce matériel », « Enregistrer », « Supprimer ce matériel »", mo == {"h": "Modifier ce matériel", "nom": "Belt squat de ma salle", "cta": "Enregistrer", "sup": True, "coche": True}, mo)
      await pg.fill("#msaNom2", "Presse à cuisses"); await pg.click("[data-act=msaSave]"); await wait(200)
      check("un nom déjà pris est refusé avec un message clair", await ev("document.querySelector('.sheet .cxerr').textContent") == "« Presse à cuisses » est déjà dans ta liste (onglet Machines)." and await ev("S.sheet === msaSheet"))
      png = os.path.join(os.environ.get("TMPDIR", "/tmp"), "testsalle_photo.png")
      import struct, zlib
      raw = b"".join(b"\x00" + bytes([200, 60, 80] * 64) for _ in range(48)); ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
      open(png, "wb").write(b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", 64, 48, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b""))
      await pg.fill("#msaNom2", "Belt squat du fond"); await pg.set_input_files(".sheet input[data-msfile]", png); await wait(500)
      ph = await ev("({ photo: !!document.querySelector('.msaphoto .msphoto'), boutons: [...document.querySelectorAll('.msaphoto .linkbtn')].map(b => b.textContent.trim()), nom: document.querySelector('#msaNom2').value })")
      check("une photo choisie s'affiche dans le formulaire (« Retirer », « Changer ») ; le nom tapé est gardé", ph == {"photo": True, "boutons": ["Retirer", "Changer"], "nom": "Belt squat du fond"}, ph)
      await pg.click("[data-act=msaSave]"); await wait(300); pe = await ev(PERSO); im = await ev("(Store.get('salle').m['" + bs + "'].img || '')")
      check("… enregistrée : la ligne porte la photo et le nouveau nom ; la photo est une petite image (moins de 30 Ko) gardée dans le document de la personne", pe[0]["txt"].startswith("Belt squat du fond ajouté par toi · 2 exercices") and pe[0]["photo"] and im.startswith("data:image/jpeg;base64,") and len(im) < 30000 and await ev("(() => { const i = new Image(); i.src = Store.get('salle').m['" + bs + "'].img; return i.decode().then(() => [i.naturalWidth, i.naturalHeight]); })()") == [240, 192], [pe[0], len(im)])
      # ex. 23 : dans l'autre sens, « Nouvel exercice » propose d'abord « Mes ajouts »
      await ev("S.exQ = ''; ACT.exNewOpen()"); await wait(250)
      cx = await ev("({ labs: [...document.querySelectorAll('.sheet .xs.mut')].map(x => x.textContent.trim()).filter(t => /^Matériel/.test(t)), mes: [...document.querySelectorAll('.sheet .cxmats .chip')].map(c => c.textContent), ordre: (() => { const a = document.querySelector('.sheet .cxmats'), b = [...document.querySelectorAll('.sheet .chips')].find(c => c.querySelector('[data-act=cxEq]')); return !!(a && b && (a.compareDocumentPosition(b) & 4)); })(), lien: (document.querySelector('.sheet [data-act=cxMatAdd]') || {}).textContent })")
      check("ex. 23 : en créant un exercice, « Matériel · mes ajouts » est proposé avant « Matériel · la liste », avec « + Ajouter un matériel »", cx["labs"] == ["Matériel · mes ajouts", "Matériel · la liste"] and cx["mes"] == ["Belt squat du fond", "Machine à mollets assis"] and cx["ordre"] and cx["lien"] == "+ Ajouter un matériel", cx)
      await pg.fill("#cxName", "Mollets assis unilatéral"); await pg.click(".sheet .cxmats [data-v=k_mollets_assis]"); await wait(150)
      check("… on choisit un de ses ajouts (le nom tapé reste)", await ev("document.querySelector('.sheet .cxmats [data-v=k_mollets_assis]').getAttribute('aria-pressed')") == "true" and await ev("document.querySelector('#cxName').value") == "Mollets assis unilatéral")
      await pg.click(".sheet [data-act=cxMatAdd]"); await wait(250); await pg.type("#msaNom", "pull over", delay=10); await wait(200); await pg.click("[data-act=msaConnu][data-v=k_pullover]"); await wait(300)
      check("… « + Ajouter un matériel » ouvre la feuille, et l'objet ajouté revient choisi dans « Nouvel exercice » (le nom tapé est gardé)", await ev("document.querySelector('.sheet h2').textContent") == "Nouvel exercice" and await ev("[...document.querySelectorAll('.sheet .cxmats .chip.on')].map(c => c.textContent)") == ["Machine pull-over", "Machine à mollets assis"] and await ev("document.querySelector('#cxName').value") == "Mollets assis unilatéral", await ev("[...document.querySelectorAll('.sheet .cxmats .chip.on')].map(c => c.textContent)"))
      await pg.click(".sheet .cxmats [data-v=k_pullover]"); await ev("Object.assign(S.cx, { like: 'calf_standing', likeName: 'Mollets debout', noLike: false })"); await pg.click(".sheet [data-act=cxSave]"); await wait(300)
      c2 = await ev("Object.values(customEx()).find(x => x.name === 'Mollets assis unilatéral').id")
      check("… l'exercice créé est relié à ce matériel et suit sa coche", await ev(f"salleLiens()['{c2}']") == ["k_mollets_assis"] and await ev(F3(c2)) == [True, False, False] and await ev(f"(() => {{ salleSet('salle', 'k_mollets_assis', false); const r = exFaisable('{c2}', 'salle'); salleSet('salle', 'k_mollets_assis', true); return r; }})()") is False)
      # choix 16 : un matériel relié à aucun exercice ; choix 14 dans un autre lieu
      await ev("ACT.msOpen(); S.ms.lieu = 'maison'; render()"); await wait(250); await pg.click("[data-act=msTab][data-v=cardio]"); await wait(150)
      await ev("document.querySelector('[data-act=msAjout]').scrollIntoView()"); await pg.click("[data-act=msAjout]"); await wait(200); await pg.type("#msaNom", "Vélo d'appartement", delay=5); await pg.click("[data-act=msaCreer]"); await wait(200)
      check("le formulaire propose l'onglet d'où l'on vient (Cardio)", await ev("document.querySelector('.msaong button[aria-checked=true]').textContent") == "Cardio")
      await pg.click("[data-act=msaSave]"); await wait(300); pe = await ev(PERSO); va = pe[0]["id"] if pe else ""
      check("choix 16 : un matériel peut n'être relié à aucun exercice (« 0 exercice ») ; choix 14 : ajouté à la maison, il y est coché, pas en salle ni dehors", len(pe) == 1 and pe[0]["txt"] == "Vélo d'appartement ajouté par toi · 0 exercice · Modifier" and await ev(f"['salle', 'maison', 'dehors'].map(l => salleCoche(l, '{va}'))") == [False, True, False] and await ev("document.querySelector('.mstabs .on').textContent.replace(/\\s+/g, ' ').trim()") == "Cardio 6", pe)
      check("… en salle, la même ligne est là, décochée (chaque lieu a sa case)", await ev("(() => { S.ms.lieu = 'salle'; render(); const r = [...document.querySelectorAll('.msp')].map(r => r.querySelector('.msp-n').textContent + ':' + r.querySelector('.msp-t').getAttribute('aria-checked')); return r; })()") == ["Vélo d'appartement:false"])
      # ex. 22 : supprimer la ligne
      nb = await ev("[Object.keys(customEx()).length, workouts().length, workouts().reduce((n, w) => n + (w.ex || []).reduce((m, e) => m + (e.sets || []).length, 0), 0)]")
      await pg.click("[data-act=msTab][data-v=machines]"); await wait(150); await pg.click(".msp [data-act=msEdit] >> nth=0"); await wait(200); await pg.click("[data-act=msaDelArm]"); await wait(200)
      check("« Supprimer ce matériel » demande d'abord : « Supprimer « … » ? Tes exercices et tes séries ne changent pas. »", (await ev("document.querySelector('.msadelq').textContent.replace(/\\s+/g, ' ').trim()")).startswith("Supprimer « Machine pull-over » ? Tes exercices et tes séries ne changent pas.") and await ev("!!salleLigne('k_pullover')"))
      await pg.click("[data-act=msaDelNo]"); await wait(150); await ev("ACT.msaClose()"); await wait(150)
      await pg.click(".msp [data-act=msEdit] >> nth=1"); await wait(200); await pg.click("[data-act=msaDelArm]"); await wait(150); await pg.click("[data-act=msaDelOk]"); await wait(300)
      check("ex. 22 : on supprime la ligne → les exercices et leurs séries sont intacts, et ils reprennent leur rangement d'avant", await ev("!salleLigne('" + bs + "') && !((Store.get('salle').c || {}).salle || {})['" + bs + "']") and await ev("[Object.keys(customEx()).length, workouts().length, workouts().reduce((n, w) => n + (w.ex || []).reduce((m, e) => m + (e.sets || []).length, 0), 0)]") == nb and await ev(F3(cid)) == [True, True, True] and await ev(f"!customEx()['{cid}'].deleted") and await ev(f"exFaisable('{gob}', 'salle')") is True, [await ev(F3(cid)), nb])
      await ev("salleMatDel('k_mollets_assis')")
      check("… pareil pour un objet connu : l'exercice du catalogue reprend son rangement d'avant, et l'objet est de nouveau proposé", await ev(F3("calf_seated")) == avant and "k_mollets_assis" in await ev("salleChercheMateriel('mollets').connus.map(c => c.id)"), [avant, await ev(F3("calf_seated"))])
      # dans l'étape « Ton matériel » du questionnaire : la feuille s'ouvre par-dessus, puis on revient à l'étape
      await ev("window.tFin = null; S.ms = { lieu: 'salle', onglet: 'machines', rare: false, q: true, fin: r => { window.tFin = r; } }; window.tEtape = () => salleEtapeMaterielHTML(S.ms.lieu, S.ms); openSheet(window.tEtape)"); await wait(300)
      await ev("document.querySelector('.sheet [data-act=msAjout]').scrollIntoView()"); await pg.click(".sheet [data-act=msAjout]"); await wait(200); await pg.type("#msaNom", "belt", delay=10); await wait(200); await pg.click("[data-act=msaConnu][data-v=k_belt_squat]"); await wait(300)
      check("depuis l'étape « Ton matériel » : après l'ajout on revient à l'étape (pas fermée), la ligne en haut, le sous-titre à jour", await ev("S.sheet === window.tEtape && window.tFin === null") and await ev("document.querySelector('.sheet .msp-n').textContent") == "Belt squat" and "sur 49" in await ev("document.querySelector('.sheet #msSub').textContent"), await ev("document.querySelector('.sheet #msSub').textContent"))
      await ev("closeSheet(); S.ms = null")
      check("les objets connus : chacun relie des exercices qui existent, aucun n'est déjà une ligne de la liste", await ev("SALLE.connus.length") >= 30 and await ev("SALLE.connus.every(c => !SALLE.by[c.id] && c.ex.length && c.ex.every(e => SALLE.need(e) && SALLE.need(e).inc && exAny(e) && exAny(e).name !== e))"))
      await pg.reload(); await wait(700)
      check("gardé après rechargement, dans le document « salle » de la personne (rien d'autre)", await ev("sallePerso().map(l => l.nom).sort()") == ["Belt squat", "Machine pull-over", "Vélo d'appartement"] and await ev("Object.keys(Store.get('salle')).sort().join()") in ("c,m,vu", "c,lieu,m,vu", "avant,c,lieu,m,vu"), await ev("Object.keys(Store.get('salle')).sort().join()"))

      # ---------- relecture du 12/12 : les défauts de « Ajouter un matériel », un test par correction ----------
      BG = "(() => { const bg = document.querySelector('.sheet-bg'); ACT.closeSheetBg(bg, { target: bg, preventDefault() {} }); return 1; })()"
      ETAT = "({ sheet: S.sheet ? (S.sheet === msaSheet ? 'msa' : S.sheet === cxSheet ? 'cx' : S.sheet === salleQuestionSheet ? 'question' : 'autre') : null, msa: S.msa ? { pas: S.msa.pas, nom: S.msa.nom, ex: S.msa.ex.length } : null, cx: S.cx ? { name: S.cx.name, msa: !!S.cx.msa } : null })"
      # n° 1 : « + Créer un exercice » depuis un matériel ouvert depuis « Nouvel exercice » ne perd plus ce premier exercice
      await boot(); await ev("S.exQ = ''; ACT.exNewOpen(); 1"); await wait(200); await pg.fill("#cxName", "Mon exo A"); await ev("ACT.cxMatAdd(); 1"); await wait(200)
      await pg.type("#msaNom", "Truc de ma salle"); await wait(150); await pg.click("[data-act=msaCreer]"); await wait(150); await pg.click("[data-act=msaCxNew]"); await wait(200)
      e1 = await ev(ETAT); await pg.click("[data-act=cxCancel]"); await wait(200); e2 = await ev(ETAT); await pg.click("[data-act=msaSave]"); await wait(300); e3 = await ev(ETAT)
      check("relecture 1 : « Nouvel exercice » → « + Ajouter un matériel » → « + Créer un exercice » → Annuler → « Ajouter à ma salle » : on retrouve le premier exercice, son nom gardé, le matériel choisi",
            e1["cx"] == {"name": "", "msa": True} and e2["sheet"] == "msa" and e2["cx"] == {"name": "Mon exo A", "msa": False} and e3["sheet"] == "cx" and await ev("document.querySelector('#cxName').value") == "Mon exo A"
            and await ev("[...document.querySelectorAll('.cxmats .chip.on')].map(b => b.textContent)") == ["Truc de ma salle"], (e1, e2, e3))
      await ev("ACT.cxMatAdd(); 1"); await wait(150); await pg.type("#msaNom", "Truc bis"); await pg.click("[data-act=msaCreer]"); await wait(150); await pg.click("[data-act=msaCxNew]"); await wait(150)
      await pg.fill("#cxName", "Exo du truc bis"); await ev("S.cx.like = allEx().find(x => !x.parent).id; ACT.cxSave(); 1"); await wait(250); e4 = await ev(ETAT)
      check("… et si on crée vraiment cet exercice : il est relié au matériel en cours, et le premier exercice attend toujours", e4["sheet"] == "msa" and e4["msa"]["ex"] == 1 and e4["cx"] == {"name": "Mon exo A", "msa": False}, e4)
      await ev("S.msa = null; S.cx = null; closeSheet(); 1")
      # n° 3 : toucher à côté ne perd plus le matériel en cours
      await ev("ACT.msOpen(); 1"); await wait(200); await ev("ACT.msAjout(); 1"); await wait(150); await pg.type("#msaNom", "Truc B"); await pg.click("[data-act=msaCreer]"); await wait(150)
      await pg.click("[data-act=msaCxNew]"); await wait(150); await ev(BG); await wait(150); e = await ev(ETAT)
      check("relecture 3 : toucher à côté du « Nouvel exercice » ouvert depuis un matériel → retour au matériel en cours (rien de perdu)", e == {"sheet": "msa", "msa": {"pas": "form", "nom": "Truc B", "ex": 0}, "cx": None}, e)
      await pg.click("[data-act=msaExos]"); await wait(150); await pg.click("[data-act=msaExTog]"); await ev(BG); await wait(150); e = await ev(ETAT)
      check("… toucher à côté pendant « Choisir des exercices » → retour au formulaire, l'exercice coché gardé", e == {"sheet": "msa", "msa": {"pas": "form", "nom": "Truc B", "ex": 1}, "cx": None}, e)
      await ev(BG); await wait(150); e = await ev(ETAT); check("… toucher à côté du formulaire : comme « Fermer » (inchangé)", e["sheet"] is None and e["msa"] is None, e)
      await neuf(); await ev("window.__fin = 0; salleQuestionOuvrir(r => { window.__fin = r; }); 1"); await wait(150); await pg.click("[data-act=msqOk]"); await wait(200)
      await ev("ACT.msAjout(); 1"); await wait(150); await pg.type("#msaNom", "Truc D"); await pg.click("[data-act=msaCreer]"); await wait(150); await pg.click("[data-act=msaCxNew]"); await wait(150); await ev(BG); await wait(150); e = await ev(ETAT)
      await ev(BG); await wait(150); e2 = await ev(ETAT)
      check("… venu de la question du lieu : à côté du « Nouvel exercice » → le matériel, puis à côté → l'étape « Ton matériel » (la question n'est pas abandonnée)", e["sheet"] == "msa" and e["msa"]["nom"] == "Truc D" and e2["sheet"] == "question" and await ev("!!(S.ms && S.ms.fin)"), (e, e2))
      # n° 5 : un matériel déjà ajouté est reconnu, même quand la liste a d'autres lignes qui commencent pareil
      await boot(); await ev("['Banc', 'Corde', 'Poulie'].forEach(n => salleMatSave({ nom: n, onglet: 'materiel', ex: [] }, 'salle')); 1")
      r5 = await ev("['banc', 'Corde', 'POULIE'].map(n => { const l = salleChercheMateriel(n).liste; return [l[0].nom, l[0].perso, l.length]; })")
      check("relecture 5 : « Banc », « Corde », « Poulie » ajoutés → la recherche les montre en premier (avant « Banc réglable », « Rack + banc »…)", r5 == [["Banc", True, 2], ["Corde", True, 2], ["Poulie", True, 2]], r5)
      await ev("ACT.msOpen(); 1"); await wait(200); await ev("ACT.msAjout(); 1"); await wait(150); await pg.type("#msaNom", "banc"); await wait(200)
      dj = await ev("({ creer: !!document.querySelector('[data-act=msaCreer]'), t: document.querySelector('#msaSug').innerText.replace(/\\s+/g, ' ').trim() })")
      check("… à l'écran : « Banc · déjà dans ta liste », et « Créer « banc » » n'est plus proposé (il était refusé)", not dj["creer"] and "Banc déjà dans ta liste · onglet Matériel" in dj["t"], dj)
      r10 = await ev("['Barre', 'Vélo'].map(n => salleChercheMateriel(n).liste.filter(l => salleNomCle(l.nom) === salleNomCle(n)).map(l => [l.nom, !!l.perso]))")
      check("relecture 10 : un nom de la liste de base (« Barre », « Vélo ») ressort comme déjà là, pas ajouté par la personne (l'app iPhone ne propose plus de le créer)", r10 == [[["Barre", False]], [["Vélo", False]]], r10)
      await ev("S.msa = null; closeSheet(); 1")
      # n° 6 : un objet connu créé à la main (« belt squat ») ne bloque plus l'objet connu
      await ev("ACT.msAjout(); 1"); await wait(150); await pg.type("#msaNom", "ab coaster"); await wait(200)
      dj = await ev("({ labs: [...document.querySelectorAll('#msaSug .mslab')].map(x => x.textContent), creer: !!document.querySelector('[data-act=msaCreer]') })")
      check("relecture 6 : on tape « ab coaster » → seulement « On connaît déjà · Ab coaster », pas de « Créer » en double", dj == {"labs": ["On connaît déjà"], "creer": False}, dj)
      await ev("S.msa = null; closeSheet(); 1")
      r6 = await ev("salleMatSave({ nom: 'belt  squat', onglet: 'machines', ex: ['goblet_squat'] }, 'salle')"); l6 = await ev("(l => ({ nom: l.nom, connu: l.connu, ex: l.ex }))(salleLigne('k_belt_squat') || {})")
      check("… « belt squat » créé à la main devient l'objet connu « Belt squat » : ses exercices sont reliés, plus ceux choisis", r6 == {"id": "k_belt_squat"} and l6.get("connu") and "goblet_squat" in l6["ex"] and set(await ev("SALLE.connus.find(c => c.id === 'k_belt_squat').ex")) <= set(l6["ex"]), (r6, l6))
      await ev("(() => { salleMatDel('k_belt_squat'); const D = clone(salleDoc()); D.m = D.m || {}; D.m.p_vieux = { nom: 'belt squat', onglet: 'machines', ex: [], t: 1 }; Store.set('salle', D); return 1; })()")
      r6 = await ev("(r => [r.connus.map(c => c.id), r.liste.map(l => l.id)])(salleChercheMateriel('belt squat'))")
      check("… un « belt squat » déjà créé à la main avant cette correction : l'objet connu n'est plus proposé (il était refusé), la ligne est signalée", r6 == [[], ["p_vieux"]], r6)
      # n° 7 : un matériel ajouté depuis « Nouvel exercice » ne vaut pas réponse à la question du lieu ; depuis Profil › Ma salle, si (choix du lot C)
      await neuf(); await ev("S.exQ = ''; ACT.exNewOpen(); 1"); await wait(150); await ev("ACT.cxMatAdd(); 1"); await wait(150); await pg.type("#msaNom", "mollets"); await wait(200); await pg.click("[data-act=msaConnu]"); await wait(250)
      r7 = [await ev("salleCoche('salle', 'k_mollets_assis')"), await ev("salleQuestionDue()"), await ev("exFaisable('calf_seated', 'salle')")]
      check("relecture 7 : matériel ajouté depuis « Nouvel exercice » → coché dans le lieu du jour, et la question du lieu viendra quand même", r7 == [True, True, True], r7)
      await ev("S.cx = null; closeSheet(); salleSet('salle', 'k_mollets_assis', false); 1"); check("… dès que la personne touche une case elle-même, elle a répondu", await ev("salleQuestionDue()") is False)
      await neuf(); await ev("ACT.msOpen(); 1"); await wait(200); await ev("ACT.msAjout(); 1"); await wait(150); await pg.type("#msaNom", "mollets"); await wait(200); await pg.click("[data-act=msaConnu]"); await wait(250)
      check("… ajouté depuis Profil › Ma salle : elle a déjà réglé sa salle, pas de question (inchangé)", await ev("salleQuestionDue()") is False)
      # n° 8 : une photo qui arrive en retard ne se pose pas sur un autre matériel
      await boot(); await ev("ACT.msOpen(); 1"); await wait(200); await ev("ACT.msAjout(); 1"); await wait(150); await pg.type("#msaNom", "Truc E"); await pg.click("[data-act=msaCreer]"); await wait(150)
      FICHIER = "(() => { const i = document.querySelector('[data-msfile]'), dt = new DataTransfer(); dt.items.add(new File(['x'], 'a.png', { type: 'image/png' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()"
      await ev("window.__go = null; window.msaPetite = () => new Promise(r => { window.__go = r; }); 1"); await ev(FICHIER)
      await ev("ACT.msaClose(); 1"); await wait(100); await ev("ACT.msAjout(); 1"); await wait(100); await ev("window.__go('data:image/jpeg;base64,AAAA'); 1"); await wait(150)
      check("relecture 8 : photo choisie pour un matériel, fermé avant qu'elle soit prête, un autre ouvert → elle ne se pose pas sur l'autre", await ev("!!S.msa && S.msa.img === undefined") is True)
      await pg.type("#msaNom", "Truc G"); await pg.click("[data-act=msaCreer]"); await wait(150); await ev(FICHIER); await ev("window.__go('data:image/jpeg;base64,BBBB'); 1"); await wait(150)
      check("… sur le matériel pour lequel on l'a choisie, elle arrive toujours", await ev("S.msa.img") == "data:image/jpeg;base64,BBBB" and await ev("!!document.querySelector('.msaphoto .msphoto')"))
      await ev("S.msa = null; closeSheet(); 1")
      # n° 9 : un nom avec « $ » ou une apostrophe
      await ev("salleMatSave({ nom: \"Machine 5$' de Jo\", onglet: 'machines', ex: [] }, 'salle')"); await ev("S.exQ = ''; ACT.exNewOpen(); 1"); await wait(200)
      r9 = [await ev("[...document.querySelectorAll('.cxmats .chip')].map(b => b.textContent)"), await ev("[...document.querySelectorAll('.sheet .xs.mut')].map(x => x.textContent).filter(t => t.startsWith('Matériel'))")]
      check("relecture 9 : un matériel nommé « Machine 5$' de Jo » s'affiche tel quel dans « Nouvel exercice »", r9 == [["Machine 5$' de Jo"], ["Matériel · mes ajouts", "Matériel · la liste"]], r9)
      await ev("S.cx = null; closeSheet(); 1")
      # n° 11 : deux exercices différents du même nom gardent chacun leur étiquette
      x = await ev("(() => { const x = allEx().find(x => !x.parent && !customEx()[x.id]); const s = saveCustomEx({ name: salleExNom(x.id), like: x.id, prim: [], eq: 'autre', note: '' }); return { id: x.id, nom: salleExNom(x.id), c: s.id }; })()")
      mid = (await ev(f"salleMatSave({{ nom: 'Truc F', onglet: 'machines', ex: ['{x['id']}', '{x['c']}'] }}, 'salle')"))["id"]
      await ev("ACT.msOpen(); 1"); await wait(200); await pg.click("[data-act=msTab][data-v=machines]"); await wait(150); await pg.click(f"[data-act=msEdit][data-v='{mid}']"); await wait(200)
      ch = await ev("[...document.querySelectorAll('.msachips .chip')].map(b => b.textContent.replace('✕', '').trim())"); await pg.click(f"[data-act=msaExDel][data-v='{x['c']}']"); await wait(150); reste = await ev("S.msa.ex")
      check("relecture 11 : un exercice créé avec le nom d'un exercice de l'app → deux étiquettes (la sienne dit « créé par toi »), et retirer l'une garde l'autre", ch == [x["nom"], x["nom"] + " (créé par toi)"] and reste == [x["id"]], (ch, reste))
      r11 = await ev("SALLE.connus.map(c => [c.ex.length, salleExNoms(c.ex).length]).filter(a => a[1] < a[0]).length")
      check("… les variantes d'une même fiche font toujours une seule étiquette", r11 > 0, r11)
      await ev("S.msa = null; closeSheet(); 1")

      # n° 2 (décision de Vuthy du 12/12) : un objet connu ajouté dans un lieu ne retire plus ses exercices des autres lieux
      await boot(); ST = await ev("SALLE.connus.find(c => c.id === 'k_step').ex"); F4 = f"({json.dumps(ST)}).map(x => ['salle', 'maison', 'dehors'].map(l => exFaisable(x, l)))"
      av = await ev(F4); n0 = await ev("['salle', 'maison', 'dehors'].map(l => salleExIds(l).size)"); await ev("salleMatSave({ k: 'k_step' }, 'maison')"); ap = await ev(F4); n1 = await ev("['salle', 'maison', 'dehors'].map(l => salleExIds(l).size)")
      check("relecture 2 : « Step » ajouté à la maison → ses exercices restent proposés en salle et dehors comme avant, et le sont à la maison", ap == [[a[0], True, a[2]] for a in av] and n1[0] == n0[0] and n1[2] == n0[2] and n1[1] >= n0[1], (av, ap, n0, n1))
      await ev("salleSet('salle', 'k_step', true); salleSet('salle', 'k_step', false); 1")
      check("… dès qu'on touche sa case en salle (cochée puis décochée), elle compte : ses exercices ne sont plus proposés en salle, dehors rien ne change", await ev(F4) == [[False, True, a[2]] for a in av], await ev(F4))
      await ev("salleSet('maison', 'k_step', false); 1"); check("… décochée à la maison : plus proposés à la maison (exemple 21, inchangé)", [a[1] for a in await ev(F4)] == [False] * len(ST))
      g0 = await ev("['salle', 'maison', 'dehors'].map(l => exFaisable('goblet_squat', l))"); await ev("salleMatSave({ nom: 'Kettlebell du coin', onglet: 'materiel', ex: ['goblet_squat'] }, 'salle')")
      g1 = await ev("['salle', 'maison', 'dehors'].map(l => exFaisable('goblet_squat', l))")
      check("… un matériel créé à la main garde la règle stricte : son exercice n'est faisable que là où il est coché", g1[0] is True and g1[1:] == [False, False], (g0, g1))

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
