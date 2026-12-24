// Séance avec minuteur (HIIT, circuit, abdos…) sur l'iPhone (24/12) : l'horloge et tout ce qui l'entoure. Les règles sont dans minuteur.ts (testées, mêmes cas que le web).
// - Il tourne pour toute l'app (écran plein ou barre réduite) ; le temps vient de l'heure de fin de l'étape, jamais d'un compteur.
// - iPhone verrouillé ou autre appli : une notification programmée d'avance à chaque changement d'étape (interrupteur « Fin du repos ») ;
//   app ouverte, elles sont muettes (rest.ts) : c'est l'app qui sonne, vibre et parle (feel.ts).
// - App fermée par iOS : repris au relancement ; fini entre-temps : noté quand même.
// - Fin : séance de l'historique écrite par le pont, gardée ici tant que l'app web n'a pas répondu (rien ne se perd).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Alert, AppState } from 'react-native';

import { call } from './bridge';
import { Chrono, ChronoBar } from './chrono';
import { Feel, Haptics } from './feel';
import { type Act, actOf, advance, beepAt, clean, finish, fitPlan, MIN_WORK, pause, planOf, resume, type Run, sayOf, skip, start, stepsOf, title, view, type View, voiceOn } from './minuteur';
import type { MnGet, MnNoted, MnSes, Ses } from './minuteur-inject';
import { Notifs } from './notifs';
import { Rest } from './rest';
import { restNotif } from './sons';

const KEY = 'muscu_minuteur', KEY_OPS = 'muscu_minuteur_ops', KEY_VOICE = 'muscu_minuteur_voix', PRE = 'muscu-mn-';
type Op = { t: 'note'; a: Act; ses: Ses } | { t: 'drop'; at: number } | { t: 'voice'; v: boolean };
type St = { run: Run | null; ses: Ses | null; act: Act | null; noted: MnNoted | null; back: Run | null; shown: boolean; voice: boolean | null; awake: boolean; at: number };
let st: St = { run: null, ses: null, act: null, noted: null, back: null, shown: false, voice: null, awake: true, at: 0 };
let kg: number | null = null, seen: Run | null = null, beep = '', ops: Op[] = [];
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const get = () => st;
const save = () => { AsyncStorage.setItem(KEY, JSON.stringify(on() ? { run: st.run, ses: st.ses, kg } : null)).catch(() => {}); };
// nouvel objet à chaque changement (React Compiler), `at` = l'heure du changement
const set = (o: Partial<St>) => { st = { ...st, ...o, at: Date.now() }; loop(); listeners.forEach(f => f()); };
const on = () => !!st.run && st.run.over == null;

// ---- écrire dans l'app web, dans l'ordre, une demande à la fois ; ce qui rate est gardé et repris (sync) ----
let busy = false;
const saveOps = () => { AsyncStorage.setItem(KEY_OPS, JSON.stringify(ops)).catch(() => {}); };
async function flush() {
  if (busy) return; busy = true;
  try {
    while (ops.length) { const o = ops[0];
      const r = o.t === 'note' ? await call<MnNoted>('mnNote', o.a, o.ses) : o.t === 'drop' ? await call('mnDrop', o.at) : await call('mnVoice', o.v);
      ops = ops.filter(x => x !== o); saveOps();
      if (o.t === 'note' && st.act?.at === o.a.at) set({ noted: r as MnNoted }); }
  } catch {} // app web pas prête : au prochain sync
  busy = false;
}
const push = (o: Op) => { ops = [...ops, o]; saveOps(); void flush(); };

