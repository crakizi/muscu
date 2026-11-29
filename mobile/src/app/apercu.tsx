import { useLocalSearchParams } from 'expo-router';

import { ApercuSheet } from '@/screens/apercu';

// Aperçu d'une séance du programme (ouvert par « voir les exercices › » sur sa carte).
export default function ApercuRoute() {
  const { name } = useLocalSearchParams<{ name: string }>();
  return <ApercuSheet name={String(name || '')} />;
}
