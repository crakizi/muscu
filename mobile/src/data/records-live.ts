// Records pendant la séance (06/12, maquette validée ; remplace « 🏆 Nouveau record : charge max ! ») :
//  · le numéro de la série devient 🏆 (+ son + vibration selon Réglages muscu), bandeau doré 3 s avec « avant » / « maintenant » ;
//  · un tap sur 🏆 : petite bulle (type en clair, « 85 × 8 (18 nov.) → 87,5 × 8 », écart) ;
//  · fin de séance : « Records du jour » avant → après, 🥇 de tous les temps, 🥈 meilleur de l'année (12 derniers mois).
// Mêmes types de record que Progrès et l'app web (measure.ts : charge max, 1 rep (vrai 1RM), reps max, volume max (série),
// moins d'aide, durée max, distance max) ; jamais la 1re fois ; échauffements seulement avec « Échauffement dans les stats ».
// Règles pures, testées : records-live.test.ts (copie injectée dans la page web : bestsJs, mêmes cas).
import { isLb, LB, wNum } from './unites.ts';
import { fmtSec, fmtSet, type MSet, type Mt, type Prior, type RecKind, recordKindLive, recordLabel, repsText, recView } from './measure.ts';

export type DSet = MSet & { d?: number }; // série d'avant avec sa date
export type BestSet = { w: number; r: number; sec?: number; km?: number; d: number | null }; // d = null : plus tôt dans cette séance
export type Bests = { n: number; charge: BestSet | null; reps: BestSet | null; volume: BestSet | null; aid: BestSet | null; time: BestSet | null; dist: BestSet | null };
const nz = (v: unknown) => { const x = +(v as number); return isFinite(x) ? x : 0; };
const bs = (s: DSet): BestSet => { const o: BestSet = { w: nz(s.w), r: nz(s.r), d: s.d ?? null }; if (nz(s.sec) > 0) o.sec = nz(s.sec); if (nz(s.km) > 0) o.km = nz(s.km); return o; };

// meilleures séries par type (à égalité : la plus ancienne, celle qui tenait le record)
export function bestsOf(sets: DSet[], since?: number): Bests {
  const b: Bests = { n: 0, charge: null, reps: null, volume: null, aid: null, time: null, dist: null };
  (sets || []).forEach(s0 => {
    const s = recView(s0); if (!s) return; // « 6+3+2 » : sa plus longue mini-série ; partielles, négatives : pas de record (18/12)
    if (since != null && !(nz(s.d) >= since)) return;
    const w = nz(s.w), r = nz(s.r), sec = nz(s.sec), km = nz(s.km);
    if (r > 0) { b.n++;
      if (!b.charge || w > b.charge.w || (w === b.charge.w && r > b.charge.r)) b.charge = bs(s);
      if (!b.reps || r > b.reps.r || (r === b.reps.r && w > b.reps.w)) b.reps = bs(s);
      if (!b.volume || w * r > b.volume.w * b.volume.r) b.volume = bs(s);
      if (!b.aid || w < b.aid.w) b.aid = bs(s); }
    if (sec > 0 && (!b.time || sec > nz(b.time.sec))) b.time = bs(s);
    if (km > 0 && (!b.dist || km > nz(b.dist.km))) b.dist = bs(s);
  });
  return b;
}
// les maxima (Prior de measure.ts) d'après les meilleures séries ; null s'il n'y a rien (jamais de record la 1re fois)
export function priorOf(b: Bests | null | undefined): Prior | null {
  if (!b || (!b.n && !b.time && !b.dist)) return null;
  return { nR: b.n, maxW: b.charge?.w ?? 0, maxR: b.reps?.r ?? 0, maxVol: b.volume ? b.volume.w * b.volume.r : 0, minAid: b.aid ? b.aid.w : null,
    maxSec: nz(b.time?.sec), maxKm: nz(b.dist?.km) };
}
// copie ES5 de bestsOf injectée par le pont (bridge.ts) : ne dépend pas de la version de l'app web publiée
export const bestsJs = `function (sets, since) {
  var nz = function (v) { var x = +v; return isFinite(x) ? x : 0; };
  var bs = function (s) { var o = { w: nz(s.w), r: nz(s.r), d: s.d == null ? null : s.d }; if (nz(s.sec) > 0) o.sec = nz(s.sec); if (nz(s.km) > 0) o.km = nz(s.km); return o; };
  var b = { n: 0, charge: null, reps: null, volume: null, aid: null, time: null, dist: null };
  (sets || []).forEach(function (s) {
    if (since != null && !(nz(s.d) >= since)) return;
    var w = nz(s.w), r = nz(s.r), sec = nz(s.sec), km = nz(s.km);
    if (r > 0) { b.n++;
      if (!b.charge || w > b.charge.w || (w === b.charge.w && r > b.charge.r)) b.charge = bs(s);
      if (!b.reps || r > b.reps.r || (r === b.reps.r && w > b.reps.w)) b.reps = bs(s);
      if (!b.volume || w * r > b.volume.w * b.volume.r) b.volume = bs(s);
      if (!b.aid || w < b.aid.w) b.aid = bs(s); }
    if (sec > 0 && (!b.time || sec > nz(b.time.sec))) b.time = bs(s);
    if (km > 0 && (!b.dist || km > nz(b.dist.km))) b.dist = bs(s);
  });
  return b;
}`;

