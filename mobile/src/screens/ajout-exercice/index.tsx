import { Host, Picker, Text as SText } from '@expo/ui/swift-ui';
import { pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ExThumb } from '@/components/ex-thumb';
import { call } from '@/data/bridge';
import { Pick } from '@/data/pick';
import { EQ_PILLS, type Eq, exSearch, type Filter, MUSCLE_GROUP, type PickItem, type Stats } from '@/data/exsearch';
import { MuscleSheet, type MusSel } from '@/screens/ajout-exercice/muscle-sheet';
import { font, radius, space, type Tokens, useTokens } from '@/theme';

type Tab = Filter['tab'];
const TABS: [Tab, string][] = [['recent', 'Récents'], ['top', 'Plus utilisés'], ['all', 'Tous']];
const EQ_TXT: Record<Eq, string> = { poulie: 'poulie', halteres: 'haltères', machine: 'machine', barre: 'barre', corps: 'poids du corps', autre: 'autre matériel' };

// « Ajouter un exercice » (bloc Exercices, livraison 2, maquette recherche décidée avec Vuthy le 29/11).
// 3 lignes de commandes au plus : 1. recherche + « Muscle » ; 2. matériel en pastilles ; 3. onglets Récents / Plus utilisés / Tous,
// remplacés par les filtres actifs en étiquettes (« Épaules ✕ · Poulie ✕ » + nombre) dès qu'on tape ou qu'on filtre.
// Idées : Hevy (récents d'abord), Strong / JEFIT (recherche qui comprend l'anglais et les variantes), StrengthLog (fautes tolérées).
export function AddExercise({ pick, not }: { pick?: boolean; not?: string }) {
  const t = useTokens('muscu');
  const [data, setData] = useState<{ items: PickItem[]; stats: Stats } | null>(null);
  const [q, setQ] = useState('');
  const [eq, setEq] = useState<Eq | null>(null);
  const [mus, setMus] = useState<MusSel>(null);
  const [tab, setTab] = useState<Tab>('recent');
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { call<{ items: PickItem[]; stats: Stats }>('exPick').then(setData).catch(() => setData({ items: [], stats: {} })); }, []);

  const stats = data?.stats;
  const items = useMemo(() => (data && not ? data.items.filter(x => x.id !== not) : data?.items), [data, not]); // mode choix : pas son propre modèle
  const dq = useDeferredValue(q); // la liste suit la frappe sans bloquer le champ
  const list = useMemo(() => (items && stats ? exSearch(items, { q: dq, eq, mus: mus?.muscles || null, tab }, stats) : []), [items, stats, dq, eq, mus, tab]);
  const filtering = !!q.trim() || !!eq || !!mus;
  // nombre d'exercices si on choisit ce muscle (bouton « Voir N exercices »)
  const count = (m: MusSel) => (items && stats ? exSearch(items, { q: dq, eq, mus: m?.muscles || null, tab: 'all' }, stats).length : 0);

  const add = async (x: PickItem) => {
    if (busy) return; setBusy(true);
    if (pick) { Haptics.selectionAsync(); Pick.resolve({ id: x.id, name: x.name }); router.back(); return; } // « Ressemble à… → Autre… »
    try { const i = await call<number | null>('addEx', x.id); if (i != null) { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); router.back(); return; } } catch {}
    setBusy(false);
  };

  // en-tête (3 lignes de commandes au plus), au-dessus de la liste
  const header = (
    <View>
      <View style={s.head}>
        <View style={s.headRow}>
          <Pressable onPress={() => { if (pick) Pick.cancel(); router.back(); }} hitSlop={10} accessibilityRole="button"><Text style={[s.cancel, { color: t.accent }]}>Annuler</Text></Pressable>
          {!pick && <Pressable onPress={() => router.push({ pathname: '/exercice-perso', params: { q: q.trim(), add: '1' } })} hitSlop={10} accessibilityRole="button" accessibilityLabel="Créer un exercice qui n'est pas dans la liste">
            <Text style={[s.cancel, { color: t.accent }]}>Créer +</Text></Pressable>}
        </View>
        <Text style={[s.title, { color: t.text }]} accessibilityRole="header">{pick ? 'Exercice proche' : 'Ajouter un exercice'}</Text>
      </View>
      {/* ligne 1 : recherche + Muscle */}
      <View style={s.row1}>
        <View style={[s.search, { backgroundColor: t.card }]}>
          <SymbolView name="magnifyingglass" size={16} tintColor={t.muted} fallback={<Text style={{ color: t.muted }}>⌕</Text>} />
          <TextInput value={q} onChangeText={setQ} placeholder="« élévation », « lat raise »…" placeholderTextColor={t.muted} clearButtonMode="while-editing"
            returnKeyType="search" autoCorrect={false} style={[s.input, { color: t.text }]} accessibilityLabel="Chercher un exercice" />
        </View>
        <Pressable onPress={() => { Keyboard.dismiss(); setSheet(true); }} style={[s.musBtn, { backgroundColor: mus ? t.action : t.card }]} accessibilityRole="button" accessibilityLabel="Choisir un muscle sur la silhouette">
          <SymbolView name="figure.stand" size={16} tintColor={mus ? t.onAction : t.accent} fallback={<Text>🧍</Text>} />
          <Text style={[s.musTxt, { color: mus ? t.onAction : t.accent }]}>Muscle</Text>
        </Pressable>
      </View>
      {/* ligne 2 : matériel */}
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.pills} keyboardShouldPersistTaps="handled">
          {EQ_PILLS.map(p => {
            const on = eq === p.key;
            return (
              <Pressable key={p.label} onPress={() => { Haptics.selectionAsync(); setEq(p.key); }} accessibilityRole="button" accessibilityState={{ selected: on }}
                style={[s.pill, { backgroundColor: on ? t.action : t.card }]}>
                <Text style={[s.pillTxt, { color: on ? t.onAction : t.text }]}>{p.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      {/* ligne 3 : onglets, ou filtres actifs + nombre */}
      <View style={s.row3}>
        {filtering ? (
          <View style={s.tags}>
            {!!mus && <Tag label={mus.label} onDel={() => setMus(null)} t={t} />}
            {!!eq && <Tag label={EQ_PILLS.find(p => p.key === eq)!.label} onDel={() => setEq(null)} t={t} />}
            <Text style={[s.count, { color: t.muted }]}>{list.length} exercice{list.length > 1 ? 's' : ''}</Text>
          </View>
        ) : <Tabs tab={tab} onChange={setTab} t={t} />}
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      {header}
      <FlatList
        data={data ? list : []}
        keyExtractor={x => x.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={14}
        contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item }) => <Row x={item} n={stats?.[item.id]?.n || 0} onPress={() => add(item)} t={t} />}
        ItemSeparatorComponent={() => <View style={[s.sep, { backgroundColor: t.line }]} />}
        ListEmptyComponent={!data ? <ActivityIndicator style={{ marginTop: space[6] }} color={t.accent} /> : <Text style={[s.empty, { color: t.muted }]}>{filtering
          ? 'Aucun exercice. Enlève un filtre ou vérifie l’orthographe.'
          : tab === 'recent' ? 'Tes exercices récents apparaîtront ici. Cherche un exercice, ou ouvre « Tous ».' : 'Aucun exercice pour l’instant.'}</Text>}
      />
      <MuscleSheet visible={sheet} sel={mus} onPick={setMus} onDone={() => setSheet(false)} count={count} t={t} />
    </View>
  );
}

function Row({ x, n, onPress, t }: { x: PickItem; n: number; onPress: () => void; t: Tokens }) {
  const sub = x.sub || [MUSCLE_GROUP[x.prim[0]] || '', EQ_TXT[x.eq] || ''].filter(Boolean).join(' · ') + (n ? ` · utilisé ${n} fois` : '');
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]} accessibilityRole="button"
      accessibilityLabel={`Ajouter ${x.name}${x.anim ? ', mannequin animé' : ''}. ${sub}`}>
      <ExThumb uri={x.img} exId={x.id} t={t} size={52} />
      <View style={{ flex: 1 }}>
        <Text style={[s.name, { color: t.text }]} numberOfLines={2}>{x.name}</Text>
        <Text style={[s.sub, { color: t.muted }]} numberOfLines={1}>{sub}</Text>
      </View>
      {x.anim && <View style={[s.badge, { backgroundColor: t.soft }]}><Text style={s.badgeTxt}>🎬</Text></View>}
    </Pressable>
  );
}

