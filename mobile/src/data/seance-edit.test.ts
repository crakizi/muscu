/// <reference types="node" />
// « Modifier la séance » (livraison 4 du bloc Exercices, 30/11) : mêmes cas que l'app web (dev/testmodifier.py).
// Lancer depuis mobile/ : node --test src/data/seance-edit.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { orderAfterMove, removeInfo, removeText, visibleIdx, type EditEx } from './seance-edit.ts';

const C = JSON.parse(readFileSync(new URL('./seance-edit.cases.json', import.meta.url), 'utf8')) as {
  visible: { why: string; ex: EditEx[]; got: number[] }[];
  order: { why: string; ex: EditEx[]; from: number; to: number; got: number[] }[];
  remove: { why: string; e: EditEx; got: { can: boolean; kind: 'hide' | 'drop'; n: number } }[];
  text: { name: string; n: number; title: string; msg: string }[];
};

for (const c of C.visible) test(c.why, () => assert.deepEqual(visibleIdx(c.ex), c.got));
for (const c of C.order) test(c.why, () => assert.deepEqual(orderAfterMove(c.ex, c.from, c.to), c.got));
for (const c of C.remove) test(c.why, () => assert.deepEqual(removeInfo(c.e), c.got));
for (const c of C.text) test(`texte de confirmation (${c.n} série${c.n > 1 ? 's' : ''})`, () => assert.deepEqual(removeText(c.name, c.n), { title: c.title, msg: c.msg }));
