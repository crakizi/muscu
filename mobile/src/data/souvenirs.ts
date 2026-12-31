// Photos et petit mot d'une séance (rangement, lot C, 31/12/2026) : trois photos au plus. Tout RESTE SUR L'APPAREIL.
// Le moteur est dans la page web du même téléphone (SVX, dev/src/souvenirs.js), appelé par le pont : une seule écriture, et la page d'une
// séance passée les montre sans rien recopier. Ici : le menu normal du téléphone, et des copies réduites et refaites (sans lieu ni date cachés).
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { ActionSheetIOS, Alert, Platform } from 'react-native';

import { call } from './bridge';
import { tr } from './i18n';

export type Souvenirs = { note: string; ph: { k: string; src: string }[] };
export const MAX = 3, MOT = 200;
const COTE = 1600;
export const lireSouv = (id: string) => call<Souvenirs | null>('souvGet', id); // null : page web plus ancienne, rien n'est proposé
export const retirerSouv = (id: string, k: string) => call<Souvenirs | null>('souvDel', id, k);
export const remettreSouv = (id: string) => call<Souvenirs | null>('souvUndo', id);
export const motSouv = (id: string, txt: string) => call<boolean>('souvMot', id, txt);

const reduire = async (a: ImagePicker.ImagePickerAsset) => {
  const c = ImageManipulator.manipulate(a.uri); if (Math.max(a.width, a.height) > COTE) c.resize(a.width >= a.height ? { width: COTE } : { height: COTE });
  const s = await (await c.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true }); return `data:image/jpeg;base64,${s.base64}`;
};
async function choisir(camera: boolean, libres: number): Promise<ImagePicker.ImagePickerAsset[] | 'refus'> {
  if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return 'refus';
  const o = { mediaTypes: ['images'] as ImagePicker.MediaType[], quality: 1, exif: false };
  const r = camera ? await ImagePicker.launchCameraAsync(o) : await ImagePicker.launchImageLibraryAsync({ ...o, allowsMultipleSelection: libres > 1, selectionLimit: libres });
  return r.canceled ? [] : (r.assets || []).slice(0, libres);
}
// le menu du téléphone, pas un menu dessiné par l'app
const menu = () => new Promise<boolean | null>(ok => {
  const a = tr('Prendre une photo'), b = tr('Choisir une photo'), c = tr('Annuler');
  if (Platform.OS === 'ios') ActionSheetIOS.showActionSheetWithOptions({ options: [a, b, c], cancelButtonIndex: 2 }, n => ok(n === 0 ? true : n === 1 ? false : null));
  else Alert.alert(tr('Ajouter des photos'), undefined, [{ text: c, style: 'cancel', onPress: () => ok(null) }, { text: b, onPress: () => ok(false) }, { text: a, onPress: () => ok(true) }], { cancelable: true, onDismiss: () => ok(null) });
});
// ajoute une ou plusieurs photos ; rend le nouvel état, ou null si rien n'a changé
export async function ajouterSouv(id: string, libres: number, attend: (v: boolean) => void): Promise<Souvenirs | null> {
  const camera = await menu(); if (camera === null) return null; let out: Souvenirs | null = null, dit = '';
  try {
    const L = await choisir(camera, libres);
    if (L === 'refus') { Alert.alert(tr('Appareil photo non autorisé'), tr('Tu peux l’autoriser dans Réglages, ou choisir une photo déjà prise.')); return null; }
    if (L.length) attend(true);
    for (const a of L) { let src = ''; try { src = await reduire(a); } catch { dit = 'Cette photo n’a pas pu être lue. Essaie avec une autre.'; continue; }
      const r = await call<(Souvenirs & { say?: string }) | null>('souvAdd', id, src); if (r) { out = r; if (r.say) { dit = r.say; break; } } }
  } catch { dit = 'Cette photo n’a pas pu être lue. Essaie avec une autre.'; } finally { attend(false); }
  if (dit) Alert.alert(tr(dit)); return out;
}
