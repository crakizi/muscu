import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { Mn, useMn } from '@/data/minuteur-run';
import { MinuteurEnd } from '@/screens/minuteur/end';
import { MinuteurRun } from '@/screens/minuteur/run';
import { MinuteurSet } from '@/screens/minuteur/set';

// Séance avec minuteur (24/12) : en cours → fin, dans la même fenêtre plein écran ; ou son réglage (« Régler » de l'aperçu : param `regle`). Réduire = fermer la fenêtre : le minuteur
// continue dans la barre du bas (pill.tsx). Règles : data/minuteur.ts ; horloge, sons, notifications : data/minuteur-run.ts.
export function Minuteur() {
  const { regle } = useLocalSearchParams<{ regle?: string }>();
  return regle ? <MinuteurSet name={regle} /> : <EnCours />;
}
function EnCours() {
  const { run } = useMn();
  useEffect(() => { Mn.shown(true); return () => Mn.shown(false); }, []);
  return !run ? null : run.over == null ? <MinuteurRun /> : <MinuteurEnd />;
}
