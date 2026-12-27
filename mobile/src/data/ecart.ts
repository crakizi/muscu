// Lisser un écart (Nutrition, nuit du 19/12, décision de Vuthy : Q53 B · Q54 +300 kcal · Q55) : données du Journal natif.
// Le moteur web décide de tout (dev/src/ecart.js : quand la carte est proposée, baisses par jour, plancher, écriture) et envoie
// les textes par le pont (« day ».ec) : les mêmes mots et les mêmes chiffres que le web (testé par dev/testecart.py).
import { call } from '@/data/bridge';

export type EcOffer = { title: string; body: string; ok: string; no: string };
export type EcPlan = { title: string; body: string; stop: string; left: number; day: number; of: number };
// offer : carte « Hier : +850 kcal » (le lendemain, une seule fois) ; plan : « Écart lissé · jour 1 sur 3 » ;
// line : « Objectif 2 120 au lieu de 2 400 » sous l'anneau (vide hors lissage)
export type EcState = { offer: EcOffer | null; plan: EcPlan | null; line: string };

export const ecAnswer = (a: 'ok' | 'no') => call<boolean>('ecAnswer', a);
export const ecStop = () => call<boolean>('ecStop');
