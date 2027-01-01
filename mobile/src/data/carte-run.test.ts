// Le branchement de la carte (carte-run.ios.ts), avec un faux téléphone et un faux moteur — cd mobile && node --test src/data/carte-run.test.ts
// On vérifie surtout l'ORDRE : une série est enregistrée avant d'être effacée du téléphone, et rien ne se perd si une étape rate.
import assert from 'node:assert/strict';
import { createRequire, registerHooks } from 'node:module';
import { test } from 'node:test';

import type { Carte, LiveVm } from './carte.ts';
import type { Ordre } from './carte-gestes.ts';

type Appui = { id: string; cible: string; at: number };
type Act = { c: Carte; fin?: Date; vivante: boolean };
type Faux = {
  mem: Map<string, string>; journal: string[]; file: Appui[]; acts: Act[]; etatApp: string; ordres: Ordre[][]; moteur: 'ok' | 'muet'; casse: boolean; rest: { id: number; end: number; total: number } | null; run: unknown;
  attend?: number; appui?: () => void; suivi?: { pret(): void; vm(v: unknown): void }; app: ((s: string) => void)[]; restF: (() => void)[]; fini: number; tr?: (s: string) => string; langue?: () => void;
};
const G = globalThis as unknown as { __f: Faux }; const f: Faux = { mem: new Map(), journal: [], file: [], acts: [], etatApp: 'active', ordres: [], moteur: 'ok', casse: false, rest: null, run: null, app: [], restF: [], fini: 0 }; G.__f = f;
Object.assign(globalThis, { __DEV__: !!process.env.DEBUG_CARTE, require: createRequire(new URL('./carte-run.ios.ts', import.meta.url)) }); // ce que Metro fournit dans l'app
const FAUX: Record<string, string> = {
  '@react-native-async-storage/async-storage': 'const f=globalThis.__f; export default { getItem: async k => f.mem.get(k) ?? null, setItem: async (k, v) => { if (f.casse) throw new Error("plein"); f.mem.set(k, v); f.journal.push("garde"); } };',
  expo: 'export const requireOptionalNativeModule = () => ({});', 'expo-asset': 'export const Asset = {};', 'expo-file-system': 'export class File {}', 'expo-widgets': 'module.exports = { widgetsDirectory: "" };',
  'react-native': 'const f=globalThis.__f; export const AppState = { get currentState() { return f.etatApp; }, addEventListener: (_, g) => { f.app.push(g); } };',
  './i18n': 'const f=globalThis.__f; export const trHors = () => f.tr ?? null, motsLangue = () => ({ dec: ".", jours: "¤ ¤ ¤ ¤ ¤ ¤ ¤" }), suivreLangue = g => { f.langue = g; };',
  'modules/gestes-seance': 'const f=globalThis.__f; export const GestesNatif = { lire: () => f.file.slice(), effacer: ids => { f.journal.push("efface"); f.file = f.file.filter(x => !ids.includes(x.id)); }, fini: () => { f.fini++; }, addListener: (_, g) => { f.appui = g; } };',
  './bridge': 'const f=globalThis.__f; export const suivreSeance = s => { f.suivi = s; }; export const call = async (n, o) => { f.ordres.push(o); if (f.attend) await new Promise(r => setTimeout(r, f.attend)); if (f.moteur === "muet") throw new Error("pas de réponse"); return o.map(x => ({ g: x.g, r: "ok" })); };',
  './exthumbs': 'export const THUMBS = {};', './chrono': 'const f=globalThis.__f; export const Chrono = { snap: () => ({ run: f.run }), clear: () => { f.run = null; }, subscribe: () => {} };',
  './rest': 'const f=globalThis.__f; export const restPret = Promise.resolve(); export const Rest = { poser: r => { f.rest = r; f.journal.push("repos"); f.restF.forEach(g => g()); }, stop: () => { f.rest = null; f.restF.forEach(g => g()); }, now: () => f.rest, subscribe: g => { f.restF.push(g); } };',
  'widgets/carte-activite': 'const f=globalThis.__f; const mk = a => ({ update: async (c, fin) => { a.c = c; a.fin = fin; f.journal.push("dessine"); }, end: async () => { a.vivante = false; } }); module.exports = { CarteActivite: { start: (c, u, fin) => { const a = { c, fin, vivante: true }; f.acts.push(a); return mk(a); }, getInstances: () => f.acts.filter(a => a.vivante).map(mk) } };',
};
registerHooks({
  resolve(s, c, next) { const k = Object.keys(FAUX).find(x => s === x || (x.includes('/') && !x.startsWith('.') && s.endsWith(x))); if (k && !s.startsWith('data:')) return { url: `faux:${k}`, shortCircuit: true, format: FAUX[k].includes('module.exports') ? 'commonjs' : 'module' };
    return next(s.startsWith('./') && !/\.\w+$/.test(s) ? `${s}.ts` : s, c); },
  load(u, c, next) { if (!u.startsWith('faux:')) return next(u, c); const x = FAUX[u.slice(5)]; return { format: x.includes('module.exports') ? 'commonjs' : 'module', source: x, shortCircuit: true }; },
});
const T0 = Date.now() - 600000;
type Ex = LiveVm['ex'][number];
const live = (n: number): LiveVm => ({ id: 'w-1', name: 'Push A', start: T0, durBase: T0, paused: null, ex: [{ id: 'bench', name: 'Développé couché', mt: 'wr', rr: [6, 10], rest: 120, bw: 80, done: false, planN: 4, eq: 'machinex', sug: { w: 60 }, prev: null, pend: Array.from({ length: 4 - n }, () => ({ k: 'n' as const, r: 8 })), sets: Array.from({ length: n }, (_, k) => ({ w: 60, r: 8, t: T0 + k + 1 })) } as Ex] });
const vm = (n: number) => ({ inc: 2.5, uW: 'kg', live: live(n) }), calme = () => new Promise(r => setTimeout(r, 30)), derniere = () => f.acts.filter(a => a.vivante).at(-1)?.c.v;
const toucher = (k: number, id: string) => { f.file.push({ id, cible: derniere()!.b[k].c!, at: Date.now() }); f.appui!(); };
const { demarrerCarte } = await import('./carte-run.ios.ts');

