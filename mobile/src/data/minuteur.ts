// Minuteur effort / repos (HIIT, Tabata, circuit, abdos, yoga, pilates), 24/12 : les RÈGLES du chrono, sans écran ni horloge.
// Mêmes règles que l'app web (dev/src/minuteurrules.js) : une seule table de cas pour les deux (minuteur.cases.json).
// Le temps vient toujours de l'heure de fin de l'étape (`end`), jamais d'un compteur : app en arrière-plan ou écran verrouillé, on
// retombe au bon endroit. En pause, `held` garde ce qui restait de l'étape.
export type Sport = 'hiit' | 'tabata' | 'circuit' | 'abdos' | 'yoga' | 'pilates';
export type Cfg = { sport: Sport; work: number; rest: number; laps: number; prep: number; ex: string[]; name?: string }; // name : nom de la séance
export type Kind = 'prep' | 'work' | 'rest';
export type Step = { k: Kind; sec: number; lap: number };
export type Run = { cfg: Cfg; at: number; i: number; end: number; held: number | null; work: number; rest: number; laps: number; done: number[]; over: number | null }; // done : tours allés au bout
export type Act = { sport: Sport; kcal: number; at: number; end: number; sec: number; work: number; rest: number; laps: number; done: number[] };
export type NumKey = 'work' | 'rest' | 'laps' | 'prep';

// nom, réglage de départ (effort / repos / tours) et MET (Compendium 2024)
export const SPORTS: Record<Sport, { label: string; work: number; rest: number; laps: number; met: number }> = {
  hiit: { label: 'HIIT', work: 30, rest: 30, laps: 10, met: 7 }, tabata: { label: 'Tabata', work: 20, rest: 10, laps: 8, met: 7 },
  circuit: { label: 'Circuit', work: 40, rest: 20, laps: 15, met: 5 }, abdos: { label: 'Abdos', work: 30, rest: 15, laps: 10, met: 2.8 },
  yoga: { label: 'Yoga', work: 60, rest: 10, laps: 12, met: 2.3 }, pilates: { label: 'Pilates', work: 45, rest: 15, laps: 12, met: 2.8 },
};
// bornes ; 30 tours au plus : 60 changements d'étape, sous la limite des notifications en attente de l'iPhone (64)
export const LIM: Record<NumKey, [number, number]> = { work: [5, 600], rest: [0, 600], laps: [1, 30], prep: [0, 60] };
const PREP = 10, EX_MAX = 30, EX_LEN = 40;

export function clean(o: unknown): Cfg {
  const x = (o ?? {}) as Record<string, unknown>, sport = (Object.hasOwn(SPORTS, String(x.sport)) ? x.sport : 'hiit') as Sport, d = SPORTS[sport];
  const n = (k: NumKey, def: number) => { const v = typeof x[k] === 'number' && isFinite(x[k] as number) ? Math.round(x[k] as number) : def; return Math.min(LIM[k][1], Math.max(LIM[k][0], v)); };
  const ex = (Array.isArray(x.ex) ? x.ex : []).filter((s): s is string => typeof s === 'string').map(s => s.trim().slice(0, EX_LEN).trim()).filter(Boolean).slice(0, EX_MAX);
  const name = typeof x.name === 'string' ? x.name.trim().slice(0, EX_LEN) : '';
  return { sport, work: n('work', d.work), rest: n('rest', d.rest), laps: n('laps', d.laps), prep: n('prep', PREP), ex, ...(name ? { name } : {}) };
}
// pas de repos après le dernier effort
export function stepsOf(c: Cfg): Step[] {
  const out: Step[] = c.prep ? [{ k: 'prep', sec: c.prep, lap: 0 }] : [];
  for (let lap = 1; lap <= c.laps; lap++) { out.push({ k: 'work', sec: c.work, lap }); if (c.rest && lap < c.laps) out.push({ k: 'rest', sec: c.rest, lap }); }
  return out;
}
export const title = (c: Cfg) => c.name || SPORTS[c.sport].label;
export const totalSec = (c: Cfg) => c.work * c.laps + c.rest * (c.laps - 1); // sans la préparation

