import { useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Chrono } from '@/data/chrono';
import { Feel } from '@/data/feel';
import { Rest, useRest } from '@/data/rest';
import { countShown } from '@/data/sons';
import { usePadH } from '@/screens/seance/numpad';
import { font, radius, space, type Tokens } from '@/theme';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Barre de repos (séance inspiré d'une autre appli, 06/12 ; avant : pilule d'autres applis) : gros temps, −15 s / +15 s / Passer.
// Affichée sur TOUS les onglets, juste au-dessus de la barre d'onglets (choix A de Vuthy, 29/11), au-dessus du pavé s'il est ouvert.
// Notification quand l'app est en arrière-plan (rest.ts). La cloche (son / vibration) est passée dans Profil › Réglages muscu
// « Fin du repos » (le même réglage, gardé) : la barre garde 3 boutons.
export function RestPill({ t, bottom }: { t: Tokens; bottom: number }) {
  const r = useRest(), ph = usePadH(), ch = useSyncExternalStore(Chrono.subscribe, Chrono.snap, Chrono.snap);
  if (!r.on || ch.run || ch.held) return null; // le chrono d'une série prend cette place (chrono-pill.tsx) : jamais deux chronos
  const pct = r.total ? Math.min(1, 1 - r.left / r.total) : 1;
  const bg = r.over ? t.fn.ok : t.roles.hero;
  // décompte 5-4-3-2-1 (Profil › Sons et vibrations, 19/12) : le chiffre en grand, qui grossit un instant à chaque seconde
  const cd = countShown(r.left, r.over, Feel.get());
  return (
    <View style={[s.wrap, { bottom: bottom + (ph ? ph - space[1] : 0), backgroundColor: bg }]} accessibilityLiveRegion="polite">
      <View style={[s.fill, { width: `${pct * 100}%`, backgroundColor: '#ffffff22' }]} />
      <View>
        <Text style={s.lab}>{r.over ? 'C’est reparti !' : 'Repos'}</Text>
        {cd
          ? <Animated.Text key={r.left} entering={ZoomIn.duration(220)} style={[s.time, s.big]} accessibilityLabel={`Repos, ${r.left} secondes`}>{r.left}</Animated.Text>
          : <Text style={s.time} accessibilityLabel={`Repos, ${r.left} secondes`}>{mmss(r.left)}</Text>}
      </View>
      <View style={{ flex: 1 }} />
      {!r.over && <Pressable style={s.btn} onPress={() => Rest.add(-15)} accessibilityRole="button" accessibilityLabel="Moins 15 secondes"><Text style={s.btnTxt}>−15 s</Text></Pressable>}
      {!r.over && <Pressable style={s.btn} onPress={() => Rest.add(15)} accessibilityRole="button" accessibilityLabel="Plus 15 secondes"><Text style={s.btnTxt}>+15 s</Text></Pressable>}
      <Pressable style={[s.btn, s.skip]} onPress={() => Rest.stop()} accessibilityRole="button" accessibilityLabel={r.over ? 'Fermer' : 'Passer le repos'}><Text style={[s.btnTxt, { color: bg }]}>{r.over ? 'OK' : 'Passer'}</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: space[3], right: space[3], borderRadius: radius.lg, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[4], paddingVertical: space[3], shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  lab: { color: '#ffffffcc', fontSize: font.sm },
  time: { color: '#fff', fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 38 },
  big: { fontSize: 46 }, // même hauteur de ligne : la barre ne bouge pas
  btn: { backgroundColor: '#ffffff26', borderRadius: radius.sm, paddingHorizontal: space[3], paddingVertical: space[2], minHeight: 44, justifyContent: 'center' },
  skip: { backgroundColor: '#fff' },
  btnTxt: { color: '#fff', fontSize: font.sm, fontWeight: '600' },
});
