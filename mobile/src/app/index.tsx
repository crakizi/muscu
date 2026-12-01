import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { WebApp } from '@/components/web-app';
import { call, useShell, useWebVersion } from '@/data/bridge';
import { Rest } from '@/data/rest';
import { Nutrition } from '@/screens/nutrition';
import { Seance } from '@/screens/seance';
import { RestPill } from '@/screens/seance/rest-pill';
import { space, useTokens } from '@/theme';

// L'app : la version web (qui garde sa barre d'onglets), et par-dessus, à la place du contenu,
// les onglets déjà refaits en natif (Nutrition, Séance). Pas de page à part ni de bouton « Retour ».
// La pilule de repos est posée tout en haut de la pile : visible sur tous les onglets, au-dessus de la barre (29/11).
export default function Home() {
  const { tab, nav } = useShell();
  const t = useTokens('muscu');
  return (
    <View style={{ flex: 1 }}>
      <WebApp />
      {tab && (
        <View style={[StyleSheet.absoluteFill, { bottom: nav }]}>
          {tab === 'nutrition' ? <Nutrition /> : <Seance />}
        </View>
      )}
      <RestPill t={t} bottom={nav + space[2]} />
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
