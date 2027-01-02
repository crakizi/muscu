// LA COUVERTURE (24/12/2026, choix de Vuthy) : la carte sobre, la première proposée. Photo de la personne en plein cadre, nom de l'app en titre de
// magazine, un grand titre, deux lignes. Sans photo : fond uni, même typographie. Textes, dessin et cadrage ; aucun accès à la photo elle-même
// (web : dev/src/cartephoto.js ; iPhone : carte-photo.ts). L'app web joue ce même fichier : après un changement, « node dev/gen_cartetirage.mjs ».
//  · Ton fier, court, crédible : pas de jeu de mots, valable pour tout le monde, seulement ce que les données disent vraiment.
import { cdR, cdW, type Draw, type DrawOpt, type Item, type Modele, type Txt } from './carte-dessin.ts';
import { crHist, crTirer, ctMisDeCote, ctMuscles, type Tirage } from './carte-tirage.ts';
import { type Card, CR_MOIS, crDur, type CrData, crGapTxt, crN, type CrOpt, crPl, crRecCard, crRecords, crStep, crTotal, crTotals } from './cartes.ts';

// ---------- les titres ---------- « | » = retour à la ligne ; {c} charge du record, {n} numéro de séance, {d} durée
const CV_TITRES: Record<string, string[]> = {
  c: ['{c},|nouveau record', '{c},|une première', '{c},|c’est fait', 'Record|à {c}', '{c},|cap franchi', '{c},|et ça continue', 'La barre|des {c}'], // record de charge, charge visible
  r: ['Nouveau|record', 'Le record|est tombé', 'Plus loin|que jamais', 'Un cran|au-dessus', 'Le travail|paie', 'Mieux|que jamais', 'Encore|un cran', 'Record battu,|cap suivant'], // record
  y: ['Le meilleur|de l’année', 'L’année|passe un cap', 'Cette année,|jamais mieux'], // meilleur de l'année
  p: ['Séance|numéro un', 'Tout commence|ici', 'Le premier|pas', 'Jour|un'], // toute première séance
  e: ['{n} séances,|et ça continue', 'Le cap des|{n} séances', '{n} fois|au rendez-vous', '{n} séances,|une à une'], // 5e, 10e, 25e, 50e…
  b: ['Le retour', 'De retour|au travail', 'La reprise', 'Reprendre|le fil'], // au moins 14 jours sans séance
  l: ['{d}|de travail', 'Jusqu’au|bout', 'Prendre|le temps', 'Une séance|de {d}'], // 1 h 15 ou plus
  z: ['À la force|du corps', 'Sans charge,|sans détour', 'Rien|que le corps', 'Le corps|au travail'], // que des exercices sans charge
  a: ['Rendez-vous|tenu', 'Un pas|de plus', 'Parole|tenue', 'La régularité|d’abord', 'Séance|faite', 'Ne rien|lâcher', 'Le travail|continue', 'Construire,|jour après jour', 'Toujours|là', 'Avancer,|encore', 'Un jour|utile', 'Garder|le rythme'],
};
export const CV_PAUSE = 14, CV_LONG = 75; // jours sans séance, minutes
const cvNb = (v: string) => (parseFloat(v.replace(/[^\d,]/g, '').replace(',', '.')) >= 2 ? 's' : '');
// la situation, la plus forte d'abord : première séance, record, meilleur de l'année, étape, retour, longue, sans charge, sinon toujours vrai
export function cvCas(d: CrData, o: CrOpt = {}): { k: string; c: string } {
  const R = crRecords(d)[0], B = R && crRecCard(R, o, d.lb), min = Math.round(crN(d.durMs) / 6e4), L = (d.ex || []).filter(e => (e.sets || []).length);
  if (d.n === 1) return { k: 'p', c: '' };
  if (R && R.medal === 'gold') {
    const c = B.old && (R.kind === 'charge' || R.kind === 'one') && R.mt !== 'lest' && R.mt !== 'assist' && /^(kg|lb) ×/.test(B.unit) ? `${B.big} ${d.lb ? 'livre' : 'kilo'}${cvNb(B.big)}` : ''; return { k: c ? 'c' : 'r', c };
  }
  if (R) return { k: 'y', c: '' }; if (crStep(d.n)) return { k: 'e', c: '' };
  if (d.last && crN(d.start) - crN(d.last) >= CV_PAUSE * 864e5) return { k: 'b', c: '' };
  if (min >= CV_LONG && crDur(d.durMs)) return { k: 'l', c: '' };
  if (L.length && L.every(e => (e.mt === 'r' || e.mt === 'time') && e.sets.every(s => !(crN(s.w) > 0))) && L.some(e => e.mt === 'r')) return { k: 'z', c: '' };
  return { k: 'a', c: '' };
}
// le nom de l'appli écrit sur les cartes : il n'est pas encore choisi, il se change ici et nulle part ailleurs (28/12/2026)
export const CARTE_NOM = 'Muscu';
export const crNom = () => CARTE_NOM;
// la langue de la carte (29/12/2026) : l'appli donne sa fonction de traduction (web : i18n.js ; iPhone : i18n.ts). Les textes sont traduits AVANT le
// dessin, pour que les tailles et les retours à la ligne suivent, image partagée comprise. Sans elle, tout reste en français. Le nom de l'appli ne se traduit pas.
let cvT = (s: string): string => s;
export const crLangue = (f: (s: string) => string) => { cvT = f; };
const cvTr = (s: string) => (s ? cvT(s) : s);
// un muscle ou « et », mot par mot : la clé « jambes [carte] » ne peut pas être un nom tapé par la personne ; sans traduction, le mot français
const cvMot = (s: string) => cvT(`${s} [carte]`).replace(' [carte]', '');
// la carte. Stable : la même séance redonne le même titre ; il change d'une séance à l'autre (numéro de séance). Aucune série = pas de couverture
export function crCouv(d: CrData, o: CrOpt = {}): Card | null {
  const T = crTotals(d.ex); if (!T.sets) return null; const { k, c } = cvCas(d, o), F = CV_TITRES[k], R = crRecords(d)[0], dur = crDur(d.durMs), x = new Date(crN(d.start) || d.now), m = CR_MOIS[x.getMonth()];
  const title = F[d.n % F.length].replace('{c}', c).replace('{n}', String(d.n)).replace('{d}', dur), tot = crTotal(T, d.lb), G: Record<string, string> = { pecs: 'pectoraux', dos: 'dos', epaules: 'épaules', biceps: 'biceps', triceps: 'triceps', abdos: 'abdos', jambes: 'jambes' };
  let a: [string, string], mus = false;
  if (R && d.n !== 1) { // le record : la vraie série et l'écart ; charges cachées : l'écart seulement
    const B = crRecCard(R, o, d.lb), gap = crGapTxt(R, d.lb), serie = c ? crPl(R.after.r, 'répétition') : `${B.big} ${B.unit}`; a = [R.name, B.old ? [serie, gap].filter(Boolean).join(', ') : serie];
  } else { const M = ctMuscles(d).slice(0, 3).map(g => cvMot(G[g.g])), s = M.length > 1 ? `${M.slice(0, -1).join(', ')} ${cvMot('et')} ${M[M.length - 1]}` : M[0] || ''; mus = !!s; a = [d.vu || d.name || 'Séance', s ? s[0].toUpperCase() + s.slice(1) : T.ex > 1 ? crPl(T.ex, 'exercice') : d.ex.find(e => e.sets.length)!.name]; }
  const vu = tot && !(o.hide && tot.load) ? `${tot.v} ${tot.u}` : '', b: [string, string] = [[dur.endsWith(' min') ? `${dur.slice(0, -4)} minutes` : dur, crPl(T.sets, 'série')].filter(Boolean).join(', '), vu || (a[1] === crPl(T.ex, 'exercice') ? '' : crPl(T.ex, 'exercice'))];
  const tt = cvTr(title), A: [string, string] = [cvTr(a[0]), mus ? a[1] : cvTr(a[1])], B: [string, string] = [cvTr(b[0]), cvTr(b[1])];
  return { k: 'couv', top: CARTE_NOM, star: false, gold: k === 'c' || k === 'r', big: '', unit: '', segs: null, name: tt.replace('|', ' '), l1: A.filter(Boolean).join(' : '), l2: B.filter(Boolean).join(' : '), old: '', day: d.day,
    couv: { left: cvTr(m[0].toUpperCase() + m.slice(1) + ' ' + x.getFullYear()), right: cvTr(`Séance n° ${d.n}`), title: tt.split('|'), a: A, b: B } };
}

