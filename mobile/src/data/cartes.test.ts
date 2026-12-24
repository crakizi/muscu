/// <reference types="node" />
// Cartes à partager et fin de séance (24/12/2026) : mêmes cas que l'app web (cartes.cases.json, dev/testcartes.py).
// Lancer depuis mobile/ : node --test src/data/cartes.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { cdDisc } from './carte-disque.ts';
import { cdCard, LIBRES, MODELES, modeleOf } from './carte-modeles.ts';
import { type CrData, crCards, crFin, type CrOpt } from './cartes.ts';

type Case = { why: string; d: CrData; o: CrOpt; cards: Record<string, unknown>[] | null; fin: Record<string, unknown> | null };
const C = JSON.parse(readFileSync(new URL('./cartes.cases.json', import.meta.url), 'utf8')) as Case[];
const pick = (got: object, want: object) => Object.fromEntries(Object.keys(want).map(k => [k, (got as Record<string, unknown>)[k]]));

for (const c of C) test(c.why, () => {
  if (c.cards) { const L = crCards(c.d, c.o); assert.equal(L.length, c.cards.length, L.map(x => x.k).join()); L.forEach((x, i) => assert.deepEqual(pick(x, c.cards![i]), c.cards![i])); }
  if (c.fin) {
    const f = crFin(c.d), flat = { ...f, ...(f.hero || {}), figs: f.figs.map(x => `${x.v} ${x.u}`), recs: f.recs.length, order: f.recs.map(r => `${r.name}:${r.kind}:${r.medal}`) };
    assert.deepEqual(pick(flat, c.fin), c.fin);
  }
});

const text = (d: ReturnType<typeof cdCard>) => d.items.flatMap(i => (i.t === 't' ? [i.s] : []));
// tout modèle de la liste, présent ou futur
test('modèles : bonne taille, fond transparent respecté, tout reste dans la carte, le nom seulement s’il est donné', () => {
  assert.equal(new Set(MODELES.map(m => m.id)).size, MODELES.length); assert.equal(modeleOf('retiré'), MODELES[0]);
  for (const m of LIBRES) for (const c of C) for (const k of crCards(c.d, c.o)) for (const sq of [false, true]) for (const tr of [false, true]) {
    const g = m.draw(k, { sq, tr }), at = `${m.id} : ${c.why}`; assert.deepEqual([g.w, g.h], [1080, sq ? 1080 : 1920], at); assert.equal(g.bg === null, tr, at); assert.ok(g.items.length, at);
    for (const i of g.items) if (i.t === 't') { assert.ok(i.y > 0 && i.y < g.h && i.x >= 0 && i.x <= g.w, at); assert.ok(!/undefined|NaN|…/.test(i.s), at); } else assert.ok(!/NaN|undefined/.test(JSON.stringify(i)), at);
    assert.ok(text(g).join(' ').includes(k.big), at); assert.ok(!text(g).join().includes('Zoé')); assert.ok(text(m.draw(k, { sq, tr, who: 'Zoé' })).join().includes('Zoé'), at);
  }
});
test('disque : rien ne sort de la carte, le nom est écrit en entier, sur toutes les cartes, en story et en carré', () => {
  for (const c of C) for (const k of crCards(c.d, c.o)) for (const o of [{}, { sq: true }, { tr: true }, { sq: true, tr: true, who: 'Un nom vraiment long !!' }]) {
    const g = cdCard(k, o), T = text(g); assert.equal(g.h, 'sq' in o && o.sq ? 1080 : 1920);
    assert.ok(T.join(' ').includes(k.name), k.name); assert.ok(!T.some(s => s.includes('…')), c.why);
    const y = g.items.flatMap(i => (i.t === 't' ? [i.y] : [])); assert.ok(Math.min(...y) > 30 && Math.max(...y) < g.h - 20, c.why);
    const sig = g.items.find(i => i.t === 't' && i.s === 'Muscu'); assert.ok(sig && sig.t === 't');
    for (const i of g.items) if (i.t === 't' && !i.a) assert.ok(i.y < (sig as { y: number }).y - 40, `${c.why} : « ${i.s} » touche la signature`);
  }
});
test('disque : fond transparent = pas de fond, ombre sous le texte ; le nom seulement s’il est donné', () => {
  const k = crCards(C[0].d)[0], a = cdCard(k), b = cdCard(k, { tr: true });
  assert.equal(a.bg, '#361923'); assert.equal(b.bg, null); assert.ok(b.items.some(i => i.t === 't' && i.halo)); assert.ok(!a.items.some(i => i.t === 't' && i.halo));
  assert.ok(!text(a).includes('Zoé')); assert.ok(text(cdCard(k, { who: 'Zoé' })).includes('Zoé'));
});
test('disque : un trait par série, doré pour la série record', () => {
  const s = crCards(C[0].d)[1], L = cdDisc(s, 101, 101, 202).filter(i => i.t === 'p'); assert.equal(L.length, 15);
  assert.equal(L.filter(i => i.t === 'p' && i.stroke === '#E8C15A').length, 1);
});
test('nom sans espace, très long (exercice perso) : il rétrécit, il ne dépasse pas', () => {
  const k = { ...crCards(C[0].d)[0], name: 'A'.repeat(80) }; const g = cdCard(k), t = g.items.find(i => i.t === 't' && i.s.startsWith('AAA')); assert.ok(t && t.t === 't' && t.fs * 80 * 0.6 < 1000);
});
