/// <reference types="node" />
// Conseil de charge (lot 7, 31/12) : les exemples chiffrés du cahier (§ 11), avec TOUTE l'app web (vrai catalogue, vrais réglages) dans Node.
// Lancer depuis mobile/ : node --test src/data/charge.test.ts
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const B = createRequire(import.meta.url)('../../../dev/tools/banc-web.cjs') as { load: () => void; run: (s: string) => unknown };
B.load();
B.run(`Store.loaded = true; Store.mode = 'local'; render = () => {}; renderSheet = () => {}; openSheet = f => { S.sheet = f; }; closeSheet = () => { S.sheet = null; }; toast = () => {};
  var N = n => { const id = Object.keys(EX).find(i => EX[i].name === n); if (!id) throw new Error('absent du catalogue : ' + n); return id; };
  var BAR = N('Développé couché (barre)'), DB = Object.keys(EX).find(i => EX[i].name && svEqOf(i) === 'halteres' && mtOf(i) === 'wr'), J = 864e5;
  // d : jours avant aujourd'hui → séries [charge, reps] ; o : { p profil, rr fourchette, id }
  var T = (H, o) => { o = o || {}; Object.keys(Store.docs).forEach(k => delete Store.docs[k]); const id = o.id || BAR;
    Store.docs.program = { only: true, templates: { A: { ex: [id], sets: { [id]: 3 } }, B: { ex: [id], sets: { [id]: 3 } } }, ranges: { [id]: o.rr || [6, 8] } }; Store.docs.profile = Object.assign({ pv: 1 }, o.p);
    H.forEach(([d, L, n], k) => { const t = Date.now() - d * J; Store.docs['w-' + (k + 1)] = { name: n || 'A', start: t, end: t + 1e6, live: false, ex: [{ id, sets: L.map(([w, r]) => ({ w, r })) }] }; });
    ACT.startW({ dataset: { v: 'A' } }); S.tab = 'workout'; };
  var G = () => svRows(0).filter(r => r.kind !== 'w').map(r => r.vals.w + '×' + r.vals.r).join(' '), SG = () => suggestion(liveWorkout().ex[0].id, liveWorkout()._id), LI = () => { const l = cdLine(liveWorkout(), 0, SG()); return l ? l.ic + ' ' + l.b + ' · ' + l.t : null; };
  var LOG = (w, r) => updW(o => { o.ex[0].sets.push({ w, r, t: Date.now() }); });
  var FIN = () => { const id = liveWorkout()._id; ACT.finishW(); return id; };`);
const j = (s: string) => JSON.parse(JSON.stringify(B.run(s) ?? null));
type Set2 = [number, number];
const cas = (H: [number, Set2[], string?][], o = '{}') => { B.run(`T(${JSON.stringify(H)}, ${o})`); return { g: j('G()') as string, l: j('LI()') as string | null }; };
const s = (w: number, ...r: number[]): Set2[] => r.map(x => [w, x]);

