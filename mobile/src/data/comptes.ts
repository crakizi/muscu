// Chaque compte a ses données sur l'iPhone (24/12) : mêmes règles que l'app web (dev/src/comptes.js), sans rien effacer.
// Un « espace » = deux clés (documents, suivi de synchro) + un suffixe ; le suffixe vide est l'espace d'origine. meta.own = le compte.
// Fonctions pures, testées dans comptes.test.ts ; branchées dans store.ts.
export type Meta = { upd: Record<string, number>; dirty: Record<string, boolean>; lastPull: string | null; firstSync?: boolean; own?: string };
export type Slot = { s: string; meta: Partial<Meta> };
const META = 'muscu_meta';
export const keysOf = (s: string) => ({ docs: 'muscu_v1' + s, meta: META + s });
export const slotIds = (keys: readonly string[]) => [...new Set(['', ...keys.filter(k => k.startsWith(META)).map(k => k.slice(META.length))])].sort();
// déjà synchronisé par une ancienne version, sans savoir pour qui : jamais donné à un compte tout seul
export const isUnknown = (m: Partial<Meta>) => !m.own && !!(m.lastPull || 'firstSync' in m);
export const anonSlot = (all: Slot[], now: number) => all.find(x => !x.meta.own)?.s ?? '@' + now.toString(36);
// espace d'un compte : le sien ; celui sans compte si l'appareil n'a jamais eu de compte (première connexion) ; sinon un nouveau, vide
export function slotFor(uid: string, all: Slot[]): string {
  const mine = all.find(x => x.meta.own === uid); if (mine) return mine.s;
  const free = all.find(x => !x.meta.own);
  return free && !isUnknown(free.meta) && !all.some(x => x.meta.own) ? free.s : '@' + uid;
}
// espace à ouvrir au démarrage ; cur = le dernier ouvert (null : première ouverture avec cette version, l'espace d'origine est celui de la session)
export function bootSlot(uid: string | null, cur: string | null, all: Slot[], now: number): string {
  if (uid) return cur === null && !all.some(x => x.meta.own) ? '' : slotFor(uid, all);
  return cur !== null && all.some(x => x.s === cur) ? cur : anonSlot(all, now);
}
