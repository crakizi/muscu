// Photo / vidéo d'un exercice perso (livraison 3a) : on enregistre seulement le NOM du fichier dans Documents/exmedia,
// car le chemin complet du dossier de l'app change quand iOS met l'app à jour ou la réinstalle (relecture finale, 30/11).
export type MediaEntry = { name?: string; uri?: string; kind: 'photo' | 'video' };

export function mediaFileName(id: string, pickedUri: string, kind: 'photo' | 'video', now: number): string {
  const last = pickedUri.split('?')[0].split('/').pop() || '';
  const dot = last.lastIndexOf('.'), ext = dot > 0 ? last.slice(dot + 1).toLowerCase() : '';
  return `${id}-${now}.${/^[a-z0-9]{2,5}$/.test(ext) ? ext : kind === 'video' ? 'mov' : 'jpg'}`;
}

// entrée enregistrée → nom du fichier (les premières versions gardaient le chemin complet)
export function entryFileName(e: MediaEntry): string | null {
  if (e.name) return e.name;
  return e.uri ? e.uri.split('/').pop() || null : null;
}
