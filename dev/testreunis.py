# Le même exercice sur deux lignes, réuni à l'affichage (option A, 01/01/2027) : src/exreunis.js.
# Séances enregistrées identiques octet pour octet ; « Séparer » tient après fermeture et suit le compte ; jamais deux exercices différents réunis.
# Lancer : cd dev && python3 build.py --local && PORT=8957 python3 testreunis.py   (captures : SHOTS=<dossier>)
import asyncio, json, os, subprocess, sys, time
from testmodifseance import CHROME, D
PORT = int(os.environ.get("PORT", "8957")); SHOTS = os.environ.get("SHOTS", "")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:700]})" if info != "" and not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
A, B, C = "v_bench_press_halteres", "v_chest_press_halteres", "lat_raise_db"
SEED = r"""() => { const J = 864e5; window.A = 'v_bench_press_halteres'; window.B = 'v_chest_press_halteres'; window.C = 'lat_raise_db';
  window.S1 = (w, ...r) => r.map((x, k) => ({ w, r: x, rir: null, wu: false, t: k }));
  window.put = (d, ex, o) => { const t = Date.now() - d * J, k = 'w-' + t; Store.set(k, Object.assign({ live: false, name: 'Haut', start: t, end: t + 36e5, warm: {}, notes: '', ex }, o)); return k; };
  window.brut = () => JSON.stringify(Store.ids('w-').sort().map(k => [k, Store.get(k)]));
  window.vide = () => { S.sheet = null; renderSheet(); S.sv = null; restStop(); workouts().forEach(w => Store.del(w._id)); S.tab = 'home'; S.progSub = null; render(); };
  window.seed = () => { vide(); Store.set('program', { only: true, templates: { Haut: { ex: [A, C], sets: { [A]: 3, [C]: 3 } } }, ranges: { [A]: [8, 10], [B]: [8, 10] } }); ensureVariant(A, A); ensureVariant(B, B);
    window.K = [put(40, [{ id: A, sets: S1(18, 10, 10, 10) }]), put(32, [{ id: A, sets: S1(20, 9, 9, 8) }]), put(18, [{ id: B, sets: S1(26, 10, 9, 9), note: 'banc cran 2' }]), put(11, [{ id: B, sets: S1(28, 9, 9, 9) }]), put(4, [{ id: B, sets: S1(30, 9, 8, 8) }, { id: C, sets: S1(10, 12, 12) }])]; };
  if (typeof uTripAsk !== 'undefined') uTripAsk = () => null; if (typeof setSndKeys === 'function') setSndKeys({ voiceAsked: true }); }"""

