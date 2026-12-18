// Nutrition : types et hooks au-dessus du pont (les données et calculs restent ceux de l'app web).
import { useEffect, useState } from 'react';

import { call, useWebVersion } from '@/data/bridge';
import type { ReviewIn } from '@/data/review';

export type Macros = { kcal: number; p: number; c: number; f: number };
export type Entry = Macros & { id: string; meal: string; name: string; brand: string; g: number; t: number };
export type DayData = { k: string; today: string; totals: Macros; targets: Macros; type: { emoji: string; label: string; src: string }; meals: string[]; entries: Entry[] };
export type Food = { id?: string; name: string; brand?: string; barcode?: string; src?: string; unit?: number | null; lastG?: number;
  per100: Partial<Macros> & Record<string, number>; portions: [string, number][] };

// Date du jour sous la forme AAAA-MM-JJ (comme le web)
export function addDays(k: string, n: number) { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
export function dayLabel(k: string, today: string) {
  if (k === today) return 'Aujourd’hui';
  if (k === addDays(today, -1)) return 'Hier';
  if (k === addDays(today, 1)) return 'Demain';
  return new Date(k + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}
export const r0 = (n: number) => Math.round(n || 0);

// Journal d'une journée, rechargé à chaque changement des données
export function useDay(k: string | null) {
  const v = useWebVersion();
  const [data, setData] = useState<DayData | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let live = true;
    call<DayData>('day', ...(k ? [k] : [null]))
      .then(d => { if (live) { setData(d); setErr(''); } })
      .catch(e => { if (live) setErr(e.message); });
    return () => { live = false; };
  }, [k, v]);
  return { data, err };
}

// Bilan du lundi (lot L4, 18/12) : carte du Journal, mêmes données que le web (weekReviewData, dev/src/nutrition.js).
// prop = objectif proposé ; rien ne change sans « Accepter » (reviewAnswer 'ok'). null = pas de carte cette semaine.
export function useReview(on: boolean) {
  const v = useWebVersion();
  const [data, setData] = useState<ReviewIn | null>(null);
  useEffect(() => {
    let live = true;
    if (!on) { setData(null); return; }
    call<ReviewIn | null>('review').then(d => { if (live) setData(d || null); }).catch(() => { if (live) setData(null); });
    return () => { live = false; };
  }, [on, v]);
  return data;
}
export const answerReview = (a: 'ok' | 'keep' | 'close') => call<boolean>('reviewAnswer', a);
