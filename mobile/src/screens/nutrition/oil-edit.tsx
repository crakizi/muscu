import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { call } from '@/data/bridge';
import type { OilInfo, OilSet } from '@/data/huile';
import { OilPanel } from '@/screens/nutrition/oil-panel';
import { space, useTokens } from '@/theme';

// Modifier l'huile de cuisson d'un aliment du journal (19/12) : mêmes réglages que la fiche d'ajout.
// « OK » enregistre (« Rien » efface la ligne d'huile), « Supprimer » efface seulement l'huile. Calculs : moteur web (oilSaveEdit).
export function OilEdit({ k, id }: { k: string; id: string }) {
  const t = useTokens('nutrition');
  const [I, setI] = useState<OilInfo | null>(null);
  const [set, setSet] = useState<OilSet | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { call<OilInfo | null>('oilEdit', k, id).then(v => { if (v) { setI(v); setSet(v.set); } else router.back(); }).catch(() => router.back()); }, [k, id]);
  if (!I || !set) return <View style={[s.center, { backgroundColor: t.page }]}><ActivityIndicator /></View>;
  const done = (p: Promise<unknown>) => { if (busy) return; setBusy(true); p.then(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {}).finally(() => router.back()); };
  return (
    <ScrollView style={{ backgroundColor: t.page }} contentContainerStyle={s.wrap} bounces={false} keyboardShouldPersistTaps="handled">
      <OilPanel I={I} set={set} g={I.g || 0} t={t} onChange={setSet} onOk={() => done(call<boolean>('oilSave', k, id, set))} onDelete={() => done(call<boolean>('del', k, id))} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 200 },
  wrap: { padding: space[4], paddingTop: space[5], paddingBottom: space[6] },
});
