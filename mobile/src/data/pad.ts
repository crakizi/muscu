// Pavé numérique maison de la séance (06/12, maquette validée) : 0-9, virgule, ⌫, « − 2,5 » / « + 2,5 », ⌄ fermer, → case suivante.
// Règles pures (testées : pad.test.ts). Une case grise (valeur proposée) : la 1re touche REMPLACE le gris (pas d'effacement à faire).
export type Field = 'w' | 'r' | 'sec' | 'km';
export type PadField = Field | 'min' | 'rp'; // min : le temps d'une course, tapé « 12:30 » (la virgule devient « : ») et gardé en secondes ; rp : reps « 6+3+2 » (rest-pause, myo-reps)
export const INT_FIELDS: PadField[] = ['r', 'sec'];
export type PadState = { text: string; fresh: boolean; man?: boolean }; // fresh = la valeur affichée n'a pas encore été touchée (grise ou notée) ; man = temps avec « : » tapé à la main

const MAXLEN = 6;
export function padKey(st: PadState, key: string, field: PadField): PadState {
  if (field === 'min') return padTime(st, key);
  if (field === 'rp') return padReps(st, key);
  const int = INT_FIELDS.includes(field), dec = 2;
  if (key === '⌫') return st.fresh ? { text: '', fresh: false } : { text: st.text.slice(0, -1), fresh: false };
  if (key === ',') {
    if (int) return st;
    if (st.fresh || st.text === '') return { text: '0,', fresh: false };
    return st.text.includes(',') ? st : { text: st.text + ',', fresh: false };
  }
  if (key === '+') return st;
  if (!/^[0-9]$/.test(key)) return st;
  if (st.fresh) return { text: key, fresh: false };
  const t = st.text === '0' ? key : st.text + key;
  const parts = t.split(',');
  if (parts[1] != null && parts[1].length > dec) return st;
  if (t.replace(',', '').length > MAXLEN) return st;
  return { text: t, fresh: false };
}
// reps « 6+3+2 » : « + » entre les mini-séries (au plus 8), 3 chiffres au plus par mini-série ; « + » sur une case grise garde son nombre
function padReps(st: PadState, key: string): PadState {
  const t = st.fresh ? '' : st.text, last = t.split('+').pop() ?? '';
  if (key === '⌫') return st.fresh ? { text: '', fresh: false } : { text: t.slice(0, -1), fresh: false };
  if (key === '+' || key === ',') { const b = st.fresh ? st.text : t; return b === '' || b.endsWith('+') || b.split('+').length >= 8 ? (st.fresh ? { text: b, fresh: false } : st) : { text: b + '+', fresh: false }; }
  if (!/^[0-9]$/.test(key)) return st;
  if (st.fresh) return { text: key, fresh: false };
  if (last === '0') return { text: t.slice(0, -1) + key, fresh: false };
  return last.length >= 3 ? st : { text: t + key, fresh: false };
}
// Sans « : » : les deux derniers chiffres sont les secondes dès le 3e chiffre (930 = 9:30, 1245 = 12:45, 12530 = 125:30) ; 1 ou 2 chiffres
// = des minutes. Jamais de secondes impossibles : 175 reste « 175 » (minutes). Avec « : » (man) : ce qui est tapé avant = les minutes.
const autoTime = (d: string) => (d.length < 3 || (d.length === 3 && +d.slice(-2) > 59) ? d : `${d.slice(0, -2)}:${d.slice(-2)}`);
function padTime(st: PadState, key: string): PadState {
  const t = st.fresh ? '' : st.text, man = !st.fresh && !!st.man, d = t.replace(':', '');
  const auto = (x: string): PadState => ({ text: autoTime(x), fresh: false });
  if (key === '⌫') return man && !t.endsWith(':') ? { text: t.slice(0, -1), fresh: false, man } : auto(man ? d : d.slice(0, -1));
  if (key === ',') return man || d.length > 3 ? st : { text: `${d || '0'}:`, fresh: false, man: true };
  if (!/^[0-9]$/.test(key)) return st;
  if (man) { const sec = t.split(':')[1]; return sec.length >= 2 || (sec === '' && +key > 5) ? st : { text: t + key, fresh: false, man }; }
  const n = d + key; return n.length > 5 || (n.length > 3 && +n.slice(-2) > 59) ? st : auto(n);
}
// « 12:30 » → 750 s ; « 12 » = 12 min ; « 12:3 » = 12 min 30
export function parseTime(text: string): number | null {
  if (text === '') return null; const [m, sec = ''] = text.split(':');
  return (+m || 0) * 60 + (+sec.padEnd(2, '0') || 0);
}
export const fmtTime = (sec: number | null | undefined) => { if (sec == null) return ''; const v = Math.max(0, Math.round(sec)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
// valeur d'une case ↔ son texte ; pas des touches « − » / « + » (reps 1, secondes 5, km 0,1, temps 30 s, sinon celui du matériel)
export const cellTxt = (f: PadField, v: number | null | undefined) => (f === 'min' ? fmtTime(v) : fmtNum(v));
export const cellVal = (f: PadField, text: string) => (f === 'min' ? parseTime(text) : f === 'rp' ? repsSum(text) : padNum(text));
// total des reps « 6+3+2 » (= parseReps de seance-rows.ts, sans import circulaire)
function repsSum(text: string): number | null { const p = text.split('+').filter(x => x !== '').map(x => parseInt(x, 10)).filter(x => isFinite(x) && x >= 0); return p.length ? p.reduce((a, b) => a + b, 0) : null; }
export const padStep = (f: PadField, kg: number) => (f === 'r' || f === 'rp' ? 1 : f === 'sec' ? 5 : f === 'km' ? 0.1 : f === 'min' ? 30 : kg);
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
// la touche du bas à droite (29/12), même règle que le web (seancerows.js padAct) : → tant qu'il reste une case, ✓ sur la dernière case
// d'une série pas notée, ↓ quand elle est notée
export type PadGo = 'next' | 'ok' | 'down';
export const padAct = (fields: Field[], field: Field, logged: boolean): PadGo => (fields.indexOf(field) < fields.length - 1 ? 'next' : logged ? 'down' : 'ok');
// deux touchers rapides sur cette touche : le 2e ne compte pas (0,4 s), sauf si on a tapé un chiffre entre les deux
let goAt = 0;
export const PadGoAt = { mark() { goAt = Date.now(); }, free() { goAt = 0; }, quick: () => Date.now() - goAt < 400 };
// → case suivante : kg → reps → kg de la ligne suivante (lignes à faire seulement) ; null = fermer
export function nextCell(fields: Field[], rows: number[], at: { row: number; field: Field }): { row: number; field: Field } | null {
  const f = fields.indexOf(at.field);
  if (f >= 0 && f < fields.length - 1) return { row: at.row, field: fields[f + 1] };
  const k = rows.indexOf(at.row); return k >= 0 && k < rows.length - 1 ? { row: rows[k + 1], field: fields[0] } : null;
}