// ---- notifications (iPhone verrouillé) : toutes reprogrammées à chaque changement voulu, aucune en pause ----
let chain: Promise<void> = Promise.resolve(), gen = 0, asked = false;
async function dismiss() { try { for (const n of await Notifications.getPresentedNotificationsAsync()) if (n.request.identifier.startsWith(PRE)) await Notifications.dismissNotificationAsync(n.request.identifier); } catch {} }
async function doNotifs(g: number) {
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync(), mine = all.filter(n => n.identifier.startsWith(PRE));
    for (const n of mine) await Notifications.cancelScheduledNotificationAsync(n.identifier);
    await dismiss(); if (g !== gen) return;
    if (!on()) { if (mine.length) Notifs.redo(); return; }
    if (!restNotif(Notifs.data())) return;
    if (!asked) { asked = true; const p = await Notifications.getPermissionsAsync(); if (!p.granted && p.canAskAgain) await Notifications.requestPermissionsAsync(); }
    if (g !== gen || !st.run) return;
    const now = Date.now(), snd = Feel.get().alert === 'son' && !Feel.get().off, plan = fitPlan(planOf(st.run).filter(p => p.at > now + 500), 63 - (all.length - mine.length)); // 1 place pour le repos
    for (let i = 0; i < plan.length; i++) { if (g !== gen) return;
      await Notifications.scheduleNotificationAsync({ identifier: PRE + i, content: { title: plan[i].title, body: plan[i].body, sound: snd, data: { kind: 'minuteur' } }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(plan[i].at) } }); }
  } catch {} // autorisation refusée : le son, la voix et la vibration dans l'app suffisent
}
const syncNotifs = () => { const g = ++gen; chain = chain.then(() => doNotifs(g)); };

// ---- sons et voix ----
const voix = (s: St = st) => { const c = Feel.get(); return voiceOn(c.off, c.alert, c.voice, s.run?.cfg.ex.length ?? 0, s.voice); };
const cue = (r: Run, i: number) => { if (AppState.currentState === 'background') return; Feel.timer(stepsOf(r.cfg)[i]?.k ?? 'end', voix() ? sayOf(r.cfg, i) : null); };

// ---- horloge ----
let iv: ReturnType<typeof setInterval> | null = null;
function loop() { if (on() && st.run!.held == null) { if (!iv) iv = setInterval(tick, 200); } else if (iv) { clearInterval(iv); iv = null; } }
function tick() {
  if (!on()) return; const now = Date.now(), a = advance(st.run!, now), r = a.run;
  if (r.over != null) { over(r, now - r.over < 1500); return; }
  if (a.passed.length) { beep = ''; set({ run: r }); save(); if (now - (r.end - stepsOf(r.cfg)[r.i].sec * 1000) < 1500) cue(r, r.i); }
  const v = view(r, now), key = `${v.i}:${v.left}`;
  if (!v.paused && key !== beep && beepAt(v.k, v.left, Feel.get().count) && AppState.currentState !== 'background') { beep = key; Feel.timerBeep(); }
}
// fini ou arrêté : noté tout seul, « Ne pas garder » l'enlève ; barre réduite : elle part toute seule
function over(r: Run, sound: boolean) {
  const act = actOf(r, kg); if (act && st.ses) push({ t: 'note', a: act, ses: st.ses });
  set({ run: r, act, noted: null, back: null }); save(); syncNotifs(); if (sound) cue(r, stepsOf(r.cfg).length); else Feel.hush();
  if (!st.shown) { if (!act) Mn.leave(); else setTimeout(() => { if (st.run === r && !st.shown) Mn.leave(); }, 12000); }
}
const change = (r: Run, quiet: boolean) => { beep = ''; if (quiet) Feel.hush(); if (r.over != null) { over(r, true); return; } set({ run: r, back: null }); save(); syncNotifs(); };

