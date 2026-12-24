// Minuteur effort / repos de l'iPhone (24/12) : ce qu'il lit et écrit dans les données de l'app web, injecté par le pont (bridge.ts).
// Mêmes données que dev/src/minuteur.js : clé « minuteur » (réglages), activité du jour (d-<jour>.acts). Ne dépend pas du minuteur du web :
// marche aussi avec une app web publiée plus ancienne. Testé : minuteur-inject.test.ts.
import type { Act, Cfg } from './minuteur.ts';

export type MnDoc = { last?: string; cfg?: Record<string, Partial<Cfg>>; voice?: boolean };
export type MnPut = { sport?: string; cfg?: Omit<Cfg, 'sport'>; voice?: boolean };
export type MnNoted = { cardio: boolean; inW: boolean };
export type MnBridge = { get: () => { doc: MnDoc; kg: number | null; awake: boolean }; put: (p: MnPut) => boolean; note: (a: Act) => MnNoted; drop: (at: number) => boolean; sug: (q: string, have: string[]) => string[] };

export const mnInject = `window.__mn = {
  get: function () { return { doc: Store.get('minuteur', null) || {}, kg: typeof latestWeight === 'function' ? latestWeight() || null : null, awake: profile().keepAwake !== false }; },
  put: function (p) { var D = clone(Store.get('minuteur', null) || {}); if (p.sport && p.cfg) { D.last = p.sport; D.cfg = D.cfg || {}; D.cfg[p.sport] = p.cfg; } if (typeof p.voice === 'boolean') D.voice = p.voice; Store.set('minuteur', D); return true; },
  note: function (a) {
    var k = dateKey(new Date(a.at)), d = clone(day(k)), live = !!liveWorkout(), old, cardio = false; d.entries = d.entries || []; d.acts = d.acts || [];
    old = d.acts.filter(function (x) { return x.src === 'minuteur' && x.at === a.at; })[0];
    if (!old) { old = live ? Object.assign({}, a, { kcal: 0, inW: 1 }) : a; d.acts.push(old); saveDay(k, d); }
    try { cardio = dayTypeAuto(k).type === 'cardio'; } catch (e) {}
    return { cardio: cardio, inW: !!old.inW };
  },
  drop: function (at) { var k = dateKey(new Date(at)), d = clone(day(k)), n = (d.acts || []).length; d.entries = d.entries || []; d.acts = (d.acts || []).filter(function (x) { return !(x.src === 'minuteur' && x.at === at); }); if (d.acts.length !== n) saveDay(k, d); return true; },
  sug: function (q, have) {
    q = String(q || '').trim(); if (q.length < 2 || typeof exSearch !== 'function' || typeof exAddData !== 'function') return [];
    try { var D = exAddData(), low = have.map(function (x) { return x.toLowerCase(); }); return exSearch(D.items, { q: q, tab: 'all' }, D.stats).map(function (x) { return x.name; }).filter(function (n) { return n.length <= 40 && low.indexOf(n.toLowerCase()) < 0; }).slice(0, 4); } catch (e) { return []; }
  } };`;
