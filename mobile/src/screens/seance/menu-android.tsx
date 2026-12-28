import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tr } from '@/data/i18n';
import { type Look, relief } from '@/screens/seance/look';
import { font, space } from '@/theme';

// Menu « ⋯ » d'un exercice sur Android (28/12) : le menu de l'iPhone est un menu du système, qui n'existe pas sur Android, et
// l'écran de séance ne s'ouvrait pas. Ici, les MÊMES choix dans le même ordre, dans une feuille du bas aux couleurs de la séance.
export type MenuItem = { label: string; onPress: () => void; danger?: boolean };
export function MenuAndroid({ L, title, groups }: { L: Look; title: string; groups: MenuItem[][] }) {
  const ins = useSafeAreaInsets(), [open, setOpen] = useState(false);
  return (<>
    <Pressable onPress={() => setOpen(true)} style={s.btn} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Options de ${title}`}>
      <Text style={[s.dots, { color: L.texte }]}>⋯</Text>
    </Pressable>
    <Modal visible={open} transparent statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={() => setOpen(false)}>
      <Pressable style={[s.back, { backgroundColor: L.voile }]} onPress={() => setOpen(false)} accessibilityLabel="Fermer" />
      <View style={[s.sheet, relief.feuille(L), { paddingBottom: ins.bottom + space[3] }]} accessibilityViewIsModal>
        <View style={[s.grab, { backgroundColor: L.doux }]} />
        <Text style={[s.title, { color: L.doux }]} numberOfLines={2} accessibilityRole="header">{title}</Text>
        {groups.map((g, k) => (
          <View key={k} style={[s.group, k > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: L.feuilleLigne }]}>
            {g.map(it => (
              <Pressable key={it.label} onPress={() => { setOpen(false); setTimeout(it.onPress, 250); }} style={s.item} accessibilityRole="button">
                <Text style={[s.itemTxt, { color: it.danger ? L.alerte : L.texte }]}>{tr(it.label)}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </Modal>
  </>);
}

const s = StyleSheet.create({
  btn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dots: { fontSize: 24, fontWeight: '800', lineHeight: 26 },
  back: { flex: 1 },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: space[4], paddingTop: space[2] },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, opacity: 0.5, marginBottom: space[3] },
  title: { fontSize: font.md, fontWeight: '700', marginBottom: space[1] },
  group: { paddingVertical: space[1] },
  item: { minHeight: 48, justifyContent: 'center' },
  itemTxt: { fontSize: font.lg, fontWeight: '700' },
});
