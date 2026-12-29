// Recherche d'exercices (bloc « Exercices », livraison 2, maquette recherche décidée avec Vuthy le 29/11).
// Idées : d'autres applis (la recherche bute sur les noms qui varient → anglais + synonymes), une autre appli (fautes tolérées),
// une autre appli (récents en premier). Même logique et mêmes cas de test que l'app web : dev/src/exsearch.js (exsearch.cases.json).
export type Eq = 'poulie' | 'halteres' | 'machine' | 'barre' | 'corps' | 'autre' | 'kettlebell' | 'elastique';
export type Rub = 'muscu' | 'calisthenie' | 'cardio' | 'hiit' | 'mobilite' | 'halterophilie' | 'sports';
export type Lieu = 'salle' | 'maison' | 'sans';
// pop = rang de popularité (1 = le plus populaire), popNiv = 0 essentiel / 1 courant / 2 spécialisé, rub = catégorie, lieux, eqx = matériel précis
export type PickItem = { id: string; name: string; sub?: string; en: string[]; syn: string[]; prim: string[]; eq: Eq; img: string | null; anim: boolean; kind: string; mine: boolean; mt?: string | null;
  pop?: number | null; popNiv?: number | null; rub?: string | null; lieux?: string[] | null; eqx?: Eq | null };
export type Stats = Record<string, { n: number; last: number }>;
// tab 'all' = onglet « Populaires » (09/12)
// sort 'az' = tri A → Z (bouton ⇅, maquette B validée par Vuthy le 09/12) : l'onglet « Populaires » devient « A → Z »
export type Sort = 'pop' | 'az';
export type Filter = { q: string; eq: Eq | null; mus: string[] | null; tab: 'recent' | 'top' | 'all'; cat?: Rub | null; lieu?: Lieu | null; sort?: Sort };

