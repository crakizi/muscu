import { StyleSheet, View } from 'react-native';

import { WebApp } from '@/components/web-app';
import { useShell } from '@/data/bridge';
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
    </View>
  );
}
