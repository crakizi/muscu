import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { act } from '@/data/bridge';
import { font, radius, space, type Tokens } from '@/theme';

// Échauffement en une case (décidé par Vuthy, comme la séance web ; parité, lot 2, 17/12/2026) : une seule case « Échauffement fait »,
// le détail replié. Affichée seulement si la séance du programme prévoit un échauffement. La case est enregistrée par le moteur web.
export function WarmCard({ warm, t }: { warm: { done: boolean; items: string[] }; t: Tokens }) {
  const [open, setOpen] = useState(false);
  const on = warm.done;
  return (
    <View style={[s.card, { backgroundColor: t.card }]}>
      <Pressable onPress={() => { Haptics.selectionAsync(); act('warm', { on: !on }); }} style={s.row} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel="Échauffement fait">
        <Text style={[s.txt, { color: t.text }]}>Échauffement fait</Text>
        <View style={[s.check, { backgroundColor: on ? t.fn.ok : t.sunken }]}><Text style={[s.checkTxt, { color: on ? '#fff' : t.muted }]}>✓</Text></View>
      </Pressable>
      {warm.items.length > 0 && (
        <Pressable onPress={() => setOpen(v => !v)} style={s.more} accessibilityRole="button" accessibilityState={{ expanded: open }}>
          <Text style={[s.moreTxt, { color: t.muted }]}>{open ? 'Cacher le détail ▴' : 'Voir le détail ▾'}</Text>
        </Pressable>
      )}
      {open && (
        <View style={s.list}>
          <Text style={[s.item, { color: t.muted }]}>Poulie, unilatéral, environ 8 reps léger</Text>
          {warm.items.map(x => <Text key={x} style={[s.item, { color: t.text }]}>• {x}</Text>)}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: radius.lg, paddingHorizontal: space[3], paddingVertical: space[2] },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44 }, txt: { flex: 1, fontSize: font.lg, fontWeight: '700' },
  check: { width: 34, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' }, checkTxt: { fontSize: font.md, fontWeight: '900' },
  more: { minHeight: 44, justifyContent: 'center' }, moreTxt: { fontSize: font.sm, fontWeight: '600' },
  list: { gap: space[1], paddingBottom: space[2] }, item: { fontSize: font.sm, lineHeight: 20 },
});
