// LES CARTES QUI RACONTENT LA SÉANCE (24/12/2026) : la tour, le K.O., le monstre, la une, l'avis de recherche. Règles et textes, sans aucun dessin.
// Même code que l'app web, dev/src/cartetirage.js (dev/testcartes.py et cartes-tirage.test.ts jouent les mêmes cas des deux côtés).
//  · K.O. et avis de recherche : seulement avec un vrai record (tous les temps). Tour : seulement avec un total de charge. Une et monstre : toujours.
//  · Le hasard choisit seulement le style, rien n'est à acheter. Tirage stable (même séance = même carte), jamais deux fois de suite le même style.
//  · Textes : valables pour tout le monde, jamais moqueurs ; ton fier, court et crédible (Vuthy, 24/12 : pas de blagues).
import { type Card, crBig, crDur, type CrData, crFigs, crN, type CrOpt, crPl, crRecCard, type CrRec, crRecords, crSesCard, crStep, crTotal, crTotals, crVol, type Style } from './cartes.ts';

export type Tirage = { k: Style | 'couv'; t?: string; p?: string }; // style, titre (ou texte principal), phrase ; 'couv' = la couverture
// MISES DE CÔTÉ (24/12/2026) : tour, K.O., une, avis, monstre et leur dessin « le Disque ». Vuthy ne garde que la couverture ; à revoir avec lui au
// design général. C'est le seul réglage : éteint, aucune ne sort dans l'app (web et iPhone).
export const ctMisDeCote = { montrer: false };

// ---------- hasard stable ----------
export function ctHash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; }
// un texte de la réserve : pas encore vu ; si tous ont servi, le plus ancien. used = textes déjà sortis, le plus récent à la fin
export function ctPick(ids: string[], seed: string, used: (string | undefined)[]) {
  const L = [...ids].sort((a, b) => ctHash(seed + a) - ctHash(seed + b) || (a < b ? -1 : 1)), last = (id: string) => used.lastIndexOf(id);
  return L.reduce((a, b) => (last(b) < last(a) ? b : a));
}

// ---------- la tour : le total exact en objets ----------
// Poids et sources : docs/domaines/muscu-cartes-poids.md. En livres, l'objet d'appoint est le ballon (1 lb) ; en kilos, le litre d'eau (1 kg).
type Obj = [string, number, string, string];
const CT_OBJ: Obj[] = [['baleine', 100000, 'baleine bleue', 'baleines bleues'], ['elephant', 6000, 'éléphant', 'éléphants'], ['hippo', 1500, 'hippopotame', 'hippopotames'], ['girafe', 1190, 'girafe', 'girafes'],
  ['vache', 680, 'vache', 'vaches'], ['piano', 480, 'piano à queue', 'pianos à queue'], ['lion', 190, 'lion', 'lions'], ['panda', 110, 'panda', 'pandas'], ['kangourou', 60, 'kangourou', 'kangourous'],
  ['valise', 23, 'valise pleine', 'valises pleines'], ['bowling', 7, 'boule de bowling', 'boules de bowling'], ['chat', 4, 'chat', 'chats']];
