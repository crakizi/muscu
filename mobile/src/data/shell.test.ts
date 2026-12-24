/// <reference types="node" />
// Séance réduite en pastille (06/12). Lancer depuis mobile/ : node --test src/data/shell.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dragReduces, navMark, onTab, openSeance, pillShown, reduceSeance, retape, type Shell, SHELL0 } from './shell.ts';

const on = (sh: Shell, ...steps: [string, 'nav' | 'act' | 'init' | 'resize'][]) => steps.reduce((s, [v, via]) => onTab(s, v, via), sh);

test('réduire depuis l’onglet Séance : on reste sur Séance (plus jamais l’Accueil tout seul), pastille visible', () => {
  // Accueil → onglet Séance dans la barre (le web envoie d'abord « act » au rendu, puis « nav » au clic)
  const sh = on(SHELL0, ['home', 'init'], ['workout', 'act'], ['workout', 'nav']);
  assert.equal(sh.tab, 'seance'); assert.equal(sh.open, true); assert.equal(sh.from, null);
  assert.equal(pillShown(sh, true), false); // la séance est affichée en grand : pas de pastille
  const r = reduceSeance(sh);
  assert.equal(r.go, null); assert.equal(r.sh.open, false); assert.equal(r.sh.tab, 'seance');
  assert.equal(pillShown(r.sh, true), true);
  assert.equal(pillShown(r.sh, false), false); // pas de séance en cours : jamais de pastille
});

test('« La faire maintenant » de l’Accueil (la page web passe sur Séance) : la réduire redemande l’Accueil, sans flash', () => {
  const sh = on(SHELL0, ['home', 'init'], ['workout', 'act'], ['workout', 'act']); // rendu + clic (hors barre) : deux messages
  assert.equal(sh.open, true); assert.equal(sh.from, 'home');
  const r = reduceSeance(sh); assert.equal(r.go, 'home');
  assert.equal(r.sh.tab, 'seance'); // l'onglet Séance reste dessous jusqu'à ce que l'Accueil soit dessiné
  assert.equal(onTab(r.sh, 'home', 'act').tab, null);
});

test('pastille (ou « Reprendre » de l’Accueil) : la séance s’ouvre par-dessus la page, sans la changer ; la réduire y revient tout de suite', () => {
  const home = on(SHELL0, ['home', 'init']);
  assert.equal(pillShown(home, true), true); assert.equal(navMark(home), null);
  const o = openSeance(home);
  assert.equal(o.tab, 'seance'); assert.equal(o.web, 'home'); assert.equal(o.rise, true); assert.equal(o.from, 'home');
  assert.equal(pillShown(o, true), false); assert.equal(navMark(o), 'workout'); // « Séance » allumé dans la barre
  const r = reduceSeance(o); assert.equal(r.go, null); assert.equal(r.sh.tab, null); assert.equal(r.sh.web, 'home');
  assert.equal(pillShown(r.sh, true), true); assert.equal(navMark(r.sh), null);
});

test('pastille touchée depuis Nutrition (natif) : retour à Nutrition', () => {
  const nut = on(SHELL0, ['home', 'init'], ['workout', 'nav'], ['today', 'act'], ['today', 'nav']);
  assert.equal(nut.tab, 'nutrition'); assert.equal(nut.open, false); assert.equal(pillShown(nut, true), true);
  const o = openSeance(nut); assert.equal(o.tab, 'seance'); assert.equal(o.from, 'today');
  const r = reduceSeance(o); assert.equal(r.go, null); assert.equal(r.sh.tab, 'nutrition');
});

test('séance ouverte par-dessus l’Accueil puis « Accueil » touché dans la barre : la séance se réduit', () => {
  const o = openSeance(on(SHELL0, ['home', 'init']));
  const sh = onTab(o, 'home', 'nav'); assert.equal(sh.tab, null); assert.equal(sh.open, false); assert.equal(pillShown(sh, true), true);
});

test('pastille touchée sur l’onglet Séance : la séance se rouvre sur place', () => {
  const red = reduceSeance(on(SHELL0, ['workout', 'nav'])).sh;
  const o = openSeance(red); assert.equal(o.open, true); assert.equal(o.from, null); assert.equal(o.tab, 'seance');
  assert.equal(navMark(o), null);
});

test('naviguer librement : un autre onglet réduit la séance ; revenir sur Séance par la barre la rouvre', () => {
  let sh = on(SHELL0, ['workout', 'nav'], ['progs', 'act'], ['progs', 'nav']);
  assert.equal(sh.tab, null); assert.equal(sh.web, 'progs'); assert.equal(sh.open, false); assert.equal(pillShown(sh, true), true);
  sh = on(sh, ['explore', 'act'], ['explore', 'nav']); assert.equal(pillShown(sh, true), true);
  sh = on(sh, ['workout', 'act'], ['workout', 'nav']); assert.equal(sh.open, true); assert.equal(sh.from, null);
  // onglet Séance retouché alors que la séance est réduite : elle se rouvre
  sh = onTab(reduceSeance(sh).sh, 'workout', 'nav'); assert.equal(sh.open, true);
});

test('taille de l’écran : seule la hauteur de la barre change (la séance ne s’ouvre ni ne se réduit)', () => {
  const red = reduceSeance(on(SHELL0, ['workout', 'nav'])).sh, sh = onTab(red, 'workout', 'resize', 96);
  assert.equal(sh.open, false); assert.equal(sh.nav, 96);
});

test('hauteur de la barre : une mesure ratée (−66, 0) garde la précédente', () => {
  assert.equal(onTab({ ...SHELL0, nav: 73 }, 'home', 'resize', -66).nav, 73);
  assert.equal(onTab({ ...SHELL0, nav: 73 }, 'home', 'resize', 0).nav, 73);
  assert.equal(onTab({ ...SHELL0, nav: 73 }, 'home', 'resize', 83).nav, 83);
});

test('glissé vers le bas : assez loin ou lancé vite', () => {
  assert.equal(dragReduces(170, 0, 800), true); assert.equal(dragReduces(120, 0, 800), false);
  assert.equal(dragReduces(60, 1200, 800), true); assert.equal(dragReduces(10, 1500, 800), false); // simple tap appuyé : non
  assert.equal(dragReduces(130, 0, 500), true); // petit écran : un quart de la hauteur
});

test('onglet Séance retouché : on remonte en haut ; pas au premier toucher, ni quand il rouvre la séance réduite', () => {
  const sh = on(SHELL0, ['home', 'init'], ['workout', 'act']);
  assert.equal(retape(sh, 'workout', 'nav', false, 5), false); // même toucher (« act » puis « nav »)
  assert.equal(retape(sh, 'workout', 'nav', false, 3000), true);
  assert.equal(retape(sh, 'workout', 'act', false, 3000), false);
  assert.equal(retape(sh, 'home', 'nav', false, 3000), false);
  assert.equal(retape(reduceSeance(sh).sh, 'workout', 'nav', true, 3000), false); // séance réduite : le toucher la rouvre
  assert.equal(retape(sh, 'workout', 'nav', true, 3000), true);
  assert.equal(retape(SHELL0, 'workout', 'nav', false, 3000), false); // on arrive d'un autre onglet
});
