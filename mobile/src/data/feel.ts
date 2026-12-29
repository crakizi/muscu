// Sons, vibrations et voix de l'app iPhone (Q62, 19/12) : suit Profil › Sons et vibrations (réglages de l'app web, lus par le pont : sons.ts).
// - Sons créés pour l'app (assets/sounds : repos-fin = « Classique », gong, cloche, bip, carillon, decompte, coche, record).
// - La musique n'est jamais mise en pause : le mode audio « duckOthers » la baisse le temps du son ou de la voix (environ 2 s), puis elle revient.
// - Volume : faible / moyen / fort, jamais au maximum (VOL de sons.ts).
// - « Vibration des boutons » (Général) : `Haptics` ci-dessous remplace expo-haptics dans les écrans (mêmes fonctions), coupé si on l'éteint.
// - « Couper tous les sons et vibrations » : plus rien, ni son, ni voix, ni vibration (les réglages restent en dessous).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync, setIsAudioActiveAsync } from 'expo-audio';
import * as H from 'expo-haptics';
import * as Speech from 'expo-speech';

import { SND0, sndFrom, type SndCfg, type SoundId, VOL } from './sons';

const KEY = 'muscu_snd';
let cfg: SndCfg = SND0, fromWeb = false;
// gardé sur l'appareil : les bons réglages dès le lancement, avant que l'app web soit prête
AsyncStorage.getItem(KEY).then(v => { if (v) cfg = sndFrom(JSON.parse(v)); }).catch(() => {});

const FILES: Record<SoundId | 'decompte' | 'coche' | 'record', number> = {
  classique: require('../../assets/sounds/repos-fin.wav'), gong: require('../../assets/sounds/gong.wav'), cloche: require('../../assets/sounds/cloche.wav'),
  bip: require('../../assets/sounds/bip.wav'), carillon: require('../../assets/sounds/carillon.wav'), decompte: require('../../assets/sounds/decompte.wav'),
  coche: require('../../assets/sounds/coche.wav'), record: require('../../assets/sounds/record.wav'),
};
type Snd = keyof typeof FILES;
const players: Partial<Record<Snd, AudioPlayer>> = {};
let mode = false, duckT: ReturnType<typeof setTimeout> | null = null, talking = false;
// la musique baisse pendant `ms`, puis reprend son volume (un nouveau son prolonge la baisse au lieu de la couper)
async function duck(ms: number) {
  if (!mode) { mode = true; await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }); }
  await setIsAudioActiveAsync(true);
  if (duckT) clearTimeout(duckT);
  duckT = setTimeout(() => { duckT = null; if (!talking) setIsAudioActiveAsync(false).catch(() => {}); }, ms);
}
async function play(s: Snd, vol = VOL[cfg.vol]) {
  try {
    await duck(2000);
    const p = players[s] ?? (players[s] = createAudioPlayer(FILES[s]));
    p.volume = vol; await p.seekTo(0); p.play();
  } catch {}
}
function say(txt: string) {
  try {
    talking = true; void duck(2000);
    Speech.speak(txt, { language: 'fr-FR', rate: 1.0, volume: VOL[cfg.vol],
      onDone: () => { talking = false; void duck(300); }, onStopped: () => { talking = false; }, onError: () => { talking = false; } });
  } catch { talking = false; }
}
const vib = (k: 'ok' | 'light' | 'medium' | 'heavy') => {
  (k === 'ok' ? H.notificationAsync(H.NotificationFeedbackType.Success) : H.impactAsync(k === 'light' ? H.ImpactFeedbackStyle.Light : k === 'heavy' ? H.ImpactFeedbackStyle.Heavy : H.ImpactFeedbackStyle.Medium)).catch(() => {});
};

export const Feel = {
  get: () => cfg,
  web: () => fromWeb, // l'app web en ligne connaît Profil › Sons et vibrations
  set(x: unknown, old?: Parameters<typeof sndFrom>[1]) { if (x) fromWeb = true; const c = sndFrom(x, old); if (JSON.stringify(c) === JSON.stringify(cfg)) return; cfg = c; AsyncStorage.setItem(KEY, JSON.stringify(c)).catch(() => {}); },
  // fin du repos : vibration ; le son choisi en « Son + vibration » ; la voix annonce la série suivante si elle est allumée
  restEnd(alert: boolean, speech?: string) {
    if (cfg.off) return; if (cfg.restVib) vib('ok');
    if (!alert) return; void play(cfg.sound);
    if (cfg.voice && speech) setTimeout(() => say(speech), 650);
  },
  // un chiffre du décompte 5-4-3-2-1 : un bip (ou la voix qui compte) et une petite vibration
  countBeat(n: number, alert: boolean) {
    if (cfg.off) return; if (cfg.restVib) vib('light');
    if (!alert) return; if (cfg.voice) say(String(n)); else void play('decompte');
  },
  // série cochée : vibration (allumée au départ), petit son (éteint au départ)
  setDone() { if (cfg.off) return; if (cfg.setVib) vib('medium'); if (cfg.setSnd) void play('coche'); },
  // record battu (Réglages : son et vibration du record)
  record(big = false, old?: { snd?: boolean; vib?: boolean }) {
    if (cfg.off) return;
    const sn = fromWeb || !old ? cfg.recSnd : old.snd !== false, vb = fromWeb || !old ? cfg.recVib : old.vib !== false; // app web plus ancienne : ses réglages
    if (vb) { vib('ok'); if (big) setTimeout(() => vib('heavy'), 220); }
    if (sn) void play('record');
  },
  // objectif d'un chrono atteint : comme la fin du repos, sans voix
  ring(alert: boolean) { if (cfg.off) return; if (cfg.restVib) vib('ok'); if (alert) void play(cfg.sound); },
  // « ▶ » et changements dans Profil › Sons et vibrations (l'app web envoie ses réglages du moment)
  test(v: string, c?: unknown) {
    if (c) Feel.set(c);
    if (v === 'voice') say('Repos fini. Développé couché, série 3 : 87,5 kilos, 8 répétitions.');
    else if (v === 'count') { [5, 4, 3, 2, 1].forEach((n, k) => setTimeout(() => Feel.countBeat(n, cfg.alert === 'son'), k * 1000)); setTimeout(() => Feel.restEnd(cfg.alert === 'son'), 5000); }
    else void play(cfg.sound);
  },
};

// « Vibration des boutons » (Général) : mêmes fonctions qu'expo-haptics, rien si elle est éteinte ou si tout est coupé
const btn = () => !cfg.off && cfg.btnVib;
export const Haptics = {
  ImpactFeedbackStyle: H.ImpactFeedbackStyle,
  NotificationFeedbackType: H.NotificationFeedbackType,
  selectionAsync: () => (btn() ? H.selectionAsync() : Promise.resolve()),
  impactAsync: (s?: H.ImpactFeedbackStyle) => (btn() ? H.impactAsync(s) : Promise.resolve()),
  notificationAsync: (t?: H.NotificationFeedbackType) => (btn() ? H.notificationAsync(t) : Promise.resolve()),
};
