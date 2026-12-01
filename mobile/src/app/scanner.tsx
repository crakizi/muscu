import { useLocalSearchParams } from 'expo-router';

import { Scanner } from '@/screens/nutrition/scanner';

// Scanner de code-barres (caméra) pour la journée « k ».
export default function ScannerRoute() {
  const { k, meal } = useLocalSearchParams<{ k: string; meal?: string }>();
  return <Scanner k={k} meal={meal || ''} />;
}
