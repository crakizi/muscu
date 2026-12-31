import { Button as SButton, Host, Image as SImage, Menu, Picker, Text as SText } from '@expo/ui/swift-ui';
import { accessibilityLabel, pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Keyboard, Platform, Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { ExThumb } from '@/components/ex-thumb';
import { call } from '@/data/bridge';
import { tr } from '@/data/i18n';
import { Pick } from '@/data/pick';
import { azSections, CATS, EQ_PILLS, type Eq, eqOf, exSearch, type Filter, LIEUX, MUSCLE_GROUP, type PickItem, type Sort, type Stats } from '@/data/exsearch';
import { type Filt, FiltersSheet } from '@/screens/ajout-exercice/filters-sheet';
import { MuscleSheet, type MusSel } from '@/screens/ajout-exercice/muscle-sheet';
import { font, radius, space, type Tokens, useTokens } from '@/theme';

type Tab = Filter['tab'];
// « Tous » devenu « Populaires » (B1, 09/12) ; en tri A → Z, le 3e onglet s'appelle « A → Z » (maquette B, 09/12) : toujours 3 onglets
const tabsOf = (sort: Sort): [Tab, string][] => [['recent', 'Récents'], ['top', 'Plus utilisés'], ['all', sort === 'az' ? 'A → Z' : 'Populaires']];
const SORT_KEY = 'muscu_exsort'; // choix du tri retenu sur l'appareil (défaut : Populaires)
const SORTS: [Sort, string][] = [['pop', 'Populaires'], ['az', 'A → Z']];
const EQ_TXT: Record<Eq, string> = { poulie: 'poulie', halteres: 'haltères', machine: 'machine', barre: 'barre', corps: 'poids du corps', autre: 'autre matériel', kettlebell: 'kettlebell', elastique: 'élastique' };

// « Ajouter un exercice » (bloc Exercices, livraison 2, maquette recherche décidée avec Vuthy le 29/11).
// 3 lignes de commandes au plus : 1. recherche sur toute la largeur ; 2. deux petits boutons gris « Tous les muscles ▾ » · « Filtres ▾ »
// (maquette B1 inspiré d'une autre appli, validée par Vuthy le 09/12 : les anciens boutons étaient « beaucoup trop gros » ; les pastilles de matériel
// sont déplacées dans la feuille Filtres avec la catégorie et le lieu) ; 3. onglets Récents / Plus utilisés / Populaires,
// remplacés par les filtres actifs en étiquettes (« 🏠 Maison ✕ · Haltères ✕ » + nombre) dès qu'on tape ou qu'on filtre.
// Tri ⇅ (maquette B validée par Vuthy le 09/12, idée d'autres applis) : petit carré au bout de la ligne 2, menu Populaires / A → Z ;
// en A → Z le 3e onglet devient « A → Z » : titres de lettres, colonne de lettres à droite, « ★ populaire » toujours affiché.
// Idées : une autre appli (récents d'abord), d'autres applis (recherche qui comprend l'anglais et les variantes), une autre appli (fautes tolérées).
export function AddExercise({ pick, not }: { pick?: boolean; not?: string }) {
  const t = useTokens('muscu');
  const [data, setData] = useState<{ items: PickItem[]; stats: Stats } | null>(null);
  const [q, setQ] = useState('');
  const [flt, setFlt] = useState<Filt>({ cat: null, lieu: null, eq: null });
  const [fSheet, setFSheet] = useState(false);
  const [mus, setMus] = useState<MusSel>(null);
  const [tab, setTab] = useState<Tab>('recent');
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sort, setSortS] = useState<Sort>('pop');
  useEffect(() => { AsyncStorage.getItem(SORT_KEY).then(v => { if (v === 'az') setSortS('az'); }).catch(() => {}); }, []);
  // tri ⇅ (idée d'autres applis) : retenu sur l'appareil ; choisir un tri montre le 3e onglet
  const setSort = (v: Sort) => { Haptics.selectionAsync(); setSortS(v); AsyncStorage.setItem(SORT_KEY, v).catch(() => {}); setTab('all'); };
  useEffect(() => { call<{ items: PickItem[]; stats: Stats }>('exPick').then(setData).catch(() => setData({ items: [], stats: {} })); }, []);

  const stats = data?.stats;
  const items = useMemo(() => (data && not ? data.items.filter(x => x.id !== not) : data?.items), [data, not]); // mode choix : pas son propre modèle
  const dq = useDeferredValue(q); // la liste suit la frappe sans bloquer le champ
  const list = useMemo(() => (items && stats ? exSearch(items, { q: dq, ...flt, mus: mus?.muscles || null, tab, sort }, stats) : []), [items, stats, dq, flt, mus, tab, sort]);
  const nf = [flt.cat, flt.lieu, flt.eq].filter(Boolean).length; // filtres de la feuille Filtres (le muscle a son bouton)
  const filtering = !!q.trim() || nf > 0 || !!mus;
  // A → Z (maquette B, 09/12) : titres de lettres + colonne de lettres ; jamais pendant une recherche tapée ; Récents et Plus utilisés ne changent pas
  const az = sort === 'az' && !dq.trim() && (tab === 'all' || nf > 0 || !!mus);
  const sections = useMemo(() => (az ? azSections(list).map(x => ({ letter: x.letter, data: x.data })) : []), [az, list]);
  const secList = useRef<SectionList<PickItem, { letter: string; data: PickItem[] }>>(null);
  const pending = useRef({ k: -1, tries: 0 });
  // après un saut, le titre collé en haut (la lettre) ne se remet à sa place qu'au prochain défilement (défaut connu des listes à titres collés :
  // en fin de liste il manquait, ou montrait une autre lettre). Une fois la liste posée, un aller-retour d'un pixel, invisible, le recale.
  const off = useRef(0), settle = useRef<ReturnType<typeof setTimeout>[]>([]);
  const nudge = () => { const sr = secList.current?.getScrollResponder(), y = off.current; if (!sr) return;
    sr.scrollTo({ y: y < 1 ? y + 1 : y - 1, animated: false }); requestAnimationFrame(() => sr.scrollTo({ y, animated: false })); };
  const jump = (k: number, retry = false) => { if (!sections[k]) return; // la section k arrive en haut ; si elle n'est pas encore dessinée, on s'en approche puis on corrige
    if (!retry) pending.current = { k, tries: 0 };
    try { secList.current?.scrollToLocation({ sectionIndex: k, itemIndex: 1, /* 1 = première ligne : viser le titre (0) donnait une position fausse */ viewPosition: 0, viewOffset: 0, animated: false }); } catch {}
    settle.current.forEach(clearTimeout); settle.current = [150, 600].map(ms => setTimeout(nudge, ms)); };
  // nombre d'exercices si on choisit ce muscle / ces filtres (bouton « Voir N exercices »)
  const count = (m: MusSel, f: Filt = flt) => (items && stats ? exSearch(items, { q: dq, ...f, mus: m?.muscles || null, tab: 'all' }, stats).length : 0);
  const fCount = useMemo(() => (fSheet ? count(mus, flt) : 0), [fSheet, flt, mus, items, stats, dq]); // eslint-disable-line react-hooks/exhaustive-deps
  // étiquettes des filtres actifs (✕ = enlever ce filtre seul)
  const tags: { k: string; label: string; del: () => void }[] = [
    mus && { k: 'mus', label: mus.label, del: () => setMus(null) },
    flt.cat && { k: 'cat', label: CATS.find(c => c.key === flt.cat)!.label, del: () => setFlt({ ...flt, cat: null }) },
    flt.lieu && { k: 'lieu', label: LIEUX.find(c => c.key === flt.lieu)!.label, del: () => setFlt({ ...flt, lieu: null }) },
    flt.eq && { k: 'eq', label: EQ_PILLS.find(c => c.key === flt.eq)!.label, del: () => setFlt({ ...flt, eq: null }) },
  ].filter(Boolean) as { k: string; label: string; del: () => void }[];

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
      {/* ligne 1 : recherche sur toute la largeur */}
      <View style={s.row1}>
        <View style={[s.search, { backgroundColor: t.card }]}>
          <SymbolView name="magnifyingglass" size={16} tintColor={t.muted} fallback={<Text style={{ color: t.muted }}>⌕</Text>} />
          <TextInput value={q} onChangeText={setQ} placeholder="« développé », « bench »…" placeholderTextColor={t.muted} clearButtonMode="while-editing"
            returnKeyType="search" autoCorrect={false} style={[s.input, { color: t.text }]} accessibilityLabel="Chercher un exercice" />
        </View>
      </View>
      {/* ligne 2 : deux petits boutons gris de même largeur (une autre appli) ; contour couleur muscu quand un filtre est actif */}
      <View style={s.row2}>
        <SmallBtn label={`${mus ? mus.label : 'Tous les muscles'} ▾`} on={!!mus} t={t} onPress={() => { Keyboard.dismiss(); setSheet(true); }}
          a11y={mus ? `Muscle choisi : ${mus.label}. Changer de muscle` : 'Choisir un muscle sur la silhouette'} />
        <SmallBtn label={`Filtres${nf ? ` (${nf})` : ''} ▾`} on={nf > 0} t={t} onPress={() => { Keyboard.dismiss(); setFSheet(true); }}
          a11y={`Filtres : catégorie, lieu, matériel${nf ? `, ${nf} actif${nf > 1 ? 's' : ''}` : ''}`} />
        <SortBtn sort={sort} onPick={setSort} t={t} />
      </View>
      {/* ligne 3 : onglets, ou filtres actifs + nombre */}
      <View style={s.row3}>
        {filtering ? (
          <View style={s.tags}>
            {tags.map(x => <Tag key={x.k} label={x.label} onDel={x.del} t={t} />)}
            <Text style={[s.count, { color: t.muted }]}>{list.length} exercice{list.length > 1 ? 's' : ''}</Text>
          </View>
        ) : <Tabs tab={tab} onChange={setTab} sort={sort} t={t} />}
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      {header}
      {az && sections.length ? (
        <View style={{ flex: 1 }}>
          <SectionList
            ref={secList}
            sections={sections}
            keyExtractor={x => x.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            initialNumToRender={14}
            maxToRenderPerBatch={60}
            updateCellsBatchingPeriod={10}
            stickySectionHeadersEnabled
            onScroll={e => { off.current = e.nativeEvent.contentOffset.y; }}
            onScrollBeginDrag={() => { settle.current.forEach(clearTimeout); settle.current = []; }}
            contentContainerStyle={{ paddingBottom: 40, paddingRight: 18 }}
            renderSectionHeader={({ section }) => (
              <View style={[s.secHead, { backgroundColor: t.page, borderBottomColor: t.line }]}><Text style={[s.secTxt, { color: t.accent }]} accessibilityRole="header">{section.letter}</Text></View>)}
            renderItem={({ item }) => <Row x={item} n={stats?.[item.id]?.n || 0} onPress={() => add(item)} t={t} />}
            ItemSeparatorComponent={() => <View style={[s.sep, { backgroundColor: t.line }]} />}
            onScrollToIndexFailed={() => { // ligne pas encore dessinée : la liste ne se dessine que par morceaux, de haut en bas
              // on va au bout de ce qui est déjà dessiné (la suite se dessine alors), puis on recommence, jusqu'à ce que la lettre soit là.
              // Avant : on visait une position estimée ; trop courte, elle laissait la liste bloquée en route (M depuis A s'arrêtait à C).
              // Un nouveau toucher remplace `pending` et arrête l'ancien saut.
              secList.current?.getScrollResponder()?.scrollToEnd({ animated: false });
              const p0 = pending.current; if (p0.tries++ < JUMP_TRIES) setTimeout(() => { if (pending.current === p0) jump(p0.k, true); }, 30);
            }}
          />
          <LetterBar letters={sections.map(x => x.letter)} onLetter={jump} t={t} />
        </View>
      ) : <FlatList
        data={data ? list : []}
        keyExtractor={x => x.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={14}
        contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item }) => <Row x={item} n={stats?.[item.id]?.n || 0} onPress={() => add(item)} t={t} />}
        ItemSeparatorComponent={() => <View style={[s.sep, { backgroundColor: t.line }]} />}
        ListEmptyComponent={!data ? <ActivityIndicator style={{ marginTop: space[6] }} color={t.accent} /> : tags.length ? (
          // 0 résultat avec des filtres : on dit lesquels enlever, et un bouton pour tous les enlever
          <View style={{ alignItems: 'center', gap: space[3] }}>
            <Text style={[s.empty, { color: t.muted }]}>{`Aucun exercice. Enlève un filtre (${tags.map(x => `« ${x.label} »`).join(', ')})${q.trim() ? ' ou vérifie l’orthographe' : ''}.`}</Text>
            <Pressable onPress={() => { Haptics.selectionAsync(); setFlt({ cat: null, lieu: null, eq: null }); setMus(null); }} style={[s.tag, { backgroundColor: t.soft }]} accessibilityRole="button">
              <Text style={[s.tagTxt, { color: t.accent }]}>Enlever les filtres</Text></Pressable>
          </View>
        ) : <Text style={[s.empty, { color: t.muted }]}>{filtering
          ? 'Aucun exercice. Vérifie l’orthographe, ou crée-le avec « Créer + ».'
          : tab === 'recent' ? `Tes exercices récents apparaîtront ici. Cherche un exercice, ou ouvre « ${sort === 'az' ? 'A → Z' : 'Populaires'} ».` : 'Aucun exercice pour l’instant.'}</Text>}
      />
      }
      <MuscleSheet visible={sheet} sel={mus} onPick={setMus} onDone={() => setSheet(false)} count={m => count(m)} t={t} />
      <FiltersSheet visible={fSheet} f={flt} onChange={setFlt} onDone={() => setFSheet(false)} count={fCount} t={t} />
    </View>
  );
}

