// Vignette d'exercice : la photo de départ (0.jpg) free-exercise-db → son id, qui sert de nom au fichier de l'app
// (assets/exthumbs/<id>.jpg, 192 px). Une autre adresse (ou la photo de fin 1.jpg) → null : on la lit sur le réseau.
export function thumbId(uri: string | null | undefined): string | null {
  const m = uri ? /\/free-exercise-db@[^/]+\/exercises\/([^/]+)\/0\.jpg$/.exec(uri) : null;
  return m ? m[1] : null;
}
