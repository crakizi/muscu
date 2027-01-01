// Fin de séance (24/12/2026) : les données lues juste après l'enregistrement, gardées pour l'écran « Bien joué ! » et pour « Partager ».
// Ces écrans relisent la séance enregistrée (pont finData) et ne l'écrivent jamais ; la carte gagnée est rangée à part (pont cardWin, cardOpen).
import { call } from './bridge';
import { crLangue, crTirage } from './carte-couverture';
import { tr } from './i18n';
import type { Tirage } from './carte-tirage';
import type { CrData } from './cartes';
import type { Rest } from './rest';
import type { Big } from './seance-rows';

export type CardOpts = { sq: boolean; tr: boolean; bw: boolean; hide: boolean; show: boolean; who: string; m?: string; np?: boolean }; // carré, transparent, noir et blanc (couverture), charges cachées, nom montré, nom, modèle de carte
export type Won = Tirage & { at?: number; o?: number }; // carte gagnée : style, textes, gagnée le, ouverte le
export type FinData = CrData & { opts?: CardOpts; won?: Won | null; prev?: Tirage[] };
crLangue(s => tr(s).replace(/\u200c/g, '')); // les textes de la carte sont traduits avant d'être dessinés, comme sur le web (le nom de l'appli, lui, ne l'est jamais)
export const OPTS0: CardOpts = { sq: false, tr: false, bw: false, hide: false, show: false, who: '', m: '' };

// La fin de la séance (étape 2, 28/12/2026) : le moteur est dans l'app web (FSX, dev/src/finseance.js), appelé par le pont.
// « Ce qu'il restait » : une ligne par chose, aucune cochée d'avance. k : done = « je les ai faites », keep = « garder pour la prochaine fois », ch = changement du jour.
export type FsLine = { key: string; k: 'done' | 'keep' | 'ch'; id: string | null; img?: string | null; t: string; s: string; on: boolean };
export type FsState = { ok: boolean; id: string | null; past: boolean; kcal: number | null; undoMs: number; full?: boolean; moved?: boolean; lines: FsLine[]; big?: FsBig };
// chiffre énorme (décision du 18/12) : rien n'est noté tant que la personne n'a pas dit « Oui, c'est bon »
export type FsBig = { a: Big; i: number; id: string; name: string };
export type FsAsk = { k: 'early' | 'left' | 'go'; n: number; min: number; name: string };
export const fsAsk = () => call<FsAsk | null>('fsAsk');
export const fsGo = (at?: number) => call<FsState | null>('fsGo', at ?? 0);
export const fsTog = (key: string, ok = false) => call<FsState | null>('fsTog', key, ok);
export const fsTick = (i: number, id: string, ok = false, T?: number[]) => call<boolean | { big: FsBig }>('fsTick', i, id, ok, T);
// « Séance effacée » avec « Annuler » 5 secondes : dit par l'écran Séance, où l'on revient
type Dropped = { until: number; x: { text: string; run: () => void } | null } | null;
let dropped: Dropped = null; const dsubs = new Set<() => void>();
// aussi pour la semaine légère (lot 5) : un autre message, avec son propre « Annuler »
export const Effacee = { show(x: { text: string; run: () => void } | null = null) { const d = { until: Date.now() + 5000, x }; dropped = d; dsubs.forEach(f => f()); setTimeout(() => { if (dropped === d) { dropped = null; dsubs.forEach(f => f()); } }, 5000); },
  hide() { dropped = null; dsubs.forEach(f => f()); }, get: (): Dropped => dropped, subscribe(f: () => void) { dsubs.add(f); return () => { dsubs.delete(f); }; } };

let cur: { d: FinData; msg: string; lines?: FsLine[]; undoUntil?: number; full?: boolean; repos?: ReturnType<typeof Rest.etat> } | null = null; // full : stockage plein, pas encore enregistrée ; repos : celui qui tournait, repris par « Annuler »
export const FinSeance = { set(v: typeof cur) { cur = v; }, get: () => cur,
  // choix changés dans « Partager » : gardés aussi ici, sinon rouvrir « Partager » montrerait les anciens
  opts(o: CardOpts) { if (cur) cur = { ...cur, d: { ...cur.d, opts: o } }; },
  patch(p: Partial<NonNullable<typeof cur>>) { if (cur) cur = { ...cur, ...p }; },
  open() { if (!cur?.d.won || cur.d.won.o) return; cur = { ...cur, d: { ...cur.d, won: { ...cur.d.won, o: Date.now() } } }; call('cardOpen', cur.d.id).catch(() => {}); } };
export const loadFin = (id: string) => call<FinData | null>('finData', id);
// à la fin d'une séance : tire sa carte (toujours la même pour cette séance) et la range dans la collection
export async function winFin(id: string) {
  const d = await loadFin(id); if (!d || d.won) return d;
  const c = crTirage(d, d.prev); if (c) d.won = await call<Won | null>('cardWin', id, c).catch(() => null); return d;
}
