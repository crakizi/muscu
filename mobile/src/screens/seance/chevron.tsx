import Svg, { Path } from 'react-native-svg';

// Petite flèche dessinée (corrections du 28/12) : le caractère « ⌄ » tombait trop bas selon la police. Un tracé reste bien centré
// partout. La couleur vient de la liste unique (on la donne), jamais d'ici.
export function Chevron({ color, size = 14, up }: { color: string; size?: number; up?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" accessible={false}>
      <Path d={up ? 'M3.5 10.5 8 6l4.5 4.5' : 'M3.5 6 8 10.5 12.5 6'} stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}
