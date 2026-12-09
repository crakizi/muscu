import { useLocalSearchParams } from 'expo-router';

import { HideEx } from '@/screens/remplacer/masquer';

// « Ne plus me le proposer » (C7, 09/12) : confirmation pour l'exercice n° i de la séance en cours
export default function HideRoute() {
  const { i, name, img, id } = useLocalSearchParams<{ i?: string; name?: string; img?: string; id?: string }>();
  return <HideEx i={Number(i) || 0} name={String(name || '')} img={img ? String(img) : null} id={id ? String(id) : undefined} />;
}
