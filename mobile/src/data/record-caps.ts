// Très gros records (06/12, maquette validée) : plein écran « PREMIÈRE FOIS · 100 kg au développé couché », confettis courts,
// une fois par séance au plus. Seul fichier à modifier pour ajouter un palier ou un exercice (charges rondes, en kg).
export const RECORD_CAPS: Record<string, { caps: number[]; au: string }> = {
  bench_press: { caps: [100, 140], au: 'au développé couché' },
  squat: { caps: [140, 180, 200], au: 'au squat' },
  Barbell_Deadlift: { caps: [180, 200, 250], au: 'au soulevé de terre' },
  Sumo_Deadlift: { caps: [180, 200, 250], au: 'au soulevé de terre sumo' },
};
// palier franchi par cette série (le plus haut), ou null. Il faut une séance d'avant (jamais à la toute 1re fois)
// et que personne n'ait déjà atteint ce palier : ni les séances d'avant (priorMaxW), ni les séries déjà notées aujourd'hui.
export function capCrossed(exId: string, w: number, r: number, priorMaxW: number | null, todayMaxW: number): number | null {
  const c = RECORD_CAPS[exId]; if (!c || !(r > 0) || priorMaxW == null) return null;
  const before = Math.max(priorMaxW, todayMaxW || 0);
  const hit = c.caps.filter(k => w >= k && before < k); return hit.length ? hit[hit.length - 1] : null;
}
