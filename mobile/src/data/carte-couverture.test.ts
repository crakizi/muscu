/// <reference types="node" />
// La couverture (24/12/2026) : bon titre selon la séance, textes vrais et sobres, charges cachées, cadrage de la photo, rien ne dépasse.
// Lancer depuis mobile/ : node --test src/data/carte-couverture.test.ts   (l'app web joue le même code : dev/testcartes.py)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { COUVERTURE, crCouv, crGagne, crPartage, crTirage, cvCas, cvGlisse, cvPlace, cvTextes, cvZoom, type Photo } from './carte-couverture.ts';
import { ctMisDeCote, ctStyles, type Tirage } from './carte-tirage.ts';
import { cdCard, LIBRES } from './carte-modeles.ts';
import type { CrData, CrEx } from './cartes.ts';

const NOW = new Date(2026, 11, 24, 19).getTime(), J = 864e5;
const best = (w: number, r: number) => ({ n: 3, charge: { w, r, d: NOW - 21 * J }, reps: { w, r, d: NOW - 21 * J }, volume: { w, r, d: NOW - 21 * J }, aid: { w, r, d: NOW - 21 * J }, time: null, dist: null }) as never;
const ex = (sets: number[][], o: Partial<CrEx> = {}): CrEx => ({ id: 'dc', name: 'Développé couché barre', mt: 'wr', mus: ['Pectoraux'], sets: sets.map(([w, r]) => ({ w, r })), all: null, year: null, ...o }) as CrEx;
const D = (o: Partial<CrData> = {}): CrData => ({ id: 'w-1', name: 'Haut du corps', day: 'jeu. 24 déc.', now: NOW, start: NOW, last: NOW - 3 * J, lb: false, durMs: 52 * 6e4, n: 48, first: NOW - 60 * J, week: 1, next: null, ex: [ex([[60, 10], [60, 8]])], ...o });
const REC = (o: Partial<CrData> = {}) => D({ ex: [ex([[82.5, 8], [80, 7]], { all: best(80, 8), year: best(80, 8) })], ...o });
const REPS = (o: Partial<CrData> = {}) => D({ ex: [ex([[80, 10]], { all: best(80, 8), year: best(80, 8) })], ...o });
const CAS: Record<string, CrData> = { c: REC(), r: REPS(), y: D({ ex: [ex([[82.5, 8]], { all: best(100, 9), year: best(80, 8) })] }), p: D({ n: 1, last: null }), e: D({ n: 50 }), b: D({ last: NOW - 14 * J }), l: D({ durMs: 92 * 6e4 }), z: D({ ex: [ex([[0, 20]], { mt: 'r', mus: ['Abdos'] })] }), a: D() };

