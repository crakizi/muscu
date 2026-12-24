import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { clock, durTxt, title, view, type View as MnView } from '@/data/minuteur';
import { fitName, fitNum } from '@/data/minuteur-fit';
import { Mn, mnTap, useMn, useMnView, useMnVoice } from '@/data/minuteur-run';
import { Head, type MnColors, mnColors, Round, Sym } from '@/screens/minuteur/ui';
import { useTokens } from '@/theme';

const close = () => { if (router.canGoBack()) router.back(); };

// Écran « en cours » (planches 12 et 14, choisies par Vuthy le 24/12) : le fond se vide avec le temps, un chiffre géant, ce qui vient ensuite
// (le repos en petit, l'exercice en gros), Pause et Passer. Lisible de loin, téléphone posé par terre.
export function MinuteurRun() {
  const t = useTokens('muscu'), dark = useColorScheme() === 'dark', ins = useSafeAreaInsets(), { width: W, height: H } = useWindowDimensions();
  const s = useMn(), v = useMnView(), voix = useMnVoice(), [boxH, setBoxH] = useState(0);
  if (!s.run || !v) return null;
  const c = mnColors(t, dark, v.k), work = v.k === 'work', k = Math.min(1, W / 390, H / 800), named = s.run.cfg.ex.length > 0;
  const num = v.left < 60 ? String(v.left) : clock(v.left), size = fitNum(num, work ? (v.ex ? 262 : 300) : v.left <= 3 ? 330 : 270, W, boxH || 300);
  const last = v.next[1] === 'C\'est fini !', big = fitName(v.next[1], (work ? (last || named ? 38 : 30) : 54) * k, W - 48), backLap = s.back ? view(s.back, s.at).lap : 0;
  const btn = [r.btn, { minHeight: Math.max(62, Math.min(78, H * 0.092)) }];
  return (
    <View style={[r.page, { backgroundColor: c.fill, paddingTop: ins.top + 8, paddingBottom: Math.max(16, ins.bottom + 8) }]}>
      <StatusBar style={work || dark ? 'light' : 'dark'} />
      <Level v={v} at={s.at} color={c.gone} H={H} />
      <Head c={c} title={v.head} left={<Round c={c} name="chevron.down" alt="⌄" label="Réduire la séance" onPress={close} />}
        right={<Round c={c} name={voix ? 'speaker.wave.2.fill' : 'speaker.slash.fill'} alt={voix ? '🔊' : '🔇'} label={voix ? 'Voix allumée. Toucher pour la couper' : 'Voix coupée. Toucher pour l’allumer'} on={voix} onPress={() => { mnTap(); Mn.voice(); }} />} />
      <View style={r.segs} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {Array.from({ length: v.laps }, (_, i) => <View key={i} style={[r.seg, { backgroundColor: c.ac, opacity: i < v.lap ? 1 : 0.24 }]} />)}
      </View>
      <View style={r.under}><Text style={[r.underT, r.ttl, { color: c.ink }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>{title(s.run.cfg)}</Text><Text style={[r.underT, { color: c.ink }]} maxFontSizeMultiplier={1.2}>reste {clock(v.total)}</Text></View>
      <View style={[r.tag, { backgroundColor: c.ac, marginTop: Math.max(10, Math.min(22, H * 0.026)) }]}><Text style={[r.tagT, { color: c.onAc }]} allowFontScaling={false}>{v.tag}</Text></View>
      {s.back && (
        <Pressable onPress={() => { mnTap(); Mn.back(); }} style={[r.back, { backgroundColor: c.soft }]} accessibilityRole="button"><Text style={[r.backT, { color: c.ink }]} maxFontSizeMultiplier={1.3}>↩ Revenir {backLap ? `au tour ${backLap}` : 'au début'}</Text></Pressable>
      )}
      {!!v.ex && <Name txt={v.ex} size={fitName(v.ex, 50 * k, W - 48)} color={c.ink} style={r.name} />}
      <View style={r.box} onLayout={e => setBoxH(e.nativeEvent.layout.height)} pointerEvents="none">
        <Text style={[r.num, { fontSize: size, color: c.ink, letterSpacing: -0.024 * size, opacity: v.paused ? 0.45 : 1 }]} allowFontScaling={false} numberOfLines={1} accessibilityRole="timer" accessibilityLabel={durTxt(v.left)}>{num}</Text>
      </View>
      <View style={r.next}>
        <Text style={[r.nextS, { color: c.ink }]} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit>{v.next[0]}</Text>
        <Name txt={v.next[1]} size={big} color={c.ink} />
      </View>
      <View style={r.btns}>
        <Btn c={c} main style={[btn, r.wide]} ico={v.paused ? 'play.fill' : 'pause.fill'} alt={v.paused ? '▶' : '❙❙'} label={v.paused ? 'Reprendre' : 'Pause'} onPress={() => { mnTap(); if (v.paused) Mn.resume(); else Mn.pause(); }} />
        {v.paused ? <Btn c={c} style={btn} label="Terminer" onPress={() => { mnTap(); Mn.end(); }} /> : <Btn c={c} style={btn} ico="forward.end.fill" alt="⏭" label="Passer" onPress={() => { mnTap(); Mn.skip(); }} />}
      </View>
    </View>
  );
}

// le fond : la partie vidée descend sur toute l'étape, sur le fil de l'interface (aucun dessin React par image)
function Level({ v, at, color, H }: { v: MnView; at: number; color: string; H: number }) {
  const y = useSharedValue(-H), reduced = useReducedMotion(), { paused, i, sec, ms } = v;
  useEffect(() => {
    cancelAnimation(y); y.set(-H * (ms / (sec * 1000)));
    if (!paused) y.set(withTiming(0, { duration: ms, easing: reduced ? Easing.steps(20) : Easing.linear, reduceMotion: ReduceMotion.Never })); // c'est une information (temps restant), pas un effet
    // recalé seulement à un vrai changement (étape, pause, retour dans l'app : `at`), jamais à chaque seconde
  }, [i, paused, at, H, reduced, sec, y]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, st]} pointerEvents="none" />;
}
// nom : 2 lignes au plus, taille calculée avant (minuteur-fit.ts) ; adjustsFontSizeToFit : filet si la police diffère
const Name = ({ txt, size, color, style }: { txt: string; size: number; color: string; style?: object }) =>
  <Text style={[r.nameT, { fontSize: size, lineHeight: Math.round(size * 1.12), color }, style]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.5} allowFontScaling={false}>{txt}</Text>;

function Btn({ c, main, ico, alt = '', label, onPress, style }: { c: MnColors; main?: boolean; ico?: Parameters<typeof Sym>[0]['name']; alt?: string; label: string; onPress: () => void; style: object }) {
  const ink = main ? c.onAc : c.ink;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [style, { backgroundColor: main ? c.ac : c.soft, opacity: pressed ? 0.85 : 1 }]} accessibilityRole="button">
      {ico && <Sym name={ico} size={22} color={ink} alt={alt} />}
      <Text style={[r.btnT, { color: ink }]} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
    </Pressable>
  );
}

