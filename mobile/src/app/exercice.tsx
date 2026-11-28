import { useLocalSearchParams } from 'expo-router';

import { ExerciceSheet } from '@/screens/exercice';

// Fiche de l'exercice n° i de la séance en cours (ouverte depuis la vignette ou le nom).
export default function ExerciceRoute() {
  const { i } = useLocalSearchParams<{ i: string }>();
  return <ExerciceSheet i={Number(i) || 0} />;
}
