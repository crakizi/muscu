import { useLocalSearchParams } from 'expo-router';

import { AddExercise } from '@/screens/ajout-exercice';

// « Ajouter un exercice » (bloc Exercices, livraison 2) : ouvert par « + Ajouter un exercice » en bas de la séance ;
// en mode choix (?pick=1) pour « Ressemble à… → Autre… » du formulaire d'exercice perso (livraison 3a).
export default function AddExerciseRoute() {
  const { pick, not } = useLocalSearchParams<{ pick?: string; not?: string }>();
  return <AddExercise pick={pick === '1'} not={not ? String(not) : undefined} />;
}
