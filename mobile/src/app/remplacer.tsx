import { useLocalSearchParams } from 'expo-router';

import { ReplaceSheet } from '@/screens/remplacer';

// « Remplacer » (C6, 09/12) : n° i de l'exercice dans la séance en cours ; ouvert par le menu ⋯ (C5), la ligne ⚠ (4c)
// ou la fiche de l'exercice (fiche=1 : après « Prendre », la fiche restée dessous se ferme aussi)
export default function ReplaceRoute() {
  const { i, fiche } = useLocalSearchParams<{ i?: string; fiche?: string }>();
  return <ReplaceSheet i={Number(i) || 0} pop={fiche === '1' ? 2 : 1} />;
}
