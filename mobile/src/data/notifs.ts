// Notifications programmées de l'app iPhone (Q62, 19/12) : relance après 1 semaine sans séance et rappels de séance (Profil › Notifications).
// Frigo (25/12) : « À finir aujourd'hui » le matin et « À sortir du congélateur » la veille, seulement si la personne l'a demandé.
// Les réglages et les dates viennent de l'app web (notifData, dev/src/sons.js) ; le calcul est dans sons.ts (planNotifs, testé).
// Autorisation : jamais au lancement. Demandée quand on choisit un profil ou qu'on allume une notification dans Profil › Notifications,
// ou au premier repos (rest.ts). Refusée : un bandeau dans l'écran Notifications propose « Ouvrir les réglages ».
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';

import { curLang, tr } from './i18n';
import { NOTIF_IDS as IDS, type NotifData, notifTxt, planNotifs } from './sons';

// « Arrêter ces messages » : bouton de l'appui long sur une relance (lot 3 des réglages, 28/12). L'app s'ouvre et éteint la relance.
// Le choix est gardé sur l'iPhone jusqu'à ce que l'app web l'ait enregistré : il ne se perd pas si elle n'est pas encore prête.
const CAT = 'muscurelance', STOP = 'arreter', KEY_STOP = 'muscu_relance_stop';
let data: NotifData | null = null, last = '';
let chain: Promise<void> = Promise.resolve();

async function doSync() {
  const stop = (await AsyncStorage.getItem(KEY_STOP).catch(() => null)) === '1';
  const plan = planNotifs(data, Date.now()).filter(p => !stop || p.kind !== 'relance'), key = curLang() + JSON.stringify(plan.map(p => [p.id, p.at, p.title, p.body]));
  if (key === last) return;
  try {
    const p = await Notifications.getPermissionsAsync();
    if (!p.granted) return; // pas autorisé : rien à programmer (on ne demande pas ici)
    for (const id of IDS) { try { await Notifications.cancelScheduledNotificationAsync(id); } catch {} }
    try { await Notifications.setNotificationCategoryAsync(CAT, [{ identifier: STOP, buttonTitle: tr('Arrêter ces messages'), options: { opensAppToForeground: true } }]); } catch {}
    for (const n of plan) {
      await Notifications.scheduleNotificationAsync({ identifier: n.id, content: { title: notifTxt(tr, n.title), body: notifTxt(tr, n.body), sound: true, data: { kind: n.kind }, ...(n.kind === 'relance' ? { categoryIdentifier: CAT } : {}) },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(n.at) } });
    }
    last = key;
  } catch {}
}

export const Notifs = {
  data: () => data,
  // nouvelles données de l'app web (au lancement, après chaque changement : séance faite, réglage changé…)
  sync(d: NotifData | null) { data = d; chain = chain.then(doSync, doSync); },
  // le bon moment pour demander : la personne règle ses notifications
  async ask() {
    try { const p = await Notifications.getPermissionsAsync(); if (!p.granted && p.canAskAgain) await Notifications.requestPermissionsAsync(); } catch {}
    last = ''; chain = chain.then(doSync, doSync); return Notifs.perm();
  },
  async perm(): Promise<'granted' | 'denied' | 'undetermined'> {
    try { const p = await Notifications.getPermissionsAsync(); return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied'; } catch { return 'undetermined'; }
  },
  isStop: (action: string) => action === STOP,
  // bouton « Arrêter ces messages » : `save` éteint la relance dans les réglages (synchronisés) ; l'iPhone oublie sa note une fois que c'est fait
  async stopRelance() { await AsyncStorage.setItem(KEY_STOP, '1').catch(() => {}); chain = chain.then(doSync, doSync); },
  async flushStop(save: () => Promise<unknown>) {
    if ((await AsyncStorage.getItem(KEY_STOP).catch(() => null)) !== '1') return;
    if (await save()) await AsyncStorage.removeItem(KEY_STOP).catch(() => {});
  },
  openSettings() { Linking.openSettings().catch(() => {}); },
};
