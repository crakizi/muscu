import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { call, type CdChoices, type LiveEx } from '@/data/bridge';
import { tr } from '@/data/i18n';
import { type Look, relief } from '@/screens/seance/look';
import { Fenetre, pdS, Titre } from '@/screens/seance/pendant';
import { space } from '@/theme';

// LE CONSEIL DE CHARGE (lot 7, 31/12/2026) : la ligne au-dessus des séries (forte hausse, baisse, reprise, trois séances sans progrès) et la
// feuille « Autres choix ». Les règles, les phrases et ce qui est gardé sont dans l'app web (CDX, dev/src/charge.js) ; ici on dessine.
export const cd = <T,>(name: string, ...a: unknown[]) => call<T | null>('cd', name, ...a).catch(() => null);
const colle = (t: string) => t.replace(/ (kg|lb|%)/g, '\u00a0$1'); // « 10 % » ne se coupe pas en fin de ligne
export type CdVers = (k: 'less' | 'more') => void;

export function ChargeLigne({ ex, L, go, name }: { ex: LiveEx; L: Look; go?: CdVers; name?: string }) {
  const x = ex.cd?.line; if (!x || !go || ex.done || ex.sets.some(z => !z.wu)) return null; // une série faite : la ligne a servi
  return (
    <View style={[s.pan, !!name && s.panS, relief.panneau(L)]} accessibilityLiveRegion="polite">
      <Text style={[s.ic, { color: L.accent }]} accessible={false}>{x.ic}</Text>
      <View style={s.corps}>
        {!!name && <Text style={[s.nom, { color: L.accent }]}>{name}</Text>}
        <Text style={[s.t, { color: L.texte }]}><Text style={s.gras}>{tr(x.b)}</Text>{x.k === 'stag' ? ' ' : ' · '}{colle(tr(x.t))}</Text>
        {x.k === 'stag' && <View style={s.deux}>
          {!x.no && <Pressable onPress={() => go('less')} style={[s.b, relief.creux(L)]} accessibilityRole="button"><Text style={[s.bT, { color: L.creuxTexte }]}>{tr('− 10 % et on remonte')}</Text></Pressable>}
          <Pressable onPress={() => go('more')} style={[s.b, s.lien]} accessibilityRole="button"><Text style={[s.bT, { color: L.accent }]}>{tr('Autres choix')}</Text></Pressable>
        </View>}
      </View>
    </View>
  );
}

export type CdOpen = { i: number; X: CdChoices } | null;
export function ChargeSheet({ L, open, onClose, onPick }: { L: Look; open: CdOpen; onClose: () => void; onPick: (i: number, k: CdChoices['L'][number]['k']) => void }) {
  return (
    <Modal visible={!!open} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onClose}>
      {!!open && <Fenetre L={L} forme="bas" onClose={onClose}>
        <Titre L={L} t="3 séances sans progrès" /><Text style={[pdS.p, { color: L.texte }]}>{open.X.name}</Text>
        {open.X.L.map(c => (
          <Pressable key={c.k} onPress={() => onPick(open.i, c.k)} style={[s.choix, relief.bulle(L)]} accessibilityRole="button">
            <Text style={[s.choixT, { color: L.texte }]}>{tr(c.t)}</Text><Text style={[s.choixS, { color: L.texte }]}>{colle(tr(c.s))}</Text>
          </Pressable>))}
      </Fenetre>}
    </Modal>
  );
}

const s = StyleSheet.create({
  pan: { marginHorizontal: space[2], marginTop: space[3], borderRadius: 18, paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', gap: 10 }, panS: { marginHorizontal: 0, marginTop: 0, marginBottom: 8 },
  ic: { width: 18, textAlign: 'center', fontSize: 16, lineHeight: 22, fontWeight: '800' }, corps: { flex: 1, minWidth: 0 }, nom: { fontSize: 14, fontWeight: '800' }, t: { fontSize: 16, lineHeight: 22 }, gras: { fontWeight: '800' },
  deux: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 4, marginTop: 8, marginLeft: -28 }, b: { minHeight: 44, borderRadius: 999, paddingHorizontal: 14, justifyContent: 'center' }, lien: { paddingHorizontal: 6 }, bT: { fontSize: 15, fontWeight: '800' },
  choix: { minHeight: 62, borderRadius: 20, paddingVertical: 11, paddingHorizontal: 16, justifyContent: 'center', gap: 2 }, choixT: { fontSize: 17, fontWeight: '800' }, choixS: { fontSize: 15, opacity: 0.78 },
});
