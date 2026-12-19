// Bande des jours du journal Nutrition (19/12, demande de Vuthy : « pareil que le web ») : la semaine du lundi au dimanche
// au-dessus de la pastille du type de jour. Mêmes règles que le web (weekStripHTML, maxPlanDay, dayNav dans dev/src/ui.js et actions.js) :
// - toucher un jour l'ouvre ; ‹ › = même jour une semaine avant / après ;
// - on peut aller jusqu'à la fin de la semaine prochaine (lundi de cette semaine + 13 jours), pas plus loin ;
// - repère sous le chiffre : ✓ jour noté à ±10 % de l'objectif, • jour noté hors objectif, ○ jour à venir déjà prévu, rien = rien de noté.
// Les dates restent des clés AAAA-MM-JJ calculées sans fuseau horaire (pas de décalage d'un jour la nuit).

export type WkDay = { k: string; n: number; kcal: number }; // envoyé par le moteur web : nombre d'aliments et kcal du jour
export type WkIn = { tk: number; days: WkDay[] }; // tk = objectif kcal de base (targets().kcal du web)
export type WkMark = '✓' | '•' | '○' | '';
export type WkCell = { k: string; letter: string; num: number; on: boolean; today: boolean; fut: boolean; dis: boolean; mark: WkMark; label: string };

const LETTERS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']; // comme DAY_LETTERS du web (dimanche en premier, ordre de getDay)
const NAMES = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

const toUtc = (k: string) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const fromUtc = (t: number) => new Date(t).toISOString().slice(0, 10);
export const keyAdd = (k: string, n: number) => fromUtc(toUtc(k) + n * 86400000);
export const weekDay = (k: string) => new Date(toUtc(k)).getUTCDay(); // 0 = dimanche
export const weekStart = (k: string) => keyAdd(k, -((weekDay(k) + 6) % 7)); // lundi de la semaine
export const maxPlanDay = (today: string) => keyAdd(weekStart(today), 13); // fin de la semaine prochaine

export function dayMark(d: WkDay | undefined, k: string, today: string, tk: number): WkMark {
  if (!d || !d.n) return '';
  if (k > today) return '○';
  return tk && Math.abs(d.kcal - tk) <= tk * 0.1 ? '✓' : '•';
}

const MARK_TXT: Record<WkMark, string> = { '✓': ', dans l’objectif', '•': ', noté hors objectif', '○': ', repas prévus', '': '' };

export function weekCells(k: string, today: string, wk?: WkIn | null): WkCell[] {
  const ws = weekStart(k), max = maxPlanDay(today);
  return [0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = keyAdd(ws, i), wd = weekDay(d), num = Number(d.slice(8, 10));
    const mark = wk ? dayMark(wk.days.find(x => x.k === d), d, today, wk.tk) : '';
    const label = `${NAMES[wd]} ${num}${d === today ? ', aujourd’hui' : ''}${MARK_TXT[mark]}`;
    return { k: d, letter: LETTERS[wd], num, on: d === k, today: d === today, fut: d > today, dis: d > max, mark, label };
  });
}

// ‹ › : même jour une semaine avant / après, jamais au-delà de la fin de la semaine prochaine (comme dayNav du web)
export function weekGo(k: string, dir: -1 | 1, today: string) {
  const d = keyAdd(k, 7 * dir), max = maxPlanDay(today);
  return d > max ? max : d;
}
export const canNextWeek = (k: string, today: string) => keyAdd(weekStart(k), 7) <= maxPlanDay(today);
