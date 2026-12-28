import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { act } from '@/data/bridge';
import { type Look, relief } from '@/screens/seance/look';
import { font, space } from '@/theme';

// Échauffement en une case (décidé par Vuthy, comme la séance web ; parité, lot 2, 17/12/2026) : une seule case « Échauffement fait »,
// le détail replié. Affichée seulement si la séance du programme prévoit un échauffement. La case est enregistrée par le moteur web.
export function WarmCard({ warm, L }: { warm: { done: boolean; items: string[] }; L: Look }) {
  const [open, setOpen] = useState(false);
  const on = warm.done;
  return (
    <View style={[s.card, relief.bulle(L)]}>
      <Pressable onPress={() => { Haptics.selectionAsync(); act('warm', { on: !on }); }} style={s.row} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel="Échauffement fait">
        <Text style={[s.txt, { color: L.texte }]}>Échauffement fait</Text>
        <View style={[s.check, on ? relief.fait(L) : relief.rond(L)]}><Text style={[s.checkTxt, { color: on ? L.surFait : L.rondTexte }]}>✓</Text></View>
      </Pressable>
      {warm.items.length > 0 && (
        <Pressable onPress={() => setOpen(v => !v)} style={s.more} accessibilityRole="button" accessibilityState={{ expanded: open }}>
          <Text style={[s.moreTxt, { color: L.doux }]}>{open ? 'Cacher le détail ▴' : 'Voir le détail ▾'}</Text>
        </Pressable>
      )}
      {open && (
        <View style={s.list}>
          <Text style={[s.item, { color: L.doux }]}>Poulie, unilatéral, environ 8 reps léger</Text>
          {warm.items.map(x => <Text key={x} style={[s.item, { color: L.texte }]}>• {x}</Text>)}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 22, paddingHorizontal: space[4], paddingVertical: space[2] },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44 }, txt: { flex: 1, fontSize: font.lg, fontWeight: '700' },
  check: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' }, checkTxt: { fontSize: font.md, fontWeight: '900' },
  more: { minHeight: 44, justifyContent: 'center' }, moreTxt: { fontSize: font.sm, fontWeight: '600' },
  list: { gap: space[1], paddingBottom: space[2] }, item: { fontSize: font.sm, lineHeight: 20 },
});
