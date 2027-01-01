// Ce que montre chaque widget (planches 7 à 10 du 24/12) selon tes données et l'heure. Règles pures, testées (widgets-donnees.test.ts).
// Un widget est dessiné hors de l'app : tout lui arrive en textes prêts. Il se redessine seul à minuit, même si l'app n'est pas ouverte :
// on prépare donc plusieurs « moments » (maintenant, demain, lundi…), chacun avec son heure.
// Jamais de « null » ici : le téléphone ne sait pas l'enregistrer, tout le widget serait perdu (sansVide).
import { chargeTxt, court } from './carte.ts';
import type { Mt } from './measure.ts';
import { num, type Unit } from './unites.ts';

export type Brut = {
  jour: string; u: Unit; mode: 'both' | 'nutri' | 'muscu'; live: { n: string; t0: number } | null; fait: { n: string; min: number } | null; jours: string[];
  prog: { days: number; rest: number; seances: { n: string; nb: number; min: number; ex: { n: string; mt: Mt; w: number }[] }[] } | null;
  course: { j: string; km: number; sec: number }[];
  nutri: { n: number; kcal: number; p: number; c: number; f: number; T: { j: string; kcal: number; p: number; c: number; f: number; type: string }[] } | null;
  frigo: { n: number; l: { n: string; e: string }[] } | null; recettes: { n: string; kcal: number; p: number; have: number; tot: number; fit: number }[];
  amis: { n: number; l: { n: string; s: string }[] } | null;
};
export type W = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
// nom de chaque widget dans app.json ; l'iPhone retient ce nom : ne plus le changer une fois l'app installée
export const NOMS: Record<W, string> = { A: 'Aujourdhui', B: 'MaSerie', C: 'Course', D: 'Calories', E: 'AjoutRapide', F: 'RepasConseille', G: 'MesAmis', H: 'MonFrigo' };

export type Vide = { ico: string; t: string; s: string; b?: string }; // rien à montrer : un mot utile, et au plus un bouton
export type Verre = { id: string; at: number };
type Commun = { w: W; u: string; vide?: Vide; mots?: Record<string, string> }; // u : ce qu'ouvre un toucher sur le widget ; mots : hors-app.ts
export type Props = Commun & {
  seances?: { n: string; s: string; u: string; ex: [string, string][]; plus: string }[]; i?: number;                 // A
  n?: string; s?: string; on?: boolean[]; bas?: string; part?: number;                                                 // B, C, D
  der?: string; mac?: { l: string; v: number; t: string }[]; haut?: string; type?: string; bouton?: string;            // C, D
  eau?: number; q?: Verre[];                                                                                           // E
  repas?: { n: string; s: string; ok: boolean }[]; quand?: string;                                                     // F
  l?: { a: string; b: string }[]; nb?: number;                                                                         // G, H
};
export type Moment = { at: number; props: Props };

// ---------- dates ----------
const deux = (n: number) => String(n).padStart(2, '0');
export const cleJour = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`; };
const midi = (k: string) => { const [a, m, j] = k.split('-').map(Number); return new Date(a, m - 1, j, 12).getTime(); };
const jourPlus = (k: string, n: number) => { const [a, m, j] = k.split('-').map(Number); return cleJour(new Date(a, m - 1, j + n, 12).getTime()); };
const minuit = (k: string, h = 0) => { const [a, m, j] = k.split('-').map(Number); return new Date(a, m - 1, j, h).getTime(); };
export const ecart = (a: string, b: string) => Math.round((midi(b) - midi(a)) / 864e5);
const lundi = (k: string) => jourPlus(k, -((new Date(midi(k)).getDay() + 6) % 7));
const heure = (t: number) => { const d = new Date(t); return `${d.getHours()}:${deux(d.getMinutes())}`; };
const mille = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' '); // espace fine insécable : 2 600
const pl = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// Semaines d'affilée avec au moins une séance. La semaine en cours ne casse rien tant qu'elle n'est pas finie.
export function semaines(jours: string[], auj: string): number {
  const S = new Set(jours.map(lundi)); let k = lundi(auj), n = 0; if (!S.has(k)) k = jourPlus(k, -7); while (S.has(k)) { n++; k = jourPlus(k, -7); } return n;
}

const LIEN = { commencer: (n: string) => `muscu://commencer/${encodeURIComponent(n)}`, seance: 'muscu://seance', progres: 'muscu://progres', onglet: 'muscu://commencer', programme: 'muscu://programme', nutrition: 'muscu://nutrition', ajout: 'muscu://ajout', recettes: 'muscu://recettes', cuisine: 'muscu://cuisine', amis: 'muscu://amis' };
const TYPES: Record<string, string> = { muscu: 'jour de séance', sport: 'jour de sport', cardio: 'jour de cardio', repos: 'jour de repos' };
const ETEINTE: Vide = { ico: 'fork.knife', t: 'Active la nutrition', s: 'pour voir tes calories ici', b: 'Activer' };
const AUTO = 5 * 36e5; // une séance oubliée se ferme toute seule après 5 h (règle de l'app)

