import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, AppState, Easing, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { CarteSvg, exportWidth, shareCard } from '@/components/carte-image';
import { ExThumb } from '@/components/ex-thumb';
import { kettleIll } from '@/components/kettle';
import { call, openLive, showWebTab } from '@/data/bridge';
import { crGagne } from '@/data/carte-couverture';
import { cdCard } from '@/data/carte-modeles';
import { crFin, crPl, crTotals } from '@/data/cartes';
import { Ended } from '@/data/ended';
import { Haptics } from '@/data/feel';
import { type CardOpts, FinSeance, fsTog, loadFin, OPTS0 } from '@/data/fin-seance';
import { useT } from '@/data/i18n';
import { bigMsg } from '@/data/seance-rows';
import { isLb, wTxt } from '@/data/unites';
import { navOnce } from '@/data/once';
import { DayRecords } from '@/data/record-fx';
import { Rest } from '@/data/rest';
import { ajouterSouv, lireSouv, MAX, MOT, motSouv, remettreSouv, retirerSouv, type Souvenirs } from '@/data/souvenirs';
import { Chevron } from '@/screens/seance/chevron';
import { Coche } from '@/screens/seance/icones';
import { relief, useLook } from '@/screens/seance/look';
import { VoiceOffer } from '@/screens/voix';
import { useTokens } from '@/theme';

// LE BILAN (28/12, refait le 31/12/2026, rangement lot C), en deux temps : 1) « Ta séance » : trois photos au plus, un petit mot, ses records,
// « Ce qu'il restait » fermé et sans rien de coché ; rien d'obligatoire, « Continuer » suffit. 2) « Bien joué ! » : la carte seule, avec le
// personnage, Partager et Terminé. « Qui peut voir » viendra quand Amis sera ouvert (lot D). La séance est DÉJÀ enregistrée quand cet écran s'ouvre
// (screens/terminer/finir.ts) : pendant 10 secondes, « Séance enregistrée · Annuler » la fait reprendre où elle était.
// Même écran que le web (dev/src/finvue.js, finseance.js) ; il ne sait rien du type de séance : il montre une carte et des lignes.
const UNDO = 10000;
const Appareil = ({ color }: { color: string }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" accessible={false}><Path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /><Circle cx={12} cy={13.2} r={3.4} fill="none" stroke={color} strokeWidth={2} /></Svg>
);
const Envoi = ({ color }: { color: string }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" accessible={false}><Path d="M12 15V3M7.5 7L12 2.6 16.5 7M6 11H5v10h14V11h-1" fill="none" stroke={color} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" /></Svg>
);

