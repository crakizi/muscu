import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { font, space, type Tokens } from '@/theme';

// Grand titre façon iOS en haut d'un onglet natif (pas de bouton « Retour » : on reste dans l'app, la barre d'onglets est en bas).
// onSub : la ligne sous le titre devient touchable (« 32 min ▾ » de la séance) ; onMore : bouton « ⋯ » à droite (bloc 2, livraison C)
export function ScreenHeader({ title, sub, t, action, onAction, onSub, onMore }: { title: string; sub?: string; t: Tokens; action?: string; onAction?: () => void; onSub?: () => void; onMore?: () => void }) {
  const ins = useSafeAreaInsets();
  return (
    <View style={[s.wrap, { paddingTop: ins.top + space[2] }]}>
      <View style={{ flex: 1 }}>
        <Text style={[s.title, { color: t.text }]} numberOfLines={1} accessibilityRole="header">{title}</Text>
        {!!sub && (onSub ? <Pressable onPress={onSub} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${sub}. Mettre en pause ou corriger la durée`}><Text style={[s.sub, { color: t.muted }]}>{sub} ▾</Text></Pressable> : <Text style={[s.sub, { color: t.muted }]}>{sub}</Text>)}
      </View>
      {!!action && <Pressable onPress={onAction} hitSlop={10} style={s.btn} accessibilityRole="button"><Text style={[s.action, { color: t.accent }]}>{action}</Text></Pressable>}
      {!!onMore && <Pressable onPress={onMore} hitSlop={10} style={s.btn} accessibilityRole="button" accessibilityLabel="Plus d’options de la séance"><Text style={[s.action, { color: t.accent, fontSize: 22 }]}>⋯</Text></Pressable>}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: space[4], paddingBottom: space[2] },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
  sub: { fontSize: font.sm, marginTop: 2 },
  btn: { paddingBottom: 8, paddingLeft: space[3] },
  action: { fontSize: font.md, fontWeight: '600' },
});