async def main():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      errs = []
      async def page(lg="fr-FR", w=390):
        c = await b.new_context(viewport={"width": w, "height": 844}, device_scale_factor=2, locale=lg, bypass_csp=True); await c.add_init_script(f"localStorage.setItem('muscu_lang', '{lg}')")
        pg = await c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:300])); await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(1200)
        await pg.evaluate("() => I18N.contentReady"); await pg.evaluate(SEED); return pg
      async def shot(pg, n):
        if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.wait_for_timeout(350); await pg.screenshot(path=os.path.join(SHOTS, n))
      pg = await page(); E = pg.evaluate

      # ===== 1. tout le catalogue : rien de différent réuni =====
      o = await E(r"""() => { EX_MEME.flat().forEach(id => { if (!EX[id]) ensureVariant(id, id); }); const ids = Object.keys(EX).concat(Object.keys(customEx())), bad = [], g = {};
        ids.forEach(id => { const L = hjIds(id); if (L.length < 2) return; g[hjKey(id)] = L; if (new Set(L.map(k => getEx(k).name + '|' + mtOf(k))).size > 1) bad.push(L); if (L.some(k => !(EX_JUM[id] || []).includes(k))) bad.push(L); });
        const m = s => exNorm(s), dif = Object.values(g).filter(L => mtOf(L[0]) !== 'assist' && new Set(L.map(k => svEqOf(k) === 'autre' ? null : svEqOf(k)).filter(Boolean)).size > 1).map(L => L.map(k => k + ':' + svEqOf(k)).join(' '));
        return { n: Object.keys(g).length, bad, dif, seuls: [['f_Weighted_Pull_Ups', 'v_pull_up_lestees'], ['f_cat_leg_curl_sur_swiss_ball', 'v_lying_leg_curl_leg_curl_sur_ballon'], ['f_Svend_Press', 'f_cat_svend_press_disque'], ['bench_press', 'v_bench_press_halteres'], ['f_cat_rowing_penche_prise_large_barre', 'f_cat_rowing_penche_supination_barre'], ['leg_press', 'hack_squat']].filter(([x, y]) => hjSame(x)(y)) }; }""")
      check("catalogue : réunis seulement si même nom et même mesure", o["n"] > 40 and not o["bad"], o)
      # aide : dips et tractions assistés sont la même machine à contrepoids des deux côtés, une des deux fiches est étiquetée « corps »
      check("catalogue : jamais deux matériels différents réunis", not o["dif"], o["dif"])
      check("lest et charge, reps et charge, haltères et barre, noms différents : jamais réunis", not o["seuls"], o["seuls"])

      # ===== 2. historique, records, courbe, charge =====
      o = await E(r"""() => { seed(); window.B0 = brut(); S.exItems = null; const L = pgLog(pgDone()), d = ppData(); const r = { ha: exerciseHistory(A).length, hb: exerciseHistory(B).length, best: exHistInfo(A).best.w, ids: Object.keys(L.best), ex: Object.keys(d.ex), my: myExercises().map(x => x.id + x.n),
          liste: pgExIds(), st: exUseStats(), note: lastNote(A), last: homeExLast(A), top: homeTopSet(A).w, gain: L.ev.filter(e => e.date < workouts().find(w => w._id === K[3]).start).map(e => e.exId) };
        const it = exPickItems(); r.un = exUneLigne(it, r.st).filter(x => x.id === A || x.id === B).map(x => x.id); r.amis = Object.keys(recordLog(pgDone()).best).sort(); r.same = brut() === B0; return r; }""")
      check("historique : les 5 séances, depuis les deux lignes", o["ha"] == 5 and o["hb"] == 5, o)
      check("un seul record, le meilleur (30 kg)", o["best"] == 30 and o["ids"] == [B, C], o["ids"])
      check("Progrès : une ligne, celle faite le plus récemment", o["ex"] == [B, C] and o["my"][0] == B + "5" and o["liste"] == [B, C], [o["ex"], o["my"], o["liste"]])
      check("recherche : une seule ligne, avec le total des séances", o["un"] == [B] and o["st"][B]["n"] == 5 and A not in o["st"], [o["un"], o["st"]])
      check("note et dernière fois lues dans les deux", o["note"] == "banc cran 2" and o["last"] == "3 × 9" and o["top"] == 30, o)
      check("côté Amis : calcul inchangé, chaque ligne à part", o["amis"] == sorted([A, B, C]), o["amis"])
      o = await E(r"""() => { ACT.startW({ dataset: { v: 'Haut' } }); S.tab = 'workout'; render(); const w = liveWorkout(), X = svEx(w, 0), s = X.sug; return { id: w.ex[0].id, prev: X.prev.sets.map(z => z.w + '×' + z.r), top: s.top, w: svRows(0).map(r => r.vals.w), sib: X.sib }; }""")
      check("séance : la charge part de la dernière vraie séance (30 kg, pas 20)", o["id"] == A and o["prev"] == ["30×9", "30×8", "30×8"] and o["top"] == 30 and o["w"][0] == 30 and not o["sib"], o)
      await E("() => { S.pdI = 0; svExMenuOpen(0); }"); await pg.wait_for_timeout(250); await shot(pg, "1-menu-seance.png")
      t = await E("() => document.querySelector('#sheet').innerText"); check("menu ⋯ : « Séparer les historiques »", "Séparer les historiques" in t, t)
      check("menu ⋯ d'un exercice à une seule ligne : rien en plus", await E("() => hjInfo(C) === null && hjInfo('bench_press') === null"))

      # ===== 3. Séparer, garder après fermeture, autre appareil, Annuler, Réunir =====
      await pg.click("#sheet [data-act=hjSwap]"); await pg.wait_for_timeout(250); await shot(pg, "2-separe.png")
      o = await E("() => ({ t: (document.querySelector('.toast') || {}).innerText, ha: exerciseHistory(A).length, hb: exerciseHistory(B).length, prev: svEx(liveWorkout(), 0).prev.sets[0].w, ids: Object.keys(pgLog(pgDone()).best).sort(), sep: program() && Store.get('program').sep })")
      check("séparés : chaque séance revient sur sa ligne, avec sa charge", o["ha"] == 2 and o["hb"] == 3 and o["prev"] == 20 and o["ids"] == sorted([A, B, C]) and "Historiques séparés" in (o["t"] or ""), o)
      await pg.click("[data-act=pdUndo]"); check("« Annuler » les réunit", await E("() => exerciseHistory(A).length") == 5)
      await E("() => hjSwap(A)"); await pg.wait_for_timeout(400); await pg.reload(); await pg.wait_for_timeout(1200); await E(SEED)
      check("« Séparer » tient après fermeture", await E("() => exerciseHistory(A).length + ' ' + hjState(B)") == "2 join")
      doc = await E("() => [Store.get('program'), Store.ids('w-').map(k => [k, Store.get(k)])]"); pg2 = await page()
      o = await pg2.evaluate("d => { vide(); Store.set('program', d[0]); d[1].forEach(([k, v]) => Store.set(k, v)); return [exerciseHistory(A).length, hjState(A)]; }", doc)
      check("« Séparer » suit le compte sur l'autre appareil (dans le programme)", o == [2, "join"], o)
      o = await E("() => { const r = hjSwap(B); return [r.k, exerciseHistory(A).length, Store.get('program').sep === undefined]; }"); check("« Réunir » remet un seul historique", o == ["join", 5, True], o)

      # ===== 4. séances jamais modifiées =====
      o = await E("""() => { const w = liveWorkout(); Store.del(w._id); const t = [brut()]; hjSet(A, true); pgLog(pgDone()); ppData(); exHistInfo(A); t.push(brut()); hjSet(A, false); S.tab = 'progress'; S.progSub = null; render(); ACT.ppEx({ dataset: { v: A } }); ACT.pgSub && 0; exHistHTML(B); crData(Store.ids('w-').sort().pop()); t.push(brut()); return t.every(x => x === t[0]) && JSON.parse(t[0]).length === 5; }""")
      check("séances enregistrées identiques, octet pour octet", o)
      await pg.wait_for_timeout(300); await shot(pg, "3-page-exercice.png")
      o = await E("() => ({ h: document.querySelector('.pphd').innerText, dots: !!document.querySelector('.pphd [data-act=hjMenu]'), n: ppX(A).ss.length, rec: ppExRecs(A).length === ppExRecs(B).length && ppExRecs(A).length > 0 })")
      check("page de l'exercice : ouverte par l'une ou l'autre ligne, ⋯ présent", "Développé couché (haltères)" in o["h"] and o["dots"] and o["n"] == 5 and o["rec"], o)
      await pg.click(".pphd [data-act=hjMenu]"); await pg.wait_for_timeout(300); await shot(pg, "4-page-menu.png")
      await pg.click("#sheet [data-act=hjSwap]"); await pg.wait_for_timeout(300)
      o = await E("() => [ppX(A).ss.length, document.querySelector('.pphd').innerText, ppData().ex[B].ss.length]"); check("séparé depuis la page : elle reste ouverte", o[0] == 2 or o[0] == 3, o)
      await E("() => hjSet(A, false)"); await E("() => ppGoEx(C)"); check("exercice à une ligne : pas de ⋯", not await E("() => !!document.querySelector('.pphd [data-act=hjMenu]')"))

      # ===== 5. cas limites =====
      o = await E(r"""() => { seed(); put(2, [{ id: B, sets: S1(32, 8, 8) }, { id: A, sets: S1(22, 10, 10) }]); const h = exHistInfo(A), r = { rows: h.rows.length, a: exerciseHistory(A)[0].sets[0].w, b: exerciseHistory(B)[0].sets[0].w, n: exUseStats()[pgLog(pgDone()).vu(A)].n };
        const c = crData(workouts()[0]._id); r.cx = crTotals(c.ex).ex; r.recs = crRecords(c).map(x => x.label + x.after.w); return r; }""")
      check("les deux lignes dans la même séance : une seule séance, chaque ligne garde sa charge", o["rows"] == 6 and o["a"] == 22 and o["b"] == 32 and o["n"] == 6, o)
      check("carte de fin : un seul exercice, pas de faux record à 22 kg", o["cx"] == 1 and not any(x.endswith("22") for x in o["recs"]), o)
      o = await E(r"""() => { seed(); const d = clone(Store.get('program')); d.customEx[B].name = 'Mes haltères'; Store.set('program', d); return [exerciseHistory(A).length, exerciseHistory(B).length, hjState(A), getEx(B).name]; }""")
      check("exercice renommé par la personne : garde sa propre ligne", o[:3] == [2, 3, None], o)
      o = await E(r"""() => { seed(); Store.del(K[2]); Store.del(K[3]); Store.del(K[4]); return [hjState(A), exerciseHistory(B).length, pgExIds()]; }""")
      check("une seule ligne faite : rien au menu, et l'autre profite de l'historique", o == [None, 2, [A]], o)
      o = await E(r"""() => { seed(); [K[2], K[3], K[4]].forEach(k => Store.del(k)); const r = [hjState(A), hjState(B)]; hjSet(B, true); r.push(hjState(A), hjState(B)); hjSet(B, false); return r; }""")
      check("« Séparer » jamais proposé depuis la ligne pas faite ; une fois séparées, « Réunir » reste des deux côtés", o == [None, None, "join", "join"], o)
      # coach : deux lignes dans la même séance = un seul passage. 2 séances ne font pas une stagnation ; 4 séances au même poids, si
      o = await E(r"""() => { const deux = d => put(d, [{ id: A, sets: S1(30, 9, 9) }, { id: B, sets: S1(30, 9, 9) }]); vide(); [9, 2].forEach(deux); const r = [stalled(A), stalled(B)]; vide(); [23, 16, 9, 2].forEach(deux); return r.concat(stalled(A), stalled(B)); }""")
      check("stagnation : comptée par séance, pas par ligne", o == [False, False, True, True], o)
      # import : deux noms du fichier, chacun sur une ligne = un seul record retrouvé ; séparées = deux
      csv = "title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n" + "".join(f'"Haut","{j} Dec 2026, 18:00","{j} Dec 2026, 19:00","","{n}","","",0,"normal",{w},8,,,\n' for j, n, w in ((1, "Ligne un", 30), (8, "Ligne deux", 34)))
      o = await E(r"""c => { const imp = sep => { vide(); Store.del('imports'); hjSet(A, sep); S.imp = null; S.tab = 'recup'; recupText(c, 'x.csv'); S.imp.map['Ligne un'] = { id: A, sure: true }; S.imp.map['Ligne deux'] = { id: B, sure: true }; const d = recupCommit(); return [d.n, d.rec, d.recEx]; }; const r = [imp(false), imp(true)]; hjSet(A, false); S.imp = null; vide(); return r; }""", csv)
      check("import : un seul record retrouvé pour deux lignes réunies, deux si elles sont séparées", o[0][:2] == [2, 1] and "34" in o[0][2] and o[1][:2] == [2, 2], o)
      o = await E(r"""() => { seed(); const id = K[4], x = mfSnap(); const w = clone(Store.get(id)); w.ex[0].sets.forEach(s => { s.w = 24; }); Store.set(id, w); return mfSay(x, mfSnap(), [A, B]); }""")
      check("séance corrigée : le record est annoncé une fois", "de 30 à 28 kg" in o and "autre" not in o, o)
      o = await E(r"""() => { vide(); const id = put(3, [{ id: A, sets: S1(20, 9, 9) }, { id: B, sets: S1(24, 9, 9) }, { id: C, sets: S1(10, 12) }]), x = mfSnap(), w = clone(Store.get(id)); w.ex = w.ex.slice(2); Store.set(id, w); return mfSay(x, mfSnap(), [A, B]); }""")
      check("séance corrigée, les deux lignes retirées : un seul record retiré", "retiré" in o and "autre" not in o, o)
      o = await E(r"""() => { vide(); for (let i = 0; i < 1500; i++) put(i + 1, [A, B, C, 'bench_press', 'squat'].map(id => ({ id, sets: S1(20 + i % 10, 8, 8, 8) }))); const t = performance.now(); pgLog(pgDone()); const a = performance.now(); recordLog(pgDone()); return [a - t, performance.now() - a]; }""")
      check("1 500 séances : pas plus lent", o[0] < o[1] * 2 + 60, o)
      check("aucune erreur", not errs, errs)

      # ===== 6. langues =====
      for lg in ["en-US", "en-GB", "es-ES", "es-MX", "de-DE", "it-IT", "pt-BR"]:
        q = await page(lg, 360); await q.evaluate("() => { seed(); S.tab = 'workout'; ACT.startW({ dataset: { v: 'Haut' } }); svExMenuOpen(0); }"); await q.wait_for_timeout(400)
        t = await q.evaluate("() => ({ t: document.querySelector('#sheet [data-act=hjSwap]').innerText, w: document.documentElement.scrollWidth <= 360 })"); check(f"{lg} : menu traduit", "istorique" not in t["t"] and "lignes" not in t["t"] and t["w"], t)
        if lg == "de-DE": await shot(q, "5-menu-de.png")
        await q.context.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} réussis, {len(RES['bad'])} échec(s)" + ("" if not RES["bad"] else " : " + " ; ".join(RES["bad"]))); sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
