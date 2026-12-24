# Une fausse sauvegarde ne peut rien exécuter dans l'app (24/12/2026), et une vraie, même ancienne, se restaure à l'identique.
#  1) le vrai parcours : un fichier piégé remis avec « Restaurer », puis les écrans : aucun code ne doit partir ;
#  2) une sauvegarde d'avant (textes avec < > " ' &, nombres écrits en texte) revient mot pour mot et s'affiche telle quelle ;
#  3) balayage : CHAQUE valeur (et chaque nom de clé) d'un compte complet est remplacée par du HTML, puis tous les écrans et tous les boutons
#     sont ouverts : rien ne doit devenir une balise. Un nouvel écran qui oublie esc() ou num() fait échouer ce test.
# Lancer : cd dev && python3 build.py --local && PORT=8871 python3 testrestaure.py     (sans le balayage : RAPIDE=1 ; autre page : PAGE=<fichier>)
import asyncio, json, os, socket, subprocess, sys, tempfile, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8871")); CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; ROOT = os.environ.get("ROOT", D); PAGE = os.environ.get("PAGE", "index.local.html")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:6000]})" if info != "" and not cond else ""), flush=True)
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
IMG = "\"><img src=x onerror=\"window.__pw=(window.__pw||0)+1;(window.__ou=window.__ou||[]).push(S.tab+(S.sheet?'+feuille':'')+' '+this.parentNode.outerHTML.slice(0,160))\">"

