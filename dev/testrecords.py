# Bloc 3, livraison B (03/12) : écran Records (Moi | Amis), maquette progres-finale écrans 3 et 4.
# Records 1RM / CHARGE / REPS (TEMPS, DISTANCE), groupés « Cette semaine » puis par mois, ancienne liste repliée en bas,
# onglet Amis seulement si Amis est actif et qu'un ami partage un record (règle 3 ; ici de FAUX amis, marqués TEST).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testrecords.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8837")); SH = f"{D}/shots/progres/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# calcul seul (sans Store) : ids inventés, type de mesure donné à la main, poids du corps 80 kg
PURE = """(() => { const MT = { A: 'wr', B: 'assist', T: 'time', K: 'dist', R: 'r', P: 'lest', Z: 'wr' };
  const S_ = (w, r, x) => Object.assign({ w, r }, x || {}), W = (i, ex) => ({ _id: 's' + i, start: Date.UTC(2026, 9, 1) + i * 864e5, ex: ex.map(([id, sets]) => ({ id, sets })) });
  const ws = [
    W(1, [['A', [S_(100, 5), S_(80, 10)]], ['B', [S_(30, 8)]], ['T', [S_(0, 0, { sec: 60 })]], ['K', [S_(0, 0, { km: 5 })]], ['R', [S_(0, 15)]], ['P', [S_(10, 6)]], ['Z', [S_(0, 10)]]]),
    W(2, [['A', [S_(100, 6)]], ['B', [S_(20, 8)]], ['T', [S_(0, 0, { sec: 75 })]], ['K', [S_(0, 0, { km: 6 })]], ['R', [S_(0, 20)]], ['P', [S_(12.5, 6)]], ['Z', [S_(0, 12)]]]),
    W(3, [['A', [S_(105, 3), S_(80, 12)]], ['B', [S_(30, 10)]], ['P', [S_(5, 8)]]]),
    W(4, [['A', [S_(105, 3), S_(105, 3)]]]),
    W(5, [['A', [S_(110, 6), S_(110, 6)]]]),
    W(6, [['A', [S_(60, 8)]], ['NEW', [S_(50, 5)]]]) ];
  const L = recordLog(ws.slice().reverse(), { bw: 80, sets: e => e.sets, mt: id => MT[id] || 'wr' });
  return L.ev.map(e => [e.wid, e.exId, e.tag, fmtRec(e.set, e.mt)]); })()"""
GROUPS = """(() => { const at = (y, m, d) => new Date(y, m - 1, d, 12).getTime(), ev = [[2026, 12, 1, 0], [2026, 11, 30, 0], [2026, 11, 18, 0], [2026, 11, 18, 1], [2026, 11, 5, 0], [2026, 10, 28, 0], [2025, 12, 10, 0]]
    .map(([y, m, d, pos], i) => ({ exId: 'e' + i, date: at(y, m, d), pos, pri: 0 }));
  return recordGroups({ ev }, '2026-12-03').map(g => [g.label, g.ev.map(e => e.exId)]); })()"""
# séances datées par rapport au lundi de cette semaine
SETUP = """(() => { Store.ids('w-').forEach(k => Store.del(k));
  const mon = weekKey(new Date()), T = (k, h) => { const d = parseKey(k); d.setHours(h, 0, 0, 0); return d.getTime(); };
  const W = (o, h, name, ex, live) => { const k = addDays(mon, o), s = live ? Date.now() - 600e3 : T(k, h); Store.set('w-' + s, { name, start: s, end: live ? undefined : s + 3600e3, live: !!live,
    ex: ex.map(([id, sets]) => ({ id, sets: sets.map(([w, r]) => ({ w, r, rir: null, wu: false, t: s })) })) }); return 'w-' + s; };
  const ids = {
    w1: W(-40, 18, 'A', [['bench_press', [[100, 5], [80, 10]]], ['squat', [[120, 5]]]]),
    w2: W(-30, 18, 'B', [['bench_press', [[100, 6]]]]),
    w3: W(-9, 18, 'C', [['bench_press', [[105, 3], [80, 12]]], ['squat', [[120, 5]]]]),
    w4: W(0, 1, 'D', [['bench_press', [[110, 6], [110, 6]]]]),
    live: W(0, 20, 'Live', [['bench_press', [[200, 5]]]], true) };
  window.__ids = ids; render(); return ids; })()"""
