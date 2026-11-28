// Mannequin animé de la fiche exercice : la visionneuse 3D de l'app web (dev/build.py --viewer), embarquée dans l'app.
// Au 1er affichage, viewer.html et le modèle body2.bin sont copiés dans le dossier de l'app → marche hors ligne.
// Les muscles qui travaillent clignotent en rouge (portion précise > principaux > secondaires rouge pâle).
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { type ComponentType, type Ref, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';

import { font, radius, space, type Tokens } from '@/theme';

const Web = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebView> }>;

export type BodyParams = { prim: string[]; sec: string[]; focus: string[]; pat: string; view: 'front' | 'back' };

// copie des fichiers (une fois par version de la visionneuse)
let ready: Promise<{ html: string; dir: string }> | null = null;
function prepare() {
  if (ready) return ready;
  ready = (async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- fichiers de l'app (Metro)
    const mods = [require('../../assets/viewer/viewer.html'), require('../../assets/viewer/body2.bin')];
    const assets = mods.map(m => Asset.fromModule(m));
    const dir = new Directory(Paths.document, 'viewer');
    if (!dir.exists) dir.create();
    const html = new File(dir, 'viewer.html'), bin = new File(dir, 'body2.bin'), stamp = new File(dir, 'version.txt');
    const version = assets.map(a => a.hash).join('-');
    if (!(html.exists && bin.exists && stamp.exists && stamp.textSync() === version)) {
      await Promise.all(assets.map(a => a.downloadAsync()));
      new File(assets[0].localUri!).copy(html, { overwrite: true });
      new File(assets[1].localUri!).copy(bin, { overwrite: true });
      stamp.write(version);
    }
    return { html: html.uri, dir: dir.uri };
  })().catch(e => { ready = null; throw e; });
  return ready;
}

export function BodyViewer({ p, t, dark, height = 300 }: { p: BodyParams; t: Tokens; dark: boolean; height?: number }) {
  const [src, setSrc] = useState<{ html: string; dir: string } | null>(null);
  const [state, setState] = useState<'load' | 'ok' | 'err'>('load');
  const ref = useRef<WebView>(null);
  const params = { ...p, dark, colors: { prim: t.fn.musc, bg: t.sunken, accent: t.accent } };
  const json = JSON.stringify(params);

  useEffect(() => { prepare().then(setSrc, () => setState('err')); }, []);
  // changement de thème ou d'exercice : la visionneuse se redessine sans se recharger
  const [initial] = useState(json); // paramètres du 1er chargement
  const sent = useRef(json);
  useEffect(() => { if (state === 'ok' && json !== sent.current) { sent.current = json; ref.current?.injectJavaScript(`window.viewerShow && window.viewerShow(${json}); true;`); } }, [json, state]);

  const onMessage = (e: WebViewMessageEvent) => { try { const m = JSON.parse(e.nativeEvent.data); if (m.type === 'ready') setState('ok'); if (m.type === 'error') setState('err'); } catch {} };

  return (
    // pointerEvents none : un glissement sur le mannequin fait défiler / agrandir la feuille (sinon seule une petite zone de texte le permettait)
    <View pointerEvents="none" style={[s.box, { height, backgroundColor: t.sunken }]} accessibilityLabel="Mannequin animé : les muscles qui travaillent clignotent en rouge">
      {src && (
        <Web
          ref={ref}
          source={{ uri: src.html }}
          originWhitelist={['*']}
          allowFileAccess
          allowFileAccessFromFileURLs
          allowingReadAccessToURL={src.dir}
          injectedJavaScriptBeforeContentLoaded={`window.__VIEWER_P = ${initial}; true;`}
          onMessage={onMessage}
          scrollEnabled={false}
          bounces={false}
          style={{ flex: 1, backgroundColor: t.sunken, opacity: state === 'ok' ? 1 : 0 }}
        />
      )}
      {state !== 'ok' && (
        <View style={[StyleSheet.absoluteFill, s.center]}>
          {state === 'load' ? <ActivityIndicator /> : <Text style={[s.err, { color: t.muted }]}>Le mannequin n’a pas pu s’afficher.</Text>}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderRadius: radius.lg, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center', padding: space[4] },
  err: { fontSize: font.sm, textAlign: 'center' },
});