type Nom = (s: string) => string; // marque un nom (séance, aliment, ami) mis dans une phrase : jamais traduit (hors-app.ts)
const detail = (s: { nb: number; min: number }) => `${pl(s.nb, 'exo')}${s.min ? ` · ${s.min} min` : ''}`;
function aujourdhui(B: Brut, at: number, nom: Nom): Props {
  const k = cleJour(at), d = ecart(B.jour, k), P = B.prog, x = (vide: Vide, u: string): Props => ({ w: 'A', u, vide });
  if (B.live && at < B.live.t0 + AUTO) return x({ ico: 'play', t: 'Séance en cours', s: `${nom(court(B.live.n, 30))} · depuis ${heure(B.live.t0)}`, b: 'Reprendre' }, LIEN.seance);
  if (!P) return x({ ico: 'dumbbell', t: 'Pas encore de programme', s: '2 minutes suffisent', b: 'Choisir' }, LIEN.programme);
  const nx = P.seances[0], r = P.rest - d; // r : jours de repos avant la prochaine séance (jours fixes) ; dans l'ordre : toujours 0
  const suite = r === 1 ? `demain : ${nom(nx.n)}` : r > 1 ? `${nom(nx.n)}, dans ${r} j` : `ensuite : ${nom(nx.n)}`;
  if (d === 0 && B.fait) return x({ ico: 'checkmark', t: `${nom(court(B.fait.n, 26))}, c’est fait`, s: `${B.fait.min ? `${B.fait.min} min · ` : ''}${r > 1 ? 'demain : repos' : suite}` }, LIEN.progres);
  if (r > 0) return x({ ico: 'moon', t: 'Repos aujourd’hui', s: r === 1 ? `Demain : ${nom(nx.n)}, ${pl(nx.nb, 'exo')}` : `Prochaine : ${nom(nx.n)}, dans ${r} j` }, LIEN.onglet);
  return { w: 'A', u: LIEN.commencer(nx.n), i: 0, seances: P.seances.map(s => ({ n: court(s.n, 40), s: detail(s), u: LIEN.commencer(s.n),
    ex: s.ex.map(e => [court(e.n, 40), e.w > 0 && (e.mt === 'wr' || e.mt === 'lest' || e.mt === 'assist') ? chargeTxt(e.w, e.mt, B.u) : ''] as [string, string]), plus: s.nb > s.ex.length ? `+ ${pl(s.nb - s.ex.length, 'exercice')}` : '' })) };
}
function maSerie(B: Brut, at: number): Props {
  const k = cleJour(at), L = lundi(k), J = new Set(B.jours), on = Array.from({ length: 7 }, (_, i) => J.has(jourPlus(L, i))), n = semaines(B.jours, k), f = on.filter(Boolean).length, but = B.prog?.days ?? 0;
  return { w: 'B', u: LIEN.progres, n: String(n), s: n ? `semaine${n > 1 ? 's' : ''} d’affilée` : 'C’est parti !', on, bas: but ? `${f} / ${but} cette semaine` : `${pl(f, 'séance')} cette semaine`, part: but ? Math.min(1, f / but) : 0 };
}
function course(B: Brut, at: number): Props {
  const L = lundi(cleJour(at)), S = B.course.filter(c => c.j >= L), km = S.reduce((t, c) => t + c.km, 0), c = B.course[0];
  if (!c) return { w: 'C', u: LIEN.onglet, vide: { ico: 'figure.run', t: 'Pas encore couru', s: 'Tes km de la semaine ici', b: 'Courir' } };
  const al = c.sec > 0 ? Math.round(c.sec / c.km) : 0, r = (x: number) => num(Math.round(x * 10) / 10);
  return { w: 'C', u: LIEN.onglet, n: r(km), s: 'km cette semaine', der: `${r(c.km)} km${al ? ` · ${Math.floor(al / 60)}:${deux(al % 60)}/km` : ''}` };
}
function calories(B: Brut, at: number): Props {
  const k = cleJour(at), N = B.nutri; if (!N) return { w: 'D', u: LIEN.nutrition, vide: ETEINTE };
  const T = N.T.find(x => x.j === k) ?? N.T[N.T.length - 1], ici = k === B.jour && N.n > 0, e = ici ? N : { kcal: 0, p: 0, c: 0, f: 0 }, reste = Math.round(T.kcal - e.kcal);
  const m = (l: string, v: number, b: number) => ({ l, v: b > 0 ? Math.min(1, v / b) : 0, t: `${Math.round(v)}/${Math.round(b)}` });
  return { w: 'D', u: ici ? LIEN.nutrition : LIEN.ajout, n: reste < 0 ? `+ ${mille(-reste)}` : mille(reste), s: !ici ? 'kcal pour aujourd’hui' : reste < 0 ? 'kcal au-dessus' : 'kcal restantes', part: T.kcal > 0 ? Math.min(1, e.kcal / T.kcal) : 0,
    haut: `${mille(e.kcal)} / ${mille(T.kcal)} kcal`, type: TYPES[T.type] ?? '', mac: [m('P', e.p, T.p), m('G', e.c, T.c), m('L', e.f, T.f)], ...(ici ? {} : { bouton: 'Premier repas' }) };
}
export const VERRE = 250;
function ajout(B: Brut, at: number, eau: Record<string, number>): Props { return B.nutri ? { w: 'E', u: LIEN.ajout, eau: eau[cleJour(at)] ?? 0, q: [] } : { w: 'E', u: LIEN.nutrition, vide: ETEINTE }; }
function repas(B: Brut, at: number): Props {
  const N = B.nutri, k = cleJour(at), T = N?.T.find(x => x.j === k); if (!N) return { w: 'F', u: LIEN.nutrition, vide: ETEINTE };
  const reste = T ? T.kcal - (k === B.jour ? N.kcal : 0) : null;
  if (k === B.jour && reste != null && N.n > 0 && reste < 150) return { w: 'F', u: LIEN.nutrition, vide: { ico: 'checkmark', t: 'Tes repas sont notés', s: 'Une idée demain matin' } };
  if (!B.recettes.length) return { w: 'F', u: LIEN.recettes, vide: { ico: 'book', t: 'Pas encore de recette', s: 'Garde-en une, elle viendra ici', b: 'Ajouter' } };
  return { w: 'F', u: LIEN.recettes, i: 0, quand: new Date(at).getHours() < 15 ? 'Déjeuner conseillé' : 'Dîner conseillé', repas: B.recettes.map(r => ({ n: court(r.n, 50), s: `${mille(r.kcal)} kcal · ${r.p} g prot.`, ok: reste != null && r.kcal <= reste })) };
}
function frigo(B: Brut, at: number, nom: Nom): Props {
  const F = B.frigo, k = cleJour(at); if (!F) return { w: 'H', u: LIEN.nutrition, vide: { ...ETEINTE, s: 'pour suivre ton frigo ici' } };
  if (!F.n) return { w: 'H', u: LIEN.cuisine, vide: { ico: 'refrigerator', t: 'Ton frigo est vide', s: 'Ajoute ce que tu as', b: 'Ajouter' } };
  const L = F.l.map(x => ({ n: x.n, d: ecart(k, x.e) })), V = L.filter(x => x.d <= 3), p = L[0];
  if (!V.length) return { w: 'H', u: LIEN.cuisine, vide: { ico: 'checkmark', t: 'Rien à finir vite', s: p ? `Prochain : ${nom(court(p.n, 20))}, dans ${p.d} j` : 'Ajoute une date à tes aliments' } };
  return { w: 'H', u: LIEN.recettes, l: V.slice(0, 3).map(x => ({ a: court(x.n, 30), b: x.d < 0 ? 'périmé' : x.d === 0 ? 'auj.' : x.d === 1 ? 'demain' : `${x.d} j` })), nb: V.length };
}
function amis(B: Brut, at: number, nom: Nom): Props {
  const A = B.amis; if (!A || !A.n) return { w: 'G', u: LIEN.amis, vide: { ico: 'person.2', t: 'Invite un ami', s: 'pour voir ses séances', b: 'Inviter' } };
  const L = cleJour(at) === B.jour ? A.l : [], qui = [...new Set(L.map(x => x.n))]; if (!L.length) return { w: 'G', u: LIEN.amis, vide: { ico: 'person.2', t: 'Personne pour l’instant', s: 'À toi d’ouvrir la journée' } };
  return { w: 'G', u: LIEN.amis, nb: qui.length, n: qui.length > 1 ? `${qui.length} amis se sont entraînés` : `${nom(court(qui[0], 14))} a fait sa séance`, l: qui.slice(0, 3).map(n => ({ a: court(n, 16), b: court(L.find(x => x.n === n)!.s, 24) })) };
}
export function vue(w: W, B: Brut, at: number, eau: Record<string, number> = {}, nom: Nom = s => s): Props {
  return w === 'A' ? aujourdhui(B, at, nom) : w === 'B' ? maSerie(B, at) : w === 'C' ? course(B, at) : w === 'D' ? calories(B, at) : w === 'E' ? ajout(B, at, eau) : w === 'F' ? repas(B, at) : w === 'G' ? amis(B, at, nom) : frigo(B, at, nom);
}
// les moments préparés : maintenant, puis chaque minuit utile (et 15 h pour le repas conseillé, la fin d'une séance oubliée)
const JOURS: Record<W, number> = { A: 3, B: 7, C: 7, D: 2, E: 3, F: 2, G: 1, H: 5 };
export function moments(w: W, B: Brut, now: number, eau: Record<string, number> = {}, nom?: Nom): Moment[] {
  const k = cleJour(now), T = [now]; for (let i = 1; i <= JOURS[w]; i++) T.push(minuit(jourPlus(k, i)));
  if (w === 'A' && B.live) T.push(B.live.t0 + AUTO); if (w === 'F') for (let i = 0; i < 2; i++) T.push(minuit(jourPlus(k, i), 15));
  const out: Moment[] = []; let av = '';
  for (const at of [...new Set(T)].filter(t => t >= now).sort((a, b) => a - b)) { const props = sansVide(vue(w, B, at, eau, nom)), x = JSON.stringify(props); if (x !== av || w === 'E') out.push({ at, props }); av = x; } // rien de changé : pas de moment en plus
  return out;
}
export const sansVide = <T,>(x: T): T => JSON.parse(JSON.stringify(x, (_, v) => (v === null ? undefined : v))) as T;

