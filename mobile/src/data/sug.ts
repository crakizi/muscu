// Charge conseillée, option B (décidée avec Vuthy le 29/11) : le conseil du moteur (suggestion() de l'app web, calcul :
// dev/src/charge.js) dit en une pastille courte, et sa raison en une phrase derrière « ? ».
// Mêmes textes que l'app web : dev/src/core.js sugPill.
import { fmtKg } from './history.ts';
import { isLb, wTxt } from './unites.ts';

export type SugKind = 'first' | 'up' | 'under' | 'keep' | 'light' | 'down' | 'back' | 'old' | 'more' | 'less' | 'off'; // les six derniers : conseil de charge du 31/12 (web : charge.js)
export type Sug = { w: number | null; kind: SugKind; top?: number; lo: number; hi: number; start?: number | null; kg?: boolean; up?: boolean; n?: number; pct?: number; to?: number; r?: number; reps?: number[] }; // reps : visées, série par série
export type Pill = { up: boolean; goal: string; why: string };

export function sugPill(s: Sug): Pill {
  const kg = (n: number) => (isLb() ? wTxt(n) : `${fmtKg(n)} kg`), top = s.top ?? 0; // livres : Profil › Unités
  const at = top > 0 ? `à ${kg(top)}` : 'au poids du corps', same = top > 0 ? kg(top) : 'la même charge';
  if (s.kind === 'up') return { up: true, goal: `▲ Objectif ${kg(s.w ?? 0)} × ${s.lo}+`, why: `Toutes tes séries ${at} ont atteint ${s.hi} reps : ${(s.n ?? 1) > 1 ? `on monte de ${s.pct} %` : "on monte d'un cran"} et on repart à ${s.lo}.` };
  if (s.kind === 'under') return { up: false, goal: top > 0 ? `Objectif ${kg(top)} × ${s.lo}-${s.hi}` : `Objectif ${s.lo}-${s.hi} reps`, why: `En dessous de ${s.lo} reps la dernière fois : on garde ${same} et on vise ${s.lo} à ${s.hi} reps.` };
  if (s.kind === 'keep') return { up: false, goal: top > 0 ? `Objectif ${kg(top)} × ${s.hi}` : `Objectif ${s.hi} reps`, why: `On garde ${same} et on fait +1 rep par série, jusqu'à ${s.hi} reps partout.` };
  // conseil de charge du 31/12 : baisser, reprendre après une pause, d'abord les reps, choix du jour
  if (s.kind === 'down') return { up: false, goal: `Objectif ${kg(s.w ?? 0)} × ${s.lo}-${s.hi}`, why: `Aucune série n'a atteint ${s.lo} reps la dernière fois : on baisse un peu et on vise ${s.lo} à ${s.hi} reps.` };
  if (s.kind === 'back') return { up: false, goal: `Objectif ${kg(s.w ?? 0)} × ${s.lo}-${s.hi}`, why: 'Tu reprends après une pause : on repart plus léger, puis on remonte.' };
  if (s.kind === 'old') return { up: false, goal: `Objectif ${kg(s.w ?? 0)} × ${s.lo}-${s.hi}`, why: 'Pas refait ici depuis longtemps : on part de ce que tu soulèves en ce moment.' };
  if (s.kind === 'more') return { up: false, goal: top > 0 ? `Objectif ${kg(top)} × ${s.to}` : `Objectif ${s.to} reps`, why: `D'abord les reps, puis la charge : on monte quand toutes tes séries font ${s.to} reps.` };
  if (s.kind === 'less') return { up: false, goal: `Objectif ${kg(s.w ?? 0)} × ${s.r}`, why: "Tu as changé l'objectif aujourd'hui, pour mieux progresser ensuite." };
  // semaine légère, ou « Séance légère » aujourd'hui (legere.js) : mêmes kilos (ou 40 % en moins), sans forcer
  if (s.kind === 'light') return { up: false, goal: (s.w ?? 0) > 0 ? `Léger : ${kg(s.w ?? 0)} × ${s.lo}` : `Léger : ${s.lo} reps`, why: s.kg ? 'Séance légère : 40 % de kilos en moins, pour récupérer. Garde 3 reps en réserve.' : 'Séance légère : les mêmes kilos, moins de séries. Garde 3 reps en réserve.' };
  // remplaçant jamais fait, même mouvement avec un autre matériel : le poids de départ estimé, tant qu'aucune série n'est notée (Vuthy, 10/12)
  if (s.start && s.start > 0) return { up: false, goal: `Départ : environ ${kg(s.start)} × ${s.lo}-${s.hi}`, why: "Première fois : poids estimé d'après l'exercice remplacé. Change-le pour garder 1 à 2 reps en réserve." };
  return { up: false, goal: `Trouve une charge pour ${s.lo}-${s.hi} reps`, why: 'Première fois : choisis une charge qui te laisse 1 à 2 reps en réserve.' };
}
