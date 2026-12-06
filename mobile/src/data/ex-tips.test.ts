/// <reference types="node" />
// « Erreurs fréquentes » et « Pourquoi ça marche » de la fiche exercice › Instructions (06/12).
// Lancer depuis mobile/ : node --test src/data/ex-tips.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { EX_TIPS, tipsFor } from './ex-tips.ts';

// catalogue embarqué : ids des exercices (lib) et matériel de nos exercices et de leurs variantes (eq, clés « v_<origine>_<nom> »)
const lib = JSON.parse(readFileSync(new URL('./exlib.json', import.meta.url), 'utf8')) as { lib: [string, ...unknown[]][]; eq: Record<string, string> };
const known = new Set([...lib.lib.map(r => r[0]), ...Object.keys(lib.eq)]);

const ASKED = ['bench_press', 'squat', 'rdl', 'Barbell_Deadlift', 'lat_raise_cable', 'lat_raise_db', 'shoulder_press', 'pull_up', 'lat_pulldown_pron',
  'db_row', 'hip_thrust', 'leg_press', 'tri_oh_cable', 'tri_push_uni', 'bayesian_curl', 'hammer_rope', 'cable_crunch'];

test('les exercices principaux ont leurs textes', () => {
  for (const id of ASKED) {
    const x = tipsFor(id);
    assert.ok(x, `${id} : rien`);
    assert.ok(x.err.length >= 2, `${id} : au moins 2 erreurs`);
    assert.ok(x.why.length > 40, `${id} : « Pourquoi ça marche » trop court`);
  }
});

test('chaque identifiant existe vraiment dans le catalogue (pas de faute de frappe)', () => {
  for (const id of Object.keys(EX_TIPS)) assert.ok(known.has(id), `${id} inconnu`);
});

test('les variantes listées existent et appartiennent bien à leur exercice d’origine', () => {
  for (const [root, x] of Object.entries(EX_TIPS)) for (const v of x.vars ?? []) {
    assert.ok(v.startsWith(`v_${root}_`), `${v} n’est pas une variante de ${root}`);
    assert.ok(v in lib.eq, `${v} inconnue`);
  }
});

test('une variante listée reprend les textes de son origine', () => {
  assert.deepEqual(tipsFor('v_bench_press_halteres', 'bench_press'), { err: EX_TIPS.bench_press.err, why: EX_TIPS.bench_press.why });
  assert.equal(tipsFor('v_tri_oh_cable_unilateral', 'tri_oh_cable')?.why, EX_TIPS.tri_oh_cable.why);
});

test('une variante trop différente n’hérite de rien (jamais d’explication fausse)', () => {
  assert.equal(tipsFor('v_bayesian_curl_curl_face_a_la_poulie', 'bayesian_curl'), null); // bras devant : pas d'étirement
  assert.equal(tipsFor('v_bench_press_developpe_poulie_debout', 'bench_press'), null);  // debout, sans banc
  assert.equal(tipsFor('v_rdl_pull_through', 'rdl'), null);
});

test('un exercice perso « comme » un autre n’hérite de rien', () => {
  assert.equal(tipsFor('c_mon_developpe', 'bench_press'), null);
});

test('sans donnée : null (les sections ne s’affichent pas)', () => {
  assert.equal(tipsFor('3_4_Sit-Up'), null);
  assert.equal(tipsFor('inconnu', null), null);
  assert.equal(tipsFor('inconnu', 'inconnu'), null);
});

test('ses propres textes passent avant ceux de l’origine', () => {
  // lat_raise_db est aussi une variante de lat_raise_cable (« Haltères debout ») : il garde les siens
  assert.equal(tipsFor('lat_raise_db', 'lat_raise_cable')?.why, EX_TIPS.lat_raise_db.why);
});

test('textes propres : pas de « 1RM » seul, pas d’espace en trop, phrases finies', () => {
  for (const [id, x] of Object.entries(EX_TIPS)) {
    for (const s of [...x.err, x.why]) {
      assert.ok(!/1RM(?! estimé)/.test(s), `${id} : « 1RM » sans « estimé »`);
      assert.ok(!/\s{2,}/.test(s), `${id} : double espace`);
      assert.equal(s, s.trim(), `${id} : espaces en trop`);
    }
    assert.ok(/[.)]$/.test(x.why), `${id} : « Pourquoi » doit finir par un point`);
    for (const e of x.err) assert.ok(!/\.$/.test(e), `${id} : une erreur se lit comme une ligne de liste, sans point final`);
  }
});
