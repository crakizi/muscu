// Bilan du lundi (lot L4, 18/12) : textes de la carte du Journal natif, à partir des données du moteur web.
// Mêmes mots que la carte du web (checkinCardHTML, dev/src/nutrition.js). Testé dans review.test.ts.
export type ReviewIn = { w1: number | null; dW: number | null; avg: number | null; n: number; kcal: number; diff: number | null; why: string;
  prop: { kcal: number; cur: number; diff: number; why: string; low: number } | null };
export type ReviewLine = { label: string; value: string; note: string };

const nb = (v: number) => String(v).replace('.', ',');
// +0,3 / −150 / ±0 (vrai signe moins, comme le web)
export const signed = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '±') + nb(Math.abs(v));

export function reviewLines(d: ReviewIn): ReviewLine[] {
  const P = d.prop;
  return [
    { label: 'Poids tendance', value: d.w1 != null ? `${nb(d.w1)} kg` : '—', note: d.dW != null ? `${signed(d.dW)} kg` : '' },
    { label: 'Apport moyen', value: d.avg != null ? `${d.avg} kcal` : '—', note: `sur ${d.n} j` },
    P ? { label: 'Objectif proposé', value: `${P.kcal} kcal`, note: `(${signed(P.diff)})` }
      : { label: 'Objectif', value: `${d.kcal} kcal`, note: d.diff ? `(${signed(d.diff)})` : '' },
  ];
}
// sous les lignes : la raison et, sous le plancher, l'avertissement (jamais un blocage) ; boutons seulement avec une proposition
export function reviewAsk(d: ReviewIn) {
  const P = d.prop; if (!P) return null;
  return { why: P.why, warn: P.low ? `C’est moins de ${P.low} kcal par jour, le repère minimum conseillé. Tu peux l’accepter quand même.` : '',
    ok: 'Accepter', keep: `Garder ${d.kcal} kcal` };
}
