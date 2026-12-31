# Domaine Accueil

Fiche tenue par la session Accueil (créée le 04/12/2026). À mettre à jour à chaque livraison (Fonctions, Décisions, Contrat, Limites, Prochaines étapes).

## 1. Rôle et périmètre
- L'écran **Accueil « Aujourd'hui »** (onglet Accueil) : ce qu'on voit en ouvrant l'app.
- Fichiers : `dev/src/accueil.js` (données `home*` et écran `homeHTML`, actions `homeDay`, `homeSkip`, `homeUndo`, `homeRecs`, `homeCheer` ; « Stats du jour » : `homeStatsHTML`, `statsScreenHTML`, `hst*`, actions `statsOpen`, `statsBack`, `statsPer`, `statsAddSteps`, état `S.homeSub`, `S.statsPer` ; « Mon app sert à » : `APP_MODES`, `appMode`, `appModeCardHTML`, `homeNoted`, `homeNutWeek`, `homeSets`, actions `setAppMode`, `homeSeries`), `dev/src/activite.js` (05/12 : la seule source d'activité et le calcul des calories brûlées, `actSource`, `actBurn`, `actAvg`, `santeCardHTML`), la partie Accueil de `dev/src/theme.css` (section « Bloc 2 · livraison A » : jetons `--home-*`, classes `.hweek`, `.hday`, `.hleg`, `.hsea`, `.hmiss`, `.hwk`, `.hrecs`, `.hrw`, `.hrec-ph` (photo), `.hrec-bd` (médaille), `.hcom`, `.hfr`, `.hexp`, `.hst-*` (Stats du jour), `.act-*` (carte Santé du Profil), `--home-nut*`, `.hday.nut`, `.hst-2` (« Mon app sert à »)), tests `dev/testaccueilc.py` (C revue), `dev/testaccueil.py` (bloc 2), `dev/teststats.py` (Stats du jour) et `dev/testmode.py` (« Mon app sert à »).
- Pas à l'Accueil : la barre du bas `navTabsHTML` et le personnage animé (Design) ; `progs.js` (Muscu) ; `nutri2.js` (Nutrition) ; `ui.js`.

## 2 bis. Nouvel accueil, lot 1 (30/12/2026, cahier et maquettes validés avec Vuthy le 29/12)
Remplace l'écran décrit au § 2 (gardé plus bas pour l'historique). De haut en bas :
1. **En-tête** : « Aujourd'hui », la date. L'icône Profil est retirée (le Profil est un onglet) ; l'icône du coach reste tant que Kettle n'est pas sur l'Accueil (lot 2), car c'est le seul accès au coach. La cloche viendra au lot 3.
2. **Semaine fine** (`.hw2`) : 7 jours, la lettre toujours là, aujourd'hui entouré ; plus de légende ni de « AUJ. ». Toucher un jour : comme avant.
3. **Bienvenue** (tout premier jour seulement, pas en mode Muscu) : « On commence par ton premier repas ? », « Ajouter » et « Plus tard » (cache la carte jusqu'au lendemain).
4. **Carte nutrition** (`homeNutHTML`, carte foncée) : kcal restantes en grand ; anneau en parts de couleur (protéines, glucides, lipides mangés, sur l'objectif) ; trois barres fines P, G, L sans chiffres : les toucher montre le détail en grammes ; toucher la carte ouvre le Journal. Trois icônes sans texte : ajouter, scanner, photo du plat (la voix n'existe pas : pas d'icône) ; aucune étiquette PRO. Diète ou semaine de repas suivie : le plat prévu, sa photo seulement si on l'a déjà, et « ＋ Noter ».
5. **Carte séance** (`homeSeaHTML`, même nom : `finseance.js` y ajoute la carte « c'est fait ! ») : **prévue** (nom, exercices, durée ; la flèche montre la liste avec « 4 × 10 » de la dernière fois ; « Commencer ») ; **en cours** (« Reprendre ») ; **faite** (« Bras ✓ », durée, records ; « Corriger » et « Partager » ; cachée tant que la carte « c'est fait ! » est là) ; **pas faite** (« La faire maintenant », « Passer » puis Annuler, comme avant) ; **repos** (« lundi : Bras, 55 min », la flèche montre ses exercices ; « Bouger » ouvre les programmes hors muscu) ; **aucun programme** (« Découvre un programme » → Explorer).
6. **Raccourcis** (`homeShortcutsHTML`) : Rang (blason en ombre, sans nom ni étoile ; ouvre la page des rangs ; caché si les rangs sont cachés), Amis (seulement si la partie Amis est ouverte), Courses (pas en mode Muscu). Les présents prennent la largeur.
7. **Stats du jour** : inchangées, plus un crayon à côté de « Voir plus » (les deux ouvrent l'écran Stats du jour). Les fiches de chaque stat : lot 3.
8. **À finir vite + l'ami** (`homeFinFrHTML`) : une seule carte, l'aliment à finir (seulement pour qui l'a mis sur l'Accueil, règle du 25/12) puis la dernière chose partagée par un ami avec 👏 ; rien → pas de carte.
9. **Pour toi** (`homeForYouHTML`) : jusqu'à 6 cartes qui défilent, prises dans Explorer (recettes permises par le profil, programmes, diètes), selon le mode.
10. **Ta semaine** et **Records de la semaine** : inchangés.

Retiré (§ 1 du cahier) : « Explorer l'app », la Communauté (devenue la ligne de l'ami), la légende de la semaine, l'icône Profil, « Prochain repas » pour tous (remplacé par le plat prévu, seulement avec une diète).

**Modes (§ 9, remplace la règle du 05/12 qui gardait les 5 onglets)** : en mode Nutrition, ni carte ni onglet Séance ; en mode Muscu, ni carte ni onglet Nutrition, ni Courses. Explorer et Profil restent pour tous. `navTabsHTML` filtre l'onglet ; l'app iPhone affiche la même barre.

Nouvelles actions : `homeOpenW`, `homeSeaFold` (`S.homeSeaOpen`), `homeMacs` (`S.homeMacs`), `homePhoto`, `homeHello` (`localStorage muscu_hello`). Styles : bloc « Nouvel accueil, lot 1 » de `theme.css` (jetons `--home-today-ring`, `--home-cta`, `--home-cta-soft`, clair et sombre). Test : `dev/testaccueil2.py`.

## 2 ter. Nouvel accueil, lot 2 (31/12/2026, cahier § 4 et § 5, maquettes T8-22 à T8-26, T10-11, T10-12, T10-18, T10-19, 02, 13)

- **Une seule séance partout.** Pendant une séance, la carte de séance devient la série à faire : nom de l'exercice (le toucher ouvre l'onglet Séance), « Bras, série 2 sur 4 », la charge en grand (« 35 kg × 10 ») et ✓. La case lit la ligne en cours de l'onglet Séance (`svCur`) et ✓ appelle le même `svLog` (records, repos, son, synchro, hors ligne : rien de recopié). Toucher la charge : − et + pour la charge et les reps, puis « Valider » (`SVR.typePending`, `svPend`).
- **Repos** : « Repos 1:24 · ensuite : 35 kg × 10 », « Passer », segments de progression ; la barre de repos de base du bas reste (−15 s, +15 s).
- **Exercice fini** : « Curl barre ✓ · ensuite : Dips, 4 × 8 », « Continuer ». **Tout fait** : « Toutes les séries sont faites », « Terminer ». **Séance libre** : la même case ; encore vide, « Reprendre ». Chrono, distance : la carte d'avant (« Reprendre »).
- **Trois points** sur la séance prévue : « Changer de séance » seulement (« Déjà faite ? » et « Reporter à demain » n'existent pas encore côté Muscu).
- **Kettle** : une fois à l'écran, juste au-dessus de la carte dont il parle, avec une bulle (un bouton au plus). Liste dans l'ordre, phrases des maquettes seulement : « 10 reps, propre ! » (après ✓), « Je te suis. Série 2 ! », « 52 minutes et 2 records. Bien joué ! » (séance faite, image `content`), « Jour de Bras. 35 kg × 11, tu l'as ? », « Il te manque 99 g de protéines. » + « Idée de repas » (à partir de 12 h, s'il manque 25 g ou plus et qu'on a mangé). Choisi à l'ouverture, au retour sur l'Accueil, après une action ou un changement de mode, jamais sous les yeux. Le toucher ouvre le coach ; tant qu'il est là, l'icône du coach du haut disparaît (aussi sur « Bienvenue »). Images : `KETTLE.seance` pendant, `KETTLE.content` après (provisoires, aucune nouvelle pose).
- Code : `homeLive`, `homeLiveHTML`, `homeKCands`, `homeKettle`, `homeKettleHTML` ; actions `homeTick`, `homeEd`, `homeStep`, `homeEdOk`, `homeCont`, `homeRestSkip`, `homeSeaMenu`, `homeSeaChg` ; `ACT.tab` vers l'Accueil marque `S.homeKDirty`. Styles : bloc « lot 2 » de `theme.css`. Test : `dev/testaccueil3.py` (attente de page `WAIT`).
- Pas fait (à valider) : « On te trouve un programme ? » (doublon de « Découvre un programme »), la cloche (lot 3).

## 2. L'écran d'avant le 30/12 (maquette « ★ C revue · accueil complet », validée par Vuthy le 04/12)
De haut en bas :
1. **En-tête** : « Aujourd'hui », la date courte (« ven. 4 déc. »), icônes Coach et Profil (seul accès à ces écrans).
2. **Semaine** (lundi → dimanche) : pastille rose = séance faite, bleu ardoise = sport ou cardio noté, gris barré = séance ratée, rien = repos ou jour à venir ; aujourd'hui = colonne foncée « AUJ. ». Légende dessous. Toucher un jour : 1 séance → sa fiche ; plusieurs → Progrès › Séances (calendrier sur ce jour) ; sinon → le Journal de Nutrition à ce jour-là.
3. **Calories** : la carte foncée d'avant, inchangée (restant, macros, anneau, scanner, « Prochain repas » + « ＋ Noter »).
4. **Stats du jour** (05/12, maquette S2, choix A de Vuthy) : une carte blanche à 3 cases avec une barre chacune — 👣 pas « / 10 000 » (« — » si rien n'est noté), 🔥 kcal brûlées (barre = dépense de la semaine), 🏋️ minutes de séance (faite, en cours, sport noté, « Repos · aujourd'hui », ou « 0 · min · séance / ~55 ») ; dessous « Depuis Santé · il y a 5 min », « Pas saisis à la main » ou un seul lien « ＋ Ajouter mes pas » (Suivi du jour d'aujourd'hui). « Voir plus › » (ou toucher la carte) → écran **Stats du jour** : Jour / Semaine / Mois, pas en barres sur une carte foncée Nutrition, calories brûlées détaillées (corps au repos · pas · séance · sport · total, ou corps au repos · montre · total), « Ta dépense de la semaine ≈ X kcal / jour » (ajustement du lundi ; jamais ajoutée à ce qu'on peut manger), la source en bas. Calcul : `docs/domaines/nutrition.md` § 13. Glisser vers la droite sur cet écran = « ‹ » ; quitter l'Accueil en glissant le referme. Une séance en cours commencée la veille compte (barre = minutes / durée habituelle de cette séance). Moyennes de pas sur les jours finis notés (sinon « aujourd'hui N pas »).
5. **« N aliments à finir vite »** (seulement s'il y en a), sous Stats du jour.
6. **Séance du jour** (carte pastel Muscu) : petit titre, le nom en gros, « 6 exercices · ~55 min », Commencer / Reprendre. **Séance ratée** : une ligne « Séance de mercredi pas faite » avec « La faire maintenant » et « Passer » (à la place de Commencer) ; « Passer » montre « Haut passée · Annuler » pendant 5 s.
7. **Ta semaine** : 3 cases toujours là — Séances « 2 / 3 » (faites / prévues), Records « 1 battu », Poids moy. « 80,2 » et l'écart avec la semaine d'avant (« −0,4 kg », en gris).
8. **Records de la semaine** : 3 lignes au plus, chacune avec la **photo de l'exercice et un petit 🏆 dans son coin** (« médaille », choix de Vuthy du 05/12 ; sans photo : la 1re lettre du nom dans un carré rose), la vraie série en grand (« 105 kg × 5 »), dessous « charge max · lun. 30 · avant : 100 kg » ; « Tout voir › » → écran Records ; sans record : « Pas encore de record cette semaine : ta prochaine séance peut en apporter un. »
9. **Communauté** : sans amis, « Ajoute des amis pour voir leurs séances » + « Ajouter » ; avec amis (quand Amis sera actif), 3 partages au plus, 👏 seulement si Amis fournit `frCheer`.
10. **Explorer l'app** : Classements, Quêtes, Rangs, Nouveaux programmes, chacun « bientôt » (rien de cliquable).

**« Mon app sert à : Nutrition · Les deux · Muscu »** (05/12, décidé par Vuthy) : réglage du Profil (carte juste après l'en-tête, 3 pastilles comme « Objectif », enregistré au toucher, « Ça change seulement ce que tu vois sur l'Accueil. Tes données sont gardées. »). Il ne change **que l'Accueil** : la barre du bas garde ses 5 onglets (on peut ouvrir Séance en mode Nutrition), aucune donnée n'est cachée ni supprimée ailleurs. Par défaut (compte existant, rien choisi, valeur inconnue) : Les deux = l'Accueil ci-dessus, à l'identique.

| Carte | Les deux | Nutrition | Muscu |
|---|---|---|---|
| En-tête, Communauté, Explorer l'app | oui | oui | oui |
| Semaine | séances, sport, ratés | jour marqué = repas notés (bleu Nutrition, jusqu'à aujourd'hui) ; toucher un jour = son Journal | comme Les deux |
| Calories, « à finir vite » | oui | oui | cachées |
| Stats du jour | 3 cases | 2 cases (pas, kcal brûlées) | 3 cases |
| Séance du jour (+ « pas faite »), Records de la semaine | oui | cachés | oui |
| Ta semaine | Séances · Records · Poids moy. | Jours notés « 4 / 7 » · Kcal moy. (par jour) · Poids moy. | Séances · Records · Séries (de la semaine) |

Jours notés = jours de lundi à aujourd'hui avec au moins un repas (comme « jours notés » du Profil et la série 🔥 du Journal). Kcal moy. = moyenne des jours d'au moins 800 kcal, pas marqués « mal notés » (règle du Bilan de Nutrition, `weekIntake`), de lundi à aujourd'hui (les repas prévus des jours à venir ne comptent pas) ; « — » sans jour complet. Séries = `pgWeekSummary(k).sets` (Muscu, le même chiffre que Progrès › Cette semaine), « — » si la fonction manque. Toucher Jours notés / Kcal moy. → Journal d'aujourd'hui ; Séries → Progrès › Cette semaine.

Idées : la semaine en pastilles (Hevy, Liftin'), les records de la semaine (Liftoff), le fil des amis (Strava), les stats du jour et la dépense qui ne gonfle pas la cible (MacroFactor, anneaux d'Apple Forme). En mieux : un jour raté se rattrape en 1 tap, sans série cassée ni reproche.

## 3. Règles de calcul (`accueil.js`)
- **Jour fait** : une séance terminée ce jour-là (une séance en cours ne compte pas). **Sport** : `actType(day(k))` (sport ou cardio). **Raté** : jour passé, prévu « muscu » (`day(k).dayType`, sinon `plannedType(k)`), rien fait, **et pas rattrapé** : une séance faite n'importe quel jour passé de la semaine compte pour un jour prévu (choix de Vuthy du 05/12 : « mardi au lieu de mercredi » n'est pas un raté) ; s'il manque D séances dans la semaine (jours prévus passés − jours passés avec une séance), seuls les D jours prévus vides les plus récents sont gris (`homeMissSet`) ; jamais avant la 1re séance terminée (`homeFloor`), ni avant l'activation d'un programme à jours fixes ; un type choisi à la main autre que « muscu » n'est jamais raté.
- **Séances prévues** (`homePlanCount`) : jours du programme actif par semaine (hors jours fixes), sinon les jours prévus « muscu » de la semaine (jours ratés compris) ; jamais moins que les faites.
- **Ligne « pas faite »** (`homeMissed`) : seulement si Muscu fournit `progSkipNext`, `progUnskip`, `progSkipInfo` ; rien aujourd'hui ni en cours ; pas en jours fixes ; le jour raté le plus récent parmi les 6 jours d'avant, après la dernière séance terminée, sans « Passer » fait après ce jour-là (un « Passer » appuyé le jour même vise un jour plus ancien) ; il faut une prochaine séance à lancer.
- **Poids moy.** (`homeWeight`) : moyenne des pesées de lundi à aujourd'hui (1 décimale), écart avec la moyenne de toute la semaine d'avant.
- **Records** (`homeWeekRecords`) : les lignes de l'écran Records depuis lundi (`recordLog(pgDone()).ev`, ordre `pgEvSort`) ; « avant » = le meilleur du même type avant cette séance (`recordPrior`).

## 4. Contrat avec les autres domaines (ETAT › Dépendances, décision de la Coordination du 04/12)
- Muscu (`progs.js`) fournit `progSkipNext()`, `progUnskip()`, `progSkipInfo()` ; l'Accueil les appelle seulement si elles existent (sinon pas de ligne « pas faite », « Commencer » reste).
- Nutrition : `dayTypeInfo` d'un jour passé prévu muscu et pas fait → repos (src « raté ») ; l'Accueil lit `plannedType` et `day(k).dayType`, jamais `dayTypeInfo`, pour la semaine et les séances prévues.
- Amis : `frCheer(uid, id)` pour 👏 (absent aujourd'hui).
- Stats du jour (05/12) : `activite.js` (nouveau, dans la liste de `dev/build.py` après `energy.js`) lit `day(k).steps`, `day(k).health` (pont Apple Santé), `acts`, `workoutKcal` (Muscu), `bmr` / `latestWeight` / `targets` (Nutrition) sans rien changer ; **`ui.js` : une ligne** dans `viewProfile` (carte « Santé · bientôt » après « Mes infos », `santeCardHTML` si elle existe). Plus tard, l'app Expo écrira `steps` et `health: { active, at }` (Apple Santé / Health Connect).
- Ordre de fusion décidé : Muscu, Nutrition, puis Accueil.
- **« Mon app sert à » (05/12)** : `appMode()` (dans `accueil.js`) renvoie `"both"`, `"nutri"` ou `"muscu"` d'après `profile().appMode` (absent ou inconnu = `"both"`) ; les autres domaines peuvent la lire en vérifiant d'abord `typeof appMode === "function"` ; le futur questionnaire du début écrira `profile().appMode`. `appModeCardHTML()` : la carte du Profil, appelée par **une ligne de `ui.js`** dans `viewProfile` (juste après la carte d'en-tête, avant « Séance », si elle existe). L'Accueil lit `pgWeekSummary(k).sets` (Muscu, `progres.js`) et `dayTotals` / `day(k).incomplete` (même règle que `weekIntake` de Nutrition) sans rien changer chez eux.

## 5. Ce qui a été remplacé le 04/12
- Les 3 tuiles Poids (tendance, « −0,3 kg / 30 j »), Semaine (« 1/3 »), Records (« 6 🏆 ») → « Ta semaine » (la tendance du poids reste dans Progrès › Corps).
- La rangée « Tes amis » (jamais visible) → « Communauté ».
- « À finir vite » remonte juste sous les calories. Rien d'autre n'est retiré.
- 05/12 : « Stats du jour » s'ajoute entre les calories et « à finir vite » (rien n'est retiré).

## 6. Choix à valider par Vuthy
**Tranché le 05/12** : une séance faite un autre jour rattrape un jour prévu (« mardi au lieu de mercredi » : mercredi n'est pas raté) ; Stats du jour : la carte garde ses 3 cases sans pas notés (« — », choix A) ; la digestion est comprise dans « Ton corps au repos » (10 % de ce qu'on doit manger ce jour-là), avec en petit dessous « digestion comprise : N kcal » (choix 2, la phrase « Sans la digestion » est retirée).

« Mon app sert à » : **tranché le 05/12 (soir)** : en mode Muscu, l'Accueil reste sans carte foncée (la carte des calories est cachée ; la « Séance du jour » ne devient pas une carte foncée : choix A de Vuthy, « comme demandé », contre la proposition B). Choix prudents encore à valider : « Jours notés » = au moins un repas ; « Kcal moy. » sur les jours d'au moins 800 kcal jusqu'à aujourd'hui ; Séries dessous « cette semaine » ; l'écran « Voir plus » de Stats du jour reste le même dans les 3 modes (il garde la ligne Séance en mode Nutrition) ; la colonne « AUJ. » de la semaine garde sa couleur en mode Nutrition.

Stats du jour, à valider : séance comptée avec le calcul de fin de séance (`workoutKcal`) plutôt que « MET 5 × poids × heures » ; le sport noté s'ajoute sans montre ; Semaine = 6 semaines et Mois = 6 mois en barres, calories en moyenne des 7 / 30 derniers jours finis ; carte placée avant « à finir vite ».

Encore à valider : exercice sans photo dans « Records de la semaine » = la 1re lettre de son nom dans un carré rose, avec la médaille (choix prudent du 05/12) ; pastille grise du jour raté pâle (≈ 1,3:1 sur la carte, teinte de la maquette ; la spec demandait ≥ 3:1 pour les pastilles : l'état est porté par le chiffre barré et le nom lu par VoiceOver) ; Coach et Profil gardés en icônes ; cardio = pastille bleu ardoise comme le sport ; jour prévu = semaine type du profil, sinon devinée ; ligne « pas faite » = le jour raté le plus récent des 6 derniers jours, pas en jours fixes ; « Annuler » 5 s ; une ligne par record ; écart de poids en gris ; pas de série de régularité ; aucun raté avant la 1re séance ; « Ta semaine » toujours affichée (même à 0).

## 7. Limites connues
- **« Mon app sert à »** : seul l'Accueil suit le réglage (voulu) ; le Coach, les notifications et le futur questionnaire du début ne le lisent pas encore. Le réglage voyage avec le profil (synchro), donc il est le même sur l'iPhone et le Mac.
- Pastille grise du jour raté peu contrastée avec la carte (teinte de la maquette) : l'état est donné par le chiffre barré et le nom lu par VoiceOver.
- **iPhone** : l'onglet Nutrition y est natif et s'ouvre toujours sur aujourd'hui (`useState(null)` → `todayKey`) ; toucher un jour passé de la semaine ouvre donc le Journal d'aujourd'hui, pas celui du jour touché. À faire côté Nutrition (app iPhone) : lire `S.day` à l'ouverture de l'onglet (par ex. le pont `day` prend `S.day` quand aucun jour n'est donné). Sur le web, le Journal s'ouvre bien sur le jour touché.
- Communauté avec amis : montre les partages (« Léo a partagé une séance : Push A ») en attendant un vrai fil d'activité côté Amis.
- **Stats du jour** : Santé n'arrive aujourd'hui que par l'ancien pont de l'app iPhone Xcode (`onNativeHealth`) ; l'app Expo ne lit pas encore Santé / Health Connect (feuille de route, étape 9), donc pour presque tout le monde les pas sont notés à la main. Les jours passés sont calculés avec le poids et le profil d'aujourd'hui (petite approximation). Une séance de la veille au soir finie après minuit compte le jour où elle a commencé.
