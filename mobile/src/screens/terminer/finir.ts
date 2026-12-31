// « Terminer » (étape 2, 28/12/2026) : la séance est enregistrée TOUT DE SUITE par le moteur web (pont fsGo), avant d'afficher quoi que ce soit.
// Appli quittée juste après, plus de réseau : elle est déjà dans le profil. Le bilan (« Bien joué ! ») vient ensuite ; il n'enregistre rien.
import { router } from 'expo-router';

import { call } from '@/data/bridge';
import { Chrono } from '@/data/chrono';
import { Ended, endedText } from '@/data/ended';
import { Haptics } from '@/data/feel';
import { tr } from '@/data/i18n';
import { Effacee, FinSeance, fsGo, winFin } from '@/data/fin-seance';
import { DayRecords } from '@/data/record-fx';
import type { DayRec } from '@/data/records-live';
import { Rest } from '@/data/rest';
import { VoiceOffer } from '@/screens/voix';

let busy = false;
// name, recs : relevés avant la fin (après, la séance n'est plus « en cours ») ; at : l'heure de fin choisie (séance oubliée) ;
// back : une fenêtre est ouverte, on la referme d'abord. Rend faux si rien n'a été enregistré (un 2e toucher ne compte pas).
export async function finir(o: { name: string; recs: DayRec[]; at?: number; back?: boolean }): Promise<boolean> {
  if (busy) return false; busy = true;
  try {
    const repos = Rest.etat(); Rest.stop(); Chrono.clear(); // repos : « Annuler » le fera repartir
    const r = await fsGo(o.at); if (!r || !r.ok) { if (repos) Rest.reprend(repos); return false; }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // séance d'un jour passé notée après coup, séance vide ou lecture impossible : comme avant (message, puis « Records du jour »)
    const d = r.id && !r.past ? await winFin(r.id).catch(() => null) : null;
    if (o.back && router.canGoBack()) router.back();
    if (d) {
      FinSeance.set({ d, msg: '', lines: r.lines, undoUntil: Date.now() + r.undoMs, full: r.full, repos }); VoiceOffer.check(-1); // la voix du coach attend « Terminé »
      setTimeout(() => router.push('/fin-seance' as never), o.back ? 450 : 0); return true;
    }
    Ended.show(r.full ? tr('Pas encore enregistrée : stockage de l’appareil plein.') : endedText(r.kcal, false, o.name));
    if (o.recs.length) { DayRecords.set({ name: o.name, recs: o.recs }); setTimeout(() => router.push('/records-jour' as never), 450); }
    VoiceOffer.check(o.recs.length ? -1 : 900); return true;
  } catch { return false; } finally { busy = false; }
}
// « Effacer » (fenêtre « Déjà fini ? ») : tout de suite, sans 2e fenêtre ; l'écran Séance propose « Annuler » pendant 5 secondes
export async function effacer(): Promise<boolean> {
  Rest.stop(); Chrono.clear();
  const ok = await call<boolean>('fsDrop').catch(() => false); if (ok) Effacee.show(); return !!ok;
}
export const heure = (t: number) => { const d = new Date(t); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };
