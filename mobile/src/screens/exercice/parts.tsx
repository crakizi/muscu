import { StyleSheet, Text, View } from 'react-native';

import type { ExSheet } from '@/data/bridge';
import { font, space, type Tokens } from '@/theme';

// Petits morceaux communs aux onglets de la fiche exercice (Résumé, Instructions).

// titre d'un bloc (« La dernière fois », « Étapes »…) ; « right » = précision en gris à droite (date…)
export function BlockTitle({ label, right, t }: { label: string; right?: string; t: Tokens }) {
  return (
    <View style={s.head}>
      <Text style={[s.h, { color: t.text }]} accessibilityRole="header">{label}</Text>
      {!!right && <Text style={[s.right, { color: t.muted }]}>{right}</Text>}
    </View>
  );
}

// petit titre en capitales au-dessus d'un groupe de blocs (« POUR TA SÉANCE »)
export function GroupTitle({ label, t }: { label: string; t: Tokens }) {
  return <Text style={[s.group, { color: t.muted }]} accessibilityRole="header">{label}</Text>;
}

// « Principal : … » / « Secondaires : … » (noms en français donnés par la fiche ; anciennes versions de l'app web : Ciblé / Aussi)
export function MusclesLines({ x, t }: { x: ExSheet; t: Tokens }) {
  const prim = x.primN?.length ? x.primN : x.cible, sec = x.secN ? x.secN : x.aussi;
  return (
    <View style={{ gap: space[1] }}>
      <Text style={[s.line, { color: t.text }]}>
        <Text style={{ color: t.muted }}>{prim.length > 1 ? 'Principaux' : 'Principal'} : </Text>{prim.join(', ') || '—'}
      </Text>
      {!!sec.length && (
        <Text style={[s.line, { color: t.text }]}>
          <Text style={{ color: t.muted }}>{sec.length > 1 ? 'Secondaires' : 'Secondaire'} : </Text>{sec.join(', ')}
        </Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space[2], marginBottom: space[2] },
  h: { flexShrink: 1, fontSize: font.lg, fontWeight: '700' },
  right: { fontSize: font.sm },
  group: { fontSize: font.xs, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: space[2], marginBottom: -space[1] },
  line: { fontSize: font.md, lineHeight: 22 },
});
