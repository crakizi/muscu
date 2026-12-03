# État du projet — source de vérité

_Mis à jour le 03/12/2026 (bloc 3, livraisons A et B, pas publiées). Chaque session met à jour sa ligne et la date à chaque livraison ; la Coordination met à jour le reste à chaque publication._

## En ligne (`main`, https://crakizi.github.io/muscu)
Dernière publication : **01/12/2026** (branche `sec/mobile` : bloc 2, navigation, Accueil, programmes, séance avancée, Réglages muscu ; `main` avant publication : `1a68ac9` ; publication `6904df5`, version `1796117820`). Avant : 30/11 soir (bloc « Exercices » livraisons 4 et 5, version `1796075888`) ; 30/11 matin (séance améliorée + livraisons 1 à 3b, version `1796063988`). Contenu : V1 à V1.8 + Nutrition lots 1-2, Cuisine lots 1-2, Muscu lot 1 + design system 2 (couleurs par univers, Accueil, barre 5 onglets) + format téléphone sur grand écran (27/11) + 30/11 : série en un geste, variantes et refus, disques, repos par exercice, charge conseillée et reps visées, fiche Exercice / Historique, Progrès à 3 onglets, catalogue de 768 exercices (vignettes hors ligne `exthumbs/`), « Ajouter un exercice », exercice perso, types de mesure et chrono. Détail : `docs/journal.md` et les fiches `docs/domaines/`. + 30/11 soir : « Modifier » la séance en cours (≡ − + OK) et question de fin « Terminer la séance ? » (Terminer et garder / juste aujourd'hui). + 01/12 (bloc 2) : barre Accueil · Nutrition · Séance · Progrès · Explorer, Cuisine dans Nutrition, Accueil « Aujourd'hui », Explorer, page Amis vide ; catalogue de 4 programmes, Mes programmes, Modifier le programme, réglages avancés ; pause, « Corriger la durée », supersets, séries pas cochées, menu ⋯, fermeture auto après 5 h ; Profil › Réglages muscu.
Sauvegarde de l'état au 26/11 : bundle git complet `muscu-sauvegarde-2026-11-26.bundle` + projet natif `MuscuApp-natif-2026-11-26.tgz` dans `~/Applications/Muscu-sauvegardes/` sur le Mac ; branches `sauv/*` dans le bundle.

## Tâches par domaine
| Domaine | Branche | Statut | Dernier commit | Ce qui attend |
|---|---|---|---|---|
| Nutrition | `sec/nutrition` | En ligne (lot 2) | `c2fda6e` | Prochain lot : ramener « Mes besoins » dans Nutrition ; supprimer l'ancienne `viewKitchen` de `nutrition.js` (accord de Vuthy « ooui » via Cuisine) ; Aujourd'hui encore à 22 contrôles |
| Cuisine | `sec/cuisine` | En ligne (lot 2) | — | Alléger le Frigo (65 boutons) : un tap sur un aliment ouvre ses actions, frigo 3D derrière une icône ; retirer « Mes besoins » de Plan quand Nutrition l'a repris ; corriger le bug « Copier hier » (voir Bugs) |
| Muscu | `sec/muscu` | En ligne (lot 1) | `1560b59` | Rien de demandé ; idées dans `docs/feuille-de-route.md` |
| Programmes | `sec/programme` | Proposition faite, **attend Vuthy** | — (aucun code) | Valider la liste (zone 2, HIIT, Camp, Abdos, + option Course 0→5 km) et dire s'il veut une maquette du minuteur |
| Amis | `sec/amis` | Codé, **non fusionné** | `fcc2301` | Vuthy doit exécuter la partie AMIS de `dev/schema.sql` dans Supabase et activer les inscriptions ; puis test réel et fusion |
| Design | `sec/design-systeme` | **En ligne** (27/11) ; **format téléphone en ligne** (27/11) | voir branche | Design system 2 actif par défaut : Black Cherry, couleurs affirmées (style C), neutre + accents, Accueil + barre 5 onglets. Tests 77/77, Cuisine 28/28, Muscu 14/14, Nutrition testnut2 OK, contrastes 0 sous le seuil. Captures `dev/shots/design2/planche-5-*` |
| Design (Liftin') | `sec/design-liftin` | Remplacée par `sec/design-systeme` (formes Liftin' reprises) | `11888e8` | Ne pas fusionner telle quelle ; accent bleu remplacé par les couleurs par univers |
| Design (ancien) | `sec/design` | **Non retenu** (vert) | — | Garder en archive, ne pas fusionner |
| Tests | `test/lot2` | Vérifications déjà intégrées dans `main` | — | Mettre à jour ou supprimer les vieux tests cassés (accord de Vuthy requis) |

## Migration vers l'app mobile Expo (décidée le 27/11)
| Étape | Statut |
|---|---|
| Plan court et ordre des écrans | **Validé par Vuthy** (« Oui, on commence », 27/11) |
| Étape 0 : fondations (projet Expo SDK 58 dans `mobile/`, design system, synchro Supabase identique au web) | **Faite** (branche `sec/mobile`, worktree `../muscu-mobile`) |
| Étape 1 : l'app actuelle dans l'app iPhone | **Faite**, testée dans le simulateur iPhone 17 avec Expo Go (onglets, fenêtres, 3D OK) |
| Étape 2 : Séance en natif | **Faite** (simulateur) : choix de la séance en grandes cartes, séance en cours à grosses lignes, 1 bouton « Valider », RIR/échauffement repliés dans « Options », « Fini », minuteur de repos ±15 s avec vibration et notification, écran allumé, clair/sombre. Données via le pont (`mobile/src/data/bridge.ts`) : l'app web reste le moteur |
| Essai sur l'iPhone de Vuthy (iPhone 11 Pro, Expo Go) | **OK** le 27/11, après connexion au compte Expo (obligatoire sur un vrai iPhone) |
| Étape 3 : Nutrition en natif | **Faite** (simulateur) : journal du jour (anneaux « restant », jours ‹ ›, type de jour), « Mangé » par repas (toucher = changer la quantité ou supprimer), ajout (récents, recherche dans ta base, Open Food Facts, portions toutes prêtes, repas facultatif), scanner caméra plein écran. Replié dans « Plus » : version complète (IA, micro-nutriments, copier hier, favoris). Reste à tester sur l'iPhone : scanner réel, Open Food Facts |
| Point 1 de l'analyse du 28/11 : saisir une série en un geste | **Fait** (branche `sec/mobile`, app iPhone + app web ; web **en ligne le 30/11**) : repère « Série 2 · la dernière fois 80 × 8 », tap sur une série = corriger (Enregistrer / Supprimer / Annuler), note d'exercice qui revient, réglage Profil → Séance « Dernière fois = n'importe quelle séance / même routine ». Tests : saisie 12/12, Muscu 14/14, scénarios 76/77 (échec « Copier hier » connu, présent aussi avant), contrastes 0 sous le seuil |
| Étape 4 : Accueil + barre d'onglets en natif | À faire (le bloc 2 a fait la nouvelle barre et l'Accueil dans l'app web, affichés dans l'app iPhone) |

