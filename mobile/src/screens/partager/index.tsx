import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, useColorScheme, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { CarteSvg, exportWidth, shareCard } from '@/components/carte-image';
import { ReglerPhoto } from '@/components/regler-photo';
import { call } from '@/data/bridge';
import { crCouv, type Photo } from '@/data/carte-couverture';
import { cdCard, LIBRES, modeleOf } from '@/data/carte-modeles';
import { cadrer, prendrePhoto, retirerPhoto, usePhoto } from '@/data/carte-photo';
import { crHist } from '@/data/carte-tirage';
import type { Card } from '@/data/cartes';
import { Haptics } from '@/data/feel';
import { type CardOpts, type FinData, FinSeance, loadFin, OPTS0 } from '@/data/fin-seance';
import { font, radius, space, type Tokens, useTokens } from '@/theme';

const GAP = 14;
const alt = (c: Card) => [c.top, `${c.big} ${c.unit}`.trim(), c.name, c.l1, c.l2, c.old].filter(Boolean).join(', ');

// « Partager » (24/12/2026) : la couverture d'abord (avec ou sans photo), puis la carte gagnée. Fond au choix ; format, charges et nom repliés
// dans « Format et infos » ; cadrage de la photo dans « Ma photo ».
// Ouvert depuis « Bien joué ! » (données déjà là) ou depuis ⋯ d'une séance de l'historique (page web, paramètre id).
export function Partager() {
  const t = useTokens('muscu'), dark = useColorScheme() === 'dark', ins = useSafeAreaInsets(), W = useWindowDimensions();
  const { id, own } = useLocalSearchParams<{ id?: string; own?: string }>(); // own : ouvert depuis une carte de la collection
  const [d, setD] = useState<FinData | null>(() => (id ? null : FinSeance.get()?.d ?? null));
  const [o, setO] = useState<CardOpts>(() => ({ ...OPTS0, ...(d?.opts || {}) }));
  const [i, setI] = useState(own ? 1 : 0), [busy, setBusy] = useState(false), [fmt, setFmt] = useState(false), [cad, setCad] = useState(false);
  const sid = d?.id, [photo, setPhoto] = usePhoto(sid), vue = useRef(''); // vue : photo déjà affichée dans la grande carte, prête à devenir une image
  const big = useRef<Svg>(null);
  const back = () => { if (router.canGoBack()) router.back(); };
  useEffect(() => {
    if (d) return; let on = true;
    (id ? loadFin(id) : Promise.resolve(null)).then(v => { if (!on) return; if (!v) { back(); return; } setO({ ...OPTS0, ...(v.opts || {}) }); setD(v); }).catch(() => { if (on) back(); });
    return () => { on = false; };
  }, [d, id]);
  const set = (p: Partial<CardOpts>) => { Haptics.selectionAsync(); setO({ ...o, ...p }); if (!id) FinSeance.opts({ ...o, ...p }); call('cardOpts', p).catch(() => {}); }; // choix gardé pour la prochaine fois
  if (!d) return <View style={[s.page, s.mid, { backgroundColor: t.page }]}><ActivityIndicator /></View>;

  // la couverture d'abord, puis la carte gagnée (pas tant que sa pochette est fermée)
  const L = [crCouv(d, { hide: o.hide }), d.won && !d.won.o ? null : crHist(d, d.won, { hide: o.hide })].filter((c): c is Card => !!c), k = Math.min(i, Math.max(0, L.length - 1)), couv = L[k]?.k === 'couv';
  const draw = (c: Card, p: Photo | null = photo ?? null) => cdCard(c, { m: o.m, sq: o.sq, tr: o.tr, bw: o.bw, who: o.show ? o.who.trim() : '', photo: p });
  const h = Math.max(250, Math.min(478, W.height - ins.top - ins.bottom - (LIBRES.length > 1 ? 384 : 330))), w = o.sq ? Math.min(h, W.width - 72) : h * 9 / 16, cur = L[k] ? draw(L[k]) : null;
  const share = async () => {
    if (busy || !cur || !big.current) return; setBusy(true);
    const src = couv && !o.tr ? photo?.src : ''; for (let n = 0; src && vue.current !== src && n < 15; n++) await new Promise(r => setTimeout(r, 100)); // photo tout juste choisie : on attend qu'elle soit affichée
    shareCard(big.current, cur, L[k].k).catch(() => Alert.alert('Image impossible à créer', 'Réessaie dans un instant.')).finally(() => setBusy(false));
  };
  const pick = (camera: boolean) => {
    setCad(false);
    prendrePhoto(sid!, camera, photo).then(p => { if (p === 'refus') Alert.alert('Appareil photo non autorisé', 'Tu peux l’autoriser dans Réglages, ou choisir une photo déjà prise.'); else if (p) { setPhoto(p); set({ tr: false }); } })
      .catch(() => Alert.alert('Photo impossible à lire', 'Essaie avec une autre photo.'));
  };
  const askPhoto = () => ActionSheetIOS.showActionSheetWithOptions({ options: ['Choisir une photo', 'Prendre une photo', 'Annuler'], cancelButtonIndex: 2, message: 'Ta photo reste sur ton iPhone.' }, n => { if (n < 2) pick(n === 1); });
  const soft = dark ? '#C9BEC4' : '#5C4650';
  return (
    <View style={[s.page, { backgroundColor: t.page, paddingTop: ins.top }]}>
      {/* la carte en grand, hors de l'écran : c'est elle qui devient l'image (1080 de large) */}
      {!!cur && <View style={s.off} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><CarteSvg ref={big} g={cur} width={exportWidth()} onPhoto={() => { vue.current = photo?.src ?? ''; }} /></View>}
      <View style={s.top}>
        <Pressable onPress={back} hitSlop={10} style={s.side} accessibilityRole="button"><Text style={[s.back, { color: t.accent }]}>‹ Retour</Text></Pressable>
        <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Partager</Text><View style={s.side} />
      </View>
      <ScrollView key={o.sq ? 'sq' : 'st'} horizontal showsHorizontalScrollIndicator={false} snapToInterval={w + GAP} decelerationRate="fast" contentOffset={{ x: k * (w + GAP), y: 0 }} style={{ flexGrow: 0, height: h }}
        contentContainerStyle={{ gap: GAP, paddingHorizontal: (W.width - w) / 2, alignItems: 'center' }} scrollEventThrottle={32}
        onScroll={e => { const n = Math.max(0, Math.min(L.length - 1, Math.round(e.nativeEvent.contentOffset.x / (w + GAP)))); if (n !== i) setI(n); }}>
        {L.map(c => (
          <View key={c.k} style={[s.card, { width: w }]} accessible accessibilityRole="image" accessibilityLabel={alt(c)}>
            {o.tr && <Damier w={w} h={o.sq ? w : h} />}
            <CarteSvg g={draw(c)} width={w} />
          </View>
        ))}
      </ScrollView>
      <View style={s.dots} accessible accessibilityLabel={`Carte ${k + 1} sur ${L.length}`}>{L.length > 1 && L.map((c, n) => <View key={c.k} style={[s.dot, { backgroundColor: t.accent, opacity: n === k ? 1 : 0.32 }]} />)}</View>
      <View style={s.body}>
        {LIBRES.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space[2], paddingBottom: space[2] }} accessibilityRole="radiogroup" accessibilityLabel="Modèle">
            {LIBRES.map(m => { const on = m === modeleOf(o.m); return (
              <Pressable key={m.id} onPress={() => set({ m: m.id })} style={[s.mod, { backgroundColor: on ? t.action : t.card }]} accessibilityRole="radio" accessibilityState={{ checked: on }}><Text style={[s.segT, { color: on ? t.onAction : t.text }]}>{m.name}</Text></Pressable>); })}
          </ScrollView>
        )}
        {couv ? <Seg t={t} dark={dark} v={o.tr ? 2 : o.bw ? 1 : 0} labels={['Couleur', 'Noir et blanc', 'Transparent']} onChange={n => set(n === 2 ? { tr: true } : { tr: false, bw: n === 1 })} />
          : <Seg t={t} dark={dark} v={o.tr ? 1 : 0} labels={['Couleur', 'Transparent']} onChange={n => set({ tr: n === 1 })} />}
        <View style={s.two}>
          {couv && <Pressable onPress={() => { if (!photo) { askPhoto(); return; } if (o.tr) set({ tr: false }); setCad(true); }} style={[s.pho, { backgroundColor: dark ? t.sunken : t.roles.pastel }]} accessibilityRole="button">
            <SymbolView name={photo ? 'crop' : 'camera.fill'} size={18} tintColor={dark ? t.accent : t.roles.hero} /><Text style={[s.fmtT, { color: dark ? t.accent : t.roles.hero }]}>{photo ? 'Ma photo' : 'Ajouter ma photo'}</Text></Pressable>}
          <Pressable onPress={() => setFmt(true)} style={s.fmt} accessibilityRole="button"><Text style={[s.fmtT, { color: t.text }]}>Format et infos ›</Text></Pressable>
        </View>
      </View>
      <View style={[s.foot, { paddingBottom: ins.bottom + space[3] }]}>
        <Pressable onPress={share} disabled={busy} style={[s.btn, { backgroundColor: t.action, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button">
          <SymbolView name="square.and.arrow.up" size={19} tintColor={t.onAction} /><Text style={[s.btnT, { color: t.onAction }]}>Partager</Text>
        </Pressable>
      </View>
      <Modal visible={cad && !!photo} transparent animationType="slide" onRequestClose={() => setCad(false)}>
        <Pressable style={s.backdrop} onPress={() => setCad(false)} accessibilityLabel="Fermer" />
        <View style={[s.sheet, s.low, { backgroundColor: t.card, paddingBottom: ins.bottom + space[4] }]}>
          <Text style={[s.sheetT, { color: t.text }]} accessibilityRole="header">Ma photo</Text>
          {!!photo && <ReglerPhoto photo={photo} draw={p => draw(L[0], p)} width={o.sq ? Math.min(280, W.width - 64) : Math.min(230, W.height * 0.5 * 9 / 16)} onEnd={p => { setPhoto(p); cadrer(sid!, p).catch(() => {}); }} />}
          <Text style={[s.hint, { color: soft, textAlign: 'center' }]}>Glisse pour déplacer, écarte deux doigts pour zoomer.</Text>
          <View style={s.two}>
            <Pressable onPress={() => { setCad(false); setTimeout(askPhoto, 350); }} style={s.link} accessibilityRole="button"><Text style={[s.fmtT, { color: t.accent }]}>Changer</Text></Pressable>
            <Pressable onPress={() => { const p = photo!; setCad(false); setPhoto(null); retirerPhoto(sid!, p).catch(() => {}); }} style={s.link} accessibilityRole="button"><Text style={[s.fmtT, { color: t.accent }]}>Retirer</Text></Pressable>
          </View>
          <Pressable onPress={() => setCad(false)} style={[s.btn, { backgroundColor: t.action }]} accessibilityRole="button"><Text style={[s.btnT, { color: t.onAction }]}>OK</Text></Pressable>
        </View>
      </Modal>
      <Modal visible={fmt} transparent animationType="slide" onRequestClose={() => setFmt(false)}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable style={s.backdrop} onPress={() => setFmt(false)} accessibilityLabel="Fermer" />
          <View style={[s.sheet, { backgroundColor: t.card, paddingBottom: ins.bottom + space[4] }]}>
            <View style={[s.grab, { backgroundColor: t.line }]} />
            <Text style={[s.sheetT, { color: t.text }]} accessibilityRole="header">Format et infos</Text>
            <Seg t={t} dark={dark} v={o.sq ? 1 : 0} labels={['Story', 'Carré']} onChange={n => set({ sq: n === 1 })} />
            <Row t={t} label="Montrer mes charges" on={!o.hide} onChange={v => set({ hide: !v })} />
            <Row t={t} label="Montrer mon nom" on={o.show} onChange={v => set({ show: v })} />
            {o.show && <TextInput value={o.who} onChangeText={v => setO({ ...o, who: v })} onEndEditing={() => set({ who: o.who.trim() })} maxLength={24} placeholder="Nom écrit sur la carte" placeholderTextColor={t.muted}
              autoCorrect={false} returnKeyType="done" accessibilityLabel="Nom écrit sur la carte" style={[s.input, { backgroundColor: t.sunken, color: t.text }]} />}
            <Text style={[s.hint, { color: soft }]}>Ton choix est gardé pour la prochaine fois. Ton poids, ta salle et tes calories ne sont jamais sur la carte. Ta photo reste sur ton iPhone.</Text>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function Seg({ t, dark, v, labels, onChange }: { t: Tokens; dark: boolean; v: number; labels: string[]; onChange: (n: number) => void }) {
  return (
    <View style={[s.seg, { backgroundColor: dark ? t.sunken : '#EAD9E1' }]} accessibilityRole="radiogroup">
      {labels.map((x, n) => (
        <Pressable key={x} onPress={() => onChange(n)} style={[s.segB, n === v && { backgroundColor: dark ? '#3A3037' : '#FFFFFF' }]} accessibilityRole="radio" accessibilityState={{ checked: n === v }}>
          <Text style={[s.segT, { color: dark ? (n === v ? '#FFFFFF' : '#B9BFC8') : t.roles.hero }]}>{x}</Text>
        </Pressable>
      ))}
    </View>
  );
}
function Row({ t, label, on, onChange }: { t: Tokens; label: string; on: boolean; onChange: (v: boolean) => void }) {
  return <View style={s.row}><Text style={[s.rowT, { color: t.text }]}>{label}</Text><Switch value={on} onValueChange={onChange} trackColor={{ true: t.accent }} accessibilityLabel={label} /></View>;
}
// damier de l'aperçu : « ici, c'est vide » (il n'est pas dans l'image partagée)
function Damier({ w, h }: { w: number; h: number }) {
  let p = ''; const q = 11; for (let y = 0; y * q < h; y++) for (let x = y % 2; x * q < w; x += 2) p += `M${x * q} ${y * q}h${q}v${q}h-${q}z`;
  return <Svg width={w} height={h} style={s.damier}><Path d={p} fill="#827A7F" /></Svg>;
}

const s = StyleSheet.create({
  page: { flex: 1 }, mid: { alignItems: 'center', justifyContent: 'center' },
  off: { position: 'absolute', left: -5000, top: 0 },
  top: { flexDirection: 'row', alignItems: 'center', height: 48, paddingHorizontal: space[4] }, side: { width: 90 }, back: { fontSize: font.lg, fontWeight: '700' }, title: { flex: 1, textAlign: 'center', fontSize: font.lg, fontWeight: '700' },
  card: { borderRadius: 16, borderCurve: 'continuous', overflow: 'hidden' }, damier: { position: 'absolute', left: 0, top: 0, backgroundColor: '#6F676C' },
  dots: { height: 32, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }, dot: { width: 8, height: 8, borderRadius: 4 },
  body: { paddingHorizontal: space[4], gap: space[1] },
  seg: { flexDirection: 'row', borderRadius: 13, padding: 3 }, segB: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, segT: { fontSize: font.md, fontWeight: '600' },
  mod: { minHeight: 44, borderRadius: 22, paddingHorizontal: space[4], justifyContent: 'center' },
  two: { flexDirection: 'row', gap: space[2], marginTop: space[2] }, pho: { flex: 1, minHeight: 48, borderRadius: 14, borderCurve: 'continuous', flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' }, link: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  low: { marginTop: 'auto' }, fmt: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' }, fmtT: { fontSize: font.md, fontWeight: '600' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space[4] },
  btn: { minHeight: 54, borderRadius: radius.md, borderCurve: 'continuous', flexDirection: 'row', gap: space[2], alignItems: 'center', justifyContent: 'center' }, btnT: { fontSize: font.lg, fontWeight: '800' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0006' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: space[4], gap: space[3] }, grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3 },
  sheetT: { fontSize: font.xl, fontWeight: '800' }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48 }, rowT: { fontSize: font.lg, fontWeight: '600' },
  input: { borderRadius: 12, minHeight: 48, paddingHorizontal: space[3], fontSize: font.md }, hint: { fontSize: font.sm },
});
