# Bloc 3, livraison B (03/12) : écran Records (Moi | Amis), maquette progres-finale écrans 3 et 4, corrigée le 03/12 au soir
# (maquette-progres-finale-v2) : chaque record = la vraie série (« 120 kg × 6 ») et son type écrit en clair sous le nom
# (charge max, reps max, volume max (série), 1 rep (vrai 1RM), moins d'aide, durée max, distance max), plus de pastille ni de légende ;
# groupés « Cette semaine » puis par mois, ancienne liste repliée en bas,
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
  return L.ev.map(e => [e.wid, e.exId, e.label, pgRecVal(e.set, e.mt)]); })()"""
# C = moins lourd mais plus de reps (reps max toutes charges confondues, choix de Vuthy du 03/12) ; D = même série que avant + reps ;
# E = lesté sans lest ; F = assisté sans aide ; G = plus de reps puis 0 kg ; V = charge puis volume ; O = 1 rep ; H = 1re durée après
# des séries poids × reps (pas un record)
PURE2 = """(() => { const MT = { C: 'wr', D: 'wr', E: 'lest', F: 'assist', G: 'wr', V: 'wr', O: 'wr', H: 'time' };
  const S_ = (w, r, x) => Object.assign({ w, r }, x || {}), W = (i, ex) => ({ _id: 's' + i, start: Date.UTC(2026, 9, 1) + i * 864e5, ex: ex.map(([id, sets]) => ({ id, sets })) });
  const ws = [
    W(1, [['C', [S_(100, 5)]], ['D', [S_(100, 5), S_(80, 10)]], ['E', [S_(0, 10), S_(10, 5)]], ['F', [S_(20, 8)]], ['G', [S_(100, 5), S_(100, 5)]], ['V', [S_(40, 10)]], ['O', [S_(150, 3)]], ['H', [S_(60, 8)]]]),
    W(2, [['C', [S_(100, 5)]], ['D', [S_(100, 6), S_(80, 12)]], ['E', [S_(0, 11)]], ['F', [S_(0, 3)]], ['G', [S_(100, 5), S_(80, 8)]], ['V', [S_(45, 9)]], ['O', [S_(160, 1)]], ['H', [S_(0, 0, { sec: 45 })]]]),
    W(3, [['C', [S_(40, 6)]], ['G', [S_(0, 12)]], ['V', [S_(45, 10)]], ['H', [S_(0, 0, { sec: 50 })]]]) ];
  const L = recordLog(ws.slice().reverse(), { bw: 80, sets: e => e.sets, mt: id => MT[id] });
  return L.ev.map(e => [e.wid, e.exId, e.label, pgRecVal(e.set, e.mt)]); })()"""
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
    w2: W(-30, 18, 'B', [['bench_press', [[100, 6], [60, 15]]]]),
    w3: W(-9, 18, 'C', [['bench_press', [[105, 3], [80, 12]]], ['squat', [[120, 5]]]]),
    w4: W(0, 1, 'D', [['bench_press', [[110, 6], [110, 6]]]]),
    live: W(0, 20, 'Live', [['bench_press', [[200, 5]]]], true) };
  window.__ids = ids; render(); return ids; })()"""
