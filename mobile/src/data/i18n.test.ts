/// <reference types="node" />
// Langues (18/12) : le noyau recopié du web (i18n-core.ts) traduit comme l'app web. Lancer depuis mobile/ : node --test src/data/i18n.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const dicts = JSON.parse(readFileSync(new URL('./i18n-dicts.json', import.meta.url), 'utf8'));
(globalThis as any).I18N_DICTS = dicts;
const core = await import('./i18n-core.ts');

const tr = (s: string, lang = 'en-US') => core.i18nTr0(s, core.i18nChain(lang, dicts), lang, 0) ?? s;

test('langue du téléphone → langue proposée', () => {
  assert.equal(core.i18nMatch(['fr-BE'], undefined), 'fr-FR');
  assert.equal(core.i18nMatch(['en-AU'], undefined), 'en-GB');
  assert.equal(core.i18nMatch(['en-US'], undefined), 'en-US');
  assert.equal(core.i18nMatch(['ja-JP'], undefined), 'en-US');
});
test('textes, nombres, dates et pluriels', () => {
  assert.equal(tr('Commencer'), 'Start');
  assert.equal(tr('3 séries'), '3 sets');
  assert.equal(tr('1 séries'), '1 set');
  assert.equal(tr('mar. 16 déc. · 52 min · 18 séries'), 'Tue, Dec 16 · 52 min · 18 sets');
  assert.equal(tr('Programmes', 'en-GB'), 'Programmes');
  assert.equal(tr('Favoris', 'en-GB'), 'Favourites');
});
test('date sans année : le jour de la semaine reste juste, même ancienne', () => {
  const fr = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'], en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  fr.forEach((j, i) => {
    assert.equal(tr(`${j} 16 déc.`), `${en[i]}, Dec 16`);
    assert.equal(tr(`${j} 29 févr.`), `${en[i]}, Feb 29`);
  });
  assert.equal(tr('29 févr.'), 'Feb 29');
});
test('français : rien ne change', () => {
  assert.deepEqual(core.i18nChain('fr-FR', dicts), []);
});