FAKE_FR = """(rec) => { window.FR = { me: { pseudo: 'vuthy' }, links: [], people: { u1: { user_id: 'u1', pseudo: 'Léo' }, u2: { user_id: 'u2', pseudo: 'Sarah' } }, mine: [],
  shares: { u1: rec ? [{ id: 'r1', kind: 'record', title: 'Squat barre', summary: '130 × 3', created_at: '2026-12-02T10:00:00Z', payload: { exId: 'squat', mt: 'wr', w: 130, r: 3, e1rm: 143 } },
                       { id: 'r2', kind: 'record', title: 'Développé couché barre', summary: '100 × 5', created_at: '2026-11-28T10:00:00Z', payload: { exId: 'bench_press', mt: 'wr', w: 100, r: 5, e1rm: 117 } },
                       { id: 'x1', kind: 'workout', title: 'Push A', created_at: '2026-12-02T11:00:00Z' }] : [],
            u2: rec ? [{ id: 'r3', kind: 'record', title: 'Développé couché barre', summary: '120 × 5', created_at: '2026-12-01T09:00:00Z', payload: { exId: 'bench_press', mt: 'wr', w: 120, r: 5, e1rm: 140 } }] : [] }, loaded: true };
  window.frOn = () => true; window.frFriends = () => [FR.people.u1, FR.people.u2]; window.frMeId = () => 'me'; render(); return true; }"""
