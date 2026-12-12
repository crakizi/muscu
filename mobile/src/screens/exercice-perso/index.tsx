import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ExThumb } from '@/components/ex-thumb';
import { call, type CustomForm, type SalleMat, type SalleMatAdded, type SalleMatFound, type SalleMats } from '@/data/bridge';
import { type ExMedia, pickExMedia, setExMedia, useExMedia } from '@/data/exmedia';
import { type Eq, exSuggest, MUSCLE_GROUP, PARTS, type PickItem, type Stats } from '@/data/exsearch';
import { Pick } from '@/data/pick';
import { MuscleSheet, type MusSel } from '@/screens/ajout-exercice/muscle-sheet';
import { font, radius, space, type Tokens, useTokens } from '@/theme';

const EQS: [Eq, string][] = [['poulie', 'Poulie'], ['halteres', 'Haltères'], ['machine', 'Machine'], ['barre', 'Barre'], ['corps', 'Corps'], ['autre', 'Autre']];
const MTS: [string, string][] = [['wr', 'Poids × reps'], ['r', 'Reps seules'], ['lest', 'Lesté (+kg)'], ['assist', 'Assisté (−kg)'], ['time', 'Durée'], ['dist', 'Distance']];
const label = (muscles: string[]) => [...new Set(muscles.map(m => MUSCLE_GROUP[m]).filter(Boolean))].join(', ');

