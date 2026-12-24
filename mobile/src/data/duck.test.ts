/// <reference types="node" />
// La musique d'une autre appli baisse pendant un son ou une phrase, puis revient TOUJOURS. Lancer depuis mobile/ : node --test src/data/duck.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeDuck } from './duck.ts';

// fausse horloge + faux iPhone : `low` = la musique est baissée ; `busy` : iOS refuse de rendre la main (un son finit encore)
function rig(busy = 0) {
  let now = 0, n = 0; const T = new Map<number, { at: number; f: () => void }>(), log: string[] = [], st = { low: false, busy };
  const d = makeDuck({
    now: () => now, later: (f, ms) => { T.set(++n, { at: now + ms, f }); return n; }, cancel: t => { T.delete(t as number); },
    up: async () => { st.low = true; log.push(`${now} baisse`); }, down: async () => { if (st.busy > 0) { st.busy--; throw new Error('occupé'); } st.low = false; log.push(`${now} remonte`); },
  });
  const flush = async () => { for (let k = 0; k < 6; k++) await Promise.resolve(); };
  const go = async (ms: number) => { const end = now + ms; for (;;) { const nx = [...T].filter(([, x]) => x.at <= end).sort((a, b) => a[1].at - b[1].at)[0]; if (!nx) break; now = nx[1].at; T.delete(nx[0]); nx[1].f(); await flush(); } now = end; await flush(); };
  return { d, st, log, go, flush };
}

test('un son : la musique baisse puis revient', async () => {
  const r = rig(); await r.d.need(1000); assert.equal(r.st.low, true); await r.go(999); assert.equal(r.st.low, true); await r.go(1); assert.equal(r.st.low, false);
});
test('3 bips de suite : une seule baisse continue, pas de yoyo', async () => {
  const r = rig(); for (let k = 0; k < 3; k++) { await r.d.need(1100); await r.go(1000); } await r.go(2000);
  assert.equal(r.log.filter(x => x.includes('remonte')).length, 1); assert.equal(r.st.low, false);
});
test('un son court ne raccourcit pas la baisse déjà demandée', async () => {
  const r = rig(); await r.d.need(2000); await r.go(100); await r.d.need(300); await r.go(1000); assert.equal(r.st.low, true); await r.go(1000); assert.equal(r.st.low, false);
});
test('une phrase : la musique reste basse jusqu’au dernier mot, même longue', async () => {
  const r = rig(); const id = r.d.talk(); await r.d.need(1000); await r.go(4000); assert.equal(r.st.low, true); r.d.quiet(id); await r.go(400); assert.equal(r.st.low, false);
});
test('phrase coupée (Passer, Pause) : la musique revient aussi', async () => {
  const r = rig(); const id = r.d.talk(); await r.d.need(1000); await r.go(1500); r.d.quiet(id); await r.go(400); assert.equal(r.st.low, false);
});
test('la fin d’une phrase coupée n’interrompt pas la suivante', async () => {
  const r = rig(); const a = r.d.talk(); await r.d.need(1000); await r.go(500); const b = r.d.talk(); r.d.quiet(a); await r.go(3000); assert.equal(r.st.low, true); r.d.quiet(b); await r.go(400); assert.equal(r.st.low, false);
});
test('l’iPhone ne dit jamais que la phrase est finie : la musique revient quand même', async () => {
  const r = rig(); r.d.talk(); await r.d.need(1000); await r.go(12000); assert.equal(r.st.low, false);
});
test('l’iPhone refuse de rendre la main (son pas fini) : on réessaie', async () => {
  const r = rig(2); await r.d.need(1000); await r.go(1000); assert.equal(r.st.low, true); await r.go(1000); assert.equal(r.st.low, false);
});