### Minuteur de repos (point 2, 29/11) — ✅ fait sur `sec/mobile` — web **en ligne le 30/11**
Pilule inchangée ; −15 s / +15 s = ce repos seulement ; durée de base par exercice dans la fiche (ligne « Repos », roue 0:30 → 5:00) ; départ gros 2:30 / petits 1:45 / échauffement 1:00 ; gardée dans les données synchronisées (`program.rest`). Anciennes durées copiées à part (`rest-old-…`), pas utilisées (choix de Vuthy).
**Chrono amélioré (29/11, choix de Vuthy sur maquettes)** : la même pilule sur **tous les onglets** (au-dessus de la barre, `app/index.tsx`) ; le minuteur tourne pour toute l'app (`rest.ts`) : à la fin, vibration + **petit son** (`assets/sounds/repos-fin.wav`, créé pour l'app, passe en mode silencieux, baisse la musique un instant) même hors de l'onglet Séance (avant : rien ne se passait hors Séance) ; **notifications** : « Repos jusqu'à 21:16 · exercice · série 3 ensuite » au début (centre de notifications / écran verrouillé), « Repos terminé » + son à la fin (app fermée) ; **cloche** dans la pilule = son + notifications ou vibration seulement (gardé sur l'appareil) ; repos repris si iOS ferme l'app. Plus tard (app iPhone à nous, pas Expo Go) : compte à rebours en direct sur l'écran verrouillé (Live Activity ; Dynamic Island seulement iPhone 14 Pro et +, pas l'iPhone 11 Pro de Vuthy).

### Historique (point 4, 29/11) — ✅ fait sur `sec/mobile` — web **en ligne le 30/11**
- **Fiche exercice à 2 onglets** (option B) « Exercice » / « Historique », app iPhone (natif, commande segmentée iOS) et web : carte Record, courbe du 1RM estimé sur tout l'historique, toutes les séances passées avec ▲ ＝ ▼ vs la fois d'avant. Calculs : `mobile/src/data/history.ts` (testé) et `core.js` `exHistInfo`.
- **Progrès à 3 onglets** (option 3, web) « Corps » / « Exercices » / « Séances » : toutes les séances par mois, sans limite, records battus, icône calendrier (jours en couleur, tap = la séance). Dans l'app iPhone, Progrès est encore la page web : visible depuis la publication du 30/11 (choix de Vuthy).
- **Liste « Historique » de l'onglet Séance (web, 30 dernières) retirée** (choix A de Vuthy, 29/11) : l'onglet Séance garde Récupération + Démarrer ; tout l'historique est dans Progrès → Séances. L'écran Séance natif de l'iPhone n'avait pas de liste : inchangé.

### Charge conseillée (point 5, 29/11) — ✅ fait sur `sec/mobile` — web **en ligne le 30/11**
Option B : même calcul (`suggestion()`, double progression, pré-remplissage inchangés) ; la phrase de 2 lignes devient une **pastille courte** « ▲ Objectif 12,5 kg × 6+ » / « Objectif 10 kg × 8 » / « Objectif 10 kg × 6-8 » / « Trouve une charge pour 6-8 reps » ; un tap (pastille ou « ? ») montre la raison en une phrase, fermée par défaut, 2e tap = refermée. App iPhone (`sug-pill.tsx`, textes `mobile/src/data/sug.ts`) et web (`core.js` `sugPill`, `program.js` `sugPillHTML`).
- **Reps visées** (précision de Vuthy, 29/11) : la pastille suit la fourchette de chaque exercice (`repRange`, `program.ranges`), ex. 8-12 et dernière fois 10×12·12·12 → « ▲ Objectif 12,5 kg × 8+ ». Réglable dans l'onglet « Exercice » de la fiche **iPhone** (ligne « Reps visées » sous « Repos », roue 6-8 / 6-10 / 8-10 / 8-12 / 10-15 / 12-20) et **web** (en séance et hors séance, avec « Repos »). En la changeant, le kg / reps pré-rempli suit le nouveau conseil.
- **Aperçu de la séance** (option A, choix de Vuthy, 29/11) : sur « Choisis ta séance », « voir les exercices › » ouvre la liste des exercices (vignette, « 6-8 reps · repos 1:45 », « Commencer » en bas) ; un tap = la fiche **hors séance** (Exercice / Historique, Repos, Reps visées ; variantes seulement affichées, « Pas envie » caché). Pont : `exSheet` / `exHist` / `setRest` / `setRange` acceptent la place dans la séance ou l'identifiant de l'exercice ; `preview(nom)`. Route `apercu` (`mobile/src/screens/apercu/`).

