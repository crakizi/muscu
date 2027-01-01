// Carte de la séance sur l'écran verrouillé et l'île dynamique (planches 1 à 4 et 6 du 24/12) : ce qu'elle montre, sans rien d'iPhone.
// Règles pures, testées (carte.test.ts). Deux idées à garder en tête :
//  · la carte est dessinée hors de l'app (expo-widgets) : son dessin ne peut appeler aucune de nos fonctions. Tout arrive donc ici en
//    textes prêts à afficher (« 62,5 kg », « série 3 / 4 · la dernière fois 60 × 9 »), avec les gestes de chaque bouton déjà écrits ;
//  · quand l'iPhone a fermé l'app, un appui la relance sans attendre la page web (le moteur) : une copie courte de la séance est gardée
//    sur le téléphone (CarteLive) et suffit pour passer à la série suivante. Le moteur reçoit ensuite les mêmes gestes (carte-gestes.ts).
// Jamais « 0 kg » inventé : sans charge connue, la carte demande la charge et n'affiche pas ✓.
import { liveRecordKind, type MSet, type Mt, type Prior, repsText } from './measure.ts';
import { afterLog, canLog, type Kind, type LSet, type Pend, type Row, rowsLive, type Sib, stepFor, typeOf } from './seance-rows.ts';
import { sxGroup, sxTourEnd, sxTours } from './superset-tours.ts';
import { LB, num, show, STEP_LB, type Unit } from './unites.ts';

// ---------- la copie courte de la séance ----------
export type CarteSet = LSet & { t?: number };
export type CarteEx = {
  id: string; name: string; mt: Mt; rr: [number, number]; rest: number; step: number;
  sets: CarteSet[]; pend: Pend[] | null; prev: LSet[] | null; planK: string[] | null; planN: number;
  sug: SugVm; eq: string | null; sib: Sib | null; bw: number; start: number | null; bar: number | null; barSup: boolean; fol: boolean; cut: boolean; // conseil de charge (lot 7) : suivre ma série du jour ; coupé
  ss: string | null; off: boolean; done: boolean; // off : retiré, remplacé ou reporté, plus à faire ; done : « Fini » touché dans l'app
  prior: Prior | null; dayOther: MSet[]; wuStats: boolean; rec: boolean; // rec : au moins un record sur cet exercice aujourd'hui
};
// light : semaine légère ; auto : « le repos part quand je coche » ; wu : repos après un échauffement, en secondes (Réglages › Séance › Repos)
export type CarteLive = { id: string; name: string; durBase: number; paused: number | null; u: Unit; light: boolean; auto: boolean; wu: number; ex: CarteEx[] };
export type CarteRest = { id: number; end: number; total: number }; // id : l'heure du début, pour reconnaître CE repos
export type CarteChrono = { t0: number; goal: number; i: number; exId: string; idx: number };
export type Champ = 'r' | 'w'; // ce que changent − et + : les reps au départ, la charge si on a touché les kilos
export type Etat = { live: CarteLive | null; sel: Champ; rest: CarteRest | null; chrono: CarteChrono | null };
export const ETAT0: Etat = { live: null, sel: 'r', rest: null, chrono: null };

type SugVm = { w: number | null; up?: boolean; kind?: string; kg?: boolean; reps?: number[] } | null;
// ce que le pont donne (LiveEx de bridge.ts), sans importer bridge.ts (il a besoin de l'iPhone)
type ExVm = {
  id: string; name: string; mt?: Mt; rr: [number, number]; rest: number; sets: CarteSet[]; pend?: Pend[] | null; prev?: { sets: LSet[] } | null;
  planK?: string[] | null; planN?: number; sug?: SugVm; eq?: string | null; sib?: Sib | null; bw: number;
  start?: number | null; bar?: { kg: number | null } | null; wb?: number | null; barSup?: boolean; cd?: { fol?: boolean; off?: boolean } | null; pd?: { put?: boolean } | null; ss?: string | null; hidden?: boolean; dropped?: boolean; swapped?: boolean; done: boolean;
  prior?: Prior | null; dayOther?: MSet[]; wuStats?: boolean;
};
export type LiveVm = { id: string; name: string; start: number; durBase?: number; paused?: number | null; light?: boolean; past?: boolean; ex: ExVm[] }; // past : séance d'un jour passé, notée après coup

