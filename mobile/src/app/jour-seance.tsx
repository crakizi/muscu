import { useLocalSearchParams } from 'expo-router';

import { JourSeance } from '@/screens/jour-seance';

// Avec « k » (jour de la séance en cours) : « Changer la date » ; sans : « Noter une séance passée »
export default function JourSeanceRoute() {
  const { k } = useLocalSearchParams<{ k?: string }>();
  return <JourSeance k={k ? String(k) : null} />;
}
