import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, AppState, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { CarteSvg, exportWidth, shareCard } from '@/components/carte-image';
import { ExThumb } from '@/components/ex-thumb';
import { kettleIll } from '@/components/kettle';
import { call, openLive, showWebTab } from '@/data/bridge';
import { crGagne, type Photo } from '@/data/carte-couverture';
import { cdCard } from '@/data/carte-modeles';
import { cadrer, prendrePhoto, retirerPhoto, usePhoto } from '@/data/carte-photo';
import { crFin } from '@/data/cartes';
import { Ended } from '@/data/ended';
import { Haptics } from '@/data/feel';
import { type CardOpts, FinSeance, fsTog, loadFin, OPTS0 } from '@/data/fin-seance';
import { useT } from '@/data/i18n';
import { bigMsg } from '@/data/seance-rows';
import { isLb, wTxt } from '@/data/unites';
import { navOnce } from '@/data/once';
import { DayRecords } from '@/data/record-fx';
import { ReglerPhoto } from '@/components/regler-photo';
import { Chevron } from '@/screens/seance/chevron';
import { Coche } from '@/screens/seance/icones';
import { relief, useLook } from '@/screens/seance/look';
import { VoiceOffer } from '@/screens/voix';
import { useTokens } from '@/theme';

// LE BILAN (étape 2, 28/12/2026) : « Bien joué ! », la carte déjà ouverte avec ses deux petits ronds (ma photo, la couleur),
// « Ce qu'il restait » fermé et sans rien de coché, puis Partager et Terminé. La séance est DÉJÀ enregistrée quand cet écran s'ouvre
// (screens/terminer/finir.ts) : pendant 10 secondes, « Séance enregistrée · Annuler » la fait reprendre où elle était.
// Même écran que le web (dev/src/finvue.js, finseance.js) ; il ne sait rien du type de séance : il montre une carte et des lignes.
const UNDO = 10000;
const Appareil = ({ color }: { color: string }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" accessible={false}><Path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /><Circle cx={12} cy={13.2} r={3.4} fill="none" stroke={color} strokeWidth={2} /></Svg>
);
const Moitie = ({ color }: { color: string }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" accessible={false}><Circle cx={12} cy={12} r={8.5} fill="none" stroke={color} strokeWidth={2} /><Path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill={color} /></Svg>
);
const Envoi = ({ color }: { color: string }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" accessible={false}><Path d="M12 15V3M7.5 7L12 2.6 16.5 7M6 11H5v10h14V11h-1" fill="none" stroke={color} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" /></Svg>
);
const Etoile = ({ color }: { color: string }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" accessible={false}><Path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z" fill={color} /></Svg>
);

