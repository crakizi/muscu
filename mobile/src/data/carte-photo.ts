// La photo de la couverture (24/12/2026) : elle RESTE SUR L'APPAREIL, comme les photos d'exercices (jamais envoyée ni synchronisée).
// Une photo par séance : Documents/couv/<séance>-<n>.jpg, réduite et refaite en JPEG (les infos cachées de la photo, comme le lieu, sont perdues).
// La liste (nom, taille, cadrage) est dans AsyncStorage. Changer ou retirer la photo efface le fichier.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';

import type { Photo } from './carte-couverture';

type Rec = Omit<Photo, 'src'> & { name: string };
const KEY = 'muscu_couv', COTE = 1920; // plus grand côté gardé
const dir = () => new Directory(Paths.document, 'couv');
const lire = async (): Promise<Record<string, Rec>> => { try { return JSON.parse((await AsyncStorage.getItem(KEY)) || '{}'); } catch { return {}; } };
const ecrire = async (id: string, r: Rec | null) => { const m = await lire(); if (r) m[id] = r; else delete m[id]; await AsyncStorage.setItem(KEY, JSON.stringify(m)); };
const nom = (src: string) => src.slice(src.lastIndexOf('/') + 1);

// la photo de cette séance ; undefined tant qu'on ne sait pas
export function usePhoto(id?: string) {
  const [p, setP] = useState<Photo | null | undefined>(undefined);
  useEffect(() => { let on = true; if (id) lire().then(m => { if (!on) return; const r = m[id], f = r && new File(dir(), r.name); setP(r && f && f.exists ? { src: f.uri, w: r.w, h: r.h, x: r.x, y: r.y, z: r.z } : null); }); return () => { on = false; }; }, [id]);
  return [p, setP] as const;
}
// choisir (false) ou prendre (true) une photo ; null = abandon ; 'refus' = appareil photo non autorisé
export async function prendrePhoto(id: string, camera: boolean, old?: Photo | null): Promise<Photo | 'refus' | null> {
  if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return 'refus';
  const o = { mediaTypes: ['images'] as ImagePicker.MediaType[], quality: 1, exif: false }, r = camera ? await ImagePicker.launchCameraAsync(o) : await ImagePicker.launchImageLibraryAsync(o), a = !r.canceled && r.assets?.[0];
  if (!a) return null;
  const c = ImageManipulator.manipulate(a.uri), k = COTE / Math.max(a.width, a.height); if (k < 1) c.resize(a.width >= a.height ? { width: COTE } : { height: COTE });
  const j = await (await c.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.85 }), d = dir(); d.create({ intermediates: true, idempotent: true });
  const f = new File(d, `${id.replace(/[^\w-]/g, '_')}-${Date.now()}.jpg`); await new File(j.uri).copy(f);
  const p: Photo = { src: f.uri, w: j.width, h: j.height, x: 0.5, y: 0.5, z: 1 }; await cadrer(id, p); if (old) effacer(old); return p;
}
export const cadrer = (id: string, p: Photo) => ecrire(id, { name: nom(p.src), w: p.w, h: p.h, x: p.x, y: p.y, z: p.z });
const effacer = (p: Photo) => { try { const f = new File(p.src); if (f.exists) f.delete(); } catch {} };
export async function retirerPhoto(id: string, p: Photo) { await ecrire(id, null); effacer(p); }
