import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { act, type LiveEx } from '@/data/bridge';
import { Rest } from '@/data/rest';
import { font, radius, space, type Tokens } from '@/theme';

const e1rm = (w: number, r: number) => w * (1 + r / 30); // Epley, comme le web
const num = (v: number | string) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? 0 : n; };
const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

// Une carte par exercice. Ce qui est visible : dernière fois, conseil, séries faites (grosses lignes),
// la série suivante (charge, reps) et UN bouton « Valider ». Replié derrière « Options » : RIR et échauffement.
export function ExerciseCard({ ex, i, inc, t, onRecord }: { ex: LiveEx; i: number; inc: number; t: Tokens; onRecord: () => void }) {
  const [w, setW] = useState(num(ex.draft.w));
  const [r, setR] = useState(num(ex.draft.r) || ex.rr[1]);
  const [rir, setRir] = useState<number | null>(null);
  const [wu, setWu] = useState(false);
  const [opts, setOpts] = useState(false);
  const work = ex.sets.filter(s => !s.wu);

  if (ex.done) {
    return (
      <Pressable onPress={() => act('reopen', { i })} style={[s.card, s.doneCard, { backgroundColor: t.card, borderColor: t.line }]} accessibilityRole="button" accessibilityLabel={`${ex.name}, terminé, toucher pour modifier`}>
        <Text style={[s.check, { color: t.fn.ok }]}>✓</Text>
        <View style={{ flex: 1 }}>
          <Text style={[s.doneName, { color: t.text }]}>{ex.name}</Text>
          <Text style={[s.small, { color: t.muted }]}>{work.length} série{work.length > 1 ? 's' : ''} · {work.map(x => `${fmt(x.w)}×${x.r}`).join(' · ')}</Text>
        </View>
        <Text style={[s.small, { color: t.accent }]}>Modifier</Text>
      </Pressable>
    );
  }

  const validate = () => {
    if (!(r > 0)) return;
    act('log', { i, w, r, rir: wu ? null : rir, wu });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Rest.start(ex.id, wu ? 60 : ex.rest);
    if (!wu && ex.best && e1rm(w, r) > ex.best) onRecord();
    setRir(null); setWu(false);
  };
  const del = (j: number) => Alert.alert('Supprimer cette série ?', undefined, [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: () => act('del', { i, j }) }]);

  let n = 0;
  return (
    <View style={[s.card, { backgroundColor: t.card }]}>
      <Text style={[s.name, { color: t.text }]}>{ex.name}</Text>
      {!!ex.focus.length && <Text style={[s.small, { color: t.muted }]}>{ex.focus.join(', ')}</Text>}
      {ex.last && <Text style={[s.small, { color: t.muted, marginTop: space[2] }]}>Dernière fois : {ex.last.sets.map(x => `${fmt(x.w)}×${x.r}`).join(' · ')}</Text>}
      <View style={[s.sug, { backgroundColor: t.soft }]}><Text style={[s.sugTxt, { color: t.text }]}>{ex.sug.text}</Text></View>

      {ex.sets.map((x, j) => {
        if (!x.wu) n++;
        return (
          <Pressable key={j} onLongPress={() => del(j)} style={[s.setRow, { borderColor: t.line }]} accessibilityLabel={`${x.wu ? 'Échauffement' : 'Série ' + n} : ${fmt(x.w)} kilos, ${x.r} répétitions. Appui long pour supprimer`}>
            <View style={[s.dot, { backgroundColor: x.wu ? t.sunken : t.action }]}><Text style={[s.dotTxt, { color: x.wu ? t.muted : t.onAction }]}>{x.wu ? 'É' : '✓'}</Text></View>
            <Text style={[s.setBig, { color: x.wu ? t.muted : t.text }]}>{fmt(x.w)} kg × {x.r}</Text>
            {x.rir != null && !x.wu && <Text style={[s.small, { color: t.muted }]}>RIR {x.rir}</Text>}
          </Pressable>
        );
      })}

      <View style={s.steppers}>
        <Stepper label="kg" value={fmt(w)} onMinus={() => setW(v => Math.max(0, Math.round((v - inc) * 10) / 10))} onPlus={() => setW(v => Math.round((v + inc) * 10) / 10)} onType={v => setW(num(v))} t={t} />
        <Stepper label="reps" value={String(r)} onMinus={() => setR(v => Math.max(1, v - 1))} onPlus={() => setR(v => v + 1)} onType={v => setR(Math.round(num(v)))} t={t} />
      </View>

      {opts && (
        <View style={s.chips}>
          <Text style={[s.small, { color: t.muted }]}>RIR</Text>
          {[0, 1, 2, 3, 4].map(v => (
            <Chip key={v} on={rir === v && !wu} label={v === 4 ? '4+' : String(v)} onPress={() => { setRir(rir === v ? null : v); setWu(false); }} t={t} />
          ))}
          <Chip on={wu} label="Échauffement" onPress={() => setWu(!wu)} t={t} />
        </View>
      )}

      <View style={s.actions}>
        <Pressable onPress={validate} style={[s.validate, { backgroundColor: t.action }]} accessibilityRole="button">
          <Text style={[s.validateTxt, { color: t.onAction }]}>✓ {wu ? 'Échauffement ' : ''}{fmt(w)} kg × {r}</Text>
        </Pressable>
        <Pressable onPress={() => setOpts(!opts)} style={[s.side, { backgroundColor: t.sunken }]} accessibilityLabel="Options : RIR et échauffement"><Text style={[s.sideTxt, { color: t.text }]}>{opts ? 'Moins' : 'Options'}</Text></Pressable>
        {work.length > 0 && <Pressable onPress={() => act('done', { i })} style={[s.side, { backgroundColor: t.sunken }]}><Text style={[s.sideTxt, { color: t.text }]}>Fini</Text></Pressable>}
      </View>
    </View>
  );
}

