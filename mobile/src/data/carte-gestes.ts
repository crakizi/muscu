// La file des gestes faits depuis l'écran verrouillé (24/12). Règle : une série n'est jamais comptée deux fois ni perdue, même si
// l'iPhone avait fermé l'app. Le chemin d'un appui :
//  1. le téléphone l'écrit tout de suite, avec un numéro unique et l'heure (module natif gestes-seance) ;
//  2. recevoir() le joue sur la copie de la séance (carte.ts) → la carte avance, et une « ordre » part dans la file ;
//  3. le moteur (la page web) reçoit l'ordre avec son numéro et répond ; il garde les numéros déjà joués dans la séance elle-même
//     (carte-inject.ts), donc le renvoyer ne fait rien de plus ;
//  4. accuser() le sort de la file. Une série reste pourtant gardée 24 h et repart à chaque relance de la page : si le téléphone a
//     coupé l'app avant que le moteur ait fini d'écrire, elle revient toute seule.
// Un double appui sur ✓ porte deux numéros mais montre la même étape (même exercice, même nombre de séries notées) : le 2e est ignoré.
// Tout est pur et testé (carte-gestes.test.ts) ; la mémoire du téléphone et le moteur sont branchés dans carte-run.ts.
import { apresSerie, type CarteChrono, type CarteEx, type CarteLive, type CarteRest, type CarteSet, type Cible, courant, ETAT0, type Etat, lignes, lireCible, noter, reposApres } from './carte.ts';
import { afterLog, canLog, isMulti, type Pend, pendOf, type Row, typePending, typeReps } from './seance-rows.ts';
import { stepBy } from './unites.ts';

export type Appui = { id: string; cible: string; at: number };
export type Ordre = { g: string; s: string; at: number } & (
  | { k: 'log'; i: number; e: string; n: number; set: CarteSet; pend: Pend[] | null }
  | { k: 'pend'; i: number; e: string; n: number; pend: Pend[] }
  | { k: 'reprise' });
export type Reponse = { g: string; r: 'ok' | 'deja' | 'fini' | 'absent' | 'attente' };
export type Fichier = { v: 1; etat: Etat; ordres: Ordre[]; vus: string[]; recus: Ordre[]; der: { cle: string; at: number } | null; lance: string | null }; // lance : séance dont la carte a déjà été posée (enlevée à la main, elle ne revient pas)
export const FICHIER0: Fichier = { v: 1, etat: ETAT0, ordres: [], vus: [], recus: [], der: null, lance: null };

const JOUR = 864e5, VUS_MAX = 300, DOUBLE = 10 * 60000;
export const GARDE_RECUS = JOUR, GARDE_ABSENTS = 7 * JOUR;

// fichier relu au lancement : abîmé ou d'une autre version, on garde au moins les séries pas encore envoyées
export function lireFichier(txt: string | null | undefined): Fichier {
  try {
    const f = JSON.parse(txt || 'null') as Partial<Fichier> | null; if (!f || typeof f !== 'object') return FICHIER0;
    const L = <T,>(x: unknown) => (Array.isArray(x) ? x as T[] : []);
    const e = f.v === 1 && f.etat && typeof f.etat === 'object' ? { ...ETAT0, ...f.etat } : ETAT0;
    return { v: 1, etat: e, ordres: L<Ordre>(f.ordres).filter(o => o && o.g && o.s), vus: L<string>(f.vus), recus: L<Ordre>(f.recus).filter(o => o && o.g), der: f.der ?? null, lance: typeof f.lance === 'string' ? f.lance : null };
  } catch { return FICHIER0; }
}

// l'exercice visé : à sa place, sinon là où il a été déplacé ; −1 s'il n'est plus là
function place(ex: CarteEx[], i: number | undefined, id: string | undefined): number { return i != null && ex[i]?.id === id ? i : ex.findIndex(e => e.id === id && !e.off); }
const reprendre = (L: CarteLive, at: number): CarteLive => (L.paused == null ? L : { ...L, paused: null, durBase: L.durBase + Math.max(0, at - L.paused) });
const setPend = (L: CarteLive, i: number, pend: Pend[]): CarteLive => ({ ...L, ex: L.ex.map((e, k) => (k === i ? { ...e, pend } : e)) });

