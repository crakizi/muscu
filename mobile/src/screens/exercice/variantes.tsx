import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { ExThumb } from '@/components/ex-thumb';
import { call, type ExRef, type ExSheet } from '@/data/bridge';
import { font, radius, space, type Tokens } from '@/theme';

// « Variantes et alternatives » de l'onglet Instructions (maquette B validée par Vuthy le 09/12 ; idée d'une autre appli « alternatives »,
// à notre sauce : replié comme « Pourquoi ça marche », le nombre sous le titre). Un toucher ouvre la fiche de l'exercice.
// En séance, « Remplacer » reprend les chemins existants : une variante = « Prendre » du Résumé (takeVar) ; une alternative =
// « Pas envie » (takeAlt ; une variante d'un autre exercice passe par takeVar, qui la crée comme en séance).
const SHOWN = 8;
export function VariantsFold({ x, t, dark }: { x: ExSheet; t: Tokens; dark: boolean }) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const f = x.fiche;
  if (!f || (!f.vars.length && !f.alts.length)) return null;
  const nv = f.vars.length, na = f.alts.length;
  const count = [nv ? `${nv} variante${nv > 1 ? 's' : ''}` : '', na ? `${na} alternative${na > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
  const pill = { backgroundColor: dark ? t.sunken : t.soft }, pillTxt = { color: dark ? t.accent : t.roles.hero };
  const openEx = (r: ExRef) => { Haptics.selectionAsync(); router.push({ pathname: '/exercice', params: { id: r.id } }); };
  const replace = (r: ExRef, variant: boolean) => {
    const go = async () => {
      setBusy(true);
      try { await call(variant || /^v_/.test(r.id) ? 'takeVar' : 'takeAlt', x.i, r.id, false); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); router.back(); }
      catch (e) { setBusy(false); Alert.alert('Ça n’a pas marché', e instanceof Error ? e.message : String(e)); }
    };
    if (!x.sets) { go(); return; } // aucune série faite : il prend simplement la place
    Alert.alert(x.sets > 1 ? `Tes ${x.sets} séries de ${x.name} restent notées.` : `Ta série de ${x.name} reste notée.`, `On continue avec ${r.name} ?`,
      [{ text: 'Annuler', style: 'cancel' }, { text: 'Continuer', onPress: go }]);
  };
  const swap = (r: ExRef, variant: boolean) => x.live ? (
    <Pressable onPress={() => replace(r, variant)} disabled={busy} hitSlop={6} style={[s.swap, pill, { opacity: busy ? 0.6 : 1 }]} accessibilityRole="button" accessibilityLabel={`Remplacer par ${r.name}`}>
      <Text style={[s.swapTxt, pillTxt]}>Remplacer</Text>
    </Pressable>
  ) : null;
  const vars = all ? f.vars : f.vars.slice(0, SHOWN);

  return (
    <View style={[s.block, { backgroundColor: t.page }]}>
      <Pressable onPress={() => { Haptics.selectionAsync(); setOpen(!open); }} hitSlop={12} style={s.head} accessibilityRole="button" accessibilityState={{ expanded: open }}
        accessibilityLabel={`Variantes et alternatives, ${count}${open ? '' : ' : toucher pour voir'}`}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[s.h, { color: t.text }]}>Variantes et alternatives</Text>
          <Text style={[s.count, { color: t.muted }]}>{count}</Text>
        </View>
        <Text style={[s.chev, { color: t.muted }]}>{open ? '⌃' : '⌄'}</Text>
      </Pressable>

      {open && !!nv && (
        <View style={{ gap: space[2], marginTop: space[3] }}>
          <Text style={[s.sub, { color: t.text }]} accessibilityRole="header">Variantes</Text>
          <View style={s.pills}>
            {vars.map(v => (
              <View key={v.id} style={s.pillRow}>
                <Pressable onPress={() => openEx(v)} style={[s.pill, { backgroundColor: t.card, borderColor: t.line }]} accessibilityRole="button" accessibilityLabel={`Voir la fiche : ${v.name}`}>
                  <Text style={[s.pillTxt, { color: t.text }]}>{v.short}</Text>
                </Pressable>
                {swap(v, true)}
              </View>
            ))}
            {!all && nv > SHOWN && (
              <Pressable onPress={() => { Haptics.selectionAsync(); setAll(true); }} style={[s.pill, { backgroundColor: t.card, borderColor: t.line }]} accessibilityRole="button" accessibilityLabel={`Voir les ${nv - SHOWN} autres variantes`}>
                <Text style={[s.pillTxt, { color: t.text }]}>+ {nv - SHOWN}</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {open && !!na && (
        <View style={{ marginTop: space[3] }}>
          <Text style={[s.sub, { color: t.text }]} accessibilityRole="header">Alternatives</Text>
          {f.alts.map((a, k) => (
            <View key={a.id} style={[s.alt, k < na - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.line }]}>
              <Pressable onPress={() => openEx(a)} style={s.altGo} accessibilityRole="button" accessibilityLabel={`Voir la fiche : ${a.name}`}>
                <ExThumb size={44} uri={a.img} exId={a.id} t={t} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[s.altName, { color: t.text }]}>{a.name}</Text>
                  {!!a.sub && <Text style={[s.count, { color: t.muted }]}>{a.sub}</Text>}
                </View>
              </Pressable>
              {swap(a, false)}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  block: { borderRadius: radius.lg, padding: space[4] },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 28 },
  h: { fontSize: font.lg, fontWeight: '700' },
  count: { fontSize: font.sm },
  chev: { fontSize: font.lg },
  sub: { fontSize: font.md, fontWeight: '700' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  pillRow: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  pill: { borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: space[3], minHeight: 34, justifyContent: 'center' },
  pillTxt: { fontSize: font.sm, fontWeight: '500' },
  swap: { borderRadius: radius.pill, paddingHorizontal: space[3], minHeight: 30, justifyContent: 'center' },
  swapTxt: { fontSize: font.xs, fontWeight: '700' },
  alt: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingVertical: space[2] },
  altGo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 44 },
  altName: { fontSize: font.md, fontWeight: '600' },
});
