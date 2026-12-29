import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { openLive, useLiveLite, useShell } from '@/data/bridge';
import { pillShown } from '@/data/shell';
import { font, radius, space, type Tokens } from '@/theme';

export const LIVE_PILL_H = 56;
// place prise en bas par la pastille (0 quand elle n'est pas affichée) : un bouton posé en bas d'un écran natif
// (« + Ajouter un aliment » de Nutrition) ou la barre de repos se mettent juste au-dessus, jamais cachés par elle
export function usePillSpace() { return pillShown(useShell(), !!useLiveLite()) ? LIVE_PILL_H + space[2] : 0; }
const clock = (ms: number) => { const x = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), s = x % 60, p = (v: number) => String(v).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(s)}` : `${m}:${p(s)}`; };

// Pastille « séance en cours » (06/12, demande de Vuthy, idée d'une autre appli : la séance réduite reste en bas, au-dessus des onglets).
// Sur TOUS les onglets dès que la séance n'est pas affichée en grand ; un tap la rouvre (elle remonte du bas).
// À notre sauce : nom de la séance + chrono (ou « en pause »), aux couleurs de la muscu ; la barre de repos se pose juste au-dessus.
export function LivePill({ t, bottom }: { t: Tokens; bottom: number }) {
  const sh = useShell(), live = useLiveLite();
  const shown = pillShown(sh, !!live);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!shown) return; const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv); }, [shown]);
  if (!shown || !live) return null;
  const dur = (live.paused ?? now) - live.durBase;
  const sub = live.paused ? '❙❙ en pause' : clock(dur);
  return (
    <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openLive(); }}
      style={({ pressed }) => [s.wrap, { bottom, backgroundColor: t.roles.hero, opacity: pressed ? 0.9 : 1 }]}
      accessibilityRole="button" accessibilityLabel={`Séance en cours : ${live.name}, ${live.paused ? 'en pause' : sub}. Toucher pour rouvrir la séance`}>
      <View style={[s.dot, { backgroundColor: live.paused ? t.fn.warn : t.fn.ok }]} />
      <View style={{ flex: 1 }}>
        <Text style={s.title} numberOfLines={1}>{live.name}</Text>
        <Text style={s.sub} numberOfLines={1}>Séance en cours · {sub}</Text>
      </View>
      <SymbolView name="chevron.up" size={18} tintColor="#fff" fallback={<Text style={s.title}>⌃</Text>} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: space[3], right: space[3], minHeight: LIVE_PILL_H, borderRadius: radius.lg, flexDirection: 'row', alignItems: 'center', gap: space[3],
    paddingHorizontal: space[4], paddingVertical: space[2], shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  dot: { width: 10, height: 10, borderRadius: 5 },
  title: { color: '#fff', fontSize: font.md, fontWeight: '800' },
  sub: { color: '#ffffffcc', fontSize: font.sm, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
