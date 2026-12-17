# Conseil de charge : plan de code (17/12/2026)

> Plan seulement, **rien n'est codé** (consigne de Vuthy, nuit du 17/12). Cahier des charges : `docs/superpowers/specs/2026-12-10-conseil-de-charge-design.md`, sur la branche `origin/claude/conseil-de-charge` (`7c334ac`, à fusionner avant de commencer : documents seulement). Les numéros « § » ci-dessous renvoient à ce cahier.

**But** : le RIR caché au départ, la page « Conseil de charge », les séries suivantes qui suivent la série du jour, puis la règle générale (monter, baisser, reprendre, stagner). Le conseil ne part que des séries validées et marche sans le RIR.

## Ce qui existe déjà (lu dans le code le 17/12)
| Sujet | Où | À savoir |
|---|---|---|
| Calcul du conseil | `suggestion()` dans `dev/src/core.js` | double progression : + 1 palier si toutes les séries à la charge la plus lourde atteignent le haut ; sinon on garde. Aucune baisse, aucune reprise |
| Autres mesures (lesté, assisté, durée…) | `sugM()` dans `dev/src/measure.js`, copie `mobile/src/data/measure.ts` | reste tel quel : le cahier ne parle que du poids × reps |
| Phrases | `sugPill()` (`core.js`) et `mobile/src/data/sug.ts` | mêmes textes écrits deux fois ; deux phrases parlent du RIR (première fois) |
| Palier | `incOf()` dans `dev/src/reglmuscu.js` | barre = 2 × plus petit disque si réglé, sinon `profile().increment` (2,5). **Écart avec le cahier** (haltères 2 kg, machine 5 kg) : l'iPhone le fait déjà dans le pavé (`stepFor`, `seance-rows.ts`), pas le moteur |
| Stagnation | `stalled()` dans `core.js` | les 3 dernières séances ne dépassent pas la 4e : c'est bien « 3 séances sans progrès » |
| Reps grises et échauffement 50 / 70 / 85 % | `mobile/src/data/seance-rows.ts` | l'échauffement peut tomber sous le poids de la barre : à borner |
| Conversion entre matériels | `dev/src/conseil.js` (poids de départ) | **déjà réglé** : la 2e table de `seance-rows.ts` a été retirée le 10/12, le point 2 du § 10 du cahier est fait |
| RIR | `progRirOff()` et `progAdv().rir` dans `dev/src/progs.js` | allumé au départ aujourd'hui |

## Une seule écriture des règles
Nouveau fichier `dev/src/charge.js`, fonctions pures (ni écran, ni stockage), recopié dans l'app iPhone seulement pour un site publié plus ancien (même méthode que `edit-inject.ts`). Les cas du § 11 vont dans un seul fichier, `mobile/src/data/charge.cases.json`, lu par le test web et par le test iPhone.

```
chargeAdvice({ sets, range: [bas, haut], step, days, first, repsFirst: 'gros' | 'toujours', stalled, deload, rule? })
  → { w, reps, kind: 'first'|'back'|'down'|'up'|'keep', line: string | null }
followToday(rows, i, w)   → les lignes suivantes pas validées et pas tapées prennent w en gris
```
- `rule` : la place prévue pour la règle d'un programme (§ 9). Sans règle : la règle générale.
- `suggestion()` garde son nom et ses champs (`w`, `up`, `kind`, `top`, `lo`, `hi`) : rien d'autre ne casse (pastille, coach, Accueil, pont). Deux nouveaux `kind` : `back` et `down`.

## Les étapes (une livraison par lot, tests écrits d'abord)
### Lot A — RIR caché et page de réglages
1. `progAdv().rir` absent = éteint ; allumé à la main = gardé. Vérifier d'abord comment un « allumé » se distingue d'un « jamais touché » dans les programmes enregistrés. **Rien n'est réécrit au démarrage** : on change seulement la lecture.
2. Pavé iPhone sans la rangée RIR ; web sans les pastilles RIR ; phrases « Première fois » sans « RIR ».
3. Page « Conseil de charge » dans `reglmuscu.js` (web, ouverte aussi dans l'app iPhone) : `profile.chargeOn`, `chargeFollow`, `chargeRef`, `chargeReps`. Réglage absent = valeur de départ du § 5.
4. Interrupteur coupé : cases grises = même série de la dernière séance, aucune ligne.
5. « Séance de référence » existe déjà (« Dernière fois = … ») : réutiliser la même donnée, pas une deuxième.
### Lot B — Suivre ma série du jour
6. `followToday` dans `seance-rows.ts` (une case tapée est marquée, jamais remplacée) ; le web le fait déjà : garder son comportement, ajouter l'interrupteur.
### Lot C — La règle générale
7. `chargeAdvice`, dans l'ordre reprise → baisse → hausse → on garde, avec les 13 cas chiffrés du § 11.
8. Palier selon le matériel dans `incOf` (barre, haltères 2, machine 5), partagé avec le pavé.
9. Jours de pause comptés sur l'exercice **ou une de ses variantes** (`varRoot`).
10. Échauffement calculé sur la charge proposée, jamais sous la barre (`barKg`).
11. La bande fine dans la carte (iPhone : `exercise-block.tsx` ; web : carte de `program.js`), seulement dans les 4 cas du § 7.5.
### Lot D — Stagnation
12. Ligne « ＝ 3 séances sans progrès », bouton « − 10 % et on remonte », feuille « Autres choix » (reps visées et Remplacer déjà faits). « Garder » note la date dans le document programme : la ligne revient après 2 séances sans progrès.

## Points où il faut faire attention
- Semaine légère (`progDeloadNow`) : même charge, pas de ligne de stagnation.
- « Progressif » décale la fourchette : appliquer les règles sur la fourchette **de la dernière séance**, sinon un changement de semaine ressemble à une baisse. À vérifier avant le lot C.
- Séance passée notée après coup : la pause se compte à la date de la séance en cours, pas à aujourd'hui.
- Exercice assisté ou au poids du corps : pas concerné par ces règles.
- Ordre des fichiers partagés : `core.js`, `reglmuscu.js` et `progs.js` sont touchés ; prévenir les autres domaines.

## Vérifier
Tests des cas partagés (web et iPhone), `testcharge.py`, `testreglages.py`, `testprog2.py`, `testscenarios.py`, essai au simulateur avec une séance commencée avant la mise à jour, captures 390 × 844 en clair et en sombre.

## Taille
Lots A et B : petits. Lot C : le plus long, à faire relire par un deuxième relecteur avant de publier. Lot D : moyen.
