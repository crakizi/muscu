# Architecture technique

## Vue d'ensemble
- **PWA** (web app installable, hors ligne) publiée sur GitHub Pages : https://crakizi.github.io/muscu (dépôt public `crakizi/muscu`, branche `main`).
- **Un seul fichier HTML compilé** : les sources `dev/src/*.js` + `dev/src/style.css` sont concaténées par `dev/build.py`.
  - `python3 build.py --local` → `dev/index.local.html` (test local, bandeau « Mode aperçu »).
  - `python3 build.py --pwa` → `dev/dist/` à copier à la racine (`index.html`, `sw.js`, `version.json`) pour publier.
  - **Essai d'Amis (31/12, accord du propriétaire du projet)** : tant que l'essai dure, publier avec `AMIS_ESSAI=1 python3 build.py --pwa`. Une publication sans `AMIS_ESSAI=1` referme Amis pour tous les comptes de la liste. `build.py` dit le mode à la fin (« Amis : normal / essai / ouvert / test ») et l'écrit dans `version.json` (`amis`) : ne jamais publier `test`. `AMIS_TEST=1` refuse `--pwa` (sauf `AMIS_TEST_PWA=1`, réservé aux tests) ; `AMIS_OPEN=1` (Amis pour tous) est refusé tant que l'adresse des signalements est fictive.
  - Avant de compiler sur un clone neuf : copier (ou lier) `vendor/`, `icons/`, `anatomy/` de la racine dans `dev/`, sinon l'app et les tests plantent.
- **Apps natives** (hors dépôt, sur le Mac de Vuthy : `~/Applications/MuscuApp`) : app Mac « Muscu » (SwiftUI + WKWebView) qui affiche la PWA, et app iOS (SwiftUI + WKWebView + HealthKit) écrite mais pas encore installée sur l'iPhone. Nécessaires plus tard pour Apple Watch, widgets, Live Activity.

## App iPhone (Expo, en cours de migration)
Dossier `mobile/` (branche `sec/mobile`) : voir `mobile/README.md`. Expo SDK 58, Expo Router ; d'abord l'app web dans une vue web, puis les écrans refaits en natif un par un. Données : même table Supabase `docs` et même format de documents que le web (`mobile/src/data/store.ts`).