FAKE_FR = """(rec) => { window.FR = { me: { pseudo: 'vuthy' }, links: [], people: { u1: { user_id: 'u1', pseudo: 'Léo' }, u2: { user_id: 'u2', pseudo: 'Sarah' } }, mine: [],
  shares: { u1: rec ? [{ id: 'r1', kind: 'record', title: 'Squat barre', summary: '130 × 3', created_at: '2026-12-02T10:00:00Z', payload: { exId: 'squat', mt: 'wr', w: 130, r: 3, e1rm: 143, type: 'charge' } },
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
  const q = s => document.querySelector(s); return { type: ratio(q('#app .pgrecs .pgkind')), valeur: ratio(q('#app .pgrecs .pgval')), titre: ratio(q('#app .pgrecs h2')) }; })()"""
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
      async def recs(): await pg.evaluate("S.tab = 'progress'; S.progTab = 'exos'; S.progSub = null; render()"); await pg.wait_for_timeout(250); await (click("#app [data-act=pgSub][data-v=records]", 400) if await pg.locator("#app [data-act=pgSub][data-v=records]").count() else pg.evaluate("S.progSub = 'records'; render()"))  # 31/12 : sans séance, « Mes records » n'est pas montré ; la page doit quand même tenir
      base = f"http://localhost:{PORT}/index.local.html"
      await pg.goto(base); await pg.evaluate("localStorage.clear(); localStorage.setItem('muscu_lang', 'fr-FR')"); await pg.reload(); await pg.wait_for_timeout(500) # la langue choisie d'avance : sinon « Choisis ta langue » (premier lancement) couvre l'écran

      # ===== 1) calcul des types de records (sans Store) =====
      ev = await J(PURE)
      exp = [["s2", "B", "moins d'aide", "Aide 20 kg × 8"], ["s2", "T", "durée max", "1:15"], ["s2", "K", "distance max", "6 km"], ["s2", "R", "reps max", "20 reps"],
             ["s2", "P", "charge max", "+12,5 kg × 6"], ["s2", "Z", "reps max", "12 reps"],
             ["s3", "A", "charge max", "105 kg × 3"], ["s3", "A", "reps max", "80 kg × 12"], ["s3", "B", "reps max", "Aide 30 kg × 10"], ["s3", "P", "reps max", "+5 kg × 8"],
             ["s5", "A", "charge max", "110 kg × 6"]]
      check("records : la liste attendue (types écrits en clair, ordre, une ligne par série, valeur avec kg)", ev == exp, ev)
      check("100 × 6 après 100 × 5 et 80 × 10 : ni plus lourd, ni plus de reps, ni plus de volume → pas de record (plus de « 1RM »)", not any(e[0] == "s2" and e[1] == "A" for e in ev))
      check("même jour, 2 séries différentes : charge max (105 × 3) et reps max (80 × 12, aussi volume max : une seule ligne)", [e[2] for e in ev if e[0] == "s3" and e[1] == "A"] == ["charge max", "reps max"])
      check("reps max = le plus de reps en une série, toutes charges confondues (lesté +5 × 8 après +12,5 × 6)", ["s3", "P", "reps max", "+5 kg × 8"] in ev)
      check("60 × 8 (moins de tout) : rien", not any(e[0] == "s6" for e in ev))
      check("séries identiques (105 × 3 deux fois, égalité) : rien ; 110 × 6 deux fois : 1 seule ligne", not any(e[0] == "s4" for e in ev) and len([e for e in ev if e[0] == "s5"]) == 1)
      check("assisté : pas de charge max ; moins d'aide = « moins d'aide » ; plus de reps = reps max", not any(e[1] == "B" and e[2] == "charge max" for e in ev) and ["s2", "B", "moins d'aide", "Aide 20 kg × 8"] in ev and ["s3", "B", "reps max", "Aide 30 kg × 10"] in ev)
      check("durée → durée max, distance → distance max, reps seules → reps max ; exercice à 0 kg : « 12 reps » (jamais « 0 kg »)", all(x in ev for x in [["s2", "T", "durée max", "1:15"], ["s2", "K", "distance max", "6 km"], ["s2", "R", "reps max", "20 reps"], ["s2", "Z", "reps max", "12 reps"]]) and not any(e[3].startswith("0 kg") for e in ev))
      check("1re fois sur un exercice : jamais un record", not any(e[1] == "NEW" for e in ev) and not any(e[0] == "s1" for e in ev))
      check("plus de type « 1RM » dans la liste", not any("1RM" in e[2] for e in ev))
      ev2 = await J(PURE2)
      exp2 = [["s2", "D", "reps max", "80 kg × 12"], ["s2", "E", "reps max", "11 reps"], ["s2", "F", "sans aide", "3 reps"], ["s2", "G", "reps max", "80 kg × 8"],
              ["s2", "V", "charge max", "45 kg × 9"], ["s2", "O", "1 rep (vrai 1RM)", "160 kg × 1"],
              ["s3", "C", "reps max", "40 kg × 6"], ["s3", "G", "reps max", "12 reps"], ["s3", "V", "volume max (série)", "45 kg × 10"], ["s3", "H", "durée max", "50 s"]]
      check("cas en plus : la liste attendue", ev2 == exp2, ev2)
      check("volume max (série) : 45 × 10 après 45 × 9 (même charge, mêmes reps max qu'avant, plus de volume)", ["s3", "V", "volume max (série)", "45 kg × 10"] in ev2)
      check("charge max en 1 rep → « 1 rep (vrai 1RM) »", ["s2", "O", "1 rep (vrai 1RM)", "160 kg × 1"] in ev2)
      check("assisté sans aide après de l'aide → « sans aide », « 3 reps »", ["s2", "F", "sans aide", "3 reps"] in ev2)
      check("1re durée après d'anciennes séries poids × reps : pas un record ; la suivante oui", not any(e[1] == "H" and e[0] == "s2" for e in ev2) and ["s3", "H", "durée max", "50 s"] in ev2)
      gr = await J(GROUPS)
      check("groupes : Cette semaine (depuis lundi 30/11), Novembre, Octobre, Décembre 2025 (autre année)",
        gr == [["Cette semaine", ["e0", "e1"]], ["Novembre", ["e2", "e3", "e4"]], ["Octobre", ["e5"]], ["Décembre 2025", ["e6"]]], gr)

      # ===== 2) vide =====
      await recs(); t = await txt()
      check("vide : titre Records, texte d'attente, ni NaN ni undefined", "Records" in t and "premières séances" in t and "NaN" not in t and "undefined" not in t, t[:200])
      check("vide : pas de bloc replié", await pg.locator("#app .pgold").count() == 0)

      # ===== 3) avec des séances =====
      ids = await J(SETUP)
      check("données de test posées", isinstance(ids, dict) and len(ids) == 5, ids)
      wr = await J("(() => { const R = workoutRecords(); return Object.fromEntries(Object.entries(__ids).filter(([k]) => k !== 'live').map(([k, v]) => [k, R[v]])); })()")
      check("badge « N records » des séances = lignes de l'écran Records (w2 1, w3 2, w4 1)", wr == {"w1": 0, "w2": 1, "w3": 2, "w4": 1}, wr)
      check("séance en cours exclue des records", await J("workoutRecords()[__ids.live]") is None)
      await recs(); t = await txt()
      ROWS = "[...document.querySelectorAll('#app .pgrecs .pgrow')].map(r => [r.querySelector('.pgn').textContent, r.querySelector('.pgval').textContent, r.querySelector('.pgkind').textContent])"
      vals = await J(ROWS)
      kinds = [v[2].split(" · ")[0] for v in vals] if isinstance(vals, list) else vals
      check("4 records, du plus récent au plus ancien : charge max, charge max, volume max (série), reps max", kinds == ["charge max", "charge max", "volume max (série)", "reps max"], vals)
      heads = await J("[...document.querySelectorAll('#app .pgrecs h2')].map(x => x.textContent)")
      expH = await J("(() => { const y = new Date().getFullYear(), lab = t => { const d = new Date(t); return MOIS_LONG[d.getMonth()] + (d.getFullYear() !== y ? ' ' + d.getFullYear() : ''); }, w = k => +k.slice(2); const l = [lab(w(__ids.w3)), lab(w(__ids.w2))]; return ['Cette semaine', ...l.filter((x, i) => l.indexOf(x) === i)]; })()")
      check("groupes : « Cette semaine » puis les mois (avec l'année si ce n'est pas cette année)", heads == expH, [heads, expH])
      d3, d2 = await J("pgDay(+__ids.w3.slice(2))"), await J("pgDay(+__ids.w2.slice(2))")
      check("Cette semaine : nom, « 110 kg × 6 » (avec kg), type sans date", vals and vals[0] == ["Développé couché (barre)", "110 kg × 6", "charge max"], vals[:1])
      check("mois : type et date sous le nom (« charge max · 23 nov. »), la vraie série à droite",
        vals[1:] == [["Développé couché (barre)", "105 kg × 3", f"charge max · {d3}"], ["Développé couché (barre)", "80 kg × 12", f"volume max (série) · {d3}"], ["Développé couché (barre)", "60 kg × 15", f"reps max · {d2}"]], vals[1:])
      check("séance en cours (200 kg) absente", "200" not in t)
      check("pas d'onglets Moi | Amis sans Amis (règle 3)", await pg.locator("#app .segtabs").count() == 0)
      check("plus de pastille 1RM / CHARGE / REPS, plus de légende", await pg.locator("#app .pgtag, #app .pglegend, #app .pgnew").count() == 0 and "1RM :" not in t and "CHARGE" not in t, t[:300])
      check("lignes lisibles au lecteur d'écran (« 105 kg × 3, charge max, date »)", (await J("document.querySelectorAll('#app .pgrecs .pgrow')[1].getAttribute('aria-label')") or "") == f"Développé couché (barre) : 105 kg × 3, charge max, {d3}")
      check("ancienne liste repliée en bas : « Ma meilleure série par exercice », fermée", await pg.locator("#app details.pgold:not([open])").count() == 1 and "Ma meilleure série par exercice" in t and "1RM estimé ≈" not in t)
      await shot("b1-records-moi.png", True)
      await click("#app .pgold summary", 400); t = await txt()
      check("ancienne liste dépliée : meilleure série de chaque exercice (110 kg × 6, « 1RM estimé ≈ 132 »)", await pg.locator("#app details.pgold[open]").count() == 1 and "110 kg × 6" in t and "1RM estimé ≈ 132" in t and "Squat" in t, t[-300:])
      await shot("b2-records-ancienne-liste.png", True)
      await click("#app .pgold summary", 400)
      check("re-tap : repliée", await pg.locator("#app details.pgold[open]").count() == 0)
      await click("#app .pgrecs .pgrow[data-v=bench_press]", 600)
      check("tap sur un record → la page de l'exercice (lot B, 31/12)", await J("S.progSub") == "ex" and "Développé couché" in await txt(), await J("S.progSub"))
      await click("[data-act=ppExBack]", 400); check("‹ de l'exercice revient à la liste des records", await J("S.progSub") == "records", await J("S.progSub"))
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      await pg.focus("#app .pgrecs .pgrow"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(500)
      check("clavier : Entrée sur une ligne ouvre la page de l'exercice", await J("S.progSub") == "ex")
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      # écran étroit : rien ne déborde, le type et la valeur restent dans la ligne
      await pg.set_viewport_size({"width": 375, "height": 812}); await recs()
      fit = await J("(() => { const rows = [...document.querySelectorAll('#app .pgrecs .pgrow')]; return [document.documentElement.scrollWidth, rows.every(r => { const R = r.getBoundingClientRect(); return [...r.querySelectorAll('.pgn, .pgkind, .pgval')].every(c => { const b = c.getBoundingClientRect(); return b.right <= R.right + 0.5 && b.left >= R.left - 0.5; }); })]; })()")
      check("375 px : pas de débordement, type et valeur dans la ligne", fit[0] <= 375 and fit[1] is True, fit)
      await shot("b3-records-375.png")
      await J("(() => { const mon = weekKey(new Date()); [[-20, 120], [-19, 122.5]].forEach(([o, w], i) => { const d = parseKey(addDays(mon, o)); d.setHours(18, 0, 0, 0); const s = d.getTime();"
              " Store.set('w-' + s, { name: 'Dos', start: s, end: s + 3600e3, ex: ['row_neutral_close', 'row_pron_wide'].map(id => ({ id, sets: [{ w, r: 6, rir: null, wu: false, t: s }] })) }); window['__row' + i] = 'w-' + s; }); render(); return 1; })()")
      await recs()
      vis = await J("['neutre', 'pronation'].map(w => { const el = [...document.querySelectorAll('#app .pgrecs .pgn')].find(e => e.textContent.includes(w)); if (!el) return 'absent'; const tn = el.firstChild, i = tn.textContent.indexOf(w), r = document.createRange(); r.setStart(tn, i); r.setEnd(tn, i + w.length); const a = r.getBoundingClientRect(), b = el.getBoundingClientRect(); return a.right <= b.right + 1 && a.bottom <= b.bottom + 1; })")
      check("375 px : « Tirage horizontal – prise neutre… » et « – pronation… » se distinguent (nom sur 2 lignes)", vis == [True, True], vis)
      fit = await J("[document.documentElement.scrollWidth, Math.max(...[...document.querySelectorAll('#app .pgrecs .pgrow')].map(r => r.getBoundingClientRect().height))]")
      check("375 px : toujours rien qui déborde, lignes de 3 lignes au plus (nom sur 2 + type)", fit[0] <= 375 and fit[1] < 90, fit)
      await pg.evaluate("Store.del(__row0); Store.del(__row1); render()")
      for mode in ["clair", "sombre"]:
        if mode == "sombre": await pg.evaluate("document.documentElement.classList.add('dark'); render()"); await pg.wait_for_timeout(1200)
        cr = await J(CONTRAST)
        check(f"contrastes ({mode}) : type gris, valeur et titre ≥ 4,5:1", cr and all(v >= 4.5 for v in cr.values()), cr)

      await shot("b4-records-sombre.png")
      await pg.evaluate("document.documentElement.classList.remove('dark'); render()"); await pg.wait_for_timeout(200)
      await pg.set_viewport_size({"width": 390, "height": 844})
      # Records récents (écran principal) : les mêmes records, un seul par exercice
      await pg.evaluate("S.progSub = null; render()"); await pg.wait_for_timeout(300)
      rr = await J("recentRecords().map(r => [r.exId, r.label, r.isNew, pgRecVal(r.set, r.mt)])")
      check("Records récents : bench 110 kg × 6 (charge max, nouveau), un seul par exercice", rr == [["bench_press", "charge max", True, "110 kg × 6"]], rr)
      ct = await J("document.querySelector('#app .pprec').innerText")
      check("« Mes records » (lot B, 31/12) : le bouton nomme l'exercice du record récent ; type et valeur sont dans la liste", "Mes records" in ct and "Développé couché (barre)" in ct, ct)
      cnt = await J("(() => { const R = workoutRecords(), mon = weekKey(new Date()); return workouts().filter(w => !w.live && dateKey(new Date(w.start)) >= mon).reduce((t, w) => t + (R[w._id] || 0), 0); })()")
      check("records de la semaine (tuile Accueil) = groupe « Cette semaine » (1)", cnt == 1, cnt)
      # une seule séance : pas encore de record
      await pg.evaluate("[__ids.w2, __ids.w3, __ids.w4].forEach(k => Store.del(k))"); await recs(); t = await txt()
      check("une seule séance : « Pas encore de record », ancienne liste toujours là", "Pas encore de record" in t and await pg.locator("#app details.pgold").count() == 1, t[:200])
      await J(SETUP)
      await J("(() => { const ids = Object.values(__ids); Store.ids('w-').forEach(k => Store.del(k)); const doc = Store.get('program', {}); doc.customEx = Object.assign({}, doc.customEx, { c_gaintest: { id: 'c_gaintest', name: 'Gainage TEST', mt: 'time', cat: 'Abdos', prim: [], sec: [], focus: [] } }); Store.set('program', doc);"
              " [[-30, 45], [-20, 60]].forEach(([o, sec]) => { const d = parseKey(addDays(weekKey(new Date()), o)); d.setHours(18, 0, 0, 0); const s = d.getTime(); Store.set('w-' + s, { name: 'Abdos', start: s, end: s + 1800e3, ex: [{ id: 'c_gaintest', sets: [{ w: 0, r: 0, sec, rir: null, wu: false, t: s }] }] }); }); return 1; })()")
      await recs(); vals = await J(ROWS)
      check("gainage : « durée max », « 1:00 »", isinstance(vals, list) and len(vals) == 1 and vals[0][1] == "1:00" and vals[0][2].startswith("durée max"), vals)
      await J(SETUP)

      # ===== 4) Amis (FAUX amis, TEST) =====
      await J(f"({FAKE_FR})(false)"); await recs()
      check("Amis actif mais aucun record partagé : pas d'onglets", await pg.locator("#app .segtabs").count() == 0)
      await J(f"({FAKE_FR})(true)"); await recs()
      seg = await J("[...document.querySelectorAll('#app .segtabs button')].map(b => [b.textContent, b.classList.contains('on')])")
      check("Amis actif + records partagés : onglets Moi | Amis, Moi d'abord (TEST)", seg == [["Moi", True], ["Amis", False]], seg)
      await click("#app [data-act=recTab][data-v=amis]", 400); t = await txt()
      FRROWS = "[...document.querySelectorAll('#app .pgcard')[0].querySelectorAll('.pgfr')].map(r => [r.querySelector('.pgav').textContent, r.querySelector('.pgn').textContent, r.querySelector('.pgkind').textContent, r.querySelector('.pgval').textContent])"
      fr = await J(FRROWS)
      check("Derniers records de tes amis : 3, le plus récent d'abord ; prénom, « exercice · quand » dessous, la série avec kg (TEST)",
        "Derniers records de tes amis" in t and isinstance(fr, list) and len(fr) == 3 and fr[0][:2] == ["L", "Léo"] and fr[0][2].startswith("Squat barre · ") and fr[0][3] == "130 kg × 3" and fr[1][1] == "Sarah" and fr[1][3] == "120 kg × 5", fr)
      RK = "[...document.querySelectorAll('#app .pgrank .pgfr')].map(r => [r.querySelector('.pgname').textContent, r.querySelector('.pgval').textContent])"
      rk = await J(RK)
      by = await J("[...document.querySelectorAll('#app .pgrank [data-act=pgRankBy]')].map(b => [b.textContent, b.classList.contains('on')])")
      check("classement : bascule « Charge max | 1RM estimé », Charge max d'abord (TEST)", by == [["Charge max", True], ["1RM estimé", False]], by)
      check("classement « Squat barre entre amis » à la charge max : Léo 130 kg × 3, Toi 120 kg × 5 (TEST)", "Squat (barre) entre amis" in t and rk == [["1. Léo", "130 kg × 3"], ["2. Toi", "120 kg × 5"]], rk)
      check("« seulement les amis qui partagent (privé par défaut) » dans la carte du classement", "seulement les amis qui partagent (privé par défaut)" in (await txt("#app .pgrank")).lower())
      check("pas de bouton 👏 (rien dans le schéma Amis : proposé à Vuthy, Décision 11)", "👏" not in t)
      await shot("b5-records-amis-TEST.png", True)
      await click("#app .pgrank [data-act=pgRankBy][data-v=e1rm]", 400)
      rk = await J(RK)
      check("1RM estimé : Léo ≈ 143 kg, Toi ≈ 140 kg (TEST)", rk == [["1. Léo", "≈ 143 kg"], ["2. Toi", "≈ 140 kg"]], rk)
      await pg.select_option("#app select[data-act=pgRankEx]", "bench_press"); await pg.wait_for_timeout(400); t = await txt()
      rk = await J(RK)
      check("Change d'exercice → Développé couché, 1RM estimé gardé : Sarah ≈ 140, Toi ≈ 132, Léo ≈ 117 (TEST)", "Développé couché (barre) entre amis" in t and rk == [["1. Sarah", "≈ 140 kg"], ["2. Toi", "≈ 132 kg"], ["3. Léo", "≈ 117 kg"]], rk)
      await click("#app .pgrank [data-act=pgRankBy][data-v=charge]", 400)
      rk = await J(RK)
      check("Charge max : Sarah 120 kg × 5, Toi 110 kg × 6, Léo 100 kg × 5 (la plus lourde de chacun) (TEST)", rk == [["1. Sarah", "120 kg × 5"], ["2. Toi", "110 kg × 6"], ["3. Léo", "100 kg × 5"]], rk)
      await J("(() => { FR.people.u3 = { user_id: 'u3', pseudo: '😀Sam' }; FR.shares.u3 = ["
              " { id: 'r4', kind: 'record', title: 'Hip thrust perso', summary: 'Hip thrust machine perso de Sam : 100 kg × 8 reps, avec pause en haut, tempo lent, 1RM estimé ≈ 127 kg, meilleure série depuis le début de l’année', created_at: '2026-12-03T08:00:00Z', payload: { exId: 'c_lq8a2x9', mt: 'wr', w: 100, r: 8, e1rm: 127 } },"
              " { id: 'r5', kind: 'record', title: 'Gainage perso', summary: '1:30', created_at: '2026-12-02T12:00:00Z', payload: { exId: 'c_time1', mt: 'time', e1rm: 90 } }];"
              " window.frFriends = () => [FR.people.u1, FR.people.u2, FR.people.u3]; S.pgRankEx = null; render(); return 1; })()")
      await pg.wait_for_timeout(300); t = await txt()
      check("ami : exercice inconnu chez moi → son nom (« Hip thrust perso entre amis »), jamais le code c_…", "Hip thrust perso entre amis" in t and "c_lq8a2x9" not in t and "c_time1" not in t, t[:400])
      opts = await J("[...document.querySelectorAll('#app select[data-act=pgRankEx] option')].map(o => o.textContent)")
      check("ami : exercice au temps (Gainage perso) pas dans « Change d'exercice »", "Gainage perso" not in opts and "Hip thrust perso" in opts, opts)
      fr = await J(FRROWS)
      check("ami : la série vient du partage (« 100 kg × 8 »), sinon son résumé (« 1:30 »)", isinstance(fr, list) and fr[0][3] == "100 kg × 8" and any(x[3] == "1:30" for x in fr), fr)
      av = await J("document.querySelector('#app .pgfr .pgav').textContent")
      check("ami : pseudo qui commence par un emoji → l'emoji entier dans la pastille ronde", av == "😀", av)
      await pg.set_viewport_size({"width": 375, "height": 812}); await pg.wait_for_timeout(300)
      wide = await J("[document.documentElement.scrollWidth, Math.round(document.querySelector('#app .pgfr .pgtwo').getBoundingClientRect().width)]")
      check("ami : résumé très long en 375 px → rien ne déborde, le prénom reste visible", wide[0] <= 375 and wide[1] >= 60, wide)
      await pg.set_viewport_size({"width": 390, "height": 844})
      await J("(() => { delete FR.people.u3; delete FR.shares.u3; window.frFriends = () => [FR.people.u1, FR.people.u2]; render(); return 1; })()")
      await click("#app [data-act=recTab][data-v=moi]", 300)
      check("retour sur Moi : la liste de mes records", await pg.locator("#app .pgrecs").count() >= 1)
      await click("#app [data-act=recTab][data-v=amis]", 300)
      await J(NOFR); await pg.wait_for_timeout(250)
      check("Amis retirés pendant l'onglet Amis : retour à Moi, plus d'onglets", await pg.locator("#app .segtabs").count() == 0 and await pg.locator("#app .pgrecs").count() >= 1)
      await click("#app [data-act=pgBack]")
      check("‹ → retour à Mes progrès › Force", await pg.locator("#app .pptabs").count() == 1 and await pg.locator("#app .pprec").count() == 1 and await J("S.progSub") is None)

      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']}/{RES['ok'] + len(RES['bad'])} vérifications OK")
  if RES["bad"]: print("ÉCHECS :", RES["bad"])
  raise SystemExit(1 if RES["bad"] or not RES["ok"] else 0)

asyncio.run(main())
