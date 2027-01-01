// Recherche d'exercices (bloc « Exercices », livraison 2, maquette recherche décidée avec Vuthy le 29/11).
// Idées : d'autres applis (la recherche bute sur les noms qui varient → anglais + synonymes), une autre appli (fautes tolérées),
// une autre appli (récents en premier). Même logique et mêmes cas de test que l'app web : dev/src/exsearch.js (exsearch.cases.json).
export type Eq = 'poulie' | 'halteres' | 'machine' | 'barre' | 'corps' | 'autre' | 'kettlebell' | 'elastique';
export type Rub = 'muscu' | 'calisthenie' | 'cardio' | 'hiit' | 'mobilite' | 'halterophilie' | 'sports';
export type Lieu = 'salle' | 'maison' | 'sans';
// pop = rang de popularité (1 = le plus populaire), popNiv = 0 essentiel / 1 courant / 2 spécialisé, rub = catégorie, lieux, eqx = matériel précis
export type PickItem = { id: string; name: string; sub?: string; en: string[]; syn: string[]; prim: string[]; eq: Eq; img: string | null; anim: boolean; kind: string; mine: boolean; mt?: string | null;
  pop?: number | null; popNiv?: number | null; rub?: string | null; lieux?: string[] | null; eqx?: Eq | null;
  // noms complets et ordre des résultats (31/12, dev/src/exnoms.js, exPickPlus) : absents avec une app web plus ancienne
  tr?: string; alt?: string[]; mots?: string[]; mus?: string[]; fam?: string | null; base?: string[]; meme?: number; prem?: boolean; eqn?: boolean; va?: boolean };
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
const synOf = (w: string): string[] => (Object.prototype.hasOwnProperty.call(SYN, w) ? SYN[w] : []); // « constructor » n'est pas un synonyme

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
  if (toks.some(t => t.startsWith(w) || (w.length >= 5 && t.includes(w)))) return 2;
  if (w.length < 4) return 0;
  const tol = w.length >= 8 ? 2 : 1;
  // la 1re lettre doit être bonne (les fautes de frappe sont presque toujours après) : beaucoup plus rapide sur 900 exercices
  return toks.some(t => t[0] === w[0] && [w.length - 1, w.length, w.length + 1].some(k => k > 0 && k <= t.length && dl(w, t.slice(0, k)) <= tol)) ? 1 : 0;
}
function queryScore(words: string[], toks: string[]): number {
  let total = 0;
  for (const w of words) {
    let best = wordScore(w, toks);
    if (best < 2) for (const ph of synOf(w)) if (ph.split(' ').every(p => toks.some(t => t.startsWith(p)))) { best = 2; break; }
    if (!best) return 0;
    total += best;
  }
  return total;
}
// mots de chaque exercice (nom FR et traduit, anglais, synonymes, anciens noms, muscles), calculés une fois par exercice
const TOK = new WeakMap<PickItem, string[]>();
const tokensOf = (x: PickItem) => { let t = TOK.get(x); if (!t) { t = [...new Set(exNorm([x.name, x.tr || '', ...x.en, ...x.syn, ...(x.alt || []), ...(x.mots || []), ...x.prim.map(m => MUSCLE_GROUP[m] || ''), ...(x.mus || [])].join(' ')).split(' ').filter(Boolean))]; TOK.set(x, t); } return t; };
const kindRank = (k: string) => (k === 'muscu' ? 0 : 1);

