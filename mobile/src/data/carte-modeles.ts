// LES MODÈLES DE CARTES AU CHOIX (24/12/2026). Pour en ajouter un : son fichier, puis une ligne ici (et la même chose dans l'app web :
// dev/src/carte<nom>.js, build.py). À partir de deux au choix, « Partager » montre le choix du modèle tout seul.
import { COUVERTURE } from './carte-couverture.ts';
import type { DrawOpt, Modele } from './carte-dessin.ts';
import { DISQUE } from './carte-disque.ts';
import type { Card } from './cartes.ts';

export const MODELES: Modele[] = [DISQUE, COUVERTURE];
export const LIBRES = MODELES.filter(m => !m.for); // au choix de la personne
export const modeleOf = (id?: string, k?: string) => MODELES.find(m => m.for && m.for === k) ?? LIBRES.find(m => m.id === id) ?? LIBRES[0]; // modèle retiré depuis : le premier
export const cdCard = (c: Card, o: DrawOpt & { m?: string } = {}) => modeleOf(o.m, c.k).draw(c, o);
