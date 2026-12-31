import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { call, type RuEx, type RuRow } from '@/data/bridge';
import { Haptics } from '@/data/feel';
import { tr } from '@/data/i18n';
import { PLATE_DIM } from '@/data/plates';
import { num } from '@/data/unites';
import { Chevron } from '@/screens/seance/chevron';
import { usePetit } from '@/screens/seance/effort';
import { Coche } from '@/screens/seance/icones';
import { type Look, relief } from '@/screens/seance/look';
import { Fenetre, Grand, Lien, pdS, Titre } from '@/screens/seance/pendant';
import { space } from '@/theme';

// LA MONTÉE EN CHARGE (mode expert, lot 6, 31/12/2026) : le petit bouton à côté du repos, le panneau au-dessus des séries, la bulle, le petit i et la
// fenêtre pour modifier. Mêmes mots et mêmes règles que l'app web : le calcul, ce qui est coché et ce qui est gardé sont là-bas (MTX,
// dev/src/monteevue.js), ici on dessine. Jamais dans les séries : elle ne compte ni dans le volume, ni dans les records.
export const mt = <T,>(name: string, ...a: unknown[]) => call<T | null>('mt', name, ...a).catch(() => null);
export type MonteeVers = (k: 'tap' | 'fold' | 'info' | 'tick' | 'edit', row?: number) => void;
type Pleine = Extract<RuEx, { L: RuRow[] }>;
const pleine = (R: RuEx | null | undefined): Pleine | null => (R && R.none == null ? R : null);

export function MonteeBouton({ L, R, go }: { L: Look; R: RuEx; go: MonteeVers }) {
  const P = pleine(R); if (!P || P.open) return null;
  return (
    <Pressable onPress={() => go('tap')} style={[s.bouton, relief.pastille(L)]} hitSlop={6} accessibilityRole="button" accessibilityLabel={tr(`Montée en charge : ${P.txt} ${P.u}. Voir`)}>
      <Svg width={13} height={13} viewBox="0 0 24 24" accessible={false}><Path d="M6 18L18 6M9 6h9v9" stroke={L.pastilleTexte} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
      <Text style={[s.boutonT, { color: L.pastilleTexte }]}>{P.txt}</Text>
    </Pressable>
  );
}

// un côté de la barre, avec ses disques (mêmes tailles que la barre du pavé)
function Barre({ L, out, petit }: { L: Look; out: number[]; petit: boolean }) {
  const P: { x: number; w: number; h: number }[] = []; let x = 37; out.forEach(p => { const [w, h] = PLATE_DIM[p] ?? [3, 14]; P.push({ x, w, h }); x += w + 2; }); const W = Math.max(120, x + 12);
  return (
    <Svg width={petit ? 50 : 72} height={36} viewBox={`0 0 ${W} 60`} accessible={false}>
      <Rect x={0} y={27} width={30} height={6} rx={2} fill={L.doux} /><Rect x={30} y={20} width={5} height={20} rx={1} fill={L.texte} /><Rect x={35} y={28} width={W - 35} height={4} rx={2} fill={L.doux} />
      {P.map((p, k) => <Rect key={k} x={p.x} y={30 - p.h / 2} width={p.w} height={p.h} rx={2} fill={L.accent} />)}
    </Svg>
  );
}

