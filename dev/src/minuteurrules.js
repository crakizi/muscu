// ===================== MINUTEUR EFFORT / REPOS : LES RÈGLES (24/12) =====================
// HIIT, Tabata, circuit, abdos, yoga, pilates. Aucun écran ni horloge ici. Mêmes règles que l'app iPhone (mobile/src/data/minuteur.ts),
// une seule table de cas pour les deux (mobile/src/data/minuteur.cases.json, dev/testminuteur.py) : changer l'un = changer l'autre.
// Le temps vient toujours de l'heure de fin de l'étape (`end`), jamais d'un compteur : page cachée ou téléphone verrouillé, on retombe
// au bon endroit. En pause, `held` garde ce qui restait de l'étape.
const MN = (() => {
  // nom, réglage de départ (effort / repos / tours) et MET (Compendium 2024)
  const SPORTS = {
    hiit: { label: 'HIIT', work: 30, rest: 30, laps: 10, met: 7 }, tabata: { label: 'Tabata', work: 20, rest: 10, laps: 8, met: 7 },
    circuit: { label: 'Circuit', work: 40, rest: 20, laps: 15, met: 5 }, abdos: { label: 'Abdos', work: 30, rest: 15, laps: 10, met: 2.8 },
    yoga: { label: 'Yoga', work: 60, rest: 10, laps: 12, met: 2.3 }, pilates: { label: 'Pilates', work: 45, rest: 15, laps: 12, met: 2.8 },
  };
  // bornes ; 30 tours au plus : 60 changements d'étape, sous la limite des notifications en attente de l'iPhone (64)
  const LIM = { work: [5, 600], rest: [0, 600], laps: [1, 30], prep: [0, 60] };
  const PREP = 10, EX_MAX = 30, EX_LEN = 40;
  const has = k => Object.prototype.hasOwnProperty.call(SPORTS, k);
  function clean(o) {
    const x = (o ?? {}), sport = (has(String(x.sport)) ? x.sport : 'hiit'), d = SPORTS[sport];
    const n = (k, def) => { const v = typeof x[k] === 'number' && isFinite(x[k]) ? Math.round(x[k]) : def; return Math.min(LIM[k][1], Math.max(LIM[k][0], v)); };
    const ex = (Array.isArray(x.ex) ? x.ex : []).filter((s) => typeof s === 'string').map(s => s.trim().slice(0, EX_LEN).trim()).filter(Boolean).slice(0, EX_MAX);
    const name = typeof x.name === 'string' ? x.name.trim().slice(0, EX_LEN) : ''; // nom de la séance
    return { sport, work: n('work', d.work), rest: n('rest', d.rest), laps: n('laps', d.laps), prep: n('prep', PREP), ex, ...(name ? { name } : {}) };
  }
  // pas de repos après le dernier effort
  function stepsOf(c) {
    const out = c.prep ? [{ k: 'prep', sec: c.prep, lap: 0 }] : [];
    for (let lap = 1; lap <= c.laps; lap++) {
        out.push({ k: 'work', sec: c.work, lap });
        if (c.rest && lap < c.laps)
            out.push({ k: 'rest', sec: c.rest, lap });
    }
    return out;
  }
  const title = (c) => c.name || SPORTS[c.sport].label;
  const totalSec = (c) => c.work * c.laps + c.rest * (c.laps - 1); // sans la préparation
  // ---- le chrono (chaque fonction rend un nouvel état, l'ancien ne change pas) ----
  function start(cfg, now) {
    return { cfg, at: now, i: 0, end: now + stepsOf(cfg)[0].sec * 1000, held: null, work: 0, rest: 0, laps: 0, done: [], over: null }; // done : tours allés au bout
  }
  const leftMs = (r, now) => (r.held ?? Math.max(0, r.end - now));
  // quitter l'étape en cours à l'heure `t` : le temps vraiment fait est compté ; `full` : étape allée au bout
  function leave(r, S, t, full) {
    const st = S[r.i], spent = full ? st.sec * 1000 : Math.max(0, st.sec * 1000 - leftMs(r, t)), o = { ...r, i: r.i + 1 };
    if (st.k === 'work') {
        o.work += spent;
        if (full) { o.laps++; o.done = [...r.done, st.lap]; }
    }
    else if (st.k === 'rest')
        o.rest += spent;
    const nx = S[o.i];
    if (!nx)
        return { ...o, i: r.i, held: null, over: t, end: t };
    return r.held != null ? { ...o, held: nx.sec * 1000 } : { ...o, end: t + nx.sec * 1000 };
  }
  // avancer jusqu'à maintenant ; `passed` : numéros des étapes où l'on est entré (S.length = c'est fini)
  function advance(r, now) {
    const S = stepsOf(r.cfg), passed = [];
    let run = r;
    while (run.over == null && run.held == null && now >= run.end) {
        run = leave(run, S, run.end, true);
        passed.push(run.over == null ? run.i : S.length);
    }
    return { run, passed };
  }
  function pause(r, now) { const a = advance(r, now).run; return a.over != null || a.held != null ? a : { ...a, held: a.end - now }; }
  function resume(r, now) { return r.over != null || r.held == null ? r : { ...r, end: now + r.held, held: null }; }
  function skip(r, now) { const a = advance(r, now).run; return a.over != null ? a : leave(a, stepsOf(a.cfg), now, false); }
  function finish(r, now) {
    const a = advance(r, now).run;
    if (a.over != null)
        return a;
    const st = stepsOf(a.cfg)[a.i], spent = st.sec * 1000 - leftMs(a, now);
    return { ...a, work: a.work + (st.k === 'work' ? spent : 0), rest: a.rest + (st.k === 'rest' ? spent : 0), held: null, over: now, end: now };
  }
  // ---- ce qui s'affiche ----
  const TAGS = { prep: 'PRÊT ?', work: 'EFFORT', rest: 'REPOS' };
  function view(r, now) {
    const S = stepsOf(r.cfg), st = S[r.i], ms = leftMs(r, now), c = r.cfg, paused = r.held != null;
    const total = S.slice(r.i + 1).reduce((a, s) => a + s.sec, 0) + (st.k === 'prep' ? 0 : Math.ceil(ms / 1000));
    return { k: st.k, i: r.i, lap: st.lap, laps: c.laps, sec: st.sec, ms, left: Math.ceil(ms / 1000), total, frac: 1 - ms / (st.sec * 1000), paused,
        tag: paused ? 'PAUSE' : TAGS[st.k], head: c.laps === 1 ? '1 tour' : st.k === 'prep' ? `${c.laps} tours` : st.lap === c.laps ? 'Dernier tour' : `Tour ${st.lap} sur ${c.laps}`,
        ex: st.k === 'work' ? exAt(c, st.lap) : '', next: nextOf(c, r.i) };
  }
  // exercice d'un tour : la liste recommence quand elle est finie
  const exAt = (c, lap) => (c.ex.length && lap >= 1 && lap <= c.laps ? c.ex[(lap - 1) % c.ex.length] : '');
  const lapName = (c, lap) => (c.laps > 1 && lap === c.laps ? 'Dernier tour' : c.laps === 1 ? 'Effort' : `Effort, tour ${lap}`);
  // LA seule fonction de ce qui est écrit sous le chiffre (petite ligne, grande ligne) : changer de variante = changer ici
  function nextOf(c, i) {
    const st = stepsOf(c)[i], ex = exAt(c, st.lap + 1);
    if (st.k !== 'work')
        return ex ? ['Prépare-toi', ex] : ['Ensuite :', lapName(c, st.lap + 1)];
    if (st.lap === c.laps)
        return ['Après :', "C'est fini !"];
    if (ex)
        return [c.rest ? `Ensuite : repos ${durTxt(c.rest)}, puis` : 'Ensuite :', ex];
    return ['Ensuite :', c.rest ? `Repos, ${durTxt(c.rest)}` : lapName(c, st.lap + 1)];
  }
  // ---- la voix et les bips ----
  const low = (s) => (/^.\p{Lu}/u.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1)); // « burpees », mais « HIIT » reste HIIT
  const SHORT = 5; // étape trop courte pour la phrase entière : seulement le nom
  function sayOf(c, i) {
    const S = stepsOf(c), st = S[i];
    if (!st)
        return 'Séance terminée.';
    const nx = exAt(c, st.lap + 1);
    if (st.k === 'prep')
        return !nx ? 'Prépare-toi.' : st.sec < SHORT ? `${nx}.` : `Prépare-toi. On commence par : ${low(nx)}.`;
    if (st.k === 'rest')
        return !nx ? 'Repos.' : st.sec < SHORT ? `${nx}.` : `Repos. Ensuite, ${low(nx)}.`;
    const ex = exAt(c, st.lap), last = c.laps > 1 && st.lap === c.laps;
    return last ? (ex ? `Dernier tour. ${ex}.` : 'Dernier tour.') : ex ? `${ex}.` : `${lapName(c, st.lap)}.`;
  }
  // une ligne pour dire le réglage : « 10 tours · 30 s d'effort, 30 s de repos »
  const sumTxt = (c) => `${c.laps} tour${c.laps > 1 ? 's' : ''} · ${durTxt(c.work)} d'effort${c.rest ? `, ${durTxt(c.rest)} de repos` : ''}`;
  // voix : tout coupé > haut-parleur touché > allumée quand des exercices sont choisis > réglage « Voix » existant
  const voiceOn = (off, alert, voice, nEx, own) => !off && (own ?? (alert !== 'vibr' && (nEx > 0 || voice)));
  // bips : 3-2-1 avant chaque effort ; avec « Décompte 5-4-3-2-1 », 5 bips à la fin de chaque étape
  const beepAt = (k, left, count) => left >= 1 && (count ? left <= 5 : k !== 'work' && left <= 3);
  // ---- à la fin ----
  const num = (v) => { const n = typeof v === 'number' ? v : NaN; return n > 20 && n < 400 ? n : 70; };
  // (MET − 1) × poids × durée sans les pauses × 0,85 : le corps au repos est déjà compté dans la dépense du jour
  function kcalOf(sport, kg, sec) {
    const met = (has(sport) ? SPORTS[sport] : SPORTS.hiit).met;
    return Math.round((met - 1) * num(kg) * (sec / 3600) * 0.85);
  }
  const kcalTxt = (k) => (k > 0 ? `≈ ${Math.max(5, Math.round(k / 5) * 5)} kcal` : '');
  const MIN_WORK = 60; // moins d'une minute d'effort : rien n'est noté
  function actOf(r, kg) {
    if (r.over == null || r.work < MIN_WORK * 1000)
        return null;
    const c = r.cfg, sec = Math.round((r.work + r.rest) / 1000);
    return { sport: c.sport, kcal: kcalOf(c.sport, kg, sec), at: r.at, end: r.over, sec, work: c.work, rest: c.rest, laps: r.laps, done: r.done };
  }
  // ---- textes et saisie du réglage ----
  const durTxt = (s) => {
    s = Math.round(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h ? `${h} h ${String(m).padStart(2, '0')}` : m ? `${m} min${x ? ` ${String(x).padStart(2, '0')}` : ''}` : `${x} s`;
  };
  const clock = (s) => {
    s = Math.max(0, Math.round(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
  };
  const valTxt = (s) => (s < 60 ? `${s} s` : clock(s));
  const parse = (t) => {
    const m = /^\s*(\d{1,4})\s*(?:(?::|min?|m|')\s*(\d{1,2})?)?\s*(?:s|sec)?\s*$/i.exec(t || '');
    if (!m)
        return null;
    return /[:m']/i.test(t) ? +m[1] * 60 + +(m[2] || 0) : +m[1];
  };
  // − / + : 5 s jusqu'à 1 min, 15 s jusqu'à 3 min, puis 30 s ; les valeurs tapées à la seconde retombent sur la grille
  function nudge(k, v, dir) {
    const s = k === 'laps' ? 1 : (dir > 0 ? v < 60 : v <= 60) ? 5 : (dir > 0 ? v < 180 : v <= 180) ? 15 : 30;
    const n = dir > 0 ? Math.floor(v / s) * s + s : Math.ceil(v / s) * s - s;
    return Math.min(LIM[k][1], Math.max(LIM[k][0], n));
  }
  return { SPORTS, LIM, TAGS, MIN_WORK, clean, stepsOf, title, totalSec, sumTxt, start, advance, pause, resume, skip, finish, view, exAt, nextOf, sayOf, voiceOn, beepAt, kcalOf, kcalTxt, actOf, durTxt, clock, valTxt, parse, nudge };
})();
