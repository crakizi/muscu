import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { ExThumb } from '@/components/ex-thumb';
import { call, type LiveEx, type PdBook, type PdDay, type PdDone, type PdFit, type PdFitEx, type PdIdeas, type PdMenu, type PdRest, type PdSet, type PdTimes, startSeancePd } from '@/data/bridge';
import { Haptics } from '@/data/feel';
import { tr } from '@/data/i18n';
import { navOnce } from '@/data/once';
import { exActions } from '@/screens/seance/ex-actions';
import { type Look, relief } from '@/screens/seance/look';
import { font, space, type Tokens } from '@/theme';

// PENDANT LA SÉANCE (lot 4, 30/12/2026) : les fenêtres. « C'est pris ? » (menu ⋯), « Autre exercice », « Exercice remplacé », « Mon carnet »,
// « Réglage de la machine », le repos en grand, « Combien de temps ? ». Mêmes mots, mêmes règles et même ordre que l'app web : tout le moteur
// est là-bas (PDX, dev/src/pendant.js), ici on dessine seulement. Une seule fenêtre à la fois ; aucune couleur écrite ici (look.ts).
export const pd = <T,>(name: string, ...a: unknown[]) => call<T | null>('pd', name, ...a).catch(() => null);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const series = (n: number) => `${n} série${n > 1 ? 's' : ''}`;

type View_ =
  | { k: 'menu'; i: number; m: PdMenu; bar: boolean } | { k: 'more'; i: number }
  | { k: 'other'; v: PdIdeas; bar: boolean } | { k: 'day'; v: PdDay } | { k: 'book'; v: PdBook }
  | { k: 'page'; v: PdBook; sets: PdSet[]; note: string; add: boolean; own: string }
  | { k: 'rest'; v: PdRest } | { k: 'sure'; i: number; id: string; name: string; bar: boolean };
export type PdOpen = View_ | null;

// ce qu'on ouvre : les données d'abord, la fenêtre ensuite (jamais une fenêtre vide)
export const pdOpen = {
  menu: async (i: number, bar = false): Promise<PdOpen> => { const m = await pd<PdMenu>('menu', i); return m && { k: 'menu', i, m, bar }; },
  day: async (i: number): Promise<PdOpen> => { const v = await pd<PdDay>('day', i); return v && { k: 'day', v }; },
  book: async (i: number): Promise<PdOpen> => { const v = await pd<PdBook>('book', i); return v && (v.sets.length || v.note ? { k: 'book', v } : pageOf(v)); },
  rest: async (i: number): Promise<PdOpen> => { const v = await pd<PdRest>('rest', i); return v && { k: 'rest', v }; },
};
// la page du réglage : siège, dossier, poignées toujours là (vides au départ), puis ce que la personne a ajouté
const pageOf = (v: PdBook): PdOpen => { const sets = v.base.map(n => ({ n, v: v.sets.find(x => x.n === n)?.v ?? '' })); v.sets.forEach(x => { if (!v.base.includes(x.n)) sets.push({ ...x }); });
  return { k: 'page', v, sets, note: v.note, add: false, own: '' }; };

