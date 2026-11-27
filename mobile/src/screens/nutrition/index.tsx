import * as Haptics from 'expo-haptics';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ring, RingText } from '@/components/ring';
import { call } from '@/data/bridge';
import { addDays, dayLabel, type DayData, type Entry, r0, useDay } from '@/data/nutrition';
import { font, radius, space, useTokens, type Tokens } from '@/theme';

// Écran Nutrition natif (étape 3) : un but = voir ce qu'il reste à manger et ajouter un aliment.
// Visible : jour, anneaux « restant », ce qui a été mangé, « Ajouter ». Replié dans « Plus » : la version complète
// (IA « que manger ensuite », micro-nutriments, copier hier, favoris…), encore dans l'app web.
export function Nutrition() {
  const t = useTokens('nutrition');
  const [k, setK] = useState<string | null>(null);
  const { data, err } = useDay(k);
  const ins = useSafeAreaInsets();
  const key = data?.k || k;
  const more = () => ActionSheetIOS.showActionSheetWithOptions(
    { options: ['Version complète (IA, micro-nutriments, copier hier…)', 'Annuler'], cancelButtonIndex: 1 },
    i => { if (i === 0) { call('tab', 'today', key).catch(() => {}); router.back(); } });

  return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      <Stack.Screen options={{ title: data ? dayLabel(data.k, data.today) : 'Nutrition', headerShown: true, headerLargeTitle: true,
        headerStyle: { backgroundColor: t.page }, headerTintColor: t.accent, headerTitleStyle: { color: t.text }, headerLargeTitleStyle: { color: t.text }, headerShadowVisible: false, headerBackTitle: 'Retour',
        headerRight: () => <Pressable onPress={more} hitSlop={10} accessibilityLabel="Plus d’options"><Text style={{ color: t.accent, fontSize: font.md, fontWeight: '600' }}>Plus</Text></Pressable> }} />
      {!data ? (
        <View style={s.center}>{err ? <Text style={{ color: t.muted }}>{err}</Text> : <ActivityIndicator />}</View>
      ) : (
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[s.list, { paddingBottom: ins.bottom + 100 }]}>
          <DayBar data={data} t={t} onGo={d => setK(addDays(data.k, d))} onToday={() => setK(data.today)} />
          <Hero data={data} t={t} />
          <Eaten data={data} t={t} />
        </ScrollView>
      )}
      {data && (
        <Pressable onPress={() => router.push({ pathname: '/ajout', params: { k: data.k } })} style={[s.add, { bottom: ins.bottom + space[3], backgroundColor: t.action }]} accessibilityRole="button" accessibilityLabel="Ajouter un aliment">
          <Text style={[s.addTxt, { color: t.onAction }]}>+ Ajouter un aliment</Text>
        </Pressable>
      )}
    </View>
  );
}

function DayBar({ data, t, onGo, onToday }: { data: DayData; t: Tokens; onGo: (d: number) => void; onToday: () => void }) {
  return (
    <View style={s.dayBar}>
      <Pressable onPress={() => onGo(-1)} style={[s.dayBtn, { backgroundColor: t.card }]} accessibilityLabel="Jour précédent"><Text style={[s.dayArrow, { color: t.text }]}>‹</Text></Pressable>
      <View style={[s.pill, { backgroundColor: t.card }]}>
        <Text style={[s.pillTxt, { color: t.text }]}>{data.type.emoji} Jour {data.type.label.toLowerCase()} <Text style={{ color: t.muted }}>· {data.type.src}</Text></Text>
      </View>
      {data.k !== data.today && <Pressable onPress={onToday} style={[s.dayBtn, { backgroundColor: t.card, paddingHorizontal: space[3] }]}><Text style={[s.pillTxt, { color: t.accent }]}>Aujourd’hui</Text></Pressable>}
      <Pressable onPress={() => onGo(1)} style={[s.dayBtn, { backgroundColor: t.card }]} accessibilityLabel="Jour suivant"><Text style={[s.dayArrow, { color: t.text }]}>›</Text></Pressable>
    </View>
  );
}

// Carte principale (profonde) : kcal restantes + protéines, glucides, lipides
function Hero({ data, t }: { data: DayData; t: Tokens }) {
  const dark = t.page === '#0F1114';
  const on = t.onHero, sub = dark ? t.muted : '#FFFFFFBF', track = dark ? '#FFFFFF1A' : '#FFFFFF24';
  const mac = dark ? { p: t.fn.p, c: t.fn.c, f: t.fn.f } : { p: '#AFC0FF', c: '#F4C77A', f: '#D4BDF7' };
  const left = data.targets.kcal - data.totals.kcal;
  const M = (lab: string, v: number, goal: number, col: string) => {
    const l = goal - v;
    return (
      <View style={s.mac} key={lab} accessibilityLabel={`${lab} : ${r0(v)} sur ${r0(goal)} grammes`}>
        <Ring size={62} value={v} max={goal} color={col} track={track}>
          <Text style={[s.macVal, { color: on }]}>{l >= 0 ? r0(l) : '+' + r0(-l)}<Text style={s.macU}> g</Text></Text>
        </Ring>
        <Text style={[s.macLab, { color: on }]}><Text style={{ color: col }}>● </Text>{lab}</Text>
        <Text style={[s.macSub, { color: sub }]}>{r0(v)} / {r0(goal)} g</Text>
      </View>
    );
  };
  return (
    <View style={[s.hero, { backgroundColor: t.hero }]}>
      <View style={s.heroTop}>
        <Ring size={128} value={data.totals.kcal} max={data.targets.kcal} color={dark ? t.accent : t.roles.pastel} track={track}>
          <RingText big={String(r0(Math.abs(left)))} small={left >= 0 ? 'kcal restantes' : 'kcal en plus'} color={on} sub={sub} />
        </Ring>
        <View style={{ flex: 1, gap: space[1] }}>
          <Text style={[s.heroSub, { color: sub }]}>{r0(data.totals.kcal)} / {r0(data.targets.kcal)} kcal</Text>
          <View style={s.macs}>{M('Protéines', data.totals.p, data.targets.p, mac.p)}{M('Glucides', data.totals.c, data.targets.c, mac.c)}{M('Lipides', data.totals.f, data.targets.f, mac.f)}</View>
        </View>
      </View>
    </View>
  );
}

