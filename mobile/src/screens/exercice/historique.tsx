import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { call, type ExAt, useWebVersion } from '@/data/bridge';
import {
  axisLabels, curve, exHistory, fmtHistDay, HC_PERS, hcCurve, hcDefaultPer, hcDeltaText, hcHasCurve, hcInfoText, hcMerge, hcMetLabel, hcMetrics, type HcMet, type HcPer,
  hcPRs, hcRepBest, hcValText, type HRaw,
} from '@/data/history';
import { fmtSet, fmtShort, type Mt } from '@/data/measure';
import { font, radius, space, type Tokens } from '@/theme';

const ARROW = { 1: '▲', 0: '＝', [-1]: '▼' } as const;
const SAID = { 1: 'mieux que la fois d’avant', 0: 'pareil que la fois d’avant', [-1]: 'moins bien que la fois d’avant' } as const;
const PER_SAID: Record<HcPer, string> = { '1M': '1 mois', '3M': '3 mois', '1A': '1 an', Tout: 'tout l’historique' };
const reps = (n: number) => `${n} rep${n > 1 ? 's' : ''}`;

// Onglet « Historique » de la fiche (option B, décidé avec Vuthy le 29/11), réorganisé au bloc 3, livraison C (maquette corrigée du
// 03/12, réponses de Vuthy) : 1. courbe (période 1M · 3M · 1A · Tout, mesure 1RM estimé · Charge max · Volume, valeur de la dernière
// séance et évolution, ⓘ) ; 2. records personnels (remplacent l'ancienne carte « Record ») ; 3. meilleure charge par nombre de reps
// (6 reps = 6 reps ou plus) ; 4. les 2 dernières séances avec ▲ ＝ ▼, puis « Toutes les séances › ». Même contenu que la fiche web
// (exHistHTML, dev/src/core.js) ; calculs communs : src/data/history.ts (hc…).
export function HistoriqueView({ at, t, dark }: { at: ExAt; t: Tokens; dark: boolean }) {
  const v = useWebVersion();
  const [d, setD] = useState<{ mt: Mt; bw: number; rows: HRaw[]; now: number } | null>(null);
  const [per, setPer] = useState<HcPer | null>(null);
  const [met, setMet] = useState<HcMet>('rm');
  const [info, setInfo] = useState(false);
  const [all, setAll] = useState(false);
  useEffect(() => {
    let live = true;
    call<{ mt: Mt; bw: number; rows: HRaw[] } | null>('exHist', at)
      // une ligne par séance, même si l'exercice y revient deux fois (relecture : hcMerge)
      .then(r => { if (live) setD({ mt: r?.mt ?? 'wr', bw: r?.bw ?? 75, rows: hcMerge(r?.rows || []), now: Date.now() }); })
      .catch(() => { if (live) setD({ mt: 'wr', bw: 75, rows: [], now: Date.now() }); });
    return () => { live = false; };
  }, [at, v]);

  const calc = useMemo(() => {
    if (!d || !d.rows.length) return null;
    const p = per ?? hcDefaultPer(d.rows, d.now), mets = hcMetrics(d.mt), m = mets.includes(met) ? met : 'rm';
    return { p, mets, m, k: hcCurve(d.rows, d.mt, d.bw, m, p, d.now), prs: hcPRs(d.rows, d.mt, d.bw, d.now), rb: hcRepBest(d.rows, d.mt), rows: exHistory(d.rows, d.mt, d.bw).rows,
      shown: hcHasCurve(d.rows, d.mt, d.bw) };
  }, [d, per, met]);
  // « Toutes les séances › » disparaît en dépliant : VoiceOver passe à la 3e séance (relecture)
  const third = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => { if (!all) return; const id = setTimeout(() => { if (third.current) AccessibilityInfo.sendAccessibilityEvent(third.current, 'focus'); }, 100); return () => clearTimeout(id); }, [all]);

  if (!d) return <ActivityIndicator style={{ marginTop: space[6] }} />;
  if (!calc) return <Text style={[s.empty, { color: t.muted }]}>Pas encore de séance pour cet exercice : ton historique commencera après ta première série.</Text>;
  const { mt } = d, { p, mets, m, k, prs, rb, rows, shown } = calc, label = hcMetLabel(m, mt), dl = hcDeltaText(k.delta, mt, m);
  const box = [s.box, { borderColor: t.line }];
  const gc = (g: 1 | 0 | -1) => g > 0 ? t.fn.ok : t.muted; // ▼ en gris, jamais en rouge (comme le web)
  const pick = <T,>(set: (x: T) => void, x: T) => { Haptics.selectionAsync(); set(x); };
  const span = p === 'Tout' ? 0 : p === '1M' ? 30 : p === '3M' ? 91 : 365, inPer = !span || d.rows.some(x => x.date >= d.now - span * 864e5);
  const ses = all ? rows : rows.slice(0, 2);
  const up = (k.delta ?? 0) > 0;
  return (
    <View style={{ gap: space[3] }}>
      {shown && <View style={box}>
        <View style={s.top}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Pressable onPress={() => setInfo(x => !x)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${label} : explication`} accessibilityState={{ expanded: info }}>
              <Text style={[s.small, { color: t.muted, fontWeight: '600' }]}>{label} ⓘ</Text>
            </Pressable>
            {k.cur != null && (
              <View style={s.big} accessible accessibilityLabel={`${label} : ${hcValText(k.cur, mt, m)} à la dernière séance${dl ? (dl === '＝' ? `, pareil sur ${PER_SAID[p]}` : `, ${up ? 'en hausse' : 'en baisse'} de ${dl.slice(2)} sur ${PER_SAID[p]}`) : ''}`}>
                <Text style={[s.bigVal, { color: t.text }]}>{hcValText(k.cur, mt, m)}</Text>
                {!!dl && <Text style={[s.delta, { color: up ? t.fn.ok : t.muted }]}>{dl}</Text>}
              </View>
            )}
          </View>
          <View style={[s.chips, { flexWrap: 'nowrap' }]}>
            {HC_PERS.map(x => <Chip key={x} on={x === p} label={x} said={`${x}, ${PER_SAID[x]}, période`} onPress={() => pick(setPer, x)} t={t} />)}
          </View>
        </View>
        {info && <Text style={[s.xs, { color: t.muted, lineHeight: 17, marginTop: space[2] }]}>{hcInfoText(m, mt)}</Text>}
        {mets.length > 1 && (
          <View style={[s.chips, { marginTop: space[2] }]}>
            {mets.map(x => <Chip key={x} on={x === m} label={hcMetLabel(x, mt)} said={`${hcMetLabel(x, mt)}, mesure de la courbe`} onPress={() => pick(setMet, x)} t={t} />)}
          </View>
        )}
        {k.pts.length
          ? <Curve pts={k.pts} label={label} unit={x => hcValText(x, mt, m)} t={t} />
          : <Text style={[s.small, { color: t.muted, marginTop: space[3] }]}>{inPer ? 'Rien à tracer pour cette mesure sur cette période.' : `Pas de séance sur ${p === '1A' ? 'la dernière année' : p === '1M' ? 'le dernier mois' : 'les 3 derniers mois'} : choisis « Tout ».`}</Text>}
      </View>}

      {prs.length > 0 && (
        <View style={box}>
          <Text style={[s.h3, { color: t.text }]} accessibilityRole="header">Records personnels</Text>
          {prs.map((x, i) => <Row key={x.k} first={i === 0} l={x.label} v={x.val} n={x.note} t={t} />)}
        </View>
      )}

      {rb.length > 0 && (
        <View style={box}>
          <Text style={[s.h3, { color: t.text }]} accessibilityRole="header">Meilleure charge par nombre de reps</Text>
          <Text style={[s.xs, { color: t.muted }]}>La plus lourde pour ce nombre de reps ou plus.</Text>
          {rb.map((x, i) => <Row key={x.n} first={i === 0} l={reps(x.n)} extra={x.one ? '(vrai 1RM)' : ''} v={x.val} n={x.isNew ? 'nouveau' : ''} t={t}
            said={`${reps(x.n)}${x.n > 1 ? ' ou plus' : ''}${x.one ? ', vrai 1RM' : ''} : ${x.val}${x.isNew ? ', nouveau à la dernière séance' : ''}`} />)}
        </View>
      )}

      <View style={box}>
        <Text style={[s.h3, { color: t.text }]} accessibilityRole="header">Séances</Text>
        {ses.map((r, i) => (
          <View key={`${r.date}-${i}`} ref={i === 2 ? third : undefined} style={[s.row, { borderColor: t.line }, i === 0 && { borderTopWidth: 0 }]} accessible
            accessibilityLabel={`${fmtHistDay(r.date)}${r.imp ? ', importée' : ''} : ${r.sets.map(x => fmtSet(x, mt)).join(', ')}${r.g != null ? `, ${SAID[r.g]}` : ''}`}>
            <Text style={[s.day, { color: t.text }]}>{fmtHistDay(r.date)}{r.imp && <Text style={[s.xs, { color: t.muted }]}>{'  '}importée</Text>}</Text>
            <Text style={[s.sets, { color: t.text }]}>
              {r.sets.map(x => fmtShort(x, mt)).join(' · ')}
              {r.g != null && <Text style={{ color: gc(r.g) }}>{'  '}{ARROW[r.g]}</Text>}
            </Text>
          </View>
        ))}
        {!all && rows.length > 2 && (
          <Pressable onPress={() => setAll(true)} hitSlop={8} accessibilityRole="button" style={{ paddingTop: space[3] }}>
            <Text style={[s.link, { color: dark ? t.text : t.accent }]}>Toutes les séances ({rows.length}) ›</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

// pastille de période ou de mesure (comme la maquette) ; la choisie en couleur d'action
function Chip({ on, label, said, onPress, t }: { on: boolean; label: string; said?: string; onPress: () => void; t: Tokens }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} style={[s.chip, { backgroundColor: on ? t.action : t.sunken }]} accessibilityRole="button"
      accessibilityLabel={said ?? label} accessibilityState={{ selected: on }}>
      <Text style={[s.chipTxt, { color: on ? t.onAction : t.text }]}>{label}</Text>
    </Pressable>
  );
}

// ligne « Charge max   130 kg  × 1 » : le nom, la valeur en gras, la précision en gris
function Row({ l, extra, v, n, first, said, t }: { l: string; extra?: string; v: string; n: string; first: boolean; said?: string; t: Tokens }) {
  return (
    <View style={[s.prRow, { borderColor: t.line }, first && { borderTopWidth: 0 }]} accessible accessibilityLabel={said ?? `${l} : ${v}${n ? `, ${n}` : ''}`}>
      <Text style={[s.prL, { color: t.text }]} numberOfLines={2}>{l}{!!extra && <Text style={[s.xs, { color: t.muted, fontWeight: '600' }]}>{'  '}{extra}</Text>}</Text>
      <Text style={[s.prV, { color: t.text }]}>{v}</Text>
      <Text style={[s.prN, { color: t.muted }]}>{n}</Text>
    </View>
  );
}

// courbe : le temps réel en abscisse, un point par séance de la période (le dernier plus gros), la 1re et la dernière date en bas
function Curve({ pts, label, unit, t }: { pts: { date: number; v: number }[]; label: string; unit: (v: number) => string; t: Tokens }) {
  const [w, setW] = useState(0);
  const H = 110, c = curve(pts.map(p => ({ date: p.date, rm: p.v })), w, H), ax = c ? axisLabels(c.t0, c.t1) : ['', ''];
  return (
    <View onLayout={e => setW(Math.round(e.nativeEvent.layout.width))} style={{ height: H + 22, marginTop: space[2] }} accessible
      accessibilityLabel={c ? `${label} : de ${unit(c.lo)} à ${unit(c.hi)}, ${pts.length} séance${pts.length > 1 ? 's' : ''}` : label}>
      {c && (
        <>
          <Svg width={w} height={H}>
            <Path d={c.d} stroke={t.accent} strokeWidth={2.2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            {pts.length <= 40 && c.xy.slice(0, -1).map((q, i) => <Circle key={i} cx={q.x} cy={q.y} r={2.6} fill={t.accent} />)}
            <Circle cx={c.last.x} cy={c.last.y} r={4} fill={t.accent} />
          </Svg>
          <View style={s.axis}>
            <Text style={[s.xs, { color: t.muted }]}>{ax[0]}</Text>
            <Text style={[s.xs, { color: t.muted }]}>{ax[1]}</Text>
          </View>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  empty: { fontSize: font.md, lineHeight: 22, marginTop: space[3] },
  box: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space[4], paddingVertical: space[3] },
  // les pastilles de période restent à droite, à la même place quelle que soit la valeur (relecture) : la valeur passe à la ligne
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space[2] },
  big: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  bigVal: { fontSize: font.xxl, fontWeight: '800', fontVariant: ['tabular-nums'] },
  delta: { fontSize: font.sm, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: radius.pill, paddingHorizontal: 11, minHeight: 32, justifyContent: 'center' },
  chipTxt: { fontSize: font.sm, fontWeight: '600' },
  h3: { fontSize: font.md, fontWeight: '700', marginBottom: 2 },
  prRow: { flexDirection: 'row', alignItems: 'baseline', gap: space[2], paddingVertical: space[3], borderTopWidth: StyleSheet.hairlineWidth },
  // grand texte : le nom garde au moins 40 % de la ligne, la valeur et la précision passent à la ligne (relecture)
  prL: { flex: 1, minWidth: '40%', fontSize: font.md, fontWeight: '600' },
  prV: { flexShrink: 1, textAlign: 'right', fontSize: font.md, fontWeight: '700', fontVariant: ['tabular-nums'] },
  prN: { flexShrink: 1, minWidth: 56, fontSize: font.xs },
  small: { fontSize: font.sm },
  xs: { fontSize: font.xs },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderTopWidth: StyleSheet.hairlineWidth },
  day: { fontSize: font.md, fontWeight: '500' },
  sets: { flex: 1, textAlign: 'right', fontSize: font.md, fontVariant: ['tabular-nums'] },
  link: { fontSize: font.md, fontWeight: '700' },
});
