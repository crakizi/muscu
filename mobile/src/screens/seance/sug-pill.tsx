import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import type { Pill } from '@/data/sug';
import { font, radius, space, type Tokens } from '@/theme';

// Charge conseillée, option B (décidée avec Vuthy le 29/11) : à la place de la phrase de 2 lignes, une pastille courte
// « ▲ Objectif 12,5 kg × 6+ » ; un tap (sur la pastille ou son « ? ») montre la raison en une phrase, un 2e tap la referme.
// Idée : l'objectif d'un coup d'œil comme Liftin' / Boostcamp, l'explication en plus (que ces apps ne donnent pas).
// la pastille arrive déjà écrite (poids × reps : sugPill ; autres types de mesure : sugPillM, livraison 3b)
export function SugPill({ pill: p, t }: { pill: Pill; t: Tokens }) {
  const dark = useColorScheme() === 'dark';
  const [open, setOpen] = useState(false);
  const fg = dark ? t.text : t.roles.hero;
  return (
    <View style={s.wrap}>
      <Pressable onPress={() => { Haptics.selectionAsync(); setOpen(!open); }} hitSlop={6} style={[s.pill, { backgroundColor: t.soft }]}
        accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${p.goal.replace('▲', 'On monte :')}. Pourquoi ?`}>
        <Text style={[s.goal, { color: fg }]} numberOfLines={1}>{p.goal}</Text>
        <View style={[s.q, { backgroundColor: dark ? t.sunken : t.card }]}><Text style={[s.qTxt, { color: fg }]}>?</Text></View>
      </Pressable>
      {open && <Text style={[s.why, { color: t.text, backgroundColor: dark ? t.sunken : t.page }]}>{p.why}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginTop: space[2], marginBottom: space[1], gap: space[2] },
  pill: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: space[2], borderRadius: radius.pill, paddingLeft: space[3], paddingRight: 5, paddingVertical: 5 },
  goal: { flexShrink: 1, fontSize: font.md, fontWeight: '700', fontVariant: ['tabular-nums'] },
  q: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  qTxt: { fontSize: font.xs, fontWeight: '800' },
  why: { fontSize: font.sm, lineHeight: 19, borderRadius: radius.md, paddingHorizontal: space[3], paddingVertical: space[2] },
});
