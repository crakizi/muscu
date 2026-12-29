import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BodyViewer } from '@/components/body-viewer';
import type { ExArt, ExSheet } from '@/data/bridge';
import { tipsFor } from '@/data/ex-tips';
import { type ExMedia, useExMedia } from '@/data/exmedia';
import { BlockTitle, MusclesLines } from '@/screens/exercice/parts';
import { VariantsFold } from '@/screens/exercice/variantes';
import { font, radius, space, type Tokens } from '@/theme';

// Onglet « Instructions » de la fiche exercice (l'ancien repli « Bien le faire » ; idée d'une autre appli « How to », à notre sauce,
// maquettes validées par Vuthy le 06/12) : photos début / fin (ou la photo / vidéo de l'exercice perso), « Voir en 3D »
// (le mannequin animé à la place des photos), les muscles, les étapes numérotées, « Erreurs fréquentes » et
// « Pourquoi ça marche » (replié, un tap le déplie). Ces deux dernières sections viennent de src/data/ex-tips.ts :
// sans texte pour cet exercice, elles ne s'affichent pas (jamais de contenu inventé).
// Maquette B validée par Vuthy le 09/12 (« L'essentiel d'abord, le reste replié ») : la fiche du catalogue ajoute la description
// sous les photos, « Astuces » (coche verte), les erreurs de la fiche quand il n'y en a pas de validées le 06/12, et
// « Variantes et alternatives » replié (variantes.tsx). Sans fiche (exercice perso…), ces ajouts ne s'affichent pas.
// « d3 » = le 3D est choisi ; « show3d » = il est chargé (seulement quand cet onglet est à l'écran : un seul 3D à la fois).
// onReplace : en séance, « Voir les remplaçants › » du cadre ambre ouvre Remplacer (C6) à la place de la fiche
export function InstructionsView({ x, t, dark, d3, show3d, onD3, onReplace }: { x: ExSheet; t: Tokens; dark: boolean; d3: boolean; show3d: boolean; onD3: (on: boolean) => void; onReplace?: () => void }) {
  const mine = useExMedia(x.custom ? x.id : null);
  const [why, setWhy] = useState(false);
  // variante sans textes à elle : ceux de l'exercice d'origine (la « version de départ », 1re de la liste Variantes) s'ils lui vont
  const tips = tipsFor(x.id, x.variants[0]?.key);
  const f = x.fiche;
  const errs = tips?.err.length ? tips.err : f?.errs ?? []; // erreurs validées le 06/12 d'abord, sinon celles de la fiche
  const pill = { backgroundColor: dark ? t.sunken : t.soft }, pillTxt = { color: dark ? t.accent : t.roles.hero };
  const photos = !!x.imgs.length;
  const nothing = !x.cues.length && !photos && !mine && !tips && !f;
  const toggle3d = () => { Haptics.selectionAsync(); onD3(!d3); };
  return (
    <View style={{ gap: space[3] }}>
      {!!mine && <MyMedia m={mine} t={t} />}
      {d3
        ? show3d && <BodyViewer p={{ prim: x.prim, sec: x.sec, focus: x.focus, pat: x.pat, view: x.view }} t={t} dark={dark} />
        : photos && (
          <View style={s.photos}>
            {x.imgs.map((u, k) => (
              <View key={u} style={[s.photo, { backgroundColor: t.sunken }]} accessible accessibilityRole="image" accessibilityLabel={`Photo : ${k ? 'fin' : 'début'} du mouvement`}>
                <Image source={{ uri: u }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" />
                <Text style={[s.photoLab, { color: t.onHero, backgroundColor: t.roles.hero }]}>{k ? 'Fin' : 'Début'}</Text>
              </View>
            ))}
          </View>
        )}
      <Pressable onPress={toggle3d} hitSlop={6} style={[s.btn, pill]} accessibilityRole="button"
        accessibilityLabel={d3 ? (photos ? 'Revenir aux photos' : 'Masquer le mannequin 3D') : 'Voir le mouvement en 3D : les muscles qui travaillent clignotent'}>
        <Text style={[s.btnTxt, pillTxt]}>{d3 ? (photos ? 'Voir les photos' : 'Masquer le 3D') : 'Voir en 3D'}</Text>
      </Pressable>

      {!!f?.desc && <Text style={[s.txt, s.desc, { color: t.text }]} selectable>{f.desc}</Text>}

      <View style={[s.block, { backgroundColor: t.page }]}>
        <BlockTitle label="Muscles" t={t} />
        <MusclesLines x={x} t={t} />
      </View>

      {!!x.cues.length && (
        <View style={[s.block, { backgroundColor: t.page }]}>
          <BlockTitle label="Étapes" t={t} />
          {x.cues.map((c, k) => (
            <View key={k} style={s.step} accessible accessibilityLabel={`Étape ${k + 1} : ${c}`}>
              <View style={[s.num, pill]}><Text style={[s.numTxt, pillTxt]}>{k + 1}</Text></View>
              <Text style={[s.txt, { color: t.text }]}>{c}</Text>
            </View>
          ))}
        </View>
      )}

      {!!f?.tips.length && (
        <View style={[s.block, { backgroundColor: t.page }]}>
          <BlockTitle label="Astuces" t={t} />
          {f.tips.map((e, k) => (
            <View key={k} style={s.step} accessible accessibilityLabel={`Astuce : ${e}`}>
              <Text style={[s.dot, s.check, { color: t.fn.ok }]}>✓</Text>
              <Text style={[s.txt, { color: t.text }]}>{e}</Text>
            </View>
          ))}
        </View>
      )}

      {!!x.art && <ArtBlock a={x.art} t={t} onReplace={onReplace} />}

      {!!errs.length && (
        <View style={[s.block, { backgroundColor: t.page }]}>
          <BlockTitle label="Erreurs fréquentes" t={t} />
          {errs.map((e, k) => (
            <View key={k} style={s.step} accessible accessibilityLabel={`Erreur fréquente : ${e}`}>
              <Text style={[s.dot, { color: t.muted }]}>•</Text>
              <Text style={[s.txt, { color: t.text }]}>{e}</Text>
            </View>
          ))}
        </View>
      )}

      <VariantsFold x={x} t={t} dark={dark} />

      {!!tips?.why && (
        <View style={[s.block, { backgroundColor: t.page }]}>
          <Pressable onPress={() => { Haptics.selectionAsync(); setWhy(!why); }} hitSlop={12} style={s.foldHead} accessibilityRole="button" accessibilityState={{ expanded: why }}
            accessibilityLabel={`Pourquoi ça marche${why ? '' : ' : toucher pour lire'}`}>
            <Text style={[s.h, { color: t.text }]}>Pourquoi ça marche</Text>
            <Text style={[s.chev, { color: t.muted }]}>{why ? '⌃' : '⌄'}</Text>
          </Pressable>
          {why && <Text style={[s.txt, { color: t.text, marginTop: space[2] }]}>{tips.why}</Text>}
        </View>
      )}

      {nothing && <Text style={[s.txt, { color: t.muted }]}>Pas encore de consignes pour cet exercice.</Text>}
    </View>
  );
}

// « Articulations sollicitées » (09/12, cahier § 4.9) : une ligne par zone chargée (barre de 1 à 3) ; si une douleur déclarée
// est chargée, la zone passe en ambre et un cadre propose le remplaçant conseillé plus doux. Estimation pour trier, pas un avis médical.
const ART_WORD = ['', 'un peu', 'moyennement', 'beaucoup'];
function ArtBlock({ a, t, onReplace }: { a: ExArt; t: Tokens; onReplace?: () => void }) {
  const warn = t.fn.warnFill;
  const go = onReplace ? { label: 'Voir les remplaçants ›', on: onReplace }
    : a.best ? { label: 'Voir sa fiche ›', on: () => { Haptics.selectionAsync(); router.push({ pathname: '/exercice', params: { id: a.best!.id } }); } } : null;
  return (
    <View style={[s.block, { backgroundColor: t.page }]}>
      <BlockTitle label="Articulations sollicitées" t={t} />
      {a.rows.map(r => (
        <View key={r.zone} style={s.artRow} accessible accessibilityLabel={`${r.name} : ${ART_WORD[r.n]}`}>
          <Text style={[s.artName, { color: r.hurt ? t.fn.warn : t.text, fontWeight: r.hurt ? '700' : '500' }]}>{r.name}</Text>
          <View style={s.artBar}>{[1, 2, 3].map(k => <View key={k} style={[s.artSeg, { backgroundColor: k <= r.n ? (r.hurt ? warn : t.roles.mid) : t.line }]} />)}</View>
          <Text style={[s.artWord, { color: t.muted }]}>{ART_WORD[r.n]}</Text>
        </View>
      ))}
      {!!a.hurt && (
        <View style={[s.artWarn, { borderColor: warn + '8C', backgroundColor: warn + '1F' }]}>
          <Text style={[s.txt, { color: t.text }]}>Tu as une douleur {a.hurt} : {a.best ? <Text style={{ fontWeight: '700' }}>{a.best.name}</Text> : null}{a.best ? ' est plus doux.' : 'cet exercice peut la charger.'}</Text>
          {!!go && <Pressable onPress={go.on} hitSlop={8} accessibilityRole="button"><Text style={[s.txt, { color: t.fn.warn, fontWeight: '700', marginTop: space[1] }]}>{go.label}</Text></Pressable>}
        </View>
      )}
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
  block: { borderRadius: radius.lg, padding: space[4] },
  artRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: 5 },
  artName: { width: 104, fontSize: font.md },
  artBar: { flexDirection: 'row', gap: 3 },
  artSeg: { width: 22, height: 7, borderRadius: 4 },
  artWord: { flex: 1, fontSize: font.sm },
  artWarn: { borderWidth: 1, borderRadius: radius.md, padding: space[3], marginTop: space[2] },
  h: { flex: 1, fontSize: font.lg, fontWeight: '700' },
  chev: { fontSize: font.lg },
  foldHead: { flexDirection: 'row', alignItems: 'center', minHeight: 28 },
  photos: { flexDirection: 'row', gap: space[2] },
  photo: { flex: 1, aspectRatio: 850 / 567, borderRadius: radius.md, overflow: 'hidden' },
  photoLab: { position: 'absolute', left: space[2], bottom: space[2], fontSize: font.xs, fontWeight: '700', borderRadius: radius.sm, overflow: 'hidden', paddingHorizontal: space[2], paddingVertical: 2 },
  mine: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg, overflow: 'hidden' },
  btn: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: space[4], minHeight: 38, justifyContent: 'center' },
  btnTxt: { fontSize: font.md, fontWeight: '700' },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3], paddingVertical: space[1] + 2 },
  num: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: -1 },
  numTxt: { fontSize: font.sm, fontWeight: '800' },
  dot: { width: 26, textAlign: 'center', fontSize: font.lg, lineHeight: 22 },
  check: { fontSize: font.md, fontWeight: '800' },
  desc: { flex: 0, paddingHorizontal: space[1] },
  txt: { flex: 1, fontSize: font.md, lineHeight: 22 },
});