function Row({ x, n, onPress, t }: { x: PickItem; n: number; onPress: () => void; t: Tokens }) {
  // le muscle, le matériel seulement s'il n'est pas déjà dans le nom, et l'usage (31/12) ; nom dans la langue de l'app web
  const nom = x.tr || x.name, sub = [MUSCLE_GROUP[x.prim[0]] || '', x.eqn ? '' : EQ_TXT[eqOf(x)] || '', n ? `fait ${n} fois` : ''].filter(Boolean).map(tr).join(' · ');
  const star = x.popNiv === 0; // « ★ populaire » : exercices essentiels du catalogue (maquette B1, 09/12)
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]} accessibilityRole="button"
      accessibilityLabel={`Ajouter ${nom}${x.anim ? ', mannequin animé' : ''}. ${sub}${star ? ', populaire' : ''}`}>
      <ExThumb uri={x.img} exId={x.id} t={t} size={52} />
      <View style={{ flex: 1 }}>
        <Text style={[s.name, { color: t.text }]}>{nom}</Text>
        <Text style={[s.sub, { color: t.muted }]} numberOfLines={star ? 2 : 1}>{sub}{star && <Text style={{ color: t.accent, fontWeight: '700' }}> · ★ populaire</Text>}</Text>
      </View>
      {x.anim && <View style={[s.badge, { backgroundColor: t.soft }]}><Text style={s.badgeTxt}>🎬</Text></View>}
    </Pressable>
  );
}