// ---------- une seule ligne pour le même exercice (dev/src/exnoms.js : EX_MEME, 31/12) ----------
// celui que la personne a déjà fait ; si deux l'ont été, les deux restent ; sinon celui qui a la photo et le mannequin. Rien n'est fusionné.
export function uneLigne(items: PickItem[], stats: Stats): PickItem[] {
  const g = new Map<number, PickItem[]>();
  items.forEach(x => { if (x.meme) { const a = g.get(x.meme); if (a) a.push(x); else g.set(x.meme, [x]); } });
  const out = new Set<PickItem>();
  g.forEach(a => { if (a.length < 2) return; const f = a.filter(x => stats[x.id]), k = f.length ? f : [a.find(x => x.prem) || a[0]]; a.forEach(x => { if (!k.includes(x)) out.add(x); }); });
  return out.size ? items.filter(x => !out.has(x)) : items;
}
// ---------- l'ordre des résultats (cahier du 30/12, § 4) : même règle que dev/src/exsearch.js (exRanger), mêmes cas ----------
// 1 le nom exact · 2 le mouvement de base de la famille · 3 les autres versions de ce mouvement (3.5 : sans le mot tapé dans leur nom)
// · 4 un autre nom exact, ou le nom sans son matériel · 5 les noms qui contiennent les mots (ou le muscle, si on tape un muscle)
// · 6 trouvé seulement par le muscle, un synonyme ou malgré une faute · 7 les étirements
const VIDE = new Set([...STOP, 'con', 'de', 'del', 'della', 'dei', 'delle', 'alla', 'al', 'ai', 'allo', 'el', 'los', 'las', 'il', 'lo', 'da', 'do', 'di', 'na', 'no', 'com', 'per', 'para', 'of', 'to', 'mit', 'am', 'an', 'der', 'die', 'das', 'dem', 'im', 'in', 'auf']);
const MAT = new Set('barre barres haltere halteres poulie poulies machine machines elastique elastiques kettlebell kettlebells smith barbell dumbbell dumbbells cable cables band bands barra barras mancuerna mancuernas polea poleas maquina maquinas banda bandas elastico langhantel kurzhantel kurzhanteln kabelzug maschine multipresse multipower bilanciere manubrio manubri cavo cavi macchina halter halteres polia polias corde ez disque disques'.split(' '));
const ETIR = /^(etir|stretch|estir|dehn|allung|along)/;
const mots = (s: string) => exNorm(s).split(' ').filter(w => w && !VIDE.has(w));
// un mot tapé contre un mot du nom : le début, un morceau d'un mot collé (« rudern » dans « Langhantelrudern »), ou le pluriel tapé en trop
const motOk = (w: string, t: string) => t.startsWith(w) || (w.length >= 5 && t.includes(w)) || (w.length >= 5 && w.endsWith('s') && (t === w.slice(0, -1) || t === w.slice(0, -2)));
// le même mot, au pluriel ou au singulier (« traction » et « Tractions », « Kniebeuge » et « Kniebeugen »)
const motEgal = (a: string, b: string) => a === b || (a.length >= 3 && b.length >= 3 && Math.abs(a.length - b.length) === 1 && (a.startsWith(b) || b.startsWith(a)));
const memesMots = (a: string[], b: string[]) => a.length === b.length && a.every(w => b.some(t => motEgal(w, t))) && b.every(t => a.some(w => motEgal(w, t)));
type Noms = { nom: string[]; sans: string[]; tous: string[][]; alias: Set<string>; etir: boolean };
const NM = new WeakMap<PickItem, Noms>();
const sansPar = (s: string) => s.replace(/\([^)]*\)/g, ' ');
function nomsDe(x: PickItem): Noms {
  let n = NM.get(x);
  if (!n) {
    const nom = x.tr || x.name, l = [nom, x.name, ...x.en];
    n = { nom: mots(nom), sans: mots(sansPar(nom)), tous: l.map(s => mots(sansPar(s))).filter(a => a.length), alias: new Set(l.concat(x.syn, x.alt || []).map(s => mots(s).join(' '))),
      etir: x.kind === 'etirement' || mots(nom).some(t => ETIR.test(t)) };
    NM.set(x, n);
  }
  return n;
}
const tousDans = (words: string[], toks: string[]) => words.every(w => toks.some(t => motOk(w, t)));
const baseDit = (x: PickItem, q: string) => (x.base || []).some(t => mots(t).join(' ') === q); // la personne a tapé le nom de la famille
function ranger(scored: { x: PickItem; s: number; g: number }[], words: string[], famQ: string | null) {
  const q = words.join(' '), etir = words.some(w => ETIR.test(w)), mat = words.every(w => MAT.has(w)); // mat : seulement un matériel (« haltères »)
  // un muscle tapé (« dos », « biceps ») : ses exercices, les plus populaires d'abord, avant les noms où le mot est là par hasard
  const surMus = (x: PickItem) => (x.mus || []).some(m => memesMots(words, mots(m))), mus = !famQ && scored.some(o => surMus(o.x));
  // le mouvement de base : le mot de la famille, sinon le nom qui contient les mots avec le moins de mots en plus ; à égalité, le plus populaire
  let base: PickItem | null = null, bk = Infinity;
  if (!mus && !mat) for (const { x } of scored) {
    if (!x.base) continue;
    const k = baseDit(x, q) ? -1 : Math.min(Infinity, ...nomsDe(x).tous.filter(a => tousDans(words, a)).map(a => a.filter(t => !words.some(w => motEgal(w, t))).length));
    if (k < bk || (k === bk && k < Infinity && base && popOf(x) < popOf(base))) { base = x; bk = k; }
  }
  const B = base as PickItem | null, fam = famQ || (B && bk <= 0 ? B.fam : null), memeBase = (x: PickItem) => !!B && (x === B || (!!x.meme && x.meme === B.meme));
  for (const o of scored) {
    const x = o.x, n = nomsDe(x);
    o.g = mus || mat ? (n.nom.join(' ') === q ? 1 : !etir && n.etir ? 7 : mat || surMus(x) ? 5 : 6)
      : memesMots(words, n.nom) ? 1 : !etir && n.etir ? 7 : memeBase(x) ? 2
        : fam && x.fam === fam ? (tousDans(words, n.nom) || n.tous.some(a => tousDans(words, a)) ? 3 : 3.5)
          : n.alias.has(q) || memesMots(words, n.sans) ? 4 : tousDans(words, n.nom) ? 5 : 6;
  }
  return scored;
}

