import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { call, showLive } from '@/data/bridge';
import { navOnce } from '@/data/once';
import { clampDay, dayLabel, keyOf, parseDay, shiftDay } from '@/data/past-day';
import { font, radius, space, type Tokens, useTokens } from '@/theme';

type Info = { today: string; next: string | null; names: string[]; live: boolean };

// Parité web, lot 3 (17/12/2026), mêmes règles que la page web :
//  · « Changer la date » de la séance en cours (champ « Date » du web, sxMoveDay) : l'heure et la durée ne changent pas ;
//  · « Noter une séance passée » (pastGo, progres.js) : un jour (hier au départ, jamais plus tard qu'aujourd'hui) puis la séance,
//    qui s'ouvre à cette date avec sa durée habituelle.
export function JourSeance({ k }: { k: string | null }) {
  const t = useTokens('muscu');
  const [info, setInfo] = useState<Info | null>(null), [day, setDay] = useState<string | null>(k), [busy, setBusy] = useState(false);
  useEffect(() => { call<Info>('pastInfo').then(v => { setInfo(v); setDay(d => clampDay(d ?? shiftDay(v.today, -1), v.today)); }).catch(() => router.back()); }, []);
  if (!info || !day) return <View style={[s.center, { backgroundColor: t.page }]}><ActivityIndicator /></View>;
  const ko = (m: string) => { setBusy(false); Alert.alert('Date de la séance', m); };
  const save = () => { if (busy || !navOnce()) return; setBusy(true);
    call<boolean>('moveDay', day).then(ok => { if (!ok) { ko('Choisis aujourd’hui ou un jour passé.'); return; } Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); router.back(); }).catch(() => ko('Réessaie dans un instant.')); };
  const go = (n: string) => { if (busy || !navOnce()) return; setBusy(true);
    call<boolean>('pastGo', n, day).then(ok => { if (!ok) { ko('Cette séance n’a pas pu s’ouvrir à cette date.'); return; } Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); showLive(); router.back(); }).catch(() => ko('Réessaie dans un instant.')); };
  return (
    <ScrollView style={{ backgroundColor: t.page }} contentContainerStyle={s.wrap} bounces={false}>
      <Text style={[s.title, { color: t.text }]} accessibilityRole="header">{k ? 'Date de la séance' : 'Noter une séance passée'}</Text>
      {!k && info.live ? <Text style={[s.txt, { color: t.text }]}>Termine d’abord ta séance en cours.</Text> : <>
        <View style={[s.row, { backgroundColor: t.card }]}>
          <Text style={[s.lab, { color: t.text }]}>Jour <Text style={{ color: t.muted, fontWeight: '500' }}>· {dayLabel(day, info.today)}</Text></Text>
          <DateTimePicker value={parseDay(day)} maximumDate={parseDay(info.today)} mode="date" display="compact" locale="fr_FR" accentColor={t.accent}
            onValueChange={(_, d) => setDay(clampDay(keyOf(d), info.today))} />
        </View>
        {k ? <Btn t={t} label="Enregistrer" onPress={save} busy={busy} /> : <>
          <Text style={[s.sub, { color: t.muted }]}>Séance</Text>
          {info.names.map(n => (
            <Pressable key={n} onPress={() => go(n)} disabled={busy} style={[s.row, { backgroundColor: t.card, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button" accessibilityLabel={`Noter ${n}, ${dayLabel(day, info.today)}`}>
              <Text style={[s.lab, { color: t.text }]} numberOfLines={1}>{n}</Text>
              {n === info.next && <Text style={[s.next, { color: t.roles.hero, backgroundColor: t.roles.pastel }]}>prochaine</Text>}
              <Text style={{ color: t.muted, fontSize: font.lg }}>›</Text>
            </Pressable>
          ))}
        </>}
      </>}
      <Pressable onPress={() => { if (navOnce() && router.canGoBack()) router.back(); }} hitSlop={8} accessibilityRole="button"><Text style={[s.cancel, { color: t.accent }]}>Annuler</Text></Pressable>
    </ScrollView>
  );
}
function Btn({ t, label, onPress, busy }: { t: Tokens; label: string; onPress: () => void; busy: boolean }) {
  return <Pressable onPress={onPress} disabled={busy} style={[s.btn, { backgroundColor: t.action, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button"><Text style={[s.btnTxt, { color: t.onAction }]}>{label}</Text></Pressable>;
}

const s = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', minHeight: 260 },
  wrap: { padding: space[5], paddingTop: space[6], gap: space[2] },
  title: { fontSize: font.xxl, fontWeight: '800', marginBottom: space[2] }, txt: { fontSize: font.md, lineHeight: 21 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 52, borderRadius: radius.md, paddingHorizontal: space[4], paddingVertical: space[2] },
  lab: { flex: 1, fontSize: font.md, fontWeight: '700' }, sub: { fontSize: font.sm, fontWeight: '700', marginTop: space[2] },
  next: { fontSize: font.xs, fontWeight: '700', borderRadius: radius.pill, overflow: 'hidden', paddingHorizontal: space[2], paddingVertical: 3 },
  btn: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', marginTop: space[2] }, btnTxt: { fontSize: font.lg, fontWeight: '700' },
  cancel: { textAlign: 'center', fontSize: font.md, fontWeight: '600', paddingVertical: space[3] },
});
