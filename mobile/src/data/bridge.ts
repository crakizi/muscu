// Pont entre les écrans natifs et l'app web (qui tourne en arrière-plan dans la vue web).
// Pendant la migration, l'app web reste le « moteur » : mêmes données, mêmes calculs (suggestions, records,
// historique), même synchro Supabase. Les écrans natifs lisent un résumé (« vm ») et envoient des actions.
// Avantage : une seule connexion, une seule synchro, aucune donnée dupliquée.
import { router } from 'expo-router';
import { useSyncExternalStore } from 'react';
import type { WebView } from 'react-native-webview';

export type SetRow = { w: number; r: number; rir: number | null; wu: boolean; t: number };
export type LiveEx = {
  id: string; name: string; focus: string[]; done: boolean; sets: SetRow[];
  last: { date: number; sets: SetRow[] } | null; sug: { text: string; w: number | null; up?: boolean };
  rr: [number, number]; draft: { w: number | string; r: number | string }; rest: number; best: number;
};
export type SeanceVM = { programs: { name: string; n: number }[]; inc: number; live: null | { id: string; name: string; start: number; ex: LiveEx[] } };

let web: WebView | null = null;
let vm: SeanceVM | null = null;
let ready = false;
let reqN = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(f => f());

export function setWeb(w: WebView | null) { web = w; }
export function webLoading() { ready = false; snap = { vm, ready }; } // la page web se recharge (mise à jour) : attendre « ready »

// Code ajouté dans la page web (après chargement) : expose __mb.vm() / __mb.act() et
// envoie les clics sur « Séance » vers l'écran natif.
export const INJECT = `(function(){
  var send = function(o){ try { window.ReactNativeWebView.postMessage(JSON.stringify(o)); } catch(e){} };
  if (window.__mb) { send({ type: 'ready' }); return true; }
  try {
  window.__mb = {
    vm: function(){
      var lw = liveWorkout(), P = program(), pr = profile();
      var out = { programs: Object.keys(P).map(function(n){ return { name: n, n: (P[n].ex || []).length }; }), inc: pr.increment || 2.5, live: null };
      if (lw) out.live = { id: lw._id, name: lw.name, start: lw.start, ex: lw.ex.map(function(e, i){
        var x = getEx(e.id), h = exerciseHistory(e.id, lw._id), last = h[0], dr = exDraft(lw, e, i);
        var best = h.reduce(function(b, z){ return z.sets.reduce(function(bb, s){ return Math.max(bb, e1rm(s)); }, b); }, 0);
        return { id: e.id, name: x.name, focus: (x.focus || []).map(function(m){ return (MUSCLES[m] || [m])[0]; }), done: !!e.done, sets: e.sets || [],
          last: last ? { date: last.date, sets: last.sets.filter(function(z){ return !z.wu; }) } : null,
          sug: suggestion(e.id, lw._id), rr: repRange(e.id), draft: { w: dr.w, r: dr.r }, rest: restDefault(e.id), best: best };
      }) };
      return out;
    },
    send: function(id){ try { send({ type: 'vm', id: id, vm: this.vm() }); } catch(e) { send({ type: 'vm', id: id, error: String(e) }); } },
    act: function(k, a){
      var lw = liveWorkout();
      if (k === 'start') ACT.startW({ dataset: { v: a.name } });
      else if (k === 'log') { updW(function(w){ w.ex[a.i].sets.push({ w: a.w, r: a.r, rir: a.wu ? null : (a.rir == null ? null : a.rir), wu: !!a.wu, t: Date.now() }); });
        if (typeof S !== 'undefined' && S.draft) { var d = S.draft[a.i] || (S.draft[a.i] = {}); d.w = a.w; d.r = a.r; } }
      else if (k === 'del') updW(function(w){ w.ex[a.i].sets.splice(a.j, 1); });
      else if (k === 'done') updW(function(w){ w.ex[a.i].done = true; });
      else if (k === 'reopen') updW(function(w){ w.ex[a.i].done = false; });
      else if (k === 'finish') ACT.finishW();
      else if (k === 'cancel') { if (lw) Store.del(lw._id); }
      else if (k === 'rest') restSave(a.exId, a.sec);
    }
  };
  Store.on(function(){ send({ type: 'changed' }); });
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest && e.target.closest('[data-act=tab][data-v=workout]');
    if (!b) return; e.preventDefault(); e.stopPropagation(); send({ type: 'open', screen: 'seance' });
  }, true);
  send({ type: 'ready' });
  } catch (err) { send({ type: 'ready', error: 'pont : ' + String(err) }); }
  return true;
})(); true;`;

function pull() {
  if (!web || !ready) return;
  const id = ++reqN;
  web.injectJavaScript(`window.__mb && window.__mb.send(${id}); true;`);
}

// Messages venant de la page web
export function onWebMessage(m: { type: string; vm?: SeanceVM; error?: string; screen?: string }) {
  if (__DEV__ && m.type !== 'vm' && m.type !== 'changed') console.log('[pont]', m.type, m.error || m.screen || '');
  if (m.type === 'ready') { ready = true; snap = { vm, ready }; emit(); pull(); }
  else if (m.type === 'changed') { if (listeners.size) pull(); }
  else if (m.type === 'vm' && m.vm) { vm = m.vm; snap = { vm, ready }; emit(); }
  else if (m.type === 'open' && m.screen === 'seance') router.push('/seance');
}

export function act(k: 'start' | 'log' | 'del' | 'done' | 'reopen' | 'finish' | 'cancel' | 'rest', a: Record<string, unknown> = {}) {
  web?.injectJavaScript(`try { window.__mb && window.__mb.act(${JSON.stringify(k)}, ${JSON.stringify(a)}); } catch (e) { window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'act-error', error: ${JSON.stringify(k)} + ' : ' + String(e) })); } true;`);
}

// Abonnement « magasin externe » standard de React : un nouvel objet « snap » à chaque changement,
// sinon le React Compiler (activé dans ce projet) garderait d'anciennes valeurs en mémoire.
let snap: { vm: SeanceVM | null; ready: boolean } = { vm: null, ready: false };
function subscribe(f: () => void) { listeners.add(f); pull(); return () => { listeners.delete(f); }; }
const getSnap = () => snap;
export function useSeance() {
  return useSyncExternalStore(subscribe, getSnap, getSnap);
}