# un compte complet mais court : l'exemple (demo_seed.js), plus tout ce qu'il n'a pas
SEED = r"""() => { demoSeed(); const t = todayKey(), now = Date.now(), H = 36e5, w = Store.ids('w-').sort(), d = Store.ids('d-').sort();
  w.slice(0, -5).forEach(k => delete Store.docs[k]); d.slice(0, -9).forEach(k => delete Store.docs[k]);
  const put = (k, v) => { Store.docs[k] = v; }, food = { kcal: 100, p: 10, c: 10, f: 2, fib: 1, sugar: 1, satfat: 1, salt: .1 };
  put('profile', Object.assign({}, Store.docs.profile, { pv: 2, avoid: ['porc'], allergies: ['lait'], diet: 'tout', budget: { v: 60, per: 'sem' }, shops: ['Magasin'], supp: { on: true, list: [{ id: 'su1', kind: 'creat', name: 'Créatine', dose: '5 g', remind: true, g: 5, per100: food }, { id: 'su2', kind: 'whey', name: 'Whey', dose: '30 g', g: 30, per100: food }] }, bars: { bar: 20 }, plateMin: 1.25, notif: { rest: true }, snd: { vol: 1 }, remind: { on: true, h: '18:00', days: [1, 2] }, pro: true, mode: 'complet', uW: 'kg', stepGoal: 9000 }));
  put('program', { templates: Object.assign({}, clone(program()), { 'Ma séance': { warmup: false, ex: ['bench_press', 'c_test', 'pull_up'], ss: [['bench_press', 'c_test']], sets: { bench_press: 3 }, reps: { bench_press: [6, 8] }, rest: { bench_press: 90 }, plan: { bench_press: [{ t: 'n', r: [6, 8] }, { t: 'd', r: [10, 12] }] }, note: 'note' } }), ranges: { bench_press: [6, 8] }, rest: { bench_press: 120 }, banned: ['deadlift'], only: true, active: 'mine', skips: [{ prog: 'mine', name: 'Bras', at: now }],
    progs: { mine: { name: 'Mon programme', src: 'perso', days: 3, sessions: { A: { warmup: true, ex: ['bench_press', 'squat'], sets: { bench_press: 3 }, reps: { bench_press: [6, 8] }, rest: { bench_press: 90 }, plan: { bench_press: [{ t: 'n', r: [6, 8] }] } }, B: { warmup: false, ex: ['pull_up'] } }, adv: { rir: true, deload: true, every: 5, wave: 'prog', w: [1, 2] }, added: now, used: now, days: { 1: 'Bras' } }, p2: { name: 'Deuxième', src: 'gen', sessions: { A: { warmup: false, ex: ['squat'] } }, adv: {}, added: now, removed: false, ver: 1 } },
    customEx: { c_test: { id: 'c_test', name: 'Mon exercice', cat: 'Pecs', prim: ['chest_mid'], sec: ['tri_long'], focus: ['chest_mid'], eq: 'machine', mt: 'wr', note: 'réglage 4', like: 'bench_press', created: now }, v_x: { id: 'v_x', name: 'Variante', cat: 'Pecs', prim: ['chest_mid'], sec: [], focus: [], parent: 'bench_press', img: 'x.jpg', desc: 'texte' } } });
  const L = Store.docs[w[w.length - 1]]; L.ex.push({ id: 'c_test', note: 'note exo', sets: [{ w: 20, r: 10, rir: 1, t: L.start + 1e5 }, { w: 20, r: 11, k: 'rp', rp: [6, 3, 2], t: L.start + 2e5 }] }, { id: 'pull_up', sets: [{ w: 5, r: 6, t: L.start + 3e5 }] }, { id: 'f_90_90_Hamstring', sets: [{ w: 0, r: 0, sec: 45, t: L.start + 4e5 }] }); L.pauses = [{ a: L.start + 1e5, b: L.start + 2e5 }]; L.cut = 1; L.lieu = 'salle'; L.fb = { mood: 4 }; L.records = 1; L.imp = 'lot1';
  put('w-' + (now - 20 * 6e4), { live: true, name: 'Ma séance', start: now - 20 * 6e4, lieu: 'salle', last: now, warm: { a: true }, notes: 'note live', ex: [{ id: 'bench_press', note: 'n', ss: 'x', sets: [{ w: 60, r: 8, rir: 2, t: now - 6e5 }], pend: [{ w: 60, r: 8 }] }, { id: 'c_test', ss: 'x', sets: [], pend: [] }, { id: 'pull_up', sets: [] }] });
  const D = Store.docs['d-' + t]; Object.assign(D, { steps: 5400, sleep: 7.5, mood: 4, stress: 2, notes: 'note du jour', water: 500, health: { active: 320, restingHR: 58, at: now }, acts: [{ type: 'Foot', min: 60, kcal: 400 }], su: { su1: 1 } });
  D.entries.push({ id: 'e1', t: now, meal: 'Dîner', name: 'Plat', brand: 'Marque', g: 250, per100: food, n: food, micro100: { iron: 1 }, micro: { iron: 1 }, src: 'plan', unit: 50 }, { id: 'e2', t: now, meal: 'Déjeuner', name: 'Estimation', g: 100, n: food, per100: food, src: 'estim' }, { id: 'e3', t: now, meal: 'Déjeuner', name: 'Rapide', g: 100, n: food, per100: food, src: 'rapide' }, { id: 'e4', t: now, meal: 'Dîner', name: "Huile d'olive", g: 10, n: food, per100: food, src: 'huile' });
  put('favs', { items: [{ id: 'fa1', name: 'Favori', entries: [{ name: 'Riz', brand: 'b', g: 100, per100: food, unit: 50 }] }] }); put('foods', { items: { 'mon aliment': { name: 'Mon aliment', brand: 'Marque', barcode: '123', per100: food, unit: 30, last: 80, src: 'moi', cat: 'x', allergens: ['en:milk'] } } });
  put('notes', { items: [{ id: 'n1', t: now, text: '🍽️ Plat idée | desc\nIngrédients : riz' }] }); put('bilans', { items: [{ id: 'b1', date: t, t: now, weight: 80, scale: { fat: 15, muscle: 40, water: 55, visc: 5 }, meas: { waist: 80, arm: 38 }, photos: {}, note: 'ok' }, { id: 'b0', date: addDays(t, -30), t: now - 30 * 864e5, weight: 81, scale: { fat: 16 }, meas: { waist: 82 }, note: '' }] });
  put('pains', { ok: now, list: [{ id: 'pa1', zone: 'epaule', side: 'g', level: 2, since: t, t: now, note: 'mal', ex: ['bench_press'] }] }); put('shoplist', { items: [{ id: 's1', name: 'Riz', qty: 500, unit: 'g', aisle: 'Épicerie', done: false, src: 'main' }, { id: 's2', name: 'Lait', qty: 2, unit: 'pc', aisle: 'Frais', done: true, src: 'plan' }], log: [{ id: 's2', t: now, cost: 3.5 }] });
  put('adjust', { week: weekKey(), kcal: 2500, tdee: 2700, prev: 2400, slope: -.2, hist: [['2026-W50', 2400]] }); put('deload', { until: addDays(t, 3), last: t, hist: [t], snooze: null }); put('salle', { vu: now, lieu: 'salle', avant: 'salle', m: { p_1: { nom: 'Ma machine', onglet: 'machines', ex: ['bench_press', 'c_test'], t: now, img: '' } }, c: { salle: { p_1: [1, now], barre: [0, now] }, maison: { p_1: [1, now] } }, e: { id: 'basic', ty: 'std', t: now } });
  put('imports', { lots: [{ id: 'lot1', at: now, n: 1, src: 'Appli', ids: [w[w.length - 1]], cx: ['c_test'] }], map: { 'mon exercice': 'c_test' }, asks: ['Appli'] }); put('settings', { model: 'm1', pollModel: 'x', snd: 1 }); put('stepLvlNo', { t: now, n: 1 });
  put('mealplan', Object.assign({}, Store.docs.mealplan, { days: [{ day: 'Lundi', meals: [{ meal: 'Dîner', name: 'Repas prévu', kcal: 500, p: 30, c: 40, f: 10, prep_min: 20, steps: ['Étape'], recipe: 'texte', ingredients: [{ name: 'riz', g: 100, qty: 1 }] }] }], shopping: [{ name: 'riz', qty: 100, unit: 'g', aisle: 'x' }] }));
  // séances avec minuteur (dans le programme et dans l'historique) et cartes gagnées
  const tm = { sport: 'hiit', work: 40, rest: 20, laps: 6, prep: 10 }; Store.docs.program.progs.mine.sessions['Mon HIIT'] = { warmup: false, ex: ['bench_press', 'c_test'], tm }; Store.docs.program.templates['Mon circuit'] = { warmup: false, ex: ['c_test'], tm: Object.assign({}, tm, { sport: 'circuit' }) };
  put('w-' + (now - 26 * H), { live: false, name: 'Mon HIIT', start: now - 26 * H, end: now - 25.8 * H, cut: 0, ex: [], notes: 'note hiit', prog: 'mine', lieu: 'salle', tm: { sport: 'hiit', work: 40, rest: 20, laps: 6, sec: 360, kcal: 50, ex: [{ id: 'bench_press', n: 3 }, { id: 'c_test', n: 3 }] } });
  put('minuteur', { voice: true }); Store.docs.profile.card = { sq: false, tr: false, bw: false, hide: false, show: true, who: 'Alex', m: '' }; Store.ids('w-').filter(k => !Store.docs[k].live && !Store.docs[k].tm).slice(-3).forEach((k, i) => { const c = ckWin(k); if (c && !i) ckOpen(k); });
}"""
FUZZ = r"""(() => {
  const HTM = p => '7"\'></textarea></title></style></option></select><i class=pwned data-p="' + p + '">'; const F = window.FZ = { found: {}, seqs: [], paths: [], errs: {} };
  const NO = /^(login|logout|signup|syncNow|cfgSave|exportData|donSave|donCsvGo|donPick|spLogin|spLogout|scanHub|scanLive|aiPhoto|gymFull|setAppMode|setTheme|inv3d|czShare|recupPick|animPlay|sndTest|ntWebAsk|ntSettings|voxYes|accYes)$/;
  const S0 = {}; F.reset = () => { Object.keys(S).forEach(k => delete S[k]); Object.assign(S, JSON.parse(F.s0)); };
  const TABS = [['home'], ['home', { homeSub: 'stats' }], ['today'], ['fridge'], ['workout'], ['workout', { wPrev: true }], ['progress', { progSub: 'semaine' }], ['progress', { progSub: 'records' }], ['progress', { progSub: 'exercices' }], ['progress', { progSub: 'seances' }], ['progress', { progSub: 'corps' }], ['progress', { progSub: 'nutrition' }], ['progress', { progCal: true, progSub: 'seances' }], ['coach'], ['profile'], ['explore'], ['amis'], ['progs'], ['rmuscu'], ['douleurs'], ['masalle'], ['profilnut'], ['sons'], ['notifs'], ['rappel'], ['unites'], ['recup']];
  F.show = i => { S.tab = TABS[i][0]; Object.assign(S, TABS[i][1] || {}); render(); };
  F.look = where => document.querySelectorAll('.pwned').forEach(e => { const k = e.dataset.p; (F.found[k] = F.found[k] || new Set()).add(where); });
  F.act = (name, n) => { const e = document.querySelectorAll('[data-act="' + name + '"]')[n]; if (!e || !ACT[name]) return false; const r = ACT[name](e, { target: e, preventDefault() {}, stopPropagation() {} }); if (r && r.catch) r.catch(() => {}); return true; };
  F.clean = () => { document.querySelectorAll('.toast,#restBar,.mftoast').forEach(e => e.remove()); try { restStop(); } catch (e) {} };
  F.play = (q, docs, tag) => { Store.docs = clone(docs); F.reset(); F.clean(); document.querySelector('#sheet').innerHTML = ''; let ok = true; const where = TABS[q[0]][0] + (TABS[q[0]][1] ? JSON.stringify(Object.values(TABS[q[0]][1])) : '') + q.slice(1).map(a => ' > ' + a[0]).join('');
    try { F.show(q[0]); F.look(where); for (const a of q.slice(1)) { if (!F.act(a[0], a[1])) break; F.look(where); if (S.tab !== undefined) { render(); F.look(where); } } } catch (e) { ok = false; F.look(where); if (tag) F.errs[tag + ' ' + where] = String(e).slice(0, 120); } return ok; };
  // parcours : chaque écran, puis chaque bouton différent, puis chaque bouton nouveau de ce qui s'est ouvert
  F.discover = docs => { F.s0 = JSON.stringify(Object.assign({}, S, { sheet: null, tab: 'home' })); const seen = new Set(), per = {}, acts = () => { const c = {}, o = []; document.querySelectorAll('[data-act]').forEach(e => { const a = e.dataset.act, n = c[a] = (c[a] ?? -1) + 1; if (!NO.test(a) && n < 40) o.push([a, n, a === 'tab' ? 'tab' + e.dataset.v : /^[a-z]{1,10}$/i.test(e.dataset.v || '') ? a + '|' + e.dataset.v : a]); }); return o; };
    F.base = new Set(); const add = q => { F.seqs.push(q); if (!F.play(q, docs, 'sain')) { F.base.add(JSON.stringify(q)); return []; } return acts(); };
    let lvl = TABS.map((_, i) => [i]); for (let dep = 0; dep < 4 && lvl.length; dep++) { const nx = []; for (const q of lvl) for (const [a, n, k] of add(q)) { if (seen.has(k) || k.startsWith('tab') || (per[a] = per[a] || 0) >= 5) continue; per[a]++; seen.add(k); /* 5 choix au plus par bouton */ nx.push(q.concat([[a, n]])); } lvl = nx; }
    F.acts = [...seen]; return [F.seqs.length, F.acts.length]; };
  // chemins : une valeur = « w-*.ex[].sets[].w » ; une clé = « program.ranges{} »
  const cls = k => k.replace(/^(w|d)-.*/, '$1-*'), skipKey = /^(w-\*|d-\*)$/;
  F.walk = docs => { const P = new Set(), go = (v, p) => { if (Array.isArray(v)) { v.forEach(x => go(x, p + '[]')); } else if (v && typeof v === 'object') { Object.keys(v).forEach(k => { go(v[k], p + '.' + k); P.add('K ' + p + '.' + k); }); } else if (v !== undefined) { P.add('V ' + p); P.add('A ' + p); } };
    Object.keys(docs).forEach(k => { go(docs[k], cls(k)); if (/^w-/.test(k)) P.add('K w-*'); }); return F.paths = [...P].sort(); };
  F.mutate = (docs, set) => { const out = {}, go = (v, p) => { if (Array.isArray(v)) return v.map(x => go(x, p + '[]')); if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { const q = p + '.' + k; o[set.has('K ' + q) ? k + HTM('K ' + q) : k] = go(v[k], q); }); return o; }
      return set.has('V ' + p) ? (typeof v === 'string' ? v : '') + HTM('V ' + p) : set.has('A ' + p) ? [HTM('A ' + p)] : v; };
    Object.keys(docs).forEach(k => { const c = cls(k); out[c === 'w-*' && set.has('K w-*') ? k + HTM('K w-*') : k] = go(docs[k], c); }); return out; };
  F.run = (docs, list) => { const m = F.mutate(docs, new Set(list)), bad = []; const deep = list.some(x => x[0] !== 'A'); F.seqs.forEach((q, i) => { if (F.base.has(JSON.stringify(q)) || (!deep && q.length > 1)) return; if (!F.play(q, m)) bad.push(i); }); return bad; };
  // un écran s'est arrêté en route (valeur illisible) : on recommence ces parcours-là par moitiés, pour que les autres valeurs du lot soient vues
  F.split = (docs, list, idx) => { if (list.length < 2 || !idx.length) return; const h = list.length >> 1; [list.slice(0, h), list.slice(h)].forEach(l => { const m = F.mutate(docs, new Set(l)); F.split(docs, l, idx.filter(i => !F.play(F.seqs[i], m))); }); };
})()"""

