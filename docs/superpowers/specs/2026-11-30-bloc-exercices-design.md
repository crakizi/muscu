# Bloc « Exercices » : catalogue, recherche, exercice perso, modifier la séance, question de fin

_Décidé avec Vuthy le 29/11/2026 (maquettes `maquette-recherche.png`, `maquette-exo-perso.png`, `maquette-modifier-seance.png` dans `.private/analyses/concurrents/analyses-2026-11-28/planches/`, idées dans `.private/projet/mes-idees.md` section 9). Design écrit le 30/11/2026. Branche `sec/mobile`, app iPhone + web._

## Pourquoi

Vuthy doit pouvoir **trouver vite** n'importe quel exercice, **créer** ce qui manque et **adapter la séance du jour** sans casser son programme. Son programme ne change que s'il répond « Oui » à la question de fin. Les analyses le montrent : les leaders gagnent par la recherche (synonymes, muscle, matériel) et par les exercices perso illimités, pas par la taille de la base (Hevy bride à 7 exercices perso, Boostcamp à 3 : c'est reproché).

## Objectifs (5 livraisons, dans l'ordre)

1. **Catalogue (mélange)**
   - On garde nos 44 exercices (mannequin animé, variantes) et on ajoute les 876 de free-exercise-db (domaine public), sans doublons.
   - Noms en français. Le nom anglais est gardé pour la recherche.
   - Muscles reliés à nos `MUSCLES` : le volume, la récupération et le corps 3D marchent.
   - Badge 🎬 si l'exercice a le mannequin.
   - Chaque exercice de la base a **2-3 consignes courtes en français** (choix de Vuthy, 30/11), livrées juste après les noms (livraison 1b).
   - Photos : **vignettes dans l'app** (≈ 7 Mo, toujours là, même sans réseau). Les **grandes photos sont gardées une fois vues**. Jamais vue et pas de réseau → silhouette (choix de Vuthy, 30/11).
2. **Trouver un exercice** (écran « Ajouter un exercice », maquette recherche) :
   - recherche FR / EN / synonymes, fautes tolérées ;
   - bouton « Muscle » qui ouvre une feuille avec la silhouette face/dos ;
   - matériel en pastilles qui glissent (Tout, Poulie, Haltères, Machine, Barre, Poids du corps) ;
   - onglets Récents / Plus utilisés / Tous ;
   - filtres actifs en étiquettes « Épaules ✕ » + le nombre d'exercices.
   - **Au plus 3 lignes de commandes** au-dessus de la liste.
3. **Exercice perso** (maquette perso, options B + C) :
   - « Créer + » en haut de l'écran de recherche ;
   - Nom + « Ressemble à… » (facultatif) + matériel ;
   - replié dans « Plus d'options » : muscles secondaires, type de mesure, photo ou vidéo perso, note ;
   - illimité, synchronisé, modifiable, supprimable.
4. **Modifier la séance en cours** (maquette modifier, option B) :
   - « + Ajouter un exercice » toujours en bas de la séance ;
   - « Modifier » à côté du titre ouvre une liste compacte (≡ glisser, « − », « + », « OK ») ;
   - retirer demande une confirmation.
   - Les cartes n'ont aucun bouton en plus.
5. **Question de fin** (comme Hevy) : si un exercice a été ajouté, retiré, déplacé, ou si une variante ou un remplaçant a été pris, une seule question à « Terminer » : « Garder ces changements pour tes prochaines séances [nom] ? » → Oui / Non, juste aujourd'hui, avec la liste courte des changements.
   - Elle **remplace** la case « Garder pour mes prochaines séances » des variantes.
   - Rien pour les poids et les reps.

## Non-objectifs (pas maintenant)

wger, images générées par IA, bases payantes, animations du mannequin pour les nouveaux exercices (plus tard, faites par nous), filtre « Ma salle » (avec la salle perso, en pause), vraies vidéos filmées, superset.

## Anti-objectifs (ce serait raté même si ça marche)

- Plus de 3 lignes de commandes au-dessus de la liste.
- Un bouton de plus sur les cartes de séance.
- Un faux mouvement de mannequin.
- Une série faite qui disparaît.
- Le programme modifié sans que Vuthy ait dit « Oui ».
- Une photo perso envoyée en ligne.

## Contraintes

- Gratuit, hors ligne d'abord, rien de perdu, français, clair et sombre, design system (Black Cherry, formes Liftin').
- L'app iPhone utilise l'app web publiée comme moteur. Jusqu'au « publie », chaque nouveauté du moteur est ajoutée par le pont (`bridge.ts` INJECT, `if (typeof X === 'undefined')`), catalogue compris.
- Photos de free-exercise-db : même version figée qu'aujourd'hui (`@f00c92c`, 876 exercices, mêmes identifiants que la dernière version).

