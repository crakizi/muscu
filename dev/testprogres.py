# Bloc 3, livraison A (03/12) : Progrès › Exercices en 3 cartes (Records récents, Cette semaine, Mes exercices),
# les anciennes cartes derrière les liens, la pilule de repos après « Abandonner ». Maquette progres-finale (validée le 03/12).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testprogres.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8836")); SH = f"{D}/shots/progres/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# séances datées par rapport au lundi de cette semaine (mon) ; « mer » = mercredi de cette semaine
SETUP = """(() => { Store.ids('w-').forEach(k => Store.del(k));
  const mon = weekKey(new Date()), T = (k, h) => { const d = parseKey(k); d.setHours(h, 0, 0, 0); return d.getTime(); };
  const W = (o, h, name, ex, live) => { const k = addDays(mon, o), s = live ? Date.now() - 600e3 : T(k, h); /* séance en cours : récente (sinon fermée auto après 5 h) */ Store.set('w-' + s, { name, start: s, end: live ? undefined : s + 3600e3, live: !!live,
    ex: ex.map(([id, sets]) => ({ id, sets: sets.map(([w, r]) => ({ w, r, rir: null, wu: false, t: s })) })) }); return 'w-' + s; };
  const ids = {
    w1: W(-14, 18, 'A', [['squat', [[100, 5], [100, 5]]], ['pull_up', [[10, 6]]], ['rdl', [[80, 8]]]]),
    w2: W(-10, 18, 'B', [['squat', [[100, 6]]], ['pull_up', [[10, 6]]]]),
    w3: W(-7, 18, 'C', [['squat', [[100, 6]]], ['rdl', [[85, 8]]]]),
    w4: W(-5, 18, 'D', [['pull_up', [[12.5, 6]]], ['leg_press', [[150, 10]]]]),
    w3b: W(-4, 18, 'E', [['squat', [[50, 5]]]]),
    w5: W(0, 8, 'F', [['squat', [[105, 5]]], ['leg_press', [[160, 10]]], ['leg_ext', [...Array(10)].map(() => [50, 10])]]),
    w6: W(2, 8, 'G', [['rdl', [[85, 8]]], ['pull_up', [[12.5, 7], [12.5, 6]]]]),
    live: W(2, 20, 'Live', [['squat', [[200, 5]]]], true) };
  window.__ids = ids; window.__wed = addDays(mon, 2); render(); return ids; })()"""
# ancienne fonction weeklyVolume (avant la livraison A) : le résultat ne doit pas changer
OLD_WV = """function (daysBack = 7) {
  const since = Date.now() - daysBack * 864e5; const vol = {}; VOLUME_GROUPS.forEach(g => vol[g] = 0);
  workouts().forEach(w => { if (w.start < since) return;
    (w.ex || []).forEach(e => { const n = (typeof statSets === "function" ? statSets(e) : workSets(e)).length; if (!n) return; const x = getEx(e.id); if (noMuscleLoad(x)) return;
      const prim = new Set(x.prim.map(m => MUSCLES[m]?.[1]).filter(Boolean)); const sec = new Set(x.sec.map(m => MUSCLES[m]?.[1]).filter(g => g && !prim.has(g)));
      prim.forEach(g => vol[g] += n); sec.forEach(g => vol[g] += n * 0.5); }); });
  return vol; }"""
FAKE_FR = """(rec) => { window.FR = { me: { pseudo: 'vuthy' }, links: [], people: { u1: { user_id: 'u1', pseudo: 'Léo' }, u2: { user_id: 'u2', pseudo: 'Sarah' } }, mine: [],
  shares: { u1: rec ? [{ id: 'r1', kind: 'record', title: 'Squat', summary: '150 × 3', created_at: '2026-12-02T10:00:00Z', payload: { exId: 'squat', mt: 'wr', w: 150, r: 3, e1rm: 165, type: 'charge' } }, { id: 'x1', kind: 'bidule', title: '?', created_at: '2026-12-02T11:00:00Z' }] : [],
            u2: [{ id: 's2', kind: 'workout', title: 'Push A', summary: '5 exercices · 18 séries', created_at: '2026-12-01T11:00:00Z' }] }, loaded: true };
  window.frOn = () => true; window.frFriends = () => [FR.people.u1, FR.people.u2]; window.frMeId = () => 'me'; render(); return true; }"""