// sans texte ni filtre : l'onglet (Récents = déjà faits, du plus récent ; Plus utilisés ; Populaires = rang du catalogue) ;
// sinon recherche sur tout, par groupes (ranger) ; dans un groupe : ce que la personne fait le plus, ses exercices, les plus populaires, la muscu, le nom le plus court
export function exSearch(items: PickItem[], f: Filter, stats: Stats): PickItem[] {
  const tape = exNorm(f.q).split(' ').filter(w => w && !STOP.has(w)), utiles = tape.filter(w => !VIDE.has(w)), words = utiles.length ? utiles : tape;
  const mus = f.mus && f.mus.length ? new Set(f.mus) : null;
  const n = (x: PickItem) => stats[x.id]?.n || 0;
  const alpha = (a: PickItem, b: PickItem) => { const p = exNorm(a.name), q = exNorm(b.name); return p < q ? -1 : p > q ? 1 : 0; };
  const pop = (a: PickItem, b: PickItem) => (popOf(a) - popOf(b)) || 0; // deux sans rang : égalité
  if (f.sort === 'az' && !words.length && (f.tab === 'all' || f.eq || f.cat || f.lieu || mus)) // A → Z : tout (filtres et muscle respectés), ordre alphabétique français
    return uneLigne(items.filter(x => filtOk(x, f) && (!mus || x.prim.some(m => mus.has(m)))), stats).sort(azCmp);
  if (!words.length && !f.eq && !f.cat && !f.lieu && !mus) {
    if (f.tab === 'all') return uneLigne(items.slice(), stats).sort((a, b) => pop(a, b) || alpha(a, b)); // « Populaires » : rang du catalogue, puis les autres (alphabétique)
    const used = items.filter(x => stats[x.id]);
    return f.tab === 'top' ? used.sort((a, b) => n(b) - n(a) || alpha(a, b)) : used.sort((a, b) => stats[b.id].last - stats[a.id].last);
  }
  // le nom d'une famille (« polpacci ») : toute la famille répond, même quand le mot n'est pas dans le nom
  const q = words.join(' '), famQ = words.length ? items.find(x => x.base && baseDit(x, q))?.fam || null : null, scored: { x: PickItem; s: number; g: number }[] = [];
  for (const x of uneLigne(items.filter(x => filtOk(x, f)), stats)) {
    if (mus && !x.prim.some(m => mus.has(m))) continue;
    const s = words.length ? queryScore(words, tokensOf(x)) || (famQ && x.fam === famQ ? 1 : 0) : 1;
    if (s) scored.push({ x, s, g: 0 });
  }
  const moi = (x: PickItem) => Number(x.id.startsWith('c_'));
  if (words.length) return ranger(scored, words, famQ).sort((a, b) => a.g - b.g || (a.g === 6 ? b.s - a.s : 0) || n(b.x) - n(a.x) || moi(b.x) - moi(a.x) || pop(a.x, b.x)
    || kindRank(a.x.kind) - kindRank(b.x.kind) || (a.x.tr || a.x.name).length - (b.x.tr || b.x.name).length || alpha(a.x, b.x)).map(o => o.x);
  return scored.sort((a, b) => n(b.x) - n(a.x) || Number(b.x.mine) - Number(a.x.mine) || pop(a.x, b.x) || Number(!!a.x.va) - Number(!!b.x.va) || kindRank(a.x.kind) - kindRank(b.x.kind) || alpha(a.x, b.x)).map(o => o.x);
}

