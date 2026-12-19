import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Haptics } from '@/data/feel';
import { isTech, type Kind, TECH, type TypeDef, TYPES } from '@/data/seance-rows';
import { kindColor } from '@/screens/seance/numpad';
import { font, radius, space, useTokens } from '@/theme';

// Feuille « Type de série » (décision Séance 8 du 18/12) : ouverte en touchant le numéro d'une série. Chaque type écrit en entier
// avec une phrase d'explication ; les techniques avancées rangées en bas ; « Voir le record » (si la série en a un) et « Retirer la série ».
// Idée venue des grandes applis de suivi (toucher le numéro → feuille) ; à notre sauce : une phrase visible sous chaque nom, et le
// rest-pause / les myo-reps notés « 6+3+2 » dans la même série. Copie web : svTypeSheet (dev/src/seancetab.js).
// L'écran Séance pose la demande (TypeSheet.open) puis ouvre la route /type-serie ; le choix revient par les fonctions de la demande.
export type TypeReq = { title: string; sub: string; kind: Kind; rec: string | null; pick: (k: Kind) => void; showRec: () => void; remove: () => void };
let req: TypeReq | null = null;
export const TypeSheet = {
  open(r: TypeReq) { req = r; router.push('/type-serie' as never); },
  get: () => req,
  clear() { req = null; },
};

export function TypeSerie() {
  const t = useTokens('muscu'), ins = useSafeAreaInsets(), dark = useColorScheme() === 'dark', r = TypeSheet.get();
  // le choix part après la fermeture de la feuille (l'écran Séance rouvre alors le pavé si besoin)
  const done = (run?: () => void) => { Haptics.selectionAsync(); TypeSheet.clear(); if (router.canGoBack()) router.back(); if (run) setTimeout(run, 350); };
  if (!r) return <View style={{ backgroundColor: t.page, height: 120 }} />;
  const item = ([k, letter, name, why]: TypeDef) => {
    const on = r.kind === k, c = kindColor(k, t);
    return (
      <Pressable key={k} onPress={() => done(on ? undefined : () => r.pick(k))} accessibilityRole="radio" accessibilityState={{ checked: on }}
        accessibilityLabel={`${name}. ${why}`} style={({ pressed }) => [s.item, { backgroundColor: on || pressed ? (dark ? t.card : t.soft) : 'transparent' }]}>
        <View style={[s.badge, k !== 'n' && { backgroundColor: (isTech(k) ? t.muted : c) + '26' }]}>
          <Text style={[s.badgeTxt, { color: k === 'n' ? t.text : c }, letter.length > 1 && s.badgeTxt2]}>{letter}</Text>
        </View>
        <View style={s.txt}>
          <Text style={[s.name, { color: t.text }]}>{name}</Text>
          <Text style={[s.why, { color: t.muted }]}>{why}</Text>
        </View>
        {on && <Text style={[s.ok, { color: t.text }]} accessibilityElementsHidden>✓</Text>}
      </Pressable>
    );
  };
  return (
    <ScrollView style={{ backgroundColor: t.page }} contentContainerStyle={[s.wrap, { paddingBottom: ins.bottom + space[4] }]}>
      <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Type de série</Text>
      <Text style={[s.sub, { color: t.muted }]} numberOfLines={1}>{r.sub}</Text>
      {!!r.rec && (
        <Pressable onPress={() => done(r.showRec)} style={[s.rec, { backgroundColor: dark ? t.card : t.soft }]} accessibilityRole="button" accessibilityLabel={`Voir le record : ${r.rec}`}>
          <Text style={[s.recTxt, { color: t.text }]}>🏆 Voir le record</Text><Text style={[s.why, { color: t.muted }]}> · {r.rec}</Text>
        </Pressable>
      )}
      <View accessibilityRole="radiogroup">{TYPES.map(item)}</View>
      <Text style={[s.h, { color: t.muted }]} accessibilityRole="header">TECHNIQUES AVANCÉES</Text>
      <View accessibilityRole="radiogroup">{TECH.map(item)}</View>
      <Pressable onPress={() => done(r.remove)} style={[s.del, { backgroundColor: dark ? t.card : t.soft }]} accessibilityRole="button">
        <Text style={[s.delTxt, { color: t.fn.err }]}>Retirer la série</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: space[4], paddingTop: space[5] },
  title: { fontSize: font.xl, fontWeight: '800' },
  sub: { fontSize: font.sm, marginTop: 2, marginBottom: space[3] },
  rec: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, paddingVertical: space[3], paddingHorizontal: space[3], marginBottom: space[2] },
  recTxt: { fontSize: font.md, fontWeight: '700' },
  item: { flexDirection: 'row', alignItems: 'center', gap: space[3], borderRadius: radius.md, paddingVertical: space[2], paddingHorizontal: space[2] },
  badge: { width: 34, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  badgeTxt: { fontSize: font.md, fontWeight: '800' },
  badgeTxt2: { fontSize: font.sm },
  txt: { flex: 1, gap: 1 },
  name: { fontSize: font.md, fontWeight: '700' },
  why: { fontSize: font.sm, lineHeight: 18 },
  ok: { fontSize: font.md, fontWeight: '800' },
  h: { fontSize: font.xs, fontWeight: '700', letterSpacing: 0.6, marginTop: space[4], marginBottom: space[1], marginLeft: space[2] },
  del: { borderRadius: radius.md, paddingVertical: space[3], alignItems: 'center', marginTop: space[4] },
  delTxt: { fontSize: font.md, fontWeight: '700' },
});
