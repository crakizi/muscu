// L'app web actuelle (https://crakizi.github.io/muscu) affichée en plein écran dans l'app iPhone.
// Elle garde sa propre connexion et sa propre synchro Supabase (on se connecte une fois dans Profil → Compte) :
// partager la connexion de l'app iPhone ferait renouveler le même jeton des deux côtés, ce que Supabase refuse.
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { type ComponentType, type Ref, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';

import { INJECT, onWebMessage, setWeb, webFailed, webLoading, webStopped } from '@/data/bridge';
import { WEB_APP_URL } from '@/data/config';
import { onFileMessage } from '@/data/files';
import { apresArret, type Echec, TEXTE_ECHEC } from '@/data/page-web';
import { font, radius, space, useTokens } from '@/theme';

const HOST = new URL(WEB_APP_URL).host;
// Les types de react-native-webview ne suivent pas encore React 19.3 (props vues comme « never ») : on les précise.
const Web = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebView> }>;
// Signale à l'app web qu'elle tourne dans l'app iPhone (pour de futurs ponts : vibrations, notifications…)
// MUSCU_FILES : l'app sait recevoir un fichier à partager et ouvrir le sélecteur de fichiers (Profil › Mes données, data/files.ts)
// MUSCU_CARDS : l'app sait ouvrir « Partager » (cartes) pour une séance de l'historique (message cards, 24/12)
// MUSCU_IMPORT : l'app sait ouvrir le sélecteur pour « Récupérer mon historique » (message pickImport, 23/12)
const BEFORE = `window.MUSCU_EXPO = true; window.MUSCU_FILES = true; window.MUSCU_IMPORT = true; window.MUSCU_CARDS = true; true;`;

export function WebApp() {
  const t = useTokens('commun');
  const ref = useRef<WebView>(null);
  const [failed, setFailed] = useState<Echec | null>(null), arrets = useRef<number[]>([]);
  const fail = (e: Echec) => { SplashScreen.hideAsync(); webFailed(); setFailed(e); };
  // iOS a arrêté la page (mémoire) : avant, elle restait blanche jusqu'à la fermeture de l'app (24/12)
  const onStop = () => { const r = apresArret(arrets.current, Date.now()); arrets.current = r.arrets; if (r.recharger) { webStopped(); ref.current?.reload(); } else { arrets.current = []; fail('arret'); } };

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const m = JSON.parse(e.nativeEvent.data);
      onWebMessage(m);
      onFileMessage(m);
      if (m.type === 'cards' && typeof m.id === 'string') router.push({ pathname: '/partager', params: { id: m.id, ...(m.own ? { own: '1' } : {}) } } as never);
      if (m.type === 'haptic') Haptics.impactAsync(m.style === 'heavy' ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light);
    } catch {}
  };

  if (failed) {
    return (
      <View style={[s.center, { backgroundColor: t.page }]}>
        <Text style={[s.title, { color: t.text }]}>{TEXTE_ECHEC[failed].titre}</Text>
        <Text style={[s.sub, { color: t.muted }]}>{TEXTE_ECHEC[failed].texte}</Text>
        <Pressable onPress={() => setFailed(null)} style={[s.btn, { backgroundColor: t.action }]} accessibilityRole="button">
          <Text style={[s.btnTxt, { color: t.onAction }]}>Réessayer</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Web
      ref={w => { ref.current = w; setWeb(w); }}
      source={{ uri: WEB_APP_URL }}
      style={{ flex: 1, backgroundColor: t.page }}
      injectedJavaScriptBeforeContentLoaded={BEFORE}
      injectedJavaScript={INJECT}
      onLoadStart={webLoading}
      onMessage={onMessage}
      onLoadEnd={() => SplashScreen.hideAsync()}
      onError={() => fail('reseau')}
      onHttpError={() => fail('serveur')} // la page elle-même (erreur 404, 500…), pas ses images
      onContentProcessDidTerminate={onStop}
      startInLoadingState
      renderLoading={() => <View style={[s.center, { backgroundColor: t.page }]}><ActivityIndicator /></View>}
      // l'app web gère elle-même les marges de l'encoche et de la barre du bas (viewport-fit=cover)
      contentInsetAdjustmentBehavior="never"
      automaticallyAdjustContentInsets={false}
      bounces={false}
      allowsBackForwardNavigationGestures={false}
      // scanner (caméra), photos de plats et de physique
      mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      // liens vers d'autres sites (sources, Spotify…) : ouverts dans Safari, pas dans l'app
      onShouldStartLoadWithRequest={(req: ShouldStartLoadRequest) => {
        try {
          const u = new URL(req.url);
          if (req.isTopFrame !== false && (u.protocol === 'http:' || u.protocol === 'https:') && u.host !== HOST) { Linking.openURL(req.url); return false; }
        } catch {}
        return true;
      }}
    />
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[5], gap: space[3] },
  title: { fontSize: font.xl, fontWeight: '700' },
  sub: { fontSize: font.md, textAlign: 'center' },
  btn: { marginTop: space[3], paddingVertical: space[3], paddingHorizontal: space[5], borderRadius: radius.md },
  btnTxt: { fontSize: font.md, fontWeight: '600' },
});
