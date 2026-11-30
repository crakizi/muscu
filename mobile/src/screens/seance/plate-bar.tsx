// Barre dessinée sous le champ kg (choix de Vuthy le 29/11, idée Liftin' / StrongLifts) : un côté de la barre avec ses disques,
// et le calcul écrit à côté (« 25 + 5 + 1,25 · par côté · barre 20 kg »). Toucher = changer le poids de cette barre.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import type { BarKind } from '@/data/bridge';
import { plateView } from '@/data/plates';
import { font, palette, space, type Tokens } from '@/theme';

export const BAR_LABEL: Record<BarKind, string> = { barre: 'barre', ez: 'barre EZ', smith: 'barre Smith' };
const DIM: Record<number, [number, number]> = { 25: [14, 56], 20: [13, 52], 15: [11, 46], 10: [9, 40], 5: [8, 32], 2.5: [6, 24], 1.25: [5, 20] };
const fr = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

function Drawing({ out, t }: { out: number[]; t: Tokens }) {
  const plates: { k: number; x: number; w: number; h: number; heavy: boolean }[] = [];
  for (let k = 0, x = 37; k < out.length; k++) { const [w, h] = DIM[out[k]]; plates.push({ k, x, w, h, heavy: out[k] >= 15 }); x += w + 2; }
  const last = plates[plates.length - 1], W = Math.max(120, (last ? last.x + last.w : 37) + 12);
  return (
    <Svg width={W} height={60} viewBox={`0 0 ${W} 60`}>
      <Rect x={0} y={27} width={30} height={6} rx={2} fill={t.muted} />
      <Rect x={30} y={20} width={5} height={20} rx={1} fill={t.text} />
      <Rect x={35} y={28} width={W - 35} height={4} rx={2} fill={t.muted} />
      {plates.map(p => <Rect key={p.k} x={p.x} y={30 - p.h / 2} width={p.w} height={p.h} rx={2} fill={p.heavy ? t.action : palette.cherry[400]} />)}
    </Svg>
  );
}

export function PlateBar({ total, bar, t, onPress }: { total: number; bar: { kind: BarKind; kg: number | null }; t: Tokens; onPress: () => void }) {
  const v = plateView(total, bar.kg), lab = BAR_LABEL[bar.kind];
  if (v.type === 'none') return null;
  let main: string, sub: string, say: string, out: number[] | null = null, rest = 0;
  if (v.type === 'unset') { main = `Règle le poids de la ${lab}`; sub = 'Touche ici · 0 si tu ne sais pas'; say = main; }
  else if (v.type === 'below') { main = `Moins lourd que la ${lab} (${fr(v.bar)} kg)`; sub = 'Touche pour changer le poids de la barre'; say = main; }
  else if (v.type === 'plates' && v.out.length) { out = v.out; rest = v.rest; main = v.out.map(fr).join(' + '); sub = `par côté · ${lab} ${fr(v.bar)} kg`; say = `Par côté : ${v.out.map(fr).join(', ')} kilos, ${lab} de ${fr(v.bar)} kilos`; }
  else { out = []; rest = v.type === 'plates' ? v.rest : 0; main = 'Barre seule'; sub = `${lab} ${fr(v.bar)} kg`; say = `${lab} seule, ${fr(v.bar)} kilos`; }
  return (
    <Pressable onPress={onPress} style={s.row} accessibilityRole="button" accessibilityLabel={say} accessibilityHint="Changer le poids de la barre">
      {out && <Drawing out={out} t={t} />}
      <View style={{ flex: 1 }}>
        <Text style={[out ? s.main : s.mainSmall, { color: t.text }]}>{main}</Text>
        <Text style={[s.sub, { color: t.muted }]}>{sub}</Text>
        {rest > 0 && <Text style={[s.sub, { color: t.muted }]}>+ {fr(rest * 2)} kg impossible avec ces disques</Text>}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginTop: space[3] },
  main: { fontSize: font.lg, fontWeight: '700', fontVariant: ['tabular-nums'] },
  mainSmall: { fontSize: font.md, fontWeight: '600' },
  sub: { fontSize: font.sm, marginTop: 2 },
});
