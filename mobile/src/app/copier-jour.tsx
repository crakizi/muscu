import { useLocalSearchParams } from 'expo-router';

import { CopyDay } from '@/screens/nutrition/copy-day';

// Journal › Plus › « Copier hier » (ou « Même chose qu'hier ») : copier vers le jour « k » (AAAA-MM-JJ), lot L5
export default function CopierJourRoute() {
  const { k } = useLocalSearchParams<{ k: string }>();
  return <CopyDay to={String(k)} />;
}
