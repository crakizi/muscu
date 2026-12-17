// Jour d'une séance (« Changer la date », « Noter une séance passée ») : règles pures, testées dans past-day.test.ts.
// Un jour = « 2026-12-17 », comme dans le moteur web (dateKey) ; aujourd'hui ou avant, jamais plus tard.
const p2 = (n: number) => String(n).padStart(2, '0');
const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'], MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const keyOf = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const parseDay = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const shiftDay = (k: string, n: number) => { const d = parseDay(k); d.setDate(d.getDate() + n); return keyOf(d); };
export const clampDay = (k: string, today: string) => (/^\d{4}-\d{2}-\d{2}$/.test(k) && k >= '1970' && k <= today ? k : today);
export function dayLabel(k: string, today: string): string {
  if (k === today) return 'aujourd’hui'; if (k === shiftDay(today, -1)) return 'hier';
  const d = parseDay(k); return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}${k.slice(0, 4) === today.slice(0, 4) ? '' : ` ${d.getFullYear()}`}`;
}
