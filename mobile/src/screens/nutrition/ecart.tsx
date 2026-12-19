import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ecAnswer, ecStop, type EcOffer, type EcPlan } from '@/data/ecart';
import { font, palette, radius, space, type Tokens } from '@/theme';

// Lisser un écart (Nutrition, nuit du 19/12, décision de Vuthy : Q53 B · Q54 +300 kcal · Q55) : cartes du Journal natif.
// Le lendemain matin, en haut : « Hier : +850 kcal » + « Répartir » / « Non merci » (une seule fois par écart).
// Pendant le lissage, sous la grande carte : « Écart lissé · jour 1 sur 3 », ce qui reste, « Arrêter ».
// Textes et calculs : ceux du web (ecart.js, par le pont). Jamais de rouge, aucun mot qui juge.
const isDark = (t: Tokens) => t.page === '#0F1114';

export function EcartOffer({ o, t }: { o: EcOffer; t: Tokens }) {
  const [busy, setBusy] = useState(false);
  const dark = isDark(t);
  const go = (a: 'ok' | 'no') => {
    if (busy) return; setBusy(true);
    if (a === 'ok') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); else Haptics.selectionAsync();
    ecAnswer(a).catch(() => {}).finally(() => setBusy(false));
  };
  return (
    <View style={[s.card, { backgroundColor: dark ? '#2A1E17' : palette.earth[50], borderColor: dark ? '#4A3627' : palette.earth[200] }]}>
      <Text style={[s.title, { color: t.text }]}>{o.title}</Text>
      <Text style={[s.body, { color: dark ? t.muted : palette.earth[900] }]}>{o.body}</Text>
      <View style={s.btns}>
        <Pressable onPress={() => go('ok')} disabled={busy} style={[s.btn, { backgroundColor: t.action, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button">
          <Text style={[s.btnTxt, { color: t.onAction }]}>{o.ok}</Text>
        </Pressable>
        <Pressable onPress={() => go('no')} disabled={busy} style={[s.btn, { backgroundColor: t.card, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button">
          <Text style={[s.btnTxt, { color: t.text }]}>{o.no}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function EcartPlan({ p, t }: { p: EcPlan; t: Tokens }) {
  const [busy, setBusy] = useState(false);
  const stop = () => {
    if (busy) return; setBusy(true); Haptics.selectionAsync();
    ecStop().catch(() => {}).finally(() => setBusy(false));
  };
  return (
    <View style={[s.card, { backgroundColor: t.card, borderColor: isDark(t) ? t.line : t.roles.pastel }]}>
      <View style={s.head}>
        <Text style={[s.title, { color: t.text, flex: 1 }]}>{p.title}</Text>
        <Pressable onPress={stop} disabled={busy} hitSlop={10} accessibilityRole="button" accessibilityLabel="Arrêter le lissage : objectif habituel dès aujourd’hui">
          <Text style={[s.stop, { color: t.accent }]}>{p.stop}</Text>
        </Pressable>
      </View>
      <Text style={[s.body, { color: t.muted }]}>{p.body}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: space[4], gap: space[1], borderWidth: 1, borderCurve: 'continuous' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  title: { fontSize: font.md, fontWeight: '700' },
  body: { fontSize: font.sm, lineHeight: 19 },
  stop: { fontSize: font.md, fontWeight: '700' },
  btns: { flexDirection: 'row', gap: space[2], marginTop: space[3] },
  btn: { flex: 1, borderRadius: radius.md, paddingVertical: space[3], alignItems: 'center', borderCurve: 'continuous' },
  btnTxt: { fontSize: font.md, fontWeight: '700' },
});