### Bloc « Exercices » (30/11) — livraisons 1 ✅ catalogue, 2 ✅ « Ajouter un exercice », 3a ✅ exercice perso, 3b ✅ types de mesure — **en ligne le 30/11** ; 4 ✅ « Modifier » la séance, 5 ✅ question de fin — **tout en ligne le 30/11 au soir** — bloc terminé
Décidé avec Vuthy le 29-30/11 (spec `docs/superpowers/specs/2026-11-30-bloc-exercices-design.md`, plan `docs/superpowers/plans/2026-11-30-catalogue-exercices.md`). Ordre : 1 catalogue → 2 écran « Ajouter un exercice » (recherche, Muscle, matériel, Récents) → 3 exercice perso (« Ressemble à… ») → 4 « Modifier » la séance → 5 question de fin « Garder ces changements ? ».
- **Livraison 1 (catalogue)** :
  - **768 exercices** de free-exercise-db (domaine public) ajoutés aux 44 nôtres ; les 108 doublons (photo déjà utilisée par nos exercices ou variantes) ne sont pas ajoutés, leur nom anglais sert à la recherche du nôtre (`EX_EN`).
  - Noms français (le nom anglais est gardé), muscles reliés aux nôtres : volume, récupération et corps 3D marchent.
  - Générateur `dev/tools/exlib.py` → `dev/src/exlib.js` (web) + `mobile/src/data/exlib.json` (iPhone, injecté par le pont ; le web publié l'a aussi depuis le 30/11). Corrections de muscles à la main : `dev/tools/exlib_muscles.json`.
  - Type de mesure suggéré (`mt` : poids×reps, reps seules, lesté, assisté, durée, distance) stocké, utilisé à partir de la livraison 3.
- **Mannequin** : seulement sur nos exercices et leurs variantes (🎬 = `hasAnim`). Ailleurs : debout immobile, muscles qui clignotent, photos début/fin ; **plus de mouvement deviné** d'après le muscle (choix de Vuthy). Boutons Pause/Lent cachés quand il est immobile.
- **Photos hors ligne** (choix de Vuthy, 30/11) :
  - vignettes 192 px dans l'app (873, 4,6 Mo, `mobile/assets/exthumbs`, copiées dans le web au build) ;
  - grandes photos gardées une fois vues (iPhone : cache d'`expo-image` ; web : cache `muscu-photos-1` du service worker) ;
  - sinon, silhouette.
- **Consignes « Bien le faire » en français** (livraison 1b, choix de Vuthy) : 2-3 par exercice, résumées des instructions anglaises.
- **Livraison 2 (« Ajouter un exercice », maquette recherche)**, iPhone + web :
  - **3 lignes de commandes au plus** :
    - ligne 1 : recherche (français, anglais, synonymes, abréviations, fautes tolérées) + bouton « Muscle » ;
    - ligne 2 : matériel en pastilles (Tout, Poulie, Haltères, Machine, Barre, Poids du corps) ;
    - ligne 3 : onglets Récents / Plus utilisés / Tous, ou les étiquettes « Épaules ✕ · Poulie ✕ » + le nombre d'exercices dès qu'on tape ou qu'on filtre.
  - **Feuille Muscle** : silhouette face / dos (toucher un muscle = la partie précise, ex. « Mollets ») + 7 noms (groupe entier) + « Voir N exercices ».
  - **Liste** : nos exercices, le catalogue, les exercices perso et les variantes pas encore prises (« variante de … », créées en les ajoutant).
  - **Classement** : mots exacts, puis les plus utilisés, puis les nôtres, l'exercice avant ses variantes, la muscu avant les étirements.
  - Sur l'iPhone, « + Ajouter un exercice » est en pointillés en bas de la séance (prévu en livraison 4, posé maintenant pour y accéder).
  - Code : recherche `mobile/src/data/exsearch.ts` et `dev/src/exsearch.js` (mêmes cas, `exsearch.cases.json`) ; moteur `exPickItems` / `exUseStats` / `addExToLive` (`program.js`, copies dans le pont) ; matériel de nos exercices `EX_EQ`.
- **Livraison 3a (exercice perso, maquette B + C ; choix de Vuthy du 30/11 : muscle proposé d'après le nom)**, iPhone + web :
  - « Créer + » en haut de « Ajouter un exercice », avec le nom pré-rempli par la recherche.
  - L'app propose l'exercice le plus proche : « Ressemble à … ? Oui / Autre… / Non ».
    - « Oui » reprend le mannequin, les muscles, les variantes, le repos et le type de mesure du modèle.
    - « Non » : le muscle principal se choisit sur la silhouette.
    - Un mot inconnu (une marque comme « Panatta ») ne suffit pas à proposer un exercice.
  - Matériel ; « Plus d'options » replié : muscles secondaires, « Ce que je note », photo ou vidéo, note.
  - La photo ou la vidéo reste sur l'appareil (galerie seulement : ni appareil photo ni micro ; sur le web, dans le navigateur).
  - Fiche : « Modifier l'exercice » (même exercice, l'historique suit) et « Supprimer » (confirmation ; retiré de la recherche, de « Pas envie », du générateur et des programmes ; l'historique garde le nom).
  - Le modèle peut être un exercice perso ou une variante : on remonte au vrai modèle (`likeRoot`, sans boucle).
  - Code : moteur `saveCustomEx` / `deleteCustomEx` / `customExForm` (`program.js`, copies dans le pont) ; proposition `exSuggest` (TS + JS, mêmes cas) ; iPhone `screens/exercice-perso`, `data/exmedia.ts` ; web `cxSheet` (`ui.js`).
- **Livraison 3b (types de mesure en séance, option B choisie par Vuthy le 30/11)**, iPhone + web :
  - Les champs de la carte suivent « Ce que je note » de l'exercice :
    - poids × reps : inchangé ;
    - reps seules : un seul champ « Reps » ;
    - lesté : « Lest +kg » × reps (« +10 kg × 8 », à 0 kg « 8 reps ») ;
    - assisté : « Aide −kg » × reps (« Aide 20 kg × 8 ») ;
    - distance : km + min (« 2,5 km · 12:30 ») ;
    - durée : « Durée (s) » et un chrono dans la carte.
  - **Chrono** : « ▶ Lancer le chrono » → gros compteur, vert et vibration quand l'objectif est passé → « Arrêter et noter » (le repos démarre) ou « Annuler » (rien n'est noté). « Noter 45 s sans chrono » reste possible. Le chrono continue si on ouvre la fiche. Idée Hevy / Strong (minuteur dans la série), en mieux : rien à taper.
  - **S'applique aussi** au catalogue (gainage = durée, pompes = reps seules, rameur = distance…), à nos tractions et dips (lesté) et à leurs variantes (« Tractions assistées » = assisté, « Dips machine » = poids × reps).
  - **Suit le type** : « Dernière fois », ▲ ＝ ▼ et le résumé (« durée +5 % »), le record, la courbe de l'historique (« Meilleur temps », « Force estimée »…), la charge conseillée (gainage : meilleur temps + 5 s ; assisté : un cran d'aide en moins ; lesté : un peu de lest en plus), le détail de séance et Progrès du web.
  - Lesté / assisté sont comparés avec le poids du corps (dernière pesée) : moins d'aide = mieux.
  - La fourchette « Reps visées » est cachée pour la durée et la distance.
  - Code : règles `dev/src/measure.js` et `mobile/src/data/measure.ts` (mêmes cas, `measure.cases.json`) ; `mtOf` (`program.js`, copie dans le pont) ; chrono iPhone `mobile/src/data/chrono.ts`, web `S.chrono` ; tests `dev/testmesure.py`.
  - Pas encore : les séries en durée / distance ne comptent pas dans les calories de la séance.
  - Relecture finale : 8 corrections testées (pompes au-dessus de la fourchette, « sans aide », chrono qui suit l'exercice, anciennes séries kg × reps sur un exercice devenu durée, coach IA, légende de Progrès, étirements hors fatigue…). Tests : `testmesure.py` 130/130, iPhone 142/142.
  - Tractions et dips : la case devient « Lest +kg » (0 = poids du corps). Vuthy a confirmé (30/11) qu'il y notait déjà 0 ou son lest : rien à convertir dans ses anciennes séries.
- **Livraison 4 (« Modifier » la séance en cours, maquette B choisie par Vuthy le 29/11)**, iPhone + web — **en ligne le 30/11 au soir** :
  - « Modifier » à côté du titre de la séance ouvre une liste compacte : ≡ pour glisser (ordre), « − » pour retirer, « + Ajouter un exercice », « OK ». Les cartes n'ont aucun bouton en plus ; « + Ajouter un exercice » reste en bas de la séance.
  - « − » demande toujours une confirmation : « Retirer Curl Bayesian ? Tes 2 séries faites restent notées. » (1 série : « Ta série faite reste notée. »). Avec des séries, l'exercice est caché (`hidden`) et ses séries sont enregistrées à « Terminer » ; sans série, il quitte la séance. Exercice terminé ✓ : déplaçable, sans « − ».
  - Remettre un exercice qu'on vient de retirer fait revenir la même entrée avec ses séries (pas de doublon). Retirer l'exercice dont le chrono tourne arrête le chrono sans rien noter.
  - iPhone : vraie liste d'édition d'iOS (SwiftUI, `@expo/ui` `List` en mode édition), vignettes, clair / sombre ; double toucher sur « Modifier », « + Ajouter un exercice » ou « OK » : une seule fenêtre (`once.ts`). Web : feuille « Modifier la séance », glisser à la souris ou au doigt.
  - La fiche web garde « ↑ Monter » (saute les exercices retirés) et « Retirer » (passe maintenant par la même confirmation : avant, il effaçait l'exercice avec ses séries).
  - Code : règles `dev/src/seanceedit.js` et `mobile/src/data/seance-edit.ts` (mêmes cas, `seance-edit.cases.json`) ; moteur `setLiveOrder` / `removeExLive` (`program.js`), `finishW` retire `hidden` ; copie pour l'app web publiée `mobile/src/data/edit-inject.ts` (testée dans Node) ; écran `mobile/src/screens/modifier-seance/`. Tests : `dev/testmodifier.py` (module, moteur, écran), node `seance-edit`, `edit-inject`, `once`.
  - Relecture finale (relecteur neuf) : 3 corrections testées — une correction de série ouverte pouvait écrire sur un autre exercice après un déplacement (fermée maintenant) ; la Salle 3D voyait les exercices retirés (ils reviennent avec leurs séries) ; le glisser web se perdait si la synchro redessinait l'écran pendant le geste. Petits points notés : la tuile Accueil compte les exercices retirés, « ↑ Monter » de la fiche peut ne rien faire, poignée ≡ web un peu petite.
  - Captures : `mobile/shots/20-modifier-seance.png` (iPhone), `20b-modifier-seance-web.png`.
- **Livraison 5 (question de fin de séance, option B choisie par Vuthy le 30/11 : une seule fenêtre)**, iPhone + web — **en ligne le 30/11 au soir** :
  - « Terminer la séance » ouvre « Terminer la séance ? » : durée · séries · kcal, encadré « Changé aujourd'hui » (« + Crunch », « − Curl Bayesian », « ⇄ A → B », « Ordre changé »), « Les garder pour tes prochaines séances Bras ? », boutons « Terminer et garder » / « Terminer, juste aujourd'hui », lien « Continuer la séance ».
  - Le programme ne change que sur « Terminer et garder ». Pas de question pour une Séance libre ni pour les poids et reps. Sans changement : iPhone = même fenêtre avec « Terminer » seul ; web = fin immédiate comme avant.
  - La case « Garder pour mes prochaines séances » des variantes est retirée (iPhone et web) ; à sa place : « À la fin de la séance, on te demandera si tu la gardes pour les prochaines fois. »
  - Retour à l'exercice d'origine (« Pas envie » puis revenir) : rien ne change. Exercice perso supprimé : jamais remis au programme.
  - Code : règle `dev/src/seanceend.js` (`sessionChanges`, `changeLines`, cas `mobile/src/data/seance-end.cases.json`) ; moteur `liveChanges` / `finishLive`, remplacements marqués `from` / `swapped`, « Juste le retirer » avec séries `dropped` (`program.js`) ; copie pour le moteur publié `mobile/src/data/end-inject.ts` (testée dans Node) ; fenêtre iPhone `mobile/src/screens/terminer/`. Tests : `dev/testfin.py`, node `end-inject`.
  - Au simulateur, « Terminer » n'a pas été appuyé (l'app du simulateur est peut-être reliée au vrai compte : une fausse séance irait dans l'historique) ; la fin est vérifiée par les tests web et Node.
  - Relecture finale : 2 corrections testées (retour à l'exercice d'origine retiré du programme ; exercice perso supprimé remis). Petits points notés : modèle comparé tel qu'il est à la fin, kcal absentes du message web « garder », « Terminer » ignoré dans les 0,8 s après l'ouverture sur l'iPhone, phrase de la fiche aussi en Séance libre.
  - Captures : `mobile/shots/21-question-fin.png` (iPhone), `21b-question-fin-web.png`.
- Relecture finale (30/11), corrigé :
  - exercices sans photo (3) : aucune image cassée ;
  - le web ne garde hors ligne que les photos bien reçues (`testsw.py`) ;
  - étirements et cardio ne comptent ni dans le volume ni dans la récupération ;
  - mouvement inconnu = mannequin immobile ;
  - une erreur du catalogue ne bloque pas les écrans natifs.
- **Changement visible** : les exercices perso déjà créés (« Créer et ajouter ») avaient un mouvement deviné d'après leur muscle (souvent un curl). Ils ont maintenant le mannequin immobile, jusqu'à « Ressemble à… » (livraison 3).
- À la publication : copier aussi `dist/exthumbs/` (873 vignettes) avec `index.html`, `sw.js`, `version.json`.

### Bloc 2 (01/12) — navigation, Accueil, programmes, séance avancée — livraisons A, B, C, D ✅ — **en ligne le 01/12** (version `1796117820`)
Demande de Vuthy du 01/12 (message préparé avec le centre de contrôle, maquettes privées) ; « passe tout seul à toutes les étapes », rapport à la fin des 4 livraisons. Plans : `docs/superpowers/plans/2026-12-01-bloc2-*.md`.
- **Livraison A (barre, Accueil, Amis, Explorer)** — fait sur `sec/mobile` :
  - barre Accueil · Nutrition · Séance · Progrès · Explorer ; Cuisine dans Nutrition (sélecteur « Journal | Cuisine », dernier côté retenu sur l'appareil) ; Scanner : dans « Ajouter » et dans la carte des calories ;
  - Accueil « Aujourd'hui » (`accueil.js`) ; Explorer (contenu réel : générateur + tes recettes) ; page Amis (état vide honnête, prête pour `friends.js`) ;
  - clés internes d'onglet inchangées (`fridge` = Nutrition côté Cuisine) ; aucune clé du Store changée ;
  - iPhone : Journal natif + « Journal | Cuisine » ; « ＋ Noter » → écran natif « Ajouter » ; Accueil, Explorer, Amis et Cuisine = pages web dans l'app (Accueil natif = étape 4 de la migration) ;
  - tester au simulateur une version pas publiée : lancer Expo avec `EXPO_PUBLIC_WEB_URL` (adresse locale), sinon l'app lit le site publié.
  - relecture finale (relecteur neuf) : 3 corrections importantes testées (l'Accueil note toujours aujourd'hui ; sur l'iPhone, glisser entre onglets est suivi par l'écran natif ; premier lancement = la prochaine séance, pas « Repos ») + 6 petits points ; restent notés : glisser depuis le bord dans une rangée d'Explorer, carte des calories au clavier.
- **Livraison B (programmes)** — fait sur `sec/mobile` (plan `docs/superpowers/plans/2026-12-01-bloc2-livraison-B.md`) :
  - catalogue de 4 programmes **à valider** (Full Body 3 j, Haut / Bas 4 j, Push / Pull / Legs 6 j, Full Body 2 j) ; Mes programmes, fiche, Modifier le programme, série par série, réglages avancés (RIR, décharge **à valider**, reps « Progressif » **à valider**, échauffement auto, jours fixes) ;
  - onglet Séance (web et natif iPhone) : programme actif en haut, prochaine séance dans l'ordre, « Changer de séance » ;
  - données : `templates` = programme actif (inchangé pour le reste de l'app), `program.progs` / `active` / `migr2` ajoutés à la première action ; « Mon programme » = le programme actuel de Vuthy, sans perte ;
  - iPhone : Mes programmes / fiche / Modifier sont encore des pages web dans l'app.
- **Livraison C (séance avancée)** — fait sur `sec/mobile` (plan `docs/superpowers/plans/2026-12-01-bloc2-livraisons-C-D.md`) : pause (B + D), « Corriger la durée », supersets, séries pas cochées dans « Terminer la séance ? », menu ⋯ ; **fermeture automatique à 5 h** (décidée le 29/11, jamais codée avant) ; iPhone et web.
- **Livraison D (Profil › Réglages muscu)** — fait : plus petit disque, unités (kg), échauffement dans les stats, écran allumé, fin du repos (= la cloche), fermeture auto.
- **Relecture complète des 4 livraisons (01/12)** : 40 défauts confirmés (1 grave : disques de 0,5 / 1 kg qui faisaient planter la séance) ; tous reproduits dans `dev/testbloc2fix.py` puis corrigés. Changement de données : « Les garder pour la prochaine fois » est gardé dans la séance terminée (`carryOut`), plus dans le document programme. Puis relecture des corrections par un relecteur neuf : 1 grave (l'iPhone réécrivait le profil tout seul au démarrage) + 1 important + 6 petits, tous corrigés et testés. **À valider par Vuthy** : quand le programme ne dit pas le nombre de séries (cas de « Mon programme »), les séries prévues = celles de la dernière fois, sinon 3 (la fenêtre « Terminer la séance ? » signale alors les séries pas cochées). Reste noté (petit) : « Repos » sur l'Accueil suit les jours d'entraînement du profil, pas le programme (sauf jours fixes).
- **Publié le 01/12** après le « Publie » de Vuthy (`main` avant : `1a68ac9`, publication `6904df5`). Restent **à valider par Vuthy** : catalogue, décharge, « Progressif », fermeture auto, « Les garder » par défaut, Explorer sans « populaires », séries prévues, durée estimée (voir le rapport du 01/12).

### Bloc 3 (03/12) — Progrès (records, records des amis, courbes) — livraisons A ✅ et B ✅ (corrigées le 03/12 au soir) **prêtes à fusionner** (pas publiées)
Demande de Vuthy du 03/12 (message préparé avec le centre de contrôle, maquette privée `maquette-progres-finale.png`). Ordre : A, puis B, C, D, une à la fois avec rapport. Plan : `docs/superpowers/plans/2026-12-03-bloc3-livraison-A.md`.
- **Livraison A (Progrès › Exercices en 3 cartes)** — fait sur `sec/mobile` (nouveau fichier `dev/src/progres.js`) :
  - **Records récents** : les 3 derniers records (un par exercice), avec sous le nom le type et quand (« charge max · nouveau » si de la dernière séance, sinon « charge max · il y a N j » ; corrigé le 03/12 au soir, avant : pastille) ; ligne « record d'un ami » prête mais **cachée** tant qu'Amis n'est pas actif et qu'aucun ami ne partage un record (aucun type de partage « record » n'existe encore dans `sec/amis`) ; « Tous les records › » = l'ancienne carte Records ;
  - **Cette semaine** : « N séances · N séries » de lundi à aujourd'hui, « ↑ % » (vert) / « ↓ % » (gris, jamais rouge) contre les mêmes jours de la semaine d'avant ; corps 3D coloré par groupe (beaucoup = 10 séries ou plus, un peu = 1 à 9, rien = 0 ; jetons `--vol-hi/mid/lo`) ; « Détail › » = l'ancien tableau de volume, **calculé maintenant sur la semaine** (avant : 7 jours glissants) ;
  - **Mes exercices** : les 3 plus faits, « · 1RM estimé (calculé) » (ou meilleure série au poids du corps / au temps), mini-courbe des 12 dernières séances ; tap = fiche de l'exercice sur Historique ; « Tous mes exercices › » = liste complète avec recherche + l'ancienne courbe « Progression par exercice » en bas ;
  - rien n'est retiré : les 3 anciennes cartes sont à un tap ; aucune clé du Store créée, renommée ou supprimée ;
  - iPhone : Progrès est la page web dans l'app, vérifié au simulateur après les corrections (3 cartes aux nouvelles couleurs, fiche sur Historique, liste, retour par la barre du bas et en glissant vers la droite depuis un sous-écran).
  - relecture indépendante : 10 petits défauts confirmés (2 déjà là avant), tous corrigés et testés (`dev/testprogresfix.py`) ; contre-vérification des corrections : elles tiennent, 4 petits défauts de plus corrigés (presque tous déjà là avant) ; le message « 🏆 Nouveau record » de la séance (web et iPhone) suit maintenant exactement la règle des records de Progrès (un seul message par record, même avec 3 séries à la nouvelle charge).
- **Livraison B (écran Records)** — fait sur `sec/mobile` (plan `docs/superpowers/plans/2026-12-03-bloc3-livraison-B.md`), ouvert par « Tous les records › » :
  - titre « Records » ; sélecteur **Moi | Amis** affiché seulement si un ami partage un record (règle 3) ;
  - **Moi** : tous les records, groupés « Cette semaine » puis par mois (« Novembre », …, année ajoutée si ce n'est pas l'année en cours) ; chaque ligne : exercice, la vraie série (« 120 kg × 6 »), et sous le nom le type écrit en clair (« charge max · 18 nov. », sans date dans « Cette semaine ») ; tap = fiche de l'exercice sur Historique ; _(avant la correction du 03/12 au soir : pastilles 1RM / CHARGE / REPS et une légende, retirées)_ ;
  - choix de Vuthy (03/12) : **une ligne par record** (2 records le même jour sur le même exercice = 2 lignes ; une même série qui bat plusieurs records = 1 seule ligne, voir l'ordre dans la correction ci-dessous) ; l'ancienne liste « meilleure série par exercice » est **repliée en bas de Moi** (« Ma meilleure série par exercice ») ;
  - le badge 🏆 des séances et la tuile Records de l'Accueil comptent maintenant ces lignes (même nombre que l'écran) ;
  - **Amis** : prêt mais **caché** (Amis pas fusionné, aucun partage de record) : « Derniers records de tes amis », « Classement entre amis » avec la bascule **Charge max | 1RM estimé** et « Change d'exercice ▾ · seulement les amis qui partagent (privé par défaut) » dans la carte. Le 👏 et le réglage de partage ne sont **pas créés** : proposition SQL dans `docs/domaines/amis.md` §10 (Décision 11) ;
  - rien n'est retiré, aucune clé du Store créée, renommée ou supprimée ;
  - **relecture indépendante** (4 relecteurs neufs, chaque défaut revérifié par un sceptique) : 0 grave, 6 défauts confirmés (5 moyens, 1 petit) + 8 petits non revérifiés ; tous les confirmés reproduits d'abord dans `dev/testrecords.py` (55/55 après correction) :
    - REPS donné à une charge jamais faite avant (série de dégagement 80 × 8 après 100 × 5 = « record ») → il faut maintenant avoir déjà fait **cette charge** ;
    - le REPS d'une autre série disparaissait quand la série la plus lourde était déjà le 1RM (100 × 6 et 80 × 12 → une seule ligne) → 2 lignes ;
    - en 375-390 px, deux « Tirage horizontal – … » avaient le même nom coupé → le nom tient sur 2 lignes ;
    - lesté sans lest / assisté sans aide (« 11 reps ») avec la pastille 1RM → REPS ;
    - Amis (caché) : code brut « c_… » pour un exercice perso d'un ami → son nom ; résumé d'ami trop long qui élargissait la page → coupé ; pseudo qui commence par un emoji → emoji entier ;
    - aussi corrigés (petits) : la légende ne montre que les pastilles à l'écran (TEMPS, DISTANCE expliqués) ; « Records récents » montre la pastille du type ; `testscenarios.py` ouvre la liste repliée ;
    - laissés (petits, notés) : TEMPS / DISTANCE comptés la 1re fois après d'anciennes séries poids × reps (déjà là avant) ; focus clavier qui repart en haut après avoir déplié la liste (même chose ailleurs dans l'app) ;
  - _(les choix « à valider » de B sur les pastilles 1RM / CHARGE / REPS sont remplacés par la correction ci-dessous)_ ; reste à valider : nom sur 2 lignes.
- **Correction des records du 03/12 au soir (A et B)** — demande de Vuthy, d'après la maquette corrigée `maquette-progres-finale-v2.png` et `stats-records-comparatif.md` (privés). Réponses de Vuthy : « d'après la maquette » ; reps max = **le plus de reps en une série, toutes charges confondues** ; le message de séance **suit les nouveaux records** (web et iPhone).
  - **Un record = une vraie série** (« 120 kg × 6 ») qui bat quelque chose ; le **1RM estimé** ne sert plus qu'à la courbe, à Mes exercices et au classement (écrit « 1RM estimé », jamais « 1RM » seul) ;
  - **types** (règles communes web / iPhone : `recordKinds` dans `dev/src/measure.js` et `mobile/src/data/measure.ts`, 19 cas communs « rec » dans `measure.cases.json`) : **charge max** (plus lourd qu'avant ; poids × reps et lesté) ; **1 rep (vrai 1RM)** (charge max faite en 1 rep, poids × reps) ; **moins d'aide** / **sans aide** (assisté) ; **reps max** (plus de reps en une série qu'avant, toutes charges confondues) ; **volume max (série)** (plus de kg × reps en une série, poids × reps) ; **durée max** ; **distance max** ;
  - jamais de record la 1re fois ; égalité = pas de record ; une série qui bat plusieurs records = 1 ligne, dans l'ordre charge max / 1 rep, moins d'aide, reps max, volume max (série), durée / distance ; une série qui bat 1 record et une autre série un autre record le même jour = 2 lignes ;
  - message de séance : « 🏆 Nouveau record : charge max ! » (ou reps max, volume max (série)…), un seul par record, mêmes règles que Progrès (web `logSet` ; iPhone : le pont envoie `prior` (meilleurs d'avant, calculés par `recPrior`, copie testée de `recordPrior`) et `liveRecordKind` y ajoute les séries déjà notées) ; vérifié au simulateur (105 × 8 au squat → « volume max (série) ») ;
  - Amis (toujours caché) : ligne « Karim · Squat » / « charge max · ami » ; Amis › « Squat · hier » + la série ; classement **Charge max** (série la plus lourde) ou **1RM estimé** (bascule seulement pour poids × reps) ; « Change d'exercice ▾ · seulement les amis qui partagent (privé par défaut) » dans la carte ; partage proposé avec le type (`docs/domaines/amis.md` §10) ;
  - web : quand une série en superset bat un record, les deux messages sont réunis (« 🏆 Nouveau record : reps max ! · Superset : enchaîne … ») ; avant, le record cachait « enchaîne » ;
  - tests : `testrecords.py` 63/63 (réécrit pour les types), `testprogres.py` 54/54, `testprogresfix.py` 35/35, `testmesure.py` 150/150, tests iPhone `measure.test.ts` 94/94 et `record-inject.test.ts` 19/19 ;
  - **restent à valider par Vuthy** (choix prudents) : ordre quand une série bat plusieurs records ; « 1 rep (vrai 1RM) » seulement pour poids × reps ; « sans aide » ; durée / distance seulement s'il y avait déjà une durée / distance avant ; assisté : « reps max » même avec plus d'aide ; bascule 1RM estimé seulement pour poids × reps (lesté classé à la charge max) ; assisté retiré du classement ; « 12 reps » pour un exercice noté à 0 kg ; l'ancienne liste repliée écrit « 1RM estimé ≈ » ; 👏 toujours pas créé (Décision 11).
- **Vérification 2 (pilule de repos après « Abandonner »)** : corrigé (web `cancelWok` + pont iPhone `act('cancel')`) ; l'écran Séance natif était déjà bon.
- **Restent à valider par Vuthy** (choix prudents) : un seul record par exercice dans « Records récents » ; séries comptées comme la fiche d'une séance ; Mes exercices = meilleur de tous les temps, courbe des 12 dernières séances ; séance en cours exclue ; le 4ᵉ sous-onglet « Nutrition » de la maquette n'est pas ajouté (à concevoir plus tard) ; le tableau « Détail » prend les couleurs du corps (plus de rouge / orange / vert ; la zone 10-20 en pointillés viendra avec la livraison D) ; « un peu » a une nouvelle couleur gris-bleu (#768AAA) pour qu'on la distingue mieux de « rien » (3:1 en couleur pure ; sur le corps 3D éclairé, environ 2,4 à 2,8:1, limite de l'éclairage).

### Ce qui manque dans l'écran Séance de l'app iPhone (par rapport à l'app web)
_Les 7 fonctions sont faites (29/11) ; reps visées, monter / retirer un exercice et la rotation à la main du corps 3D restent dans l'app web._
Ces fonctions existent dans l'app web et font partie de l'identité de l'app (idées de départ de Vuthy, `.private/projet/mes-idees.md`, marquées ⚠️). Elles ne sont **pas retirées** : elles sont **à refaire** dans l'écran natif. Avant de les concevoir : questions à Vuthy (règle n°4 de `docs/regles.md`).
| # | Fonction (app web) | Où dans le web | Dans l'app iPhone |
|---|---|---|---|
| 1 | ✅ **Fait le 29/11** (vignette photo + mannequin animé dans la fiche) — **Animation de l'exercice** : photos début/fin du mouvement (free-exercise-db) en alternance, et mannequin 3D animé (41 mouvements) ; à garder visible pendant la séance, comme l'image de Liftin' mais animée | fiche « ⋯ » (`program.js` `exMuscleSheet`, `anim.js`) | ❌ absente |
| 2 | ✅ **Fait le 29/11** (le mannequin de la fiche est le corps 3D : muscles qui travaillent qui clignotent) — **Corps 3D anatomique** : muscles travaillés en rouge, la portion précise qui clignote (miniature sur chaque carte + grand corps dans la fiche) | `body3d.js` (`bodyThumbHTML`, `body3DHolderHTML`) | ❌ absent |
| 3 | ✅ **Fait le 29/11** (feuille du bas : muscles, variantes à prendre + « Garder », Bien le faire) — **Fiche exercice** : muscles ciblés, variantes poids libre / machine / poulie (et ce qu'elles changent), « Bien le faire », reps visées, monter / retirer l'exercice | `program.js` `exMuscleSheet` (bouton « ⋯ ») | ❌ absente (le nom de l'exercice n'ouvre rien) |
| 4 | ✅ **Fait le 29/11** (flèche sur chaque série + résumé sous les séries, même calcul que le web) — **Séance fantôme** : ▲ ＝ ▼ sur chaque série par rapport à la même série la dernière fois, et résumé « 1▲ 1＝ 1▼ » | `program.js` `ghostCmp`, `ghostBadge`, `ghostSummary` | ❌ absente (seul le repère « la dernière fois » existe) |
| 5 | ✅ **Fait le 29/11** (barre dessinée sous le champ kg, barre droite / EZ / Smith, charge = barre comprise, aussi dans le web) — **Calculateur de disques** pour les exercices à la barre | `program.js` `plateHTML` | ❌ absent |
| 6 | ✅ **Fait le 29/11** (total seulement, choix de Vuthy : ligne 🔥 en haut de la séance, explication « calcul », message de fin) — **Calories par série** et total de la séance (« ≈ 120 kcal dépensées », lien « calcul ») | `energy.js`, `ui.js` (ligne 🔥 de la séance) | ❌ absentes |
| 7 | ✅ **Fait le 29/11** (bouton « 🚫 Pas envie » en bas de la fiche, même règle que les variantes pour les séries, « Exercices écartés » dans Profil → Séance) — **Refus d'exercice 🚫** (« Pas envie ») avec remplaçants qui travaillent les mêmes muscles | `program.js` `refuseSheet` | ❌ absent |

Autres écarts relevés en comparant les deux écrans (moins centraux, à confirmer avec Vuthy) : échauffement en une case (`warmAll`) ; ajouter / remplacer / créer un exercice (`addEx`, `swapEx`, `createEx`) ; notes et date de la séance (`wNotes`, `wDate`) ; carte de décharge ; historique des séances (`openHist`) ; générateur de programme (`genOpen`) ; salle 3D (`wMode`, `gym…`) ; barre Spotify. En attendant, ces fonctions restent accessibles dans l'app web.
| Ancienne app web (PWA) | Reste en ligne et **intacte** jusqu'à ce que l'app Expo fasse tout |

## Bugs connus
| Gravité | Domaine | Bug |
|---|---|---|
| Faible | Tests / app iPhone | Le simulateur iPhone garde des **données de test locales** (séances « Bras » de test, barre EZ réglée à 7 kg) : il n'est **pas connecté** au compte de Vuthy (vérifié le 29/11 : aucune session de connexion, `lastPull` vide, tout « dirty »). Ne pas s'y connecter avec son compte sans effacer ces données d'abord, sinon elles seraient envoyées. |
| Moyenne | Vie privée (dépôt public) | Relevé le 01/12 (déjà là depuis le 17/11) : des données personnelles de Vuthy sont écrites en dur dans le code publié (profil par défaut, contexte du coach IA, nom de sa salle) et visibles sur 3 captures de tests. Contraire à la règle « rien de propre à Vuthy en dur ». À retirer avec son accord (les remplacer par des réglages) ; l'historique git n'est pas réécrit (règle). |
| ~~Faible~~ | Muscu | ✅ **Corrigé le 03/12 sur `sec/mobile`** (pas encore publié) : après « Abandonner la séance », la pilule de repos continuait jusqu'à la fin (bip compris) ; `cancelWok` (`actions.js`) et le pont iPhone appellent maintenant `restStop()`. |
| Moyenne | Cuisine / Nutrition | « Copier hier retire du frigo » : 1 vérification échoue sur `main` (75/76 dans `testscenarios.py`) |
| Faible | Muscu | Photo de l'élévation latérale à la poulie = version assise à deux bras ; Bayesian curl et tirage prise large sans photo (3D affichée). Hors ligne (30/11) : vignettes toujours là, grandes photos seulement si déjà vues |
| Faible | Muscu (3D) | Pas de décor pour les dips ni de plateforme pour la presse ; mains un peu hautes au face pull |
| Faible | Tests | Tests obsolètes : `test.py`, `test2.py`, `testrec.py`, `testnav.py`, `testui.py`, `testdish2.py`, `testanim.py` et `testpwa.py` (chemin Chrome Linux, ancienne interface) |
| Faible | Tests | `testnut2.py` parfois instable (clic trop rapide dans « ⋯ ») |

## Décisions en attente de Vuthy
1. Design system 2 (`docs/design-system.md` §0) : ~~palette musculation~~ (Black Cherry choisie), ~~intensité~~ (couleurs affirmées, style C), ~~identité commune~~ (neutre + accents), ~~écran Accueil~~ (oui) ; ~~barre d'onglets~~ (validée le 27/11) ; intégré et **publié le 27/11** ; puis 2ᵉ passe (séance à grosses lignes, 5 onglets).
2. Liste des programmes cardio.
3. Activation des comptes Amis dans Supabase (c'est lui qui le fait, guidé pas à pas).
4. Faut-il garder le raccourci « Recette avec mon frigo » dans Aujourd'hui (retiré par Nutrition) ?
5. Vieux tests cassés : supprimer ou mettre à jour.
7. Clé Pollinations : Vuthy n'a peut-être jamais réussi à la coller dans Profil → Photos des plats (il ne pouvait pas la copier) ; aucune vraie photo de plat n'a été vérifiée. À refaire avec lui.
6. Nom de l'onglet « Séance » ou « Sport » (proposé par Design pour accueillir les Programmes).
8. ~~Historique (29/11) : liste « Historique » de l'onglet Séance → A ou B~~ → **A, retirée** (Vuthy, 29/11).
9. **Données personnelles écrites en dur** (vérification du 03/12, rapport seulement) : ~15 endroits (profil par défaut `PROFILE_DEFAULT`, contexte du coach IA `USER_CTX`, magasins et ville dans les textes pour l'IA, son programme `PROGRAM_DEFAULT` et son échauffement, la salle « UAX », le prénom à l'écran, `demo_seed.js`, l'exemple de calcul des calories, 7 captures). Proposition : champs du Profil « Prénom », « Nom de ma salle » et carte « Pour l'IA » ; écrire d'abord son programme dans son document `program` avant de retirer `PROGRAM_DEFAULT` ; démo générique ; refaire les captures. Rien changé sans son accord.
10. **Séries prévues par défaut = 3** (décision du 01/12, vérifiée le 03/12) : pas partout. Quand le programme ne dit rien (cas de « Mon programme »), l'app prend le nombre de la dernière fois, sinon 3 (1 série la dernière fois → « Série 1/1 », et « Série 2/1 » possible) ; le générateur met 2, 3 ou 4 séries ; le catalogue 2 à 4 ; un exercice ajouté pendant la séance n'a pas de nombre prévu. Proposition : 3 quand rien n'est réglé (`progs.js` `planSets`), 3 aussi pour un exercice ajouté ; générateur et catalogue gardent leurs nombres. À valider.
11. **Records des amis (bloc 3, livraison B)** : à décider avant d'activer l'onglet Amis de l'écran Records. Proposition (`docs/domaines/amis.md` §10, rien d'exécuté) : nouveau type de partage `record` (exercice, charge, reps, 1RM estimé, date), réglage « Partager mes records » **éteint par défaut**, table `fr_cheers` pour le 👏 (un 👏 par ami et par record, lisible seulement par les deux). Le partage doit aussi porter le **type** du record (charge max, reps max…) depuis la correction du 03/12 au soir. Le message « 🏆 Nouveau record » de la séance suit déjà tous les types (décidé par Vuthy le 03/12 au soir).

## Dépendances entre domaines (à surveiller)
- `ui.js` est touché par Design (navigation), Nutrition (`views.today`), Muscu (cartes déplacées vers `program.js`), Amis (accroches) → fusionner un domaine à la fois.
- `needsHTML`, `mealPlanHTML`, `ideasHTML` vivent dans `nutrition.js` mais s'affichent dans Cuisine.
- La carte d'exercice de séance est dans `program.js` (Muscu) : la 2ᵉ passe Design de l'écran Séance doit se faire avec Muscu.
- Programmes enregistre ses séances dans `acts` → Nutrition les compte comme « cardio » (`actType` dans `nutri2.js`).
- Amis réutilise `replacementsFor` (Muscu) et les objectifs `dayTargets` (Nutrition) pour recalculer les copies.

## Annonces aux autres sessions
- 03/12 : bloc 3 livraison B sur `sec/mobile` (pas publiée) : `workoutRecords` (`core.js`) appelle maintenant `recordLog` (`progres.js`) et compte **toutes les lignes de records** (charge max, reps max, volume max… depuis la correction du 03/12 au soir) d'une séance : les nombres du badge 🏆 et de la tuile Records de l'Accueil peuvent augmenter. Nouveaux noms globaux : `recordGroups`, `recordsHTML`, `friendRecords`, `friendRanking`, `recRowHTML`, état `S.recTab`, `S.pgOld`, `S.pgRankEx`.
- 03/12 : bloc 3 livraison A sur `sec/mobile` (pas publiée) : nouveau fichier `dev/src/progres.js` (dernier de la liste de `build.py`) ; `weeklyVolume` passe par le nouveau `volumeOf(ws)` (même résultat). **Attention** : tous les fichiers de `dev/src/` partagent les mêmes noms ; une fonction déclarée deux fois écrase la première sans erreur (un `weekSummary` en double a cassé le résumé du coach pendant le travail, vu par `testmesure.py`). Vérifier qu'un nom est libre avant de l'utiliser.
- 01/12 : **publication du bloc 2** (`sec/mobile` : nouvelle barre à 5 onglets avec Explorer, Cuisine dans Nutrition, programmes, séance avancée). Toutes les branches `sec/*` doivent fusionner `origin/main` avant leur prochaine tâche (onglets, `accueil.js`, `progs.js`, `seancec.js`, `reglmuscu.js`).
- 30/11 (soir) : **publication** des livraisons 4 et 5 du bloc Exercices (`sec/mobile`). Toutes les branches `sec/*` doivent fusionner `origin/main` avant leur prochaine tâche.
- 30/11 : **publication** de `sec/mobile` (séance améliorée + bloc « Exercices » livraisons 1 à 3b, avec le dossier `exthumbs/` à la racine). Toutes les branches `sec/*` doivent fusionner `origin/main` avant leur prochaine tâche.
- 27/11 : **décision : migration vers une app mobile Expo** (voir `docs/decisions.md` et `docs/feuille-de-route.md`). L'app web reste la référence et ne doit rien perdre en attendant ; aucun fichier de l'ancienne app n'est supprimé.
- 27/11 : **design system 2 publié**. Toutes les branches `sec/*` doivent fusionner `origin/main` avant leur prochaine tâche (nouvelle barre d'onglets, Accueil, jetons de couleur).
- 27/11 : design system 2 **intégré** sur `sec/design-systeme` : l'app s'ouvre sur l'**Accueil** ; barre Accueil · Nutrition · Cuisine · [Scanner] · Séance · Progrès ; **Coach et Profil** sont en icônes en haut de l'Accueil (les tests passent par là : voir `tab()` de `testscenarios.py`). Toute nouvelle couleur passe par un jeton (`docs/design-system.md` §6 et §10).
- 26/11 (soir) : **design system 2** sur `sec/design-systeme` (aperçu seulement, rien de publié). Nouvelles règles de couleur dans `docs/design-system.md` : plus de couleur en dur, jetons sémantiques, univers par écran (`data-u`), couleurs fonctionnelles fixes (macros, succès, erreur…). Les 3 palettes Nutrition / Cuisine / Progression sont validées.
- 26/11 : migration vers Claude Code. Nouvelles règles dans `CLAUDE.md` et `docs/regles.md` ; anciens fichiers d'organisation dans `docs/archive/`. Toute branche `sec/*` doit fusionner `origin/main` avant de reprendre.
