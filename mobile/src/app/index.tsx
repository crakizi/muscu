import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { WebApp } from '@/components/web-app';
import { call, useLiveLite, useNavMark, useShell, useWebVersion } from '@/data/bridge';
import { Rest } from '@/data/rest';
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
      <RestPill t={t} bottom={nav + space[2] + lift} />
      <ChronoPill t={t} bottom={nav + space[2] + lift} />
      <EndedToast />
      <RestAlertSync />
    </View>
  );
}

// fin du repos (cloche de la pilule = Profil › Réglages muscu) : suit le profil sur tous les onglets (bloc 2). Le profil n'est écrit
// que quand on touche la cloche, jamais tout seul (sinon un téléphone neuf écraserait le profil du compte : taille, poids, objectif).
// Composant à part : seul lui se redessine à chaque changement des données, pas toute l'app.
function RestAlertSync() {
  const ver = useWebVersion();
  useEffect(() => { Rest.onAlertChange = on => { call('setRestAlert', on ? 'son' : 'vibr').catch(() => {}); }; return () => { Rest.onAlertChange = null; }; }, []);
  useEffect(() => {
    if (!ver) return; // app web pas encore prête
    call<'son' | 'vibr' | null>('restAlertGet').then(v => { if (v === 'son' || v === 'vibr') Rest.setAlert(v !== 'vibr'); }).catch(() => {}); // jamais choisi : l'iPhone garde le sien
  }, [ver]);
  return null;
}
