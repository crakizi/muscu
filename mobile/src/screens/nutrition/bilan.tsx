import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { answerReview } from '@/data/nutrition';
import { type ReviewIn, reviewAsk, reviewLines } from '@/data/review';
import { font, radius, space, type Tokens } from '@/theme';

// Bilan du lundi (lot L4, décision de Vuthy du 18/12) : carte du Journal, le lundi et tant qu'il n'a pas répondu cette semaine.
// Un but : décider de l'objectif de la semaine. 3 lignes (poids tendance, moyenne mangée, objectif proposé) + la raison ;
// 2 actions : « Accepter » (seul ce bouton change l'objectif) et « Garder N kcal ». ✕ = pas de réponse : rien ne change.
// Sous le repère minimum : un avertissement, jamais un blocage. Calculs dans le moteur web (weekReviewData), comme le web.
export function WeekReview({ d, t }: { d: ReviewIn; t: Tokens }) {
  const [busy, setBusy] = useState(false);
  const L = reviewLines(d), A = reviewAsk(d);
  const go = (a: 'ok' | 'keep' | 'close') => {
    if (busy) return; setBusy(true);
    if (a === 'ok') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); else Haptics.selectionAsync();
    answerReview(a).catch(() => {}).finally(() => setBusy(false));
  };
  return (
    <View style={[s.card, { backgroundColor: t.card }]}>
      <View style={s.head}>
        <Text style={[s.title, { color: t.text }]}>Bilan de la semaine</Text>
        <Pressable onPress={() => go('close')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Fermer le bilan (rien ne change)">
          <Text style={[s.x, { color: t.muted }]}>✕</Text>
        </Pressable>
      </View>
      {L.map(l => (
        <Text key={l.label} style={[s.line, { color: t.text }]} numberOfLines={1}>
          {l.label} <Text style={s.b}>{l.value}</Text>{l.note ? <Text style={{ color: t.muted }}> {l.note}</Text> : null}
          {!A && l.label === 'Objectif' ? <Text style={{ color: t.muted }}> · {d.why}</Text> : null}
        </Text>
      ))}
      {A && (
        <>
          <Text style={[s.why, { color: t.muted }]}>{A.why}</Text>
          {!!A.warn && <View style={[s.warn, { backgroundColor: t.sunken }]}><Text style={[s.warnTxt, { color: t.fn.warn }]}>{A.warn}</Text></View>}
          <View style={s.btns}>
            <Pressable onPress={() => go('ok')} disabled={busy} style={[s.btn, { backgroundColor: t.action, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button" accessibilityLabel={`Accepter ${d.prop?.kcal} kcal par jour`}>
              <Text style={[s.btnTxt, { color: t.onAction }]}>{A.ok}</Text>
            </Pressable>
            <Pressable onPress={() => go('keep')} disabled={busy} style={[s.btn, { backgroundColor: t.sunken, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button">
              <Text style={[s.btnTxt, { color: t.text }]}>{A.keep}</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: space[4], gap: 4 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space[1] },
  title: { fontSize: font.md, fontWeight: '700' },
  x: { fontSize: 16, paddingHorizontal: space[1] },
  line: { fontSize: font.sm, fontVariant: ['tabular-nums'] },
  b: { fontWeight: '700' },
  why: { fontSize: font.xs, marginTop: space[2] },
  warn: { borderRadius: radius.sm, paddingHorizontal: space[3], paddingVertical: space[2], marginTop: space[1] },
  warnTxt: { fontSize: font.xs, fontWeight: '600' },
  btns: { flexDirection: 'row', gap: space[2], marginTop: space[3] },
  btn: { flex: 1, borderRadius: radius.md, paddingVertical: space[3], alignItems: 'center', borderCurve: 'continuous' },
  btnTxt: { fontSize: font.md, fontWeight: '700' },
});