// ---------- Tri A → Z (09/12) : accents ignorés (É avec E, Œ = OE), ordre alphabétique français ; même règle que dev/src/exsearch.js ----------
const azKey = (s: string) => s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const azCmp = (a: PickItem, b: PickItem) => azKey(a.tr || a.name).localeCompare(azKey(b.tr || b.name), 'fr') || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
// lettre de section : A…Z, « # » pour un nom qui commence par un chiffre ou un signe
export const azLetter = (name: string) => { const c = azKey(name.trim()).charAt(0).toUpperCase(); return c >= 'A' && c <= 'Z' ? c : '#'; };
// sections de la liste A → Z : [{ letter: 'A', data: [...] }, …] dans l'ordre de la liste (une seule section par lettre)
export function azSections(list: PickItem[]): { letter: string; data: PickItem[] }[] {
  const out: { letter: string; data: PickItem[] }[] = [], at = new Map<string, number>();
  for (const x of list) { const l = azLetter(x.tr || x.name); let i = at.get(l); if (i == null) { i = out.length; at.set(l, i); out.push({ letter: l, data: [] }); } out[i].data.push(x); }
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
  const voc = vocabOf(items), anchors = new Set(words.filter(w => w.length >= 4 && (wordScore(w, voc) > 0 || synOf(w).length > 0)));
  let best: PickItem | null = null, bs = 0, bn = 0;
  for (const x of items) {
    if (x.va || x.sub) continue;
    const toks = tokensOf(x); let sc = 0, hit = 0, long = false;
    for (const w of words) {
      let v = wordScore(w, toks);
      if (v < 2) for (const ph of synOf(w)) if (ph.split(' ').every(p => toks.some(t => t.startsWith(p)))) { v = 2; break; }
      if (v) { sc += v; hit++; if (anchors.has(w)) long = true; }
    }
    if (!long || hit * 2 < words.length) continue;
    const n = stats[x.id]?.n || 0;
    if (!best || sc > bs || (sc === bs && (Number(x.mine) - Number(best.mine) || n - bn || best.name.length - x.name.length) > 0)) { best = x; bs = sc; bn = n; }
  }
  return best;
}
