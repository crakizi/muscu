/// <reference types="node" />
// Les accroches entre notre module natif et expo-widgets : si une mise à jour du paquet change ces noms, les appuis de la carte ne
// seraient plus gardés. Ces tests lisent seulement les fichiers (rien n'est compilé). Lancer depuis mobile/ : node --test src/data/carte-natif.test.ts
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const lire = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const EW = 'node_modules/expo-widgets/ios/', present = existsSync(new URL(`../../${EW}WidgetsModule.swift`, import.meta.url));

test('le signal écouté est celui qu’envoie expo-widgets, avec les mêmes champs', { skip: !present }, () => {
  const notre = lire('modules/gestes-seance/ios/GestesFile.swift'), nom = /Notification\.Name\("([^"]+)"\)/.exec(notre)![1];
  assert.ok(lire(EW + 'WidgetsModule.swift').includes(`let onUserInteraction = "${nom}"`)); assert.ok(lire(EW + 'WidgetsEvents.swift').includes('["eventData": eventData]'));
  const it = lire(EW + 'Widgets/AppIntent.swift'), bloc = it.slice(it.indexOf('struct LiveActivityUserInteraction'));
  for (const c of ['"source": source', '"target": target', '"timestamp": Int(']) assert.ok(bloc.includes(c), c);
});
test('la file native est la seule source : l’app n’écoute pas aussi expo-widgets', () => {
  for (const f of ['src/data/carte-run.ts', 'src/app/_layout.tsx', 'src/app/index.tsx']) if (existsSync(new URL(`../../${f}`, import.meta.url))) assert.ok(!lire(f).includes('addUserInteractionListener('), f);
});
test('le module écoute dès le lancement de l’app', () => {
  assert.deepEqual(JSON.parse(lire('modules/gestes-seance/expo-module.config.json')).apple, { modules: ['GestesSeanceModule'], appDelegateSubscribers: ['GestesSeanceSubscriber'] });
});
