// Photo ou vidéo d'un exercice perso (livraison 3a, choix de Vuthy le 30/11) : elle RESTE SUR L'APPAREIL, comme les
// photos de bilan (jamais envoyée ni synchronisée). Fichier dans Documents/exmedia, liste (nom du fichier) dans AsyncStorage.
// Choisie dans la galerie seulement : pas d'autorisation caméra ni micro en plus.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useSyncExternalStore } from 'react';

import { entryFileName, type MediaEntry, mediaFileName } from './exmedia-name';

export type ExMedia = { uri: string; kind: 'photo' | 'video' };
const KEY = 'muscu_ex_media';
let map: Record<string, MediaEntry> = {};
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
AsyncStorage.getItem(KEY).then(v => { try { map = v ? JSON.parse(v) : {}; } catch { map = {}; } cache.clear(); emit(); }).catch(() => {});
const save = () => AsyncStorage.setItem(KEY, JSON.stringify(map)).catch(() => {});
const dir = () => new Directory(Paths.document, 'exmedia');
// chemin recalculé à chaque lecture (le dossier de l'app peut avoir changé) ; même objet tant que rien ne change
const cache = new Map<string, ExMedia | null>();
function read(id: string): ExMedia | null {
  if (cache.has(id)) return cache.get(id)!;
  const e = map[id], name = e ? entryFileName(e) : null;
  const v = e && name ? { uri: new File(dir(), name).uri, kind: e.kind } : null;
  cache.set(id, v); return v;
}

export function useExMedia(id?: string | null): ExMedia | null {
  return useSyncExternalStore(subscribe, () => (id ? read(id) : null));
}

// choisir dans la galerie → fichier temporaire (gardé seulement si on enregistre l'exercice)
export async function pickExMedia(): Promise<ExMedia | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.8, videoMaxDuration: 60, allowsEditing: false });
  const a = !r.canceled && r.assets?.[0];
  return a ? { uri: a.uri, kind: a.type === 'video' ? 'video' : 'photo' } : null;
}

// enregistrer pour cet exercice (copie dans Documents/exmedia), ou null pour retirer.
// On copie d'abord, puis on supprime l'ancien : si la copie échoue, l'ancienne photo reste.
export function setExMedia(id: string, m: ExMedia | null) {
  const old = map[id], oldName = old ? entryFileName(old) : null, cur = read(id);
  if (m && cur && m.uri === cur.uri) return; // inchangée
  if (m) {
    const d = dir(); try { d.create({ intermediates: true, idempotent: true }); } catch {}
    const name = mediaFileName(id, m.uri, m.kind, Date.now());
    try { new File(m.uri).copy(new File(d, name)); } catch { return; }
    map = { ...map, [id]: { name, kind: m.kind } };
  } else { const { [id]: _gone, ...rest } = map; map = rest; }
  if (oldName) { try { const f = new File(dir(), oldName); if (f.exists) f.delete(); } catch {} }
  cache.delete(id); save(); emit();
}
