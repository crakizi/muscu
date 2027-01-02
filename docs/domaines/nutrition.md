> **État au 04/12/2026** (complété le 18/12 : **étape 1, lots L0 à L5, en ligne le 18/12**, version `1797565133`, § 14 à 17) : lot 2 **en ligne** (publié le 22/11) ; **séance ratée = repos** **en ligne** depuis le 05/12 (version `1796433892`). Fiche à tenir à jour par le domaine à chaque livraison (sections Fonctionnalités, Bugs, État, Prochaines étapes). Source : historique de la conversation claude.ai d'origine, lue en entier le 26/11.

# Contexte — section Nutrition

Source : conversation claude.ai « Nutrition » (dcc944b0-98da-4caa-ad1e-9ebe81a01516), 6 tours, lue en entier. Dernière mise à jour : 22/11/2026.

## 1. Rôle et périmètre
- Fichiers possédés : `dev/src/nutrition.js` (≈180 lignes) et `dev/src/nutri2.js` (≈139 lignes au départ).
- Fiche de section : `claude/fiche-nutrition-cuisine.md` (commune avec Cuisine).
- Fichiers partagés (`ui.js`, `core.js`, `actions.js`, `style.css`, `build.py`) : petits branchements ; CSS en fin de `style.css` section « Nutrition ».
- Contrats à ne pas renommer : `dayType`, `dayTargets` (dans `nutri2.js`), `tDay` (dans `core.js`).

