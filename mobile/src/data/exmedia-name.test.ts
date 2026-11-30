/// <reference types="node" />
// Photo / vidéo d'un exercice perso : on garde seulement le NOM du fichier (le dossier de l'app change à chaque mise à jour iOS).
// Lancer depuis mobile/ : node --test src/data/exmedia-name.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { entryFileName, mediaFileName } from './exmedia-name.ts';

test('nom du fichier : id + date + extension propre', () => {
  assert.equal(mediaFileName('c_ab1', 'file:///tmp/ImagePicker/IMG_1.HEIC', 'photo', 42), 'c_ab1-42.heic');
  assert.equal(mediaFileName('c_ab1', 'file:///tmp/x.mov?token=1', 'video', 42), 'c_ab1-42.mov');
});

test('extension douteuse ou absente : extension par défaut', () => {
  assert.equal(mediaFileName('c_ab1', 'file:///tmp/sans-extension', 'photo', 7), 'c_ab1-7.jpg');
  assert.equal(mediaFileName('c_ab1', 'file:///tmp/a.b/c', 'video', 7), 'c_ab1-7.mov');
  assert.equal(mediaFileName('c_ab1', 'file:///tmp/x.<script>', 'photo', 7), 'c_ab1-7.jpg');
});

test('ancienne entrée avec un chemin complet : on retrouve le nom', () => {
  assert.equal(entryFileName({ uri: 'file:///var/mobile/Containers/Data/Application/AAA/Documents/exmedia/c_ab1-42.jpg', kind: 'photo' }), 'c_ab1-42.jpg');
  assert.equal(entryFileName({ name: 'c_ab1-42.jpg', kind: 'photo' }), 'c_ab1-42.jpg');
  assert.equal(entryFileName({ kind: 'photo' }), null);
});