// Nouvel exercice / Modifier l'exercice (bloc Exercices, livraison 3a, maquette « exercice perso » B + C, Vuthy 29-30/11).
// Nom → l'app propose l'exercice le plus proche (« Ressemble à … ? Oui / Autre… / Non ») ; « Non » : muscle sur la silhouette.
// Matériel. « Plus d'options » replié : muscles secondaires, ce que je note, photo ou vidéo (sur l'appareil), note.
// Idées : Hevy (exercice perso avec photo / vidéo), StrengthLog (illimité) ; en mieux : le modèle reprend mannequin, muscles, repos.
// « Ma salle », § 18 (11/12, idée de Vuthy) : « Matériel · mes ajouts » avant la liste — le matériel que la personne a ajouté à sa salle ;
// l'exercice relié suit ensuite la case de ce matériel. « + Ajouter un matériel » : son nom (fenêtre iOS), puis ce que l'app connaît déjà.
export function CustomExercise({ id, q, add }: { id?: string; q?: string; add?: boolean }) {
  const t = useTokens('muscu');
  const [data, setData] = useState<{ items: PickItem[]; stats: Stats } | null>(null);
  const [name, setName] = useState(q || '');
  const [like, setLike] = useState<{ id: string; name: string } | null>(null);
  const [noLike, setNoLike] = useState(false); // « Non » à la proposition
  const [prim, setPrim] = useState<MusSel>(null);
  const [eq, setEq] = useState<Eq | null>(null);
  const [sec, setSec] = useState<string[]>([]); // ids de muscles (gardés tels quels si on n'y touche pas)
  const [secSet, setSecSet] = useState(false);
  const [like0, setLike0] = useState<string | null>(null); // modèle d'origine (modification)
  const [mt, setMt] = useState<string | null>(null); // null = comme le modèle (envoyé seulement si on le change)
  const [note, setNote] = useState('');
  const [more, setMore] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [media, setMedia] = useState<ExMedia | null | undefined>(undefined); // undefined = inchangée
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [mats, setMats] = useState<SalleMat[] | null>(null); // null = app web publiée plus ancienne : rien de plus à l'écran
  const [matSel, setMatSel] = useState<string[]>([]);
  const saved = useExMedia(id);
  const shown = media === undefined ? saved : media;

  useEffect(() => { call<{ items: PickItem[]; stats: Stats }>('exPick').then(setData).catch(() => setData({ items: [], stats: {} })); }, []);
  useEffect(() => { call<SalleMats>('mats', id || null).then(r => { if (r) { setMats(r.items); setMatSel(r.sel); } }).catch(() => {}); }, [id]);
  useEffect(() => {
    if (!id) return;
    call<CustomForm | null>('exForm', id).then(f => {
      if (!f) return;
      setName(f.name); setEq(f.eq as Eq); setMt(f.mt); setNote(f.note); setLike0(f.like);
      if (f.like) setLike({ id: f.like, name: f.likeName || '' }); else { setNoLike(true); setPrim({ key: 'p:perso', label: label(f.prim), muscles: f.prim }); }
      setSec(f.sec);
    }).catch(() => {});
  }, [id]);

  const byId = useMemo(() => Object.fromEntries((data?.items || []).map(x => [x.id, x])), [data]);
  const sug = useMemo(() => (data && !like && !noLike && !id ? exSuggest(data.items.filter(x => x.id !== id), name, data.stats) : null), [data, like, noLike, id, name]);
  const likeItem = like ? byId[like.id] : null;

  const chooseLike = (x: { id: string; name: string }) => { Haptics.selectionAsync(); setLike(x); setNoLike(false); setErr(''); const it = byId[x.id]; if (it && !eq) setEq(it.eq); };
  const other = () => { Pick.request(p => chooseLike(p)); router.push({ pathname: '/ajout-exercice', params: { pick: '1', not: id || '' } }); };
  const media0 = async () => { try { const m = await pickExMedia(); if (m) setMedia(m); } catch { Alert.alert('Galerie indisponible', 'Autorise l’accès aux photos dans les réglages de l’iPhone.'); } };

  // « + Ajouter un matériel » : on demande son nom ; si l'app connaît déjà un objet de ce nom (machine à mollets, belt squat…), on le propose
  // d'abord, avec ses exercices reliés tout seuls ; sinon on crée le sien. Il est coché dans le lieu du jour, et choisi pour cet exercice.
  const matDone = (r: SalleMatAdded | null) => {
    if (!r?.id) { Alert.alert('Matériel pas ajouté', r?.error || 'Impossible d’ajouter ce matériel.'); return; }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setMats(m => [{ id: r.id!, nom: r.nom || '' }, ...(m || []).filter(x => x.id !== r.id)]); setMatSel(a => [...a.filter(x => x !== r.id), r.id!]);
  };
  const matCreate = (nom: string, k?: string) => call<SalleMatAdded>('matAjout', k ? { k } : { nom, onglet: (eq || likeItem?.eq) === 'machine' || (eq || likeItem?.eq) === 'poulie' ? 'machines' : 'materiel' }).then(matDone).catch(() => matDone(null));
  const matAdd = () => Alert.prompt('Ajouter un matériel', 'Son nom : machine à mollets, belt squat… Tu pourras lui mettre une photo dans Profil › Ma salle.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Continuer', onPress: async (v?: string) => {
      const nom = (v || '').trim(); if (!nom) return;
      const f = await call<SalleMatFound>('matCherche', nom).catch(() => null);
      const deja = f?.deja.find(d => d.perso);
      if (deja) { setMatSel(a => [...a.filter(x => x !== deja.id), deja.id]); return; }      // déjà dans ses ajouts : on le choisit
      // ce nom est déjà une ligne de la liste de l'app (« Barre », « Vélo ») : rien à créer — « Créer « Barre » » était proposé et échouait toujours
      const base = f?.deja.find(d => !d.perso);
      if (base && !f?.connus.length) { Alert.alert(`« ${base.nom} » est déjà dans la liste`, 'Choisis-le dans « Matériel », juste en dessous.'); return; }
      if (!f?.connus.length) { matCreate(nom); return; }
      const opts = [...f.connus.map(c => `${c.nom} · ${c.n} exercice${c.n > 1 ? 's' : ''}`), ...(base ? [] : [`Créer « ${nom} »`]), 'Annuler'];
      ActionSheetIOS.showActionSheetWithOptions({ title: 'On connaît déjà', message: base ? `« ${base.nom} » est déjà dans la liste (« Matériel », juste en dessous). Sinon, ses exercices seront reliés tout seuls.` : 'Ses exercices seront reliés tout seuls.', options: opts, cancelButtonIndex: opts.length - 1 },
        i => { if (i < f.connus.length) matCreate(nom, f.connus[i].id); else if (i === f.connus.length && !base) matCreate(nom); });
    } },
  ], 'plain-text');

  const save = async () => {
    if (busy) return;
    const d: Record<string, unknown> = { id, name: name.trim(), like: like?.id || null, prim: prim?.muscles || [], eq: eq || likeItem?.eq || 'autre', note };
    if (mt) d.mt = mt;
    if (secSet || (id && (like?.id || null) === like0)) d.sec = sec; // muscles secondaires gardés tels quels si on n'y touche pas
    if (!d.name) { setErr('Donne un nom à l’exercice.'); return; }
    if (!d.like && !prim?.muscles.length) { setErr('Choisis un exercice proche, ou le muscle principal sur la silhouette.'); return; }
    setBusy(true);
    try {
      const r = await call<{ id?: string; error?: string }>('saveEx', d);
      if (!r?.id) { setErr(r?.error || 'Impossible d’enregistrer.'); setBusy(false); return; }
      if (media !== undefined) setExMedia(r.id, media);
      if (mats) await call('matLier', r.id, matSel).catch(() => {});
      if (add && !id) await call('addEx', r.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (add && !id) router.dismissAll(); else router.back();
    } catch { setErr('Impossible d’enregistrer.'); setBusy(false); }
  };

  const title = id ? 'Modifier l’exercice' : 'Nouvel exercice';
  const cta = id ? 'Enregistrer' : add ? 'Créer et ajouter à la séance' : 'Créer';
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.page }}>
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={s.top}>
          <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button"><Text style={[s.link, { color: t.accent }]}>Annuler</Text></Pressable>
          <Pressable onPress={save} hitSlop={10} accessibilityRole="button"><Text style={[s.link, { color: t.accent, fontWeight: '700' }]}>{id ? 'Enregistrer' : 'Créer'}</Text></Pressable>
        </View>
        <Text style={[s.title, { color: t.text }]} accessibilityRole="header">{title}</Text>

        <Card label="Nom" t={t}>
          <TextInput value={name} onChangeText={v => { setName(v); setErr(''); }} placeholder="Élévation latérale machine Panatta" placeholderTextColor={t.muted}
            autoFocus={!id && !q} style={[s.input, { color: t.text }]} accessibilityLabel="Nom de l'exercice" returnKeyType="done" />
        </Card>

        {/* proposition d'après le nom (choix B de Vuthy) */}
        {!!sug && (
          <View style={[s.sug, { backgroundColor: t.soft }]}>
            <Text style={[s.sugTxt, { color: t.text }]}>Ressemble à <Text style={{ fontWeight: '700' }}>{sug.name}</Text>{sug.anim ? ' 🎬' : ''} ?</Text>
            <View style={s.chips}>
              <Chip label="Oui" on onPress={() => chooseLike({ id: sug.id, name: sug.name })} t={t} />
              <Chip label="Autre…" onPress={other} t={t} />
              <Chip label="Non" onPress={() => { Haptics.selectionAsync(); setNoLike(true); }} t={t} />
            </View>
          </View>
        )}

        {like ? (
          <Card label="Ressemble à…" t={t}>
            <View style={s.likeRow}>
              <ExThumb uri={likeItem?.img} exId={like.id} t={t} size={48} />
              <View style={{ flex: 1 }}>
                <Text style={[s.likeName, { color: t.text }]}>{like.name}{likeItem?.anim ? ' 🎬' : ''}</Text>
                <Text style={[s.hint, { color: t.muted }]}>reprend son mannequin, ses muscles, son repos et ses variantes</Text>
              </View>
              <Pressable onPress={() => { setLike(null); setNoLike(true); }} hitSlop={10} accessibilityRole="button" accessibilityLabel="Retirer le modèle"><Text style={[s.x, { color: t.muted }]}>✕</Text></Pressable>
            </View>
            <Pressable onPress={other} accessibilityRole="button"><Text style={[s.small, { color: t.accent }]}>Changer ›</Text></Pressable>
          </Card>
        ) : (noLike || !sug) && (
          <>
            <Pressable onPress={other} accessibilityRole="button">
              <Card label="Ressemble à… (facultatif)" t={t}><Text style={[s.value, { color: t.muted }]}>Choisir un exercice proche ›</Text></Card>
            </Pressable>
            <Pressable onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel="Choisir le muscle principal sur la silhouette">
              <Card label="Muscle principal" t={t}>
                <View style={s.likeRow}>
                  <Text style={[s.value, { color: prim ? t.text : t.muted, flex: 1 }]}>{prim ? prim.label : 'Choisir'}</Text>
                  <Text style={[s.small, { color: t.accent }]}>Silhouette ›</Text>
                </View>
              </Card>
            </Pressable>
          </>
        )}

        {!!mats?.length && (
          <Card label="Matériel · mes ajouts" t={t}>
            <View style={s.chips}>{mats.map(m => { const on = matSel.includes(m.id);
              return <Chip key={m.id} label={m.nom} on={on} onPress={() => { Haptics.selectionAsync(); setMatSel(on ? matSel.filter(x => x !== m.id) : [...matSel, m.id]); }} t={t} />; })}</View>
          </Card>
        )}
        <Card label={mats?.length ? 'Matériel · la liste' : 'Matériel'} t={t}>
          <View style={s.chips}>{EQS.map(([k, l]) => <Chip key={k} label={l} on={(eq || likeItem?.eq) === k} onPress={() => { Haptics.selectionAsync(); setEq(k); }} t={t} />)}</View>
          {!!mats && <Pressable onPress={matAdd} hitSlop={8} accessibilityRole="button" style={s.matAdd}><Text style={[s.small, { color: t.accent }]}>+ Ajouter un matériel</Text></Pressable>}
        </Card>

        <Pressable onPress={() => setMore(!more)} style={[s.card, s.moreHead, { backgroundColor: t.card }]} accessibilityRole="button" accessibilityState={{ expanded: more }}>
          <Text style={[s.moreTxt, { color: t.text }]}>Plus d’options</Text>
          <Text style={[s.small, { color: t.muted }]}>{more ? '⌃' : 'muscles · ce que je note · photo ›'}</Text>
        </Pressable>
        {more && (
          <>
            <Card label="Muscles secondaires" t={t}>
              <View style={s.chips}>{Object.entries(PARTS).map(([g, ms]) => {
                const on = ms.some(m => sec.includes(m));
                return <Chip key={g} label={g} on={on} onPress={() => { setSecSet(true); setSec(on ? sec.filter(m => !ms.includes(m)) : [...sec, ...ms.filter(m => !sec.includes(m))]); }} t={t} />;
              })}</View>
            </Card>
            <Card label={mt ? 'Ce que je note' : 'Ce que je note (comme le modèle)'} t={t}>
              <View style={s.chips}>{MTS.map(([k, l]) => <Chip key={k} label={l} on={(mt || likeItem?.mt || 'wr') === k} onPress={() => { Haptics.selectionAsync(); setMt(k); }} t={t} />)}</View>
            </Card>
            <Card label="Photo ou vidéo (reste sur ce téléphone)" t={t}>
              {shown ? (
                <View style={s.likeRow}>
                  {shown.kind === 'photo'
                    ? <Image source={{ uri: shown.uri }} style={s.media} contentFit="cover" />
                    : <View style={[s.media, s.center, { backgroundColor: t.sunken }]}><SymbolView name="play.rectangle.fill" size={28} tintColor={t.muted} fallback={<Text>▶</Text>} /></View>}
                  <View style={{ flex: 1, gap: space[2] }}>
                    <Pressable onPress={media0} accessibilityRole="button"><Text style={[s.small, { color: t.accent }]}>Changer</Text></Pressable>
                    <Pressable onPress={() => setMedia(null)} accessibilityRole="button"><Text style={[s.small, { color: t.fn.err }]}>Retirer</Text></Pressable>
                  </View>
                </View>
              ) : (
                <Pressable onPress={media0} style={[s.dash, { borderColor: t.roles.soft }]} accessibilityRole="button">
                  <Text style={[s.small, { color: t.accent }]}>＋ Ajouter une photo ou une vidéo</Text>
                </Pressable>
              )}
            </Card>
            <Card label="Note" t={t}>
              <TextInput value={note} onChangeText={setNote} placeholder="Siège cran 4, prise neutre" placeholderTextColor={t.muted} multiline style={[s.input, { color: t.text }]} accessibilityLabel="Note" />
            </Card>
          </>
        )}

        {!!err && <Text style={[s.err, { color: t.fn.err }]} accessibilityLiveRegion="polite">{err}</Text>}
        <Pressable onPress={save} disabled={busy} style={[s.cta, { backgroundColor: t.action, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button">
          {busy ? <ActivityIndicator color={t.onAction} /> : <Text style={[s.ctaTxt, { color: t.onAction }]}>{cta}</Text>}
        </Pressable>
      </ScrollView>
      <MuscleSheet visible={sheet} sel={prim} onPick={m => { setPrim(m); setErr(''); }} onDone={() => setSheet(false)} doneLabel="Choisir ce muscle" t={t} />
    </KeyboardAvoidingView>
  );
}

function Card({ label: l, t, children }: { label: string; t: Tokens; children: React.ReactNode }) {
  return <View style={[s.card, { backgroundColor: t.card }]}><Text style={[s.label, { color: t.muted }]}>{l}</Text>{children}</View>;
}
function Chip({ label: l, on, onPress, t }: { label: string; on?: boolean; onPress: () => void; t: Tokens }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, { backgroundColor: on ? t.action : t.sunken }]} accessibilityRole="button" accessibilityState={{ selected: !!on }}>
      <Text style={[s.chipTxt, { color: on ? t.onAction : t.text }]}>{l}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { padding: space[4], paddingTop: space[5], gap: space[3], paddingBottom: space[6] * 2 },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  link: { fontSize: font.md, fontWeight: '600' },
  title: { fontSize: font.xxl, fontWeight: '800', marginBottom: space[1] },
  card: { borderRadius: radius.lg, paddingHorizontal: space[4], paddingVertical: space[3], gap: space[2] },
  label: { fontSize: font.sm, fontWeight: '600' },
  input: { fontSize: font.lg, paddingVertical: 2 },
  value: { fontSize: font.md },
  hint: { fontSize: font.sm },
  small: { fontSize: font.sm, fontWeight: '600' },
  matAdd: { alignSelf: 'flex-start', paddingVertical: space[2], marginTop: space[1] },
  sug: { borderRadius: radius.lg, padding: space[3], gap: space[2] },
  sugTxt: { fontSize: font.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: 7 },
  chipTxt: { fontSize: font.md, fontWeight: '600' },
  likeRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  likeName: { fontSize: font.md, fontWeight: '700' },
  x: { fontSize: font.lg, paddingHorizontal: 4 },
  moreHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  moreTxt: { fontSize: font.md, fontWeight: '700' },
  media: { width: 96, height: 72, borderRadius: radius.md },
  center: { alignItems: 'center', justifyContent: 'center' },
  dash: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center' },
  err: { fontSize: font.md, fontWeight: '600', textAlign: 'center' },
  cta: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', marginTop: space[2] },
  ctaTxt: { fontSize: font.lg, fontWeight: '700' },
});
