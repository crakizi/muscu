// Profil nutrition (lot L3, 18/12) : données de l'écran natif, venues du moteur web (pnState, dev/src/profilnut.js).
// Les listes (régimes, allergènes, magasins…) restent dans le moteur web : une seule source, mêmes mots que le web.
// Ici : seulement de petites fonctions de texte, testées dans profil-nut.test.ts.
export type Pair = [string, string];
export type Budget = { amount: number; per: 'semaine' | 'mois'; cur: string };
export type PnState = {
  sex: '' | 'm' | 'f'; diet: string; avoid: string[]; avoidTxt: string; allergies: string[];
  budget: Budget | null; stores: string[]; kitchen: string[]; missing: string[]; cur: string; curSym: string;
  lists: { sexes: Pair[]; diets: Pair[]; avoid: Pair[]; allergens: Pair[]; kitchen: Pair[]; stores: string[] };
  oilOn?: boolean; // Cuisson (19/12) : proposer l'huile sous les aliments cuits ; absent avec une app web plus ancienne
};
export type PnPatch = Partial<Pick<PnState, 'sex' | 'diet' | 'avoid' | 'avoidTxt' | 'allergies' | 'stores' | 'kitchen' | 'oilOn'>> & { budget?: { amount: number | string; per: string; cur?: string } | null };

// ajouter ou retirer un choix
export const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
const label = (l: Pair[], id: string) => (l.find(x => x[0] === id) || [id, id])[1];

// ligne sous « Allergies » (repliée) : « aucune » ou « Lait, Gluten »
export function allergySummary(s: PnState) { return s.allergies.length ? s.allergies.map(id => label(s.lists.allergens, id)).join(', ') : 'aucune'; }
// ligne sous « Courses et cuisine » (repliée)
export function extraSummary(s: PnState) {
  const n = (k: number, one: string) => (k ? `${k} ${one}${k > 1 ? 's' : ''}` : '');
  const b = s.budget ? `${fmtAmount(s.budget.amount)} ${s.curSym} par ${s.budget.per}` : '';
  return [b, n(s.stores.length, 'magasin'), n(s.kitchen.length, 'appareil')].filter(Boolean).join(' · ') || 'budget, magasins, matériel';
}
export const fmtAmount = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',');
// « 45,5 » → 45.5 ; vide ou 0 → null (budget retiré)
export function parseAmount(t: string) { const v = parseFloat(String(t).replace(',', '.').replace(/[^\d.]/g, '')); return v > 0 ? Math.round(v * 100) / 100 : null; }
// invitation : « Indique ton sexe, âge pour… »
export function inviteText(s: PnState) { return s.missing.length ? `Indique ton ${s.missing.join(', ')} pour qu’ils soient calculés pour toi.` : ''; }
// magasins proposés + ceux ajoutés à la main
export function storeChoices(s: PnState): Pair[] { return [...s.lists.stores, ...s.stores.filter(x => !s.lists.stores.includes(x))].map(x => [x, x]); }
