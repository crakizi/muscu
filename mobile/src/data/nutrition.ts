// Nutrition : types et hooks au-dessus du pont (les données et calculs restent ceux de l'app web).
import { useEffect, useState } from 'react';

import { call, useWebVersion } from '@/data/bridge';
import type { SuDay } from '@/data/complements';
import type { EcState } from '@/data/ecart';
import type { OilInfo } from '@/data/huile';
import type { ReviewIn } from '@/data/review';
import type { WkIn } from '@/data/week-strip';

export type Macros = { kcal: number; p: number; c: number; f: number };
export type Entry = Macros & { id: string; meal: string; name: string; brand: string; g: number; t: number; quick?: boolean;
  oilTxt?: string; ico?: string; under?: string }; // huile de cuisson (19/12) : « Huile d'olive · Moyen », sous l'aliment « under »
export type DayData = { k: string; today: string; totals: Macros; targets: Macros; type: { emoji: string; label: string; src: string }; meals: string[]; entries: Entry[];
  prev?: { n: number; kcal: number }; weight?: number | null; l5?: boolean; uB?: 'kg' | 'lb'; // uB : unité du poids du corps (livres, 20/12) // lot L5 : veille notée, poids du jour, app web qui connaît le type « Auto »
  ec?: EcState | null; // lisser un écart (19/12) : absent avec une app web plus ancienne
  su?: SuDay | null; // compléments (19/12, Pro essai) : null si éteint, jour à venir ou liste vide
  wk?: WkIn | null }; // bande des jours (19/12) : repères des 7 jours de la semaine ; absent avec une app web plus ancienne
export type Food = { id?: string; name: string; brand?: string; barcode?: string; src?: string; unit?: number | null; lastG?: number;
  per100: Partial<Macros> & Record<string, number>; portions: [string, number][];
  warn?: { txt: string; al: boolean } | null; // profil nutrition (lot L3) : « contient : lait » (al = allergie) ou « tu ne manges pas : porc »
  etat?: 'cru' | 'cuit' | ''; source?: string | null; // base d'aliments (lot L2) : pastille CRU / CUIT, « Source : Anses, Table Ciqual 2025 »
  ancien?: string; // ancien nom de l'app (avant la base), reconnu dans la recherche
  oil?: OilInfo | null }; // huile de cuisson (19/12) : ligne « Huile » de la fiche d'ajout ; absente = pas proposée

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
    if (!on) return;
    let live = true;
    call<ReviewIn | null>('review').then(d => { if (live) setData(d || null); }).catch(() => { if (live) setData(null); });
    return () => { live = false; };
  }, [on, v]);
  return on ? data : null; // pas d'écriture dans l'effet quand la carte n'a pas lieu d'être (règle react-hooks)
}
export const answerReview = (a: 'ok' | 'keep' | 'close') => call<boolean>('reviewAnswer', a);
