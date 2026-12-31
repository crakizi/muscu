// L'ancienne photo de la couverture (24/12/2026, retirée de la carte le 31/12/2026). La carte garde toujours le personnage.
// Les photos déjà mises ne sont pas effacées : Documents/couv/<séance>-<n>.jpg et leur liste (AsyncStorage) restent là, et la page web du même
// téléphone, qui en avait reçu une copie, les montre avec la séance (dev/src/souvenirs.js). Ici : seulement l'effacer, si la personne
// la retire, si sa séance est supprimée pour de bon, ou avec « Supprimer mon compte » en effaçant l'appareil.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

const KEY = 'muscu_couv';
export async function oublierCouv(id: string) {
  try {
    const m = JSON.parse((await AsyncStorage.getItem(KEY)) || '{}') as Record<string, { name: string }>, r = m[id]; if (!r) return;
    delete m[id]; await AsyncStorage.setItem(KEY, JSON.stringify(m)); const f = new File(new Directory(Paths.document, 'couv'), r.name); if (f.exists) f.delete();
  } catch {}
}
// tout effacer, sauf les séances d'un autre compte de ce téléphone (keep) ; les fichiers restés sans liste partent aussi
export async function viderCouv(keep: string[]) {
  try {
    const m = JSON.parse((await AsyncStorage.getItem(KEY)) || '{}') as Record<string, { name: string }>, k = Object.fromEntries(Object.entries(m).filter(([id]) => keep.includes(id)));
    if (Object.keys(k).length) await AsyncStorage.setItem(KEY, JSON.stringify(k)); else await AsyncStorage.removeItem(KEY);
    const noms = new Set(Object.values(k).map(x => x.name)), d = new Directory(Paths.document, 'couv'); if (d.exists) for (const f of d.list()) if (f instanceof File && !noms.has(f.name)) f.delete();
  } catch {}
}
