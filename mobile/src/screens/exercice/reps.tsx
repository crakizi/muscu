import { call, echecFen, type ExAt } from '@/data/bridge';
import { WheelRow } from '@/screens/exercice/wheel-row';
import type { Tokens } from '@/theme';

// Ligne « Reps visées 8-12 » de la fiche exercice (comme dans l'app web) : la fourchette de l'exercice, gardée dans le
// programme synchronisé (program.ranges). La charge conseillée (« ▲ Objectif 12,5 kg × 8+ ») suit cette fourchette.
const RANGES = ['6-8', '6-10', '8-10', '8-12', '10-15', '12-20'];

export function RangeRow({ at, rr, t }: { at: ExAt; rr: [number, number]; t: Tokens }) {
  const cur = `${rr[0]}-${rr[1]}`, values = RANGES.includes(cur) ? RANGES : [...RANGES, cur];
  return (
    <WheelRow label="Reps visées" value={cur} values={values} fmt={v => v} t={t}
      onPick={v => { const [a, b] = v.split('-').map(Number); call('setRange', at, a, b).catch(echecFen); }}
      a11y={v => `Reps visées : de ${v.replace('-', ' à ')}`}
      hint="La charge conseillée et l'objectif suivent cette fourchette." />
  );
}