// − / + sur la ligne montrée : les reps (jamais moins de 1 ; rest-pause « 6+3+2 » : la dernière mini-série), ou la charge du cran du matériel
function ajuster(rows: Row[], at: number, champ: 'r' | 'w', dir: 1 | -1, step: number, u: CarteLive['u']): Pend[] {
  const v = rows[at].vals;
  if (champ === 'w') return typePending(rows, at, 'w', stepBy(v.w, u, u === 'lb' ? 5 : step, dir));
  if (isMulti(rows[at].kind) && v.rp && v.rp.length > 1) { const rp = v.rp.slice(); rp[rp.length - 1] = Math.max(1, rp[rp.length - 1] + dir); return typeReps(rows, at, { r: rp.reduce((a, b) => a + b, 0), rp }); }
  return typeReps(rows, at, { r: Math.max(1, (v.r ?? 0) + dir), rp: null });
}

// « ✓ Série faite » / « Fini »
function serieFaite(f: Fichier, g: string, c: Cible, at: number): Fichier {
  const E = f.etat, L = E.live && E.live.id === c.s ? E.live : null, i = L ? place(L.ex, c.i, c.e) : -1, n = c.n ?? 0;
  if (!L || i < 0) { // plus de copie de cette séance (mémoire effacée, exercice retiré) : la série part quand même, avec les valeurs qui étaient affichées
    const cle = `${c.s}/${c.i}/${c.e}/${n}`; if (!c.v || !c.e || (f.der && f.der.cle === cle && at - f.der.at < DOUBLE)) return f;
    const set: CarteSet = { ...c.v, t: at }; if (c.t0) set.sec = tenu(c.t0, at);
    return { ...f, der: { cle, at }, ordres: [...f.ordres, { g, k: 'log', s: c.s, at, i: c.i ?? 0, e: c.e, n, set, pend: null }] };
  }
  const e = L.ex[i]; if (e.sets.length > n) return f; // carte pas encore redessinée : cette série est déjà notée
  let rows = lignes(e, L.u, L.light), k = E.chrono && c.t0 ? rows.findIndex(r => !r.logged && r.idx === E.chrono!.idx) : -1; if (k < 0) k = rows.findIndex(r => !r.logged && (r.kind === 'w') === !!c.v?.wu); if (k < 0) k = rows.findIndex(r => !r.logged); // la ligne affichée : une série de travail ne note jamais l'échauffement d'avant
  if (k >= 0 && c.t0) { rows = lignes({ ...e, pend: typePending(rows, k, 'sec', tenu(c.t0, at)) }, L.u, L.light); }
  let set: CarteSet, pend: Pend[], live: CarteLive;
  if (k >= 0 && canLog(rows[k].vals, e.mt)) ({ set, pend, live } = apresSerie(L, { i, at: k, rows }, at));
  else if (c.v) { set = { ...c.v, t: at }; pend = k >= 0 ? afterLog(rows, k).pend : pendOf(rows); live = noter(L, i, set, pend); } // la ligne a disparu entre-temps : les valeurs affichées
  else return f;
  live = reprendre(live, at);
  const sec = reposApres(L, i, !!set.wu), rest: CarteRest | null = sec > 0 ? { id: at, end: at + sec * 1000, total: sec } : null;
  const ordre: Ordre = { g, k: 'log', s: L.id, at, i, e: e.id, n: e.sets.length, set, pend };
  // les réglages − / + de cette même série sont déjà dans la série notée : inutile de les envoyer
  return { ...f, etat: { live, sel: 'r', rest, chrono: E.chrono?.exId === e.id ? null : E.chrono }, ordres: [...f.ordres.filter(o => !(o.k === 'pend' && o.s === L.id && o.e === e.id && o.n === e.sets.length)), ordre] };
}
const tenu = (t0: number, at: number) => Math.max(1, Math.round((at - t0) / 1000));

