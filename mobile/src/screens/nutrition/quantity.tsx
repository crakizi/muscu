import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { call } from '@/data/bridge';
import { etatPill } from '@/data/aliments';
import { oilFat, oilKcal, type OilSet } from '@/data/huile';
import { type Food, r0 } from '@/data/nutrition';
import { askDup } from '@/screens/nutrition/frigo-dup';
import { OilLine, OilPanel } from '@/screens/nutrition/oil-panel';
import { font, radius, space, type Tokens } from '@/theme';

const MEALS = ['', 'Petit-déj', 'Déjeuner', 'Collation', 'Dîner'];
const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return isNaN(n) ? 0 : n; };

// Choisir la quantité (portions toutes prêtes, ±10 g) et le repas, puis « Ajouter ». Repas facultatif (comme le web).
export function Quantity({ food, k, t, meal: meal0 = '', onBack, onDone }: { food: Food; k: string; t: Tokens; meal?: string; onBack: () => void; onDone: (msg: string) => void }) {
  const [g, setG] = useState<number>(food.lastG || food.unit || 100);
  const [meal, setMeal] = useState(meal0);
  const [busy, setBusy] = useState(false);
  // huile de cuisson (19/12) : ligne déjà remplie sous un aliment CUIT nature ; « oil » vient du moteur web (oilInfo)
  const I = food.oil || null;
  const [oil, setOil] = useState<OilSet | null>(I ? I.set : null);
  const [panel, setPanel] = useState(false);
  const [ask, setAsk] = useState(!!I?.ask);
  const per = food.per100 || {};
  const ok = !!(I && oil);
  const ox = ok ? { k: oilKcal(I!, oil!, g), f: oilFat(I!, oil!, g) } : { k: 0, f: 0 };
  const v = (n?: number, plus = 0) => r0(((n || 0) * g) / 100 + plus);
  const add = async () => {
    if (!(g > 0) || busy) return;
    setBusy(true);
    try {
      const r = await call<{ fridge: boolean; oil?: number; dup?: string[] }>('add', k, food, g, meal, ...(ok ? [oil] : []));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      askDup(r?.dup, () => onDone(`${food.name} ajouté${r?.oil ? ` · huile +${r.oil} kcal` : ''}${r?.fridge ? ' · retiré du frigo' : ''}`));
    } catch (e) { setBusy(false); Alert.alert('Ajout impossible', e instanceof Error ? e.message : String(e)); }
  };
  if (panel && I && oil) return (
    <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <OilPanel I={I} set={oil} g={g} t={t} onChange={setOil} onOk={() => setPanel(false)} />
    </ScrollView>
  );
  const stop = (off: boolean) => { Haptics.selectionAsync(); setAsk(false); call<boolean>(off ? 'oilStop' : 'oilKeep').catch(() => {}); if (off) setOil(null); };
  return (
    <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <View style={s.title}>
        <Text style={[s.name, { color: t.text, flexShrink: 1 }]}>{food.name}</Text>
        <EtatPill etat={food.etat} t={t} />
      </View>
      {!!food.warn && <Text style={[s.sub, { color: food.warn.al ? t.fn.warn : t.muted, fontWeight: food.warn.al ? '600' : '400' }]}>{food.warn.al ? '⚠︎ ' : ''}{food.warn.txt}</Text>}
      {!!food.brand && <Text style={[s.sub, { color: t.muted }]}>{food.brand}</Text>}
      <Text style={[s.sub, { color: t.muted }]}>{r0(per.kcal || 0)} kcal pour 100 g</Text>
      {!!food.source && <Text style={[s.src, { color: t.muted }]} accessibilityLabel={`Source des valeurs : ${food.source}`}>Source : {food.source}</Text>}

      <View style={s.chips}>
        {food.portions.map(([l, pg]) => (
          <Pressable key={l + pg} onPress={() => setG(pg)} style={[s.chip, { backgroundColor: g === pg ? t.action : t.sunken }]}>
            <Text style={[s.chipTxt, { color: g === pg ? t.onAction : t.text }]}>{l}{l.includes(String(pg)) ? '' : ` · ${r0(pg)} g`}</Text>
          </Pressable>
        ))}
      </View>

      <View style={[s.stepper, { backgroundColor: t.sunken }]}>
        <Pressable onPress={() => setG(x => Math.max(1, x - 10))} style={s.stepBtn} accessibilityLabel="Moins 10 grammes"><Text style={[s.stepSign, { color: t.text }]}>−</Text></Pressable>
        <TextInput value={String(r0(g))} onChangeText={x => setG(num(x))} keyboardType="decimal-pad" selectTextOnFocus style={[s.stepVal, { color: t.text }]} accessibilityLabel="Quantité en grammes" />
        <Text style={[s.unit, { color: t.muted }]}>g</Text>
        <Pressable onPress={() => setG(x => x + 10)} style={s.stepBtn} accessibilityLabel="Plus 10 grammes"><Text style={[s.stepSign, { color: t.text }]}>+</Text></Pressable>
      </View>

      {ok && <OilLine I={I!} set={oil!} g={g} t={t} onPress={() => setPanel(true)} />}
      {ok && ask && (
        <View style={s.ask}>
          <Text style={[s.askT, { color: t.muted }]}>Tu mets souvent « Rien ».</Text>
          <Pressable onPress={() => stop(true)} hitSlop={6} accessibilityRole="button"><Text style={[s.askB, { color: t.accent }]}>Ne plus proposer</Text></Pressable>
          <Pressable onPress={() => stop(false)} hitSlop={6} accessibilityRole="button"><Text style={[s.askB, { color: t.accent }]}>Garder</Text></Pressable>
        </View>
      )}

      <View style={[s.macros, { backgroundColor: t.card }]}>
        {[['kcal', v(per.kcal, ox.k)], ['Prot.', v(per.p) + ' g'], ['Gluc.', v(per.c) + ' g'], ['Lip.', v(per.f, ox.f) + ' g']].map(([l, x]) => (
          <View key={String(l)} style={s.macro}><Text style={[s.macroV, { color: t.text }]}>{x}</Text><Text style={[s.macroL, { color: t.muted }]}>{l}</Text></View>
        ))}
      </View>

      <Text style={[s.label, { color: t.muted }]}>Repas (facultatif)</Text>
      <View style={s.chips}>
        {MEALS.map(m => (
          <Pressable key={m || 'none'} onPress={() => setMeal(m)} style={[s.chip, { backgroundColor: meal === m ? t.action : t.sunken }]}>
            <Text style={[s.chipTxt, { color: meal === m ? t.onAction : t.text }]}>{m || 'Sans repas'}</Text>
          </Pressable>
        ))}
      </View>

      <View style={s.actions}>
        <Pressable onPress={onBack} style={[s.back, { backgroundColor: t.sunken }]}><Text style={[s.backTxt, { color: t.text }]}>Retour</Text></Pressable>
        <Pressable onPress={add} disabled={busy} style={[s.go, { backgroundColor: t.action, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button">
          <Text style={[s.goTxt, { color: t.onAction }]}>{ok ? `Ajouter · ${v(per.kcal, ox.k)} kcal` : `Ajouter ${r0(g)} g`}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

// pastille CRU / CUIT (lot L2) : dans la liste de recherche et sur la fiche, comme le web
export function EtatPill({ etat, t }: { etat?: string | null; t: Tokens }) {
  const l = etatPill(etat); if (!l) return null;
  return <Text style={[s.pill, { backgroundColor: (etat === 'cru' ? t.fn.ok : t.fn.warnFill) + '2E', color: t.text }]} accessibilityLabel={etat === 'cru' ? 'cru' : 'cuit'}>{l}</Text>;
}

const s = StyleSheet.create({
  wrap: { padding: space[4], gap: space[3] },
  pill: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4, borderRadius: 6, overflow: 'hidden', paddingHorizontal: 6, paddingVertical: 2, borderCurve: 'continuous' },
  title: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' },
  src: { fontSize: font.xs },
  name: { fontSize: font.xl, fontWeight: '700' },
  sub: { fontSize: font.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2] },
  chipTxt: { fontSize: font.sm, fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md },
  stepBtn: { paddingHorizontal: space[5], paddingVertical: space[3] },
  stepSign: { fontSize: 26, fontWeight: '600' },
  stepVal: { flex: 1, textAlign: 'right', fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  unit: { flex: 1, fontSize: font.lg, marginLeft: 6 },
  macros: { flexDirection: 'row', borderRadius: radius.md, paddingVertical: space[3] },
  macro: { flex: 1, alignItems: 'center' },
  macroV: { fontSize: font.lg, fontWeight: '700', fontVariant: ['tabular-nums'] },
  macroL: { fontSize: font.xs },
  label: { fontSize: font.sm, marginTop: space[2] },
  actions: { flexDirection: 'row', gap: space[2], marginTop: space[3] },
  back: { borderRadius: radius.md, paddingHorizontal: space[4], justifyContent: 'center' },
  backTxt: { fontSize: font.md, fontWeight: '600' },
  go: { flex: 1, borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center' },
  goTxt: { fontSize: font.lg, fontWeight: '700' },
  ask: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space[3], marginTop: -space[1] },
  askT: { fontSize: font.sm },
  askB: { fontSize: font.sm, fontWeight: '700' },
});