## Approches envisagées (où vit le catalogue)

| | Approche | Pour | Contre |
|---|---|---|---|
| **A (retenue)** | Le catalogue est dans le **moteur web** (fichier de données compilé, ≈ 150 Ko). L'app iPhone a **le même fichier** : sa recherche tourne sur le téléphone (rapide), et le pont l'injecte dans le moteur tant que le web n'est pas publié. | `getEx()` connaît tous les exercices : volume, récupération, corps 3D, historique, disques et charge conseillée marchent partout. Une seule source (un script de génération). | Le web grossit d'environ 150 Ko. |
| B | Catalogue seulement dans l'app iPhone | Web inchangé | Le moteur ne connaîtrait pas ces exercices : volume, récupération et historique cassés. |
| C | Catalogue lu en ligne sur GitHub à chaque fois | Rien à stocker | Pas hors ligne, dépend d'un tiers. |

## Comment c'est fait (décidé)

**Données du catalogue.** Un script (`dev/tools/exlib.py`) lit `exercises.json` (version figée) et produit `dev/src/exlib.js` (web) et `mobile/src/data/exlib.json` (iPhone), depuis :
- les noms français et les synonymes (`dev/tools/exlib_fr.json`, traduits une fois, relus) ;
- les corrections de muscles (`dev/tools/exlib_muscles.json`) ;
- les consignes françaises (`dev/tools/exlib_cues.json`, livraison 1b).

Chaque entrée contient :
- `id` = `f_<id free-exercise-db>`, stable ;
- `name` (FR), `en`, `syn` ;
- `prim` / `sec` / `focus` en muscles de l'app ;
- `eq` ∈ poulie · halteres · machine · barre · corps · autre ;
- `img` ;
- `kind` ∈ muscu · etirement · cardio · sauts · halterophilie · strongman ;
- `mt` = type de mesure suggéré (poids×reps, reps seules, lesté, assisté, durée, distance), utilisé à partir de la livraison 3.

`getEx(id)` cherche dans cet ordre : `EX` → exercices perso → catalogue.

**Muscles.** Règles d'après le nom anglais, puis corrections à la main :
- shoulders : lateral/side → `delt_lat` ; rear/reverse/face pull → `delt_post` ; sinon `delt_ant`.
- chest : incline → `pec_up` ; sinon `pec_mid`.
- biceps : hammer → `brachialis` + `brachioradialis` ; sinon chef long + chef court.
- triceps : overhead/french/skull → `triceps_long` ; sinon latéral/médial.
- Correspondances directes : middle back → `traps_mid` ; lower back → `erectors` ; traps/neck → `traps_up` ; abdominals → `abs` (+ `obliques` si twist/oblique/side) ; abductors → `glutes_med` ; forearms → `forearm`.

**Doublons.** Une entrée de la base dont la photo sert déjà à l'un de nos exercices ou à une variante (116 photos) n'est pas listée. Son nom anglais s'ajoute à la recherche du nôtre. Les **variantes** (EX_DB) sont trouvables dans la recherche. Les prendre crée la variante comme aujourd'hui (`ensureVariant`), avec le mannequin du parent (🎬).

**Mannequin.** 🎬 = l'exercice ou son parent a un mouvement (`EX_ANIM`). Les exercices de la base n'ont pas de mannequin animé. La fiche montre leurs photos début/fin et le corps 3D, immobile, dont les muscles clignotent. On arrête de « deviner » un mouvement d'après le muscle (risque de faux mouvement). Un exercice perso avec « Ressemble à… » reprend le mouvement de cet exercice.

**Photos.**
- iPhone :
  - vignettes 192 px dans les fichiers de l'app (≈ 7 Mo) ;
  - grandes photos par `expo-image` avec cache disque ;
  - sinon silhouette (`bodyThumb`).
- Web :
  - vignettes servies avec l'app (GitHub Pages) ;
  - vignettes et grandes photos gardées par le service worker une fois vues ;
  - sinon silhouette.

