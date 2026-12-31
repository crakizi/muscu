import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { ExThumb } from '@/components/ex-thumb';
import { call, type WuList, type WuMove, type WuRows, type WuRun } from '@/data/bridge';
import { Feel, Haptics } from '@/data/feel';
import { tr } from '@/data/i18n';
import { Rest, ring } from '@/data/rest';
import { countBeat } from '@/data/sons';
import { type Look, relief } from '@/screens/seance/look';
import { Fenetre, Grand, Haut, Ico, Lien, pdS, Puce, Titre } from '@/screens/seance/pendant';
import { font, space, type Tokens } from '@/theme';

// L'ÉCHAUFFEMENT (lot 5, 31/12/2026) : la ligne en haut de la séance, la liste, « À la place », « Ajouter », le minuteur. Mêmes mots, mêmes règles
// et même ordre que l'app web : le choix des mouvements et ce qu'on garde sont là-bas (WUX, dev/src/echauf.js), ici on dessine et on compte.
export const wu = <T,>(name: string, ...a: unknown[]) => call<T | null>('wu', name, ...a).catch(() => null);
const clock = (ms: number) => { const x = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };

export type WuOpen =
  | { k: 'list'; v: WuList } | { k: 'alt'; from: WuMove; near: WuMove[] }
  | { k: 'add'; tab: string; q: string; on: string[]; rows: WuRows } | { k: 'run'; v: WuRun; at: number } | null;
export const wuOpen = async (back = false): Promise<WuOpen> => { const v = await wu<WuList>(back ? 'back' : 'list'); return v && { k: 'list', v }; };

// ---------- la ligne ----------
export function WuLigne({ L, line, onOpen, onHide }: { L: Look; line: { min: number; done: boolean; run: boolean }; onOpen: () => void; onHide: () => void }) {
  if (line.done) return (
    <Pressable onPress={onOpen} style={[s.ligne, s.ok, relief.bulle(L), { backgroundImage: undefined, backgroundColor: L.faitFond }]} accessibilityRole="button">
      <Text style={[s.nom, { color: L.faitTexte }]}>{tr(line.min ? `✓ Échauffement fait, ${line.min} min` : '✓ Échauffement fait')}</Text>
    </Pressable>
  );
  return (
    <View style={[s.ligne, relief.bulle(L)]}>
      <Pressable onPress={onOpen} style={s.zone} accessibilityRole="button" accessibilityLabel={tr(`Échauffement, ${line.min} min. ${line.run ? 'Reprendre' : 'Voir'}`)}>
        <Text style={s.feu}>🔥</Text><Text style={[s.nom, { color: L.texte }]}>{tr('Échauffement')}</Text><Text style={[s.min, { color: L.texte }]}>{line.min} min</Text>
        <Text style={[s.voir, { color: L.accent }]}>{tr(line.run ? 'Reprendre' : 'Voir')} ›</Text>
      </Pressable>
      <Croix L={L} label="Cacher l'échauffement aujourd'hui" onPress={onHide} />
    </View>
  );
}
export const Croix = ({ L, label, onPress }: { L: Look; label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} style={s.croix} accessibilityRole="button" accessibilityLabel={tr(label)}><Ico k="x" color={L.texte} size={18} /></Pressable>
);

