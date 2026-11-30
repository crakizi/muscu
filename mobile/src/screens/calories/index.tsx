import { router } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { call, type Energy } from '@/data/bridge';
import { font, radius, space, useTokens } from '@/theme';

// « Comment j'estime les calories » : même explication que l'app web (dev/src/energy.js energyExplainSheet).
// Ouverte en touchant la ligne 🔥 en haut de la séance. Chiffres calculés par le moteur (modèle Scott et al. 2014).
export function CaloriesSheet() {
  const t = useTokens('muscu');
  const [e, setE] = useState<Energy | null>(null);
  useEffect(() => { let live = true; call<Energy>('energy').then(v => { if (live) setE(v); }).catch(() => {}); return () => { live = false; }; }, []);
  return (
    <ScrollView style={{ backgroundColor: t.card }} contentContainerStyle={s.wrap}>
      <View style={s.top}>
        <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Comment j’estime les calories</Text>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button"><Text style={[s.close, { color: t.accent }]}>Fermer</Text></Pressable>
      </View>
      <P c={t.text}>Ce n’est pas un chiffre au hasard : je pars de <B>mesures de laboratoire</B> (calorimétrie indirecte, lactate et récupération), puis je calcule pour toi.</P>
      <View style={[s.block, { backgroundColor: t.page }]}>
        <P c={t.text}><B>Mesure de base — Scott et al. 2014</B> (38 personnes) : le coût d’une série dépend du <B>travail</B> = charge × distance × répétitions.</P>
        <P c={t.muted} small>Squat : 14,9 kJ + 0,0942 × travail · Soulevé de terre : 56,6 + 0,102 × travail · Développé : 3,2 + 0,0911 × travail · Shrug : 0,05 + 0,246 × travail · Mollets : 1,9 + 0,296 × travail.</P>
        <P c={t.muted} small>Ça compte la série (18 %), l’énergie anaérobie (31 %) et la « post-combustion » EPOC (51 %).</P>
      </View>
      <Text style={[s.h, { color: t.text }]}>Ce que je calcule pour toi</Text>
      <P c={t.text}>• Chaque exercice est rattaché au mouvement mesuré le plus proche (même schéma, même masse musculaire). Une variante prise dans la fiche suit son exercice d’origine.</P>
      <P c={t.text}>• La distance parcourue est ajustée à ta taille{e ? ` (${String(e.height).replace('.', ',')} cm)` : ''}.</P>
      <P c={t.text}>• Quand ton corps bouge avec la charge (squat, fentes, tractions, dips, mollets debout), j’ajoute la partie de ton poids{e ? ` (${String(e.weight).replace('.', ',')} kg)` : ''} qui est soulevée.</P>
      <P c={t.text}>• Le premier chiffre = calories <B>en plus</B> du repos. Le second ajoute ton métabolisme de repos pendant la durée de la séance.</P>
      <P c={t.text}>• Ces calories ne s’ajoutent pas à ton budget nutrition : ta dépense vient de ton poids tendance et de ce que tu manges.</P>
      {e && (
        <>
          <Text style={[s.h, { color: t.text }]}>Exemple</Text>
          <P c={t.text}>Squat 3 × 10 à 100 kg, 80 kg de corps → <B>≈ {e.ex1} kcal</B>.</P>
          <P c={t.text}>Squat 3 × 6 à 130 kg, 75 kg de corps → <B>≈ {e.ex2} kcal</B>.</P>
        </>
      )}
      <P c={t.muted} small>Précision : ± 20-30 % (écart mesuré entre les personnes dans ces études). Les séries proches de l’échec coûtent un peu plus (Scott et Earnest 2011). Contrôle de cohérence avec Reis et al. 2017 (machines, isolation) et Robergs et al. 2007.</P>
    </ScrollView>
  );
}

function P({ children, c, small }: { children: ReactNode; c: string; small?: boolean }) {
  return <Text style={[small ? s.small : s.p, { color: c }]}>{children}</Text>;
}
function B({ children }: { children: ReactNode }) { return <Text style={{ fontWeight: '700' }}>{children}</Text>; }

const s = StyleSheet.create({
  wrap: { padding: space[4], paddingTop: space[5], gap: space[3], paddingBottom: space[6] },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3] },
  title: { flex: 1, fontSize: font.xl, fontWeight: '800' },
  close: { fontSize: font.md, fontWeight: '600', paddingTop: 4 },
  block: { borderRadius: radius.lg, padding: space[4], gap: space[2] },
  h: { fontSize: font.lg, fontWeight: '700', marginTop: space[2] },
  p: { fontSize: font.md, lineHeight: 22 },
  small: { fontSize: font.sm, lineHeight: 19 },
});
