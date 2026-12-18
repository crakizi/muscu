> **État au 04/12/2026** : lot 2 **en ligne** (publié le 22/11) ; **séance ratée = repos** **en ligne** depuis le 05/12 (version `1796433892`). Fiche à tenir à jour par le domaine à chaque livraison (sections Fonctionnalités, Bugs, État, Prochaines étapes). Source : historique de la conversation claude.ai d'origine, lue en entier le 26/11.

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

## 3. Décisions validées par Vuthy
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
- Base d'aliments : lot L1 fait (fichiers prêts, pas branchés) ; ensuite lot L2, la brancher dans la recherche (§ 15).
- Séance ratée = repos et « les pas proposent un niveau » : en ligne depuis le 05/12. Question posée à Vuthy pour « Mes besoins » : ce qu'il veut savoir quand il l'ouvre (décide où le ranger).
- Tester avec Vuthy, sur son iPhone, le scanner réel et Open Food Facts (jamais essayés hors simulateur).
- Demandes venues de Cuisine (Vuthy a dit « ooui » dans la conversation Cuisine) :
  1. Ramener l'écran « Mes besoins » (`needsHTML`) dans la partie Nutrition, à l'endroit le plus simple, puis prévenir Cuisine (qui le retirera de l'onglet Plan).
  2. Supprimer l'ancienne `viewKitchen` de `nutrition.js` (remplacée par `cuisine2.js`) ; garder `mealPlanHTML`, `ideasHTML`, `needsHTML`.
- Retour du Test : l'écran Aujourd'hui reste à 22 contrôles (> 2-3 actions).

## 11. Dépendances
- Cuisine : `needsHTML`, `viewKitchen`, `mealPlanHTML`, `ideasHTML` vivent dans `nutrition.js` ; `copyYesterday` retire maintenant du frigo (Cuisine).
- Muscu/Programmes : `dayType` (séance commencée = jour muscu ; activité `acts` = jour cardio).
- Photos des plats (`dishImg` de `dishimg.js`) utilisées dans `nutEntryRow`.
- Design : apparence de l'écran Aujourd'hui, barre de navigation.

## 12. Astuces techniques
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

## 14. De A à Z : où on en est, et la suite (17/12/2026)
Relecture complète du code Nutrition, web et iPhone, sans rien changer. Ce qui manque, dans l'ordre conseillé.

**État**
| Fonction | Web | iPhone |
|---|---|---|
| Journal du jour, anneaux | fait | écran natif ; manquent : changer le type de jour, la semaine, l'objectif du prochain repas |
| Chercher un aliment, récents, portions | fait | natif |
| Scanner | fait, avec photo de l'étiquette si le produit est inconnu | natif ; produit inconnu = seulement « Réessayer » ; à essayer sur un vrai iPhone (A1) |
| Copier hier, favoris, ajout rapide, portion calculée | fait | page web affichée dans l'app |
| Objectifs, ajustement du lundi, poids, bilan de la semaine | fait | page web |
| IA photo et texte | fait, clé personnelle à coller | page web |
| Vitamines et minéraux | en partie : remplis seulement par l'IA, repères d'homme adulte | page web |
| Base d'aliments | 86 aliments de base, plus une base libre en ligne sans tri | la même |
| Choix homme / femme, goûts, allergies, régime | absent | absent |
| Eau, jeûne, widgets, rappels | absent | absent |
| Santé, pas | pas tapés à la main | absent de la nouvelle app |

**Défauts à corriger sans décision**
- Scanner iPhone : produit inconnu sans issue ; reprendre la solution du web (photo de l'étiquette, saisie à la main).
- Fibres : objectif de 30 g dans `targets()` et le Journal, 25 g dans « Mes besoins ».

**Décidé, pas encore codé** : Santé / Health Connect (04/12), onglet Nutrition dans Progrès (01/12), notifications Nutrition (09/12), goûts et exclusions réglables par chacun, repères de vitamines personnalisés. Questions déjà ouvertes : Q4, Q5, Q37.

**Ordre conseillé** : 1. défauts ; 2. profil pour tous (homme / femme, « je ne mange pas », allergies) ; 3. base d'aliments (une fiche par aliment, cru ou cuit, source visible, pays réglable) ; 4. le quotidien en natif sur iPhone (favoris, copier hier, ajout rapide, poids), puis Santé ; 5. IA sans clé à coller, avec accord avant l'envoi (Q39, point S2) ; 6. options : eau, widget.

**À décider avec Vuthy** (conseil entre parenthèses) : pays de la base en premier (France + États-Unis) ; ce que demande le profil (l'essentiel seulement) ; quoi porter d'abord sur iPhone (le quotidien) ; quand retirer la clé d'IA (dès qu'une autre personne teste) ; eau et jeûne (eau facultative, pas de jeûne) ; poids visé et rythme doux (oui, facultatif).

## 15. Base d'aliments : sources et licences (lot L1, 18/12/2026)

Décision Nutrition/Cuisine n° 1 du 18/12 : une base France + États-Unis tirée des tables officielles gratuites. Le lot L1 fabrique les fichiers ; **rien n'est branché dans l'app** (lot L2). Branche `claude/nutrition-l1`.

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
- Lot L2 : brancher `fr.json` / `us.json` dans la recherche (pays réglable), garder les 3 aliments sans fiche, ne jamais recalculer un journal déjà noté.
- Relire avec Vuthy les choix ci-dessus et un échantillon de noms (deuxième avis possible par la Coordination).

