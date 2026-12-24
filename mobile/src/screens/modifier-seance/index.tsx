import { Button, Host, HStack, Image, List, RNHostView, Section, Spacer, Text as SText, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, deleteDisabled, environment, font as sfont, foregroundStyle, listRowBackground, scrollContentBackground, tint } from '@expo/ui/swift-ui/modifiers';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ExThumb } from '@/components/ex-thumb';
import { call, echecFen, type LiveEx, useSeance } from '@/data/bridge';
import { Chrono } from '@/data/chrono';
import { navOnce } from '@/data/once';
import { orderAfterMove, removeInfo, removeText, visibleIdx } from '@/data/seance-edit';
import { font, radius, space, useTokens, type Tokens } from '@/theme';

const NOTE = 'Glisse ≡ pour changer l’ordre · − pour retirer (les séries déjà faites restent notées)';
type Row = { i: number; e: LiveEx; key: string };

// « Modifier la séance » (livraison 4, maquette B) : liste d'édition d'iOS (≡ pour glisser), « − » à nous pour toujours confirmer,
// exercices terminés ✓ (déplaçables, sans « − »). Les changements partent tout de suite dans le moteur ; « OK » ferme.
export function EditSeance() {
  const t = useTokens('muscu');
  const { vm } = useSeance(); const live = vm?.live;
  if (!live) return (
    <View style={[s.page, { backgroundColor: t.page }]}>
      <Head t={t} title="Séance" />
      <Text style={[s.note, { color: t.muted }]}>Pas de séance en cours.</Text>
    </View>
  );
  // clé stable par exercice (la place change quand on glisse) ; le même exercice deux fois : 2e, 3e…
  const seen: Record<string, number> = {};
  const rows: Row[] = visibleIdx(live.ex).map(i => { const e = live.ex[i]; seen[e.id] = (seen[e.id] || 0) + 1; return { i, e, key: `${e.id}#${seen[e.id]}` }; });
  const move = (from: number, to: number) => {
    const order = orderAfterMove(live.ex, from, to); if (order.every((v, j) => v === j)) return;
    Haptics.selectionAsync(); call<boolean>('order', order).catch(echecFen);
  };
  const remove = (r: Row) => {
    const tx = removeText(r.e.name, r.e.sets.length);
    Alert.alert(tx.title, tx.msg || undefined, [{ text: 'Annuler', style: 'cancel' }, { text: 'Retirer', style: 'destructive', onPress: () => {
      Chrono.cancel(`${live.id}:${r.e.id}`); // son chrono s'arrête sans rien noter
      call('removeEx', r.i).then(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(echecFen);
    } }]);
  };
  const add = () => { if (navOnce()) router.push('/ajout-exercice'); };
  return (
    <View style={[s.page, { backgroundColor: t.page }]}>
      <Head t={t} title={live.name} />
      {Platform.OS === 'ios'
        ? <NativeList rows={rows} t={t} onMove={move} onRemove={remove} onAdd={add} />
        : <SimpleList rows={rows} t={t} onMove={move} onRemove={remove} onAdd={add} />}
    </View>
  );
}

function Head({ t, title }: { t: Tokens; title: string }) {
  return (
    <View style={s.head}>
      <View style={{ flex: 1 }}>
        <Text style={[s.title, { color: t.text }]} numberOfLines={1} accessibilityRole="header">{title}</Text>
        <Text style={[s.sub, { color: t.muted }]}>Modifier la séance</Text>
      </View>
      <Pressable onPress={() => { if (navOnce() && router.canGoBack()) router.back(); }} hitSlop={10} style={[s.ok, { backgroundColor: t.action }]} accessibilityRole="button" accessibilityLabel="OK, fermer">
        <Text style={[s.okTxt, { color: t.onAction }]}>OK</Text>
      </Pressable>
    </View>
  );
}

type ListProps = { rows: Row[]; t: Tokens; onMove: (from: number, to: number) => void; onRemove: (r: Row) => void; onAdd: () => void };

// iPhone : vraie liste d'édition d'iOS (SwiftUI) — poignée ≡ à droite, glisser natif
function NativeList({ rows, t, onMove, onRemove, onAdd }: ListProps) {
  return (
    <Host style={{ flex: 1 }}>
      <List modifiers={[environment('editMode', 'active'), scrollContentBackground('hidden')]}>
        <Section footer={<SText modifiers={[foregroundStyle(t.muted)]}>{NOTE}</SText>}>
          <List.ForEach data={rows} keyExtractor={r => r.key} recycling={false} onMove={(src, dst) => { if (src.length === 1) onMove(src[0], dst); }}>
            {({ item }) => (
              <HStack spacing={12} modifiers={[deleteDisabled(true), listRowBackground(t.card)]}>
                {!removeInfo(item.e).can
                  ? <Image systemName="checkmark" color={t.muted} size={17} />
                  : <Button onPress={() => onRemove(item)} modifiers={[buttonStyle('borderless')]}><Image systemName="minus.circle.fill" color={t.fn.err} size={22} /></Button>}
                <RNHostView matchContents><View style={s.thumb}><ExThumb uri={item.e.img} exId={item.e.id} t={t} size={40} /></View></RNHostView>
                <VStack alignment="leading" spacing={2}>
                  <SText modifiers={[sfont({ size: 16, weight: 'semibold' }), foregroundStyle(item.e.done ? t.muted : t.text)]}>{item.e.name}</SText>
                  {item.e.sets.length > 0 && <SText modifiers={[sfont({ size: 13 }), foregroundStyle(t.muted)]}>{setsLbl(item.e.sets.length)}</SText>}
                </VStack>
                <Spacer />
              </HStack>
            )}
          </List.ForEach>
          <Button label="+ Ajouter un exercice" onPress={onAdd} modifiers={[tint(t.accent), listRowBackground(t.card)]} />
        </Section>
      </List>
    </Host>
  );
}

// ailleurs qu'iOS (pas de liste d'édition native) : mêmes lignes, « ↑ » pour monter
function SimpleList({ rows, t, onMove, onRemove, onAdd }: ListProps) {
  return (
    <ScrollView contentContainerStyle={s.simple}>
      {rows.map((r, v) => (
        <View key={r.key} style={[s.row, { backgroundColor: t.card }]}>
          {!removeInfo(r.e).can ? <Text style={[s.ck, { color: t.muted }]}>✓</Text>
            : <Pressable onPress={() => onRemove(r)} style={[s.minus, { backgroundColor: t.fn.err }]} accessibilityRole="button" accessibilityLabel={`Retirer ${r.e.name}`}><Text style={s.minusTxt}>−</Text></Pressable>}
          <ExThumb uri={r.e.img} exId={r.e.id} t={t} size={40} />
          <Text style={[s.name, { color: r.e.done ? t.muted : t.text }]}>{r.e.name}</Text>
          {v > 0 && <Pressable onPress={() => onMove(v, v - 1)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Monter ${r.e.name}`}><Text style={{ color: t.accent, fontSize: font.lg }}>↑</Text></Pressable>}
        </View>
      ))}
      <Pressable onPress={onAdd} style={[s.add, { borderColor: t.roles.soft }]} accessibilityRole="button"><Text style={{ color: t.accent, fontWeight: '700' }}>+ Ajouter un exercice</Text></Pressable>
      <Text style={[s.note, { color: t.muted }]}>{NOTE}</Text>
    </ScrollView>
  );
}

const setsLbl = (n: number) => `${n} série${n > 1 ? 's' : ''} notée${n > 1 ? 's' : ''}`;

const s = StyleSheet.create({
  page: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: space[4], paddingTop: space[5], paddingBottom: space[2], gap: space[3] },
  title: { fontSize: font.xxl, fontWeight: '800' },
  sub: { fontSize: font.sm, marginTop: 2 },
  ok: { borderRadius: radius.pill, paddingHorizontal: space[4], paddingVertical: space[2] },
  okTxt: { fontSize: font.md, fontWeight: '700' },
  thumb: { width: 40, height: 40 },
  note: { fontSize: font.sm, paddingHorizontal: space[4], paddingTop: space[2] },
  simple: { padding: space[4], gap: space[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], borderRadius: radius.md, padding: space[3] },
  ck: { width: 26, textAlign: 'center', fontSize: font.lg },
  minus: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  minusTxt: { color: '#fff', fontSize: 20, fontWeight: '700', lineHeight: 22 },
  name: { flex: 1, fontSize: font.md, fontWeight: '600' },
  add: { borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', paddingVertical: space[4], alignItems: 'center', marginTop: space[2] },
});
