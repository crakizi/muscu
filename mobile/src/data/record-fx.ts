// Son et vibration d'un record (06/12) : Réglages muscu › « Son du record » et « Vibration » (profil recSnd / recVib, synchronisés).
// Son créé pour l'app (assets/sounds/record.wav, petit arpège) ; il passe comme celui de fin du repos (baisse la musique un instant).
// « Records du jour » : la liste est calculée juste avant de terminer la séance, puis lue par l'écran qui la montre.
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';

import type { DayRec } from './records-live';

let player: AudioPlayer | null = null;
export async function recordFx(o: { snd?: boolean; vib?: boolean }, big = false) {
  if (o.vib !== false) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  if (big && o.vib !== false) setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}), 220);
  if (o.snd === false) return;
  try {
    // même réglage audio que la fin du repos (rest.ts) : il est commun à toute l'app, un autre réglage couperait le son du repos
    if (!player) { await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }); player = createAudioPlayer(require('../../assets/sounds/record.wav')); }
    player.seekTo(0); player.play();
  } catch {}
}

let day: { name: string; recs: DayRec[] } | null = null;
export const DayRecords = { set(v: typeof day) { day = v; }, get: () => day };
