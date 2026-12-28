// Fin de séance (24/12/2026) : les données lues juste après l'enregistrement, gardées pour l'écran « Bien joué ! » et pour « Partager ».
// Ces écrans relisent la séance enregistrée (pont finData) et ne l'écrivent jamais ; la carte gagnée est rangée à part (pont cardWin, cardOpen).
import { call } from './bridge';
import { crTirage } from './carte-couverture';
import type { Tirage } from './carte-tirage';
import type { CrData } from './cartes';

export type CardOpts = { sq: boolean; tr: boolean; bw: boolean; hide: boolean; show: boolean; who: string; m?: string }; // carré, transparent, noir et blanc (couverture), charges cachées, nom montré, nom, modèle de carte
export type Won = Tirage & { at?: number; o?: number }; // carte gagnée : style, textes, gagnée le, ouverte le
export type FinData = CrData & { opts?: CardOpts; won?: Won | null; prev?: Tirage[] };
export const OPTS0: CardOpts = { sq: false, tr: false, bw: false, hide: false, show: false, who: '', m: '' };

let cur: { d: FinData; msg: string } | null = null;
export const FinSeance = { set(v: typeof cur) { cur = v; }, get: () => cur,
  // choix changés dans « Partager » : gardés aussi ici, sinon rouvrir « Partager » montrerait les anciens
  opts(o: CardOpts) { if (cur) cur = { ...cur, d: { ...cur.d, opts: o } }; },
  open() { if (!cur?.d.won || cur.d.won.o) return; cur = { ...cur, d: { ...cur.d, won: { ...cur.d.won, o: Date.now() } } }; call('cardOpen', cur.d.id).catch(() => {}); } };
export const loadFin = (id: string) => call<FinData | null>('finData', id);
// à la fin d'une séance : tire sa carte (toujours la même pour cette séance) et la range dans la collection
export async function winFin(id: string) {
  const d = await loadFin(id); if (!d || d.won) return d;
  const c = crTirage(d, d.prev); if (c) d.won = await call<Won | null>('cardWin', id, c).catch(() => null); return d;
}