// ---- le chrono (chaque fonction rend un nouvel état, l'ancien ne change pas) ----
export function start(cfg: Cfg, now: number): Run {
  return { cfg, at: now, i: 0, end: now + stepsOf(cfg)[0].sec * 1000, held: null, work: 0, rest: 0, laps: 0, done: [], over: null };
}
const leftMs = (r: Run, now: number) => (r.held ?? Math.max(0, r.end - now));
// quitter l'étape en cours à l'heure `t` : le temps vraiment fait est compté ; `full` : étape allée au bout
function leave(r: Run, S: Step[], t: number, full: boolean): Run {
  const st = S[r.i], spent = full ? st.sec * 1000 : Math.max(0, st.sec * 1000 - leftMs(r, t)), o = { ...r, i: r.i + 1 };
  if (st.k === 'work') { o.work += spent; if (full) { o.laps++; o.done = [...r.done, st.lap]; } } else if (st.k === 'rest') o.rest += spent;
  const nx = S[o.i];
  if (!nx) return { ...o, i: r.i, held: null, over: t, end: t };
  return r.held != null ? { ...o, held: nx.sec * 1000 } : { ...o, end: t + nx.sec * 1000 };
}
// avancer jusqu'à maintenant ; `passed` : numéros des étapes où l'on est entré (S.length = c'est fini)
export function advance(r: Run, now: number): { run: Run; passed: number[] } {
  const S = stepsOf(r.cfg), passed: number[] = [];
  let run = r;
  while (run.over == null && run.held == null && now >= run.end) { run = leave(run, S, run.end, true); passed.push(run.over == null ? run.i : S.length); }
  return { run, passed };
}
export function pause(r: Run, now: number): Run { const a = advance(r, now).run; return a.over != null || a.held != null ? a : { ...a, held: a.end - now }; }
export function resume(r: Run, now: number): Run { return r.over != null || r.held == null ? r : { ...r, end: now + r.held, held: null }; }
export function skip(r: Run, now: number): Run { const a = advance(r, now).run; return a.over != null ? a : leave(a, stepsOf(a.cfg), now, false); }
export function finish(r: Run, now: number): Run {
  const a = advance(r, now).run; if (a.over != null) return a;
  const st = stepsOf(a.cfg)[a.i], spent = st.sec * 1000 - leftMs(a, now);
  return { ...a, work: a.work + (st.k === 'work' ? spent : 0), rest: a.rest + (st.k === 'rest' ? spent : 0), held: null, over: now, end: now };
}

// ---- ce qui s'affiche ----
export const TAGS: Record<Kind, string> = { prep: 'PRÊT ?', work: 'EFFORT', rest: 'REPOS' };
export type View = { k: Kind; i: number; lap: number; laps: number; sec: number; ms: number; left: number; total: number; frac: number; paused: boolean; tag: string; head: string; ex: string; next: [string, string] };
export function view(r: Run, now: number): View {
  const S = stepsOf(r.cfg), st = S[r.i], ms = leftMs(r, now), c = r.cfg, paused = r.held != null;
  const total = S.slice(r.i + 1).reduce((a, s) => a + s.sec, 0) + (st.k === 'prep' ? 0 : Math.ceil(ms / 1000));
  return { k: st.k, i: r.i, lap: st.lap, laps: c.laps, sec: st.sec, ms, left: Math.ceil(ms / 1000), total, frac: 1 - ms / (st.sec * 1000), paused,
    tag: paused ? 'PAUSE' : TAGS[st.k], head: c.laps === 1 ? '1 tour' : st.k === 'prep' ? `${c.laps} tours` : st.lap === c.laps ? 'Dernier tour' : `Tour ${st.lap} sur ${c.laps}`,
    ex: st.k === 'work' ? exAt(c, st.lap) : '', next: nextOf(c, r.i) };
}
// exercice d'un tour : la liste recommence quand elle est finie
export const exAt = (c: Cfg, lap: number) => (c.ex.length && lap >= 1 && lap <= c.laps ? c.ex[(lap - 1) % c.ex.length] : '');
const lapName = (c: Cfg, lap: number) => (c.laps > 1 && lap === c.laps ? 'Dernier tour' : c.laps === 1 ? 'Effort' : `Effort, tour ${lap}`);
// LA seule fonction de ce qui est écrit sous le chiffre (petite ligne, grande ligne) : changer de variante = changer ici
export function nextOf(c: Cfg, i: number): [string, string] {
  const st = stepsOf(c)[i], ex = exAt(c, st.lap + 1);
  if (st.k !== 'work') return ex ? ['Prépare-toi', ex] : ['Ensuite :', lapName(c, st.lap + 1)];
  if (st.lap === c.laps) return ['Après :', "C'est fini !"];
  if (ex) return [c.rest ? `Ensuite : repos ${durTxt(c.rest)}, puis` : 'Ensuite :', ex];
  return ['Ensuite :', c.rest ? `Repos, ${durTxt(c.rest)}` : lapName(c, st.lap + 1)];
}

// ---- la voix et les bips ----
const low = (s: string) => (/^.\p{Lu}/u.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1)); // « burpees », mais « HIIT » reste HIIT
const SHORT = 5; // étape trop courte pour la phrase entière : seulement le nom
export function sayOf(c: Cfg, i: number): string {
  const S = stepsOf(c), st = S[i];
  if (!st) return 'Séance terminée.';
  const nx = exAt(c, st.lap + 1);
  if (st.k === 'prep') return !nx ? 'Prépare-toi.' : st.sec < SHORT ? `${nx}.` : `Prépare-toi. On commence par : ${low(nx)}.`;
  if (st.k === 'rest') return !nx ? 'Repos.' : st.sec < SHORT ? `${nx}.` : `Repos. Ensuite, ${low(nx)}.`;
  const ex = exAt(c, st.lap), last = c.laps > 1 && st.lap === c.laps;
  return last ? (ex ? `Dernier tour. ${ex}.` : 'Dernier tour.') : ex ? `${ex}.` : `${lapName(c, st.lap)}.`;
}
// une ligne pour dire le réglage : « 10 tours · 30 s d’effort, 30 s de repos »
export const sumTxt = (c: Cfg) => `${c.laps} tour${c.laps > 1 ? 's' : ''} · ${durTxt(c.work)} d’effort${c.rest ? `, ${durTxt(c.rest)} de repos` : ''}`;
// voix : tout coupé > haut-parleur touché > allumée quand des exercices sont choisis > réglage « Voix » existant
export const voiceOn = (off: boolean, alert: string, voice: boolean, nEx: number, own: boolean | null) =>
  !off && (own ?? (alert !== 'vibr' && (nEx > 0 || voice)));
