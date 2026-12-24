import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Haptics } from '@/data/feel';
import { navOnce } from '@/data/once';
import { font, radius, space, type Tokens } from '@/theme';

export const openMinuteur = () => { if (navOnce()) router.push('/minuteur'); };

// Entrée du minuteur effort / repos dans l'onglet Séance (24/12) : pour la déplacer, déplacer cet appel
export function MinuteurEntry({ t }: { t: Tokens }) {
  return (
    <Pressable onPress={() => { Haptics.selectionAsync(); openMinuteur(); }} style={[s.line, { backgroundColor: t.card }]} accessibilityRole="button"
      accessibilityLabel="Minuteur effort / repos. HIIT, yoga, pilates, abdos, circuits">
      <View style={s.grow}>
        <Text style={[s.title, { color: t.text }]}>⏱  Minuteur effort / repos</Text>
        <Text style={[s.sub, { color: t.muted }]}>HIIT, yoga, pilates, abdos, circuits</Text>
      </View>
      <Text style={[s.sub, { color: t.muted }]}>›</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  line: { minHeight: 48, borderRadius: radius.md, paddingHorizontal: space[4], paddingVertical: space[3], flexDirection: 'row', alignItems: 'center', gap: space[2] },
  grow: { flex: 1, gap: 2 }, title: { fontSize: font.md, fontWeight: '700' }, sub: { fontSize: font.sm, fontWeight: '600' },
});
