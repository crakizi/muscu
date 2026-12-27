import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { call } from '@/data/bridge';
import { dayRows, dayTypeNote, type DayTypes } from '@/data/journal';
import { dayLabel } from '@/data/nutrition';
import { navOnce } from '@/data/once';
import { font, radius, space, useTokens } from '@/theme';

// Type du jour (lot L5) : un but = dire quel jour c'est. « Auto » (ce que l'app déduit : séance faite, sport noté, semaine type)
// puis les 4 types ; toucher une ligne enregistre et ferme. Même choix que la pastille du web (dtSet, nutri2.js).
export function DayType({ k }: { k: string }) {
  const t = useTokens('nutrition');
  const [d, setD] = useState<DayTypes | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { call<DayTypes | null>('dayTypes', k).then(v => { if (v) setD(v); else router.back(); }).catch(() => router.back()); }, [k]);
  if (!d) return <View style={[s.center, { backgroundColor: t.page }]}><ActivityIndicator /></View>;
  const pick = (v: string) => {
    if (busy) return; setBusy(true);
    Haptics.selectionAsync();
    call<boolean>('dtSet', d.k, v).catch(() => {}).finally(() => router.back());
  };
  return (
    <ScrollView style={{ backgroundColor: t.page }} contentContainerStyle={s.wrap} bounces={false}>
      <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Type du jour</Text>
      <Text style={[s.sub, { color: t.muted }]}>{dayLabel(d.k, d.today)}</Text>
      <View style={[s.list, { backgroundColor: t.card }]}>
        {dayRows(d).map((r, i) => (
          <Pressable key={r.v || 'auto'} onPress={() => pick(r.v)} disabled={busy} style={[s.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }]}
            accessibilityRole="button" accessibilityState={{ selected: r.on }} accessibilityLabel={`${r.title}${r.sub ? ', ' + r.sub : ''}${r.on ? ', choisi' : ''}`}>
            <View style={{ flex: 1 }}>
              <Text style={[s.lab, { color: t.text }]}>{r.title}</Text>
              {!!r.sub && <Text style={[s.rowSub, { color: t.muted }]}>{r.sub}</Text>}
            </View>
            {r.on && <Text style={[s.check, { color: t.accent }]}>✓</Text>}
          </Pressable>
        ))}
      </View>
      <Text style={[s.note, { color: t.muted }]}>{dayTypeNote(d)}</Text>
      <Pressable onPress={() => { if (navOnce() && router.canGoBack()) router.back(); }} hitSlop={8} accessibilityRole="button"><Text style={[s.cancel, { color: t.accent }]}>Annuler</Text></Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', minHeight: 260 },
  wrap: { padding: space[5], paddingTop: space[6], gap: space[2] },
  title: { fontSize: font.xxl, fontWeight: '800' },
  sub: { fontSize: font.sm, marginBottom: space[2] },
  list: { borderRadius: radius.md, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 52, paddingHorizontal: space[4], paddingVertical: space[2] },
  lab: { fontSize: font.md, fontWeight: '700' },
  rowSub: { fontSize: font.xs, marginTop: 2 },
  check: { fontSize: font.lg, fontWeight: '800' },
  note: { fontSize: font.xs, lineHeight: 17, marginTop: space[1] },
  cancel: { textAlign: 'center', fontSize: font.md, fontWeight: '600', paddingVertical: space[3] },
});
