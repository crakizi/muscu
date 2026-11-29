// Minuteur de repos natif : vibration à la fin, notification si l'iPhone est verrouillé ou l'app en arrière-plan.
// Durée de base par exercice : réglée dans la fiche exercice (moteur web, program.rest). −15 s / +15 s ne valent que pour ce repos (29/11).
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { useEffect, useState, useSyncExternalStore } from 'react';

const R = { end: 0, total: 0, exId: '', notif: '' as string, buzzed: false };
const listeners = new Set<() => void>();
// instantané remplacé à chaque changement (compatible React Compiler, voir bridge.ts)
let snap = { end: 0, total: 0 };
const emit = () => { snap = { end: R.end, total: R.total }; listeners.forEach(f => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const getSnap = () => snap;

// app au premier plan : on vibre nous-mêmes, pas de bannière
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
});
let asked = false;
async function schedule() {
  try {
    if (R.notif) { await Notifications.cancelScheduledNotificationAsync(R.notif); R.notif = ''; }
    if (!R.end) return;
    if (!asked) { asked = true; await Notifications.requestPermissionsAsync(); }
    const sec = Math.max(1, Math.round((R.end - Date.now()) / 1000));
    R.notif = await Notifications.scheduleNotificationAsync({
      content: { title: 'Repos terminé', body: 'C’est reparti pour la série suivante 💪', sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: sec },
    });
  } catch {} // Expo Go ou autorisation refusée : la vibration dans l'app suffit
}

export const Rest = {
  start(exId: string, sec: number) { R.exId = exId; R.total = sec; R.end = Date.now() + sec * 1000; R.buzzed = false; emit(); schedule(); },
  add(d: number) {
    if (!R.end) return;
    R.end += d * 1000; R.total = Math.max(15, R.total + d); // seulement ce repos : la durée de base de l'exercice ne change pas
    R.buzzed = false; emit(); schedule();
  },
  stop() { R.end = 0; emit(); schedule(); },
};

export function useRest() {
  const st = useSyncExternalStore(subscribe, getSnap, getSnap);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!st.end) return;
    const iv = setInterval(() => {
      const t = Date.now(); setNow(t);
      if (t >= R.end && R.end && !R.buzzed) { R.buzzed = true; Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); setTimeout(() => { if (R.end && Date.now() - R.end > 4000) Rest.stop(); }, 4500); }
    }, 250);
    return () => clearInterval(iv);
  }, [st.end]);
  const left = st.end ? Math.max(0, Math.ceil((st.end - now) / 1000)) : 0;
  return { on: !!st.end, left, total: st.total, over: !!st.end && now >= st.end };
}
