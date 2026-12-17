# Catalogue d'exercices et fiches complètes — cahier des charges (09/12/2026)

> À lire par toute session qui touche au catalogue d'exercices. Branche : `claude/catalogue-exercices` (pas encore fusionnée dans `main`).
> Sheet du catalogue (tableau de bord pour Vuthy) : https://claude.ai/artifact/MWvagTej8q2KtnZnX6qSaS

## 1. Ce que veut Vuthy (09/12, ses demandes résumées)
1. **La récurrence d'abord** : les exercices **les plus populaires**, c'est-à-dire ceux qu'on retrouve dans (presque) toutes les applis.
2. **Des catégories**. La **musculation** doit être **vraiment complète**, avec **toutes les variantes** :
   - de machine ;
   - de posture et de position ;
   - d'outil : barre, haltères, poulie, kettlebell, élastique…
3. **D'autres catégories du fitness**, larges, à chercher : cardio, à la maison, calisthénie, haltérophilie… Le but : un large panel pour plusieurs domaines du fitness.
4. **Des noms bien précis.**
5. **Des images précises qui suivent** : chaque image montre exactement la variante de sa fiche.
6. **Tout noter dans la Sheet**.
7. **Tous les exercices enregistrés dans l'app**, chacun avec **sa fiche complète** comme dans les autres applis :
   - description ;
   - muscles ;
   - étapes ;
   - **petites astuces** (ex. : développé couché à la barre, « les coudes ») ;
   - erreurs.
8. Les documents sont préparés par la Coordination. Le travail de code est confié à Claude Code par un prompt que Vuthy envoie.
9. Décisions plus anciennes qui restent valables :
   - **la qualité compte plus que le nombre**, avec des exercices vraiment utilisés et de bons visuels (09/12) ;
   - **visuels : « on fait les nôtres »**, faits par la session Claude Code dédiée aux visuels (09/12) ;
   - **aucun texte, image ni vidéo copiés** des autres applis : on reprend l'idée, jamais le contenu.

## 2. Où on en est (09/12 au soir)
| Élément | État |
|---|---|
| Fiches | **1 000**, en **113 familles**, écrites à la main dans `dev/tools/catalogue/s1…s8_*.py`, générées dans `dev/tools/catalogue.json` (`cd dev && python3 -I tools/catalogue/build.py`) |
| Par catégorie | musculation 653 · calisthénie 124 · cardio 66 · aérobic 60 · haltérophilie 41 · mobilité 38 · strongman 18 |
| Lieux | 583 fiches faisables à la maison ; 228 sans matériel |
| Dans l'app | 742 fiches nouvelles (lignes `cat_…`, sans photo) → **1 510 exercices** dans la bibliothèque ; les 258 fiches déjà présentes reçoivent seulement leurs étiquettes (`EX_CAT`) |
| Contenu de chaque fiche | nom FR et EN, catégorie, groupe, famille, matériel, niveau, lieux, muscles principaux et secondaires, mesure, **3 ou 4 étapes**, **1 erreur « À éviter »**, image = vide (place réservée) |
| Étapes propres | 395 fiches ont leurs propres étapes (`s0b`, `s0c`), 86 couples famille + matériel (`s0_etapes_materiel.py`) |
| Comparaison | 11 listes complètes : Strong, Hevy, Liftoff, Caliber (A→M), Lyfta, ChestPower, Jefit, Liftosaur, StrengthLog, Fitbod, Boostcamp |
| Popularité réelle | Fitbod (séries enregistrées par ses utilisateurs), Jefit (popularité), Boostcamp (apparitions dans 133 programmes) |
| Fichiers privés (Mac, jamais dans le dépôt) | `.private/analyses/concurrents/catalogue-sources/` : listes des applis, `catalogue_prive.json` (présence par appli), `catalogue-fiches.csv` (= la Sheet), `outils/` (calcul de la présence, des manques, du CSV) |
| Pas encore relevé | Alpha Progression, MacroFactor Workouts, Gravl, Setgraph, HeavySet, MyoAdapt, Liftin', Caliber N→Z (listes seulement dans les applis : à faire quand l'iPhone est connecté) |
| Tests | `test_exlib` 19 702, `exlib-inject` 7/7, `testcatalogue` 34/34, `testexsearch` 27/27, `testscenarios` 79/80 (échec « Copier hier » déjà sur `main`) |

