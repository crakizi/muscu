/// <reference types="node" />
// Cartes qui racontent (24/12/2026) : choix de la carte, tour, journal, K.O., avis, monstre, charges cachées, séance corrigée.
// Lancer depuis mobile/ : node --test src/data/carte-tirage.test.ts   (l'app web joue le même code : dev/testcartes.py)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { crHist, crTirer, ctIlYa, ctMuscles, ctPick, ctStyles, ctTextes, ctTour, type Tirage } from './carte-tirage.ts';
import { LIBRES } from './carte-modeles.ts';
import type { CrData, CrEx } from './cartes.ts';

const NOW = new Date(2026, 11, 24, 19).getTime(), J = 864e5;
const best = (w: number, r: number, d: number) => ({ n: 3, charge: { w, r, d }, reps: { w, r, d }, volume: { w, r, d }, aid: { w, r, d }, time: null, dist: null });
const ex = (sets: number[][], o: Partial<CrEx> = {}): CrEx => ({ id: 'dc', name: 'Développé couché barre', mt: 'wr', mus: ['Pectoraux'], sets: sets.map(([w, r]) => ({ w, r })), all: null, year: null, ...o }) as CrEx;
const D = (o: Partial<CrData> = {}): CrData => ({ id: 'w-1', name: 'Haut du corps', day: 'jeu. 24 déc.', now: NOW, start: NOW, lb: false, durMs: 52 * 6e4, n: 12, first: NOW - 60 * J, week: 1, next: null, ex: [ex([[60, 10], [60, 8]])], ...o });
const REC = (o: Partial<CrData> = {}) => D({ ex: [ex([[82.5, 8], [80, 7]], { all: best(80, 8, NOW - 21 * J) as never, year: best(80, 8, NOW - 21 * J) as never })], ...o });
const ids = Array.from({ length: 400 }, (_, i) => `w-${1700000000000 + i * 7777777}`);

