import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ExThumb } from '@/components/ex-thumb';
import { call, echecFen } from '@/data/bridge';
import { font, radius, space, useTokens } from '@/theme';

// C7 « Ne plus me le proposer » (maquette validée par Vuthy le 06/12) : on dit ce qui se passe et qu'on peut le remettre.
// Masqué = plus dans les suggestions ni les séances à venir (remplacé dans les programmes) ; retiré de la séance d'aujourd'hui
// (avec des séries : elles restent, l'exercice passe terminé). Profil › Exercices masqués pour le remettre.
export function HideEx({ i, name, img, id }: { i: number; name: string; img: string | null; id?: string }) {
  const t = useTokens('muscu');
  const [busy, setBusy] = useState(false);
  const ok = async () => {
    if (busy) return; setBusy(true);
    try { await call('hideLive', i); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch { setBusy(false); echecFen(); return; }
    router.back();
  };
  return (
    <View style={[s.wrap, { backgroundColor: t.card }]}>
      <ExThumb size={72} uri={img} exId={id} t={t} />
      <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Ne plus te proposer « {name} » ?</Text>
      <Text style={[s.body, { color: t.muted }]}>Il sera retiré de tes séances à venir et n’apparaîtra plus dans les suggestions. Tes anciennes séries restent dans l’historique. Tu peux le remettre dans Profil › Exercices masqués.</Text>
      <Pressable onPress={ok} disabled={busy} style={[s.btn, { backgroundColor: t.action, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button">
        <Text style={[s.btnTxt, { color: t.onAction }]}>Ne plus le proposer</Text>
      </Pressable>
      <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button"><Text style={[s.cancel, { color: t.accent }]}>Annuler</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space[3], padding: space[5], paddingBottom: space[6] },
  title: { fontSize: font.xl, fontWeight: '800', textAlign: 'center' },
  body: { fontSize: font.md, lineHeight: 21, textAlign: 'center' },
  btn: { alignSelf: 'stretch', borderRadius: radius.md, paddingVertical: space[3], alignItems: 'center', marginTop: space[2] },
  btnTxt: { fontSize: font.md, fontWeight: '700' },
  cancel: { fontSize: font.md, fontWeight: '600', paddingVertical: space[2] },
});