const SLOT: Record<RecKind, keyof Omit<Bests, 'n'>> = { charge: 'charge', one: 'charge', reps: 'reps', volume: 'volume', aid: 'aid', time: 'time', dist: 'dist' };
const better = (k: RecKind, a: BestSet, b: BestSet) => k === 'charge' || k === 'one' ? a.w > b.w || (a.w === b.w && a.r > b.r) : k === 'reps' ? a.r > b.r || (a.r === b.r && a.w > b.w)
  : k === 'volume' ? a.w * a.r > b.w * b.r : k === 'aid' ? a.w < b.w : k === 'time' ? nz(a.sec) > nz(b.sec) : nz(a.km) > nz(b.km);
// « avant » d'un record : la meilleure série de ce type avant celle-ci (séances d'avant ou plus tôt aujourd'hui)
export function recordBefore(k: RecKind, hist: Bests | null | undefined, todayBefore: MSet[]): BestSet | null {
  const t = bestsOf(todayBefore.filter(s => nz(s.r) > 0 || nz(s.sec) > 0 || nz(s.km) > 0))[SLOT[k]], h = hist ? hist[SLOT[k]] : null;
  if (t && h) return better(k, t, h) ? t : h; return t || h || null;
}
export type LiveEx = { id: string; name: string; sets: (MSet & { wu?: boolean })[]; mt?: Mt; dayOther?: MSet[]; wuStats?: boolean; best?: { all: Bests | null; year: Bests | null } | null };
// record de chaque série validée de la carte (🏆 à la place du numéro) : comme le message de la séance (liveRecordKind)
export function rowRecords(ex: LiveEx): (RecKind | null)[] {
  const prior = priorOf(ex.best?.all), mt = ex.mt ?? 'wr', today: MSet[] = [...(ex.dayOther || [])];
  return ex.sets.map(s => { const counts = !s.wu || !!ex.wuStats; const k = counts && prior ? recordKindLive(s, prior, today, mt) : null; if (counts) today.push(s); return k; });
}
// « Records du jour » (fin de séance) : un par exercice et par type, la meilleure série ; 🥇 tous les temps, sinon 🥈 meilleur de l'année
export type DayRec = { ex: string; name: string; kind: RecKind; label: string; medal: 'gold' | 'silver'; before: BestSet | null; after: BestSet; mt: Mt };
export function dayRecords(exs: LiveEx[]): DayRec[] {
  const out: DayRec[] = [];
  exs.forEach(ex => {
    const mt = ex.mt ?? 'wr', all = priorOf(ex.best?.all), yr = priorOf(ex.best?.year), today: MSet[] = [...(ex.dayOther || [])], got = new Map<RecKind, DayRec>();
    ex.sets.forEach(s => {
      const counts = !s.wu || !!ex.wuStats; if (!counts) return;
      const g = all ? recordKindLive(s, all, today, mt) : null, y = !g && yr ? recordKindLive(s, yr, today, mt) : null, k = g || y;
      if (k) { const medal = g ? 'gold' : 'silver', old = got.get(k);
        if (!old || (medal === 'gold' && old.medal === 'silver') || (medal === old.medal && better(k, bs(s), old.after)))
          // « avant » = le record d'avant cette séance (séances d'avant et autres séances du jour), pas une série plus tôt dans la même séance
          got.set(k, { ex: ex.id, name: ex.name, kind: k, label: recordLabel(k, s), medal, before: recordBefore(k, medal === 'gold' ? ex.best?.all : ex.best?.year, ex.dayOther || []), after: bs(s), mt }); }
      today.push(s);
    });
    out.push(...got.values());
  });
  return out.sort((a, b) => (a.medal === b.medal ? 0 : a.medal === 'gold' ? -1 : 1));
}

