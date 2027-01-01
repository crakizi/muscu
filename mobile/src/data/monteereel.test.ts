// La montée en charge et les séries d'échauffement (W) avec TOUTE l'app web : vrai catalogue, vraies règles (restClass, svEqOf, barOf, platesFor…).
// Les versions simplifiées de monteevue.test.ts cachaient cinq défauts (relecture du 31/12) : barre de la Smith, barre inconnue, « tous les gros »,
// un seul haltère, disques faux. Aucun navigateur : dev/tools/banc-web.cjs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const B = createRequire(import.meta.url)('../../../dev/tools/banc-web.cjs') as { load: () => void; run: (s: string) => unknown };
B.load();
B.run(`Store.loaded = true; Store.mode = 'local'; render = () => {}; renderSheet = () => {}; openSheet = f => { S.sheet = f; }; closeSheet = () => { S.sheet = null; }; toast = () => {};
  var N = n => { const id = Object.keys(EX).find(i => EX[i].name === n); if (!id) throw new Error('absent du catalogue : ' + n); return id; };
  // une séance d'essai : exercices, profil, plan (séries W), séance d'avant { charge en kg }
  var T = (ids, p, w0) => { Object.keys(Store.docs).forEach(k => delete Store.docs[k]); const W = n => [...Array(n).fill({ t: 'w', r: [8, 10] }), { t: 'n', r: [6, 8] }];
    Store.docs.program = { only: true, templates: { A: Object.assign({ ex: ids, sets: Object.fromEntries(ids.map(i => [i, 3])) }, w0 ? { plan: { [ids[0]]: W(w0.n) } } : {}) } }; Store.docs.profile = Object.assign({ pv: 1 }, p);
    if (w0) Store.docs['w-5'] = { name: 'A', start: Date.now() - 3 * 864e5, end: Date.now() - 3 * 864e5 + 1e6, live: false, ex: [{ id: ids[0], sets: [{ w: w0.w, r: 6 }] }] };
    ACT.startW({ dataset: { v: 'A' } }); S.tab = 'workout'; };
  var P = o => Object.assign({ expert: true, xRamp: true }, o), C = (i, w) => svPend(i, SVR.typePending(svRows(i), 0, 'w', w)), X = i => MTX.ex(liveWorkout(), i);
  var V = i => { const x = X(i); return x ? x.none || x.L.map(l => (l.on ? '✓' : '') + l.n + ' × ' + l.r + (l.side ? ' ' + l.side : '')).join(' | ') : null; };`);
const j = (s: string) => JSON.parse(JSON.stringify(B.run(s) ?? null));
const vue = (nom: string, kg: number, p = '{}') => j(`T([N(${JSON.stringify(nom)})], P(${p})); C(0, ${kg}); V(0)`);
const W = (nom: string, kg: number, p = '{}', n = 2) => j(`T([N(${JSON.stringify(nom)})], ${p}, { w: ${kg}, n: ${n} }); svRows(0).filter(r => r.kind === 'w').map(r => (svLb() ? uWNum(r.vals.w) : r.vals.w) + ' × ' + r.vals.r)`);

