// Photo ou vidéo d'un exercice perso (livraison 3a, choix de Vuthy le 30/11) : elle RESTE SUR L'APPAREIL, comme les
// photos de bilan (jamais envoyée ni synchronisée). Fichier dans Documents/exmedia, liste dans AsyncStorage.
// Choisie dans la galerie seulement : pas d'autorisation caméra ni micro en plus.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useSyncExternalStore } from 'react';

export type ExMedia = { uri: string; kind: 'photo' | 'video' };
const KEY = 'muscu_ex_media';
let map: Record<string, ExMedia> = {};
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
AsyncStorage.getItem(KEY).then(v => { try { map = v ? JSON.parse(v) : {}; } catch { map = {}; } emit(); }).catch(() => {});
const save = () => AsyncStorage.setItem(KEY, JSON.stringify(map)).catch(() => {});

export function useExMedia(id?: string | null): ExMedia | null {
  return useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => (id ? map[id] || null : null));
}

// choisir dans la galerie → fichier temporaire (gardé seulement si on enregistre l'exercice)
export async function pickExMedia(): Promise<ExMedia | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.8, videoMaxDuration: 60, allowsEditing: false });
  const a = !r.canceled && r.assets?.[0];
  return a ? { uri: a.uri, kind: a.type === 'video' ? 'video' : 'photo' } : null;
}

// enregistrer pour cet exercice (copie dans Documents/exmedia), ou null pour retirer
export function setExMedia(id: string, m: ExMedia | null) {
  const old = map[id];
  if (old && (!m || m.uri !== old.uri)) { try { const f = new File(old.uri); if (f.exists) f.delete(); } catch {} }
  if (!m) { delete map[id]; } else if (!old || m.uri !== old.uri) {
    const dir = new Directory(Paths.document, 'exmedia'); try { dir.create({ intermediates: true, idempotent: true }); } catch {}
    const ext = (m.uri.split('?')[0].split('.').pop() || (m.kind === 'video' ? 'mov' : 'jpg')).toLowerCase();
    const dest = new File(dir, `${id}-${Date.now()}.${ext}`);
    try { new File(m.uri).copy(dest); map[id] = { uri: dest.uri, kind: m.kind }; } catch { return; }
  }
  map = { ...map }; save(); emit();
}