const recAt = (e: { prior: Prior | null; dayOther: MSet[]; wuStats: boolean; mt: Mt }, sets: CarteSet[], k: number) =>
  !!liveRecordKind(sets[k], !!sets[k].wu, { prior: e.prior, dayOther: e.dayOther, sets: sets.slice(0, k), wuStats: e.wuStats }, e.mt);

export function carteOf(live: LiveVm, o: { inc: number; plateMin?: number | null; u?: Unit; auto?: boolean; wu?: number }): CarteLive {
  const u = o.u ?? 'kg';
  return { id: live.id, name: live.name, durBase: live.durBase ?? live.start, paused: live.paused ?? null, u, light: !!live.light, auto: o.auto !== false, wu: o.wu ?? 60, ex: live.ex.map(e => {
    const x: CarteEx = { id: e.id, name: e.name, mt: e.mt ?? 'wr', rr: e.rr, rest: e.rest, step: u === 'lb' ? STEP_LB * LB : stepFor(e.eq, o.inc, o.plateMin),
      sets: e.sets || [], pend: e.pend ?? null, prev: e.prev?.sets ?? null, planK: e.planK ?? null, planN: e.planN ?? 0,
      sug: e.sug ? { w: e.sug.w, ...(e.sug.up ? { up: true } : {}), ...(e.sug.kind ? { kind: e.sug.kind } : {}), ...(e.sug.kg ? { kg: true } : {}), ...(e.sug.reps?.length ? { reps: e.sug.reps } : {}) } : null,
      eq: e.eq ?? null, sib: e.sib ?? null, bw: e.bw, start: e.start ?? null, bar: (e.wb !== undefined ? e.wb : e.bar?.kg) ?? null, barSup: !!e.barSup, fol: !!e.cd?.fol, cut: !!e.cd?.off,
      ss: e.ss ?? null, off: !!(e.hidden || e.dropped || e.swapped || e.pd?.put), done: !!e.done, prior: e.prior ?? null, dayOther: e.dayOther ?? [], wuStats: !!e.wuStats, rec: false };
    x.rec = x.sets.some((_, k) => recAt(x, x.sets, k)); return x;
  }) };
}

