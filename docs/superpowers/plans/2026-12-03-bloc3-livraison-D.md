# Bloc 3, livraison D — Écran « Cette semaine » (plan)

> Exécution native dans la session de coordination (Vuthy : « Oui, livraison D », 03/12/2026).

**But :** l'écran « Détail › » de la carte « Cette semaine » (Progrès › Exercices) devient l'écran 5 de la maquette corrigée
(`.private/analyses/concurrents/analyses-2026-11-28/planches/maquette-progres-finale-v2.png`) : « ‹ Cette semaine », le résumé de la semaine,
le corps en couleur, puis les **séries par muscle** avec la zone **10 à 20** en pointillés.

**Spec :** `.private/archive/message-bloc3-progres.md` (livraison D : « C'est l'écran Volume par muscle existant : réutilise-le »)
+ réponse de Vuthy du 03/12 : **comme la maquette** — grands groupes (Dos, Épaules…), seulement ceux travaillés, du plus au moins
travaillé, le détail en petit gris dessous, les muscles à 0 sur une seule ligne grise en bas. Rien n'est perdu.

## Contenu
1. Titre « ‹ Cette semaine » et sous-titre « N séances · N séries · ↑ % vs les mêmes jours de la semaine dernière » (inchangés, livraison A).
2. Le corps en couleur + légende (inchangés), couleurs = les mêmes chiffres que la liste (voir choix).
3. Carte « séries par muscle » : une ligne par grand groupe travaillé (nom, « 12 séries » en gras), barre dessous avec deux
   traits pointillés à 10 et 20 ; sous Dos et Épaules, le détail en petit gris (« largeur 7 · épaisseur 5 ») ; puis
   « Pas travaillés cette semaine : … » ; puis « Repère 10 à 20 séries par muscle (pointillés) · un muscle secondaire compte ½ série. »
4. Semaine vide : « Pas encore de série cette semaine. » à la place de la liste.

## Choix prudents (à valider par Vuthy)
- Grands groupes = les 18 groupes actuels, sauf **Dos** (largeur + épaisseur) et **Épaules** (avant + latérales + arrière) réunis (15 groupes).
- Une série compte 1 dans un grand groupe si l'exercice y travaille un muscle en principal, sinon ½ s'il y travaille en secondaire
  (jamais 1 + ½ pour le même exercice : un rowing compte 1 série de Dos, pas 1,5).
- Détail sous Dos et Épaules : la part de chaque exercice va à ses parties de même niveau, à parts égales, pour que le détail
  fasse toujours exactement le total (un tirage vertical + un rowing = « Dos 8 : largeur 4 · épaisseur 4 ») ; les parties sont
  arrondies ensemble au dixième (relecture : 0,75 + 0,75 → « 0,8 · 0,7 » sous « 1,5 série ») ; toutes les parties d'un grand
  groupe travaillé sont écrites, même à 0 (« avant 10 · latérales 0 · arrière 6 »).
- Corps : un muscle qui a une part dans la liste prend la couleur de son grand groupe (« beaucoup » dès 10 séries), sinon « rien »
  (relecture : il lisait avant le volume par petit groupe, et colorait les latérales après des développés épaules alors que la
  liste les mettait à 0) ; la carte « Cette semaine » de Progrès suit la même règle.
- Semaine avec seulement du cardio ou des étirements : « Pas encore de série de musculation cette semaine (le cardio et les
  étirements ne comptent pas ici). » (relecture : « Pas encore de série » sous « 1 séance · 3 séries »).
- Barre : de 0 à 22 séries (ou plus si un muscle dépasse) ; foncée dès 10 séries ; au-dessus de 20, pas de rouge.
- À égalité, l'ordre habituel (Pectoraux, Dos, Épaules, Biceps…).

## Fichiers
- `dev/src/progres.js` : `PG_BIG` (grands groupes et leurs parties), `pgBigVol(ws)` → `{ big, part, sub }`, `pgWeekRows(wk)` → `{ rows, zero }`, `pgSplit(total, vals)` (arrondi des parties),
  `pgSeries(v)` (« 9,5 séries », « 1 série ») ; `pgWeekSummary` ajoute `big`, `part` et la nouvelle règle de couleur ; `progSubHTML("semaine")`.
- `dev/src/theme.css` : `.pgv…` (ligne, barre, traits pointillés), clair et sombre.
- Tests : nouveau `dev/testsemaine.py` (calcul indépendant en Python + écran) ; `dev/testprogres.py` (Détail) mis à jour.
- iPhone : Progrès est la page web dans l'app → vérification au simulateur, pas de code natif.

## Étapes
1. Tests (rouge) ; 2. calculs et écran (vert) ; 3. batterie, captures web (clair, sombre, 375 px) et iPhone ;
4. relecture indépendante (moins de 10 agents) et corrections ; 5. ETAT, journal, fiche Muscu, planches, push `sec/mobile`, rapport.
