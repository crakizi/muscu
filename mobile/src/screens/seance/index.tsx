import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/screen-header';
import { act, useSeance } from '@/data/bridge';
import { Chrono } from '@/data/chrono';
import { navOnce } from '@/data/once';
import { Rest } from '@/data/rest';
import { ExerciseCard } from '@/screens/seance/exercise-card';
import { font, radius, space, useTokens, type Tokens } from '@/theme';

const dur = (ms: number) => { const m = Math.floor(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };

// Écran Séance natif (étape 2 de la migration). Les données et les calculs viennent de l'app web (src/data/bridge.ts).
export function Seance() {
  const t = useTokens('muscu');
  const { vm, ready } = useSeance();
  const live = vm?.live; const ins = useSafeAreaInsets();
  // fin de séance : « Séance enregistrée 💪 · ≈ 120 kcal » quelques secondes (même message que le web)
  const [saved, setSaved] = useState<number | null>(null);
  useEffect(() => { if (saved == null) return; const to = setTimeout(() => setSaved(null), 3500); return () => clearTimeout(to); }, [saved]);
  return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      {!vm ? <Loading t={t} ready={ready} /> : live ? <Live t={t} onFinished={setSaved} /> : <Choose t={t} />}
      {saved != null && <View style={[s.toast, { top: ins.top + 8, backgroundColor: t.text }]} accessibilityLiveRegion="polite"><Text style={[s.toastTxt, { color: t.page }]}>Séance enregistrée 💪{saved > 0 ? ` · ≈ ${saved} kcal` : ''}</Text></View>}
    </View>
  );
}

function Loading({ t, ready }: { t: Tokens; ready: boolean }) {
  return <View style={{ flex: 1 }}><ScreenHeader title="Séance" t={t} /><View style={s.center}><ActivityIndicator /><Text style={[s.muted, { color: t.muted }]}>{ready ? 'Chargement de tes séances…' : 'Ouverture de l’app…'}</Text></View></View>;
}