// groupe de volume de chaque muscle (MUSCLES[m][1] de dev/src/data.js) : sert à chercher par muscle et aux parties précises
export const MUSCLE_GROUP: Record<string, string> = {
  delt_ant: 'Épaules avant', delt_lat: 'Épaules latérales', delt_post: 'Épaules arrière', rot_cuff: 'Coiffe des rotateurs',
  pec_up: 'Pectoraux', pec_mid: 'Pectoraux', biceps_long: 'Biceps', biceps_short: 'Biceps', brachialis: 'Biceps',
  brachioradialis: 'Avant-bras', forearm: 'Avant-bras', triceps_long: 'Triceps', triceps_latmed: 'Triceps',
  lats: 'Dos – largeur', teres: 'Dos – largeur', traps_up: 'Trapèzes', traps_mid: 'Dos – épaisseur', traps_low: 'Dos – épaisseur',
  erectors: 'Lombaires', abs: 'Abdos', obliques: 'Abdos', glutes_max: 'Fessiers', glutes_med: 'Fessiers', quads: 'Quadriceps',
  hamstrings: 'Ischios', adductors: 'Adducteurs', calves: 'Mollets',
};
// partie précise (toucher le corps) → muscles
export const PARTS: Record<string, string[]> = Object.entries(MUSCLE_GROUP).reduce((o, [m, g]) => { (o[g] = o[g] || []).push(m); return o; }, {} as Record<string, string[]>);
// les 7 noms de la feuille « Muscle » (un nom = le groupe entier)
export const GROUPS: { key: string; label: string; muscles: string[] }[] = [
  { key: 'pecs', label: 'Pecs', muscles: ['pec_up', 'pec_mid'] },
  { key: 'dos', label: 'Dos', muscles: ['lats', 'teres', 'traps_up', 'traps_mid', 'traps_low', 'erectors'] },
  { key: 'epaules', label: 'Épaules', muscles: ['delt_ant', 'delt_lat', 'delt_post', 'rot_cuff'] },
  { key: 'biceps', label: 'Biceps', muscles: ['biceps_long', 'biceps_short', 'brachialis', 'brachioradialis', 'forearm'] },
  { key: 'triceps', label: 'Triceps', muscles: ['triceps_long', 'triceps_latmed'] },
  { key: 'jambes', label: 'Jambes', muscles: ['quads', 'hamstrings', 'glutes_max', 'glutes_med', 'adductors', 'calves'] },
  { key: 'abdos', label: 'Abdos', muscles: ['abs', 'obliques'] },
];
// feuille « Filtres » (maquette B1 inspiré d'une autre appli, validée par Vuthy le 09/12) : catégorie, lieu, matériel (les pastilles de matériel y sont déplacées)
export const EQ_PILLS: { key: Eq; label: string }[] = [
  { key: 'barre', label: 'Barre' }, { key: 'halteres', label: 'Haltères' }, { key: 'kettlebell', label: 'Kettlebell' }, { key: 'poulie', label: 'Poulie' },
  { key: 'machine', label: 'Machine' }, { key: 'elastique', label: 'Élastique' }, { key: 'corps', label: 'Poids du corps' }, { key: 'autre', label: 'Autre' },
];
export const CATS: { key: Rub | null; label: string }[] = [
  { key: null, label: 'Tout' }, { key: 'muscu', label: 'Musculation' }, { key: 'calisthenie', label: 'Poids du corps' }, { key: 'cardio', label: 'Cardio' },
  { key: 'hiit', label: 'HIIT / circuit' }, { key: 'mobilite', label: 'Mobilité' }, { key: 'halterophilie', label: 'Haltérophilie' }, { key: 'sports', label: 'Sports' },
];
export const LIEUX: { key: Lieu | null; label: string }[] = [
  { key: null, label: 'Partout' }, { key: 'salle', label: 'Salle' }, { key: 'maison', label: '🏠 Maison' }, { key: 'sans', label: 'Sans matériel' },
];
// catégorie d'un exercice sans fiche du catalogue : déduite de son genre (anciens exercices de free-exercise-db, exercices perso)
const KIND_RUB: Record<string, Rub> = { muscu: 'muscu', etirement: 'mobilite', cardio: 'cardio', halterophilie: 'halterophilie', sauts: 'hiit', strongman: 'muscu' };
export const rubOf = (x: PickItem): string => x.rub || KIND_RUB[x.kind] || 'muscu';
export const eqOf = (x: PickItem): Eq => x.eqx || x.eq; // matériel précis (kettlebell, élastique) quand le nom le dit
// lieux d'un exercice sans fiche : déduits du matériel (poids du corps et étirements partout ; haltères, kettlebell, élastique aussi à la maison)
export const lieuxOf = (x: PickItem): string[] => (x.lieux && x.lieux.length ? x.lieux : x.eq === 'corps' || x.kind === 'etirement' ? ['salle', 'maison', 'dehors']
  : ['halteres', 'kettlebell', 'elastique'].includes(eqOf(x)) ? ['salle', 'maison'] : ['salle']);
const popOf = (x: PickItem) => (typeof x.pop === 'number' ? x.pop : Infinity); // 1 = le plus populaire ; sans rang : après
export const filtOk = (x: PickItem, f: Filter) => (!f.cat || rubOf(x) === f.cat) && (!f.lieu || (f.lieu === 'sans' ? x.eq === 'corps' : lieuxOf(x).includes(f.lieu)))
  && (!f.eq || eqOf(x) === f.eq);

export const exNorm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'l', 'a', 'au', 'aux', 'et', 'en', 'sur', 'avec', 'd', 'the', 'with', 'on']);
// abréviations et mots français ↔ anglais (une entrée = d'autres façons de dire ce mot ; une phrase doit correspondre en entier)
const SYN: Record<string, string[]> = {
  rdl: ['souleve terre roumain', 'romanian deadlift'], sdt: ['souleve terre', 'deadlift'], dc: ['developpe couche', 'bench press'],
  ohp: ['developpe militaire', 'overhead press'], traction: ['pull up', 'pullups', 'chin up'], tractions: ['pull up', 'pullups', 'chin up'],
  pompe: ['push up', 'pushups'], pompes: ['push up', 'pushups'], gainage: ['planche', 'plank'], planche: ['gainage', 'plank'],
  pulldown: ['tirage vertical'], tirage: ['row', 'pulldown'], rowing: ['row'], ecarte: ['fly', 'flye', 'flyes'], fly: ['ecarte'],
  developpe: ['press'], press: ['developpe'], elevation: ['raise'], raise: ['elevation'], souleve: ['deadlift'], deadlift: ['souleve terre'],
  fente: ['lunge'], fentes: ['lunge'], lunge: ['fente'], mollets: ['calf'], mollet: ['calf'], calf: ['mollets'], abdos: ['crunch', 'abs'],
  haltere: ['dumbbell'], halteres: ['dumbbell'], dumbbell: ['haltere'], poulie: ['cable'], cable: ['poulie'], barre: ['barbell'], barbell: ['barre'],
  epaules: ['shoulder'], epaule: ['shoulder'], shoulder: ['epaule'], pecs: ['pectoraux', 'chest'], chest: ['pectoraux'], dos: ['back'],
  jambes: ['leg'], fessiers: ['glute'], fessier: ['glute'], glute: ['fessier'], glutes: ['fessier'], ischios: ['hamstring'], hamstring: ['ischios'],
  quadriceps: ['quad'], quads: ['quadriceps'], triceps: ['extension triceps', 'pushdown'],
};

