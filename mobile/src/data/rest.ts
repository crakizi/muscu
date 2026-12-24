// Minuteur de repos natif (amélioré le 29/11 avec Vuthy) :
// - il tourne pour toute l'app : la fin (vibration + petit son) arrive même si on est dans Nutrition, Accueil… ;
// - app fermée / iPhone verrouillé : notification « Repos jusqu'à 21:16 » au début, remplacée par « Repos terminé » + son à la fin ;
// - la cloche de la pilule coupe le son et les notifications (vibration seulement), choix gardé sur l'appareil ;
// - repris au relancement si iOS a fermé l'app pendant le repos.
// Durée de base par exercice : réglée dans la fiche (moteur web, program.rest). −15 s / +15 s ne valent que pour ce repos.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Alert, AppState } from 'react-native';

import { Feel } from './feel';
import { Notifs } from './notifs';
import { expliquer, isLateEnd, restoreRest, startTitle } from './rest-logic';
import { countBeat, restNotif } from './sons';

const KEY = 'muscu_rest_live', KEY_ALERT = 'muscu_rest_alert', KEY_NON = 'muscu_rest_notif_non', NID = 'muscu-rest';
// say : la phrase de la voix à la fin (« Repos fini. Développé couché, série 3… ») ; cd : dernier chiffre du décompte joué
// id : l'heure du début, pour que la carte de l'écran verrouillé reconnaisse CE repos (24/12)
const R = { id: 0, end: 0, total: 0, exId: '', label: '', alert: true, ended: false, say: '', cd: null as number | null };
const listeners = new Set<() => void>();
// instantané remplacé à chaque changement (compatible React Compiler, voir bridge.ts) ; at = l'heure du changement
let snap = { end: 0, total: 0, alert: true, at: 0 };
const emit = () => { snap = { end: R.end, total: R.total, alert: R.alert, at: Date.now() }; listeners.forEach(f => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const getSnap = () => snap;
const save = () => { AsyncStorage.setItem(KEY, JSON.stringify(R.end ? { id: R.id, end: R.end, total: R.total, exId: R.exId, label: R.label } : null)).catch(() => {}); };

// app ouverte : pas de bannière. La notif « jusqu'à » va quand même dans le centre de notifications (on la retrouve
// en quittant l'app) ; la fin, c'est l'app qui la joue (son + vibration).
Notifications.setNotificationHandler({
  handleNotification: async n => ({ shouldShowBanner: false, shouldShowList: n.request.content.data?.kind === 'start', shouldPlaySound: false, shouldSetBadge: false }),
});

// ---- notifications (une seule à la fois, même identifiant : « Repos terminé » prend la place de « jusqu'à … ») ----
// La question expliquée, une seule fois par ouverture de l'app : premier repos, ou avant une séance avec minuteur (24/12 : celle de
// l'iPhone tombait en plein effort, sur le décompte). Rend la main après la réponse ; vrai = accordé à l'instant
let question: Promise<boolean> | null = null;
export const demanderNotifs = (titre: string) => {
  if (!restNotif(Notifs.data())) return Promise.resolve(false);
  return question ??= poser(titre).catch(() => false);
};
async function poser(titre: string) {
  const p = await Notifications.getPermissionsAsync(); if (!expliquer(p, (await AsyncStorage.getItem(KEY_NON)) === '1')) return false;
  const oui = await new Promise<boolean>(ok => Alert.alert(titre, 'Même avec l’écran verrouillé ou dans une autre app. L’iPhone va te demander ton accord. Tu peux changer d’avis dans Profil › Notifications.', [
    { text: 'Non merci', style: 'cancel', onPress: () => { AsyncStorage.setItem(KEY_NON, '1').catch(() => {}); ok(false); } },
    { text: 'Oui, me prévenir', onPress: () => ok(true) }]));
  return oui && (await Notifications.requestPermissionsAsync()).granted;
}
async function clearNotifs() {
  try { await Notifications.cancelScheduledNotificationAsync(NID); } catch {}
  try { await Notifications.dismissNotificationAsync(NID); } catch {}
}
async function doSync() {
  await clearNotifs();
  // Profil › Notifications (19/12) : la notification suit son interrupteur et « Couper toutes les notifications » ; la cloche
  // (son / vibration seule) ne décide plus que du son
  if (!R.end || !restNotif(Notifs.data()) || R.ended || R.end <= Date.now() + 1000) return;
  const snd = R.alert && !Feel.get().off;
  try {
    // en dehors de la file : la question peut rester à l'écran, le repos suivant n'attend pas la réponse
    if (!question) void demanderNotifs('Te prévenir à la fin du repos ?').then(v => { if (v) syncNotifs(); });
    await Notifications.scheduleNotificationAsync({ identifier: NID, content: { title: startTitle(R.end), body: R.label || 'Série suivante ensuite', sound: false, data: { kind: 'start' } }, trigger: null });
    await new Promise(r => setTimeout(r, 400)); // la notif du début est livrée avant de programmer la fin (même identifiant)
    if (!R.end || R.ended) return;
    await Notifications.scheduleNotificationAsync({
      identifier: NID, content: { title: 'Repos terminé', body: 'C’est reparti pour la série suivante 💪', sound: snd, data: { kind: 'end' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(1, Math.round((R.end - Date.now()) / 1000)) },
    });
  } catch {} // autorisation refusée : la pilule, la vibration et le son dans l'app suffisent
}
let chain: Promise<void> = Promise.resolve();
const syncNotifs = () => { chain = chain.then(doSync, doSync); };

// ---- sons, vibrations et voix : feel.ts (Profil › Sons et vibrations, 19/12) ----
// objectif du chrono atteint (chrono-run.ts) : même vibration et même son que la fin du repos (vibration seule : pas de son)
export function ring() { Feel.ring(R.alert); }

// ---- horloge commune à toute l'app ----
let iv: ReturnType<typeof setInterval> | null = null;
function tick() {
  if (!R.end || R.ended) return;
  const t = Date.now();
  if (t < R.end) { // décompte 5-4-3-2-1 (éteint au départ) : un bip par seconde, chiffres en grand dans la barre (rest-pill.tsx)
    const n = countBeat(Math.ceil((R.end - t) / 1000), R.cd, Feel.get()); if (n != null) { R.cd = n; Feel.countBeat(n, R.alert); }
    return;
  }
  R.ended = true;
  if (isLateEnd(t, R.end)) { Rest.stop(); return; } // fini pendant que l'app était fermée : la notification a déjà sonné
  Feel.restEnd(R.alert, R.say);
  clearNotifs(); // app ouverte : pas besoin de la notification
  emit();
  setTimeout(() => { if (R.end && R.ended) Rest.stop(); }, 4500); // « C'est reparti ! » quelques secondes, puis la pilule se ferme
}
const run = () => { if (!iv) iv = setInterval(tick, 250); };
const halt = () => { if (iv) { clearInterval(iv); iv = null; } };
AppState.addEventListener('change', s => { if (s === 'active') tick(); });

export const Rest = {
  blocked: null as null | (() => boolean), // minuteur effort / repos en marche : un seul chrono, le repos ne démarre pas (minuteur-run.ts)
  start(exId: string, sec: number, label = '', say = '') {
    if (Rest.blocked?.()) return;
    const id = Date.now(); Object.assign(R, { id, exId, label, say, total: sec, end: id + sec * 1000, ended: false, cd: null });
    emit(); save(); run(); syncNotifs();
  },
  add(d: number) {
    if (!R.end || R.ended) return;
    R.end += d * 1000; R.total = Math.max(15, R.total + d); R.cd = null; // seulement ce repos : la durée de base de l'exercice ne change pas
    emit(); save(); syncNotifs(); tick();
  },
  // carte de l'écran verrouillé (carte-run.ios.ts) : le repos tel qu'elle le montre (lancé à l'heure de l'appui, ou ± 15 s)
  poser(r: { id: number; end: number; total: number }, exId: string, label: string, say: string) {
    Object.assign(R, { exId, label, say, id: r.id, end: r.end, total: r.total, ended: false, cd: null }); emit(); save(); run(); syncNotifs();
  },
  now() { return R.end && !R.ended ? { id: R.id, end: R.end, total: R.total } : null; },
  subscribe,
  stop() { R.end = 0; R.ended = false; halt(); emit(); save(); chain = chain.then(clearNotifs, clearNotifs); },
  // cloche de la pilule : son + notifications (allumée) ou vibration seulement (barrée)
  toggleAlert() {
    R.alert = !R.alert; AsyncStorage.setItem(KEY_ALERT, R.alert ? '1' : '0').catch(() => {});
    emit(); syncNotifs(); Rest.onAlertChange?.(R.alert);
  },
  // Profil › Réglages muscu « Fin du repos » (bloc 2, livraison D) : le même réglage que la cloche, dans les deux sens
  setAlert(on: boolean) { if (R.alert === on) return; R.alert = on; AsyncStorage.setItem(KEY_ALERT, on ? '1' : '0').catch(() => {}); emit(); syncNotifs(); },
  onAlertChange: null as null | ((on: boolean) => void),
  // réglages de notifications changés (Profil › Notifications) : la notification du repos en cours suit
  resync() { if (R.end && !R.ended) syncNotifs(); },
};

// au lancement : réglage de la cloche, et repos encore en cours si iOS a fermé l'app (restPret : relu, la carte peut s'en servir)
export const restPret = (async () => {
  try {
    if ((await AsyncStorage.getItem(KEY_ALERT)) === '0') R.alert = false;
    const s = restoreRest(JSON.parse((await AsyncStorage.getItem(KEY)) || 'null'), Date.now());
    if (s && !R.end) { Object.assign(R, s, { ended: false }); run(); }
    emit();
  } catch {}
})();

export function useRest() {
  const st = useSyncExternalStore(subscribe, getSnap, getSnap);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!st.end) return;
    const iv2 = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(iv2);
  }, [st.end]);
  // « now » peut dater du repos d'avant (l'horloge s'arrête entre deux repos) : sans ce max, un nouveau repos de 1:45
  // s'affichait un instant 3:18 (1:45 + le temps écoulé depuis la fin du repos précédent)
  const t = Math.max(now, st.at);
  const left = st.end ? Math.max(0, Math.ceil((st.end - t) / 1000)) : 0;
  return { on: !!st.end, left, total: st.total, over: !!st.end && t >= st.end, alert: st.alert };
}
