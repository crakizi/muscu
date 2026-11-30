/// <reference types="node" />
// Vignette d'exercice : la photo free-exercise-db d'un exercice est aussi dans les fichiers de l'app (vue sans réseau, 30/11).
// Lancer depuis mobile/ : node --test src/data/thumb-id.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { thumbId } from './thumb-id.ts';

test('extrait l’id de la base depuis l’adresse de la photo', () => {
  assert.equal(thumbId('https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@f00c92c/exercises/Barbell_Curl/0.jpg'), 'Barbell_Curl');
  assert.equal(thumbId('https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@f00c92c/exercises/Triceps_Pushdown_-_Rope_Attachment/0.jpg'), 'Triceps_Pushdown_-_Rope_Attachment');
});

test('rien pour une adresse vide ou étrangère', () => {
  assert.equal(thumbId(null), null);
  assert.equal(thumbId(undefined), null);
  assert.equal(thumbId('https://x/y.jpg'), null);
  assert.equal(thumbId('https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@f00c92c/exercises/Barbell_Curl/1.jpg'), null);
});