async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]); ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR")
      await ctx.route(lambda u: u.startswith("http") and "127.0.0.1" not in u, lambda r: r.abort()); pg = await ctx.new_page()
      async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
      async def neuf():
        await pg.goto(f"http://127.0.0.1:{PORT}/{PAGE}"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_function("typeof ACT === 'object' && document.readyState === 'complete'"); await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await pg.wait_for_timeout(400)
      async def restaurer(docs, brut=False):
        f = os.path.join(tempfile.mkdtemp(prefix="testrestaure-"), "sauvegarde.json"); open(f, "w", encoding="utf-8").write(json.dumps(docs if brut else {"app": "muscu", "type": "sauvegarde", "v": 1, "date": "2026-12-01T10:00:00.000Z", "docs": docs}))
        await pg.evaluate("ACT.tab({ dataset: { v: 'profile' } }); ACT.donRestore()"); await pg.set_input_files("#sheet input[data-don=file]", f); await pg.wait_for_timeout(500)
      food = {"kcal": 100, "p": 1, "c": 1, "f": 1}

      print("\n===== 1. un fichier piégé, remis avec « Restaurer » ====="); await neuf(); t = await J("todayKey()"); now = await J("Date.now()")
      await restaurer({"d-" + t: {"entries": [{"id": "x" + IMG, "t": now, "meal": "Dîner", "name": "Plat", "g": "1" + IMG, "per100": food, "n": food}], "acts": [{"type": "Foot", "min": "9" + IMG, "kcal": 1}]}, "profile": {"age": "26" + IMG, "height": "177" + IMG, "weight": 80, "goal": "recomp", "sex": "m", "pv": 2}, "recipes": {"items": [{"id": "r" + IMG, "name": "R", "portions": "2" + IMG, "ings": [{"name": "riz", "g": 100, "per100": food}]}]},
        "w-" + str(now - 864 * 10**5): {"name": "Bras", "start": now - 864 * 10**5, "end": now - 8 * 10**7, "ex": [{"id": "bench_press", "sets": [{"w": 60, "r": 8, "rir": "1" + IMG, "t": now}]}]}})
      check("le fichier est lu", await pg.locator("#sheet [data-act=donAdd]").count() == 1); await pg.click("#sheet [data-act=donAdd]"); await pg.wait_for_timeout(300)
      for v in ["today", "home", "profile", "progress", "workout", "fridge"]: await pg.evaluate(f"ACT.tab({{ dataset: {{ v: '{v}' }} }})"); await pg.wait_for_timeout(200)
      await pg.evaluate("S.add.tab = 'recipes'; openSheet(addSheet)"); await pg.wait_for_timeout(300); check("aucun code du fichier ne s'est exécuté", await J("window.__pw || 0") == 0, await J("[window.__pw, window.__ou]"))
      await neuf(); avant = await J("Store.docs"); await restaurer({"d-" + t: {"entries": [], "acts": []}, "w-1" + IMG: {"name": "x", "start": 1, "ex": []}}); check("un nom de document piégé : le fichier est refusé, rien n'est changé", await pg.locator("#sheet [data-act=donAdd]").count() == 0 and await J("Store.docs") == avant)

      print("\n===== 2. une vraie sauvegarde ancienne revient à l'identique ====="); await neuf(); await pg.evaluate("demoSeed()"); docs = await J("Store.docs"); w = [k for k in docs if k.startswith("w-")][0]
      docs[w]["notes"] = 'dur <3 "Pecs" & l\'épaule > hier'; docs[w]["name"] = 'Séance "A" <lourd>'; docs[w]["ex"][0]["sets"][0]["w"] = "62.5"; docs["d-" + t]["entries"][0].update({"name": 'Burger 5" & frites', "g": "150"}); docs["profile"]["age"] = "26"; docs["ancien-doc"] = {"x": "<b>"}; docs["program"]["templates"]['Bras "lourd"'] = {"warmup": False, "ex": ["bench_press"]}
      for brut in (False, True):
        await neuf(); await restaurer(docs, brut); await pg.click("#sheet [data-act=donAdd]"); await pg.wait_for_timeout(400); got = await J("Object.fromEntries(Object.entries(Store.docs).filter(([k, v]) => v != null))"); check(("ancien texte copié" if brut else "fichier") + " : tout revient mot pour mot", got == docs, [k for k in docs if got.get(k) != docs[k]][:5])
      await pg.evaluate(f"ACT.tab({{ dataset: {{ v: 'progress', sub: 'seances' }} }}); ACT.openHist({{ dataset: {{ v: '{w}' }} }})"); await pg.wait_for_timeout(200); x = await pg.inner_text("#app"); check("les textes s'affichent tels qu'écrits", 'dur <3 "Pecs" & l\'épaule > hier' in x and 'Séance "A" <lourd>' in x, x[:300])
      await pg.evaluate("ACT.tab({ dataset: { v: 'today' } })"); x = await pg.inner_text("#app"); check("un nombre gardé en texte s'affiche normalement", '150 g' in x and 'Burger 5" & frites' in x, x[:600])

      if not os.environ.get("RAPIDE"):
        print("\n===== 3. balayage de toutes les valeurs, tous les écrans, tous les boutons ====="); await neuf(); await pg.evaluate("window.open = () => null; window.confirm = () => true; window.alert = () => {}; if (navigator.clipboard) navigator.clipboard.writeText = async () => {}"); await pg.evaluate(f"({SEED})()")
        await pg.evaluate("if (typeof Store.persist === 'function') Store.persist = () => true; localStorage.setItem = () => {}; Store.emit = () => {}; Store.set = (k, v) => { Store.docs[k] = v; }; Store.del = k => { delete Store.docs[k]; }; window.D0 = clone(Store.docs)"); await pg.evaluate(FUZZ); await pg.evaluate("window.setTimeout = window.setInterval = window.requestAnimationFrame = () => 0") # sinon des milliers de minuteries en attente ralentissent la page
        n = await pg.evaluate("FZ.discover(D0)"); paths = await pg.evaluate("FZ.walk(D0)"); print(f"  {n[0]} parcours, {n[1]} boutons différents, {len(paths)} valeurs et clés à piéger"); err = await J("FZ.errs"); check("tous les parcours marchent avec des données saines", len(err) < 12, err)
        if os.environ.get("SEUL"): paths = [x for x in paths if os.environ["SEUL"] in x]
        N = int(os.environ.get("LOT", "20")); lots = []; t0 = time.time()
        for g in ([x for x in paths if x[0] != "A"], [x for x in paths if x[0] == "A"]): k = len(g) if g and g[0][0] == "A" else max(1, len(g) // N); lots += [g[i::k] for i in range(k) if g[i::k]] # A (un tableau à la place) : un par un, seulement les écrans, sans ouvrir les boutons
        for i, lot in enumerate(lots):
          t1 = time.time()
          try: await asyncio.wait_for(pg.evaluate("l => FZ.split(D0, l, FZ.run(D0, l))", lot), 400)
          except asyncio.TimeoutError: check("un écran ne finit jamais avec une de ces valeurs", False, lot); os._exit(1)
          if i % 5 == 0 and len(lot) > 1 or time.time() - t1 > 60: print(f"  lot {i + 1}/{len(lots)} · {round(time.time() - t0)} s · trouvées : {await J('Object.keys(FZ.found)')}" + (f" · lot lent ({round(time.time() - t1)} s) : {lot}" if time.time() - t1 > 60 else ""), flush=True)
        found = await J("Object.fromEntries(Object.entries(FZ.found).map(([k, v]) => [k, [...v].slice(0, 6)]))"); json.dump(found, open(os.path.join(tempfile.gettempdir(), "testrestaure.json"), "w"), ensure_ascii=False, indent=1)
        check(f"rien ne devient une balise ({len(paths)} valeurs et clés, {n[0]} parcours)", not found, f"{len(found)} trouvées : " + json.dumps(found, ensure_ascii=False))
      try: await asyncio.wait_for(b.close(), 20)
      except asyncio.TimeoutError: print("  (Chrome ne se ferme pas : on sort quand même)")
      srv.terminate(); print(f"\n{RES['ok']} OK, {len(RES['bad'])} KO"); [print("  KO :", x) for x in RES["bad"]]; sys.stdout.flush(); os._exit(1 if RES["bad"] else 0)
  finally: srv.terminate()
asyncio.run(main())
