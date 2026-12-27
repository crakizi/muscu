import { Host, Picker, Text as SText } from '@expo/ui/swift-ui';
import { pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Ring, RingText } from '@/components/ring';
import { ScreenHeader } from '@/components/screen-header';
import { call, showWebTab } from '@/data/bridge';
import { nestOil } from '@/data/huile';
import { favDefaultName, moreMenu, parseWeightU, weightMsg, weightShown, type WeightInfo } from '@/data/journal';
import { dayLabel, type DayData, type Entry, r0, useDay, useReview } from '@/data/nutrition';
import { canNextWeek, weekCells, weekGo } from '@/data/week-strip';
import { WeekReview } from '@/screens/nutrition/bilan';
import { SuLine } from '@/screens/nutrition/complements';
import { EcartOffer, EcartPlan } from '@/screens/nutrition/ecart';
import { usePillSpace } from '@/screens/seance/live-pill';
import { font, radius, space, useTokens, type Tokens } from '@/theme';

// Écran Nutrition natif (étape 3) : un but = voir ce qu'il reste à manger et ajouter un aliment.
// Visible : jour, anneaux « restant », ce qui a été mangé, « Ajouter ». Lot L5 (18/12) : la pastille du jour s'ouvre (type du jour) ;
// « Plus » : Copier hier, Noter mon poids, Enregistrer en favori, Profil nutrition, puis la version complète (IA « que manger ensuite »,
// micro-nutriments…), encore dans l'app web. Favoris et ajout rapide : dans « Ajouter ». Calculs : ceux du web (pont).
const goCopy = (k: string) => router.push({ pathname: '/copier-jour', params: { k } });
export function Nutrition() {
  const t = useTokens('nutrition');
  const [k, setK] = useState<string | null>(null);
  const { data, err } = useDay(k);
  const key = data?.k || k;
  const review = useReview(!!data && data.k === data.today); // bilan du lundi (lot L4) : seulement sur la page d'aujourd'hui, comme le web
  const lift = usePillSpace(); // séance en cours réduite : le bouton « + Ajouter un aliment » passe au-dessus de sa pastille (06/12)
  const more = () => {
    if (!data) return;
    const items = moreMenu(data);
    ActionSheetIOS.showActionSheetWithOptions({ options: [...items.map(x => x.label), 'Annuler'], cancelButtonIndex: items.length }, i => {
      const it = items[i]; if (!it) return;
      if (it.key === 'copy') goCopy(data.k);
      if (it.key === 'weight') askWeight(data.k);
      if (it.key === 'fav') askFav(data);
      if (it.key === 'profile') router.push('/profil-nutrition');
      if (it.key === 'web') showWebTab('today', key);
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      {!data ? (
        <View style={{ flex: 1 }}><ScreenHeader title="Nutrition" t={t} /><View style={s.center}>{err ? <Text style={{ color: t.muted }}>{err}</Text> : <ActivityIndicator />}</View></View>
      ) : (
        <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={[s.list, { paddingTop: 0, paddingBottom: 100 + lift }]}>
          <View style={{ marginHorizontal: -space[4] }}><ScreenHeader title={dayLabel(data.k, data.today)} t={t} action="Plus" onAction={more} /></View>
          <NutSeg t={t} />
          <WeekStrip data={data} t={t} onPick={setK} />
          <DayBar data={data} t={t} onToday={() => setK(data.today)} onType={data.l5 ? () => router.push({ pathname: '/type-jour', params: { k: data.k } }) : undefined} />
          {data.ec?.offer && <EcartOffer o={data.ec.offer} t={t} />}
          <Hero data={data} t={t} />
          {data.ec?.plan && <EcartPlan p={data.ec.plan} t={t} />}
          {review && <WeekReview d={review} t={t} />}
          {data.su && <SuLine key={data.k} d={data.su} t={t} />}
          <Eaten data={data} t={t} />
          <Pressable onPress={() => showWebTab('today', data.k, 'besoins')} style={[s.card, s.needs, { backgroundColor: t.card }]} accessibilityRole="button" accessibilityLabel="Mes besoins du jour">
            <Text style={[s.needsTxt, { color: t.text }]}>📊 Mes besoins du jour</Text>
            <Text style={[s.needsTxt, { color: t.muted }]} aria-hidden>›</Text>
          </Pressable>
        </ScrollView>
      )}
      {data && (
        <Pressable onPress={() => router.push({ pathname: '/ajout', params: { k: data.k } })} style={[s.add, { bottom: space[3] + lift, backgroundColor: t.action }]} accessibilityRole="button" accessibilityLabel="Ajouter un aliment">
          <Text style={[s.addTxt, { color: t.onAction }]}>+ Ajouter un aliment</Text>
        </Pressable>
      )}
    </View>
  );
}

// « Journal | Cuisine » (bloc 2, 01/12) : la Cuisine est dans Nutrition ; elle reste la page web tant qu'elle n'est pas refaite en natif.
// L'app web retient le dernier côté vu (le bouton Nutrition de la barre y revient).
function NutSeg({ t }: { t: Tokens }) {
  const go = (v: string) => { if (v !== 'fridge') return; Haptics.selectionAsync(); showWebTab('fridge'); };
  if (Platform.OS === 'ios') return (
    <Host matchContents={{ vertical: true }} style={{ alignSelf: 'stretch', marginBottom: space[3] }}>
      <Picker selection="today" onSelectionChange={(v: string) => go(v)} modifiers={[pickerStyle('segmented')]}>
        <SText modifiers={[tag('today')]}>Journal</SText>
        <SText modifiers={[tag('fridge')]}>Cuisine</SText>
      </Picker>
    </Host>
  );
  return (
    <View style={[s.seg, { backgroundColor: t.sunken }]}>
      <View style={[s.segOn, { backgroundColor: t.card }]}><Text style={[s.pillTxt, { color: t.text }]}>Journal</Text></View>
      <Pressable onPress={() => go('fridge')} style={s.segOff} accessibilityRole="button"><Text style={[s.pillTxt, { color: t.text }]}>Cuisine</Text></Pressable>
    </View>
  );
}

// Poids du jour (lot L5) : fenêtre iOS avec le clavier des chiffres (mêmes règles que le web : au réveil, à jeun ; vide = effacer)
function askWeight(k: string) {
  call<WeightInfo>('weight', k).then(W => Alert.prompt(k === W.today ? 'Poids du jour' : 'Poids', weightMsg(W), [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Enregistrer', onPress: (v?: string) => {
      const r = parseWeightU(String(v ?? ''), W.u, W.w); // livres : Profil › Unités (20/12)
      if (!r.ok) { Alert.alert('Poids', W.u === 'lb' ? 'Indique un poids entre 66 et 660 lb (ex. 176,4).' : 'Indique un poids entre 30 et 300 kg (ex. 80,2).'); return; }
      call<boolean>('setWeight', k, r.w, r.exact).then(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {});
    } }], 'plain-text', weightShown(W.w, W.u), 'decimal-pad')).catch(() => {});
}
// Enregistrer la journée en favori (lot L5) : nom proposé = le repas si tout est dans le même, sinon « Ma journée »
function askFav(data: DayData) {
  Alert.prompt('Enregistrer en favori', `${data.entries.length} aliment${data.entries.length > 1 ? 's' : ''} · ${r0(data.totals.kcal)} kcal. Tu le retrouveras dans « Ajouter » › « ★ Favoris ».`, [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Enregistrer', onPress: (v?: string) => { call<boolean>('favSave', data.k, String(v ?? '').trim() || favDefaultName(data.entries), null).then(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {}); } },
  ], 'plain-text', favDefaultName(data.entries));
}

