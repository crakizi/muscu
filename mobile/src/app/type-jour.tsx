import { useLocalSearchParams } from 'expo-router';

import { DayType } from '@/screens/nutrition/day-type';

// Journal › pastille « Jour muscu » : choisir le type du jour « k » (AAAA-MM-JJ), lot L5
export default function TypeJourRoute() {
  const { k } = useLocalSearchParams<{ k: string }>();
  return <DayType k={String(k)} />;
}
