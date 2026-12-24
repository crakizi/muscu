import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { call, type Preview, useSeance, useWebVersion } from '@/data/bridge';
import { durTxt, sumTxt } from '@/data/minuteur';
import { fmtRest } from '@/screens/exercice/repos';
import { startAny } from '@/screens/minuteur/entry';
import { ExThumb } from '@/components/ex-thumb';
import { font, radius, space, useTokens } from '@/theme';

// Aperçu d'une séance du programme (choix A de Vuthy le 29/11, idée de Liftin' : le détail de la séance avant de commencer).
// Ses exercices dans l'ordre ; un tap ouvre la fiche de l'exercice hors séance (Exercice / Historique, Repos, Reps visées).
// « Commencer » en bas, comme sur la carte.
export function ApercuSheet({ name }: { name: string }) {
  const t = useTokens('muscu');
  const v = useWebVersion(), { vm } = useSeance();
  const [p, setP] = useState<Preview | null>(null);
  useEffect(() => { let on = true; call<Preview | null>('preview', name).then(d => { if (on) setP(d); }).catch(() => {}); return () => { on = false; }; }, [name, v]);

  if (!p) return <View style={[s.center, { backgroundColor: t.card }]}><ActivityIndicator /></View>;
  const start = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); router.back(); startAny(p.name, p.tm, vm?.today); };
  const regle = () => { Haptics.selectionAsync(); router.push({ pathname: '/minuteur', params: { regle: p.name } }); };
  return (
    <ScrollView style={{ backgroundColor: t.card }} contentContainerStyle={s.wrap}>
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text style={[s.title, { color: t.text }]} accessibilityRole="header">{p.name}</Text>
          <Text style={[s.sub, { color: t.muted }]}>{p.ex.length} exercice{p.ex.length > 1 ? 's' : ''}{p.ex.length ? ' · touche un exercice pour sa fiche' : ''}</Text>
          {!!p.tm && <Text style={[s.sub, { color: t.text }]}>⏱ {sumTxt(p.tm.cfg)}</Text>}
        </View>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button"><Text style={[s.close, { color: t.accent }]}>Fermer</Text></Pressable>
      </View>

      {p.ex.length ? (
        <View style={[s.block, { backgroundColor: t.page }]}>
          {p.ex.map((x, k) => (
            <Pressable key={`${x.id}-${k}`} onPress={() => router.push({ pathname: '/exercice', params: { id: x.id } })}
              style={({ pressed }) => [s.row, k < p.ex.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.line }, pressed && { opacity: 0.6 }]}
              accessibilityRole="button" accessibilityLabel={`${x.name}, ${p.tm ? `${durTxt(p.tm.cfg.work)} d’effort` : `${x.rr[0]} à ${x.rr[1]} répétitions, repos ${fmtRest(x.rest)}`}. Ouvrir la fiche`}>
              <ExThumb size={48} uri={x.img} t={t} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[s.name, { color: t.text }]}>{x.name}</Text>
                <Text style={[s.small, { color: t.muted }]}>{p.tm ? `${durTxt(p.tm.cfg.work)} d’effort` : `${x.rr[0]}-${x.rr[1]} reps · repos ${fmtRest(x.rest)}`}</Text>
              </View>
              <Text style={[s.chev, { color: t.muted }]}>›</Text>
            </Pressable>
          ))}
        </View>
      ) : <Text style={[s.small, { color: t.muted }]}>{p.tm ? 'Pas encore d’exercice dans cette séance.' : 'Pas encore d’exercice dans cette séance : ajoute-les pendant la séance.'}</Text>}

      {!!p.tm && (
        <Pressable onPress={regle} style={[s.go, { backgroundColor: t.sunken }]} accessibilityRole="button" accessibilityLabel={`Régler la séance ${p.name}`}>
          <Text style={[s.goTxt, { color: t.text }]}>Régler</Text>
        </Pressable>
      )}
      <Pressable onPress={start} style={[s.go, { backgroundColor: t.action }]} accessibilityRole="button" accessibilityLabel={`Commencer la séance ${p.name}`}>
        <Text style={[s.goTxt, { color: t.onAction }]}>Commencer</Text>
      </Pressable>
    </ScrollView>
  );
}


const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  wrap: { padding: space[4], paddingTop: space[5], gap: space[3], paddingBottom: space[6] },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3] },
  title: { fontSize: font.xl, fontWeight: '800' },
  sub: { fontSize: font.sm, marginTop: 2 },
  close: { fontSize: font.md, fontWeight: '600', paddingTop: 4 },
  block: { borderRadius: radius.lg, paddingHorizontal: space[4], paddingVertical: space[1] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3] },
  name: { fontSize: font.md, fontWeight: '600' },
  small: { fontSize: font.sm },
  chev: { fontSize: font.lg },
  go: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', marginTop: space[2] },
  goTxt: { fontSize: font.lg, fontWeight: '700' },
});