NOFR = "(() => { delete window.FR; window.frOn = undefined; window.frFriends = undefined; render(); return true; })()"

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:200]}"
      async def txt(sel="#app"): return await pg.inner_text(sel) if await pg.locator(sel).count() else ""
      async def click(sel, wait=350): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def shot(n, full=False): await pg.screenshot(path=SH + n, full_page=full)
      async def exos(): await pg.evaluate("S.tab = 'progress'; S.progTab = 'exos'; S.progSub = null; render(); window.scrollTo(0, 0)"); await pg.wait_for_timeout(450)
      base = f"http://localhost:{PORT}/index.local.html"
      await pg.goto(base); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)

      # ===== 0) aucune séance =====
      await exos(); t = await txt()
      check("vide : 3 cartes quand même", await pg.locator("#app .pgcard").count() == 3, await pg.locator("#app .pgcard").count())
      check("vide : ni NaN ni undefined", "NaN" not in t and "undefined" not in t, t[:300])
      check("vide : textes d'attente (records, exercices)", "premières séances" in t and "Enregistre des séances" in t, t[:400])

      # ===== 1) calculs =====
      ids = await J(SETUP)
      check("données de test posées", isinstance(ids, dict) and len(ids) == 8, ids)
      wed = await J("__wed")
      # recordLog = même règle que workoutRecords (mêmes comptes par séance)
      cmp = await J("(() => { const L = recordLog(workouts().filter(w => !w.live), { bw: bwNow(), sets: statSets, mt: mtOf }), R = workoutRecords(), c = {};"
                    " L.ev.forEach(e => { c[e.wid] = c[e.wid] || new Set(); c[e.wid].add(e.exId); });"
                    " const a = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.size])), b = Object.fromEntries(Object.entries(R).filter(([, n]) => n > 0)); return [a, b]; })()")
      check("recordLog : mêmes records par séance que workoutRecords", isinstance(cmp, list) and cmp[0] == cmp[1], cmp)
      ev = await J("recordLog(workouts().filter(w => !w.live), { bw: bwNow(), sets: statSets, mt: mtOf }).ev.map(e => [Object.keys(__ids).find(k => __ids[k] === e.wid), e.exId])")
      check("recordLog : records dans l'ordre (1re fois et égalités exclues, séance en cours exclue)",
        ev == [["w2", "squat"], ["w3", "rdl"], ["w4", "pull_up"], ["w5", "squat"], ["w5", "leg_press"], ["w6", "pull_up"]], ev)
      rr = await J("recentRecords().map(r => [r.exId, r.label, r.isNew, pgRecVal(r.set, r.mt)])")
      check("Records récents : 3, un seul par exercice, le plus récent d'abord, type en clair, nouveau = dernière séance (maquette corrigée du 03/12)",
        rr == [["pull_up", "reps max", True, "+12,5 kg × 7"], ["squat", "charge max", False, "105 kg × 5"], ["leg_press", "charge max", False, "160 kg × 10"]], rr)
      ago = await J("[agoShort(0), agoShort(1), agoShort(5)]")
      check("dates courtes : aujourd'hui / hier / il y a 5 j", ago == ["aujourd'hui", "hier", "il y a 5 j"], ago)
      ws = await J(f"pgWeekSummary('{wed}')")
      check("Cette semaine (mercredi) : 2 séances, 15 séries, séance en cours exclue", ws.get("n") == 2 and ws.get("sets") == 15, ws)
      check("semaine d'avant = mêmes jours (lundi → mercredi) : 2 séances, 4 séries (le jeudi exclu)", ws.get("prevN") == 2 and ws.get("prevSets") == 4, ws)
      check("↑ % = (15 − 4) / 4 = 275 %", ws.get("pct") == 275, ws.get("pct"))
      lv = ws.get("level", {})
      check("corps : Quadriceps beaucoup (≥ 10), Biceps un peu (½ des tractions), Pectoraux rien", lv.get("Quadriceps") == "hi" and lv.get("Biceps") == "mid" and lv.get("Pectoraux") == "lo", lv)
      check("corps : 18 groupes", len(lv) == 18, len(lv))
      nopct = await J("(() => { const s = pgWeekSummary(addDays(weekKey(new Date()), -14)); return [s.n, s.prevN, s.pct]; })()")
      check("pas de % quand la semaine d'avant est vide", nopct[2] is None, nopct)
      same = await J(f"(() => {{ const o = ({OLD_WV}); return [JSON.stringify(o(7)) === JSON.stringify(weeklyVolume(7)), JSON.stringify(o(30)) === JSON.stringify(weeklyVolume(30)), weeklyVolume(30).Quadriceps]; }})()")
      check("weeklyVolume inchangé (7 et 30 jours)", same[0] is True and same[1] is True and same[2] > 0, same)
      me = await J("myExercises(3).map(x => [x.id, x.n, x.pts.length])")
      check("Mes exercices : les plus faits (squat 5, tractions 4, roumain 3)", me == [["squat", 5, 5], ["pull_up", 4, 4], ["rdl", 3, 3]], me)
      allme = await J("myExercises().length")
      check("tous mes exercices : 5", allme == 5, allme)
      pct = await J("[pgPctHTML(25), pgPctHTML(-10), pgPctHTML(0), pgPctHTML(null)]")
      check("↑ en vert (--fn-up), ↓ en gris (--fn-down), jamais rouge, rien pour 0 ou sans comparaison",
        "↑ 25 %" in pct[0] and "--fn-up" in pct[0] and "↓ 10 %" in pct[1] and "--fn-down" in pct[1] and pct[2] == "" and pct[3] == "" and not any(("red" in x or "fn-err" in x) for x in pct), pct)

      # ===== 2) écran principal =====
      await exos(); t = await txt()
      check("Exercices : exactement 3 cartes", await pg.locator("#app .pgcard").count() == 3)
      check("titres : Records récents, Cette semaine, Mes exercices", all(s in t for s in ["Records récents", "Cette semaine", "Mes exercices"]), t[:400])
      check("onglets Corps / Exercices / Séances toujours là", await J("[...document.querySelectorAll('#app .segtabs button')].map(b => b.innerText)") == ["Corps", "Exercices", "Séances"])
      sub = await J("[...document.querySelectorAll('#app .pgrec .pgrow:not(.pgfr)')].map(r => [r.querySelector('.pgn').textContent, r.querySelector('.pgkind').textContent, r.querySelector('.pgval').textContent])")
      check("Records récents : « reps max · nouveau » sous Tractions (dernière séance), « +12,5 kg × 7 » à droite, plus de pastille",
        isinstance(sub, list) and sub[0] == ["Tractions", "reps max · nouveau", "+12,5 kg × 7"] and await pg.locator("#app .pgnew, #app .pgtag").count() == 0, sub)
      check("anciens records : « charge max · il y a … » (ou aujourd'hui / hier)", isinstance(sub, list) and len(sub) == 3 and all(x[1].startswith("charge max · ") and not x[1].endswith("nouveau") for x in sub[1:]), sub)
      check("Mes exercices : « · 1RM estimé (calculé) »", "1RM estimé (calculé)" in t)
      wk = await J("pgWeekSummary()")
      exp = f"{wk['n']} séance{'s' if wk['n'] > 1 else ''} · {wk['sets']} série{'s' if wk['sets'] > 1 else ''}"
      check("Cette semaine : le chiffre du jour = pgWeekSummary()", exp in t, [exp, t[t.find('Cette semaine'):t.find('Cette semaine') + 80]])
      check("corps en couleur + légende beaucoup / un peu / rien", await pg.locator("#app .pgbody .bthumb, #app .pgbody svg").count() >= 1 and all(s in t for s in ["beaucoup", "un peu", "rien"]))
      check("Mes exercices : 3 lignes avec mini-courbe", await pg.locator("#app .pgex [data-act=pgEx]").count() == 3 and await pg.locator("#app .pgex svg.pgspark").count() == 3)
      check("Mes exercices : 1RM entier pour le squat (123), meilleure série pour les tractions (+12,5×7)", "123" in t and "+12,5×7" in t, t[t.find('Mes exercices'):t.find('Mes exercices') + 200])
      check("3 liens : Tous les records › · Détail › · Tous mes exercices ›", await J("[...document.querySelectorAll('#app button[data-act=pgSub]')].map(b => b.dataset.v)") == ["records", "semaine", "exos"])
      check("anciennes cartes plus sur l'écran principal (#chE, table.vol)", await pg.locator("#chE").count() == 0 and await pg.locator("table.vol").count() == 0)
      check("pas de ligne ami sans Amis (règle 3)", await pg.locator("#app .pgfr").count() == 0)
      # 04/12 : la maquette grise ne voulait pas dire « sans couleur » ; choix de Vuthy : « Records récents » en foncé (testcouleurs.py)
      check("une seule carte foncée sur l'écran principal : « Records récents »", await pg.locator("#app .ds-hero").count() == 1 and await pg.locator("#app .ds-hero.pgrec").count() == 1)
      await shot("a1-exercices.png")
      await pg.evaluate("document.documentElement.classList.add('dark'); render()"); await pg.wait_for_timeout(500); await shot("a1-exercices-sombre.png")
      await pg.evaluate("document.documentElement.classList.remove('dark'); render()"); await pg.wait_for_timeout(300)
      # amis : seulement si actif ET un vrai record d'ami partagé
      await J(f"({FAKE_FR})(false)"); await pg.wait_for_timeout(200)
      check("Amis actif mais aucun record partagé : pas de ligne ami", await pg.locator("#app .pgfr").count() == 0)
      await J(f"({FAKE_FR})(true)"); await pg.wait_for_timeout(200); fr = await txt(".pgfr")
      check("Amis actif + record partagé : 1 ligne « Léo · Squat », « charge max · ami », « 150 kg × 3 » (TEST)", await pg.locator("#app .pgfr").count() == 1 and "Léo · Squat" in fr and "150 kg × 3" in fr and "charge max · ami" in fr, fr)
      await shot("a2-ami-TEST.png")
      await J(NOFR); await pg.wait_for_timeout(200)
      check("Amis retirés : plus de ligne ami", await pg.locator("#app .pgfr").count() == 0)

      # ===== 3) sous-écrans =====
      await click("#app [data-act=pgSub][data-v=records]"); await click("#app .pgold summary"); t = await txt() # livraison B : ancienne liste repliée en bas de Records
      check("Tous les records : titre « Records », retour ‹, pas d'onglets", "Records" in t and await pg.locator("#app [data-act=pgBack]").count() == 1 and await pg.locator("#app .segtabs").count() == 0, t[:100])
      sq = await J("(() => { const h = exerciseHistory('squat', pgLiveId(), undefined, true).flatMap(x => x.sets); const b = h.reduce((b, s) => !b || e1rm(s) > e1rm(b) ? s : b, null); return [b.w, b.r, Math.round(e1rm(b))]; })()")
      check("Tous les records : l'ancienne liste (squat « kg × reps » + « 1RM estimé ≈ »)", f"{sq[0]} kg × {sq[1]}" in t and f"1RM estimé ≈ {sq[2]}" in t, sq)
      check("Tous les records : la séance en cours ne compte pas (comme les cartes et la fiche ; relecture du 03/12)", sq[0] == 105 and "200 kg" not in t, sq)
      await shot("a3-tous-les-records.png")
      await click("#app [data-act=pgEx][data-v=rdl]", 600)
      check("tap sur un record → fiche ouverte sur Historique", await J("S.exTab") == "hist" and await pg.locator(".sheet .extp[data-p=hist].on").count() == 1 and await pg.locator(".sheet svg.rmcurve").count() == 1)
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      await click("#app [data-act=pgBack]")
      check("‹ → retour aux 3 cartes", await pg.locator("#app .pgcard").count() == 3 and await J("S.progSub") is None)
      await click("#app [data-act=pgSub][data-v=semaine]", 500); t = await txt()
      # livraison D : séries par grand groupe (lignes .pgvrow) à la place de l'ancien tableau de 18 groupes
      q = await J("(() => { const r = [...document.querySelectorAll('#app .pgvrow')].find(r => r.querySelector('.pgvn').textContent === 'Quadriceps'); return [r && r.querySelector('.pgvv').textContent, pgSeries(pgWeekSummary().big.Quadriceps), document.querySelectorAll('table.vol').length, document.querySelectorAll('#app .pgvrow').length]; })()")
      check("Détail : « Cette semaine », corps, séries par muscle (plus d'ancien tableau)", "Cette semaine" in t and q[2] == 0 and q[3] >= 1 and await pg.locator("#app .pgbody").count() == 1, q)
      check("Détail : Quadriceps = calcul de la semaine", q[0] is not None and q[0] == q[1], q)
      await shot("a4-detail-semaine.png", True)
      await click("#app [data-act=pgBack]")
      await click("#app [data-act=pgSub][data-v=exos]", 600); t = await txt()
      check("Tous mes exercices : recherche + 5 exercices + courbe #chE", await pg.locator("#app input[data-input=pgQ]").count() == 1 and await pg.locator("#pgList [data-act=pgEx]").count() == 5 and await pg.locator("#chE").count() == 1, t[:200])
      check("Tous mes exercices : ancienne courbe dessinée (Chart.js)", await J("charts.length") >= 1)
      await shot("a5-tous-mes-exercices.png", True)
      await pg.click("#app input[data-input=pgQ]"); await pg.keyboard.type("squ"); await pg.wait_for_timeout(250)
      check("recherche « squ » : seulement Squat barre, le champ garde le clavier", await pg.locator("#pgList [data-act=pgEx]").count() == 1 and "Squat" in await txt("#pgList") and await J("document.activeElement && document.activeElement.dataset.input") == "pgQ")
      await pg.fill("#app input[data-input=pgQ]", "souleve"); await pg.wait_for_timeout(250)
      check("recherche sans accents : « souleve » trouve « Soulevé de terre roumain »", await pg.locator("#pgList [data-act=pgEx]").count() == 1 and "Soulevé" in await txt("#pgList"))
      await pg.fill("#app input[data-input=pgQ]", "zzz"); await pg.wait_for_timeout(250)
      check("recherche sans résultat : un message", await pg.locator("#pgList [data-act=pgEx]").count() == 0 and "Aucun" in await txt("#pgList"))
      await pg.fill("#app input[data-input=pgQ]", ""); await pg.wait_for_timeout(250)
      await click("#pgList [data-act=pgEx][data-v=squat]", 600)
      check("tap sur un exercice → fiche sur Historique", await J("S.exTab") == "hist" and await pg.locator(".sheet .extp[data-p=hist].on").count() == 1)
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      await click("#nav [data-v=profile]"); await click(".pfseg [data-v=progress]")
      check("barre du bas « Progrès » depuis un sous-écran → écran principal", await J("S.progSub") is None and await pg.locator("#app .pgcard").count() == 3)
      await exos(); await click("#app .pgex [data-act=pgEx][data-v=pull_up]", 600)
      check("tap dans Mes exercices (écran principal) → fiche sur Historique", await J("S.exTab") == "hist" and await pg.locator(".sheet .extp[data-p=hist].on").count() == 1)
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      await pg.evaluate("S.progSub = 'records'; S.tab = 'home'; render()"); await pg.wait_for_timeout(300)
      # Accueil « C revue » (04/12) : la case Records de « Ta semaine » ouvre l'écran Records (avant : la tuile Records → écran principal)
      check("Accueil : case Records de « Ta semaine » présente", await pg.locator(".hwk-c[data-k=records]").count() == 1)
      if await pg.locator(".hwk-c[data-k=records]").count():
        await click(".hwk-c[data-k=records]")
        check("Accueil › case Records → Progrès › Exercices › Records", await J("[S.tab, S.progTab, S.progSub]") == ["progress", "exos", "records"], await J("[S.tab, S.progTab, S.progSub]"))

      # ===== 4) pilule de repos après « Abandonner » =====
      await pg.evaluate("Store.del(__ids.live); S.tab = 'workout'; render()"); await pg.wait_for_timeout(300)
      await pg.evaluate("ACT.startW({ dataset: { v: Object.keys(program())[0] } })"); await pg.wait_for_timeout(400)
      await pg.evaluate("restStart('squat')"); await pg.wait_for_timeout(300)
      check("repos lancé : pilule visible", await pg.locator("#restBar").count() == 1)
      await pg.evaluate("ACT.cancelWok()"); await pg.wait_for_timeout(300)
      check("Abandonner la séance : la pilule de repos disparaît tout de suite", await pg.locator("#restBar").count() == 0 and await J("!liveWorkout()"))

      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']}/{RES['ok'] + len(RES['bad'])} vérifications OK")
  if RES["bad"]: print("ÉCHECS :", RES["bad"])

asyncio.run(main())
