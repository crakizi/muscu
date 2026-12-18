// Scanner, produit inconnu : « Saisir l'étiquette » (lot L0, 18/12). Vérifie ce que la personne a recopié
// du tableau nutritionnel avant de l'enregistrer dans « Mes aliments » (saveMyFood du web, avec le code-barres).
// Mêmes règles que labelCheck() du web (dev/src/scanner.js). Testé : label.test.ts.

export type LabelForm = { name: string; kcal: string; p: string; c: string; f: string; fib?: string; sugar?: string; salt?: string };
export type LabelField = keyof LabelForm;
export type Per100 = { kcal: number; p: number; c: number; f: number; fib: number; sugar: number; satfat: number; salt: number };
export type LabelResult = { ok: true; name: string; per100: Per100 } | { ok: false; field: LabelField; msg: string };

// « 12,5 » ou « 12.5 » → 12.5 ; vide → null ; texte → NaN
export function labelNum(v: string | undefined): number | null {
  const s = String(v ?? '').trim().replace(',', '.');
  if (!s) return null;
  return /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) : NaN;
}

const NEEDED: [LabelField, string, number][] = [['kcal', 'les calories', 900], ['p', 'les protéines', 100], ['c', 'les glucides', 100], ['f', 'les lipides', 100]];
const EXTRA: [LabelField, string][] = [['fib', 'les fibres'], ['sugar', 'les sucres'], ['salt', 'le sel']];

export function labelCheck(d: LabelForm): LabelResult {
  const name = String(d.name || '').trim().slice(0, 80);
  if (!name) return { ok: false, field: 'name', msg: 'Donne un nom au produit.' };
  const v: Record<string, number> = {};
  for (const [k, l, max] of NEEDED) {
    const n = labelNum(d[k]);
    if (n === null) return { ok: false, field: k, msg: `Recopie ${l} (pour 100 g). Mets 0 s’il n’y en a pas.` };
    if (isNaN(n) || n > max) return { ok: false, field: k, msg: `Vérifie ${l} : entre 0 et ${max} pour 100 g.` };
    v[k] = n;
  }
  if (v.p + v.c + v.f > 101) return { ok: false, field: 'p', msg: 'Protéines + glucides + lipides dépassent 100 g pour 100 g : vérifie les chiffres.' };
  for (const [k, l] of EXTRA) {
    const n = labelNum(d[k]);
    if (n !== null && (isNaN(n) || n > 100)) return { ok: false, field: k, msg: `Vérifie ${l} : entre 0 et 100 pour 100 g.` };
    v[k] = n ?? 0;
  }
  if (v.sugar > v.c + 0.5) return { ok: false, field: 'sugar', msg: 'Les sucres font partie des glucides : ils ne peuvent pas être plus grands.' };
  return { ok: true, name, per100: { kcal: v.kcal, p: v.p, c: v.c, f: v.f, fib: v.fib, sugar: v.sugar, satfat: 0, salt: v.salt } };
}
