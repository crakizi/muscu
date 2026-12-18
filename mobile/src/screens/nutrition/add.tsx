import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { call } from '@/data/bridge';
import { srcWord } from '@/data/aliments';
import { type Food, r0 } from '@/data/nutrition';
import { EtatPill, Quantity } from '@/screens/nutrition/quantity';
import { font, radius, space, useTokens } from '@/theme';

// Ajouter un aliment : chercher (récents quand le champ est vide) dans la base du pays
// (tables officielles, lot L2 : pastille CRU / CUIT), scanner le code-barres, ou « Produits de marque (en ligne) » (Open Food Facts,
// seulement quand on touche le bouton, jamais à chaque lettre). Puis quantité + repas.
export function AddFood({ k, initial, meal = '' }: { k: string; initial?: Food | null; meal?: string }) {
  const t = useTokens('nutrition');
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Food[]>([]);
  const [off, setOff] = useState<'idle' | 'busy' | 'done'>('idle');
  const [sel, setSel] = useState<Food | null>(initial || null);
  useEffect(() => {
    let live = true;
    const to = setTimeout(() => { call<Food[]>('search', q).then(r => { if (live) { setRes(r || []); setOff('idle'); } }).catch(() => {}); }, 120);
    return () => { live = false; clearTimeout(to); };
  }, [q]);
  const searchOff = async () => {
    setOff('busy');
    try { const r = await call<Food[]>('off', q); setRes(x => [...x, ...(r || []).filter(f => !x.some(y => y.name === f.name && y.brand === f.brand))]); } catch {}
    setOff('done');
  };
  const done = () => router.back(); // l'écran Nutrition se met à jour tout seul (nouvelle version des données)

  return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      <Stack.Screen options={{ title: 'Ajouter', headerShown: true, headerStyle: { backgroundColor: t.page }, headerTintColor: t.accent, headerTitleStyle: { color: t.text }, headerShadowVisible: false,
        headerLeft: () => <Pressable onPress={() => router.back()} hitSlop={10}><Text style={{ color: t.accent, fontSize: font.md }}>Fermer</Text></Pressable> }} />
      {sel ? (
        <Quantity food={sel} k={k} t={t} meal={meal} onBack={() => setSel(null)} onDone={done} />
      ) : (
        <>
          <View style={s.top}>
            <TextInput value={q} onChangeText={setQ} placeholder="Chercher un aliment (poulet, skyr…)" placeholderTextColor={t.muted} autoFocus clearButtonMode="while-editing" returnKeyType="search"
              style={[s.input, { backgroundColor: t.card, color: t.text }]} accessibilityLabel="Chercher un aliment" />
            <Pressable onPress={() => router.push({ pathname: '/scanner', params: { k, meal } })} style={[s.scan, { backgroundColor: t.action }]} accessibilityRole="button" accessibilityLabel="Scanner un code-barres">
              <Text style={[s.scanTxt, { color: t.onAction }]}>Scanner</Text>
            </Pressable>
          </View>
          <FlatList
            data={res}
            keyExtractor={(f, i) => (f.id || f.name) + i}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: space[4], paddingBottom: 40 }}
            ListHeaderComponent={!q ? <Text style={[s.head, { color: t.muted }]}>Récents</Text> : undefined}
            renderItem={({ item }) => (
              <Pressable onPress={() => setSel(item)} style={[s.row, { borderColor: t.line }]} accessibilityLabel={`${item.name}${item.etat ? `, ${item.etat}` : ''}, ${r0(item.per100?.kcal || 0)} kilocalories pour 100 grammes${item.warn ? `, ${item.warn.txt}` : ''}`}>
                <View style={{ flex: 1 }}>
                  <View style={s.nameRow}>
                    <Text style={[s.name, { color: t.text, flexShrink: 1 }]} numberOfLines={1}>{item.name}</Text>
                    <EtatPill etat={item.etat} t={t} />
                  </View>
                  <Text style={[s.sub, { color: t.muted }]} numberOfLines={1}>{[item.brand, `${r0(item.per100?.kcal || 0)} kcal / 100 g`, srcWord(item.src)].filter(Boolean).join(' · ')}</Text>
                  {!!item.warn && <Text style={[s.sub, { color: item.warn.al ? t.fn.warn : t.muted, fontWeight: item.warn.al ? '600' : '400' }]} numberOfLines={1}>{item.warn.al ? '⚠︎ ' : ''}{item.warn.txt}</Text>}
                </View>
                <Text style={[s.chev, { color: t.muted }]}>›</Text>
              </Pressable>
            )}
            ListEmptyComponent={<Text style={[s.empty, { color: t.muted }]}>{q ? 'Rien dans ta base.' : 'Tes aliments récents apparaîtront ici.'}</Text>}
            ListFooterComponent={q.trim().length >= 3 && off !== 'done' ? (
              <Pressable onPress={searchOff} disabled={off === 'busy'} style={[s.offBtn, { backgroundColor: t.soft }]}>
                {off === 'busy' ? <ActivityIndicator /> : <Text style={[s.offTxt, { color: t.roles.hero }]}>Produits de marque (en ligne) : « {q.trim()} »</Text>}
              </Pressable>
            ) : undefined}
          />
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', gap: space[2], padding: space[4], paddingBottom: space[2] },
  input: { flex: 1, borderRadius: radius.md, paddingHorizontal: space[3], paddingVertical: space[3], fontSize: font.md },
  scan: { borderRadius: radius.md, paddingHorizontal: space[4], justifyContent: 'center' },
  scanTxt: { fontSize: font.md, fontWeight: '700' },
  head: { fontSize: font.xs, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: space[2], marginBottom: space[1] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderBottomWidth: StyleSheet.hairlineWidth },
  name: { fontSize: font.md, fontWeight: '500' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  sub: { fontSize: font.xs, marginTop: 2 },
  chev: { fontSize: 22 },
  empty: { fontSize: font.sm, paddingVertical: space[4], textAlign: 'center' },
  offBtn: { marginTop: space[4], borderRadius: radius.md, paddingVertical: space[3], alignItems: 'center' },
  offTxt: { fontSize: font.sm, fontWeight: '700' },
});