const r = StyleSheet.create({
  page: { flex: 1, overflow: 'hidden' },
  segs: { flexDirection: 'row', gap: 4, marginTop: 14, marginHorizontal: 26 }, seg: { flex: 1, height: 9, borderRadius: 5 },
  under: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 9, marginHorizontal: 26 }, ttl: { flex: 1, marginRight: 12 }, underT: { fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'], opacity: 0.86 },
  tag: { alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 18, borderRadius: 15 }, tagT: { fontSize: 25, fontWeight: '900', letterSpacing: 1.5 },
  back: { alignSelf: 'center', marginTop: 10, minHeight: 44, paddingHorizontal: 16, borderRadius: 16, justifyContent: 'center' }, backT: { fontSize: 15, fontWeight: '700' },
  name: { marginTop: 12, marginHorizontal: 18 }, nameT: { fontWeight: '800', letterSpacing: -0.5, textAlign: 'center' },
  // la ligne du chiffre est plus haute que sa place (vide au-dessus et au-dessous des chiffres) : elle déborde sans rien toucher
  box: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' }, num: { fontWeight: '900', fontVariant: ['tabular-nums'], flexShrink: 0 },
  next: { marginTop: 6, marginHorizontal: 18, marginBottom: 20, alignItems: 'center' }, nextS: { fontSize: 18, fontWeight: '600', opacity: 0.88, marginBottom: 3 },
  btns: { flexDirection: 'row', gap: 12, paddingHorizontal: 18 }, btn: { flex: 1, borderRadius: 24, borderCurve: 'continuous', flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  wide: { flex: 1.55 }, btnT: { fontSize: 20, fontWeight: '800', flexShrink: 1 },
});