// Bande des jours (19/12, « pareil que le web », weekStripHTML de dev/src/ui.js) : semaine du lundi au dimanche, toucher un jour l'ouvre,
// ‹ › = semaine d'avant / d'après (jusqu'à la fin de la semaine prochaine), aujourd'hui entouré, repères ✓ • ○ sous le chiffre.
// Elle remplace les flèches « jour d'avant / jour d'après » de la pastille (V279, à valider). Règles et dates : data/week-strip.ts (testé).
function WeekStrip({ data, t, onPick }: { data: DayData; t: Tokens; onPick: (k: string) => void }) {
  const go = (k: string) => { if (k === data.k) return; Haptics.selectionAsync(); onPick(k); };
  const next = canNextWeek(data.k, data.today);
  return (
    <View style={s.week}>
      <Pressable onPress={() => go(weekGo(data.k, -1, data.today))} style={s.weekNav} hitSlop={6} accessibilityRole="button" accessibilityLabel="Semaine précédente">
        <Text style={[s.dayArrow, { color: t.accent }]}>‹</Text>
      </Pressable>
      {weekCells(data.k, data.today, data.wk).map(c => (
        <Pressable key={c.k} onPress={() => go(c.k)} disabled={c.dis}
          style={[s.wd, { backgroundColor: c.on ? t.action : t.card, borderColor: c.today ? t.accent : 'transparent', opacity: c.dis ? 0.3 : c.fut && !c.on ? 0.75 : 1 }]}
          accessibilityRole="button" accessibilityState={{ selected: c.on, disabled: c.dis }} accessibilityLabel={c.label}>
          <Text style={[s.wdLetter, { color: c.on ? t.onAction : t.muted }]}>{c.letter}</Text>
          <Text style={[s.wdNum, { color: c.on ? t.onAction : t.text }]}>{c.num}</Text>
          <Text style={[s.wdMark, { color: c.on ? t.onAction : t.accent }]}>{c.mark}</Text>
        </Pressable>
      ))}
      <Pressable onPress={() => go(weekGo(data.k, 1, data.today))} disabled={!next} style={[s.weekNav, { opacity: next ? 1 : 0.3 }]} hitSlop={6}
        accessibilityRole="button" accessibilityState={{ disabled: !next }} accessibilityLabel="Semaine suivante">
        <Text style={[s.dayArrow, { color: t.accent }]}>›</Text>
      </Pressable>
    </View>
  );
}