// ---------- où en est-on ----------
// les lignes du tableau de la séance : même fonction que l'écran (rowsLive), donc mêmes charges grises, semaine légère, charge du jour et livres
export const lignes = (e: CarteEx, u: Unit, light: boolean): Row[] => rowsLive({ ...e, off: e.cut }, { light, step: e.step, lb: u === 'lb' });
const travail = (rows: Row[]) => rows.flatMap((r, k) => (r.kind !== 'w' ? [k] : []));
const aFaire = (e: CarteEx, L: CarteLive) => (e.off || e.done ? 0 : lignes(e, L.u, L.light).filter(r => !r.logged).length);
const faites = (e: CarteEx) => e.sets.filter(s => !s.wu).length;
// superset tour par tour : les règles de l'écran et du web (superset-tours.ts)
const tours = (ex: CarteEx[]) => ex.map(e => ({ ss: e.ss, hidden: e.off, done: e.done, sets: e.sets }));
const groupe = (ex: CarteEx[], i: number) => { const g = sxGroup(tours(ex), i); return g.length > 1 && g.includes(i) ? g : []; };
const totaux = (L: CarteLive) => { const M = new Map<number, number>(); return (k: number) => { let n = M.get(k); if (n == null) { n = travail(lignes(L.ex[k], L.u, L.light)).length; M.set(k, n); } return n; }; };
// l'exercice de la dernière série notée (à la même heure : le dernier de la séance)
export function dernier(ex: Pick<CarteEx, 'off' | 'sets'>[], tous = false): number { // tous : même s'il vient d'être remplacé ou reporté (on continue à partir de sa place)
  let at = -1, t = -1; ex.forEach((e, i) => { if (e.off && !tous) return; e.sets.forEach(s => { const x = s.t ?? 0; if (x >= t) { t = x; at = i; } }); }); return at;
}
// La série à montrer, comme la « série en cours » de l'écran (curAt, screens/seance) : la première pas notée en partant du dernier exercice
// fait, puis les suivants, puis ceux qu'on avait sautés ; en superset, la première du premier tour pas fini. null : tout est fait.
export function courant(L: CarteLive): { i: number; at: number; row: Row; rows: Row[] } | null {
  const ex = L.ex, ids = ex.flatMap((e, k) => (e.off ? [] : [k])), der = dernier(ex, true), from = ids.findIndex(k => k >= der), T = tours(ex), total = totaux(L);
  const w0 = (rows: Row[]) => rows.findIndex(r => !r.logged && r.kind === 'w'); // superset : l'échauffement pas fait d'abord, comme sur le web (svCur)
  const de = (i: number, at: number, rows = lignes(ex[i], L.u, L.light)) => ({ i, at, row: rows[at], rows });
  for (const k of from >= 0 ? [...ids.slice(from), ...ids.slice(0, from)] : ids) {
    if (ex[k].done) continue;
    if (groupe(ex, k).length) { const R = lignes(ex[k], L.u, L.light), w = w0(R); if (w >= 0) return de(k, w, R);
      const t = sxTours(T, k, total).find(x => !x.done), l = t?.lines.find(x => !x.logged && !ex[x.i].done); if (!t || !l) continue;
      const rows = lignes(ex[l.i], L.u, L.light), at = travail(rows)[t.t]; if (at != null) return de(l.i, at, rows); continue; }
    const rows = lignes(ex[k], L.u, L.light), at = rows.findIndex(r => !r.logged); if (at >= 0) return de(k, at, rows);
  }
  return null;
}
// Le repos après la prochaine série de ex[i], en secondes (0 : aucun). Superset : une seule fois, quand le tour est fini, quel que soit
// l'ordre ; c'est celui du dernier exercice du groupe. Un échauffement garde son repos à lui.
export function reposApres(L: CarteLive, i: number, wu = false): number {
  if (!L.auto) return 0; if (wu) return L.wu; const g = groupe(L.ex, i); if (!g.length) return L.ex[i].rest;
  return sxTourEnd(tours(L.ex), i, totaux(L), faites(L.ex[i])) ? L.ex[g[g.length - 1]].rest : 0;
}
// noter une série dans la copie (jamais dans le moteur : c'est carte-gestes.ts qui l'envoie)
export function noter(L: CarteLive, i: number, set: CarteSet, pend: Pend[] | null): CarteLive {
  return { ...L, ex: L.ex.map((e, k) => { if (k !== i) return e; const sets = [...e.sets, set]; return { ...e, sets, pend: pend ?? e.pend, rec: e.rec || recAt(e, sets, sets.length - 1) }; }) };
}
export const apresSerie = (L: CarteLive, c: { i: number; at: number; rows: Row[] }, t: number) => { const { set, pend } = afterLog(c.rows, c.at); return { set: { ...set, t }, pend, live: noter(L, c.i, { ...set, t }, pend) }; };

