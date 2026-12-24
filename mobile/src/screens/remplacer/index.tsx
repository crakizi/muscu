import { Button as SButton, Host, Menu, Picker, Text as SText } from '@expo/ui/swift-ui';
import { pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ExThumb } from '@/components/ex-thumb';
import { type Alt, call, echecFen, type Replace, type SalleDec, showWeb, showWebTab } from '@/data/bridge';
import { EQ_PILLS, type Eq, eqOf, exSearch, GROUPS, MUSCLE_GROUP, type PickItem, type Stats } from '@/data/exsearch';
import { font, radius, space, type Tokens, useTokens } from '@/theme';

// « Remplacer » (C6, maquette validée par Vuthy le 06/12 et le 09/12) : ouvert par « Remplacer… » du menu ⋯ de l'exercice (C5)
// ou par la ligne « ⚠ Peut charger ton épaule » (4c). En haut : photo + « Remplacer » + nom, Annuler ; juste dessous : Chercher,
// Matériel ▾, Muscle ▾ ; la bande « On tient compte de ton épaule · Modifier » ; « 🩹 J'ai mal à… » fermée par défaut (4A) ;
// Suggestions / Récents / Tous ; le 1er des suggestions porte « conseillé · raison » ; en bas « ⚠ Peuvent charger ton épaule »
// (grisés mais prenables). Pas de « Juste aujourd'hui / Pour de bon » : la fenêtre de fin de séance demande si on garde le changement.
// Idées : Hevy (Replace exercise, zones à risque), Alpha (menu ⋯), Fitbod (intensité) ; à notre sauce : la raison du conseil et
// la douleur notée en 2 touches sans quitter la séance. Règles : dev/src/conseil.js et douleurs.js (par le pont).
type Tab = 'sug' | 'recent' | 'all';
const TABS: [Tab, string][] = [['sug', 'Suggestions'], ['recent', 'Récents'], ['all', 'Tous']];
type Extra = Record<string, { line: string; risk: string | null }>;
// « Tout afficher » (option B choisie par Vuthy le 10/12, idée d'Alpha Progression « 64 similaires · Tout afficher ») : sous les onglets, la
// ligne « 2 dans ta salle · Tout afficher › » ; un toucher ajoute dessous les exercices proches hors de sa salle (« pas dans ta salle »),
// classés avec les mêmes règles ; « Ta salle seulement › » revient. Le choix est gardé d'un remplacement à l'autre tant que l'app reste ouverte.
let showAll = false;

