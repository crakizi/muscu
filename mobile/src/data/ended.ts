// Message « Séance enregistrée 💪 · ≈ 120 kcal » montré sur l'écran Séance après la fenêtre « Terminer la séance ? »
// (livraison 5 : la fin se décide dans une autre fenêtre, le message s'affiche quand on revient). Disparaît après 3,5 s.
type Msg = { text: string; t: number } | null;
let msg: Msg = null;
export const ECHEC = 'Pas enregistré, réessaie';
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
export const Ended = {
  show(text: string) { const m = { text, t: Date.now() }; msg = m; emit(); setTimeout(() => { if (msg === m) { msg = null; emit(); } }, 3500); },
  get: (): Msg => msg,
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
// texte du message (même début que le web)
export function endedText(kcal: number | null, kept: boolean, name: string) {
  return `Séance enregistrée 💪${kcal ? ` · ≈ ${kcal} kcal` : ''}${kept ? ` · prochaines séances ${name} mises à jour` : ''}`;
}