function Tag({ label, onDel, t }: { label: string; onDel: () => void; t: Tokens }) {
  return (
    <Pressable onPress={onDel} style={[s.tag, { backgroundColor: t.soft }]} accessibilityRole="button" accessibilityLabel={`Enlever le filtre ${label}`}>
      <Text style={[s.tagTxt, { color: t.text }]}>{label} ✕</Text>
    </Pressable>
  );
}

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

const s = StyleSheet.create({
  head: { paddingHorizontal: space[4], paddingTop: space[5], gap: space[2] },
  cancel: { fontSize: font.md, fontWeight: '600' },
  headRow: { flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontSize: font.xxl, fontWeight: '800' },
  row1: { flexDirection: 'row', gap: space[2], paddingHorizontal: space[4], paddingTop: space[3] },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2], borderRadius: radius.md, paddingHorizontal: space[3] },
  input: { flex: 1, fontSize: font.md, paddingVertical: space[3] },
  musBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.md, paddingHorizontal: space[3] },
  musTxt: { fontSize: font.md, fontWeight: '700' },
  pills: { gap: space[2], paddingHorizontal: space[4], paddingVertical: space[3] },
  pill: { borderRadius: radius.pill, paddingHorizontal: space[4], paddingVertical: space[2] },
  pillTxt: { fontSize: font.md, fontWeight: '600' },
  row3: { paddingHorizontal: space[4], paddingBottom: space[3], minHeight: 44, justifyContent: 'center' },
  tags: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' },
  tag: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: 6 },
  tagTxt: { fontSize: font.sm, fontWeight: '700' },
  count: { fontSize: font.sm },
  seg: { flexDirection: 'row', borderRadius: radius.sm, padding: 3 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: radius.sm - 2 },
  segTxt: { fontSize: font.sm, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], marginHorizontal: space[4] },
  name: { fontSize: font.md, fontWeight: '600' },
  sub: { fontSize: font.sm, marginTop: 2 },
  badge: { borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 3 },
  badgeTxt: { fontSize: 13 },
  sep: { height: StyleSheet.hairlineWidth, marginLeft: space[4] + 64, marginRight: space[4] },
  empty: { fontSize: font.md, textAlign: 'center', marginTop: space[6], paddingHorizontal: space[4] },
});