function Eaten({ data, t }: { data: DayData; t: Tokens }) {
  const groups = ['', ...data.meals].map(m => ({ m, list: data.entries.filter(e => (e.meal || '') === m).sort((a, b) => (b.t || 0) - (a.t || 0)) })).filter(g => g.list.length);
  const tap = (e: Entry) => ActionSheetIOS.showActionSheetWithOptions(
    { title: `${e.name} · ${r0(e.g)} g`, options: ['Changer la quantité', 'Supprimer', 'Annuler'], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
    i => {
      if (i === 0) Alert.prompt('Quantité (g)', e.name, [{ text: 'Annuler', style: 'cancel' }, { text: 'OK', onPress: (v?: string) => { const g = parseFloat(String(v).replace(',', '.')); if (g > 0) call('grams', data.k, e.id, g).catch(() => {}); } }], 'plain-text', String(r0(e.g)), 'decimal-pad');
      if (i === 1) { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); call('del', data.k, e.id).catch(() => {}); }
    });
  return (
    <View style={[s.card, { backgroundColor: t.card }]}>
      <Text style={[s.cardTitle, { color: t.text }]}>Mangé <Text style={{ color: t.muted, fontWeight: '400' }}>{r0(data.totals.kcal)} kcal</Text></Text>
      {!groups.length && <Text style={[s.empty, { color: t.muted }]}>{data.k > data.today ? 'Jour à venir : tu peux déjà prévoir tes repas.' : 'Rien pour l’instant.'}</Text>}
      {groups.map(g => (
        <View key={g.m || 'none'}>
          {groups.length > 1 || g.m ? <Text style={[s.meal, { color: t.accent }]}>{g.m || 'Sans repas'}</Text> : null}
          {g.list.map(e => (
            <Pressable key={e.id} onPress={() => tap(e)} style={[s.row, { borderColor: t.line }]} accessibilityLabel={`${e.name}, ${r0(e.g)} grammes, ${r0(e.kcal)} kilocalories. Toucher pour modifier`}>
              <View style={{ flex: 1 }}>
                <Text style={[s.rowName, { color: t.text }]} numberOfLines={1}>{e.name}</Text>
                <Text style={[s.rowSub, { color: t.muted }]}>{r0(e.g)} g · P {r0(e.p)} · G {r0(e.c)} · L {r0(e.f)}</Text>
              </View>
              <Text style={[s.rowKcal, { color: t.text }]}>{r0(e.kcal)}</Text>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: space[4], gap: space[3] },
  dayBar: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  dayBtn: { borderRadius: radius.pill, paddingHorizontal: space[4], paddingVertical: space[2] },
  dayArrow: { fontSize: 20, fontWeight: '600' },
  pill: { flex: 1, borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2] + 2, alignItems: 'center' },
  pillTxt: { fontSize: font.sm, fontWeight: '600' },
  hero: { borderRadius: radius.lg, padding: space[4] },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  heroSub: { fontSize: font.xs, textAlign: 'center' },
  macs: { flexDirection: 'row', justifyContent: 'space-between' },
  mac: { alignItems: 'center', flex: 1, gap: 2 },
  macVal: { fontSize: 14, fontWeight: '700' },
  macU: { fontSize: 10, fontWeight: '400' },
  macLab: { fontSize: 11, fontWeight: '600' },
  macSub: { fontSize: 10 },
  card: { borderRadius: radius.lg, padding: space[4] },
  cardTitle: { fontSize: font.lg, fontWeight: '700', marginBottom: space[1] },
  empty: { fontSize: font.sm, paddingVertical: space[2] },
  meal: { fontSize: font.xs, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderBottomWidth: StyleSheet.hairlineWidth },
  rowName: { fontSize: font.md, fontWeight: '500' },
  rowSub: { fontSize: font.xs, marginTop: 2 },
  rowKcal: { fontSize: font.md, fontWeight: '700', fontVariant: ['tabular-nums'] },
  add: { position: 'absolute', left: space[4], right: space[4], borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  addTxt: { fontSize: font.lg, fontWeight: '700' },
});
