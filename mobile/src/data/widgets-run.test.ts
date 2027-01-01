// Le branchement des widgets (widgets-run.ios.ts), avec un faux téléphone — cd mobile && node --test src/data/widgets-run.test.ts
import assert from 'node:assert/strict';
import { createRequire, registerHooks } from 'node:module';
import { test } from 'node:test';

import { donnees } from '../../scripts/apercu-widgets/exemples.ts';
import { cleJour, type Props, type W } from './widgets-donnees.ts';

type E = { date: Date; props: Props };
type Faux = { mem: Map<string, string>; casse: boolean; t: Record<W, E[]>; envois: string[]; d: unknown; app?: (s: string) => void; change?: () => void; tr?: (s: string) => string; langue?: () => void };
const f: Faux = { mem: new Map(), casse: false, t: { A: [], B: [], C: [], D: [], E: [], F: [], G: [], H: [] }, envois: [], d: donnees(Date.now()) }; (globalThis as unknown as { __w: Faux }).__w = f;
Object.assign(globalThis, { __DEV__: false, require: createRequire(new URL('./widgets-run.ios.ts', import.meta.url)) });
const FAUX: Record<string, string> = {
  '@react-native-async-storage/async-storage': 'const f=globalThis.__w; export default { getItem: async k => f.mem.get(k) ?? null, setItem: async (k, v) => { if (f.casse) throw new Error("plein"); f.mem.set(k, v); } };',
  expo: 'export const requireOptionalNativeModule = () => ({});', 'react-native': 'const f=globalThis.__w; export const AppState = { addEventListener: (_, g) => { f.app = g; } };',
  './i18n': 'const f=globalThis.__w; export const trHors = () => f.tr ?? null, motsLangue = () => ({ dec: ".", jours: "¤ ¤ ¤ ¤ ¤ ¤ ¤" }), suivreLangue = g => { f.langue = g; };',
  './bridge': 'const f=globalThis.__w; export const suivreDonnees = g => { f.change = g; }; export const call = async () => { if (!f.d) throw new Error("muet"); return JSON.parse(JSON.stringify(f.d)); };',
  'widgets/tous': 'const f=globalThis.__w; const WIDGETS = {}; for (const w of "ABCDEFGH") WIDGETS[w] = { getTimeline: async () => f.t[w], updateTimeline: L => { f.t[w] = L; f.envois.push(w); } }; module.exports = { WIDGETS };',
};
registerHooks({
  resolve(s, c, next) { const k = Object.keys(FAUX).find(x => s === x || (x.includes('/') && !x.startsWith('.') && s.endsWith(x))); if (k) return { url: `faux:${k}`, shortCircuit: true, format: FAUX[k].includes('module.exports') ? 'commonjs' : 'module' }; return next(s.startsWith('./') && !/\.\w+$/.test(s) ? `${s}.ts` : s, c); },
  load(u, c, next) { if (!u.startsWith('faux:')) return next(u, c); const x = FAUX[u.slice(5)]; return { format: x.includes('module.exports') ? 'commonjs' : 'module', source: x, shortCircuit: true }; },
});
const calme = () => new Promise(r => setTimeout(r, 40)), quitter = async () => { f.app!('inactive'); await calme(); }, revenir = async () => { f.app!('active'); await calme(); };
const verre = (id: string) => { const e = f.t.E[0]; f.t.E = [{ ...e, props: { ...e.props, eau: (e.props.eau ?? 0) + 250, q: [...(e.props.q ?? []), { id, at: Date.now() }] } }, ...f.t.E.slice(1)]; }, bu = () => JSON.parse(f.mem.get('muscu_eau') ?? '{"jours":{}}').jours[cleJour(Date.now())] ?? 0;
const { demarrerWidgets } = await import('./widgets-run.ios.ts');

test('quitter l’app remplit les 8 widgets ; rien de changé : rien n’est renvoyé', async () => {
  demarrerWidgets(); demarrerWidgets(); await calme(); assert.deepEqual(f.envois, []); await quitter(); assert.deepEqual(f.envois, [...'ABCDEFGH']); f.envois = []; await quitter(); assert.deepEqual(f.envois, []);
  f.d = { ...(f.d as object), jours: [] }; await quitter(); assert.deepEqual(f.envois, ['B']);
});
test('verres touchés sur le widget : enregistrés une fois, puis retirés du widget', async () => {
  verre('a'); verre('b'); await revenir(); assert.equal(bu(), 500); assert.deepEqual(f.t.E[0].props.q, []); assert.equal(f.t.E[0].props.eau, 500); await revenir(); await quitter(); assert.equal(bu(), 500);
});
test('mémoire pleine : le widget garde ses verres, comptés à l’essai suivant', async () => {
  verre('c'); f.casse = true; await revenir(); assert.equal(f.t.E[0].props.q!.length, 1); f.casse = false; await revenir(); assert.equal(bu(), 750); assert.deepEqual(f.t.E[0].props.q, []);
});
test('« Changer » n’est pas annulé par une mise à jour ; moteur muet : les dernières données restent', async () => {
  f.t.A[0].props.i = 1; f.d = { ...(f.d as object), jours: [cleJour(Date.now())] }; await quitter(); assert.equal(f.t.A[0].props.i, 1); f.envois = []; f.d = null; await quitter(); assert.ok(!f.envois.includes('B')); assert.equal(f.t.B[0].props.n, '1');
});
test('une autre langue : les widgets sont réécrits dans cette langue, puis reviennent', async () => {
  f.d = donnees(Date.now()); await quitter(); f.envois = []; f.tr = s => `¤${s}`; assert.ok(f.langue); await quitter(); assert.ok(f.envois.length >= 7, f.envois.join('')); assert.match(JSON.stringify(f.t.D[0].props), /¤/); f.tr = undefined; await quitter(); assert.ok(!JSON.stringify(f.t.D[0].props).includes('¤'));
});
