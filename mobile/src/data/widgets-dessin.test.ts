// Le dessin des 8 widgets (src/widgets/tous.tsx), joué avec le vrai petit moteur d'expo-widgets — node --test src/data/widgets-dessin.test.ts
// Ce test dit que rien ne manque et que chaque geste fait ce qu'il annonce ; pas à quoi ça ressemble sur un iPhone.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { moteur, textes } from '../../scripts/apercu-widgets/dessin.mjs';
import { TAILLES, widgets } from '../../scripts/apercu-widgets/exemples.ts';
import { widgetDans } from './hors-app.ts';
import { lireLien } from './liens.ts';
import { NOMS, type Props, type W } from './widgets-donnees.ts';

type N = { type: string; props: Record<string, unknown> & { children?: unknown; modifiers?: ({ $type: string } & Record<string, unknown>)[] } };
const M = moteur(), T: string = textes('src/widgets/tous.tsx').DessinWidget, X = widgets(Date.now());
const noeuds = (x: unknown): N[] => (Array.isArray(x) ? x.flatMap(noeuds) : x && typeof x === 'object' ? ('type' in x ? [x as N, ...noeuds((x as N).props.children)] : []) : []);
const txt = (x: unknown) => noeuds(x).map(n => n.props.text).filter(Boolean) as string[], de = (x: unknown, type: string) => noeuds(x).filter(n => n.type === type), mod = (n: N, k: string) => n.props.modifiers?.find(m => m.$type === k);
const dessine = (p: Props, widgetFamily: string, env = {}) => M.dessiner(T, p, { widgetFamily, widgetRenderingMode: 'fullColor', colorScheme: 'light', ...env }) as N;

test('les 8 widgets, toutes tailles et tous états, se dessinent avec un fond, un lien connu et un texte', () => {
  for (const [nom, [w, p]] of Object.entries(X)) for (const f of TAILLES[w]) for (const e of [{}, { colorScheme: 'dark' }, { widgetRenderingMode: 'accented' }]) {
    const n = dessine(p, f, e), ici = `${nom} ${f}`; assert.ok(mod(n, 'containerBackground'), ici); assert.ok(lireLien(mod(n, 'widgetURL')!.url as string), ici); assert.ok(txt(n).length || p.vide, ici);
    for (const l of de(n, 'LinkView')) assert.ok(lireLien(l.props.destination as string), ici); for (const b of [...de(n, 'Button'), ...de(n, 'LinkView')]) assert.ok(mod(b, 'accessibilityLabel'), ici);
    if (f === 'systemSmall') assert.equal(de(n, 'LinkView').length, 0, `${ici} : iOS ignore les liens séparés d'un petit widget`);
    if (f.startsWith('accessory')) assert.equal(de(n, 'Button').length + de(n, 'LinkView').length, 0, ici);
  }
});
test('la flèche seulement sur « Commencer »', () => {
  for (const [nom, [w, p]] of Object.entries(X)) for (const f of TAILLES[w]) { const n = dessine(p, f), go = txt(n).includes('Commencer'); assert.equal(noeuds(n).filter(x => String(x.props.systemName ?? '').startsWith('arrow')).length, go ? 1 : 0, `${nom} ${f}`); }
});
test('calories : cachées sur l’écran verrouillé par défaut, montrées si on le choisit ; protégées partout ailleurs', () => {
  const p = X.D[1], c = dessine(p, 'accessoryCircular'); assert.ok(!JSON.stringify(c).includes('760')); assert.ok(txt(c).includes('– –')); assert.ok(!JSON.stringify(dessine(p, 'accessoryCircular', { configuration: { montrer: false } })).includes('760')); assert.ok(txt(dessine(p, 'accessoryCircular', { configuration: { montrer: true } })).includes('760'));
  for (const f of ['systemSmall', 'systemMedium']) { const n = dessine(p, f), cache = noeuds(n).filter(x => mod(x, 'privacySensitive')).flatMap(x => txt(x)); for (const s of txt(n).filter(x => /\d/.test(x))) assert.ok(cache.includes(s), `${f} ${s}`); }
});
test('gestes sur place : « Changer » et « Une autre » font le tour ; « + 250 ml » ajoute un verre numéroté', () => {
  const touche = (p: Props, target: string, f = 'systemMedium') => ({ ...p, ...(M.toucher(T, p, { widgetFamily: f, target }) as Partial<Props>) });
  let a = X.A[1]; for (const s of ['Pull A', 'Jambes et abdos', 'Push A']) { a = touche(a, 'changer'); assert.ok(txt(dessine(a, 'systemMedium')).some(t => t.startsWith(s)), s); assert.ok(decodeURIComponent(String(de(dessine(a, 'systemMedium'), 'LinkView')[0].props.destination)).includes(s)); }
  const f = touche(X.F[1], 'autre'); assert.ok(txt(dessine(f, 'systemMedium')).some(t => t.startsWith('Omelette')));
  let e = X.E[1]; for (let i = 0; i < 3; i++) e = touche(e, 'eau', 'systemSmall'); assert.equal(e.eau, 750); assert.equal(new Set(e.q!.map(v => v.id)).size, 3); assert.ok(txt(dessine(e, 'systemSmall')).includes('0,75 L'));
});
test('app.json déclare les 8 widgets, avec les tailles dessinées et un nom affiché', () => {
  const c = JSON.parse(readFileSync(new URL('../../app.json', import.meta.url), 'utf8')).expo.plugins.find((x: unknown[]) => x[0] === 'expo-widgets')[1].widgets as { name: string; displayName: string; ios: { supportedFamilies: string[] } }[];
  assert.deepEqual(c.map(x => x.name).sort(), Object.values(NOMS).sort()); for (const [w, n] of Object.entries(NOMS)) { const x = c.find(y => y.name === n)!; assert.deepEqual(x.ios.supportedFamilies, TAILLES[w as W]); assert.ok(x.displayName); }
});
const FAUSSE = (s: string) => (/[A-Za-zÀ-ÿ]/.test(s) ? `¤${s}` : s); // une fausse langue : tout texte sans ¤ est resté en français
test('dans une autre langue, aucun mot du dessin ne reste en français (textes et VoiceOver)', () => {
  const noms = new Set<string>(); for (const [, p] of Object.values(X)) { p.seances?.forEach(s => { noms.add(s.n); s.ex.forEach(e => noms.add(e[0])); }); p.repas?.forEach(r => noms.add(r.n)); p.l?.forEach(x => { noms.add(x.a); noms.add(x.b); }); }
  for (const [nom, [w, p]] of Object.entries(X)) for (const f of TAILLES[w]) { const n = dessine(widgetDans(p, FAUSSE, { jours: '¤ ¤ ¤ ¤ ¤ ¤ ¤', dec: '.' }), f);
    const dits = noeuds(n).map(x => mod(x, 'accessibilityLabel')).filter(Boolean).map(m => Object.values(m!).filter(v => typeof v === 'string' && v !== 'accessibilityLabel').join(' '));
    for (const s of [...txt(n), ...dits]) if (/[A-Za-zÀ-ÿ]{2}/.test(s) && !noms.has(s) && s !== 'kcal' && !/^\+ \d+ ml$/.test(s)) assert.match(s, /¤/, `${nom} ${f} : ${s}`); }
});