// Pas de séance en cours : grandes cartes, une par séance du programme (idée Liftin')
function Choose({ t }: { t: Tokens }) {
  const { vm } = useSeance();
  return (
    <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={[s.list, { paddingTop: 0 }]}>
      <View style={{ marginHorizontal: -space[4] }}><ScreenHeader title="Séance" sub="Choisis ta séance" t={t} /></View>
      {vm!.programs.map(p => (
        <View key={p.name} style={[s.prog, { backgroundColor: t.hero }]}>
          <Text style={[s.progName, { color: t.onHero }]}>{p.name}</Text>
          {/* « voir les exercices › » : aperçu de la séance sans la commencer (choix A de Vuthy, 29/11) */}
          {p.n > 0 ? (
            <Pressable onPress={() => router.push({ pathname: '/apercu', params: { name: p.name } })} hitSlop={8} style={s.progLinkHit}
              accessibilityRole="button" accessibilityLabel={`${p.n} exercices. Voir les exercices de la séance ${p.name}`}>
              <Text style={[s.progSub, { color: t.onHero }]}>{p.n} exercice{p.n > 1 ? 's' : ''} · <Text style={s.progLink}>voir les exercices ›</Text></Text>
            </Pressable>
          ) : <Text style={[s.progSub, { color: t.onHero }]}>0 exercice</Text>}
          <Pressable onPress={() => act('start', { name: p.name })} style={[s.progBtn, { backgroundColor: t.roles.pastel }]} accessibilityRole="button" accessibilityLabel={`Commencer la séance ${p.name}`}>
            <Text style={[s.progBtnTxt, { color: t.roles.hero }]}>Commencer</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

// Séance en cours : chrono, cartes d'exercice, « Terminer » en bas
function Live({ t, onFinished }: { t: Tokens; onFinished: (kcal: number) => void }) {
  useKeepAwake(); // l'écran reste allumé pendant la séance
  const { vm } = useSeance(); const live = vm!.live!; const ins = useSafeAreaInsets();
  const [now, setNow] = useState(() => Date.now());
  const [record, setRecord] = useState<string | null>(null); // message du record (1RM estimé pour poids × reps)
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(iv); }, []);
  useEffect(() => { if (!record) return; const to = setTimeout(() => setRecord(null), 3500); return () => clearTimeout(to); }, [record]);
  const shown = live.ex.filter(e => !e.hidden); // retirés par « Modifier » avec des séries : cachés (séries enregistrées à la fin)
  const doneN = shown.filter(e => e.done).length;
  const finish = () => Alert.alert('Terminer la séance ?', 'Les exercices sans série ne seront pas gardés.', [{ text: 'Continuer', style: 'cancel' }, { text: 'Terminer', onPress: () => { Rest.stop(); Chrono.clear(); onFinished(Math.round(live.kcal?.net ?? 0)); act('finish'); } }]);
  const cancel = () => Alert.alert('Abandonner la séance ?', 'Les séries notées seront supprimées.', [{ text: 'Non', style: 'cancel' }, { text: 'Oui, supprimer', style: 'destructive', onPress: () => { Rest.stop(); Chrono.clear(); act('cancel'); } }]);
  // calories de la séance (total seulement, choix de Vuthy le 29/11) : nettes par les séries + avec le métabolisme de repos
  const net = live.kcal ? Math.round(live.kcal.net) : null;
  const gross = live.kcal ? Math.round(live.kcal.net + live.kcal.bmrMin * Math.max(0, (now - live.start) / 60000)) : null;
  return (
    <>
      <ScrollView contentInsetAdjustmentBehavior="never" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode="interactive" contentContainerStyle={[s.list, { paddingTop: 0, paddingBottom: 110 }]}>
        <View style={{ marginHorizontal: -space[4] }}><ScreenHeader title={live.name} sub={`${dur(now - live.start)} · ${doneN}/${shown.length} exercices`} t={t}
          action="Modifier" onAction={() => { if (navOnce()) router.push('/modifier-seance'); }} /></View>
        {net != null && (
          <Pressable onPress={() => router.push('/calories')} style={s.kcal} accessibilityRole="button"
            accessibilityLabel={`Environ ${net} kilocalories dépensées par les séries, ${gross} avec le métabolisme de repos. Voir le calcul`}>
            <SymbolView name="flame" size={15} tintColor={t.accent} fallback={<Text style={s.kcalTxt}>🔥</Text>} />
            <Text style={[s.kcalTxt, { color: t.muted }]}>≈ <Text style={{ color: t.text, fontWeight: '700' }}>{net} kcal</Text> par les séries · ≈ {gross} avec le repos · <Text style={{ color: t.accent, fontWeight: '600' }}>calcul ›</Text></Text>
          </Pressable>
        )}
        {/* la fourchette « Reps visées » fait partie de la clé : si on la change dans la fiche, kg / reps pré-remplis suivent le nouveau conseil */}
        {live.ex.map((e, i) => e.hidden ? null : <ExerciseCard key={`${live.id}-${i}-${e.id}-${e.rr.join('-')}`} ex={e} i={i} wid={live.id} inc={vm!.inc} t={t} onRecord={mt => setRecord(mt === 'wr' ? '🏆 Nouveau record (1RM estimé) !' : '🏆 Nouveau record !')} />)}
        {/* toujours visible en bas de la séance (maquette « modifier la séance », option B, Vuthy 29/11) */}
        <Pressable onPress={() => { if (navOnce()) router.push('/ajout-exercice'); }} style={[s.addEx, { borderColor: t.roles.soft }]} accessibilityRole="button">
          <Text style={[s.addExTxt, { color: t.accent }]}>+ Ajouter un exercice</Text>
        </Pressable>
        <Pressable onPress={finish} style={[s.finish, { backgroundColor: t.action }]} accessibilityRole="button"><Text style={[s.finishTxt, { color: t.onAction }]}>Terminer la séance</Text></Pressable>
        <Pressable onPress={cancel} accessibilityRole="button"><Text style={[s.cancel, { color: t.fn.err }]}>Abandonner</Text></Pressable>
      </ScrollView>
      {record && <View style={[s.toast, { top: ins.top + 8, backgroundColor: t.text }]}><Text style={[s.toastTxt, { color: t.page }]}>{record}</Text></View>}
    </>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[3] },
  muted: { fontSize: font.sm },
  list: { padding: space[4], gap: space[3] },
  kcal: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: -space[2] },
  kcalTxt: { flex: 1, fontSize: font.sm, lineHeight: 18 },
  prog: { borderRadius: radius.lg, padding: space[5], gap: space[1] },
  progName: { fontSize: font.xxl, fontWeight: '800' },
  progSub: { fontSize: font.md, opacity: 0.85 },
  progLink: { fontWeight: '700', textDecorationLine: 'underline' },
  progLinkHit: { alignSelf: 'flex-start', paddingVertical: 6, marginVertical: -6 }, // zone de toucher ≈ 44 pt de haut sans changer la mise en page
  progBtn: { marginTop: space[4], borderRadius: radius.md, paddingVertical: space[3], alignItems: 'center' },
  progBtnTxt: { fontSize: font.lg, fontWeight: '700' },
  addEx: { borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', paddingVertical: space[4], alignItems: 'center' },
  addExTxt: { fontSize: font.md, fontWeight: '700' },
  finish: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', marginTop: space[2] },
  finishTxt: { fontSize: font.lg, fontWeight: '700' },
  cancel: { textAlign: 'center', fontSize: font.sm, paddingVertical: space[3] },
  toast: { position: 'absolute', alignSelf: 'center', borderRadius: radius.pill, paddingHorizontal: space[4], paddingVertical: space[3] },
  toastTxt: { fontSize: font.sm, fontWeight: '600' },
});
