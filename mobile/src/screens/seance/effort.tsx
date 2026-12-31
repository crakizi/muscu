import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { tr } from '@/data/i18n';
import type { LiveEx } from '@/data/bridge';
import { recSet } from '@/data/records-live';
import { kindSay, type Row } from '@/data/seance-rows';
import type { Look } from '@/screens/seance/look';
import { Fenetre, Grand, Lien, pdS, Titre } from '@/screens/seance/pendant';

// L'EFFORT EN COULEUR (mode expert, lot 6, 31/12/2026) : une pastille à droite de la série. Vide = le but ; pleine = ce qui est noté ; « ? » =
// série faite, pas notée. On la touche, elle ne se demande jamais toute seule. Mêmes mots et mêmes règles que le web (dev/src/expert.js) ;
// le but : rirGoal (seance-rows.ts). Couleurs : effort0 à effort4 de la liste unique. Les réglages sont la page web « Réglages ».
const XR = [['Aucune', 'Tu as tout donné', 'aucune'], ['Une de plus', 'Très dur', 'une'], ['Deux de plus', 'Dur, mais propre', 'deux'], ['Trois de plus', 'Tu en gardes', 'trois'], ['Quatre ou plus', 'Facile', 'plus']] as const;
const cran = (v: number) => Math.max(0, Math.min(4, Math.round(v))) as 0 | 1 | 2 | 3 | 4;
const fondDe = (L: Look, v: 0 | 1 | 2 | 3 | 4) => [L.effort0, L.effort1, L.effort2, L.effort3, L.effort4][v];
const surDe = (L: Look, v: 0 | 1 | 2 | 3 | 4) => [L.surEffort0, L.surEffort1, L.surEffort2, L.surEffort3, L.surEffort4][v];
export const effortLook = (L: Look, v: number) => ({ fond: fondDe(L, cran(v)), sur: surDe(L, cran(v)) }); // le pavé s'en sert aussi

function Rond({ L, v, plein, size = 30 }: { L: Look; v: number | null; plein?: boolean; size?: number }) {
  const c = v == null ? null : effortLook(L, v);
  return (
    <View style={[s.rond, { width: size, height: size, borderRadius: size / 2, borderColor: c ? c.fond : L.rondTexte }, !c && s.vide, plein && c && { backgroundColor: c.fond }]}>
      <Text style={[s.rondT, { fontSize: Math.round(size * 0.48), color: !c ? L.doux : plein ? c.sur : L.texte }]}>{v == null ? '?' : v >= 4 ? '4+' : v}</Text>
    </View>
  );
}
export const usePetit = () => useWindowDimensions().width < 351; // tout petit iPhone : colonnes serrées, pour que « Précédent » reste lisible
export type EffortCell = { goal: number | null; onPress: () => void };
export function EffortPastille({ L, row, x }: { L: Look; row: Row; x: EffortCell }) {
  const petit = usePetit(); if (row.kind === 'w') return <View style={[s.col, petit && s.colP]} />;
  const plein = row.rir != null, v = plein ? cran(row.rir!) : row.logged ? null : x.goal;
  return (
    <Pressable onPress={x.onPress} style={[s.col, petit && s.colP]} hitSlop={petit ? { left: 2, right: 6 } : undefined} accessibilityRole="button"
      accessibilityLabel={tr(plein ? `Reps en réserve : ${v === 4 ? '4 ou plus' : v}. Changer` : v != null ? `Reps en réserve, le but : ${v}. Noter` : 'Reps en réserve : pas noté. Noter')}>
      <Rond L={L} v={v} plein={plein} />
    </Pressable>
  );
}
export const EffortTete = ({ L }: { L: Look }) => <Text style={[s.col, usePetit() && s.colP, s.tete, { color: L.doux }]}>RIR</Text>;

export type EffortOpen = { i: number; k: number; info?: boolean } | null;
export function EffortSheet({ L, open, row, mt, onOpen, onSet }: { L: Look; open: EffortOpen; row: Row | null; mt: LiveEx['mt']; onOpen: (v: EffortOpen) => void; onSet: (v: number | null) => void }) {
  const cur = row?.rir != null ? cran(row.rir) : null, ferme = () => onOpen(null);
  return (
    <Modal visible={!!open && !!row} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={() => (open?.info ? onOpen({ i: open.i, k: open.k }) : ferme())}>
      {open && row && (open.info ? (
        <Fenetre L={L} forme="bas" onClose={ferme} defile haut={<Titre L={L} t="Reps en réserve" />} bas={<Grand L={L} t="Compris" onPress={() => onOpen({ i: open.i, k: open.k })} />}>
          <Text style={[pdS.p, { color: L.texte }]}>{tr("Après une série, demande-toi : combien j'aurais encore pu en faire ?")}</Text>
          <View style={[s.liste, { backgroundColor: L.creux }]}>{XR.map(([a, b], v) => (
            <View key={v} style={[s.li, v > 0 && { borderTopWidth: 1, borderTopColor: L.feuilleLigne }]}><Rond L={L} v={v} plein size={42} />
              <View style={s.liT}><Text style={[s.liA, { color: L.texte }]}>{tr(a)}</Text><Text style={[s.liB, { color: L.texte }]}>{tr(b)}</Text></View></View>))}</View>
          <Text style={[s.vise, { color: L.texte }]}>{tr('Pour prendre du muscle, vise souvent 1 à 3.')}</Text>
        </Fenetre>
      ) : (
        <Fenetre L={L} forme="bas" onClose={ferme}>
          <Titre L={L} t="Il t'en restait combien ?" />
          <View style={s.quoi}><Text style={[pdS.p, { color: L.texte }]}>{tr(kindSay(row))}</Text>{row.vals.r != null && <Text style={[s.liA, { color: L.texte }]}>{recSet(row.vals as never, mt ?? 'wr')}</Text>}</View>
          <View style={s.choix} accessibilityRole="radiogroup">
            {XR.map(([, , t], v) => (
              <Pressable key={v} onPress={() => onSet(cur === v ? null : v)} style={[s.un, cur === v && { borderColor: L.choisiTrait, backgroundColor: L.feuilleChoisie }]}
                accessibilityRole="radio" accessibilityState={{ checked: cur === v }} accessibilityLabel={tr(`${v === 4 ? '4 ou plus' : v} répétitions en réserve`)}>
                <Rond L={L} v={v} plein size={50} /><Text style={[s.unT, { color: L.texte }]}>{tr(t)}</Text>
              </Pressable>))}
          </View>
          <Lien L={L} t="C'est quoi, les reps en réserve ?" onPress={() => onOpen({ i: open.i, k: open.k, info: true })} />
        </Fenetre>
      ))}
    </Modal>
  );
}

const s = StyleSheet.create({
  col: { width: 38, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, colP: { width: 34 }, tete: { minHeight: 0, fontSize: 11, fontWeight: '700', letterSpacing: 0.4, textAlign: 'center' },
  rond: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' }, vide: { borderStyle: 'dashed' }, rondT: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  liste: { borderRadius: 18, paddingVertical: 2, paddingHorizontal: 14 }, li: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 9 }, liT: { flex: 1, minWidth: 0 }, liA: { fontSize: 17, fontWeight: '800' }, liB: { fontSize: 15, opacity: 0.78 },
  vise: { fontSize: 16, fontWeight: '700', marginHorizontal: 4 }, quoi: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 10 },
  choix: { flexDirection: 'row', gap: 6 }, un: { flex: 1, minHeight: 92, borderRadius: 18, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center', gap: 6 }, unT: { fontSize: 15, fontWeight: '700' },
});
