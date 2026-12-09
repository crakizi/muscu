import { useLocalSearchParams } from 'expo-router';

import { ReplaceSheet } from '@/screens/remplacer';

// « Remplacer » (C6, 09/12) : n° i de l'exercice dans la séance en cours ; ouvert par le menu ⋯ (C5) ou la ligne ⚠ (4c)
export default function ReplaceRoute() {
  const { i } = useLocalSearchParams<{ i?: string }>();
  return <ReplaceSheet i={Number(i) || 0} />;
}
