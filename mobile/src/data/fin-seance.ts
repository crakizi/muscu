// Fin de séance (24/12/2026) : les données lues juste après l'enregistrement, gardées pour l'écran « Bien joué ! » et pour « Partager ».
// Ces écrans relisent la séance enregistrée (pont finData) et ne l'écrivent jamais.
import { call } from './bridge';
import type { CrData } from './cartes';

export type CardOpts = { sq: boolean; tr: boolean; hide: boolean; show: boolean; who: string; m?: string }; // carré, transparent, charges cachées, nom montré, nom, modèle de carte
export type FinData = CrData & { opts?: CardOpts };
export const OPTS0: CardOpts = { sq: false, tr: false, hide: false, show: false, who: '', m: '' };

let cur: { d: FinData; msg: string } | null = null;
export const FinSeance = { set(v: typeof cur) { cur = v; }, get: () => cur };
export const loadFin = (id: string) => call<FinData | null>('finData', id);
