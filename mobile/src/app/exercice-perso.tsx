import { useLocalSearchParams } from 'expo-router';

import { CustomExercise } from '@/screens/exercice-perso';

// Nouvel exercice (« Créer + » de la recherche, nom pré-rempli) ou Modifier l'exercice (depuis sa fiche).
export default function CustomExerciseRoute() {
  const { id, q, add } = useLocalSearchParams<{ id?: string; q?: string; add?: string }>();
  return <CustomExercise id={id ? String(id) : undefined} q={q ? String(q) : undefined} add={add === '1'} />;
}
