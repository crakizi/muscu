// Le personnage (étape 2, 28/12/2026). IMAGES PROVISOIRES, faites par un outil d'images : pour les changer, remplacer les deux fichiers de
// assets/kettle/ (mêmes noms), puis « python3 dev/tools/kettle_sync.py » pour l'app web. Rien d'autre à toucher.
import { Image } from 'expo-image';
import { Image as RNImage } from 'react-native';

const SRC = { content: require('../../assets/kettle/kettle-content.webp'), seance: require('../../assets/kettle/kettle-seance.webp') } as const;
const src = (k: keyof typeof SRC) => { const a = RNImage.resolveAssetSource(SRC[k]); return { uri: a?.uri ?? '', width: a?.width ?? (k === 'content' ? 338 : 380), height: a?.height ?? 420 }; }; // tailles lues dans le fichier ; à défaut, celles d'aujourd'hui

export function Kettle({ k, height }: { k: keyof typeof SRC; height: number }) {
  const a = src(k);
  return <Image source={SRC[k]} style={{ height, width: height * a.width / a.height }} contentFit="contain" accessible={false} />;
}
// pour la carte à partager (sans photo, le personnage est sur la couverture)
export const kettleIll = () => { const a = src('seance'); return { src: a.uri, w: a.width, h: a.height }; };
