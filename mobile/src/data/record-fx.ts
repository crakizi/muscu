// Son et vibration d'un record (06/12) : Réglages muscu › « Son du record » et « Vibration » (profil recSnd / recVib, synchronisés).
// Son créé pour l'app (assets/sounds/record.wav, petit arpège) ; il passe comme celui de fin du repos (baisse la musique un instant).
// « Records du jour » : la liste est calculée juste avant de terminer la séance, puis lue par l'écran qui la montre.
import { Feel } from './feel';
import type { DayRec } from './records-live';

// o : réglages du résumé de séance (app web plus ancienne) ; sinon ceux de Profil › Sons et vibrations (feel.ts, 19/12), « Couper tous » compris
export function recordFx(o: { snd?: boolean; vib?: boolean }, big = false) {
  Feel.record(big, o);
}

// back : ouvert par « Voir › » de « Bien joué ! » (24/12), qui reste dessous
let day: { name: string; recs: DayRec[]; back?: boolean } | null = null;
export const DayRecords = { set(v: typeof day) { day = v; }, get: () => day };