// ---- textes ----
const num = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',');
export function recSet(s: BestSet | MSet, mt: Mt = 'wr'): string {
  const w = nz(s.w), r = repsText(s); // « 6+3+2 » en rest-pause / myo-reps
  if (mt === 'time') return fmtSec(nz(s.sec)); if (mt === 'dist') return fmtSet({ km: nz(s.km), sec: nz(s.sec) }, 'dist');
  if (mt === 'r') return `${r} reps`; if (mt === 'lest') return `+${wNum(w)} × ${r}`; if (mt === 'assist') return w > 0 ? `aide ${wNum(w)} × ${r}` : `${r} reps sans aide`;
  return `${wNum(w)} × ${r}`; // en livres si les charges sont en lb (24/12 : l'écart était déjà en lb, pas la série)
}
// le type en clair (bulle et Records du jour)
export const REC_WHY: Record<RecKind, string> = {
  charge: 'la charge la plus lourde jamais soulevée sur cet exercice', one: 'ta charge la plus lourde, faite en 1 rep (vrai 1RM, pas estimé)',
  reps: 'le plus de reps en une série, toutes charges confondues', volume: 'le plus de kg × reps en une seule série',
  aid: 'le moins d’aide jamais utilisée', time: 'la durée la plus longue', dist: 'la plus longue distance',
};
export function recGap(k: RecKind, before: BestSet | null, after: BestSet | MSet): string {
  if (!before) return '';
  const d = (v: number, u: string) => `${v > 0 ? '+' : '−'}${num(Math.abs(v))}${u}`;
  const L = isLb() ? 1 / LB : 1, U = isLb() ? ' lb' : ' kg'; // livres : Profil › Unités
  if (k === 'charge' || k === 'one') return d((nz(after.w) - before.w) * L, U);
  if (k === 'reps') return d(nz(after.r) - before.r, ' rep' + (Math.abs(nz(after.r) - before.r) > 1 ? 's' : ''));
  if (k === 'volume') return d((nz(after.w) * nz(after.r) - before.w * before.r) * L, `${U} de volume`);
  if (k === 'aid') return `${num((before.w - nz(after.w)) * L)}${U} d’aide en moins`;
  if (k === 'time') return d(nz(after.sec) - nz(before.sec), ' s');
  return d(nz(after.km) - nz(before.km), ' km');
}
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const shortDate = (d: number | null) => { if (d == null) return 'aujourd’hui'; const x = new Date(d); return `${x.getDate()} ${MOIS[x.getMonth()]}`; };
// « 85 × 8 (18 nov.) → 87,5 × 8 »
export const recLine = (before: BestSet | null, after: BestSet | MSet, mt: Mt = 'wr') => (before ? `${recSet(before, mt)} (${shortDate(before.d)}) → ${recSet(after, mt)}` : recSet(after, mt));
