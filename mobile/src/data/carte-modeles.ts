// LES MODÈLES DE CARTES AU CHOIX (24/12/2026). Pour en ajouter un : son fichier, puis une ligne ici (et la même chose dans l'app web :
// dev/src/carte<nom>.js, build.py). À partir de deux, « Partager » montre le choix du modèle tout seul.
import type { DrawOpt, Modele } from './carte-dessin.ts';
import { DISQUE } from './carte-disque.ts';
import type { Card } from './cartes.ts';

export const MODELES: Modele[] = [DISQUE];
export const modeleOf = (id?: string) => MODELES.find(m => m.id === id) ?? MODELES[0]; // modèle retiré depuis : le premier
export const cdCard = (c: Card, o: DrawOpt & { m?: string } = {}) => modeleOf(o.m).draw(c, o);
