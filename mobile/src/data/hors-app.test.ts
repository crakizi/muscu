/// <reference types="node" />
// Langues de la carte et des widgets — cd mobile && node --test src/data/hors-app.test.ts
// Ici : les données et les dictionnaires. Le dessin lui-même est contrôlé dans carte-dessin.test.ts et widgets-dessin.test.ts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { cartes, widgets } from '../../scripts/apercu-widgets/exemples.ts';
import { lireCible } from './carte.ts';
import { carteDans, type Tr, widgetDans } from './hors-app.ts';

const dicts = JSON.parse(readFileSync(new URL('./i18n-dicts.json', import.meta.url), 'utf8')); (globalThis as { I18N_DICTS?: unknown }).I18N_DICTS = dicts;
const core = await import('./i18n-core.ts'), now = new Date(2026, 11, 24, 18, 24, 12).getTime(), C = cartes(now), X = widgets(now);
// ce que les exemples contiennent et qui reste tel quel : noms d'exercices (la page web les traduit avant), de séances, d'aliments, d'amis
const NOMS = /Dips|Curl haltères|Triceps poulie|Gainage|Presse à|Pompes|Développé|Élévations|Tractions|Rowing|Curl incliné|Jambes et|Squat|Soulevé|Omelette|Mina|Joël|Sacha|Épinards|Yaourts|Push A|Bowl poulet/;

test('en français, rien ne change', () => { for (const c of Object.values(C)) assert.equal(carteDans(c, null), c); for (const [, p] of Object.values(X)) assert.equal(widgetDans(p, null), p); });
for (const [lang, base] of [['en-US', 'en'], ['de-DE', 'de'], ['es-ES', 'es'], ['it-IT', 'it'], ['pt-BR', 'pt']]) test(`${lang} : aucune phrase sans traduction`, () => {
  const ch = core.i18nChain(lang, { [base]: dicts[base] }), trous = new Set<string>(); // sans le secours de l'anglais
  const connu = (s: string) => !/[A-Za-zÀ-ÿ]{2}/.test(s) || NOMS.test(s) || /^\d+:\d\d\/km$/.test(s) || core.i18nTr0(s, ch, lang, 0) != null; // une liste « a · b » : chaque morceau
  const tr: Tr = s => { for (const x of s.split(' · ')) if (!connu(x)) trous.add(x); return s; };
  for (const c of Object.values(C)) carteDans(c, tr); for (const [, p] of Object.values(X)) widgetDans(p, tr); assert.deepEqual([...trous], []);
});
test('les gestes, les liens et les noms écrits par la personne ne changent jamais', () => {
  const tr: Tr = s => (s ? `¤${s}` : s);
  for (const c of Object.values(C)) { const d = carteDans(c, tr); assert.deepEqual(d.v.b.map(b => [b.c, b.u]), c.v.b.map(b => [b.c, b.u])); assert.deepEqual([d.v.cw, d.v.cr, d.v.m, d.v.sel, d.v.img, d.v.ile, d.v.gros?.a, d.fin], [c.v.cw, c.v.cr, c.v.m, c.v.sel, c.v.img, c.v.ile, c.v.gros?.a, c.fin]); for (const b of d.v.b) if (b.c) assert.ok(lireCible(b.c)); assert.ok(Buffer.byteLength(JSON.stringify(carteDans(c, s => `${s}${'x'.repeat(Math.ceil(s.length * 0.3))}`))) < 4000, 'carte trop lourde dans une langue plus longue'); }
  for (const [nom, [, p]] of Object.entries(X)) { const d = widgetDans(p, tr); assert.equal(d.w, p.w); assert.equal(d.u, p.u); assert.deepEqual(d.seances?.map(s => [s.n, s.u]), p.seances?.map(s => [s.n, s.u]), nom); assert.deepEqual(d.repas?.map(r => r.n), p.repas?.map(r => r.n)); assert.deepEqual(d.l?.map(x => x.a), p.l?.map(x => x.a)); assert.deepEqual(d.mac, p.mac); }
});
