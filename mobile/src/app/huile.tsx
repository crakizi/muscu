import { useLocalSearchParams } from 'expo-router';

import { OilEdit } from '@/screens/nutrition/oil-edit';

// Journal › toucher une ligne « ↳ 🫒 Huile d'olive · Moyen » › « Changer l'huile » : jour « k », ligne « id » (19/12)
export default function HuileRoute() {
  const { k, id } = useLocalSearchParams<{ k: string; id: string }>();
  return <OilEdit k={String(k)} id={String(id)} />;
}
