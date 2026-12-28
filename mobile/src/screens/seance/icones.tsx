import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Petites icônes dessinées de la séance (corrections du 28/12) : la coche, le minuteur et le calendrier. Les caractères « ✓ », « ⏱ »
// et « 📅 » changent de forme d'un téléphone à l'autre (émoji sur Android) : un tracé reste le même partout. Mêmes tracés que l'app
// web (dev/src/seancetab.js et seancelook.css). La couleur vient de la liste unique (on la donne), jamais d'ici.
type P = { color: string; size?: number };

// la coche des ronds (séries, tours finis, échauffement, feuille « Superset avec… »)
export function Coche({ color, size = 16 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12" accessible={false}>
      <Path d="M2 6.4l2.7 2.7L10 3.6" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

// le minuteur : le rond de l'en-tête et la pastille de repos d'un exercice
export function Minuteur({ color, size = 20 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Circle cx={12} cy={13} r={8} stroke={color} strokeWidth={2} fill="none" />
      <Path d="M12 9v4l2.5 2M9.5 2.5h5" stroke={color} strokeWidth={2} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

// le calendrier (« Noter une séance passée »)
export function Calendrier({ color, size = 22 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Rect x={3.5} y={5} width={17} height={15.5} rx={2.5} stroke={color} strokeWidth={2} fill="none" />
      <Path d="M3.5 9.5h17M8 3v4M16 3v4" stroke={color} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d="M7.5 13h1M11.5 13h1M15.5 13h1M7.5 16.5h1M11.5 16.5h1" stroke={color} strokeWidth={2} strokeLinecap="round" fill="none" />
    </Svg>
  );
}
