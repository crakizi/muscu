import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useColorScheme, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CarteSvg } from '@/components/carte-image';
import { call, useShell } from '@/data/bridge';
import { modeleOf } from '@/data/carte-modeles';
import { crFin } from '@/data/cartes';
import { Ended } from '@/data/ended';
import { FinSeance } from '@/data/fin-seance';
import { navOnce } from '@/data/once';
import { DayRecords } from '@/data/record-fx';
import { VoiceOffer } from '@/screens/voix';
import { fn, font, palette, radius, space, useTokens } from '@/theme';

// « Bien joué ! » (24/12/2026) : ce qu'on vient de gagner, 3 chiffres, la prochaine séance. « Partager » discret, « Terminé » principal.
// Remplace « Records du jour » : tous les records restent dans « Voir › » (même liste). La séance est déjà enregistrée : rien n'est écrit ici.
export function FinSeanceEcran() {
  const t = useTokens('muscu'), dark = useColorScheme() === 'dark', ins = useSafeAreaInsets(), { height } = useWindowDimensions(), sh = useShell();
  const [cur] = useState(() => FinSeance.get());
  const end = () => {
    if (!navOnce()) return;
    if (router.canGoBack()) router.back();
    if (sh.tab !== 'seance' || sh.web !== 'workout') call('tab', 'workout').catch(() => {}); // toujours l'onglet Séance, d'où que la séance ait été ouverte
    if (cur?.msg) Ended.show(cur.msg); // « Séance enregistrée · ≈ N kcal · prochaines séances … mises à jour »
    FinSeance.set(null); VoiceOffer.next();
  };
  const hero = dark ? '#2B1A22' : t.roles.hero, soft = dark ? '#C9BEC4' : '#5C4650';
  const ok = (
    <Pressable onPress={end} style={[s.btn, { backgroundColor: t.action }]} accessibilityRole="button"><Text style={[s.btnT, { color: t.onAction }]}>Terminé</Text></Pressable>
  );
  if (!cur) return <View style={[s.page, { backgroundColor: t.page, justifyContent: 'flex-end', padding: space[4], paddingBottom: ins.bottom + space[4] }]}>{ok}</View>;
  const F = crFin(cur.d), H = F.hero, pic = H && modeleOf(cur.d.opts?.m).hero?.(H.card); // le chiffre en grand : dessiné par le modèle choisi, sinon écrit
  const recs = () => { if (!navOnce()) return; DayRecords.set({ name: cur.d.name, recs: F.recs, back: true }); router.push('/records-jour' as never); };
  return (
    <View style={[s.page, { backgroundColor: t.page }]}>
      <ScrollView contentContainerStyle={[s.wrap, { paddingTop: ins.top + space[2], paddingBottom: ins.bottom + 110 }]}>
        <Text style={[s.sup, { color: soft }]}>{F.sup}</Text>
        <Text style={[s.title, { color: dark ? '#FFFFFF' : t.roles.hero }]} accessibilityRole="header">{F.empty ? 'Séance enregistrée' : 'Bien joué !'}</Text>
        {H ? (
          <View style={[s.hero, { backgroundColor: hero }]} accessible accessibilityLabel={`${H.t} : ${H.card.big} ${H.card.unit}, ${H.name}. ${H.sub}`}>
            {pic ? <CarteSvg g={pic} width={Math.min(196, height * 0.27)} /> : <Text style={s.heroB} numberOfLines={1} adjustsFontSizeToFit>{H.card.big} {H.card.unit}</Text>}
            <Text style={[s.heroT, { color: H.card.gold ? fn.dark.record : palette.cherry[200] }]}>{H.t}</Text>
            <Text style={s.heroN}>{H.name}</Text>
            {!!H.sub && <Text style={s.heroS}>{H.sub}</Text>}
          </View>
        ) : <View style={[s.box, { backgroundColor: t.card }]}><Text style={[s.figL, { color: soft }]}>Aucune série notée cette fois.</Text></View>}
        {!!F.figs.length && (
          <View style={[s.box, { backgroundColor: t.card }]}>
            {F.figs.map(f => (
              <View key={f.u} style={s.fig} accessible accessibilityLabel={`${f.v} ${f.u}`}>
                <Text style={[s.figV, { color: t.text }]} numberOfLines={1} adjustsFontSizeToFit>{f.v}</Text><Text style={[s.figL, { color: soft }]}>{f.u}</Text>
              </View>
            ))}
          </View>
        )}
        {!!F.more && (
          <Pressable onPress={recs} style={[s.more, { backgroundColor: t.card }]} accessibilityRole="button" accessibilityLabel={`${F.more}. Voir tous les records`}>
            <SymbolView name="star.fill" size={17} tintColor={t.fn.record} />
            <Text style={[s.moreT, { color: t.text }]}>{F.more}</Text><Text style={[s.moreV, { color: soft }]}>Voir ›</Text>
          </Pressable>
        )}
        {!!F.next && <Text style={[s.next, { color: soft }]}>{F.next}</Text>}
      </ScrollView>
      <View style={[s.foot, { paddingBottom: ins.bottom + space[3], backgroundColor: t.page }]}>
        {!F.empty && (
          <Pressable onPress={() => { if (navOnce()) router.push('/partager' as never); }} style={[s.btn, { backgroundColor: dark ? hero : t.roles.pastel }]} accessibilityRole="button">
            <SymbolView name="square.and.arrow.up" size={19} tintColor={dark ? t.accent : t.roles.hero} /><Text style={[s.btnT, { color: dark ? t.accent : t.roles.hero }]}>Partager</Text>
          </Pressable>
        )}
        {ok}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  wrap: { paddingHorizontal: space[4], gap: space[3] },
  sup: { fontSize: font.md, fontWeight: '600', textAlign: 'center' },
  title: { fontSize: 31, fontWeight: '800', textAlign: 'center', marginTop: -space[2] },
  hero: { borderRadius: 26, borderCurve: 'continuous', padding: space[4], paddingVertical: 20, alignItems: 'center', gap: 3 },
  heroB: { fontSize: 52, fontWeight: '900', color: '#FFFFFF' },
  heroT: { fontSize: font.md, fontWeight: '800', marginTop: 10 },
  heroN: { fontSize: font.xl, fontWeight: '800', color: '#FFFFFF', textAlign: 'center' },
  heroS: { fontSize: font.md, color: palette.cherry[200], textAlign: 'center' },
  box: { flexDirection: 'row', justifyContent: 'center', borderRadius: radius.lg, borderCurve: 'continuous', paddingVertical: 14, paddingHorizontal: space[2] },
  fig: { flex: 1, alignItems: 'center' }, figV: { fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] }, figL: { fontSize: 14 },
  more: { flexDirection: 'row', alignItems: 'center', gap: space[2], borderRadius: radius.lg, borderCurve: 'continuous', minHeight: 50, paddingHorizontal: space[4], paddingVertical: space[3] },
  moreT: { flex: 1, fontSize: font.lg, fontWeight: '700' }, moreV: { fontSize: font.md, fontWeight: '600' },
  next: { fontSize: font.md, textAlign: 'center' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: space[4], paddingTop: space[2] },
  btn: { flex: 1, minHeight: 54, borderRadius: radius.md, borderCurve: 'continuous', flexDirection: 'row', gap: space[2], alignItems: 'center', justifyContent: 'center' }, btnT: { fontSize: font.lg, fontWeight: '800' },
});
