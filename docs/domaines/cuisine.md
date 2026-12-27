> **État au 26/11/2026** : lot 2 **en ligne** (publié le 22/11). La vérification « Copier hier retire du frigo » échoue certains jours : le test est faux, pas l'app (17/12). Fiche à tenir à jour par le domaine à chaque livraison (sections Fonctionnalités, Bugs, État, Prochaines étapes). Source : historique de la conversation claude.ai d'origine, lue en entier le 26/11.

> **Lire d'abord le § 14** (25/12/2026, en ligne) : onglets Frigo · Ma semaine · Courses, recettes dans Explorer, allergies par `pnJuge`. Ce que les paragraphes d'avant disent des 4 anciens onglets (Frigo, Recettes, Plan, Courses) et du frigo 3D en écran principal est remplacé.

# Contexte — section Cuisine

Source : conversation claude.ai « Cuisine » (2bde4a18-2ca0-4dc2-bad0-2a16cc03d90c), 6 tours, lue en entier (gros tour de travail lu via l'export). Dernière mise à jour : 22/11/2026.

## 1. Rôle et périmètre
- Fichiers possédés : `dev/src/fridge.js`, `dev/src/recipes.js`, `dev/src/cuisine2.js`.
- Fiche : `claude/fiche-nutrition-cuisine.md`.
- Contrats : garde `pantryList`, `pantryHas`, `pantryUse` ; lit les objectifs du jour avec `dayType`, `dayTargets`, `tDay`.
- Fichiers partagés : petites accroches ; CSS en fin de `style.css` section « Cuisine ».
- Clone de travail utilisé : `/home/claude/muscu-repo` (et non `/home/claude/muscu`).

## 2. Fonctionnalités développées (lot 2)
1. **Une seule navigation** : 2 rangées (4 + 5 = 9 entrées) → 1 rangée de 4 onglets **Frigo · Recettes · Plan · Courses** (constantes `CZ_TABS`, `CZ_SUBS`, `CZ_OLD`, état `S.kTab`, `S.cz`, replis `S.czFold` / action `czFold`, `cuisineSubHTML`, `czPlanHTML`, `budgetLine`). Remplace la barre de `viewKitchen` (dans `nutrition.js`) depuis `cuisine2.js` sans toucher à `nutrition.js`.
   - Recettes : « Avec ce que j'ai », puis idées IA repliées.
   - Plan : le plan, puis les préparations (Batch) ; « Nouvelle préparation » repliée ; « Mes besoins » ~~replié en bas~~ (dans le Journal depuis le 25/12) ; la 2e liste de courses du plan IA remplacée par coût du plan + « Ajouter ce qui manque à ma liste » (`czPlanShop`) ; « Refaire un plan » replié quand un plan existe.
   - Courses : la liste, puis budget replié avec résumé visible (« 💶 Budget : 0,00 € / 60,00 € ») ; l'onglet affiche le nombre d'articles à acheter ; « Coché = rangé dans le frigo » seulement si la liste n'est pas vide.
   - Frigo : titre « Mon frigo » retiré ; bouton IA « Recette avec ce que j'ai » retiré (doublon) ; texte d'aide sous le frigo 3D retiré ; « Courses (IA) » renommé « 🧾 Ranger mes courses ». 47 → 41 boutons visibles.
2. **« Copier hier » retire du frigo** (bouton du journal et « Copier depuis un autre jour ») via `entriesConsume` / `pantryUse` : aliment présent retiré ; recette perso → ingrédients au prorata de la portion ; portion de batch non retirée. Message : « 12 aliment(s) copiés d'hier · 7 retiré(s) du frigo ».
3. **Préparer un batch retire ses ingrédients** (si la préparation part d'une recette, selon le nombre de portions ; le formulaire `batchFormHTML` le signale en une ligne). Ensuite « Mangé » ne retire plus rien. Préparation saisie à la main sans recette : rien retiré.
4. **« Mangé » sur un batch** (`czBatchEat`) note au **jour affiché** du journal (`S.day`) ; message « aujourd'hui » ou « le 20 nov. ».
- Bug corrigé au passage : cocher un article de courses ne mettait à jour total/budget qu'au tap suivant (la case gardait le focus → `isEditing` bloquait le rendu) ; correctif : `blur()` après le clic.

## 3. Décisions validées par Vuthy
- Consignes lot 2 de Vuthy : une seule navigation claire avec avant/après ; « Copier hier » retire du frigo ; préparer un batch retire les ingrédients puis « Mangé » ne retire plus rien ; « Mangé » sur un batch note au jour affiché.
- À la question « À trancher » (déplacer « Mes besoins » vers Nutrition ; faire supprimer par Nutrition l'ancienne barre d'onglets / `viewKitchen`), **Vuthy : « ooui »** (≈ 22/11/2026). Claude n'a rien changé chez lui (fichier `nutrition.js` hors périmètre) et a rédigé un message pour Nutrition/Coordination.

## 4. Idées retenues / abandonnées
- Voir point 2 (retraits/replis avec leurs raisons : doublons, confusion de nom « Courses (IA) » vs onglet Courses).

## 5. Recherches et concurrents
- Non abordé.

## 6. Choix techniques et visuels
- Navigation en une rangée de 4 ; contenus secondaires repliés ; textes raccourcis (« Reste du jour : X kcal · P Y g »).

## 7. Consignes spécifiques de Vuthy
- Simplicité d'abord ; partir de `integ-lot1`.

## 8. Bugs connus et limites
- App ne se chargeait pas en local (three.js, Chart.js manquants dans `dev/`) → liens locaux non commités vers `vendor/` et `anatomy/`.
- Retour du Test (après fusion) : **Frigo encore très chargé** : 65 boutons visibles, 3,2 écrans ; « Manger » sur chacun des 21 articles ; frigo 3D avec 7 boutons qui masque la liste ; « À finir vite » en double. Design propose : un tap sur un aliment ouvre ses actions, frigo 3D derrière une icône.
- Le scénario fait varier les grammes d'un jour à l'autre (190 g de bœuf et non 150 g) : valeur attendue du test corrigée.

## 9. État de la branche
- `sec/cuisine` depuis `integ-lot1`, poussée, 2 commits (hash non cités) :
  1. « Cuisine lot 2 : une seule navigation (Frigo · Recettes · Plan · Courses), retraits du frigo (Copier hier, préparation d'un batch), Mangé au jour affiché » ;
  2. « Captures à jour (testcuisine + testscenarios, nouvelle navigation Cuisine) ».
- Tests : `testcuisine.py` 28/28, `testscenarios.py` 70/70. **Prêt à fusionner** (confirmé après le « ooui »).
- Tests modifiés hors périmètre : `testscenarios.py` et `testnut.py` (sélecteurs des sous-onglets) + vérif « Copier hier retire du frigo » (le test remet le frigo dans son état d'avant).

## 10. Prochaines étapes
- ~~Dès que Nutrition a placé « Mes besoins » chez elle, retirer le pli « Mes besoins » de l'onglet Plan.~~ Fait et en ligne le 25/12 (version `1798203544`).
- Alléger le Frigo (retour Test/Design).

## 11. Dépendances
- Nutrition : `needsHTML`, `mealPlanHTML`, `ideasHTML`, ancienne `viewKitchen` dans `nutrition.js` ; `copyYesterday`.
- Message à transmettre à Nutrition (rédigé par Cuisine) : « 1. L'écran Mes besoins (`needsHTML`) revient dans la partie Nutrition… Préviens Cuisine quand il est en place. 2. Tu peux supprimer l'ancienne `viewKitchen` de `nutrition.js`… Garde `mealPlanHTML`, `ideasHTML` et `needsHTML`. »
- Photos des plats (`dishimg.js`, conversation Amis) affichées dans recettes perso et plan de repas.
- Amis : « Ajouter à mon profil » sur recette et plan de repas (accroche depuis `friends.js`).

## 12. Astuces techniques
- `normN` est défini dans `fridge.js` (pas de bug).
- `Store.set` déclenche un rendu sauf si un champ est en cours d'édition (`isEditing`) : penser au `blur()` sur les cases à cocher.
- Tests : `dev/testcuisine.py`, `dev/testscenarios.py` ; build `python3 build.py --local`.

## 13. De A à Z : où on en est, et la suite (17/12/2026 ; décidé le 18/12)
Relecture complète du code Cuisine, sans rien changer. **Sur iPhone, toute la Cuisine est la page web affichée dans l'app** : aucun écran natif.

**État (web)**
| Fonction | État |
|---|---|
| Frigo | fait : 3D, dates, « À finir vite », baisse quand on mange ; trop chargé (Q7) |
| « Avec ce que j'ai » | fait : ingrédients présents et manquants, coût, reste du jour |
| Mes recettes | fait : poids cru et cuit, portions ; pas d'étapes |
| Recettes toutes faites, import par lien, cuisine pas à pas | absent (étapes en texte seulement pour les idées IA et le plan) |
| Recettes par pays | une seule catégorie d'idées IA |
| Plan de repas | fait par IA sur 3, 5 ou 7 jours ; ne suit pas les jours d'entraînement ; pas de repas à remplacer, pas de recalcul |
| Courses, budget, batch | fait ; prix à taper à la main |
| Photos de plats par IA | fait ; première vraie photo à vérifier (A2) |

**Défauts à corriger sans décision**
- Le plan utilise `targets()` au lieu de `dayTargets()` : il ignore le type de jour, contrairement à la fiche validée.
- « Mangé » dans le plan note toujours sur aujourd'hui, pas sur le jour affiché (le batch est correct).
- Plan et batch : fibres, sucres et sel notés 0 au lieu de « inconnu ».
- Ancien écran `viewKitchen` : à supprimer (accord du 22/11).

**Écart à connaître** : « plan recalculé quand on ne le suit pas » est noté comme fait dans les idées, mais il n'est pas dans le code. Questions déjà ouvertes : Q4, Q6, Q7.

**Ordre conseillé** : 1. défauts, Q6 et Q7 ; 2. étapes dans les recettes et texte collé ; 3. petite sélection de recettes écrites par nous, valeurs recalculées (après la base d'aliments) ; 4. plan ajustable ; 5. plus tard : prix moyens déjà remplis, liste de courses à deux.

**Décidé le 18/12** (tableau complet dans `decisions.md`, « Nutrition et Cuisine de A à Z ») : recettes de trois sources avec une étiquette visible (« testée », « importée », « adaptée IA ») et valeurs toujours recalculées par notre base ; import des vidéos des réseaux gardé pour toujours ; mode cuisine une étape à la fois, minuteur, écran allumé ; frigo en liste avec des gestes (Frigo / Congélo / Placard, glisser pour congeler ou « mangé », bouton « jeté »), Q7 fermée ; 3 tickets de caisse gratuits par mois ; prix moyens marqués « ≈ » par pays ; liste de courses par rayon avec mode magasin ; diètes : toutes faites ou personnalisée, liée à l'entraînement seulement si la partie sport est cochée. Ordre : recettes (étape 2), courses + frigo + prix (étape 3), diètes (étape 4), IA en Pro (étape 5).

**Réponses du 18/12 (après-midi, Q44 à Q46, détail dans `decisions.md`)** : import de recettes 3 par mois gratuits puis Pro, déjà importées gardées pour toujours ; frigo personnel, quantité prise au toucher (« Combien en as-tu pris ? »), « Mangé » et « Jeté », rien compté deux fois, barre épurée ; **diètes beaucoup plus larges** : environ 40 diètes en 6 familles, de tous les pays, programmes de 7 à 28 jours et diètes sans fin, diètes santé avec recommandations officielles et « à faire avec ton médecin », **diète personnalisée d'abord et très aboutie**, images à nous et légères, toute la bibliothèque en Pro. **Complément** : diètes et recettes ramassées partout sur Internet (textes réécrits, ni photos ni données d'utilisateurs copiées, gros du ramassage par Gemini, vérifié par Claude) ; chacun voit d'abord celles de son pays (comme « Pays des aliments »), avec des ingrédients trouvables dans ses magasins, les autres cuisines restent accessibles. Le plan Cuisine (étapes 2-3) et le chantier Diètes sont à refaire par lots (Coordination, 18/12).

**Diètes santé, précisé le 24/12 (`decisions.md`, « Sécurité, âge et diètes santé »)** : aucun nom de maladie dans l'app au lancement, noms neutres ; source affichée et « à faire avec ton médecin, cette diète ne remplace pas un traitement » ; diètes fixes, jamais adaptées par l'IA à une maladie ; grossesse pas au lancement.

## 14. Nouveau frigo, Ma semaine, Explorer (nuit du 25/12/2026, en ligne le 25/12, version `1798186823`)
Décisions de Vuthy : `decisions.md`, 25/12. Cahier et planches : privés.

**Ce qui a changé**
- Onglets de la Cuisine : **Frigo · Ma semaine · Courses** (`CZ_TABS`). Les recettes sont dans Explorer, avec une seule fiche recette partout (`fiche.js`).
- Frigo (`frigo.js` données, `frigovue.js` écrans, `frigogestes.js` gestes) : liste Frigo / Congélo / Placard, à finir vite en haut, glisser ← Mangé ou Jeté, → Congeler ; chaque geste a son bouton sur la page du produit. 72 boutons visibles avant, 29 après (67 → 27 avec les données d'exemple du 25/12 ; `dev/shots/frigo-avant-apres/`).
- Courses (`cuisine2.js`) : `shopSync(origine, nom, ingrédients)` tient la liste à jour, rayon par rayon ; cocher = « à ranger », puis « Tout ranger » en un toucher.
- Ma semaine (`semaine.js` écran, `moteur.js` calculs purs) : créer sa diète depuis ses habitudes, remplacer un repas, baisser son budget, tout en gardant calories et protéines du jour.
- Allergies : une seule règle, `pnJuge` (`profilnut.js`) : interdit, sûr ou à vérifier. Tout nouvel écran qui propose un aliment doit passer par elle.

**Données** : l'ancien frigo reste tel quel. Champs en plus, facultatifs : `kind` (sorte de date), `expAuto`, `opened`, `frozen`, `thaw`, `lvl` (plein, entamé, presque fini). Documents en plus : `fridgelog` (historique), `fridgecfg` (réglages). Deux lots de dates différentes = deux lignes.
**Annuler** : `fgSnap` avant le geste, `fgSnapEnd` après, `fgBack0` pour défaire seulement ce geste. Ne jamais remettre un document entier.

**Sources** (lues le 25/12, noms et adresses dans `CS_SRC` et `PP_SRC`)
- Dates : FDA (États-Unis), Food Standards Agency (Royaume-Uni), ministère de l'Agriculture (France), gouvernement de Nouvelle-Galles du Sud (Australie). Aucune durée sans source.
- Prix moyens de novembre 2026 : Insee, BLS, ONS. À relire à la main de temps en temps. Rien pour l'Espagne.

**Relié et testé** : profil → semaine, recettes et courses ; semaine ↔ courses ↔ budget ; frigo ↔ courses ; repas noté → frigo retiré une seule fois (« Déjà noté depuis le frigo ? ») ; jours de séance → calories du jour ; habitudes → diète.

**Tests** : `testfrigo.py`, `testsemainerepas.py`, `testmoteur.mjs`, `testreperes.mjs`, et `testcuisine.py`, `testscenarios.py` adaptés.

**Essayé sur l'iPhone virtuel (25/12)** : défiler, glisser, congeler, annuler, retour par le bord, remplacer un repas, liste de courses qui suit, cocher et « à ranger », Explorer, fiche recette. Pas essayé : vrai iPhone, VoiceOver à l'oreille, très grand texte.

**Reste à faire** : deux appareils qui changent le frigo hors connexion en même temps, le dernier gagne (vrai pour toute l'app, existait avant) ; pas de mode pas à pas en cuisine ; import de recettes, ticket de caisse et photos des recettes : plus tard ; traductions : textes prêts, à brancher avec `claude/langues` ; `recipesAvailHTML` et `czRecShop` ne servent plus (gardées).