test('séance commencée : une carte ; série notée : enregistrée, puis effacée du téléphone, puis envoyée', async () => {
  demarrerCarte(); demarrerCarte(); await calme(); assert.equal(f.acts.length, 0); f.suivi!.pret(); f.suivi!.vm(vm(0)); await calme();
  assert.equal(f.acts.length, 1); assert.equal(derniere()!.sous, 'série 1 / 4');
  f.journal = []; toucher(1, 'a1'); await calme();
  assert.deepEqual(f.journal.slice(0, 4), ['garde', 'efface', 'repos', 'dessine']); assert.equal(f.file.length, 0); assert.equal(derniere()!.m, 'repos'); assert.equal(f.ordres.flat().filter(o => o.k === 'log').length, 1); assert.equal(f.rest!.total, 120);
});
test('un message du moteur parti AVANT la série ne fait pas reculer la carte ; le suivant fait foi', async () => {
  f.suivi!.vm(vm(1)); await calme(); assert.match(derniere()!.sous, /série 1 faite/);
  f.rest = null; f.restF.forEach(g => g()); await calme(); assert.equal(derniere()!.sous, 'série 2 / 4');
});
test('moteur muet (app en arrière-plan) : la carte avance, la file reste et repart au retour dans l’app', async () => {
  f.moteur = 'muet'; f.ordres = []; toucher(1, 'a2'); await calme(); assert.equal(derniere()!.m, 'repos'); assert.equal(JSON.parse(f.mem.get('muscu_carte')!).ordres.length, 1);
  f.moteur = 'ok'; f.app.forEach(g => g('active')); await calme(); assert.equal(JSON.parse(f.mem.get('muscu_carte')!).ordres.length, 0); assert.equal(new Set(f.ordres.flat().map(o => o.g)).size, 1);
});
test('mémoire pleine : rien n’est effacé du téléphone, la série part à l’essai suivant et ne compte qu’une fois', async () => {
  f.suivi!.vm(vm(2)); f.rest = null; f.restF.forEach(g => g()); await calme(); f.ordres = []; f.casse = true; toucher(1, 'a3'); await calme(); assert.equal(f.file.length, 1); assert.equal(f.rest!.total, 120); assert.equal(derniere()!.m, 'repos'); // le repos part quand même
  f.casse = false; f.app.forEach(g => g('active')); await calme(); assert.equal(f.file.length, 0); assert.deepEqual([...new Set(f.ordres.flat().filter(o => o.k === 'log').map(o => o.g))], ['a3']);
});
test('séance d’un jour passé, notée après coup : pas de carte', async () => {
  f.rest = null; f.suivi!.vm({ ...vm(0), live: { ...live(0), id: 'w-7', past: true } }); await calme(); assert.equal(f.acts.filter(a => a.vivante).length, 0); f.suivi!.vm(vm(3)); await calme();
});
test('deux séries de suite, moteur lent : l’app ne se rendort pas avant la fin du 2e envoi', async () => {
  const normal = f.attend; f.rest = null; f.suivi!.vm({ ...vm(0), live: { ...live(0), id: 'w-6' } }); await calme(); f.fini = 0; f.attend = 300; toucher(1, 'l1'); await calme();
  f.rest = null; f.restF.forEach(g => g()); await calme(); f.attend = 2500; toucher(1, 'l2'); await new Promise(r => setTimeout(r, 2200)); assert.equal(f.fini, 0);
  await new Promise(r => setTimeout(r, 2600)); assert.ok(f.fini > 0); f.attend = normal; f.rest = null; f.suivi!.vm(vm(3)); await calme();
});
test('mémoire pleine, séance terminée dans l’app : la carte part quand même', async () => {
  f.suivi!.vm({ ...vm(0), live: { ...live(0), id: 'w-5' } }); await calme(); assert.equal(f.acts.filter(a => a.vivante).length, 1);
  f.casse = true; f.suivi!.vm(null); await calme(); assert.equal(f.acts.filter(a => a.vivante).length, 0); f.casse = false; f.suivi!.vm(vm(3)); await calme();
});
test('carte enlevée à la main : elle ne revient pas pour cette séance ; séance finie : plus de carte', async () => {
  f.acts.forEach(a => { a.vivante = false; }); f.suivi!.vm(vm(3)); await calme(); assert.equal(f.acts.filter(a => a.vivante).length, 0);
  f.suivi!.vm({ ...vm(0), live: { ...live(0), id: 'w-2' } }); await calme(); assert.equal(f.acts.filter(a => a.vivante).length, 1); f.suivi!.vm(null); await calme(); assert.equal(f.acts.filter(a => a.vivante).length, 0);
});
test('« Terminer », puis « Annuler » dans le bilan : la carte revient avec la séance', async () => {
  const L = { ...vm(1), live: { ...live(1), id: 'w-9' } }; f.suivi!.vm(L); await calme(); assert.equal(f.acts.filter(a => a.vivante).length, 1);
  f.suivi!.vm(null); await calme(); assert.equal(f.acts.filter(a => a.vivante).length, 0); f.suivi!.vm(L); await calme(); assert.equal(f.acts.filter(a => a.vivante).length, 1); f.suivi!.vm(null); await calme();
});
test('changer de langue redessine la carte, sans attendre la série suivante', async () => {
  f.suivi!.vm({ ...vm(0), live: { ...live(0), id: 'w-8' } }); await calme(); assert.equal(derniere()!.sous, 'série 1 / 4'); f.tr = s => `¤${s}`; f.langue!(); await calme(); assert.match(derniere()!.sous, /¤/);
  f.tr = undefined; f.langue!(); await calme(); assert.equal(derniere()!.sous, 'série 1 / 4'); f.suivi!.vm(null); await calme();
});
test('app en arrière-plan : aucune nouvelle carte (iOS l’interdit), elle naît au retour', async () => {
  f.etatApp = 'background'; f.suivi!.vm({ ...vm(0), live: { ...live(0), id: 'w-3' } }); await calme(); assert.equal(f.acts.filter(a => a.vivante).length, 0); f.etatApp = 'active'; f.app.forEach(g => g('active')); await calme(); assert.equal(f.acts.filter(a => a.vivante).length, 1);
});