function DayBar({ data, t, onToday, onType }: { data: DayData; t: Tokens; onToday: () => void; onType?: () => void }) {
  return (
    <View style={s.dayBar}>
      <Pressable onPress={onType} disabled={!onType} style={[s.pill, { backgroundColor: t.card }]} accessibilityRole={onType ? 'button' : undefined}
        accessibilityLabel={`Jour ${data.type.label.toLowerCase()}, ${data.type.src}`} accessibilityHint={onType ? 'Changer le type du jour' : undefined}>
        <Text style={[s.pillTxt, { color: t.text }]} numberOfLines={1}>{data.type.emoji} Jour {data.type.label.toLowerCase()} <Text style={{ color: t.muted }}>· {data.type.src}</Text>{onType ? <Text style={{ color: t.muted }}> ▾</Text> : null}</Text>
      </Pressable>
      {data.k !== data.today && <Pressable onPress={onToday} style={[s.dayBtn, { backgroundColor: t.card, paddingHorizontal: space[3] }]} accessibilityRole="button"><Text style={[s.pillTxt, { color: t.accent }]}>Aujourd’hui</Text></Pressable>}
    </View>
  );
}

// Carte principale (profonde) : kcal restantes + protéines, glucides, lipides
function Hero({ data, t }: { data: DayData; t: Tokens }) {
  const dark = t.page === '#0F1114';
  const on = t.onHero, sub = dark ? t.muted : '#FFFFFFBF', track = dark ? '#FFFFFF1A' : '#FFFFFF24';
  const mac = dark ? { p: t.fn.p, c: t.fn.c, f: t.fn.f } : { p: '#AFC0FF', c: '#F4C77A', f: '#D4BDF7' };
  const left = data.targets.kcal - data.totals.kcal;
  const M = (lab: string, v: number, goal: number, col: string) => {
    const l = goal - v;
    return (
      <View style={s.mac} key={lab} accessibilityLabel={`${lab} : ${r0(v)} sur ${r0(goal)} grammes`}>
        <Ring size={62} value={v} max={goal} color={col} track={track}>
          <Text style={[s.macVal, { color: on }]}>{l >= 0 ? r0(l) : '+' + r0(-l)}<Text style={s.macU}> g</Text></Text>
        </Ring>
        <Text style={[s.macLab, { color: on }]}><Text style={{ color: col }}>● </Text>{lab}</Text>
        <Text style={[s.macSub, { color: sub }]}>{r0(v)} / {r0(goal)} g</Text>
      </View>
    );
  };
  return (
    <View style={[s.hero, { backgroundColor: t.hero }]}>
      <View style={s.heroTop}>
        <Ring size={128} value={data.totals.kcal} max={data.targets.kcal} color={dark ? t.accent : t.roles.pastel} track={track}>
          <RingText big={String(r0(Math.abs(left)))} small={left >= 0 ? 'kcal restantes' : 'kcal en plus'} color={on} sub={sub} />
        </Ring>
        <View style={{ flex: 1, gap: space[1] }}>
          <Text style={[s.heroSub, { color: sub }]}>{r0(data.totals.kcal)} / {r0(data.targets.kcal)} kcal</Text>
          <View style={s.macs}>{M('Protéines', data.totals.p, data.targets.p, mac.p)}{M('Glucides', data.totals.c, data.targets.c, mac.c)}{M('Lipides', data.totals.f, data.targets.f, mac.f)}</View>
        </View>
      </View>
      {!!data.ec?.line && <Text style={[s.ecLine, { color: on }]}>{data.ec.line}</Text>}
    </View>
  );
}

