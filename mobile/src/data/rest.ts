// Minuteur de repos natif (amélioré le 29/11 avec Vuthy) :
// - il tourne pour toute l'app : la fin (vibration + petit son) arrive même si on est dans Nutrition, Accueil… ;
// - app fermée / iPhone verrouillé : notification « Repos jusqu'à 21:16 » au début, remplacée par « Repos terminé » + son à la fin ;
// - la cloche de la pilule coupe le son et les notifications (vibration seulement), choix gardé sur l'appareil ;
// - repris au relancement si iOS a fermé l'app pendant le repos.
// Durée de base par exercice : réglée dans la fiche (moteur web, program.rest). −15 s / +15 s ne valent que pour ce repos.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync, setIsAudioActiveAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { isLateEnd, restoreRest, startTitle } from './rest-logic';

const KEY = 'muscu_rest_live', KEY_ALERT = 'muscu_rest_alert', NID = 'muscu-rest';
const R = { end: 0, total: 0, exId: '', label: '', alert: true, ended: false };
const listeners = new Set<() => void>();
// instantané remplacé à chaque changement (compatible React Compiler, voir bridge.ts) ; at = l'heure du changement
let snap = { end: 0, total: 0, alert: true, at: 0 };
const emit = () => { snap = { end: R.end, total: R.total, alert: R.alert, at: Date.now() }; listeners.forEach(f => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const getSnap = () => snap;
const save = () => { AsyncStorage.setItem(KEY, JSON.stringify(R.end ? { end: R.end, total: R.total, exId: R.exId, label: R.label } : null)).catch(() => {}); };

// app ouverte : pas de bannière. La notif « jusqu'à » va quand même dans le centre de notifications (on la retrouve
// en quittant l'app) ; la fin, c'est l'app qui la joue (son + vibration).
Notifications.setNotificationHandler({
  handleNotification: async n => ({ shouldShowBanner: false, shouldShowList: n.request.content.data?.kind === 'start', shouldPlaySound: false, shouldSetBadge: false }),
});

// ---- notifications (une seule à la fois, même identifiant : « Repos terminé » prend la place de « jusqu'à … ») ----
let asked = false;
async function clearNotifs() {
  try { await Notifications.cancelScheduledNotificationAsync(NID); } catch {}
  try { await Notifications.dismissNotificationAsync(NID); } catch {}
}
async function doSync() {
  await clearNotifs();
  if (!R.end || !R.alert || R.ended || R.end <= Date.now() + 1000) return;
  try {
    if (!asked) { asked = true; const p = await Notifications.getPermissionsAsync(); if (!p.granted) await Notifications.requestPermissionsAsync(); }
    await Notifications.scheduleNotificationAsync({ identifier: NID, content: { title: startTitle(R.end), body: R.label || 'Série suivante ensuite', sound: false, data: { kind: 'start' } }, trigger: null });
    await new Promise(r => setTimeout(r, 400)); // la notif du début est livrée avant de programmer la fin (même identifiant)
    if (!R.end || R.ended) return;
    await Notifications.scheduleNotificationAsync({
      identifier: NID, content: { title: 'Repos terminé', body: 'C’est reparti pour la série suivante 💪', sound: true, data: { kind: 'end' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(1, Math.round((R.end - Date.now()) / 1000)) },
    });
  } catch {} // autorisation refusée : la pilule, la vibration et le son dans l'app suffisent
}
let chain: Promise<void> = Promise.resolve();
const syncNotifs = () => { chain = chain.then(doSync, doSync); };

// ---- petit son de fin (assets/sounds/repos-fin.wav, créé pour l'app) : passe même en mode silencieux, baisse la musique un instant ----
let player: AudioPlayer | null = null;
async function playEnd() {
  try {
    if (!player) {
      await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' });
      player = createAudioPlayer(require('../../assets/sounds/repos-fin.wav'));
    }
    await setIsAudioActiveAsync(true);
    await player.seekTo(0); player.play();
    setTimeout(() => { setIsAudioActiveAsync(false).catch(() => {}); }, 1400); // la musique (Spotify…) reprend son volume
  } catch {}
}

// objectif du chrono atteint (chrono-run.ts) : même vibration et même petit son que la fin du repos (cloche barrée : vibration seulement)
export function ring() { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); if (R.alert) playEnd(); }

// ---- horloge commune à toute l'app ----
let iv: ReturnType<typeof setInterval> | null = null;
function tick() {
  if (!R.end || R.ended) return;
  const t = Date.now();
  if (t < R.end) return;
  R.ended = true;
  if (isLateEnd(t, R.end)) { Rest.stop(); return; } // fini pendant que l'app était fermée : la notification a déjà sonné
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  if (R.alert) playEnd();
  clearNotifs(); // app ouverte : pas besoin de la notification
  emit();
  setTimeout(() => { if (R.end && R.ended) Rest.stop(); }, 4500); // « C'est reparti ! » quelques secondes, puis la pilule se ferme
}
const run = () => { if (!iv) iv = setInterval(tick, 250); };
const halt = () => { if (iv) { clearInterval(iv); iv = null; } };
AppState.addEventListener('change', s => { if (s === 'active') tick(); });

export const Rest = {
  start(exId: string, sec: number, label = '') {
    Object.assign(R, { exId, label, total: sec, end: Date.now() + sec * 1000, ended: false });
    emit(); save(); run(); syncNotifs();
  },
  add(d: number) {
    if (!R.end || R.ended) return;
    R.end += d * 1000; R.total = Math.max(15, R.total + d); // seulement ce repos : la durée de base de l'exercice ne change pas
    emit(); save(); syncNotifs(); tick();
  },
  stop() { R.end = 0; R.ended = false; halt(); emit(); save(); chain = chain.then(clearNotifs, clearNotifs); },
  // cloche de la pilule : son + notifications (allumée) ou vibration seulement (barrée)
  toggleAlert() {
    R.alert = !R.alert; AsyncStorage.setItem(KEY_ALERT, R.alert ? '1' : '0').catch(() => {});
    Haptics.selectionAsync(); emit(); syncNotifs(); Rest.onAlertChange?.(R.alert);
  },
  // Profil › Réglages muscu « Fin du repos » (bloc 2, livraison D) : le même réglage que la cloche, dans les deux sens
  setAlert(on: boolean) { if (R.alert === on) return; R.alert = on; AsyncStorage.setItem(KEY_ALERT, on ? '1' : '0').catch(() => {}); emit(); syncNotifs(); },
  onAlertChange: null as null | ((on: boolean) => void),
};

// au lancement : réglage de la cloche, et repos encore en cours si iOS a fermé l'app
(async () => {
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
