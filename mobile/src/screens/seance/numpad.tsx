import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { type ReactNode, useEffect, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { INT_FIELDS, fmtNum, type PadField, type PadGo, padStep, stepLabel } from '@/data/pad';
import { tr } from '@/data/i18n';
import { plateView } from '@/data/plates';
import { wLab } from '@/data/unites';
import { isTech, type Kind } from '@/data/seance-rows';
import { effortLook } from '@/screens/seance/effort';
import { type Look, relief } from '@/screens/seance/look';
import { font, radius, space, type Tokens } from '@/theme';

// Pavé numérique maison de la séance (maquette validée par Vuthy, 06/12 ; idée vue dans une autre appli, à notre sauce) :
// RIR si le programme le demande, 0-9, virgule, ⌫, « − 2,5 » / « + 2,5 » (pas du matériel), baisser le clavier, → case suivante puis ✓ valider puis ↓ série suivante (29/12) ; bulle « disques » pour la barre.
// Les types de série ne sont plus dans le pavé (décision Séance 8 du 18/12) : on les choisit en touchant le numéro de la série
// (feuille « Type de série », src/screens/type-serie). Reps d'un rest-pause / myo-reps : la virgule devient « + » (6+3+2).
// Couleurs des types : W orange, D bleu, F rouge (le rouge = l'échec, jamais « moins bien que la dernière fois »), techniques avancées
// en gris neutre (jamais de rouge). Dans la séance, ces couleurs viennent de la liste unique : kindLook (look.ts) ; kindColor sert
// encore à la feuille « Type de série », hors de la séance.
// Habillage du lot 1 (28/12) : mêmes touches, en relief et en fondu (couleurs « clavier… » et « touche… », la touche → comme un bouton,
// les touches de côté plus foncées : « toucheFoncee »). « Baisser le clavier » est un petit dessin (clavier et flèche), pas un caractère.
export const kindColor = (k: Kind, t: Tokens) => (k === 'w' ? t.fn.warnFill : k === 'd' ? t.fn.info : k === 'f' ? t.fn.err : isTech(k) ? t.text : t.muted);

// hauteur du pavé ouvert (0 = fermé) : la pilule de repos et le message « Annuler » se posent au-dessus
let padH = 0; const padL = new Set<() => void>();
const setPadH = (h: number) => { if (h !== padH) { padH = h; padL.forEach(f => f()); } };
export function usePadH() { return useSyncExternalStore(f => { padL.add(f); return () => { padL.delete(f); }; }, () => padH, () => padH); }

export type PadProps = {
  go: PadGo;
  L: Look; field: PadField; label: string; step: number; kind: Kind; showRir: boolean; rir: number | null;
  plates: { total: number; bar: number | null } | null; bottom: number; info?: string | null; // info : allure d'une course, recalculée pendant la frappe
  onKey: (k: string) => void; onStep: (dir: 1 | -1) => void; onRir: (v: number | null) => void; onNext: () => void; onClose: () => void;
};
export function NumPad(p: PadProps) {
  const { L } = p, int = INT_FIELDS.includes(p.field);
  const st = padStep(p.field, p.step), sl = (d: 1 | -1) => (p.field === 'min' ? `${d < 0 ? '−' : '+'} ${st} s` : stepLabel(st, d));
  const key = (k: string) => { Haptics.selectionAsync(); p.onKey(k); };
  const pv = p.plates ? plateView(p.plates.total, p.plates.bar) : null;
  const plateTxt = p.field === 'rp' ? 'Exemple : 6+3+2' : !pv ? (p.info ? `Allure ${p.info}` : '') : pv.type === 'plates' ? `Par côté : ${pv.out.map(fmtNum).join(' + ')}${pv.rest > 0 ? ` (+${fmtNum(pv.rest)} à compléter)` : ''}`
    : pv.type === 'bare' ? 'Barre seule' : pv.type === 'below' ? `Moins que la barre (${fmtNum(pv.bar)} ${wLab()})` : pv.type === 'unset' ? 'Poids de la barre pas réglé' : '';
  useEffect(() => () => setPadH(0), []);
  return (
    <View onLayout={e => setPadH(Math.round(e.nativeEvent.layout.height))} style={[s.wrap, relief.clavier(L), { bottom: p.bottom }]}>
      <View style={s.top}>
        <Text style={[s.topLab, { color: L.doux }]} numberOfLines={1}>{p.label}</Text>
        {!!plateTxt && <View style={[s.bubble, relief.creux(L)]}><Text style={[s.bubbleTxt, { color: L.creuxTexte }]} numberOfLines={1}>{plateTxt}</Text></View>}
      </View>
      {p.showRir && p.kind !== 'w' && (
        <View style={s.rirRow}>
          <Text style={[s.rirLab, { color: L.doux }]}>RIR</Text>
          {[0, 1, 2, 3, 4].map(v => (
            <Pressable key={v} onPress={() => p.onRir(p.rir === v ? null : v)} accessibilityRole="radio" accessibilityState={{ checked: p.rir === v }}
              accessibilityLabel={`${v === 4 ? '4 ou plus' : v} répétitions en réserve`} style={[s.rir, p.rir === v ? { backgroundColor: effortLook(L, v).fond } : relief.touche(L)]}>
              <Text style={[s.rirTxt, { color: p.rir === v ? effortLook(L, v).sur : L.toucheTexte }]}>{v === 4 ? '4+' : v}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={s.grid}>
        <View style={s.col3}>
          {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9']].map(r => <View key={r[0]} style={s.row}>{r.map(k => <Key key={k} t={L} label={k} onPress={() => key(k)} />)}</View>)}
          <View style={s.row}>
            {p.field === 'rp' ? <Key t={L} label="+" a11y="plus : mini-série suivante" onPress={() => key('+')} />
              : <Key t={L} label={p.field === 'min' ? ':' : ','} dim={int} a11y={p.field === 'min' ? 'deux points, puis les secondes' : 'virgule'} onPress={() => key(',')} />}
            <Key t={L} label="0" onPress={() => key('0')} />
            <Key t={L} side label="⌫" a11y="effacer" onPress={() => key('⌫')} />
          </View>
        </View>
        <View style={s.col1}>
          <Key t={L} side label="" icon={<Clavier color={L.toucheTexte} />} a11y={tr('Baisser le clavier')} onPress={p.onClose} />
          <Key t={L} side label={sl(-1)} a11y={`moins ${fmtNum(st)}`} onPress={() => { Haptics.selectionAsync(); p.onStep(-1); }} />
          <Key t={L} side label={sl(1)} a11y={`plus ${fmtNum(st)}`} onPress={() => { Haptics.selectionAsync(); p.onStep(1); }} />
          <Key t={L} label={p.go === 'ok' ? '✓' : p.go === 'down' ? '↓' : '→'} a11y={tr(p.go === 'ok' ? 'Valider la série' : p.go === 'down' ? 'Série suivante' : 'Case suivante')} on onPress={p.onNext} />
        </View>
      </View>
    </View>
  );
}

const Clavier = ({ color }: { color: string }) => (
  <Svg width={30} height={30} viewBox="0 0 28 28" accessible={false}>
    <Rect x={3} y={4} width={22} height={13} rx={3} stroke={color} strokeWidth={2} fill="none" />
    <Path d="M7.5 8.5h.01M12 8.5h.01M16.3 8.5h.01M20.5 8.5h.01M10 13h8M10 21.5l4 3.5 4-3.5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </Svg>
);

// une touche du pavé (composant à part : recréé à chaque frappe, il perdait les touches tapées vite à la suite)
// on : la touche → (comme un bouton) ; side : les touches de côté (⌄, − / +, ⌫), plus sombres que les chiffres
function Key({ t: L, label, icon, on, side, dim, a11y, onPress }: { t: Look; label: string; icon?: ReactNode; on?: boolean; side?: boolean; dim?: boolean; a11y?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={dim} accessibilityRole="button" accessibilityLabel={a11y ?? label}
      style={({ pressed }) => [s.key, on ? relief.bouton(L) : side ? relief.toucheFoncee(L) : relief.touche(L), { opacity: dim ? 0.35 : pressed ? 0.7 : 1 }]}>
      {icon ?? <Text style={[s.keyTxt, { color: on ? L.surBouton : L.toucheTexte }, label.length > 3 && s.keySmall]} numberOfLines={1}>{label}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: space[3], paddingTop: space[3], paddingBottom: space[3], gap: space[2] },
  top: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 24, paddingHorizontal: space[1] },
  topLab: { fontSize: font.xs, fontWeight: '700', letterSpacing: 0.6, flexShrink: 0 },
  bubble: { marginLeft: 'auto', borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: 3, flexShrink: 1 },
  bubbleTxt: { fontSize: font.xs, fontWeight: '600' },
  rirRow: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  rirLab: { fontSize: font.xs, fontWeight: '700', width: 34, textAlign: 'center' },
  rir: { flex: 1, borderRadius: radius.sm, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  rirTxt: { fontSize: font.sm, fontWeight: '700' },
  grid: { flexDirection: 'row', gap: space[2] },
  col3: { flex: 3, gap: space[2] }, col1: { flex: 1, gap: space[2] },
  row: { flexDirection: 'row', gap: space[2] },
  key: { flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  keyTxt: { fontSize: 24, fontWeight: '700' },
  keySmall: { fontSize: font.md, fontWeight: '700' },
});
