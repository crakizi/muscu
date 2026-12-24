// Séance avec minuteur sur l'iPhone (24/12) : ce qu'il lit et écrit dans les données de l'app web, injecté par le pont (bridge.ts).
// Tout passe par l'app web (dev/src/minuteur.js) : une seule façon de lire une séance et de la noter. App web publiée plus ancienne :
// aucune séance avec minuteur, rien ne s'affiche. Testé : minuteur-inject.test.ts.
import type { Act, Cfg, Sport } from './minuteur.ts';

export type MnTm = { sport: Sport; work: number; rest: number; laps: number; prep: number };
export type Ses = { name: string; ids: string[]; prog: string; lieu?: string }; // la séance du programme : exercices dans l'ordre
export type MnSes = { cfg: Cfg; ses: Ses };
export type MnNoted = { cardio: boolean };
export type MnGet = { voice: boolean | null; kg: number | null; awake: boolean };
export type MnBridge = { get: () => MnGet; voice: (v: boolean) => boolean; ses: (name: string) => MnSes | null; save: (name: string, tm: MnTm) => boolean; note: (a: Act, ses: Ses) => MnNoted; drop: (at: number) => boolean };

export const mnInject = `window.__mn = {
  get: function () { var v = (Store.get('minuteur', null) || {}).voice; return { voice: typeof v === 'boolean' ? v : null, kg: typeof latestWeight === 'function' ? latestWeight() || null : null, awake: profile().keepAwake !== false }; },
  voice: function (v) { Store.set('minuteur', Object.assign(clone(Store.get('minuteur', null) || {}), { voice: !!v })); return true; },
  ses: function (n) { return typeof mnSesOf === 'function' ? mnSesOf(n) : null; },
  save: function (n, tm) { return typeof mnSetTm === 'function' ? mnSetTm(n, tm) : false; },
  note: function (a, ses) { if (typeof mnNote !== 'function') throw new Error('app web pas à jour'); return mnNote(a, ses); },
  drop: function (at) { if (typeof mnUnnote !== 'function') throw new Error('app web pas à jour'); return mnUnnote(at); } };`;
