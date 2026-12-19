import { Host, Picker, Slider, Text as SText } from '@expo/ui/swift-ui';
import { pickerStyle, tag, tint } from '@expo/ui/swift-ui/modifiers';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { oilCook, oilIco, oilKcal, oilLevel, oilQFrom, oilQText, oilStep, oilType, oilUnit, oilWord, type OilInfo, type OilSet, type OilT, type OilU } from '@/data/huile';
import { font, radius, space, type Tokens } from '@/theme';

// « Huile pour la cuisson » (19/12, comme le web) : Huile / Beurre / Spray, curseur à 5 crans (un mot par cran, rien d'autre),
// « Cuisson ▾ » replié (Poêle, Friture, Four / air fryer), « Autre quantité » replié (− / + en c. à café, c. à soupe ou g).
// Couleurs neutres : jamais de rouge, aucun mot qui juge.
export function OilPanel({ I, set, g, t, onChange, onOk, onDelete }: { I: OilInfo; set: OilSet; g: number; t: Tokens; onChange: (s: OilSet) => void; onOk: () => void; onDelete?: () => void }) {
  const [open, setOpen] = useState<{ c?: boolean; q?: boolean }>({});
  const fr = set.c === 'friture', lv = set.q ? -1 : Math.max(0, Math.min(4, set.l ?? 0)), kcal = oilKcal(I, set, g);
  const ch = (s: OilSet) => { Haptics.selectionAsync(); onChange(s); };
  const types = Object.keys(I.types) as OilT[];
  return (
    <View style={s.wrap}>
      <Text style={[s.title, { color: t.text }]} accessibilityRole="header">{oilIco(I, set)} Huile pour la cuisson</Text>
      {!fr && (Platform.OS === 'ios' ? (
        <Host matchContents={{ vertical: true }} style={{ alignSelf: 'stretch' }}>
          <Picker selection={set.t} onSelectionChange={(v: string) => ch(oilType(set, v as OilT))} modifiers={[pickerStyle('segmented')]}>
            {types.map(k => <SText key={k} modifiers={[tag(k)]}>{I.types[k].l}</SText>)}
          </Picker>
        </Host>
      ) : (
        <View style={[s.seg, { backgroundColor: t.sunken }]}>
          {types.map(k => <Pressable key={k} onPress={() => ch(oilType(set, k))} style={[s.segB, set.t === k && { backgroundColor: t.card }]} accessibilityRole="button" accessibilityState={{ selected: set.t === k }}><Text style={[s.segT, { color: t.text }]}>{I.types[k].l}</Text></Pressable>)}
        </View>
      ))}
      {fr ? <Text style={[s.note, { color: t.text }]}>L’app compte ce que l’aliment absorbe à la friture.</Text> : (
        <View>
          {Platform.OS === 'ios' && (
            <Host matchContents={{ vertical: true }} style={{ alignSelf: 'stretch', opacity: set.q ? 0.45 : 1 }}>
              <Slider value={lv < 0 ? 2 : lv} min={0} max={4} step={1} modifiers={[tint(t.accent)]}
                onValueChange={(v: number) => { const l = Math.round(v); if (l !== lv) ch(oilLevel(set, l)); }} />
            </Host>
          )}
          <View style={s.words}>
            {I.words.map((w, i) => (
              <Pressable key={w} onPress={() => ch(oilLevel(set, i))} style={[s.word, lv === i && { backgroundColor: t.sunken }]} accessibilityRole="button" accessibilityState={{ selected: lv === i }}>
                <Text style={[s.wordT, { color: lv === i ? t.text : t.muted }]} numberOfLines={1} adjustsFontSizeToFit>{w}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      <View style={[s.card, { backgroundColor: t.card }]}>
        <Pressable onPress={() => setOpen(o => ({ ...o, c: !o.c }))} style={s.opt} accessibilityRole="button" accessibilityState={{ expanded: !!open.c }}>
          <Text style={[s.optL, { color: t.text }]}>Cuisson</Text>
          <Text style={[s.optV, { color: t.text }]}>{(I.cuissons.find(x => x[0] === set.c) || I.cuissons[0])[1]} ▾</Text>
        </Pressable>
        {open.c && (
          <View style={s.chips}>
            {I.cuissons.map(([k, l]) => (
              <Pressable key={k} onPress={() => ch(oilCook(set, k as OilSet['c']))} style={[s.chip, { backgroundColor: set.c === k ? t.action : t.sunken }]} accessibilityRole="button" accessibilityState={{ selected: set.c === k }}>
                <Text style={[s.chipT, { color: set.c === k ? t.onAction : t.text }]}>{l}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {!fr && (
          <>
            <Pressable onPress={() => setOpen(o => ({ ...o, q: !o.q }))} style={[s.opt, { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }]} accessibilityRole="button" accessibilityState={{ expanded: !!(open.q || set.q) }}>
              <Text style={[s.optL, { color: t.text }]}>Autre quantité</Text>
              <Text style={[s.optV, { color: t.text }]}>{set.q ? oilWord(I, { ...set, c: 'poele' }) : '›'}</Text>
            </Pressable>
            {(open.q || !!set.q) && (
              <View style={{ gap: space[2], paddingBottom: space[3] }}>
                <View style={[s.stepper, { backgroundColor: t.sunken }]}>
                  <Pressable onPress={() => ch(oilStep(I, set, -1))} style={s.stepB} accessibilityRole="button" accessibilityLabel="Moins"><Text style={[s.stepS, { color: t.text }]}>−</Text></Pressable>
                  <Text style={[s.stepV, { color: set.q ? t.text : t.muted }]}>{oilQText(I, set)}</Text>
                  <Pressable onPress={() => ch(oilStep(I, set, 1))} style={s.stepB} accessibilityRole="button" accessibilityLabel="Plus"><Text style={[s.stepS, { color: t.text }]}>+</Text></Pressable>
                </View>
                <View style={[s.seg, { backgroundColor: t.sunken }]}>
                  {I.units.map(([k, l]) => {
                    const on = oilQFrom(I, set).u === k;
                    return <Pressable key={k} onPress={() => ch(oilUnit(I, set, k as OilU))} style={[s.segB, on && { backgroundColor: t.card }]} accessibilityRole="button" accessibilityState={{ selected: on }}><Text style={[s.segT, { color: t.text }]}>{l}</Text></Pressable>;
                  })}
                </View>
              </View>
            )}
          </>
        )}
      </View>
      <View style={s.actions}>
        {onDelete && <Pressable onPress={onDelete} style={[s.del, { backgroundColor: t.sunken }]} accessibilityRole="button"><Text style={[s.delT, { color: t.text }]}>Supprimer</Text></Pressable>}
        <Pressable onPress={onOk} style={[s.ok, { backgroundColor: t.action }]} accessibilityRole="button"><Text style={[s.okT, { color: t.onAction }]}>OK · +{kcal} kcal</Text></Pressable>
      </View>
    </View>
  );
}

// ligne « 🫒 Huile · Moyen   +120 kcal › » de la fiche d'ajout (déjà remplie)
export function OilLine({ I, set, g, t, onPress }: { I: OilInfo; set: OilSet; g: number; t: Tokens; onPress: () => void }) {
  const k = oilKcal(I, set, g), lab = `${(I.types[set.t] || I.types.huile).l} · ${oilWord(I, set)}`;
  return (
    <Pressable onPress={onPress} style={[s.line, { backgroundColor: t.fn.warnFill + '17', borderColor: t.fn.warnFill + '4D' }]} accessibilityRole="button" accessibilityLabel={`${lab}, plus ${k} kilocalories`} accessibilityHint="Changer l’huile de cuisson">
      <Text style={[s.lineL, { color: t.text }]} numberOfLines={1}>{oilIco(I, set)} {lab}</Text>
      <Text style={[s.lineK, { color: t.text }]}>+{k} kcal ›</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { gap: space[3] },
  title: { fontSize: font.xl, fontWeight: '700' },
  note: { fontSize: font.md, paddingVertical: space[2] },
  seg: { flexDirection: 'row', borderRadius: radius.md, padding: 3 },
  segB: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: radius.sm },
  segT: { fontSize: font.sm, fontWeight: '600' },
  words: { flexDirection: 'row', gap: 2, marginTop: space[1] },
  word: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: radius.sm },
  wordT: { fontSize: 13, fontWeight: '600' },
  card: { borderRadius: radius.md, paddingHorizontal: space[4] },
  opt: { flexDirection: 'row', alignItems: 'center', paddingVertical: space[3] + 2 },
  optL: { flex: 1, fontSize: font.md },
  optV: { fontSize: font.md, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], paddingBottom: space[3] },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2] },
  chipT: { fontSize: font.sm, fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md },
  stepB: { paddingHorizontal: space[5], paddingVertical: space[2] },
  stepS: { fontSize: 24, fontWeight: '600' },
  stepV: { flex: 1, textAlign: 'center', fontSize: font.lg, fontWeight: '700', fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: space[2], marginTop: space[1] },
  del: { borderRadius: radius.md, paddingHorizontal: space[4], justifyContent: 'center' },
  delT: { fontSize: font.md, fontWeight: '600' },
  ok: { flex: 1, borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center' },
  okT: { fontSize: font.lg, fontWeight: '700' },
  line: { flexDirection: 'row', alignItems: 'center', gap: space[2], borderRadius: radius.md, borderWidth: 1, paddingHorizontal: space[4], paddingVertical: space[3] + 2 },
  lineL: { flex: 1, fontSize: font.md, fontWeight: '700' },
  lineK: { fontSize: font.md, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