export function FinSeanceEcran() {
  const L = useLook(), t = useTokens('muscu'), tt = useT(), ins = useSafeAreaInsets(), W = useWindowDimensions();
  const [cur, setCur] = useState(() => { FinSeance.open(); return FinSeance.get(); }), sid = cur?.d.id, [photo, setPhoto] = usePhoto(sid);
  const [o, setO] = useState<CardOpts>(() => ({ ...OPTS0, ...(cur?.d.opts || {}) }));
  const [coul, setCoul] = useState(false), [pho, setPho] = useState(false), [rest, setRest] = useState(false), [busy, setBusy] = useState(false);
  const [undo, setUndo] = useState(() => (cur?.undoUntil ?? 0) > Date.now()), [bar] = useState(() => new Animated.Value(1));
  const big = useRef<Svg>(null), vue = useRef('');
  // un double toucher sur « Terminer » : le 2e tombe sur cet écran qui arrive (« Annuler », « Partager »…). Il n'écoute donc rien pendant
  // son arrivée ; la séance, elle, est déjà enregistrée. Même règle que le web (dev/src/finseance.js).
  const [calme, setCalme] = useState(true);
  useEffect(() => { const to = setTimeout(() => setCalme(false), 800); return () => clearTimeout(to); }, []);
  // (la carte est ouverte tout de suite, dès l'arrivée : plus de pochette à toucher)
  // « Annuler » : 10 secondes, pas plus ; appli quittée : plus proposé
  const lock = () => { setUndo(false); FinSeance.patch({ undoUntil: 0 }); call('fsLock').catch(() => {}); };
  useEffect(() => {
    if (!undo) return; const left = Math.max(0, (FinSeance.get()?.undoUntil ?? 0) - Date.now());
    bar.setValue(left / UNDO); Animated.timing(bar, { toValue: 0, duration: left, easing: Easing.linear, useNativeDriver: false }).start();
    const to = setTimeout(() => setUndo(false), left), sub = AppState.addEventListener('change', s => { if (s === 'background') lock(); });
    return () => { clearTimeout(to); sub.remove(); };
  }, [undo]);

  const leave = () => { if (router.canGoBack()) router.back(); };
  const end = () => { // « Terminé » : l'accueil, puis la voix du coach si elle n'a jamais été proposée
    if (!navOnce()) return; call('fsClose').catch(() => {});
    leave(); showWebTab('home'); FinSeance.set(null); VoiceOffer.next();
  };
  const cancel = () => { // la séance reprend où elle était : séries, notes, chrono, records, calories, programme
    if (!navOnce()) return; setUndo(false);
    call<boolean>('fsUndo').then(ok => { if (!ok) return; FinSeance.set(null); leave(); openLive(); Ended.show(tt('La séance continue')); }).catch(() => {});
  };
  if (!cur) return <View style={[s.page, { backgroundColor: L.page, justifyContent: 'flex-end', padding: 16, paddingBottom: ins.bottom + 16 }]}><Pressable onPress={end} style={[s.btn, relief.bouton(L)]} accessibilityRole="button"><Text style={[s.btnT, { color: L.surBouton }]}>{tt('Terminé')}</Text></Pressable></View>;

  const F = crFin(cur.d), won = cur.d.won, card = won ? crGagne(cur.d, won, { hide: o.hide }) : null;
  const np = !!o.np || !photo, draw = (p: Photo | null = photo ?? null, ronds = false) => cdCard(card!, { m: o.m, sq: o.sq, ronds, bw: o.bw, who: o.show ? o.who.trim() : '', photo: np && p === photo ? null : p, ill: kettleIll() });
  const cw = Math.max(210, Math.min(W.width * 0.66, (W.height - ins.top - ins.bottom - 356) * 9 / 16, 330)), g = card ? draw() : null, vu = card ? draw(photo ?? null, true) : null; // g : l'image partagée ; vu : à l'écran, les textes s'arrêtent avant les deux ronds
  const set = (p: Partial<CardOpts>) => { Haptics.selectionAsync(); const v = { ...o, ...p }; setO(v); FinSeance.opts(v); call('cardOpts', p).catch(() => {}); }; // choix gardé pour la prochaine fois
  const share = async () => { // la feuille de partage du téléphone, directement
    if (busy || !g || !big.current) return; setBusy(true); if (undo) lock();
    const src = np ? '' : photo?.src; for (let n = 0; src && vue.current !== src && n < 15; n++) await new Promise(r => setTimeout(r, 100)); // photo tout juste choisie : on attend qu'elle soit affichée
    shareCard(big.current, g, 'couv').catch(() => Alert.alert(tt('Image impossible à créer'), tt('Réessaie dans un instant.'))).finally(() => setBusy(false));
  };
  const pick = (camera: boolean) => {
    prendrePhoto(sid!, camera, photo).then(p => { if (p === 'refus') Alert.alert(tt('Appareil photo non autorisé'), tt('Tu peux l’autoriser dans Réglages, ou choisir une photo déjà prise.')); else if (p) { setPhoto(p); set({ np: false, bw: false }); } })
      .catch(() => Alert.alert(tt('Photo impossible à lire'), tt('Essaie avec une autre photo.')));
  };
  const recs = () => { if (!navOnce()) return; DayRecords.set({ name: cur.d.name || '', recs: F.recs, back: true }); router.push('/records-jour' as never); };
  const tog = (key: string, ok = false) => { // une case de « Ce qu'il restait » : le moteur web refait la fin avec ce choix, puis on relit la séance
    Haptics.selectionAsync();
    fsTog(key, ok).then(async r => { if (!r) return;
      if (r.big) { Alert.alert(tt('C’est bon ?'), `${r.big.name}\n${tt(bigMsg(r.big.a, isLb() ? wTxt : undefined))}`, [{ text: tt('Annuler'), style: 'cancel' }, { text: tt('Oui, c’est bon'), onPress: () => tog(key, true) }]); return; }
      if (r.moved) { setUndo(false); Alert.alert(tt('Séance changée sur un autre appareil'), tt('On garde ces changements : rien n’est modifié ici.')); }
      const d = await loadFin(cur.d.id || '').catch(() => null); FinSeance.patch({ lines: r.lines, full: r.full, ...(d ? { d: { ...d, won: d.won ?? cur.d.won } } : {}) }); setCur(FinSeance.get()); }).catch(() => {});
  };
  const retry = () => { call<boolean>('fsRetry').then(ok => { if (!ok) { Alert.alert(tt('Toujours pas de place sur l’appareil.')); return; } FinSeance.patch({ full: false }); setCur(FinSeance.get()); Ended.show(tt('Séance enregistrée')); }).catch(() => {}); };
  const lines = cur.lines || [], seg = [['photo', 'Ma photo', !o.bw && !np], ['coul', 'Couleur', !o.bw && np], ['bw', 'Noir et blanc', !!o.bw]] as const;
  const choose = (k: 'photo' | 'coul' | 'bw') => { if (k === 'photo') { if (!photo) { setCoul(false); setPho(true); return; } set({ bw: false, np: false }); } else set(k === 'bw' ? { bw: true } : { bw: false, np: true }); };

  return (
    <View style={[s.page, { backgroundColor: L.page }]}>
      {/* la carte en grand, hors de l'écran : c'est elle qui devient l'image (1080 de large) */}
      {!!g && <View style={s.off} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><CarteSvg ref={big} g={g} width={exportWidth()} onPhoto={() => { vue.current = photo?.src ?? ''; }} /></View>}
      <ScrollView contentContainerStyle={[s.wrap, { paddingTop: ins.top + 14, paddingBottom: ins.bottom + 176 }]}>
        <Text style={[s.h, { color: L.texte }]} accessibilityRole="header">{tt(F.empty ? (cur.full ? 'Séance finie' : 'Séance enregistrée') : 'Bien joué !')}</Text>
        {F.empty && <View style={[s.more, relief.bulle(L)]}><Text style={[s.moreV, { color: L.doux }]}>{tt('Aucune série notée cette fois.')}</Text></View>}
        {!!vu && !!card && (
          <View style={[s.card, { width: cw, marginBottom: coul ? 34 : 12, boxShadow: [{ offsetX: 0, offsetY: 18, blurRadius: 44, color: L.bulleOmbre }, { offsetX: 0, offsetY: 0, blurRadius: 60, color: L.boutonLueur }] }]}>
            <View style={s.clip} accessible accessibilityRole="image" accessibilityLabel={[card.top, `${card.big} ${card.unit}`.trim(), card.name, card.l1, card.l2].filter(Boolean).join(', ')}><CarteSvg g={vu} width={cw} /></View>
            {!coul && (
              <View style={s.ronds}>
                <Pressable onPress={() => setPho(true)} style={[s.rond, { backgroundColor: L.rondCarte }]} accessibilityRole="button" accessibilityLabel={tt(photo ? 'Ma photo : la cadrer, la changer ou la retirer' : 'Ajouter ma photo')}><Appareil color={L.surRondCarte} /></Pressable>
                <Pressable onPress={() => setCoul(true)} style={[s.rond, { backgroundColor: L.rondCarte }]} accessibilityRole="button" accessibilityLabel={tt('Couleur de la carte')}><Moitie color={L.surRondCarte} /></Pressable>
              </View>
            )}
            {coul && (
              <View style={[s.seg, { backgroundColor: L.rondCarte }]} accessibilityRole="radiogroup" accessibilityLabel={tt('Couleur de la carte')}>
                {seg.map(([k, lab, on]) => (
                  <Pressable key={k} onPress={() => choose(k)} style={[s.segB, on && { backgroundColor: L.surRondCarte }]} accessibilityRole="radio" accessibilityState={{ checked: on }}><Text style={[s.segT, { color: on ? L.rondCarte : L.surRondCarte }]} numberOfLines={1}>{tt(lab)}</Text></Pressable>
                ))}
              </View>
            )}
          </View>
        )}
        {!!F.more && !F.empty && (
          <Pressable onPress={recs} style={[s.more, relief.bulle(L)]} accessibilityRole="button" accessibilityLabel={`${tt(F.more)}. ${tt('Voir ›')}`}>
            <Etoile color={L.record} /><Text style={[s.moreT, { color: L.texte }]}>{tt(F.more)}</Text><Text style={[s.moreV, { color: L.doux }]}>{tt('Voir ›')}</Text>
          </Pressable>
        )}
        {!!lines.length && !F.empty && (
          <View style={[s.rest, relief.bulle(L)]}>
            <Pressable onPress={() => setRest(!rest)} style={s.restH} accessibilityRole="button" accessibilityState={{ expanded: rest }}><Text style={[s.restT, { color: L.texte }]}>{tt("Ce qu'il restait")}</Text><Chevron color={L.texte} size={18} up={rest} /></Pressable>
            {rest && lines.map(l => (
              <Pressable key={l.key} onPress={() => tog(l.key)} style={[s.line, { borderTopColor: L.bulleTrait }]} accessibilityRole="checkbox" accessibilityState={{ checked: l.on }}>
                {!!l.id && <View style={s.th}><ExThumb uri={l.img} exId={l.id} t={t} size={46} /></View>}
                <View style={s.grow}><Text style={[s.lineT, { color: L.texte }]}>{tt(l.t)}</Text><Text style={[s.lineS, { color: L.doux }]}>{tt(l.s)}</Text></View>
                <View style={[s.box, { borderColor: l.on ? L.fait : L.doux }, l.on && { backgroundColor: L.fait }]}>{l.on && <Coche color={L.surFait} size={18} />}</View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
      {!!cur.full && (
        <View style={[s.undo, relief.repos(L), { bottom: ins.bottom + 92 }]} accessibilityRole="alert">
          <Text style={[s.undoT, { color: L.reposTexte }]}>{tt('Pas encore enregistrée')}{'\n'}<Text style={{ fontSize: 14, fontWeight: '600' }}>{tt('Le stockage de l’appareil est plein. Fais de la place, puis réessaie.')}</Text></Text>
          <Pressable onPress={retry} style={[s.undoB, { backgroundColor: L.rondFond, borderColor: L.bulleTrait }]} accessibilityRole="button"><Text style={[s.undoBT, { color: L.accent }]}>{tt('Réessayer')}</Text></Pressable>
        </View>
      )}
      {undo && !cur.full && (
        <View style={[s.undo, relief.repos(L), { bottom: ins.bottom + 92 }]} accessibilityRole="alert">
          <View style={[s.ok, { backgroundColor: L.fait }]}><Coche color={L.surFait} size={16} /></View>
          <Text style={[s.undoT, { color: L.reposTexte }]}>{tt('Séance enregistrée')}</Text>
          <Pressable onPress={cancel} style={[s.undoB, { backgroundColor: L.rondFond, borderColor: L.bulleTrait }]} accessibilityRole="button"><Text style={[s.undoBT, { color: L.accent }]}>{tt('Annuler')}</Text></Pressable>
          <Animated.View style={[s.undoBar, { backgroundColor: L.accent, width: bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>
      )}
      <View style={[s.foot, { paddingBottom: ins.bottom + 12, backgroundColor: L.page }]}>
        {!!g && !F.empty && <Pressable onPress={share} disabled={busy} style={[s.btn, relief.bulle(L), { opacity: busy ? 0.6 : 1 }]} accessibilityRole="button"><Envoi color={L.texte} /><Text style={[s.btnT, { color: L.texte }]}>{tt('Partager')}</Text></Pressable>}
        <Pressable onPress={end} style={[s.btn, relief.bouton(L)]} accessibilityRole="button"><Text style={[s.btnT, { color: L.surBouton }]}>{tt('Terminé')}</Text></Pressable>
      </View>
      <Modal visible={pho} transparent animationType="slide" onRequestClose={() => setPho(false)}>
        <Pressable style={[s.voile, { backgroundColor: L.voile }]} onPress={() => setPho(false)} accessibilityLabel={tt('Fermer')} />
        <View style={[s.sheet, relief.feuille(L), { paddingBottom: ins.bottom + 16 }]}>
          <Text style={[s.sheetT, { color: L.texte }]} accessibilityRole="header">{tt('Ma photo')}</Text>
          {!!photo && !!card && <ReglerPhoto photo={photo} draw={p => cdCard(card, { m: o.m, sq: o.sq, bw: o.bw, photo: p })} width={Math.min(230, W.height * 0.42 * 9 / 16)} onEnd={p => { setPhoto(p); cadrer(sid!, p).catch(() => {}); }} />}
          <Text style={[s.hint, { color: L.doux }]}>{tt(photo ? 'Glisse pour déplacer, écarte deux doigts pour zoomer.' : 'Ta photo reste sur ton téléphone.')}</Text>
          <View style={s.two}>
            <Pressable onPress={() => { setPho(false); setTimeout(() => pick(false), 350); }} style={[s.alt, relief.rond(L)]} accessibilityRole="button"><Text style={[s.altT, { color: L.texte }]}>{tt(photo ? 'Changer' : 'Choisir une photo')}</Text></Pressable>
            {photo ? <Pressable onPress={() => { const p = photo; setPho(false); setPhoto(null); retirerPhoto(sid!, p).catch(() => {}); }} style={[s.alt, relief.rond(L)]} accessibilityRole="button"><Text style={[s.altT, { color: L.texte }]}>{tt('Retirer')}</Text></Pressable>
              : <Pressable onPress={() => { setPho(false); setTimeout(() => pick(true), 350); }} style={[s.alt, relief.rond(L)]} accessibilityRole="button"><Text style={[s.altT, { color: L.texte }]}>{tt('Prendre une photo')}</Text></Pressable>}
          </View>
          {!!photo && <Pressable onPress={() => { setPho(false); if (o.np || o.bw) set({ np: false, bw: false }); }} style={[s.btn, s.wide, relief.bouton(L)]} accessibilityRole="button"><Text style={[s.btnT, { color: L.surBouton }]}>OK</Text></Pressable>}
        </View>
      </Modal>
      {calme && <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} accessible={false} importantForAccessibility="no" />}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 }, off: { position: 'absolute', left: -4000, top: 0 },
  wrap: { paddingHorizontal: 16, gap: 14 },
  h: { fontSize: 30, fontWeight: '800', textAlign: 'center' },
  card: { alignSelf: 'center', borderRadius: 22 }, clip: { borderRadius: 22, overflow: 'hidden' },
  ronds: { position: 'absolute', right: 10, bottom: 14, gap: 8 }, rond: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  seg: { position: 'absolute', alignSelf: 'center', bottom: -24, flexDirection: 'row', gap: 2, padding: 4, borderRadius: 999 },
  segB: { minHeight: 44, paddingHorizontal: 13, borderRadius: 999, justifyContent: 'center' }, segT: { fontSize: 15, fontWeight: '800' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20, minHeight: 54, paddingHorizontal: 16, paddingVertical: 12 },
  moreT: { flex: 1, fontSize: 17, fontWeight: '700' }, moreV: { fontSize: 15, fontWeight: '600' },
  rest: { borderRadius: 22, overflow: 'hidden' }, restH: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingHorizontal: 18 }, restT: { flex: 1, fontSize: 18, fontWeight: '800' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, paddingVertical: 8, paddingHorizontal: 16, borderTopWidth: 1 },
  th: { width: 46, height: 46, borderRadius: 12, overflow: 'hidden' }, grow: { flex: 1 }, lineT: { fontSize: 16, fontWeight: '800' }, lineS: { fontSize: 14.5 },
  box: { width: 30, height: 30, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  undo: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingLeft: 16, paddingRight: 12, paddingVertical: 9, borderRadius: 22, overflow: 'hidden' },
  ok: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, undoT: { flex: 1, fontSize: 17, fontWeight: '800' },
  undoB: { minHeight: 46, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1, justifyContent: 'center' }, undoBT: { fontSize: 17, fontWeight: '800' },
  undoBar: { position: 'absolute', left: 0, bottom: 0, height: 4 },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 10 },
  btn: { flex: 1, minHeight: 56, borderRadius: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }, btnT: { fontSize: 17, fontWeight: '800' }, wide: { flex: 0, alignSelf: 'stretch' },
  voile: { flex: 1 }, sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 16, paddingTop: 20, gap: 12, alignItems: 'center' },
  sheetT: { fontSize: 22, fontWeight: '800' }, hint: { fontSize: 15, textAlign: 'center' },
  two: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' }, alt: { flex: 1, minHeight: 50, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }, altT: { fontSize: 16, fontWeight: '800' },
});
