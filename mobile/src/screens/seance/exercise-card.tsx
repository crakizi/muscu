import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { act, type LiveEx } from '@/data/bridge';
import { type Ghost, ghostCmp, ghostSummary } from '@/data/ghost';
import { Rest } from '@/data/rest';
import { nextLabel } from '@/data/rest-logic';
import { BAR_LABEL, PlateBar } from '@/screens/seance/plate-bar';
import { SugPill } from '@/screens/seance/sug-pill';
import { font, radius, space, type Tokens } from '@/theme';

const e1rm = (w: number, r: number) => w * (1 + r / 30); // Epley, comme le web
const num = (v: number | string) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? 0 : n; };
const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

// Une carte par exercice. Visible : dernière fois, conseil, séries faites (grosses lignes, un tap = corriger),
// la série suivante avec son repère « Série 2 · la dernière fois 80 × 8 », et UN bouton « Valider ».
// Replié derrière « Options » : RIR, échauffement et la note de l'exercice (qui revient à la séance suivante).
// Idées : Hevy / Strong (précédent par série), Liftin' (1 tap) ; note qui suit = ce qui manque à Hevy et Strong (analyse du 28/11).
// Séance fantôme (idée de Vuthy) : ▲ ＝ ▼ sur chaque série par rapport à la même série la dernière fois, et le résumé dessous
// (Hevy montre « Précédent » mais ne dit jamais si on a fait mieux).
const ARROW: Record<Ghost, string> = { 1: '▲', 0: '＝', [-1]: '▼' };
const SAID: Record<Ghost, string> = { 1: 'mieux que la dernière fois', 0: 'pareil que la dernière fois', [-1]: 'moins bien que la dernière fois' };
const VERDICT = { up: 'Tu progresses', down: 'Un peu en dessous', stable: 'Stable' } as const;
export function ExerciseCard({ ex, i, inc, t, onRecord }: { ex: LiveEx; i: number; inc: number; t: Tokens; onRecord: () => void }) {
  const [w, setW] = useState(num(ex.draft.w));
  const [r, setR] = useState(num(ex.draft.r) || ex.rr[1]);
  const [rir, setRir] = useState<number | null>(null);
  const [wu, setWu] = useState(false);
  const [opts, setOpts] = useState(false);
  const [edit, setEdit] = useState<number | null>(null); // indice de la série validée qu'on corrige
  const [note, setNote] = useState(ex.note || ex.lastNote || '');
  const before = useRef<{ w: number; r: number; rir: number | null; wu: boolean } | null>(null); // la série suivante, mise de côté pendant une correction
  const work = ex.sets.filter(s => !s.wu);
  const shownNote = ex.note || ex.lastNote || '';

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

  const restore = () => { const b = before.current; if (b) { setW(b.w); setR(b.r); setRir(b.rir); setWu(b.wu); } before.current = null; setEdit(null); };
  const startEdit = (j: number) => {
    if (edit === j) { restore(); return; }
    if (edit == null) before.current = { w, r, rir, wu };
    const x = ex.sets[j]; setW(x.w); setR(x.r); setRir(x.rir ?? null); setWu(!!x.wu); setEdit(j);
    Haptics.selectionAsync();
  };
  const validate = () => {
    if (!(r > 0)) return;
    if (edit != null) { // correction : même champs, la série reste à sa place
      act('edit', { i, j: edit, w, r, rir: wu ? null : rir });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); restore(); return;
    }
    act('log', { i, w, r, rir: wu ? null : rir, wu });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // notification « Repos jusqu'à 21:16 · Élévations latérales · série 3 ensuite » (la série qui vient après ce repos)
    Rest.start(ex.id, wu ? 60 : ex.rest, nextLabel(ex.name, wu ? work.length + 1 : work.length + 2));
    if (!wu && ex.best && e1rm(w, r) > ex.best) onRecord();
    // série suivante : la même série la dernière fois s'il n'y a pas de conseil de charge, sinon on garde ce qu'on vient de faire
    const nx = !wu && ex.sug.w == null ? ex.last?.sets[work.length + 1] : undefined;
    if (nx) { setW(nx.w); setR(nx.r); }
    setRir(null); setWu(false);
  };
  const remove = () => { if (edit == null) return; act('del', { i, j: edit }); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); restore(); };
  const saveNote = () => { const v = note.trim(); if (v !== (ex.note || '') && !(v === (ex.lastNote || '') && !ex.note)) act('note', { i, note: v }); };

  // repère de la série en cours : la même série de la séance précédente (pas toute la ligne)
  const nextN = work.length + 1, prevSame = ex.last?.sets[work.length];
  const editN = edit != null ? ex.sets.slice(0, edit + 1).filter(x => !x.wu).length : 0;
  const cue = edit != null
    ? (ex.sets[edit]?.wu ? 'Correction de l’échauffement' : `Correction de la série ${editN}`)
    : wu ? 'Échauffement' : `Série ${nextN}${prevSame ? ` · la dernière fois ${fmt(prevSame.w)} × ${prevSame.r}` : ''}`;

  // poids de la barre (EZ, Smith…) : réglé une fois, gardé dans le profil (Smith : pas de valeur par défaut)
  const askBar = () => {
    const b = ex.bar; if (!b || Platform.OS !== 'ios') return;
    Alert.prompt(`Poids de la ${BAR_LABEL[b.kind]}`, 'En kilos, barre seule (regarde l’étiquette de la machine). 0 si tu ne sais pas : on compte alors juste les disques.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'OK', onPress: (v?: string) => { const kg = parseFloat(String(v ?? '').replace(',', '.')); if (!isNaN(kg) && kg >= 0) act('bar', { kind: b.kind, kg }); } },
    ], 'plain-text', b.kg != null ? String(b.kg).replace('.', ',') : '', 'decimal-pad');
  };

  let n = 0;
  const gc = (g: Ghost) => g > 0 ? t.fn.ok : g < 0 ? t.fn.err : t.muted;
  const sum = ex.last ? ghostSummary(ex.sets, ex.last.sets) : null;
  const openSheet = () => router.push({ pathname: '/exercice', params: { i: String(i) } });
  return (
    <View style={[s.card, { backgroundColor: t.card }]}>
      {/* vignette fixe (photo de départ, comme l'image de Liftin') + nom : un tap ouvre la fiche (mannequin, variantes…) */}
      <Pressable onPress={openSheet} style={s.head} accessibilityRole="button" accessibilityLabel={`${ex.name} : ouvrir la fiche (mannequin, muscles, variantes)`}>
        <Thumb uri={ex.img} t={t} />
        <View style={{ flex: 1 }}>
          <Text style={[s.name, { color: t.text }]}>{ex.name}</Text>
          {!!ex.focus.length && <Text style={[s.small, { color: t.muted }]}>{ex.focus.join(', ')}</Text>}
        </View>
      </Pressable>
      {!!shownNote && (
        <View style={s.noteRow} accessibilityLabel={`Note : ${shownNote}`}>
          <SymbolView name="note.text" size={13} tintColor={t.muted} fallback={<Text style={[s.small, { color: t.muted }]}>✎</Text>} />
          <Text style={[s.small, { color: t.muted, flex: 1 }]} numberOfLines={2}>{shownNote}</Text>
        </View>
      )}
      {ex.last && <Text style={[s.small, { color: t.muted, marginTop: space[2] }]}>Dernière fois : {ex.last.sets.map(x => `${fmt(x.w)}×${x.r}`).join(' · ')}</Text>}
      <SugPill sug={ex.sug} t={t} />

      {ex.sets.map((x, j) => {
        if (!x.wu) n++;
        const on = edit === j, g = x.wu ? null : ghostCmp(x, ex.last?.sets[n - 1]);
        return (
          <Pressable key={j} onPress={() => startEdit(j)} style={[s.setRow, { borderColor: t.line }, on && { backgroundColor: t.soft, borderRadius: radius.sm }]}
            accessibilityRole="button" accessibilityState={{ selected: on }}
            accessibilityLabel={`${x.wu ? 'Échauffement' : 'Série ' + n} : ${fmt(x.w)} kilos, ${x.r} répétitions${g != null ? ', ' + SAID[g] : ''}. Toucher pour corriger`}>
            <View style={[s.dot, { backgroundColor: x.wu ? t.sunken : t.action }]}><Text style={[s.dotTxt, { color: x.wu ? t.muted : t.onAction }]}>{x.wu ? 'É' : '✓'}</Text></View>
            <Text style={[s.setBig, { color: x.wu ? t.muted : t.text }]}>{fmt(x.w)} kg × {x.r}{g != null && <Text style={[s.ghost, { color: gc(g) }]}>{'  '}{ARROW[g]}</Text>}</Text>
            {x.rir != null && !x.wu && <Text style={[s.small, { color: t.muted }]}>RIR {x.rir}</Text>}
            <Text style={[s.chev, { color: t.muted }]}>›</Text>
          </Pressable>
        );
      })}
      {sum && (
        <View style={s.ghostSum} accessible accessibilityLabel={`${VERDICT[sum.verdict]} par rapport à la dernière fois : ${sum.up} mieux, ${sum.eq} pareil, ${sum.dn} moins bien, volume ${sum.dv >= 0 ? 'plus' : 'moins'} ${Math.abs(sum.dv)} pour cent`}>
          <SymbolView name={sum.verdict === 'up' ? 'chart.line.uptrend.xyaxis' : sum.verdict === 'down' ? 'chart.line.downtrend.xyaxis' : 'arrow.right'} size={14}
            tintColor={sum.verdict === 'up' ? t.fn.ok : sum.verdict === 'down' ? t.fn.err : t.muted} fallback={null} />
          <Text style={[s.small, { color: t.text, flex: 1 }]}>
            <Text style={{ fontWeight: '700' }}>{VERDICT[sum.verdict]}</Text> vs la dernière fois : <Text style={{ color: t.fn.ok, fontWeight: '700' }}>{sum.up}▲</Text> <Text style={{ color: t.muted, fontWeight: '700' }}>{sum.eq}＝</Text> <Text style={{ color: t.fn.err, fontWeight: '700' }}>{sum.dn}▼</Text> · volume {sum.dv >= 0 ? '+' : '−'}{Math.abs(sum.dv)} %
          </Text>
        </View>
      )}

      <View style={s.steppers}>
        <Stepper label="kg" value={fmt(w)} onMinus={() => setW(v => Math.max(0, Math.round((v - inc) * 10) / 10))} onPlus={() => setW(v => Math.round((v + inc) * 10) / 10)} onType={v => setW(num(v))} t={t} />
        <Stepper label="reps" value={String(r)} onMinus={() => setR(v => Math.max(1, v - 1))} onPlus={() => setR(v => v + 1)} onType={v => setR(Math.round(num(v)))} t={t} />
      </View>
      {ex.bar && !wu && <PlateBar total={w} bar={ex.bar} t={t} onPress={askBar} />}

      {opts && (
        <View style={{ gap: space[2], marginTop: space[3] }}>
          <View style={s.chips}>
            <Text style={[s.small, { color: t.muted }]}>RIR</Text>
            {[0, 1, 2, 3, 4].map(v => (
              <Chip key={v} on={rir === v && !wu} label={v === 4 ? '4+' : String(v)} onPress={() => { setRir(rir === v ? null : v); setWu(false); }} t={t} />
            ))}
            {edit == null && <Chip on={wu} label="Échauffement" onPress={() => setWu(!wu)} t={t} />}
          </View>
          <TextInput value={note} onChangeText={setNote} onEndEditing={saveNote} onSubmitEditing={saveNote} returnKeyType="done" maxLength={80}
            placeholder="Note (ex. siège cran 4, prise neutre)" placeholderTextColor={t.muted}
            style={[s.noteInput, { backgroundColor: t.sunken, color: t.text }]} accessibilityLabel="Note de l’exercice, elle revient à la prochaine séance" />
        </View>
      )}

      <Text style={[s.small, s.cue, { color: t.muted }]}>{cue}</Text>
      {edit != null ? (
        <View style={s.actions}>
          <Pressable onPress={validate} style={[s.validate, { backgroundColor: t.action }]} accessibilityRole="button" accessibilityLabel={`Enregistrer ${fmt(w)} kilos, ${r} répétitions`}>
            <Text style={[s.validateTxt, { color: t.onAction }]} numberOfLines={1}>✓ Enregistrer</Text>
          </Pressable>
          <Pressable onPress={remove} style={[s.side, { backgroundColor: t.sunken }]} accessibilityRole="button" accessibilityLabel="Supprimer cette série"><Text style={[s.sideTxt, { color: t.fn.err }]}>Supprimer</Text></Pressable>
          <Pressable onPress={restore} style={[s.side, { paddingHorizontal: space[2] }]} accessibilityRole="button"><Text style={[s.sideTxt, { color: t.muted }]}>Annuler</Text></Pressable>
        </View>
      ) : (
        <View style={s.actions}>
          <Pressable onPress={validate} style={[s.validate, { backgroundColor: t.action }]} accessibilityRole="button">
            <Text style={[s.validateTxt, { color: t.onAction }]}>✓ {wu ? 'Échauffement ' : ''}{fmt(w)} kg × {r}</Text>
          </Pressable>
          <Pressable onPress={() => setOpts(!opts)} style={[s.side, { backgroundColor: t.sunken }]} accessibilityLabel="Options : RIR, échauffement, note"><Text style={[s.sideTxt, { color: t.text }]}>{opts ? 'Moins' : 'Options'}</Text></Pressable>
          {work.length > 0 && <Pressable onPress={() => act('done', { i })} style={[s.side, { backgroundColor: t.sunken }]}><Text style={[s.sideTxt, { color: t.text }]}>Fini</Text></Pressable>}
        </View>
      )}
    </View>
  );
}

