import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { call } from '@/data/bridge';
import { quickKcal } from '@/data/journal';
import { font, radius, space, type Tokens } from '@/theme';

const MEALS = ['', 'Petit-déj', 'Déjeuner', 'Collation', 'Dîner'];

// Ajout rapide (lot L5) : un plat sans étiquette (kebab, resto…). Les kcal, ou seulement les macros : les kcal se calculent
// (P×4 + G×4 + L×9), comme le web (quickEntry, nutri2.js). Jamais d'IA ici.
export function QuickAdd({ k, t, meal: meal0 = '', onBack, onDone }: { k: string; t: Tokens; meal?: string; onBack: () => void; onDone: () => void }) {
  const [name, setName] = useState('');
  const [kc, setKc] = useState(''), [p, setP] = useState(''), [c, setC] = useState(''), [f, setF] = useState('');
  const [meal, setMeal] = useState(meal0);
  const [busy, setBusy] = useState(false);
  const q = quickKcal(kc, p, c, f);
  const save = () => {
    if (busy || !(q.kcal > 0)) return; setBusy(true);
    call<{ kcal: number } | null>('quick', k, name, q.auto ? 0 : q.kcal, p.replace(',', '.'), c.replace(',', '.'), f.replace(',', '.'), meal)
      .then(r => { if (!r) throw new Error('Indique les kcal ou les macros'); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); onDone(); })
      .catch(e => { setBusy(false); Alert.alert('Ajout impossible', e instanceof Error ? e.message : String(e)); });
  };
  const field = (lab: string, v: string, set: (x: string) => void, ph: string) => (
    <View style={s.cell}>
      <Text style={[s.label, { color: t.muted }]}>{lab}</Text>
      <TextInput value={v} onChangeText={set} placeholder={ph} placeholderTextColor={t.muted} keyboardType="decimal-pad" selectTextOnFocus
        style={[s.input, { backgroundColor: t.card, color: t.text }]} accessibilityLabel={lab} />
    </View>
  );
  return (
    <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <View style={s.head}>
        <Pressable onPress={onBack} hitSlop={8} accessibilityRole="button"><Text style={[s.back, { color: t.accent }]}>‹ Chercher</Text></Pressable>
        <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Ajout rapide</Text>
      </View>
      <Text style={[s.hint, { color: t.muted }]}>Pour un plat sans étiquette (kebab, resto…). Mets les kcal, ou seulement les macros : les kcal seront calculées.</Text>
      <Text style={[s.label, { color: t.muted }]}>Nom</Text>
      <TextInput value={name} onChangeText={setName} placeholder="ex. kebab" placeholderTextColor={t.muted} autoFocus returnKeyType="next"
        style={[s.input, { backgroundColor: t.card, color: t.text }]} accessibilityLabel="Nom du plat" />
      <View style={s.grid}>
        {field('Kcal', kc, setKc, q.auto && q.kcal ? String(q.kcal) : 'auto')}
        {field('Protéines (g)', p, setP, '0')}
      </View>
      <View style={s.grid}>
        {field('Glucides (g)', c, setC, '0')}
        {field('Lipides (g)', f, setF, '0')}
      </View>
      <Text style={[s.label, { color: t.muted }]}>Repas (facultatif)</Text>
      <View style={s.chips}>
        {MEALS.map(m => (
          <Pressable key={m || 'none'} onPress={() => setMeal(m)} style={[s.chip, { backgroundColor: meal === m ? t.action : t.sunken }]} accessibilityState={{ selected: meal === m }}>
            <Text style={[s.chipTxt, { color: meal === m ? t.onAction : t.text }]}>{m || 'Sans repas'}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable onPress={save} disabled={busy || !q.kcal} style={[s.go, { backgroundColor: t.action, opacity: busy || !q.kcal ? 0.5 : 1 }]} accessibilityRole="button">
        <Text style={[s.goTxt, { color: t.onAction }]}>{q.kcal ? `Ajouter ${q.kcal} kcal` : 'Indique les kcal ou les macros'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: space[4], gap: space[2], paddingBottom: 60 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginBottom: space[1] },
  back: { fontSize: font.md, fontWeight: '600' },
  title: { fontSize: font.xl, fontWeight: '800' },
  hint: { fontSize: font.xs, lineHeight: 17 },
  label: { fontSize: font.sm, marginTop: space[1] },
  input: { borderRadius: radius.md, paddingHorizontal: space[3], paddingVertical: space[3], fontSize: font.md },
  grid: { flexDirection: 'row', gap: space[2] },
  cell: { flex: 1, gap: space[1] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2] },
  chipTxt: { fontSize: font.sm, fontWeight: '600' },
  go: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', marginTop: space[3] },
  goTxt: { fontSize: font.lg, fontWeight: '700' },
});
