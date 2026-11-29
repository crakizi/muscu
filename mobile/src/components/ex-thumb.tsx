import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { THUMBS } from '@/data/exthumbs';
import { thumbId } from '@/data/thumb-id';
import { radius, type Tokens } from '@/theme';

// Vignette d'exercice (photo de départ, comme l'image de Liftin'), partout dans l'app (séance, aperçu, remplaçants).
// 1. le fichier de l'app (192 px, visible sans réseau — choix de Vuthy le 30/11) ; 2. sinon la photo en ligne, gardée
// sur le téléphone une fois vue ; 3. sinon (pas de photo, ou hors ligne jamais vue) : silhouette neutre.
export function ExThumb({ uri, t, size = 64 }: { uri?: string | null; t: Tokens; size?: number }) {
  const [err, setErr] = useState(false);
  const id = thumbId(uri), local = id ? THUMBS[id] : undefined;
  const src = local ?? (uri ? { uri } : null);
  return (
    <View style={[s.box, { width: size, height: size, backgroundColor: t.sunken }]}>
      {src && !err
        ? <Image source={src} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" transition={local ? 0 : 150} onError={() => setErr(true)} accessibilityIgnoresInvertColors />
        : <SymbolView name="figure.strengthtraining.traditional" size={Math.round(size * 0.46)} tintColor={t.muted} fallback={<Text style={{ color: t.muted, fontSize: Math.round(size * 0.4) }}>🏋</Text>} />}
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderRadius: radius.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
