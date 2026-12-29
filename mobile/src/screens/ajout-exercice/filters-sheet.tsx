import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CATS, type Eq, EQ_PILLS, type Lieu, LIEUX, type Rub } from '@/data/exsearch';
import { font, radius, space, type Tokens } from '@/theme';

export type Filt = { cat: Rub | null; lieu: Lieu | null; eq: Eq | null };

// Feuille « Filtres » (maquette B1 inspiré d'une autre appli, validée par Vuthy le 09/12) : 3 sections de pastilles — Catégorie, Lieu, Matériel
// (les pastilles de matériel de l'écran sont déplacées ici). « Tout effacer » en haut, « Voir N exercices » en bas.
// Même présentation que la feuille « Quel muscle ? » juste à côté (muscle-sheet.tsx), pour que les deux se ressemblent.
export function FiltersSheet({ visible, f, onChange, onDone, count, t }: {
  visible: boolean; f: Filt; onChange: (f: Filt) => void; onDone: () => void; count: number; t: Tokens }) {
  const set = (o: Partial<Filt>) => { Haptics.selectionAsync(); onChange({ ...f, ...o }); };
  const active = !!(f.cat || f.lieu || f.eq);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDone}>
      <Pressable style={s.backdrop} onPress={onDone} accessibilityLabel="Fermer" />
      <View style={[s.card, { backgroundColor: t.card }]}>
        <View style={[s.grab, { backgroundColor: t.line }]} />
        <View style={s.headRow}>
          <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Filtres</Text>
          {active && <Pressable onPress={() => set({ cat: null, lieu: null, eq: null })} hitSlop={10} accessibilityRole="button" accessibilityLabel="Tout effacer : enlever la catégorie, le lieu et le matériel">
            <Text style={[s.clear, { color: t.accent }]}>Tout effacer</Text></Pressable>}
        </View>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space[2] }}>
          <Section label="Catégorie" t={t}>{CATS.map(c => <Chip key={c.label} label={c.label} on={f.cat === c.key} onPress={() => set({ cat: c.key })} t={t} />)}</Section>
          <Section label="Lieu" t={t}>{LIEUX.map(c => <Chip key={c.label} label={c.label} on={f.lieu === c.key} onPress={() => set({ lieu: c.key })} t={t} />)}</Section>
          {/* matériel : une pastille à la fois ; la retoucher l'éteint */}
          <Section label="Matériel" t={t}>{EQ_PILLS.map(c => <Chip key={c.label} label={c.label} on={f.eq === c.key} onPress={() => set({ eq: f.eq === c.key ? null : c.key })} t={t} />)}</Section>
        </ScrollView>
        <Pressable onPress={onDone} style={[s.go, { backgroundColor: t.action }]} accessibilityRole="button">
          <Text style={[s.goTxt, { color: t.onAction }]}>{`Voir ${count} exercice${count > 1 ? 's' : ''}`}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function Section({ label, children, t }: { label: string; children: ReactNode; t: Tokens }) {
  return (
    <View style={{ gap: space[2] }}>
      <Text style={[s.sec, { color: t.muted }]} accessibilityRole="header">{label.toUpperCase()}</Text>
      <View style={s.chips}>{children}</View>
    </View>
  );
}

function Chip({ label, on, onPress, t }: { label: string; on: boolean; onPress: () => void; t: Tokens }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label.replace('🏠 ', '')}
      style={[s.chip, { backgroundColor: on ? t.action : t.sunken }]}>
      <Text style={[s.chipTxt, { color: on ? t.onAction : t.text }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0006' },
  card: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '88%', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: space[4], paddingBottom: space[6] + 8, gap: space[3] },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: font.lg, fontWeight: '800' },
  clear: { fontSize: font.md, fontWeight: '600' },
  sec: { fontSize: font.sm, fontWeight: '700', letterSpacing: 0.4, marginTop: space[2] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2] },
  chipTxt: { fontSize: font.md, fontWeight: '600' },
  go: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center' },
  goTxt: { fontSize: font.lg, fontWeight: '700' },
});
