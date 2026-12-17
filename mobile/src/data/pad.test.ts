// Temps d'une course (min:s), pas du kilomètre et allure (parité web, 17/12)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cellTxt, cellVal, fmtNum, fmtTime, padKey, padStep, parseTime, stepBy } from './pad.ts';
import { fmtPace, paceLine } from './measure.ts';

const type = (keys: string, f: 'min' | 'km') => [...keys].reduce((s, k) => padKey(s, k, f), { text: '9', fresh: true });
const typed = (keys: string) => fmtTime(parseTime(type(keys, 'min').text));
test('temps d’une course : les deux derniers chiffres sont les secondes (930 = 9:30)', () => {
  for (const [k, v] of [['930', '9:30'], ['530', '5:30'], ['0530', '5:30'], ['1245', '12:45'], ['1230', '12:30'], ['1205', '12:05'], ['959', '9:59'], ['12530', '125:30'], ['5', '5:00'], ['45', '45:00']]) assert.equal(typed(k), v, k);
  assert.deepEqual([...'1245'].map((_, n) => type('1245'.slice(0, n + 1), 'min').text), ['1', '12', '1:24', '12:45']); // ce qu'on voit en tapant
  assert.equal(type('175', 'min').text, '175'); assert.equal(typed('175'), '175:00'); assert.equal(type('1755', 'min').text, '17:55'); // jamais 75 secondes
  assert.equal(type('1275', 'min').text, '1:27'); assert.equal(type('125305', 'min').text, '125:30'); // impossible ou trop long : touche refusée
  assert.equal(type('1245⌫', 'min').text, '1:24'); assert.equal(type('1245⌫⌫⌫⌫', 'min').text, '');
});
test('temps avec « : » : minutes avant, 100 minutes et plus comprises', () => {
  assert.equal(type('12,30', 'min').text, '12:30'); assert.equal(type('12,305', 'min').text, '12:30'); // deux chiffres de secondes, pas plus
  assert.equal(type('12,7', 'min').text, '12:'); assert.equal(type('1,,3', 'min').text, '1:3'); assert.equal(type(',45', 'min').text, '0:45');
  assert.equal(type('100,', 'min').text, '100:'); assert.equal(typed('100,'), '100:00'); assert.equal(typed('125,30'), '125:30'); assert.equal(typed('100,05'), '100:05');
  assert.equal(typed('9,30'), '9:30'); assert.equal(type('12,3⌫⌫', 'min').text, '12'); assert.equal(typed('1245,'), '12:45');
});
test('temps : lu en secondes, affiché en min:s (au-delà d’une heure aussi)', () => {
  assert.equal(parseTime('12:30'), 750); assert.equal(parseTime('12'), 720); assert.equal(parseTime('12:'), 720);
  assert.equal(parseTime('12:3'), 750); assert.equal(parseTime('12:05'), 725); assert.equal(parseTime(''), null); // « 12:3 » = 12 min 30
  assert.equal(fmtTime(750), '12:30'); assert.equal(fmtTime(725), '12:05'); assert.equal(fmtTime(45), '0:45'); assert.equal(fmtTime(3725), '62:05'); assert.equal(fmtTime(null), '');
  for (const s of [1, 59, 60, 725, 754, 3725]) assert.equal(parseTime(fmtTime(s)), s); // rouvrir une case ne change pas la valeur
});
test('kilomètres : deux décimales gardées, pas de 0,1 ; temps : pas de 30 s', () => {
  assert.equal(type('5,25', 'km').text, '5,25'); assert.equal(padStep('km', 2.5), 0.1); assert.equal(padStep('min', 2.5), 30);
  assert.equal(stepBy(5.25, 0.1, 1), 5.35); assert.equal(fmtNum(stepBy(0.3, 0.1, -1)), '0,2');
  assert.equal(padStep('r', 2.5), 1); assert.equal(padStep('sec', 2.5), 5); assert.equal(padStep('w', 2), 2);
  assert.equal(cellTxt('min', 750), '12:30'); assert.equal(cellTxt('km', 2.5), '2,5'); assert.equal(cellVal('min', '12:30'), 750); assert.equal(cellVal('w', '82,5'), 82.5);
});
test('allure : « 5:00 /km », rien sans temps ou sans distance', () => {
  assert.equal(fmtPace(2.5, 750), '5:00 /km'); assert.equal(fmtPace(3, 1000), '5:33 /km'); assert.equal(fmtPace(1, 59.6), '1:00 /km');
  assert.equal(fmtPace(0, 600), null); assert.equal(fmtPace(2, 0), null); assert.equal(fmtPace(null, null), null);
  assert.equal(paceLine([{ km: 2, sec: 600 }, { km: 1, sec: 290 }]), 'Allure 5:00 · 4:50 /km');
  assert.equal(paceLine([{ km: 2 }, { km: 1, sec: 290, wu: true }]), null);
});
