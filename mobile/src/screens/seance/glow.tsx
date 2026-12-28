import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { Look } from '@/screens/seance/look';

// Fond de la séance : la couleur « page » et, par-dessus, deux lueurs douces en haut (couleurs « lueur1 » et « lueur2 » de la liste).
// Simple décor : sans les lueurs, la page garde sa couleur et tout reste lisible.
export function Glow({ L }: { L: Look }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: L.page }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`a${id}`} cx="12" cy="0" rx="70" ry="34" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={L.lueur1} /><Stop offset="1" stopColor={L.lueur1} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={`b${id}`} cx="100" cy="6" rx="60" ry="30" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={L.lueur2} /><Stop offset="1" stopColor={L.lueur2} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#a${id})`} />
        <Rect x="0" y="0" width="100" height="100" fill={`url(#b${id})`} />
      </Svg>
    </View>
  );
}