export const Mn = {
  on,
  start({ cfg, ses }: MnSes) {
    Rest.stop(); if (Chrono.snap().run) { const p = ChronoBar.get().acts?.pause; if (p) p(); else Chrono.pause(); } // un seul chrono ; le temps d'une série reste dans sa ligne
    beep = ''; const run = start(cfg, Date.now()); set({ run, ses, act: null, noted: null, back: null }); save(); syncNotifs(); cue(run, 0);
  },
  pause() { if (on()) change(pause(st.run!, Date.now()), true); },
  resume() { if (on()) change(resume(st.run!, Date.now()), false); },
  skip() { if (!on()) return; const i = st.run!.i; change(skip(st.run!, Date.now()), true); if (on() && st.run!.i !== i) cue(st.run!, st.run!.i); },
  end() { if (on()) over(finish(st.run!, Date.now()), false); },
  back() { const b = st.back; if (b) change(resume(b, Date.now()), true); },
  drop() { if (st.act) push({ t: 'drop', at: st.act.at }); set({ act: null }); },
  // haut-parleur de l'écran : coupe ou remet la voix (choix gardé)
  voice() { const v = !voix(); if (!v) Feel.hush(); set({ voice: v }); AsyncStorage.setItem(KEY_VOICE, String(v)).catch(() => {}); push({ t: 'voice', v }); },
  // écran plein ouvert ou réduit ; quitté après la fin : on oublie
  shown(v: boolean) { if (!v && st.run && !on()) { set({ shown: false }); Mn.leave(); } else if (st.shown !== v) set({ shown: v }); },
  see(open: () => void) { if (st.run && !st.shown) open(); }, // notification touchée : l'écran plein, s'il n'est pas déjà ouvert
  leave() { if (on()) return; set({ run: null, ses: null, act: null, noted: null, back: null }); save(); },
  // autre chrono demandé (repos, série en durée) pendant que celui-ci tourne : on demande
  ask(then: () => void) {
    if (!on()) { then(); return; } const r = finish(st.run!, Date.now());
    Alert.alert('Arrêter la séance ?', `« ${title(r.cfg)} » est en cours. Un seul chrono à la fois. ${r.work >= MIN_WORK * 1000 ? 'Ce qui est fait sera noté.' : 'Moins d’une minute d’effort : rien ne sera noté.'}`,
      [{ text: 'La garder', style: 'cancel' }, { text: 'Arrêter', onPress: () => { if (on()) { over(finish(st.run!, Date.now()), false); Mn.leave(); } then(); } }]);
  },
  // app web prête ou données changées : voix (réglée sur un autre appareil), poids, et ce qui attendait d'être noté
  async sync() {
    await flush();
    try { const o = await call<MnGet>('mnGet'); if (o.kg) kg = o.kg; const voice = ops.length ? st.voice : o.voice;
      if (voice !== st.voice || o.awake !== st.awake) set({ voice, awake: o.awake }); } catch {}
  },
};
Rest.blocked = on;

// quitter l'app : on garde où on en était ; au retour, si une étape est passée : « Revenir au tour N » pendant 10 s
AppState.addEventListener('change', s => {
  if (s === 'background') { seen = on() && st.run!.held == null ? pause(st.run!, Date.now()) : null; return; }
  if (s !== 'active' || !st.run) return;
  const b = seen; seen = null; tick(); void dismiss(); if (!on()) return;
  const show = b && b.over == null && st.run.i > b.i ? b : st.back; set({ back: show }); // `set` relance aussi l'animation du fond
  if (show && show === b) setTimeout(() => { if (st.back === b) set({ back: null }); }, 10000);
});

// au lancement : voix, séances pas encore notées, minuteur repris au bon endroit (en barre réduite)
(async () => {
  try {
    const [a, b, c] = await Promise.all([KEY, KEY_OPS, KEY_VOICE].map(k => AsyncStorage.getItem(k)));
    if (c && st.voice == null) set({ voice: c === 'true' });
    const old = JSON.parse(b || '[]') as Op[]; if (Array.isArray(old) && old.length) { ops = [...old, ...ops]; void flush(); }
    const o = JSON.parse(a || 'null') as { run?: Run; ses?: Ses; kg?: number | null } | null, r = o?.run;
    if (r?.cfg && o?.ses && r.over == null && !st.run) { const run = { ...r, cfg: clean(r.cfg) }; if (stepsOf(run.cfg)[run.i]) { kg = kg ?? o!.kg ?? null; set({ run, ses: o.ses }); tick(); } }
  } catch {}
})();

export const useMn = () => useSyncExternalStore(subscribe, get, get);
export const useMnVoice = () => voix(useMn());
// ce qui s'affiche maintenant, relu 5 fois par seconde ; ne redessine que si la seconde ou l'étape change
export function useMnView(): View | null {
  const s = useMn(), r = s.run, run = r && r.over == null ? r : null, [now, setNow] = useState(() => Date.now()), going = !!run && run.held == null;
  useEffect(() => {
    if (!going || !run) return; let k = '';
    const iv2 = setInterval(() => { const t = Math.min(Date.now(), run.end - 1), v = view(run, t), nk = `${v.i}:${v.left}`; if (nk !== k) { k = nk; setNow(t); } }, 100);
    return () => clearInterval(iv2);
  }, [going, run]);
  // `at` : pas de vieille heure au premier dessin ; `end - 1` : jamais « 0 » avant l'étape suivante
  return run ? view(run, run.held == null ? Math.min(Math.max(now, s.at), run.end - 1) : s.at) : null;
}
export const mnTap = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); };
