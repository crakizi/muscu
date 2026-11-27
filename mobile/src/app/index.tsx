import { StyleSheet, View } from 'react-native';

import { WebApp } from '@/components/web-app';
import { useShell } from '@/data/bridge';
import { Nutrition } from '@/screens/nutrition';
import { Seance } from '@/screens/seance';

// L'app : la version web (qui garde sa barre d'onglets), et par-dessus, à la place du contenu,
// les onglets déjà refaits en natif (Nutrition, Séance). Pas de page à part ni de bouton « Retour ».
export default function Home() {
  const { tab, nav } = useShell();
  return (
    <View style={{ flex: 1 }}>
      <WebApp />
      {tab && (
        <View style={[StyleSheet.absoluteFill, { bottom: nav }]}>
          {tab === 'nutrition' ? <Nutrition /> : <Seance />}
        </View>
      )}
    </View>
  );
}
