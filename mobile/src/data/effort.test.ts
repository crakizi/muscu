// L'effort en couleur (mode expert, lot 6, 31/12) : le but de chaque série, écrit à la main, et la copie web (SVR.rirGoal, dev/src/seancerows.js) pareille.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { type Kind, rirGoal } from './seance-rows.ts';

const src = readFileSync(new URL('../../../dev/src/seancerows.js', import.meta.url), 'utf8');
const web = new Function(`${src}\nreturn SVR;`)() as { rirGoal: typeof rirGoal };
const buts = (f: typeof rirGoal, ks: Kind[], light = false) => ks.map((_, k) => f(ks.map(kind => ({ kind })), k, light));

for (const [nom, f] of [['iPhone', rirGoal], ['web', web.rirGoal]] as const) {
  test(`${nom} : 2, puis 1 pour la dernière ; rien pour l'échauffement`, () => {
    assert.deepEqual(buts(f, ['w', 'n', 'n', 'n']), [null, 2, 2, 1]);
    assert.deepEqual(buts(f, ['n']), [1]);
  });
  test(`${nom} : à l'échec et AMRAP, 0 ; séance légère, 3 partout`, () => {
    assert.deepEqual(buts(f, ['n', 'f']), [2, 0]);
    assert.deepEqual(buts(f, ['n', 'am']), [2, 0]);
    assert.deepEqual(buts(f, ['n', 'n'], true), [3, 3]);
  });
}
