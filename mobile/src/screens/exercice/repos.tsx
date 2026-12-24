import { call, echecFen, type ExAt } from '@/data/bridge';
import { WheelRow } from '@/screens/exercice/wheel-row';
import type { Tokens } from '@/theme';

// Ligne « Repos : 2:30 » de la fiche exercice (décidé avec Vuthy le 29/11) : durée de base qui démarre après chaque série
// de cet exercice. Un tap ouvre une roue iOS (0:30 → 5:00, pas de 15 s). Gardée dans les données synchronisées (program.rest).
const VALUES = Array.from({ length: 19 }, (_, k) => 30 + k * 15);
export const fmtRest = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function ReposRow({ at, sec, t }: { at: ExAt; sec: number; t: Tokens }) {
  return (
    <WheelRow label="Repos" value={sec} values={VALUES} fmt={fmtRest} t={t}
      onPick={n => { call('setRest', at, n).catch(echecFen); }}
      a11y={v => `Repos après chaque série : ${Math.floor(v / 60)} minutes ${v % 60 ? `${v % 60} secondes` : ''}`}
      hint="Démarre après chaque série de cet exercice. −15 s / +15 s ne changent que le repos en cours." />
  );
}