// ---------- petites icônes (mêmes tracés que le web) ----------
const IC = { later: ['M5 6l7 6-7 6zM13 6l7 6-7 6z'], swap: ['M4 9h14M14 5l4 4-4 4M20 15H6M10 11l-4 4 4 4'], ord: ['M4 7h16M4 12h16M4 17h16'], split: ['M12 20v-7M12 13L6 6M12 13l6-7M6 10V6h4M14 6h4v4'], join: ['M6 4l6 7 6-7M12 11v9M8.5 16.5L12 20l3.5-3.5'], x: ['M6 6l12 12M18 6L6 18'], chev: ['M9 5l7 7-7 7'], back: ['M15 5l-7 7 7 7'], find: ['M16 16l4.5 4.5'], up: ['M6 18L18 6M9 6h9v9'], book: ['M9 3.5v17M12.5 8.5h3.5M12.5 12h3.5'] };
export function Ico({ k, color, size = 22 }: { k: keyof typeof IC; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      {k === 'book' && <Rect x={5} y={3.5} width={14} height={17} rx={2.5} stroke={color} strokeWidth={2} fill="none" />}
      {k === 'find' && <Circle cx={11} cy={11} r={6.5} stroke={color} strokeWidth={2.2} fill="none" />}
      {IC[k].map(d => <Path key={d} d={d} stroke={color} strokeWidth={k === 'book' ? 2 : 2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
    </Svg>
  );
}

// ---------- la fenêtre ----------
type Forme = 'carte' | 'bas' | 'page'; // carte au milieu, feuille du bas, page entière
// haut, bas : ce qui reste en place quand la liste du milieu défile (defile) ; pied : bouton toujours visible en bas d'une page
export function Fenetre({ L, forme, onClose, children, defile, haut, bas: dessous, pied }: { L: Look; forme: Forme; onClose: () => void; children: ReactNode; defile?: boolean; haut?: ReactNode; bas?: ReactNode; pied?: ReactNode }) {
  const ins = useSafeAreaInsets(), { height } = useWindowDimensions();
  if (forme === 'page') return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: L.page }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, gap: 10, paddingHorizontal: space[4], paddingTop: ins.top + space[3], paddingBottom: pied ? space[4] : ins.bottom + space[5] }}>{children}</ScrollView>
      {!!pied && <View style={{ paddingHorizontal: space[4], paddingBottom: ins.bottom + space[3] }}>{pied}</View>}
    </KeyboardAvoidingView>
  );
  const bas = forme === 'bas';
  return (
    <View style={[s.voile, { backgroundColor: L.voile }, bas ? { justifyContent: 'flex-end' } : { justifyContent: 'center', paddingHorizontal: 22 }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={tr('Fermer')} />
      <View style={[bas ? s.bas : s.carte, relief.feuille(L), bas ? { paddingBottom: ins.bottom + 18, maxHeight: height - ins.top - 24 } : { borderWidth: 1 }]} accessibilityViewIsModal>
        {bas && <View style={[s.poignee, { backgroundColor: L.feuillePoignee }]} />}
        {haut}{defile ? <ScrollView style={{ flexGrow: 0, flexShrink: 1, marginHorizontal: -6 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 6, paddingVertical: 4 }}>{children}</ScrollView> : children}{dessous}
      </View>
    </View>
  );
}
export const Titre = ({ L, t, size = 22 }: { L: Look; t: string; size?: number }) => <Text style={[s.h, { color: L.texte, fontSize: size }]} accessibilityRole="header">{tr(t)}</Text>;
export const Haut = ({ L, t, onClose }: { L: Look; t: string; onClose: () => void }) => (
  <View style={s.haut}><Pressable onPress={onClose} style={s.retour} hitSlop={6} accessibilityRole="button" accessibilityLabel={tr('Retour')}><Ico k="back" color={L.texte} /></Pressable><View style={{ flex: 1 }}><Titre L={L} t={t} size={25} /></View></View>
);
export const Grand = ({ L, t, onPress, second }: { L: Look; t: string; onPress: () => void; second?: boolean }) => (
  <Pressable onPress={onPress} style={[s.grand, second ? { backgroundColor: L.feuilleLigne } : relief.bouton(L)]} accessibilityRole="button"><Text style={[s.grandT, { color: second ? L.texte : L.surBouton }]}>{tr(t)}</Text></Pressable>
);
export const Lien = ({ L, t, onPress }: { L: Look; t: string; onPress: () => void }) => <Pressable onPress={onPress} style={s.lien} accessibilityRole="button"><Text style={[s.lienT, { color: L.accent }]}>{tr(t)}</Text></Pressable>;
function Ligne({ L, ico, t, sub, danger, onPress }: { L: Look; ico?: keyof typeof IC; t: string; sub?: string; danger?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.li} accessibilityRole="button">
      {ico && <View style={s.liI}><Ico k={ico} color={danger ? L.danger : L.accent} /></View>}
      <View style={{ flex: 1, minWidth: 0 }}><Text style={[s.liT, { color: danger ? L.danger : L.texte }]}>{tr(t)}</Text>{!!sub && <Text style={[s.liS, { color: L.doux }]}>{tr(sub)}</Text>}</View>
    </Pressable>
  );
}
export const Puce = ({ L, t, on, onPress, plein }: { L: Look; t: string; on?: boolean; onPress: () => void; plein?: boolean }) => (
  <Pressable onPress={onPress} style={[s.puce, plein && { flex: 1, paddingHorizontal: 0 }, { backgroundColor: on ? L.feuilleChoisie : L.creux, borderColor: on ? L.choisiTrait : 'transparent' }]} accessibilityRole="radio" accessibilityState={{ checked: !!on }}>
    <Text style={[s.puceT, { color: L.texte }]} numberOfLines={1}>{tr(t)}</Text>
  </Pressable>
);
const Rond = ({ L, t, label, onPress, off, nu }: { L: Look; t: string; label: string; onPress: () => void; off?: boolean; nu?: boolean }) => (
  <Pressable onPress={onPress} disabled={off} style={[s.rond, nu ? { width: 36 } : { backgroundColor: L.creux }, off && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel={tr(label)} accessibilityState={{ disabled: !!off }}><Text style={[s.rondT, { color: nu ? L.doux : L.texte }]}>{t}</Text></Pressable>
);

// Fenêtres de la séance en cours. onDone : ce qui vient d'être fait (message, « Annuler »), avec « bar » si on venait de la barre de repos
export type PdSaid = { r: PdDone; bar: boolean; later?: string };
export function PendantSheet({ L, t, open, exs, ssOk, onOpen, onDone, onSuperset, onFini, onRemoved, onMontee }: {
  L: Look; t: Tokens; open: PdOpen; exs: LiveEx[]; ssOk: boolean; onOpen: (v: PdOpen) => void; onDone: (x: PdSaid) => void;
  onSuperset: (i: number) => void; onFini: (i: number) => void; onRemoved: (text: string, run?: () => void) => void; onMontee: (i: number) => void }) {
  const close = () => onOpen(null), v = open;
  const after = (f: () => void) => { close(); setTimeout(f, 300); }; // la suite attend que la fenêtre soit partie (sinon l'iPhone refuse la suivante)
  const later = (i: number, bar: boolean) => { close(); Haptics.selectionAsync(); const name = exs[i]?.name ?? ''; pd<PdDone>('later', i).then(r => onDone({ r, bar, later: name })); };
  // remplacer d'un toucher ; des séries déjà notées : la question d'avant (elles restent notées)
  const go = (i: number, id: string, bar: boolean) => { close(); Haptics.selectionAsync(); pd<PdDone>('take', i, id).then(r => onDone({ r, bar })); };
  const take = (i: number, id: string, name: string, bar: boolean) => { if (exs[i]?.sets.length) onOpen({ k: 'sure', i, id, name, bar }); else go(i, id, bar); };
  const show = (p: Promise<PdOpen>) => { p.then(x => { if (x) onOpen(x); }); };
  const forme: Forme = v?.k === 'other' || v?.k === 'page' ? 'page' : v?.k === 'rest' || v?.k === 'sure' ? 'bas' : 'carte';
  return (
    <Modal visible={!!v} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={close}>
      {v && <Fenetre L={L} forme={forme} onClose={close}>{body(v)}</Fenetre>}
    </Modal>
  );

  function body(v: View_): ReactNode {
    if (v.k === 'menu') { const e = exs[v.i], A = e && exActions(e, v.i, onRemoved), db = v.m.db; if (!e) return null;
      return (<>
        <Titre L={L} t={e.name} />
        {!!v.m.ru && <View style={[s.pris, { backgroundColor: L.feuilleChoisie }]}><Ligne L={L} ico="up" t={v.m.ru.t} sub={v.m.ru.s} onPress={() => { close(); onMontee(v.i); }} /></View>}
        {!!(v.m.later || db) && <View style={[s.pris, { backgroundColor: L.feuilleChoisie }]}>
          <Text style={[s.prisT, { color: L.accent }]}>{tr("C'est pris ?")}</Text>
          {!!v.m.later && <Ligne L={L} ico="later" t="Faire plus tard" sub={`Après ${v.m.later}`} onPress={() => later(v.i, v.bar)} />}
          {!!db && <Ligne L={L} ico="swap" t="Prendre des haltères" sub={db.t} onPress={() => take(v.i, db.id, db.name, v.bar)} />}
        </View>}
        <View>
          <Ligne L={L} ico="find" t="Autre exercice" onPress={() => show(pd<PdIdeas>('ideas', v.i).then(x => x && { k: 'other' as const, v: x, bar: v.bar }))} />
          <Ligne L={L} ico="book" t="Note et réglage" onPress={() => show(pd<PdBook>('book', v.i).then(x => x && pageOf(x)))} />
          <Ligne L={L} ico="ord" t="Ordre, repos, superset" onPress={() => onOpen({ k: 'more', i: v.i })} />
          {!!v.m.hj && <Ligne L={L} ico={v.m.hj.k === 'sep' ? 'split' : 'join'} t={v.m.hj.t} sub={v.m.hj.s} onPress={() => { close(); Haptics.selectionAsync(); pd<string>('hj', v.i).then(x => { if (x) onRemoved(tr(x), () => { pd('hj', v.i); }); }); }} />}
          <Ligne L={L} ico="x" t="Retirer de la séance" danger onPress={() => after(A.removeEx)} />
        </View>
      </>); }
    // tout ce qui était dans l'ancien menu ⋯ et qui sert moins souvent
    if (v.k === 'more') { const e = exs[v.i], A = e && exActions(e, v.i, onRemoved); if (!e) return null;
      return (<>
        <Titre L={L} t={e.name} />
        <View>
          {!!e.ss && <Ligne L={L} t="Voir la fiche" onPress={() => after(A.openSheet)} />}
          <Ligne L={L} t="Réorganiser" onPress={() => after(A.reorder)} />
          <Ligne L={L} t="Repos de cet exercice" onPress={() => show(pdOpen.rest(v.i))} />
          {ssOk && <Ligne L={L} t={e.ss ? 'Retirer du superset' : 'Ajouter à un superset'} onPress={() => (e.ss ? (close(), A.unlink()) : after(() => onSuperset(v.i)))} />}
          {!!A.barLabel && <Ligne L={L} t={A.barLabel} onPress={() => after(A.askBar)} />}
          {e.sets.some(x => !x.wu) && !e.done && <Ligne L={L} t="Exercice fini" onPress={() => { close(); onFini(v.i); }} />}
          <Ligne L={L} t="Ne plus me le proposer" onPress={() => after(A.hide)} />
        </View>
      </>); }
    if (v.k === 'other') return (<>
      <Haut L={L} t="Autre exercice" onClose={close} />
      <Text style={[s.p, { color: L.doux }]}>{tr(`À la place de : ${v.v.name}, avec ce qu'il y a ${v.v.lieu}.`)}</Text>
      {v.v.rows.map(r => (
        <View key={r.id} style={[s.r, relief.bulle(L)]}>
          <ExThumb size={52} uri={r.img} exId={r.id} t={t} />
          <View style={s.rT}><Text style={[s.rN, { color: L.texte }]}>{tr(r.name)}</Text><Text style={[s.rS, { color: L.doux }]}>{tr(r.t)}</Text></View>
          <Pressable onPress={() => take(v.v.i, r.id, r.name, v.bar)} style={[s.sm, relief.pastille(L)]} accessibilityRole="button" accessibilityLabel={`${tr('Prendre')} ${tr(r.name)}`}><Text style={[s.smT, { color: L.pastilleTexte }]}>{tr('Prendre')}</Text></Pressable>
        </View>
      ))}
      {!v.v.rows.length && <Text style={[s.p, { color: L.doux }]}>{tr('Aucun autre exercice proche ici.')}</Text>}
      <Grand L={L} t="Chercher un autre exercice" second onPress={() => after(() => { if (navOnce()) router.push({ pathname: '/remplacer', params: { i: String(v.v.i) } }); })} />
    </>);
    if (v.k === 'sure') { const e = exs[v.i], n = e?.sets.length ?? 0; if (!e) return null;
      return (<>
        <Titre L={L} t={n > 1 ? `Tes ${n} séries de ${e.name} restent notées.` : `Ta série de ${e.name} reste notée.`} />
        <Text style={[s.p, { color: L.doux }]}>{tr(`On continue avec ${v.name} ?`)}</Text>
        <Grand L={L} t="Continuer" onPress={() => go(v.i, v.id, v.bar)} /><Lien L={L} t="Annuler" onPress={close} />
      </>); }
    if (v.k === 'day') { const D = v.v, ph = (x: PdDay['a']) => <View style={s.ph}><ExThumb size={118} uri={x.img} exId={x.id} t={t} /><Text style={[s.phT, { color: L.texte }]}>{tr(x.t)}</Text></View>;
      return (<>
        <Titre L={L} t="Exercice remplacé" />
        <View style={s.duo}>{ph(D.a)}<Ico k="chev" color={L.doux} />{ph(D.b)}</View>
        <View style={[s.seg, { backgroundColor: L.creux }]} accessibilityRole="radiogroup">
          <Pressable onPress={close} style={[s.segB, relief.bouton(L), { boxShadow: undefined }]} accessibilityRole="radio" accessibilityState={{ checked: true }}><Text style={[s.segT, { color: L.surBouton }]}>{tr("Aujourd'hui")}</Text></Pressable>
          <Pressable onPress={() => { close(); Haptics.selectionAsync(); pd<PdDone>('always', D.i).then(r => onDone({ r, bar: false })); }} style={s.segB} accessibilityRole="radio" accessibilityState={{ checked: false }}><Text style={[s.segT, { color: L.texte }]}>{tr('Toujours')}</Text></Pressable>
        </View>
        <Lien L={L} t={D.back} onPress={() => { close(); Haptics.selectionAsync(); pd<PdDone>('back', D.i).then(r => onDone({ r, bar: false })); }} />
      </>); }
    if (v.k === 'book') return (<>
      <Titre L={L} t="Mon carnet" />
      <Text style={[s.p, { color: L.doux }]}>{tr(v.v.name)}</Text>
      {v.v.sets.map(x => <View key={x.n} style={[s.kv, { borderBottomColor: L.feuilleLigne }]}><Text style={[s.kvN, { color: L.doux }]}>{tr(x.n)}</Text><Text style={[s.kvV, { color: L.texte }]}>{tr(x.v)}</Text></View>)}
      {!!v.v.note && <Text style={[s.kvN, { color: L.texte, paddingVertical: 8 }]}>« {v.v.note} »</Text>}
      <Pressable onPress={() => onOpen(pageOf(v.v))} style={[s.sm, relief.pastille(L), { alignSelf: 'flex-start', paddingHorizontal: 20 }]} accessibilityRole="button"><Text style={[s.smT, { color: L.pastilleTexte }]}>{tr('Modifier')}</Text></Pressable>
    </>);
    if (v.k === 'page') return page(v);
    return rest(v.v);
  }

  // ---------- la page du réglage ----------
  function page(v: Extract<View_, { k: 'page' }>): ReactNode {
    const set = (k: number, x: string) => { Haptics.selectionAsync(); onOpen({ ...v, sets: v.sets.map((y, j) => (j === k ? { ...y, v: x } : y)) }); };
    const step = (k: number, d: number) => { const x = v.sets[k].v; set(k, x === '' ? (d > 0 ? '1' : '') : +x + d < 0 ? '' : String(Math.min(999, +x + d))); };
    const plus = (n0: string) => { const n = n0.trim().slice(0, 30); if (!n) return; onOpen({ ...v, add: false, own: '', sets: v.sets.some(x => x.n === n) ? v.sets : [...v.sets, { n, v: '1' }] }); };
    const save = () => { close(); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); pd('bookSave', v.v.i, v.v.id, v.v.lieu, v.sets, v.note); };
    const free = v.v.more.filter(n => !v.sets.some(x => x.n === n));
    return (<>
      <Haut L={L} t="Réglage de la machine" onClose={close} />
      <Text style={[s.p, { color: L.doux }]}>{tr(`${v.v.name}, ${v.v.dans}`)}</Text>
      <View><ExThumb wide size={180} uri={exs[v.v.i]?.img} exId={v.v.id} t={t} /></View>
      {v.sets.map((x, k) => x.n === 'Poignées' ? (
        <View key={x.n} style={[s.set, s.setG, relief.bulle(L)]}><Text style={[s.setN, { color: L.texte, flex: 0, width: '100%' }]}>{tr(x.n)}</Text>
          <View style={s.puces}>{[...v.v.grips, ...(x.v && !v.v.grips.includes(x.v) ? [x.v] : [])].map(g => <Puce key={g} L={L} t={g} on={x.v === g} onPress={() => set(k, x.v === g ? '' : g)} />)}</View></View>
      ) : (
        <View key={x.n} style={[s.set, relief.bulle(L)]}><Text style={[s.setN, { color: L.texte }]}>{tr(x.n)}</Text>
          {x.v === '' || /^\d{1,3}$/.test(x.v) ? <><Rond L={L} t="−" label={`${x.n}, moins 1`} onPress={() => step(k, -1)} /><Text style={[s.setV, { color: L.texte }]} accessibilityLiveRegion="polite">{x.v === '' ? '–' : x.v}</Text><Rond L={L} t="+" label={`${x.n}, plus 1`} onPress={() => step(k, 1)} /></>
            : <><Text style={[s.setV, { color: L.texte }]}>{x.v}</Text><Rond L={L} t="×" label={`Effacer ${x.n}`} onPress={() => set(k, '')} /></>}
        </View>
      ))}
      {v.add ? (
        <View style={[s.set, s.setG, relief.bulle(L)]}>
          <View style={s.puces}>{free.map(n => <Puce key={n} L={L} t={n} onPress={() => plus(n)} />)}</View>
          <View style={s.own}><TextInput value={v.own} onChangeText={x => onOpen({ ...v, own: x })} maxLength={30} placeholder={tr('Autre réglage')} placeholderTextColor={L.creuxTexteDoux} style={[s.champ, { backgroundColor: L.creux, color: L.creuxTexte }]} accessibilityLabel={tr('Autre réglage')} onSubmitEditing={() => plus(v.own)} />
            <Pressable onPress={() => plus(v.own)} style={[s.sm, relief.pastille(L)]} accessibilityRole="button"><Text style={[s.smT, { color: L.pastilleTexte }]}>{tr('Ajouter')}</Text></Pressable></View>
        </View>
      ) : <Lien L={L} t="+ Ajouter un réglage" onPress={() => onOpen({ ...v, add: true })} />}
      <View style={[s.set, relief.bulle(L)]}><Text style={[s.setN, { color: L.texte, flex: 0 }]}>{tr('Note')}</Text>
        <TextInput value={v.note} onChangeText={x => onOpen({ ...v, note: x })} maxLength={80} placeholder={tr('ex. prise neutre')} placeholderTextColor={L.creuxTexteDoux} style={[s.champ, { backgroundColor: L.creux, color: L.creuxTexte }]} accessibilityLabel={tr('Note')} /></View>
      <Grand L={L} t="Enregistrer" onPress={save} />
    </>);
  }

  // ---------- le repos, en grand ----------
  function rest(R: PdRest): ReactNode {
    const set = (x: number) => { Haptics.selectionAsync(); pd<number>('restSet', R.id, x, R.day).then(n => { if (n) onOpen({ k: 'rest', v: { ...R, v: n } }); }); };
    const flip = () => { Haptics.selectionAsync(); const day = !R.day; onOpen({ k: 'rest', v: { ...R, day } }); pd('restFlip', R.id, day, R.v, R.base); };
    const pas = (d: number, label: string, off: boolean) => <Pressable onPress={() => set(R.v + d)} disabled={off} style={[s.pas, { backgroundColor: L.feuilleLigne }, off && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel={tr(label)}><Text style={[s.pasT, { color: L.texte }]} numberOfLines={1}>{d < 0 ? '−15\u00a0s' : '+15\u00a0s'}</Text></Pressable>;
    return (<>
      <Text style={[s.rt, { color: L.accent }]} accessibilityRole="header">{tr(`Repos, ${R.name}`)}</Text>
      <View style={s.grosRow}>{pas(-15, 'Moins 15 secondes', R.v <= 30)}<Text style={[s.gros, { color: L.texte }]} numberOfLines={1} adjustsFontSizeToFit accessibilityLiveRegion="polite">{clock(R.v)}</Text>{pas(15, 'Plus 15 secondes', R.v >= 300)}</View>
      <View style={[s.puces, { flexWrap: 'nowrap', gap: 6 }]}>{R.list.map(x => <Puce key={x} L={L} plein t={clock(x)} on={x === R.v} onPress={() => set(x)} />)}</View>
      <Pressable onPress={flip} style={s.sw} accessibilityRole="switch" accessibilityState={{ checked: R.day }}><Text style={[s.setN, { color: L.texte }]}>{tr("Juste pour aujourd'hui")}</Text>
        <View style={[s.swB, { backgroundColor: R.day ? L.fait : L.feuillePoignee }]}><View style={[s.swP, { backgroundColor: L.rondCarte, transform: [{ translateX: R.day ? 21 : 0 }] }]} /></View></Pressable>
    </>);
  }
}

// ---------- moins de temps : avant de partir ----------
// minutes prévues : la même règle que le web (pdMin), avec les nombres qu'il donne
const fitMin = (F: PdFit, l: PdFitEx[]) => Math.round(l.reduce((a, x) => a + (x.n > 0 ? x.n * (F.set + x.rest) + F.move : 0), 0) / 60 * F.k);
export type Temps = { X: PdTimes; m: number; F: PdFit | null; add: boolean };
// v : ouverte par « ~55 min ▾ » (pdTemps lit d'abord les durées), null = fermée
export const pdTemps = async (name: string): Promise<Temps | null> => { const X = await pd<PdTimes>('times', name); return X && { X, m: 0, F: null, add: false }; };
export function MoinsDeTemps({ L, t, v, setV }: { L: Look; t: Tokens; v: Temps | null; setV: (v: Temps | null) => void }) {
  const close = () => setV(null);
  const start = (l: { id: string; n: number }[] | null) => { if (!v) return; const n = v.X.name; close(); setTimeout(() => startSeancePd(n, l), 250); };
  const go = () => { if (!v) return; if (!v.m) { start(null); return; } pd<PdFit>('fit', v.X.name, v.m).then(F => { if (F) setV({ ...v, F, add: false }); }); };
  const set = (id: string, n: number, add = false) => { if (!v?.F) return; Haptics.selectionAsync(); setV({ ...v, add, F: { ...v.F, L: v.F.L.map(x => (x.id === id ? { ...x, n } : x)) } }); };
  const F = v?.F ?? null, on = F ? F.L.filter(x => x.n > 0) : [], off = F ? F.L.filter(x => !x.n) : [];
  const choix = (m: number, a: string, b: string) => <Pressable key={m} onPress={() => { if (v) { Haptics.selectionAsync(); setV({ ...v, m }); } }} style={[s.tps, { backgroundColor: v?.m === m ? L.feuilleChoisie : L.feuilleLigne, borderColor: v?.m === m ? L.choisiTrait : 'transparent' }]} accessibilityRole="radio" accessibilityState={{ checked: v?.m === m }}><Text style={[s.tpsT, { color: L.texte }]}>{tr(a)}</Text><Text style={[s.rS, { color: L.doux }]}>{tr(b)}</Text></Pressable>;
  return (
    <Modal visible={!!v} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={close}>
      {v && !F && <Fenetre L={L} forme="bas" onClose={close}>
        <Titre L={L} t="Combien de temps ?" />
        <Text style={[s.p, { color: L.doux }]}>{tr(`${v.X.vu || v.X.name} dure environ ${v.X.min} min.`)}</Text>
        <View style={s.tpsRow} accessibilityRole="radiogroup">{v.X.times.map(m => choix(m, `${m} min`, m === 30 ? "l'essentiel" : 'un peu moins'))}{choix(0, `${v.X.min} min`, 'tout')}</View>
        <Grand L={L} t="Commencer" onPress={go} />
      </Fenetre>}
      {v && F && <Fenetre L={L} forme="page" onClose={close}>
        <Haut L={L} t={`${F.min} minutes`} onClose={() => setV({ ...v, F: null })} />
        <Text style={[s.p, { color: L.doux }]}>{tr('Voilà ce que je garderais. Change ce que tu veux.')}</Text>
        {on.map(x => (
          <View key={x.id} style={[s.r, s.cut, relief.bulle(L)]}>
            <ExThumb size={44} uri={x.img} exId={x.id} t={t} />
            <View style={s.rT}><Text style={[s.rN, { color: L.texte, fontSize: 15 }]}>{tr(x.name)}</Text>{(x.top || x.n < x.was) && <Text style={[s.rS, { color: L.doux }]}>{tr(x.top ? 'le plus important' : `${series(x.was)} d'habitude`)}</Text>}</View>
            <Rond L={L} t="−" label={`${x.name}, une série en moins`} off={x.n < 2} onPress={() => set(x.id, x.n - 1)} /><Text style={[s.cutN, { color: L.texte }]}>{x.n}</Text><Rond L={L} t="+" label={`${x.name}, une série en plus`} off={x.n > 9} onPress={() => set(x.id, x.n + 1)} />
            <Rond L={L} t="×" nu label={`Reporter ${x.name}`} off={on.length < 2} onPress={() => set(x.id, 0)} />
          </View>
        ))}
        {off.length > 0 && (v.add ? off.map(x => (
          <Pressable key={x.id} onPress={() => set(x.id, Math.min(2, x.was))} style={[s.r, relief.bulle(L)]} accessibilityRole="button" accessibilityLabel={`${tr('Remettre')} ${tr(x.name)}`}>
            <ExThumb size={52} uri={x.img} exId={x.id} t={t} /><View style={s.rT}><Text style={[s.rN, { color: L.texte }]}>{tr(x.name)}</Text><Text style={[s.rS, { color: L.doux }]}>{tr(`${series(x.was)} d'habitude`)}</Text></View><Text style={[s.rondT, { color: L.accent }]}>+</Text>
          </Pressable>
        )) : <Lien L={L} t="+ Remettre un exercice" onPress={() => setV({ ...v, add: true })} />)}
        <View style={s.pied}><Text style={[s.piedT, { color: L.texte }]}>{tr(`Environ ${fitMin(F, F.L)} min`)}</Text>{off.length > 0 && <Text style={[s.rS, { color: L.doux }]}>{tr(`${off.length} exercice${off.length > 1 ? 's' : ''} reporté${off.length > 1 ? 's' : ''}`)}</Text>}</View>
        <Grand L={L} t="C'est bon" onPress={() => start(F.L.map(x => ({ id: x.id, n: x.n })))} />
      </Fenetre>}
    </Modal>
  );
}

// ---------- dans la séance ----------
// « Finir en 10 minutes » : le temps qui reste, toujours en haut ; « Annuler » ramène la séance entière
export function DixMinutes({ L, end, now, onOff }: { L: Look; end: number; now: number; onOff: () => void }) {
  const left = Math.max(0, Math.ceil((end - now) / 1000));
  return (
    <View style={[s.dix, relief.repos(L)]}>
      <View style={{ flex: 1 }} accessibilityRole="timer"><Text style={[s.dixS, { color: L.reposTexte }]}>{tr(left > 0 ? 'Fin dans' : 'Temps écoulé')}</Text><Text style={[s.dixT, { color: L.reposTexte }]}>{left > 0 ? clock(left) : tr("C'est l'heure")}</Text></View>
      <View style={{ alignItems: 'flex-end' }}><Text style={[s.dixS, { color: L.reposTexte }]}>{tr('1 exercice sur 1')}</Text>
        <Pressable onPress={onOff} style={s.dixB} hitSlop={6} accessibilityRole="button"><Text style={[s.dixBT, { color: L.reposTexte }]}>{tr('Annuler')}</Text></Pressable></View>
    </View>
  );
}
export function Reportes({ L, names, onBack }: { L: Look; names: string[]; onBack: () => void }) {
  const n = names.length; if (!n) return null;
  return (
    <View style={[s.rep, { backgroundColor: L.bulleBas, borderColor: L.bulleTrait }]}>
      <View style={{ flex: 1, minWidth: 0 }}><Text style={[s.rN, { color: L.texte }]}>{tr(`${n} exercice${n > 1 ? 's' : ''} reporté${n > 1 ? 's' : ''}`)}</Text><Text style={[s.rS, { color: L.doux }]}>{names.map(x => tr(x)).join(', ')}</Text></View>
      <Pressable onPress={onBack} style={s.repB} accessibilityRole="button"><Text style={[s.lienT, { color: L.accent }]}>{tr('Remettre')}</Text></Pressable>
    </View>
  );
}
export const RestesDe = ({ L, sep }: { L: Look; sep: { name: string; vu?: string; min: number } }) => (
  <View style={[s.sep, { borderTopColor: L.bulleTrait }]}><Text style={[s.sepT, { color: L.texte }]}>{tr(`Restés de ${sep.vu || sep.name}`)}</Text><Text style={[s.rS, { color: L.doux }]}>{sep.min} min</Text></View>
);
// l'en-tête d'un exercice : le petit carnet (point jaune s'il y a quelque chose dedans)
export const Carnet = ({ L, on, onPress }: { L: Look; on: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} style={s.carnet} accessibilityRole="button" accessibilityLabel={tr(on ? 'Mon carnet' : 'Mon carnet, vide')}><Ico k="book" color={L.doux} />{on && <View style={[s.point, { backgroundColor: L.record, borderColor: L.panneauPlein }]} />}</Pressable>
);
export const JusteAujourdhui = ({ L, onPress }: { L: Look; onPress: () => void }) => (
  <Pressable onPress={onPress} hitSlop={6} style={[s.tag, { backgroundColor: L.alerteFond, borderColor: L.record }]} accessibilityRole="button"><Text style={[s.tagT, { color: L.record }]}>{tr("Juste aujourd'hui")} ▾</Text></Pressable>
);
export const Reporte = ({ L, txt }: { L: Look; txt: string }) => <View style={[s.lt, relief.pastille(L)]}><Text style={[s.ltT, { color: L.pastilleTexte }]}>{tr(txt)}</Text></View>;
export const ProchaineFois = ({ L, txt, why }: { L: Look; txt: string; why: string }) => (
  <View style={[s.next, relief.repos(L)]} accessibilityLiveRegion="polite"><View style={{ flex: 1 }}><Text style={[s.nextW, { color: L.reposTexte }]}>{tr(why)}</Text><Text style={[s.nextT, { color: L.reposTexte }]}>{tr('La prochaine fois')}</Text></View><Text style={[s.nextK, { color: L.reposTexte }]}>{txt}</Text></View>
);

const s = StyleSheet.create({
  voile: { flex: 1 },
  carte: { borderRadius: 28, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 16, gap: 10, width: '100%', maxWidth: 420, alignSelf: 'center' },
  bas: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, gap: 10 },
  poignee: { alignSelf: 'center', width: 42, height: 5, borderRadius: 9, marginBottom: 6 },
  h: { fontWeight: '800' }, p: { fontSize: font.md, marginTop: -4, marginBottom: 4 },
  haut: { flexDirection: 'row', alignItems: 'center', gap: 4 }, retour: { width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' },
  grand: { minHeight: 54, borderRadius: 999, alignItems: 'center', justifyContent: 'center', marginTop: 4, paddingHorizontal: 16 }, grandT: { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  lien: { minHeight: 46, alignItems: 'center', justifyContent: 'center' }, lienT: { fontSize: 16, fontWeight: '800' },
  pris: { borderRadius: 20, paddingTop: 12, paddingHorizontal: 4, paddingBottom: 4 }, prisT: { fontSize: 14, fontWeight: '800', marginHorizontal: 12, marginBottom: 2 },
  li: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingVertical: 8, paddingHorizontal: 12 }, liI: { width: 26, alignItems: 'center' }, liT: { fontSize: 17, fontWeight: '700' }, liS: { fontSize: 14 },
  puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, width: '100%' }, puce: { minHeight: 44, borderRadius: 999, borderWidth: 1.5, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center' }, puceT: { fontSize: 15, fontWeight: '700' },
  rond: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, rondT: { fontSize: 22, fontWeight: '700' },
  r: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, paddingVertical: 11, paddingHorizontal: 12 }, rT: { flex: 1, minWidth: 0 }, rN: { fontSize: 16, fontWeight: '800' }, rS: { fontSize: 14 },
  cut: { gap: 6, paddingLeft: 10, paddingRight: 6 }, cutN: { minWidth: 16, textAlign: 'center', fontSize: 19, fontWeight: '800' },
  sm: { minHeight: 44, borderRadius: 999, paddingHorizontal: 15, justifyContent: 'center' }, smT: { fontSize: 15, fontWeight: '800' },
  duo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, ph: { flex: 1, alignItems: 'center', gap: 6 }, phT: { fontSize: 15, fontWeight: '800', textAlign: 'center' },
  seg: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 999 }, segB: { flex: 1, minHeight: 46, borderRadius: 999, alignItems: 'center', justifyContent: 'center' }, segT: { fontSize: 16, fontWeight: '800' },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: 14, paddingVertical: 11, borderBottomWidth: 1 }, kvN: { fontSize: 17 }, kvV: { fontSize: 17, fontWeight: '800', flexShrink: 1, textAlign: 'right' },
  set: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 62, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20 }, setG: { flexWrap: 'wrap' }, setN: { flex: 1, fontSize: 17, fontWeight: '700' }, setV: { minWidth: 38, textAlign: 'center', fontSize: 22, fontWeight: '800' },
  own: { flexDirection: 'row', gap: 8, width: '100%' }, champ: { flex: 1, minWidth: 0, minHeight: 44, borderRadius: 12, paddingHorizontal: 12, fontSize: 16 },
  rt: { fontSize: 16, fontWeight: '800', textAlign: 'center' }, grosRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, gros: { flex: 1, textAlign: 'center', fontSize: 64, lineHeight: 76, fontWeight: '800', fontVariant: ['tabular-nums'] },
  pas: { minWidth: 76, minHeight: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }, pasT: { fontSize: 17, fontWeight: '800' },
  sw: { flexDirection: 'row', alignItems: 'center', minHeight: 56 }, swB: { width: 52, height: 31, borderRadius: 99, padding: 3 }, swP: { width: 25, height: 25, borderRadius: 13 },
  tpsRow: { flexDirection: 'row', gap: 8 }, tps: { flex: 1, minHeight: 92, borderRadius: 20, borderWidth: 2, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 2 }, tpsT: { fontSize: 21, fontWeight: '800' },
  pied: { marginTop: 'auto', paddingTop: 12, alignItems: 'center', gap: 2 }, piedT: { fontSize: 19, fontWeight: '800' },
  dix: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 24, paddingVertical: 14, paddingHorizontal: 18 }, dixS: { fontSize: 16 }, dixT: { fontSize: 31, lineHeight: 36, fontWeight: '800', fontVariant: ['tabular-nums'] }, dixB: { minHeight: 44, justifyContent: 'center' }, dixBT: { fontSize: 16, fontWeight: '800', textDecorationLine: 'underline' },
  rep: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, borderWidth: 1, borderStyle: 'dashed', paddingVertical: 13, paddingLeft: 16, paddingRight: 8 }, repB: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  sep: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, marginTop: 6, marginBottom: 10, marginHorizontal: 6, paddingTop: 14, borderTopWidth: 1 }, sepT: { flex: 1, fontSize: 18, fontWeight: '800' },
  carnet: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }, point: { position: 'absolute', right: 4, top: 7, width: 13, height: 13, borderRadius: 7, borderWidth: 2 },
  tag: { minHeight: 32, borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, justifyContent: 'center' }, tagT: { fontSize: 14, fontWeight: '800' },
  lt: { borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 }, ltT: { fontSize: 14, fontWeight: '700' },
  next: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 10, marginTop: 12, marginBottom: 4, borderRadius: 20, paddingVertical: 13, paddingHorizontal: 16 }, nextW: { fontSize: 14, opacity: 0.85 }, nextT: { fontSize: 17, fontWeight: '800' }, nextK: { fontSize: 28, fontWeight: '800' },
});
export const pdS = s; // mêmes formes pour l'échauffement et la semaine légère (lot 5)
