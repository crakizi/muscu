// La montée en charge dans la séance (mode expert, lot 6, 31/12) : le vrai fichier web (dev/src/monteevue.js, avec montee.js), sans navigateur.
// Règles simplifiées ici ; avec le vrai catalogue : monteereel.test.ts. L'iPhone ne fait que dessiner ce que rend MTX. Attendus écrits à la main, d'après le cahier.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const lire = (f: string) => readFileSync(new URL(`../../../dev/src/${f}`, import.meta.url), 'utf8');
type Ligne = { w: number; t: string; r: number; on: boolean; side: string; out: number[] | null };
type Vue = { none?: string; open: boolean; vu: boolean; txt: string; kept: boolean; L: Ligne[] } | null;
type Ex = { id: string; sets: unknown[]; hidden?: boolean; ss?: string; ru?: unknown };
type Banc = { w: { live: boolean; ten?: unknown; ex: Ex[] }; P: Record<string, unknown>; MTX: Record<string, (...a: unknown[]) => unknown>; vue: (i: number) => Vue };

// eq et charge du jour de chaque exercice d'essai
const EX: Record<string, { eq: string; top: number; bar?: number; gros?: boolean; k?: string }> = {
  couche: { eq: 'barre', top: 82.5, bar: 20, gros: true }, leger: { eq: 'barre', top: 25, bar: 20, gros: true }, 'curl haltères': { eq: 'halteres', top: 28 }, squat: { eq: 'barre', top: 100, bar: 20, gros: true }, wplan: { eq: 'barre', top: 80, bar: 20, k: 'w' },
};
function banc(ids: string[], profil: Record<string, unknown> = {}, lb = false): Banc {
  const w = { _id: 'w1', live: true, ex: ids.map(id => ({ id, sets: [] })) };
  const P = { expert: true, xRamp: true, ...profil };
  return new Function('w', 'P', 'EX', 'LB', `
    const ACT = {}, RG_PAGES = {}, XP_MORE = [], S = {}, clone = x => JSON.parse(JSON.stringify(x)), profile = () => P, setProfileKeys = o => Object.assign(P, o), render = () => {}, rgSave = () => {};
    const xpAll = () => P.expert === true, xpOn = k => xpAll() && P[k] === true, svEdit = () => false, fsVis = e => !e.hidden, mtOf = () => 'wr', restClass = id => (EX[id].gros ? 'gros' : 'petit'), svEqOf = id => EX[id].eq, getEx = id => ({ name: id }), exNorm = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, ''), exNomMt = x => x.name, exNomCalc = x => x.name;
    const U = 0.45359237, svLb = () => LB, uWShow = k => Math.round(k / U * 100) / 100, uWIn = x => x * U, UNI = { num: v => String(Math.round(v * 100) / 100).replace('.', ','), plates: (t, b) => ({ per: (t - b) / 2, out: t > b ? [45] : [] }) }, uWNum = k => UNI.num(uWShow(k));
    const svWTxt = k => (LB ? uWNum(k) + ' lb' : UNI.num(k) + ' kg'), platesFor = (t, b) => (t < b ? null : { per: (t - b) / 2, out: t > b ? [10] : [] });
    const liveWorkout = () => w, updW = f => f(w), svEx = (o, i) => { const x = EX[o.ex[i].id]; return { eq: x.eq, wb: x.bar ? (LB ? 45 * U : x.bar) : null, step: LB ? 5 * U : 2.5, x }; }, svRowsOf = X => [{ kind: X.x.k || 'n', logged: false, vals: { w: X.x.top, r: 6 } }];
    ${lire('montee.js')}
    ${lire('monteevue.js')}
    return { w, P, MTX, vue: i => MTX.ex(w, i) };`)(w, P, EX, lb) as Banc;
}
const kg = (v: Vue) => v!.L.map(x => `${x.t} × ${x.r}`);