test('monter : un palier sans ligne, deux paliers, au plus 10 %', () => {
  assert.deepEqual(cas([[3, s(80, 8, 8, 8)]]), { g: '82.5×6 82.5×6 82.5×6', l: null });
  assert.deepEqual(cas([[3, s(80, 11, 11, 12)]]), { g: '85×6 85×6 85×6', l: '▲ 85 kg · 12 reps au lieu de 8 la dernière fois : on monte de 6 %' });
  assert.deepEqual(cas([[3, s(50, 15, 15, 14)]]), { g: '55×6 55×6 55×6', l: '▲ 55 kg · 15 reps au lieu de 8 la dernière fois : on monte de 10 %' });
});
test('petits haltères : d’abord les reps', () => {
  const o = '{ id: DB, rr: [10, 15] }';
  assert.deepEqual(cas([[3, s(8, 15, 15, 15)]], o), { g: '8×16 8×16 8×16', l: null });
  assert.deepEqual(cas([[3, s(8, 16, 16, 16)]], o), { g: '8×17 8×17 8×17', l: null });
  assert.deepEqual(cas([[3, s(8, 17, 17, 17)]], o), { g: '10×10 10×10 10×10', l: null });
});
test('réglage « Toujours » : 80 kg visent 9, puis 82,5 après 10, 10, 10', () => {
  assert.equal(cas([[3, s(80, 8, 8, 8)]], "{ p: { cdReps: 'tous' } }").g, '80×9 80×9 80×9');
  assert.equal(cas([[3, s(80, 10, 10, 10)]], "{ p: { cdReps: 'tous' } }").g, '82.5×6 82.5×6 82.5×6');
});
test('garder, baisser', () => {
  assert.deepEqual(cas([[3, s(80, 6, 5, 5)]]), { g: '80×7 80×6 80×6', l: null });
  assert.deepEqual(cas([[3, s(80, 5, 5, 4)]]), { g: '77.5×6 77.5×6 77.5×6', l: "▼ 77,5 kg · aucune série n'a atteint 6 reps la dernière fois" });
  assert.equal(cas([[3, s(80, 3, 3, 2)]]).g, '75×6 75×6 75×6');
  assert.equal(j('mtBarKg(BAR)'), 20); assert.equal(cas([[3, s(25, 2, 2, 2)]]).g, '22.5×6 22.5×6 22.5×6'); assert.equal(cas([[3, s(20, 2, 2, 2)]]).g, '20×6 20×6 20×6', 'jamais sous la barre'); assert.equal(cas([[120, s(25, 8, 8, 8)]]).g, '20×8 20×8 20×8', 'reprise : la barre au moins');
});
test('reprise après une pause', () => {
  assert.deepEqual(cas([[10, s(80, 7, 7, 6)]]), { g: '80×8 80×8 80×7', l: null });
  assert.deepEqual(cas([[20, s(80, 8, 8, 7)]]), { g: '72.5×8 72.5×8 72.5×7', l: '↺ Reprise après 3 semaines · on repart à 72,5 kg' });
  assert.deepEqual(cas([[35, s(80, 8, 8, 7)]]), { g: '65×8 65×8 65×7', l: '↺ Reprise après 5 semaines · on repart à 65 kg' });
  assert.deepEqual(cas([[120, s(80, 8, 8, 7)]]), { g: '55×8 55×8 55×7', l: '↺ Reprise après 4 mois · on repart à 55 kg' });
});
test('trois séances sans progrès : la ligne, puis les choix', () => {
  const H: [number, Set2[]][] = [3, 6, 9, 12].map(d => [d, s(80, 7, 6, 6)]), l = '= 3 séances sans progrès · à 80 kg';
  assert.deepEqual(cas(H), { g: '80×8 80×7 80×7', l });
  assert.equal(j(`CDX.pick(0, 'less')`), "72,5 kg aujourd'hui"); assert.deepEqual([j('G()'), j('LI()')], ['72.5×8 72.5×8 72.5×8', null]);
  j('CDX.undo()'); assert.deepEqual([j('G()'), j('LI()')], ['80×8 80×7 80×7', l]);
  assert.equal(j(`CDX.pick(0, 'reps')`), '8 à 12 reps, à 75 kg'); assert.equal(j('G()'), '75×10 75×10 75×10'); j('CDX.undo()'); assert.deepEqual(j('repRange(BAR)'), [6, 8]);
  assert.equal(j(`CDX.pick(0, 'keep')`), 'On garde 80 kg'); assert.equal(j('LI()'), null);
  // la séance d'après : rien ; encore une : la ligne revient
  const suite = () => { j(`(() => { [7, 6, 6].forEach(r => LOG(80, r)); const id = FIN(); ACT.startW({ dataset: { v: 'A' } }); updW(o => { o.start = Date.now() + 1000; }); })()`); return j('LI()'); };
  assert.equal(suite(), null); assert.equal(suite(), l);
  assert.equal(cas([3, 6, 9, 12].map((d, k) => [d, s(80, 7, 6 + (k === 0 ? 1 : 0), 6)] as [number, Set2[]])).l, null, 'une rep de plus : un progrès');
  assert.equal(cas([[3, s(80, 7, 6, 6)], [6, s(77.5, 7, 6, 6)], [9, s(75, 7, 6, 6)], [12, s(82.5, 7, 6, 6)]]).l, null, 'une charge qu’on remonte');
});
test('trois séances sans progrès à la barre vide : pas de bouton « − 10 % »', () => {
  cas([3, 6, 9, 12].map(d => [d, s(20, 7, 6, 6)])); assert.deepEqual(j('cdLine(liveWorkout(), 0, SG())'), { k: 'stag', ic: '=', b: '3 séances sans progrès', t: 'à 20 kg', no: true });
  assert.deepEqual(j('CDX.choices(0).L.map(x => x.k)'), ['reps', 'swap', 'keep']); assert.match(j('CDX.choices(0).L[0].s'), /à 20 kg$/);
});
test('suivre ma série du jour : la charge seulement, jamais une valeur tapée', () => {
  cas([[3, s(47.5, 8, 8, 8)]]); assert.equal(j('G()'), '50×6 50×6 50×6'); j(`svPend(0, SVR.typePending(svRows(0), 2, 'w', 70)); (() => { const r = SVR.afterLog(svRows(0).map((x, k) => (k ? x : Object.assign(x, { vals: { w: 80, r: 6 } }))), 0); updW(o => { o.ex[0].sets.push(r.set); o.ex[0].pend = r.pend; }); })()`);
  assert.equal(j('G()'), '80×6 80×6 70×6');
  cas([[3, s(47.5, 8, 8, 8)]], '{ p: { cdFolOff: true } }'); j('LOG(80, 6)'); assert.equal(j('G()'), '80×6 50×6 50×6');
});
test('conseil coupé : la dernière séance, aucune ligne', () => {
  assert.deepEqual(cas([[3, s(80, 5, 5, 4)]], '{ p: { cdOff: true } }'), { g: '80×5 80×5 80×4', l: null });
  assert.deepEqual(cas([[40, s(80, 8, 8, 8)]], '{ p: { cdOff: true } }'), { g: '80×8 80×8 80×8', l: null });
});
test('séance de référence : la même séance, ou toutes', () => {
  const H: [number, Set2[], string?][] = [[2, s(60, 8, 8, 8), 'B'], [5, s(80, 7, 7, 7), 'A']];
  assert.equal(cas(H).g, '80×8 80×8 80×8'); assert.equal(cas(H, "{ p: { cdRef: 'all' } }").g, '62.5×6 62.5×6 62.5×6');
  assert.equal(cas([[2, s(60, 8, 8, 8), 'B'], [50, s(80, 7, 7, 7), 'A']]).g, '62.5×7 62.5×7 62.5×7', 'plus de 5 semaines : pas plus que ce que permet la séance récente');
  assert.equal(cas([[2, s(60, 8, 8, 8), 'B'], [12, s(60, 8, 8, 8), 'B'], [22, s(60, 8, 8, 8), 'B'], [32, s(80, 7, 7, 7), 'A']]).g, '80×8 80×8 80×8', 'ancienne, sans pause');
});
test('« La prochaine fois » dit la même charge que la séance d’après, et la ligne ne la redit pas', () => {
  cas([[3, s(80, 8, 8, 8)]]); j('[12, 12, 11].forEach(r => LOG(80, r))'); assert.equal(j('pdNext(liveWorkout(), 0).txt'), '85 kg');
  j(`FIN(); ACT.startW({ dataset: { v: 'A' } })`); assert.deepEqual([j('G()'), j('LI()')], ['85×6 85×6 85×6', null]);
  cas([[3, s(8, 15, 15, 15)]], '{ id: DB, rr: [10, 15] }'); j('[15, 15, 15].forEach(r => LOG(8, r))'); assert.equal(j('pdNext(liveWorkout(), 0)'), null, 'd’abord les reps');
});
test('livres : crans de 5 lb', () => {
  B.run(`T([[3, [[61.235, 12], [61.235, 12], [61.235, 12]]]], { p: { uW: 'lb' } })`); assert.equal(j('uWNum(svRows(0)[0].vals.w)'), '145');
});
test('une règle propre à un programme passe devant', () => {
  cas([[3, s(80, 8, 8, 8)]]); j(`(() => { CHG.RULES.essai = x => ({ kind: 'keep', w: x.top + 1, reps: [5] }); const d = clone(Store.get('program')); d.templates.A.rule = 'essai'; Store.set('program', d); })()`); assert.equal(j('G()'), '81×5 81×5 81×5'); j('delete CHG.RULES.essai');
});
// ---------- trouvés à la relecture du 31/12 ----------
const STAG: [number, Set2[], string?][] = [3, 6, 9, 12].map(d => [d, s(80, 7, 6, 6)]);
test('semaine légère : jamais la ligne « sans progrès » ; après une pause, la charge de reprise', () => {
  cas(STAG); B.run('slStart(); 1'); assert.deepEqual([j('SG().kind'), j('LI()')], ['light', null]);
  cas([[35, s(80, 8, 8, 7)]]); B.run('slStart(); 1'); assert.match(j('G()'), /^65×/);
});
test('deux séances avec le même exercice : chacune repart de sa charge, baissée après une pause', () => {
  assert.deepEqual(cas([[2, s(72.5, 8, 8, 8), 'B'], [20, s(80, 8, 8, 7), 'B'], [22, s(80, 8, 8, 7), 'A']]), { g: '72.5×8 72.5×8 72.5×7', l: '↺ Reprise après 3 semaines · on repart à 72,5 kg' });
  assert.equal(cas([[2, s(72.5, 8, 8, 8), 'B'], [9, s(80, 8, 8, 7), 'A']]).g, '80×8 80×8 80×8', 'sans pause');
  // une séance lourde et une légère : jamais les kilos de l'autre
  assert.equal(cas([[2, s(90, 5, 5, 5), 'B'], [22, s(100, 5, 5, 5), 'B'], [24, s(60, 12, 11, 11), 'A']], '{ rr: [10, 12] }').g, '55×12 55×11 55×11');
  assert.equal(cas([[2, s(54, 10, 10, 10), 'B'], [22, s(60, 12, 12, 12), 'B'], [24, s(100, 5, 5, 5), 'A']], '{ rr: [4, 6] }').g, '90×5 90×5 90×5');
  // une variante, ou une semaine légère, au milieu : pas de pause
  const mid = (f: string) => { cas([[2, s(60, 8, 8, 8), 'B'], [9, s(60, 8, 8, 8), 'B'], [17, s(80, 7, 7, 7), 'A']]); B.run(`{ const l = liveWorkout()._id, w = Store.docs['w-2']; delete Store.docs[l]; ${f}; ACT.startW({ dataset: { v: 'A' } }); } 1`); return j('G()'); };
  assert.equal(mid('w.light = true'), '80×8 80×8 80×8'); assert.equal(mid("w.ex[0].id = 'v_bench_press_t'; Store.docs.program.customEx = { v_bench_press_t: { ...EX[BAR], id: 'v_bench_press_t', parent: BAR } }"), '80×8 80×8 80×8');
});
test('séance renommée dans le programme : elle garde ses kilos, dans les deux sens', () => {
  const ren = (from: string, to: string) => { B.run(`{ const d = Store.docs.program; delete Store.docs[liveWorkout()._id]; d.templates.A.reps = { [BAR]: [4, 6] }; d.templates.B.reps = { [BAR]: [10, 12] }; d.templates['${to}'] = d.templates['${from}']; delete d.templates['${from}']; d.progs = { mine: { renamed: { ${from}: '${to}' } } }; d.active = 'mine'; ACT.startW({ dataset: { v: '${to}' } }); } 1`); return j('G()'); };
  cas([[5, s(60, 12, 11, 11), 'B'], [3, s(100, 5, 5, 5), 'A']]); assert.match(ren('B', 'B2'), /^60×/);
  cas([[5, s(100, 5, 5, 5), 'A'], [3, s(60, 12, 11, 11), 'B']]); assert.match(ren('A', 'A2'), /^100×/);
});
test('une pause finie depuis plus de 4 semaines ne compte plus', () => {
  const suite = (n: number) => Array.from({ length: n }, (_, i) => [2 + 3 * i, s(80, 8, 7, 7), 'B'] as [number, Set2[], string]);
  assert.deepEqual(cas([...suite(12), [100, s(80, 8, 8, 7), 'A']]), { g: '80×8 80×8 80×8', l: null });
  assert.match(cas([...suite(3), [100, s(80, 8, 8, 7), 'A']]).l || '', /Reprise/);
});
test('« Cocher » et le bilan notent ce qui est affiché, série par série', () => {
  const vu = () => j(`svRows(0).filter(r => !r.logged && r.kind !== 'w').map(r => r.vals.w + '×' + r.vals.r)`), note = () => j('uncheckedInfo().items[0].vals.filter(q => q.ok).map(q => q.w + "×" + q.r)');
  const H: [number, Set2[], string?][] = [3, 6, 9, 12].map(d => [d, s(80, 7, 6, 6)]);
  for (const act of ["CDX.pick(0, 'less')", "CDX.pick(0, 'reps')", 'LOG(85, 6)', 'setProfileKeys({ cdOff: true })', "updW(o => { o.ex[0].pend = [{ k: 'n', w: 70, r: 9 }, { k: 'n' }, { k: 'd' }]; })", "updW(o => { o.ex[0].pend = [{ k: 'rp', r: 11, rp: [6, 3, 2] }, { k: 'n' }]; })"]) {
    cas(H); B.run('exDraft(liveWorkout(), liveWorkout().ex[0], 0); 1'); B.run(`${act}; 1`); assert.ok(vu().length >= 2, act); assert.deepEqual(note(), vu(), act);
  }
  assert.deepEqual(j('uncheckedInfo().items[0].vals[0].rp'), [6, 3, 2], 'rest-pause : les mini-séries restent');
});
test('après « Cocher », il reste exactement ce qui n’était pas coché', () => {
  const H: [number, Set2[], string?][] = [3, 6, 9].map(d => [d, s(80, 8, 7, 7)]), reste = () => j(`svRows(0).filter(r => !r.logged && r.kind !== 'w').length`), n = () => j('liveWorkout().ex[0].sets.filter(z => !z.wu).length');
  const coche = () => { B.run('KO.cur = { i: 0, id: BAR }; koOk(true); 1'); };
  cas(H); B.run("updW(o => { o.ex[0].sets.push({ w: 80, r: 8 }); o.ex[0].pend = [{ k: 'n' }]; }); 1"); coche(); assert.deepEqual([n(), reste(), j('uncheckedInfo()')], [2, 0, null], 'une ligne retirée ne revient pas');
  cas(H); B.run("updW(o => { o.ex[0].sets.push({ w: 80, r: 8, k: 'd' }); }); 1"); const vu = reste(); coche(); assert.deepEqual([n(), reste(), j('uncheckedInfo()')], [1 + vu, 0, null], 'série faite passée en drop set');
  cas(H); B.run("updW(o => { o.ex[0].sets.push({ w: 80, r: 8, wu: true }); o.ex[0].pend = [{ k: 'n' }, { k: 'n' }]; }); 1"); coche(); assert.deepEqual([n(), reste(), j('uncheckedInfo()')], [2, 0, null], 'série faite passée en échauffement');
});
test('deux programmes avec une séance du même nom : chacun ses kilos', () => {
  cas([[3, s(100, 5, 5, 5), 'A'], [5, s(60, 12, 11, 11), 'A']], '{ rr: [10, 12] }');
  B.run("{ const D = Store.docs; delete D[liveWorkout()._id]; D['w-1'].prog = 'autre'; D['w-2'].prog = 'mine'; ACT.startW({ dataset: { v: 'A' } }); } 1"); assert.match(j('G()'), /^60×/);
});
test('programme jamais fait : les séances du même nom, la plus récente d’abord, quel que soit le programme noté', () => {
  const prog = (L: (string | null)[]) => { B.run(`{ const D = Store.docs; delete D[liveWorkout()._id]; ${L.map((p, i) => (p ? `D['w-${i + 1}'].prog = '${p}';` : '')).join(' ')} ACT.startW({ dataset: { v: 'A' } }); } 1`); return { g: j('G()'), l: j('LI()') }; };
  cas([[3, s(80, 8, 8, 8)], [30, s(110, 8, 8, 8)]]); assert.deepEqual(prog(['autre', null]), { g: '82.5×6 82.5×6 82.5×6', l: null }, 'une vieille séance sans programme noté ne passe pas devant');
  cas([[3, s(80, 8, 8, 8)], [400, s(40, 8, 8, 8)]]); assert.deepEqual(prog(['autre', null]), { g: '82.5×6 82.5×6 82.5×6', l: null }, 'ni à la baisse');
  cas([[2, s(65, 5, 5, 5), 'B'], [5, s(100, 6, 6, 6), 'A']]); const a = prog(['autre', 'autre']); assert.match(a.g, /^100×/, 'pas les kilos d’une séance d’un autre nom');
  cas([[2, s(90, 10, 10, 10), 'B'], [5, s(60, 11, 11, 11), 'A']], '{ rr: [10, 12] }'); assert.match(prog(['autre', 'autre']).g, /^60×/);
  cas([[2, s(80, 8, 8, 8)], [60, s(60, 8, 8, 8)]]); assert.deepEqual(prog([null, 'mine']), { g: '82.5×6 82.5×6 82.5×6', l: null }, 'séance importée (sans programme) plus récente que celle du programme : elle compte');
  cas([[3, s(60, 8, 8, 8)], [6, s(80, 8, 8, 8)]]); assert.match(prog(['autre', 'mine']).g, /^82.5×/, 'celle d’un autre programme, non');
});
test('conseil coupé : la page Coach ne parle plus de stagnation', () => {
  cas([3, 6, 9, 12].map(d => [d, s(80, 7, 6, 6)])); const st = () => j("computeRecos().some(x => x.t === 'Stagnation détectée')"); assert.equal(st(), true); B.run('setProfileKeys({ cdOff: true }); 1'); assert.equal(st(), false);
});
test('séance pas refaite depuis plus de 5 semaines : jamais plus que ce qui a été soulevé depuis', () => {
  const B60 = (n: number, k: number, r = 8) => Array.from({ length: n }, (_, i) => [3 + k * i, s(60, r, r, r), 'B'] as [number, Set2[], string]);
  assert.deepEqual(cas([...B60(9, 3), [200, s(100, 8, 8, 8), 'A']]), { g: '60×8 60×8 60×8', l: null }, 'longue pause, reprise en B');
  assert.deepEqual(cas([...B60(15, 7), [108, s(110, 8, 8, 8), 'A']]), { g: '60×8 60×8 60×8', l: null }, 'aucune pause');
  assert.deepEqual(cas([[3, s(100, 5, 5, 5), 'B'], [10, s(100, 5, 5, 5), 'B'], [17, s(100, 5, 5, 5), 'B'], [24, s(100, 5, 5, 5), 'B'], [31, s(100, 5, 5, 5), 'B'], [40, s(60, 12, 12, 12), 'A']], '{ rr: [10, 12] }'), { g: '60×12 60×12 60×12', l: null }, 'la plus légère des deux, sans monter');
  assert.equal(j('SG().up || false'), false);
  assert.match(cas([[20, s(60, 8, 8, 8), 'B'], [27, s(60, 8, 8, 8), 'B'], [200, s(100, 8, 8, 8), 'A']]).g, /^55×/, 'pause en cours : baissée encore');
  // chacune faite chaque semaine : rien ne change
  assert.equal(cas([[2, s(60, 12, 11, 11), 'B'], [5, s(100, 5, 5, 5), 'A'], [9, s(60, 12, 11, 11), 'B'], [12, s(100, 5, 5, 5), 'A']], '{ rr: [4, 6] }').g, '100×6 100×6 100×6');
});
test('barre vide en livres après une pause : jamais sous la barre', () => {
  assert.equal(cas([[42, s(20, 8, 8, 8)]], "{ p: { uW: 'lb' } }").g.split('×')[0], String(j('uWSnap(20)'))); assert.equal(j('Math.round(uWSnap(20) / U_LB)'), 45);
});
test('« Annuler » ne remet que ce que le choix avait changé', () => {
  cas(STAG); j(`CDX.pick(0, 'reps')`); j(`(() => { const d = clone(Store.get('program')); d.templates.A.ex.push(DB); d.ranges[DB] = [10, 15]; Store.set('program', d); setProfileKeys({ cdStag: Object.assign({}, profile().cdStag, { [DB]: { t: 1, v: 'keep' } }) }); })()`); j('CDX.undo()');
  assert.deepEqual(j('[repRange(BAR), repRange(DB), Store.get("program").templates.A.ex.length, Object.keys(profile().cdStag)]'), [[6, 8], [10, 15], 2, [j('DB')]]);
});
test('changer les reps : moins de reps, donc un peu plus lourd', () => {
  cas([3, 6, 9, 12].map(d => [d, s(40, 14, 13, 13)]), '{ rr: [12, 20] }'); assert.equal(j(`CDX.pick(0, 'reps')`), '8 à 12 reps, à 42,5 kg');
});
test('un exercice mis deux fois dans une séance compte une fois', () => {
  cas([[3, s(80, 7, 6, 6)], [6, s(80, 7, 6, 6)]]); j(`['w-1', 'w-2'].forEach(k => { const w = clone(Store.get(k)); w.ex.push(clone(w.ex[0])); Store.set(k, w); })`); assert.equal(j('LI()'), null);
});
test('remplacé puis remis : la ligne revient', () => {
  cas(STAG); j(`CDX.pick(0, 'less')`); j(`updW(o => { delete o.ex[0].cdL; })`); assert.match(j('LI()'), /^= 3 séances/);
});
test('séance fermée toute seule : le choix du jour part, la charge annoncée est notée', () => {
  cas([[3, s(80, 8, 8, 8)]]); j('[12, 12, 11].forEach(r => LOG(80, r))'); j(`(o => { o.ex[0].cdL = { id: BAR, w: 70, r: 8 }; o.start -= 9 * 36e5; o.touch = Date.now() - 8 * 36e5; o.ex[0].sets.forEach(x => { x.t = Date.now() - 8 * 36e5; }); Store.set(liveWorkout()._id, o); })(clone(Store.get(liveWorkout()._id)))`);
  assert.equal(j('autoCloseCheck()'), true); assert.deepEqual(j('(e => [e.nx, e.cdL || null])(Store.get(workouts()[0]._id).ex[0])'), [85, null]);
});
