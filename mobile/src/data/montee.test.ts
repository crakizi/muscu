// Montée en charge (séance, lot 6) : exemples du cahier, garde-fous, et les deux copies (web et iPhone) comparées.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { ramp, wSet, type RampIn } from './montee.ts';

const show = (x: RampIn) => ramp(x).map(s => `${s.w}x${s.r}`).join(' ');
const barre = (top: number, o: Partial<RampIn> = {}) => ({ top, eq: 'barre', bar: 20, step: 2.5, ...o });

test('exemples du cahier', () => {
  assert.equal(show(barre(82.5)), '40x10 60x6 70x3');
  assert.equal(show(barre(40)), '20x10 30x5');
  assert.equal(show(barre(25)), '');
  assert.equal(show({ top: 28, eq: 'halteres', step: 2 }), '14x10 20x5');
});
test('réglages : nombre de séries, commencer barre vide', () => {
  assert.equal(show(barre(82.5, { n: 2 })), '40x10 60x5');
  assert.equal(show(barre(82.5, { empty: true })), '20x10 40x10 60x6 70x3');
  assert.equal(show(barre(40, { empty: true })), '20x10 30x5'); // jamais deux fois la barre vide
});
test('livres : disques en livres', () => { assert.equal(show({ top: 185, eq: 'barre', bar: 45, lb: true }), '85x10 135x6 155x3'); });
test('rien sans charge, au poids du corps, ou trop léger', () => {
  for (const x of [barre(0), { top: null }, { top: 80, eq: 'corps' }, { top: 8, eq: 'halteres' }, { top: 15, eq: 'machine' }]) assert.equal(show(x), '');
});
test('série mise en échauffement à la main : toujours une réponse, jamais plus lourd que la série', () => {
  assert.deepEqual(wSet(barre(82.5, { n: 2 }), 1), { w: 60, r: 5 });
  assert.deepEqual(wSet(barre(25), 0), { w: 20, r: 10 });
  assert.deepEqual(wSet(barre(15), 0), { w: 15, r: 10 });
  assert.deepEqual([0, 1, 2].map(k => wSet(barre(25, { n: 3 }), k)), [{ w: 20, r: 10 }, { w: 20, r: 6 }, { w: 22.5, r: 3 }]); // charge légère (31/12)
  const presse = [0, 1, 2].map(k => wSet({ top: 25, eq: 'machine', bar: 0, step: 5, n: 3 } as RampIn, k)); assert.deepEqual(presse.map(z => z.r), [10, 6, 3]);
});
test('toujours plus léger que la série, en montant, jamais sous la barre ; web et iPhone pareils', () => {
  const src = readFileSync(new URL('../../../dev/src/montee.js', import.meta.url), 'utf8');
  const web = vm.runInNewContext(`${src};MTE`) as { ramp: typeof ramp; wSet: typeof wSet };
  let n = 0;
  for (const eq of ['barre', 'halteres', 'machine', 'poulie', 'corps', null]) for (const bar of [null, 10, 20, 45]) for (const lb of [false, true]) for (const k of [0, 1, 2, 3]) for (const empty of [false, true])
    for (let top = 0; top <= 260; top += 1.25) {
      const x = { top, eq, bar, step: 2.5, n: k, lb, empty }, L = ramp(x);
      L.forEach((s, i) => { assert.ok(s.w > 0 && s.w < top && (!i || s.w > L[i - 1].w), JSON.stringify([x, L])); assert.ok(s.w >= (bar ?? 0), JSON.stringify([x, L])); });
      const m = wSet(x, 0); if (top > (bar ?? 0)) assert.ok(m.w >= (bar ?? 0), JSON.stringify([x, m]));
      assert.equal(JSON.stringify(web.ramp(x)), JSON.stringify(L)); [0, 1, 2, 3].forEach(k => assert.equal(JSON.stringify(web.wSet(x, k)), JSON.stringify(wSet(x, k)))); n++;
    }
  assert.ok(n > 50000);
});
