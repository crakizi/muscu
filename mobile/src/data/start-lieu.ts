// Lieu choisi AVANT de commencer (17/12, « Ma salle ») : pour la prochaine séance commencée aujourd'hui seulement, jamais enregistré ;
// le lieu habituel ne change pas (il se règle dans Ma salle). Sans choix : le moteur web met le lieu habituel, comme avant.
type Pick = { day: string; lieu: string } | null;
let pick: Pick = null; const subs = new Set<() => void>(); const emit = () => subs.forEach(f => f());
export const StartLieu = {
  set(lieu: string, day: string) { pick = { day, lieu }; emit(); },
  snap: () => pick,
  // commencer : le lieu choisi part avec la séance, une seule fois
  take(day: string | undefined): string | null { const l = lieuOf(pick, day, ''); if (pick) { pick = null; emit(); } return l || null; },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
export const lieuOf = (p: Pick, day: string | undefined, hab: string) => (p && p.day === day ? p.lieu : hab);
export const LIEUX: [string, string][] = [['salle', 'En salle'], ['maison', 'À la maison'], ['dehors', 'Dehors']];
export const LIEU_EMO: Record<string, string> = { salle: '🏋️', maison: '🏠', dehors: '🌳' };