export function MonteePanneau({ L, R, go }: { L: Look; R: RuEx; go: MonteeVers }) {
  const P = pleine(R), petit = usePetit();
  if (!P) return <View style={[s.pan, relief.panneau(L)]}><Text style={[s.rien, { color: L.texte }]}><Text style={s.gras}>{tr('Pas besoin de montée.')}</Text> {tr(R.none ?? '')}</Text></View>;
  if (!P.open) return null;
  return (
    <View style={[s.pan, relief.panneau(L)]}>
      <View style={s.tete}>
        <Text style={[s.titre, { color: L.accent }]} accessibilityRole="header">{tr('Montée en charge')}</Text>
        <Pressable onPress={() => go('info')} style={s.i} accessibilityRole="button" accessibilityLabel={tr('Montée en charge, à quoi ça sert')}><View style={[s.iR, { borderColor: L.accent }]}><Text style={[s.iT, { color: L.accent }]}>i</Text></View></Pressable>
        <Pressable onPress={() => go('fold')} style={s.plier} accessibilityRole="button" accessibilityState={{ expanded: true }} accessibilityLabel={tr('Replier la montée en charge')}><Text style={[s.pasC, { color: L.texte }]}>{tr('pas comptée')}</Text><Chevron color={L.texte} up /></Pressable>
      </View>
      {P.L.map((x, k) => (
        <View key={k} style={[s.ligne, petit && s.ligneP, { borderTopColor: L.feuilleLigne }]}>
          <Pressable onPress={() => go('edit', k)} style={[s.val, petit && s.valP]} accessibilityRole="button" accessibilityLabel={tr(`${x.t}, ${x.r} reps. Modifier`)}>
            <Text style={[s.kg, { color: L.texte }]}>{x.t}</Text><Text style={[s.reps, { color: L.texte }]}>{tr(`${x.r} reps`)}</Text>
          </Pressable>
          {!!x.out && <Barre L={L} out={x.out} petit={petit} />}
          <Text style={[s.cote, { color: L.texte }]}>{tr(x.side)}</Text>
          <Pressable onPress={() => go('tick', k)} style={[s.ok, petit && s.okP]} hitSlop={6} accessibilityRole="checkbox" accessibilityState={{ checked: x.on }} accessibilityLabel={tr(x.on ? 'Série de montée faite. Toucher pour la remettre à faire' : 'Cocher cette série de montée')}>
            <View style={[s.rond, x.on ? relief.fait(L) : relief.rond(L)]}><Coche color={x.on ? L.surFait : L.rondTexte} /></View>
          </Pressable>
        </View>))}
    </View>
  );
}