// onCancel : « Annuler » quand la fenêtre a pris la place de la fiche (retour à la fiche) ; sinon Annuler ferme.
// pop : fenêtres à fermer quand on a fini (2 = ouverte par-dessus la fiche : la fiche se ferme aussi ; « Annuler » revient à la fiche).
export function ReplaceSheet({ i, onCancel, pop = 1 }: { i: number; onCancel?: () => void; pop?: number }) {
  const t = useTokens('muscu');
  const [v, setV] = useState<Replace | null>(null);
  const [pick, setPick] = useState<{ items: PickItem[]; stats: Stats } | null>(null);
  const [q, setQ] = useState('');
  const [eq, setEq] = useState<Eq | null>(null);
  const [mus, setMus] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('sug');
  const [hurt, setHurt] = useState(false);
  const [ask, setAsk] = useState<string | null>(null); // zone en attente d'accord (1re fois)
  const [undo, setUndo] = useState<string | null>(null);
  useEffect(() => { if (!undo) return; const id = setTimeout(() => setUndo(null), 6000); return () => clearTimeout(id); }, [undo]); // « Annuler » visible 6 s, puis la barre s’efface (elle cachait une ligne de la liste)
  // « Ma salle », lot E (11/12) : la ligne « Pas cette machine ici ? Décocher › » ; dec = ce qu'on vient de décocher (bandeau « Annuler »)
  const [dec, setDec] = useState<SalleDec | null>(null);
  const [extra, setExtra] = useState<Extra>({});
  const [busy, setBusy] = useState(false);
  // exercices écartés (« Ne plus me le proposer ») : un lien discret en bas des suggestions, « Remettre » comme dans le Profil du web (17/12)
  const [out, setOut] = useState<{ id: string; name: string }[]>([]);
  const loadOut = useCallback(() => { call<{ id: string; name: string }[]>('banned').then(setOut).catch(() => {}); }, []);
  useEffect(loadOut, [loadOut]);
  const unban = () => ActionSheetIOS.showActionSheetWithOptions({ title: 'Exercices écartés', message: 'Touche un exercice pour qu’il soit de nouveau proposé.', options: [...out.map(x => `Remettre ${x.name}`), 'Annuler'], cancelButtonIndex: out.length },
    k => { if (k < out.length) call('unban', out[k].id).then(() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); loadOut(); load(); }).catch(echecFen); });
  const [all, setAll] = useState(showAll);
  const done = () => { if (pop > 1 && router.canDismiss()) router.dismiss(pop); else router.back(); };
  const load = useCallback(() => call<Replace | null>('replace', i, all).then(setV).catch(() => {}), [i, all]);
  // « Ma salle », lot C : au tout premier « Remplacer… », la question du lieu (feuilles de l'app web) passe d'abord ; la fenêtre se ferme,
  // la page web s'affiche avec la question, puis Remplacer se rouvre tout seul (pont : salleAsk → « open remplacer »)
  const [asked, setAsked] = useState(false);
  useEffect(() => { let off = false;
    call<boolean>('salleDue').catch(() => false).then(d => { if (off) return; if (!d) { setAsked(true); return; }
      done(); setTimeout(() => { showWeb(); call('salleAsk', i).catch(() => {}); }, 350); });
    return () => { off = true; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); call<{ items: PickItem[]; stats: Stats }>('exPick').then(setPick).catch(() => setPick({ items: [], stats: {} })); }, [load]);

  const dq = useDeferredValue(q);
  const searching = !!dq.trim() || !!eq || !!mus;
  const list = useMemo(() => {
    if (!pick || !v || (!searching && tab === 'sug')) return [];
    const muscles = mus ? GROUPS.find(g => g.key === mus)?.muscles || null : null, mode = searching ? 'all' : tab === 'recent' ? 'recent' : 'all';
    const inW = new Set(v.inW || [v.id]);
    let L = exSearch(pick.items, { q: dq, eq, mus: muscles, tab: mode }, pick.stats).filter(x => !inW.has(x.id));
    if (mode === 'recent') L = L.filter(x => pick.stats[x.id]);
    return L.slice(0, 40);
  }, [pick, v, dq, eq, mus, tab, searching]);
  useEffect(() => { const ids = list.map(x => x.id).filter(id => !extra[id]); if (ids.length) call<Extra>('replaceRows', i, ids).then(r => setExtra(e => ({ ...e, ...r }))).catch(() => {}); }, [list]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!v || !asked) return <View style={[s.center, { backgroundColor: t.card }]}><ActivityIndicator /></View>;

  const take = (a: { id: string; name: string }) => {
    const go = async () => {
      setBusy(true);
      try { await call('replaceTake', i, a.id); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); done(); }
      catch (e) { setBusy(false); Alert.alert('Ça n’a pas marché', e instanceof Error ? e.message : String(e)); }
    };
    if (!v.sets) { go(); return; }
    Alert.alert(v.sets > 1 ? `Tes ${v.sets} séries de ${v.name} restent notées.` : `Ta série de ${v.name} reste notée.`, `On continue avec ${a.name} ?`,
      [{ text: 'Annuler', style: 'cancel' }, { text: 'Continuer', onPress: go }]);
  };
  const addPain = async (zone: string) => {
    setAsk(null); setHurt(false);
    const p = await call('painAdd', zone, 2, 'seance').catch(() => { echecFen(); return null; });
    if (p) { Haptics.selectionAsync(); setUndo(zone); setExtra({}); load(); }
  };
  const onZone = (zone: string) => { if (v.agreed) addPain(zone); else setAsk(zone); };
  const agree = async () => { const z = ask; await call('painAgree').catch(echecFen); if (z) addPain(z); };
  const cancelPain = async () => { const z = undo; setUndo(null); if (z) { await call('painRemove', z).catch(echecFen); setExtra({}); load(); } };
  const uncheck = async () => { const d = v.dec; if (!d) return; const r = await call<SalleDec | null>('salleDec', d.id).catch(() => { echecFen(); return null; });
    if (r) { Haptics.selectionAsync(); setDec(r); setExtra({}); load(); } };
  const recheck = async () => { const d = dec; setDec(null); if (d) { await call('salleUndo', d).catch(echecFen); setExtra({}); load(); } };
  const pains = (add?: boolean) => { done(); setTimeout(() => { showWebTab('profile'); call('painsPage', !!add).catch(() => {}); }, 350); };

  const zoneName = (z: string) => v.hurt.find(h => h.zone === z)?.pill || z;
  const have = new Set(v.pains.map(p => p.zone));
  const toggleAll = () => { Haptics.selectionAsync(); showAll = !all; setAll(!all); };
  const rowsSug: { k: string; a: Alt; dim?: boolean; head?: string }[] = [
    ...v.sug.map(a => ({ k: 's' + a.id, a })),
    ...(all ? v.out || [] : []).map(a => ({ k: 'o' + a.id, a })),
    ...v.risky.map((a, n) => ({ k: 'r' + a.id, a, dim: true, head: n === 0 ? '⚠ ' + v.riskTitle.toUpperCase() : undefined })),
  ];
  const rowsList = searching || tab !== 'sug'
    ? list.map(x => ({ k: 'l' + x.id, a: { id: x.id, name: x.name, img: x.img, line: extra[x.id]?.line || [MUSCLE_GROUP[x.prim[0]] || '', EQ_PILLS.find(p => p.key === eqOf(x))?.label || ''].filter(Boolean).join(' · '), why: null, risk: extra[x.id]?.risk || null } as Alt }))
    : rowsSug;
  const empty = searching ? 'Aucun exercice. Enlève un filtre ou change la recherche.' : tab === 'recent' ? 'Pas encore d’exercice récent.'
    : v.gym == null ? `Aucun autre exercice de ta salle pour ces muscles${v.risky.length ? ' qui ménage ta douleur' : ''}. Cherche dans « Tous ».`
    : all ? 'Aucun exercice proche. Cherche dans « Tous ».' : `${v.txt?.vide || 'Aucun autre exercice de ta salle pour ces muscles'}${v.risky.length ? ' qui ménage ta douleur' : ''}. Touche « Tout afficher ».`;

  const header = (
    <View style={{ gap: space[2] }}>
      <View style={s.head}>
        <ExThumb size={44} uri={v.img} exId={v.id} t={t} />
        <View style={{ flex: 1 }}>
          <Text style={[s.small, { color: t.muted }]}>Remplacer</Text>
          <Text style={[s.title, { color: t.text }]} numberOfLines={2}>{v.name}</Text>
        </View>
        <Pressable onPress={() => (onCancel ? onCancel() : router.back())} hitSlop={10} accessibilityRole="button"><Text style={[s.link, { color: t.accent }]}>Annuler</Text></Pressable>
      </View>
      <View style={s.ctl}>
        <TextInput value={q} onChangeText={setQ} placeholder="🔍 Chercher" placeholderTextColor={t.muted} autoCorrect={false} clearButtonMode="while-editing"
          style={[s.search, { backgroundColor: t.sunken, color: t.text }]} accessibilityLabel="Chercher un exercice" />
        <Host matchContents seedColor={eq ? t.accent : t.text}>
          <Menu label={<SText>{(eq ? EQ_PILLS.find(p => p.key === eq)?.label : 'Matériel') + ' ▾'}</SText>}>
            <SButton label="Tout le matériel" onPress={() => setEq(null)} />
            {EQ_PILLS.filter(p => p.key !== 'autre').map(p => <SButton key={p.key} label={p.label} systemImage={eq === p.key ? 'checkmark' : undefined} onPress={() => setEq(p.key)} />)}
          </Menu>
        </Host>
        <Host matchContents seedColor={mus ? t.accent : t.text}>
          <Menu label={<SText>{(mus ? GROUPS.find(g => g.key === mus)?.label : 'Muscle') + ' ▾'}</SText>}>
            <SButton label="Tous les muscles" onPress={() => setMus(null)} />
            {GROUPS.map(g => <SButton key={g.key} label={g.label} systemImage={mus === g.key ? 'checkmark' : undefined} onPress={() => setMus(g.key)} />)}
          </Menu>
        </Host>
      </View>
      {v.pains.length > 0 && (
        <View style={[s.band, { backgroundColor: t.fn.warnFill + '26' }]}>
          <Text style={[s.small, { color: t.fn.warn, flex: 1 }]}>🩹 On tient compte de {v.pains.map(p => p.ton).join(' et ')}</Text>
          <Pressable onPress={() => pains()} hitSlop={8} accessibilityRole="button"><Text style={[s.small, s.b, { color: t.fn.warn }]}>Modifier</Text></Pressable>
        </View>
      )}
      {!v.old && (ask ? (
        <View style={[s.askBox, { backgroundColor: t.sunken }]}>
          <Text style={[s.body, s.b, { color: t.text }]}>On enregistre cette douleur dans ton compte pour adapter tes exercices. D’accord ?</Text>
          <Text style={[s.small, { color: t.muted }]}>Donnée de santé : seulement dans ton compte, jamais partagée. Pas un avis médical.</Text>
          <View style={s.askRow}>
            <Pressable onPress={() => setAsk(null)} style={[s.btn, { backgroundColor: t.card }]} accessibilityRole="button"><Text style={[s.body, s.b, { color: t.text }]}>Non merci</Text></Pressable>
            <Pressable onPress={agree} style={[s.btn, { backgroundColor: t.action }]} accessibilityRole="button"><Text style={[s.body, s.b, { color: t.onAction }]}>D’accord</Text></Pressable>
          </View>
        </View>
      ) : hurt ? (
        <View style={[s.hurt, { backgroundColor: t.fn.warnFill + '1F', borderColor: t.fn.warnFill + '66' }]}>
          <View style={s.hurtHead}>
            <Text style={[s.small, s.b, { color: t.fn.warn }]}>🩹 J’ai mal à…</Text>
            <Pressable onPress={() => setHurt(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Fermer"><Text style={{ color: t.muted }}>✕</Text></Pressable>
          </View>
          <View style={s.pills}>
            {v.hurt.filter(z => !have.has(z.zone)).map(z => (
              <Pressable key={z.zone} onPress={() => onZone(z.zone)} style={[s.pill, { backgroundColor: t.card }]} accessibilityRole="button"><Text style={[s.body, { color: t.text }]}>{z.pill}</Text></Pressable>
            ))}
            <Pressable onPress={() => pains(true)} style={[s.pill, { backgroundColor: t.card }]} accessibilityRole="button"><Text style={[s.body, { color: t.text }]}>Autre…</Text></Pressable>
          </View>
        </View>
      ) : (
        <Pressable onPress={() => setHurt(true)} style={[s.hurt, s.hurtClosed, { borderColor: t.fn.warnFill + '80' }]} accessibilityRole="button" accessibilityState={{ expanded: false }}>
          <Text style={[s.small, s.b, { color: t.fn.warn }]}>🩹 J’ai mal à…</Text>
        </Pressable>
      ))}
      {!searching && (
        <Host matchContents={{ vertical: true }} style={{ alignSelf: 'stretch' }}>
          <Picker selection={tab} onSelectionChange={(k: string) => { Haptics.selectionAsync(); setTab(k as Tab); }} modifiers={[pickerStyle('segmented')]}>
            {TABS.map(([k, l]) => <SText key={k} modifiers={[tag(k)]}>{l}</SText>)}
          </Picker>
        </Host>
      )}
      {!searching && tab === 'sug' && v.gym != null && (
        <View style={s.gym}>
          <Text style={[s.small, { color: t.muted, flex: 1 }]}>{all ? 'Tous les exercices proches' : v.txt?.bar || (v.gym ? `${v.gym} dans ta salle` : 'Aucun dans ta salle')}</Text>
          <Pressable onPress={toggleAll} hitSlop={12} accessibilityRole="button" accessibilityState={{ selected: all }}>
            <Text style={[s.small, s.b, { color: t.text }]}>{all ? v.txt?.seul || 'Ta salle seulement ›' : 'Tout afficher ›'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.card }}>
      <FlatList data={rowsList} keyExtractor={r => r.k} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.wrap, (!!v.dec || !!dec) && { paddingBottom: 110 }]} ListHeaderComponent={header}
        ListEmptyComponent={<Text style={[s.body, { color: t.muted, textAlign: 'center', marginTop: space[4] }]}>{empty}</Text>}
        ListFooterComponent={!searching && tab === 'sug' && out.length ? (
          <Pressable onPress={unban} style={s.outs} accessibilityRole="button"><Text style={[s.small, { color: t.muted }]}>{out.length} exercice{out.length > 1 ? 's' : ''} écarté{out.length > 1 ? 's' : ''} · Remettre ›</Text></Pressable>) : undefined}
        renderItem={({ item: r }) => <AltRow r={r} t={t} busy={busy} onTake={take} />} />
      {/* collé en bas de la fenêtre (cahier § 8.6) : la ligne, ou le bandeau « Annuler » juste après avoir décoché */}
      {!!dec && !undo && (
        <View style={[s.foot, { backgroundColor: t.card }]}>
          <View style={[s.dec, { backgroundColor: t.hero }]} accessibilityLiveRegion="polite">
            <Text style={[s.body, { color: t.onHero, flex: 1 }]}>« {dec.nom} » décoché {dec.lieuTxt}.</Text>
            <Pressable onPress={recheck} hitSlop={10} accessibilityRole="button"><Text style={[s.body, s.b, { color: t.onHero, textDecorationLine: 'underline' }]}>Annuler</Text></Pressable>
          </View>
        </View>
      )}
      {!!v.dec && !dec && !undo && (
        <View style={[s.foot, { backgroundColor: t.card }]}>
          <View style={[s.dec, { backgroundColor: t.sunken }]}>
            <Text style={[s.body, { color: t.text, flex: 1 }]}><Text style={s.b}>{v.dec.q}</Text> {v.dec.t}</Text>
            <Pressable onPress={uncheck} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Décocher ${v.dec.nom}`}><Text style={[s.body, s.b, { color: t.accent }]}>Décocher ›</Text></Pressable>
          </View>
        </View>
      )}
      {!!undo && (
        <View style={[s.toast, { backgroundColor: t.hero }]}>
          <Text style={[s.body, { color: t.onHero, flex: 1 }]}>{zoneName(undo)} ajouté{['epaule', 'hanche', 'cheville'].includes(undo) ? 'e' : ''} à Mes douleurs</Text>
          <Pressable onPress={cancelPain} hitSlop={10} accessibilityRole="button"><Text style={[s.body, s.b, { color: t.onHero, textDecorationLine: 'underline' }]}>Annuler</Text></Pressable>
        </View>
      )}
    </View>
  );
}

function AltRow({ r, t, busy, onTake }: { r: { a: Alt; dim?: boolean; head?: string }; t: Tokens; busy: boolean; onTake: (a: Alt) => void }) {
  const a = r.a;
  return (
    <View>
      {!!r.head && <Text style={[s.small, s.b, { color: t.fn.warn, marginTop: space[3], letterSpacing: 0.3 }]}>{r.head}</Text>}
      <View style={[s.row, { borderBottomColor: t.line }]}>
        <View style={{ opacity: r.dim ? 0.5 : 1 }}><ExThumb size={48} uri={a.img} exId={a.id} t={t} /></View>
        <View style={{ flex: 1, gap: 2, opacity: r.dim ? 0.6 : 1 }}>
          <Text style={[s.name, { color: t.text }]}>{a.name}</Text>
          {!!a.line && <Text style={[s.small, { color: t.muted }]}>{a.line}</Text>}
          {a.why != null && <View style={[s.tag, { backgroundColor: t.soft }]}><Text style={[s.tagTxt, { color: t.accent }]}>conseillé{a.why ? ` · ${a.why}` : ''}</Text></View>}
          {!!a.risk && !r.dim && <Text style={[s.small, { color: t.fn.warn }]}>⚠ peut charger {a.risk}</Text>}
        </View>
        <Pressable onPress={() => onTake(a)} disabled={busy} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Prendre ${a.name}`}>
          <Text style={[s.take, { color: t.accent, opacity: busy ? 0.5 : r.dim ? 0.7 : 1 }]}>Prendre</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  outs: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: space[2] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  wrap: { padding: space[4], paddingTop: space[5], paddingBottom: space[6] * 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  title: { fontSize: font.lg, fontWeight: '700' },
  link: { fontSize: font.md, fontWeight: '600' },
  ctl: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  search: { flex: 1, borderRadius: radius.md, paddingHorizontal: space[3], paddingVertical: 9, fontSize: font.md },
  band: { flexDirection: 'row', alignItems: 'center', gap: space[2], borderRadius: radius.md, paddingHorizontal: space[3], paddingVertical: space[2] },
  hurt: { borderRadius: radius.md, borderWidth: 1, paddingHorizontal: space[3], paddingVertical: space[2], gap: space[2] },
  hurtClosed: { borderStyle: 'dashed' },
  hurtHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  gym: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[1], paddingTop: space[1] },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  pill: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: 7 },
  askBox: { borderRadius: radius.md, padding: space[3], gap: space[1] },
  askRow: { flexDirection: 'row', gap: space[2], marginTop: space[2] },
  btn: { flex: 1, borderRadius: radius.md, paddingVertical: space[2], alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderBottomWidth: StyleSheet.hairlineWidth },
  name: { fontSize: font.md, fontWeight: '600' },
  body: { fontSize: font.md },
  small: { fontSize: font.sm },
  b: { fontWeight: '700' },
  tag: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: space[2], paddingVertical: 2, marginTop: 2 },
  tagTxt: { fontSize: font.xs, fontWeight: '700' },
  take: { fontSize: font.md, fontWeight: '700' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space[4], paddingTop: space[2], paddingBottom: space[6] },
  dec: { borderRadius: radius.md, padding: space[3], flexDirection: 'row', alignItems: 'center', gap: space[3] },
  toast: { position: 'absolute', left: space[4], right: space[4], bottom: space[6], borderRadius: radius.md, padding: space[3], flexDirection: 'row', alignItems: 'center', gap: space[2] },
});