**Recherche.**
- Texte normalisé (minuscules, sans accents ni tirets).
- Chaque mot tapé doit correspondre au début d'un mot du nom FR, du nom EN ou d'un synonyme. Une faute est tolérée : 1 lettre dès 4 lettres, 2 lettres dès 8.
- Un petit dictionnaire FR↔EN (élévation/raise, développé/press, tirage/pulldown·row, écarté/fly, soulevé de terre/deadlift, fente/lunge, tractions/pull-up, pompes/push-up, gainage·planche/plank, poulie/cable, haltère/dumbbell…).
- Classement :
  1. mot exact avant faute ;
  2. puis exercices les plus utilisés ;
  3. puis nos exercices (🎬) ;
  4. puis la muscu avant les étirements, le cardio et les sauts.
- Même logique et mêmes cas de test côté web (JS) et iPhone (TS), comme `sugPill`.

**Écran « Ajouter un exercice ».**
- Ligne 1 : recherche + bouton « Muscle ».
- Ligne 2 : pastilles de matériel.
- Ligne 3 :
  - sans filtre : onglets Récents / Plus utilisés / Tous ;
  - dès qu'un filtre est actif ou qu'on tape : étiquettes « Épaules ✕ · Poulie ✕ » + « 8 exercices », et la recherche porte sur tout.
- Le matériel « autre » (kettlebell, élastiques, ballons, rouleau) n'apparaît que dans « Tout ».
- Les listes :
  - Récents = dernière date d'utilisation ;
  - Plus utilisés = nombre de séances ;
  - Tous = alphabétique.
- Chaque ligne : vignette, nom, partie précise du muscle (« faisceau moyen ») · matériel, 🎬, et « utilisé N fois » quand c'est utile.

