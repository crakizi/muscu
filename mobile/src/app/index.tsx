import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { WebApp } from '@/components/web-app';
import { call, useLiveLite, useNavMark, useShell, useWebVersion } from '@/data/bridge';
import { Feel } from '@/data/feel';
import { useLiens } from '@/data/liens-run';
import { Notifs } from '@/data/notifs';
import { MinuteurSync, MnPill, useMnPill } from '@/screens/minuteur/pill';
import { attente } from '@/data/page-web';
import { Rest } from '@/data/rest';
import type { NotifData } from '@/data/sons';
import { NATIVE, pillShown } from '@/data/shell';
import { Nutrition } from '@/screens/nutrition';
import { EndedToast, Seance, SeanceSheet } from '@/screens/seance';
import { LivePill, usePillSpace } from '@/screens/seance/live-pill';
import { ChronoPill } from '@/screens/seance/chrono-pill';
import { RestPill } from '@/screens/seance/rest-pill';
import { space, useTokens } from '@/theme';

// L'app : la version web (qui garde sa barre d'onglets), et par-dessus, à la place du contenu,
// les onglets déjà refaits en natif (Nutrition, Séance). Pas de page à part ni de bouton « Retour ».
// La pilule de repos est posée tout en haut de la pile : visible sur tous les onglets, au-dessus de la barre (29/11).
// Séance réduite (06/12) : pastille « séance en cours » juste au-dessus de la barre, sur tous les onglets ; le repos se pose au-dessus.
export default function Home() {
  const sh = useShell(), { tab, nav } = sh;
  const t = useTokens('muscu');
  const mn = useMnPill(); // minuteur effort / repos réduit : sa barre prend la place du repos et du chrono (un seul à la fois)
  const pill = pillShown(sh, !!useLiveLite()), lift = usePillSpace();
  // séance ouverte par-dessus une autre page (pastille, « Reprendre ») : cette page reste affichée dessous (natif ou web)
  const over = tab === 'seance' && sh.web !== 'workout', base = over ? NATIVE[sh.web] || null : tab;
  // page web : un peu de place en bas pour que la pastille ne cache pas la fin de la page
  useEffect(() => { call('pill', pill).catch(() => {}); }, [pill]);
  // séance ouverte par-dessus une autre page (pastille, « Reprendre ») : « Séance » allumé dans la barre d'onglets
  const mark = useNavMark();
  useEffect(() => { call('mark', mark).catch(() => {}); }, [mark]);
  return (
    <View style={{ flex: 1 }}>
      <WebApp />
      {base && (
        <View style={[StyleSheet.absoluteFill, { bottom: nav }]}>
          {base === 'nutrition' ? <Nutrition /> : <Seance />}
        </View>
      )}
      {over && <View style={[StyleSheet.absoluteFill, { bottom: nav }]} pointerEvents="box-none"><SeanceSheet /></View>}
      <LivePill t={t} bottom={nav + space[2]} />
      {mn ? <MnPill t={t} bottom={nav + space[2] + lift} /> : (<>
        <RestPill t={t} bottom={nav + space[2] + lift} />
        <ChronoPill t={t} bottom={nav + space[2] + lift} />
      </>)}
      <EndedToast />
      <RestAlertSync />
      <MinuteurSync />
      <OuvrirLiens />
    </View>
  );
}

// fin du repos (cloche de la pilule = Profil › Réglages muscu) : suit le profil sur tous les onglets (bloc 2). Le profil n'est écrit
// que quand on touche la cloche, jamais tout seul (sinon un téléphone neuf écraserait le profil du compte : taille, poids, objectif).
// Composant à part : seul lui se redessine à chaque changement des données, pas toute l'app.
const versOnglet = attente<string>(v => call('tab', v));
function RestAlertSync() {
  const ver = useWebVersion();
  useEffect(() => { Rest.onAlertChange = on => { call('setRestAlert', on ? 'son' : 'vibr').catch(() => {}); }; return () => { Rest.onAlertChange = null; }; }, []);
  useEffect(() => {
    if (!ver) return; // app web pas encore prête
    call<'son' | 'vibr' | null>('restAlertGet').then(v => { if (v === 'son' || v === 'vibr') Rest.setAlert(v !== 'vibr'); }).catch(() => {}); // jamais choisi : l'iPhone garde le sien
    // Profil › Sons et vibrations et Notifications (19/12) : réglages, relance et rappels de séance reprogrammés à chaque changement
    // (séance faite, réglage changé) ; rien avec une app web publiée plus ancienne
    call<unknown>('sndGet').then(x => { if (x) Feel.set(x); }).catch(() => {});
    call<NotifData | null>('notifGet').then(d => { if (d) { Notifs.sync(d); Rest.resync(); } }).catch(() => {});
  }, [ver]);
  // autorisation des notifications : l'écran Notifications affiche un bandeau si elle est refusée (relue au retour des Réglages de l'iPhone)
  useEffect(() => {
    const tell = () => { Notifs.perm().then(v => call('notifPerm', v)).catch(() => {}); };
    const sub = AppState.addEventListener('change', st => { if (st === 'active') tell(); }); tell();
    return () => sub.remove();
  }, [ver > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  // toucher un rappel ou la relance : l'app s'ouvre sur l'onglet Séance
  // (24/12 : aussi quand l'app était fermée. iOS donne alors la notification avant que l'app écoute, on la relit ; et la page web n'est
  // pas encore prête, la demande attend « ver »)
  useEffect(() => {
    const go = (r: Notifications.NotificationResponse) => { const k = r.notification.request.content.data?.kind; if (k === 'rappel' || k === 'relance') versOnglet.demander('workout'); };
    const sub = Notifications.addNotificationResponseReceivedListener(r => { go(r); Notifications.clearLastNotificationResponse(); });
    const r0 = Notifications.getLastNotificationResponse(); if (r0) { go(r0); Notifications.clearLastNotificationResponse(); }
    return () => sub.remove();
  }, []);
  useEffect(() => { if (ver) versOnglet.essayer(); }, [ver]);
  return null;
}

// liens de la carte de séance et des widgets (24/12) : à part, pour ne pas redessiner toute l'app
function OuvrirLiens() { useLiens(); return null; }
