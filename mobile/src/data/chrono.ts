// Chrono des exercices en durée (gainage…). Gardé hors de l'écran : il continue quand le tableau est redessiné, quand la fiche
// s'ouvre ou quand la séance est réduite. Un seul chrono à la fois. Idée d'autres applis (minuteur dans la série), rien à taper.
// Parité web (lot 1, 17/12/2026) : lancer, « arrêter » (le temps reste, on peut reprendre de là), annuler, objectif.
// En mémoire seulement, comme sur le web : perdu si iOS ferme l'app pendant l'exercice.
export type ChronoAt = { i: number; exId: string; idx: number }; // place de l'exercice, son identifiant, ligne à faire suivie (place dans pend)
export type Run = { key: string; t0: number; goal: number; buzzed: boolean; at?: ChronoAt };
export type Held = { key: string; sec: number; goal: number; at?: ChronoAt }; // arrêté : le temps fait, pour reprendre
type Snap = { run: Run | null; held: Held | null };
let st: Snap = { run: null, held: null };
const subs = new Set<() => void>();
const set = (run: Run | null, held: Held | null) => { st = { run, held }; subs.forEach(f => f()); };
const of = (key: string) => (st.run?.key === key ? st.run : null);
const secs = (r: Run, now: number) => (now - r.t0) / 1000;
const done = (r: Run, now: number) => Math.max(1, Math.round(secs(r, now)));

export const Chrono = {
  start(key: string, goal: number, now = Date.now(), o: { at?: ChronoAt; base?: number } = {}) {
    const base = o.base ?? 0; set({ key, t0: now - base * 1000, goal, buzzed: !!goal && base >= goal, ...(o.at ? { at: o.at } : {}) }, null);
  },
  get(key: string): Run | null { return of(key); },
  held(): Held | null { return st.held; },
  snap(): Snap { return st; },
  elapsed(key: string, now = Date.now()) { const r = of(key); return r ? Math.max(0, Math.floor(secs(r, now))) : 0; },
  // temps à noter (au moins 1 s), ou null si ce chrono ne tournait pas
  stop(key: string, now = Date.now()): number | null { const r = of(key); if (!r) return null; set(null, null); return done(r, now); },
  // arrêter sans noter : le temps fait, gardé pour reprendre de là
  pause(now = Date.now()): number | null { const r = st.run; if (!r) return null; const sec = done(r, now); set(null, { key: r.key, sec, goal: r.goal, ...(r.at ? { at: r.at } : {}) }); return sec; },
  resume(now = Date.now()) { const h = st.held; if (!h) return false; Chrono.start(h.key, h.goal, now, { at: h.at, base: h.sec }); return true; },
  cancel(key: string) { if (of(key)) set(null, null); },
  clear() { if (st.run || st.held) set(null, null); },
  // d'autres lignes du même exercice sont parties (gone : places dans pend) ou arrivées au début (added) : le chrono suit sa ligne ;
  // si c'est la sienne qui part, il est oublié
  move(key: string, gone: number[], added = 0) {
    const x = st.run ?? st.held; if (!x || x.key !== key || !x.at) return;
    const idx = shiftIdx(x.at.idx, gone, added); if (idx === x.at.idx) return;
    if (idx == null) { set(null, null); return; }
    const at = { ...x.at, idx }; if (st.run) set({ ...st.run, at }, null); else if (st.held) set(null, { ...st.held, at });
  },
  // vrai une seule fois, quand l'objectif est atteint (pour vibrer)
  goalHit(key: string, now = Date.now()) { const r = of(key); if (!r || r.buzzed || !r.goal || secs(r, now) < r.goal) return false; r.buzzed = true; return true; },
  // horloge commune (chrono-run.ts) : l'objectif vient d'être atteint ; late = constaté plus de 3 s après (app fermée entre-temps)
  tick(now = Date.now()): { late: boolean } | null { const r = st.run; if (!r || !Chrono.goalHit(r.key, now)) return null; return { late: secs(r, now) - r.goal > 3 }; },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};

// Où est l'exercice du chrono dans la séance : sa place, sinon là où il a été déplacé ; −1 s'il a été retiré (même règle que chronoIdx du web)
export function chronoAt(at: ChronoAt, exs: { id: string; hidden?: boolean }[]): number {
  const e = exs[at.i]; return e && e.id === at.exId && !e.hidden ? at.i : exs.findIndex(x => x.id === at.exId && !x.hidden);
}
// Nouvelle place d'une ligne à faire quand d'autres partent ou arrivent au début ; null si c'est elle qui part
export function shiftIdx(idx: number, gone: number[], added = 0): number | null {
  return gone.includes(idx) ? null : idx - gone.filter(g => g < idx).length + added;
}
export const clockTxt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Barre du bas (choix B de Vuthy, 17/12 : « un seul chrono, en bas ») : le chrono de la série prend la place du repos.
// La barre lit ces actions avec useSyncExternalStore (jamais un simple appel pendant le dessin : il serait gardé en mémoire et resterait vide).
export type BarActs = { label: string; pause: () => void; resume: () => void; finish: () => void; reset: () => void };
// label : le dernier nom affiché, gardé quand la séance est réduite (la barre montre alors le temps et « Voir »)
export type BarState = { acts: BarActs | null; label: string };
let bar: BarState = { acts: null, label: '' };
const barSubs = new Set<() => void>();
export const ChronoBar = {
  set(a: BarActs | null) { if (a === bar.acts) return; bar = { acts: a, label: a?.label ?? bar.label }; barSubs.forEach(f => f()); },
  get(): BarState { return bar; },
  subscribe(f: () => void) { barSubs.add(f); return () => { barSubs.delete(f); }; },
};
