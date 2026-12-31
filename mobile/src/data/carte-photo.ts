// L'ancienne photo de la couverture (24/12/2026, retirée de la carte le 31/12/2026). La carte garde toujours le personnage.
// Les photos déjà mises ne sont pas effacées : Documents/couv/<séance>-<n>.jpg et leur liste (AsyncStorage) restent là, et la page web du même
// téléphone, qui en avait reçu une copie, les montre avec la séance (dev/src/souvenirs.js). Ici : seulement l'effacer si la personne la retire.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

const KEY = 'muscu_couv';
export async function oublierCouv(id: string) {
  try {
    const m = JSON.parse((await AsyncStorage.getItem(KEY)) || '{}') as Record<string, { name: string }>, r = m[id]; if (!r) return;
    delete m[id]; await AsyncStorage.setItem(KEY, JSON.stringify(m)); const f = new File(new Directory(Paths.document, 'couv'), r.name); if (f.exists) f.delete();
  } catch {}
}