test('Smith : on part de la barre réglée, montée et séries W', () => {
  assert.equal(vue('Squat pieds avancés (Smith machine)', 45, '{ bars: { smith: 25 } }'), '25 × 10 barre vide | 30 × 5 2,5 par côté');
  assert.deepEqual(W('Squat pieds avancés (Smith machine)', 45, '{ bars: { smith: 25 } }'), ['25 × 10', '30 × 5']);
  assert.equal(vue('Squat pieds avancés (Smith machine)', 82.5), '40 × 10 | 60 × 6 | 70 × 3', 'barre pas réglée : aucun disque annoncé');
});
test('barre que le catalogue ne nomme pas : la barre droite ; barres spéciales : aucun disque', () => {
  for (const n of ['Soulevé de terre avec chaînes', 'Développé militaire debout (barre)', 'Squat avant (prise d\'épaulé)']) {
    assert.equal(vue(n, 35), '20 × 10 barre vide | 25 × 5 2,5 par côté', n); assert.deepEqual(W(n, 35), ['20 × 10', '25 × 5'], n);
  }
  for (const n of ['Squat (trap bar)', 'Rowing T-bar (landmine)', 'Squat landmine', 'Squat (safety bar)']) assert.doesNotMatch(vue(n, 82.5), /côté|vide/, n);
  assert.match(vue('Curl pupitre (barre EZ)', 40), /^20 × 10 5 par côté/);
  assert.equal(j(`barOf(N('Développé militaire debout (barre)'))`), null, 'barOf ne change pas');
});
test('tout le catalogue : jamais sous la barre, jamais à la charge du jour, disques toujours justes', () => {
  const faux = j(`(() => { const out = []; Object.keys(EX).filter(id => mtOf(id) === 'wr' && svEqOf(id) !== 'corps').forEach(id => { const wb = (Store.docs.profile = { bars: { barre: 20, ez: 9, smith: 17 } }, mtBarKg(id));
    for (const top of [22.5, 45, 61, 82.5, 140]) { const b = { e: { id }, top, X: { eq: svEqOf(id), wb, step: 2.5 } }; mtList(b).forEach(l => { const x = mtLine(b, l);
      if (l.w >= top || l.w < (wb || 0)) out.push([id, top, l.w]); if (x.out && Math.abs(wb + 2 * x.out.reduce((a, c) => a + c, 0) - l.w) > 1e-6) out.push([id, top, l.w, x.out]); }); } }); return out; })()`);
  assert.deepEqual(faux, []);
});
test('une charge que les disques ne font pas : rien de dessiné, rien d\'annoncé', () => {
  assert.equal(vue('Développé couché (barre)', 82.5, '{ xRampK: { bench_press: { t: 82.5, L: [[41, 8]] } } }'), '41 × 8');
});
test('« Tous les gros » : les grands mouvements y sont, les petits non, et les repos ne bougent pas', () => {
  const gros = (n: string) => j(`mtGros(N(${JSON.stringify(n)}))`);
  for (const n of ['Soulevé de terre (barre)', 'Développé militaire debout (barre)', 'Développé militaire assis (barre)', 'Squat avant (prise d\'épaulé)', 'Squat (barre)', 'Développé couché (barre)', 'Rowing Pendlay (barre)', 'Presse à cuisses à 45° (machine)', 'Hip thrust (barre)', 'Développé incliné (haltères)']) assert.equal(gros(n), true, n);
  for (const n of ['Curl (barre droite)', 'Mollets debout (barre)', 'Shrug (trap bar)', 'Barre au front (barre droite)', 'Squat sauté (barre)', 'Squat goblet (haltère)', 'Face pull (poulie, corde)']) assert.equal(gros(n), false, n);
  assert.equal(j(`restClass(N('Soulevé de terre (barre)'))`), 'petit'); assert.equal(j(`Object.keys(EX).filter(i => restClass(i) === 'gros' && mtOf(i) === 'wr' && !mtGros(i)).length`), 0);
});
test('« un dans chaque main » : seulement « haltères » au pluriel', () => {
  assert.match(vue('Développé incliné (haltères)', 28), /^14 × 10 un dans chaque main/);
  for (const n of ['Squat sumo (haltère)', 'Fentes latérales (haltère)', 'Squat goblet (kettlebell)']) assert.equal(vue(n, 28), '14 × 10 | 20 × 5', n);
});
test('cocher fige seulement ce qui est fait ; le reste suit la charge du jour', () => {
  const apres = (kg: number) => j(`T(['bench_press'], P()); C(0, 82.5); MTX.tick(0, 0); C(0, ${kg}); V(0)`);
  assert.equal(apres(120), '✓40 × 10 10 par côté | 90 × 6 35 par côté | 100 × 3 40 par côté'); assert.equal(apres(50), '✓40 × 10 10 par côté');
  assert.equal(j(`T(['bench_press'], P()); C(0, 82.5); MTX.tick(0, 0); MTX.tick(0, 0); C(0, 120); V(0)`), '60 × 10 20 par côté | 90 × 6 35 par côté | 100 × 3 40 par côté');
  assert.equal(j(`T(['bench_press'], P()); C(0, 82.5); MTX.set(0, 2, 82.5, 3); X(0).hi + ' ' + X(0).L[2].w`), '80 80', 'un cran avant la charge du jour');
});
test('liste gardée : à 10 % près, sinon le calcul, sans l\'effacer', () => {
  const g = (kg: number) => j(`T(['bench_press'], P({ xRampK: { bench_press: { t: 80, L: [[30, 8], [65, 2]] } } })); C(0, ${kg}); [V(0).replace(/ [\\d,]+ par côté/g, ''), X(0).kept, !!profile().xRampK.bench_press]`);
  for (const kg of [72.5, 80, 87.5]) assert.deepEqual(g(kg), ['30 × 8 | 65 × 2', true, true], `${kg}`);
  assert.deepEqual(g(100), ['50 × 10 | 75 × 6 | 85 × 3', false, true]); assert.deepEqual(g(45), ['20 × 10 barre vide | 30 × 5', false, true]);
});
test('livres : séries W et montée, mêmes chiffres ronds ; en kilos, rien ne bouge', () => {
  for (const lb of [95, 135, 155, 185, 225, 275]) {
    const w = W('Développé couché (barre)', lb * 0.45359237, "{ uW: 'lb' }", 3), top = `svRows(0).find(r => r.kind === 'n').vals.w`;
    const m = j(`(() => { const t = ${top}; T(['bench_press'], P({ uW: 'lb', xRampN: 3 })); C(0, t); return X(0).L.map(l => l.n + ' × ' + l.r); })()`);
    assert.deepEqual(w, m, `${lb} lb`); m.forEach((x: string) => assert.match(x, /^\d*[05] ×/, 'multiple de 5 lb'));
  }
  assert.deepEqual(W('Développé couché (barre)', 82.5, '{}', 3), ['40 × 10', '60 × 6', '70 × 3']);
});
test('fermeture automatique : la montée quitte la séance fermée et revient à la réouverture', () => {
  assert.deepEqual(j(`(() => { T(['bench_press', 'squat'], P()); C(0, 82.5); MTX.tick(0, 0); const t = Date.now() - 9 * 36e5; updW(o => { o.ex[0].sets.push({ w: 82.5, r: 6, t }); o.start = t - 36e5; });
    const o = clone(liveWorkout()), id = o._id; o.touch = t; delete o._id; Store.docs[id] = o; const c = autoCloseCheck(), f = Store.get(id).ex.some(e => 'ru' in e); autoReopen(id); return [c, f, Object.keys(Store.get(id).ex[0].ru.D)]; })()`), [true, false, ['0']]);
});
test('« Faire plus tard » : la montée commencée reste avec son exercice', () => {
  assert.deepEqual(j(`T(['bench_press', 'squat'], P()); C(0, 82.5); C(1, 100); MTX.tick(0, 0); pdLater(0); [liveWorkout().ex.map(e => e.id), !!X(0), V(1).split(' ')[0]]`), [['squat', 'bench_press'], true, '✓40']);
});
test('10 minutes et superset : rien ; semaine légère : sur la charge allégée', () => {
  assert.equal(j(`T(['bench_press', 'squat'], P()); C(0, 82.5); C(1, 100); updW(o => o.ex.forEach(e => { e.ss = 'A'; })); V(0) || V(1)`), null);
  assert.equal(j(`T(['bench_press', 'squat'], P()); C(0, 82.5); updW(o => { o.ten = { id: 'bench_press' }; }); V(0)`), null);
  // allégée par les kilos : 100 → 60, et la montée suit
  assert.deepEqual(j(`(() => { T(['bench_press'], P({ slHow: 'kg' }), { w: 100, n: 0 }); updW(o => { o.light = true; }); return [svRows(0)[0].vals.w, X(0).L.map(l => l.w)]; })()`), [60, [30, 45, 50]]);
});
test('barre supposée : une charge qui ne la dépasse pas se fait avec une barre plus légère (relecture du 31/12)', () => {
  const noms = ['Curl poignets (barre)', 'Développé militaire debout (barre)'].filter(n => j(`!!Object.keys(EX).find(i => EX[i].name === ${JSON.stringify(n)})`)); assert.ok(noms.length);
  for (const n of noms) for (const kg of [12.5, 15, 17.5, 20]) for (const w of W(n, kg)) assert.ok(parseFloat(w) < kg, `${n} ${kg} : ${w}`);
  // tout le catalogue à la barre supposée
  assert.deepEqual(j(`(() => { const out = []; Object.keys(EX).filter(i => mtOf(i) === 'wr' && svEqOf(i) === 'barre' && mtBarSup(i)).forEach(i => [10, 15, 20, 22.5].forEach(kg => {
    const r = SVR.buildRows({ sets: [], pend: [{ k: 'w' }, { k: 'n' }], prev: null, rr: [6, 8], mt: 'wr', step: 2.5, eq: 'barre', sug: { w: kg }, bar: mtBarKg(i), barSup: true })[0].vals.w; if (!(r < kg)) out.push([i, kg, r]); })); return out; })()`), []);
  assert.equal(vue('Développé militaire debout (barre)', 15), '15 kg, c\'est léger. Commence directement.');
});
test('coches dans le désordre puis charge changée : toujours en montant, sans doublon', () => {
  const f = (a: number, k: number, b: number) => j(`T(['bench_press'], P()); C(0, ${a}); MTX.tick(0, ${k}); C(0, ${b}); X(0).L.map(l => (l.on ? '✓' : '') + l.n)`);
  assert.deepEqual(f(82.5, 1, 140), ['✓60', '70', '115']); assert.deepEqual(f(60, 1, 90), ['✓45', '75']); assert.deepEqual(f(82.5, 1, 82.5), ['40', '✓60', '70']);
  for (const a of [40, 60, 82.5, 100, 140]) for (const k of [0, 1, 2]) for (const b of [40, 60, 90, 120, 200]) { const L = (j(`T(['bench_press'], P()); C(0, ${a}); MTX.tick(0, ${k}); C(0, ${b}); (X(0).L || []).map(l => l.w)`) as number[]); L.forEach((w, i) => assert.ok(!i || w > L[i - 1], `${a} ${k} ${b} : ${L}`)); }
});
test('« Tous les gros » : trap bar, T-bar, barre épaisse, log', () => { for (const n of ['Soulevé de terre (trap bar)', 'Rowing T-bar (landmine)', 'Glute drive (machine)', 'Rowing iso-latéral (machine)', 'Rowing haut, coudes ouverts (machine)', 'Soulevé de terre (barre épaisse, axle)', 'Développé log (rondin)']) assert.equal(j(`mtGros(N(${JSON.stringify(n)}))`), true, n); });
test('modifier une ligne : elle garde son rang, s\'arrête un cran avant ses voisines, « Retirer » enlève la bonne', () => {
  const f = (av: string, k: number, d: number, n = 10) => j(`T(['bench_press'], P()); C(0, 82.5); ${av}; S.mtI = 0; S.mtK = ${k}; for (let z = 0; z < ${n}; z++) ACT.mtStep({ dataset: { f: 'w', v: '${d}' } }); X(0).L.map(l => (l.on ? '✓' : '') + l.n)`);
  assert.deepEqual(f('', 0, 1), ['57,5', '60', '70']); assert.deepEqual(f('', 1, 1), ['40', '67,5', '70']); assert.deepEqual(f('', 2, -1), ['40', '60', '62,5']);
  assert.deepEqual(f('', 2, 1), ['40', '60', '80']); assert.deepEqual(f('', 0, -1), ['20', '60', '70']);
  assert.deepEqual(f('MTX.tick(0, 0); MTX.tick(0, 1)', 1, -1), ['✓40', '✓42,5', '70']); assert.deepEqual(f('MTX.tick(0, 0)', 0, 1), ['✓57,5', '60', '70']);
  const L = "X(0).L.map(l => l.n)"; // l'iPhone envoie la charge voulue : même règle
  assert.deepEqual(j(`T(['bench_press'], P()); C(0, 82.5); MTX.set(0, 0, 65, 10); const a = ${L}; MTX.rm(0, 0); [a, ${L}]`), [['57,5', '60', '70'], ['60', '70']]);
  assert.deepEqual(j(`T(['bench_press'], P({ xRampK: { bench_press: { t: 82.5, L: [[40, 8], [41, 5], [42, 3]] } } })); C(0, 82.5); MTX.set(0, 1, 60, 4); X(0).L.map(l => l.n + ' × ' + l.r)`), ['40 × 8', '41 × 4', '42 × 3'], 'pas de place : la charge reste');
  for (const u of ['kg', 'lb']) for (const top of [40, 60, 82.5, 140]) for (const k of [0, 1, 2]) for (const v of [1, 30, 55, 90, 400]) {
    const r = j(`(() => { T(['bench_press'], P({ uW: '${u}' })); C(0, ${top}); const a = X(0).L; if (!a || !a[${k}]) return null; MTX.set(0, ${k}, ${v}, 7); const b = X(0).L; return [a.length, b.map(l => l.w), b[${k}].r, a.every((l, i) => i === ${k} || l.w === b[i].w)]; })()`);
    if (r) { assert.equal(r[1].length, r[0]); assert.equal(r[2], 7); assert.ok(r[3], 'les voisines ne bougent pas'); r[1].forEach((w: number, i: number) => assert.ok(!i || w > r[1][i - 1], `${u} ${top} ${k} ${v} : ${r[1]}`)); }
  }
});
test('ligne cochée puis charge du jour changée : la modifier ou la retirer ne fait rien réapparaître', () => {
  const f = (a: number, k: number, b: number, act: string) => j(`T(['bench_press'], P()); C(0, ${a}); MTX.tick(0, ${k}); C(0, ${b}); S.mtI = 0; S.mtK = 0; var pas = (d, n) => { for (let z = 0; z < n; z++) ACT.mtStep({ dataset: { f: 'w', v: String(d) } }); }; ${act}; ((X(0) || {}).L || []).map(l => (l.on ? '✓' : '') + l.n)`);
  assert.deepEqual(f(60, 1, 90, ''), ['✓45', '75']); assert.deepEqual(f(60, 1, 90, 'pas(1, 1)'), ['✓47,5', '75']); assert.deepEqual(f(60, 1, 90, 'pas(1, 2)'), ['✓50', '75']);
  assert.deepEqual(f(60, 1, 90, 'MTX.set(0, 0, 47.5, 5); MTX.set(0, 0, 50, 5)'), ['✓50', '75'], 'iPhone'); assert.deepEqual(f(60, 1, 90, 'MTX.rm(0, 0)'), ['75']);
  assert.deepEqual(f(60, 1, 90, 'MTX.rm(0, 0); MTX.undo()'), ['✓45', '75'], 'Annuler');
  assert.deepEqual(f(82.5, 0, 45, 'pas(-1, 5)'), ['✓27,5']);
  assert.deepEqual(f(82.5, 0, 35, 'pas(-1, 1)'), ['✓37,5']); assert.deepEqual(f(82.5, 0, 35, 'pas(-1, 1); pas(1, 1)'), ['✓40'], 'déjà faite : pas bornée par la charge du jour');
});
test('décocher rend les lignes cachées ; une ligne changée devenue trop lourde laisse place au calcul', () => {
  const f = (a: number, k: number, b: number, act: string) => j(`T(['bench_press'], P()); C(0, ${a}); MTX.tick(0, ${k}); C(0, ${b}); ${act}; ((X(0) || {}).L || []).map(l => (l.on ? '✓' : '') + l.n)`);
  assert.deepEqual(f(60, 1, 90, 'MTX.set(0, 0, 47.5, 5); MTX.tick(0, 0)'), ['45', '65', '75']); assert.deepEqual(f(82.5, 0, 45, 'MTX.set(0, 0, 27.5, 5); MTX.tick(0, 0)'), ['20', '30']);
  assert.deepEqual(f(60, 1, 90, 'MTX.rm(0, 0); MTX.tick(0, 0); MTX.tick(0, 0)'), ['75'], 'retirée par la personne : elle ne revient pas');
  assert.equal(j(`T(['bench_press'], P()); C(0, 32.5); MTX.set(0, 0, 30, 5); C(0, 30); X(0).none || X(0).txt`), '20');
  assert.deepEqual(j(`T(['bench_press'], P()); C(0, 82.5); MTX.rm(0, 1); MTX.set(0, 1, 80, 3); C(0, 78); X(0).L.map(l => l.n)`).length, 2, 'la ligne retirée reste retirée');
});
test('au hasard : ordre, voisines et rang tiennent, même quand la charge du jour change après une coche', () => {
  let g = 7; const h = (n: number) => { g = (g * 48271) % 2147483647; return g % n; }; // tirage toujours pareil
  for (let s = 0; s < 250; s++) {
    j(`T(['bench_press'], P()); C(0, ${[40, 60, 82.5, 100, 140][h(5)]})`);
    for (let a = 0; a < 14; a++) {
      const av = j(`(X(0) || {}).L || []`) as { w: number; on: boolean }[], k = h(Math.max(1, av.length)), q = h(6);
      if (q === 0) j(`C(0, ${30 + 2.5 * h(50)}); 0`); else if (!av.length) continue; else if (q === 1) j(`MTX.tick(0, ${k}); 0`);
      else { const rm = q === 2 && av.length > 1; j(rm ? `MTX.rm(0, ${k}); 0` : `MTX.set(0, ${k}, ${20 + 2.5 * h(50)}, ${1 + h(12)}); 0`);
        const ap = j(`(X(0) || {}).L || []`) as { w: number }[], sans = (L: { w: number }[]) => L.filter((_, i) => i !== k).map(x => x.w); assert.deepEqual(rm ? ap.map(x => x.w) : sans(ap), sans(av), `séance ${s}, action ${a}`); }
      (j(`((X(0) || {}).L || []).map(l => l.w)`) as number[]).forEach((w, i, L) => assert.ok(!i || w > L[i - 1], `séance ${s}, action ${a} : ${L}`));
    }
  }
});
