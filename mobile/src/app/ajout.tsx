import { useLocalSearchParams } from 'expo-router';

import { AddFood } from '@/screens/nutrition/add';

// Ajouter un aliment à la journée « k » (AAAA-MM-JJ) ; « meal » = repas déjà choisi (« ＋ Noter » du prochain repas, Accueil du bloc 2) ;
// « mode » = ouvrir directement les favoris (« fav ») ou l'ajout rapide (« quick »), lot L5.
export default function AjoutRoute() {
  const { k, meal, mode } = useLocalSearchParams<{ k: string; meal?: string; mode?: string }>();
  return <AddFood k={k} meal={meal || ''} mode={mode === 'fav' || mode === 'quick' ? mode : ''} />;
}
