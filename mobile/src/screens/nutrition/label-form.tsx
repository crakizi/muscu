import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { call } from '@/data/bridge';
import { type LabelField, type LabelForm as Form, labelCheck } from '@/data/label';
import type { Food } from '@/data/nutrition';
import { font, radius, space, type Tokens } from '@/theme';

// Scanner, produit inconnu : « Saisir l'étiquette » (lot L0, 18/12). Un but : recopier le tableau « pour 100 g ».
// Nom + 4 valeurs ; fibres, sucres, sel repliés. Enregistré dans « Mes aliments » avec le code-barres
// (comme le web) : le prochain scan le retrouve. Ensuite : l'écran de quantité habituel.
const MAIN: [LabelField, string, string][] = [['kcal', 'Calories', 'kcal'], ['p', 'Protéines', 'g'], ['c', 'Glucides', 'g'], ['f', 'Lipides', 'g']];
const MORE: [LabelField, string, string][] = [['fib', 'Fibres', 'g'], ['sugar', 'dont sucres', 'g'], ['salt', 'Sel', 'g']];

export function LabelForm({ code, t, onBack, onSaved }: { code: string; t: Tokens; onBack: () => void; onSaved: (f: Food) => void }) {
  const [d, setD] = useState<Form>({ name: '', kcal: '', p: '', c: '', f: '' });
  const [more, setMore] = useState(false);
  const [err, setErr] = useState<{ field: LabelField; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const refs = useRef<Partial<Record<LabelField, { focus: () => void } | null>>>({});
  const order: LabelField[] = ['name', 'kcal', 'p', 'c', 'f', ...(more ? (['fib', 'sugar', 'salt'] as LabelField[]) : [])];
  const next = (k: LabelField) => { const i = order.indexOf(k); const n = order[i + 1]; if (n) refs.current[n]?.focus(); else save(); };
  const set = (k: LabelField, v: string) => { setD(x => ({ ...x, [k]: v })); if (err?.field === k) setErr(null); };

  const save = async () => {
    if (busy) return;
    const r = labelCheck(d);
    if (!r.ok) { setErr({ field: r.field, msg: r.msg }); if (MORE.some(([k]) => k === r.field)) setMore(true); refs.current[r.field]?.focus(); return; }
    setBusy(true);
    try {
      const f = await call<Food>('label', code, r.name, r.per100);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onSaved(f);
    } catch (e) { setBusy(false); Alert.alert('Enregistrement impossible', e instanceof Error ? e.message : String(e)); }
  };

  const field = ([k, l, u]: [LabelField, string, string]) => (
    <View key={k} style={s.cell}>
      <Text style={[s.label, { color: t.muted }]}>{l}</Text>
      <View style={[s.box, { backgroundColor: t.card, borderColor: err?.field === k ? t.fn.err : t.line }]}>
        <TextInput ref={x => { refs.current[k] = x; }} value={d[k] || ''} onChangeText={v => set(k, v)} keyboardType="decimal-pad" returnKeyType="next"
          onSubmitEditing={() => next(k)} style={[s.num, { color: t.text }]} accessibilityLabel={`${l} pour 100 grammes, en ${u}`} />
        <Text style={[s.unit, { color: t.muted }]}>{u}</Text>
      </View>
    </View>
  );

  return (
    <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentInsetAdjustmentBehavior="automatic">
      <Text style={[s.intro, { color: t.muted }]} selectable>Code {code} · recopie le tableau « pour 100 g » du paquet. Le produit sera reconnu au prochain scan.</Text>

      <View style={s.cell}>
        <Text style={[s.label, { color: t.muted }]}>Nom du produit</Text>
        <TextInput ref={x => { refs.current.name = x; }} value={d.name} onChangeText={v => set('name', v)} returnKeyType="next" onSubmitEditing={() => next('name')} autoFocus
          autoCapitalize="sentences" placeholder="ex. Yaourt grec nature" placeholderTextColor={t.muted} maxLength={80}
          style={[s.box, s.text, { backgroundColor: t.card, color: t.text, borderColor: err?.field === 'name' ? t.fn.err : t.line }]} accessibilityLabel="Nom du produit" />
      </View>

      <View style={s.grid}>{MAIN.map(field)}</View>

      <Pressable onPress={() => setMore(m => !m)} accessibilityRole="button" accessibilityState={{ expanded: more }} hitSlop={8}>
        <Text style={[s.more, { color: t.accent }]}>{more ? '▾' : '▸'} Fibres, sucres, sel (facultatif)</Text>
      </Pressable>
      {more && <View style={s.grid}>{MORE.map(field)}</View>}

      {!!err && <Text style={[s.err, { color: t.fn.err }]} selectable accessibilityLiveRegion="polite">{err.msg}</Text>}

      <View style={s.actions}>
        <Pressable onPress={onBack} style={[s.back, { backgroundColor: t.sunken }]} accessibilityRole="button"><Text style={[s.backTxt, { color: t.text }]}>Rescanner</Text></Pressable>
        <Pressable onPress={save} disabled={busy} style={[s.go, { backgroundColor: t.action, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button">
          <Text style={[s.goTxt, { color: t.onAction }]}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: space[4], gap: space[3] },
  intro: { fontSize: font.sm },
  cell: { gap: space[1], flexBasis: '47%', flexGrow: 1 },
  label: { fontSize: font.sm, fontWeight: '600' },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, borderCurve: 'continuous', paddingHorizontal: space[3] },
  text: { fontSize: font.md, paddingVertical: space[3] },
  num: { flex: 1, fontSize: font.lg, fontWeight: '700', paddingVertical: space[3], fontVariant: ['tabular-nums'] },
  unit: { fontSize: font.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3] },
  more: { fontSize: font.md, fontWeight: '600' },
  err: { fontSize: font.sm, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: space[2], marginTop: space[2] },
  back: { borderRadius: radius.md, paddingHorizontal: space[4], justifyContent: 'center' },
  backTxt: { fontSize: font.md, fontWeight: '600' },
  go: { flex: 1, borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center' },
  goTxt: { fontSize: font.lg, fontWeight: '700' },
});
