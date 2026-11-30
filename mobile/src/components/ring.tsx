import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

// Anneau « restant » (comme le web) : se remplit avec ce qui est mangé, jamais de rouge si on dépasse.
export function Ring({ size, value, max, color, track, children }: { size: number; value: number; max: number; color: string; track: string; children?: React.ReactNode }) {
  const w = size > 80 ? 10 : 7, r = size / 2 - w / 2 - 1, c = 2 * Math.PI * r, p = Math.min(1, max ? value / max : 0);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={w} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeDasharray={`${c} ${c}`} strokeDashoffset={c * (1 - p)} />
      </Svg>
      <View style={[StyleSheet.absoluteFill, s.center]}>{children}</View>
    </View>
  );
}

export function RingText({ big, small, color, sub }: { big: string; small: string; color: string; sub: string }) {
  return (
    <>
      <Text style={[s.big, { color }]}>{big}</Text>
      <Text style={[s.small, { color: sub }]}>{small}</Text>
    </>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  big: { fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  small: { fontSize: 12 },
});
