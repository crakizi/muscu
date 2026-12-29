import { Host, Picker, Text as SText } from '@expo/ui/swift-ui';
import { pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { call, type ExAt, type ExSheet, useWebVersion } from '@/data/bridge';
import { ClassementView } from '@/screens/exercice/classement';
import { HistoriqueView } from '@/screens/exercice/historique';
import { InstructionsView } from '@/screens/exercice/instructions';
import { ReplaceSheet } from '@/screens/remplacer';
import { ResumeView } from '@/screens/exercice/resume';
import { font, radius, space, type Tokens, useTokens } from '@/theme';

// Fiche exercice (feuille du bas), en 4 onglets inspiré d'une autre appli, à notre sauce (maquettes validées par Vuthy le 06/12) :
// Résumé (pour ta séance : variante, repos, reps visées · la dernière fois + charge conseillée · muscles et mannequin ·
// Pas envie, superset, exercice perso) · Historique (inchangé) · Instructions (l'ancien « Bien le faire ») · Classement (entre amis).
// Rien de l'ancienne fiche n'est perdu : chaque élément a seulement changé d'onglet.
// « at » = n° de l'exercice dans la séance en cours, ou son identifiant hors séance (ouverte depuis l'aperçu, 29/11) :
// hors séance, les variantes sont seulement affichées (choix de Vuthy) et « Pas envie » est caché (action de séance).
// Paramètres de la route : tab = onglet ouvert au départ (resume · hist · instr · classement) ;
// open=refuse = ouvrir directement « Remplacer » (C6, 09/12 ; avant : « Pas envie », refus.tsx gardé mais plus utilisé) : « Annuler » ferme alors la fiche.
export function ExerciceSheet({ at }: { at: ExAt }) {
  const i = typeof at === 'number' ? at : -1, live = typeof at === 'number';
  const p = useLocalSearchParams<{ tab?: string; open?: string }>();
  const t = useTokens('muscu'); const dark = useColorScheme() === 'dark';
  const v = useWebVersion();
  const [x, setX] = useState<ExSheet | null | 'absent'>(null); // 'absent' : exercice introuvable (le dire plutôt que tourner sans fin)
  const [direct] = useState(live && p.open === 'refuse');
  const [refus, setRefus] = useState(direct); // open=refuse (plus utilisé) : la fenêtre Remplacer prend la place de la fiche
  // « Remplacer… » (C6) depuis la fiche : la fenêtre iOS s'ouvre par-dessus (10/12 : dans la feuille du bas, le clavier de « Chercher » la rendait blanche)
  const openReplace = () => router.push({ pathname: '/remplacer', params: { i: String(i), fiche: '1' } });
  const [tab, setTab] = useState<Tab>(() => asTab(p.tab));
  // un onglet est chargé la 1re fois qu'on l'ouvre, puis reste chargé (caché) : période de l'Historique gardée, mannequin pas rechargé
  const [seen, setSeen] = useState<Tab[]>(() => [asTab(p.tab)]);
  const [d3, setD3] = useState(false); // « Voir en 3D » choisi dans Instructions
  const onTab = (k: Tab) => { setTab(k); if (!seen.includes(k)) setSeen([...seen, k]); };
  useEffect(() => { let on = true; call<ExSheet | null>('exSheet', at).then(d => { if (on) setX(d || 'absent'); }).catch(() => { if (on) setX('absent'); }); return () => { on = false; }; }, [at, v]);

  if (refus) return <ReplaceSheet i={i} onCancel={direct ? undefined : () => setRefus(false)} />;
  if (!x) return <View style={[s.center, { backgroundColor: t.card }]}><ActivityIndicator /></View>;
  if (x === 'absent') return (
    <View style={[s.center, { backgroundColor: t.card, padding: space[5], gap: space[3] }]}>
      <Text style={[s.msg, { color: t.muted, textAlign: 'center' }]}>Cette fiche n’est plus disponible (la séance a peut-être changé).</Text>
      <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button"><Text style={[s.close, { color: t.accent }]}>Fermer</Text></Pressable>
    </View>
  );

  const hide = (k: Tab) => tab !== k && { display: 'none' as const };
  const in3d = d3 && tab === 'instr'; // un seul mannequin 3D chargé à la fois
  return (
    <ScrollView style={{ backgroundColor: t.card }} contentContainerStyle={s.wrap}>
      <View style={s.top}>
        <Text style={[s.title, { color: t.text }]} accessibilityRole="header">{x.name}</Text>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button"><Text style={[s.close, { color: t.accent }]}>Fermer</Text></Pressable>
      </View>
      {/* « Aussi appelé » (maquette B du 09/12) : les autres noms de la fiche du catalogue, 4 au plus */}
      {!!x.fiche?.syn.length && <Text style={[s.aka, { color: t.muted }]} selectable>Aussi appelé : {x.fiche.syn.join(' · ')}</Text>}

      <Tabs tab={tab} onChange={onTab} t={t} />

      {seen.includes('resume') && <View style={hide('resume')}><ResumeView x={x} at={at} i={i} live={live} t={t} dark={dark} show3d={!in3d} onRefus={openReplace} /></View>}
      {seen.includes('hist') && <View style={hide('hist')}><HistoriqueView at={at} t={t} dark={dark} /></View>}
      {seen.includes('instr') && <View style={hide('instr')}><InstructionsView x={x} t={t} dark={dark} d3={d3} show3d={in3d} onD3={setD3} onReplace={live ? openReplace : undefined} /></View>}
      {tab === 'classement' && <ClassementView x={x} t={t} />}
    </ScrollView>
  );
}

type Tab = 'resume' | 'hist' | 'instr' | 'classement';
const TABS: [Tab, string][] = [['resume', 'Résumé'], ['hist', 'Historique'], ['instr', 'Instructions'], ['classement', 'Classement']];
const asTab = (v?: string): Tab => TABS.find(([k]) => k === v)?.[0] ?? 'resume';
// commande segmentée iOS (comme une autre appli) ; sur Android, des boutons qui font pareil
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
          <Text style={[s.segTxt, { color: t.text }]} numberOfLines={1}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  wrap: { padding: space[4], paddingTop: space[5], gap: space[3], paddingBottom: space[6] },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3] },
  title: { flex: 1, fontSize: font.xl, fontWeight: '800' },
  close: { fontSize: font.md, fontWeight: '600', paddingTop: 4 },
  aka: { fontSize: font.sm, marginTop: -space[2] },
  msg: { fontSize: font.md, lineHeight: 22 },
  seg: { flexDirection: 'row', borderRadius: radius.md, padding: 3, gap: 2 },
  segBtn: { flex: 1, alignItems: 'center', borderRadius: radius.sm, paddingVertical: space[2], minHeight: 40, justifyContent: 'center' },
  segTxt: { fontSize: font.sm, fontWeight: '600' },
});