// ---------- la carte de la séance ---------- la couverture, tant que les autres sont mises de côté (ctMisDeCote)
export const crTirage = (d: CrData, prev: Tirage[] = []): Tirage | null => (ctMisDeCote.montrer ? crTirer(d, prev) : crTotals(d.ex).sets ? { k: 'couv' } : null);
// carte gagnée à montrer. Une carte rangée avec un ancien style s'affiche en couverture ; son document n'est pas changé
export const crGagne = (d: CrData, won: Tirage | null | undefined, o: CrOpt = {}): Card | null => (ctMisDeCote.montrer && won?.k !== 'couv' ? crHist(d, won, o) : crCouv(d, o));
// ce que propose « Partager » ; ouverte = la pochette de cette séance est ouverte (ou il n'y en a pas)
export const crPartage = (d: CrData, won: Tirage | null | undefined, ouverte: boolean, o: CrOpt = {}): Card[] => [crCouv(d, o), ouverte && ctMisDeCote.montrer && won?.k !== 'couv' ? crHist(d, won, o) : null].filter((c): c is Card => !!c);

// ---------- le cadrage ---------- x, y : 0 à 1 (bord gauche ou haut … bord droit ou bas), z : zoom 1 à 3. La photo remplit toujours la carte
export type Photo = { src: string; w: number; h: number; x: number; y: number; z: number };
export const CV_ZMAX = 3;
const cv01 = (v: number) => Math.min(1, Math.max(0, v));
export function cvPlace(p: Photo, W: number, H: number) { const k = Math.max(W / p.w, H / p.h) * Math.min(CV_ZMAX, Math.max(1, p.z || 1)), w = p.w * k, h = p.h * k; return { x: cdR((W - w) * cv01(p.x)), y: cdR((H - h) * cv01(p.y)), w: cdR(w), h: cdR(h) }; }
// glisser de dx, dy (en unités de la carte), zoomer autour du milieu
export function cvGlisse(p: Photo, W: number, H: number, dx: number, dy: number): Photo { const q = cvPlace(p, W, H), f = (v: number, d: number, room: number) => (room > 0.5 ? cv01(v - d / room) : v); return { ...p, x: f(p.x, dx, q.w - W), y: f(p.y, dy, q.h - H) }; }
export function cvZoom(p: Photo, W: number, H: number, z: number): Photo {
  const a = cvPlace(p, W, H), n = { ...p, z: Math.min(CV_ZMAX, Math.max(1, z)) }, b = cvPlace(n, W, H), f = (v: number, S: number, x0: number, w0: number, w1: number) => (w1 - S > 0.5 ? cv01(((S / 2 - x0) / w0 * w1 - S / 2) / (w1 - S)) : v);
  return { ...n, x: f(p.x, W, a.x, a.w, b.w), y: f(p.y, H, a.y, a.h, b.h) };
}