// ---------- ce qu'on a touché dans un widget ----------
// « + 250 ml » : chaque verre porte un numéro ; relu deux fois, il ne compte qu'une. Gardé par jour sur le téléphone (30 jours).
export type Eau = { jours: Record<string, number>; vus: string[] };
export const EAU0: Eau = { jours: {}, vus: [] };
export function lireEau(txt: string | null | undefined): Eau { try { const e = JSON.parse(txt || 'null') as Eau | null; return e && typeof e.jours === 'object' && e.jours && Array.isArray(e.vus) ? e : EAU0; } catch { return EAU0; } }
export function boire(e: Eau, L: { props: Props }[], now: number): Eau {
  const vus = new Set(e.vus), Q = L.flatMap(m => m.props.q ?? []).filter(v => v && v.id && !vus.has(v.id) && vus.add(v.id)); if (!Q.length) return e;
  const jours = { ...e.jours }; for (const v of Q) { const k = cleJour(v.at); jours[k] = (jours[k] ?? 0) + VERRE; }
  const vieux = jourPlus(cleJour(now), -30); for (const k of Object.keys(jours)) if (k < vieux) delete jours[k];
  return { jours, vus: [...e.vus, ...Q.map(v => v.id)].slice(-200) };
}
// « Changer » et « Une autre » : le choix reste quand l'app remet le widget à jour, tant que la liste est la même
export function garderChoix(neuf: Moment[], avant: { props: Props }[], now: number): Moment[] {
  const nom = (p: Props) => JSON.stringify((p.seances ?? p.repas ?? []).map(x => x.n)), a = avant.find(m => m.props.i); if (!a || !neuf.length || nom(a.props) !== nom(neuf[0].props)) return neuf;
  const k = cleJour(now); return neuf.map(m => (cleJour(m.at) === k && nom(m.props) === nom(a.props) ? { ...m, props: { ...m.props, i: a.props.i } } : m));
}
