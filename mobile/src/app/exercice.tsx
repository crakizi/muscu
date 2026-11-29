import { useLocalSearchParams } from 'expo-router';

import { ExerciceSheet } from '@/screens/exercice';

// Fiche d'un exercice : n° i de la séance en cours (vignette ou nom de la carte),
// ou exercice « id » hors séance (aperçu d'une séance, choix A de Vuthy le 29/11).
export default function ExerciceRoute() {
  const { i, id } = useLocalSearchParams<{ i?: string; id?: string }>();
  return <ExerciceSheet at={id ? String(id) : Number(i) || 0} />;
}
