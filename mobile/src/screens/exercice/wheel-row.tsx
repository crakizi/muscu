import { Host, Picker, Text as SText } from '@expo/ui/swift-ui';
import { pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { font, radius, space, type Tokens } from '@/theme';

// Ligne de réglage de la fiche exercice (« Repos 2:30 », « Reps visées 8-12 ») : un tap ouvre une roue iOS,
// la valeur choisie est gardée tout de suite (onPick). Android : des pastilles à la place de la roue.
export function WheelRow<T extends string | number>({ label, value, values, fmt, onPick, hint, a11y, t }: {
  label: string; value: T; values: T[]; fmt: (v: T) => string; onPick: (v: T) => void; hint: string; a11y: (v: T) => string; t: Tokens;
}) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(value);
  const choose = (n: T) => { if (n === v) return; setV(n); Haptics.selectionAsync(); onPick(n); };
  return (
    <View style={[s.block, { backgroundColor: t.page }]}>
      <Pressable onPress={() => setOpen(!open)} style={s.head} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${a11y(v)}. Toucher pour changer`}>
        <Text style={[s.h, { color: t.text }]}>{label}</Text>
        <Text style={[s.val, { color: open ? t.accent : t.text }]}>{fmt(v)}</Text>
        <Text style={[s.chev, { color: t.muted }]}>{open ? '⌃' : '⌄'}</Text>
      </Pressable>
      {open && (
        Platform.OS === 'ios' ? (
          <Host matchContents={{ vertical: true }} style={{ alignSelf: 'stretch' }}>
            <Picker selection={v} onSelectionChange={(n: T) => choose(n)} modifiers={[pickerStyle('wheel')]}>
              {values.map(n => <SText key={String(n)} modifiers={[tag(n)]}>{fmt(n)}</SText>)}
            </Picker>
          </Host>
        ) : (
          <View style={s.chips}>{values.map(n => (
            <Pressable key={String(n)} onPress={() => choose(n)} style={[s.chip, { backgroundColor: n === v ? t.action : t.sunken }]}>
              <Text style={{ color: n === v ? t.onAction : t.text, fontWeight: '600' }}>{fmt(n)}</Text>
            </Pressable>))}
          </View>
        )
      )}
      <Text style={[s.hint, { color: t.muted }]}>{hint}</Text>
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
