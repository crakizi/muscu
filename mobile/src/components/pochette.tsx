import Svg, { Path } from 'react-native-svg';

// Pochette fermée d'une carte de séance (24/12/2026) : dessin PROVISOIRE, même forme que l'app web (CK_BAG, dev/src/finvue.js)
export function Pochette({ size, color, line }: { size: number; color: string; line: string }) {
  return (
    <Svg width={size * 0.8} height={size} viewBox="0 0 120 150">
      <Path d="M12 14l8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6v122l-8 6-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6-8-6z" fill={color} />
      <Path d="M12 30h96M12 120h96" stroke={line} strokeWidth={2.5} opacity={0.6} />
    </Svg>
  );
}
