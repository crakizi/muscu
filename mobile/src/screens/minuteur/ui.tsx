import { SymbolView, type SFSymbol } from 'expo-symbols';
import type { ReactNode } from 'react';
import { type ColorValue, Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import type { Kind } from '@/data/minuteur';
import { palette, type Tokens } from '@/theme';

// Couleurs du minuteur (mêmes valeurs que les jetons --mn-* du web, docs/design-system.md) : `fill` = ce qui reste de l'étape,
// `gone` = la partie vidée, `ac` / `onAc` = bouton principal et étiquette, `soft` = boutons discrets.
export type MnColors = { fill: string; gone: string; ink: string; ac: string; onAc: string; soft: string };
const C = palette.cherry;
export function mnColors(t: Tokens, dark: boolean, k: Kind | null): MnColors {
  if (k === 'work') return { fill: C[600], gone: '#4B1A2C', ink: '#fff', ac: '#fff', onAc: C[900], soft: '#ffffff2b' };
  return dark ? { fill: '#2B2127', gone: t.card, ink: t.text, ac: t.action, onAc: t.onAction, soft: t.sunken }
    : { fill: '#EBD3DE', gone: '#FBF5F8', ink: t.text, ac: t.action, onAc: t.onAction, soft: '#A65C7529' };
}

export const Sym = ({ name, size, color, alt }: { name: SFSymbol; size: number; color: ColorValue; alt: string }) =>
  <SymbolView name={name} size={size} tintColor={color} weight="bold" fallback={<Text style={{ color, fontSize: size }}>{alt}</Text>} />;

// rond de 46 (réduire, haut-parleur, − et +)
export function Round({ c, name, alt, label, onPress, disabled, on, size = 20 }: { c: MnColors; name: SFSymbol; alt: string; label: string; onPress: () => void; disabled?: boolean; on?: boolean; size?: number }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [s.round, { backgroundColor: c.soft, opacity: disabled ? 0.35 : pressed ? 0.7 : 1 }]} hitSlop={4}
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, ...(on == null ? {} : { selected: on }) }}>
      <Sym name={name} size={size} color={c.ink} alt={alt} />
    </Pressable>
  );
}
export function Head({ c, left, title, right }: { c: MnColors; left: ReactNode; title: string; right?: ReactNode }) {
  return <View style={s.head}>{left}<Text style={[s.headT, { color: c.ink }]} numberOfLines={1} maxFontSizeMultiplier={1.2} accessibilityRole="header">{title}</Text>{right ?? <View style={s.round} />}</View>;
}
export function Main({ c, children, onPress, style }: { c: MnColors; children: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.main, { backgroundColor: c.ac, opacity: pressed ? 0.85 : 1 }, style]} accessibilityRole="button">
      <Text style={[s.mainT, { color: c.onAc }]} maxFontSizeMultiplier={1.3}>{children}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  round: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  head: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  headT: { flex: 1, fontSize: 21, fontWeight: '800', textAlign: 'center' },
  main: { minHeight: 62, borderRadius: 20, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' }, mainT: { fontSize: 22, fontWeight: '800' },
});
