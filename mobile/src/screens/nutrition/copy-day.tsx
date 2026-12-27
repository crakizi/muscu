import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { call } from '@/data/bridge';
import { copyButton, copyTotal, entrySub, type CopyInfo } from '@/data/journal';
import { addDays, dayLabel, r0 } from '@/data/nutrition';
import { navOnce } from '@/data/once';
import { askDup } from '@/screens/nutrition/frigo-dup';
import { font, radius, space, useTokens } from '@/theme';

// Copier hier (lot L5) : un but = remettre ce qu'on a mangé un autre jour. La liste d'hier, tout coché, le total, un bouton.
// ‹ › pour prendre un autre jour (jamais le jour où l'on copie). Copie + retrait du frigo : moteur du web (copyGo → entriesConsume).
export function CopyDay({ to }: { to: string }) {
  const t = useTokens('nutrition');
  const [from, setFrom] = useState(addDays(to, -1));
  const [d, setD] = useState<CopyInfo | null>(null);
  const [sel, setSel] = useState<boolean[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    call<CopyInfo>('copyInfo', from, to).then(v => { if (!live) return; setD(v); setSel(v.entries.map(() => true)); }).catch(() => router.back());
    return () => { live = false; };
  }, [from, to]);
  if (!d) return <View style={[s.center, { backgroundColor: t.page }]}><ActivityIndicator /></View>;
  const tot = copyTotal(d.entries, sel);
  const next = addDays(from, 1), canNext = next !== to && next <= d.today;
  const go = () => {
    if (busy || !tot.n) return; setBusy(true);
    call<{ n: number; fridge: number; dup?: string[] }>('copyGo', from, to, tot.idx)
      .then(r => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); askDup(r.dup, () => router.back()); })
      .catch(e => { setBusy(false); Alert.alert('Copie impossible', e instanceof Error ? e.message : String(e)); });
  };
  const lab = (k: string) => { const x = dayLabel(k, d.today); return x.charAt(0).toUpperCase() + x.slice(1); };
  return (
    <ScrollView style={{ backgroundColor: t.page }} contentContainerStyle={s.wrap} bounces={false}>
      <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Copier un jour</Text>
      <View style={s.dayBar}>
        <Pressable onPress={() => setFrom(addDays(from, -1))} style={[s.dayBtn, { backgroundColor: t.card }]} accessibilityLabel="Jour d’avant"><Text style={[s.arrow, { color: t.text }]}>‹</Text></Pressable>
        <Text style={[s.day, { color: t.text }]} numberOfLines={1}>{lab(from)} <Text style={{ color: t.muted, fontWeight: '500' }}>→ {dayLabel(to, d.today).toLowerCase()}</Text></Text>
        <Pressable onPress={() => canNext && setFrom(next)} disabled={!canNext} style={[s.dayBtn, { backgroundColor: t.card, opacity: canNext ? 1 : 0.35 }]} accessibilityLabel="Jour d’après"><Text style={[s.arrow, { color: t.text }]}>›</Text></Pressable>
      </View>
      {!d.entries.length ? <Text style={[s.empty, { color: t.muted }]}>Rien de noté ce jour-là.</Text> : (
        <View style={[s.list, { backgroundColor: t.card }]}>
          {d.entries.map((e, i) => (
            <Pressable key={e.i} onPress={() => { Haptics.selectionAsync(); setSel(x => x.map((v, j) => j === i ? !v : v)); }}
              style={[s.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }]}
              accessibilityRole="checkbox" accessibilityState={{ checked: !!sel[i] }} accessibilityLabel={`${e.name}, ${entrySub(e)}, ${r0(e.kcal)} kilocalories`}>
              <View style={[s.box, sel[i] ? { backgroundColor: t.action, borderColor: t.action } : { borderColor: t.muted }]}>{sel[i] && <Text style={[s.tick, { color: t.onAction }]}>✓</Text>}</View>
              <View style={{ flex: 1 }}>
                <Text style={[s.name, { color: t.text }]} numberOfLines={1}>{e.name}</Text>
                <Text style={[s.sub, { color: t.muted }]} numberOfLines={1}>{entrySub(e)}</Text>
              </View>
              <Text style={[s.kcal, { color: t.text }]}>{r0(e.kcal)}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {!!d.entries.length && <Text style={[s.note, { color: t.muted }]}>Ce qui est dans ton frigo en sera retiré.</Text>}
      {!!d.entries.length && (
        <Pressable onPress={go} disabled={busy || !tot.n} style={[s.btn, { backgroundColor: t.action, opacity: busy || !tot.n ? 0.5 : 1 }]} accessibilityRole="button">
          <Text style={[s.btnTxt, { color: t.onAction }]}>{copyButton(tot.n, tot.kcal)}</Text>
        </Pressable>
      )}
      <Pressable onPress={() => { if (navOnce() && router.canGoBack()) router.back(); }} hitSlop={8} accessibilityRole="button"><Text style={[s.cancel, { color: t.accent }]}>Annuler</Text></Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', minHeight: 260 },
  wrap: { padding: space[5], paddingTop: space[6], gap: space[2] },
  title: { fontSize: font.xxl, fontWeight: '800', marginBottom: space[1] },
  dayBar: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginBottom: space[1] },
  dayBtn: { borderRadius: radius.pill, paddingHorizontal: space[4], paddingVertical: space[1] },
  arrow: { fontSize: 22, fontWeight: '600' },
  day: { flex: 1, textAlign: 'center', fontSize: font.md, fontWeight: '700' },
  empty: { fontSize: font.sm, paddingVertical: space[4], textAlign: 'center' },
  list: { borderRadius: radius.md, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 52, paddingHorizontal: space[4], paddingVertical: space[2] },
  box: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tick: { fontSize: 14, fontWeight: '800' },
  name: { fontSize: font.md, fontWeight: '600' },
  sub: { fontSize: font.xs, marginTop: 2 },
  kcal: { fontSize: font.md, fontWeight: '700', fontVariant: ['tabular-nums'] },
  note: { fontSize: font.xs },
  btn: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', marginTop: space[1] },
  btnTxt: { fontSize: font.lg, fontWeight: '700' },
  cancel: { textAlign: 'center', fontSize: font.md, fontWeight: '600', paddingVertical: space[3] },
});
