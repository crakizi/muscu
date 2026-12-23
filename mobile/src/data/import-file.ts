// « Récupérer mon historique » (décision de Vuthy du 23/12/2026) : l'assistant est la page web du Profil (dev/src/recupvue.js).
// Sur l'iPhone, « Choisir le fichier » ouvre le sélecteur de fichiers (message « pickImport », files.ts) ; le fichier choisi est lu ici
// en octets puis décodé, pour que les lettres accentuées restent justes quel que soit le codage du fichier :
// UTF-8 (avec ou sans BOM), UTF-16 (BOM), sinon l'ancien codage Windows (cp1252, fréquent pour un tableau enregistré par Excel).
// Même règle que IMP.decode (dev/src/recuperer.js) ; tests : import-file.test.ts (mêmes fichiers d'exemple que dev/testimport.py).
const CP: Record<number, number> = { 128: 8364, 130: 8218, 131: 402, 132: 8222, 133: 8230, 134: 8224, 135: 8225, 136: 710, 137: 8240, 138: 352, 139: 8249, 140: 338, 142: 381,
  145: 8216, 146: 8217, 147: 8220, 148: 8221, 149: 8226, 150: 8211, 151: 8212, 152: 732, 153: 8482, 154: 353, 155: 8250, 156: 339, 158: 382, 159: 376 };

function utf8(b: Uint8Array, i0: number): string | null {
  const out: string[] = []; let i = i0;
  while (i < b.length) {
    const c = b[i];
    if (c < 0x80) { out.push(String.fromCharCode(c)); i++; continue; }
    const n = c >= 0xc2 && c <= 0xdf ? 1 : c >= 0xe0 && c <= 0xef ? 2 : c >= 0xf0 && c <= 0xf4 ? 3 : -1;
    if (n < 0 || i + n >= b.length) return null;
    let cp = c & (n === 1 ? 0x1f : n === 2 ? 0x0f : 0x07);
    for (let k = 1; k <= n; k++) { const d = b[i + k]; if (d === undefined || (d & 0xc0) !== 0x80) return null; cp = (cp << 6) | (d & 0x3f); }
    if ((n === 2 && cp < 0x800) || (n === 3 && (cp < 0x10000 || cp > 0x10ffff)) || (cp >= 0xd800 && cp <= 0xdfff)) return null;
    out.push(String.fromCodePoint(cp)); i += n + 1;
  }
  return out.join('');
}
function utf16(b: Uint8Array, i0: number, le: boolean) {
  const out: string[] = []; for (let i = i0; i + 1 < b.length; i += 2) out.push(String.fromCharCode(le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1])); return out.join('');
}
export function decodeBytes(b: Uint8Array): string {
  if (b[0] === 0xff && b[1] === 0xfe) return utf16(b, 2, true);
  if (b[0] === 0xfe && b[1] === 0xff) return utf16(b, 2, false);
  const u = utf8(b, b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? 3 : 0);
  if (u != null) return u;
  const out: string[] = []; for (let i = 0; i < b.length; i++) out.push(String.fromCharCode(CP[b[i]] || b[i])); return out.join('');
}
// plus gros fichier accepté (un historique de plusieurs années tient en quelques Mo)
export const IMPORT_MAX = 30 * 1024 * 1024;
