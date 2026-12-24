import { lireLien, Liens } from '@/data/liens';

// Lien muscu://… (carte de séance, widgets) : l'app s'ouvre sur sa page, et liens-run.tsx ouvre le bon écran dès que tout est prêt.
// App déjà ouverte : null, sinon une deuxième page d'accueil (et une deuxième page web) s'empilerait sur la première.
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  const i = lireLien(path); if (!i) return path; Liens.poser(i); return initial ? '/' : null;
}
