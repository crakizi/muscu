/// <reference types="node" />
// Noms d'exercices traduits dans ce que la page web envoie aux écrans natifs. Lancer depuis mobile/ : node --test src/data/noms-inject.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nomsJs } from './noms-inject.ts';

const monde = (chain: Record<string, string>[], lang = 'de-DE') => new Function('chain', 'lang', `
  var sent = [], EX = { b: { name: 'Développé couché (barre)' }, p: { name: 'Pompes' } }, EX_NOM = { v_b_halteres: 'Développé couché (haltères)' };
  var cu = { c_1: { name: 'Pompes' + ' à moi' }, v_b_halteres: { name: 'Haltères' } }, customEx = function(){ return cu; }, program = function(){ return { Pompes: {}, Bras: {} }; };
  var fini; var I18N = { lang: lang, chain: chain, loaded: {}, contentReady: new Promise(function(r){ fini = r; }) };
  var i18nTr = function(s, c){ return (c[0] || {})[s] || s; }, send = function(o){ sent.push(o); };
  ${nomsJs}
  return { out: function(o){ return JSON.parse(JSON.stringify(o, nomTr)); }, sent: sent, attend: nomAttend, fini: function(){ fini(true); } };`)(chain, lang) as
  { out: (o: unknown) => any; sent: unknown[]; attend: () => void; fini: () => void };
const DE = [{ 'Développé couché (barre)': 'Bankdrücken (Langhantel)', 'Développé couché (haltères)': 'Bankdrücken (Kurzhanteln)', Pompes: 'Liegestütze', Bras: 'Arme' }];

test('séance : nos exercices et leurs variantes sont traduits, le nom de la séance non', () => {
  const o = monde(DE).out({ type: 'vm', vm: { live: { id: 'w-1', name: 'Bras', start: 1, ex: [{ id: 'b', start: 8, sets: [], name: 'Développé couché (barre)', ssNext: 'Développé couché (haltères)' }, { id: 'v_b_halteres', name: 'Développé couché (haltères)' }] } } });
  assert.equal(o.vm.live.name, 'Bras'); assert.equal(o.vm.live.ex[0].name, 'Bankdrücken (Langhantel)'); assert.equal(o.vm.live.ex[0].ssNext, 'Bankdrücken (Kurzhanteln)'); assert.equal(o.vm.live.ex[1].name, 'Bankdrücken (Kurzhanteln)');
});
test('jamais traduits : nom de la personne, programme du même nom, formulaire de modification, liste de recherche', () => {
  const w = monde(DE);
  assert.equal(w.out({ id: 'c_1', name: 'Pompes à moi' }).name, 'Pompes à moi'); assert.equal(w.out({ name: 'Pompes' }).name, 'Pompes'); assert.equal(w.out({ id: 'p', name: 'Pompes' }).name, 'Liegestütze');
  assert.equal(w.out({ id: 'w-1', name: 'Pompes', start: 1, sets: 12 }).name, 'Pompes');
  assert.equal(w.out({ id: 'v_b_halteres', name: 'Développé couché (haltères)', like: null }).name, 'Développé couché (haltères)');
  assert.equal(w.out({ id: 'b', name: 'Développé couché (barre)', tr: 'Bankdrücken (Langhantel)' }).name, 'Développé couché (barre)');
});
test('pendant la séance (lot 4) : exercices reportés, « Après … », phrases', () => {
  const w = monde([{ ...DE[0], 'Pompes passe après Bras': 'Liegestütze nach Arme', 'Pompes : gardé pour toujours': 'Liegestütze bleibt' }]);
  assert.deepEqual(w.out({ live: { puts: ['Pompes', 'Développé couché (barre)'], autres: ['Pompes'] } }).live, { puts: ['Liegestütze', 'Bankdrücken (Langhantel)'], autres: ['Pompes'] });
  assert.equal(w.out({ later: 'Pompes', db: null }).later, 'Liegestütze'); assert.equal(w.out({ later: 'Reporté' }).later, 'Reporté');
  assert.equal(w.out({ t: 'Pompes passe après Bras', undo: true }).t, 'Liegestütze nach Arme');
  const d = w.out({ from: 'p', a: { id: 'p', t: 'Pompes' }, keep: 'Pompes : gardé pour toujours' }); assert.equal(d.a.t, 'Liegestütze'); assert.equal(d.keep, 'Liegestütze bleibt');
});
test('en français, rien ne change', () => assert.equal(monde([], 'fr-FR').out({ id: 'b', name: 'Développé couché (barre)' }).name, 'Développé couché (barre)'));
test('noms arrivés après la page : les écrans sont prévenus une seule fois', async () => {
  const w = monde(DE); w.attend(); w.attend(); assert.equal(w.sent.length, 0); w.fini(); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(w.sent, [{ type: 'ready' }]);
});
