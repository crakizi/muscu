// Profil › Mes données (décision 3 de la Séance, 18/12) : la page web du Profil (dans la vue web) prépare le fichier
// (sauvegarde JSON ou tableau CSV pour Excel, dev/src/donnees.js) et l'envoie ici :
//  · { type: 'file', name, mime, text } → écrit dans le cache de l'app puis ouvert dans le partage iOS
//    (« Enregistrer dans Fichiers », AirDrop, Mail…) ;
//  · { type: 'pickFile' } → sélecteur de fichiers de l'iPhone (expo-file-system, déjà dans l'app : pas de nouveau module) ;
//    le texte du fichier choisi revient à la page web (restoreText, bridge.ts), qui montre le résumé avant de restaurer.
// L'app pose window.MUSCU_FILES (web-app.tsx) : sans ce drapeau (ancienne app), la page web ne propose pas ce chemin.
import { File, Paths } from 'expo-file-system';
import { Alert, Share } from 'react-native';

import { call } from './bridge';
import { decodeBytes, IMPORT_MAX } from './import-file';

export const safeName = (n: string) => (String(n || '').replace(/[^\w.-]/g, '_').replace(/^\.+/, '').slice(0, 80) || 'muscu.txt');

export async function shareFile(name: string, text: string) {
  const f = new File(Paths.cache, safeName(name));
  try { if (f.exists) f.delete(); f.create(); f.write(text); }
  catch { Alert.alert('Fichier impossible à créer', 'Réessaie dans un instant.'); return; }
  await Share.share({ url: f.uri }).catch(() => {});
}

export async function pickText(): Promise<string | null> {
  const r = await File.pickFileAsync({ mimeTypes: '*/*' }); // tout fichier : la page web vérifie que c'est bien une sauvegarde
  if (r.canceled || !r.result) return null;
  if (r.result.size > 30e6) { Alert.alert('Fichier trop gros', 'Ce n’est pas une sauvegarde de l’app.'); return null; } // même limite que la page web (donnees.js)
  return r.result.text();
}

// messages de la page web (web-app.tsx) ; true si le message était pour ce module
export function onFileMessage(m: { type?: string; name?: unknown; text?: unknown }): boolean {
  if (m.type === 'file' && typeof m.text === 'string') { shareFile(String(m.name ?? ''), m.text); return true; }
  // « Récupérer mon historique » (23/12) : un fichier CSV d'une autre appli ou un tableau ; lu en octets et décodé ici (accents justes),
  // puis l'assistant de la page web prend la suite (importText, bridge.ts)
  if (m.type === 'pickImport') {
    File.pickFileAsync({ mimeTypes: '*/*' }).then(async r => {
      if (r.canceled || !r.result) return;
      if (r.result.size > IMPORT_MAX) { Alert.alert('Fichier trop gros', 'Choisis le fichier CSV sorti de ton ancienne appli.'); return; }
      const text = decodeBytes(await r.result.bytes());
      call('importText', text, r.result.name).catch(() => {});
    }).catch(() => Alert.alert('Fichier illisible', 'Choisis le fichier CSV sorti de ton ancienne appli.'));
    return true;
  }
  if (m.type === 'pickFile') {
    pickText().then(t => { if (t != null) call('restoreText', t).catch(() => {}); })
      .catch(() => Alert.alert('Fichier illisible', 'Choisis le fichier enregistré avec « Sauvegarder ».'));
    return true;
  }
  return false;
}
