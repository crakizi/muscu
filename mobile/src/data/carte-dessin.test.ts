// Le dessin de la carte (src/widgets/carte-activite.tsx), joué avec le vrai petit moteur d'expo-widgets — cd mobile && node --test src/data/carte-dessin.test.ts
// La 1re fois, ce moteur est fabriqué (quelques secondes). Ce test dit que rien ne manque dans le dessin ; pas à quoi il ressemble sur un iPhone.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { moteur, textes } from '../../scripts/apercu-widgets/dessin.mjs';
import { cartes } from '../../scripts/apercu-widgets/exemples.ts';
import { type Carte, lireCible, type Vue } from './carte.ts';
import { carteDans } from './hors-app.ts';

type N = { type: string; props: Record<string, unknown> & { children?: unknown; modifiers?: { $type: string }[] } };
const M = moteur(), T: string = textes('src/widgets/carte-activite.tsx').CarteSeance, now = Date.now(), C = cartes(now);
const noeuds = (x: unknown): N[] => (Array.isArray(x) ? x.flatMap(noeuds) : x && typeof x === 'object' ? ('type' in x ? [x as N, ...noeuds((x as N).props.children)] : Object.values(x).flatMap(noeuds)) : []);
const textesDe = (x: unknown) => noeuds(x).map(n => n.props.text).filter(Boolean) as string[], de = (x: unknown, type: string) => noeuds(x).filter(n => n.type === type);
const dessine = (c: Carte, env = {}) => M.dessiner(T, c, { colorScheme: 'dark', ...env }) as Record<string, N>;
const PARTIES = ['banner', 'bannerSmall', 'compactLeading', 'compactTrailing', 'minimal', 'expandedLeading', 'expandedTrailing', 'expandedCenter', 'expandedBottom'];

test('tous les moments se dessinent, partout, avec les mêmes textes et les mêmes gestes', () => {
  for (const [nom, c] of Object.entries(C)) for (const env of [{}, { colorScheme: 'light' }]) {
    const d = dessine(c, env), v: Vue = c.v; for (const p of PARTIES) assert.ok(d[p]?.type, `${nom} ${p}`);
    assert.ok(textesDe(d.banner).includes(v.nom), nom); assert.ok(textesDe(d.banner).includes(v.sous), nom);
    for (const p of [d.banner, d.expandedBottom]) {
      const g = de(p, 'Button').map(b => b.props.target as string), l = de(p, 'LinkView').map(b => b.props.destination as string);
      assert.deepEqual([...g].sort(), [...v.b.map(b => b.c), v.cw, v.cr].filter(Boolean).sort(), `${nom} : gestes`); assert.deepEqual(l, v.b.map(b => b.u).filter(Boolean), `${nom} : liens`);
      assert.ok(g.every(x => lireCible(x)), nom);
      for (const b of [...de(p, 'Button'), ...de(p, 'LinkView')]) assert.ok(b.props.modifiers?.some(m => m.$type === 'accessibilityLabel'), `${nom} : bouton sans phrase pour VoiceOver`);
    }
    assert.ok(Buffer.byteLength(JSON.stringify(c)) < 4000, `${nom} trop lourd`);
  }
});
test('repos fini pendant que l’app dort : la carte passe seule à la série suivante, avec son bouton', () => {
  const c = C.repos; assert.ok(c.s && c.fin); assert.ok(textesDe(dessine(c).banner).includes('Passer')); const t = textesDe(dessine(c, { isStale: true }).banner); assert.ok(t.includes('Série faite')); assert.ok(!t.includes('Passer'));
});
test('un temps qui défile a toujours sa place réservée (défaut des chiffres coupés, iOS 27)', () => {
  for (const [nom, c] of Object.entries(C)) for (const n of noeuds(dessine(c)).filter(x => x.type === 'OverlayView')) { const L = n.props.children as N[]; assert.ok(L[0].props.modifiers!.some(m => m.$type === 'hidden'), nom); }
  for (const c of Object.values(C)) { const d = dessine(c), libres = de(d, 'TextView').filter(n => n.props.timerInterval).length; assert.equal(libres, de(d, 'OverlayView').length); }
});
test('la flèche ↗ n’est nulle part sur la carte (décision de Vuthy : seulement sur « Commencer »)', () => { for (const c of Object.values(C)) assert.ok(!JSON.stringify(dessine(c)).includes('arrow')); });
const FAUSSE = (s: string) => (/[A-Za-zÀ-ÿ]/.test(s) ? `¤${s}` : s); // une fausse langue : tout texte sans ¤ est resté en français
const phrases = (x: unknown) => noeuds(x).flatMap(n => (n.props.modifiers ?? []).filter(m => m.$type === 'accessibilityLabel').map(m => Object.values(m).filter(v => typeof v === 'string' && v !== 'accessibilityLabel').join(' ')));
test('dans une autre langue, aucun mot du dessin ne reste en français (textes et VoiceOver)', () => {
  for (const [nom, c] of Object.entries(C)) for (const e of [{}, { isStale: true }]) { const d = dessine(carteDans(c, FAUSSE), e);
    for (const s of [...textesDe(Object.values(d)), ...phrases(Object.values(d))]) if (/[A-Za-zÀ-ÿ]{2}/.test(s) && s !== 'II') assert.match(s, /¤/, `${nom} : ${s}`); }
});
