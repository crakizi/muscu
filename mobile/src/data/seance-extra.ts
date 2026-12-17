import type { LSet } from './seance-rows';

// Parité web, lot 7 (17/12) : les petites informations de la carte web (exCard, dev/src/program.js), rangées dans la fiche › Résumé,
// le menu ⋯ ou une ligne grise déjà là (la carte de la séance reste épurée, décision de Vuthy du 06/12). Règles pures, testées.
const c2 = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);

// Temps réel entre deux séries notées (heure de validation), comme le web ; rien si l'heure manque ou si deux séries ont la même
// (séance passée notée d'un coup). Une longue coupure (plus de 30 min) n'est pas un repos.
export function realRests(sets: LSet[]): string[] {
  const out: string[] = [];
  for (let k = 1; k < sets.length; k++) {
    const a = sets[k - 1].t, b = sets[k].t, s = a && b ? Math.round((b - a) / 1000) : 0;
    if (s >= 5 && s <= 1800) out.push(c2(s));
  }
  return out;
}

// Objectif de la série suivante du programme. hint = progSetHint du moteur : « /4 · dégressive 10-12 · 2 échauffements prévus »
export function nextGoal(hint: string | null | undefined, sets: LSet[]): string | null {
  if (!hint) return null;
  const [tot, ...rest] = hint.split(' · '), n = sets.filter(z => !z.wu).length + 1, max = parseInt(tot.replace('/', ''), 10);
  if (max && n > max) return null; // tout le prévu est fait
  return [`Série ${n}${max ? ` sur ${max}` : ''}`, ...(max ? rest : [tot, ...rest])].filter(Boolean).join(' · ');
}

// La partie à voir pendant la séance (« dégressive 10-12 », « 4-6 reps ») : ligne grise des reps visées, seulement si la série diffère
export function goalTag(hint: string | null | undefined, sets: LSet[]): string | null {
  if (!nextGoal(hint, sets)) return null;
  const p = hint!.split(' · ').find(x => /^dégressive|reps$/.test(x));
  return p ? `série ${sets.filter(z => !z.wu).length + 1} : ${p}` : null;
}

// RIR d'une série de la dernière fois, écrit comme le web : « 80 × 8 @2 »
export const withRir = (txt: string, s: { rir?: number | null }) => (s.rir != null ? `${txt} @${s.rir}` : txt);