function Stepper({ label, value, onMinus, onPlus, onType, t }: { label: string; value: string; onMinus: () => void; onPlus: () => void; onType: (v: string) => void; t: Tokens }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[s.small, { color: t.muted, marginBottom: 4 }]}>{label}</Text>
      <View style={[s.stepper, { backgroundColor: t.sunken }]}>
        <Pressable onPress={onMinus} style={s.stepBtn} accessibilityLabel={`Moins, ${label}`}><Text style={[s.stepSign, { color: t.text }]}>−</Text></Pressable>
        <TextInput value={value} onChangeText={onType} keyboardType="decimal-pad" selectTextOnFocus style={[s.stepVal, { color: t.text }]} accessibilityLabel={label} />
        <Pressable onPress={onPlus} style={s.stepBtn} accessibilityLabel={`Plus, ${label}`}><Text style={[s.stepSign, { color: t.text }]}>+</Text></Pressable>
      </View>
    </View>
  );
}

function Chip({ on, label, onPress, t }: { on: boolean; label: string; onPress: () => void; t: Tokens }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, { backgroundColor: on ? t.action : t.sunken }]} accessibilityState={{ selected: on }}>
      <Text style={[s.small, { color: on ? t.onAction : t.text, fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: space[4], gap: space[1] },
  doneCard: { flexDirection: 'row', alignItems: 'center', gap: space[3], borderWidth: StyleSheet.hairlineWidth },
  check: { fontSize: 22, fontWeight: '700' },
  doneName: { fontSize: font.md, fontWeight: '600' },
  name: { fontSize: font.lg + 2, fontWeight: '700' },
  small: { fontSize: font.sm },
  sug: { borderRadius: radius.md, padding: space[3], marginVertical: space[2] },
  sugTxt: { fontSize: font.sm, lineHeight: 18 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[2], borderBottomWidth: StyleSheet.hairlineWidth },
  dot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  dotTxt: { fontSize: font.sm, fontWeight: '700' },
  setBig: { fontSize: 22, fontWeight: '700', flex: 1, fontVariant: ['tabular-nums'] },
  steppers: { flexDirection: 'row', gap: space[3], marginTop: space[3] },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md },
  stepBtn: { paddingHorizontal: space[4], paddingVertical: space[3] },
  stepSign: { fontSize: 22, fontWeight: '600' },
  stepVal: { flex: 1, textAlign: 'center', fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'], paddingVertical: space[2] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2], marginTop: space[3] },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2] },
  actions: { flexDirection: 'row', gap: space[2], marginTop: space[3] },
  validate: { flex: 1, borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center' },
  validateTxt: { fontSize: font.lg, fontWeight: '700' },
  side: { borderRadius: radius.md, paddingHorizontal: space[3], justifyContent: 'center' },
  sideTxt: { fontSize: font.sm, fontWeight: '600' },
});
