// File des appuis faits sur la carte de l'écran verrouillé (ios/GestesFile.swift). Absente dans Expo Go, sur le web et sur Android :
// l'app marche alors comme avant, sans carte.
import { requireOptionalNativeModule } from 'expo';

type Natif = { lire(): { id: string; cible: string; at: number }[]; effacer(ids: string[]): void; fini(): void; addListener(e: 'appui', f: () => void): { remove(): void } };
export const GestesNatif = requireOptionalNativeModule<Natif>('GestesSeance');
