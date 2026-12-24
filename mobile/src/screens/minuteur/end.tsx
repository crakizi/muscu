import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, useColorScheme, View, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { clock, kcalTxt, SPORTS } from '@/data/minuteur';
import { Mn, mnTap, useMn } from '@/data/minuteur-run';
import { Main, mnColors, Sym } from '@/screens/minuteur/ui';
import { fn, useTokens } from '@/theme';

const pad = (n: number) => String(n).padStart(2, '0');
const close = () => { if (router.canGoBack()) router.back(); };

// Fin (planche 5) : déjà noté, on dit où ; « Ne pas garder » l'enlève. Moins d'une minute d'effort : rien n'est noté.
export function MinuteurEnd() {
  const t = useTokens('muscu'), dark = useColorScheme() === 'dark', ins = useSafeAreaInsets(), { run, act, noted, at } = useMn(), c = mnColors(t, dark, null);
  if (!run || run.over == null) return null;
  const n = SPORTS[run.cfg.sport].label, d = new Date(run.over), today = d.toDateString() === new Date(at).toDateString();
  const kc = act && !noted?.inW ? kcalTxt(act.kcal).replace(' kcal', '') : '', day = today ? 'aujourd’hui' : `le ${d.getDate()}/${pad(d.getMonth() + 1)}`;
  const cell = (v: string, l: string) => <View key={l} style={e.cell}><Text style={e.cellV} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{v}</Text><Text style={[e.cellL, { color: t.roles.pastel }]} maxFontSizeMultiplier={1.2}>{l}</Text></View>;
  const info = noted?.inW ? ['Avec ta séance de muscu', 'Ses calories le comptent déjà'] : noted?.cardio ? ['Jour cardio', 'Pris en compte dans Nutrition'] : null;
  return (
    <View style={[e.page, { backgroundColor: t.page, paddingTop: ins.top + 8, paddingBottom: Math.max(16, ins.bottom + 8) }]}>
      <ScrollView contentContainerStyle={e.body}>
        {act ? (<>
          <View style={[e.ok, { backgroundColor: fn.light.ok }]}><Sym name="checkmark" size={44} color="#fff" alt="✓" /></View>
          <Text style={[e.h, { color: t.text }]} accessibilityRole="header">{n} terminé</Text>
          <Text style={[e.p, { color: t.muted }]}>Noté {day} à {d.getHours()} h {pad(d.getMinutes())}</Text>
          <View style={[e.sum, { backgroundColor: t.roles.hero }]}>{cell(clock(act.sec), 'durée')}{cell(String(act.laps), act.laps > 1 ? 'tours' : 'tour')}{!!kc && cell(kc, 'kcal')}</View>
          {info && <View style={[e.card, { backgroundColor: t.card }]}><View style={e.grow}><Text style={[e.cardT, { color: t.text }]}>{info[0]}</Text><Text style={[e.cardS, { color: t.muted }]}>{info[1]}</Text></View><Sym name="checkmark" size={20} color={t.fn.ok} alt="✓" /></View>}
        </>) : (<>
          <Text style={[e.h, { color: t.text }]} accessibilityRole="header">{n} arrêté</Text>
          <Text style={[e.p, { color: t.muted }]}>Moins d’une minute d’effort : rien n’est noté.</Text>
        </>)}
      </ScrollView>
      <View style={e.foot}>
        <Main c={c} onPress={() => { mnTap(); close(); }}>OK</Main>
        {act && <Pressable onPress={() => { mnTap(); close(); Mn.drop(); }} style={e.drop} accessibilityRole="button"><Text style={[e.dropT, { color: t.muted }]}>Ne pas garder</Text></Pressable>}
      </View>
    </View>
  );
}

const e = StyleSheet.create({
  page: { flex: 1 }, body: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 }, grow: { flex: 1 },
  ok: { width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center' },
  h: { marginTop: 22, marginBottom: 6, fontSize: 36, fontWeight: '800', letterSpacing: -0.5, textAlign: 'center' }, p: { fontSize: 17, fontWeight: '600', textAlign: 'center', marginBottom: 24 },
  sum: { alignSelf: 'stretch', flexDirection: 'row', borderRadius: 24, borderCurve: 'continuous', paddingVertical: 22, paddingHorizontal: 8 }, cell: { flex: 1, alignItems: 'center' },
  cellV: { color: '#fff', fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] }, cellL: { fontSize: 15, fontWeight: '700' },
  card: { alignSelf: 'stretch', marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, borderCurve: 'continuous', paddingVertical: 14, paddingHorizontal: 16 }, cardT: { fontSize: 17, fontWeight: '700' }, cardS: { fontSize: 14 },
  foot: { paddingHorizontal: 18, paddingTop: 8 }, drop: { minHeight: 48, alignItems: 'center', justifyContent: 'center' }, dropT: { fontSize: 17, fontWeight: '700' },
});