## Données
- **Sur l'appareil** : `localStorage` via l'objet `Store` (`core.js`, `data.js`) ; IndexedDB pour les photos de physique (`photos.js`, jamais synchronisées) et les photos de plats (`dishimg.js`, base `muscu_dishimg`, non synchronisée). Service worker `sw.js` pour le hors ligne.
- **Synchronisation** : Supabase (projet `muscu`, offre gratuite, région Europe). Table `docs` protégée par RLS (chaque utilisateur ne lit que ses lignes). Synchro au démarrage, toutes les 60 s et au retour du réseau ; en conflit, la dernière écriture gagne. La configuration publique (URL + clé « anon », publique par conception) est dans `dev/pwa_config.json`.
- **Règle de sécurité de la page** (24/12, `dev/build.py`) : en ligne, seul notre script s'exécute (reconnu à son empreinte) et l'app ne parle qu'aux services listés dans `build.py`. Nouveau service internet = l'ajouter là. Pas de `onclick=` dans le HTML. En local : `python3 build.py --local --csp`. Test : `dev/testcsp.py`. Détail : `securite.md`.
- **Contexte de l'IA** (24/12, `dev/src/iactx.js`) : construit d'après le profil et le journal de la personne ; un texte tapé passe par `iaTxt()` ou `iaBloc()` avant de partir. Test : `dev/testcontexte.py`. Ce qui concerne le sport (niveau, séances, autres sports) se règle dans `dev/src/monsport.js` (test : `dev/testmonsport.py`).
- **Migrations** : toujours douces (ajouter des champs, ne jamais casser l'ancien format).

## Services externes
| Service | Usage | Clé |
|---|---|---|
| Google Gemini | IA : saisie texte/photo, coach, recettes, plan de repas, bilan | Saisie par l'utilisateur dans Profil → IA, synchronisée, **jamais dans le code** |
| Pollinations | Photos réalistes des plats | Saisie dans Profil → Photos des plats, jamais dans le code |
| Open Food Facts | Code-barres et recherche de produits | Aucune |
| free-exercise-db | Photos d'exercices (jsDelivr, épinglé `@f00c92c`) | Aucune |
| Supabase (`dev/schema.sql` = état voulu, `dev/migrations/` = corrections à appliquer avec l'accord de Vuthy) | Synchro, et bientôt comptes Amis | Clé anon publique dans `pwa_config.json` |

Ordre des modèles Gemini : 3.8-flash → 3.5-flash → 3.5-flash-lite → flash-latest → flash-lite-latest → 3.1-flash-lite (passe au suivant si erreur 503).

## Fichiers sources (`dev/src/`) et domaine propriétaire
| Fichier | Domaine | Rôle |
|---|---|---|
| `core.js` | Commun | Store, calculs (BMR, poids, totaux du jour, dépense adaptative), `targets()`, `tDay()` ; historique : `exerciseHistory`, `exHistInfo` (record, courbe du 1RM, ▲＝▼ par séance via `histVerdict`), `workoutRecords` (records battus par séance), `exHistHTML` / `rmCurveSVG` (onglet Historique de la fiche ; même calcul côté iPhone : `mobile/src/data/history.ts`) ; charge conseillée : `suggestion()` (double progression, renvoie aussi `kind` first / up / under / keep, `top`, `lo`, `hi`) et `sugPill()` (texte de la pastille + raison ; mêmes textes côté iPhone : `mobile/src/data/sug.ts`) |
| `data.js` | Commun | Base d'aliments et d'exercices, portions |
| `exsearch.js` | Muscu | Recherche d'exercices (30/11) : `exNorm`, `exSearch(items, {q, eq, mus, tab}, stats)`, `EX_GROUPS` (7 noms), `EX_PARTS` (parties précises). Même logique que `mobile/src/data/exsearch.ts`, mêmes cas (`mobile/src/data/exsearch.cases.json`, `dev/testexsearch.py`) |
| `measure.js` | Muscu | Types de mesure en séance (livraison 3b, 30/11) : `wr` poids × reps, `r` reps seules, `lest` lesté, `assist` assisté, `time` durée, `dist` distance. `isWorkSet`, `setScore(s, mt, bw)` (lesté / assisté avec le poids du corps), `setCmp` (▲＝▼), `fmtSet` / `fmtShort` / `fmtSec`, `volM`, `sugM` + `sugPillM` (conseil hors poids × reps), `curveLabel`, `scoreUnit`, `recordNote`. Même logique que `mobile/src/data/measure.ts`, mêmes cas (`measure.cases.json`, `testmesure.py`). Le type d'un exercice : `mtOf(id)` (`program.js` ; `EX_MT` : tractions et dips lestés). Séries : durée `{w:0, r:0, sec}`, distance `{w:0, r:0, km, sec}`. |
| `seanceedit.js` | Muscu | « Modifier la séance » (livraison 4, 30/11) : `visibleIdx`, `orderAfterMove` (glisser, sémantique SwiftUI), `removeInfo`, `removeText` ; jumeau iPhone `mobile/src/data/seance-edit.ts` (mêmes cas `seance-edit.cases.json`). Moteur dans `program.js` : `setLiveOrder`, `removeExLive` (exercice retiré avec séries = `hidden`, retiré à « Terminer »), feuille `editSheet`. |
| `seanceend.js` | Muscu | Question de fin de séance (livraison 5, 30/11) : `sessionChanges(modèle, ex)` → changements (ajout, retrait, échange, ordre) + nouvelle liste ; `changeLines`. Moteur dans `program.js` : `liveChanges`, `finishLive(garder)`, fenêtre `finishSheet` ; copie iPhone `mobile/src/data/end-inject.ts`. |
| `seancetab.js`, `seancerows.js` (17/12) | Muscu | Onglet Séance du web pareil que l'iPhone (§ 33 de `docs/domaines/muscu.md`) : `seancetab.js` = écran avant la séance, en-tête compact, tableau SÉRIE · PRÉCÉDENT · KG · RÉPS · ✓, pavé, menu ⋯, repos et chrono dans la barre du bas ; `seancerows.js` = règles pures du tableau et du pavé, copie de `mobile/src/data/seance-rows.ts`, `pad.ts`, `seance-extra.ts` (test de parité `testseanceweb.py`). L'ancien écran (`liveView`, `exCard`) reste dans le code pour la Salle 3D. |
| `exlib.js` (généré) | Muscu | Catalogue free-exercise-db (768 exercices, 30/11) : `EX_LIB` (ligne `[id, nom FR, nom EN, prim, sec, matériel, genre, mesure, synonymes, consignes]`), `EX_EN` (noms anglais des doublons), `exLibLoad()` ajoute les entrées `f_<id>` dans `EX` (`lib:true`, jamais d'écrasement). **Ne pas modifier à la main** : `cd dev && python3 -I tools/exlib.py` (noms FR `tools/exlib_fr.json`, muscles `tools/exlib_muscles.json`, consignes `tools/exlib_cues.json`, test `tools/test_exlib.py`). Vignettes : `tools/exthumbs.py` → `mobile/assets/exthumbs/` + `mobile/src/data/exthumbs.ts` |
| `ui.js` | Commun / Design | Rendu, navigation, thème, écrans principaux (Aujourd'hui, Séance, Progrès, Profil) ; Progrès à 3 onglets (`S.progTab` corps / exos / seances ; Séances = `sessionsListHTML` par mois sans limite, `sessionsCalHTML` calendrier du mois) |
| `actions.js` | Commun | Actions des boutons (`data-act`), IA, minuteurs |
| `extras.js` | Muscu | Minuteur de repos (`restDefault` : durée de base par exercice dans `program.rest`, sinon gros 150 s / petits 105 s via `COMPOUND` + `restClass` ; `setRest` ; ±15 s = repos en cours seulement ; `restArchiveOld` copie l'ancien `localStorage.muscu_rest` dans un document `rest-old-…`, une fois par appareil, après `Store.init`), calculateur de disques (`barOf` : barre / ez / smith d'après l'exercice et sa photo ; `barKg` / `setBarKg` : poids des barres dans `profile.bars`, Smith sans défaut ; `plateHTML` : barre dessinée), divers |
| `energy.js` | Muscu | Calories par série (Scott 2014) |
| `activite.js` (05/12) | Accueil (calcul pour tous) | La seule source d'activité (`actSource` : Santé, pas à la main, rien) et les calories brûlées (`actBurn`, `actAvg`, jamais ajoutées à la cible) ; carte « Santé · bientôt » du Profil (`santeCardHTML`). Explication : `docs/domaines/nutrition.md` § 13 |
| `nutrition.js` | Nutrition | Ajustement hebdo, plan de repas, idées, besoins (ancienne `viewKitchen` remplacée par `cuisine2.js`) |
| `nutri2.js` | Nutrition | Type de jour, objectifs selon le jour, anneaux, objectif par repas, portion auto, ajout rapide, poids tendance |
| `fridge.js` | Cuisine | Frigo (articles, péremption, consommation) |
| `recipes.js` | Cuisine | Recettes perso |
| `cuisine2.js` | Cuisine | Navigation Cuisine, avec ce que j'ai, courses, budget, batch |
| `dishimg.js` | Cuisine / IA | Photos de plats |
| `program.js` | Muscu | Exercices de la salle, remplacements, refus 🚫, générateur |
| `fatigue.js` | Muscu | Charge, récupération, décharge |
| `body3d.js`, `anim.js`, `scene3d.js` | Muscu | Corps 3D, mannequin animé, salle 3D (Three.js 0.147) |
| `bilan.js`, `photos.js` | Progrès | Bilan hebdo, photos de physique |
| `scanner.js` | Nutrition | Scanner (code-barres, étiquette, photo) |
| `coachdata.js` | IA | Données du coach |
| `comptes.js` | Amis | Données rangées par compte sur l'appareil (« espaces ») : lequel ouvrir, notes sans compte, reprise de l'ancienne version. Test `testcomptes.py` (faux serveur local) |
| `moncompte.js` | Amis | « Mot de passe oublié », « Supprimer mon compte » et l'accord d'analyse à l'inscription (`ACCORD`, document `accord`) ; côté serveur `dev/supprimer-compte.sql` (à installer par Vuthy). Test `testmoncompte.py` |
| `platform_pwa.js` / `platform_claude.js` | Commun | Accès IA et plateforme selon la cible |
| `spotify.js` | Divers | Barre musique Spotify (PWA) |
| `style.css` | Design | Section « Design system » en tête (Design), puis sections par domaine à la fin |
| `phone.js` | Design | Format téléphone sur grand écran (iPhone simulé, cadre `?inphone=1`) ; accroche dans `actions.js` (démarrage) et `platform_pwa.js` (mises à jour) |
| `accueil.js` (bloc 2, 01/12) | Design / Coordination | Barre Accueil · Nutrition · Séance · Communauté · Explorer (depuis le 31/12) (`navTabsHTML`, `tabResolve` appelé par `ACT.tab`), sélecteur « Journal \| Cuisine » (`nutSegHTML`, dernier côté dans `localStorage muscu_nside`), Accueil « Aujourd'hui » (`homeData`, `homeHTML`), Explorer (`viewExplore`), page Amis (`viewAmis`, `amisFeed` : adaptateur pour `friends.js`) ; chargé après `theme.js` |
| `progrules.js`, `progs.js` (bloc 2, livraison B) | Muscu / Programmes | Règles pures des programmes (prochaine séance, semaine, décharge, reps progressives, jours fixes) ; catalogue `PROG_CAT`, Mes programmes, fiche, Modifier (`viewProgs`, onglet `progs`), onglet Séance (`progSeanceHTML`), résumé pour l'iPhone (`progInfo`), branchements `repRange` / `restDefault` / `isDeload` / `plannedType` / `finishLive` / générateur |
| `seancerules.js`, `seancec.js` (bloc 2, livraison C) | Muscu | Règles pures (durée avec pauses, proposition de pause, fermeture auto, supersets, séries pas cochées) ; pause, « Corriger la durée », supersets, séries pas cochées dans la fenêtre de fin, menu ⋯, fermeture automatique (enveloppes de `liveChanges`, `finishLive`, `ACT.startW`, `ACT.logSet`, `exCard`, `liveView`, `scheduleTimer`, `finishSheet`). « Les garder pour la prochaine fois » = champ `carryOut` de la séance terminée, repris une fois par la séance suivante du même programme (`carryFor` : alias de « ma version », séances renommées `progs[id].renamed`) ; **rien n'est écrit dans le document `program`** pendant une séance (pas de conflit entre appareils). Séries prévues partout : `planSets` (progs.js). Pont iPhone : `vm.caps` dit ce que sait faire l'app web en ligne |
| `reglmuscu.js` (bloc 2, livraison D) | Muscu | Profil › Réglages muscu (onglet `rmuscu`) ; `platesList`, `incOf`, `statSets` |
| `theme.css`, `theme.js` (branche `sec/design-systeme`) | Design | Design system 2 par univers ; actif par défaut, en ligne depuis le 27/11 ; voir `docs/design-system.md` |
| `friends.js` (branche `sec/amis`) | Amis | Amis et partage |
| `programs2.js` (à créer) | Programmes | Programmes cardio, brûle-graisse, camp, abdos |

## Contrats entre domaines (ne pas renommer)
- **Nutrition expose** : `dayType(dateISO)` → `'muscu' | 'cardio' | 'sport' | 'repos'` ; `dayTargets(dateISO)` → `{kcal,p,g,l,c,f,type,cycle}` ; `tDay(dateISO)` = `targets()` complété par `dayTargets` (utilisé par l'IA).
- **Cuisine expose** : `pantryList()`, `pantryHas(nom)`, `pantryUse(nom, g)`.
- **Muscu → Nutrition** : une séance faite (ou commencée) ce jour-là donne le type « muscu ». **Programmes → Nutrition** : une séance de programme faite donne « cardio ».
- **Journal** : ajout d'un aliment via `makeEntry` + `saveDay` (Cuisine l'utilise pour « Mangé »).
- **Amis** : copie d'une diète recalculée selon les objectifs de celui qui copie (`dayTargets`).
- **Activité (05/12)** : pas et activité d'un jour = `day(k).steps` + `day(k).health = { active, at }` (Santé) ; tout calcul passe par `activite.js` (`actSource`, `actBurn`, `actAvg`). La future lecture Apple Santé / Health Connect (Expo) écrit ces deux champs, rien d'autre.
- **Exercices (30/11)** : identifiants `f_<id>` réservés au catalogue, `c_…` aux exercices perso, `v_<origine>_<nom>` aux variantes. `hasAnim(id)` (🎬), `exThumb(img)` (vignette locale), `animFor(id)` renvoie `PATTERNS.still` sans mouvement connu (plus de mouvement deviné). L'app iPhone a les mêmes données (`exlib.json`) et le même chargeur (`exlib-inject.ts`).

## Tests (Playwright, Chrome)
- `dev/demo_seed.js` : données d'exemple réalistes (4 semaines de repas, pesées, séances, frigo, recettes, batch, prix), fonction `demoSeed()`. **Jamais incluses dans l'app** (un test le vérifie).
- `dev/testscenarios.py` : tests de bout en bout (76 vérifications) entre Nutrition, Cuisine, Muscu, IA sans clé et rechargement.
- Tests de domaine : `testnut2.py`, `testnut.py`, `testtoday.py`, `testrate.py` (séance ratée), `teststeps.py` (les pas proposent un niveau) (Nutrition), `testcuisine.py` (Cuisine), `testmuscu.py`, `testanim.py`, `testprog.py` (Muscu), `testamis.py` (branche Amis), `testdesign.py` (branche design), `testdesign2.py` (contrastes du design system 2), `testwebkit.swift` (format téléphone dans le vrai moteur de Safari, Mac seulement), `testsaisie.py` (saisie d'une série : repère, correction, note, réglage « même routine »), `testvariante.py` (variantes en séance), `testviewer.py` (visionneuse 3D de l'app iPhone : mannequin qui clignote). `build.py --viewer` construit la visionneuse (`dev/dist-viewer/`). Depuis le design system 2, l'app s'ouvre sur l'Accueil et Coach/Profil ne sont plus dans la barre : passer par `nav button[data-v=home]` puis `.dsh-ib[data-v=coach|profile]`.
- Tests obsolètes (cassés avant les lots, à mettre à jour ou supprimer avec l'accord de Vuthy) : `test.py`, `test2.py`, `testrec.py`, `testnav.py`, `testui.py`, `testdish2.py`.
- Serveur local : `python3 -m http.server <port>` dans `dev/` ; Chrome : `/usr/bin/google-chrome` avec `--no-sandbox` dans les environnements cloud ; captures 390×844.
