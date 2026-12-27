import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useEffect, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { call, useWebVersion } from '@/data/bridge';
import { favSub, type Fav } from '@/data/journal';
import { askDup } from '@/screens/nutrition/frigo-dup';
import { font, radius, space, type Tokens } from '@/theme';

const MEALS = ['', 'Petit-déj', 'Déjeuner', 'Collation', 'Dîner'];

// Favoris (lot L5) : un toucher ajoute tout le favori au jour (et retire du frigo ce qui y est, moteur du web : favAdd).
// Appui long : supprimer. On en crée depuis le Journal › Plus › « Enregistrer en favori ».
export function Favorites({ k, t, meal: meal0 = '', onBack, onDone }: { k: string; t: Tokens; meal?: string; onBack: () => void; onDone: () => void }) {
  const v = useWebVersion();
  const [list, setList] = useState<Fav[] | null>(null);
  const [meal, setMeal] = useState(meal0);
  const [busy, setBusy] = useState(false);
  useEffect(() => { let live = true; call<Fav[]>('favs').then(r => { if (live) setList(r || []); }).catch(() => { if (live) setList([]); }); return () => { live = false; }; }, [v]);
  const add = (f: Fav) => {
    if (busy) return; setBusy(true);
    call<{ n: number; dup?: string[] } | null>('favAdd', k, f.id, meal)
      .then(r => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); askDup(r?.dup, onDone); })
      .catch(e => { setBusy(false); Alert.alert('Ajout impossible', e instanceof Error ? e.message : String(e)); });
  };
  const more = (f: Fav) => ActionSheetIOS.showActionSheetWithOptions(
    { title: f.name, message: f.names.join(', ') + (f.n > f.names.length ? '…' : ''), options: ['Supprimer ce favori', 'Annuler'], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
    i => { if (i === 0) { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); call('favDel', f.id).catch(() => {}); } });
  if (!list) return <View style={s.center}><ActivityIndicator /></View>;
  return (
    <FlatList
      data={list}
      keyExtractor={f => f.id}
      contentContainerStyle={{ padding: space[4], paddingBottom: 40 }}
      ListHeaderComponent={
        <View style={{ gap: space[2], marginBottom: space[2] }}>
          <View style={s.head}>
            <Pressable onPress={onBack} hitSlop={8} accessibilityRole="button"><Text style={[s.back, { color: t.accent }]}>‹ Chercher</Text></Pressable>
            <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Favoris</Text>
          </View>
          {list.length > 0 && <View style={s.chips}>
            {MEALS.map(m => (
              <Pressable key={m || 'none'} onPress={() => setMeal(m)} style={[s.chip, { backgroundColor: meal === m ? t.action : t.sunken }]} accessibilityState={{ selected: meal === m }}>
                <Text style={[s.chipTxt, { color: meal === m ? t.onAction : t.text }]}>{m || 'Sans repas'}</Text>
              </Pressable>
            ))}
          </View>}
        </View>
      }
      renderItem={({ item }) => (
        <Pressable onPress={() => add(item)} onLongPress={() => more(item)} disabled={busy} style={[s.row, { borderColor: t.line, opacity: busy ? 0.5 : 1 }]}
          accessibilityRole="button" accessibilityLabel={`Ajouter le favori ${item.name}, ${favSub(item)}`} accessibilityHint="Appui long pour le supprimer">
          <View style={{ flex: 1 }}>
            <Text style={[s.name, { color: t.text }]} numberOfLines={1}>★ {item.name}</Text>
            <Text style={[s.sub, { color: t.muted }]} numberOfLines={1}>{favSub(item)} · {item.names.join(', ')}</Text>
          </View>
          <View style={[s.plus, { backgroundColor: t.action }]}><Text style={[s.plusTxt, { color: t.onAction }]}>+</Text></View>
        </Pressable>
      )}
      ListEmptyComponent={<Text style={[s.empty, { color: t.muted }]}>Aucun favori pour l’instant.{'\n'}Dans le Journal, touche « Plus » › « Enregistrer en favori » pour garder un repas que tu manges souvent.</Text>}
      ListFooterComponent={list.length ? <Text style={[s.hint, { color: t.muted }]}>Appui long sur un favori pour le supprimer.</Text> : undefined}
    />
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  back: { fontSize: font.md, fontWeight: '600' },
  title: { fontSize: font.xl, fontWeight: '800' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2] },
  chipTxt: { fontSize: font.sm, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderBottomWidth: StyleSheet.hairlineWidth },
  name: { fontSize: font.md, fontWeight: '600' },
  sub: { fontSize: font.xs, marginTop: 2 },
  plus: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  plusTxt: { fontSize: 20, fontWeight: '700', marginTop: -2 },
  empty: { fontSize: font.sm, paddingVertical: space[5], textAlign: 'center', lineHeight: 20 },
  hint: { fontSize: font.xs, textAlign: 'center', marginTop: space[3] },
});
