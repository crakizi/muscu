import { Host, Picker, Text as SText } from '@expo/ui/swift-ui';
import { pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { useVideoPlayer, VideoView } from 'expo-video';

import { BodyViewer } from '@/components/body-viewer';
import { call, type ExAt, type ExSheet, useSeance, useWebVersion, type Variant } from '@/data/bridge';
import { type ExMedia, setExMedia, useExMedia } from '@/data/exmedia';
import { HistoriqueView } from '@/screens/exercice/historique';
import { RefusView } from '@/screens/exercice/refus';
import { RangeRow } from '@/screens/exercice/reps';
import { ReposRow } from '@/screens/exercice/repos';
import { font, radius, space, type Tokens, useTokens } from '@/theme';

const EQ_ORDER: Variant['eq'][] = ['libre', 'machine', 'poulie'];

// Fiche exercice (feuille du bas), dans l'ordre décidé avec Vuthy le 28/11 :
// 1. mannequin animé, muscles qui travaillent qui clignotent · 2. « Ciblé : … · Aussi : … »
// 3. variantes (poids libre / machine / poulie) + « Prendre » + case « Garder pour mes prochaines séances » · 4. « Bien le faire » replié.
// « at » = n° de l'exercice dans la séance en cours, ou son identifiant hors séance (ouverte depuis l'aperçu, 29/11) :
// hors séance, les variantes sont seulement affichées (choix de Vuthy) et « Pas envie » est caché (action de séance).
export function ExerciceSheet({ at }: { at: ExAt }) {
  const i = typeof at === 'number' ? at : -1, live = typeof at === 'number';
  const t = useTokens('muscu'); const dark = useColorScheme() === 'dark';
  const v = useWebVersion();
  const [x, setX] = useState<ExSheet | null | 'absent'>(null); // 'absent' : exercice introuvable (le dire plutôt que tourner sans fin)
  const [how, setHow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refus, setRefus] = useState(false); // « 🚫 Pas envie » : la liste des remplaçants remplace la fiche
  const [tab, setTab] = useState<Tab>('ex'); // 2 onglets en haut (option B, 29/11) : Exercice / Historique
  const [histSeen, setHistSeen] = useState(false);
  const onTab = (x: Tab) => { setTab(x); if (x === 'hist') setHistSeen(true); };
  // « Lier en superset » (bloc 2, livraison C) : choisir un exercice déjà dans la séance, sans recherche ; « Délier » pour annuler
  const { vm } = useSeance(); const lx = live ? vm?.live?.ex ?? [] : [], me = lx[i];
  const superset = () => {
    if (me?.ss) { call('ssUnlink', i).then(() => router.back()).catch(() => {}); return; }
    const L = lx.map((e, j) => ({ e, j })).filter(({ e, j }) => j !== i && !e.hidden && !e.dropped && !e.swapped);
    if (!L.length) { Alert.alert('Superset', 'Aucun autre exercice dans la séance.'); return; }
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Lier en superset avec…', message: 'On enchaîne les deux ; le repos se lance après le dernier.', options: [...L.map(({ e }) => e.name + (e.ss ? `  (superset ${e.ss})` : '')), 'Annuler'], cancelButtonIndex: L.length },
      k => { if (k < L.length) call('ssLink', i, L[k].j).then(() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); router.back(); }).catch(() => {}); });
  };
  useEffect(() => { let on = true; call<ExSheet | null>('exSheet', at).then(d => { if (on) setX(d || 'absent'); }).catch(() => { if (on) setX('absent'); }); return () => { on = false; }; }, [at, v]);

  if (refus) return <RefusView i={i} t={t} dark={dark} onBack={() => setRefus(false)} />;
  if (!x) return <View style={[s.center, { backgroundColor: t.card }]}><ActivityIndicator /></View>;
  if (x === 'absent') return (
    <View style={[s.center, { backgroundColor: t.card, padding: space[5], gap: space[3] }]}>
      <Text style={[s.muscles, { color: t.muted, textAlign: 'center' }]}>Cette fiche n’est plus disponible (la séance a peut-être changé).</Text>
      <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button"><Text style={[s.close, { color: t.accent }]}>Fermer</Text></Pressable>
    </View>
  );

  const take = (va: Variant) => {
    const go = async () => {
      setBusy(true);
      try { await call('takeVar', i, va.key, false); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); router.back(); }
      catch (e) { setBusy(false); Alert.alert('Variante non prise', e instanceof Error ? e.message : String(e)); }
    };
    if (!x.sets) { go(); return; } // aucune série faite : la variante remplace simplement l'exercice
    Alert.alert(x.sets > 1 ? `Tes ${x.sets} séries de ${x.name} restent notées.` : `Ta série de ${x.name} reste notée.`, `On continue avec ${va.name} ?`,
      [{ text: 'Annuler', style: 'cancel' }, { text: 'Continuer', onPress: go }]);
  };

  return (
    <ScrollView style={{ backgroundColor: t.card }} contentContainerStyle={s.wrap}>
      <View style={s.top}>
        <Text style={[s.title, { color: t.text }]} accessibilityRole="header">{x.name}</Text>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button"><Text style={[s.close, { color: t.accent }]}>Fermer</Text></Pressable>
      </View>

      <Tabs tab={tab} onChange={onTab} t={t} />

      {/* l'onglet Historique reste chargé une fois ouvert (caché) : période et mesure choisies gardées (relecture de la livraison C) */}
      {histSeen && <View style={tab !== 'hist' && { display: 'none' }}><HistoriqueView at={at} t={t} dark={dark} /></View>}
      {/* l'onglet Exercice reste chargé (caché) : le mannequin 3D ne se recharge pas à chaque changement d'onglet */}
      <View style={[{ gap: space[3] }, tab === 'hist' && { display: 'none' }]}>
      <BodyViewer p={{ prim: x.prim, sec: x.sec, focus: x.focus, pat: x.pat, view: x.view }} t={t} dark={dark} />

      <Text style={[s.muscles, { color: t.text }]}>
        <Text style={{ color: t.muted }}>Ciblé : </Text>{x.cible.join(', ') || '—'}
        {!!x.aussi.length && <Text><Text style={{ color: t.muted }}>  ·  Aussi : </Text>{x.aussi.join(', ')}</Text>}
      </Text>
      {!!x.likeName && <Text style={[s.vDesc, { color: t.muted }]}>Ressemble à {x.likeName} (mannequin, muscles et variantes repris)</Text>}
      {!!x.note && <Text style={[s.cue, { color: t.text }]}>📝 {x.note}</Text>}

      {!!x.variants.length && (
        <View style={[s.block, { backgroundColor: t.page }]}>
          <Text style={[s.h, { color: t.text }]}>Variantes</Text>
          {EQ_ORDER.filter(k => x.variants.some(va => va.eq === k)).map(k => (
            <View key={k}>
              <Text style={[s.eq, { color: t.accent }]}>{x.eq[k] || k}</Text>
              {x.variants.filter(va => va.eq === k).map(va => (
                <View key={va.key} style={[s.row, { borderColor: t.line }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.vName, { color: t.text }]}>{va.name}</Text>
                    <Text style={[s.vDesc, { color: t.muted }]}>{va.desc}</Text>
                  </View>
                  {va.current
                    ? <Text style={[s.cur, { color: t.muted }]}>Actuelle</Text>
                    : live && <Pressable onPress={() => take(va)} disabled={busy} style={[s.take, { backgroundColor: dark ? t.sunken : t.soft, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button" accessibilityLabel={`Prendre la variante ${va.name}`}>
                        <Text style={[s.takeTxt, { color: dark ? t.accent : t.roles.hero }]}>Prendre</Text>
                      </Pressable>}
                </View>
              ))}
            </View>
          ))}
          {/* la case « Garder pour mes prochaines séances » est remplacée par la question de fin de séance (livraison 5) */}
          {live ? <Text style={[s.keepHint, { color: t.muted, marginLeft: 0, marginTop: space[3] }]}>À la fin de la séance, on te demandera si tu la gardes pour les prochaines fois.</Text>
          : <Text style={[s.keepHint, { color: t.muted, marginLeft: 0, marginTop: space[3] }]}>Pour changer de variante, fais-le pendant la séance.</Text>}
        </View>
      )}

      <ReposRow key={x.id} at={at} sec={x.rest} t={t} />
      {/* fourchette de reps : sans objet en durée / distance (livraison 3b) */}
      {x.mt !== 'time' && x.mt !== 'dist' && <RangeRow key={`rr-${x.id}`} at={at} rr={x.rr ?? [6, 8]} t={t} />}

      <Pressable onPress={() => setHow(!how)} style={[s.block, s.howHead, { backgroundColor: t.page }]} accessibilityRole="button" accessibilityState={{ expanded: how }}>
        <Text style={[s.h, { color: t.text, marginBottom: 0 }]}>Bien le faire</Text>
        <Text style={[s.chev, { color: t.muted }]}>{how ? '⌃' : '⌄'}</Text>
      </Pressable>
      {how && <HowTo x={x} t={t} />}

      {live && <Pressable onPress={() => setRefus(true)} style={[s.block, s.howHead, { backgroundColor: t.page }]} accessibilityRole="button" accessibilityLabel="Pas envie de cet exercice : voir les remplaçants">
        <Text style={[s.h, { color: t.text, marginBottom: 0 }]}>🚫  Pas envie</Text>
        <Text style={[s.chev, { color: t.muted }]}>›</Text>
      </Pressable>}
      {live && !!vm?.caps?.ss && <Pressable onPress={superset} style={[s.block, s.howHead, { backgroundColor: t.page }]} accessibilityRole="button" accessibilityLabel={me?.ss ? 'Délier le superset' : 'Lier en superset avec un exercice de la séance'}>
        <Text style={[s.h, { color: t.text, marginBottom: 0 }]}>⛓  {me?.ss ? `Délier (superset ${me.ss})` : 'Lier en superset'}</Text>
        <Text style={[s.chev, { color: t.muted }]}>›</Text>
      </Pressable>}
      {x.custom && (
        <View style={s.customRow}>
          <Pressable onPress={() => router.push({ pathname: '/exercice-perso', params: { id: x.id } })} style={[s.customBtn, { backgroundColor: t.page }]} accessibilityRole="button">
            <Text style={[s.takeTxt, { color: t.accent }]}>Modifier l’exercice</Text>
          </Pressable>
          <Pressable onPress={() => Alert.alert(`Supprimer « ${x.name} » ?`, 'Il disparaît de la recherche et des programmes. Tes séances passées le gardent.', [
              { text: 'Annuler', style: 'cancel' },
              { text: 'Supprimer', style: 'destructive', onPress: async () => { try { await call('delEx', x.id); setExMedia(x.id, null); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); router.back(); } catch {} } }])}
            style={[s.customBtn, { backgroundColor: t.page }]} accessibilityRole="button">
            <Text style={[s.takeTxt, { color: t.fn.err }]}>Supprimer</Text>
          </Pressable>
        </View>
      )}
      </View>
    </ScrollView>
  );
}

type Tab = 'ex' | 'hist';
const TABS: [Tab, string][] = [['ex', 'Exercice'], ['hist', 'Historique']];
// commande segmentée iOS (comme Hevy) ; sur Android, deux boutons qui font pareil
function Tabs({ tab, onChange, t }: { tab: Tab; onChange: (v: Tab) => void; t: Tokens }) {
  const pick = (v: Tab) => { if (v === tab) return; Haptics.selectionAsync(); onChange(v); };
  if (Platform.OS === 'ios') return (
    <Host matchContents={{ vertical: true }} style={{ alignSelf: 'stretch' }}>
      <Picker selection={tab} onSelectionChange={(v: string) => pick(v as Tab)} modifiers={[pickerStyle('segmented')]}>
        {TABS.map(([k, l]) => <SText key={k} modifiers={[tag(k)]}>{l}</SText>)}
      </Picker>
    </Host>
  );
  return (
    <View style={[s.seg, { backgroundColor: t.sunken }]} accessibilityRole="tablist">
      {TABS.map(([k, l]) => (
        <Pressable key={k} onPress={() => pick(k)} style={[s.segBtn, k === tab && { backgroundColor: t.card }]} accessibilityRole="tab" accessibilityState={{ selected: k === tab }}>
          <Text style={[s.segTxt, { color: t.text }]}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// consignes + photos début / fin du mouvement (idée de départ de Vuthy, rangée ici le 28/11)
function HowTo({ x, t }: { x: ExSheet; t: Tokens }) {
  const mine = useExMedia(x.custom ? x.id : null);
  return (
    <View style={{ gap: space[3] }}>
      {!!mine && <MyMedia m={mine} t={t} />}
      {!!x.imgs.length && (
        <View style={s.photos}>
          {x.imgs.map((u, k) => (
            <View key={u} style={[s.photo, { backgroundColor: t.sunken }]}>
              <Image source={{ uri: u }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" />
              <Text style={[s.photoLab, { color: t.onHero, backgroundColor: t.roles.hero }]}>{k ? 'Fin' : 'Début'}</Text>
            </View>
          ))}
        </View>
      )}
      {x.cues.map((c, k) => <Text key={k} style={[s.cue, { color: t.text }]}>{k + 1}. {c}</Text>)}
      {!x.cues.length && !x.imgs.length && !mine && <Text style={[s.cue, { color: t.muted }]}>Pas encore de consignes pour cet exercice.</Text>}
    </View>
  );
}

// photo ou vidéo d'un exercice perso (sur ce téléphone seulement)
function MyMedia({ m, t }: { m: ExMedia; t: Tokens }) {
  const [gone, setGone] = useState(false); // fichier absent (autre appareil, effacé) : on n'affiche rien plutôt qu'un cadre vide
  if (gone) return null;
  if (m.kind === 'photo') return <View style={[s.mine, { backgroundColor: t.sunken }]}><Image source={{ uri: m.uri }} style={StyleSheet.absoluteFill} contentFit="cover" onError={() => setGone(true)} /></View>;
  return <MyVideo uri={m.uri} t={t} onGone={() => setGone(true)} />;
}
function MyVideo({ uri, t, onGone }: { uri: string; t: Tokens; onGone: () => void }) {
  const player = useVideoPlayer(uri, p => { p.loop = true; p.muted = true; });
  useEffect(() => { const sub = player.addListener('statusChange', e => { if (e.status === 'error') onGone(); }); return () => sub.remove(); }, [player, onGone]);
  return <View style={[s.mine, { backgroundColor: t.sunken }]}><VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls /></View>;
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  wrap: { padding: space[4], paddingTop: space[5], gap: space[3], paddingBottom: space[6] },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3] },
  title: { flex: 1, fontSize: font.xl, fontWeight: '800' },
  close: { fontSize: font.md, fontWeight: '600', paddingTop: 4 },
  muscles: { fontSize: font.md, lineHeight: 22 },
  block: { borderRadius: radius.lg, padding: space[4] },
  h: { fontSize: font.lg, fontWeight: '700', marginBottom: space[1] },
  eq: { fontSize: font.xs, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderBottomWidth: StyleSheet.hairlineWidth },
  vName: { fontSize: font.md, fontWeight: '600' },
  vDesc: { fontSize: font.sm, marginTop: 2 },
  cur: { fontSize: font.sm, fontWeight: '600' },
  take: { borderRadius: radius.pill, paddingHorizontal: space[4], paddingVertical: space[2] },
  mine: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg, overflow: 'hidden' },
  customRow: { flexDirection: 'row', gap: space[2] },
  customBtn: { flex: 1, borderRadius: radius.lg, paddingVertical: space[3], alignItems: 'center' },
  takeTxt: { fontSize: font.sm, fontWeight: '700' },
  keepHint: { fontSize: font.sm, marginTop: 2, marginLeft: 30 },
  howHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chev: { fontSize: font.lg },
  photos: { flexDirection: 'row', gap: space[2] },
  photo: { flex: 1, aspectRatio: 850 / 567, borderRadius: radius.md, overflow: 'hidden' },
  photoLab: { position: 'absolute', left: space[2], bottom: space[2], fontSize: font.xs, fontWeight: '700', borderRadius: radius.sm, overflow: 'hidden', paddingHorizontal: space[2], paddingVertical: 2 },
  cue: { fontSize: font.md, lineHeight: 22 },
  seg: { flexDirection: 'row', borderRadius: radius.md, padding: 3, gap: 2 },
  segBtn: { flex: 1, alignItems: 'center', borderRadius: radius.sm, paddingVertical: space[2] },
  segTxt: { fontSize: font.sm, fontWeight: '600' },
});