export function FinSeanceEcran() {
  const L = useLook(), t = useTokens('muscu'), tt = useT(), ins = useSafeAreaInsets(), W = useWindowDimensions();
  const [cur, setCur] = useState(() => { FinSeance.open(); return FinSeance.get(); }), sid = cur?.d.id, [so, setSo] = useState<Souvenirs | null>(null), [mot, setMot] = useState(''), [att, setAtt] = useState(false), [ote, setOte] = useState(false), [carte, setCarte] = useState(false);
  const [o] = useState<CardOpts>(() => ({ ...OPTS0, ...(cur?.d.opts || {}) }));
  const [rest, setRest] = useState(false), [busy, setBusy] = useState(false);
  const [undo, setUndo] = useState(() => (cur?.undoUntil ?? 0) > Date.now()), [bar] = useState(() => new Animated.Value(1));
  const big = useRef<Svg>(null), motT = useRef<ReturnType<typeof setTimeout> | null>(null), motV = useRef(''), oteT = useRef<ReturnType<typeof setTimeout> | null>(null);
  // un double toucher sur « Terminer » : le 2e tombe sur cet écran qui arrive (« Annuler », « Partager »…). Il n'écoute donc rien pendant
  // son arrivée ; la séance, elle, est déjà enregistrée. Même règle que le web (dev/src/finseance.js).
  const [calme, setCalme] = useState(true);
  useEffect(() => { if (!calme) return; const to = setTimeout(() => setCalme(false), 800); return () => clearTimeout(to); }, [calme]);
  // photos et mot : déjà là si la séance a été reprise puis finie une deuxième fois
  useEffect(() => { let on = true; if (sid) lireSouv(sid).then(r => { if (on && r) { setSo(r); if (!motV.current) { motV.current = r.note; setMot(r.note); } } }).catch(() => {}); return () => { on = false; }; }, [sid]);
  const garder = () => { if (!motT.current || !sid) return; clearTimeout(motT.current); motT.current = null; motSouv(sid, motV.current).then(ok => { if (!ok) Alert.alert(tt('Ton mot n’a pas pu être gardé : plus de place sur l’appareil.')); }).catch(() => {}); };
  const garde = useRef(garder); useEffect(() => { garde.current = garder; });
  useEffect(() => { const sub = AppState.addEventListener('change', s => { if (s !== 'active') garde.current(); }); return () => { sub.remove(); garde.current(); }; }, []); // écrit tout de suite si l'appli passe derrière
  const ecrire = (v: string) => { setMot(v); motV.current = v; if (motT.current) clearTimeout(motT.current); motT.current = setTimeout(() => garde.current(), 400); };
  const plus = () => { if (sid && !att) ajouterSouv(sid, MAX - (so?.ph.length || 0), setAtt).then(r => { if (r) setSo(r); }).catch(() => {}); };
  const oter = (k: string) => { if (!sid) return; retirerSouv(sid, k).then(r => { if (!r) return; setSo(r); setOte(true); if (oteT.current) clearTimeout(oteT.current); oteT.current = setTimeout(() => setOte(false), 7000); }).catch(() => {}); };
  const remettre = () => { setOte(false); if (sid) remettreSouv(sid).then(r => { if (r) setSo(r); }).catch(() => {}); };
  const suite = () => { Keyboard.dismiss(); garder(); setOte(false); setCalme(true); setCarte(true); }; // « Terminé » arrive au même endroit : un double toucher ne doit pas quitter ; « Annuler » reste jusqu'au bout de ses 10 secondes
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
    if (!navOnce()) return; Keyboard.dismiss(); garder(); setUndo(false); const repos = cur?.repos;
    call<boolean>('fsUndo').then(ok => { if (!ok) return; FinSeance.set(null); leave(); openLive(); if (repos) Rest.reprend(repos); Ended.show(tt('La séance continue')); }).catch(() => {});
  };
  if (!cur) return <View style={[s.page, { backgroundColor: L.page, justifyContent: 'flex-end', padding: 16, paddingBottom: ins.bottom + 16 }]}><Pressable onPress={end} style={[s.btn, relief.bouton(L)]} accessibilityRole="button"><Text style={[s.btnT, { color: L.surBouton }]}>{tt('Terminé')}</Text></Pressable></View>;

  const F = crFin(cur.d), won = cur.d.won, card = won ? crGagne(cur.d, won, { hide: o.hide }) : null;
  const cw = Math.max(Math.min(210, Math.max(176, (W.height - ins.top - ins.bottom - 244) * 9 / 16)), Math.min(W.width * 0.66, (W.height - ins.top - ins.bottom - 356) * 9 / 16, 330)), g = card ? cdCard(card, { m: o.m, sq: o.sq, bw: o.bw, who: o.show ? o.who.trim() : '', photo: null, ill: kettleIll() }) : null, ta = !F.empty && !carte, T = crTotals(cur.d.ex), min = cur.d.durMs ? Math.round(cur.d.durMs / 60000) : 0;
  const share = async () => { // la feuille de partage du téléphone, directement
    if (busy || !g || !big.current) return; if (undo) lock(); setBusy(true);
    shareCard(big.current, g, 'couv').catch(() => Alert.alert(tt('Image impossible à créer'), tt('Réessaie dans un instant.'))).finally(() => setBusy(false));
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
  const lines = cur.lines || [], ph = so?.ph || [], libre = !!so && ph.length < MAX, hp = Math.max(150, Math.min(250, W.height * 0.3));

  return (
    <View style={[s.page, { backgroundColor: L.page }]}>
      {/* la carte en grand, hors de l'écran : c'est elle qui devient l'image (1080 de large) */}
      {!!g && <View style={s.off} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><CarteSvg ref={big} g={g} width={exportWidth()} /></View>}
      <ScrollView key={carte ? 'carte' : 'seance'} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={[s.wrap, { paddingTop: ins.top + 14, paddingBottom: ins.bottom + 176 }]}>
        <Text style={[s.h, { color: L.texte }]} accessibilityRole="header">{tt(F.empty ? (cur.full ? 'Séance finie' : 'Séance enregistrée') : ta ? 'Ta séance' : 'Bien joué !')}</Text>
        {ta && <Text style={[s.sous, { color: L.texte, opacity: 0.78 }]}>{[tt(cur.d.vu || cur.d.name || 'Séance'), min ? (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`) : '', tt(crPl(T.sets, 'série'))].filter(Boolean).join(', ')}</Text>}
        {F.empty && <View style={[s.more, relief.bulle(L)]}><Text style={[s.moreV, { color: L.doux }]}>{tt('Aucune série notée cette fois.')}</Text></View>}
        {ta && !!so && !ph.length && (
          <Pressable onPress={plus} disabled={att} style={[s.case, { height: hp, borderColor: L.accent, backgroundColor: L.rondFond, opacity: att ? 0.5 : 1 }]} accessibilityRole="button"><Appareil color={L.accent} /><Text style={[s.caseT, { color: L.accent }]}>{tt('Ajouter des photos')}</Text></Pressable>
        )}
        {ta && !!ph.length && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bande} contentContainerStyle={s.bandeC}>
            {ph.map((p, i) => (
              <View key={p.k} style={[s.photo, { height: hp, width: Math.min(340, (W.width - 32) * 0.68), backgroundColor: L.bulleTrait }]}>
                <Image source={{ uri: p.src }} style={StyleSheet.absoluteFill} resizeMode="cover" accessible accessibilityLabel={tt(`Photo ${i + 1} sur ${ph.length}`)} />
                <Pressable onPress={() => oter(p.k)} style={s.oter} accessibilityRole="button" accessibilityLabel={tt(`Retirer la photo ${i + 1}`)}><View style={[s.oterR, { backgroundColor: L.photoRond }]}><Text style={[s.oterT, { color: L.surPhotoRond }]}>✕</Text></View></Pressable>
              </View>
            ))}
            {libre && <Pressable onPress={plus} disabled={att} style={[s.case, { height: hp, width: Math.min(240, (W.width - 32) * 0.44), borderColor: L.accent, backgroundColor: L.rondFond, opacity: att ? 0.5 : 1 }]} accessibilityRole="button"><Appareil color={L.accent} /><Text style={[s.caseT, { color: L.accent }]}>{tt('Ajouter')}</Text></Pressable>}
          </ScrollView>
        )}
        {ta && !!so && (
          <TextInput value={mot} onChangeText={ecrire} onBlur={garder} maxLength={MOT} multiline scrollEnabled={false} submitBehavior="blurAndSubmit" returnKeyType="done" placeholder={tt('Un petit mot')} placeholderTextColor={L.doux} accessibilityLabel={tt('Un petit mot')} style={[s.mot, relief.bulle(L), { color: L.texte }]} />
        )}
        {ta && !!so && <Text style={[s.ici, { color: L.texte, opacity: 0.78 }]}>{tt('Photos et mot restent sur cet appareil, pas dans la sauvegarde.')}</Text>}
        {!ta && !!g && !!card && (
          <View style={[s.card, { width: cw, boxShadow: [{ offsetX: 0, offsetY: 18, blurRadius: 44, color: L.bulleOmbre }, { offsetX: 0, offsetY: 0, blurRadius: 60, color: L.boutonLueur }] }]}>
            <View style={s.clip} accessible accessibilityRole="image" accessibilityLabel={[card.top, `${card.big} ${card.unit}`.trim(), card.name, card.l1, card.l2].filter(Boolean).join(', ')}><CarteSvg g={g} width={cw} /></View>
          </View>
        )}
        {ta && (!!lines.length || !!F.recs.length) && (
          <View style={[s.rest, relief.bulle(L)]}>
            {!!F.recs.length && <Pressable onPress={recs} style={s.restH} accessibilityRole="button" accessibilityLabel={`${tt('Tes records')}, ${F.recs.length}`}><Text style={[s.restT, { color: L.texte }]}>{tt('Tes records')}</Text><Text style={[s.nb, { color: L.doux }]}>{F.recs.length} ›</Text></Pressable>}
            {!!lines.length && <Pressable onPress={() => setRest(!rest)} style={[s.restH, !!F.recs.length && { borderTopWidth: 1, borderTopColor: L.bulleTrait }]} accessibilityRole="button" accessibilityState={{ expanded: rest }}><Text style={[s.restT, { color: L.texte }]}>{tt("Ce qu'il restait")}</Text><Text style={[s.nb, { color: L.doux }]}>{lines.length}</Text><Chevron color={L.texte} size={18} up={rest} /></Pressable>}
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
        <View style={[s.undo, relief.repos(L), relief.bulle(L), { backgroundColor: L.panneauPlein }, W.width < 375 && s.undoP, { bottom: ins.bottom + 92 }]} accessibilityRole="alert">
          <Text style={[s.undoT, { color: L.texte }]}>{tt('Pas encore enregistrée')}{'\n'}<Text style={{ fontSize: 14, fontWeight: '600' }}>{tt('Le stockage de l’appareil est plein. Fais de la place, puis réessaie.')}</Text></Text>
          <Pressable onPress={retry} style={[s.undoB, W.width < 375 && s.undoBP, { backgroundColor: L.rondFond, borderColor: L.bulleTrait }]} accessibilityRole="button"><Text style={[s.undoBT, { color: L.accent }]}>{tt('Réessayer')}</Text></Pressable>
        </View>
      )}
      {/* au-dessus de « Séance enregistrée, Annuler », jamais à sa place */}
      {ote && (
        <View style={[s.undo, relief.repos(L), relief.bulle(L), { backgroundColor: L.panneauPlein }, W.width < 375 && s.undoP, { bottom: ins.bottom + 92 + (cur.full ? 124 : undo ? 76 : 0) }]} accessibilityRole="alert">
          <Text style={[s.undoT, { color: L.texte }]}>{tt('Photo retirée')}</Text>
          <Pressable onPress={remettre} style={[s.undoB, W.width < 375 && s.undoBP, { backgroundColor: L.rondFond, borderColor: L.bulleTrait }]} accessibilityRole="button"><Text style={[s.undoBT, { color: L.accent }]}>{tt('Annuler')}</Text></Pressable>
        </View>
      )}
      {undo && !cur.full && (
        <View style={[s.undo, relief.repos(L), relief.bulle(L), { backgroundColor: L.panneauPlein }, W.width < 375 && s.undoP, { bottom: ins.bottom + 92 }]} accessibilityRole="alert">
          <View style={[s.ok, { backgroundColor: L.fait }]}><Coche color={L.surFait} size={16} /></View>
          <Text style={[s.undoT, { color: L.texte }]}>{tt('Séance enregistrée')}</Text>
          <Pressable onPress={cancel} style={[s.undoB, W.width < 375 && s.undoBP, { backgroundColor: L.rondFond, borderColor: L.bulleTrait }]} accessibilityRole="button"><Text style={[s.undoBT, { color: L.accent }]}>{tt('Annuler')}</Text></Pressable>
          <Animated.View style={[s.undoBar, { backgroundColor: L.accent, width: bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>
      )}
      <View style={[s.foot, { paddingBottom: ins.bottom + 12, backgroundColor: L.page }]}>
        {ta && <Pressable onPress={suite} style={[s.btn, relief.bouton(L)]} accessibilityRole="button"><Text style={[s.btnT, { color: L.surBouton }]}>{tt('Continuer')}</Text></Pressable>}
        {!ta && !!g && !F.empty && <Pressable onPress={share} disabled={busy} style={[s.btn, relief.bulle(L), { opacity: busy ? 0.6 : 1 }]} accessibilityRole="button"><Envoi color={L.texte} /><Text style={[s.btnT, { color: L.texte }]}>{tt('Partager')}</Text></Pressable>}
        {!ta && <Pressable onPress={end} style={[s.btn, relief.bouton(L)]} accessibilityRole="button"><Text style={[s.btnT, { color: L.surBouton }]}>{tt('Terminé')}</Text></Pressable>}
      </View>
      {calme && <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} accessible={false} importantForAccessibility="no" />}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 }, off: { position: 'absolute', left: -4000, top: 0 },
  wrap: { paddingHorizontal: 16, gap: 14 },
  h: { fontSize: 30, fontWeight: '800', textAlign: 'center' },
  card: { alignSelf: 'center', borderRadius: 22 }, clip: { borderRadius: 22, overflow: 'hidden' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20, minHeight: 54, paddingHorizontal: 16, paddingVertical: 12 },
  moreV: { fontSize: 15, fontWeight: '600' },
  rest: { borderRadius: 22, overflow: 'hidden' }, restH: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingHorizontal: 18 }, restT: { flex: 1, fontSize: 18, fontWeight: '800' }, nb: { fontSize: 16, fontWeight: '700', marginRight: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, paddingVertical: 8, paddingHorizontal: 16, borderTopWidth: 1 },
  th: { width: 46, height: 46, borderRadius: 12, overflow: 'hidden' }, grow: { flex: 1 }, lineT: { fontSize: 16, fontWeight: '800' }, lineS: { fontSize: 14.5 },
  box: { width: 30, height: 30, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  undo: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingLeft: 16, paddingRight: 12, paddingVertical: 9, borderRadius: 22, overflow: 'hidden' },
  ok: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, undoT: { flex: 1, fontSize: 17, fontWeight: '800' },
  undoB: { minHeight: 46, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1, justifyContent: 'center' }, undoBT: { fontSize: 17, fontWeight: '800' },
  undoP: { gap: 8, paddingLeft: 12, paddingRight: 9 }, undoBP: { paddingHorizontal: 11 }, // petits écrans : « Abbrechen » tient
  undoBar: { position: 'absolute', left: 0, bottom: 0, height: 4 },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 10 },
  sous: { fontSize: 17, fontWeight: '600', textAlign: 'center', marginTop: -10 },
  case: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 26, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 12 }, caseT: { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  bande: { flexGrow: 0, marginHorizontal: -16 }, bandeC: { gap: 10, paddingHorizontal: 16 }, photo: { borderRadius: 26, overflow: 'hidden' },
  oter: { position: 'absolute', top: 0, right: 0, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }, oterR: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, oterT: { fontSize: 15, fontWeight: '800' },
  mot: { borderRadius: 22, minHeight: 58, paddingHorizontal: 18, paddingTop: 17, paddingBottom: 17, fontSize: 17 },
  ici: { fontSize: 14, lineHeight: 19, paddingHorizontal: 6, marginTop: -6 },
  btn: { flex: 1, minHeight: 56, borderRadius: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }, btnT: { fontSize: 17, fontWeight: '800' }, wide: { flex: 0, alignSelf: 'stretch' },
});
