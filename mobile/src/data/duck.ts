// Baisser la musique d'une autre appli pendant un son ou une phrase, puis la rendre TOUJOURS à son volume (24/12).
// Règle sans dépendance à l'iPhone, testée avec une fausse horloge : duck.test.ts. Branchée dans feel.ts.
// - `need(ms)` : baisser au moins `ms` ; un son de plus prolonge la baisse, il ne la raccourcit jamais ;
// - `talk()` … `quiet(id)` : tant qu'une phrase est dite, la musique reste basse ; phrase coupée ou finie : elle remonte ;
// - filets : une phrase dont l'iPhone n'annonce jamais la fin (10 s), un refus de rendre la main (réessayé).
type Io = { now: () => number; later: (f: () => void, ms: number) => unknown; cancel: (t: unknown) => void; up: () => Promise<void>; down: () => Promise<void> };
const TALK_MAX = 10000, RETRY = 400, TRIES = 6;

export function makeDuck(io: Io) {
  let until = 0, timer: unknown = null, talking = 0, guard: unknown = null, n = 0;
  const plan = (ms: number, tries = 0) => { if (timer != null) io.cancel(timer); timer = io.later(() => { timer = null; release(tries); }, Math.max(0, ms)); };
  const release = (tries: number) => {
    if (talking) return; // la phrase n'est pas finie : quiet() s'en charge
    const left = until - io.now(); if (left > 0) { plan(left); return; }
    io.down().catch(() => { if (timer == null && !talking && tries < TRIES) plan(RETRY, tries + 1); });
  };
  const quiet = (id: number) => { if (!talking || id !== talking) return; talking = 0; if (guard != null) { io.cancel(guard); guard = null; } plan(Math.max(300, until - io.now())); };
  return {
    async need(ms: number) { until = Math.max(until, io.now() + ms); plan(until - io.now()); await io.up(); },
    talk() { const id = ++n; talking = id; if (guard != null) io.cancel(guard); guard = io.later(() => quiet(id), TALK_MAX); return id; },
    quiet,
  };
}
