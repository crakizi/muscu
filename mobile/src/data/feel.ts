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

import { makeDuck } from './duck';
import { SND0, sndFrom, type SndCfg, type SoundId, VOL } from './sons';

const KEY = 'muscu_snd';
let cfg: SndCfg = SND0, fromWeb = false;
// gardé sur l'appareil : les bons réglages dès le lancement, avant que l'app web soit prête
AsyncStorage.getItem(KEY).then(v => { if (v) cfg = sndFrom(JSON.parse(v)); }).catch(() => {});

const FILES: Record<SoundId | 'decompte' | 'coche' | 'record' | 'reposDebut', number> = {
  classique: require('../../assets/sounds/repos-fin.wav'), gong: require('../../assets/sounds/gong.wav'), cloche: require('../../assets/sounds/cloche.wav'),
  bip: require('../../assets/sounds/bip.wav'), carillon: require('../../assets/sounds/carillon.wav'), decompte: require('../../assets/sounds/decompte.wav'),
  coche: require('../../assets/sounds/coche.wav'), record: require('../../assets/sounds/record.wav'), reposDebut: require('../../assets/sounds/repos-debut.wav'),
};
type Snd = keyof typeof FILES;
const players: Partial<Record<Snd, AudioPlayer>> = {};
let mode = false;
// la musique baisse pendant `ms` (ou toute la phrase), puis reprend TOUJOURS son volume : règle dans duck.ts (testée)
const D = makeDuck({
  now: Date.now, later: (f, ms) => setTimeout(f, ms), cancel: t => clearTimeout(t as ReturnType<typeof setTimeout>),
  up: async () => { if (!mode) { await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }); mode = true; } await setIsAudioActiveAsync(true); },
  down: () => setIsAudioActiveAsync(false),
});
async function play(s: Snd, vol = VOL[cfg.vol], ms = 2000) {
  try {
    await D.need(ms);
    // keepAudioSessionActive : à la fin d'un son, expo-audio rendait la main tout seul ; la musique remontait puis rebaissait, et la voix
    // qui suit pouvait être coupée. C'est duck.ts qui décide du moment.
    const p = players[s] ?? (players[s] = createAudioPlayer(FILES[s], { keepAudioSessionActive: true }));
    p.volume = vol; await p.seekTo(0); p.play();
  } catch {}
}
let sayT: ReturnType<typeof setTimeout> | null = null, sayN = 0; // sayN : numéro de la dernière phrase demandée ou coupée
function say(txt: string) {
  const n = ++sayN, id = D.talk(), end = () => D.quiet(id); // phrase finie, coupée ou en erreur : la musique remonte
  D.need(1000).then(() => { if (n !== sayN) { end(); return; } Speech.speak(txt, { language: 'fr-FR', rate: 1.0, volume: VOL[cfg.vol], onDone: end, onStopped: end, onError: end }); }).catch(end);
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
    if (cfg.off) return; vib('ok');
    if (!alert) return; void play(cfg.sound);
    if (cfg.voice && speech) setTimeout(() => say(speech), 650);
  },
  // un chiffre du décompte 5-4-3-2-1 : un bip (ou la voix qui compte) et une petite vibration
  countBeat(n: number, alert: boolean) {
    if (cfg.off) return; vib('light');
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
  // minuteur effort / repos (24/12) : début d'une étape = vibration, son, puis la phrase ; la musique ne baisse qu'une seconde sans phrase
  timer(k: 'prep' | 'work' | 'rest' | 'end', phrase: string | null) {
    Feel.hush(); if (cfg.off) return;
    if (k === 'work') { vib('heavy'); setTimeout(() => vib('heavy'), 160); } else if (k === 'rest') vib('medium'); else if (k === 'end') vib('ok');
    const snd = cfg.alert === 'son' && k !== 'prep'; if (snd) void play(k === 'rest' ? 'reposDebut' : cfg.sound, VOL[cfg.vol], 1000);
    if (phrase) sayT = setTimeout(() => say(phrase), snd ? (k === 'rest' ? 320 : 600) : 60);
  },
  timerBeep() { if (cfg.off) return; vib('light'); if (cfg.alert === 'son') void play('decompte', VOL[cfg.vol], 1100); }, // 1,1 s : une seule baisse pour 3 bips
  // Passer, Pause, voix coupée : la phrase s'arrête net
  hush() { if (sayT) { clearTimeout(sayT); sayT = null; } sayN++; Speech.stop().catch(() => {}); },
  // objectif d'un chrono atteint : comme la fin du repos, sans voix
  ring(alert: boolean) { if (cfg.off) return; vib('ok'); if (alert) void play(cfg.sound); },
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
