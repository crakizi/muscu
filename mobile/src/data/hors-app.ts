// Langues de la carte de séance et des widgets (01/01/2027). Ils sont dessinés hors de l'app, qui ne peut plus rien traduire là-bas :
// tout part donc déjà traduit. Deux sortes de textes : ceux des données (carte.ts, widgets-donnees.ts), traduits un par un ici, et les
// mots écrits dans le dessin lui-même, envoyés dans « mots » (le dessin les lit avec x('Commencer')). En français : rien ne change.
// Jamais traduits : les liens, les gestes, le nom d'une séance, d'une recette, d'un aliment ou d'un ami (ce que la personne a écrit).
// Contrôle : hors-app.test.ts dessine tout dans une fausse langue et refuse un seul mot resté en français.
import type { Carte } from './carte.ts';
import type { Props, W } from './widgets-donnees.ts';

export type Tr = (s: string) => string;
// Un nom écrit par la personne, au milieu d'une phrase (« Jambes · 12 séries », « demain : Dos ») : marqué par nomPropre quand la phrase
// est fabriquée, remplacé par un signe pendant la traduction, remis ensuite. Une séance « Course » ne devient donc jamais « Running ».
const A = '\uE000', Z = '\uE001';
export const nomPropre = (s: string) => A + s + Z;
const autour = (tr: Tr): Tr => s => { if (!s.includes(A)) return tr(s); const N: string[] = [], x = s.replace(/\uE000([^\uE001]*)\uE001/g, (_, n: string) => String.fromCharCode(0xe010 + N.push(n) - 1)); return tr(x).replace(/[\uE010-\uE01F]/g, c => N[c.charCodeAt(0) - 0xe010] ?? ''); };
export type Mots = Record<string, string>;
export const MOTS_CARTE = ['Ensuite', 'Reprise', 'reps', 'record', 'Charge', 'Toucher pour changer avec moins et plus'];
const COMMUNS = ['Aujourd’hui'];
export const MOTS_W: Record<W, string[]> = {
  A: ['Commencer', 'Changer', 'Changer de séance'], B: ['sem.'], C: ['Course', 'Dernière fois', 'Courir'],
  D: ['Calories', 'Calories cachées sur l’écran verrouillé', 'Protéines', 'Glucides', 'Lipides', '+ Repas', 'Ajouter un repas'],
  E: ['Repas', 'Photo', 'Code', 'Dire', 'Ajouter un repas en photo', 'Scanner un code-barres', 'Dire ce que tu as mangé', 'Ajouter un verre d’eau', 'd’eau aujourd’hui'],
  F: ['Repas conseillé', 'Rentre dans ce qu’il te reste', 'Voir', 'Voir les recettes', 'Une autre', 'Une autre idée'], G: ['Mes amis', 'aujourd’hui', 'Voir'], H: ['À finir vite', 'Idée de recette'],
};
const FIXES = new Set(['c', 'u', 'cw', 'cr', 'img', 'ico', 'm', 'sel', 'q', 'ile', 'mac']);
function passe<T>(x: T, tr: Tr): T {
  if (typeof x === 'string') return tr(x) as T; if (Array.isArray(x)) return x.map(y => passe(y, tr)) as T; if (!x || typeof x !== 'object') return x;
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, FIXES.has(k) ? v : passe(v, tr)])) as T;
}
const mots = (L: string[], tr: Tr): Mots => Object.fromEntries(L.map(s => [s, tr(s)]));

export function carteDans(c: Carte, tr: Tr | null): Carte { const t = autour(tr ?? (s => s)); return tr ? { ...passe(c, t), mots: mots(MOTS_CARTE, tr) } : passe(c, t); }
// jours : les 7 initiales, lundi d'abord ; dec : la virgule des nombres écrits par le dessin (0,75 L)
export function widgetDans(p: Props, tr: Tr | null, o: { jours?: string; dec?: string } = {}): Props {
  const q = passe(p, autour(tr ?? (s => s))); if (!tr) return q;
  q.w = p.w; q.seances?.forEach((s, i) => { s.n = p.seances![i].n; s.ex.forEach((e, k) => { e[0] = p.seances![i].ex[k][0]; }); }); // noms : tels quels (ceux des exercices arrivent déjà traduits)
  q.repas?.forEach((r, i) => { r.n = p.repas![i].n; }); if (p.w === 'G' || p.w === 'H') q.l?.forEach((x, i) => { x.a = p.l![i].a; if (p.w === 'G') x.b = p.l![i].b; });
  return { ...q, mots: { ...mots([...COMMUNS, ...MOTS_W[p.w]], tr), ...(o.jours ? { jours: o.jours } : {}), ...(o.dec ? { dec: o.dec } : {}) } };
}