export function ctTour(total: number, lb: boolean | undefined, seed: string) {
  const O: Obj[] = CT_OBJ.map(([id, kg, a, b]) => [id, lb ? Math.round(kg / 0.45359237) : kg, a, b] as Obj).concat([lb ? ['ballon', 1, 'ballon de foot', 'ballons de foot'] : ['eau', 1, 'litre d’eau', 'litres d’eau']]);
  const tot = Math.round(total); if (!(tot > 0)) return []; let best: [Obj, number][] = [], bs = Infinity;
  for (let k = 0; k < 600; k++) { // 600 tours possibles : on garde la plus simple à dessiner (3 à 5 sortes d'objets, peu d'exemplaires)
    const T: [Obj, number][] = []; let r = tot, from = 0;
    while (r > 0) {
      const fit = O.map((o, i) => i).filter(i => i >= from && O[i][1] <= r), i = T.length < 4 ? fit[ctHash(`${seed}/${k}/${T.length}`) % Math.min(4, fit.length)] : fit[0], w = O[i][1];
      const n = Math.floor(r / w); T.push([O[i], n]); r -= n * w; from = i + 1;
    }
    const sc = T.reduce((a, [, n]) => a + n, 0) + (T.length > 5 ? (T.length - 5) * 60 : T.length < 3 ? 6 : 0) + Math.max(0, ...T.map(x => x[1] - 4)) * 4 + ctHash(seed + T.map(x => x[0][0] + x[1]).join()) % 9; // un peu de hasard : le même total ne donne pas toujours la même tour
    if (sc < bs) { bs = sc; best = T; }
  }
  return best.map(([o, n]) => ({ id: o[0], n, w: `${crBig(n * o[1])} ${lb ? 'lb' : 'kg'}`, txt: `${n > 999 ? crBig(n) : n} ${n > 1 ? o[3] : o[2]}` })); // du plus lourd (en bas) au plus léger
}
const ctEt = (L: string[]) => (L.length > 1 ? `${L.slice(0, -1).join(', ')} et ${L[L.length - 1]}` : L[0] || '');

// ---------- le K.O. ----------
export function ctIlYa(from: number | null | undefined, to: number) {
  if (!from) return 'la dernière fois'; const m = (t: number) => { const x = new Date(t); x.setHours(12, 0, 0, 0); return x.getTime(); }, j = Math.round((m(to) - m(from)) / 864e5);
  return j < 1 ? 'plus tôt dans la journée' : j === 1 ? 'hier' : j < 14 ? `il y a ${j} jours` : j < 61 ? `il y a ${Math.floor(j / 7)} semaines` : j < 365 ? `il y a ${Math.floor(j / 30.44)} mois` : `il y a ${crPl(Math.floor(j / 365), 'an')}`;
}
const CT_KO: Record<string, string> = {
  a: 'J’ai battu quelqu’un de coriace : moi, {q}.', b: 'Match du jour : moi contre moi, {q}.', c: 'Revanche gagnée contre moi, {q}.', d: 'Je fais mieux que moi, {q}.', e: 'Mon adversaire du jour : moi, {q}.', f: 'Moi contre moi, {q}. C’est gagné.',
};

// ---------- l'avis de recherche ----------
const CT_PRIME: Record<string, string> = {
  a: 'tout mon respect', b: 'une revanche', c: 'une séance ensemble', d: 'le prochain record à battre', e: 'une place à l’entraînement', f: 'mes félicitations',
};

// ---------- le monstre du jour ----------
const CT_GRP: Record<string, string> = { Pectoraux: 'pecs', 'Dos – largeur': 'dos', 'Dos – épaisseur': 'dos', Lombaires: 'dos', Trapèzes: 'dos', 'Épaules avant': 'epaules', 'Épaules latérales': 'epaules', 'Épaules arrière': 'epaules', 'Coiffe des rotateurs': 'epaules',
  Biceps: 'biceps', 'Avant-bras': 'biceps', Triceps: 'triceps', Abdos: 'abdos', Quadriceps: 'jambes', Ischios: 'jambes', Fessiers: 'jambes', Mollets: 'jambes', Adducteurs: 'jambes' };
