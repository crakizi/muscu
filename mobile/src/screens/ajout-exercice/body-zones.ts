// Silhouette face / dos de la feuille « Muscle » (maquette recherche, Vuthy 29/11) : formes simples (repère 100 × 200),
// chaque zone touchable = une partie précise du corps (groupe de volume de MUSCLES) → les muscles acceptés dans « prim ».
// Même dessin côté web : dev/src/ui.js (EX_BODY).
export type Shape = { c?: [number, number, number]; r?: [number, number, number, number] }; // cercle (cx, cy, r) ou rectangle (x, y, w, h)
export type Zone = { label: string; muscles: string[]; shapes: Shape[] };

// le corps (gris), dessous les zones
export const BODY: Shape[] = [
  { c: [50, 15, 10] }, { r: [45, 24, 10, 8] }, { r: [30, 31, 40, 58] }, { c: [27, 37, 8] }, { c: [73, 37, 8] },
  { r: [16, 41, 11, 31] }, { r: [73, 41, 11, 31] }, { r: [13, 73, 10, 31] }, { r: [77, 73, 10, 31] },
  { r: [32, 86, 36, 15] }, { r: [33, 98, 15, 46] }, { r: [52, 98, 15, 46] }, { r: [35, 146, 12, 38] }, { r: [53, 146, 12, 38] },
  { r: [34, 184, 13, 7] }, { r: [53, 184, 13, 7] },
];
export const FRONT: Zone[] = [
  { label: 'Épaules (avant, côtés)', muscles: ['delt_ant', 'delt_lat'], shapes: [{ c: [27, 37, 7] }, { c: [73, 37, 7] }] },
  { label: 'Pectoraux', muscles: ['pec_up', 'pec_mid'], shapes: [{ r: [34, 36, 15, 16] }, { r: [51, 36, 15, 16] }] },
  { label: 'Biceps', muscles: ['biceps_long', 'biceps_short', 'brachialis'], shapes: [{ r: [17, 45, 9, 24] }, { r: [74, 45, 9, 24] }] },
  { label: 'Avant-bras', muscles: ['brachioradialis', 'forearm'], shapes: [{ r: [14, 76, 8, 25] }, { r: [78, 76, 8, 25] }] },
  { label: 'Abdos', muscles: ['abs', 'obliques'], shapes: [{ r: [39, 55, 22, 30] }] },
  { label: 'Quadriceps', muscles: ['quads'], shapes: [{ r: [34, 101, 13, 40] }, { r: [53, 101, 13, 40] }] },
  { label: 'Adducteurs', muscles: ['adductors'], shapes: [{ r: [46, 102, 8, 22] }] },
];
export const BACK: Zone[] = [
  { label: 'Trapèzes', muscles: ['traps_up'], shapes: [{ r: [39, 29, 22, 10] }] },
  { label: 'Épaules arrière', muscles: ['delt_post'], shapes: [{ c: [27, 37, 7] }, { c: [73, 37, 7] }] },
  { label: 'Dos – largeur', muscles: ['lats', 'teres'], shapes: [{ r: [31, 42, 11, 30] }, { r: [58, 42, 11, 30] }] },
  { label: 'Dos – épaisseur', muscles: ['traps_mid', 'traps_low'], shapes: [{ r: [43, 41, 14, 24] }] },
  { label: 'Lombaires', muscles: ['erectors'], shapes: [{ r: [42, 67, 16, 17] }] },
  { label: 'Triceps', muscles: ['triceps_long', 'triceps_latmed'], shapes: [{ r: [17, 45, 9, 24] }, { r: [74, 45, 9, 24] }] },
  { label: 'Avant-bras', muscles: ['brachioradialis', 'forearm'], shapes: [{ r: [14, 76, 8, 25] }, { r: [78, 76, 8, 25] }] },
  { label: 'Fessiers', muscles: ['glutes_max', 'glutes_med'], shapes: [{ r: [33, 87, 34, 15] }] },
  { label: 'Ischios', muscles: ['hamstrings'], shapes: [{ r: [34, 104, 13, 38] }, { r: [53, 104, 13, 38] }] },
  { label: 'Mollets', muscles: ['calves'], shapes: [{ r: [36, 148, 10, 32] }, { r: [54, 148, 10, 32] }] },
];
