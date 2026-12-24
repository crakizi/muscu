// Minuteur effort / repos : tailles du chiffre et des noms, calculées avant de dessiner (pas de texte qui saute, aucun mot coupé).
// Largeurs des lettres de la police de l'iPhone en très gras, en part de la taille du texte (mesurées le 24/12). Testé : minuteur-fit.test.ts.
const DIGIT = 0.675, COLON = 0.26;
const W: Record<string, number> = {};
const put = (chars: string, w: number) => { for (const c of chars) W[c] = w; };
put('ijlI.,’\' :', 0.29); put('rtf-()', 0.45); put('szvxyc', 0.58); put('abdeghknopqu', 0.63); put('w', 0.84); put('m', 0.91);
put('EFL', 0.59); put('BJPSTZKRY', 0.7); put('ACDGHNQOUVX', 0.77); put('M', 0.88); put('W', 1); put('0123456789', DIGIT);
const wide = (s: string) => [...s].reduce((a, c) => a + (W[c] ?? W[c.normalize('NFD')[0]] ?? 0.7), 0);

// nombre de lignes à cette taille ; Infinity : un mot dépasse à lui seul
export function linesOf(txt: string, size: number, width: number): number {
  let n = 1, x = 0;
  for (const w of txt.split(/\s+/)) { const l = wide(w) * size; if (l > width) return Infinity; const nx = x ? x + 0.29 * size + l : l; if (nx > width) { n++; x = l; } else x = nx; }
  return n;
}
// nom d'exercice : la taille demandée si elle tient en 2 lignes, sinon la plus grande qui tient
export function fitName(txt: string, size: number, width: number): number { let f = Math.round(size); while (f > 9 && linesOf(txt, f, width) > 2) f--; return f; }
// grand chiffre (« 24 », « 1:12 ») : largeur de l'écran moins 16 de chaque côté, hauteur libre
export function fitNum(txt: string, size: number, screen: number, height: number): number {
  const em = [...txt].reduce((a, c) => a + (c === ':' ? COLON : DIGIT), 0);
  return Math.max(60, Math.floor(Math.min(size, (screen - 32) / em, (height - 8) / 0.76)));
}
