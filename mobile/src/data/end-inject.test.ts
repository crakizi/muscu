/// <reference types="node" />
// Copie du moteur « question de fin » injectée par le pont (livraison 5, 30/11) : mêmes cas que dev/testfin.py (partie module),
// puis un faux moteur web d'avant la livraison 5 (comme l'app web publiée le 30/11) pour les enveloppes et « Terminer et garder ».
// Lancer depuis mobile/ : node --test src/data/end-inject.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

import { endInject } from './end-inject.ts';

type Ex = { id: string; sets: unknown[]; done?: boolean; hidden?: boolean; dropped?: boolean; from?: string; swapped?: boolean };
const C = JSON.parse(readFileSync(new URL('./seance-end.cases.json', import.meta.url), 'utf8')) as {
  tpl: string[]; changes: { why: string; ex: Ex[]; got: unknown }[]; tplDup: { why: string; tpl: string[]; ex: Ex[]; got: unknown };
  names: Record<string, string>; lines: { changes: { k: string }[]; got: { sym: string; text: string }[] };
};
const plain = (x: unknown) => x === undefined ? undefined : JSON.parse(JSON.stringify(x));

// faux moteur publié : une séance « Bras » en cours, takeVar / takeAlt / dropEx / finishW d'avant la livraison 5
function engine(ex: Ex[], opts: { name?: string; already?: boolean } = {}) {
  const st = { w: { _id: 'w1', name: opts.name || 'Bras', start: 0, ex: JSON.parse(JSON.stringify(ex)) as Ex[] } as { _id: string; name: string; start: number; ex: Ex[] } | null,
    program: { templates: {} as Record<string, { ex: string[] }> }, finished: null as Ex[] | null };
  const P: Record<string, { warmup: boolean; ex: string[] }> = { Bras: { warmup: true, ex: ['a', 'b', 'c', 'd'] }, 'Séance libre': { warmup: false, ex: [] } };
  const ctx: Record<string, unknown> = {
    liveWorkout: () => st.w,
    updW: (f: (o: { ex: Ex[] }) => void) => { if (!st.w) return; const o = JSON.parse(JSON.stringify(st.w)); f(o); st.w = o; },
    program: () => Object.assign({}, P, st.program.templates),
    getEx: (id: string) => ({ name: C.names[id] || id }),
    clone: (x: unknown) => JSON.parse(JSON.stringify(x)),
    Store: { get: () => JSON.parse(JSON.stringify(st.program)), set: (_k: string, v: typeof st.program) => { st.program = v; } },
    ACT: { finishW: () => { st.finished = st.w ? JSON.parse(JSON.stringify(st.w.ex)) : null; st.w = null; } },
  };
  const upd = ctx.updW as (f: (o: { ex: Ex[] }) => void) => void;
  ctx.takeVar = (i: number, key: string) => { const w = st.w!, old = w.ex[i].id, added = w.ex[i].sets.length > 0; const id = key;
    upd(o => { if (added) { o.ex[i].done = true; o.ex.splice(i + 1, 0, { id, sets: [] }); } else o.ex[i] = { id, sets: [] }; }); return { id, added: added && old !== id }; };
  ctx.takeAlt = ctx.takeVar;
  ctx.dropEx = (i: number) => { const kept = st.w!.ex[i].sets.length > 0; upd(o => { if (kept) o.ex[i].done = true; else o.ex.splice(i, 1); }); return { kept }; };
  if (opts.already) ctx.liveChanges = () => 'moteur publié';
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(endInject, ctx);
  return { st, run: (code: string) => plain(vm.runInContext(code, ctx)) };
}

const D = ['a', 'b', 'c', 'd'].map(id => ({ id, sets: [] as unknown[] }));
for (const c of C.changes) test(`règle : ${c.why}`, () => assert.deepEqual(engine([]).run(`sessionChanges(${JSON.stringify(C.tpl)}, ${JSON.stringify(c.ex)})`), c.got));
test(`règle : ${C.tplDup.why}`, () => assert.deepEqual(engine([]).run(`sessionChanges(${JSON.stringify(C.tplDup.tpl)}, ${JSON.stringify(C.tplDup.ex)})`), C.tplDup.got));
test('lignes : « ⇄ A → B », « + », « − », « Ordre changé »', () => assert.deepEqual(engine([]).run(`changeLines(${JSON.stringify(C.lines.changes.filter(c => c.k !== 'sets'))}, id => (${JSON.stringify(C.names)})[id] || id)`), C.lines.got.filter(l => l.text.indexOf('série') < 0).map(l => ({ sym: l.sym, text: l.text })))); // copie « tout ou rien » : pas de clés, pas de séries

test('variante après des séries (moteur publié) : le nouveau garde « from »', () => {
  const e = engine([D[0], { id: 'b', sets: [1, 2] }, D[2], D[3]]);
  e.run('takeVar(1, "b2", false)');
  assert.deepEqual(plain(e.st.w!.ex.map(x => [x.id, x.from ?? null, !!x.done])), [['a', null, false], ['b', null, true], ['b2', 'b', false], ['c', null, false], ['d', null, false]]);
  assert.equal(e.st.w!.ex[1].swapped, true); // relecture : l'ancien est marqué remplacé (un retour à l'origine reste visible)
});
test('remplaçant sans série (moteur publié) : à la même place, avec « from »', () => {
  const e = engine(D.map(x => ({ ...x })));
  e.run('takeAlt(2, "z", false)');
  assert.deepEqual(plain(e.st.w!.ex[2]), { id: 'z', sets: [], from: 'c' });
});
test('« Juste le retirer » avec séries (moteur publié) : « dropped »', () => {
  const e = engine([D[0], { id: 'b', sets: [1] }, D[2], D[3]]);
  e.run('dropEx(1, false)');
  assert.deepEqual(plain(e.st.w!.ex[1]), { id: 'b', sets: [1], done: true, dropped: true });
});
test('liveChanges : rien → null ; Séance libre → null ; changements → lignes', () => {
  assert.equal(engine(D).run('liveChanges()'), null);
  assert.equal(engine([{ id: 'x', sets: [1] }], { name: 'Séance libre' }).run('liveChanges()'), null);
  const r = engine([D[0], D[2], D[3], { id: 'e', sets: [] }]).run('liveChanges()') as { lines: { sym: string }[]; next: string[] };
  assert.deepEqual(r.lines.map(l => l.sym), ['+', '−']); assert.deepEqual(r.next, ['a', 'c', 'd', 'e']);
});
test('« Terminer et garder » : le modèle prend la nouvelle liste, puis la séance est enregistrée', () => {
  const e = engine([D[0], D[2], D[3], { id: 'e', sets: [1] }]);
  assert.equal(e.run('finishLive(true)'), true);
  assert.deepEqual(plain(e.st.program.templates.Bras), { warmup: true, ex: ['a', 'c', 'd', 'e'] });
  assert.ok(e.st.finished && e.st.w === null);
  assert.equal(e.run('finishLive(true)'), false); // double toucher : plus de séance, rien ne se passe
});
test('« Terminer, juste aujourd’hui » : modèle inchangé', () => {
  const e = engine([D[0], D[2], D[3], { id: 'e', sets: [1] }]);
  e.run('finishLive(false)');
  assert.deepEqual(plain(e.st.program.templates), {}); assert.ok(e.st.finished);
});
test('moteur web déjà à jour : la copie ne remplace rien', () => {
  const e = engine(D, { already: true });
  assert.equal(e.run('liveChanges()'), 'moteur publié');
  assert.equal(e.run('typeof finishLive'), 'undefined');
});
