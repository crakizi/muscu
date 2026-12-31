import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { type ExSheet, showWebTab, topInfo } from '@/data/bridge';
import { navOnce } from '@/data/once';
import { font, radius, space, type Tokens } from '@/theme';

// Onglet « Classement » de la fiche exercice (idée d'une autre appli « Leaderboard », à notre sauce ; maquettes validées par Vuthy le 06/12).
// Amis n'est pas encore en ligne : un état vide honnête et « Ajouter des amis » (la page Amis de l'app web).
// À notre sauce : les exercices à la machine / à la poulie ne sont pas classés (une machine ne pèse pas pareil d'une salle à
// l'autre), ni ceux qui ne se mesurent pas en charge (comme le classement de l'app web : poids × reps et lesté seulement).
// Toujours « 1RM estimé », jamais « 1RM » seul.
export function ClassementView({ x, t }: { x: ExSheet; t: Tokens }) {
  const eq = x.eqx, mt = x.mt ?? 'wr';
  const off = eq === 'machine' ? 'Les exercices à la machine ne sont pas classés (réglages différents d’une salle à l’autre).'
    : eq === 'poulie' ? 'Les exercices à la poulie ne sont pas classés (réglages différents d’une salle à l’autre).'
    : mt !== 'wr' && mt !== 'lest' ? 'Cet exercice ne se mesure pas en charge : il n’est pas classé.'
    : null;
  const addFriends = () => { if (!navOnce()) return; showWebTab('amis'); router.back(); };
  // « Ajouter des amis » seulement quand la partie Amis est ouverte (rangement lot A, 31/12) : sinon il menait à l'ancien Profil
  const [amis, setAmis] = useState(false);
  useEffect(() => { let on = true; topInfo().then(x => { if (on) setAmis(!!x.amis); }, () => {}); return () => { on = false; }; }, []);
  return (
    <View style={[s.block, { backgroundColor: t.page }]}>
      <SymbolView name="trophy" size={34} tintColor={t.accent} fallback={<Text style={s.emoji}>🏆</Text>} />
      <Text style={[s.h, { color: t.text }]} accessibilityRole="header">Classement entre amis</Text>
      {off
        ? <Text style={[s.txt, { color: t.muted }]}>{off}</Text>
        : (
          <>
            <Text style={[s.txt, { color: t.muted }]}>Compare ta charge max et ton 1RM estimé avec tes amis. Disponible quand tu auras ajouté des amis.</Text>
            {amis && <Pressable onPress={addFriends} style={[s.btn, { backgroundColor: t.action }]} accessibilityRole="button" accessibilityLabel="Ajouter des amis : ouvre la page Amis">
              <Text style={[s.btnTxt, { color: t.onAction }]}>Ajouter des amis</Text>
            </Pressable>}
          </>
        )}
    </View>
  );
}

const s = StyleSheet.create({
  block: { borderRadius: radius.lg, paddingHorizontal: space[5], paddingVertical: space[6], alignItems: 'center', gap: space[3] },
  emoji: { fontSize: 30 },
  h: { fontSize: font.lg, fontWeight: '700', textAlign: 'center' },
  txt: { fontSize: font.md, lineHeight: 22, textAlign: 'center' },
  btn: { borderRadius: radius.pill, paddingHorizontal: space[5], minHeight: 46, justifyContent: 'center', marginTop: space[2] },
  btnTxt: { fontSize: font.md, fontWeight: '700' },
});
