import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { openLive } from '@/data/bridge';
import { Chrono, ChronoBar, clockTxt } from '@/data/chrono';
import { usePadH } from '@/screens/seance/numpad';
import { font, radius, space, type Tokens } from '@/theme';

// Chrono d'une série en durée (gainage…) dans la barre du bas (choix B de Vuthy, 17/12) : à la même place et avec le même look
// que la barre de repos, jamais les deux en même temps. Après « Fini », la série est notée et la même place passe au repos.
// En marche : ■ (arrêter, le temps reste dans la ligne) et « Fini ». Arrêté : ▶ (reprendre de là), « Zéro » et « Fini ».
// Séance réduite ou autre onglet : le temps et « Voir », qui rouvre la séance.
export function ChronoPill({ t, bottom }: { t: Tokens; bottom: number }) {
  const st = useSyncExternalStore(Chrono.subscribe, Chrono.snap, Chrono.snap);
  const bs = useSyncExternalStore(ChronoBar.subscribe, ChronoBar.get, ChronoBar.get), a = bs.acts;
  const ph = usePadH(), [now, setNow] = useState(() => Date.now());
  const run = st.run, held = st.held, on = !!run;
  useEffect(() => { if (!on) return; const iv = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(iv); }, [on, run?.key]);
  if (!run && !held) return null;
  const sec = run ? Chrono.elapsed(run.key, now) : held!.sec, goal = (run ?? held)!.goal, hit = !!goal && sec >= goal;
  // les actions sont relues au moment du toucher : celles gardées au dernier dessin peuvent dater d'avant ■ (et noter l'objectif au lieu du temps)
  const tap = (k: 'pause' | 'resume' | 'finish' | 'reset') => () => { const x = ChronoBar.get().acts; if (!x) return; Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); x[k](); };
  const bg = hit ? t.fn.ok : t.roles.hero;
  // ligne du haut : l'exercice et la série (coupée si trop longue) ; l'objectif et « arrêté » vont à côté du temps, toujours lisibles
  const sub = a?.label || bs.label || 'Série en cours', side = `${goal ? `/ ${clockTxt(goal)}` : ''}${on ? '' : `${goal ? ' · ' : ''}arrêté`}`;
  return (
    <View style={[s.wrap, { bottom: bottom + (ph ? ph - space[1] : 0), backgroundColor: bg }]} accessibilityLiveRegion="polite">
      {!!goal && <View style={[s.fill, { width: `${Math.min(1, sec / goal) * 100}%`, backgroundColor: '#ffffff22' }]} />}
      <View style={{ flex: 1 }}>
        <Text style={s.lab} numberOfLines={1}>{sub}</Text>
        <View style={s.row}>
          <Text style={s.time} accessibilityRole="timer" accessibilityLabel={`Chrono, ${sec} secondes${goal ? `, objectif ${goal} secondes` : ''}${on ? '' : ', arrêté'}`}>{clockTxt(sec)}</Text>
          {!!side && <Text style={s.side} numberOfLines={1} importantForAccessibility="no">{side}</Text>}
        </View>
      </View>
      {!a ? (
        <Pressable style={[s.btn, s.main]} onPress={() => openLive()} accessibilityRole="button" accessibilityLabel="Voir la séance"><Text style={[s.btnTxt, { color: bg }]}>Voir</Text></Pressable>
      ) : (<>
        {on
          ? <Pressable style={s.btn} onPress={tap('pause')} accessibilityRole="button" accessibilityLabel="Arrêter le chrono, le temps reste dans la ligne"><Text style={s.btnTxt}>■</Text></Pressable>
          : <Pressable style={s.btn} onPress={tap('resume')} accessibilityRole="button" accessibilityLabel="Reprendre le chrono"><Text style={s.btnTxt}>▶</Text></Pressable>}
        {!on && <Pressable style={s.btn} onPress={tap('reset')} accessibilityRole="button" accessibilityLabel="Repartir de zéro"><Text style={s.btnTxt}>Zéro</Text></Pressable>}
        <Pressable style={[s.btn, s.main]} onPress={tap('finish')} accessibilityRole="button" accessibilityLabel="Fini : noter ce temps et passer au repos"><Text style={[s.btnTxt, { color: bg }]}>Fini</Text></Pressable>
      </>)}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: space[3], right: space[3], borderRadius: radius.lg, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[4], paddingVertical: space[3], shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  lab: { color: '#ffffffcc', fontSize: font.sm },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: space[2] },
  side: { color: '#ffffffcc', fontSize: font.sm, fontWeight: '600', flexShrink: 1 },
  time: { color: '#fff', fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 38 },
  btn: { backgroundColor: '#ffffff26', borderRadius: radius.sm, paddingHorizontal: space[3], paddingVertical: space[2], minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  main: { backgroundColor: '#fff' },
  btnTxt: { color: '#fff', fontSize: font.sm, fontWeight: '600' },
});
