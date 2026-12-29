import { router } from 'expo-router';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DayRecords } from '@/data/record-fx';
import { VoiceOffer } from '@/screens/voix';
import { recGap, recSet, REC_WHY, shortDate } from '@/data/records-live';
import { font, radius, space, useTokens } from '@/theme';

// « Records du jour » (fin de séance, maquette validée par Vuthy le 06/12) : chaque record avant → après, avec son type en clair ;
// 🥇 = record de tous les temps, 🥈 = meilleur de l'année (12 derniers mois). Calculé juste avant de terminer (src/data/records-live.ts).
export function RecordsJour() {
  const t = useTokens('muscu'), ins = useSafeAreaInsets(), d = DayRecords.get();
  const close = () => { const back = d?.back; DayRecords.set(null); if (router.canGoBack()) router.back(); if (!back) VoiceOffer.next(); };
  if (!d || !d.recs.length) return <View style={{ flex: 1, backgroundColor: t.page }} />;
  const gold = d.recs.filter(r => r.medal === 'gold').length, silver = d.recs.length - gold;
  const share = () => Share.share({ message: `Records du jour (${d.name}) 🏆\n` + d.recs.map(r => `${r.medal === 'gold' ? '🥇' : '🥈'} ${r.name} · ${r.label} : ${recSet(r.after, r.mt)}`).join('\n') }).catch(() => {});
  return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      <ScrollView contentContainerStyle={[s.wrap, { paddingBottom: ins.bottom + 120 }]}>
        <Text style={[s.sup, { color: t.fn.record }]}>{d.name.toUpperCase()}</Text>
        <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Records du jour</Text>
        <Text style={[s.meta, { color: t.muted }]}>{gold ? `🥇 ${gold} de tous les temps` : ''}{gold && silver ? ' · ' : ''}{silver ? `🥈 ${silver} meilleur${silver > 1 ? 's' : ''} de l’année` : ''}</Text>
        {d.recs.map((r, k) => {
          const gap = recGap(r.kind, r.before, r.after);
          return (
            <View key={k} style={[s.card, { backgroundColor: t.card }]} accessible
              accessibilityLabel={`${r.medal === 'gold' ? 'Record de tous les temps' : 'Meilleur de l’année'} : ${r.name}, ${r.label}. ${r.before ? `Avant ${recSet(r.before, r.mt)}, ` : ''}maintenant ${recSet(r.after, r.mt)}. ${gap}`}>
              <View style={s.row}>
                <Text style={s.medal}>{r.medal === 'gold' ? '🥇' : '🥈'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[s.name, { color: t.text }]}>{r.name}</Text>
                  <Text style={[s.kind, { color: t.muted }]}>{r.label} · {r.medal === 'gold' ? 'tous les temps' : 'meilleur de l’année'}</Text>
                </View>
              </View>
              <View style={s.ba}>
                <View style={s.baCol}><Text style={[s.baK, { color: t.muted }]}>AVANT</Text><Text style={[s.baV, { color: t.muted }]}>{r.before ? recSet(r.before, r.mt) : '—'}</Text>
                  {!!r.before && <Text style={[s.baD, { color: t.muted }]}>{shortDate(r.before.d)}</Text>}</View>
                <Text style={[s.arrow, { color: t.muted }]}>→</Text>
                <View style={s.baCol}><Text style={[s.baK, { color: t.muted }]}>APRÈS</Text><Text style={[s.baV, { color: t.text }]}>{recSet(r.after, r.mt)}</Text>
                  {/* l'écart sous « après » (le nom de l'exercice garde toute la largeur) ; vert = mieux, jamais de rouge */}
                  {gap ? <Text style={[s.gap, { color: t.fn.ok }]}>{gap}</Text> : <Text style={[s.baD, { color: t.muted }]}>aujourd’hui</Text>}</View>
              </View>
              <Text style={[s.why, { color: t.muted }]}>{REC_WHY[r.kind]}</Text>
            </View>
          );
        })}
      </ScrollView>
      <View style={[s.foot, { paddingBottom: ins.bottom + space[3], backgroundColor: t.page }]}>
        <Pressable onPress={close} style={[s.btn, { backgroundColor: t.action }]} accessibilityRole="button"><Text style={[s.btnT, { color: t.onAction }]}>{d.back ? 'Fermer' : 'Continuer'}</Text></Pressable>
        {!d.back && <Pressable onPress={share} style={[s.btn, { backgroundColor: t.sunken }]} accessibilityRole="button"><Text style={[s.btnT, { color: t.text }]}>Partager</Text></Pressable>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { padding: space[5], paddingTop: space[6], gap: space[3] },
  sup: { fontSize: font.xs, fontWeight: '800', letterSpacing: 1 },
  title: { fontSize: font.xxl, fontWeight: '900', marginTop: -space[2] },
  meta: { fontSize: font.sm, marginTop: -space[2] },
  card: { borderRadius: radius.lg, padding: space[4], gap: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  medal: { fontSize: 30 },
  name: { fontSize: font.lg, fontWeight: '800' }, kind: { fontSize: font.sm },
  gap: { fontSize: font.sm, fontWeight: '800' },
  ba: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  baCol: { flex: 1 }, baK: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 }, baV: { fontSize: font.xl, fontWeight: '800' }, baD: { fontSize: font.xs },
  arrow: { fontSize: font.xl },
  why: { fontSize: font.sm },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: space[3], paddingHorizontal: space[5], paddingTop: space[3] },
  btn: { flex: 1, borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center' }, btnT: { fontSize: font.lg, fontWeight: '800' },
});
