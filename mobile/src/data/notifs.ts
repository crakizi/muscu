// Notifications programmées de l'app iPhone (Q62, 19/12) : relance après 1 semaine sans séance et rappels de séance (Profil › Notifications).
// Les réglages et les dates viennent de l'app web (notifData, dev/src/sons.js) ; le calcul est dans sons.ts (planNotifs, testé).
// Autorisation : jamais au lancement. Demandée quand on choisit un profil ou qu'on allume une notification dans Profil › Notifications,
// ou au premier repos (rest.ts). Refusée : un bandeau dans l'écran Notifications propose « Ouvrir les réglages ».
import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';

import { type NotifData, planNotifs } from './sons';

let data: NotifData | null = null, last = '';
const IDS = ['muscu-relance', ...Array.from({ length: 7 }, (_, k) => `muscu-rappel-${k}`)];
let chain: Promise<void> = Promise.resolve();

async function doSync() {
  const plan = planNotifs(data, Date.now()), key = JSON.stringify(plan.map(p => [p.id, p.at, p.title]));
  if (key === last) return;
  try {
    const p = await Notifications.getPermissionsAsync();
    if (!p.granted) return; // pas autorisé : rien à programmer (on ne demande pas ici)
    for (const id of IDS) { try { await Notifications.cancelScheduledNotificationAsync(id); } catch {} }
    for (const n of plan) {
      await Notifications.scheduleNotificationAsync({ identifier: n.id, content: { title: n.title, body: n.body, sound: true, data: { kind: n.kind } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(n.at) } });
    }
    last = key;
  } catch {}
}

export const Notifs = {
  data: () => data,
  // nouvelles données de l'app web (au lancement, après chaque changement : séance faite, réglage changé…)
  sync(d: NotifData | null) { data = d; chain = chain.then(doSync, doSync); },
  // le minuteur effort / repos a pris beaucoup de place dans la file de l'iPhone (64 au plus) : tout reprogrammer après lui
  redo() { last = ''; chain = chain.then(doSync, doSync); },
  // le bon moment pour demander : la personne règle ses notifications
  async ask() {
    try { const p = await Notifications.getPermissionsAsync(); if (!p.granted && p.canAskAgain) await Notifications.requestPermissionsAsync(); } catch {}
    last = ''; chain = chain.then(doSync, doSync); return Notifs.perm();
  },
  async perm(): Promise<'granted' | 'denied' | 'undetermined'> {
    try { const p = await Notifications.getPermissionsAsync(); return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied'; } catch { return 'undetermined'; }
  },
  openSettings() { Linking.openSettings().catch(() => {}); },
};
