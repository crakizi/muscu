import { useKeepAwake } from 'expo-keep-awake';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { act, useSeance } from '@/data/bridge';
import { Rest } from '@/data/rest';
import { ExerciseCard } from '@/screens/seance/exercise-card';
import { RestPill } from '@/screens/seance/rest-pill';
import { font, radius, space, useTokens, type Tokens } from '@/theme';

const dur = (ms: number) => { const m = Math.floor(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };

// Écran Séance natif (étape 2 de la migration). Les données et les calculs viennent de l'app web (src/data/bridge.ts).
export function Seance() {
  const t = useTokens('muscu');
  const { vm, ready } = useSeance();
  const live = vm?.live;
  return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      <Stack.Screen options={{ title: live ? live.name : 'Séance', headerShown: true, headerLargeTitle: true, headerTransparent: false,
        headerStyle: { backgroundColor: t.page }, headerTintColor: t.accent, headerTitleStyle: { color: t.text }, headerLargeTitleStyle: { color: t.text }, headerShadowVisible: false, headerBackTitle: 'Retour' }} />
      {!vm ? <Loading t={t} ready={ready} /> : live ? <Live t={t} /> : <Choose t={t} />}
      <RestPill t={t} />
    </View>
  );
}

function Loading({ t, ready }: { t: Tokens; ready: boolean }) {
  return <View style={s.center}><ActivityIndicator /><Text style={[s.muted, { color: t.muted }]}>{ready ? 'Chargement de tes séances…' : 'Ouverture de l’app…'}</Text></View>;
}

// Pas de séance en cours : grandes cartes, une par séance du programme (idée Liftin')
function Choose({ t }: { t: Tokens }) {
  const { vm } = useSeance();
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.list}>
      {vm!.programs.map(p => (
        <View key={p.name} style={[s.prog, { backgroundColor: t.hero }]}>
          <Text style={[s.progName, { color: t.onHero }]}>{p.name}</Text>
          <Text style={[s.progSub, { color: t.onHero }]}>{p.n} exercice{p.n > 1 ? 's' : ''}</Text>
          <Pressable onPress={() => act('start', { name: p.name })} style={[s.progBtn, { backgroundColor: t.roles.pastel }]} accessibilityRole="button" accessibilityLabel={`Commencer la séance ${p.name}`}>
            <Text style={[s.progBtnTxt, { color: t.roles.hero }]}>Commencer</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

// Séance en cours : chrono, cartes d'exercice, « Terminer » en bas
function Live({ t }: { t: Tokens }) {
  useKeepAwake(); // l'écran reste allumé pendant la séance
  const { vm } = useSeance(); const live = vm!.live!; const ins = useSafeAreaInsets();
  const [now, setNow] = useState(() => Date.now());
  const [record, setRecord] = useState(false);
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(iv); }, []);
  useEffect(() => { if (!record) return; const to = setTimeout(() => setRecord(false), 3500); return () => clearTimeout(to); }, [record]);
  const doneN = live.ex.filter(e => e.done).length;
  const finish = () => Alert.alert('Terminer la séance ?', 'Les exercices sans série ne seront pas gardés.', [{ text: 'Continuer', style: 'cancel' }, { text: 'Terminer', onPress: () => { Rest.stop(); act('finish'); } }]);
  const cancel = () => Alert.alert('Abandonner la séance ?', 'Les séries notées seront supprimées.', [{ text: 'Non', style: 'cancel' }, { text: 'Oui, supprimer', style: 'destructive', onPress: () => { Rest.stop(); act('cancel'); } }]);
  return (
    <>
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={[s.list, { paddingBottom: ins.bottom + 110 }]}>
        <Text style={[s.muted, { color: t.muted }]}>{dur(now - live.start)} · {doneN}/{live.ex.length} exercices</Text>
        {live.ex.map((e, i) => <ExerciseCard key={`${live.id}-${i}-${e.id}`} ex={e} i={i} inc={vm!.inc} t={t} onRecord={() => setRecord(true)} />)}
        <Pressable onPress={finish} style={[s.finish, { backgroundColor: t.action }]} accessibilityRole="button"><Text style={[s.finishTxt, { color: t.onAction }]}>Terminer la séance</Text></Pressable>
        <Pressable onPress={cancel} accessibilityRole="button"><Text style={[s.cancel, { color: t.fn.err }]}>Abandonner</Text></Pressable>
      </ScrollView>
      {record && <View style={[s.toast, { top: ins.top + 8, backgroundColor: t.text }]}><Text style={[s.toastTxt, { color: t.page }]}>🏆 Nouveau record (1RM estimé) !</Text></View>}
    </>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[3] },
  muted: { fontSize: font.sm },
  list: { padding: space[4], gap: space[3] },
  prog: { borderRadius: radius.lg, padding: space[5], gap: space[1] },
  progName: { fontSize: font.xxl, fontWeight: '800' },
  progSub: { fontSize: font.md, opacity: 0.85 },
  progBtn: { marginTop: space[4], borderRadius: radius.md, paddingVertical: space[3], alignItems: 'center' },
  progBtnTxt: { fontSize: font.lg, fontWeight: '700' },
  finish: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', marginTop: space[2] },
  finishTxt: { fontSize: font.lg, fontWeight: '700' },
  cancel: { textAlign: 'center', fontSize: font.sm, paddingVertical: space[3] },
  toast: { position: 'absolute', alignSelf: 'center', borderRadius: radius.pill, paddingHorizontal: space[4], paddingVertical: space[3] },
  toastTxt: { fontSize: font.sm, fontWeight: '600' },
});
