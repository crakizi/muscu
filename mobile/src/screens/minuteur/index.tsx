import { useEffect } from 'react';

import { Mn, useMn } from '@/data/minuteur-run';
import { MinuteurEnd } from '@/screens/minuteur/end';
import { MinuteurRun } from '@/screens/minuteur/run';
import { MinuteurSet } from '@/screens/minuteur/set';

// Minuteur effort / repos (24/12) : réglage → en cours → fin, dans la même fenêtre plein écran. Réduire = fermer la fenêtre : le minuteur
// continue dans la barre du bas (pill.tsx). Règles : data/minuteur.ts ; horloge, sons, notifications : data/minuteur-run.ts.
export function Minuteur() {
  const { run } = useMn();
  useEffect(() => { Mn.shown(true); return () => Mn.shown(false); }, []);
  return !run ? <MinuteurSet /> : run.over == null ? <MinuteurRun /> : <MinuteurEnd />;
}