function jouer(f: Fichier, a: Appui): Fichier {
  const c = lireCible(a.cible); if (!c) return f; const E = f.etat, L = E.live && E.live.id === c.s ? E.live : null, at = a.at;
  if (c.k === 'f') return serieFaite(f, a.id, c, at);
  if (!L) return f; // réglage d'une séance qui n'est plus là : rien à perdre
  if (c.k === 'c') return L.paused == null ? f : { ...f, etat: { ...E, live: reprendre(L, at) }, ordres: [...f.ordres, { g: a.id, k: 'reprise', s: L.id, at }] };
  if (c.k === 'a' || c.k === 's') { const r = E.rest; if (!r || r.id !== c.r) return f;
    if (c.k === 's') return { ...f, etat: { ...E, rest: null } };
    const end = r.end + (c.d ?? 0) * 1000; if (at >= r.end) return f; // repos déjà fini : la carte montre la série
    return { ...f, etat: { ...E, rest: end <= at ? null : { ...r, end, total: Math.max(15, r.total + (c.d ?? 0)) } } }; }
  const i = place(L.ex, c.i, c.e), e = L.ex[i]; if (!e || e.sets.length !== c.n) return f; // carte d'avant : ignoré
  if (c.k === 'w' || c.k === 'r') return { ...f, etat: { ...E, sel: c.k } };
  const cur = courant(L); if (!cur || cur.i !== i || e.mt === 'time' || e.mt === 'dist') return f;
  const champ = e.mt === 'r' ? 'r' : !canLog(cur.row.vals, e.mt) ? 'w' : E.sel, pend = ajuster(cur.rows, cur.at, champ, c.k === 'p' ? 1 : -1, e.step, L.u);
  return { ...f, etat: { ...E, sel: champ, live: setPend(L, i, pend) }, ordres: [...f.ordres.filter(o => !(o.k === 'pend' && o.s === L.id && o.e === e.id && o.n === c.n)), { g: a.id, k: 'pend', s: L.id, at, i, e: e.id, n: c.n!, pend }] };
}

// Joue les appuis pas encore vus, dans l'ordre où ils ont été faits. Rejouer les mêmes ne change rien.
export function recevoir(f: Fichier, appuis: Appui[]): Fichier {
  const vus = new Set(f.vus), L = appuis.filter(a => a && a.id && !vus.has(a.id) && vus.add(a.id)).sort((a, b) => a.at - b.at); if (!L.length) return f;
  const out = L.reduce(jouer, f); return { ...out, vus: [...f.vus, ...L.map(a => a.id)].slice(-VUS_MAX) };
}

// La séance vient d'être lue dans l'app : on repart d'elle, avec par-dessus les gestes que le moteur n'a pas encore joués
export function rejouer(L: CarteLive, ordres: Ordre[]): CarteLive {
  return ordres.filter(o => o.s === L.id).reduce((x, o) => {
    if (o.k === 'reprise') return reprendre(x, o.at);
    const i = place(x.ex, o.i, o.e), e = x.ex[i]; if (!e) return x;
    if (o.k === 'pend') return e.sets.length === o.n ? setPend(x, i, o.pend) : x;
    return e.sets.some(s => s.t === o.set.t) ? x : noter(reprendre(x, o.at), i, o.set, o.pend);
  }, L);
}
const etape = (L: CarteLive | null) => { const c = L && courant(L); return c ? `${L!.id}/${c.i}/${L!.ex[c.i].sets.length}` : ''; };
export function depuisApp(f: Fichier, x: { live: CarteLive | null; rest: CarteRest | null; chrono: CarteChrono | null }): Fichier {
  const live = x.live ? rejouer(x.live, f.ordres) : null;
  return { ...f, etat: { live, rest: live ? x.rest : null, chrono: live ? x.chrono : null, sel: etape(live) === etape(f.etat.live) ? f.etat.sel : 'r' } };
}

// ce qu'il faut envoyer au moteur ; relance : la page web vient de se recharger, les séries des dernières 24 h repartent aussi
export function aEnvoyer(f: Fichier, relance: boolean): Ordre[] { return relance ? [...f.recus, ...f.ordres] : f.ordres; }
export function accuser(f: Fichier, rep: Reponse[], now: number): Fichier {
  const R = new Map(rep.map(x => [x.g, x.r])), joue = (o: Ordre) => { const r = R.get(o.g); return r === 'ok' || r === 'deja' || r === 'fini'; };
  const sortis = f.ordres.filter(joue), reste = f.ordres.filter(o => !joue(o) && !(R.get(o.g) === 'absent' && now - o.at > GARDE_ABSENTS)); // absent : séance abandonnée (ou pas encore chargée)
  const recus = [...f.recus, ...sortis.filter(o => o.k === 'log')].filter(o => now - o.at < GARDE_RECUS);
  return sortis.length || reste.length !== f.ordres.length || recus.length !== f.recus.length ? { ...f, ordres: reste, recus } : f;
}