// ---------- textes ----------
const NOM_MAX = 60; // un nom plus long n'a aucune chance de tenir : la carte est limitée à 4 Ko
export const court = (s: string, n = NOM_MAX) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
export const mss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec) % 60).padStart(2, '0')}`;
export function duree(ms: number) { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; }
const secTxt = (s: number) => (s < 120 ? `${Math.round(s)} s` : s % 60 ? mss(s) : `${Math.round(s / 60)} min`);
const heure = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export function chargeTxt(w: number | null | undefined, mt: Mt, u: Unit) { const x = w == null ? '—' : num(show(w, u)); return `${mt === 'lest' ? '+' : mt === 'assist' ? 'aide ' : ''}${x} ${u}`; }
// « 62,5 kg × 8 », « +10 kg × 8 », « 12 reps », « 60 s », « 5 km »
export function serieTxt(r: Row, mt: Mt, u: Unit): string {
  const v = r.vals, reps = repsText({ r: v.r ?? 0, ...(v.rp ? { rp: v.rp } : {}) });
  if (mt === 'time') return secTxt(v.sec ?? 0); if (mt === 'dist') return `${num(v.km ?? 0)} km`;
  return mt === 'r' ? `${reps} reps` : `${chargeTxt(v.w, mt, u)} × ${reps}`;
}
// « 60 × 9 » : la dernière fois, sans unité (planche 1) ; livres : 130 × 9
function prevTxt(s: LSet, mt: Mt, u: Unit): string {
  const w = show(+(s.w ?? 0) || 0, u), reps = repsText(s);
  if (mt === 'time') return secTxt(+(s.sec ?? 0) || 0); if (mt === 'dist') return `${num(+(s.km ?? 0) || 0)} km`;
  return mt === 'r' || (mt !== 'wr' && !(w > 0)) ? `${reps} reps` : `${mt === 'lest' ? '+' : mt === 'assist' ? 'aide ' : ''}${num(w)} × ${reps}`;
}
const SUFF: Partial<Record<Kind, string>> = { d: 'drop set', f: 'à l’échec' };
// place de la ligne parmi les séries qui comptent : { n: 3, sur: 4 } ; échauffement : null
function rang(rows: Row[], at: number): { n: number; sur: number } | null {
  if (rows[at].kind === 'w') return null; const W = rows.filter(r => r.kind !== 'w'); return { n: W.indexOf(rows[at]) + 1, sur: W.length };
}
const serieNom = (rows: Row[], at: number) => { const g = rang(rows, at), k = rows[at].kind, sf = SUFF[k] ?? (k === 'n' || k === 'w' ? '' : typeOf(k)[2].toLowerCase()); return g ? `série ${g.n} / ${g.sur}${sf ? ` · ${sf}` : ''}` : 'échauffement'; };

// ---------- gestes écrits dans les boutons ----------
// f : ✓ série faite · m / p : − / + · w / r : toucher la charge / les reps · a : ± 15 s · s : passer le repos · c : je continue
export type GesteK = 'f' | 'm' | 'p' | 'w' | 'r' | 'a' | 's' | 'c';
// cible = tout ce qu'il faut pour rejouer l'appui même longtemps après : séance, exercice, nombre de séries déjà notées, valeurs affichées
export type Cible = { k: GesteK; s: string; i?: number; e?: string; n?: number; v?: LSet; t0?: number; r?: number; d?: number };
export const cible = (c: Cible) => JSON.stringify(c);
export function lireCible(x: unknown): Cible | null {
  try { const c = JSON.parse(String(x)) as Cible; return c && typeof c === 'object' && typeof c.s === 'string' && 'fmpwrasc'.includes(c.k) && c.k.length === 1 ? c : null; } catch { return null; }
}

// ---------- ce que la carte dessine ----------
export type Bouton = { l: string; s?: string; c?: string; u?: string; ok?: 1; play?: 1; a: string }; // c : geste ; u : lien qui ouvre l'app ; a : lu par VoiceOver
export type Vue = {
  m: 'serie' | 'repos' | 'duree' | 'chrono' | 'pause' | 'fini';
  nom: string; sous: string; em?: string; fort?: 1; rec?: 1; img?: string; ico?: 'chrono' | 'pause' | 'fini';
  t0?: number; dur?: string;                                // durée de la séance : t0 = elle tourne (début), dur = figée (pause)
  w?: string; r?: string; sel?: Champ; cw?: string; cr?: string; // pastilles charge et reps, et leurs gestes
  tenir?: string;                                           // « 60 s » à tenir
  gros?: { l: string; a: number; b: number; up?: 1 };       // compte à rebours de a à b ; up : temps qui monte depuis a
  ens?: string; b: Bouton[]; ile: string;                   // ens : la ligne « Ensuite » ; ile : « 3/4 »
};
// v : maintenant ; s : la suite, que l'iPhone montre seul quand l'heure « fin » est passée (repos fini, objectif du chrono atteint)
export type Carte = { v: Vue; s?: Vue; fin?: number; mots?: Record<string, string> }; // mots : ceux du dessin, dans la langue de l'app (hors-app.ts)
export const LIEN_FIN = 'muscu://seance/terminer', LIEN_SEANCE = 'muscu://seance';
// nom : marque le nom d'une séance mis dans une phrase, pour qu'il ne soit jamais traduit (hors-app.ts)
type Ctx = { imgs?: Record<string, string>; now: number; nom?: (s: string) => string };

const valsSet = (r: Row): LSet => { const v = r.vals, o: LSet = {}; if (v.w != null) o.w = v.w; if (v.r != null) o.r = v.r; if (v.sec) o.sec = v.sec; if (v.km) o.km = v.km;
  if (r.kind === 'w') o.wu = true; else if (r.kind !== 'n') o.k = r.kind; if (v.rp) o.rp = v.rp; return o; };

function vueSerie(L: CarteLive, sel0: Champ, c: NonNullable<ReturnType<typeof courant>>, x: Ctx): Vue {
  const e = L.ex[c.i], { mt } = e, u = L.u, base = { s: L.id, i: c.i, e: e.id, n: e.sets.length }, g = rang(c.rows, c.at);
  const next = apresSerie(L, c, x.now).live, suite = courant(next), G = groupe(L.ex, c.i), ss = G.length > 1;
  const prev = c.row.prev, nomS = serieNom(c.rows, c.at);
  const sous = ss ? `superset ${G.indexOf(c.i) + 1} / ${G.length} · ${nomS}` : !suite ? 'dernière série de la séance' : prev ? `${nomS} · la dernière fois ${prevTxt(prev, mt, u)}` : nomS;
  const rep = reposApres(L, c.i, c.row.kind === 'w'), ens = !ss || !suite ? undefined : rep > 0 ? `repos ${mss(rep)}` : suite.i !== c.i ? `${court(L.ex[suite.i].name)}, sans repos` : undefined;
  const ok: Bouton = { l: 'Série faite', ok: 1, c: cible({ k: 'f', ...base, v: valsSet(c.row) }), a: `Série faite, ${serieTxt(c.row, mt, u)}` };
  const v: Vue = { m: 'serie', nom: court(e.name), sous, ...(!suite && !ss ? { fort: 1 as const } : {}), ...(x.imgs?.[e.id] ? { img: x.imgs[e.id] } : {}), ...(ens ? { ens } : {}), t0: L.durBase, b: [ok], ile: g ? `${g.n}/${g.sur}` : 'éch.' };
  if (mt === 'time' || mt === 'dist') return { ...v, m: 'duree', ...(v.img ? {} : { ico: 'chrono' as const }), tenir: serieTxt(c.row, mt, u) };
  const charge = mt !== 'r', vide = !canLog(c.row.vals, mt), sel: Champ = !charge ? 'r' : vide ? 'w' : sel0, lb = u === 'lb', pas = num(lb ? STEP_LB : e.step);
  const d = sel === 'w' ? { m: `−${pas}`, p: `+${pas}`, s: u, a: lb ? 'livres' : 'kilos' } : { m: '−1', p: '+1', s: 'rep', a: 'rep' };
  const milieu: Bouton = vide ? { l: 'Choisir la charge', u: LIEN_SEANCE, a: 'Choisir la charge dans l’appli' } : ok;
  return { ...v, ...(charge ? { w: chargeTxt(c.row.vals.w, mt, u), cw: cible({ k: 'w', ...base }) } : {}), r: repsText({ r: c.row.vals.r ?? 0, ...(c.row.vals.rp ? { rp: c.row.vals.rp } : {}) }), cr: cible({ k: 'r', ...base }), sel,
    b: [{ l: d.m, s: d.s, c: cible({ k: 'm', ...base }), a: `Enlever ${d.m.slice(1)} ${d.a}` }, milieu, { l: d.p, s: d.s, c: cible({ k: 'p', ...base }), a: `Ajouter ${d.p.slice(1)} ${d.a}` }] };
}
function vueRepos(L: CarteLive, rest: CarteRest, c: NonNullable<ReturnType<typeof courant>>, x: Ctx): Vue {
  const e = L.ex[c.i], last = dernier(L.ex), le = last >= 0 ? L.ex[last] : null, g = rang(c.rows, c.at), t = { s: L.id, r: rest.id };
  const G = groupe(L.ex, c.i), change = !!le && last !== c.i, fini = !!le && !aFaire(le, L), n = le ? faites(le) : 0;
  const faite = !le ? '' : le.sets[le.sets.length - 1]?.wu ? 'échauffement fait ✓' : `série ${n} faite ✓`;
  const sous = !change ? faite : fini ? `${court(le!.name, 40)} fini ✓` : G.includes(last) ? `superset ${G.indexOf(c.i) + 1} / ${G.length} · ${serieNom(c.rows, c.at)}` : `${court(le!.name, 40)} · ${faite}`;
  const b = (k: 'a' | 's', l: string, a: string, d?: number): Bouton => ({ l, a, c: cible({ k, ...t, ...(d ? { d } : {}) }) });
  return { m: 'repos', nom: court(e.name), sous, ...(change ? { em: 'Exercice suivant' } : {}), ...(change && fini && le!.rec ? { rec: 1 as const } : {}), ...(x.imgs?.[e.id] ? { img: x.imgs[e.id] } : {}),
    ...(change ? {} : { t0: L.durBase }), gros: { l: 'Repos', a: rest.end - rest.total * 1000, b: rest.end }, ens: `${g ? `Série ${g.n}` : 'Échauffement'} · ${serieTxt(c.row, e.mt, L.u)}`,
    b: [b('a', '−15 s', 'Quinze secondes de repos en moins', -15), b('s', 'Passer', 'Passer le repos'), b('a', '+15 s', 'Quinze secondes de repos en plus', 15)], ile: g ? `${g.n}/${g.sur}` : 'éch.' };
}

// La carte à afficher. null : aucune séance en cours, la carte part tout de suite.
export function carte(E: Etat, x: Ctx): Carte | null {
  const L = E.live; if (!L) return null; const c = courant(L);
  if (L.paused != null) {
    const last = Math.max(0, ...L.ex.flatMap(e => e.sets.map(s => s.t ?? 0)));
    return { v: { m: 'pause', nom: 'Séance en pause', sous: last ? `pas de série depuis ${heure(last)}` : `depuis ${heure(L.paused)}`, ico: 'pause', dur: duree(L.paused - L.durBase),
      ...(c ? { ens: `${court(L.ex[c.i].name, 40)} · ${serieNom(c.rows, c.at)} t’attend` } : {}), b: [{ l: 'Je continue', ok: 1, play: 1, c: cible({ k: 'c', s: L.id, r: L.paused }), a: 'Je continue la séance' }], ile: 'II' } };
  }
  if (!c) { const n = L.ex.reduce((t, e) => t + faites(e), 0);
    return { v: { m: 'fini', nom: n ? 'Toutes tes séries sont faites' : 'Aucune série à faire', sous: `${(x.nom ?? String)(court(L.name, 40))} · ${n} série${n > 1 ? 's' : ''}`, ico: 'fini', t0: L.durBase,
      b: [n ? { l: 'Terminer la séance', ok: 1, u: LIEN_FIN, a: 'Terminer la séance dans l’appli' } : { l: 'Ouvrir la séance', ok: 1, u: LIEN_SEANCE, a: 'Ouvrir la séance' }], ile: '✓' } }; }
  // chrono lancé dans l'app (gainage…) : « Fini » note le temps tenu
  const ch = E.chrono, ci = ch ? (L.ex[ch.i]?.id === ch.exId ? ch.i : L.ex.findIndex(e => e.id === ch.exId && !e.off)) : -1;
  if (ch && ci >= 0) {
    const e = L.ex[ci], rows = lignes(e, L.u, L.light), todo = rows.filter(r => !r.logged), row = todo[ch.idx] ?? todo[0];
    if (row) { const at = rows.indexOf(row), g = rang(rows, at), fin = ch.t0 + ch.goal * 1000;
      const v: Vue = { m: 'chrono', nom: court(e.name), sous: `${serieNom(rows, at)}${ch.goal ? ` · vise ${secTxt(ch.goal)}` : ''}`, ...(x.imgs?.[e.id] ? { img: x.imgs[e.id] } : { ico: 'chrono' as const }), gros: { l: 'Tenu', a: ch.t0, b: 0, up: 1 },
        b: [{ l: 'Fini', ok: 1, c: cible({ k: 'f', s: L.id, i: ci, e: e.id, n: e.sets.length, v: valsSet(row), t0: ch.t0 }), a: 'Fini, noter le temps tenu' }], ile: g ? `${g.n}/${g.sur}` : 'éch.' };
      return ch.goal && fin > x.now ? { v: { ...v, gros: { l: 'Encore', a: ch.t0, b: fin } }, s: { ...v, sous: `${serieNom(rows, at)} · objectif tenu` }, fin } : { v }; }
  }
  const s = vueSerie(L, E.sel, c, x);
  return E.rest && E.rest.end > x.now ? { v: vueRepos(L, E.rest, c, x), s, fin: E.rest.end } : { v: s };
}
