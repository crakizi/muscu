/// <reference types="node" />
// Les accroches entre notre module natif et expo-widgets : si une mise à jour du paquet change ces noms, les appuis de la carte ne
// seraient plus gardés. Ces tests lisent seulement les fichiers (rien n'est compilé). Lancer depuis mobile/ : node --test src/data/carte-natif.test.ts
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { cible } from './carte.ts';

const lire = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const EW = 'node_modules/expo-widgets/ios/', present = existsSync(new URL(`../../${EW}WidgetsModule.swift`, import.meta.url));

test('le signal écouté est celui qu’envoie expo-widgets, avec les mêmes champs', { skip: !present }, () => {
  const notre = lire('modules/gestes-seance/ios/GestesFile.swift'), nom = /Notification\.Name\("([^"]+)"\)/.exec(notre)![1];
  assert.ok(lire(EW + 'WidgetsModule.swift').includes(`let onUserInteraction = "${nom}"`)); assert.ok(lire(EW + 'WidgetsEvents.swift').includes('["eventData": eventData]'));
  const it = lire(EW + 'Widgets/AppIntent.swift'), bloc = it.slice(it.indexOf('struct LiveActivityUserInteraction'));
  for (const c of ['"source": source', '"target": target', '"timestamp": Int(']) assert.ok(bloc.includes(c), c);
});
test('un geste est reconnu à son contenu : « source » est l’identifiant de l’activité, pas le nom de la carte', { skip: !present }, () => {
  assert.ok(lire(EW + 'Widgets/WidgetLiveActivity.swift').includes('name: context.activityID')); assert.ok(lire(EW + 'Widgets/ViewRenderer.swift').includes('buttonProps.source = name'));
  const notre = lire('modules/gestes-seance/ios/GestesFile.swift'); assert.ok(!notre.includes('d["source"]')); assert.ok(notre.includes('Self.deLaCarte(c)'));
  for (const c of [cible({ k: 'f', s: 'w-1', i: 0, e: 'x', n: 0 }), cible({ k: 's', s: 'w-1', r: 1 })]) { const o = JSON.parse(c); assert.ok(typeof o.k === 'string' && o.k.length === 1 && typeof o.s === 'string'); }
});
test('la file native est la seule source : l’app n’écoute pas aussi expo-widgets', () => {
  for (const f of ['src/data/carte-run.ts', 'src/app/_layout.tsx', 'src/app/index.tsx']) if (existsSync(new URL(`../../${f}`, import.meta.url))) assert.ok(!lire(f).includes('addUserInteractionListener('), f);
});
test('le module écoute dès le lancement de l’app', () => {
  assert.deepEqual(JSON.parse(lire('modules/gestes-seance/expo-module.config.json')).apple, { modules: ['GestesSeanceModule'], appDelegateSubscribers: ['GestesSeanceSubscriber'] });
});