## 3. Règle n° 1 : la récurrence (popularité)
- **Score de chaque fiche** :
  1. le nombre d'applis qui l'ont, sur toutes les listes relevées ;
  2. à égalité, l'usage réel : séries Fitbod, popularité Jefit, apparitions Boostcamp.
- **3 niveaux** :
  - **Essentiel** : dans au moins 2/3 des applis ;
  - **Courant** : dans au moins 3 applis ;
  - **Spécialisé** : les autres, à garder seulement si c'est une vraie variante utile, sinon à retirer après accord de Vuthy.
- Le score sert à :
  - trier « Ajouter un exercice » (populaires d'abord) ;
  - choisir l'ordre de rédaction des fiches et de production des images ;
  - remplir la colonne « Popularité » de la Sheet.
- Une fiche absente des autres applis n'est pas fausse : c'est souvent une variante de matériel. Elle passe simplement après.

## 4. Les catégories (domaines du fitness)
Proposition à valider par Vuthy. ✅ = déjà dans le catalogue, ➕ = à créer ou à compléter.

| Catégorie | Contenu | État |
|---|---|---|
| Musculation | tous les groupes musculaires, toutes les variantes de matériel, de posture et de prise | ✅ 653, à compléter avec les applis restantes |
| Force athlétique (powerlifting) | variantes de squat, développé couché et soulevé de terre : pause, box, déficit, planche, Larsen, Spoto, rack pull | ✅ dans Musculation, ➕ étiquette à part |
| Haltérophilie | arraché, épaulé, jeté, leurs éducatifs | ✅ 41 |
| Calisthénie / street workout | progressions (front lever, planche, handstand, muscle-up), bases | ✅ 124 |
| Strongman | pneu, pierre, joug, log, traîneau, portés | ✅ 18 |
| Cardio | machines (tapis, vélo, rameur, elliptique, SkiErg, escaliers) et dehors (course, marche, vélo, natation) | ✅ 66 |
| HIIT / circuit / fonctionnel | burpees, wall ball, thrusters, kettlebell, mouvements type CrossFit | ✅ en partie, ➕ |
| À la maison | **vue transversale** (filtre « maison » et « sans matériel »), avec en plus les classiques des applis maison | ✅ 583 / 228, ➕ à vérifier sur Nike Training Club, Freeletics, FizzUp, 7 Minutes, « Entraînement à la maison » (installées sur l'iPhone) |
| Aérobic / step / danse | step, jumping jacks, cours | ✅ 60 |
| Pliométrie / athlétisme | sauts, bonds, sprints, éducatifs de course | ✅ en partie, ➕ |
| Boxe / sports de combat | shadow, sac, combinaisons | ✅ quelques-uns, ➕ |
| Mobilité / étirements / échauffement | ✅ 38, ➕ |
| Yoga | postures de base | ➕ (4 aujourd'hui) |
| Pilates | exercices de base | ➕ (1 aujourd'hui) |
| Prévention / réathlétisation | coiffe des rotateurs, genou (TKE), cheville, nuque | ✅ en partie, ➕ |
| Sports (activités) | foot, padel, tennis, ski… (durée seulement) | ✅ |

Règle : une catégorie n'est ajoutée que si ses exercices se retrouvent dans plusieurs applis du domaine (règle n° 1).

## 5. Les variantes : les dimensions
| Dimension | Valeurs | Exemple |
|---|---|---|
| Outil / matériel | barre droite, barre EZ, trap bar, safety bar, landmine, haltères, kettlebell, disque, médecine-ball, poulie (haute, basse, vis-à-vis), machine guidée, machine à disques, Smith machine, élastique, TRX, anneaux, barre de traction, barres parallèles, banc, box, Swiss ball, lest, machine d'assistance, poids du corps | Rowing penché (barre / haltères / poulie / élastique / trap bar) |
| Posture | debout, assis, couché sur le dos, allongé sur le ventre, à genoux, demi-genou, penché, suspendu | Curl assis (haltères) |
| Angle du banc | plat, incliné (30-45°), décliné | Développé incliné (haltères) |
| Prise / mains | pronation, supination, neutre (marteau), serrée, large, inversée | Tractions supination (chin-up) |
| Pieds / jambes | écartés (sumo), serrés, surélevés, déficit, split, B-stance | Presse à cuisses pieds hauts |
| Côté | deux côtés, unilatéral, alterné | Élévation latérale unilatérale (haltère) |
| Exécution | pause, partiel, explosif, isométrique, négatif | Squat avec pause (barre) |

Règles :
- **Une fiche = une combinaison que les gens enregistrent vraiment.** Une exécution (pause, tempo…) ne devient une fiche que si au moins 2 applis en font un exercice à part. Sinon, c'est une technique de série.
- **Pas de combinaisons inventées** (pas de « curl marteau à la Smith machine »).

## 6. Des noms précis
- Forme : **« Mouvement + précision (matériel[, détail]) »**. Exemples : « Développé couché prise serrée (barre) », « Rowing unilatéral (haltère, appui sur banc) ».
- Les mots que les pratiquants français utilisent en salle : ceux de Hevy, Liftoff et ChestPower en français.
- Le nom anglais est aussi sur la fiche, avec des **synonymes** pour la recherche : français, anglais, raccourcis comme « DC » ou « tirage nuque ».
- Deux fiches n'ont jamais le même nom. Le nom dit tout ce qui distingue la variante.

## 7. La fiche complète (comme les autres applis)
Ce que font les autres applis :
- **Jefit** :
  - description en étapes (installation, prise, départ, descente, poussée) ;
  - une **astuce** ;
  - difficulté, type (poly-articulaire / isolation), unilatéral ;
  - surnoms, muscles, matériel ;
  - vidéo sous 2 angles.
- **Hevy** : fiche à onglets Résumé / Historique / Instructions / Classement, avec les muscles principal et secondaires.
- **ChestPower** : niveau, muscles, description, étapes.
- **Fitbod** :
  - un paragraphe de description, avec ce qui change par rapport à la version de base ;
  - la popularité ;
  - les alternatives.
- **StrengthLog** : guides avec conseils de technique.

Notre fiche existe déjà à 4 onglets (Résumé · Historique · Instructions · Classement). On la **remplit** :

| Champ | Contenu | Exemple : Développé couché (barre) | Existe ? |
|---|---|---|---|
| Nom + nom anglais + synonymes | | « DC », « bench », « Barbell Bench Press » | nom oui, synonymes en partie |
| Image / vidéo | emplacement réservé, voir § 8 | | place prévue |
| **Description** | 1 à 2 phrases : ce que c'est, ce que ça travaille, ce qui change par rapport aux autres variantes | « Le mouvement de base pour les pectoraux. La barre permet de charger lourd. » | ➕ à écrire |
| Muscles | principaux, secondaires, schéma du corps | Pectoraux ; épaules avant, triceps | oui |
| Infos | catégorie, matériel, niveau, lieux, mesure, poly-articulaire ou isolation, unilatéral | | en partie (➕ type et unilatéral) |
| Étapes | 3 à 5 : placement → mouvement → retour | | oui |
| **Astuces** | 2 à 4 conseils courts de pratiquant, respiration comprise | « Coudes à environ 45° du corps, pas à 90°. » « Omoplates serrées et basses tout le long. » « Pieds bien ancrés au sol. » « Inspire en descendant, souffle en poussant. » | ➕ à écrire |
| Erreurs à éviter | 2 ou 3 | « Fesses qui décollent du banc. » « Barre qui rebondit sur la poitrine. » | 1 aujourd'hui, ➕ |
| Variantes | les autres fiches de la même famille, en liens | DC haltères, Smith, prise serrée… | ➕ |
| Alternatives | même muscle, autre matériel (sert aussi à « Remplacer ») | Pompes, chest press machine | ➕ |
| Popularité | score interne ; badge « populaire » si Vuthy le veut | | ➕ |

Règles d'écriture :
- français simple et tutoiement ;
- une idée par phrase, 130 caractères au plus par ligne (contrôlé par `test_exlib`) ;
- aucun mot anglais dans les étapes ni dans les astuces ;
- aucun texte copié, même traduit ;
- les astuces doivent être **propres à la variante** : poulie ≠ barre ≠ machine. Même contrôle que celui des étapes du 09/12.

## 8. Les images : précises, qui suivent
- **Une image** (début et fin du mouvement) **puis une vidéo** par fiche. Elle montre **exactement** la variante :
  - le bon matériel ;
  - la bonne posture, la bonne prise ;
  - le bon angle de banc.
  - On ne réutilise **jamais** l'image d'une autre variante.
- Chaque fiche reçoit un **brief image** (colonne de la Sheet) :
  - ce qu'on doit voir : matériel, posture, prise, position de départ et d'arrivée ;
  - l'angle de vue ;
  - les muscles à colorer.
- Les fichiers portent le nom de l'identifiant de la fiche (`cat_<id>`). Même personnage, même style et même angle de caméra pour toute une famille.
- C'est la session Claude Code **« Visuels »** qui produit les images, d'après ces briefs, dans l'ordre de popularité. Vuthy lui parle directement.
- Une case **« Image vérifiée »** par fiche : l'image correspond-elle exactement au nom ?

## 9. La Sheet (tableau de bord du catalogue)
- **Colonnes actuelles** (16) : Exercice, Catégorie, Groupe, Matériel, Niveau, Applis qui l'ont (sur N), Lieux, Muscles principaux, Muscles secondaires, Mesure, Famille, Nom anglais, Dans l'app, Étapes, À éviter, Image.
- **À ajouter** : Popularité (rang et niveau), Description, Astuces, Synonymes, Variantes / Alternatives, Brief image, Image vérifiée.
- **Source de vérité** : les fichiers du dépôt (`dev/tools/catalogue/`). La Sheet est **régénérée** à partir d'eux, avec `.private/analyses/concurrents/catalogue-sources/outils/sheet_csv.py`, puis importée par la Coordination. Les remarques de Vuthy dans la Sheet sont reportées dans le code.

## 10. Dans l'app
- Toutes les fiches sont dans la bibliothèque d'exercices, avec leur fiche complète, en hors ligne.
- « Ajouter un exercice » :
  - populaires d'abord ;
  - filtres catégorie, lieu (maison), matériel, muscle (les étiquettes existent déjà).
- **Méthode obligatoire** pour tout changement d'écran (CLAUDE.md) :
  1. ce que font les autres applis ;
  2. l'avis des utilisateurs ;
  3. validation de Vuthy ;
  4. plusieurs maquettes ;
  5. puis le code.
- Ne rien casser :
  - données hors ligne préservées ;
  - les 768 exercices de free-exercise-db restent tant que Vuthy n'a pas décidé (identité de l'app : lire `.private/projet/mes-idees.md`).

## 11. Ordre de travail proposé
1. Score de popularité et niveaux (§ 3) → colonnes de la Sheet.
2. Catégories (§ 4) :
   - proposer la liste finale à Vuthy ;
   - compléter les catégories ➕ à partir des listes des applis du domaine.
3. Fiches complètes (§ 7) :
   - écrire la description, les astuces, 2-3 erreurs, les synonymes, les variantes et les alternatives des **20 fiches les plus populaires** ;
   - faire valider ce lot par Vuthy ;
   - puis tout écrire, famille par famille, dans l'ordre de popularité.
4. Briefs images (§ 8) pour toutes les fiches → transmis à la session « Visuels ».
5. App : affichage de la fiche complète et filtres, en suivant la méthode (maquettes d'abord).
6. Tests, captures, skill `livrer`, rapport à Vuthy. **Rien sur `main` sans son « publie ».**
7. Quand l'iPhone est connecté : relever les 8 applis restantes, puis recalculer la présence et les manques.

## 12. Questions ouvertes (pour Vuthy, une à la fois)
1. La liste des catégories du § 4 te va-t-elle ? Manque-t-il un domaine ?
2. Montre-t-on la popularité dans l'app (badge « populaire ») ou seulement pour trier ?
3. Les 768 exercices de free-exercise-db : on les garde, on les fusionne avec nos fiches ou on les remplace ?
4. La source des images (« on fait les nôtres » le 09/12) : confirmée ?