// ---------- les fenêtres ----------
// onRun : le minuteur part (la séance arrête le repos et le chrono d'une série : jamais deux à la fois)
export function EchauffementSheet({ L, t, open, onOpen, onRun }: { L: Look; t: Tokens; open: WuOpen; onOpen: (v: WuOpen) => void; onRun: () => void }) {
  const v = open, seq = useRef(0);
  const show = (p: Promise<WuList | null>) => { Haptics.selectionAsync(); p.then(x => { if (x) onOpen({ k: 'list', v: x }); }); };
  const list = () => show(wu<WuList>('list'));
  const close = () => { if (v?.k === 'run') wu('hold', true); onOpen(null); };
  const back = () => { if (v?.k === 'alt' || v?.k === 'add') list(); else close(); };
  const rows = (tab: string, q: string, on: string[]) => { const n = ++seq.current; wu<WuRows>('rows', tab, q).then(r => { if (r && n === seq.current) onOpen({ k: 'add', tab, q, on, rows: r }); }); };
  const run = () => { onRun(); Haptics.selectionAsync(); wu<WuRun>('go').then(x => { if (x) onOpen({ k: 'run', v: x, at: Date.now() }); }); };
  return (
    <Modal visible={!!v} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={back}>
      {v?.k === 'list' && <Fenetre L={L} forme="bas" onClose={close} defile bas={<>
        <Grand L={L} t={v.v.run ? 'Reprendre' : 'Lancer'} onPress={run} />
        <View style={s.deux}>
          <Lien L={L} t={v.v.was ? 'Changer encore' : 'Changer un peu'} onPress={() => show(wu<WuList>('mix'))} />
          {v.v.was ? <Lien L={L} t="Remettre comme avant" onPress={() => show(wu<WuList>('before'))} />
            : v.v.done ? <Lien L={L} t="Pas encore fait" onPress={() => { Haptics.selectionAsync(); wu('done', false).then(() => onOpen(null)); }} />
              : <Lien L={L} t="C'est déjà fait" onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); wu('done', true).then(() => onOpen(null)); }} />}
        </View></>}
        haut={<View style={s.haut}><Titre L={L} t="Ton échauffement" /><Text style={[s.tot, { color: L.texte }]}>{v.v.min} min</Text></View>}>
        {v.v.L.map(x => <Mouv key={x.id} L={L} t={t} x={x} nw={x.nw} onPress={() => { Haptics.selectionAsync(); wu<WuMove[]>('near', x.id).then(near => { if (near) onOpen({ k: 'alt', from: x, near }); }); }} />)}
        <Pressable onPress={() => { Haptics.selectionAsync(); rows('toi', '', []); }} style={[s.plus, { borderColor: L.accent }]} accessibilityRole="button"><Text style={[s.plusT, { color: L.accent }]}>{tr('+ Ajouter')}</Text></Pressable>
      </Fenetre>}
      {v?.k === 'alt' && <Fenetre L={L} forme="bas" onClose={close} defile haut={<View><Titre L={L} t="À la place" /><Text style={[pdS.p, { color: L.texte, opacity: 0.78, marginTop: 2 }]}>{tr(v.from.name)}</Text></View>}
        bas={<><Grand L={L} t="Garder ce mouvement" second onPress={list} />
          {v.from.mine && <Lien L={L} t="Ne plus l'ajouter" onPress={() => show(wu<WuList>('drop', v.from.id))} />}</>}>
        {v.near.map(x => <Mouv key={x.id} L={L} t={t} x={x} onPress={() => show(wu<WuList>('take', v.from.id, x.id))} />)}
      </Fenetre>}
      {v?.k === 'add' && <Fenetre L={L} forme="page" onClose={list} pied={
        <Pressable disabled={!v.on.length} onPress={() => show(wu<WuList>('add', v.on))} style={[pdS.grand, relief.bouton(L), !v.on.length && { opacity: 0.4 }]} accessibilityRole="button" accessibilityState={{ disabled: !v.on.length }}>
          <Text style={[pdS.grandT, { color: L.surBouton }]}>{tr(v.on.length > 1 ? `Ajouter ${v.on.length} mouvements` : v.on.length ? 'Ajouter 1 mouvement' : 'Ajouter')}</Text></Pressable>}>
        <Haut L={L} t="Ajouter" onClose={list} />
        <TextInput value={v.q} onChangeText={q => { onOpen({ ...v, q }); rows(v.tab, q, v.on); }} placeholder={tr('Tractions, corde, gainage…')} placeholderTextColor={L.creuxTexteDoux} autoCorrect={false} returnKeyType="search"
          style={[pdS.champ, s.cherche, { backgroundColor: L.creux, color: L.creuxTexte }]} accessibilityLabel={tr('Chercher un mouvement')} />
        <View style={pdS.puces} accessibilityRole="radiogroup">{v.rows.tabs.map(([k, n]) => <Puce key={k} L={L} t={n} on={!v.q && v.tab === k} onPress={() => { Haptics.selectionAsync(); rows(k, '', v.on); }} />)}</View>
        <View style={s.tuiles}>
          {v.rows.L.map(x => { const on = v.on.includes(x.id); return (
            <Pressable key={x.id} onPress={() => { Haptics.selectionAsync(); onOpen({ ...v, on: on ? v.on.filter(y => y !== x.id) : [...v.on, x.id] }); }} style={[s.tuile, relief.bulle(L), { borderWidth: 1.5 }, on && { borderColor: L.choisiTrait }]} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${tr(x.name)}, ${tr(x.dose)}`}>
              <Photo x={x} t={t} L={L} size={64} />
              <Text style={[s.tuileT, { color: L.texte }]}>{tr(x.name)}</Text><Text style={[s.dose, { color: L.texte }]}>{tr(x.dose)}</Text>
              <View style={[s.pastille, { backgroundColor: on ? L.fait : L.photoRond }]}><Text style={[s.pastilleT, { color: on ? L.surFait : L.surPhotoRond }]}>{on ? '✓' : '+'}</Text></View>
            </Pressable>); })}
          {!v.rows.L.length && <Text style={[pdS.p, { color: L.texte, marginTop: 8 }]}>{tr('Rien trouvé ici.')}</Text>}
        </View>
      </Fenetre>}
      {v?.k === 'run' && <Fenetre L={L} forme="page" onClose={close}><Minuteur L={L} t={t} R={v.v} at={v.at} onR={x => onOpen(x ? { k: 'run', v: x, at: Date.now() } : null)} onClose={close} /></Fenetre>}
    </Modal>
  );
}
function Photo({ x, t, L, size }: { x: WuMove; t: Tokens; L: Look; size: number }) {
  if (x.img) return <ExThumb size={size} uri={x.img} exId={x.id} t={t} />;
  return <View style={[s.lettre, { width: size, height: size, backgroundColor: L.creux }]}><Text style={[s.lettreT, { color: L.creuxTexte }]}>{tr(x.name).charAt(0).toUpperCase()}</Text></View>;
}
function Mouv({ L, t, x, nw, onPress }: { L: Look; t: Tokens; x: WuMove; nw?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[pdS.r, relief.bulle(L)]} accessibilityRole="button" accessibilityLabel={`${tr(x.name)}, ${tr(x.dose)}`}>
      <Photo x={x} t={t} L={L} size={46} />
      <View style={pdS.rT}><Text style={[pdS.rN, { color: L.texte }]}>{tr(x.name)}</Text><Text style={[s.dose, { color: L.texte }]}>{tr(x.dose)}</Text></View>
      {nw && <View style={[s.tag, relief.pastille(L)]}><Text style={[s.tagT, { color: L.pastilleTexte }]}>{tr('nouveau')}</Text></View>}
    </Pressable>
  );
}

// ---------- le minuteur : un mouvement à la fois ----------
// L'app compte à partir de « left » ; à zéro elle demande la suite (next). Réglage « Le minuteur enchaîne tout seul » éteint : elle attend.
function Minuteur({ L, t, R, at, onR, onClose }: { L: Look; t: Tokens; R: WuRun; at: number; onR: (x: WuRun | null) => void; onClose: () => void }) {
  const [now, setNow] = useState(at), did = useRef({ i: -1, cd: null as number | null }), busy = useRef(false), grand = Math.min(200, Math.round(useWindowDimensions().height * 0.24)); // petit iPhone : photo plus basse, « Pause » reste visible
  const left = R.paused ? R.left : Math.max(0, R.left - Math.max(0, now - at)), attend = R.manu && left <= 0;
  const suite = () => { if (busy.current) return; busy.current = true; wu<WuRun>('next').then(x => { if (!x) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); onR(x); }).finally(() => { busy.current = false; }); };
  const hold = (on: boolean) => { Haptics.selectionAsync(); wu<WuRun>('hold', on).then(x => { if (x) onR(x); }); };
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(iv); }, []);
  useEffect(() => {
    if (R.paused) return; const D = did.current;
    if (left > 0) { const n = countBeat(Math.ceil(left / 1000), D.cd, Feel.get()); if (n != null) { D.cd = n; Feel.countBeat(n, Rest.alerte()); } return; }
    if (D.i === R.i) return; D.i = R.i; D.cd = null; ring(); if (!R.manu) suite();
  });
  const pc = (k: number) => (k < R.i ? 1 : k > R.i ? 0 : 1 - left / (R.cur.sec * 1000));
  return (<>
    <View style={s.top}>
      <Pressable onPress={onClose} style={pdS.retour} accessibilityRole="button" accessibilityLabel={tr('Fermer le minuteur')}><Ico k="x" color={L.texte} /></Pressable>
      <Text style={[s.topT, { color: L.texte }]}>{tr(`${R.i + 1} sur ${R.n}`)}</Text><Text style={[s.topT, s.topR, { color: L.texte }]}>{clock(left + R.rest)}</Text>
    </View>
    <View style={s.segs} accessible={false}>{Array.from({ length: R.n }, (_, k) => <View key={k} style={[s.seg, { backgroundColor: L.creux }]}><View style={{ width: `${Math.round(pc(k) * 100)}%`, height: 6, borderRadius: 6, backgroundColor: L.accent }} /></View>)}</View>
    <View style={s.grande}>{R.cur.img ? <ExThumb wide size={grand} uri={R.cur.img} exId={R.cur.id} t={t} /> : <View style={s.milieu}><Photo x={R.cur} t={t} L={L} size={Math.min(170, grand)} /></View>}</View>
    <Text style={[s.cur, { color: L.texte }]} accessibilityRole="header" accessibilityLiveRegion="polite">{tr(R.cur.name)}</Text>
    <Text style={[s.dose, s.curD, { color: L.texte }]}>{tr(R.cur.dose)}</Text>
    <Text style={[s.temps, { color: L.texte }]} accessibilityRole="timer">{clock(left)}</Text>
    <View style={[pdS.r, relief.bulle(L)]}>
      {!!R.next && <Photo x={R.next} t={t} L={L} size={46} />}
      <View style={pdS.rT}><Text style={[s.dose, { color: L.texte }]}>{tr(R.next ? 'Ensuite' : "C'est le dernier")}</Text>{!!R.next && <Text style={[pdS.rN, { color: L.texte }]}>{tr(R.next.name)}</Text>}</View>
      <Pressable onPress={() => { Haptics.selectionAsync(); suite(); }} style={[pdS.sm, relief.pastille(L)]} accessibilityRole="button"><Text style={[pdS.smT, { color: L.pastilleTexte }]}>{tr(R.next ? 'Passer' : 'Finir')}</Text></Pressable>
    </View>
    <Grand L={L} t={attend ? (R.next ? 'Suivant' : 'Finir') : R.paused ? 'Reprendre' : 'Pause'} onPress={() => { if (attend) suite(); else hold(!R.paused); }} />
  </>);
}

const s = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderRadius: 20, paddingLeft: 16, paddingRight: 4 }, ok: { paddingRight: 16 },
  zone: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', columnGap: 8, rowGap: 2, minHeight: 54, paddingVertical: 6 }, feu: { fontSize: 17 }, nom: { fontSize: 17, fontWeight: '800' }, min: { fontSize: 15, opacity: 0.78 },
  voir: { marginLeft: 'auto', fontSize: 16, fontWeight: '800' }, croix: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: 0.8 },
  haut: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }, tot: { fontSize: 18, fontWeight: '700', opacity: 0.78 },
  deux: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', columnGap: 16 }, plus: { minHeight: 52, borderRadius: 20, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' }, plusT: { fontSize: 16, fontWeight: '800' },
  dose: { fontSize: 14, opacity: 0.78 }, tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }, tagT: { fontSize: 13, fontWeight: '800' },
  lettre: { borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, lettreT: { fontSize: 20, fontWeight: '800' },
  cherche: { flex: 0, minHeight: 50, borderRadius: 16 }, tuiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, tuile: { flexBasis: '46%', flexGrow: 1, maxWidth: '49%', borderRadius: 20, paddingHorizontal: 10, paddingTop: 10, paddingBottom: 12, gap: 3 },
  tuileT: { fontSize: 15, fontWeight: '800', marginTop: 4 }, pastille: { position: 'absolute', right: 12, top: 12, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, pastilleT: { fontSize: 18, fontWeight: '800', lineHeight: 22 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, topT: { fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] }, topR: { minWidth: 44, textAlign: 'right' },
  segs: { flexDirection: 'row', gap: 6 }, seg: { flex: 1, height: 6, borderRadius: 6, overflow: 'hidden' }, grande: { marginTop: space[2] }, milieu: { alignItems: 'center' },
  cur: { fontSize: 25, fontWeight: '800', textAlign: 'center' }, curD: { textAlign: 'center', fontSize: font.lg }, temps: { fontSize: 64, lineHeight: 72, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
});
