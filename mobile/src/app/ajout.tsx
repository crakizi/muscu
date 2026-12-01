import { useLocalSearchParams } from 'expo-router';

import { AddFood } from '@/screens/nutrition/add';

// Ajouter un aliment à la journée « k » (AAAA-MM-JJ) ; « meal » = repas déjà choisi (« ＋ Noter » du prochain repas, Accueil du bloc 2).
export default function AjoutRoute() {
  const { k, meal } = useLocalSearchParams<{ k: string; meal?: string }>();
  return <AddFood k={k} meal={meal || ''} />;
}
