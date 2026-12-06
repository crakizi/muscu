// Pavé numérique maison de la séance (06/12, maquette validée) : 0-9, virgule, ⌫, « − 2,5 » / « + 2,5 », ⌄ fermer, → case suivante.
// Règles pures (testées : pad.test.ts). Une case grise (valeur proposée) : la 1re touche REMPLACE le gris (pas d'effacement à faire).
export type Field = 'w' | 'r' | 'sec' | 'km';
export const INT_FIELDS: Field[] = ['r', 'sec'];
export type PadState = { text: string; fresh: boolean }; // fresh = la valeur affichée n'a pas encore été touchée (grise ou notée)

const MAXLEN = 6;
export function padKey(st: PadState, key: string, field: Field): PadState {
  const int = INT_FIELDS.includes(field), dec = field === 'km' ? 2 : 2;
  if (key === '⌫') return st.fresh ? { text: '', fresh: false } : { text: st.text.slice(0, -1), fresh: false };
  if (key === ',') {
    if (int) return st;
    if (st.fresh || st.text === '') return { text: '0,', fresh: false };
    return st.text.includes(',') ? st : { text: st.text + ',', fresh: false };
  }
  if (!/^[0-9]$/.test(key)) return st;
  if (st.fresh) return { text: key, fresh: false };
  const t = st.text === '0' ? key : st.text + key;
  const parts = t.split(',');
  if (parts[1] != null && parts[1].length > dec) return st;
  if (t.replace(',', '').length > MAXLEN) return st;
  return { text: t, fresh: false };
}
// texte du pavé → nombre (vide = null)
export function padNum(text: string): number | null {
  if (text === '' || text === '0,') return text === '0,' ? 0 : null;
  const v = parseFloat(text.replace(',', '.')); return isFinite(v) ? v : null;
}
export const fmtNum = (v: number | null | undefined) => (v == null ? '' : String(Math.round(v * 100) / 100).replace('.', ','));
// « − 2,5 » / « + 2,5 » : jamais sous 0, arrondi au centième
export function stepBy(v: number | null, step: number, dir: 1 | -1): number { return Math.max(0, Math.round(((v ?? 0) + dir * step) * 100) / 100); }
// libellé du bouton : « − 2,5 », « + 2 », « + 5 » (reps : « − 1 » / « + 1 »)
export const stepLabel = (step: number, dir: 1 | -1) => `${dir < 0 ? '−' : '+'} ${fmtNum(step)}`;
// → case suivante : kg → reps → kg de la ligne suivante (lignes à faire seulement) ; null = fermer
export function nextCell(fields: Field[], rows: number[], at: { row: number; field: Field }): { row: number; field: Field } | null {
  const f = fields.indexOf(at.field);
  if (f >= 0 && f < fields.length - 1) return { row: at.row, field: fields[f + 1] };
  const k = rows.indexOf(at.row); return k >= 0 && k < rows.length - 1 ? { row: rows[k + 1], field: fields[0] } : null;
}
