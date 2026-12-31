// Superset TOUR PAR TOUR (lot 1 du 28/12) : copie fidèle des règles de l'app web (dev/src/seancerules.js : sxWorkN, sxGroup,
// sxTourEnd, sxTourNext, sxTours). Mêmes cas pour les deux : superset-tours.cases.json (test : superset-tours.test.ts).
// Un tour = la série de travail n° t de chaque exercice du groupe. Le repos part une seule fois, quand le tour est fini,
// dans n'importe quel ordre. total(k) = nombre de lignes de travail de ex[k] (notées + à faire) ; un exercice « Fini » ou
// sans ligne n° t ne bloque pas. Les séries d'échauffement (wu) ne comptent pas dans les tours.
// Les données ne changent pas : ex[i].ss = la lettre du groupe.
export type TourEx = { ss?: string | null; hidden?: boolean; dropped?: boolean; swapped?: boolean; done?: boolean; sets?: { wu?: boolean }[] | null };
export type Total = (k: number) => number;
export type Tour = { t: number; lines: { i: number; logged: boolean }[]; done: boolean };

// Nom court dans les tours et dans « Ensuite : » (maquettes 05 à 08, même règle que l'app web) : la partie avant « – », sauf si
// deux exercices du même superset (ou, hors superset, de la séance) auraient alors le même nom.
export const sxCut = (n: string | null | undefined): string => String(n || '').split(/\s+[–—]\s+/)[0].trim() || String(n || '');
export function sxShort(ex: ({ name?: string | null; ss?: string | null } | null | undefined)[], i: number): string {
  const e = ex[i], full = String((e && e.name) || ''), s = sxCut(full); if (!e || s === full) return full;
  return ex.some((o, k) => !!o && k !== i && (e.ss ? o.ss === e.ss : true) && sxCut(o.name) === s) ? full : s;
}
// Un nom trop long pour la colonne prend sa propre ligne, au-dessus des cases (jugé dans la langue affichée ; même règle que svNomLong, dev/src/seancetab.js)
export const sxNomLong = (nom: string): boolean => nom.length > 30 || nom.split(/[\s-]+/).some(m => m.length > 11);
// Poids du corps (maquette 07) : exercice lesté sans charge ajoutée → la case montre « PDC » ; la valeur gardée reste 0.
export const sxPdc = (mt: string | null | undefined, f: string, v: number | null | undefined): boolean => mt === 'lest' && f === 'w' && !((v ?? 0) > 0);
export const sxWorkN = (e: TourEx | null | undefined): number => ((e && e.sets) || []).filter(s => !s.wu).length;

// les exercices du groupe de ex[i] encore dans la séance (ni cachés, ni retirés, ni remplacés) ; sans groupe : [i]
export function sxGroup(ex: TourEx[], i: number): number[] {
  const e = ex[i]; if (!e || !e.ss) return [i];
  const g: number[] = []; ex.forEach((x, k) => { if (x.ss === e.ss && !x.hidden && !x.dropped && !x.swapped) g.push(k); });
  return g.length ? g : [i];
}

// t = le tour à juger (par défaut : celui de la dernière série de travail notée de ex[i])
export function sxTourEnd(ex: TourEx[], i: number, total: Total, t?: number | null): boolean {
  const g = sxGroup(ex, i); if (g.length < 2) return true; const tt = t == null ? sxWorkN(ex[i]) - 1 : t;
  return g.every(k => k === i || !!ex[k].done || sxWorkN(ex[k]) > tt || total(k) <= tt); // ex[i] : sa série n° t est notée, ou va l'être
}

// l'exercice à enchaîner dans ce tour (le suivant dans l'ordre, en repartant du début s'il le faut), ou null
export function sxTourNext(ex: TourEx[], i: number, total: Total, t?: number | null): number | null {
  const g = sxGroup(ex, i), tt = t == null ? sxWorkN(ex[i]) - 1 : t, p = g.indexOf(i), o = g.slice(p + 1).concat(g.slice(0, p));
  const k = o.find(j => !ex[j].done && sxWorkN(ex[j]) <= tt && total(j) > tt); return k == null ? null : k;
}

// les tours d'un groupe : [{ t, lines: [{ i, logged }], done }]
export function sxTours(ex: TourEx[], i: number, total: Total): Tour[] {
  const g = sxGroup(ex, i), n = Math.max(0, ...g.map(k => Math.max(total(k), sxWorkN(ex[k])))), out: Tour[] = [];
  for (let t = 0; t < n; t++) {
    const lines = g.filter(k => Math.max(total(k), sxWorkN(ex[k])) > t).map(k => ({ i: k, logged: sxWorkN(ex[k]) > t }));
    out.push({ t, lines, done: lines.every(l => l.logged || !!ex[l.i].done) });
  }
  return out;
}

// Le dernier exercice coché sert à choisir la « série en cours » (celle qui s'allume). Il est noté avec sa séance : dans une autre
// séance (nouvelle séance démarrée sans quitter l'écran), on repart du début au lieu de garder l'exercice de la séance d'avant.
export const sxLast = (last: { id: string; i: number } | null | undefined, id: string): number | null => (last && last.id === id ? last.i : null);
