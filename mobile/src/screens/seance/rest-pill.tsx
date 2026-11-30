import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Rest, useRest } from '@/data/rest';
import { font, radius, space, type Tokens } from '@/theme';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Pilule de repos (idée Liftin' / Strong) : grand compte à rebours, ±15 s, cloche, fermer.
// Affichée sur TOUS les onglets, juste au-dessus de la barre d'onglets (choix A de Vuthy, 29/11).
// Cloche : son + notifications (allumée) ou vibration seulement (barrée) ; le choix est gardé.
export function RestPill({ t, bottom }: { t: Tokens; bottom: number }) {
  const r = useRest();
  if (!r.on) return null;
  const pct = r.total ? Math.min(1, 1 - r.left / r.total) : 1;
  const bg = r.over ? t.fn.ok : t.roles.hero;
  return (
    <View style={[s.wrap, { bottom, backgroundColor: bg }]} accessibilityLiveRegion="polite">
      <View style={[s.fill, { width: `${pct * 100}%`, backgroundColor: '#ffffff22' }]} />
      <Text style={s.lab}>{r.over ? 'C’est reparti !' : 'Repos'}</Text>
      <Text style={s.time} accessibilityLabel={`Repos, ${r.left} secondes`}>{mmss(r.left)}</Text>
      <View style={{ flex: 1 }} />
      {!r.over && <Pressable style={s.btn} onPress={() => Rest.add(-15)} accessibilityRole="button" accessibilityLabel="Moins 15 secondes"><Text style={s.btnTxt}>−15 s</Text></Pressable>}
      {!r.over && <Pressable style={s.btn} onPress={() => Rest.add(15)} accessibilityRole="button" accessibilityLabel="Plus 15 secondes"><Text style={s.btnTxt}>+15 s</Text></Pressable>}
      {!r.over && (
        <Pressable style={[s.btn, !r.alert && s.btnOff]} onPress={() => Rest.toggleAlert()} accessibilityRole="switch" accessibilityState={{ checked: r.alert }}
          accessibilityLabel={r.alert ? 'Son et notification activés. Toucher pour garder seulement la vibration' : 'Vibration seulement. Toucher pour remettre le son et la notification'}>
          <SymbolView name={r.alert ? 'bell.fill' : 'bell.slash.fill'} size={16} tintColor="#fff" fallback={<Text style={s.btnTxt}>{r.alert ? '🔔' : '🔕'}</Text>} />
        </Pressable>
      )}
      <Pressable style={s.btn} onPress={() => Rest.stop()} accessibilityRole="button" accessibilityLabel="Fermer le minuteur"><Text style={s.btnTxt}>✕</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: space[3], right: space[3], borderRadius: radius.lg, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[4], paddingVertical: space[3], shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  lab: { color: '#ffffffcc', fontSize: font.sm },
  time: { color: '#fff', fontSize: 26, fontWeight: '700', fontVariant: ['tabular-nums'] },
  btn: { backgroundColor: '#ffffff26', borderRadius: radius.sm, paddingHorizontal: space[3], paddingVertical: space[2], minHeight: 34, justifyContent: 'center' },
  btnOff: { backgroundColor: '#ffffff40' },
  btnTxt: { color: '#fff', fontSize: font.sm, fontWeight: '600' },
});