test('le bon titre pour chaque situation, la plus forte d’abord', () => {
  for (const k in CAS) assert.equal(cvCas(CAS[k]).k, k);
  assert.equal(cvCas(REC({ n: 50, last: NOW - 40 * J, durMs: 92 * 6e4 })).k, 'c', 'le record passe avant tout'); assert.equal(cvCas(D({ last: NOW - 13 * J })).k, 'a', '13 jours : pas un retour');
  assert.equal(cvCas(D({ durMs: 400 * 6e4 })).k, 'a', 'durée oubliée : pas « longue »'); assert.equal(cvCas(D({ last: undefined })).k, 'a', 'page web plus ancienne, sans la date d’avant');
  assert.equal(cvCas(D({ ex: [ex([[20, 8]], { mt: 'assist' })] })).k, 'a'); assert.equal(cvCas(D({ ex: [ex([[0, 0]], { mt: 'dist' })] })).k, 'a'); assert.equal(crCouv(D({ ex: [] })), null);
});
test('les deux lignes disent la vraie séance', () => {
  const c = crCouv(CAS.c)!.couv!; assert.deepEqual([c.left, c.right], ['Décembre 2026', 'Séance n° 48']); assert.match(c.title.join(' '), /82,5 kilos/); assert.deepEqual(c.a, ['Développé couché barre', '8 répétitions, +2,5 kg']); assert.deepEqual(c.b, ['52 minutes, 2 séries', '1\u202f220 kg soulevés']);
  assert.deepEqual(crCouv(CAS.r)!.couv!.a, ['Développé couché barre', '80 kg × 10, +2 reps']); assert.deepEqual(crCouv(D({ ex: [ex([[60, 10]]), ex([[20, 8]], { id: 'b', mus: ['Biceps'] }), ex([[20, 8]], { id: 'd', mus: ['Dos – largeur'] })] }))!.couv!.a, ['Haut du corps', 'Biceps, dos et pectoraux']);
  assert.match(crCouv(CAS.l)!.couv!.b[0], /^1 h 32, /); assert.equal(crCouv(D({ durMs: null }))!.couv!.b[0], '2 séries'); assert.match(crCouv(REC({ lb: true }))!.couv!.title.join(' '), /livres/);
});
test('charges cachées : aucune charge, ni dans le titre ni dans les lignes', () => {
  for (const k in CAS) for (let n = 1; n < 20; n++) assert.ok(!/82,5|\b80\b|\b60\b|soulev|kilos/.test(JSON.stringify(crCouv({ ...CAS[k], n: k === 'e' ? n * 50 : k === 'p' ? 1 : n * 10 + 1 }, { hide: true }))), k);
});
test('titre stable, différent à la séance suivante, réserves assez grandes', () => {
  for (const k of ['c', 'r', 'a', 'b', 'l', 'z']) { const t = (n: number) => crCouv({ ...CAS[k], n })!.name; assert.equal(t(41), t(41)); assert.notEqual(t(41), t(42)); }
  const all = Object.values(cvTextes).flat(); assert.equal(new Set(all).size, all.length); assert.ok(all.length >= 48);
  for (const s of all) { assert.ok(!/\bIA\b|flemme|canapé|courbature|excuse|trembl|champion|héros|guerrier|\bmec\b|homme|femme|gros|gras|mince|faible|débutant|prêt|fort\b|seul\b/i.test(s), s); assert.ok(!s.includes("'"), s); assert.ok(s.split('|').length <= 2 && s.length < 32, s); }
});
test('rien ne dépasse, rien ne se touche : tous les titres, carré et vertical, nom d’exercice très long', () => {
  const long = 'Développé couché incliné à la machine convergente prise neutre unilatéral', photo: Photo = { src: 'x', w: 3000, h: 2000, x: 0.5, y: 0.5, z: 1 };
  for (const k in CAS) for (let n = 0; n < 12; n++) for (const sq of [false, true]) for (const who of ['', 'Marie-Antoinette Dupont-L.']) {
    const d = { ...CAS[k], n: k === 'e' ? (n + 1) * 50 : k === 'p' ? 1 : 101 + n * 2 - (n % 2), ex: CAS[k].ex.map(e => ({ ...e, name: long })) }, g = cdCard(crCouv(d)!, { sq, who, photo }), T = g.items.flatMap(i => (i.t === 't' ? [i] : []));
    assert.equal(g.items[0].t, 'i'); assert.ok(!/undefined|NaN|[{}]/.test(T.map(t => t.s).join())); const L = T.filter(t => t.a === 'start').sort((a, b) => a.y - b.y); assert.equal(L[0].s, 'Décembre 2026');
    for (let i = 1; i < L.length; i++) assert.ok(L[i].y - L[i].fs * 0.8 > L[i - 1].y, `${sq} ${k} : « ${L[i - 1].s} » touche « ${L[i].s} »`); assert.ok(L[L.length - 1].y < g.h - 40); for (const t of T) assert.ok(t.fs >= 22, `${t.s} : ${t.fs}`);
  }
  assert.ok(!LIBRES.includes(COUVERTURE), 'la couverture a sa carte à elle, pas dans le choix des modèles');
});
test('fond : couleur, noir et blanc, transparent ; sans photo aussi', () => {
  const c = crCouv(D())!, p: Photo = { src: 'x', w: 100, h: 100, x: 0.5, y: 0.5, z: 1 }; assert.notEqual(cdCard(c, {}).bg, cdCard(c, { bw: true }).bg); const t = cdCard(c, { tr: true, photo: p }); assert.equal(t.bg, null); assert.ok(t.items.every(i => i.t === 't' && i.halo));
  const q = cdCard(c, { photo: p, bw: true }).items[0]; assert.ok(q.t === 'i' && q.bw);
});
test('cadrage : la photo remplit toujours la carte ; glisser et zoomer restent dans les bords', () => {
  for (const [w, h] of [[4000, 3000], [1000, 3000], [1080, 1920], [50, 50]]) for (const [W, H] of [[1080, 1920], [1080, 1080]]) { let p: Photo = { src: '', w, h, x: 0.5, y: 0.5, z: 1 };
    for (let i = 0; i < 60; i++) { p = i % 3 ? cvGlisse(p, W, H, (i * 97) % 500 - 250, (i * 61) % 700 - 350) : cvZoom(p, W, H, (i * 7) % 40 / 10); const q = cvPlace(p, W, H); assert.ok(q.x <= 0.02 && q.y <= 0.02 && q.x + q.w >= W - 0.02 && q.y + q.h >= H - 0.02, JSON.stringify([p, q])); } }
  const a: Photo = { src: '', w: 4000, h: 3000, x: 0.5, y: 0.5, z: 1 }, b = cvGlisse(a, 1080, 1920, 100, 0); assert.ok(Math.abs(cvPlace(b, 1080, 1920).x - cvPlace(a, 1080, 1920).x - 100) < 0.1, 'la photo suit le doigt'); assert.equal(cvZoom(a, 1080, 1920, 9).z, 3); assert.equal(cvZoom(a, 1080, 1920, 0).z, 1);
});
test('texte lisible même sur une photo toute blanche', () => {
  const lum = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), p: Photo = { src: 'x', w: 9, h: 9, x: 0.5, y: 0.5, z: 1 };
  for (const sq of [false, true]) { const g = cdCard(crCouv(REC())!, { sq, photo: p }), v = g.items[1]; assert.ok(v.t === 'p' && typeof v.fill === 'object'); const C = (v.fill as unknown as { c: [number, string, number][] }).c;
    const op = (y: number) => { const n = C.findIndex(c => c[0] >= y), a = C[Math.max(0, n - 1)], b = C[n]; return b[0] === a[0] ? b[2] : a[2] + (b[2] - a[2]) * (y - a[0]) / (b[0] - a[0]); };
    for (const t of g.items) if (t.t === 't') assert.ok(1.05 / (lum(1 - op((t.y - t.fs * 0.35) / g.h)) + 0.05) >= 3, `${sq ? 'carré' : 'story'} : ${t.s}`); }
});
test('cartes mises de côté : aucune ne sort, sur 540 séances, même rangées avec un ancien style', () => {
  assert.equal(ctMisDeCote.montrer, false, 'le réglage est livré éteint'); let n = 0; const K = Object.keys(CAS), MOTS = /hippopotame|éléphant|girafe|vache|valise|recherche|K\.O\.|monstre|La Fonte|Récompense|litre/i;
  for (let i = 0; i < 540; i++) { const k = K[i % K.length], d = { ...CAS[k], id: `w-${i}`, n: k === 'p' ? 1 : k === 'e' ? 50 : 101 + i % 40 }, old: Tirage | null = [null, { k: 'couv' }, { k: 'tour' }, { k: 'ko', t: 'a' }, { k: 'une', t: 'a1', p: 'a' }, { k: 'avis', t: 'a' }, { k: 'monstre' }][i % 7] as Tirage | null, keep = JSON.stringify(old);
    assert.deepEqual(crTirage(d, [{ k: 'ko' }]), { k: 'couv' }); const g = crGagne(d, old, { hide: i % 3 === 0 })!, P = crPartage(d, old, i % 2 === 0, {}); assert.equal(g.k, 'couv'); assert.deepEqual(P.map(c => c.k), ['couv']); assert.equal(JSON.stringify(old), keep);
    const D2 = cdCard(g, {}); assert.ok(D2.items.every(x => x.t !== 'c'), 'pas de disque'); assert.ok(!MOTS.test(JSON.stringify([g, D2]))); n++; }
  assert.equal(n, 540); assert.equal(crTirage(D({ ex: [] })), null); assert.equal(crGagne(D({ ex: [] }), null), null); assert.deepEqual(crPartage(D({ ex: [] }), null, true), []);
});
test('réglage rallumé : les cartes de côté reviennent, une carte gagnée en couverture reste une couverture', () => {
  ctMisDeCote.montrer = true; try { const d = REC(); assert.ok(ctStyles(d).includes(crTirage(d)!.k as never)); assert.equal(crGagne(d, { k: 'ko', t: 'a' })!.k, 'ko'); assert.equal(crGagne(d, { k: 'couv' })!.k, 'couv'); assert.deepEqual(crPartage(d, { k: 'ko', t: 'a' }, true).map(c => c.k), ['couv', 'ko']); assert.equal(crPartage(d, { k: 'ko' }, false).length, 1); }
  finally { ctMisDeCote.montrer = false; }
});