// distance de Damerau-Levenshtein (lettres inversées = 1 faute)
function dl(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    const c = a[i - 1] === b[j - 1] ? 0 : 1;
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
// un mot tapé contre les mots de l'exercice : 2 = début de mot exact, 1 = avec une faute tolérée, 0 = non
function wordScore(w: string, toks: string[]): number {
  if (toks.some(t => t.startsWith(w))) return 2;
  if (w.length < 4) return 0;
  const tol = w.length >= 8 ? 2 : 1;
  // la 1re lettre doit être bonne (les fautes de frappe sont presque toujours après) : beaucoup plus rapide sur 900 exercices
  return toks.some(t => t[0] === w[0] && [w.length - 1, w.length, w.length + 1].some(k => k > 0 && k <= t.length && dl(w, t.slice(0, k)) <= tol)) ? 1 : 0;
}
function queryScore(words: string[], toks: string[]): number {
  let total = 0;
  for (const w of words) {
    let best = wordScore(w, toks);
    if (best < 2) for (const ph of SYN[w] || []) if (ph.split(' ').every(p => toks.some(t => t.startsWith(p)))) { best = 2; break; }
    if (!best) return 0;
    total += best;
  }
  return total;
}
// mots de chaque exercice (nom FR, anglais, synonymes, muscles), calculés une fois par exercice
const TOK = new WeakMap<PickItem, string[]>();
const tokensOf = (x: PickItem) => { let t = TOK.get(x); if (!t) { t = [...new Set(exNorm([x.name, x.sub || '', ...x.en, ...x.syn, ...x.prim.map(m => MUSCLE_GROUP[m] || '')].join(' ')).split(' ').filter(Boolean))]; TOK.set(x, t); } return t; };
const kindRank = (k: string) => (k === 'muscu' ? 0 : 1);

// sans texte ni filtre : l'onglet (Récents = déjà faits, du plus récent ; Plus utilisés ; Populaires = rang du catalogue) ;
// sinon recherche sur tout : mots exacts d'abord, puis les plus utilisés, les nôtres, les plus populaires, l'exercice avant ses variantes, la muscu, le nom le plus court
export function exSearch(items: PickItem[], f: Filter, stats: Stats): PickItem[] {
  const words = exNorm(f.q).split(' ').filter(w => w && !STOP.has(w));
  const mus = f.mus && f.mus.length ? new Set(f.mus) : null;
  const n = (x: PickItem) => stats[x.id]?.n || 0;
  const alpha = (a: PickItem, b: PickItem) => { const p = exNorm(a.name), q = exNorm(b.name); return p < q ? -1 : p > q ? 1 : 0; };
  const pop = (a: PickItem, b: PickItem) => (popOf(a) - popOf(b)) || 0; // deux sans rang : égalité
  if (f.sort === 'az' && !words.length && (f.tab === 'all' || f.eq || f.cat || f.lieu || mus)) // A → Z : tout (filtres et muscle respectés), ordre alphabétique français
    return items.filter(x => filtOk(x, f) && (!mus || x.prim.some(m => mus.has(m)))).sort(azCmp);
  if (!words.length && !f.eq && !f.cat && !f.lieu && !mus) {
    if (f.tab === 'all') return items.slice().sort((a, b) => pop(a, b) || alpha(a, b)); // « Populaires » : rang du catalogue, puis les autres (alphabétique)
    const used = items.filter(x => stats[x.id]);
    return f.tab === 'top' ? used.sort((a, b) => n(b) - n(a) || alpha(a, b)) : used.sort((a, b) => stats[b.id].last - stats[a.id].last);
  }
  const scored: { x: PickItem; s: number }[] = [];
  for (const x of items) {
    if (!filtOk(x, f)) continue;
    if (mus && !x.prim.some(m => mus.has(m))) continue;
    const s = words.length ? queryScore(words, tokensOf(x)) : 1;
    if (s) scored.push({ x, s });
  }
  return scored.sort((a, b) => b.s - a.s || n(b.x) - n(a.x) || Number(b.x.mine) - Number(a.x.mine) || pop(a.x, b.x) || Number(!!a.x.sub) - Number(!!b.x.sub) || kindRank(a.x.kind) - kindRank(b.x.kind)
    || (words.length ? a.x.name.length - b.x.name.length : 0) || alpha(a.x, b.x)).map(o => o.x);
}

// ---------- Tri A → Z (09/12) : accents ignorés (É avec E, Œ = OE), ordre alphabétique français ; même règle que dev/src/exsearch.js ----------
const azKey = (s: string) => s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const azCmp = (a: PickItem, b: PickItem) => azKey(a.name).localeCompare(azKey(b.name), 'fr') || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
// lettre de section : A…Z, « # » pour un nom qui commence par un chiffre ou un signe
export const azLetter = (name: string) => { const c = azKey(name.trim()).charAt(0).toUpperCase(); return c >= 'A' && c <= 'Z' ? c : '#'; };
// sections de la liste A → Z : [{ letter: 'A', data: [...] }, …] dans l'ordre de la liste (une seule section par lettre)
export function azSections(list: PickItem[]): { letter: string; data: PickItem[] }[] {
  const out: { letter: string; data: PickItem[] }[] = [], at = new Map<string, number>();
  for (const x of list) { const l = azLetter(x.name); let i = at.get(l); if (i == null) { i = out.length; at.set(l, i); out.push({ letter: l, data: [] }); } out[i].data.push(x); }
  return out;
}

// Exercice perso : « Ressemble à … ? » proposé d'après le nom tapé (choix B de Vuthy, 30/11 ; vu dans aucune app testée).
// L'exercice qui reconnaît le plus de mots du nom (au moins la moitié, dont un de 4 lettres ou plus) ; à égalité :
// les nôtres, puis les plus utilisés, puis le nom le plus court. Jamais une variante pas encore prise. Rien sous 3 lettres.
const VOC = new WeakMap<PickItem[], string[]>();
const vocabOf = (items: PickItem[]) => { let v = VOC.get(items); if (!v) { v = [...new Set(items.filter(x => !x.id.startsWith('c_')).flatMap(tokensOf))]; VOC.set(items, v); } return v; };
export function exSuggest(items: PickItem[], name: string, stats: Stats): PickItem | null {
  const norm = exNorm(name), words = norm.split(' ').filter(w => w && !STOP.has(w));
  if (norm.replace(/ /g, '').length < 3 || !words.length) return null;
  // mot d'appui = un mot du vocabulaire de nos exercices et du catalogue (pas un mot inventé ou une marque, ex. « Panatta »)
  const voc = vocabOf(items), anchors = new Set(words.filter(w => w.length >= 4 && (wordScore(w, voc) > 0 || !!SYN[w])));
  let best: PickItem | null = null, bs = 0, bn = 0;
  for (const x of items) {
    if (x.sub) continue;
    const toks = tokensOf(x); let sc = 0, hit = 0, long = false;
    for (const w of words) {
      let v = wordScore(w, toks);
      if (v < 2) for (const ph of SYN[w] || []) if (ph.split(' ').every(p => toks.some(t => t.startsWith(p)))) { v = 2; break; }
      if (v) { sc += v; hit++; if (anchors.has(w)) long = true; }
    }
    if (!long || hit * 2 < words.length) continue;
    const n = stats[x.id]?.n || 0;
    if (!best || sc > bs || (sc === bs && (Number(x.mine) - Number(best.mine) || n - bn || best.name.length - x.name.length) > 0)) { best = x; bs = sc; bn = n; }
  }
  return best;
}