# contraste WCAG (texte sur son fond réel, couches transparentes comprises)
CONTRAST = r"""(() => { const parse = s => { let m = s.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    m = s.match(/color\(srgb ([^)]+)\)/); if (m) { const p = m[1].split(/[ \/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; } return null; }; /* comme testdesign2 */
  const over = (f, b) => [0, 1, 2].map(i => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const bg = el => { const st = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c[3] > 0) { st.push(c); if (c[3] >= 1) break; } } let b = parse(getComputedStyle(document.body).backgroundColor) || [255, 255, 255, 1]; for (let i = st.length - 1; i >= 0; i--) b = over(st[i], b); return b; };
  const L = c => { const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = el => { const b = bg(el), f = over(parse(getComputedStyle(el).color), b), x = L(f), y = L(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
  const q = s => document.querySelector(s); return { pastille: ratio(q('#app .pgtag')), date: ratio(q('#app .pgdate')), legende: ratio(q('#app .pglegend')), titre: ratio(q('#app .pgrecs h2')) }; })()"""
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
      async def recs(): await pg.evaluate("S.tab = 'progress'; S.progTab = 'exos'; S.progSub = null; render()"); await pg.wait_for_timeout(250); await click("#app [data-act=pgSub][data-v=records]", 400)
      base = f"http://localhost:{PORT}/index.local.html"
      await pg.goto(base); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)

      # ===== 1) calcul des 3 types de records (sans Store) =====
      ev = await J(PURE)
      exp = [["s2", "A", "1RM", "100 × 6"], ["s2", "B", "1RM", "Aide 20 × 8"], ["s2", "T", "TEMPS", "1:15"], ["s2", "K", "DISTANCE", "6 km"], ["s2", "R", "REPS", "20 reps"], ["s2", "P", "1RM", "+12,5 × 6"], ["s2", "Z", "REPS", "0 × 12"],
             ["s3", "A", "CHARGE", "105 × 3"], ["s3", "A", "REPS", "80 × 12"], ["s3", "B", "REPS", "Aide 30 × 10"], ["s3", "P", "REPS", "+5 × 8"],
             ["s5", "A", "1RM", "110 × 6"]]
      check("records : la liste attendue (types, ordre, une ligne par série)", ev == exp, ev)
      check("1RM et REPS battus par la même série (100 × 6) : une seule ligne 1RM", [e for e in ev if e[0] == "s2" and e[1] == "A"] == [["s2", "A", "1RM", "100 × 6"]])
      check("même jour, 2 séries différentes : CHARGE (105 × 3) et REPS (80 × 12), 2 lignes (choix de Vuthy)", [e[2] for e in ev if e[0] == "s3" and e[1] == "A"] == ["CHARGE", "REPS"])
      check("REPS = plus de reps à cette charge OU PLUS LOURD (60 × 8 : déjà 12 reps à 80 kg → pas de record)", not any(e[0] == "s6" for e in ev))
      check("séries identiques (105 × 3 deux fois, égalité) : rien ; 110 × 6 deux fois : 1 seule ligne", not any(e[0] == "s4" for e in ev) and len([e for e in ev if e[0] == "s5"]) == 1)
      check("assisté : pas de CHARGE ; moins d'aide = 1RM ; plus de reps avec autant d'aide ou moins = REPS", not any(e[1] == "B" and e[2] == "CHARGE" for e in ev) and ["s3", "B", "REPS", "Aide 30 × 10"] in ev)
      check("durée → TEMPS, distance → DISTANCE, reps seules → REPS (jamais « 0 kg »)", all(x in ev for x in [["s2", "T", "TEMPS", "1:15"], ["s2", "K", "DISTANCE", "6 km"], ["s2", "R", "REPS", "20 reps"]]) and not any("0 kg" in e[3] for e in ev))
      check("1re fois sur un exercice : jamais un record", not any(e[1] == "NEW" for e in ev) and not any(e[0] == "s1" for e in ev))
      gr = await J(GROUPS)
      check("groupes : Cette semaine (depuis lundi 30/11), Novembre, Octobre, Décembre 2025 (autre année)",
        gr == [["Cette semaine", ["e0", "e1"]], ["Novembre", ["e2", "e3", "e4"]], ["Octobre", ["e5"]], ["Décembre 2025", ["e6"]]], gr)

      # ===== 2) vide =====
      await recs(); t = await txt()
      check("vide : titre Records, texte d'attente, ni NaN ni undefined", "Records" in t and "premières séances" in t and "NaN" not in t and "undefined" not in t, t[:200])
      check("vide : pas de bloc replié ni de légende", await pg.locator("#app .pgold").count() == 0 and await pg.locator("#app .pglegend").count() == 0)

      # ===== 3) avec des séances =====
      ids = await J(SETUP)
      check("données de test posées", isinstance(ids, dict) and len(ids) == 5, ids)
      wr = await J("(() => { const R = workoutRecords(); return Object.fromEntries(Object.entries(__ids).filter(([k]) => k !== 'live').map(([k, v]) => [k, R[v]])); })()")
      check("badge « N records » des séances = lignes de l'écran Records (w2 1, w3 2, w4 1)", wr == {"w1": 0, "w2": 1, "w3": 2, "w4": 1}, wr)
      check("séance en cours exclue des records", await J("workoutRecords()[__ids.live]") is None)
      await recs(); t = await txt()
      tags = await J("[...document.querySelectorAll('#app .pgrecs .pgtag')].map(x => x.textContent)")
      check("4 records, du plus récent au plus ancien : 1RM, CHARGE, REPS, 1RM", tags == ["1RM", "CHARGE", "REPS", "1RM"], tags)
      heads = await J("[...document.querySelectorAll('#app .pgrecs h2')].map(x => x.textContent)")
      expH = await J("(() => { const y = new Date().getFullYear(), lab = t => { const d = new Date(t); return MOIS_LONG[d.getMonth()] + (d.getFullYear() !== y ? ' ' + d.getFullYear() : ''); }, w = k => +k.slice(2); const l = [lab(w(__ids.w3)), lab(w(__ids.w2))]; return ['Cette semaine', ...l.filter((x, i) => l.indexOf(x) === i)]; })()")
      check("groupes : « Cette semaine » puis les mois (avec l'année si ce n'est pas cette année)", heads == expH, [heads, expH])
      vals = await J("[...document.querySelectorAll('#app .pgrecs .pgrow')].map(r => [r.querySelector('.pgname').textContent, r.querySelector('.pgval').textContent, r.querySelector('.pgdate').textContent])")
      d4 = await J("pgDay(+__ids.w4.slice(2))")
      check("ligne : exercice, « 110 × 6 » (sans kg), date courte à droite", vals and vals[0] == ["Développé couché barre", "110 × 6", d4], vals[:1])
      check("séance en cours (200 kg) absente", "200" not in t)
      check("pas d'onglets Moi | Amis sans Amis (règle 3)", await pg.locator("#app .segtabs").count() == 0)
      check("légende des pastilles", "CHARGE : le plus lourd" in t)
      check("lignes lisibles au lecteur d'écran (« record de charge »)", "record de charge" in (await J("document.querySelectorAll('#app .pgrecs .pgrow')[1].getAttribute('aria-label')") or ""))
      check("ancienne liste repliée en bas : « Ma meilleure série par exercice », fermée", await pg.locator("#app details.pgold:not([open])").count() == 1 and "Ma meilleure série par exercice" in t and "1RM ≈" not in t)
      await shot("b1-records-moi.png", True)
      await click("#app .pgold summary", 400); t = await txt()
      check("ancienne liste dépliée : meilleure série de chaque exercice (110 kg × 6, 1RM ≈ 132)", await pg.locator("#app details.pgold[open]").count() == 1 and "110 kg × 6" in t and "1RM ≈ 132" in t and "Squat" in t, t[-300:])
      await shot("b2-records-ancienne-liste.png", True)
      await click("#app .pgold summary", 400)
      check("re-tap : repliée", await pg.locator("#app details.pgold[open]").count() == 0)
      await click("#app .pgrecs .pgrow[data-v=bench_press]", 600)
      check("tap sur un record → fiche de l'exercice sur Historique", await J("[S.exTab, S.bodyEx]") == ["hist", "bench_press"] and await pg.locator(".sheet .extp[data-p=hist].on").count() == 1)
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      await pg.focus("#app .pgrecs .pgrow"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(500)
      check("clavier : Entrée sur une ligne ouvre la fiche", await J("!!S.sheet"))
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      # écran étroit : rien ne déborde, la pastille et la date restent dans la ligne
      await pg.set_viewport_size({"width": 375, "height": 812}); await recs()
      fit = await J("(() => { const rows = [...document.querySelectorAll('#app .pgrecs .pgrow')]; return [document.documentElement.scrollWidth, rows.every(r => { const R = r.getBoundingClientRect(); return [...r.children].every(c => { const b = c.getBoundingClientRect(); return b.right <= R.right + 0.5 && b.left >= R.left - 0.5; }); })]; })()")
      check("375 px : pas de débordement, pastille et date dans la ligne", fit[0] <= 375 and fit[1] is True, fit)
      await shot("b3-records-375.png")
      for mode in ["clair", "sombre"]:
        if mode == "sombre": await pg.evaluate("document.documentElement.classList.add('dark'); render()"); await pg.wait_for_timeout(1200)
        cr = await J(CONTRAST)
        check(f"contrastes ({mode}) : pastille ≥ 4,5:1, date et légende ≥ 4,5:1", cr and all(v >= 4.5 for v in cr.values()), cr)

      await shot("b4-records-sombre.png")
      await pg.evaluate("document.documentElement.classList.remove('dark'); render()"); await pg.wait_for_timeout(200)
      await pg.set_viewport_size({"width": 390, "height": 844})
      # Records récents (écran principal) : les mêmes records, un seul par exercice
      await pg.evaluate("S.progSub = null; render()"); await pg.wait_for_timeout(300)
      rr = await J("recentRecords().map(r => [r.exId, r.tag, r.isNew, fmtRec(r.set, r.mt)])")
      check("Records récents : bench 110 × 6 (1RM, NOUVEAU), un seul par exercice", rr == [["bench_press", "1RM", True, "110 × 6"]], rr)
      cnt = await J("(() => { const R = workoutRecords(), mon = weekKey(new Date()); return workouts().filter(w => !w.live && dateKey(new Date(w.start)) >= mon).reduce((t, w) => t + (R[w._id] || 0), 0); })()")
      check("records de la semaine (tuile Accueil) = groupe « Cette semaine » (1)", cnt == 1, cnt)
      # une seule séance : pas encore de record
      await pg.evaluate("[__ids.w2, __ids.w3, __ids.w4].forEach(k => Store.del(k))"); await recs(); t = await txt()
      check("une seule séance : « Pas encore de record », ancienne liste toujours là", "Pas encore de record" in t and await pg.locator("#app details.pgold").count() == 1, t[:200])
      await J(SETUP)

      # ===== 4) Amis (FAUX amis, TEST) =====
      await J(f"({FAKE_FR})(false)"); await recs()
      check("Amis actif mais aucun record partagé : pas d'onglets", await pg.locator("#app .segtabs").count() == 0)
      await J(f"({FAKE_FR})(true)"); await recs()
      seg = await J("[...document.querySelectorAll('#app .segtabs button')].map(b => [b.textContent, b.classList.contains('on')])")
      check("Amis actif + records partagés : onglets Moi | Amis, Moi d'abord (TEST)", seg == [["Moi", True], ["Amis", False]], seg)
      await click("#app [data-act=recTab][data-v=amis]", 400); t = await txt()
      fr = await J("[...document.querySelectorAll('#app .pgcard')[0].querySelectorAll('.pgfr')].map(r => r.innerText.replace(/\\s+/g, ' ').trim())")
      check("Derniers records de tes amis : 3, le plus récent d'abord, avec l'exercice et la date (TEST)", "Derniers records de tes amis" in t and len(fr) == 3 and fr[0].startswith("L Léo Squat barre") and "130 × 3" in fr[0] and fr[1].startswith("S Sarah"), fr)
      rk = await J("[...document.querySelectorAll('#app .pgrank .pgfr')].map(r => [r.querySelector('.pgname').textContent, r.querySelector('.pgval').textContent])")
      check("classement « Squat barre entre amis » au 1RM : Léo 143, Toi 140 (TEST)", "Squat barre entre amis" in t and rk == [["1. Léo", "1RM 143"], ["2. Toi", "140"]], rk)
      check("ligne grise « seulement les amis qui partagent (privé par défaut) »", "Seulement les amis qui partagent leurs records (privé par défaut)" in t)
      check("pas de bouton 👏 (rien dans le schéma Amis : proposé à Vuthy)", "👏" not in t)
      await shot("b5-records-amis-TEST.png", True)
      await pg.select_option("#app select[data-act=pgRankEx]", "bench_press"); await pg.wait_for_timeout(400); t = await txt()
      rk = await J("[...document.querySelectorAll('#app .pgrank .pgfr')].map(r => [r.querySelector('.pgname').textContent, r.querySelector('.pgval').textContent])")
      check("Change d'exercice → Développé couché : Sarah 140, Toi 132, Léo 117 (le meilleur de chacun) (TEST)", "Développé couché barre entre amis" in t and rk == [["1. Sarah", "1RM 140"], ["2. Toi", "132"], ["3. Léo", "117"]], rk)
      await click("#app [data-act=recTab][data-v=moi]", 300)
      check("retour sur Moi : la liste de mes records", await pg.locator("#app .pgrecs").count() >= 1)
      await click("#app [data-act=recTab][data-v=amis]", 300)
      await J(NOFR); await pg.wait_for_timeout(250)
      check("Amis retirés pendant l'onglet Amis : retour à Moi, plus d'onglets", await pg.locator("#app .segtabs").count() == 0 and await pg.locator("#app .pgrecs").count() >= 1)
      await click("#app [data-act=pgBack]")
      check("‹ → retour aux 3 cartes", await pg.locator("#app .pgcard").count() == 3 and await J("S.progSub") is None)

      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']}/{RES['ok'] + len(RES['bad'])} vérifications OK")
  if RES["bad"]: print("ÉCHECS :", RES["bad"])

asyncio.run(main())
