/// <reference types="node" />
// Copie du moteur « Modifier la séance » injectée par le pont (livraison 4, 30/11) : jouée dans Node avec un faux moteur web
// d'avant la livraison 4 (comme l'app web publiée le 30/11), mêmes attentes que dev/testmodifier.py (partie moteur).
// Lancer depuis mobile/ : node --test src/data/edit-inject.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';

import { editInject } from './edit-inject.ts';

type Ex = { id: string; sets: unknown[]; done?: boolean; hidden?: boolean };
// faux moteur : une séance en cours, updW / addExToLive / ACT.finishW d'avant la livraison 4
function engine(ex: Ex[], already = false) {
  const st = { w: { _id: 'w1', ex: JSON.parse(JSON.stringify(ex)) as Ex[] }, finished: null as Ex[] | null };
  const ctx: Record<string, unknown> = {
    liveWorkout: () => st.w,
    updW: (f: (o: { ex: Ex[] }) => void) => { const o = JSON.parse(JSON.stringify(st.w)); f(o); st.w = o; },
    S: { draft: { 1: { w: 5 } }, chrono: null, editSet: { i: 1, j: 0, d: {} } as unknown },
    ACT: { finishW: () => { st.finished = JSON.parse(JSON.stringify(st.w.ex)); } },
  };
  ctx.addExToLive = (id: string) => { (ctx.updW as (f: (o: { ex: Ex[] }) => void) => void)(o => { o.ex.push({ id, sets: [] }); }); return st.w.ex.length - 1; };
  if (already) ctx.setLiveOrder = () => 'moteur publié';
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(editInject, ctx);
  return { st, ctx, run: (code: string) => plain(vm.runInContext(code, ctx)) };
}
const S2 = [{ w: 10, r: 8 }, { w: 10, r: 8 }];
// les objets créés dans le contexte vm ont d'autres prototypes : on compare des copies JSON
const plain = (x: unknown) => x === undefined ? undefined : JSON.parse(JSON.stringify(x));

test('ordre : permutation appliquée, brouillons remis à zéro', () => {
  const e = engine([{ id: 'a', sets: [] }, { id: 'b', sets: [] }, { id: 'c', sets: [] }]);
  assert.equal(e.run('setLiveOrder([2, 0, 1])'), true);
  assert.deepEqual(plain(e.st.w.ex.map(x => x.id)), ['c', 'a', 'b']);
  assert.equal(e.run('JSON.stringify(S.draft)'), '{}');
  assert.equal(e.run('S.editSet'), null); // relecture : une correction ouverte ne doit pas viser une autre carte après un déplacement
});
test('ordre : une fausse permutation est refusée', () => {
  const e = engine([{ id: 'a', sets: [] }, { id: 'b', sets: [] }]);
  assert.deepEqual(e.run('[setLiveOrder([0, 0]), setLiveOrder([0]), setLiveOrder("x"), setLiveOrder([0, 2])]'), [false, false, false, false]);
  assert.deepEqual(plain(e.st.w.ex.map(x => x.id)), ['a', 'b']);
});
test('retrait : sans série supprimé, avec séries caché, terminé ou absent refusé', () => {
  const e = engine([{ id: 'a', sets: S2, done: true }, { id: 'b', sets: S2 }, { id: 'c', sets: [] }]);
  assert.deepEqual(e.run('removeExLive(2)'), { kind: 'drop' });
  assert.deepEqual(e.run('removeExLive(1)'), { kind: 'hide' });
  assert.equal(e.run('removeExLive(0)'), null);
  assert.equal(e.run('removeExLive(1)'), null);
  assert.equal(e.run('removeExLive(9)'), null);
  assert.deepEqual(plain(e.st.w.ex), [{ id: 'a', sets: S2, done: true }, { id: 'b', sets: S2, hidden: true }]);
});
test('ré-ajout d’un exercice caché : même entrée, à la fin, sans doublon ; sinon l’ajout d’origine', () => {
  const e = engine([{ id: 'a', sets: S2, hidden: true }, { id: 'b', sets: [] }]);
  assert.equal(e.run('addExToLive("a")'), 1);
  assert.deepEqual(plain(e.st.w.ex), [{ id: 'b', sets: [] }, { id: 'a', sets: S2 }]);
  assert.equal(e.run('addExToLive("z")'), 2);
  assert.deepEqual(plain(e.st.w.ex.map(x => x.id)), ['b', 'a', 'z']);
});
test('fin de séance : « hidden » retiré avant l’enregistrement, séries gardées', () => {
  const e = engine([{ id: 'a', sets: S2, hidden: true }, { id: 'b', sets: [{ w: 1, r: 1 }] }]);
  e.run('ACT.finishW()');
  assert.deepEqual(plain(e.st.finished), [{ id: 'a', sets: S2 }, { id: 'b', sets: [{ w: 1, r: 1 }] }]);
});
test('moteur web déjà à jour : la copie ne remplace rien', () => {
  const e = engine([{ id: 'a', sets: [] }], true);
  assert.equal(e.run('setLiveOrder([0])'), 'moteur publié');
  assert.equal(e.run('typeof removeExLive'), 'undefined');
});