function Eaten({ data, t }: { data: DayData; t: Tokens }) {
  const groups = ['', ...data.meals].map(m => ({ m, list: data.entries.filter(e => (e.meal || '') === m).sort((a, b) => (b.t || 0) - (a.t || 0)) })).filter(g => g.list.length);
  // huile de cuisson (19/12) : modifiable et effaçable seule ; « Supprimer » sur l'aliment efface aussi son huile (pont « del »)
  const tapOil = (e: Entry) => ActionSheetIOS.showActionSheetWithOptions(
    { title: e.oilTxt || e.name, options: ['Changer l’huile', 'Supprimer', 'Annuler'], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
    i => {
      if (i === 0) router.push({ pathname: '/huile', params: { k: data.k, id: e.id } });
      if (i === 1) { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); call('del', data.k, e.id).catch(() => {}); }
    });
  const tap = (e: Entry) => e.oilTxt ? tapOil(e) : ActionSheetIOS.showActionSheetWithOptions(
    { title: `${e.name} · ${r0(e.g)} g`, options: ['Changer la quantité', 'Supprimer', 'Annuler'], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
    i => {
      if (i === 0) Alert.prompt('Quantité (g)', e.name, [{ text: 'Annuler', style: 'cancel' }, { text: 'OK', onPress: (v?: string) => { const g = parseFloat(String(v).replace(',', '.')); if (g > 0) call('grams', data.k, e.id, g).catch(() => {}); } }], 'plain-text', String(r0(e.g)), 'decimal-pad');
      if (i === 1) { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); call('del', data.k, e.id).catch(() => {}); }
    });
  return (
    <View style={[s.card, { backgroundColor: t.card }]}>
      <Text style={[s.cardTitle, { color: t.text }]}>Mangé <Text style={{ color: t.muted, fontWeight: '400' }}>{r0(data.totals.kcal)} kcal</Text></Text>
      {!groups.length && <Text style={[s.empty, { color: t.muted }]}>{data.k > data.today ? 'Jour à venir : tu peux déjà prévoir tes repas.' : 'Rien pour l’instant.'}</Text>}
      {!groups.length && !!data.prev?.n && (
        <Pressable onPress={() => goCopy(data.k)} style={[s.same, { backgroundColor: t.soft }]} accessibilityRole="button">
          <Text style={[s.sameTxt, { color: t.roles.hero }]}>↺ Même chose qu’hier ({r0(data.prev.kcal)} kcal)</Text>
        </Pressable>
      )}
      {groups.map(g => (
        <View key={g.m || 'none'}>
          {groups.length > 1 || g.m ? <Text style={[s.meal, { color: t.accent }]}>{g.m || 'Sans repas'}</Text> : null}
          {nestOil(g.list).map(({ e, oil }, i, rows) => oil ? (
            <Pressable key={e.id} onPress={() => tap(e)} style={[s.oilRow, { borderColor: rows[i + 1]?.oil ? 'transparent' : t.line }]} accessibilityLabel={`${e.oilTxt}, ${r0(e.kcal)} kilocalories. Toucher pour modifier`}>
              <Text style={[s.oilTxt, { color: t.muted }]} numberOfLines={1}><Text aria-hidden>↳ </Text>{e.ico} {e.oilTxt}</Text>
              <Text style={[s.oilK, { color: t.muted }]}>{r0(e.kcal)}</Text>
            </Pressable>
          ) : (
            <Pressable key={e.id} onPress={() => tap(e)} style={[s.row, { borderColor: rows[i + 1]?.oil ? 'transparent' : t.line }]} accessibilityLabel={`${e.name}, ${e.quick ? 'ajout rapide' : `${r0(e.g)} grammes`}, ${r0(e.kcal)} kilocalories. Toucher pour modifier`}>
              <View style={{ flex: 1 }}>
                <Text style={[s.rowName, { color: t.text }]} numberOfLines={1}>{e.oilTxt ? `${e.ico} ${e.oilTxt}` : e.name}</Text>
                <Text style={[s.rowSub, { color: t.muted }]}>{e.quick ? 'ajout rapide' : `${r0(e.g)} g`} · P {r0(e.p)} · G {r0(e.c)} · L {r0(e.f)}</Text>
              </View>
              <Text style={[s.rowKcal, { color: t.text }]}>{r0(e.kcal)}</Text>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  seg: { flexDirection: 'row', borderRadius: radius.md, padding: 3, marginBottom: space[3] },
  segOn: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: radius.sm },
  segOff: { flex: 1, alignItems: 'center', paddingVertical: 7 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: space[4], gap: space[3] },
  dayBar: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  dayBtn: { borderRadius: radius.pill, paddingHorizontal: space[4], paddingVertical: space[2] },
  dayArrow: { fontSize: 20, fontWeight: '600' },
  week: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  weekNav: { paddingHorizontal: 4, paddingVertical: space[2] },
  wd: { flex: 1, minWidth: 0, alignItems: 'center', gap: 1, paddingVertical: 6, borderRadius: radius.md, borderCurve: 'continuous', borderWidth: 2 },
  wdLetter: { fontSize: 11, fontWeight: '600' },
  wdNum: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  wdMark: { fontSize: 11, height: 14, lineHeight: 14 },
  pill: { flex: 1, borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2] + 2, alignItems: 'center' },
  pillTxt: { fontSize: font.sm, fontWeight: '600' },
  hero: { borderRadius: radius.lg, padding: space[4] },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  heroSub: { fontSize: font.xs, textAlign: 'center' },
  ecLine: { fontSize: font.sm, fontWeight: '600', textAlign: 'center', marginTop: space[3], fontVariant: ['tabular-nums'] }, // lisser un écart (19/12)
  macs: { flexDirection: 'row', justifyContent: 'space-between' },
  mac: { alignItems: 'center', flex: 1, gap: 2 },
  macVal: { fontSize: 14, fontWeight: '700' },
  macU: { fontSize: 10, fontWeight: '400' },
  macLab: { fontSize: 11, fontWeight: '600' },
  macSub: { fontSize: 10 },
  card: { borderRadius: radius.lg, padding: space[4] },
  cardTitle: { fontSize: font.lg, fontWeight: '700', marginBottom: space[1] },
  empty: { fontSize: font.sm, paddingVertical: space[2] },
  needs: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48, paddingVertical: space[3] },
  needsTxt: { fontSize: font.md, fontWeight: '600' },
  same: { borderRadius: radius.md, paddingVertical: space[3], alignItems: 'center', marginTop: space[1] },
  sameTxt: { fontSize: font.sm, fontWeight: '700' },
  meal: { fontSize: font.xs, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderBottomWidth: StyleSheet.hairlineWidth },
  rowName: { fontSize: font.md, fontWeight: '500' },
  rowSub: { fontSize: font.xs, marginTop: 2 },
  rowKcal: { fontSize: font.md, fontWeight: '700', fontVariant: ['tabular-nums'] },
  oilRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingLeft: space[3], paddingTop: 0, paddingBottom: space[3], marginTop: -space[2], borderBottomWidth: StyleSheet.hairlineWidth },
  oilTxt: { flex: 1, fontSize: font.sm },
  oilK: { fontSize: font.sm, fontWeight: '600', fontVariant: ['tabular-nums'] },
  add: { position: 'absolute', left: space[4], right: space[4], borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  addTxt: { fontSize: font.lg, fontWeight: '700' },
});