// photo de départ du mouvement ; hors ligne sans cache ou sans photo : silhouette neutre
function Thumb({ uri, t }: { uri?: string | null; t: Tokens }) {
  const [err, setErr] = useState(false);
  return (
    <View style={[s.thumb, { backgroundColor: t.sunken }]}>
      {uri && !err
        ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" transition={150} onError={() => setErr(true)} accessibilityIgnoresInvertColors />
        : <SymbolView name="figure.strengthtraining.traditional" size={30} tintColor={t.muted} fallback={<Text style={{ color: t.muted, fontSize: 26 }}>🏋</Text>} />}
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
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  thumb: { width: 64, height: 64, borderRadius: radius.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  small: { fontSize: font.sm },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[2], borderBottomWidth: StyleSheet.hairlineWidth },
  dot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  dotTxt: { fontSize: font.sm, fontWeight: '700' },
  setBig: { fontSize: 22, fontWeight: '700', flex: 1, fontVariant: ['tabular-nums'] },
  ghost: { fontSize: font.md, fontWeight: '700' },
  ghostSum: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: space[2] },
  steppers: { flexDirection: 'row', gap: space[3], marginTop: space[3] },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md },
  stepBtn: { paddingHorizontal: space[4], paddingVertical: space[3] },
  stepSign: { fontSize: 22, fontWeight: '600' },
  stepVal: { flex: 1, textAlign: 'center', fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'], paddingVertical: space[2] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: space[1], marginTop: 2 },
  noteInput: { borderRadius: radius.md, paddingHorizontal: space[3], paddingVertical: space[3], fontSize: font.md },
  cue: { marginTop: space[3] },
  chev: { fontSize: font.lg },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2] },
  actions: { flexDirection: 'row', gap: space[2], marginTop: space[2] },
  validate: { flex: 1, borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center' },
  validateTxt: { fontSize: font.lg, fontWeight: '700' },
  side: { borderRadius: radius.md, paddingHorizontal: space[3], justifyContent: 'center' },
  sideTxt: { fontSize: font.sm, fontWeight: '600' },
});
