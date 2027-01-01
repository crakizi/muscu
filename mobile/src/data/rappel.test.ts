import assert from 'node:assert/strict';
import { test } from 'node:test';

import { RappelParti } from './rappel.ts';

const c = { i: 0, id: 'bench_press', T: [1] };
test('rappel parti : rendu une fois, pendant 20 secondes', () => {
  assert.equal(RappelParti.reprend(0), null);
  RappelParti.garde(c, 0); assert.equal(RappelParti.reprend(19999), c); assert.equal(RappelParti.reprend(19999), null);
  RappelParti.garde(c, 0); assert.equal(RappelParti.reprend(20000), null);
  RappelParti.garde(c, 0); RappelParti.garde(null, 1); assert.equal(RappelParti.reprend(2), c);
});
