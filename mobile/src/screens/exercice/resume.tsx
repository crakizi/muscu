import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { BodyViewer } from '@/components/body-viewer';
import { call, type ExAt, type ExSheet, useSeance, useWebVersion, type Variant } from '@/data/bridge';
import { setExMedia } from '@/data/exmedia';
import { fmtHistDay, hcMerge, type HRaw } from '@/data/history';
import { isWorkSet, type MSet, sugM, sugPillM } from '@/data/measure';
import { recSet } from '@/data/records-live';
import { nextGoal, realRests, withRir } from '@/data/seance-extra';
import { sugPill } from '@/data/sug';
import { BlockTitle, GroupTitle, MusclesLines } from '@/screens/exercice/parts';
import { RangeRow } from '@/screens/exercice/reps';
import { ReposRow } from '@/screens/exercice/repos';
import { SugPill } from '@/screens/seance/sug-pill';
import { font, radius, space, type Tokens } from '@/theme';

const EQ_ORDER: Variant['eq'][] = ['libre', 'machine', 'poulie'];

// Onglet « Résumé » de la fiche exercice (idée d'une autre appli « Summary », à notre sauce ; maquettes validées par Vuthy le 06/12) :
// 1. « Pour ta séance » : la variante (+ « Changer » = l'ancienne liste Variantes), le repos, les reps visées ;
//    hors séance (fiche ouverte depuis l'aperçu) le même bloc s'appelle « Réglages » et les variantes sont seulement affichées ;
// 2. « La dernière fois » : les séries de la dernière fois en une ligne (sans l'échauffement) + la charge conseillée du jour ;
// 3. les muscles (principal / secondaires) et le mannequin animé ;
// 4. en bas : « Remplacer… » (C6, 09/12 : remplace « Pas envie »), « Lier en superset », et pour un exercice perso « Modifier l'exercice » / « Supprimer » (rouge = supprimer).
export function ResumeView({ x, at, i, live, t, dark, show3d, onRefus }: {
  x: ExSheet; at: ExAt; i: number; live: boolean; t: Tokens; dark: boolean; show3d: boolean; onRefus: () => void;
}) {
  const v = useWebVersion();
  const { vm } = useSeance(); const lx = live ? vm?.live?.ex ?? [] : [], me = lx[i];
  // hors séance : la dernière séance vient de l'historique (même source que l'onglet Historique ; une ligne par séance : hcMerge)
  const [past, setPast] = useState<{ date: number; sets: MSet[] } | null | undefined>(undefined); // undefined : pas encore lu
  useEffect(() => {
    if (live) return;
    let on = true;
    call<{ rows: HRaw[] } | null>('exHist', at)
      .then(r => { if (!on) return; const row = hcMerge(r?.rows || [])[0]; setPast(row ? { date: row.date, sets: row.sets } : null); })
      .catch(() => { if (on) setPast(null); });
    return () => { on = false; };
  }, [at, live, v]);

  const mt = (live ? me?.mt : undefined) ?? x.mt ?? 'wr';
  // en séance : la dernière fois complète (colonne PRÉCÉDENT de la séance), sinon les séries de travail de la dernière fois
  const last: { date: number; sets: MSet[] } | null = live ? (me?.prev ?? me?.last ?? null) : past ?? null;
  const work = (last?.sets ?? []).filter(isWorkSet), known = live ? !!me : past !== undefined; // pas de « Pas encore de séance » avant de savoir
  // charge conseillée : le même conseil que la séance (poids × reps : sugPill ; autres types de mesure : sugPillM)
  const pill = live && me && !me.cd?.off ? (mt === 'wr' ? sugPill(me.sug) : sugPillM(sugM(mt, me.last?.sets ?? null, me.rr, vm?.inc ?? 2.5), mt)) : null;

  const rirOf = (z: MSet) => (z as { rir?: number | null }).rir ?? null;
  const goal = live && me ? nextGoal(me.hint, me.sets) : null, rests = live && me ? realRests(me.sets) : [];
  const today = [
    ...(goal ? [goal] : []),
    ...(live && me && vm?.live?.light ? [`Séance légère : ${me.planN ? `${me.planN} série${me.planN > 1 ? 's' : ''}` : 'environ moitié moins de séries'} sans forcer, 3 reps en réserve`] : []),
    ...(rests.length ? [`Repos réels entre tes séries : ${rests.join(' · ')}`] : []),
  ];

  // « Lier en superset » (bloc 2, livraison C) : choisir un exercice déjà dans la séance, sans recherche ; « Délier » pour annuler
  const superset = () => {
    if (me?.ss) { call('ssUnlink', i).then(() => router.back()).catch(() => {}); return; }
    const L = lx.map((e, j) => ({ e, j })).filter(({ e, j }) => j !== i && !e.hidden && !e.dropped && !e.swapped);
    if (!L.length) { Alert.alert('Superset', 'Aucun autre exercice dans la séance.'); return; }
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Lier en superset avec…', message: 'On enchaîne les deux ; le repos se lance après le dernier.', options: [...L.map(({ e }) => e.name + (e.ss ? `  (superset ${e.ss})` : '')), 'Annuler'], cancelButtonIndex: L.length },
      k => { if (k < L.length) call('ssLink', i, L[k].j).then(() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); router.back(); }).catch(() => {}); });
  };
  const del = () => Alert.alert(`Supprimer « ${x.name} » ?`, 'Il disparaît de la recherche et des programmes. Tes séances passées le gardent.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: async () => { try { await call('delEx', x.id); setExMedia(x.id, null); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); router.back(); } catch {} } }]);

  // actions du bas : 2 en séance (+ 2 pour un exercice perso), dans un seul bloc
  const acts: { k: string; label: string; a11y?: string; danger?: boolean; on: () => void }[] = [];
  if (live) acts.push({ k: 'refus', label: '⇄  Remplacer…', a11y: 'Remplacer cet exercice : voir les remplaçants conseillés', on: onRefus });
  if (live && vm?.caps?.ss) acts.push({ k: 'ss', label: me?.ss ? `⛓  Délier (superset ${me.ss})` : '⛓  Lier en superset', a11y: me?.ss ? 'Délier le superset' : 'Lier en superset avec un exercice de la séance', on: superset });
  if (x.custom) {
    acts.push({ k: 'edit', label: 'Modifier l’exercice', on: () => router.push({ pathname: '/exercice-perso', params: { id: x.id } }) });
    acts.push({ k: 'del', label: 'Supprimer', a11y: `Supprimer l’exercice ${x.name}`, danger: true, on: del });
  }

  return (
    <View style={{ gap: space[3] }}>
      <GroupTitle label={live ? 'Pour ta séance' : 'Réglages'} t={t} />
      {!!x.variants.length && <VariantBlock x={x} i={i} live={live} t={t} dark={dark} />}
      <ReposRow key={x.id} at={at} sec={x.rest} t={t} />
      {/* fourchette de reps : sans objet en durée / distance (livraison 3b) */}
      {mt !== 'time' && mt !== 'dist' && <RangeRow key={`rr-${x.id}`} at={at} rr={x.rr ?? [6, 8]} t={t} />}

      <View style={[s.block, { backgroundColor: t.page }]}>
        <BlockTitle label="La dernière fois" right={last && work.length ? fmtHistDay(last.date) : undefined} t={t} />
        {work.length
          ? <Text style={[s.sets, { color: t.text }]} accessibilityLabel={`La dernière fois, ${fmtHistDay(last!.date)} : ${work.map(z => recSet(z, mt) + (rirOf(z) != null ? `, RIR ${rirOf(z)}` : '')).join(', ')}`}>{work.map(z => withRir(recSet(z, mt), { rir: rirOf(z) })).join(' · ')}</Text>
          : known && <Text style={[s.small, { color: t.muted }]}>Pas encore de séance avec cet exercice.</Text>}
        {work.some(z => rirOf(z) != null) && <Text style={[s.small, { color: t.muted }]}>@ : répétitions gardées en réserve (RIR)</Text>}
        {!!pill && <SugPill pill={pill} t={t} />}
      </View>

      {/* ce que la carte web montre en plus (17/12) : rangé ici, la carte de la séance reste épurée */}
      {!!today.length && (
        <View style={[s.block, { backgroundColor: t.page }]}>
          <BlockTitle label="Aujourd’hui" t={t} />
          {today.map(x => <Text key={x} style={[s.small, { color: t.text, marginTop: space[1] }]}>{x}</Text>)}
        </View>
      )}

      <View style={[s.block, { backgroundColor: t.page }]}>
        <BlockTitle label="Muscles" t={t} />
        <MusclesLines x={x} t={t} />
        {!!x.likeName && <Text style={[s.small, { color: t.muted, marginTop: space[1] }]}>Ressemble à {x.likeName} (mannequin, muscles et variantes repris)</Text>}
        {!!x.note && <Text style={[s.small, { color: t.text, marginTop: space[1] }]}>📝 {x.note}</Text>}
        {/* le mannequin n'est pas chargé pendant que l'onglet Instructions montre le sien (un seul 3D à la fois) */}
        {show3d && <View style={{ marginTop: space[3] }}><BodyViewer p={{ prim: x.prim, sec: x.sec, focus: x.focus, pat: x.pat, view: x.view }} t={t} dark={dark} height={260} /></View>}
      </View>

      {!!acts.length && (
        <View style={[s.list, { backgroundColor: t.page }]}>
          {acts.map((a, k) => (
            <Pressable key={a.k} onPress={a.on} style={[s.act, k > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }]} accessibilityRole="button" accessibilityLabel={a.a11y ?? a.label}>
              <Text style={[s.actTxt, { color: a.danger ? t.fn.err : t.text }]}>{a.label}</Text>
              {!a.danger && <Text style={[s.chev, { color: t.muted }]}>›</Text>}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

// « Variante » : celle d'aujourd'hui + « Changer » qui déplie la liste (poids libre / machine / poulie, « Prendre ») ;
// hors séance « Voir » : liste seulement affichée (choix de Vuthy, 29/11)
function VariantBlock({ x, i, live, t, dark }: { x: ExSheet; i: number; live: boolean; t: Tokens; dark: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const cur = x.variants.find(va => va.current);
  const pill = { backgroundColor: dark ? t.sunken : t.soft }, pillTxt = { color: dark ? t.accent : t.roles.hero };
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
    <View style={[s.block, { backgroundColor: t.page }]}>
      <View style={s.varHead}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[s.label, { color: t.muted }]}>Variante</Text>
          <Text style={[s.vName, { color: t.text }]}>{cur?.name ?? x.name}</Text>
          {!!cur && <Text style={[s.vDesc, { color: t.muted }]}>{x.eq[cur.eq] || cur.eq}</Text>}
        </View>
        <Pressable onPress={() => { Haptics.selectionAsync(); setOpen(!open); }} hitSlop={6} style={[s.take, pill]} accessibilityRole="button" accessibilityState={{ expanded: open }}
          accessibilityLabel={open ? 'Fermer la liste des variantes' : live ? 'Changer de variante' : 'Voir les variantes'}>
          <Text style={[s.takeTxt, pillTxt]}>{open ? 'Fermer' : live ? 'Changer' : 'Voir'}</Text>
        </Pressable>
      </View>
      {open && (
        <View>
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
                    : live && <Pressable onPress={() => take(va)} disabled={busy} hitSlop={6} style={[s.take, pill, { opacity: busy ? 0.6 : 1 }]} accessibilityRole="button" accessibilityLabel={`Prendre la variante ${va.name}`}>
                        <Text style={[s.takeTxt, pillTxt]}>Prendre</Text>
                      </Pressable>}
                </View>
              ))}
            </View>
          ))}
          {/* la case « Garder pour mes prochaines séances » est remplacée par la question de fin de séance (livraison 5) */}
          <Text style={[s.small, { color: t.muted, marginTop: space[3] }]}>
            {live ? 'À la fin de la séance, on te demandera si tu la gardes pour les prochaines fois.' : 'Pour changer de variante, fais-le pendant la séance.'}
          </Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  block: { borderRadius: radius.lg, padding: space[4] },
  sets: { fontSize: font.lg, fontWeight: '600', lineHeight: 24, fontVariant: ['tabular-nums'] },
  small: { fontSize: font.sm, lineHeight: 19 },
  varHead: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  label: { fontSize: font.sm, fontWeight: '600' },
  eq: { fontSize: font.xs, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderBottomWidth: StyleSheet.hairlineWidth },
  vName: { fontSize: font.md, fontWeight: '600' },
  vDesc: { fontSize: font.sm, marginTop: 2 },
  cur: { fontSize: font.sm, fontWeight: '600' },
  take: { borderRadius: radius.pill, paddingHorizontal: space[4], minHeight: 36, justifyContent: 'center' },
  takeTxt: { fontSize: font.sm, fontWeight: '700' },
  list: { borderRadius: radius.lg, paddingHorizontal: space[4] },
  act: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 50 },
  actTxt: { fontSize: font.lg, fontWeight: '600' },
  chev: { fontSize: font.lg },
});
