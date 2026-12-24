// Règles du minuteur de repos sans dépendance à l'iPhone (testées : rest-logic.test.ts).
export type SavedRest = { id: number; end: number; total: number; exId: string; label: string };

const pad = (n: number) => String(n).padStart(2, '0');
export const hhmm = (t: number) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

// notification posée au début du repos (on la retrouve une fois l'app fermée) : « Repos jusqu'à 21:16 »
export const startTitle = (end: number) => `Repos jusqu’à ${hhmm(end)}`;
// « Élévations latérales · série 3 ensuite »
export const nextLabel = (name: string, nextSet: number) => `${name} · série ${nextSet} ensuite`;

// premier repos : on explique avant la question de l'iPhone (24/12), qu'il ne pose qu'une fois. Pas si c'est déjà accordé, déjà refusé dans
// l'iPhone, ou si la personne a déjà dit « Non merci » (Profil › Notifications permet toujours de les allumer)
export const expliquer = (p: { granted: boolean; canAskAgain: boolean }, non: boolean) => !p.granted && p.canAskAgain && !non;

// fin constatée plus de 3 s en retard = l'app était fermée : la notification a déjà sonné, on ne rejoue pas son + vibration
export const isLateEnd = (now: number, end: number, late = 3000) => now - end > late;

// au lancement : on reprend un repos encore en cours (l'app a pu être fermée par iOS), sinon rien
export function restoreRest(saved: unknown, now: number): SavedRest | null {
  if (!saved || typeof saved !== 'object') return null;
  const s = saved as Partial<SavedRest>;
  if (!(typeof s.end === 'number' && s.end > now && typeof s.total === 'number' && s.total > 0)) return null;
  return { id: typeof s.id === 'number' ? s.id : s.end - s.total * 1000, end: s.end, total: s.total, exId: String(s.exId || ''), label: String(s.label || '') };
}