// ---------- le dessin ----------
const CV_FOND = ['#5A2136', '#17131A']; // sans photo : cerise ; noir et blanc : presque noir
export const COUVERTURE: Modele = { id: 'couverture', name: 'La couverture', for: 'couv', draw(c: Card, o: DrawOpt): Draw {
  const W = 1080, H = o.sq ? 1080 : 1920, v = c.couv!, M = 72, room = W - 2 * M, q = o.sq ? 0.82 : 1, I: Item[] = [], halo = o.tr ? 1 : undefined, ph = o.tr ? null : o.photo;
  const T = (s: string, x: number, y: number, fs: number, fw: number, a: Txt['a'], serif?: boolean, op?: number) => { I.push({ t: 't', x, y: cdR(y), fs: cdR(fs), fw, fill: '#FFFFFF', s, a, ...(serif ? { ff: 'serif' as const } : {}), ...(op ? { o: op } : {}), ...(halo ? { halo } : {}) }); };
  const fit = (s: string, fs: number, r = room) => Math.min(fs, r / Math.max(1, cdW(s)));
  // « ronds » : sur le bilan, les deux boutons (photo, couleur) couvrent le coin en bas à droite ; les textes du bas s'arrêtent avant (29/12/2026).
  // L'image partagée n'a pas de boutons : elle garde toute la largeur. Un nom trop long pour rester lisible se met sur deux lignes, coupé au milieu.
  const bas = o.ronds ? room - 276 : room;
  const deux = (s: string): string[] => { const w = s.split(' '); if (w.length < 2 || bas / Math.max(1, cdW(s)) >= 40) return [s]; const c = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]); return c.reduce((a, b) => (Math.max(...b.map(cdW)) < Math.max(...a.map(cdW)) ? b : a)); };
  if (ph) I.push({ t: 'i', src: ph.src, bw: !!o.bw, ...cvPlace(ph, W, H) });
  const ill = !ph && !o.tr ? o.ill : null; // sans photo : le personnage, entre l'en-tête et le titre (placé plus bas, quand on connaît la place)
  const mast = Math.min(276 * q, room / cdW(c.top)); T(c.top, W / 2, 42 + mast * 0.8, mast, 400, 'middle', true);
  const y0 = 42 + mast * 0.8 + 96 * q; T(v.left, M, y0, 40, 500, 'start'); T(v.right, W - M, y0, 40, 500, 'end');
  // de bas en haut : la deuxième ligne, la première, le grand titre, le nom
  let y = H - (o.sq ? 64 : 104);
  [v.b, v.a].forEach(([h, s]) => { if (s) { T(s, M, y, fit(s, 41, bas), 500, 'start', false, 0.9); y -= 41 * 1.32; } const L = deux(h), fs = Math.min(...L.map(x => fit(x, 57, bas))); [...L].reverse().forEach((x, i) => { if (i) y -= fs * 1.12; T(x, M, y, fs, 700, 'start', true); }); y -= fs + 42 * q; });
  const fs = Math.min(140 * q, ...v.title.map(l => bas / cdW(l) * 1.12)); // une police de titre fine : plus étroite que la mesure
  y += 4; [...v.title].reverse().forEach(l => { T(l, M, y, fs, 400, 'start', true); y -= fs * 1.02; });
  if (o.who) T(o.who, M, y - 6, fit(o.who, 46), 600, 'start');
  if (ill) { const top = y0 + 44, bot = y + fs * 0.1 - (o.who ? 70 : 0) - 20, h = Math.max(0, Math.min(bot - top, (room * 0.86) * ill.h / ill.w)), w = h * ill.w / ill.h; if (h > 160) I.unshift({ t: 'i', src: ill.src, bw: false, ill: true, x: cdR((W - w) / 2), y: cdR(top + (bot - top - h) / 2), w: cdR(w), h: cdR(h) }); }
  if (ph) { // un voile sombre derrière les textes du haut et du bas (lisibles même sur une photo blanche), presque rien au milieu
    const h = y0 / H, b = y / H, m = (k: number) => cdR(h + (b - h) * k), noir = (at: number, op: number): [number, string, number] => [at, '#000000', op];
    I.splice(1, 0, { t: 'p', d: `M0 0H${W}V${H}H0Z`, fill: { g: [0, 0, 0, H], c: [noir(0, 0.5), noir(cdR(h), 0.46), noir(m(0.35), 0.04), noir(m(0.6), 0.04), noir(cdR(b), 0.46), noir(1, 0.8)] } });
  }
  return { w: W, h: H, bg: o.tr ? null : CV_FOND[o.bw ? 1 : 0], items: I };
} };
export const cvTextes = CV_TITRES; // pour les tests
