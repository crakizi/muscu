import { Feel, Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { act, type LiveEx, useSeance } from '@/data/bridge';
import { Chrono } from '@/data/chrono';
import { type Ghost, ghostCmp, ghostSummary } from '@/data/ghost';
import { draftM, fmtSec, fmtSet, fmtShort, liveRecordKind, type MSet, recordLabel, sugM, sugPillM, volLabel } from '@/data/measure';
import { Rest } from '@/data/rest';
import { nextLabel } from '@/data/rest-logic';
import { sugPill } from '@/data/sug';
import { BAR_LABEL, PlateBar } from '@/screens/seance/plate-bar';
import { SugPill } from '@/screens/seance/sug-pill';
import { ExThumb } from '@/components/ex-thumb';
import { font, radius, space, type Tokens } from '@/theme';

const num = (v: number | string) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? 0 : n; };
const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Une carte par exercice. Visible : dernière fois, conseil, séries faites (grosses lignes, un tap = corriger),
// la série suivante avec son repère « Série 2 · la dernière fois 80 × 8 », et UN bouton « Valider ».
// Replié derrière « Options » : RIR, échauffement et la note de l'exercice (qui revient à la séance suivante).
// Idées : d'autres applis (précédent par série), une autre appli (1 tap) ; note qui suit = ce qui manque à d'autres applis (analyse du 28/11).
// Séance fantôme (idée de Vuthy) : ▲ ＝ ▼ sur chaque série par rapport à la même série la dernière fois, et le résumé dessous
// (une autre appli montre « Précédent » mais ne dit jamais si on a fait mieux).
// Types de mesure (livraison 3b, option B choisie par Vuthy le 30/11) : les champs changent selon ce qu'on note
// (reps seules, lest +kg, aide −kg, durée avec chrono ▶, distance km + min) ; poids × reps inchangé.
const ARROW: Record<Ghost, string> = { 1: '▲', 0: '＝', [-1]: '▼' };
const SAID: Record<Ghost, string> = { 1: 'mieux que la dernière fois', 0: 'pareil que la dernière fois', [-1]: 'moins bien que la dernière fois' };
const VERDICT = { up: 'Tu progresses', down: 'Un peu en dessous', stable: 'Stable' } as const;
type Vals = { w: number; r: number; sec?: number; km?: number };
export function ExerciseCard({ ex, i, wid, inc, t, onRecord }: { ex: LiveEx; i: number; wid: string; inc: number; t: Tokens; onRecord: (label: string) => void }) {
  const svm = useSeance().vm, restAuto = svm?.restAuto !== false, restWu = svm?.restWu ?? 60; // Réglages › Séance › Repos (28/12)
  const mt = ex.mt ?? 'wr', noRir = mt === 'time' || mt === 'dist' || !!ex.rirOff; // RIR : réglage du programme (bloc 2)
  // pré-remplissage : poids × reps comme avant (le moteur) ; autres types : même ordre que le web (measure.ts)
  const d0 = mt === 'wr' ? null : draftM(mt, ex.sets, ex.last?.sets ?? null, ex.rr, inc);
  const [w, setW] = useState(d0 ? d0.w : num(ex.draft.w));
  const [r, setR] = useState(d0 ? d0.r : num(ex.draft.r) || ex.rr[1]);
  const [sec, setSec] = useState(d0?.sec ?? 0);
  const [km, setKm] = useState(d0?.km ?? 0);
  const [min, setMin] = useState(d0 && mt === 'dist' ? Math.round(d0.sec / 6) / 10 : 0);
  const [rir, setRir] = useState<number | null>(null);
  const [wu, setWu] = useState(false);
  const [opts, setOpts] = useState(false);
  const [edit, setEdit] = useState<number | null>(null); // indice de la série validée qu'on corrige
  const [note, setNote] = useState(ex.note || ex.lastNote || '');
  const before = useRef<{ w: number; r: number; sec: number; km: number; min: number; rir: number | null; wu: boolean } | null>(null); // la série suivante, mise de côté pendant une correction
  const work = ex.sets.filter(s => !s.wu);
  const shownNote = ex.note || ex.lastNote || '';
  // chrono (durée) : hors de l'écran, il continue si la carte est redessinée ou qu'on ouvre la fiche ;
  // il suit l'exercice (pas la place de la carte) : monter / retirer un exercice ne le déplace pas sur un autre
  const ckey = `${wid}:${ex.id}`;
  const run = useSyncExternalStore(Chrono.subscribe, () => Chrono.get(ckey));
  const [, tick] = useState(0);
  useEffect(() => {
    if (!run) return;
    const iv = setInterval(() => { tick(v => v + 1); if (Chrono.goalHit(ckey)) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }, 250);
    return () => clearInterval(iv);
  }, [run, ckey]);

  if (ex.done) {
    return (
      <Pressable onPress={() => act('reopen', { i })} style={[s.card, s.doneCard, { backgroundColor: t.card, borderColor: t.line }]} accessibilityRole="button" accessibilityLabel={`${ex.name}, terminé, toucher pour modifier`}>
        <Text style={[s.check, { color: t.fn.ok }]}>✓</Text>
        <View style={{ flex: 1 }}>
          <Text style={[s.doneName, { color: t.text }]}>{ex.name}</Text>
          <Text style={[s.small, { color: t.muted }]}>{work.length} série{work.length > 1 ? 's' : ''} · {work.map(x => fmtShort(x, mt)).join(' · ')}</Text>
        </View>
        <Text style={[s.small, { color: t.accent }]}>Modifier</Text>
      </Pressable>
    );
  }

  const restore = () => { const b = before.current; if (b) { setW(b.w); setR(b.r); setSec(b.sec); setKm(b.km); setMin(b.min); setRir(b.rir); setWu(b.wu); } before.current = null; setEdit(null); };
  const startEdit = (j: number) => {
    if (edit === j) { restore(); return; }
    if (edit == null) before.current = { w, r, sec, km, min, rir, wu };
    const x = ex.sets[j]; setW(x.w); setR(x.r); setSec(x.sec ?? 0); setKm(x.km ?? 0); setMin(Math.round((x.sec ?? 0) / 6) / 10); setRir(x.rir ?? null); setWu(!!x.wu); setEdit(j);
    Haptics.selectionAsync();
  };
  // la série selon le type, ou null si incomplète
  const vals = (secOver?: number): Vals | null => {
    if (mt === 'time') { const v = Math.round(secOver ?? sec); return v > 0 ? { w: 0, r: 0, sec: v } : null; }
    if (mt === 'dist') return km > 0 ? { w: 0, r: 0, km: Math.round(km * 100) / 100, sec: Math.round(min * 60) } : null;
    return r > 0 ? { w: mt === 'r' ? 0 : w, r } : null;
  };
  const validate = (secOver?: number) => {
    const v = vals(secOver); if (!v) return;
    if (edit != null) { // correction : même champs, la série reste à sa place
      act('edit', { i, j: edit, ...v, rir: wu || noRir ? null : rir });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); restore(); return;
    }
    act('log', { i, ...v, rir: wu || noRir ? null : rir, wu });
    Feel.setDone(); // Profil › Sons et vibrations (19/12)
    // notification « Repos jusqu'à 21:16 · Élévations latérales · série 3 ensuite » (la série qui vient après ce repos)
    // superset (bloc 2, livraison C) : on enchaîne, le repos se lance après le dernier exercice du groupe
    if (restAuto && (wu || ex.ssRest !== false)) Rest.start(ex.id, wu ? restWu : ex.rest, nextLabel(ex.name, wu ? work.length + 1 : work.length + 2));
    const rk = liveRecordKind(v, wu, ex, mt); if (rk) onRecord(recordLabel(rk, v)); // « charge max », « reps max »… (maquette corrigée du 03/12)
    if (v.sec != null && mt === 'time') setSec(v.sec);
    // série suivante (poids × reps) : la même série la dernière fois s'il n'y a pas de conseil de charge, sinon on garde ce qu'on vient de faire
    const nx = mt === 'wr' && !wu && ex.sug.w == null ? ex.last?.sets[work.length + 1] : undefined;
    if (nx) { setW(nx.w); setR(nx.r); }
    setRir(null); setWu(false);
  };
  const remove = () => { if (edit == null) return; act('del', { i, j: edit }); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); restore(); };
  const saveNote = () => { const v = note.trim(); if (v !== (ex.note || '') && !(v === (ex.lastNote || '') && !ex.note)) act('note', { i, note: v }); };
  const goChrono = () => { Chrono.start(ckey, Math.round(sec)); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); };
  const stopChrono = () => { const v = Chrono.stop(ckey); if (v != null) validate(v); };

  // repère de la série en cours : la même série de la séance précédente (pas toute la ligne)
  const nextN = work.length + 1, prevSame = ex.last?.sets[work.length];
  const editN = edit != null ? ex.sets.slice(0, edit + 1).filter(x => !x.wu).length : 0;
  const cue = edit != null
    ? (ex.sets[edit]?.wu ? 'Correction de l’échauffement' : `Correction de la série ${editN}`)
    : wu ? 'Échauffement' : `Série ${nextN}${ex.hint ?? ''}${prevSame ? ` · la dernière fois ${mt === 'wr' ? `${fmt(prevSame.w)} × ${prevSame.r}` : fmtSet(prevSame, mt)}` : ''}`;
  const cur = vals(); const curTxt = cur ? (mt === 'wr' ? `${fmt(cur.w)} kg × ${cur.r}` : fmtSet(cur as MSet, mt)) : '';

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
  const sum = ex.last ? ghostSummary(ex.sets, ex.last.sets, mt, ex.bw) : null;
  const pill = mt === 'wr' ? sugPill(ex.sug) : sugPillM(sugM(mt, ex.last?.sets ?? null, ex.rr, inc), mt);
  const openSheet = () => router.push({ pathname: '/exercice', params: { i: String(i) } });
  const running = edit == null && mt === 'time' && run != null;
  const el = running ? Chrono.elapsed(ckey) : 0, hit = running && run!.goal > 0 && el >= run!.goal;
  const stepW = (lbl: string) => <Stepper label={lbl} value={fmt(w)} onMinus={() => setW(v => Math.max(0, Math.round((v - inc) * 10) / 10))} onPlus={() => setW(v => Math.round((v + inc) * 10) / 10)} onType={v => setW(num(v))} t={t} />;
  const stepR = <Stepper label="reps" value={String(r)} onMinus={() => setR(v => Math.max(1, v - 1))} onPlus={() => setR(v => v + 1)} onType={v => setR(Math.round(num(v)))} t={t} />;
  return (
    <View style={[s.card, { backgroundColor: t.card }, ex.ss ? { borderLeftWidth: 4, borderLeftColor: t.roles.soft } : null]}>
      {!!ex.ss && <Text style={[s.ssTag, { color: t.accent }]}>⛓ Superset {ex.ss}{ex.ssNext ? ` · puis ${ex.ssNext}` : ' · repos après celui-ci'}</Text>}
      {/* vignette fixe (photo de départ, comme l'image d'une autre appli) + nom : un tap ouvre la fiche (mannequin, variantes…) */}
      <Pressable onPress={openSheet} style={s.head} accessibilityRole="button" accessibilityLabel={`${ex.name} : ouvrir la fiche (mannequin, muscles, variantes)`}>
        <ExThumb size={64} uri={ex.img} exId={ex.id} t={t} />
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
      {ex.last && <Text style={[s.small, { color: t.muted, marginTop: space[2] }]}>Dernière fois : {ex.last.sets.map(x => fmtShort(x, mt)).join(' · ')}</Text>}
      <SugPill pill={pill} t={t} />

      {ex.sets.map((x, j) => {
        if (!x.wu) n++;
        const on = edit === j, g = x.wu ? null : ghostCmp(x, ex.last?.sets[n - 1], mt, ex.bw), txt = mt === 'wr' ? `${fmt(x.w)} kg × ${x.r}` : fmtSet(x, mt);
        return (
          <Pressable key={j} onPress={() => startEdit(j)} style={[s.setRow, { borderColor: t.line }, on && { backgroundColor: t.soft, borderRadius: radius.sm }]}
            accessibilityRole="button" accessibilityState={{ selected: on }}
            accessibilityLabel={`${x.wu ? 'Échauffement' : 'Série ' + n} : ${mt === 'wr' ? `${fmt(x.w)} kilos, ${x.r} répétitions` : txt}${g != null ? ', ' + SAID[g] : ''}. Toucher pour corriger`}>
            <View style={[s.dot, { backgroundColor: x.wu ? t.sunken : t.action }]}><Text style={[s.dotTxt, { color: x.wu ? t.muted : t.onAction }]}>{x.wu ? 'É' : '✓'}</Text></View>
            <Text style={[s.setBig, { color: x.wu ? t.muted : t.text }]}>{txt}{g != null && <Text style={[s.ghost, { color: gc(g) }]}>{'  '}{ARROW[g]}</Text>}</Text>
            {x.rir != null && !x.wu && <Text style={[s.small, { color: t.muted }]}>RIR {x.rir}</Text>}
            <Text style={[s.chev, { color: t.muted }]}>›</Text>
          </Pressable>
        );
      })}
      {sum && (
        <View style={s.ghostSum} accessible accessibilityLabel={`${VERDICT[sum.verdict]} par rapport à la dernière fois : ${sum.up} mieux, ${sum.eq} pareil, ${sum.dn} moins bien, ${volLabel(mt)} ${sum.dv >= 0 ? 'plus' : 'moins'} ${Math.abs(sum.dv)} pour cent`}>
          <SymbolView name={sum.verdict === 'up' ? 'chart.line.uptrend.xyaxis' : sum.verdict === 'down' ? 'chart.line.downtrend.xyaxis' : 'arrow.right'} size={14}
            tintColor={sum.verdict === 'up' ? t.fn.ok : sum.verdict === 'down' ? t.fn.err : t.muted} fallback={null} />
          <Text style={[s.small, { color: t.text, flex: 1 }]}>
            <Text style={{ fontWeight: '700' }}>{VERDICT[sum.verdict]}</Text> vs la dernière fois : <Text style={{ color: t.fn.ok, fontWeight: '700' }}>{sum.up}▲</Text> <Text style={{ color: t.muted, fontWeight: '700' }}>{sum.eq}＝</Text> <Text style={{ color: t.fn.err, fontWeight: '700' }}>{sum.dn}▼</Text> · {volLabel(mt)} {sum.dv >= 0 ? '+' : '−'}{Math.abs(sum.dv)} %
          </Text>
        </View>
      )}

      {running ? (
        <View style={s.chrono} accessible accessibilityLabel={`Chrono : ${el} secondes${run!.goal ? `, objectif ${run!.goal} secondes` : ''}`}>
          <Text style={[s.chronoVal, { color: hit ? t.fn.ok : t.text }]}>{clock(el)}</Text>
          {run!.goal > 0 && <Text style={[s.small, { color: t.muted }]}>Objectif {fmtSec(run!.goal)}</Text>}
        </View>
      ) : (
        <View style={s.steppers}>
          {mt === 'time' && <Stepper label="durée (s)" value={String(Math.round(sec))} onMinus={() => setSec(v => Math.max(5, v - 5))} onPlus={() => setSec(v => v + 5)} onType={v => setSec(Math.round(num(v)))} t={t} />}
          {mt === 'dist' && <Stepper label="km" value={fmt(km)} onMinus={() => setKm(v => Math.max(0, Math.round((v - 0.5) * 10) / 10))} onPlus={() => setKm(v => Math.round((v + 0.5) * 10) / 10)} onType={v => setKm(num(v))} t={t} />}
          {mt === 'dist' && <Stepper label="min" value={fmt(min)} onMinus={() => setMin(v => Math.max(0, Math.round(v - 1)))} onPlus={() => setMin(v => Math.round(v + 1))} onType={v => setMin(num(v))} t={t} />}
          {(mt === 'wr' || mt === 'lest' || mt === 'assist') && stepW(mt === 'lest' ? 'lest +kg' : mt === 'assist' ? 'aide −kg' : 'kg')}
          {(mt === 'wr' || mt === 'r' || mt === 'lest' || mt === 'assist') && stepR}
        </View>
      )}
      {mt === 'wr' && ex.bar && !wu && <PlateBar total={w} bar={ex.bar} t={t} onPress={askBar} />}

      {opts && !running && (
        <View style={{ gap: space[2], marginTop: space[3] }}>
          <View style={s.chips}>
            {!noRir && <Text style={[s.small, { color: t.muted }]}>RIR</Text>}
            {!noRir && [0, 1, 2, 3, 4].map(v => (
              <Chip key={v} on={rir === v && !wu} label={v === 4 ? '4+' : String(v)} onPress={() => { setRir(rir === v ? null : v); setWu(false); }} t={t} />
            ))}
            {edit == null && <Chip on={wu} label="Échauffement" onPress={() => setWu(!wu)} t={t} />}
          </View>
          <TextInput value={note} onChangeText={setNote} onEndEditing={saveNote} onSubmitEditing={saveNote} returnKeyType="done" maxLength={80}
            placeholder="Note (ex. siège cran 4, prise neutre)" placeholderTextColor={t.muted}
            style={[s.noteInput, { backgroundColor: t.sunken, color: t.text }]} accessibilityLabel="Note de l’exercice, elle revient à la prochaine séance" />
        </View>
      )}

      {!running && <Text style={[s.small, s.cue, { color: t.muted }]}>{cue}</Text>}
      {edit != null ? (
        <View style={s.actions}>
          <Pressable onPress={() => validate()} style={[s.validate, { backgroundColor: t.action }]} accessibilityRole="button" accessibilityLabel={`Enregistrer ${curTxt}`}>
            <Text style={[s.validateTxt, { color: t.onAction }]} numberOfLines={1}>✓ Enregistrer</Text>
          </Pressable>
          <Pressable onPress={remove} style={[s.side, { backgroundColor: t.sunken }]} accessibilityRole="button" accessibilityLabel="Supprimer cette série"><Text style={[s.sideTxt, { color: t.fn.err }]}>Supprimer</Text></Pressable>
          <Pressable onPress={restore} style={[s.side, { paddingHorizontal: space[2] }]} accessibilityRole="button"><Text style={[s.sideTxt, { color: t.muted }]}>Annuler</Text></Pressable>
        </View>
      ) : running ? (
        <View style={s.actions}>
          <Pressable onPress={stopChrono} style={[s.validate, { backgroundColor: t.action }]} accessibilityRole="button" accessibilityLabel="Arrêter le chrono et noter la série">
            <Text style={[s.validateTxt, { color: t.onAction }]}>■ Arrêter et noter</Text>
          </Pressable>
          <Pressable onPress={() => Chrono.cancel(ckey)} style={[s.side, { paddingHorizontal: space[3] }]} accessibilityRole="button" accessibilityLabel="Annuler le chrono, rien n’est noté"><Text style={[s.sideTxt, { color: t.muted }]}>Annuler</Text></Pressable>
        </View>
      ) : mt === 'time' ? (
        <>
          <View style={s.actions}>
            <Pressable onPress={goChrono} style={[s.validate, { backgroundColor: t.action }]} accessibilityRole="button" accessibilityLabel={`Lancer le chrono, objectif ${Math.round(sec)} secondes`}>
              <Text style={[s.validateTxt, { color: t.onAction }]}>▶ Lancer le chrono</Text>
            </Pressable>
            <Pressable onPress={() => setOpts(!opts)} style={[s.side, { backgroundColor: t.sunken }]} accessibilityLabel="Options : échauffement, note"><Text style={[s.sideTxt, { color: t.text }]}>{opts ? 'Moins' : 'Options'}</Text></Pressable>
            {work.length > 0 && <Pressable onPress={() => act('done', { i })} style={[s.side, { backgroundColor: t.sunken }]}><Text style={[s.sideTxt, { color: t.text }]}>Fini</Text></Pressable>}
          </View>
          <Pressable onPress={() => validate()} style={s.later} accessibilityRole="button" accessibilityLabel={`Noter ${curTxt} sans chrono`}>
            <Text style={[s.sideTxt, { color: t.accent }]}>Noter {curTxt} sans chrono</Text>
          </Pressable>
        </>
      ) : (
        <View style={s.actions}>
          <Pressable onPress={() => validate()} style={[s.validate, { backgroundColor: t.action }]} accessibilityRole="button">
            <Text style={[s.validateTxt, { color: t.onAction }]} numberOfLines={1}>✓ {wu ? 'Échauffement ' : ''}{curTxt}</Text>
          </Pressable>
          <Pressable onPress={() => setOpts(!opts)} style={[s.side, { backgroundColor: t.sunken }]} accessibilityLabel={noRir ? 'Options : échauffement, note' : 'Options : RIR, échauffement, note'}><Text style={[s.sideTxt, { color: t.text }]}>{opts ? 'Moins' : 'Options'}</Text></Pressable>
          {work.length > 0 && <Pressable onPress={() => act('done', { i })} style={[s.side, { backgroundColor: t.sunken }]}><Text style={[s.sideTxt, { color: t.text }]}>Fini</Text></Pressable>}
        </View>
      )}
    </View>
  );
}

// photo de départ du mouvement ; hors ligne sans cache ou sans photo : silhouette neutre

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
  ssTag: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  card: { borderRadius: radius.lg, padding: space[4], gap: space[1] },
  doneCard: { flexDirection: 'row', alignItems: 'center', gap: space[3], borderWidth: StyleSheet.hairlineWidth },
  check: { fontSize: 22, fontWeight: '700' },
  doneName: { fontSize: font.md, fontWeight: '600' },
  name: { fontSize: font.lg + 2, fontWeight: '700' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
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
  chrono: { alignItems: 'center', marginTop: space[3], gap: 2 },
  chronoVal: { fontSize: 56, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  later: { alignItems: 'center', paddingVertical: space[3] },
  side: { borderRadius: radius.md, paddingHorizontal: space[3], justifyContent: 'center' },
  sideTxt: { fontSize: font.sm, fontWeight: '600' },
});