test('les exemples du cahier, avec les disques de chaque côté', () => {
  const v = banc(['couche']).vue(0);
  assert.deepEqual(kg(v), ['40 kg × 10', '60 kg × 6', '70 kg × 3']); assert.equal(v!.txt, '40 · 60 · 70'); assert.equal(v!.open, false);
  assert.deepEqual(v!.L.map(x => x.side), ['10 par côté', '20 par côté', '25 par côté']);
  assert.deepEqual(banc(['curl haltères']).vue(0)!.L.map(x => `${x.t} × ${x.r}, ${x.side}`), ['14 kg × 10, un dans chaque main', '20 kg × 5, un dans chaque main']);
  assert.equal(banc(['leger']).vue(0)!.none, "25 kg, c'est presque la barre vide. Commence directement.");
});
test('éteinte (elle ou le mode expert), rien', () => {
  assert.equal(banc(['couche'], { xRamp: false }).vue(0), null); assert.equal(banc(['couche'], { expert: false }).vue(0), null);
});
test('le premier exercice seulement, ou tous les gros', () => {
  const a = banc(['couche', 'squat', 'curl haltères']); assert.ok(a.vue(0)); assert.equal(a.vue(1), null);
  a.w.ex[0].sets.push({ w: 82.5, r: 6 }); assert.equal(a.vue(0), null, 'première série faite : elle part'); assert.equal(a.vue(1), null, 'et ne saute pas au suivant');
  const b = banc(['couche', 'squat', 'curl haltères'], { xRampQui: 'gros' }); assert.ok(b.vue(1)); assert.equal(b.vue(2), null);
});
test('pas avec un échauffement déjà prévu, ni dans un superset, ni en 10 minutes', () => {
  assert.equal(banc(['wplan']).vue(0), null);
  const s = banc(['couche', 'curl haltères']); s.w.ex.forEach(e => { e.ss = 'A'; }); assert.equal(s.vue(0), null);
  const d = banc(['couche']); d.w.ten = { id: 'couche' }; assert.equal(d.vue(0), null);
});
test('cocher : jamais dans les séries ; seule la ligne cochée ne bouge plus', () => {
  const a = banc(['couche']); a.MTX.open(0); assert.equal(a.MTX.tick(0, 0), true); assert.deepEqual(a.w.ex[0].sets, []);
  assert.deepEqual(a.vue(0)!.L.map(x => x.on), [true, false, false]); const top = EX.couche.top; EX.couche.top = 100; assert.equal(a.vue(0)!.txt, '40 · 75 · 85'); EX.couche.top = top;
  assert.equal(a.MTX.tick(0, 0), false); assert.deepEqual(a.vue(0)!.L.map(x => x.on), [false, false, false]);
});
test('modifier : pour aujourd’hui ; gardé seulement si on le demande ; retirer et annuler', () => {
  const a = banc(['couche']); a.MTX.set(0, 1, 62.5, 5); assert.equal(a.vue(0)!.txt, '40 · 62,5 · 70'); assert.equal(a.P.xRampK, undefined);
  a.MTX.keep(0); assert.deepEqual(a.P.xRampK, { couche: { t: 82.5, L: [[40, 10], [62.5, 5], [70, 3]] } }); assert.equal(a.vue(0)!.kept, true);
  a.MTX.tick(0, 2); a.MTX.rm(0, 1); assert.equal(a.vue(0)!.txt, '40 · 70'); assert.deepEqual(a.vue(0)!.L.map(x => x.on), [false, true]); a.MTX.undo(); assert.equal(a.vue(0)!.txt, '40 · 62,5 · 70');
  a.MTX.calc(0); assert.equal(a.vue(0)!.txt, '40 · 60 · 70'); assert.equal(a.vue(0)!.kept, false);
  assert.equal(banc(['couche'], { xRampK: { couche: { t: 85, L: [[50, 8], [90, 1]] } } }).vue(0)!.txt, '50', 'une charge gardée au-dessus de celle du jour ne sort pas');
});
test('cacher, annuler, remettre par ⋯, en ajouter une ailleurs', () => {
  const a = banc(['couche', 'squat']); assert.equal(a.MTX.menu(0), null); a.MTX.hide(0); assert.equal(a.vue(0), null); a.MTX.undo(); assert.ok(a.vue(0));
  a.MTX.hide(0); assert.deepEqual(a.MTX.menu(0), { t: 'Remettre la montée', s: '40, 60 puis 70 kg' }); a.MTX.back(0); assert.equal(a.vue(0)!.open, true);
  assert.equal((a.MTX.menu(1) as { t: string }).t, 'Ajouter une montée'); a.MTX.back(1); assert.ok(a.vue(1));
  [0, 1, 2].forEach(() => a.MTX.rm(0, 0)); assert.equal(a.vue(0), null); a.MTX.back(0); assert.equal(a.vue(0)!.txt, '40 · 60 · 70');
});
test('exercice remplacé : l’ancienne montée ne suit pas', () => {
  const a = banc(['couche']); a.MTX.tick(0, 0); a.w.ex[0].id = 'squat'; assert.deepEqual(a.vue(0)!.L.map(x => x.on), [false, false, false]);
});
test('livres : charges rondes en livres, gardées en kilos', () => {
  const a = banc(['couche'], {}, true); a.vue(0)!.L.forEach(x => assert.match(x.t, /^\d+ lb$/)); a.MTX.set(0, 0, 95, 10); assert.equal(a.vue(0)!.L[0].t, '95 lb'); assert.ok(Math.abs(a.vue(0)!.L[0].w - 43.09) < 0.01);
});
