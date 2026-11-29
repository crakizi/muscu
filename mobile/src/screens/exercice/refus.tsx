import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { call, type Refuse } from '@/data/bridge';
import { font, radius, space, type Tokens } from '@/theme';

// « 🚫 Pas envie » (idée de départ de Vuthy, décidé le 29/11) : à la place de la fiche, jusqu'à 4 exercices de sa salle
// qui travaillent les mêmes muscles. Même règle que les variantes : sans série le remplaçant prend la place ; avec des séries
// elles restent sur l'ancien exercice (terminé) et le remplaçant s'ajoute dessous. « Ne plus jamais » = écarté (Profil → Séance pour le remettre).
export function RefusView({ i, t, dark, onBack }: { i: number; t: Tokens; dark: boolean; onBack: () => void }) {
  const [d, setD] = useState<Refuse | null>(null);
  const [ban, setBan] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { let live = true; call<Refuse | null>('refuse', i).then(v => { if (live) setD(v); }).catch(() => {}); return () => { live = false; }; }, [i]);

  if (!d) return <View style={[s.center, { backgroundColor: t.card }]}><ActivityIndicator /></View>;

  const run = async (name: string, ...args: unknown[]) => {
    setBusy(true);
    try { await call(name, i, ...args, ban); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); router.back(); }
    catch (e) { setBusy(false); Alert.alert('Ça n’a pas marché', e instanceof Error ? e.message : String(e)); }
  };
  const take = (a: Refuse['alts'][number]) => {
    if (!d.sets) { run('takeAlt', a.id); return; }
    Alert.alert(d.sets > 1 ? `Tes ${d.sets} séries de ${d.name} restent notées.` : `Ta série de ${d.name} reste notée.`, `On continue avec ${a.name} ?`,
      [{ text: 'Annuler', style: 'cancel' }, { text: 'Continuer', onPress: () => run('takeAlt', a.id) }]);
  };
  const pill = { backgroundColor: dark ? t.sunken : t.soft }, pillTxt = { color: dark ? t.accent : t.roles.hero };

  return (
    <ScrollView style={{ backgroundColor: t.card }} contentContainerStyle={s.wrap}>
      <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
        <Text style={[s.back, { color: t.accent }]}>‹ Retour</Text>
      </Pressable>
      <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Pas envie de « {d.name} » ?</Text>
      <Text style={[s.lead, { color: t.muted }]}>Des exercices de ta salle qui travaillent les mêmes muscles :</Text>

      <View style={[s.block, { backgroundColor: t.page }]}>
        {d.alts.length ? d.alts.map((a, k) => (
          <View key={a.id} style={[s.row, k < d.alts.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.line }]}>
            <Thumb uri={a.img} t={t} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[s.name, { color: t.text }]}>{a.name}</Text>
              {!!a.focus.length && <Text style={[s.small, { color: t.muted }]}>{a.focus.join(', ')}</Text>}
              {k === 0 && <View style={[s.tag, pill]}><Text style={[s.tagTxt, pillTxt]}>conseillé</Text></View>}
            </View>
            <Pressable onPress={() => take(a)} disabled={busy} style={[s.take, pill, { opacity: busy ? 0.6 : 1 }]} accessibilityRole="button" accessibilityLabel={`Prendre ${a.name}`}>
              <Text style={[s.takeTxt, pillTxt]}>Prendre</Text>
            </Pressable>
          </View>
        )) : <Text style={[s.small, { color: t.muted }]}>Aucun autre exercice de ta salle pour ces muscles.</Text>}
      </View>

      <Pressable onPress={() => setBan(!ban)} style={s.keep} accessibilityRole="checkbox" accessibilityState={{ checked: ban }}>
        <SymbolView name={ban ? 'checkmark.square.fill' : 'square'} size={22} tintColor={ban ? t.action : t.muted} fallback={<Text style={{ color: t.muted }}>{ban ? '☑' : '☐'}</Text>} />
        <Text style={[s.keepTxt, { color: t.text }]}>Ne plus jamais me proposer cet exercice</Text>
      </Pressable>
      <Text style={[s.hint, { color: t.muted }]}>{ban ? 'Il sera aussi remplacé dans tes programmes. Tu pourras le remettre dans Profil → Séance.' : 'Seulement pour aujourd’hui.'}</Text>

      <Pressable onPress={() => run('dropEx')} disabled={busy} style={[s.drop, { backgroundColor: t.sunken, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button">
        <Text style={[s.dropTxt, { color: t.text }]}>Juste le retirer de la séance</Text>
      </Pressable>
      {d.sets > 0 && <Text style={[s.hint, { color: t.muted, marginLeft: 0, textAlign: 'center' }]}>Tes séries restent notées : l’exercice passe en terminé.</Text>}
    </ScrollView>
  );
}

function Thumb({ uri, t }: { uri: string | null; t: Tokens }) {
  const [err, setErr] = useState(false);
  return (
    <View style={[s.thumb, { backgroundColor: t.sunken }]}>
      {uri && !err
        ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" onError={() => setErr(true)} />
        : <SymbolView name="figure.strengthtraining.traditional" size={26} tintColor={t.muted} fallback={<Text style={{ color: t.muted }}>🏋</Text>} />}
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  wrap: { padding: space[4], paddingTop: space[5], gap: space[3], paddingBottom: space[6] },
  back: { fontSize: font.md, fontWeight: '600' },
  title: { fontSize: font.xl, fontWeight: '800' },
  lead: { fontSize: font.md, lineHeight: 21 },
  block: { borderRadius: radius.lg, paddingHorizontal: space[4], paddingVertical: space[1] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3] },
  thumb: { width: 56, height: 56, borderRadius: radius.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: font.md, fontWeight: '600' },
  small: { fontSize: font.sm },
  tag: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: space[2], paddingVertical: 2, marginTop: 2 },
  tagTxt: { fontSize: font.xs, fontWeight: '700' },
  take: { borderRadius: radius.pill, paddingHorizontal: space[4], paddingVertical: space[2] },
  takeTxt: { fontSize: font.sm, fontWeight: '700' },
  keep: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: space[2] },
  keepTxt: { flex: 1, fontSize: font.md, fontWeight: '500' },
  hint: { fontSize: font.sm, marginTop: -space[2], marginLeft: 30 },
  drop: { borderRadius: radius.md, paddingVertical: space[3], alignItems: 'center', marginTop: space[2] },
  dropTxt: { fontSize: font.md, fontWeight: '600' },
});
