// Liens muscu://… de la carte de séance et des widgets (24/12) : où aller en ouvrant l'app. Règles pures, testées (liens.test.ts).
// Un lien peut venir de n'importe où : il ouvre seulement un écran connu. Seul « commencer » fait quelque chose :
// il lance une séance de TON programme, si aucune n'est en cours (liens-run.ts) ; aucun lien ne note ni n'efface rien.
export type Intention =
  | { k: 'seance' } | { k: 'terminer' } | { k: 'commencer'; nom: string } | { k: 'onglet'; v: 'home' | 'today' | 'workout' | 'progress' | 'fridge' | 'amis' }
  | { k: 'ajout'; mode: '' | 'photo' | 'voix' } | { k: 'scanner' } | { k: 'recettes' } | { k: 'programme' };
const ONGLETS = { accueil: 'home', nutrition: 'today', progres: 'progress', cuisine: 'fridge', amis: 'amis' } as const;
export function lireLien(url: string | null | undefined): Intention | null {
  const m = /^muscu:\/\/\/?([a-z]+)(?:\/([^/?#]*))?/i.exec(String(url || '')); if (!m) return null;
  let b = ''; try { b = decodeURIComponent(m[2] || '').slice(0, 120); } catch { return null; }
  const a = m[1].toLowerCase();
  if (a === 'seance') return b === 'terminer' ? { k: 'terminer' } : { k: 'seance' };
  if (a === 'commencer') return b ? { k: 'commencer', nom: b } : { k: 'onglet', v: 'workout' };
  if (a === 'ajout') return { k: 'ajout', mode: b === 'photo' || b === 'voix' ? b : '' };
  if (a === 'scanner') return { k: 'scanner' }; if (a === 'programme') return { k: 'programme' }; if (a === 'recettes') return { k: 'recettes' };
  return a in ONGLETS ? { k: 'onglet', v: ONGLETS[a as keyof typeof ONGLETS] } : null;
}
// Retenu jusqu'à ce que la page soit prête (app ouverte par le lien) ; oublié après 30 s, pour ne pas ouvrir un écran longtemps après
let att: { i: Intention; at: number } | null = null; const subs = new Set<() => void>();
export const Liens = {
  poser(i: Intention, now = Date.now()) { att = { i, at: now }; subs.forEach(f => f()); },
  prendre(now = Date.now()): Intention | null { const x = att; att = null; return x && now - x.at < 30000 ? x.i : null; },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