// groupe : début de nom possible, « N séries de … », ce que le monstre y gagne
const CT_MON: Record<string, [string[], string, string]> = {
  pecs: [['Pecto', 'Thora'], 'de pectoraux', 'un torse d’acier'], dos: [['Dorso', 'Verté'], 'de dos', 'un dos géant'], epaules: [['Delto', 'Épaulo'], 'd’épaules', 'des épaules de montagne'], biceps: [['Bicé', 'Brasso'], 'de biceps', 'des bras d’acier'],
  triceps: [['Tricé', 'Coudo'], 'de triceps', 'des bras de granit'], abdos: [['Abdo', 'Gaino'], 'd’abdos', 'un ventre en carapace'], jambes: [['Cuisso', 'Jambo'], 'de jambes', 'des jambes de géant'], corps: [['Muscu', 'Fonto'], '', 'un peu de tout'],
};
const CT_FIN = ['zor', 'nax', 'tonic', 'max', 'saure', 'lune', 'volt', 'gong', 'rama', 'tor', 'rion', 'titan', 'roc', 'vax', 'dral', 'comète'];
export function ctMuscles(d: CrData) { // groupes travaillés, le plus travaillé d'abord
  const n: Record<string, number> = {}; (d.ex || []).forEach(e => { const G = new Set((e.mus || []).map(m => CT_GRP[m]).filter(Boolean)); G.forEach(g => { n[g] = (n[g] || 0) + (e.sets || []).length; }); });
  return Object.keys(n).filter(g => n[g] > 0).sort((a, b) => n[b] - n[a] || (a < b ? -1 : 1)).map(g => ({ g, n: n[g] }));
}