**Feuille « Muscle ».**
- La silhouette face/dos et 7 noms dessous : Pecs, Dos, Épaules, Biceps, Triceps, Jambes, Abdos.
- Toucher un nom choisit le groupe entier.
- Toucher le corps choisit la partie précise (ex. mollets, arrière d'épaule).
- Bouton « Voir N exercices ».

**Exercice perso.**
- Nom (obligatoire) et matériel.
- « Ressemble à… » ouvre la même recherche, en mode choix. Il reprend du modèle : le mouvement du mannequin, les muscles (principaux, secondaires, qui clignotent), les variantes et la durée de repos.
- Sans modèle, une ligne « Muscle principal » (obligatoire) apparaît à sa place.
- « Plus d'options » (replié) : muscles secondaires, type de mesure, photo ou vidéo perso, note.
- Stocké dans `program.customEx` (déjà synchronisé).
- La photo ou la vidéo **reste sur l'appareil**, comme les photos de bilan.
- Modifier / Supprimer depuis sa fiche. Supprimer le cache partout (recherche, programmes), mais il reste lisible dans l'historique.

**Modifier la séance.**
- iPhone : liste d'édition native d'iOS (`@expo/ui` List avec déplacer / supprimer).
- Web : même liste, glisser à la souris ou au doigt.
- Exercices terminés (✓) : déplaçables, sans « − ».
- Retirer demande toujours une confirmation. S'il y a des séries : « Retirer Curl Bayesian ? Tes 2 séries faites restent notées. » L'exercice est caché de la séance, mais ses séries sont enregistrées à la fin.
- « + » et « + Ajouter un exercice » ouvrent la recherche.

**Question de fin.**
- À « Terminer », on compare la séance au modèle de la séance (`program()[nom]`) : ajoutés, retirés, ordre, variantes ou remplaçants.
- S'il y a une différence, la question s'affiche avec la liste courte (« + Curl marteau », « − Curl Bayesian », « Ordre changé », « Élévation latérale → Haltères debout »).
  - Oui : le modèle prend la nouvelle liste.
  - Non : rien ne change.
- Pas de question pour une Séance libre (aucun modèle), ni pour les poids et les reps.
- Le « Ne plus jamais me proposer » de « Pas envie » ne change pas.

## Mes choix (à vérifier par Vuthy)

1. Les exercices de la base n'ont pas le mannequin animé : ils ont leurs photos et le corps 3D dont les muscles clignotent.
2. En cas de doublon, notre exercice gagne. Son nom anglais sert à la recherche.
3. Les variantes de nos exercices sont trouvables dans la recherche (🎬 du parent).
4. Toute la base est incluse (étirements, cardio, sauts, haltérophilie, strongman), rangée après la muscu dans les résultats.
5. Kettlebell, élastiques, ballons, rouleau : visibles seulement dans « Tout ».
6. Les remplaçants de « Pas envie » restent ceux de ta salle (pas les 876).
7. Un exercice perso supprimé disparaît partout, mais reste dans l'historique.
8. Pas de question de fin pour une Séance libre.

## Encore ouvert (maquettes à montrer avant de coder la livraison concernée)

- Livraison 3 :
  - la carte de séance pour les autres types de mesure (reps seules, lesté, assisté, durée, distance) ;
  - la ligne « Muscle principal » quand il n'y a pas de modèle.
- ~~Livraison 5 : comment la question s'enchaîne avec le « Terminer la séance ? » actuel~~ → une seule fenêtre (option B, Vuthy, 30/11).

## Laissé à l'exécutant

Mise en page exacte d'après les maquettes, seuils de classement, noms des fichiers et fonctions, découpage des tests (Playwright web, tests node iPhone, captures du simulateur clair/sombre à chaque livraison).

## Livraison 3 : décidé avec Vuthy le 30/11 (maquettes montrées dans la conversation)

**Choix de Vuthy**

- **Carte de séance pour les autres types de mesure : option B.**
  - Les champs changent selon le type :
    - poids × reps : inchangé ;
    - reps seules : un seul champ « Reps » ;
    - lesté : « Lest +kg » × reps ;
    - assisté : « Aide −kg » × reps ;
    - distance : km + durée.
  - Pour la durée, un bouton ▶ lance un chrono dans la carte, et « Arrêter et noter » enregistre la série. « Noter sans chrono » reste possible.
  - Idée Hevy / Strong (minuteur dans la série) : en mieux, rien à taper pendant un gainage.
- **Muscle principal : option B.**
  - Dès que le nom est tapé, l'app propose l'exercice le plus proche : « Ressemble à Élévation latérale haltères ? ».
  - « Oui » : on reprend son mannequin, ses muscles, ses variantes, sa durée de repos et son type de mesure.
  - « Autre… » ouvre la recherche.
  - « Non » : le muscle principal se choisit sur la silhouette (même feuille « Quel muscle ? » que la recherche).
  - Vu dans aucune des apps testées.

**Mes choix (à valider)**

1. **Deux temps.**
   - 3a : créer, modifier et supprimer un exercice perso.
   - 3b : les types de mesure dans la séance (carte, chrono, historique, charge conseillée).
   - En 3a, le type de mesure est déjà enregistré.
   - En 3b, il s'applique aussi aux exercices du catalogue qui en ont un (gainage = durée, tractions = lesté).
2. **« Créer + » en haut à droite** de « Ajouter un exercice ».
   - Le nom est pré-rempli avec ce que tu as tapé dans la recherche.
   - Le bouton du bas « Créer et ajouter à la séance » apparaît en séance (sinon « Créer »).
   - Sur le web, il remplace le « Le créer » provisoire.
3. **« Plus d'options » replié** :
   - muscles secondaires (pastilles des parties du corps) ;
   - « Ce que je note » (Poids × reps, Reps seules, Lesté +kg, Assisté −kg, Durée, Distance) ;
   - photo ou vidéo ;
   - note.
4. **Photo ou vidéo perso**
   - Elle reste sur l'appareil, comme les photos de bilan : jamais envoyée en ligne, donc pas visible sur un autre appareil.
   - Elle sert de vignette dans la séance et s'affiche dans la fiche (« Bien le faire »).
5. **Modifier / Supprimer** : en bas de la fiche d'un exercice perso.
   - Supprimer demande confirmation.
   - L'exercice disparaît de la recherche et des programmes, mais reste lisible dans l'historique.
6. **Modèle « Ressemble à… »** : il donne aussi ses variantes dans la fiche (on peut les prendre en séance comme pour nos exercices).

## Livraison 5 : décidé avec Vuthy le 30/11 (maquette `maquette-question-fin.png`, option B)

1. **Une seule fenêtre** : « Terminer la séance ? » montre ce qui a changé (« Changé aujourd'hui » : « + Curl marteau à la corde », « − Curl Bayesian », « ↕ Ordre changé », « Élévation latérale → Haltères debout ») puis « Les garder pour tes prochaines séances Bras ? » avec deux boutons : **« Terminer et garder »** et **« Terminer, juste aujourd'hui »**, et « Continuer la séance » dessous.
2. Sans changement : la même fenêtre avec seulement « Terminer » (iPhone, comme l'actuelle question) ; sur le web, « Terminer la séance » finit tout de suite comme aujourd'hui (choix de l'exécutant : ne pas ajouter de toucher).
3. Écartées : A (deux questions à la suite, comme Strong : un toucher de plus) et C (question sur un écran de fin : facile à ignorer, un écran de plus).