// petit bouton gris discret (une autre appli) ; allumé : fond doux + contour couleur muscu
function SmallBtn({ label, on, onPress, a11y, t }: { label: string; on: boolean; onPress: () => void; a11y: string; t: Tokens }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} accessibilityState={{ selected: on }}
      style={({ pressed }) => [s.small, { backgroundColor: on ? t.soft : t.sunken, borderColor: on ? t.accent : 'transparent' }, pressed && { opacity: 0.6 }]}>
      <Text style={[s.smallTxt, { color: on ? t.accent : t.text }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

// petit carré « ⇅ » au bout de la rangée (maquette B, 09/12) : menu natif Populaires / A → Z, coche sur le tri actif
function SortBtn({ sort, onPick, t }: { sort: Sort; onPick: (v: Sort) => void; t: Tokens }) {
  if (Platform.OS === 'ios') return (
    <View style={[s.sortBox, { backgroundColor: t.sunken }]}>
      <Host matchContents style={s.sortHost}>
        <Menu label={<SImage systemName="arrow.up.arrow.down" size={15} color={t.text} />} modifiers={[accessibilityLabel('Trier la liste')]}>
          {SORTS.map(([k, l]) => <SButton key={k} label={l} systemImage={k === sort ? 'checkmark' : undefined} onPress={() => { if (k !== sort) onPick(k); }} />)}
        </Menu>
      </Host>
    </View>
  );
  return (
    <Pressable onPress={() => { Keyboard.dismiss(); Alert.alert('Trier la liste', undefined, [...SORTS.map(([k, l]) => ({ text: (k === sort ? '✓ ' : '') + l, onPress: () => { if (k !== sort) onPick(k); } })), { text: 'Annuler', style: 'cancel' as const }]); }}
      accessibilityRole="button" accessibilityLabel="Trier la liste" style={({ pressed }) => [s.sortBox, { backgroundColor: t.sunken }, pressed && { opacity: 0.6 }]}>
      <Text style={[s.smallTxt, { color: t.text, fontSize: 16 }]}>⇅</Text>
    </Pressable>
  );
}

const LETTER_H = 15; // hauteur d'une lettre de la colonne (lineHeight de s.letter)
const JUMP_TRIES = 300; // essais au plus pour atteindre une lettre lointaine (garde-fou : jamais de boucle sans fin)

// colonne de lettres à droite (une autre appli) : toucher ou glisser le doigt saute à la lettre, petit retour haptique à chaque lettre
function LetterBar({ letters, onLetter, t }: { letters: string[]; onLetter: (k: number) => void; t: Tokens }) {
  const [h, setH] = useState(0), last = useRef(-1);
  // y = position du doigt dans la colonne ; les lettres sont centrées dans une colonne plus haute qu'elles
  const at = (y: number) => { const n = letters.length, top = (h - n * LETTER_H) / 2;
    const k = Math.max(0, Math.min(n - 1, Math.floor((y - top) / LETTER_H)));
    if (k !== last.current) { last.current = k; Haptics.selectionAsync(); onLetter(k); } };
  // le geste passe par l'outil de gestes natif (comme « glisser la séance vers le bas ») : avec les fonctions « responder » de la vue,
  // la fenêtre iOS (qui se tire vers le bas pour se fermer) prenait le doigt dès la 2e lettre et le glisser s'arrêtait là.
  // minDistance 0 : le geste est à nous dès le premier millimètre, avant que la fenêtre ne s'en empare.
  const pan = usePanGesture({ runOnJS: true, minDistance: 0, shouldCancelWhenOutside: false,
    onBegin: e => { last.current = -1; at(e.y); }, // doigt posé : on saute tout de suite à la lettre touchée
    onUpdate: e => at(e.y),
    onFinalize: () => { last.current = -1; } });
  return (
    <GestureDetector gesture={pan}>
      <View style={s.letters} onLayout={e => setH(e.nativeEvent.layout.height)} accessibilityRole="adjustable" accessibilityLabel="Aller à une lettre"
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => { const k = Math.max(0, Math.min(letters.length - 1, (last.current < 0 ? 0 : last.current) + (e.nativeEvent.actionName === 'increment' ? 1 : -1))); last.current = k; onLetter(k); }}>
        {letters.map(l => <Text key={l} style={[s.letter, { color: t.accent }]}>{l}</Text>)}
      </View>
    </GestureDetector>
  );
}

function Tag({ label, onDel, t }: { label: string; onDel: () => void; t: Tokens }) {
  return (
    <Pressable onPress={onDel} style={[s.tag, { backgroundColor: t.soft }]} accessibilityRole="button" accessibilityLabel={`Enlever le filtre ${label}`}>
      <Text style={[s.tagTxt, { color: t.text }]}>{label} ✕</Text>
    </Pressable>
  );
}

function Tabs({ tab, onChange, sort, t }: { tab: Tab; onChange: (v: Tab) => void; sort: Sort; t: Tokens }) {
  const TABS = tabsOf(sort);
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
  row2: { flexDirection: 'row', gap: space[2], paddingHorizontal: space[4], paddingVertical: space[3] },
  small: { flex: 1, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, borderWidth: 1.5, paddingHorizontal: space[2] },
  smallTxt: { fontSize: font.sm, fontWeight: '600' },
  row3: { paddingHorizontal: space[4], paddingBottom: space[3], minHeight: 44, justifyContent: 'center' },
  sortBox: { width: 36, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  sortHost: { width: 36, height: 34 },
  secHead: { paddingHorizontal: space[4], paddingTop: space[3], paddingBottom: space[1], borderBottomWidth: StyleSheet.hairlineWidth },
  secTxt: { fontSize: font.sm, fontWeight: '800' },
  letters: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 22, alignItems: 'center', justifyContent: 'center' },
  letter: { fontSize: 11, fontWeight: '700', lineHeight: 15 },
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
