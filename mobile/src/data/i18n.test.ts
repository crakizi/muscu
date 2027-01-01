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
test('date en chiffres : jour/mois/année en français, dans l\'ordre de la langue ailleurs', () => {
  assert.equal(tr('Import du 06/03/2021 : 2 séances.'), 'Import from 03/06/2021: 2 workouts.');
  assert.equal(tr('Import du 06/03/2021 : 1 séance.', 'en-GB'), 'Import from 06/03/2021: 1 workout.');
  assert.equal(tr('Import du 06/03/2021 : 2 séances.', 'de-DE'), 'Import vom 06.03.2021: 2 Trainings.');
  assert.equal(core.i18nKey('12/08 et 31/13/2021').key, '{0}/{1} et {2}/{3}/{4}'); // pas une date : des nombres
});
test('date en chiffres tapée par la personne : jamais réécrite', () => {
  for (const x of ['Leg day, 03/06/2021', '✎ Seat 4, 03/06/2021', 'Leg day · 03/06/2021', '03/06/2021, Leg day', 'Leg day 03/06/2021', 'Leg day (03/06/2021)'])
    for (const l of ['en-US', 'de-DE', 'pt-BR']) assert.equal(tr(x, l), x);
  assert.equal(tr('séance « Leg day, 03/06/2021 » du 06/03/2021'), '“Leg day, 03/06/2021” workout from 03/06/2021');
});
test('date en chiffres écrite par l\'appli : liste, « … », sauvegarde ; date impossible laissée telle quelle', () => {
  assert.equal(tr('journal du 07/03/2021, journal du 08/03/2021…'), 'food log from 03/07/2021, food log from 03/08/2021…');
  assert.equal(tr('Restaurer la sauvegarde du 06/03/2021'), 'Restore backup from 03/06/2021');
  assert.equal(tr('Restaurer la sauvegarde du 06/03/2021', 'es-MX'), 'Restaurar respaldo del 06/03/2021');
  assert.equal(tr('La séance importée le 06/04/2021 sera retirée de ton historique, avec ses records.'), 'The workout imported on 04/06/2021 will be removed from your history, along with its records.');
  assert.equal(tr('Import du 31/02/2021 : 2 séances.'), 'Import from 31/02/2021: 2 workouts.');
});
test('français : rien ne change', () => {
  assert.deepEqual(core.i18nChain('fr-FR', dicts), []);
});
test('bouton « Produits de marque » : traduit, le mot tapé reste comme tapé', () => {
  for (const l of ['en-US', 'en-GB', 'es-ES', 'es-MX', 'de-DE', 'it-IT', 'pt-BR']) {
    const r = tr('Produits de marque (en ligne) : « \u200cForce\u200c »', l);
    assert.ok(!r.includes('Produits') && r.includes('\u200cForce\u200c'), `${l} : ${r}`);
  }
});
test('icône, flèche ou signe collé au texte : gardé, le reste est traduit', () => {
  for (const [fr, en] of [['🗄️ Zone', null], ['‹ Frigo', '‹ Fridge'], ['📅 Date exacte', null], ['≈ 3 mois', '≈ 3 months'], ['✓', '✓'], ['＋', '＋'], ['🧊', '🧊'], ['+ 2,5 kg', null]] as const) {
    const r = tr(fr); if (en) assert.equal(r, en); else assert.ok(r.length > 0 && [...r][0] === [...fr][0], r);
  }
});
test('des milliers d’emojis, même au milieu d’un texte : jamais de blocage', () => {
  const a = Date.now(); for (const s of [`a${'😀'.repeat(50000)}b`, `a ${'⭐'.repeat(50000)} b`, '😀'.repeat(50000), `a${'😀 '.repeat(20000)}b`]) assert.equal(tr(s), s);
  assert.ok(Date.now() - a < 1500);
});
test('nom de la personne avec un emoji ou une flèche : jamais traduit', () => {
  for (const x of ['⭐ Force', 'Force ⭐', 'Dos ➜', '🔥 Repos 🔥', '≈ Force', '🧊 Force', '‹ Ajouter', '🗄️ Placard', 'mars', 'pot', 'Viande', '⭐ Dos · mars']) for (const l of ['en-US', 'es-MX', 'de-DE', 'pt-BR']) assert.equal(tr(x, l), x);
});
