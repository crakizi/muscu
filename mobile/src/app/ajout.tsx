import { useLocalSearchParams } from 'expo-router';

import { AddFood } from '@/screens/nutrition/add';

// Ajouter un aliment à la journée « k » (AAAA-MM-JJ).
export default function AjoutRoute() {
  const { k } = useLocalSearchParams<{ k: string }>();
  return <AddFood k={k} />;
}
