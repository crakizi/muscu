import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { call } from '@/data/bridge';
import { Feel, Haptics } from '@/data/feel';
import { font, radius, space, useTokens } from '@/theme';

// Voix du coach (décision de Vuthy du 19/12) : éteinte au départ, proposée UNE seule fois, à la fin d'une séance (feuille du bas).
// « Oui, essayer » l'allume (et la fait entendre), « Non merci » ne la repropose jamais ; elle se règle ensuite dans Profil › Sons et vibrations.
export const VoiceOffer = {
  pending: false, // à montrer après « Records du jour » s'il s'ouvre d'abord
  // après « Terminer » : demander à l'app web si la voix n'a jamais été proposée
  check(after: number) { call<boolean>('voiceDue').then(due => { if (!due) return; if (after < 0) VoiceOffer.pending = true; else setTimeout(() => router.push('/voix' as never), after); }).catch(() => {}); },
  // « Records du jour » fermé : la proposition attendait
  next() { if (!VoiceOffer.pending) return; VoiceOffer.pending = false; setTimeout(() => router.push('/voix' as never), 450); },
};

export function VoixOffre() {
  const t = useTokens('muscu'), ins = useSafeAreaInsets(), dark = useColorScheme() === 'dark';
  const [busy, setBusy] = useState(false);
  const answer = (yes: boolean) => {
    if (busy) return; setBusy(true); Haptics.selectionAsync();
    call('voiceAnswer', yes).catch(() => {}).finally(() => {
      if (yes) { Feel.set({ ...Feel.get(), voice: true, voiceAsked: true }); Feel.test('voice'); }
      if (router.canGoBack()) router.back();
    });
  };
  return (
    <View style={[s.wrap, { backgroundColor: t.page, paddingBottom: ins.bottom + space[4] }]}>
      <SymbolView name="headphones" size={44} tintColor={t.text} style={s.ico} />
      <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Tu veux que l’appli te parle pendant le repos ?</Text>
      <Text style={[s.sub, { color: t.muted }]}>« Repos fini, 87,5 kg × 8 », par-dessus ta musique, sans la couper.</Text>
      <Pressable onPress={() => answer(true)} disabled={busy} style={[s.btn, { backgroundColor: t.action }]} accessibilityRole="button">
        <Text style={[s.btnTxt, { color: t.onAction }]}>Oui, essayer</Text>
      </Pressable>
      <Pressable onPress={() => answer(false)} disabled={busy} style={[s.btn, { backgroundColor: dark ? t.card : t.soft }]} accessibilityRole="button">
        <Text style={[s.btnTxt, { color: t.text }]}>Non merci</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: space[5], paddingTop: space[5], alignItems: 'stretch' },
  ico: { width: 44, height: 44, alignSelf: 'center', marginBottom: space[3] },
  title: { fontSize: font.xl, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: font.md, textAlign: 'center', marginTop: space[2], marginBottom: space[4] },
  btn: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', marginTop: space[2] },
  btnTxt: { fontSize: font.md, fontWeight: '700' },
});
