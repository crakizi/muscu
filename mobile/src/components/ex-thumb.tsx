import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useExMedia } from '@/data/exmedia';
import { THUMBS } from '@/data/exthumbs';
import { thumbId } from '@/data/thumb-id';
import { radius, type Tokens } from '@/theme';

// Vignette d'exercice (photo de départ, comme l'image d'une autre appli), partout dans l'app (séance, aperçu, remplaçants).
// 1. le fichier de l'app (192 px, visible sans réseau — choix de Vuthy le 30/11) ; 2. sinon la photo en ligne, gardée
// sur le téléphone une fois vue ; 3. sinon (pas de photo, ou hors ligne jamais vue) : silhouette neutre.
// wide : toute la largeur, « size » de haut (page « Réglage de la machine »)
// 0. exercice perso : sa photo de l'appareil (une vidéo = pictogramme ▶)
export function ExThumb({ uri, exId, t, size = 64, wide }: { uri?: string | null; exId?: string; t: Tokens; size?: number; wide?: boolean }) {
  const [err, setErr] = useState(false);
  const mine = useExMedia(exId);
  const id = thumbId(uri), local = id ? THUMBS[id] : undefined;
  const src = mine?.kind === 'photo' ? { uri: mine.uri } : local ?? (uri ? { uri } : null);
  if (mine?.kind === 'video') return (
    <View style={[s.box, { width: wide ? '100%' : size, height: size, backgroundColor: t.sunken }]}>
      <SymbolView name="play.rectangle.fill" size={Math.round(size * 0.46)} tintColor={t.muted} fallback={<Text style={{ color: t.muted }}>▶</Text>} />
    </View>
  );
  return (
    <View style={[s.box, { width: wide ? '100%' : size, height: size, backgroundColor: t.sunken }]}>
      {src && !err
        ? <Image source={src} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" transition={local ? 0 : 150} onError={() => setErr(true)} accessibilityIgnoresInvertColors />
        : <SymbolView name="figure.strengthtraining.traditional" size={Math.round(size * 0.46)} tintColor={t.muted} fallback={<Text style={{ color: t.muted, fontSize: Math.round(size * 0.4) }}>🏋</Text>} />}
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderRadius: radius.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
