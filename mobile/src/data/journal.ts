// Journal complet en natif (lot L5, 18/12) : type de jour, copier un jour, favoris, ajout rapide, poids.
// Les données et les calculs restent ceux de l'app web (pont : dayTypes, copyInfo, copyGo, favs, favAdd, favSave, quick, weight,
// setWeight) ; ici seulement les textes et les petites règles des écrans, testés (journal.test.ts).
import { LB, type Unit } from './unites.ts';

export type DayTypeOpt = { v: string; emoji: string; label: string };
export type DayTypes = { k: string; today: string; cur: string; cycle: boolean; pct: number; auto: DayTypeOpt & { src: string }; opts: DayTypeOpt[] };
export type CopyEntry = { i: number; name: string; brand: string; g: number; meal: string; kcal: number; quick: boolean };
export type CopyInfo = { from: string; to: string; today: string; entries: CopyEntry[] };
export type Fav = { id: string; name: string; n: number; kcal: number; names: string[] };
export type WeightInfo = { k: string; today: string; w: number | null; trend: number | null; raw: number | null; rawK: string | null; u?: Unit }; // u : livres (20/12)

const R = (n: number) => Math.round(n || 0);
// nombre tapé au clavier français (« 80,2 ») ; vide ou illisible = 0
export const num = (v: string | number | null | undefined) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
export const kg = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '') + ' kg';
// poids du corps dans son unité (Profil › Unités) : en kg exactement comme avant
export const kgU = (n: number, u?: Unit | null) => (u === 'lb' ? (Math.round(n / LB * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '') + ' lb' : kg(n));

// ---- type de jour : « Auto » d'abord (ce que l'app déduit), puis les 4 types ----
export type DayRow = { v: string; title: string; sub: string; on: boolean };
export function dayRows(d: DayTypes): DayRow[] {
  return [{ v: '', title: 'Auto', sub: `${d.auto.emoji} ${d.auto.label.toLowerCase()} · ${d.auto.src}`, on: d.cur === '' },
    ...d.opts.map(o => ({ v: o.v, title: `${o.emoji} ${o.label}`, sub: '', on: d.cur === o.v }))];
}
export function dayTypeNote(d: DayTypes) {
  return d.cycle
    ? `Les jours d’entraînement ont plus de glucides (±${d.pct} %), les jours de repos moins. Les protéines ne changent pas ; sur la semaine, tu restes à ton objectif.`
    : 'Tes objectifs sont les mêmes tous les jours (réglage « Objectifs selon le jour » dans le Profil).';
}

// ---- copier un jour : tout coché au départ, total de ce qui est coché ----
export function copyTotal(es: CopyEntry[], sel: boolean[]) {
  const on = es.filter((_, i) => sel[i]);
  return { n: on.length, kcal: R(on.reduce((t, e) => t + (e.kcal || 0), 0)), idx: on.map(e => e.i) };
}
export function copyButton(n: number, kcal: number) {
  return n ? `Copier ${n} aliment${n > 1 ? 's' : ''} · ${kcal} kcal` : 'Coche au moins un aliment';
}
export const entrySub = (e: CopyEntry) => [e.quick ? 'ajout rapide' : `${R(e.g)} g`, e.meal].filter(Boolean).join(' · ');

// ---- ajout rapide : les kcal, ou seulement les macros (P×4 + G×4 + L×9), comme le web ----
export function quickKcal(kcal: string, p: string, c: string, f: string) {
  const k = num(kcal); if (k > 0) return { kcal: R(k), auto: false };
  return { kcal: R(num(p) * 4 + num(c) * 4 + num(f) * 9), auto: true };
}

// ---- poids ----
// vide = effacer la pesée du jour ; sinon entre 30 et 300 kg, au dixième
export function parseWeight(v: string): { ok: boolean; w: number } {
  if (!String(v || '').trim()) return { ok: true, w: 0 };
  const w = num(v); if (!(w >= 30 && w <= 300)) return { ok: false, w: 0 };
  return { ok: true, w: Math.round(w * 10) / 10 };
}
export function weightMsg(W: WeightInfo) {
  const tip = 'Au réveil, à jeun, après être passé aux toilettes.';
  return W.trend != null ? `${tip}\nPoids tendance : ${kgU(W.trend, W.u)}` : tip;
}
// en livres : 66 à 660 lb ; une valeur pas retouchée garde son kg d'origine ; une valeur tapée → kg en précision pleine (exact)
export function parseWeightU(v: string, u: Unit | null | undefined, orig: number | null): { ok: boolean; w: number; exact: boolean } {
  if (u !== 'lb') { const r = parseWeight(v); return r.ok && r.w && orig && Math.round(orig * 10) / 10 === r.w ? { ok: true, w: orig, exact: true } : { ...r, exact: false }; } // kg pas retouché : gardé (relecture du 20/12)
  if (!String(v || '').trim()) return { ok: true, w: 0, exact: false };
  const x = num(v), w = x * LB; if (!(w >= 30 && w <= 300)) return { ok: false, w: 0, exact: false };
  if (orig && Math.abs(Math.round(orig / LB * 10) / 10 - x) < 1e-9) return { ok: true, w: orig, exact: true };
  return { ok: true, w, exact: true };
}
export const weightShown = (w: number | null, u?: Unit | null) => (!w ? '' : u === 'lb' ? String(Math.round(w / LB * 10) / 10).replace('.', ',') : String(Math.round(w * 10) / 10).replace('.', ',')); // kg : au dixième à l'affichage (un poids tapé en lb ne s'écrit pas 81,6466266)

// ---- « Plus » du journal : ce qui sert ce jour-là, puis le profil et la version complète ----
export type MoreKey = 'copy' | 'weight' | 'fav' | 'profile' | 'web';
export function moreMenu(d: { k: string; today: string; entries: unknown[]; prev?: { n: number }; weight?: number | null; uB?: Unit }): { key: MoreKey; label: string }[] {
  const out: { key: MoreKey; label: string }[] = [];
  if (d.prev && d.prev.n > 0) out.push({ key: 'copy', label: 'Copier hier' });
  if (d.k <= d.today) out.push({ key: 'weight', label: d.weight ? `Mon poids (${kgU(d.weight, d.uB)})` : 'Noter mon poids' });
  if (d.entries.length) out.push({ key: 'fav', label: 'Enregistrer en favori' });
  out.push({ key: 'profile', label: 'Profil nutrition (régime, allergies…)' }, { key: 'web', label: 'Version complète (conseils, micro-nutriments…)' });
  return out;
}
// nom proposé pour un favori : le repas si toute la journée est dans le même, sinon « Ma journée »
export function favDefaultName(es: { meal: string }[]) {
  const m = [...new Set(es.map(e => e.meal || ''))];
  return m.length === 1 && m[0] ? m[0] : 'Ma journée';
}
export const favSub = (f: Fav) => `${f.n} aliment${f.n > 1 ? 's' : ''} · ${R(f.kcal)} kcal`;