// bips : 3-2-1 avant chaque effort ; avec « Décompte 5-4-3-2-1 », 5 bips à la fin de chaque étape
export const beepAt = (k: Kind, left: number, count: boolean) => left >= 1 && (count ? left <= 5 : k !== 'work' && left <= 3);

// ---- à la fin ----
const num = (v: unknown) => { const n = typeof v === 'number' ? v : NaN; return n > 20 && n < 400 ? n : 70; };
// (MET − 1) × poids × durée sans les pauses × 0,85 : le corps au repos est déjà compté dans la dépense du jour
export function kcalOf(sport: string, kg: unknown, sec: number): number {
  const met = (Object.hasOwn(SPORTS, sport) ? SPORTS[sport as Sport] : SPORTS.hiit).met;
  return Math.round((met - 1) * num(kg) * (sec / 3600) * 0.85);
}
export const kcalTxt = (k: number) => (k > 0 ? `≈ ${Math.max(5, Math.round(k / 5) * 5)} kcal` : '');
export const MIN_WORK = 60; // moins d'une minute d'effort : rien n'est noté
export function actOf(r: Run, kg: unknown): Act | null {
  if (r.over == null || r.work < MIN_WORK * 1000) return null;
  const c = r.cfg, sec = Math.round((r.work + r.rest) / 1000);
  return { sport: c.sport, kcal: kcalOf(c.sport, kg, sec), at: r.at, end: r.over, sec, work: c.work, rest: c.rest, laps: r.laps, done: r.done };
}

// ---- textes et saisie du réglage ----
export const durTxt = (s: number) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')}` : m ? `${m} min${x ? ` ${String(x).padStart(2, '0')}` : ''}` : `${x} s`; };
export const clock = (s: number) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
export const valTxt = (s: number) => (s < 60 ? `${s} s` : clock(s));
export const parse = (t: string): number | null => { const m = /^\s*(\d{1,4})\s*(?:(?::|min?|m|')\s*(\d{1,2})?)?\s*(?:s|sec)?\s*$/i.exec(t || ''); if (!m) return null;
  return /[:m']/i.test(t) ? +m[1] * 60 + +(m[2] || 0) : +m[1]; };
// − / + : 5 s jusqu'à 1 min, 15 s jusqu'à 3 min, puis 30 s ; les valeurs tapées à la seconde retombent sur la grille
export function nudge(k: NumKey, v: number, dir: 1 | -1): number {
  const s = k === 'laps' ? 1 : (dir > 0 ? v < 60 : v <= 60) ? 5 : (dir > 0 ? v < 180 : v <= 180) ? 15 : 30;
  const n = dir > 0 ? Math.floor(v / s) * s + s : Math.ceil(v / s) * s - s;
  return Math.min(LIM[k][1], Math.max(LIM[k][0], n));
}

// ---- iPhone verrouillé : une notification à chaque changement d'étape, programmée d'avance ----
export type Planned = { at: number; k: 'work' | 'rest' | 'end'; title: string; body: string };
export function planOf(r: Run): Planned[] {
  if (r.over != null || r.held != null) return [];
  const c = r.cfg, S = stepsOf(c), out: Planned[] = []; let t = r.end;
  for (let i = r.i + 1; i < S.length; i++) { const st = S[i], b = nextOf(c, i)[1], ex = st.k === 'work' ? exAt(c, st.lap) : '';
    out.push(st.k === 'rest' ? { at: t, k: 'rest', title: `REPOS, ${durTxt(st.sec)}`, body: `Tour ${st.lap} sur ${c.laps} fini. Ensuite : ${low(b)}.` }
      : { at: t, k: 'work', title: `EFFORT, ${durTxt(st.sec)}`, body: [ex, st.lap === c.laps ? 'Dernier tour' : `Tour ${st.lap} sur ${c.laps}`].filter(Boolean).join(' · ') });
    t += st.sec * 1000; }
  out.push({ at: t, k: 'end', title: 'Séance terminée', body: `${title(c)} · ${c.laps} tour${c.laps > 1 ? 's' : ''} · ${durTxt(totalSec(c))}` });
  return out;
}
// l'iPhone garde 64 notifications en attente au plus, toutes confondues : s'il n'y a pas la place, on garde les premières et la fin
export const fitPlan = (p: Planned[], room: number) => (p.length <= room ? p : room < 1 ? [] : [...p.slice(0, room - 1), p[p.length - 1]]);