export type MtOpen = { k: 'bulle' | 'info'; i: number } | { k: 'edit'; i: number; row: number } | null;
export function MonteeSheet({ L, open, R, onOpen, onSee, onNever, onHide, onKeep, onCalc, onRemove }: { L: Look; open: MtOpen; R: RuEx | null; onOpen: (v: MtOpen) => void;
  onSee: (i: number) => void; onNever: () => void; onHide: (i: number) => void; onKeep: (i: number) => void; onCalc: (i: number) => void; onRemove: (i: number, k: number) => void }) {
  const P = pleine(R), v = P ? open : null, close = () => onOpen(null);
  return (
    <Modal visible={!!v} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={close}>
      {!!P && v?.k === 'bulle' && <Fenetre L={L} forme="carte" onClose={close}>
        <Titre L={L} t="La montée en charge" /><Text style={[pdS.p, { color: L.texte }]}>{tr(P.say)}</Text>
        <Grand L={L} t="Les voir" onPress={() => { Haptics.selectionAsync(); onSee(v.i); }} /><Lien L={L} t="Ne plus proposer" onPress={onNever} />
      </Fenetre>}
      {!!P && v?.k === 'info' && <Fenetre L={L} forme="carte" onClose={close}>
        <Titre L={L} t="À quoi ça sert ?" /><Text style={[pdS.p, { color: L.texte }]}>{tr('Des séries légères pour préparer tes muscles. Elles ne comptent pas dans tes stats.')}</Text>
        <Grand L={L} t="Compris" onPress={close} /><Lien L={L} t="La cacher" onPress={() => onHide(v.i)} />
      </Fenetre>}
      {!!P && v?.k === 'edit' && !!P.L[v.row] && <Fenetre L={L} forme="bas" onClose={close}>
        <Modifier key={`${v.i}-${v.row}`} L={L} P={P} x={P.L[v.row]} i={v.i} k={v.row} />
        <Grand L={L} t="Garder pour les prochaines fois" onPress={() => onKeep(v.i)} />
        <View style={s.deux}><Lien L={L} t="Retirer" onPress={() => onRemove(v.i, v.row)} />{P.kept && <Lien L={L} t="Reprendre le calcul de l'appli" onPress={() => onCalc(v.i)} />}</View>
      </Fenetre>}
    </Modal>
  );
}
const Rond = ({ L, t, lab, off, go }: { L: Look; t: string; lab: string; off: boolean; go: () => void }) => (
  <Pressable onPress={go} disabled={off} style={[pdS.rond, { backgroundColor: L.creux }, off && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel={tr(lab)} accessibilityState={{ disabled: off }}><Text style={[pdS.rondT, { color: L.creuxTexte }]}>{t}</Text></Pressable>
);
// − et + : le chiffre change tout de suite ici, et part dans la séance (pour aujourd'hui)
function Modifier({ L, P, x, i, k }: { L: Look; P: Pleine; x: RuRow; i: number; k: number }) {
  const petit = usePetit(); const [v, setV] = useState({ w: x.v, r: x.r }), { w, r } = v, lo = x.lo ?? P.lo, hi = x.hi ?? P.hi; // un cran avant ses voisines : elle garde son rang
  const put = (dw: number, dr: number) => { const n = { w: dw && lo <= hi ? Math.min(hi, Math.max(lo, Math.round((w + dw * P.st) * 100) / 100)) : w, r: Math.min(30, Math.max(1, r + dr)) }; setV(n); Haptics.selectionAsync(); mt('set', i, k, n.w, n.r); };
  return (<>
    <Titre L={L} t={k === 0 ? '1re série de montée' : `${k + 1}e série de montée`} />
    <View style={[pdS.set, petit && s.setP, relief.bulle(L)]}><Text style={[pdS.setN, { color: L.texte }]}>{tr('Charge')}</Text><Rond L={L} t="−" lab="Moins lourd" off={w <= lo} go={() => put(-1, 0)} /><Text style={[pdS.setV, s.large, petit && s.largeP, { color: L.texte }]}>{num(w)} {P.u}</Text><Rond L={L} t="+" lab="Plus lourd" off={w + P.st > hi + 1e-6} go={() => put(1, 0)} /></View>
    <View style={[pdS.set, petit && s.setP, relief.bulle(L)]}><Text style={[pdS.setN, { color: L.texte }]}>{tr('Reps')}</Text><Rond L={L} t="−" lab="Moins de reps" off={r <= 1} go={() => put(0, -1)} /><Text style={[pdS.setV, s.large, petit && s.largeP, { color: L.texte }]}>{r}</Text><Rond L={L} t="+" lab="Plus de reps" off={r >= 30} go={() => put(0, 1)} /></View>
    <Text style={[s.note, { color: L.texte }]}>{tr("Pour aujourd'hui seulement, sauf si tu les gardes.")}</Text>
  </>);
}

const s = StyleSheet.create({
  bouton: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: space[3], paddingVertical: 5 }, boutonT: { fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  pan: { marginHorizontal: space[2], marginTop: space[3], borderRadius: 18, paddingVertical: 8, paddingHorizontal: 12 }, rien: { fontSize: 16, lineHeight: 22 }, gras: { fontWeight: '800' },
  tete: { flexDirection: 'row', alignItems: 'center', minHeight: 40 }, titre: { fontSize: 16, fontWeight: '800', flexShrink: 1 }, i: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, iR: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' }, iT: { fontSize: 13, fontWeight: '800' },
  plier: { marginLeft: 'auto', flexShrink: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 5 }, pasC: { flexShrink: 1, textAlign: 'right', fontSize: 14, fontWeight: '700', opacity: 0.78 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 58, borderTopWidth: 1 }, ligneP: { gap: 6 }, valP: { width: 72 }, okP: { width: 38 }, val: { width: 84, minHeight: 52, justifyContent: 'center' }, kg: { fontSize: 18, fontWeight: '800' }, reps: { fontSize: 14, opacity: 0.78 },
  cote: { flex: 1, minWidth: 0, fontSize: 14, opacity: 0.78 }, ok: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' }, rond: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  deux: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', columnGap: 16 }, large: { minWidth: 92 }, largeP: { minWidth: 84, fontSize: 20 }, setP: { gap: 6, paddingHorizontal: 12 }, note: { fontSize: 15, opacity: 0.78 },
});
