import { useEffect, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Chrono } from '@/data/chrono';
import { Feel } from '@/data/feel';
import { tr } from '@/data/i18n';
import { Rest, useRest } from '@/data/rest';
import { countShown } from '@/data/sons';
import { type Look, relief } from '@/screens/seance/look';
import { font, space } from '@/theme';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Barre de repos EN GRAND (lot 1 du 28/12, maquettes 4 et 10), seulement dans l'écran de la séance : « Repos », le chrono en très
// gros, −15 s, +15 s, Passer, et dessous « Ensuite : <l'exercice de la prochaine ligne à faire> ». Le fond se vide avec le temps.
// À la fin : « C'est reparti ! » et OK, comme la pastille. Sur les autres onglets et séance réduite : la pastille (rest-pill.tsx),
// inchangée. Jamais en même temps que le chrono d'une série (chrono-pill.tsx prend la place). Les trois petits points de la
// maquette sont pour plus tard (lot 4) : pas affichés.
export function RestBar({ L, bottom, next, onHeight }: { L: Look; bottom: number; next: string | null; onHeight: (h: number) => void }) {
  const r = useRest(), ch = useSyncExternalStore(Chrono.subscribe, Chrono.snap, Chrono.snap);
  const shown = r.on && !ch.run && !ch.held;
  useEffect(() => { if (!shown) onHeight(0); }, [shown, onHeight]); // barre fermée : la liste et le message « Annuler » redescendent
  if (!shown) return null;
  const left = r.total ? Math.max(0, Math.min(1, r.left / r.total)) : 0;
  const fg = r.over ? L.surFait : L.reposTexte;
  // décompte 5-4-3-2-1 (Profil › Sons et vibrations, 19/12) : le chiffre grossit un instant à chaque seconde
  const cd = countShown(r.left, r.over, Feel.get());
  return (
    <View onLayout={e => onHeight(Math.round(e.nativeEvent.layout.height))} style={[s.wrap, relief.repos(L), r.over && { backgroundColor: L.fait, borderColor: L.fait }, { bottom }]} accessibilityLiveRegion="polite">
      <View style={s.clip} pointerEvents="none">{!r.over && <View style={[s.fill, { width: `${left * 100}%`, backgroundColor: L.reposPlein }]} />}</View>
      <View style={s.top}>
        <View style={s.clock}>
          <Text style={[s.lab, { color: fg }]}>{r.over ? 'C’est reparti !' : 'Repos'}</Text>
          {cd
            ? <Animated.Text key={r.left} entering={ZoomIn.duration(220)} style={[s.time, { color: fg }]} accessibilityLabel={`Repos, ${r.left} secondes`}>{r.left}</Animated.Text>
            : <Text style={[s.time, { color: fg }]} numberOfLines={1} adjustsFontSizeToFit accessibilityRole="timer" accessibilityLabel={`Repos, ${r.left} secondes`}>{mmss(r.left)}</Text>}
        </View>
        {!r.over && <Pressable style={[s.btn, { backgroundColor: L.reposTouche }]} onPress={() => Rest.add(-15)} accessibilityRole="button" accessibilityLabel="Moins 15 secondes"><Text style={[s.btnTxt, { color: L.reposTexte }]}>−15 s</Text></Pressable>}
        {!r.over && <Pressable style={[s.btn, { backgroundColor: L.reposTouche }]} onPress={() => Rest.add(15)} accessibilityRole="button" accessibilityLabel="Plus 15 secondes"><Text style={[s.btnTxt, { color: L.reposTexte }]}>+15 s</Text></Pressable>}
        <Pressable style={[s.btn, { backgroundColor: L.reposBoutonBas }]} onPress={() => Rest.stop()} accessibilityRole="button" accessibilityLabel={r.over ? 'Fermer' : 'Passer le repos'}>
          <Text style={[s.btnTxt, s.skipTxt, { color: L.surReposBouton }]}>{r.over ? 'OK' : 'Passer'}</Text>
        </Pressable>
      </View>
      {!!next && (
        <View style={[s.next, { borderTopColor: L.reposTrait }]}>
          <Text style={[s.nextTxt, { color: fg }]} numberOfLines={1}>{tr('Ensuite :')} <Text style={s.nextName}>{next}</Text></Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: space[3], right: space[3], borderRadius: 26, paddingHorizontal: space[4], paddingTop: space[3], paddingBottom: space[3] },
  clip: { ...StyleSheet.absoluteFill, borderRadius: 25, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  clock: { flex: 1, minWidth: 0 },
  lab: { fontSize: font.md, opacity: 0.85 },
  time: { fontSize: 56, fontWeight: '900', fontVariant: ['tabular-nums'], lineHeight: 60, letterSpacing: -1 },
  btn: { borderRadius: 14, paddingHorizontal: space[3], minHeight: 52, minWidth: 58, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { fontSize: font.md, fontWeight: '700' },
  skipTxt: { fontWeight: '800' },
  next: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: space[3], paddingTop: space[3] },
  nextTxt: { fontSize: font.md },
  nextName: { fontWeight: '800' },
});
