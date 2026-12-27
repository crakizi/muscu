import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { Modal, Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import Svg, { Circle, G, Rect } from 'react-native-svg';

import { GROUPS } from '@/data/exsearch';
import { BACK, BODY, FRONT, type Shape, type Zone } from '@/screens/ajout-exercice/body-zones';
import { font, radius, space, type Tokens } from '@/theme';

// clé « g:… » = un des 7 noms (groupe entier), « p:… » = une partie touchée sur la silhouette : deux sélections différentes
export type MusSel = { key: string; label: string; muscles: string[] } | null;

// Feuille « Quel muscle ? » (maquette recherche, étape 2, Vuthy 29/11) : silhouette face / dos, on touche un muscle
// (partie précise) ou son nom dessous (groupe entier), puis « Voir N exercices ». La silhouette n'encombre pas la liste.
export function MuscleSheet({ visible, sel, onPick, onDone, count, doneLabel, t }: {
  visible: boolean; sel: MusSel; onPick: (s: MusSel) => void; onDone: () => void; count?: (s: MusSel) => number; doneLabel?: string; t: Tokens }) {
  const pick = (s: MusSel) => { Haptics.selectionAsync(); onPick(sel && s && sel.key === s.key ? null : s); };
  const n = visible && count ? count(sel) : 0; // compté seulement feuille ouverte (pas à chaque lettre tapée)
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDone}>
      <Pressable style={s.backdrop} onPress={onDone} accessibilityLabel="Fermer" />
      <View style={[s.card, { backgroundColor: t.card }]}>
        <View style={[s.grab, { backgroundColor: t.line }]} />
        <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Quel muscle ?</Text>
        <View style={s.bodies}>
          <Body zones={FRONT} label="Face" sel={sel} onZone={z => pick({ key: 'p:' + z.label, label: z.label, muscles: z.muscles })} t={t} />
          <Body zones={BACK} label="Dos" sel={sel} onZone={z => pick({ key: 'p:' + z.label, label: z.label, muscles: z.muscles })} t={t} />
        </View>
        <Text style={[s.hint, { color: t.muted }]}>Touche un muscle, ou son nom dessous</Text>
        <View style={s.chips}>
          {GROUPS.map(g => {
            const on = sel?.key === 'g:' + g.key;
            return (
              <Pressable key={g.key} onPress={() => pick({ key: 'g:' + g.key, label: g.label, muscles: g.muscles })} accessibilityRole="button" accessibilityState={{ selected: on }}
                style={[s.chip, { backgroundColor: on ? t.action : t.sunken }]}>
                <Text style={[s.chipTxt, { color: on ? t.onAction : t.text }]}>{g.label}</Text>
              </Pressable>
            );
          })}
        </View>
        {!!sel && sel.key.startsWith('p:') && <Text style={[s.part, { color: t.accent }]}>{sel.label}</Text>}
        <Pressable onPress={onDone} style={[s.go, { backgroundColor: t.action }]} accessibilityRole="button">
          <Text style={[s.goTxt, { color: t.onAction }]}>{doneLabel || `Voir ${n} exercice${n > 1 ? 's' : ''}`}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function Body({ zones, label, sel, onZone, t }: { zones: Zone[]; label: string; sel: MusSel; onZone: (z: Zone) => void; t: Tokens }) {
  // zones à toucher : en sombre, le rose clair à demi transparent (le bordeaux foncé ne se voyait pas sur le fond)
  const dark = useColorScheme() === 'dark', off = dark ? t.roles.soft : t.soft;
  const shape = (sh: Shape, k: number, fill: string, onPress?: () => void) => sh.c
    ? <Circle key={k} cx={sh.c[0]} cy={sh.c[1]} r={sh.c[2]} fill={fill} onPress={onPress} />
    : <Rect key={k} x={sh.r![0]} y={sh.r![1]} width={sh.r![2]} height={sh.r![3]} rx={Math.min(6, sh.r![2] / 2)} fill={fill} onPress={onPress} />;
  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={120} height={240} viewBox="0 0 100 200" accessibilityLabel={`Silhouette, ${label.toLowerCase()}`}>
        <G>{BODY.map((b, k) => shape(b, k, t.sunken))}</G>
        {zones.map((z, i) => {
          const on = !!sel && z.muscles.some(m => sel.muscles.includes(m));
          return <G key={i} opacity={!on && dark ? 0.5 : 1}>{z.shapes.map((sh, k) => shape(sh, k, on ? t.action : off, () => onZone(z)))}</G>;
        })}
      </Svg>
      <Text style={[s.side, { color: t.muted }]}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0006' },
  card: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: space[4], paddingBottom: space[6] + 8, gap: space[3] },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3 },
  title: { fontSize: font.lg, fontWeight: '800' },
  bodies: { flexDirection: 'row', justifyContent: 'center', gap: space[6] },
  side: { fontSize: font.sm, marginTop: 2 },
  hint: { fontSize: font.sm, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2] },
  chipTxt: { fontSize: font.md, fontWeight: '600' },
  part: { fontSize: font.md, fontWeight: '700', textAlign: 'center' },
  go: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center' },
  goTxt: { fontSize: font.lg, fontWeight: '700' },
});
