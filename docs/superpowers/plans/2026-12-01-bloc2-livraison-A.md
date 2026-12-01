# Bloc 2 · Livraison A — Navigation, Accueil, page Amis, Explorer — plan

> Exécution native (Vuthy, 01/12 : « passe tout seul à toutes les étapes », rapport à la fin des 4 livraisons). TDD sur la logique, tests web Playwright + test iPhone au simulateur.

**But** : barre **Accueil · Nutrition · Séance · Progrès · Explorer** (Cuisine dans Nutrition, plus de Scanner au centre), nouvel Accueil « Aujourd'hui », page Amis, onglet Explorer. Rien de perdu (inventaire), aucune clé du Store changée.

**Spec** : message de Vuthy (bloc 2, privé) + maquettes `maquette-accueil-valide.png` (3 écrans) et `maquette-accueil-scanner-finir.png` ; décisions du 30/11 (navigation, Accueil, Explorer, scanner, « à finir vite »).

## Choix d'architecture
- **Clés d'onglet internes inchangées** (`home`, `today`, `fridge`, `workout`, `progress`, `coach`, `profile`) : « Nutrition côté Cuisine » **est** `S.tab = "fridge"`. Tous les liens `data-v="fridge"` mènent donc déjà au bon endroit ; le pont iPhone (`S.tab` → écran natif) n'a rien à traduire. Nouveaux onglets : `explore`, `amis`.
- Bouton « Nutrition » de la barre : `data-v="nutrition"`, résolu par `tabResolve()` en `today` ou `fridge` selon le **dernier côté vu** (`localStorage muscu_nside`, réglage de l'appareil comme le thème ; pas dans le Store).
- Sélecteur « Journal | Cuisine » (`.segtabs`, comme Progrès) en tête des deux vues, boutons `data-act="tab"` (le pont iPhone suit sans changement).
- Nouveau fichier **`dev/src/accueil.js`** (chargé après `theme.js`) : `homeData()` (calculs, testable), `homeHTML()`, `viewExplore()`, `viewAmis()`, `amisFeed()`, `nutSegHTML()`, `tabResolve()`. Petits points d'accroche dans `ui.js` (vues), `actions.js` (`ACT.tab`), `theme.js` (barre, rendu de l'Accueil), `extras.js` (`SWIPE_TABS`), `cuisine2.js` (recettes « à finir vite » d'abord).
- **Amis** : `sec/amis` n'est pas fusionnée (108 commits de retard, serveur Supabase pas installé, pas de flux « derniers partages » ni de types Programme/Astuce). Fusion **pas sans risque** → écran livré avec un état vide honnête ; `amisFeed()` lit `FR` / `frFriends()` de `friends.js` **s'ils existent** (adaptateur prêt, testé avec de fausses données dans le test seulement). La rangée « Tes amis » de l'Accueil et « ＋ Inviter » n'apparaissent que si les Amis sont actifs.
- **Explorer** : vrai contenu seulement. Programmes = « ✨ Fait pour moi » (générateur existant) tant que le catalogue (livraison B) n'existe pas ; Recettes = tes recettes + idées gardées (`czRecipes()`), les plus mangées d'abord ; Diètes = rangée cachée (aucune diète n'existe). Titres sans « populaires » tant qu'on n'a pas de chiffres d'utilisation (règle « pas de faux contenu »).
- **iPhone** : écran Nutrition natif = côté Journal, avec le même sélecteur (commande segmentée iOS) ; « Cuisine » → `showWebTab('fridge')`. Accueil, Explorer, Amis, Cuisine = pages web dans l'app (Accueil natif = étape 4 de la migration, plus tard). Pour tester avant publication : `EXPO_PUBLIC_WEB_URL` (adresse de l'app web, par défaut le site publié).

## Données de l'Accueil (`homeData()`)
- Calories : `dayTotals` / `tDay` du jour ; restantes (au-delà : « + N kcal en plus », gris neutre) ; P/G/L consommé / objectif.
- Prochain repas : plat du plan de repas du jour (jour de la semaine) pas encore mangé, sinon `mealShares` (« Déjeuner · ≈ 650 kcal »), sinon rien. « ＋ Noter » = `openAdd` sur ce repas (iPhone : l'écran natif « Ajouter »).
- Séance : en cours → « Reprendre » ; déjà faite aujourd'hui → « Séance faite ✓ » ; jour de repos prévu → « Repos · prochaine séance demain / jeudi » ; sinon prochaine séance **dans l'ordre** (après la dernière faite, séances non vides, hors Séance libre) + nb d'exercices + « ~durée » = moyenne réelle des 5 dernières de ce nom (rien si jamais faite) + « Commencer » (démarre et ouvre Séance).
- À finir vite : `fridgeItems().filter(expSoon)` trié par date ; « Recettes › » = Nutrition › Cuisine › Recettes, recettes qui utilisent ces aliments en premier.
- 3 chiffres : Poids tendance + flèche (↗ ↘ → sur 7 jours, seuil 0,2 kg) + écart sur 30 j (repris de l'ancienne tuile) → Progrès › Corps ; Semaine = séances faites lun→dim / jours muscu prévus (`dayTypeInfo`) → Progrès › Séances ; Records battus cette semaine (`workoutRecords`) → Progrès › Exercices.

## Tests (`dev/testaccueil.py`, Playwright sur `index.local.html` + `demo_seed.js`)
- barre : 5 boutons dans l'ordre, pas de Scanner, Explorer, point « • » si séance en cours, Accueil allumé sur Coach/Profil/Amis ;
- Nutrition retient le côté (après rechargement) ; sélecteur Journal/Cuisine ; anciens liens `fridge` → côté Cuisine ;
- `SWIPE_TABS` = 6 vues dans l'ordre de la barre ;
- Accueil : carte calories (valeurs = `dayTotals`/`tDay`), scanner = `scanHub`, prochain repas, ligne séance dans les 4 cas, ligne « à finir vite » présente/absente, 3 chiffres, rangée amis absente ; tap carte → Nutrition Journal ; « Commencer » démarre ; « Recettes › » → Cuisine › Recettes ;
- Explorer : recherche, rangées réelles, Diètes absente, lien Amis ; Amis : état vide honnête ; adaptateur `amisFeed()` avec de faux amis injectés par le test (cartes, filtres, Copier) ;
- inventaire : toutes les anciennes fonctions joignables (Coach, Profil, scanner via Ajouter, frigo 3D, budget…) ; Store : mêmes clés avant/après ;
- non-régression : `testscenarios.py` (aide `tab()` mise à jour), `testcuisine.py`, `testnut2.py`, `testdesign2.py`, `testnav2.py` ; iPhone : `tsc`, `eslint`, tests node, simulateur (captures).

## Review Focus
1. Un lien qui pointe encore vers l'ancienne barre (`.dsh-ib`, `scanbtn`) → bouton mort.
2. Retour depuis la Cuisine web vers le Journal natif sur l'iPhone (le pont doit voir le changement d'onglet).
3. Accueil sans aucune donnée (premier lancement) : pas de « NaN », pas de ligne vide.
4. Swipe à l'intérieur des rangées horizontales d'Explorer (ne doit pas changer d'onglet).
5. Rendu de l'Accueil pendant une saisie (isEditing) et en mode sombre.
