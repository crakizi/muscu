import { Host, Picker, Text as SText } from '@expo/ui/swift-ui';
import { pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { call } from '@/data/bridge';
import { font, radius, space, type Tokens } from '@/theme';

// Ligne « Repos : 2:30 » de la fiche exercice (décidé avec Vuthy le 29/11) : durée de base qui démarre après chaque série
// de cet exercice. Un tap ouvre une roue iOS (0:30 → 5:00, pas de 15 s). Gardée dans les données synchronisées (program.rest).
const VALUES = Array.from({ length: 19 }, (_, k) => 30 + k * 15);
export const fmtRest = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function ReposRow({ i, sec, t }: { i: number; sec: number; t: Tokens }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(sec);
  const choose = (n: number) => { if (n === v) return; setV(n); Haptics.selectionAsync(); call('setRest', i, n).catch(() => {}); };
  return (
    <View style={[s.block, { backgroundColor: t.page }]}>
      <Pressable onPress={() => setOpen(!open)} style={s.head} accessibilityRole="button" accessibilityState={{ expanded: open }}
        accessibilityLabel={`Repos après chaque série : ${Math.floor(v / 60)} minutes ${v % 60 ? `${v % 60} secondes` : ''}. Toucher pour changer`}>
        <Text style={[s.h, { color: t.text }]}>Repos</Text>
        <Text style={[s.val, { color: open ? t.accent : t.text }]}>{fmtRest(v)}</Text>
        <Text style={[s.chev, { color: t.muted }]}>{open ? '⌃' : '⌄'}</Text>
      </Pressable>
      {open && (
        Platform.OS === 'ios' ? (
          <Host matchContents={{ vertical: true }} style={{ alignSelf: 'stretch' }}>
            <Picker selection={v} onSelectionChange={(n: number) => choose(n)} modifiers={[pickerStyle('wheel')]}>
              {VALUES.map(n => <SText key={n} modifiers={[tag(n)]}>{fmtRest(n)}</SText>)}
            </Picker>
          </Host>
        ) : (
          <View style={s.chips}>{VALUES.map(n => (
            <Pressable key={n} onPress={() => choose(n)} style={[s.chip, { backgroundColor: n === v ? t.action : t.sunken }]}>
              <Text style={{ color: n === v ? t.onAction : t.text, fontWeight: '600' }}>{fmtRest(n)}</Text>
            </Pressable>))}
          </View>
        )
      )}
      <Text style={[s.hint, { color: t.muted }]}>Démarre après chaque série de cet exercice. −15 s / +15 s ne changent que le repos en cours.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  block: { borderRadius: radius.lg, padding: space[4], gap: space[1] },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  h: { flex: 1, fontSize: font.lg, fontWeight: '700' },
  val: { fontSize: font.lg, fontWeight: '700', fontVariant: ['tabular-nums'] },
  chev: { fontSize: font.lg, width: 18, textAlign: 'right' },
  hint: { fontSize: font.sm, lineHeight: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginVertical: space[2] },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2] },
});