## 2. Fonctionnalités développées (lot 2)
Dans `nutri2.js` (bloc « NUTRITION — LOT 2 : écran Aujourd'hui épuré ») :
- `viewTodayN()` : nouvel écran Aujourd'hui ; branché par **une seule ligne dans `ui.js`** : `views.today = typeof viewTodayN === "function" ? viewTodayN : viewToday`.
- `nutEntryRow(e)` : ligne d'entrée du journal (mini-photo `dishImg(..., {size:"mini"})` si `e.src` = plan/recette).
- `dailyStripN(d, k)` : pastilles du suivi du jour ; seules les remplies s'affichent, les vides regroupées en une pastille « ＋ pas, sommeil, sport ».
- `nextMealLine(k, T)` : « Prochain repas · … » au lieu de tous les repas restants.
- Menu « ⋯ » (`<details class="nmore">`) regroupant Copier hier / Grouper par repas / Enregistrer en favori ; état ouvert mémorisé dans `S.nMore` (via `onclick` sur le summary) pour qu'un rafraîchissement (synchro 60 s) ne le referme pas ; fermé après un choix.
- Repli « Fibres, sucres, sel… » (`<details class="ndet">`) : fibres, sucres, sel, saturés + micronutriments (`MICRO_REFS`).
- `dayTypePillHTML(k)` : kcal retirées de la pastille du type de jour.
- `weightPillVal(d, k)` : pastille poids = tendance seule (« ⚖️ 78 kg » (exemple)) ; pesée brute dans la fiche détail (`#inW`).
Dans `nutrition.js` :
- `weekReview()` + nouveau `checkinCardHTML()` : **Bilan de la semaine en 3 lignes**, carte neutre `.wkrev` : Poids tendance (± kg vs semaine d'avant), Apport moyen (sur N jours), Objectif kcal (± changement) · pourquoi (« dépense ≈ X − 5 % » via `adaptiveTDEE()` ou « calculé par formule (peu de pesées) »). ✕ masque jusqu'à la semaine suivante (`checkinSeen`), tap → historique (`checkinHist`). L'ancien `checkinData()` (gros check-in) supprimé.
- Point 3 du lot (séance commencée non finie = jour muscu) : fonctionnait déjà, test ajouté (`dayTypeInfo(todayKey())` = `{type:"muscu", src:"fait"}`).
CSS ajouté : `.nmore`, `.nmore-in`, `.ndet`, `.wkrev .wkrev-l`.

### Séance ratée = repos (04/12, règle C de Vuthy, en ligne depuis le 05/12)
- `dayTypeInfo(k)` : jour **passé**, pas de type choisi à la main, pas de séance, pas d'activité, prévu « muscu » (`plannedType`, jours fixes compris) → `{ type: "repos", src: "raté" }`. Aujourd'hui et les jours à venir : inchangés. Sport / cardio prévus pas faits : inchangés.
- `dayTargets(k)` : le jour raté prend l'objectif repos ; dans la moyenne de la semaine il compte comme « muscu » → les autres jours ne bougent pas, les calories de la séance ne sont pas redonnées.
- `daySrcLabel(src)` : « séance pas faite » pour `raté` (pastille web, pont iPhone `bridge.ts`).
- Tests : `dev/testrate.py` (port 8851).

### Les pas proposent un niveau d'activité (05/12, choix C puis A de Vuthy, en ligne depuis le 05/12)
- `stepLevelSuggest()` (`nutrition.js`) : 14 derniers jours finis, seuls les jours avec pas notés comptent (`actSource(k).hasSteps` quand `activite.js` est là, sinon `day(k).steps`), il en faut 7 ; limites 7 500 / 10 000 / 12 500 pas (Peu actif / Modéré / Actif / Très actif) ; **les pas seuls** : la muscu ne compte pas (choix de Vuthy, 05/12) ; jour Santé lu avant 20 h ou sans heure ignoré (journée pas finie ; même règle que `actSource().partial` de l'Accueil) ; marge de 500 pas au-delà de la limite du niveau actuel ; seulement si pas de valeur manuelle et dépense réelle pas encore mesurée (`adaptiveTDEE().ok` faux) ; « Non » = 28 jours (`stepLvlNo`) ; jour à plus de 50 000 pas ignoré.
- `stepLevelHTML()` : encadré sous « Objectif » dans le « Bilan de la semaine » (« Tes pas : 11 600 par jour (9 j notés). Plutôt « Actif » que « Modéré ». +250 kcal par jour » ; moyenne arrondie vers le bas, boutons « Passer à Actif » / « Non ») ; la carte s'affiche aussi sans pesée ni repas s'il y a une proposition.
- « Passer à X » change seulement `profile.activity` ; la cible ne bouge jamais toute seule.
- Idée : l'Apple Watch (nouvel objectif « Bouger » proposé chaque lundi) et le bilan de MacroFactor ; en mieux : l'écart en kcal est dit avant de toucher.
- Tests : `dev/teststeps.py` (port 8859). Spec : `docs/superpowers/specs/2026-12-05-pas-proposent-niveau-design.md`.

### Bilan du lundi avec « Accepter » (18/12, lot L4 de l'étape 1, décision de Vuthy n° 8 du 18/12, ~~pas publié~~ en ligne le 18/12, version `1797565133`)
- L'objectif ne change plus tout seul le lundi. `weeklyAdjust()` (`nutrition.js`) ne fait plus que **lire** l'objectif accepté (`adjust`, mêmes champs qu'avant : `week`, `kcal`, `tdee`, `prev`, `slope`, `hist`) ; sans objectif accepté : la formule de départ. Branchement `core.js` : `targets()` passe `formula`, `adaptiveTDEE(endK)` accepte un dernier jour (défaut : hier).
- `adjProposal()` : objectif proposé, calculé sans IA, avec la dépense **arrêtée au dimanche** (le chiffre ne bouge pas de la semaine) et le même calcul que `targets()` ; rien si déjà répondu cette semaine, écart < 50 kcal (`ADJ_MIN`, V190), réglage coupé (`autoAdjust` false) ou objectif à la main. Plancher `kcalFloor` (1 500 / 1 200 kcal, V191) : avertissement, jamais un blocage.
- `weekReviewData()` (web et pont iPhone) + `checkinCardHTML()` : 3 lignes (poids tendance, apport moyen, **objectif proposé** et écart), la raison en une phrase (« Tu dépenses ≈ X kcal par jour d'après N j de repas et M pesées, − 5 % pour ton objectif » ; + « C'est ta moyenne… » quand les objectifs selon le jour sont activés), boutons « Accepter » / « Garder N kcal ». ✕ = pas de réponse.
- `weekReviewAnswer(a)` : `ok` écrit le nouvel objectif (ancien gardé dans `hist`) ; `keep` ne change rien (sauf premier objectif : le chiffre affiché est gardé tel quel, V192) ; `close` cache la carte jusqu'à lundi prochain. Réponse notée dans `checkinSeen` (`{ week, ans }`, aucune clé renommée).
- iPhone : `mobile/src/screens/nutrition/bilan.tsx` (carte sous la grande carte du Journal, page d'aujourd'hui seulement, V193), textes dans `mobile/src/data/review.ts` (testés), pont `review` / `reviewAnswer` (`bridge.ts`), hook `useReview` (`nutrition.ts`). Avec l'app web publiée plus ancienne : pas de carte.
- Textes : Accueil (« Le bilan du lundi te proposera un nouvel objectif si besoin : rien ne change sans ton accord »), Mes besoins (« Objectif du lundi », « Me proposer un nouvel objectif chaque lundi »).
- Tests : `dev/testbilan.py` (port 8857, 42 contrôles : mêmes données → même objectif qu'avant ; sans réponse rien ne change ; Accepter, Garder, ✕ ; plancher ; pas de question quand il ne faut pas), `mobile/src/data/review.test.ts` (5). `teststats.py` : phrase de l'Accueil mise à jour.
- Comparaison aux concurrents : `.private/analyses/concurrents/comparaisons/bilan-hebdo-ajustement-objectif.md`.

### Profil nutrition (18/12, lot L3 de l'étape 1, décision de Vuthy n° 2 du 18/12, ~~pas publié~~ en ligne le 18/12, version `1797565133`)
- Profil › « Mon profil nutrition › » (au-dessus d'« Objectif », avec un résumé ou « À compléter ») ouvre un écran : **Sexe** (Homme / Femme / Non précisé), **Régime**, **Je ne mange pas** (10 choix + « Autre » en mots libres) visibles ; **Allergies** (les 14 allergènes européens) et **Courses et cuisine** (budget avec la monnaie du pays, magasins, matériel de cuisine) repliés. Chaque choix est enregistré tout de suite.
- Effets dès maintenant : le sexe sert à la dépense au repos (`bmr`, non précisé = entre les deux) et au repère minimum ; « Je ne mange pas » et le régime rangent ces aliments **en bas** de la recherche (jamais retirés) avec « tu ne manges pas : porc » ; une allergie met l'aliment tout en bas avec « ⚠︎ contient : lait » (d'après le nom, la famille officielle de l'aliment dans la base du pays (`pnFam`, 27/12) et l'étiquette Open Food Facts quand elle existe : `allergens_tags` ajouté à `offToFood`). **Règles de lecture du nom (29/12, `profilnut.js`)** : une exception (« courge spaghetti », « lait de coco ») ne traverse pas une ponctuation, sauf « | » écrit exprès ; un plat alerte d'après sa recette habituelle (`RECETTES`), sauf s'il est annoncé végane, sans lait, sans œuf ou sans gluten ; le nom est lu aussi au singulier ; une boisson végétale sans plante écrite = gluten, soja, fruits à coque ; les listes d'avant le 29/12 (`.av`) sont toujours lues en plus : ne pas les retirer. Un mot nouveau s'ajoute dans `RECETTES` seulement si la recette est sûre et si le mot n'a pas un autre sens courant ; ses exceptions dans `SAUF`. Repère, jamais une garantie, pas d'avis médical (écrit à l'écran). Budget, magasins, matériel : enregistrés pour les recettes et les courses.
- **Depuis le 28/12 (version `1798498190`)** : l'étiquette d'un produit scanné suit le journal, les récents, les favoris, le frigo et les copies (`foodAl`, `core.js`) ; l'alerte se voit sur la fiche avant « Ajouter » et dans la liste après une photo (`pnFoodLine`, `quantity.tsx`) ; le régime et « Je ne mange pas » la lisent aussi. Une étiquette lait passe toujours avant l'exception « Crème de sésame » (`pnSesame`).
- Code : `dev/src/profilnut.js` (listes, repérage `pnFlags` / `pnWarn` / `pnSort`, état `pnState`, enregistrement `pnSave`, écran `viewProfilNut`, entrée du Profil) ; accroches : une ligne `ui.js` (vue `profilnut`) + la marque dans `foodList`, `core.js` (`PROFILE_NEUTRAL`, `profile()` via `profileBase()`, moyennes dans `bmr` et `latestWeight`), `build.py` (fichier ajouté), `platform_pwa.js` (allergènes de l'étiquette), `style.css`. Nouveaux champs du document `profile` seulement : `diet`, `avoid`, `avoidTxt`, `allergies`, `budget`, `stores`, `kitchen`, `pv` ; aucune clé renommée.
- **Profil de départ** : les valeurs par défaut étaient celles du créateur. Un compte d'avant (profil déjà enregistré, ou jours notés avant le 19/12) reçoit une fois ces valeurs dans son profil (`pnMigrate`, `pv: 2`), jamais avant la 1re synchro ni sur un appareil sans compte qui n'a pas encore de profil : **mêmes objectifs à la calorie près** (testé contre l'ancienne version). Un nouveau compte : valeurs neutres (`PROFILE_NEUTRAL` : sexe non précisé, âge, taille, poids vides — moyennes 30 ans, 170 cm, 70 kg dans les calculs —, « Maintien ») + invitation à remplir ; sa 1re écriture du profil reçoit `pv: 2`.
- iPhone : écran natif `mobile/src/screens/nutrition/profile.tsx` (route `profil-nutrition`, fenêtre iOS), ouvert depuis le Profil (le pont intercepte le bouton du web) et « Plus » du Journal ; données par le pont (`pnState` / `pnSave`) ; textes dans `mobile/src/data/profil-nut.ts` (testés). Recherche « Ajouter » : la ligne « contient : … » / « tu ne manges pas : … » sous l'aliment (`warn` du pont). Avec l'app web publiée plus ancienne : « Mets à jour l'app ».
- Tests : `dev/testallergies.py` (214, 29/12), `dev/testprofilnut.py` (ports 8893-8894, 58 contrôles), `mobile/src/data/profil-nut.test.ts` (6).
- Comparaison aux concurrents (version courte) : `.private/analyses/concurrents/comparaisons/profil-nutrition-allergies-je-ne-mange-pas.md`.

## 3. Décisions validées par Vuthy
- **19/12/2026** — huile de cuisson, lisser un écart, compléments (Pro, caché), pastille « Huile et sauce cachées ? » (étape 5), groupe de notifications « Nutrition et cuisine » (à décider plus tard) : détail dans `decisions.md`, section « Idées des applis d'Asie… ». Huile, écart et compléments codés dans la nuit du 19/12 (voir les sections datées en bas).
- Consignes lot 2 (Vuthy) : ménage de l'écran Aujourd'hui avec avant/après ; bilan de semaine en carte courte et neutre (≤ 3 lignes) ; « Une séance commencée mais pas finie compte déjà comme jour muscu (garder comme ça) » ; « Propose-moi avant de coder ce qui n'est pas dans cette liste ».
- 04/12 : jour de séance ratée = **règle C** (« C : pas redonnées ») : le jour passe en repos, les autres jours gardent leurs objectifs (comme MyFitnessPal / Lose It!, où le sport non noté n'ajoute rien). 05/12 : le mot de la pastille « séance pas faite » est **validé par Vuthy** (choix A ; les autres applis marquent le jour raté en gris sans mot : point gris chez Liftosaur / Alpha, trait gris chez Liftoff, rien chez MacroFactor / Carbon / MyFitnessPal). 05/12 : phrase de Profil › Objectifs selon le jour remplacée par la **version courte choisie par Vuthy** : « Mêmes protéines tous les jours. En moyenne sur la semaine, tu restes à ton objectif. Séance prévue pas faite = jour repos ; les autres jours ne changent pas. » (retiré : « (et l'ajustement du lundi) », déjà expliqué par le bilan du lundi).
- 05/12 : calories du début = **C** (« C : pas proposent ») : la cible garde le niveau du Profil, les pas proposent un niveau ; endroit = **A** (« A : bilan du lundi »), règles validées avec ce choix. Refusé : B (dépense mesurée comme cible). Puis « Non, les pas seuls » : la muscu ne compte pas pour proposer un niveau (« Modéré (étudiant + muscu) » la compte déjà).
- Claude a proposé (hors liste) de raccourcir la pastille poids à « ⚖️ 78 kg » (exemple) → **Vuthy : « oui »** (≈ 22/11/2026). Codé et poussé.
- Vuthy n'a pas commenté explicitement les captures avant/après du ménage ; Claude a écrit « prêt à fusionner, après ton accord sur les captures ».

## 4. Idées retenues / abandonnées
Retiré de l'écran Aujourd'hui (avec raison) :
- Salutation « Salut Vuthy 👋 » + date + objectif (date déjà dans la bande des jours ; prénom codé en dur).
- 4 tuiles Aliment / Séance / Poids / Frigo (doublons de « + Ajouter », de la barre d'onglets, de la pastille poids).
- Bouton « Recette avec mon frigo » (déjà dans Cuisine ; « Que manger ensuite ? » tient compte du frigo).
- Kcal dans la pastille du type de jour (déjà dans l'anneau).
- Texte d'aide de la journée vide.
Replié : micronutriments, Copier hier/Grouper/Favori (menu ⋯ ; sur journée vide « ↺ Même chose qu'hier (X kcal) » reste en gros bouton), pastilles vides, repas restants → prochain repas.
Gardé : anneau kcal restantes, 3 anneaux P/G/L, « + Ajouter », « 💡 Que manger ensuite ? », pastille type de jour, liste des repas.

## 5. Recherches et concurrents
- Non abordé dans cette conversation (logique d'ajustement de type MacroFactor héritée de l'app).

## 6. Choix techniques et visuels
- Carte bilan sans couleur ni rouge.
- Mesures : 29 → 19 contrôles visibles (dont 9 pour la bande des jours), 262 → 173 mots, hauteur 1 620 → 1 136 px.

## 7. Consignes spécifiques de Vuthy
- Respecter d'abord la règle de simplicité ; proposer avant de coder tout ce qui sort de la liste.
- Partir de `integ-lot1` (et non de `main`) pour créer `sec/nutrition`.

## 8. Bugs connus et limites
- (18/12, L3) Repérage des allergènes et des aliments refusés d'après les mots du nom : un aliment au nom vague (« plat préparé ») n'est pas repéré, et un mot peut se tromper (« crème » de marrons exclue, mais d'autres cas existent). Écrit à l'écran : repère, jamais garantie. Depuis le 27/12, la famille officielle complète les mots pour les fiches de la base (poisson, laitage, œuf, pain). « Bar » ou « lieu » écrits seuls restent « à vérifier », sans alerte.
- (24/12) Le texte envoyé à l'IA vient du profil et du journal de chacun (`dev/src/iactx.js`) ; plus de prénom à l'écran d'accueil ni dans l'en-tête du Profil. Un compte d'avant dont le profil est incomplet : ce qui manque est demandé, plus jamais inventé (V441).
- (18/12, L4) Une vieille version de l'app encore ouverte (web ou iPhone avec le site publié avant la fusion) peut encore changer l'objectif toute seule un lundi : fermer et rouvrir les apps après la publication.
- (18/12, L4) Pas touché : avec trop peu de données (moins de 10 jours de repas / 4 pesées sur 28 jours), l'objectif revient à la formule comme avant, même après un « Accepter » (V194).
- (18/12, L0) Scanner iPhone : quand le clavier numérique est ouvert, le champ « ou tape le code » et « OK » sont cachés dessous (déjà le cas avant L0). La touche « Search » du clavier valide quand même.
- (18/12, L0) `testscenarios.py` s'arrête à 48 contrôles sur `main` comme sur la branche : il attend un ancien bouton de la Séance web (`.svcard … startW`), remplacé le 17/12. À mettre à jour par Muscu.
- Base d'aliments (lot L1, 18/12) : points à relire listés au § 15.
- Bug trouvé et corrigé : le menu « ⋯ » se refermait tout seul à chaque redessin (synchro toutes les 60 s).
- Environnement : sur `integ-lot1`, `testscenarios.py` plante si `vendor/` n'est pas accessible depuis `dev/` (à signaler à la Coordination).
- Fausse alerte notée : `normN` existe bien (dans `fridge.js`).
- Recoupement avec Design : Design doit faire une maquette du même écran ; Nutrition a changé *ce qui est affiché*, Design *l'apparence* → Design devrait partir de cette version.

## 9. État de la branche
- `sec/nutrition` (depuis `integ-lot1`, commit de départ « le toast ne cache plus le minuteur de repos »), poussée.
- Commit 1 : « Nutrition lot 2 : écran Aujourd'hui épuré + bilan de la semaine en 3 lignes » (hash non cité).
- Commit 2 : `c2fda6e` « Nutrition : pastille poids = tendance seule ; menu « ⋯ » qui ne se referme plus tout seul ».
- Tests : `testscenarios.py` 75/75 ; `testnut2.py` 20/20 (3 fois de suite).
- Statut : **prêt à fusionner**.

## 10. Prochaines étapes
- (18/12) L3 profil nutrition : prêt sur `claude/nutrition-l3` (contient L0 et L4), ~~pas publié~~ **en ligne le 18/12** (version `1797565133`). À vérifier sur un vrai iPhone : l'entrée du Profil ouvre l'écran natif, la synchro du profil vers le Mac, et que les objectifs de Vuthy n'ont pas bougé après la mise à jour. Le pays des aliments (L1) pourra remplir `profile.country` : la monnaie et les magasins le suivent déjà.
- (18/12) L4 bilan du lundi : prêt sur `claude/nutrition-l4`, ~~pas publié~~ **en ligne le 18/12** (version `1797565133`). Ensuite L5 (Journal complet en natif) : fait et en ligne le 18/12 (§ 17). À vérifier sur un vrai iPhone un lundi : la carte, « Accepter », la synchro vers le Mac.
- Base d'aliments : lot L1 fait (fichiers prêts, pas branchés) ; ensuite lot L2, la brancher dans la recherche (§ 15). → Fait (L2, § 16), **en ligne le 18/12** (version `1797565133`).
- Séance ratée = repos et « les pas proposent un niveau » : en ligne depuis le 05/12. « Mes besoins » : rangé dans le Journal (réponse de Vuthy, 25/12, dernier §).
- Tester avec Vuthy, sur son iPhone, la lecture d'un code et Open Food Facts. Il a ouvert le scanner sur son iPhone le 01/01/2027 et y est resté bloqué (« Fermer » caché) : corrigé et en ligne (version `1798831558`), à revoir sur l'iPhone.
- Demandes venues de Cuisine (Vuthy a dit « ooui » dans la conversation Cuisine) :
  1. ~~Ramener l'écran « Mes besoins » (`needsHTML`) dans la partie Nutrition~~ : fait le 25/12, dans le Journal.
  2. Supprimer l'ancienne `viewKitchen` de `nutrition.js` (remplacée par `cuisine2.js`) ; garder `mealPlanHTML`, `ideasHTML`, `needsHTML`.
- Retour du Test : l'écran Aujourd'hui reste à 22 contrôles (> 2-3 actions).

## 11. Dépendances
- Cuisine : `needsHTML`, `viewKitchen`, `mealPlanHTML`, `ideasHTML` vivent dans `nutrition.js` ; `copyYesterday` retire maintenant du frigo (Cuisine).
- Muscu/Programmes : `dayType` (séance commencée = jour muscu ; activité `acts` = jour cardio).
- Photos des plats (`dishImg` de `dishimg.js`) utilisées dans `nutEntryRow`.
- Design : apparence de l'écran Aujourd'hui, barre de navigation.

## 12. Astuces techniques
- (18/12, L3) Simulateur avec un nouvel écran (`src/app/…`) dans un worktree dont `mobile/node_modules` est un lien : lancer Expo avec `NODE_PRESERVE_SYMLINKS=1` (et `--clear`), sinon le routeur lit les écrans de l'autre dossier (« Unmatched Route »). Web local pour l'app : `python3 build.py --pwa`, servir `dev/dist`, `EXPO_PUBLIC_WEB_URL=http://localhost:<port>/`.
- Build : `cd dev && python3 build.py --local` ; `node --check /tmp/all.js`.
- `testnut2.py` attend un serveur sur 8771 : `(python3 -m http.server 8771 &)` depuis `dev/`.
- Lien local non commité : `ln -s ../vendor vendor; ln -s ../anatomy anatomy; ln -s ../icons icons` dans `dev/`.
- Script de captures : Playwright, `localStorage.clear()`, `demoSeed()`, `Store.set('checkinSeen',{})`, `#nav` mis en `position:static` pour capture pleine page ; comptage des contrôles visibles par JS.
- Ne pas commiter `dev/shots` modifiés par les tests (`git checkout -- dev/shots`).

## 13. Calories brûlées (« Stats du jour », 05/12, session Accueil)
Montrées à l'Accueil (carte « Stats du jour ») et dans son écran « Voir plus ». **Jamais ajoutées à ce qu'on peut manger** (règle MacroFactor) : `targets()` et `dayTargets()` n'y touchent pas ; la vraie dépense est rattrapée chaque lundi par l'ajustement (`weeklyAdjust`, d'après le poids et ce qu'on mange). Les objectifs selon le type de jour restent ceux de Nutrition.
Un seul endroit dans le code : `dev/src/activite.js` (`actSource`, `actBurn`, `actAvg`).
- **D'où viennent les pas** : Santé si le jour a `health` (aujourd'hui le pont Apple Santé de l'ancienne app iPhone ; demain Apple Santé / Health Connect par l'app Expo, qui devra écrire `steps` et `health: { active, at }` dans le jour), sinon les pas notés à la main, sinon rien (l'écran montre « — », jamais un chiffre inventé). **Jour passé lu par Santé avant 20 h ce jour-là** (`ACT_HEALTH_H`, même règle que Nutrition `STEP_HEALTH_H`) : l'app n'écrit que les chiffres « jusqu'ici » d'aujourd'hui, donc ce jour est incomplet ; `actSource(k).partial` est vrai et le jour compte comme non noté (ni pas, ni montre ; il n'entre pas dans `withSteps`). Aujourd'hui n'est jamais partiel. Limite : des pas tapés à la main plus tard sur un tel jour sont aussi ignorés.
- **Ton corps au repos** : métabolisme de repos Mifflin-St Jeor (`bmr`, avec la dernière pesée) × la part de la journée déjà passée (à midi : la moitié) ; la journée entière pour un jour fini.
- **Digestion, comprise dans le repos** (choix 2 de Vuthy, 05/12) : 10 % de ce qu'on doit manger ce jour-là (`tDay(k).kcal`) × la même part de la journée (`actBurn(k).dig`, `ACT_DIG`). Mifflin-St Jeor est mesuré à jeun : la digestion n'y est pas, on l'ajoute. Moyenne connue : rien à noter, pas de saut à chaque repas. L'écran l'affiche dans la ligne du repos, en petit dessous : « digestion comprise : 265 kcal ». Un jour passé prend l'objectif de son type de jour (règle C : muscu prévue pas faite = repos, digestion ≈ −50 kcal) et le niveau d'aujourd'hui (écart ≈ 10 % de l'ajustement du lundi, négligeable) ; `actAvg(n)` est calculé une fois par affichage (≈ 1 ms par jour). Vérifié par Nutrition le 05/12.
- **Avec une montre** (Santé donne des kcal actives) : repos + digestion + 0,85 × kcal actives (les montres surestiment, on garde 85 %). Pas, séance et sport ne s'ajoutent pas : la montre les a déjà comptés.
- **Sans montre** : repos + digestion + pas × 0,04 kcal × poids / 70 (≈ 0,04 kcal par pas pour 70 kg) + séances terminées (`workoutKcal`, le chiffre de fin de séance, seulement le surplus au-dessus du repos) + sport noté (`acts[].kcal`).
- **Semaine / Mois** : moyenne par jour des 7 / 30 derniers jours finis ; un jour sans pas notés compte 0 pour les pas (l'écran dit « pas notés 3 j sur 7 », `actAvg(n).withSteps`). **Pour une cible, ne pas prendre cette moyenne telle quelle** (filtrer sur les jours notés ou garder la formule).
- « Ta dépense de la semaine » affiche `targets().tdee` (adaptative quand il y a assez de données, sinon repos × activité du profil).
- Calories de départ (choix C de Vuthy, 05/12) : la cible garde « repos × activité du profil » ; après 7 jours avec des pas notés, Nutrition proposera de changer de niveau en un toucher, jamais tout seul. Elle lit `actSource(k).steps` / `hasSteps` et `actAvg(n).withSteps`.

## 14. De A à Z : où on en est, et la suite (17/12/2026 ; décidé le 18/12)
Relecture complète du code Nutrition, web et iPhone, sans rien changer. Ce qui manque, dans l'ordre conseillé.

**État**
| Fonction | Web | iPhone |
|---|---|---|
| Journal du jour, anneaux | fait | écran natif ; manquent : changer le type de jour, la semaine, l'objectif du prochain repas |
| Chercher un aliment, récents, portions | fait | natif |
| Scanner | fait ; produit inconnu : saisie de l'étiquette à la main (L0, 18/12) ou photo lue par l'IA | natif ; produit inconnu : « Saisir l'étiquette » ou « Réessayer » (L0, 18/12) ; à essayer sur un vrai iPhone (A1) |
| Copier hier, favoris, ajout rapide, portion calculée | fait | page web affichée dans l'app |
| Objectifs, ajustement du lundi, poids, bilan de la semaine | fait | page web |
| IA photo et texte | fait, clé personnelle à coller | page web |
| Vitamines et minéraux | en partie : remplis seulement par l'IA, repères d'homme adulte | page web |
| Base d'aliments | 86 aliments de base, plus une base libre en ligne sans tri | la même |
| Choix homme / femme, goûts, allergies, régime | absent | absent |
| Eau, jeûne, widgets, rappels | absent | absent |
| Santé, pas | pas tapés à la main | absent de la nouvelle app |

**Défauts à corriger sans décision** — corrigés par le lot L0 (18/12, branche `claude/nutrition-l0`, ~~pas publié~~ **en ligne le 18/12**, version `1797565133`) :
- Scanner, produit inconnu : « Saisir l'étiquette » sur iPhone et sur le web (nom + calories, protéines, glucides, lipides pour 100 g ; fibres, sucres, sel repliés). Enregistré comme la photo de l'étiquette (`saveMyFood`, clé `bc` + code) : retrouvé au prochain scan, dans la recherche, synchronisé. Règles de vérification identiques : `mobile/src/data/label.ts` (testé) et `labelCheck` dans `dev/src/scanner.js` (testé par `dev/testetiquette.py`). La photo de l'étiquette reste sur le web seulement (IA = Pro plus tard).
- Fibres : un seul objectif, `FIB_GOAL = 30` (`core.js`), utilisé par `targets()`, le Journal, « Mes besoins » et le plan de repas (à valider, V175).
- Trouvé en route : l'écran du scanner iPhone changeait la visibilité de l'en-tête (fenêtre plein écran), ce qui recréait l'écran et perdait le produit trouvé ; remplacé par une barre du haut fixe (« Produit trouvé » / « Saisir l'étiquette » / « Fermer »).

**Décidé, pas encore codé** : Santé / Health Connect (04/12), onglet Nutrition dans Progrès (01/12), notifications Nutrition (09/12), goûts et exclusions réglables par chacun, repères de vitamines personnalisés. Questions déjà ouvertes : Q4, Q5, Q37.

**Ordre conseillé** : 1. défauts ; 2. profil pour tous (homme / femme, « je ne mange pas », allergies) ; 3. base d'aliments (une fiche par aliment, cru ou cuit, source visible, pays réglable) ; 4. le quotidien en natif sur iPhone (favoris, copier hier, ajout rapide, poids), puis Santé ; 5. IA sans clé à coller, avec accord avant l'envoi (Q39, point S2) ; 6. options : eau, widget.

**Décidé le 18/12** (tableau complet dans `decisions.md`, « Nutrition et Cuisine de A à Z ») : base France + États-Unis, une fiche par aliment, cru ou cuit, source visible, hors ligne, pays réglable ; profil nutrition complet, ce qu'on demande au début se décide avec le questionnaire, à la fin ; toute l'IA est payante ; bilan du lundi gratuit sans IA, rien ne change sans « Accepter » ; un seul coach en Pro pour le sport et la nutrition. **Ordre de construction** : 1) suivi de base (journal, base France + États-Unis, code-barres, profil, bilan du lundi) ; 2) recettes ; 3) courses + frigo + prix « ≈ » ; 4) diètes ; 5) IA en Pro ; 6) plus tard. Pas encore décidé : eau et jeûne, poids visé, quand retirer la clé d'IA (le plan de l'étape 1 est dans `ETAT.md`).

**Diètes santé, précisé le 24/12 (`decisions.md`, « Sécurité, âge et diètes santé »)** : aucun nom de maladie dans l'app au lancement, noms neutres ; source affichée et « à faire avec ton médecin, cette diète ne remplace pas un traitement » ; diètes fixes, jamais adaptées par l'IA à une maladie ; grossesse pas au lancement.

**Réponses du 18/12 (après-midi)** : Q41 à Q43 sont appliquées et en ligne, Vuthy n'a rien demandé de changer (à confirmer de son côté). La **diète personnalisée** (chantier Cuisine, décidée « très aboutie ») lira le profil nutrition (L3) et `dayTargets()` quand la partie sport est cochée.

## 15. Base d'aliments : sources et licences (lot L1, 18/12/2026)

Décision Nutrition/Cuisine n° 1 du 18/12 : une base France + États-Unis tirée des tables officielles gratuites. Le lot L1 fabrique les fichiers ; **rien n'est branché dans l'app** (lot L2). Branche `claude/nutrition-l1`. (Mis à jour le 18/12 : branché par L2, § 16, **en ligne le 18/12**, version `1797565133`.)

**Sources et licences** (pages officielles relues le 18/12/2026)
| Source | Fichier utilisé | Licence | Liens |
|---|---|---|---|
| Anses, Table de composition nutritionnelle des aliments Ciqual 2025 (mise à jour du 03/11/2025) | `Table_Ciqual_2025_FR_2025_11_03.xlsx` | Licence Ouverte 2.0 (Etalab) : usage commercial et modification permis, citer la source et la date de mise à jour | https://ciqual.anses.fr/ · https://doi.org/10.57745/RDMHWY · licence : https://www.data.gouv.fr/pages/legal/licences/etalab-2.0 |
| USDA, FoodData Central, Foundation Foods (version du 29/10/2026) | `FoodData_Central_foundation_food_json_2026-10-29.zip` | Domaine public, CC0 1.0 (crédit demandé) | https://fdc.nal.usda.gov/ (page d'accueil : licence CC0) · licence : https://creativecommons.org/publicdomain/zero/1.0/ |
| USDA, FoodData Central, SR Legacy (avril 2018) | `FoodData_Central_sr_legacy_food_csv_2018-04.zip` | Domaine public, CC0 1.0 | mêmes liens |

Les fichiers bruts restent sur le Mac (dossier privé), jamais dans le dépôt ; le script vérifie leur empreinte SHA-256 avant de les lire. Chaque fichier produit porte la citation, la licence et la date de chaque source (clé `sources`).

**Fait (18/12)**
- `dev/tools/aliments.py` : fabrique `dev/aliments/fr.json`, `us.json` et `es.json`, plus `dev/tools/aliments_corresp.json` et `dev/tools/aliments_a_verifier.json`. Lancer : `cd dev && python3 -I tools/aliments.py --brut <dossier des fichiers bruts>`.
- **France** : 3 323 fiches Ciqual, 561 Ko (150 Ko compressé). **États-Unis** : 1 500 fiches (195 Foundation, 1 305 SR Legacy) avec un nom français traduit, 300 Ko (76 Ko compressé). **Espagnol** : 406 fiches françaises avec leur nom espagnol + `es.json` (10 Ko, 327 mots espagnols vers le mot français cherché).
- Une fiche = identifiant de source (`ciq:…`, `usda:…`), nom français, nom espagnol si sûr, état (cru, cuit ou vide), famille (26), les 8 valeurs du Journal (kcal, protéines, glucides, lipides, fibres, sucres, AG saturés, sel) et 12 vitamines et minéraux, pour 100 g. Valeur inconnue = `null`, jamais 0 inventé.
- Les 86 aliments actuels (`FOODS_BASE` de `data.js`, non modifié) : 75 ont leur fiche Ciqual identique, 8 une fiche « proche », 3 aucune (queso fresco de Burgos, whey, créatine : ils restent tels quels).
- Contrôles par programme : pas de doublon nom + état, kcal ≈ 4P + 4G + 9L (écart > 15 % et > 8 kcal noté, valeur officielle gardée), plafond de 1,5 Mo par pays, les 86 retrouvés. `dev/tools/test_aliments.py` : 43 532 vérifications OK.
- Traductions faites à la main par Claude (Gemini : 0 tâche) : `aliments_trad_en.txt` (morceaux de noms USDA vers le français, avec accord) et `aliments_trad_es.txt` (noms Ciqual vers l'espagnol d'Espagne, et mots de recherche repris du lexique de 100 aliments relu).

**Choix « à valider » par Vuthy**
1. États-Unis : 1 500 aliments courants (Foundation d'abord, puis les noms les plus simples) ; les morceaux de viande très précis, les marques et les plats de chaînes sont laissés de côté.
2. Noms américains traduits morceau par morceau (« Poulet, blanc, viande seule, rôti ») : exacts mais un peu « catalogue ».
3. Nom espagnol seulement quand toute la traduction est sûre (406 fiches) ; sinon la recherche passe par `es.json` (« pollo » trouve toutes les fiches « Poulet »).
4. « traces » et « < x » de Ciqual comptés 0 ; aliments sans kcal ou sans une des 3 macros écartés (161, listés).
5. Un produit « à cuire » (frites surgelées, gnocchis, semoule précuite) est marqué **cru** : on le pèse avant de le cuire.
6. Les 8 correspondances « proches » (skyr → spécialité laitière riche en protéines, galletas María → petit beurre, frites, soupe, poêlée de légumes, sauce tomate, kebab, cola) et les 3 sans fiche.

**Bugs et limites connus**
- 225 lignes dans `aliments_a_verifier.json` : 161 aliments Ciqual écartés faute de valeur, 39 écarts de calories (fruits secs, édulcorants, sons de céréales, graines germées : c'est la source, valeur gardée), 25 cru ou cuit douteux (8 relus à la main).
- Ciqual : le steak grillé (128 kcal) est plus bas que le steak cru (229 kcal) ; valeur officielle gardée, à relire (b6).
- Quelques noms américains restent lourds (« Pommes de terre à chair jaune, en galettes râpées, râpées »).

**Prochaines étapes**
- ~~Lot L2 : brancher `fr.json` / `us.json` dans la recherche (pays réglable), garder les 3 aliments sans fiche, ne jamais recalculer un journal déjà noté.~~ Fait (§ 16).
- Relire avec Vuthy les choix ci-dessus et un échantillon de noms (deuxième avis possible par la Coordination).

## 16. La base d'aliments dans l'app (lot L2, 18/12/2026, nuit)

Décision Nutrition/Cuisine n° 1 du 18/12 et conseil Q42. Branche `claude/nutrition-l2` (contient L0, L4, L3, L1). ~~Prêt, pas publié.~~ **En ligne le 18/12** (version `1797565133`).

**Fait (18/12)**
- `dev/src/aliments.js` (nouveau, inclus dans la page juste avant `profilnut.js`) : charge `aliments/<pays>.json` une seule fois, puis le garde sur l'appareil (IndexedDB `muscu_aliments`, comme les photos) ; relit l'appareil au lancement suivant, sans réseau ; nouveau téléchargement seulement si `AL_VERSION` change (= « fabrique » des fichiers, vérifié par `test_aliments.py`). Seul le pays choisi est chargé (Espagne : `fr.json` + `es.json`).
- Pays : `profile.country` (le même champ que les magasins et la monnaie du lot L3), sinon la région du téléphone (`pnRegion`). Profil › Mon profil nutrition › carte « Pays des aliments » (France, États-Unis, Espagne ; Royaume-Uni et Allemagne depuis le 28/12) avec une ligne d'état (« 3 323 aliments · Anses, Table Ciqual 2025 · gardée sur ton appareil · deviné d'après ton téléphone ») et « Sources des données » (citation, licence et date de chaque source, Open Food Facts ODbL).
- Recherche (`searchFoods` enveloppée, puis `pnSort` du L3 par-dessus : « je ne mange pas » et allergies toujours en bas, jamais cachés) : récents, mes aliments, puis la base notée (nom qui commence par le mot, aliments bruts avant les plats, noms courts) ; « cuit » trouve aussi « grillé/poêlé » ; pluriels ; ancien nom de l'app comme mot de recherche (« blanc de poulet » → « Poulet, filet sans peau grillé/poêlé »), sa portion type suit (œuf = 60 g). Espagne : nom espagnol de la fiche (406) et mots de `es.json`.
- Fiche : pastille CRU / CUIT (liste et fiche), « Source : Anses, Table Ciqual 2025 » / « USDA FoodData Central » / « Open Food Facts (licence ODbL) » / « Mes aliments ». Un récent garde sa source (`osrc`, ajouté dans `recentFoods`, `core.js`).
- Les 86 anciens aliments : secours tant que la base n'est pas là ; ensuite les 83 qui ont une fiche ne sont plus proposés (doublons) mais restent dans `allFoods()` pour le frigo et les recettes (mêmes noms qu'avant) ; whey, créatine, queso fresco gardés partout.
- Rien ne se perd (testé) : jour déjà noté identique, « Mes aliments » identique, aucune clé ajoutée au compte, le récent « Steak de bœuf (cuit) » garde 200 kcal. Une nouvelle ligne garde les valeurs de la fiche, sa source et ses micronutriments.
- `build.py` : `aliments.js` dans la page ; `dev/aliments/` copié dans la version publiée ; le service worker laisse passer `/aliments/` (gardé une seule fois, dans IndexedDB).
- iPhone natif : `add.tsx` (pastille, bouton « Produits de marque (en ligne) »), `quantity.tsx` (pastille, ligne « Source »), `profile.tsx` (carte « Pays des aliments » et sources dépliées), `nutrition.ts` (type `Food` : `etat`, `source`), `bridge.ts` (`alState`, `alSet`, `food()` ajoute `etat` et `source`), `aliments.ts` + test.
- Tests : `testaliments.py` (nouveau, 39) dont rechargement sans accès aux fichiers et version publiée en mode avion ; `testprofilnut.py` rendu indépendant des noms exacts (58) ; `test_aliments.py` vérifie `AL_VERSION`, `AL_ANCIENS` et `build.py`.
- Poids : page d'entrée +17 Ko (+6 Ko compressé) ; fichiers à part (fr 561 Ko, 150 Ko compressé ; us 300 Ko, 76 Ko ; es 10 Ko) ; app iPhone +0.

**Choix « à valider »** : V212 à V219 (`docs/questions-ouvertes.md`).

**Bugs et limites connus**
- L'app iPhone a toujours besoin d'internet pour s'ouvrir (écran « Pas de connexion », déjà connu) : la base marche hors ligne une fois l'app ouverte, et au lancement si la page vient du cache ; testé au simulateur avec les fichiers de la base inaccessibles (base relue sur le téléphone).
- Navigateur ou téléphone réglé en anglais américain → base américaine (noms traduits « catalogue », § 15).
- ~~Le frigo retire un aliment par son nom : un aliment du frigo noté sous un ancien nom n'est pas retiré quand on mange la fiche Ciqual (nom différent).~~ Corrigé le 18/12 (lot L5, § 17).
- Pays : France, États-Unis, Espagne, et depuis le 28/12 le Royaume-Uni (2 506 aliments, CoFID 2021) et l'Allemagne (4 971 aliments, BLS 4.0). Détail : `journal.md`, 28/12.

**Prochaines étapes**
- Vuthy : essayer « riz », « poulet », « pollo » sur son iPhone, dire si l'ordre des résultats lui va et valider V212 à V219.
- ~~Lot L5 : journal complet en natif.~~ Fait (§ 17).

## 17. Le journal complet en natif sur iPhone (lot L5, 18/12/2026, nuit)

Dernier lot de l'étape 1 Nutrition. Branche `claude/nutrition-l5` (contient L0, L4, L3, L1, L2 et le correctif des scénarios). ~~Prêt, pas publié.~~ **En ligne le 18/12** (version `1797565133`).

**Fait (18/12)**
- **Correctif du frigo (régression de L2)** : noter une fiche de la base (« Poulet, filet sans peau grillé/poêlé ») retire aussi du frigo l'aliment rangé sous l'ancien nom (« Blanc de poulet (cuit) »), et l'inverse. `fridgeFind` (`fridge.js`, petit point d'accroche) essaie d'abord le nom, puis l'autre nom donné par `alSameFood` (`aliments.js`, d'après les 83 correspondances `AL_ANCIENS`). Rien n'est renommé (frigo et journal gardent leurs noms). Vaut pour l'ajout, « Copier hier », les favoris, les recettes, la préparation (batch) et le pont de l'iPhone. Test : `dev/testfrigonoms.py` (16 contrôles, dont les 83 paires dans les deux sens).
- **iPhone, écrans natifs** (les calculs restent ceux du web, par le pont `bridge.ts` : `dayTypes`, `dtSet`, `copyInfo`, `copyGo`, `favs`, `favAdd`, `favDel`, `favSave`, `quick`, `weight`, `setWeight` ; `day` donne en plus la veille, le poids du jour et `l5`) :
  - **Type du jour** : toucher la pastille « 🏋️ Jour muscu · prévu ▾ » ouvre une feuille : « Auto » (ce que l'app déduit, avec la raison) puis Muscu, Sport, Cardio, Repos ; toucher une ligne enregistre et ferme ; une phrase dit ce que ça change (glucides ±N %). Même champ que la pastille du web (`dayType`). Web : `dayTypeInfo` coupé en deux (`dayTypeAuto`), rien ne change à l'écran.
  - **Copier un jour** : « Plus » › « Copier hier », ou « ↺ Même chose qu'hier (N kcal) » quand la journée est vide. Feuille : la liste d'hier, tout coché, ‹ › pour prendre un autre jour, « Copier N aliments · X kcal » ; ce qui est au frigo en est retiré (`entriesConsume`, comme le web).
  - **Favoris** : dans « Ajouter », bouton « ★ Favoris » sous la recherche (visible seulement quand le champ est vide) : un toucher ajoute tout le favori au repas choisi (et retire du frigo), appui long = supprimer. On en crée par « Plus » › « Enregistrer en favori » (nom proposé : le repas si tout y est, sinon « Ma journée »). Même format que les favoris du web.
  - **Ajout rapide** : dans « Ajouter », bouton « ⚡ Ajout rapide » : nom, kcal, ou seulement protéines / glucides / lipides (kcal calculées P×4 + G×4 + L×9, affichées dans le bouton « Ajouter 540 kcal »), repas facultatif. Jamais d'IA ici.
  - **Poids** : « Plus » › « Noter mon poids » (ou « Mon poids (80,2 kg) ») : fenêtre iOS avec le clavier des chiffres, le conseil « au réveil, à jeun… » et le poids tendance ; 30 à 300 kg, vide = effacer ; jamais un jour à venir. Même champ que le web (`weight` du jour).
  - Dans la liste « Mangé », une ligne d'ajout rapide affiche « ajout rapide » au lieu de « 100 g » (comme le web).
  - « Plus » ne montre que ce qui sert ce jour-là (pas de « Copier hier » si hier est vide, pas de poids pour demain, pas de favori sur une journée vide).
- Fichiers iPhone : `src/data/journal.ts` (+ `journal.test.ts`, 7 tests), `src/screens/nutrition/day-type.tsx`, `copy-day.tsx`, `favorites.tsx`, `quick-add.tsx`, routes `src/app/type-jour.tsx`, `copier-jour.tsx` (feuilles à la hauteur du contenu, sans clavier), `add.tsx` (deux boutons + modes), `index.tsx` (pastille, « Plus », « Même chose qu'hier »), `nutrition.ts` (type `DayData`), `_layout.tsx` (2 lignes).
- Tests : `dev/testjournalnatif.py` (nouveau, 30 contrôles) lance les fonctions du pont dans l'app web et compare au web ; `dev/testfrigonoms.py` (nouveau, 16).
- Comparaison aux concurrents (version courte) : `.private/analyses/concurrents/comparaisons/journal-copier-favoris-ajout-rapide.md`.
- **Bande des jours sur l'iPhone (19/12, « pareil que le web »)** : semaine du lundi au dimanche au-dessus de la pastille du type de jour, toucher un jour l'ouvre, ‹ › = semaine d'avant / d'après (jusqu'à la fin de la semaine prochaine), aujourd'hui entouré, repères ✓ • ○ du web ; elle remplace les flèches jour par jour de la pastille. Pont `day` → `wk` ; règles et dates dans `mobile/src/data/week-strip.ts` (+ `week-strip.test.ts`, 5 tests) ; `testjournalnatif.py` + 2 contrôles. Branche `claude/journal-bande-jours`, à valider V279-V280.

**Écarts web / iPhone (le web n'a pas changé)**
- Copier : l'iPhone montre la liste à cocher et permet un autre jour ; le web copie tout hier d'un toucher.
- Poids : le web a une pastille « ⚖️ » dans la ligne du suivi du jour ; l'iPhone le range dans « Plus » (V221).

**Choix « à valider »** : V220 à V226 (`docs/questions-ouvertes.md`).

**Bugs et limites connus**
- Le poids, le favori et l'ajout ne montrent pas de message de confirmation sur l'iPhone (pas de « toast » natif) : vibration + l'écran se met à jour.
- Si la base d'aliments n'est pas encore chargée au moment où l'on note (premières secondes après l'ouverture), le frigo ne retrouve que les mêmes noms (comme avant le correctif).
- Pas vérifié sur un vrai iPhone (simulateur seulement).
- Sur le simulateur, une fenêtre iOS (poids, favori) ouverte depuis le menu « Plus » apparaît parfois avec un temps de retard ; à surveiller sur le vrai iPhone.
- Toucher une ligne d'ajout rapide ouvre l'écran des grammes (comme les autres aliments) : changer les grammes change les kcal en proportion (base 100 g).

**Prochaines étapes**
- Vuthy : essayer sur son iPhone (type du jour, copier hier, favoris, ajout rapide, poids) et valider V220 à V226.
- Après l'étape 1 : santé et pas (hors étape 1).

## 18. Huile de cuisson (19/12/2026, nuit)

Décision de Vuthy : Q50 C · Q51 B · Q52 A, avec sa remarque sur la maquette « une seule information par cran » (`.private/propositions/2026-12-19-nuit/DECISIONS-NUIT.md` § 1, maquette `1-huile.png` « Journal A »). Comparaison : `.private/analyses/concurrents/comparaisons/huile-de-cuisson.md`. Branche `claude/nutrition-nuit-1219`. ~~Prêt, pas publié.~~ **En ligne le 19/12** (version `1797654591`).

**Fait (19/12), pareil sur le web et l'iPhone**
- **Fiche d'ajout** : sous un aliment CUIT nature de la base, une ligne déjà remplie « 🫒 Huile · Moyen   +120 kcal › » ; le bouton montre le total (« Ajouter · 332 kcal ») et les lipides de l'huile comptent dans les macros de la fiche. Pas de ligne sous : produit scanné ou de marque, « Mes aliments », recette, plan, batch, ajout rapide, estimation IA, aliment cru, l'huile elle-même, nom qui dit déjà le gras (frit, frites, pané, rissolé, chips, confit, sauté, poêlé…).
- **Départ** : « Rien » pour ce qui est cuit à l'eau (riz, pâtes, semoule, lentilles, pois chiches, haricots, quinoa, pommes de terre et racines cuites — patate douce, manioc, taro, plantain —, œufs durs, « bouilli », « vapeur », « poché »…), « Moyen » pour le reste. **Habitude par famille** (viande, poisson, œufs, légumes, féculents, autre) : le dernier choix sert de départ la fois suivante.
- **Toucher la ligne** : « Huile pour la cuisson » — Huile / Beurre / Spray, curseur à 5 crans avec un seul mot par cran (Rien, Un peu, Moyen, Beaucoup, Très gras), « Cuisson Poêle ▾ » replié (Poêle, Friture, Four / air fryer), « Autre quantité › » replié (− / + par ½ cuillère ou 1 g, en c. à café, c. à soupe ou g ; part du cran choisi : Moyen = 1 c. à soupe), « OK · +X kcal ».
- Kcal : huile 0 / 40 / 120 / 240 / 360 ; beurre 0 / 33 / 100 / 200 / 300 ; spray 0 / 5 / 10 / 20 / 30 ; four = moitié ; friture = ce que l'aliment absorbe (écart de lipides Ciqual entre sa version frite et nature, ex. sole 150 g → 13 kcal), sinon « Beaucoup ». Valeurs : Ciqual huile d'olive (899 kcal, 99,9 g de lipides) et beurre doux (753 kcal, 83 g).
- **« Rien » 3 fois de suite** (hors aliments cuits à l'eau) : « Tu mets souvent « Rien ». Ne plus proposer · Garder » ; la ligne se remet dans **Profil nutrition › Cuisson** (case « Proposer l'huile de cuisson sous les aliments cuits »).
- **Journal** : l'huile est une vraie ligne à part, juste sous son aliment (« ↳ 🫒 Huile d'olive · Moyen   120 »), comptée dans les totaux, les macros et le total du repas ; modifiable seule (même panneau, « Rien » l'efface) ou effaçable seule ; effacer l'aliment efface son huile ; changer le repas de l'aliment déplace son huile. « Copier hier » garde le lien.
- Données : `profile.oil = { off, hab: { famille: réglage }, rien }`, gardé hors ligne et synchronisé comme le reste du profil ; la ligne d'huile du journal porte `oilOf` (lien vers `oilK` de l'aliment). Les anciennes journées ne changent pas.
- Fichiers web : `dev/src/huile.js` (nouveau, ajouté à `build.py` après `profilnut.js`), points d'accroche d'une ligne dans `ui.js` (fiche d'ajout), `actions.js` (saisie des grammes), `core.js` (l'huile n'entre pas dans « Récents »), `nutri2.js` (lignes du journal), `profilnut.js` (carte Cuisson, `oilOn`), fin de `style.css`.
- Fichiers iPhone : `src/data/huile.ts` (+ `huile.test.ts`, 7 tests), `src/screens/nutrition/oil-panel.tsx` (panneau et ligne), `oil-edit.tsx` + route `src/app/huile.tsx` (feuille « Changer l'huile »), `quantity.tsx` (ligne, bouton, « Ne plus proposer »), `index.tsx` (lignes d'huile sous l'aliment, « Changer l'huile / Supprimer »), `profile.tsx` (carte Cuisson), `nutrition.ts`, `profil-nut.ts`, `_layout.tsx` (1 ligne), pont `bridge.ts` (`food` donne `oil`, `add` reçoit le réglage, `day` donne `oilTxt` / `under`, `del` efface l'huile liée, nouveaux `oilEdit`, `oilSave`, `oilStop`, `oilKeep`).
- Tests : `dev/testhuile.py` (nouveau, 85 contrôles avec les résultats écrits à la main) ; `testfrigonoms.py` et `testprofilnut.py` adaptés (la ligne d'huile, la carte Cuisson).

**Choix « à valider »** : V231 à V240 (rapport de la nuit du 19/12, reportés dans `docs/questions-ouvertes.md` le 19/12).
- V231 : un seul mot par cran ; les kcal une fois (ligne et bouton) ; les cuillères seulement dans « Autre quantité ».
- V232 : « grillé/poêlé » et « sauté/poêlé » de Ciqual gardent la ligne (Ciqual les donne sans matière grasse) ; « poêlé » ou « sauté » seuls ne l'ont pas.
- V233 : friture = écart de lipides Ciqual frit / nature ; pas d'écart trouvé (ou écart nul) = « Beaucoup ».
- V234 : four / air fryer = moitié de la poêle.
- V235 : le nom noté est « Huile d'olive » (on ne demande pas quelle huile : toutes ont presque les mêmes kcal).
- V236 : spray 5 kcal par pulvérisation (5 / 10 / 20 / 30) ; beurre 33 / 100 / 200 / 300.
- V237 : le compteur « Rien » ignore les aliments cuits à l'eau ; une modification dans le journal change l'habitude mais pas le compteur ; « Garder » remet le compteur à zéro.
- V238 : familles regroupées (volaille et charcuterie avec la viande ; pommes de terre et légumineuses avec les féculents ; fruits avec les légumes) + une habitude à part pour ce qui est cuit à l'eau.
- V239 : changer les grammes de l'aliment ne change pas son huile ; un favori ne garde pas le lien (l'huile y devient une ligne « Huile d'olive » normale) ; « Rien » dans la modification efface la ligne d'huile.
- V240 : pas de ligne sous un ajout rapide ni sous « Mes aliments ».

**Corrections après la 2e relecture (19/12, nuit)** — chaque défaut d'abord par un contrôle rouge dans `testhuile.py`, puis corrigé (137 contrôles, tous verts)
- **Grave, corrigé** : la ligne d'huile apparaissait sous des plats préparés, des conserves et des produits déjà gras (concentré de tomate +120 kcal sous 20 kcal, maquereau en sauce, crevettes préemballées, pommes dauphine, duchesse, noisette, wedges…). Règle retenue (`oilPrep`, `huile.js`) : pas de ligne si le nom dit conserve ou produit tout prêt (appertisé, conserve, préemballé, en sauce, dauphine, duchesse, noisette, wedges, potatoes, croquette, nuggets, cordon bleu, farci, brouillé, omelette, purée, compote, coulis, concentré, plat cuisiné ou préparé ; en plus des mots déjà exclus : frit, pané, cuisiné, huile, beurre…), si c'est un fruit cuit, ou si les lipides pour 100 g dépassent **5 g** (légumes, légumes secs, féculents, pommes de terre) ou **20 g** (viandes, poissons, œufs). Les surgelés nature (haricots verts, petits pois) gardent la ligne. Sur la base Ciqual de l'app : 444 aliments CUIT, **422 avec la ligne avant, 368 après** (54 retirés : 41 conserves ou préemballés, 4 pommes de terre toutes prêtes, 3 fruits cuits, 6 au-dessus de 20 g) ; base USDA : 337 CUIT, 283 → 252.
- **Moyen, corrigé** : pommes de terre (même rôties au four), patate douce, manioc, taro, igname, plantain cuits partent de « Rien » comme le riz (famille `pdt` oubliée). Fruits cuits : pas de ligne du tout (le plus simple et sans risque).
- **Petit, corrigé** : un favori avec huile perdait 3 kcal (13,35 g arrondis à 13 g). Les grammes de l'huile sont gardés à une décimale (13,3 g = 119,6 kcal, affiché 120), aussi quand le favori est enregistré sur l'iPhone ; les autres aliments restent en grammes entiers (`makeEntry`, `core.js` ; `favSave` web et pont).
- **Accessibilité** : web, les 5 mots du curseur sont des boutons radio (`role="radio"`, `aria-checked` suivi au glissé), les choix de cuisson ont `aria-pressed` ; iPhone (`oil-panel.tsx`), Huile / Beurre / Spray (Android), choix de cuisson et − / + avec `accessibilityRole` et `accessibilityState={{ selected }}`.
- Nouveaux choix « à valider » : **V271** (seuils 5 g / 20 g de lipides), **V272** (liste des mots « tout prêt » ; surgelés nature gardés), **V273** (fruits cuits sans ligne ; le plantain reste un féculent), **V274** (toutes les pommes de terre et racines cuites partent de « Rien », même rôties au four).

**Bugs et limites connus**
- Les seuils de lipides ne voient pas le gras ajouté d'une viande ou d'un poisson déjà gras (ex. un saumon poêlé à l'huile reste sous 20 g) : c'est voulu, la ligne reste proposée.
- iPhone : l'interrupteur seul (SwiftUI comme React Native) ne recevait pas le toucher dans la feuille Profil nutrition au simulateur ; toute la ligne sert donc d'interrupteur. À revoir sur le vrai iPhone.
- Pas vérifié sur un vrai iPhone (simulateur seulement). Le curseur SwiftUI a été essayé au toucher des mots ; le glissé du doigt sur le curseur n'a pas été essayé au simulateur.
- La ligne d'huile d'un favori perd son lien (V239).

**Prochaines étapes**
- Vuthy : essayer (fiche d'ajout d'un poulet grillé, curseur, journal, Profil nutrition › Cuisson) et valider V231 à V240, V271 à V274.

## 19. Lisser un écart (19/12/2026, nuit)

Décision de Vuthy : Q53 B (le lendemain matin), Q54 **+300 kcal**, Q55 (3 jours, 4 au-delà de 1 000 kcal, au plus −300 kcal par jour, jamais sous le plancher) — `.private/propositions/2026-12-19-nuit/DECISIONS-NUIT.md` § 2, maquette `2-ecart.png` (« Moment B » et « Pendant les 3 jours »). Comparaison : `.private/analyses/concurrents/comparaisons/lisser-un-ecart.md`. Branche `claude/nutrition-nuit-1219`. ~~Prêt, pas publié.~~ **En ligne le 19/12** (version `1797654591`).

**Fait (19/12), pareil sur le web et l'iPhone**
- **Le lendemain** (sur la page d'aujourd'hui seulement, jamais pendant la saisie), si hier a dépassé son objectif du jour d'au moins 300 kcal : carte en haut du journal « Hier : +850 kcal — Tu veux les répartir sur les 3 prochains jours ? −283 kcal par jour, tes protéines ne bougent pas. » [Répartir] [Non merci]. L'écart est mesuré sur l'objectif **de base** d'hier (sans lissage), avec le type du jour.
- **Répartition** : 3 jours à partir d'aujourd'hui, 4 si l'écart dépasse 1 000 kcal ; baisse égale (850 → 3 × 283, arrondi) ; au plus −300 kcal par jour ; jamais sous le repère minimum de l'app (`kcalFloor` : 1 500 homme / 1 200 femme, V191) ; ce qui ne rentre pas est laissé de côté et la carte le dit (« Tu veux en répartir 900 sur les 3 prochains jours ? »). Déjà au repère minimum : pas de carte.
- **Pendant** : l'objectif du jour baisse (anneau, macros, repas restants, Accueil, plan de repas de la Cuisine : tout ce qui lit `dayTargets`) ; sous l'anneau « Objectif 2 117 au lieu de 2 400 » ; sous la grande carte « Écart lissé · jour 1 sur 3 — Encore 566 kcal à répartir. Jamais plus de 300 kcal en moins par jour. » + « Arrêter » ; le dernier jour : « Dernier jour : demain, ton objectif habituel revient. »
- Seuls **les glucides et les lipides** baissent, en proportion de leurs kcal ; **les protéines ne bougent jamais**.
- Une fois accepté, **le plan ne bouge plus tout seul** : les baisses sont fixées au moment de « Répartir » (le repère minimum est revérifié chaque jour, il ne peut que réduire la baisse). « **Arrêter** » rend l'objectif normal dès aujourd'hui ; les jours passés gardent leur objectif.
- **Une seule fois par écart** : « Répartir » ou « Non merci » est noté pour ce jour-là ; plus de carte pour lui, même si on modifie hier ensuite. Pas de nouvelle carte pendant un lissage en cours.
- Pas de carte : en **prise de masse**, si hier est vide (rien noté) ou marqué « journée mal notée », pour la journée en cours (pas finie).
- **Bilan du lundi** : compare toujours à l'objectif de base (`targets()`, jamais touché par le lissage), sinon il corrigerait deux fois.
- Jamais de rouge, aucun mot qui juge. Carte du matin aux couleurs chaudes et douces (comme la ligne d'huile), carte du plan aux couleurs du domaine.
- Données : `profile.ecart = { plan: { from, start, cuts: [kcal…], ex, stop? }, seen: { jour: "ok" | "no" } }` (30 dernières réponses gardées), rangé avec les réglages nutrition (profil : hors ligne, synchronisé). Écrit seulement quand on touche « Répartir », « Non merci » ou « Arrêter ». Rien d'autre ne change dans les données existantes.
- Fichiers web : `dev/src/ecart.js` (nouveau, ajouté à `build.py` après `huile.js`) ; `nutri2.js` : `dayTargets` = `dayTargetsBase` + lissage (`ecApply`), carte du matin, ligne sous l'anneau, carte du plan (3 points d'accroche) ; fin de `style.css`.
- Fichiers iPhone : `src/data/ecart.ts` (types, `ecAnswer`, `ecStop`), `src/screens/nutrition/ecart.tsx` (cartes « Hier » et « Écart lissé »), `index.tsx` (cartes au-dessus et au-dessous de la grande carte, ligne dans la grande carte), `nutrition.ts` (type `ec`), pont `bridge.ts` (`day` donne `ec` : textes de la carte, du plan et de la ligne, faits par le web ; nouveaux `ecAnswer`, `ecStop`). Le calcul est fait une seule fois, dans le moteur web : mêmes chiffres et mêmes mots des deux côtés. Avec l'app web publiée plus ancienne : rien ne s'affiche.
- Tests : `dev/testecart.py` (nouveau, port 8783, 85 contrôles avec les résultats écrits à la main : seuil 299 / 300, 850 → 3 × 283, 1 000 → 3 × 300, 1 200 → 4 × 300, 1 500 → 4 × 300, plancher homme et femme, protéines intactes, prise de masse, journée vide, « Non merci », « Arrêter », jours 2 et 3, bilan du lundi sur la base, pont de l'iPhone, écran du web, 9 dates fixées du lundi au dimanche et la nuit).

**Choix « à valider »** : V241 à V246 (rapport de la nuit du 19/12, reportés dans `docs/questions-ouvertes.md` le 19/12).
- V241 : glucides et lipides baissent en proportion de leurs kcal (ex. −283 : glucides 278 → 233 g, lipides 72 → 60 g).
- V242 : pas de carte en prise de masse ; carte en maintien, recomposition et sèche.
- V243 : pas de nouvelle carte pendant un lissage en cours (un nouvel écart pendant le plan n'est pas proposé).
- V244 : le plancher est le repère minimum déjà dans l'app (1 500 homme / 1 200 femme, non précisé = 1 500) ; s'il réduit la baisse, la carte dit combien on répartit.
- V245 : « Arrêter » sans fenêtre de confirmation (un toucher, l'objectif revient tout de suite).
- V246 : la carte est montrée toute la journée du lendemain dès minuit (pas seulement le matin) tant qu'on n'a pas répondu ; le jour d'après elle n'apparaît plus.

**Corrections après la 2e relecture (19/12, nuit)** — d'abord un contrôle rouge dans `testecart.py`, puis corrigé (94 contrôles, tous verts)
- **Moyen, corrigé** : juste après « Arrêter », une nouvelle carte apparaissait pour hier, alors qu'hier faisait partie du plan. Un jour qui fait partie d'un plan (en cours, fini ou arrêté) ne déclenche plus jamais de carte (`ecOffer`) ; « Arrêter » marque aussi les jours du plan jusqu'à aujourd'hui comme vus (`seen: "plan"`).
- **Petit, corrigé** : si l'objectif passe en prise de masse pendant un plan, le plan ne baisse plus l'objectif (ni carte « Écart lissé », ni ligne sous l'anneau) tant que l'objectif est en prise de masse (`ecApply`, `ecActive`).
- **Accessibilité** : « Arrêter » du web a l'étiquette « Arrêter le lissage de l'écart » (l'iPhone en avait déjà une).
- Nouveau choix « à valider » : **V275** — en prise de masse le plan est mis de côté, pas effacé : si on revient en maintien ou sèche pendant les jours prévus, les baisses restantes reprennent.

**Bugs et limites connus**
- La dépense de digestion de l'Accueil (10 % de ce qu'on doit manger ce jour-là) suit l'objectif lissé : elle baisse d'environ 28 kcal un jour à −283.
- Pas vérifié sur un vrai iPhone.

**Prochaines étapes**
- Vuthy : essayer (noter un gros repas hier, ouvrir le journal le lendemain, « Répartir », puis « Arrêter ») et valider V241 à V246, V275.

## 20. Compléments (19/12/2026, nuit)

Décision de Vuthy : planche 3, Q56 A, avec sa précision — un seul bouton « Tout pris », le détail replié et chaque case modifiable une par une ; caché derrière un interrupteur « Pro (essai) » — `.private/propositions/2026-12-19-nuit/DECISIONS-NUIT.md` § 3, maquette `3-complements.png` (variante B modifiée). Comparaison : `.private/analyses/concurrents/comparaisons/complements.md`. Branche `claude/nutrition-nuit-1219`. ~~Prêt, pas publié.~~ **En ligne le 19/12** (version `1797654591`).

**Fait (19/12), pareil sur le web et l'iPhone**
- **Pro (essai)** : petite case tout en bas de Profil (page web, aussi affichée dans l'app iPhone), éteinte au départ. Éteinte : rien des compléments n'apparaît nulle part.
- **Profil › Nutrition › « Compléments » (badge PRO)** : « Suivre mes compléments » (éteint au départ), puis la liste. Liste vide au départ ; « ＋ Ajouter un complément » propose Créatine (5 g), Whey (30 g), Vitamine D, Oméga-3, Magnésium, Multivitamine et « Autre » (nom libre). Toucher une ligne l'ouvre : dose (créatine et whey seulement), « Me le rappeler après la séance » (créatine seulement, allumé par défaut), « Retirer de ma liste ». Texte fixe : « C'est toi qui choisis ce que tu prends et combien : l'app ne donne aucun conseil de dose. » Aucun conseil de dose ni de santé.
- **Journal** (aujourd'hui et jours passés, pas les jours à venir) : ligne « 💊 Mes compléments — Créatine, whey, vitamine D › » + « Tout pris ✓ ». Le détail replié s'ouvre en touchant la ligne : une case par complément, chacune modifiable ; la whey a « ½ · 1 dose · ×2 ». Quand tout est coché et le détail fermé : petite ligne « 💊 Compléments ✓ ».
- **Whey** : cochée, elle devient une vraie ligne du journal (« Whey », 30 g = 114 kcal, 23,4 g de protéines, valeurs de l'aliment « Whey protéine » de l'app : 380 kcal et 78 g de protéines pour 100 g) ; décochée, la ligne disparaît. ½ = 15 g, ×2 = 60 g. Les autres comptent 0 kcal (simple case du jour).
- **Fin de séance** : sur l'onglet Séance, après une séance commencée et terminée aujourd'hui, petite carte « 💊 Créatine prise aujourd'hui ? » [Oui ✓] [Plus tard]. Seulement si Pro + suivi allumés, créatine dans la liste, rappel allumé et créatine pas encore cochée aujourd'hui (c'est la réponse à la question de Vuthy : si elle est déjà cochée, la carte ne vient pas). « Oui » coche la même case que le journal ; « Plus tard » la cache pour la journée. Pas de notification.
- « Copier un jour », « Même chose qu'hier », favoris et aliments récents ignorent la whey cochée (elle se coche chaque jour).
- Données : `profile.proTrial` ; `profile.supp = { on, list: [{ id, kind, name, dose?, remind? }] }` (réglages nutrition : hors ligne, synchronisé) ; par jour `d.supp = { id: 1 }` et `d.suLater` ; la whey = ligne du journal avec `suppOf` et `src: "complement"`. Rien ne change dans les données existantes.
- Fichiers web : `dev/src/complements.js` (nouveau, ajouté à `build.py` après `ecart.js`) ; points d'accroche dans `nutri2.js` (ligne du journal), `profilnut.js` (carte du profil), `seancetab.js` (carte créatine), `core.js` (récents), `actions.js`, `cuisine2.js`, `recipes.js` (copier un jour, favoris) ; fin de `style.css`. La carte créatine n'a pas la classe `card` (sinon le thème la prend pour la grande carte foncée de la page).
- Fichiers iPhone : `src/data/complements.ts` (+ test), `src/screens/nutrition/complements.tsx` (ligne du journal, carte du profil, carte créatine), `index.tsx`, `profile.tsx`, `screens/seance/index.tsx`, `nutrition.ts`, pont `bridge.ts` (`day` donne `su` ; nouveaux `suTick`, `suAll`, `suState`, `suSave`, `suCreat` ; `vm` donne `creat` ; copier un jour et favoris sans la whey). Les calculs restent dans le moteur web. Avec l'app web publiée plus ancienne : rien ne s'affiche.
- Tests : `dev/testcomplements.py` (nouveau, port 8786, 60 contrôles avec les résultats écrits à la main). `testscenarios.py` : le compte « 20 contrôles visibles au plus » ne compte plus la carte du matin de « Lisser un écart » (`.ecoffer`, carte temporaire, décision de la Coordination du 19/12).

**Choix « à valider »** : V247 à V250 (rapport de la nuit du 19/12, reportés dans `docs/questions-ouvertes.md` le 19/12).
- V247 : liste vide au départ avec des exemples à toucher (Créatine 5 g avec rappel, Whey 30 g, Vitamine D, Oméga-3, Magnésium, Multivitamine, « Autre ») ; dose seulement pour la créatine et la whey.
- V248 : la whey cochée va dans le journal « sans repas » (pas dans Collation, pour ne pas fausser les repas restants) ; copier un jour, favoris et récents l'ignorent.
- V249 : ligne visible aujourd'hui et les jours passés, pas les jours à venir ; carte créatine après une séance commencée aujourd'hui et terminée, jusqu'à « Oui » ou « Plus tard » ; le rappel n'existe que pour la créatine.
- V250 : « Pro (essai) » est une petite case tout en bas du Profil (`profile.proTrial`, synchronisé) ; « Compléments PRO » est une carte du Profil nutrition, pas un écran à part.

**Correction après la 2e relecture (19/12, nuit)** — d'abord un contrôle rouge dans `testcomplements.py`, puis corrigé (62 contrôles, tous verts)
- **Petit, corrigé** : la ligne du journal mettait en minuscule la 1re lettre de chaque nom après le premier (« BCAA » → « bCAA »). Maintenant seulement si le reste du mot est en minuscules (« Vitamine D » → « vitamine D », « BCAA » et « D3 » gardés) (`suLow`, `complements.js` ; l'iPhone reçoit le même texte par le pont).

**Bugs et limites connus**
- La case « Pro (essai) » n'existe que sur la page Profil (web, aussi dans l'app iPhone) ; pas d'interrupteur natif.
- Le nombre affiché sur « Même chose qu'hier (N kcal) » compte encore les kcal de la whey d'hier, alors que la copie l'ignore.
- Pas vérifié sur un vrai iPhone (parcours fait sur le simulateur).

**Prochaines étapes**
- Vuthy : essayer (Profil › Pro (essai), Profil nutrition › Compléments, « Tout pris », décocher la whey, finir une séance) et valider V247 à V250.
- Quand l'abonnement existera : brancher « Pro (essai) » sur le vrai statut Pro.

## 21. « Mes besoins du jour » dans le Journal (25/12/2026, en ligne, version `1798203544`)
Décision de Vuthy : dans le Journal. Le pli de la carte principale s'appelle « Mes besoins : fibres, sucres, sel… » ; son bouton ouvre `czFold("besoins")` en bas de `viewTodayN` (`needsHTML` inchangé). Fermé, rien ne s'ajoute : la limite de boutons visibles (17, `testscenarios.py`) est déjà atteinte. iPhone : ligne sous « Mangé », `showWebTab('today', jour, 'besoins')`. `czGoTab('besoins')` ouvre le Journal, la partie dépliée.
**À corriger plus tard** : les vitamines et minéraux sont ceux d'un homme adulte pour tout le monde, alors que l'app est pour tous.
