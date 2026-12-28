import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExThumb } from '@/components/ex-thumb';
import type { LiveEx } from '@/data/bridge';
import { Haptics } from '@/data/feel';
import { tr } from '@/data/i18n';
import { type Look, relief } from '@/screens/seance/look';
import { font, space, type Tokens } from '@/theme';

// Feuille « Superset avec… » (lot 1 du 28/12, maquette 9) : ouverte par les trois points d'un exercice. La liste des autres
// exercices de la séance, un rond à cocher par ligne (rien de coché d'avance), et un seul bouton « Relier ».
// Relier ne change pas les données d'hier : chaque exercice coché prend la même lettre de groupe (ex[i].ss), comme avant.
export type Pick = { i: number; ex: LiveEx; n: number }; // n : nombre de séries de travail (notées + à faire)
export function SupersetSheet({ L, t, list, onLink, onClose }: { L: Look; t: Tokens; list: Pick[] | null; onLink: (js: number[]) => void; onClose: () => void }) {
  const ins = useSafeAreaInsets(), [sel, setSel] = useState<number[]>([]);
  const close = () => { setSel([]); onClose(); };
  const toggle = (i: number) => { Haptics.selectionAsync(); setSel(v => (v.includes(i) ? v.filter(x => x !== i) : [...v, i])); };
  return (
    <Modal visible={!!list} transparent statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={close}>
      <Pressable style={[s.back, { backgroundColor: L.voile }]} onPress={close} accessibilityLabel="Fermer" />
      <View style={[s.sheet, relief.feuille(L), { paddingBottom: ins.bottom + space[3] }]} accessibilityViewIsModal>
        <View style={[s.grab, { backgroundColor: L.doux }]} />
        <Text style={[s.title, { color: L.texte }]} accessibilityRole="header">{tr('Superset avec…')}</Text>
        <Text style={[s.sub, { color: L.doux }]}>{tr('Le repos se lance après les deux.')}</Text>
        {list && list.length === 0 && <Text style={[s.sub, { color: L.doux }]}>Aucun autre exercice dans la séance.</Text>}
        <ScrollView style={s.list} contentContainerStyle={s.listIn}>
          {(list ?? []).map(({ i, ex, n }) => { const on = sel.includes(i);
            return (
              <Pressable key={i} onPress={() => toggle(i)} style={[s.item, on ? relief.enCours(L) : relief.bulle(L)]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                accessibilityLabel={`${ex.name}, ${n} série${n > 1 ? 's' : ''}`}>
                <ExThumb size={48} uri={ex.img} exId={ex.id} t={t} />
                <View style={s.itemTxt}>
                  <Text style={[s.name, { color: L.texte }]} numberOfLines={2}>{ex.name}</Text>
                  <Text style={[s.sets, { color: L.doux }]}>{tr(`${n} série${n > 1 ? 's' : ''}`)}</Text>
                </View>
                <View style={[s.round, on ? { backgroundColor: L.boutonBas, borderColor: L.boutonBas } : { borderColor: L.rondTexte }]}>{on && <Text style={[s.roundTxt, { color: L.surBouton }]}>✓</Text>}</View>
              </Pressable>
            ); })}
        </ScrollView>
        <Pressable onPress={() => { if (!sel.length) return; const js = sel.slice(); setSel([]); onLink(js); }} disabled={!sel.length}
          style={[s.go, relief.bouton(L), !sel.length && s.off]} accessibilityRole="button" accessibilityState={{ disabled: !sel.length }}>
          <Text style={[s.goTxt, { color: L.surBouton }]}>{tr('Relier')}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  back: { flex: 1 },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: space[4], paddingTop: space[2], maxHeight: '78%' },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, opacity: 0.5, marginBottom: space[3] },
  title: { fontSize: font.xl + 2, fontWeight: '800' },
  sub: { fontSize: font.md, marginTop: space[1] },
  list: { marginTop: space[3] }, listIn: { gap: space[2], paddingBottom: space[3] },
  item: { flexDirection: 'row', alignItems: 'center', gap: space[3], borderRadius: 18, padding: space[3], minHeight: 64 },
  itemTxt: { flex: 1, minWidth: 0 },
  name: { fontSize: font.lg, fontWeight: '800' },
  sets: { fontSize: font.sm, marginTop: 2 },
  round: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  roundTxt: { fontSize: font.sm, fontWeight: '900' },
  go: { borderRadius: 999, minHeight: 56, alignItems: 'center', justifyContent: 'center', marginTop: space[1] },
  off: { opacity: 0.45 },
  goTxt: { fontSize: font.lg, fontWeight: '800' },
});