test('styles possibles : K.O. et avis seulement avec un vrai record, tour seulement avec une charge, vide = aucune', () => {
  assert.deepEqual(ctStyles(D()).sort(), ['monstre', 'tour', 'une']); assert.deepEqual(ctStyles(REC()).sort(), ['avis', 'ko', 'monstre', 'tour', 'une']);
  assert.deepEqual(ctStyles(D({ ex: [ex([[0, 20]], { mt: 'r' })] })).sort(), ['monstre', 'une']); assert.deepEqual(ctStyles(D({ ex: [ex([[20, 8]], { mt: 'assist' })] })).sort(), ['monstre', 'une'], "l'aide n'est pas une charge");
  assert.deepEqual(ctStyles(D({ ex: [ex([])] })), []); assert.equal(crTirer(D({ ex: [] })), null); assert.equal(crHist(D({ ex: [] }), null), null);
  const annee = D({ ex: [ex([[82.5, 8]], { all: best(100, 8, NOW - 500 * J) as never, year: best(80, 8, NOW - 21 * J) as never })] }); assert.ok(!ctStyles(annee).includes('ko'), "meilleur de l'année : pas un K.O.");
});
test('tirage stable, tous les styles sortent, jamais deux fois de suite le même', () => {
  const seen: Record<string, number> = {}; let prev: Tirage[] = [];
  for (const id of ids) { const d = REC({ id }), a = crTirer(d, prev)!; assert.deepEqual(crTirer(d, prev), a); if (prev.length) assert.notEqual(a.k, prev[prev.length - 1].k); seen[a.k] = (seen[a.k] || 0) + 1; prev = [...prev, a]; }
  assert.equal(Object.keys(seen).length, 5); for (const k in seen) assert.ok(seen[k] > 50, `${k} : ${seen[k]} sur 400`);
});
test('textes : un titre ne revient pas avant que toute sa réserve soit passée', () => {
  let prev: Tirage[] = []; for (const id of ids) prev = [...prev, crTirer(D({ id }), prev)!];
  const une = prev.filter(x => x.k === 'une'); assert.ok(une.length > 80);
  for (const [f, size] of [['t', 24], ['p', 18]] as const) for (let i = 0; i + size <= une.length; i++) assert.equal(new Set(une.slice(i, i + size).map(x => x[f])).size, size, `${f} répété en moins de ${size}`);
  assert.equal(ctPick(['a', 'b', 'c'], 'x', ['b', 'a', 'c', 'a']), 'b', 'tous vus : le plus ancien');
  const mon = prev.filter(x => x.k === 'monstre').slice(0, 32).map(x => x.t); assert.equal(new Set(mon).size, mon.length, 'noms de monstres tous différents');
});
test('tour : total exact, en kilos et en livres, du plus petit au plus énorme, 5 sortes au plus', () => {
  for (const lb of [false, true]) for (const t of [1, 2, 3, 9, 10, 23, 24, 47, 59, 99, 123, 480, 640, 999, 1500, 3100, 5999, 8240, 12345, 23456, 45678, 99999, 123456, 987654]) for (const seed of ['w-1', 'w-2', 'w-3']) {
    const L = ctTour(t, lb, seed), sum = L.reduce((a, x) => a + Number(x.w.replace(/[^\d]/g, '')), 0); assert.equal(sum, t, `${t} ${lb ? 'lb' : 'kg'} : ${L.map(x => x.txt)}`);
    assert.ok(L.length >= 1 && L.length <= 5, `${t} : ${L.length} sortes, ${L.map(x => x.txt)}`); assert.ok(L.every(x => x.n < 17), `${t} : ${L.map(x => x.txt)}`); assert.deepEqual(ctTour(t, lb, seed), L);
  }
  for (let t = 1; t < 9000; t += 37) for (const lb of [false, true]) { const L = ctTour(t, lb, 'w-9'); assert.equal(L.reduce((a, x) => a + Number(x.w.replace(/[^\d]/g, '')), 0), t); assert.ok(L.length <= 5, `${t}`); }
  assert.deepEqual(ctTour(0, false, 'a'), []); assert.ok(new Set(ids.slice(0, 30).map(i => ctTour(8240, false, i).map(x => x.txt).join())).size > 5, 'la tour change d’une séance à l’autre');
});
test('tour : la carte dit le total et tous ses objets ; charges cachées : ni total ni objets', () => {
  const c = crHist(REC(), { k: 'tour' })!; assert.equal(c.big, '1\u202f220'); assert.equal(c.unit, 'kg'); for (const x of c.objs!) assert.ok(c.name.includes(x.txt)); assert.equal(c.foot, 'Et toi, tu portes quoi ?');
  const h = crHist(REC(), { k: 'tour' }, { hide: true })!; assert.deepEqual(h.objs, []); assert.equal(h.name, 'Son poids reste entre nous.'); assert.ok(!/1.?220|82,5|kg/.test(JSON.stringify(h)));
  assert.equal(crHist(REC({ lb: true }), { k: 'tour' })!.unit, 'lb');
});
test('K.O. : la phrase dit quand, avec le bon avant', () => {
  const c = crHist(REC(), { k: 'ko', t: 'a' })!; assert.equal(c.name, 'J’ai battu quelqu’un de coriace : moi, il y a 3 semaines.'); assert.equal(c.big, '82,5'); assert.equal(c.old, 'Avant : 80 kg × 8'); assert.equal(c.l1, 'Développé couché barre');
  const t = (j: number) => ctIlYa(NOW - j * J, NOW); assert.deepEqual([0, 1, 5, 14, 60, 61, 200, 365, 800].map(t), ['plus tôt dans la journée', 'hier', 'il y a 5 jours', 'il y a 2 semaines', 'il y a 8 semaines', 'il y a 2 mois', 'il y a 6 mois', 'il y a 1 an', 'il y a 2 ans']); assert.equal(ctIlYa(null, NOW), 'la dernière fois');
  assert.equal(ctIlYa(new Date(2026, 11, 23, 23).getTime(), new Date(2026, 11, 24, 7).getTime()), 'hier');
});
test('charges cachées : plus aucune charge sur aucune carte, un texte de remplacement pour le défi', () => {
  for (const id of ids.slice(0, 80)) for (const k of ctStyles(REC())) { const c = crHist(REC({ id }), { k }, { hide: true })!; assert.ok(!/82,5|\b80\b|1.?220/.test(JSON.stringify(c)), JSON.stringify(c)); }
  const a = crHist(REC(), { k: 'avis', t: 'a' }, { hide: true })!; assert.equal(`${a.big} ${a.unit}`, '+2,5 kg de mieux'); assert.equal(a.l1, 'quelqu’un qui progresse autant que ça');
  const b = crHist(REC(), { k: 'avis', t: 'a' })!; assert.equal(`${b.big} ${b.unit}`, '82,5 kg × 8'); assert.equal(b.l1, 'quelqu’un qui fait mieux que ça'); assert.equal(b.l2, 'Récompense : tout mon respect');
  const u = crHist(REC(), { k: 'une', t: 'c1', p: 'a' })!; assert.equal(u.name, '82,5 kg : record confirmé'); assert.ok(!/\d+,\d kg/.test(crHist(REC(), { k: 'une', t: 'c1', p: 'a' }, { hide: true })!.name));
});
test('monstre : muscles du jour, couronne avec un record, nom stable', () => {
  const d = D({ ex: [ex([[60, 10], [60, 8], [60, 8]], { mus: ['Dos – largeur', 'Dos – épaisseur'] }), ex([[20, 10]], { id: 'b', mus: ['Biceps'] })] }); assert.deepEqual(ctMuscles(d), [{ g: 'dos', n: 3 }, { g: 'biceps', n: 1 }]);
  const c = crHist(d, { k: 'monstre', t: 'Dorsozor' })!; assert.equal(c.name, 'Dorsozor'); assert.equal(c.l1, '3 séries de dos : il a un dos géant.'); assert.equal(c.l2, '1 série de biceps : il a aussi des bras d’acier.'); assert.deepEqual(c.mon, { base: 'dos', two: 'biceps', crown: false });
  const r = crHist(REC(), { k: 'monstre' })!; assert.equal(r.l2, '1 record : il porte la couronne.'); assert.equal(crHist(REC(), { k: 'monstre' })!.name, r.name);
  assert.ok(crHist(D({ ex: [ex([[60, 10]], { mus: undefined })] }), { k: 'monstre' })!.name, 'exercice perso sans muscle');
  assert.notEqual(crHist(REC(), { k: 'monstre', t: 'Dorsozor' })!.name, 'Dorsozor', 'séance corrigée : plus de dos, un autre nom');
});
test('séance corrigée : les chiffres suivent ; record disparu, un style vrai prend la place, et il revient', () => {
  const won: Tirage = { k: 'ko', t: 'a' }; assert.equal(crHist(REC(), won)!.k, 'ko'); const c = crHist(D(), won)!; assert.ok(['monstre', 'tour', 'une'].includes(c.k)); assert.deepEqual(crHist(D(), won), c); assert.equal(crHist(REC(), won)!.k, 'ko');
});
test('première séance et séance anniversaire : un titre à part', () => {
  for (const id of ids.slice(0, 30)) { assert.match(crTirer(D({ id, n: 1 }), [{ k: 'monstre' }, { k: 'tour' }, { k: 'monstre' }])!.t || 'p', /^p|zor|/); const c = crHist(D({ id, n: 1 }), { k: 'une' })!; assert.match(c.name, /Première|Numéro 1|Naissance|Jour 1/); assert.match(crHist(D({ id, n: 25 }), { k: 'une' })!.name, /25/); }
});
test('textes neutres : pas de mot interdit, pas de trou, assez de choix, majuscule et longueur', () => {
  const all = Object.values(ctTextes).flatMap(x => Object.values(x)); assert.equal(new Set(all).size, all.length); assert.ok(Object.keys(ctTextes.titres).length >= 45 && Object.keys(ctTextes.phrases).length >= 18);
  for (const s of all) { assert.ok(!/\bIA\b|flemme|canapé|courbature|excuse|chocolat|gravité|champion|héros|guerrier|\bmec\b|homme|femme|gros|gras|mince|maigre|faible|débutant|nul\b|moche|fesse|Pro\b|gratuit/i.test(s), s); assert.ok(s.length <= 74, s); assert.ok(!s.includes("'"), `apostrophe droite : ${s}`); }
  for (const id of ids.slice(0, 120)) for (const d of [D({ id }), REC({ id }), D({ id, durMs: null, ex: [ex([[0, 12]], { mt: 'r', mus: [] })] })]) for (const k of ctStyles(d)) { const c = crHist(d, { k })!; assert.ok(!/undefined|NaN|[{}]| , |^ :/.test([c.top, c.big, c.unit, c.name, c.l1, c.l2, c.old].join('|')), JSON.stringify(c)); }
});
test('tous les modèles savent dessiner ces cartes', () => {
  for (const m of LIBRES) for (const id of ids.slice(0, 40)) for (const k of ctStyles(REC())) for (const hide of [false, true]) for (const sq of [false, true]) {
    const c = crHist(REC({ id }), { k }, { hide })!, g = m.draw(c, { sq }), y = g.items.flatMap(i => (i.t === 't' && !i.a ? [i.y] : [])), sig = g.items.find(i => i.t === 't' && i.a); assert.ok(Math.min(...y) > 20 && Math.max(...y) < (sig as { y: number }).y - 30, `${k} ${sq ? 'carré' : 'story'} : ${c.name}`);
  }
});
