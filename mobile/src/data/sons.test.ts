/// <reference types="node" />
// Sons et vibrations, notifications, voix (19/12, Q62). Lancer depuis mobile/ : node --test src/data/sons.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { countBeat, countShown, planNotifs, restNotif, restSpeech, SND0, sndFrom, type NotifData } from './sons.ts';

test('réglages : valeurs de départ (décompte et voix éteints, vibration de série allumée)', () => {
  assert.deepEqual(sndFrom({}), SND0);
  assert.equal(SND0.count, false); assert.equal(SND0.voice, false); assert.equal(SND0.setVib, true); assert.equal(SND0.setSnd, false);
});
test('réglages : lus depuis l\'app web, valeurs inconnues ignorées', () => {
  const c = sndFrom({ off: true, alert: 'vibr', sound: 'gong', vol: 'fort', count: true, voice: true, setSnd: true, btnVib: false, recSnd: false });
  assert.deepEqual([c.off, c.alert, c.sound, c.vol, c.count, c.voice, c.setSnd, c.btnVib, c.recSnd, c.recVib], [true, 'vibr', 'gong', 'fort', true, true, true, false, false, true]);
  assert.deepEqual(sndFrom({ sound: 'klaxon', vol: 'max', alert: 'x' }), SND0);
});
test('réglages : app web plus ancienne → ce que dit le résumé de séance (fin du repos, record)', () => {
  const c = sndFrom(null, { restAlert: 'vibr', recSnd: false, recVib: true });
  assert.deepEqual([c.alert, c.recSnd, c.recVib, c.count], ['vibr', false, true, false]);
});
test('décompte 5-4-3-2-1 : un bip par chiffre, rien si éteint ou tout coupé', () => {
  const on = { off: false, count: true };
  assert.equal(countBeat(5, null, on), 5); assert.equal(countBeat(5, 5, on), null); assert.equal(countBeat(4, 5, on), 4);
  assert.equal(countBeat(6, null, on), null); assert.equal(countBeat(0, 1, on), null);
  assert.equal(countBeat(3, null, { off: false, count: false }), null); assert.equal(countBeat(3, null, { off: true, count: true }), null);
  assert.equal(countShown(3, false, on), true); assert.equal(countShown(3, true, on), false); assert.equal(countShown(9, false, on), false);
});
test('voix : la série suivante, avec la charge si on la connaît', () => {
  assert.equal(restSpeech('Développé couché', 3, 87.5, 8), 'Repos fini. Développé couché, série 3 : 87,5 kilos, 8 répétitions.');
  assert.equal(restSpeech('Gainage', 2), 'Repos fini. Gainage, série 2.');
  assert.equal(restSpeech('', 1), 'Repos fini.');
});

// mercredi 16/12/2026, 10 h (heure locale)
const NOW = new Date(2026, 11, 16, 10, 0).getTime(), DAY = 86400000;
const D = (o: Partial<NotifData> = {}): NotifData => ({ off: false, sel: { rest: true, relance: true, rappel: false }, rappel: { mode: 'choix', days: Array.from({ length: 7 }, () => ({ on: false, h: '18:00' })) },
  prog: [false, false, false, false, false, false, false], last: NOW - 2 * DAY, doneToday: false, next: null, today: '2026-12-16', ...o });

test('relance : une seule fois, 7 jours après la dernière séance, à 18 h', () => {
  const p = planNotifs(D(), NOW);
  assert.equal(p.length, 1); assert.equal(p[0].id, 'muscu-relance');
  assert.equal(new Date(p[0].at).getDate(), 21); assert.equal(new Date(p[0].at).getHours(), 18);
  assert.equal(planNotifs(D({ last: NOW - 8 * DAY }), NOW).length, 0); // déjà passée : plus rien
  assert.equal(planNotifs(D({ last: 0 }), NOW).length, 0); // jamais de séance : pas de relance
});
test('Normal par défaut : pas de rappel ; tout coupé : rien du tout', () => {
  assert.ok(planNotifs(D(), NOW).every(x => x.kind === 'relance'));
  assert.deepEqual(planNotifs(D({ off: true }), NOW), []);
});
test('rappels « Je choisis » : jours et heures choisis, sur les 7 prochains jours', () => {
  const days = Array.from({ length: 7 }, () => ({ on: false, h: '18:00' })); days[0] = { on: true, h: '07:30' }; days[2] = { on: true, h: '18:00' };
  const p = planNotifs(D({ sel: { rest: true, relance: false, rappel: true }, rappel: { mode: 'choix', days } }), NOW);
  assert.deepEqual(p.map(x => [new Date(x.at).getDay(), new Date(x.at).getHours(), new Date(x.at).getMinutes()]), [[3, 18, 0], [1, 7, 30]]); // mercredi 18:00, lundi 7:30
});
test('rappels : pas aujourd\'hui si la séance est faite ; pas si l\'heure est passée', () => {
  const days = Array.from({ length: 7 }, () => ({ on: false, h: '18:00' })); days[2] = { on: true, h: '18:00' };
  const sel = { rest: true, relance: false, rappel: true };
  assert.equal(planNotifs(D({ sel, rappel: { mode: 'choix', days }, doneToday: true }), NOW).length, 0);
  days[2] = { on: true, h: '08:00' };
  assert.equal(planNotifs(D({ sel, rappel: { mode: 'choix', days } }), NOW).length, 0);
});
test('rappels « jours du programme » : suivent le programme ; nom de la séance du jour', () => {
  const prog = [true, false, true, false, true, false, false];
  const p = planNotifs(D({ sel: { rest: true, relance: false, rappel: true }, rappel: { mode: 'prog', days: Array.from({ length: 7 }, () => ({ on: false, h: '18:30' })) }, prog, next: 'Pecs / Dos' }), NOW);
  assert.deepEqual(p.map(x => new Date(x.at).getDay()), [3, 5, 1]);
  assert.equal(p[0].title, 'Pecs / Dos aujourd’hui ?');
});
test('rappels : plus aucun après une semaine sans séance (la relance suffit)', () => {
  const days = Array.from({ length: 7 }, () => ({ on: true, h: '18:00' }));
  assert.equal(planNotifs(D({ sel: { rest: true, relance: true, rappel: true }, rappel: { mode: 'choix', days }, last: NOW - 9 * DAY }), NOW).length, 0);
});
test('fin du repos : suit son interrupteur et « Couper toutes les notifications »', () => {
  assert.equal(restNotif(null), true);
  assert.equal(restNotif({ off: false, sel: { rest: true, relance: false, rappel: false } }), true);
  assert.equal(restNotif({ off: true, sel: { rest: true, relance: false, rappel: false } }), false);
  assert.equal(restNotif({ off: false, sel: { rest: false, relance: false, rappel: false } }), false);
});
