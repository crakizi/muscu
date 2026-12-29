// La photo de la couverture (24/12/2026) : elle RESTE SUR L'APPAREIL, comme les photos d'exercices (jamais envoyée ni synchronisée).
// Une photo par séance : Documents/couv/<séance>-<n>.jpg, réduite et refaite en JPEG (les infos cachées de la photo, comme le lieu, sont perdues).
// La liste (nom, taille, cadrage) est dans AsyncStorage. Changer ou retirer la photo efface le fichier.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';

import { call } from './bridge';
import type { Photo } from './carte-couverture';

type Rec = Omit<Photo, 'src'> & { name: string };
const KEY = 'muscu_couv', COTE = 1920; // plus grand côté gardé
const dir = () => new Directory(Paths.document, 'couv');
const lire = async (): Promise<Record<string, Rec>> => { try { return JSON.parse((await AsyncStorage.getItem(KEY)) || '{}'); } catch { return {}; } };
const ecrire = async (id: string, r: Rec | null) => { const m = await lire(); if (r) m[id] = r; else delete m[id]; await AsyncStorage.setItem(KEY, JSON.stringify(m)); };
const subs = new Set<() => void>(), dire = () => subs.forEach(f => f()); // un écran a changé la photo : les autres la relisent
const nom = (src: string) => src.slice(src.lastIndexOf('/') + 1);

// « Mes cartes » est une page web du même téléphone : elle reçoit une copie réduite (rien ne quitte l'appareil)
const copie = (id: string, p: object | null) => { call('cardPhoto', id, p).catch(() => {}); };

// la photo de cette séance ; undefined tant qu'on ne sait pas
export function usePhoto(id?: string) {
  const [p, setP] = useState<Photo | null | undefined>(undefined);
  useEffect(() => { let on = true; const get = () => { if (id) lire().then(m => { if (!on) return; const r = m[id], f = r && new File(dir(), r.name); setP(r && f && f.exists ? { src: f.uri, w: r.w, h: r.h, x: r.x, y: r.y, z: r.z } : null); }); }; get(); subs.add(get); return () => { on = false; subs.delete(get); }; }, [id]);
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
  const p: Photo = { src: f.uri, w: j.width, h: j.height, x: 0.5, y: 0.5, z: 1 }; await ecrire(id, { name: nom(p.src), w: p.w, h: p.h, x: p.x, y: p.y, z: p.z }); if (old) effacer(old); dire();
  const k2 = 720 / Math.max(j.width, j.height), m = ImageManipulator.manipulate(f.uri); if (k2 < 1) m.resize(j.width >= j.height ? { width: 720 } : { height: 720 });
  try { const s = await (await m.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true }); if (s.base64) copie(id, { src: `data:image/jpeg;base64,${s.base64}`, w: s.width, h: s.height, x: p.x, y: p.y, z: p.z }); } catch {}
  return p;
}
export async function cadrer(id: string, p: Photo) { await ecrire(id, { name: nom(p.src), w: p.w, h: p.h, x: p.x, y: p.y, z: p.z }); dire(); copie(id, { x: p.x, y: p.y, z: p.z }); }
const effacer = (p: Photo) => { try { const f = new File(p.src); if (f.exists) f.delete(); } catch {} };
export async function retirerPhoto(id: string, p: Photo) { await ecrire(id, null); effacer(p); dire(); copie(id, null); }
