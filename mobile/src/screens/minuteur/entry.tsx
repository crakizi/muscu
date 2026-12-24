import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { call, openMnWeb, startSeance } from '@/data/bridge';
import { Ended } from '@/data/ended';
import { Haptics } from '@/data/feel';
import type { MnSes } from '@/data/minuteur-inject';
import { Mn } from '@/data/minuteur-run';
import { navOnce } from '@/data/once';
import { demanderNotifs } from '@/data/rest';
import { StartLieu } from '@/data/start-lieu';
import { font, radius, space, type Tokens } from '@/theme';

export const openMinuteur = () => { if (navOnce()) router.push('/minuteur'); };

// « Commencer » une séance du programme (24/12, décision de Vuthy : jamais un minuteur tout seul). Séance avec minuteur (HIIT, circuit,
// abdos…) : l'écran en cours tout de suite, avec ses exercices ; les autres : la séance ordinaire, comme avant.
export function startAny(name: string, tm: MnSes | null | undefined, today: string | undefined) {
  if (Mn.on()) { Mn.ask(() => startAny(name, tm, today)); return; }
  if (!tm) { startSeance(name); return; }
  if (!tm.cfg.ex.length) { Ended.show('Ajoute d’abord tes exercices'); openMnWeb(name, true); return; }
  const lieu = StartLieu.take(today), ses = lieu ? { ...tm.ses, lieu } : tm.ses;
  void demanderNotifs('Te prévenir à chaque étape ?').then(() => { if (Mn.on()) return; Mn.start({ cfg: tm.cfg, ses }); router.push('/minuteur'); });
}
// demandé par une page web (Accueil, Mes programmes)
export const startFromWeb = (name: string) => { Promise.all([call<MnSes | null>('mnSes', name), call<string>('today')]).then(([x, k]) => { if (x) startAny(name, x, k); }).catch(() => {}); };

// sous « Changer de séance », après les autres séances : en créer une (page web « Modifier le programme », avec le réglage validé)
export function NewMinuteur({ t }: { t: Tokens }) {
  return (
    <Pressable onPress={() => { Haptics.selectionAsync(); if (navOnce()) openMnWeb(null); }} style={[s.line, { backgroundColor: t.card }]} accessibilityRole="button"
      accessibilityLabel="Ajouter une séance avec minuteur. HIIT, circuit, abdos, yoga, pilates">
      <View style={s.grow}><Text style={[s.title, { color: t.text }]}>＋ Séance avec minuteur</Text></View>
      <Text style={[s.sub, { color: t.muted }]}>HIIT, abdos… ›</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  line: { minHeight: 48, borderRadius: radius.md, paddingHorizontal: space[4], paddingVertical: space[3], flexDirection: 'row', alignItems: 'center', gap: space[2] },
  grow: { flex: 1 }, title: { fontSize: font.md, fontWeight: '700' }, sub: { fontSize: font.sm, fontWeight: '600' },
});