// ---------- la une du journal ----------
// {c} charge du record, {n} numéro de séance, {t} total soulevé, {s} séries, {x} exercices, {d} durée, {g} muscles du jour
const CT_TITRES: Record<string, string> = {
  // record avec une charge visible
  c1: '{c} : record confirmé', c2: '{c} : du jamais vu', c3: '{c}, une première', c4: '{c} : l’ancien record est battu', c5: '{c}, et ce n’est pas fini', c6: 'La barre des {c} est franchie',
  // record
  r1: 'Un record vient de tomber', r2: 'Nouveau record à l’entraînement', r3: 'L’ancien record est battu', r4: 'Record battu, la suite s’écrit', r5: 'Un record de plus', r6: 'Le travail a payé', r7: 'Une marque jamais atteinte',
  // toute première séance
  p1: 'Première séance : tout commence ici', p2: 'Numéro 1 : une histoire à suivre', p3: 'Naissance d’une habitude', p4: 'Jour 1 : le premier pas est fait',
  // séance anniversaire
  e1: 'Déjà {n} séances', e2: 'Cap des {n} séances franchi', e3: '{n} séances, et l’histoire continue', e4: '{n} séances : la régularité fait la une', e5: '{n} fois au rendez-vous',
  // total visible
  t1: '{t} en une séance', t2: '{t} au compteur', t3: '{t} : le total du jour',
  // séries, exercices, durée, muscles
  s1: '{s}, du début à la fin', s2: '{s} au compteur', s3: '{x} au programme, mission accomplie', d1: '{d} de travail', d2: 'Une séance de {d}', g1: 'Spécial {g}', g2: '{g} au programme', g3: 'Priorité du jour : {g}',
  // toujours vrai
  a1: 'Rendez-vous tenu', a2: 'Le travail continue', a3: 'La régularité fait la différence', a4: 'Une séance de plus', a5: 'Présence confirmée', a6: 'Mission accomplie', a7: 'Constance : le mot du jour', a8: 'Parole tenue', a9: 'Encore une séance au compteur', a10: 'Un jour utile',
  a11: 'Le rythme tient', a12: 'La séance a bien eu lieu', a13: 'Rien n’a été laissé au hasard', a14: 'L’effort du jour, en détail',
};
const CT_PHRASES: Record<string, string> = {
  a: 'La suite au prochain numéro.', b: 'Le prochain rendez-vous est déjà dans les esprits.', c: 'Une page de plus dans le carnet.', d: 'Le carnet d’entraînement fait foi.', e: 'Chaque série compte.', f: 'Le repos est mérité.', g: 'Tout est noté, rien n’est oublié.', h: 'Une étape après l’autre.', i: 'Le plus dur est fait : venir.',
  j: 'La progression se construit ainsi.', k: 'À suivre dès la prochaine séance.', l: 'Le compte y est.', m: 'Un effort après l’autre.', n: 'La régularité reste la meilleure alliée.', o: 'La récupération commence maintenant.', p: 'Les chiffres parlent d’eux-mêmes.', q: 'Du travail, et rien d’autre.', r: 'L’essentiel est là.',
};
type Faits = { c: string; n: number; t: string; s: string; x: string; d: string; g: string; rec: boolean };
function ctFaits(d: CrData, R: CrRec | undefined, o: CrOpt): Faits {
  const T = crTotals(d.ex), tot = crTotal(T, d.lb), m = ctMuscles(d)[0], B = R && crRecCard(R, o, d.lb), G: Record<string, string> = { pecs: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', abdos: 'Abdos', jambes: 'Jambes' };
  const c = B && B.old && (R!.kind === 'charge' || R!.kind === 'one') && R!.mt !== 'assist' && R!.mt !== 'lest' && /^(kg|lb) ×/.test(B.unit) ? `${B.big} ${B.unit.slice(0, 2)}` : ''; // charge vraiment soulevée et visible
  return { c, n: d.n, t: tot && tot.load && !o.hide ? `${tot.v} ${d.lb ? 'lb' : 'kg'}` : '', s: crPl(T.sets, 'série'), x: crPl(T.ex, 'exercice'), d: crDur(d.durMs), g: m ? G[m.g] : '', rec: !!R };
}
function ctTitres(f: Faits) { // la réserve qui va avec cette séance
  const fam = (p: string) => Object.keys(CT_TITRES).filter(k => new RegExp(`^${p}\\d`).test(k));
  if (f.n === 1) return fam('p'); if (f.rec) return (f.c ? fam('c') : []).concat(fam('r')); if (crStep(f.n)) return fam('e');
  return fam('a').concat(f.t ? fam('t') : [], fam('s'), f.d ? fam('d') : [], f.g ? fam('g') : []);
}
const ctMet = (s: string, f: Faits) => s.replace(/\{(\w)\}/g, (_, k: keyof Faits) => String(f[k]));

// ---------- le tirage ----------
const ctGold = (d: CrData) => crRecords(d).find(r => r.medal === 'gold' && !!r.before); // vrai record : tous les temps, avec un « avant »
export function ctStyles(d: CrData): Style[] {
  const T = crTotals(d.ex); if (!T.sets) return []; const L: Style[] = ['monstre', 'une']; if (Math.round(crVol(T.vol, d.lb)) > 0) L.push('tour'); if (ctGold(d)) L.push('ko', 'avis'); return L;
}
// textes de ce style pour cette séance. o ne sert qu'aux titres qui citent une charge
function ctReserve(k: Style, d: CrData, o: CrOpt): string[] {
  if (k === 'ko') return Object.keys(CT_KO); if (k === 'avis') return Object.keys(CT_PRIME); if (k === 'une') return ctTitres(ctFaits(d, ctGold(d), o));
  if (k === 'monstre') { const m = ctMuscles(d)[0]; return CT_MON[m ? m.g : 'corps'][0].flatMap(a => CT_FIN.map(b => a + b)); } return [];
}
// prev = cartes déjà gagnées, la plus récente à la fin. Style, titre et phrase : jamais les derniers sortis
export function crTirer(d: CrData, prev: Tirage[] = []): Tirage | null {
  const S = ctStyles(d); if (!S.length) return null; const id = d.id || String(d.start || ''), last = prev.length ? prev[prev.length - 1].k : '', L = S.length > 1 ? S.filter(k => k !== last) : S;
  const k = [...L].sort((a, b) => ctHash(`${id}#${a}`) - ctHash(`${id}#${b}`))[0], R = ctReserve(k, d, {}), out: Tirage = { k }, same = prev.filter(x => x.k === k);
  if (R.length) out.t = ctPick(R, id, same.map(x => x.t)); if (k === 'une') out.p = ctPick(Object.keys(CT_PHRASES), id, same.map(x => x.p)); return out;
}
// la carte à dessiner, refaite à chaque fois avec la séance telle qu'elle est maintenant : une séance corrigée corrige sa carte. Si son style n'est
// plus vrai (le record a disparu), un autre style vrai prend la place ; il revient si la séance est remise comme avant
export function crHist(d: CrData, won: Tirage | null | undefined, o: CrOpt = {}): Card | null {
  const S = ctStyles(d); if (!S.length) return null; const T0 = won && S.includes(won.k as Style) ? won : crTirer(d)!, k = T0.k as Style, id = d.id || String(d.start || ''), T = crTotals(d.ex), G = ctGold(d);
  const R = ctReserve(k, d, o), t = T0.t && R.includes(T0.t) ? T0.t : R.length ? ctPick(R, id, []) : '', plus = { day: d.day || '', figs: crFigs(d, T, o) };
  const B: Card = { ...(G ? crRecCard(G, o, d.lb) : crSesCard(d, T, crRecords(d), o)), k, l1: '', l2: '', star: false, ...plus }, masque = !!G && !B.old; // masque : charge du record cachée, il reste l'écart
  if (k === 'tour') {
    const base: Card = { ...B, gold: false, segs: null, top: 'Aujourd’hui, j’ai soulevé', old: '', foot: 'Et toi, tu portes quoi ?', objs: [] };
    if (o.hide) return { ...base, top: 'Ma tour du jour', big: String(T.sets), unit: T.sets > 1 ? 'séries' : 'série', name: 'Son poids reste entre nous.' };
    const v = crVol(T.vol, d.lb), objs = ctTour(v, d.lb, id); return { ...base, big: crBig(v), unit: d.lb ? 'lb' : 'kg', objs, name: ctEt(objs.map(x => x.txt)) };
  }
  if (k === 'ko') return { ...B, top: 'K.O. !', name: CT_KO[t].replace('{q}', ctIlYa(G!.before!.d, crN(d.start))), l1: G!.name, foot: 'Bats ton toi d’hier' };
  if (k === 'avis') return { ...B, top: 'On recherche', name: G!.name, l1: masque ? 'quelqu’un qui progresse autant que ça' : 'quelqu’un qui fait mieux que ça', l2: `Récompense : ${CT_PRIME[t]}`, old: '', foot: 'Relève le défi' };
  if (k === 'une') { const f = ctFaits(d, G, o), p = T0.p && CT_PHRASES[T0.p] ? T0.p : ctPick(Object.keys(CT_PHRASES), id, []); return { ...B, top: 'La Fonte', name: ctMet(CT_TITRES[t], f), l1: CT_PHRASES[p], foot: 'Fais la une demain' }; }
  const M = ctMuscles(d), a = M[0], b = M[1], nr = crRecords(d).filter(r => r.medal === 'gold').length, dit = (x: { g: string; n: number }, w: string) => `${crPl(x.n, 'série')} ${CT_MON[x.g][1]} : il a ${w}${CT_MON[x.g][2]}.`;
  return { ...B, gold: false, segs: null, old: '', big: String(T.sets), unit: T.sets > 1 ? 'séries' : 'série', top: 'Ma séance a créé un monstre', name: t, foot: 'Le tien ressemble à quoi ?', mon: { base: a ? a.g : 'corps', two: b ? b.g : '', crown: nr > 0 },
    l1: a ? dit(a, '') : `${crPl(T.sets, 'série')} : il a un peu de tout.`, l2: nr ? `${crPl(nr, 'record')} : il porte la couronne.` : b ? dit(b, 'aussi ') : '' };
}
export const ctTextes = { titres: CT_TITRES, phrases: CT_PHRASES, ko: CT_KO, primes: CT_PRIME }; // pour les tests
