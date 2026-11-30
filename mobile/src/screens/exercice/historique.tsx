import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { call, type ExAt, useWebVersion } from '@/data/bridge';
import { axisLabels, curve, exHistory, fmtHistDay, type HInfo, type HRaw } from '@/data/history';
import { curveLabel, fmtSet, fmtShort, type Mt, recordNote, scoreUnit } from '@/data/measure';
import { font, radius, space, type Tokens } from '@/theme';

const ARROW = { 1: '▲', 0: '＝', [-1]: '▼' } as const;
const SAID = { 1: 'mieux que la fois d’avant', 0: 'pareil que la fois d’avant', [-1]: 'moins bien que la fois d’avant' } as const;

// Onglet « Historique » de la fiche (option B, décidé avec Vuthy le 29/11) : carte Record, courbe du 1RM estimé
// sur tout l'historique, puis toutes les séances de cet exercice (la variante a le sien), avec ▲ ＝ ▼ vs la fois d'avant.
// Types de mesure (livraison 3b, 30/11) : record, courbe et séances suivent ce qu'on note (meilleur temps, reps, km…).
export function HistoriqueView({ at, t, dark }: { at: ExAt; t: Tokens; dark: boolean }) {
  const v = useWebVersion();
  const [h, setH] = useState<HInfo | null>(null);
  const [mt, setMt] = useState<Mt>('wr');
  useEffect(() => {
    let live = true;
    call<{ mt: Mt; bw: number; rows: HRaw[] } | null>('exHist', at).then(r => { if (!live) return; setMt(r?.mt ?? 'wr'); setH(exHistory(r?.rows || [], r?.mt ?? 'wr', r?.bw ?? 75)); })
      .catch(() => { if (live) setH(exHistory([])); });
    return () => { live = false; };
  }, [at, v]);

  if (!h) return <ActivityIndicator style={{ marginTop: space[6] }} />;
  if (!h.best) return <Text style={[s.empty, { color: t.muted }]}>Pas encore de séance pour cet exercice : ton historique commencera après ta première série.</Text>;
  const b = h.best, note = recordNote(b.rm, mt);
  const gc = (g: 1 | 0 | -1) => g > 0 ? t.fn.ok : g < 0 ? t.fn.err : t.muted;
  return (
    <View style={{ gap: space[3] }}>
      <View style={[s.rec, { backgroundColor: dark ? t.sunken : t.soft }]} accessible accessibilityLabel={`Record : ${fmtSet(b, mt)}${note ? ', ' + note : ''}, le ${fmtHistDay(b.date)}`}>
        <Text style={[s.small, { color: t.muted }]}>Record</Text>
        <Text style={[s.recVal, { color: t.text }]}>{fmtSet(b, mt)}</Text>
        <Text style={[s.small, { color: t.muted }]}>{note ? `${note} · ` : ''}{fmtHistDay(b.date)}</Text>
      </View>

      <View>
        <Text style={[s.small, { color: t.muted }]}>{curveLabel(mt)} · tout l’historique</Text>
        <Curve pts={h.pts} mt={mt} t={t} />
      </View>

      <View>
        {h.rows.map((r, k) => (
          <View key={`${r.date}-${k}`} style={[s.row, { borderColor: t.line }, k === h.rows.length - 1 && { borderBottomWidth: 0 }]} accessible
            accessibilityLabel={`${fmtHistDay(r.date)} : ${r.sets.map(x => fmtSet(x, mt)).join(', ')}${r.g != null ? `, ${SAID[r.g]}` : ''}`}>
            <Text style={[s.day, { color: t.text }]}>{fmtHistDay(r.date)}</Text>
            <Text style={[s.sets, { color: t.text }]}>
              {r.sets.map(x => fmtShort(x, mt)).join(' · ')}
              {r.g != null && <Text style={{ color: gc(r.g) }}>{'  '}{ARROW[r.g]}</Text>}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// courbe (1RM estimé, ou meilleur temps / reps / km) : le temps réel en abscisse, un point par séance, le dernier marqué
function Curve({ pts, mt, t }: { pts: HInfo['pts']; mt: Mt; t: Tokens }) {
  const [w, setW] = useState(0);
  const H = 110, c = curve(pts, w, H), ax = c ? axisLabels(c.t0, c.t1) : ['', ''];
  return (
    <View onLayout={e => setW(Math.round(e.nativeEvent.layout.width))} style={{ height: H + 22 }}>
      {c && (
        <>
          <Svg width={w} height={H}>
            <Path d={c.d} stroke={t.accent} strokeWidth={2.2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            <Circle cx={c.last.x} cy={c.last.y} r={4} fill={t.accent} />
          </Svg>
          <View style={s.axis}>
            <Text style={[s.xs, { color: t.muted }]}>{ax[0]}</Text>
            <Text style={[s.xs, { color: t.muted }]}>{scoreUnit(c.lo, mt)} → {scoreUnit(c.hi, mt)}</Text>
            <Text style={[s.xs, { color: t.muted }]}>{ax[1]}</Text>
          </View>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  empty: { fontSize: font.md, lineHeight: 22, marginTop: space[3] },
  rec: { borderRadius: radius.lg, padding: space[4], gap: 2 },
  recVal: { fontSize: font.xxl, fontWeight: '800', fontVariant: ['tabular-nums'] },
  small: { fontSize: font.sm },
  xs: { fontSize: font.xs },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderBottomWidth: StyleSheet.hairlineWidth },
  day: { fontSize: font.md, fontWeight: '500' },
  sets: { flex: 1, textAlign: 'right', fontSize: font.md, fontVariant: ['tabular-nums'] },
});
