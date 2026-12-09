# Journal des changements

_Les entrées les plus récentes en haut. Chaque publication (Coordination) et chaque changement important d'organisation ajoute une entrée. Les sessions lisent les 3 premières au démarrage. L'historique détaillé V1 → V1.8 (17-21/11) est dans le contexte privé `.private/projet/journal-developpement.md`._

## 09/12/2026 (soir) — Coordination : cahier des charges « Remplacer, conseillé, douleurs » (aucun code)
- **Décisions de Vuthy sur maquettes** (06/12 et 09/12) : Remplacer = C5 → C6 → C7, sans « Pour de bon », recherche en haut, « Voir la fiche » retiré du ⋯ ; « conseillé » classé par critères (sécurité, muscles, salle, déjà fait, niveau, popularité, choix) avec sa raison ; douleurs : 1A (questionnaire), 2A (Profil › Mes douleurs, ⓘ, sans « Guéries »), 3 (création de programme), 4A (« J'ai mal à… » dans la fenêtre Remplacer), 4c, 5, 6, articulations dans la fiche.
- **Fichiers** : `docs/superpowers/specs/2026-12-09-remplacer-conseille-douleurs-design.md` (cahier) et `docs/superpowers/plans/2026-12-09-prompt-remplacer-douleurs.md` (prompt pour Claude Code), branche `claude/remplacer-douleurs`. Maquettes privées : `.private/propositions/2026-12-09-*.jpg`.
- **À savoir** : les données des exercices (articulations, niveau) touchent les mêmes fichiers que `claude/catalogue-exercices`.

## 06/12/2026 (soir, 2e) — Publication : séance de l'app iPhone réduite en pastille (Muscu)
- **Accord de Vuthy** : « Publie », tapé à la Coordination après la planche avant/après (`.private/propositions/2026-12-06-seance-pastille.png`) et l'animation du geste (`2026-12-06-geste-glisser-seance.gif`).
- **`main` avant publication** : `4de93dd` (pour revenir en arrière). Fusion `integ-2026-12-06b` = `origin/main` + `claude/muscu-7e5b82` (`134eb1b` code, `d954f95` docs et captures) en avance rapide, sans conflit ni correction. Publication : `23b5dca`, version `1796576084`.
- **En ligne** : rien ne change sur le site web (seule la version change). Le code de l'app iPhone est dans `main` et `sec/mobile` : réduire la séance (⌄ ou glisser vers le bas) ne renvoie plus à l'Accueil, pastille « séance en cours » au-dessus des onglets, navigation libre, carte « Pas de série depuis… » alignée (« 4 h 44 »), barre de repos remise à sa place. Elle n'arrive sur le vrai iPhone qu'avec une nouvelle version de développement (pas encore essayé sur l'iPhone de Vuthy).
- **Tests sur la version fusionnée** : app iPhone node 335/335 (10 nouveaux), `tsc` et `eslint` OK ; toute la batterie web (39 séries) verte : `testscenarios` 80/80, `testhistoc` 70/70, `testprogresfix` 36/36, `testreglages` 16/16, `testmode` 54/54, `testaccueilc` 97, `teststats` 101, `testdesign2` 3430 contrastes (0 sous le seuil, 0 erreur JS)… ; `testcuisine` 28/28, `testnut` et `testnut2` sans erreur. Seul échec, déjà connu et lié à la date : `testbloc2fix` « séance renommée … (alias) » (51/52).
- **Données d'avant** : données créées avec la version en ligne `1796567700` puis ouvertes avec la nouvelle : rien de perdu ni modifié, Accueil identique, séance au format iPhone lue sans erreur, 0 erreur JS (26/26).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne : version `1796576084` environ 50 s après l'envoi, 5 onglets, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.

## 06/12/2026 (soir) — Muscu, app iPhone : séance réduite en pastille, glisser vers le bas, carte alignée (prêt à fusionner)
- **Retours de Vuthy** après la publication (transmis par la Coordination) : réduire la séance renvoyait à l'Accueil ; pas de pastille au-dessus des onglets ; il veut glisser la séance vers le bas ; naviguer librement ; boutons de la carte « Pas de série depuis… » mal alignés.
- **Fait** (branche `claude/muscu-7e5b82`, commit `134eb1b`) : réduire (⌄, glisser l'en-tête vers le bas avec une petite vibration, ou tirer la liste vers le bas tout en haut) laisse là où on était (onglet Séance, ou la page d'où on l'a ouverte) ; pastille « séance en cours » (nom + chrono) au-dessus de la barre sur tous les onglets, un tap la rouvre (elle monte du bas, la page reste dessous, sans rechargement) ; autres onglets libres pendant la séance (chrono et repos continuent) ; carte : texte centré, « 4 h 44 » insécable. Idée de Hevy, à notre sauce (couleurs de la muscu, « Séance » allumé dans la barre, page d'avant gardée dessous).
- **Causes** : ⌄ appelait `showWebTab('home')` ; la pastille n'avait jamais existé (pas une régression) ; boutons sans centrage. **Corrigé en passant** : hauteur de la barre d'onglets mal mesurée au démarrage (−66) → barre de repos mal placée après un rechargement (bug connu du § 16).
- **Touché hors Muscu** : Nutrition (`mobile/src/screens/nutrition/index.tsx`, 3 lignes) : « + Ajouter un aliment » remonte au-dessus de la pastille (`usePillSpace()`).
- **Tests** : app iPhone 335/335 (10 nouveaux, `shell.test.ts`), `tsc` OK, `eslint` 0 ; `dev/` pas touché. Simulateur iPhone 17, clair et sombre, ancienne version remise un moment pour les captures « avant ». Captures et 2 GIF du geste : `dev/shots/seance-pastille/` ; 8 choix « à valider » : `docs/domaines/muscu.md` § 17.

## 06/12/2026 — Publication : séance et fiche exercice façon Hevy (Muscu, app iPhone)
- **Accord de Vuthy** : « Publie », tapé à la Coordination après la planche avant/après (`.private/propositions/2026-12-06-seance-hevy.png`).
- **`main` avant publication** : `ab00683` (pour revenir en arrière). Fusion `integ-2026-12-06` = `origin/main` + `claude/muscu-7e5b82` (`84ea1d2` code, `98c8c28` docs) en avance rapide, sans conflit ; correction de test à la fusion `7dce82b` (`dev/testprogresfix.py` : la vérification de l'ancien message iPhone « 🏆 Nouveau record : charge max ! », remplacé par le bandeau doré de la maquette validée, lit maintenant le bandeau, qui dit toujours le type de record). Publication : `bce9ee0`, version `1796567700`.
- **En ligne** : sur le web, Réglages muscu « Son du record » et « Vibration » (allumés par défaut) ; le web lit sans erreur les séances notées sur l'iPhone (drop set, à l'échec). Le code de la séance et de la fiche exercice façon Hevy de l'app iPhone est dans `main` et `sec/mobile` ; il n'arrive sur le vrai iPhone qu'avec une nouvelle version de développement (pas encore essayé sur l'iPhone de Vuthy).
- **Tests sur la version fusionnée** : `testreglages` 16/16, `testprogresfix` 36/36 (après correction), `testscenarios` 80/80, `testhistoc` 70/70, `testmode` 54/54, `testaccueilc` 97, `testaccueil` 86, `teststats` 101, `teststeps` 44/44, `testepure` 61, `testrate` 21/21, `testpasser` 74, `testmuscu` 15/15, `testdesign2` 3430 contrastes (0 sous le seuil, 0 erreur JS), `testcouleurs` 38, `testrecords` 63, `testprogres` 55 et le reste de la batterie (39 séries) ; `testcuisine` 28/28, `testnut` et `testnut2` sans erreur ; app iPhone : tests node 325/325, `tsc` et `eslint` OK. Seul échec, déjà connu et lié à la date : `testbloc2fix` « séance renommée … (alias) » (51/52).
- **Problème rencontré** : le port 8765 des tests était pris par le serveur de la session Muscu (son propre dossier) ; `testhistoc`, `testnut` et `testnut2` avaient donc d'abord testé sa copie. Relancés sur un port libre contre la copie d'intégration : tous verts. À retenir : lancer ces tests avec un `PORT` libre.
- **Données d'avant** : données créées avec la version en ligne `1796508677` puis ouvertes avec la nouvelle : rien de perdu, aucune clé modifiée ni ajoutée, Accueil identique caractère pour caractère ; son et vibration du record allumés sans rien écrire dans le profil, coupables et rallumables ; une séance au format iPhone (drop set, à l'échec, `pend`) s'ouvre dans Accueil, Séance et Progrès, ses séries comptent normalement ; 0 erreur JS (26/26).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne : version `1796567700` environ 40 s après l'envoi, 5 onglets, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.

## 06/12/2026 — Muscu : app iPhone, séance et fiche exercice façon Hevy (prêt à fusionner, pas publié)
- **Demande** (Coordination, maquettes validées par Vuthy) : séance et fiche exercice de l'app iPhone dans le style de Hevy, à notre sauce.
- **Fait** (branche `claude/muscu-7e5b82`, commit `84ea1d2`) : tableau `SÉRIE | PRÉCÉDENT | KG | RÉPS | ✓` (gris proposé, ✓ valide, ▲ verte seulement si mieux, jamais de rouge pour « moins bien »), pavé numérique maison, types W / D / F, « + Ajouter une série », glisser → « Retirer » + « Annuler » 5 s, menu ⋯ à 7 entrées, séries pas faites, repos automatique ; records : 🏆, son et vibration (Réglages muscu, aussi sur le web), bandeau doré 3 s, bulle « avant → maintenant », très gros records en plein écran, écran « Records du jour » ; fiche exercice en 4 onglets (Résumé · Historique · Instructions · Classement) ; retirés : « Tu progresses… » et la grande carte − / +.
- **Données** : format additif (`k` sur une série, `pend` pendant la séance, profil `recSnd` / `recVib`) ; anciennes séances lues pareil (testé).
- **Corrigé** : un nouveau repos affichait un instant le temps de l'ancien ; après un « Retirer », plus aucune ligne ne se laissait glisser.
- **Tests** : app iPhone node 325/325 (34 nouveaux), `tsc`, `eslint` 0 ; web `testscenarios` 80/80, `testreglages` 16/16, `testmuscu` 15/15 ; simulateur iPhone 17 clair et sombre. Captures `dev/shots/seance-hevy/`, planche `.private/propositions/2026-12-06-seance-hevy.png`. Détail, 12 points à valider et bugs connus : `docs/domaines/muscu.md` § 16.

## 05/12/2026 (soir, 2e) — Publication : « Mon app sert à : Nutrition · Les deux · Muscu » (Accueil)
- **Accord de Vuthy** : « Publie », après les planches avant/après (`.private/propositions/2026-12-05-mode-accueils.png`, `2026-12-05-mode-profil-et-question.png`) ; d'abord dit dans la session Accueil, puis confirmé à la Coordination.
- **`main` avant publication** : `4a4d885` (pour revenir en arrière). Fusion `integ-2026-12-05d` = `origin/main` + `claude/accueil-b08481` (`dc71770` code, `deef968` docs) ; seuls `docs/ETAT.md` et `docs/journal.md` se chevauchaient (les deux textes gardés), commit de fusion `a53e79a`. Publication : `97ebfa8`, version `1796508677`.
- **En ligne** : carte « Mon app sert à » dans le Profil (🥗 Nutrition · Les deux · 🏋️ Muscu) ; elle ne change que l'Accueil ; par défaut « Les deux » = l'Accueil d'avant à l'identique ; en mode Muscu, pas de carte foncée (choix A de Vuthy).
- **Tests sur la version fusionnée** : `testmode` 54/54 (nouveau), `testaccueilc` 97, `testaccueil` 86, `teststats` 101, `teststeps` 44/44, `testepure` 61, `testrate` 21/21, `testpasser` 74, `testscenarios` 79/80, `testdesign2` 3346 contrastes (0 sous le seuil, 0 erreur JS), `testcouleurs` 38, `testprogres` 55 et le reste de la batterie (39 séries) ; `testcuisine` 28/28, `testnut` et `testnut2` sans erreur ; app iPhone : tests node 291/291, `tsc` et `eslint` OK. Seuls les 2 échecs déjà connus, liés à la date : `testbloc2fix` « séance renommée … (alias) » (51/52) et `testscenarios` « Copier hier retire du frigo ».
- **Données d'avant** : données créées avec la version en ligne `1796496500` puis ouvertes avec la nouvelle : rien de perdu, aucune clé modifiée ni ajoutée, Accueil identique caractère pour caractère sans réglage, passage en Nutrition puis retour à « Les deux » = Accueil de nouveau identique, 0 erreur JS (20/20).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne : version `1796508677` environ 30 s après l'envoi, 5 onglets, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.

## 05/12/2026 (soir) — Accueil : « Mon app sert à : Nutrition · Les deux · Muscu » (branche `claude/accueil-b08481`, pas publié)
- **Décidé par Vuthy** : chacun choisit pour quoi il utilise l'app ; le choix ne change **que l'Accueil** (la barre garde ses 5 onglets, aucune donnée cachée ni supprimée ailleurs). Par défaut : Les deux, l'Accueil d'avant à l'identique (vérifié octet pour octet).
- **Profil** : carte « Mon app sert à » juste après l'en-tête, 3 pastilles (🥗 Nutrition · Les deux · 🏋️ Muscu) comme « Objectif », enregistré au toucher ; `profile().appMode`, lu par `appMode()` (pour les autres domaines et le futur questionnaire du début). `ui.js` : une ligne.
- **Accueil en Nutrition** : ni séance du jour ni records ; la semaine marque les jours avec des repas notés (bleu Nutrition) et un jour touché ouvre son Journal ; Stats du jour à 2 cases ; Ta semaine = Jours notés « 4 / 7 » · Kcal moy. · Poids moy. **En Muscu** : ni calories ni « à finir vite » ; Ta semaine = Séances · Records · Séries.
- Tests : `dev/testmode.py` (nouveau) ; fiche `docs/domaines/accueil.md` § 2.
- **Choix de Vuthy** (après la planche `.private/propositions/2026-12-05-mode-profil-et-question.png`) : « A, comme demandé » : en mode Muscu, l'Accueil reste sans carte foncée ; la proposition B (Séance du jour en carte foncée Muscu) n'est pas faite. Exception voulue à la règle « la carte foncée ne disparaît jamais d'un écran ».

## 05/12/2026 (soir) — Publication : Progrès › Corps épuré (bulle d'aide ⓘ) et Séance sans la carte Récupération
- **Accord de Vuthy** : « Publie », après la planche avant/après (`.private/propositions/2026-12-05-epurer-corps-seance.png`).
- **`main` avant publication** : `157d7be` (pour revenir en arrière). Fusion `integ-2026-12-05c` = `origin/main` + `claude/muscu-7e5b82` (`ee601b4`, avance rapide : `6042ca3`, `79d0faf`, `ce1306d`, `255263c`, `18578cb`, `ee601b4`) + rangement `943ee49` (bloc du ⓘ déplacé avant le titre « PROGRÈS » de `ui.js`, sans changement de code). Publication : `8100df7`, version `1796496500`, en ligne environ 40 s après l'envoi.
- **En ligne** :
  - Progrès › Corps : « Bilan de la semaine » ne montre plus que le titre, « Faire mon bilan » et les vignettes ; « Photos de physique » : le titre, Face / Profil / Dos, « Ajouter une photo » et les vignettes. Les explications (dont « Dernier bilan : il y a … » et « Restent uniquement sur cet appareil… ») s'ouvrent dans une **petite bulle flottante** juste au-dessus du ⓘ, avec une pointe vers lui (en dessous s'il n'y a pas la place) ; la carte ne bouge pas ; fermeture par un 2e tap, un tap ailleurs, Échap ou le défilement ; une seule ouverte à la fois.
  - Séance : la carte « Récupération des muscles » (corps 3D, « Voir en 3D », « Anatomie 3D ») n'est plus affichée ; son code (`recoveryCardHTML`) est gardé. Rien d'autre ne l'affichait (web, app iPhone, pont).
  - Chemin de la demande : texte dans le ⓘ sous le titre (`6042ca3`), puis petite case encadrée (`ce1306d`), puis bulle flottante (`18578cb`, choix final de Vuthy : « une petite bulle … juste au-dessus »).
- **Tests sur la version fusionnée** : `testepure` 61/61 (nouveau), `teststats` 101, `teststeps` 44/44, `testaccueilc` 97, `testaccueil` 86, `testpasser` 74, `testrate` 21/21, `testscenarios` 79/80, `testdesign2` 3346 contrastes (0 sous le seuil, 0 erreur JS), `testcouleurs` 38, `testsemaine` 42, `testhistoc` 70, `testrecords` 63, `testprogres` 55, `testprogresfix` 36, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testmodifier` 65, `testfin` 49, `testmesure` 158, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testcharge` 29, `testhistorique` 29, `testdisques` 21, `testmuscu` 15, `testrefus` 15, `testvariante` 14, `testrepos` 17, `testsaisie` 12, `testcalories` 5, `testcuisine` 28/28, `testnut` et `testnut2` sans erreur ; app iPhone : tests node 291/291, `tsc` et `eslint` OK.
  - 2 échecs déjà connus, liés à la date (mêmes avant) : `testbloc2fix` « séance renommée … (alias) » (51/52) et `testscenarios` « Copier hier retire du frigo ».
- **Données d'avant** : données créées avec la version en ligne `1796485737` puis ouvertes avec la nouvelle : rien de perdu, aucune séance ni clé modifiée, 5 onglets, Stats du jour, plus de carte Récupération, ⓘ du Bilan et des Photos présents, 0 erreur JS (15/15).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne : version `1796496500`, 5 onglets, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.
- **Idées de Vuthy** : « Récupération musculaire sur une carte du corps » passée en ⏸ dans `.private/projet/mes-idees.md` (mise de côté le 05/12, code gardé).

## 05/12/2026 (soir) — Muscu : épurer Progrès › Corps et l'onglet Séance (prêt à fusionner, pas publié)
- **Mise à jour 2** (commit `18578cb`) : Vuthy veut une vraie bulle, « pas en dessous du truc, pas dans l'encadré … petite case en mode juste au-dessus ». Un tap sur le ⓘ ouvre maintenant une petite bulle flottante façon popover iOS, accrochée au ⓘ avec une pointe vers lui, juste au-dessus (en dessous s'il n'y a pas la place en haut) : elle passe par-dessus l'écran et rien ne bouge dans la carte. Une seule ouverte ; fermée par 2e tap, tap ailleurs, Échap (focus rendu au ⓘ), défilement ou changement d'écran. Pour tous les ⓘ (`.infopop`). La case encadrée de `ce1306d` est retirée par ce nouveau commit (historique gardé). Contenu inchangé. `testepure` 61/61 (bulle hors du flux, carte de même hauteur, dans l'écran à 375 px, une seule ouverte, tap ailleurs, Échap) ; texte de la bulle 15,2:1 en clair, 11,9:1 en sombre ; `testdesign2` 3346 (0 sous le seuil) ; batterie Muscu verte (seuls les 2 échecs connus : « Copier hier » de Nutrition, « séance renommée »).
- **Mise à jour** (commit `ce1306d`) : à la demande de Vuthy (« met le dans une petite fiche en mode case »), l'explication du ⓘ s'ouvre maintenant dans une petite case encadrée (fond légèrement teinté du thème, fin trait, coins arrondis), pour tous les ⓘ (`.infopanel`). Contenu inchangé (le dernier bilan reste dedans). Les 3 options « case Dernier bilan » montrées avant sont abandonnées (malentendu), rien n'en a été commité. `testepure` 47/47 ; `testdesign2` 3340 (0 sous le seuil), `testcouleurs` 38, `testprogres` 55.
- **Demande de Vuthy** (transmise par la Coordination, décision prise) : moins de texte gris visible ; les explications vont dans un petit ⓘ ; plus de corps 3D dans Séance pour l'instant.
- **Fait** (branche `claude/muscu-7e5b82`, commit `6042ca3`) :
  - composant partagé ⓘ repliable (`infoHeadHTML`, `ui.js` ; mode d'emploi `docs/design-system.md` § 8) ;
  - « Bilan de la semaine » : visibles = titre, « Faire mon bilan », vignettes ; le reste (comment faire, « Touche un bilan pour le comparer », dernier bilan) dans le ⓘ ;
  - « Photos de physique » : « Restent uniquement sur cet appareil… » et « Touche une photo… » dans le ⓘ ;
  - Séance : carte « Récupération des muscles » plus affichée (code gardé).
- **Tests** : `testepure` 44/44 (nouveau), `testprogres` 55, `testprogresfix` 36, `testcouleurs` 38, `testdesign2` 3340 contrastes (0 sous le seuil), `testseance2` 61, `testaccueil` 86, `testprog2` 85, `testpasser` 74, `testhistoc` 70, `testsemaine` 42, `testrecords` 63, `testfin` 49, `testmodifier` 65, `testreglages` 13, `testsaisie` 12, `testmesure` 158 ; échecs déjà sur `main` : `testscenarios` « Copier hier » (Nutrition), `testbloc2fix` « séance renommée ». ux-review (visuel, accessibilité, contenu) : bon.
- **Planche avant/après** : `.private/propositions/2026-12-05-epurer-corps-seance.png` ; captures `dev/shots/epure/`.

## 05/12/2026 (après-midi) — Publication : « Stats du jour » (Accueil) et les pas qui proposent un niveau (Nutrition)
- **Accord de Vuthy** : « Publie les deux », après la planche avant/après (`.private/propositions/2026-12-05-a-publier-stats-du-jour-et-pas.png`).
- **`main` avant publication** : `beefb79` (pour revenir en arrière). Fusion `integ-2026-12-05b` = `origin/main` + `claude/accueil-b08481` (`6b32a48`, fusion `0abee7c`, conflits ETAT et journal : les deux côtés gardés) + `claude/nutrition-2bbf64` (`88ac082`, fusion `dd330fa`, conflits ETAT et journal : les deux côtés gardés, décision « Calories du début » renumérotée 14) + correction de test `f1e8de2`. Publication : `b635757`, version `1796485737`, en ligne environ 40 s après l'envoi.
- **En ligne** :
  - Accueil : « Stats du jour » sous la carte des calories (👣 pas / 10 000, 🔥 kcal brûlées, 🏋️ séance, la source dessous ou « + Ajouter mes pas ») ; « Voir plus › » : Jour / Semaine / Mois (pas en barres, calories brûlées détaillées avec la digestion comprise dans « Ton corps au repos », « Ta dépense de la semaine ») ; Profil : carte « Santé · Connecter Santé — bientôt ». Les calories brûlées ne s'ajoutent jamais à ce qu'on peut manger.
  - Nutrition : dans le « Bilan de la semaine », après 7 jours avec des pas notés sur 14, l'app propose un autre niveau d'activité (« Passer à Actif » / « Non »), d'après les pas seuls ; jamais appliqué tout seul (choix C de Vuthy).
- **Correction pendant la fusion** (`f1e8de2`, test seulement) : `teststeps.py` simulait `actSource` puis la retirait avec `delete`, qui ne retire pas la vraie fonction de l'Accueil (`activite.js`) : la fausse restait et 5 vérifications échouaient. Remplacé par « garder l'originale, la remettre » : 44/44. Code de l'app non touché.
- **Tests sur la version fusionnée** : `teststats` 101, `teststeps` 44/44, `testaccueilc` 97, `testaccueil` 86, `testpasser` 74, `testrate` 21/21, `testscenarios` 79/80, `testdesign2` 3349 contrastes (0 sous le seuil, 0 erreur JS), `testcouleurs` 38, `testsemaine` 42, `testhistoc` 70, `testrecords` 63, `testprogres` 55, `testprogresfix` 36, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testmodifier` 65, `testfin` 49, `testmesure` 158, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testcharge` 29, `testhistorique` 29, `testdisques` 21, `testmuscu` 15, `testrefus` 15, `testvariante` 14, `testrepos` 17, `testsaisie` 12, `testcalories` 5, `testcuisine` 28/28, `testnut` et `testnut2` sans erreur ; app iPhone : tests node 291/291, `tsc` et `eslint` OK.
  - 2 échecs déjà connus, liés à la date (mêmes avant) : `testbloc2fix` « séance renommée … (alias) » (51/52) et `testscenarios` « Copier hier retire du frigo ».
- **Données d'avant** : des données créées avec la version en ligne `1796433892` puis ouvertes avec la nouvelle : rien de perdu, aucune séance ni clé modifiée, 5 onglets, « Stats du jour » et « Voir plus » s'ouvrent, Journal ouvert, 0 erreur JS (13/13).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne : version `1796485737`, 5 onglets, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.
- **iPhone** : l'Accueil et le Bilan sont la page web dans l'app ; la nouveauté arrive en fermant puis rouvrant l'app. Apple Santé n'est pas encore branché (carte « bientôt ») : les pas se notent à la main en attendant.

## 05/12/2026 — Nutrition : les pas proposent un niveau d'activité (branche `claude/nutrition-2bbf64`, non publié)
- **Demande** : l'Accueil proposait de prendre la dépense mesurée (`actAvg(14)`) comme calories de départ. Expliqué à Vuthy : elle oublie la digestion (≈ 10 %) et l'activité hors marche, et un jour sans données compte 0.
- **Choix de Vuthy** : « C : pas proposent » (la cible garde le niveau du Profil, les pas proposent un niveau), puis « A : bilan du lundi » pour l'endroit (parmi une carte dans le Journal ou le Profil seulement) ; son choix valait accord pour les règles montrées avec les maquettes.
- **Fait** (`dev/src/nutrition.js`) : `stepLevelSuggest` / `stepLevelHTML` dans le « Bilan de la semaine » ; « Passer à X » change seulement le niveau du Profil ; « Non » = 28 jours.
- **Tests** : nouveau `dev/teststeps.py`, vu rouge avant le code puis 32/32 ; après la relecture 45/45 (règle Santé alignée sur l'Accueil : un jour Santé sans heure de lecture est ignoré aussi, comme `actSource().partial`) ; `testrate` 21/21 ; `testnut2` sans échec ; `testscenarios` 79/80 (« Copier hier », lié au jour, déjà noté).
- **Relecture indépendante** (relecteur neuf) : 2 défauts corrigés, chacun avec un test vu rouge puis vert : un jour lu par Apple Santé le matin comptait comme une journée entière (proposait « Peu actif » à tort) ; le cran de la muscu pouvait faire du va-et-vient d'une quinzaine à l'autre. Aussi : moyenne arrondie vers le bas, séances dites dans la phrase, tests qui recopiaient la formule remplacés. Laissé : le message de confirmation dit l'objectif moyen (comme le bilan), pas celui du jour.
- **Après la relecture, choix de Vuthy** : « Non, les pas seuls » : le cran de la muscu est retiré (le niveau « Modéré (étudiant + muscu) » la compte déjà, un cran la comptait deux fois) ; la phrase ne parle plus des séances. `teststeps.py` 44/44 (5 contrôles changés, vus rouges puis verts).
- **Captures** : `dev/shots/nutrition/bilan-pas-niveau-avant.png`, `bilan-pas-niveau.png`.

## 05/12/2026 — Accueil : « Stats du jour » (branche `claude/accueil-b08481`, pas publié)
- **Demande** (maquette S2 « Une seule carte » + « Écran Voir plus ») ; maquettes faites dans la vraie app et montrées à Vuthy (`.private/propositions/2026-12-05-stats-du-jour-*.png`) ; **choix de Vuthy : A, la carte garde ses 3 cases quand aucun pas n'est noté**.
- **Fait** : sous la carte des calories, « Stats du jour » — 👣 pas / 10 000, 🔥 kcal brûlées, 🏋️ minutes de séance, une barre chacune, la source dessous (« Depuis Santé · il y a 5 min », « Pas saisis à la main », ou un seul lien « ＋ Ajouter mes pas ») ; « Voir plus › » → écran Jour / Semaine / Mois (pas en barres sur une carte foncée Nutrition, calories brûlées détaillées, « Ta dépense de la semaine », ajustement du lundi) ; Profil : carte « Santé · Connecter Santé — bientôt ». Idée : MacroFactor (la dépense ne gonfle pas ce qu'on peut manger) et les anneaux d'Apple Forme ; en mieux : jamais de chiffre inventé, le calcul expliqué ligne par ligne.
- **Calcul** (un seul endroit, nouveau `dev/src/activite.js`, expliqué dans `docs/domaines/nutrition.md` § 13) : corps au repos (Mifflin-St Jeor × part de la journée passée, digestion comprise) + montre × 0,85, ou + pas × 0,04 × poids / 70 + séance (`workoutKcal`) + sport noté. **Jamais ajouté à la cible.**
- **À valider** : séance comptée avec le calcul de fin de séance plutôt que « MET 5 × poids × heures » ; sport noté ajouté ; Semaine / Mois = 6 semaines / 6 mois ; carte avant « à finir vite ».
- **Digestion (choix 2 de Vuthy, 3 maquettes puis son idée en 2 versions)** : comprise dans « Ton corps au repos » = 10 % de ce qu'on doit manger ce jour-là, répartie sur la journée, avec en petit dessous « digestion comprise : N kcal » ; la phrase « Sans la digestion » est retirée. Idée : Cronometer (digestion en option, cachée) ; en mieux : toujours comptée, visible, sans rien noter (`.private/propositions/2026-12-05-digestion-*.png`).
- **Jour passé lu par Santé trop tôt** (remarque de Nutrition) : si l'app a lu Santé pour la dernière fois avant 20 h ce jour-là, ses pas et sa montre sont incomplets ; le jour compte comme non noté (`actSource(k).partial`), même règle que Nutrition.
- **Touché hors Accueil** : 1 nom dans `dev/build.py`, 1 ligne dans `ui.js` (`viewProfile`). Rien publié.

## 05/12/2026 (nuit) — Publication : séance ratée (Muscu, Nutrition) et Accueil « C revue »
- **Accord de Vuthy** : « Une fois que c'est fini, fusionne et publie tout seul sans que je te le dise parce que moi je vais dormir » (05/12), pour Muscu, Nutrition et Accueil. Le lot 2 d'Amis n'est pas dedans (voir plus bas).
- **`main` avant publication** : `14a8e4f` (pour revenir en arrière). Fusion `integ-2026-12-05` = `origin/main` + `claude/muscu-7e5b82` (`8ee98eb`, avance rapide) + `claude/nutrition-2bbf64` (`4a94ae9`, fusion `06bca4f`, conflit dans ETAT : les deux côtés gardés) + `claude/accueil-b08481` (`6260f39`, fusion `854157a`, conflits ETAT et journal : les deux côtés gardés) + correction de test `3421c73`. Publication : `fcb655c`, version `1796433892`, en ligne environ 1 min après l'envoi.
- **En ligne** :
  - Muscu : « Passer » la prochaine séance (annulable) ; « ＋ Noter une séance passée » en haut de Progrès › Séances (choisir le jour et la séance) ; champ « Date » corrigé.
  - Nutrition : un jour passé prévu muscu sans séance, sans activité et sans choix à la main devient « 😌 Jour repos · séance pas faite » (règle C : les autres jours ne bougent pas) ; phrase courte de Profil › Objectifs selon le jour.
  - Accueil « C revue » : semaine du lundi au dimanche (rose = séance faite, bleu ardoise = sport, gris = séance ratée, colonne foncée « AUJ. »), « Ta semaine », « Records de la semaine » avec la photo de l'exercice et la médaille 🏆, « Communauté », « Explorer l'app », ligne « Séance de … pas faite » avec « Passer » et « Annuler ».
- **Correction pendant la fusion** (`3421c73`, test seulement) : `testaccueilc.py` simulait l'absence des fonctions de Muscu avec `delete`, qui ne retire pas une fonction déclarée, d'où 2 échecs une fois les vraies fonctions de Muscu présentes. Remplacé par une affectation, et ajout d'une vérification « ligne pas faite avec les vraies fonctions de Muscu » : 97/97. Code de l'app non touché.
- **Tests sur la version fusionnée** : `testaccueilc` 97/97, `testaccueil` 86, `testpasser` 74, `testrate` 21/21, `testscenarios` 79/80, `testdesign2` 3331 contrastes (0 sous le seuil, 0 erreur JS), `testcouleurs` 38, `testsemaine` 42, `testhistoc` 70, `testrecords` 63, `testprogres` 55, `testprogresfix` 36, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testmodifier` 65, `testfin` 49, `testmesure` 158, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testcharge` 29, `testhistorique` 29, `testdisques` 21, `testmuscu` 15, `testrefus` 15, `testvariante` 14, `testrepos` 17, `testsaisie` 12, `testcalories` 5, `testcuisine` 28/28, `testnut` et `testnut2` sans erreur ; app iPhone : tests node 291/291, `tsc` et `eslint` OK.
  - 2 échecs déjà connus, liés à la date (mêmes sur la version d'avant, voir ETAT › Bugs) : `testbloc2fix` « séance renommée : la prochaine séance reste dans l'ordre (alias) » (51/52) et `testscenarios` « Copier hier retire du frigo » (le samedi 05/12).
- **Données d'avant** : des données créées avec la version en ligne `1796345792` puis ouvertes avec la nouvelle : rien de perdu, aucune séance ni aucune clé modifiée, 5 onglets ouverts, 0 erreur JS (10/10).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne dans Chrome : version `1796433892`, 5 onglets, cartes bleues de Progrès, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.
- **Pas publié** : Amis lot 2 (`sec/amis` `b4f22c2`, prêt) : Vuthy doit d'abord exécuter la partie AMIS de `dev/schema.sql` dans Supabase et activer les inscriptions ; sans ces tables, les écrans Amis ne marcheraient pas en ligne.
- **Rangé** : dans le dossier principal, 4 captures de l'Accueil et `docs/rapport-accessibilite-design.md` régénérés par d'anciens tests bloquaient la fusion ; mis de côté avec `git stash` (rien de perdu).
- **iPhone** : l'Accueil et Progrès sont la page web dans l'app, la nouveauté y arrive en fermant puis rouvrant l'app. Limite connue : le Journal natif s'ouvre toujours sur aujourd'hui (toucher un jour passé de la semaine ne l'ouvre pas ce jour-là).

## 05/12/2026 — Accueil : la photo de l'exercice dans « Records de la semaine » (branche `claude/accueil-b08481`, pas publié)
- **Demande de Vuthy** : « à la place du trophée […] je veux que l'image, ça soit l'exercice en question » ; 3 propositions en vraies captures (`.private/propositions/2026-12-05-accueil-records-trophee*.png`) ; **choix : la 3, « médaille »**.
- **Fait** : chaque ligne montre la vignette de l'exercice (la même que dans la séance, `exthumbs/`) avec un petit rond 🏆 dans son coin (idée Hevy, Strava : un badge sur le record) ; sans photo, la 1re lettre du nom dans un carré rose ; « avant : 100 kg » ne se coupe plus en fin de ligne. Remplacé : le rond rose avec 🏆 seul.

## 04/12/2026 (soir) — Accueil « C revue » (branche `claude/accueil-b08481`, pas publié)
- **Demande de Vuthy** (maquette « ★ C revue · accueil complet » validée, « Oui, vas-y ») : refaire l'Accueil selon la maquette et gérer simplement la séance ratée ; garder « aliments à finir vite » (« Je la garde »).
- **Fait** (`dev/src/accueil.js`, partie Accueil de `dev/src/theme.css`) : de haut en bas, en-tête (date, Coach, Profil) ; **semaine** lundi → dimanche (rose = séance faite, bleu ardoise = sport ou cardio, gris barré = séance ratée, colonne foncée « AUJ. ») ; carte des calories inchangée ; « à finir vite » juste dessous ; **séance du jour** en carte Muscu, avec la ligne « Séance de mercredi pas faite » (« La faire maintenant » / « Passer », puis « Annuler » 5 s) ; **Ta semaine** (Séances 2 / 3, Records, Poids moy. et écart) ; **Records de la semaine** (3 lignes, « avant : … ») ; **Communauté** ; **Explorer l'app** (4 lignes « bientôt »).
- **Remplacé** : les 3 tuiles Poids / Semaine / Records → « Ta semaine » ; « Tes amis » → « Communauté ». Rien d'autre retiré. L'écran passe de 10 à 22 boutons (7 jours, 3 records, « Tout voir », « Ajouter ») et s'allonge comme la maquette.
- **Relecture finale (relecteur neuf)** : rien de grave ; 2 points importants traités. 1) Un « Passer » appuyé le jour même d'un jour raté cachait ce jour : corrigé et testé. 2) Question posée à Vuthy, « mardi au lieu de mercredi » : **une séance faite un autre jour rattrape un jour prévu** (mercredi n'est plus gris ni « pas faite ») ; s'il manque des séances, seuls les jours prévus vides les plus récents sont gris. Aussi : le test « grand texte » mesure vraiment un agrandissement ×1,3, et le test de Progrès qui cherchait l'ancienne tuile Records lit la nouvelle case (écran Records).
- **Contrat** (ETAT › Dépendances) : la ligne « pas faite » n'apparaît que lorsque Muscu fournit `progSkipNext`, `progUnskip`, `progSkipInfo` ; ordre de fusion Muscu, Nutrition, puis Accueil.
- **Tests** : nouveau `dev/testaccueilc.py` (83/83) ; `testaccueil` 86/86, `testscenarios` 80/80, `testdesign2` 3331 contrastes (0 sous le seuil), `testcouleurs` 38/38 ; échecs déjà présents sur `main` : `testprog2` (« jours fixes », le vendredi), `testseance2` (ligne 168), `testbloc2fix` (alias, `.pbanner`).
- **iPhone** : l'Accueil est la page web dans l'app. Limite trouvée : l'onglet Nutrition natif s'ouvre toujours sur aujourd'hui, donc toucher un jour passé n'ouvre pas ce jour-là sur iPhone (à faire côté Nutrition). Simulateur bloqué par la fenêtre « Ouvrir dans Expo Go » : vérifié dans le code de l'app iPhone et sur le web à 390 × 844.
- **Captures** : `dev/shots/accueil/c-*.png` (normale avec amis de test, jour raté, sans amis, sans record, 375 px ; clair et sombre).

## 04/12/2026 — Nutrition : jour de séance ratée = repos, règle C (branche `claude/nutrition-2bbf64`, non publié)
- **Demande** : pièce Nutrition de l'Accueil refait (contrat § 7 de `docs/superpowers/specs/2026-12-04-accueil-c-revue-design.md`, branche `claude/accueil-b08481`), transmise par la Coordination. Expliquée à Vuthy avec un exemple chiffré et ce que font les autres applis (aucune ne redistribue : Carbon et MacroFactor ne changent rien, MyFitnessPal / Lose It! n'ajoutent les calories du sport que s'il est noté, RP Diet se règle à la main).
- **Choix de Vuthy** : « C : pas redonnées » (parmi A = calories redonnées aux autres jours, B = rien ne change, C = le jour raté passe en repos et les autres jours ne bougent pas).
- **Fait** (`dev/src/nutri2.js`) : un jour **passé** prévu « muscu » sans séance, sans activité et sans choix à la main → `{ type: "repos", src: "raté" }` ; dans `dayTargets`, la moyenne de la semaine compte ce jour comme prévu (muscu), donc les autres jours gardent leurs objectifs et le total de la semaine baisse de l'écart muscu / repos (−493 kcal sur l'exemple 2 500 kcal, 4 séances, écart 10 %). Noter la séance après coup ou choisir le type à la main rend les chiffres d'avant. Pastille « 😌 Jour repos · séance pas faite » (web ; pont iPhone `bridge.ts` par `daySrcLabel`) ; phrase de Profil › Objectifs selon le jour mise à jour. Aujourd'hui et les jours à venir : inchangés.
- **Tests** : nouveau `dev/testrate.py` (21 contrôles : la règle, choix manuel, foot, séance faite ou commencée, prévu repos / sport, règle C sur une semaine passée, écart désactivé, jours fixes, pastille, Profil), vu rouge (7 échecs) avant le code puis 21/21 ; `testnut2` (moyenne de la semaine), `testscenarios` (« jeudi sauté » = repos raté) mis à la règle ; `testprog2` « jours fixes … le lendemain repos » corrigé : il échouait chaque **vendredi** (le samedi des données d'exemple est un jour de foot → « sport », comportement juste).
- **Relecture indépendante** (relecteur neuf) : prêt à fusionner, 1 condition (voir ci-dessous) ; 1 défaut de test corrigé (la moyenne de la semaine de `testscenarios` pouvait valoir NaN les semaines qui n'ont encore que des jours ratés : reproduit, puis formule refaite) ; 3 petits points notés (« Repos » choisi à la main sur un jour raté redonne ses calories comme tout choix manuel ; une ancienne app iPhone écrirait « raté » jusqu'à sa mise à jour ; pas de test direct « objectif d'aujourd'hui identique avec ou sans un lundi raté », juste par construction).
- **Batterie** (version de la branche) : `testrate` 21/21, `testscenarios` 80/80, `testnut2` 20/20, `testnut` sans erreur, `testcuisine` 28/28, `testprog2` 85/85, `testaccueil` 86, `testseance2` 61, `testhistoc` 70, `testmesure` 159, `testrecords` 63, `testprogres` 54, `testprogresfix` 36, `testsemaine` 42, `testcouleurs` 38, `testmodifier` 65, `testfin` 49, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testcharge` 30, `testhistorique` 30, `testexsearch` 28, `testdisques` 22, `testrepos` 18, `testmuscu` 16, `testrefus` 16, `testvariante` 15, `testsaisie` 13, `testreglages` 13, `testcalories` 6, `testdesign2` OK ; `testbloc2fix` 51 + l'échec connu « séance renommée » (le même sur la version d'avant). Pas lancés ici : `testsw` (il faut la version PWA), `testviewer` / `testwk` (navigateur de Playwright absent du Mac). Anciens tests écrits pour Linux (`testprog`, `testbody`, `testgym`, `testgym2`, `testhover`, `testtoday`, `testrot`), lancés avec le Chrome du Mac : bloqués exactement de la même façon sur la version d'avant (ancienne interface), donc sans lien.
- **Problème rencontré** : plusieurs sessions lancent leurs tests en même temps sur le Mac avec les **mêmes ports fixes** ; un test peut alors parler au serveur d'une autre session et tester **sa** version (vu le 04/12 : `testscenarios` et `testseance2` en échec, puis 80/80 et 61/61 sur un port à part). `testmesure` : 1 échec de chrono une fois (minutage), puis 159/159 deux fois.
- **À savoir pour l'Accueil** : `accueil.js` compte les séances prévues de la semaine avec `dayTypeInfo` (l. 118) ; un jour raté n'y est plus compté tant que l'Accueil refait (qui compte avec `plannedType`) n'est pas fusionné. Ordre de fusion : Muscu, Nutrition, Accueil.

## 04/12/2026 (nuit) — Publication : couleurs de Progrès remises, branche `sec/mobile`
- **Accord de Vuthy** : « Publie » (04/12), après le rapport et la planche avant/après (`.private/propositions/2026-12-04-couleur-progres-avant-apres.png`).
- **`main` avant publication** : `afa109a` (pour revenir en arrière). Fusion : `integ-2026-12-04` = `origin/main` + `sec/mobile` (1 commit `31ab383`, avance rapide, sans conflit). Publication : `36d5449`, version `1796345792`, en ligne environ 40 s après l'envoi.
- **En ligne** : carte foncée bleu ardoise sur Progrès › Exercices (« Records récents »), « Cette semaine » et « Records » (1re carte) ; carte foncée dès l'affichage (plus de passage du blanc au foncé) ; légende du corps avec un contour sur le foncé ; « Tous les records › » lisible en sombre. Détail : entrée suivante.
- **Tests sur la version fusionnée** : `testcouleurs` 38/38, `testprogres` 54, `testrecords` 63, `testsemaine` 42, `testprogresfix` 36, `testhistorique` 29, `testaccueil` 86, `testreglages` 13, `testscenarios` 80/80, `testdesign2` 2618 contrastes (0 sous le seuil, 0 erreur JS) ; `testseance2` : 1 arrêt du test (« séance oubliée »), puis 61/61 en 2 relances (61/61 aussi sur la version d'avant) : test parfois instable, sans lien avec cette correction (affichage seulement).
- **Vérifications** : version racine avant l'envoi puis site en ligne dans Chrome : version `1796345792`, 5 onglets ouverts, carte bleue sur Exercices, Cette semaine, Records et Corps, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés. Aucune donnée touchée (seulement l'affichage : `theme.js`, `theme.css`).
- **Fichiers publiés à la racine** : `index.html`, `sw.js`, `version.json`.
- **iPhone** : Progrès est la page du site dans l'app, la correction y arrive en fermant puis rouvrant l'app.

## 04/12/2026 — Couleurs de Progrès remises (branche `sec/mobile`, publié le 04/12)
- **Remarque de Vuthy** (après la publication du bloc 3) : « pourquoi les couleurs thème de Progrès ont disparu ? il faut jamais que les thèmes couleurs design disparaissent, toujours adapté selon notre appli ».
- **Cause** : la carte principale foncée de chaque écran (`.ds-hero`, style C) est posée par `dsAfter` (`dev/src/theme.js`) ; pour Progrès, il cherchait « la carte qui contient un graphique ». Les nouvelles cartes du bloc 3 (Records récents, Cette semaine, Mes exercices) n'ont pas de graphique Chart.js, donc plus aucune carte n'était bleu ardoise sur Progrès › Exercices (avant : « Progression par exercice »). La maquette validée était en gris et ne la montrait pas.
- **Choix de Vuthy** (2 planches de vraies captures, `.private/propositions/2026-12-04-couleur-progres*.png`) : « Records récents » en foncé sur Exercices ; sur « Cette semaine » et « Records », la 1re carte en foncé (il a d'abord préféré une teinte claire, puis : « stop en vrai t'as raison j'aimais bien avant… les propositions de la maquette d'avant »).
- **Fait** : `theme.js` choisit « Records récents », sinon la carte du graphique (Corps, Mes exercices : comme avant), sinon la 1re carte d'un sous-écran ; Séances reste sans carte foncée (comme avant). Légende du corps sur le foncé : carrés avec un contour clair ; en sombre, « Tous les records › » éclairci (4,05 → plus de 4,5:1).
- **Règle ajoutée** dans `docs/design-system.md` § 10 : une maquette grise ne veut pas dire sans couleur ; comparer avec la version d'avant en clair et en sombre avant de livrer.
- **Défaut trouvé en route** (déjà là avant, sur Progrès seulement) : à chaque ouverture, la carte foncée passait du blanc au foncé en 0,2 s, avec son texte déjà blanc (illisible pendant ce temps). Cause : les graphiques lisent les styles de la page avant que la carte devienne foncée, l'animation de couleur des cartes se déclenchait donc. Corrigé : la carte est foncée dès l'affichage (`.ds-now` coupe l'animation un instant). Nutrition et Séance n'avaient pas ce défaut.
- **Tests** : nouveau `dev/testcouleurs.py` (38 contrôles, clair et sombre : la bonne carte foncée sur chaque écran de Progrès, une vraie autre couleur, contraste du texte ≥ 4,5, légende, écrans sans séance, foncée dès l'affichage) ; vu rouge avant chaque correction (24 puis 6 échecs), vert après. `testprogres` mis à jour (il vérifiait l'ancienne maquette « sans carte foncée ») : 54/54. Batterie : `testrecords` 63, `testdesign2` 2618 contrastes (0 sous le seuil), `testsemaine` 42, `testprogresfix` 36, `testhistorique` 29, `testseance2` 61, `testaccueil` 86, `testscenarios` 80/80, `testreglages` 13, `testmodifier` 65, tous les autres verts, tests iPhone 291/291, tsc et eslint OK.
- **Échecs qui dépendent de la date** (pas liés à cette correction : ils échouent aussi sur la version publiée `afa109a`) : `testbloc2fix` « séance renommée : la prochaine séance reste dans l'ordre (alias) » et `testprog2` « jours fixes : jour muscu pour la nutrition, le lendemain repos ». À regarder séparément.
- **iPhone** : la page Progrès de l'app iPhone est la même page web, elle aura donc la correction après publication. Vérification dans le simulateur non faite : l'app de test (Expo Go) ne réagissait plus aux touchers ; vérifié à la place sur le web à la taille d'un iPhone (390 × 844), en clair et en sombre (`dev/shots/progres/couleurs-*.png`).

## 03/12/2026 (nuit) — Publication : bloc 3 (Progrès), branche `sec/mobile`
- **Accord de Vuthy** : « Publie » (03/12), après le rapport de la livraison D et ses planches (`docs/rapports/bloc3-*.png`).
- **`main` avant publication** : `d495f6d` (pour revenir en arrière). Fusion : `integ-2026-12-03` = `origin/main` + `sec/mobile` (9 commits, avance rapide, sans conflit). Publication : `c1e690d`, version `1796338441`, en ligne environ 45 s après l'envoi.
- **Nouveautés en ligne** :
  - Progrès › Exercices en 3 cartes : Records récents, Cette semaine (corps en couleur), Mes exercices ;
  - écran Records : une vraie série par record (« 120 kg × 6 ») avec son type écrit en clair (charge max, reps max, volume max (série)…), groupé par mois ; l'ancienne liste repliée en bas ;
  - fiche exercice › Historique : courbe (1RM estimé, charge max, volume ; 1M · 3M · 1A · Tout), Records personnels, meilleure charge par nombre de reps, séances avec ▲ ＝ ▼ ;
  - écran « Cette semaine » : séries par grand muscle avec la zone 10 à 20 en pointillés, détail de Dos et Épaules, muscles à 0 sur une ligne ;
  - message « 🏆 Nouveau record : charge max ! » (ou reps max…) de la séance, mêmes règles que Progrès ; pilule de repos arrêtée après « Abandonner ».
- **Partie iPhone native** (fiche Historique native, messages de record) : dans `mobile/`, livrée avec l'app iPhone, pas par le site ; la page Progrès de l'app iPhone vient du site et a donc la nouvelle version.
- **Tests avant publication (commit publié, `b3d1088`)** : `testsemaine` 42, `testhistoc` 70, `testrecords` 63, `testprogres` 54, `testprogresfix` 36, `testbloc2fix` 52, `testaccueil` 86, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testdesign2` 2619 contrastes (0 sous le seuil), `testsaisie` 12, `testdisques` 21, `testhistorique` 29, `testcharge` 29, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testmuscu` 15, `testvariante` 14, `testrepos` 17, `testrefus` 15, `testcalories` 5, `testmesure` 158, `testsw` 6, `testmodifier` 65, `testfin` 49, `testcuisine` 28, `testnut` sans erreur, tests iPhone 291/291, tsc et eslint OK ; `testscenarios` 78/80 (les 2 échecs connus : « Copier hier », volume des 7 jours).
- **Vérifications** :
  - version racine avant l'envoi puis site en ligne dans Chrome : version `1796338441`, 0 erreur JS, les 5 onglets, 3 cartes de Progrès, « Cette semaine », Records, tap sur un record → fiche Historique (18/18) ;
  - données d'un utilisateur de l'ancienne version (données d'exemple créées avec la version `1796117820`, puis ouverture de la nouvelle) : aucune donnée perdue ni modifiée, 0 erreur ;
  - dépôt public : aucune clé secrète, rien de `.private/`.
- **Fichiers publiés à la racine** : `index.html`, `sw.js`, `version.json` (icônes, `anatomy/`, `exthumbs/`, manifeste inchangés).
- **Restent à valider par Vuthy** : les choix prudents des livraisons A à D (voir `docs/ETAT.md`, bloc 3).

## 03/12/2026 (nuit) — Bloc 3, livraison D : écran « Cette semaine » (branche `sec/mobile`, non publié) — bloc 3 terminé
- **Demande de Vuthy** : « Oui, livraison D » (écran 5 de la maquette corrigée `maquette-progres-finale-v2.png`, privée : « ‹ Cette semaine », le résumé, le corps en couleur, les séries par muscle avec la zone 10 à 20 en pointillés ; « c'est l'écran Volume par muscle existant : réutilise-le »). Sa réponse avant le code : **comme la maquette** (grands groupes, seulement ceux travaillés, du plus au moins travaillé, détail en petit gris, muscles à 0 sur une seule ligne grise).
- **Fait** (web ; l'iPhone affiche la même page) : une ligne par grand groupe travaillé (« Épaules 11 séries ») avec une barre et deux traits pointillés à 10 et 20 ; sous Dos et Épaules le détail (« largeur 4 · épaisseur 4 ») ; « Pas travaillés cette semaine : … » ; « Repère 10 à 20 séries par muscle (pointillés) · un muscle secondaire compte ½ série. » ; le corps (ici et sur la carte de Progrès) lit les mêmes chiffres que la liste.
- **Rien de perdu** : chaque groupe est une ligne, un détail ou dans la ligne grise ; aucune clé du Store créée, renommée ou supprimée ; tout est recalculé depuis les séances ; `volumeOf` / `weeklyVolume` (coach, IA) inchangés.
- **Relecture indépendante** (3 relecteurs neufs + 3 sceptiques) : 0 grave, 4 défauts confirmés (1 moyen : le corps colorait une partie absente de la liste et une partie à 0 n'apparaissait nulle part ; 3 petits : détail affiché qui ne faisait pas le total, message « Pas encore de série » sous une semaine de cardio, exercice perso « comme » un cardio compté (déjà là avant, laissé et noté)) + 3 anciens tests qui lisaient l'ancien tableau. Tous les autres reproduits d'abord dans `testsemaine.py`, puis corrigés.
- **Tests** : `testsemaine` 42/42 (nouveau), `testprogres` 54/54, `testprogresfix` 36/36, `testhistorique` 29/29, tests iPhone 291/291, tsc et eslint OK ; batterie complète : tout passe sauf les 2 échecs connus de `testscenarios` (« Copier hier », volume des 7 jours).
- **Problèmes rencontrés** : le 1er détail (volume par petit groupe) donnait « Dos 8 séries : largeur 6 · épaisseur 6 » → règle changée (la part de chaque exercice est partagée entre ses parties, le détail fait le total) ; `testscenarios` s'arrêtait en route sur l'ancien tableau (les scénarios suivants ne tournaient plus) → adapté ; sur l'iPhone, la page Progrès suit le thème choisi dans l'app (Profil › Apparence), pas celui du téléphone : thème de test passé en sombre pour la capture, puis remis en clair.
- **iPhone (simulateur, version locale)** : Progrès › Exercices › Détail › : « Épaules 12 séries · avant 3 · latérales 3 · arrière 6 », « Dos 7,5 séries · largeur 4,5 · épaisseur 3 », ligne grise et repère en bas, mode sombre. Captures `dev/shots/progres/d1-d3`, `iphone-15..17` ; planches `docs/rapports/bloc3-D-web.png` et `bloc3-D-iphone.png`.
- **À valider par Vuthy** : voir `docs/ETAT.md` (15 grands groupes, 1 ou ½ série par grand groupe, partage du détail, parties à 0 écrites, couleur du corps, échelle de la barre).

## 03/12/2026 (nuit) — Bloc 3, livraison C : fiche exercice › Historique (branche `sec/mobile`, non publié)
- **Demande de Vuthy** : « Oui, livraison C » (écran 2 de la maquette corrigée `maquette-progres-finale-v2.png`, privée). Ses réponses avant le code : la carte « Record » est **remplacée** par « Records personnels » ; « 6 reps » = la charge la plus lourde pour **6 reps ou plus**. Plan : `docs/superpowers/plans/2026-12-03-bloc3-livraison-C.md`.
- **Fait** (web et iPhone, même contenu) : courbe avec la valeur de la dernière séance en gros et l'évolution (« ↑ » vert, « ↓ » gris), périodes 1M · 3M · 1A · Tout, mesures 1RM estimé · Charge max · Volume, ⓘ qui explique la mesure ; Records personnels (charge max, reps max (série), volume max (série) et (séance), adaptés aux autres types) ; Meilleure charge par nombre de reps (« (vrai 1RM) », « nouveau ») ; les 2 dernières séances puis « Toutes les séances (N) › ». Calculs communs `dev/src/exhist.js` / `mobile/src/data/history.ts`, cas communs `history.cases.json`.
- **Rien de perdu** : aucune clé du Store créée, renommée ou supprimée ; tout est recalculé depuis les séances ; les ▲ ＝ ▼ des séances restent.
- **Relecture indépendante** (8 relecteurs neufs + sceptiques) : 0 grave, 11 défauts confirmés (3 moyens : même exercice deux fois dans une séance compté comme 2 séances ; échauffement comparé aux séries de travail dans ▲ ＝ ▼ sur l'iPhone ; pastilles de période qui sautaient de ligne), tous reproduits par un test puis corrigés ; détail dans `docs/ETAT.md`.
- **Tests** : `testhistoc` 70/70 (nouveau), `testhistorique` 29/29, tests iPhone 291/291, tsc et eslint OK ; batterie complète (31 fichiers de tests web) : tout passe sauf les 2 échecs connus de `testscenarios` (« Copier hier », volume des 7 jours le jeudi soir), sans lien avec ce travail.
- **Problème rencontré** : un de mes nouveaux tests attendait « 2 230 kg » de volume pour la séance où le squat revient deux fois, alors que l'échauffement compte quand « Échauffement dans les stats » est activé (2 830 kg) : c'était le test qui se trompait ; il vérifie maintenant la charge max (105 kg ↑ 5 kg, sans fausse baisse).
- **iPhone (simulateur, version locale)** : Squat barre 129,5 kg ↑ 6,2 kg (3M), Records personnels, 6 et 7 reps « nouveau », Volume 2 100 kg ↑ 200 kg gardé après un aller-retour d'onglet, pastilles immobiles, mode sombre. Captures `dev/shots/progres/c1…c3`, `iphone-11…14`, planches `docs/rapports/bloc3-C-*.png`.
- **À valider par Vuthy** : voir `docs/ETAT.md` (période par défaut, durées des périodes, valeur et évolution, records de tous les temps, lesté / assisté, « Toutes les séances » sur place).

## 03/12/2026 (soir) — Bloc 3 : correction des records dans les livraisons A et B (branche `sec/mobile`, non publié)
- **Demande de Vuthy** : « la partie "Correction du 03/12 au soir" sur les records s'applique aussi aux livraisons A et B déjà faites. Corrige-les avant de passer à C ». Source : maquette corrigée `maquette-progres-finale-v2.png` et `stats-records-comparatif.md` (privés). Ses réponses : « d'après la maquette » ; **reps max = le plus de reps en une série, toutes charges confondues** ; le message de séance **suit les nouveaux records** (web et iPhone).
- **Fait** :
  - un record = **une vraie série** (« 120 kg × 6 ») avec son type **écrit en clair** sous le nom : charge max, 1 rep (vrai 1RM), moins d'aide / sans aide, reps max, volume max (série), durée max, distance max ; plus de pastille 1RM / CHARGE / REPS ni de légende ;
  - Records récents : « charge max · nouveau » / « · il y a N j » ; ligne d'un ami « Karim · Squat » / « charge max · ami » ; Mes exercices : « · 1RM estimé (calculé) » ; écran Records : date seulement dans les groupes de mois (« charge max · 18 nov. ») ;
  - Amis (toujours caché) : « Squat · hier » + la série ; classement avec la bascule **Charge max | 1RM estimé** ; « Change d'exercice ▾ · seulement les amis qui partagent (privé par défaut) » dans la carte ; partage proposé avec le type (`docs/domaines/amis.md` §10) ;
  - règles **communes web / iPhone** (`recordPrior`, `recordKinds`, `recordLabel` dans `measure.js` et `measure.ts`, 19 cas communs) ; message « 🏆 Nouveau record : charge max ! » (ou reps max, volume max (série)…) sur le web et dans l'écran Séance de l'iPhone (le pont envoie les meilleurs d'avant, calculés par une copie testée).
- **Rien de perdu** : aucune clé du Store créée, renommée ou supprimée ; tout est recalculé depuis les séances ; le 1RM estimé reste pour les courbes, Mes exercices, l'ancienne liste repliée et le classement.
- **Tests** : `testrecords` 63/63 (réécrit pour les types), `testprogres` 54/54, `testprogresfix` 36/36 (messages exacts), `testmesure` 158/158, `testseance2` 61/61, tests iPhone 244/244, tsc et eslint OK ; batterie complète : tout passe sauf les 2 échecs connus de `testscenarios` (« Copier hier », volume des 7 jours le jeudi soir).
- **Problème rencontré** : avec les nouveaux types, le message « 🏆 Nouveau record » vient plus souvent et **remplaçait** le message « Superset : enchaîne … » sur le web (un message chasse l'autre ; vu par `testseance2.py`). Corrigé : les deux dans un seul message (« 🏆 Nouveau record : reps max ! · Superset : enchaîne … ») ; l'iPhone n'a pas ce message de superset (pas de conflit).
- **Relecture indépendante** (3 relecteurs neufs + sceptiques) : 1 défaut confirmé (moyen) : la 1re séance après un changement de type de mesure (gainage noté autrefois en reps, puis chronométré) annonçait un record que l'écran Records ne montre pas. Reproduit d'abord, puis corrigé (`recordKindLive` : « jamais la 1re fois » lu sur les séances d'avant seulement, web et iPhone ; le pont envoie à part `prior` et `dayOther`). 6 fausses alertes écartées.
- **iPhone (simulateur, version locale)** : Records récents, écran Records, ancienne liste et messages « 🏆 Nouveau record : volume max (série) ! » (105 × 8 au squat) et « charge max ! » (107,5 × 8, après la correction de la relecture ; pas de message pour une 2ᵉ série identique). Captures `dev/shots/progres/`, planches `docs/rapports/bloc3-B-*.png`.
- **À valider par Vuthy** : voir `docs/ETAT.md` (ordre des types, « sans aide », durée / distance, classement).

## 03/12/2026 — Bloc 3, livraison B : écran Records (branche `sec/mobile`, non publié)
- **Demande de Vuthy** : « Oui, livraison B » (maquette écrans 3 et 4). Ses réponses avant le plan : **une ligne par record** (2 records le même jour sur le même exercice = 2 lignes ; une même série qui bat plusieurs records = 1 ligne) ; l'ancienne liste « meilleure série par exercice » **repliée en bas de « Moi »**. Plan : `docs/superpowers/plans/2026-12-03-bloc3-livraison-B.md`.
- **Fait** (`dev/src/progres.js`, ouvert par « Tous les records › ») :
  - titre « Records », sélecteur **Moi | Amis** seulement si un ami partage un record (règle 3) ;
  - **Moi** : tous les records groupés « Cette semaine » puis par mois ; chaque ligne : exercice (sur 2 lignes au plus), valeur sans « kg », pastille **1RM / CHARGE / REPS** (TEMPS, DISTANCE), date courte ; tap = fiche sur Historique ; légende des pastilles affichées ; « Ma meilleure série par exercice » repliée en bas ;
  - 3 types de records calculés à partir des séances (`recordLog`) : 1RM estimé (règle d'avant), CHARGE (la plus lourde jamais faite), REPS (plus de reps qu'avant à une charge déjà faite) ;
  - le badge 🏆 des séances, la tuile Records de l'Accueil et « Records récents » (avec sa pastille) suivent les mêmes lignes ;
  - **Amis** prêt mais caché (« Derniers records de tes amis », « Classement entre amis » au 1RM, « Change d'exercice », ligne « privé par défaut ») ; 👏 et réglage de partage **non créés** : proposition SQL dans `docs/domaines/amis.md` §10 (ETAT, Décision 11).
- **Rien de perdu** : aucune clé du Store créée, renommée ou supprimée ; tout est recalculé depuis les séances.
- **Relecture indépendante** (4 relecteurs neufs + sceptiques) : 0 grave, 6 défauts confirmés, tous reproduits d'abord dans `dev/testrecords.py` puis corrigés (REPS à une charge jamais faite, REPS caché par le 1RM, noms coupés en 375 px, pastille 1RM pour « 11 reps », et 3 défauts de l'onglet Amis caché) ; petits défauts en plus corrigés (légende, pastille dans « Records récents », `testscenarios.py`) ; détail dans `docs/ETAT.md`.
- **Tests** : nouveau `dev/testrecords.py` 55/55 ; `testprogres` 53/53 et `testprogresfix` 30/30 ouvrent la liste repliée ; `testscenarios` ouvre aussi la liste repliée.
- **Problème rencontré** : la vérification « volume des 7 jours : Quadriceps > 0 » de `testscenarios.py` échoue le jeudi soir (les séances « Jambes » de démo sont le jeudi : celle de la semaine d'avant sort de la fenêtre de 7 × 24 h après son heure) ; elle ne dépend pas de ce travail (elle échoue aussi avant la livraison B, à la même heure).
- **iPhone (simulateur, version locale)** : Records récents avec pastille, écran Records (noms sur 2 lignes, légende « 1RM » seule avec les données de démo), liste repliée qui s'ouvre. Captures `dev/shots/progres/b1…b5`, `iphone-6…8`, planches `docs/rapports/bloc3-B-*.png`.

## 03/12/2026 — Bloc 3, livraison A : Progrès › Exercices en 3 cartes (branche `sec/mobile`, non publié)
- **Demande de Vuthy** (03/12, message préparé avec le centre de contrôle, maquette privée validée) : l'onglet Progrès › Exercices n'a plus que 3 cartes ; le reste à un tap. Ses réponses avant le plan : semaine = lundi → aujourd'hui, comparée aux mêmes jours de la semaine d'avant ; corps : beaucoup = 10 séries ou plus, un peu = 1 à 9, rien = 0 ; anciennes cartes rangées derrière les liens.
- **Fait** (nouveau fichier `dev/src/progres.js`) :
  - **Records récents** : 3 derniers records (un par exercice, même règle que la fiche d'une séance), « NOUVEAU » si de la dernière séance, sinon « il y a N j » ; ligne d'un ami prête mais invisible tant qu'Amis n'est pas actif et qu'aucun ami ne partage de record ;
  - **Cette semaine** : « N séances · N séries », « ↑ % » vert ou « ↓ % » gris (jamais rouge), corps 3D coloré par groupe (nouveaux jetons `--vol-hi/mid/lo`, clair et sombre) ;
  - **Mes exercices** : les 3 plus faits, 1RM estimé ou meilleure série, mini-courbe ; tap = fiche de l'exercice sur Historique ;
  - **derrière les liens** : « Tous les records › » (ancienne carte Records), « Détail › » (ancien tableau de volume, calculé maintenant sur la semaine), « Tous mes exercices › » (liste avec recherche sans accents + ancienne courbe « Progression par exercice ») ; le bouton Progrès de la barre du bas ramène toujours à l'écran principal.
- **Rien de perdu** : aucune clé du Store créée, renommée ou supprimée ; tout est recalculé depuis les séances. `weeklyVolume` garde son résultat (il passe par le nouveau `volumeOf`) ; `workoutRecords` lit le poids du corps une fois (même résultat, plus rapide).
- **Vérification 2 (pilule de repos après « Abandonner »)** : corrigée sur le web (`cancelWok` appelle `restStop()`) et alignée dans le pont iPhone ; l'écran Séance natif était déjà bon.
- **Vérifications 1 et 3 (rapport seulement)** : données personnelles en dur (~15 endroits) et « séries prévues = 3 » (pas partout) : détail et propositions dans `docs/ETAT.md`, Décisions 9 et 10.
- **Relecture indépendante** (4 relecteurs neufs, chaque défaut revérifié par un sceptique) : 0 grave, 10 petits défauts confirmés (dont 2 déjà là avant), 4 fausses alertes écartées. Tous reproduits d'abord dans `dev/testprogresfix.py` (le test échouait), puis corrigés :
  - « Mes exercices » d'un exercice noté à 0 kg montrait les reps de la 1re série, pas la meilleure ;
  - le message « 🏆 Nouveau record » en séance (web **et** iPhone) annonçait un record à égalité de 1RM estimé (80 × 5 après 70 × 10) ou en oubliant le réglage « Échauffement dans les stats », record ensuite compté nulle part (déjà là avant) ;
  - « Tous les records › » et la courbe de « Tous mes exercices › » comptaient la séance en cours, contrairement aux cartes et à la fiche (3 chiffres différents) ;
  - glisser vers la droite dans un sous-écran menait à l'onglet Séance (c'est maintenant le retour) ; revenir sur Progrès en glissant rouvrait le sous-écran sans les onglets ;
  - lignes impossibles à ouvrir au clavier (Entrée / Espace, app Mac) ;
  - le menu « Progression par exercice » ne changeait la courbe qu'après un clic ailleurs (déjà là avant) ;
  - tableau « Détail » : barres rouges pour un volume faible, presque toutes rouges en début de semaine → mêmes couleurs que le corps ;
  - « un peu » et « rien » trop proches sur le corps (contraste 2,2 à 2,6:1) → nouveau bleu `#768AAA` (au moins 3:1 avec ses voisins, clair et sombre).
- **Contre-vérification des corrections** (2 relecteurs neufs + 2 sceptiques ; la 1re tentative s'était arrêtée sur la limite d'utilisation) : les 10 corrections tiennent, sans régression. 5 petits défauts de plus, tous jugés mineurs et presque tous déjà là avant :
  - **corrigés** (tests d'abord : `testprogresfix.py` 30/30, `measure.test.ts` et `history.test.ts`) :
    - « 🏆 Nouveau record » répété à chaque série à la nouvelle charge (105 × 5 trois fois = 3 messages) : les séries déjà notées dans la séance comptent maintenant (web et iPhone) ;
    - au passage, 2 cas rares suivent aussi la règle de Progrès : un exercice noté avant seulement à 0 kg, et l'échauffement quand « Échauffement dans les stats » est allumé (iPhone : le pont transmet `best: null` la 1re fois et `wuStats`) ;
    - exercice noté à 0 kg : « Tous les records » et la fiche (web et iPhone) prennent la série avec le plus de reps, comme « Mes exercices » ;
    - glisser « retour » pendant la recherche de « Tous mes exercices » (clavier ouvert) ne faisait rien jusqu'au tap suivant : le clavier se ferme et l'écran change tout de suite ;
  - **laissé tel quel (à valider)** : sur le corps 3D, l'éclairage rapproche les 3 teintes (environ 2,4 à 2,8:1 mesurés sur l'image, 3:1 en couleur pure). Avec cet éclairage, l'écart entre la teinte la plus foncée et la plus claire est d'environ 6,9:1 : 3:1 sur les 2 paires (9:1 au total) n'est pas atteignable sans toucher à l'éclairage du corps. Les 3 niveaux restent distinguables, la légende est à côté et « Détail › » donne les chiffres.
- **Problème rencontré** : une fonction `weekSummary` du nouveau fichier portait le même nom qu'une fonction du coach IA (`ui.js`) et l'écrasait sans erreur ; vue par `testmesure.py`, renommée `pgWeekSummary`.
- **Tests** : nouveau `dev/testprogres.py` 53/53 et `dev/testprogresfix.py` 30/30 ; tests adaptés sans rien retirer : `testhistorique` (3 cartes puis chaque sous-écran), `testscenarios` (records, volume et courbe dans les sous-écrans), `testmesure` (« 51 s », « Meilleur temps »). Batterie complète après les corrections : tout OK sauf « Copier hier » (connu, `testscenarios` 79/80) ; iPhone : tests node 197/197, tsc et eslint OK ; contrastes `testdesign2` 2619, 0 sous le seuil. Captures `dev/shots/progres/`, planches `docs/rapports/bloc3-A-*.png`.
- **iPhone (simulateur, version locale, après les corrections)** : 3 cartes aux nouvelles couleurs, fiche sur Historique, « Tous mes exercices », retour par la barre du bas et en glissant vers la droite depuis un sous-écran ; dans une séance de test, « 🏆 Nouveau record » ne s'affiche qu'une fois (65 × 8 puis 65 × 8 : un seul message ; 70 × 8 : message).

## 01/12/2026 — Publication : bloc 2 (navigation, Accueil, programmes, séance avancée), branche `sec/mobile`
- **Accord de Vuthy** : « Publie » (01/12), après le rapport final du bloc 2 et ses 7 planches (`docs/rapports/bloc2-*.png`).
- **`main` avant publication** : `1a68ac9` (pour revenir en arrière). Fusion : `integ-2026-12-01` = `origin/main` + `sec/mobile` (13 commits, avance rapide, sans conflit). Publication : `6904df5`, version `1796117820`.
- **Nouveautés en ligne** :
  - barre Accueil · Nutrition · Séance · Progrès · Explorer ; Cuisine dans Nutrition (« Journal | Cuisine ») ; Accueil « Aujourd'hui » ; Explorer ; page Amis vide (en attente de l'activation des comptes) ;
  - programmes : catalogue de 4, Mes programmes, fiche, « Modifier le programme », série par série, réglages avancés, prochaine séance dans l'ordre ;
  - séance : pause, « Corriger la durée », supersets, séries pas cochées dans « Terminer la séance ? », menu ⋯, fermeture automatique après 5 h sans activité ;
  - Profil › Réglages muscu.
- **Restent à valider par Vuthy** (choix prudents faits pendant le travail autonome) : catalogue, décharge, « Progressif », fermeture auto, « Les garder pour la prochaine fois » par défaut, Explorer sans « populaires », séries prévues quand le programme ne dit rien, durée estimée.
- **Tests avant publication (branche fusionnée)** : `testbloc2fix` 52, `testaccueil` 86, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testcuisine` 28, `testnut` sans erreur, `testdesign2` 2619 contrastes (0 sous le seuil), `testsaisie` 12, `testdisques` 21, `testhistorique` 26/27 (« bloqué au mois en cours », échoue le 1er du mois, connu), `testcharge` 29, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testmuscu` 15, `testvariante` 14, `testrepos` 17, `testrefus` 15, `testcalories` 5, `testmesure` 130, `testsw` 6, `testmodifier` 65, `testfin` 49, `testscenarios` 77/78 (« Copier hier », connu) ; iPhone 193/193, tsc / eslint propres ; copie à publier ouverte dans Chrome : 0 erreur JS, 5 onglets.
- **Vérifications après publication (3 vérificateurs indépendants)** :
  - site en ligne dans Chrome : version `1796117820`, 0 erreur JS, 5 onglets, Journal | Cuisine, Explorer et les 4 programmes, séance (série, menu ⋯, Abandonner), Réglages muscu ;
  - données d'un utilisateur de l'ancienne version (profil, 3 séances, journal, frigo, réglages) : rien de perdu ni de modifié à l'ouverture de la nouvelle version, « Mon programme » = le programme d'avant, « Dernière fois » = les séries d'avant ; aller-retour vers un programme du catalogue sans perte ;
  - dépôt public : aucune clé secrète, rien de `.private/`, seule la clé publique « anon » de Supabase.
- **App iPhone (simulateur, sur le site publié)** : Accueil, onglet Séance natif (« Mon programme », prochaine séance), séance fermée toute seule après 5 h avec « Annuler / OK », séance en cours, menu ⋯ à 4 choix.
- **Relevé pendant les vérifications (déjà là avant cette publication)** : la pilule de repos continue après « Abandonner la séance » ; des données personnelles écrites en dur dans le code et 3 captures de tests (voir `docs/ETAT.md`, Bugs connus).
- **Fichiers publiés à la racine** : `index.html`, `sw.js`, `version.json` (icônes, `anatomy/`, `exthumbs/` inchangés).

## 01/12/2026 — Bloc 2 : relecture complète des 4 livraisons et corrections (branche `sec/mobile`, non publié)
- **Relecture complète** (7 relecteurs neufs, chaque point revérifié par un autre) : 40 défauts confirmés (1 grave, 27 importants, 12 petits) + 17 petits non vérifiés. Chacun reproduit d'abord dans `dev/testbloc2fix.py` (le test échouait), puis corrigé.
- **Grave** : disques de 0,5 et 1 kg (Réglages muscu) → la séance plantait (dessin de la barre, web et iPhone).
- **Séries à rattraper (« Les garder pour la prochaine fois »)** refaites : gardées dans la séance terminée (`carryOut`), jamais dans le document programme (plus de conflit entre l'iPhone et le Mac) ; seulement les séries du plan de base (plus d'accumulation) ; retrouvées après « ma version » ou une séance renommée ; une séance abandonnée ne les perd pas.
- **Séance** : fermeture auto d'une séance oubliée sans série = retirée comme « Abandonner » (plus de fausse séance faite) ; une pause acceptée reste enlevée à la fermeture ; « Je continue » tient pour tout le trou (une note ne refait pas proposer la pause) ; « Séance légère : non » l'emporte sur une décharge ; le remplaçant d'un exercice garde son superset ; séries prévues = celles réglées, sinon celles de la dernière fois, sinon 3 (même nombre partout) ; la pilule de repos passe en haut quand une fenêtre est ouverte (« Terminer et garder » n'est plus caché).
- **Programmes** : superset dans « Modifier le programme › exercice » ; « Créer + » dans « Ajouter un exercice » de Modifier ; exercices écartés ou supprimés qui ne reviennent plus en changeant de programme ; remplacement gardé = séries, reps, repos, série par série et superset suivent ; fiche du catalogue ouverte depuis Explorer = la copie déjà dans Mes programmes ; séance renommée = garde sa place dans l'ordre ; même durée estimée sur la fiche et dans Séance (séries × (repos + 40 s) + 1 min par exercice + 5 min d'échauffement : catalogue ~50 / 45 / 55 / 40 min) ; « fait hier » en jours du calendrier ; glisser une ligne de Mes programmes montre « ✓ Rendre actif » / « Retirer », et la question « Retirer ? » apparaît sous les yeux.
- **Accueil / Explorer** : carte des calories et recettes d'Explorer = aujourd'hui (pas le jour ouvert dans le Journal) ; « Semaine x / N » = jours du programme actif.
- **iPhone** : cloche de fin de repos synchronisée sur tous les onglets sans écraser « vibration seule » ; l'app ne montre que les boutons que l'app web en ligne sait faire (`vm.caps`) ; message de fin avec les calories après « Les marquer faites ».
- **Relecture des corrections (relecteur neuf)** : 1 grave — l'iPhone réécrivait tout seul le profil au démarrage quand la cloche n'avait jamais été choisie (un téléphone neuf pouvait écraser taille, poids et objectif du compte) ; corrigé : le profil n'est écrit que quand on touche la cloche. 1 important — un exercice remplacé après 2 séries donnait tout le plan au remplaçant (fausses « séries pas cochées ») ; corrigé. 6 petits corrigés (« Séries − » bloqué si la dernière fois > 10 séries, ancien nom de séance réutilisé, refus de renommage visible, « Séance légère » limitée à la séance, carte de décharge = même nombre, synchro de la cloche sans redessiner toute l'app). Reste à valider : séries prévues = celles de la dernière fois quand le programme ne dit rien (voir ETAT).
- **Tests** : `testbloc2fix.py` 52/52 (nouveau) ; `testaccueil` 86, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testmodifier` 65, `testfin` 49, `testmesure` 130, Cuisine 28, saisie 12, disques 21, charge 29, perso 44, ajout 36, catalogue 30, recherche 27, muscu 15, variantes 14, repos 17, refus 15, calories 5, sw 6, design (contrastes) 2619 — tout OK ; scénarios 77/78 (« Copier hier », connu) ; `testhistorique` 26/27 (« bloqué au mois en cours », le 1er du mois, aussi sur `main`) ; iPhone : 193 tests node, tsc, eslint OK ; simulateur sur la version locale (menu ⋯, durée, « Je continue », « Série 1/3 »).
- **Rangé** : un lien qui pointait sur lui-même (`mobile/assets/exthumbs/exthumbs`, créé par erreur pendant les tests du matin, jamais commité) faisait boucler la construction de l'app (213 Mo copiés en trop dans `dev/dist`) ; déplacé hors du projet (rien supprimé).
- **Tests adaptés au nouveau comportement** : repère « Série 1/3 » (saisie), « fin immédiate » seulement si toutes les séries prévues sont faites (fin), durée du catalogue calculée (programmes), séries à rattraper dans la séance terminée (séance).

## 01/12/2026 — Bloc 2, livraisons C et D : séance avancée, Réglages muscu (branche `sec/mobile`, non publié)
- **C (web + iPhone)** : pause (durée « N min ▾ » → Mettre en pause / Corriger la durée ; proposée après 15 min sans série, jamais toute seule ; bandeau « Séance en pause » + Reprendre ; noter une série reprend ; durée finale sans les pauses) ; supersets (lier à un exercice de la séance, repos après le dernier, question de fin) ; séries pas cochées dans « Terminer la séance ? » (marquer faites / retirer / garder pour la prochaine fois) ; menu ⋯ (pause, note de séance, réglages de cette séance, abandonner).
- **Fermeture automatique à 5 h** : décidée le 29/11 mais jamais codée ; faite maintenant, avec « Annuler » (règle pour une séance en pause à valider).
- **D (web, réglages utilisés aussi par l'iPhone)** : Profil › Réglages muscu (plus petit disque, unités, échauffement dans les stats, écran allumé, fin du repos = la cloche, fermeture auto).
- **Corrigé au passage** : « Ressemble à… › Autre… » de l'exercice perso (une ligne coupée par un commentaire depuis la livraison 3a).
- **Relectures (relecteurs neufs)** : A (3 importants + 6 petits), B (1 grave + 7 importants + 5 petits), C (1 grave + 7 importants + petits) — tous corrigés avec un test qui échouait avant. Le plus grave : en B, ré-ajouter un programme du catalogue écrasait « ma version » ; en C, changer la date d'une séance (noter une séance passée) la fermait aussitôt comme « oubliée ». Trouvé en plus par les tests : la pilule de repos cachait « Terminer la séance » tout en bas de la page.
- **Tests** : `testseance2.py` 61/61, `testprog2.py` 85/85, `testaccueil.py` 86/86, `testreglages.py` 13/13, scénarios 77/78 (« Copier hier », connu), tous les autres tests de l'app OK (`testhistorique` : « bloqué au mois en cours » échoue le 1er du mois, déjà sur `main`) ; iPhone tsc / eslint propres, 193 tests node, simulateur (captures 22* à 24*).

## 01/12/2026 — Bloc 2, livraison B : programmes (branche `sec/mobile`, non publié)
- **Fait (web ; iPhone : onglet Séance natif, pages programmes web dans l'app)** : catalogue de 4 programmes (à valider), Mes programmes (option 1 sans favoris : actif en haut, autres par dernière utilisation, « Activer », glisser → / ←, 📁 Mes créations, « Supprimer pour de bon… »), fiche (sans graphique du cycle), Modifier le programme (nom, jours, séances ≡ ⊖ ＋, exercices ≡ ⊖ ＋, séries, reps visées, repos, variante, série par série), réglages avancés repliés (RIR, décharge toutes les N semaines, reps fixes / progressives, échauffement auto, jours fixes) ; l'onglet Séance propose la prochaine séance dans l'ordre avec « Changer de séance ».
- **Données** : `templates` reste le programme actif ; liste dans `program.progs` créée à la première action, avec copie de sécurité `migr2` ; « Mon programme » = ton programme actuel, sans rien perdre (vérifié : séances et exercices identiques après aller-retour).
- **À valider par Vuthy** : liste du catalogue, valeurs de décharge (moitié des séries, mêmes charges), règle « Progressif » (+2, +1, 0, −1 rep sur 4 semaines).
- **Tests** : `testprog2.py` 70/70 ; `testaccueil.py` 86/86 (dont 7 corrections de la relecture de A) ; iPhone tsc / eslint propres, simulateur (captures 23*).

## 01/12/2026 — Bloc 2, livraison A : barre, Accueil « Aujourd'hui », page Amis, Explorer (branche `sec/mobile`, non publié)
- **Demande de Vuthy** (message du bloc 2, maquettes `accueil-valide` et `accueil-scanner-finir`, décisions du 30/11) ; exécuté sans arrêt entre les livraisons (« passe tout seul à toutes les étapes », 01/12).
- **Fait (web, et dans l'app iPhone)** :
  - barre **Accueil · Nutrition · Séance · Progrès · Explorer** ; plus de Scanner au centre ni d'onglet Cuisine ; le point « • » reste sur Séance ;
  - Nutrition = sélecteur **« Journal | Cuisine »** (la Cuisine entière : Frigo 3D large, Recettes, Plan, Courses, budget) ; il retient le dernier côté ; anciens liens « Cuisine » → côté Cuisine ;
  - **Accueil « Aujourd'hui »** : carte calories en grand (restantes, anneau, P/G/L, prochain repas + « ＋ Noter », bouton scanner), ligne séance (prochaine dans l'ordre + Commencer / Reprendre / Séance faite ✓ / Repos · prochaine séance demain), « N aliments à finir vite » seulement s'il y en a, 3 chiffres (poids, semaine, records) ; les 4 tuiles disparaissent ;
  - **Explorer** : recherche, Programmes (« Fait pour moi » = générateur), Recettes (les tiennes, les plus mangées d'abord) ; pas de rangée Diètes (aucune n'existe) ; lien « 👥 Amis › » ;
  - **page Amis** : état vide honnête tant que les Amis ne sont pas activés ; tout est prêt pour `friends.js` (cartes, filtres, Copier), testé avec de faux amis dans le test seulement ;
  - iPhone : Journal natif avec la même commande « Journal | Cuisine » ; « ＋ Noter » ouvre l'écran natif « Ajouter » sur le bon repas ; le scanner de la carte ouvre le scanner natif.
- **Pas fusionné** : `sec/amis` (108 commits de retard, serveur non installé, pas de flux de partages).
- **Tests** : `testaccueil.py` 77/77 ; scénarios 77/78 (« Copier hier », connu) ; Cuisine 28/28 ; testnut2, saisie, modifier 65, fin 49, catalogue 30, perso 44, ajout 36, sw 6 OK ; `testhistorique` « › bloqué au mois en cours » échoue aussi sur `main` (le 1er du mois) ; iPhone tsc / eslint propres, 192/192 ; simulateur sur la version locale (`EXPO_PUBLIC_WEB_URL`) avec les données d'exemple.

## 30/11/2026 (soir) — Publication : bloc « Exercices » livraisons 4 et 5, branche `sec/mobile`
- **Accord de Vuthy** : « Oui, publie » (30/11, soir), après les captures `mobile/shots/20-modifier-seance*.png` et `21-question-fin*.png`.
- **`main` avant publication** : `5311388` (pour revenir en arrière). Fusion : `integ-2026-11-30-soir` = `origin/main` + `sec/mobile` (14 commits, avance rapide, sans conflit). Publication : `fb6f53b`, version `1796075888`.
- **Nouveautés en ligne** : « Modifier » à côté du titre de la séance (≡ glisser, « − » retirer avec confirmation et séries gardées, « + » ajouter, OK) ; « Terminer la séance ? » en une seule fenêtre (« Changé aujourd'hui », « Terminer et garder » / « Terminer, juste aujourd'hui », « Continuer la séance ») ; la case « Garder pour mes prochaines séances » des variantes est remplacée par cette question.
- **Tests sur la version publiée** : `testfin` 49, `testmodifier` 65, `testmesure` 130, `testsaisie` 12, `testdisques` 21, `testhistorique` 27, `testcharge` 29, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testmuscu` 15, `testvariante` 14, `testrepos` 17, `testrefus` 15, `testcalories` 5, `testsw` 6, `testscenarios` 77/78 (« Copier hier », connu) ; site en ligne ouvert dans Chrome : 0 erreur JS, 5 onglets, fonctions des livraisons 4 et 5 présentes.
- **Fichiers publiés à la racine** : `index.html`, `sw.js`, `version.json` (photos `exthumbs/`, icônes et `anatomy/` inchangés).
- **App iPhone** : elle lit maintenant le moteur publié avec les livraisons 4 et 5 ; ses copies dans le pont (`edit-inject`, `end-inject`) ne s'activent plus.

## 30/11/2026 — Bloc « Exercices », livraison 5 : question de fin de séance (branche `sec/mobile`, non publié) — bloc terminé
- **Choix de Vuthy (maquette du 30/11, option B)** : une seule fenêtre « Terminer la séance ? » avec ce qui a changé et deux boutons ; écartées : deux questions à la suite (A), question sur un écran de fin (C).
- **Fait (iPhone + web)** :
  - « Changé aujourd'hui » : « + » ajouté, « − » retiré (avec « Modifier » ou « Juste le retirer »), « ⇄ A → B » variante ou remplaçant, « Ordre changé » ;
  - « Terminer et garder » met à jour le modèle de la séance ; « Terminer, juste aujourd'hui » ne touche à rien ; « Continuer la séance » ferme ;
  - pas de question pour une Séance libre, ni pour les poids et reps ; sans changement, fin comme avant ;
  - la case « Garder pour mes prochaines séances » des variantes est remplacée par une phrase qui annonce la question de fin.
- **Code** : `dev/src/seanceend.js` (règle, cas partagés), `liveChanges` / `finishLive` (`program.js`), copie `mobile/src/data/end-inject.ts`, fenêtre `mobile/src/screens/terminer/`.
- **Relecture finale** : 2 corrections (retour à l'exercice d'origine, exercice perso supprimé), chacune avec un test qui échouait avant.
- **Tests** : `testfin.py` 37/37 (+ écran), iPhone 192/192, tsc / eslint propres, tous les autres tests web OK (scénarios 77/78 : « Copier hier », connu).

## 30/11/2026 — Bloc « Exercices », livraison 4 : « Modifier » la séance en cours (branche `sec/mobile`, non publié)
- **Choix de Vuthy (maquette B, 29/11)** : « Modifier » à côté du titre → liste compacte ≡ − + OK ; retirer toujours confirmé ; aucun bouton de plus sur les cartes.
- **Fait (iPhone + web)** :
  - liste « Modifier la séance » : glisser ≡ (iPhone : liste d'édition d'iOS ; web : souris ou doigt), « − » avec confirmation (« Retirer Curl Bayesian ? Tes 2 séries faites restent notées. »), ✓ pour un exercice terminé (déplaçable, sans « − »), « + Ajouter un exercice », « OK » ;
  - retiré avec des séries = caché, séries enregistrées à « Terminer » ; sans série = quitte la séance ; remis = revient avec ses séries ; son chrono s'arrête sans rien noter ;
  - fiche web : « Retirer » passe par la même confirmation (avant : l'exercice et ses séries étaient effacés) ; « ↑ Monter » saute les exercices retirés ;
  - iPhone : un double toucher sur « Modifier », « + Ajouter un exercice » ou « OK » n'ouvre / ne ferme qu'une fois (bug trouvé au simulateur, existait aussi pour « + Ajouter » depuis la livraison 2).
- **Code** : `dev/src/seanceedit.js` + `mobile/src/data/seance-edit.ts` (mêmes cas), moteur `setLiveOrder` / `removeExLive` / `livePlacesChanged` (`program.js`), copie pour le moteur publié `mobile/src/data/edit-inject.ts` (testée dans Node), écran `mobile/src/screens/modifier-seance/`.
- **Relecture finale** : 3 corrections (correction de série ouverte, Salle 3D, glisser pendant la synchro), chacune avec un test qui échouait avant.
- **Tests** : `testmodifier.py` 65/65, iPhone 168/168, tsc / eslint propres, tous les autres tests web OK (scénarios 77/78 : « Copier hier », connu). Simulateur clair / sombre vérifié.

## 30/11/2026 — Publication : séance améliorée + bloc « Exercices » (livraisons 1 à 3b), branche `sec/mobile`
- **Accord de Vuthy** : « Oui, publie » (30/11), puis « Oui, tout » après avoir vu la liste complète ci-dessous et les captures (`dev/shots/publication-30-11-*.png`).
- **`main` avant publication** : `1c95e1a` (pour revenir en arrière). Fusion : `integ-2026-11-30` = `main` + `sec/mobile`, sans conflit. Version en ligne : `1796063988` (commit `8d68964`).
- **Nouveautés de l'app web** (toutes faites et validées sur `sec/mobile` entre le 28 et le 30/11) :
  - séance : repère « Série 2 · la dernière fois 80 × 8 », tap sur une série pour la corriger, note d'exercice qui revient ; ▲ ＝ ▼ par rapport à la fois d'avant ; variantes qui se prennent toutes (« Garder ») ; refus 🚫 ;
  - calculateur de disques (barre droite, EZ, Smith ; poids des barres dans Profil → Séance) ;
  - minuteur de repos : durée de base par exercice dans la fiche (gros 2:30, petits 1:45, échauffement 1:00) ;
  - charge conseillée en pastille « ▲ Objectif 12,5 kg × 6+ » et « Reps visées » par exercice ;
  - fiche exercice à 2 onglets Exercice / Historique (record, courbe, toutes les séances) ; Progrès à 3 onglets Corps / Exercices / Séances ; liste « Historique » de l'onglet Séance retirée (choix A de Vuthy, tout est dans Progrès → Séances) ;
  - bloc Exercices : catalogue de 768 exercices (noms et consignes en français, 873 vignettes hors ligne dans `exthumbs/`), « Ajouter un exercice » (recherche + Muscle), exercice perso (« Ressemble à… »), types de mesure (reps seules, lesté, assisté, durée avec chrono, distance).
- **Tests sur la version publiée** : `testscenarios` 77/78 (« Copier hier », bug connu, échoue aussi sur l'ancienne version), `testmesure` 130, `testsaisie` 12, `testdisques` 21, `testhistorique` 27, `testcharge` 29, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testmuscu` 15, `testvariante` 14, `testrepos` 17, `testrefus` 15, `testcalories` 5, `testsw` 6, `testviewer` 14, `testdesign2` 2393 contrastes (0 sous le seuil) ; iPhone 142/142, tsc et eslint propres ; version publiée ouverte dans Chrome : 0 erreur JS, 5 onglets, 808 exercices, vignettes servies.
- **Fichiers publiés à la racine** : `index.html`, `sw.js`, `version.json`, `exthumbs/` (nouveau). Icônes et `anatomy/` inchangés (logo identique).
- **App iPhone** : elle lit l'app web publiée ; ses copies dans le pont restent (elles ne s'activent que si une fonction manque).

## 30/11/2026 — Bloc « Exercices », livraison 3b : types de mesure en séance (branche `sec/mobile`, non publié)
- **Choix de Vuthy (maquettes du 30/11)** : option B, les champs de la carte changent selon « Ce que je note », avec un chrono dans la carte pour la durée.
- **Fait (iPhone + web)** :
  - reps seules (un champ), lesté « Lest +kg » (« +10 kg × 8 »), assisté « Aide −kg » (« Aide 20 kg × 8 »), distance km + min (« 2,5 km · 12:30 »), durée « Durée (s) » ;
  - chrono : « ▶ Lancer le chrono » → compteur (vert et vibration une fois l'objectif passé) → « Arrêter et noter » (le repos démarre) ou « Annuler » ; « Noter 45 s sans chrono » ; le chrono continue quand on ouvre la fiche ;
  - appliqué au catalogue (gainage = durée, pompes = reps seules, rameur = distance), à nos tractions et dips (lesté) et à leurs variantes (assistées = assisté, machine = poids × reps) ;
  - « Dernière fois », ▲＝▼ et résumé, record, courbe de l'historique, charge conseillée (gainage : meilleur temps + 5 s ; assisté : un cran d'aide en moins), détail de séance et Progrès du web suivent le type ;
  - fourchette « Reps visées » cachée pour la durée et la distance.
  - Idée Hevy / Strong (minuteur dans la série), en mieux : rien à taper pendant un gainage, objectif affiché.
- **Code** : `dev/src/measure.js` + `mobile/src/data/measure.ts` (mêmes cas `measure.cases.json`), `mtOf` (`program.js`, copie dans le pont), chrono iPhone `mobile/src/data/chrono.ts`.
- **Tests** :
  - `testmesure.py` 117/117 (module 66, moteur 21, écran 30) ;
  - iPhone node 134/134, tsc et eslint propres ;
  - non-régression web : saisie 12/12, historique 27/27, charge 29/29, perso 44/44, ajout 36/36, catalogue 30/30, muscu, variantes, refus, repos, disques OK ; scénarios 77/78 (échec connu « Copier hier »).
- **Simulateur (clair + sombre)** : chrono 0:08 → 0:35 vert, survit à la fiche, « Arrêter et noter » → « 39 s » + repos, « Noter sans chrono », « Annuler » ; tractions « +5 kg × 8 » ; séance suivante : « Dernière fois 39 s · 39 s », « Objectif 44 s » ; fiche → Historique « Record 39 s », « Meilleur temps ».
- **Pas encore** : les séries en durée / distance ne comptent pas dans les calories.
- Captures `mobile/shots/19-types-de-mesure.png` (iPhone) et `19b-types-de-mesure-web.png`.
- **Relecture finale** (relecteur neuf, verdict « oui, avec corrections » ; il a aussi rejoué le pont iPhone contre l'ancienne app web en ligne : OK). 8 corrections, chacune avec un test qui échouait avant :
  - pompes (reps seules) au-dessus de la fourchette : pré-rempli à +1 rep au lieu de retomber au bas ;
  - « Objectif aide 0 kg » → « Objectif sans aide » ;
  - distance sans temps la fois d'avant : ＝ au lieu de ▼ ;
  - le chrono suit l'exercice (avant : la place de la carte, il pouvait noter sur un autre exercice si on montait / retirait un exercice) ;
  - anciennes séries notées en kg × reps sur un exercice devenu « durée » : affichées telles quelles, plus de « 0 s » ni « Objectif 5 s » ;
  - résumé de la semaine envoyé au coach IA : « 45 s » au lieu de « 0kg×0 » ;
  - légende de la courbe de Progrès selon le type ;
  - les étirements chronométrés ne comptent plus dans la fatigue des muscles (défaut d'avant, rendu facile par la 3b).
- **Noté pour plus tard** : poids du corps relu à chaque comparaison (lenteur possible avec beaucoup de données) ; durée vidée → bouton « Noter sans chrono » sans effet sur l'iPhone ; test automatique du pont contre l'ancienne app web.

## 30/11/2026 — Bloc « Exercices », livraison 3a : exercice perso (branche `sec/mobile`, non publié)
- **Maquettes montrées avant de coder.** Choix de Vuthy :
  - carte de séance pour les autres mesures = B (champs adaptés + chrono pour la durée), pour la 3b ;
  - muscle principal = B (proposé d'après le nom).
  - Ses 6 petits choix validés (deux temps 3a / 3b, « Créer + » en haut, Plus d'options replié, photo sur l'appareil, Modifier / Supprimer dans la fiche, variantes du modèle).
- **Fait (iPhone + web)** :
  - « Créer + » (nom pré-rempli par la recherche) ;
  - proposition « Ressemble à … ? Oui / Autre… / Non » ;
  - modèle repris : mannequin animé, muscles, variantes, repos (1:45 vérifié), type de mesure ;
  - « Non » → muscle principal sur la silhouette ;
  - matériel ;
  - « Plus d'options » : muscles secondaires, ce que je note, photo / vidéo sur l'appareil, note ;
  - fiche : Modifier / Supprimer.
  - Idées : Hevy (exercice perso avec photo / vidéo), StrengthLog (illimité). En mieux : la proposition d'après le nom, vue dans aucune app testée.
- **Trouvé au simulateur et corrigé** :
  - « Rotation Panatta » proposait « Élévation latérale Panatta » (même marque). Un mot d'appui doit maintenant être un mot connu des exercices.
  - La silhouette était presque invisible en mode sombre (défaut de la livraison 2), sur l'iPhone et le web.
- **Tests** :
  - `testperso.py` 30/30 ;
  - recherche et proposition 27/27 (web), 26/26 (iPhone, 59 tests au total) ;
  - ajout 36/36, catalogue 30/30, muscu, variantes, refus, charge, historique, disques, repos, saisie, visionneuse : OK ;
  - scénarios 77/78 (échec connu « Copier hier »).
- **Autorisations iPhone** : galerie (nouvelle, phrase claire) ; caméra pour le scanner seulement ; pas de micro.
- **Pas vérifié** : choisir une vraie photo ou vidéo dans la galerie (le simulateur n'en a pas) → à essayer sur l'iPhone.
- Capture `mobile/shots/18-exercice-perso.png`.
- **Relecture finale** (relecteur neuf, verdict « oui, avec corrections ») : 9 corrections, chacune testée.
  - Modèle = un exercice perso ou une variante : on remonte au vrai modèle (mannequin, variantes), jamais de boucle. Une boucle venue d'un autre appareil ne fait plus planter la fiche.
  - Supprimer : l'exercice disparaît aussi de « Pas envie », du générateur et des programmes.
  - Web : « Autre… » abandonné ne détourne plus l'ajout suivant.
  - Web : pas de Modifier / Supprimer sur une variante.
  - Mesure du modèle reprise si on n'y touche pas.
  - Renommer ne change plus les muscles secondaires.
  - iPhone :
    - la photo est retrouvée après une mise à jour de l'app (on garde le nom du fichier, pas le chemin) ;
    - pas de cadre vide si elle manque ;
    - pas de « Modifier » sur un exercice supprimé.

## 30/11/2026 — Bloc « Exercices », livraison 2 : écran « Ajouter un exercice » (branche `sec/mobile`, non publié)
- **Demande de Vuthy** : écran d'après `maquette-recherche.png` (mélange A + B, décidé le 29/11). Plan `docs/superpowers/plans/2026-11-30-trouver-exercice.md`.
- **Fait (iPhone + web)** : écran à 3 lignes de commandes au plus :
  - recherche (français / anglais / synonymes / abréviations comme « rdl », fautes tolérées : « elevaton laterale », « tricpes ») + bouton « Muscle » ;
  - pastilles de matériel ;
  - onglets Récents / Plus utilisés / Tous, ou étiquettes « Épaules ✕ · Poulie ✕ » + nombre.
- **Feuille Muscle** : silhouette face / dos touchable + 7 noms + « Voir N exercices ».
- **Ajout** : à la fin de la séance en cours ; une variante pas encore prise est créée une seule fois.
- **iPhone** : bouton « + Ajouter un exercice » en pointillés en bas de la séance.
- **Idées reprises** : Hevy (récents d'abord), Strong et JEFIT (recherche qui comprend l'anglais et les variantes, filtres muscle et matériel), StrengthLog (fautes tolérées) ; en mieux : silhouette touchable et étiquettes à un tap.
- **Problème rencontré** : en feuille du bas, iOS « accroche » la première liste qui défile (la ligne des pastilles sautait en haut, puis la liste ne s'affichait plus). L'écran s'ouvre donc en fenêtre iOS, comme « Ajouter » de Nutrition.
- **Corrections du catalogue** repérées en relisant la liste : « Air bike » = crunch vélo ; adduction à la poulie → adducteurs ; oiseau à la poulie basse → arrière d'épaule.
- **Tests** :
  - recherche 18/18 (iPhone) et 19/19 (web), mêmes cas ;
  - `testajout.py` 30/30 ;
  - catalogue 30/30, muscu 15/15 (test adapté au catalogue), variantes, refus, charge, historique, disques, repos, saisie : OK ;
  - scénarios 77/78 (échec « Copier hier » déjà connu).
- **Vérifié au simulateur** : écran clair / sombre conforme à la maquette, Poulie (94 exercices), mollet touché → « Mollets », Épaules + Poulie → 5, ajout → nouvelle carte en bas de la séance.
- **Pas vérifié au simulateur** : la saisie au clavier (le simulateur ne prend pas les touches envoyées), couverte par les tests.
- Capture `mobile/shots/17-ajout-exercice.png`.
- **Relecture finale** (relecteur neuf, « oui, avec corrections ») : 7 corrections, chacune testée.
  - Le web garde « Exercice qui n'est pas dans la liste ? Le créer » (replié sous la liste) jusqu'à « Créer + ».
  - Épaule touchée sur la silhouette ≠ nom « Épaules » (groupe entier) : la zone de face s'appelle « Épaules (avant, côtés) ».
  - Matériel de 9 variantes corrigé (poulie à la cheville, élastique, ballon, goblet squat…).
  - Recherche environ 10 fois plus rapide (mots calculés une fois, 1re lettre exacte pour tolérer une faute).
  - « biceps » ne montre plus de leg curl.
  - Une variante supprimée ne revient pas.
  - Ajouter un exercice n'efface plus les kg / reps déjà tapés dans les autres cartes.

## 30/11/2026 — Bloc « Exercices », livraison 1 : catalogue de 768 exercices (branche `sec/mobile`, non publié)
- **Demande de Vuthy**, décidée le 29/11 : le bloc « Exercices » (catalogue, recherche, exercice perso, « Modifier » la séance, question de fin), en 5 livraisons. Questions posées avant de coder.
  - Choix de Vuthy (30/11) : 2-3 consignes en français pour chaque exercice ; vignettes dans l'app et grandes photos gardées une fois vues.
  - Design validé : `docs/superpowers/specs/2026-11-30-bloc-exercices-design.md`.
- **Fait (web + iPhone)** :
  - **768 exercices** de free-exercise-db (domaine public, 876 moins 108 doublons déjà utilisés par nos exercices ou variantes), noms français, muscles reliés aux nôtres (règles d'après le nom anglais + corrections à la main).
  - Générateur `dev/tools/exlib.py` → `dev/src/exlib.js` + `mobile/src/data/exlib.json` (injecté par le pont tant que le web n'est pas publié).
  - **🎬** sur nos exercices et leurs variantes.
  - **Mannequin immobile** (muscles qui clignotent) quand il n'y a pas de vrai mouvement : on ne devine plus un mouvement d'après le muscle.
  - **Vignettes** 192 px dans l'app (873, 4,6 Mo) : visibles sans réseau. Grandes photos gardées une fois vues (iPhone : `expo-image` ; web : service worker, cache `muscu-photos-1`).
  - **Consignes françaises** (livraison 1b) : écrites par 6 sous-agents « muscu », contrôle automatique, relues sur échantillon ; 2 noms corrigés.
- **Tests** :
  - `tools/test_exlib.py` : 10 001 vérifications ;
  - `testcatalogue.py` : 25/25 (clair + sombre) ;
  - iPhone : 31/31 (node), `tsc` et `eslint` OK ;
  - non-régression : historique 27/27, charge 29/29, disques 21/21, repos 17/17, variantes 14/14, refus 15/15, visionneuse 12/12, scénarios 77/78 (échec « Copier hier » déjà connu, aussi sur la base).
- **Vérifié au simulateur** : fiche « Curl barre » (catalogue) en clair et sombre, photos début/fin, consignes, vignette locale sur la carte de séance. Capture `mobile/shots/16-catalogue.png`.
- **Relecture finale** (relecteur neuf, verdict « oui, avec corrections ») : 5 corrections testées.
  - Exercices sans photo sans image cassée.
  - Cache des photos seulement pour les bonnes réponses, en CORS (`testsw.py` 6/6).
  - Étirements et cardio hors volume et récupération.
  - Visionneuse : mouvement inconnu = immobile.
  - Catalogue isolé dans le pont.
- **À savoir** :
  - Les exercices perso déjà créés n'ont plus de mouvement deviné : mannequin immobile jusqu'à « Ressemble à… ».
  - Le web grossit d'environ 0,27 Mo (catalogue + consignes).
  - Sur l'iPhone, pas encore de bouton « Ajouter un exercice » : c'est la livraison 2.
  - Le type de mesure (durée, lesté…) est stocké mais pas encore utilisé (livraison 3).

## 29/11/2026 — Chrono de repos : partout dans l'app, son de fin, notifications, cloche (branche `sec/mobile`, non publié)
- Demande de Vuthy : ne pas perdre le chrono en utilisant l'app, le voir hors de l'onglet Séance, le retrouver app fermée, un son à la fin, pouvoir le couper. **Proposé en maquettes (3 options par point), choisi par Vuthy** : A « même pilule partout » (idée Strong), B « heure de fin + fin », son de l'app + notification, réglage dans la pilule (cloche).
- **Trouvé avant de coder** : le chrono continuait hors de l'onglet Séance mais était invisible, et à la fin rien ne se passait (la vibration venait de la pilule de Séance ; la notification était coupée app ouverte).
- **Fait (app iPhone)** : `rest.ts` = horloge commune à toute l'app (fin → vibration + son, même dans Nutrition / Accueil…) ; pilule posée au-dessus de la barre d'onglets sur tous les onglets (`app/index.tsx`, retirée de l'écran Séance) ; notification « Repos jusqu'à 21:16 · Élévation latérale … · série 3 ensuite » au début (centre de notifications / écran verrouillé, pas de bannière app ouverte), « Repos terminé » + son à la fin si l'app est fermée (même identifiant pour qu'elle prenne la place) ; **son de fin** `assets/sounds/repos-fin.wav` (deux notes douces, créé pour l'app) avec `expo-audio` : passe en mode silencieux, baisse la musique ~1 s ; **cloche** dans la pilule (son + notifications / vibration seulement), gardée sur l'appareil ; repos repris au relancement si iOS ferme l'app ; fin constatée en retard (app fermée) = pas de son en double. Règles testées : `rest-logic.ts` (26/26 tests node avec les autres).
- **Vérifié au simulateur** : pilule dans Séance, Nutrition et Accueil (web) ; notification « Repos jusqu'à 21:46 · Élévation latérale … · série 3 ensuite » dans le centre de notifications ; app en arrière-plan → bannière « Repos terminé » à 21:46, qui a **remplacé** la première (une seule notification) ; retour dans l'app sans son en double ; cloche barrée → aucune notification posée ; fin dans l'app → pilule verte « C'est reparti ! » puis fermée. **Pas vérifiable au simulateur** : le son (pas de haut-parleur testé) et la vibration → à essayer sur l'iPhone. Config : micro retiré (`expo-camera` et `expo-audio` l'ajoutaient sans servir), pas de lecture en arrière-plan. Capture `mobile/shots/15-chrono.png`.
- **Plus tard** : compte à rebours en direct sur l'écran verrouillé (Live Activity) = notre propre app iPhone (pas Expo Go). La « pastille en haut » (Dynamic Island) n'existe que sur iPhone 14 Pro et +, pas sur l'iPhone 11 Pro de Vuthy.

## 29/11/2026 — Charge conseillée : pastille courte « ▲ Objectif 12,5 kg × 6+ » + « ? » (branche `sec/mobile`, non publié)
- Demande de Vuthy (point 5, option B de la maquette du 28/11). App iPhone + web.
- **Inchangé** : le calcul (`suggestion()` de `core.js`, double progression) et le pré-remplissage kg / reps. `suggestion()` renvoie juste en plus `kind` / `top` / `lo` / `hi` pour écrire la pastille ; le pont les recalcule avec les mêmes règles si l'app web en ligne est plus ancienne.
- **Changé (affichage seulement)** : la phrase de 2 lignes dans le cadre rose devient une pastille sur une ligne (Black Cherry, `t.soft` / texte foncé ; web : jetons `--acc2` / `--on-action-soft`, lisible aussi sur la carte foncée) : charge qui monte « ▲ Objectif 12,5 kg × 6+ » ; on garde « Objectif 10 kg × 8 » (+1 rep par série, dit dans la raison) ; en dessous de la fourchette « Objectif 10 kg × 6-8 » ; première fois « Trouve une charge pour 6-8 reps » ; poids du corps « Objectif 12 reps ». Le « ? » (ou la pastille) ouvre la raison en une phrase, fermée par défaut, 2e tap la referme (web : reste ouverte si la page se redessine). Rien de retiré : la raison garde l'info de l'ancienne phrase (RIR 1-2 pour la première fois).
- Tests : `testcharge.py` 18/18 (calcul et pré-remplissage identiques à avant, textes, ouverture / fermeture), `sug.test.ts` (mêmes textes, 22/22 avec les autres), scénarios 78/78, séance (muscu, saisie, variantes, refus, repos, disques, calories, historique) tous OK, contrastes 0 sous le seuil (pastille ajoutée au contrôle). Simulateur iPhone clair et sombre. Capture `mobile/shots/12-charge-conseillee.png`.
- Ajouté pour le dépannage : le pont affiche dans le terminal (mode développement) quand le résumé de la séance ne peut pas être calculé.
- **Précision de Vuthy (même jour) : Reps visées.** La pastille utilise la fourchette de chaque exercice (`repRange`, `program.ranges`), jamais 6-8 en dur : vérifié avec son exemple (8-12, dernière fois 10×12·12·12 → « ▲ Objectif 12,5 kg × 8+ », pré-rempli 12,5 × 8). **Ajouté** : ligne « Reps visées » dans l'onglet Exercice de la fiche iPhone, sous « Repos » (même roue iOS, composant commun `wheel-row.tsx`), pont `exSheet.rr` + `setRange` (copie dans le pont si l'app en ligne est plus ancienne). **Web** : « Repos » et « Reps visées » maintenant aussi dans la fiche ouverte hors séance (Salle 3D) ; `setRange()` dans `core.js`. En changeant la fourchette, le kg / reps pré-rempli suit le nouveau conseil (web : brouillon remis à zéro ; iPhone : la carte se recharge). Tests : `testcharge.py` 29/29, `sug.test.ts` (23/23 avec les autres), scénarios 78/78, séance OK, contrastes 0 sous le seuil ; simulateur iPhone (roue, 8-12 gardé après fermeture / réouverture, remis à 6-8 ensuite). Capture `mobile/shots/13-reps-visees.png`.
- Limite signalée à Vuthy : la fiche native ne s'ouvre que depuis une carte de séance → **réglée le même jour** (entrée ci-dessous).
- **Aperçu de la séance (option A, choix de Vuthy ; B = liste « Mes exercices » écartée).** Conception `docs/superpowers/specs/2026-11-29-apercu-seance-design.md`. Sur « Choisis ta séance », chaque carte garde « Commencer » et gagne « voir les exercices › » (idée Liftin' : détail de la séance avant de commencer) → feuille « Bras · 6 exercices » : vignette, nom, « 6-8 reps · repos 1:45 », « Commencer » en bas. Un tap sur un exercice ouvre sa fiche **hors séance** : onglets Exercice / Historique (toutes les séances passées), Repos et Reps visées réglables (synchronisés) ; **variantes seulement affichées** (choix de Vuthy : « Pour changer de variante, fais-le pendant la séance. ») ; « 🚫 Pas envie » caché (action de séance). Pont : `exAt` (place dans la séance ou identifiant), `preview(nom)` ; route `apercu`. La fiche dit « Cette fiche n'est plus disponible » au lieu de tourner sans fin si l'exercice n'existe plus. Lien : zone de toucher agrandie (le haut du texte ne répondait pas). Vérifié au simulateur, clair et sombre ; « Commencer » de la feuille non touché au simulateur (même action que celui de la carte). Rien changé dans l'app web. Capture `mobile/shots/14-apercu-seance.png`.

## 29/11/2026 — Historique : fiche exercice à 2 onglets, Progrès à 3 onglets avec toutes les séances et le calendrier (branche `sec/mobile`, non publié)
- Demande de Vuthy (point 4, maquette du 28/11 : option B + option 3). Conception `docs/superpowers/specs/2026-11-29-historique-design.md`.
- **Fiche exercice** (iPhone natif + web) : onglets « Exercice » / « Historique » en haut (idée Hevy). Historique = carte Record (meilleure série au 1RM estimé + date), courbe du 1RM estimé sur tout l'historique (temps réel en abscisse), toutes les séances passées de l'exercice avec ▲ ＝ ▼ vs la fois d'avant (verdict de la séance fantôme). Variantes : leur propre historique. La séance en cours n'y est pas (sa carte la montre déjà). iPhone : commande segmentée iOS (`@expo/ui`), l'onglet Exercice reste chargé (le mannequin 3D ne se recharge pas). Calculs `mobile/src/data/history.ts` (tests node 17/17 avec les autres) ; pont : `exHist` (historique brut, déjà dans le moteur en ligne).
- **Progrès** (web, donc dans l'app iPhone après publication — choix de Vuthy « Dans le web ») : 3 onglets « Corps » (bilan, poids, calories, photos) / « Exercices » (progression, volume, records) / « Séances » (nouveau) : toutes les séances par mois, **sans limite**, ligne = nom, date, durée, séries, records battus (1re fois non comptée) ; icône calendrier : jours d'entraînement en couleur (Slate Blue), « N séances · ≈ x par semaine », tap sur un jour = la séance. Rien retiré : volume (kg soulevés) et calories quittent la ligne de liste mais sont ajoutés en haut de la séance ouverte.
- **Retiré (choix A de Vuthy, montré avant sur la planche `mobile/shots/11-seance-historique-choix.png`)** : la liste « Historique » (30 dernières séances) de l'onglet Séance du web. Tout est dans Progrès → Séances. L'écran Séance natif de l'iPhone n'avait pas de liste.
- Tests : `testhistorique.py` 27/27 (dont 51 séances affichées, au-delà de 30), scénarios 78/78 (vérif. Progrès adaptée aux onglets), variantes 14/14, refus 15/15, repos 17/17, disques 21/21, saisie 12/12, muscu 15/15, calories 5/5, contrastes 0 sous le seuil ; simulateur iPhone clair et sombre. Capture `mobile/shots/10-historique.png`.

## 29/11/2026 — Minuteur de repos : durée de base par exercice dans la fiche, ±15 s pour ce repos seulement (branche `sec/mobile`, non publié)
- Demande de Vuthy (point 2, décidé avec lui le 29/11). Pilule de repos **inchangée** (design, position, −15 s / +15 s / fermer, fin en vert).
- **Changé** : −15 s / +15 s ne modifient plus la durée mémorisée de l'exercice (retiré : `act('rest')` dans `rest.ts`, `restSave` dans la pilule web).
- **Durée de base** réglable dans la **fiche exercice** : ligne « Repos 1:45 » ; un tap ouvre une **roue iOS** (`@expo/ui` Picker style roue, 0:30 → 5:00 par 15 s). Web : même choix dans la fiche « ⋯ » (« Repos après chaque série »), sinon le web n'aurait plus aucun moyen de la régler.
- **Durées de départ** (`restDefault`) : gros 2:30, petits 1:45, échauffement 1:00. Liste `COMPOUND` vérifiée : **Fentes ajoutées**. Variantes = classe de leur exercice d'origine, sauf le pull-over (petit). Liste montrée à Vuthy.
- **Fiabilité** : durées de base dans `program.rest` (synchronisé Supabase) au lieu de `localStorage.muscu_rest`. **Reprise douce** (choix de Vuthy : « Nouvelles durées ») : les anciennes valeurs (venues des ±15 s) sont copiées une fois par appareil dans un document synchronisé à part `rest-old-<date>`, sans servir de base ; `muscu_rest` n'est pas effacé. Copie faite **après** `Store.init` (sinon risque d'écraser les données). Supprimée au passage : la ligne qui effaçait `muscu_rest` sur un appareil sans le drapeau `muscu_rest_v2`. Copie du moteur dans le pont pour l'app web en ligne (plus ancienne).
- Tests : `testrepos.py` 17/17 ; simulateur iPhone (roue clair/sombre, valeur enregistrée dans `program.rest`, pilule démarrée à 1:45, +15 s → ce repos seulement). Corrigé en testant : la roue se refermait après chaque choix. Capture `mobile/shots/9-repos.png`.

## 29/11/2026 — Refus d'exercice 🚫 dans l'app iPhone ; règle des séries et « Exercices écartés » (branche `sec/mobile`, non publié)
- Idée de départ de Vuthy (V1.5). Conception `docs/superpowers/specs/2026-11-29-refus-exercice-design.md`.
- **Décidé avec Vuthy** : (1) bouton « 🚫 Pas envie » en bas de la fiche iPhone, qui affiche la liste des remplaçants à la place de la fiche (« ‹ Retour ») ; (2) **même règle que les variantes** pour les séries déjà faites, dans les deux apps (le web les déplaçait vers le nouvel exercice : corrigé) ; (3) « **Exercices écartés** » dans Profil → Séance (web) avec « Remettre ».
- **Ce que ça fait** : jusqu'à 4 exercices de la salle pour les mêmes muscles (`refuseAlts`, même calcul qu'avant), photo, muscle ciblé, « conseillé » sur le premier, « Prendre » ; case « Ne plus jamais me proposer cet exercice » (écarté + remplacé dans les programmes, comme avant) ; « Juste le retirer de la séance ».
- **Changé (mon choix, dit à Vuthy)** : « Juste le retirer » n'efface plus de séries : sans série l'exercice quitte la séance, avec des séries il passe « terminé ». Moteur commun `takeAlt`, `dropEx`, `unbanEx` (`program.js`), copie dans le pont pour l'app web en ligne.
- Tests : `testrefus.py` 15/15 ; simulateur iPhone clair et sombre (liste, confirmation « Ta série de … reste notée », série gardée sur l'ancien exercice). Capture `mobile/shots/8-refus.png`.
- Pas encore dans l'app iPhone : la liste « Exercices écartés » (le Profil iPhone est encore l'écran web, qui l'a).

## 29/11/2026 — Calories de la séance dans l'app iPhone (branche `sec/mobile`, non publié)
- Décidé avec Vuthy : **total seulement** (pas de kcal par série, retiré le 22/11 avec son accord). Conception `docs/superpowers/specs/2026-11-29-calories-seance-design.md`.
- **En haut de la séance** : « 🔥 ≈ 10 kcal par les séries · ≈ 20 avec le repos · calcul › » (modèle Scott 2014 calculé par le moteur, `vm.live.kcal = { net, bmrMin }` ; le chiffre « avec le repos » avance avec le chrono). Toucher → feuille « Comment j'estime les calories » (même texte que le web, `call('energy')`). **Fin de séance** : « Séance enregistrée 💪 · ≈ N kcal » 3,5 s.
- **Corrigé** (web, `energy.js` `enInfo`) : une variante prise dans la fiche reprend le calcul de son exercice d'origine (avant : calcul « petit exercice d'isolation » par défaut). Test `testcalories.py` 5/5.
- Rien de retiré ; les calories ne s'ajoutent toujours pas au budget nutrition.
- Fausse alerte corrigée : une séance Pecs/Dos apparue dans le simulateur faisait croire qu'il était relié au compte de Vuthy ; c'était Vuthy qui essayait l'app dans le simulateur. Vérifié en lisant ses données (sans les modifier) : aucune connexion, rien jamais envoyé, données de test locales seulement. Ensuite vérifiés dans le simulateur (clair et sombre) : feuille « calcul » (taille corrigée en « 176,5 cm ») et message « Séance enregistrée 💪 · ≈ 2 kcal ».

## 29/11/2026 — Calculateur de disques : barre dessinée, barre droite / EZ / Smith (branche `sec/mobile`, non publié)
- Idée de départ de Vuthy (V1.6), refaite dans l'app iPhone et améliorée dans l'app web. Conception `docs/superpowers/specs/2026-11-29-calculateur-disques-design.md`, plan `docs/superpowers/plans/2026-11-29-calculateur-disques.md`.
- **Décidé avec Vuthy** : il utilise la barre droite, l'EZ et la Smith ; **la charge notée compte la barre** (comme StrongLifts, Hevy, Caliber — recherche du 29/11) ; affichage **barre dessinée** (idée Liftin' / StrongLifts) plutôt qu'une ligne de texte.
- **Ce que ça fait** : sous le champ kg, un côté de la barre avec ses disques (hauteur selon le poids) et le calcul écrit à côté (« 25 + 5 + 1,25 · par côté · barre 20 kg »), mis à jour à chaque + / − ou frappe. 27 exercices concernés (avant : 5) grâce à `barOf` (identifiant, nom, photo free-exercise-db), variantes prises dans la fiche comprises.
- **Poids des barres** (`profile.bars`) : barre 20 kg, EZ 10 kg, **Smith sans valeur par défaut** (« Règle le poids de la barre Smith ») ; 0 = juste les disques. iPhone : toucher le dessin ; web : Profil → Séance. Cas limites : « Barre seule », « Moins lourd que la barre (20 kg) », « + 1 kg impossible avec ces disques ».
- **Corrigés au passage** (web) : l'ancien calcul arrondissait au dixième (82,5 kg affichait « +0,1 kg impossible ») ; le « Shrugs » de base (aux haltères) n'a plus de barre de 20 kg (sa variante barre l'a). **Remplacé** : la ligne de texte du web par le dessin (le texte reste à côté).
- Tests : `testdisques.py` 21/21, `plates.test.ts` + `ghost.test.ts` 11/11 ; `testmuscu.py` 15/15, `testsaisie.py` 12/12, `testvariante.py` 14/14, `testscenarios.py` 77/77 ; simulateur iPhone clair/sombre (variante EZ prise dans la fiche, poids de barre changé à 7 kg). Captures `mobile/shots/7-disques.png`, `dev/shots/disques/`.
- Hors champ : disques disponibles réglables, arrondi des charges conseillées aux disques réels.

## 29/11/2026 — Séance fantôme dans l'app iPhone (branche `sec/mobile`, non publié)
- Idée de départ de Vuthy (V1.5, 18/11 ; `.private/projet/mes-idees.md`), déjà dans l'app web (`program.js` `ghostCmp` / `ghostSummary`), refaite dans l'écran Séance natif.
- **Sur chaque série validée** : ▲ (vert, mieux), ＝ (gris, pareil) ou ▼ (rouge, moins bien) par rapport à **la même série la dernière fois** ; la forme de la flèche porte l'info (pas seulement la couleur), et VoiceOver lit « mieux / pareil / moins bien que la dernière fois ».
- **Sous les séries** : « Tu progresses / Stable / Un peu en dessous vs la dernière fois : 2▲ 1＝ 0▼ · volume +5 % » avec une petite icône de tendance.
- **Règle (choix du 29/11, Vuthy : « comme tu veux, on changera plus tard »)** : la même que le web — à poids égal on compare les reps ; si le poids change, force estimée (Epley), ± 1 % = pareil. Ex. : 60 × 8 puis 62,5 × 6 → ▼. Les échauffements et les séries en plus de la dernière fois ne sont pas comparés. Code : `mobile/src/data/ghost.ts` (+ test `ghost.test.ts`, 8/8, `node --test`).
- Inspiration : colonne « Précédent » de Hevy / Strong ; ce qu'on ajoute : on dit si c'est mieux ou moins bien (Hevy ne le dit pas).
- Rien de retiré. Captures `mobile/shots/6-seance-fantome.png` (clair / sombre, simulateur iPhone 17).

## 29/11/2026 — Fiche exercice : vignette, mannequin qui clignote, variantes (branche `sec/mobile`, non publié)
- Décidé avec Vuthy (questions du 28/11, `.private/projet/mes-idees.md` §9) ; design `docs/superpowers/specs/2026-11-28-fiche-exercice-design.md`, plan `docs/superpowers/plans/2026-11-28-fiche-exercice.md`.
- **Carte de séance (iPhone)** : vignette fixe = photo de départ free-exercise-db à gauche du nom (idée Liftin'), silhouette neutre si pas de photo ou hors ligne ; un tap (vignette ou nom) ouvre la **fiche** en feuille du bas (moitié d'écran, s'agrandit en défilant).
- **Fiche** (iPhone et web, même ordre) : 1. **mannequin animé dont les muscles qui travaillent clignotent** (portion précise la plus forte, autres principaux en rouge, secondaires en rouge pâle) — la nouveauté : réunit `anim.js` et `body3d.js` (option `work`) ; 2. « Ciblé · Aussi » ; 3. variantes poids libre / machine / poulie avec la phrase de ce qu'elles changent, « Prendre » sur **toutes** (141, dont 112 créées comme vrais exercices `v_<origine>_<nom>` avec leur propre historique) + case « Garder pour mes prochaines séances » ; 4. « Bien le faire » replié avec les **photos début/fin** (déplacées là, accord de Vuthy), consignes, rôles des muscles.
- **Règles des variantes** (Vuthy) : aucune série → remplace ; séries faites → elles restent sur l'ancien exercice (terminé), la variante s'ajoute dessous, confirmation « Tes N séries de … restent notées. On continue avec … ? » ; nouvelle variante = ses propres charges sinon conseil de départ ; « Garder » ne change que le programme. Inspiré de Lyfta / StrongLifts.
- **Hors ligne** : visionneuse 3D `dev/build.py --viewer` (mêmes fichiers que le web : `scene3d.js`, `body3d.js`, `anim.js`, `viewer.js`) embarquée dans l'app (`mobile/assets/viewer/`, ~5,7 Mo), copiée dans le dossier de l'app au 1er affichage.
- **Retiré / replié** : le choix « Photo / 3D » en haut de la fiche web (le mannequin est toujours affiché, les photos sont dans « Bien le faire ») ; sur l'iPhone, le mannequin ne tourne pas au doigt (un glissement fait défiler la fiche) ; la carte web garde sa miniature corps 3D.
- Corrigés en testant : variante d'un exercice voisin non retrouvée ; une variante sans photo montrait la photo de l'exercice d'origine (autre matériel) → silhouette ; boutons « Prendre » illisibles en sombre ; feuille impossible à faire défiler depuis le mannequin ; singulier « Ta série de … reste notée ».
- Tests : `testvariante.py` 14/14, `testviewer.py` 12/12, `testmuscu.py` 15/15, `testsaisie.py` 12/12, `testscenarios.py` 77/77, contrastes 0 sous le seuil ; simulateur iPhone clair/sombre, vidéo du mannequin. Captures `mobile/shots/5-*.png`.
- Limites : 1er affichage du mannequin ≈ 15 s dans Expo Go (copie du modèle), ensuite ≈ 2 s ; mode avion non testé dans le simulateur (il partage le réseau du Mac).

## 28/11/2026 — Règle « identité de l'app » + liste de ce qui manque dans la Séance iPhone
- Nouvelle règle (CLAUDE.md règle 3, `docs/regles.md` règle n°4) : avant de retirer, cacher, replier ou remplacer une fonction, lire `.private/projet/mes-idees.md` (privé, sur le Mac) et poser des questions à Vuthy, une à la fois ; on décide ensemble. Ajoutée aussi sur `main` (local, non publié) pour que toutes les sessions la voient.
- `docs/ETAT.md` : tableau des 7 fonctions de l'app web absentes de l'écran Séance de l'app iPhone (animation, corps 3D, fiche exercice, séance fantôme, disques, calories par série, refus 🚫) + autres écarts. Rien n'est codé à ce stade : l'animation attend les réponses de Vuthy.

## 28/11/2026 — Saisir une série en un geste (branche `sec/mobile`, non publié)
- Source : analyse concurrentielle du 28/11 (`.private/analyses/analyses-2026-11-28/`, point 1, ligne « Saisie rapide d'une série » du comparatif ; fiches Hevy, Strong, Liftin'). Idées reprises : colonne « Précédent » par série (Hevy, Strong, solidité forte), validation en 1 tap (Liftin'), réglage « Précédent = même routine » (aide Hevy). Ce qu'on améliore : la note d'exercice qui revient (manque chez Hevy et Strong) et la correction d'une série par un simple tap.
- **Repère série par série** : au-dessus du bouton Valider, « Série 2 · la dernière fois 80 × 8 » (même série de la séance précédente). Pré-remplissage : la série d'avant de la séance, sinon le conseil de charge, sinon la même série la dernière fois ; plus de 0 kg quand une valeur existe. Après une série sans conseil de charge, l'app iPhone pré-remplit la série suivante avec la même série de la dernière fois.
- **Corriger une série** : tap sur une série validée → elle se surligne (`t.soft`), les champs kg/reps la reprennent, boutons « ✓ Enregistrer » / « Supprimer » (texte rouge + mot) / « Annuler ». L'appui long pour supprimer est **retiré** (pas découvrable). Web : même chose (la croix ✕ sur chaque série est **retirée**).
- **Note d'exercice** : dans « Options » (app iPhone) ou la fiche « ⋯ » (web), champ « Note » ; la dernière note s'affiche sous le nom à la séance suivante (icône + texte discret). Données : champ `note` sur l'exercice de la séance (`w-…`), rien d'autre ne change.
- **Réglage** Profil → Séance : « Dernière fois = n'importe quelle séance (défaut) / même routine » (`profile.lastScope`).
- Fichiers : `dev/src/core.js` (`lastScope`, `routineOf`, `lastNote`, `exerciseHistory`/`suggestion` avec routine), `program.js` (carte web), `actions.js` (`editSet`, `editCancel`, `exNote`, `lastScope`, `drOf`), `ui.js` (réglage), `theme.css` (série en correction) ; `mobile/src/data/bridge.ts` (calcul côté pont, marche même avec l'ancienne app web en ligne ; actions `edit`, `note`), `mobile/src/screens/seance/exercise-card.tsx`. Nouveau test `dev/testsaisie.py` (12/12).
- Corrigé en testant : le clavier cachait la note (défilement automatique ajouté) ; « Enregistrer 10 kg × 8 » passait sur 2 lignes (→ « ✓ Enregistrer »).
- Captures avant/après clair et sombre : `mobile/shots/4-saisie-avant-apres.png`.

## 27/11/2026 — App iPhone : écrans natifs dans l'app + correctif scanner
- Retour de Vuthy : « jamais demandé un écran à part pour Nutrition ». Nutrition et Séance s'affichent maintenant **à la place du contenu**, la barre d'onglets du web restant visible (plus de page séparée ni de « Retour »). Le pont suit l'onglet touché (`useShell`) ; bouton Scanner de la barre aplati dans l'app et branché sur le scanner natif.
- Scanner : la caméra s'affichait mais aucun code n'était lu. Cause probable : l'autofocus d'expo-camera est désactivé par défaut (image floue de près) → `autofocus="on"`, types de codes élargis, journal `[scanner]` pour confirmer sur l'iPhone.

## 27/11/2026 — App iPhone : étape 3, Nutrition native (branche `sec/mobile`)
- Toucher « Nutrition » (barre ou tuile de l'accueil) ouvre l'écran natif : jour (‹ › Aujourd'hui), type de jour, carte Deep Ocean avec anneaux kcal + P/G/L (jamais de rouge), « Mangé » groupé par repas (toucher → quantité / supprimer), bouton « + Ajouter un aliment ».
- Ajout : récents quand le champ est vide (MyFitnessPal / MacroFactor), recherche dans la base, « Chercher sur Open Food Facts », portions toutes prêtes (½ filet, 1 filet…), macros en direct, repas facultatif. Scanner caméra natif (expo-camera) + saisie du code à la main.
- **Replié** dans « Plus » : la version complète (IA « que manger ensuite », micro-nutriments, copier hier, favoris), qui reste dans l'app web.
- Pont : appels avec réponse (`call()`), données rechargées à chaque changement (`useWebVersion`). Corrigé : la fenêtre « Ajouter » doit être déclarée dans `_layout.tsx` (sinon iOS ignore la présentation).
- Testé dans le simulateur (clair, sombre). Non testé : scan réel (pas de caméra dans le simulateur) et Open Food Facts.

## 27/11/2026 — App iPhone : premier essai sur l'iPhone de Vuthy
- L'app s'ouvre sur son iPhone 11 Pro avec Expo Go. Blocage rencontré : Expo exige maintenant un compte Expo connecté dans Expo Go et sur le Mac (`npx expo login --browser`) ; compte créé par Vuthy (Google).

## 27/11/2026 — App iPhone Expo : étape 2, Séance native (branche `sec/mobile`)
- Toucher « Séance » dans l'app ouvre l'écran natif (le pont intercepte le clic). Choix de la séance en grandes cartes Black Cherry (Liftin'), séance en cours : grosses lignes de séries, steppers kg/reps, un bouton « Valider », RIR et échauffement repliés dans « Options » (**replié**), « Fini » replie l'exercice, appui long pour supprimer une série.
- Minuteur de repos natif : ±15 s mémorisés par exercice (comme le web), vibration à la fin, notification si l'iPhone est verrouillé ; écran allumé pendant la séance ; record (1RM estimé) signalé.
- Pont `mobile/src/data/bridge.ts` : l'app web calcule (suggestions, historique, records) et enregistre (même document `w-…`), une seule connexion et une seule synchro.
- Bug trouvé et corrigé : le React Compiler gardait d'anciennes données → abonnement standard `useSyncExternalStore`.
- Testé dans le simulateur iPhone 17 (clair et sombre). Capture : `mobile/shots/2-seance-native.png`.

## 27/11/2026 — App iPhone Expo : étapes 0 et 1 (branche `sec/mobile`)
- Node.js 26 installé dans `~/Applications/node` (sans mot de passe). Projet Expo SDK 58 dans `mobile/` (Expo Router, TypeScript).
- `mobile/src/theme.ts` (mêmes couleurs que le web), `mobile/src/data/store.ts` (même synchro Supabase que le web : toutes les données retrouvées).
- Étape 1 : l'app web complète affichée dans l'app iPhone (vue web), testée dans le simulateur avec Expo Go : onglets, fenêtres et 3D fonctionnent. Limite : il faut internet pour l'ouvrir (le mode hors ligne reviendra avec les écrans natifs).
- Choix technique : la vue web garde sa propre connexion (partager la session ferait révoquer le jeton par Supabase).

## 27/11/2026 — Publication : correctif format téléphone
- En ligne : téléphone simulé correct sur Safari / app Mac, bouton « Format téléphone » en mode grand, mise à jour qui recharge aussi le cadre. Avant publication : `main` = `f0ea217`.

## 27/11/2026 — Correctif format téléphone (branche `sec/design-systeme`)
- Bug signalé par Vuthy : sur le Mac (Safari / app Mac), bande blanche à droite du téléphone, barre d'onglets au milieu. Cause : `zoom` CSS sur le cadre, que WebKit applique une 2ᵉ fois dans l'iframe (prouvé avec une page minimale : contenu à 60 % avec `zoom`, 100 % avec `transform`). Correctif : `transform: scale()`.
- « Ouvrir en grand » : ajout d'un bouton « Format téléphone » pour revenir.
- Mises à jour : l'app dans le cadre recharge aussi le cadre (sinon l'ancien cadre restait jusqu'au redémarrage).
- Nouveau test `dev/testwebkit.swift` (moteur de Safari) : OK en 1280×860, 900×600, 1440×900, 760×1000 ; scénarios 77/77, contrastes 0 sous le seuil.

## 27/11/2026 — Publication : format téléphone
- En ligne : sur grand écran (Mac, ordinateur, iPad), l'app s'affiche dans un iPhone simulé ; « Ouvrir en grand » pour l'écran entier. Avant publication : `main` = `82522d0`.

## 27/11/2026 — Format téléphone (branche `sec/design-systeme`)
- Sur grand écran, l'app s'affiche dans un iPhone simulé (`dev/src/phone.js`, styles en fin de `theme.css`), lien « Ouvrir en grand ». Tests : scénarios 77/77, contrastes 0 sous le seuil, cadre vérifié en 1440×900, 1024×700 et 390×844 (pas de cadre sur téléphone), aucune erreur JS.

## 27/11/2026 — Publication : design system 2
- En ligne : nouveau design par univers (Nutrition Deep Ocean, Cuisine Warm Earth, Musculation Black Cherry, Progression Slate Blue ; écrans communs neutres + accents), couleurs affirmées (style C), mode sombre retravaillé, **Accueil** en 4 tuiles, barre Accueil · Nutrition · Cuisine · [Scanner] · Séance · Progrès (Coach et Profil en haut de l'Accueil).
- Avant publication : `main` était `45069f8`. Branche publiée : `sec/design-systeme` via `integ-2026-11-27`.
- Tests : scénarios 77/77, Cuisine 28/28, Muscu 14/14, Nutrition OK, contrastes 0 sous le seuil ; version compilée vérifiée (onglets, aucune erreur JS).

## 27/11/2026 — Design system 2 intégré (branche `sec/design-systeme`, non publié)
- Nouveau design actif par défaut : Black Cherry, style C, neutre + accents, l'app s'ouvre sur l'Accueil, barre 5 onglets + Scanner (Coach et Profil en haut de l'Accueil). `?ds=0` = ancien design pour comparer.
- Couleurs en dur branchées sur les jetons : graphiques (`dsChartColors`), bandeaux, scanner (Coordination) ; corps 3D, salle 3D, récupération 4 niveaux, décharge (sous-agent Muscu).
- Tests adaptés à l'Accueil (`tab()` de testscenarios, testnut2) : scénarios 77/77, Cuisine 28/28, Muscu 14/14, Nutrition OK, contrastes 2 132 mesures 0 sous le seuil, aucune erreur JS. Les 2 échecs connus de la veille (« Copier hier », volume Quadriceps) passent aujourd'hui : probablement liés à la date, à surveiller.

## 26/11/2026 (soir) — Design system 2 : aperçu par univers (non publié)
- Branche `sec/design-systeme` : `dev/src/theme.css` (jetons primitifs → rôles par univers → sémantiques → modes et intensités → composants), `dev/src/theme.js` (actif seulement avec `?ds=` dans l'adresse), 2 lignes dans `build.py`. Sans `?ds`, l'app est identique (vérifié).
- Page de comparaison `dev/apercu-design.html` (vraie app + données de démo, localhost seulement) : 5 palettes muscu, 3 intensités, clair/sombre, 3 identités communes, accueil proposé, mobile/ordinateur, avant/après.
- Accessibilité : `dev/testdesign2.py`, 2 343 contrastes mesurés, 0 sous le seuil WCAG AA (`docs/rapport-accessibilite-design.md`). Tests de l'app : 74/76 comme avant (2 échecs déjà connus).
- `testscenarios.py` trouve maintenant Chrome sur Mac.
- Docs : `docs/design-system.md` réécrit (audit, jetons, règles, palettes validées / en attente).
- Puis, d'après la maquette de Vuthy : **Black Cherry** choisie, style C renforcé (couleurs affirmées) et accueil en tuiles par univers ; contrastes toujours 0 sous le seuil. Identité commune : neutre + accents par univers. Accueil validé : premier onglet, barre 7 → 5 onglets + Scanner (Coach et Profil en haut de l'accueil). Tests : contrastes 0 sous le seuil, app 74/76 comme avant.

## 26/11/2026 — Migration vers Claude Code
- Organisation : `CLAUDE.md` réécrit ; source de vérité dans `docs/` (ETAT, architecture, règles, design system, décisions, feuille de route, journal, fiches par domaine) ; sous-agents `.claude/agents/` (nutrition, cuisine, muscu, programmes, amis, design, testeur) ; skills `.claude/skills/livrer` et `publier`.
- Anciennes règles des conversations claude.ai déplacées dans `docs/archive/`.
- Contexte privé (profil de Vuthy, cahier des charges complet, analyses des concurrents, historique des conversations) dans `.private/` et `CLAUDE.local.md`, ignorés par git.
- Sauvegarde complète avant migration (bundle de toutes les branches) sur le Mac.
- Branche `sec/design-liftin` (design façon Liftin') créée le 26/11, non publiée.

## 22/11/2026 — Publication lots 1 + 2 (`d7b808a`)
- **Nutrition** : type de jour automatique (muscu / cardio / sport / repos, d'après la séance faite puis prévue) et objectifs selon le jour (±10 % glucides, moyenne hebdo conservée) ; anneaux « restant » sans rouge ; objectif par repas ; portion automatique ; ajout rapide ; poids tendance lissé ; écran Aujourd'hui épuré (29 → 19 contrôles) avec menu « ⋯ » ; bilan de la semaine en 3 lignes.
- **Cuisine** : une seule navigation Frigo · Recettes · Plan · Courses ; « À finir vite » ; recettes « avec ce que j'ai » ; courses avec seulement le manquant, par rayon ; budget ; batch cooking (préparer retire du frigo, « Mangé » au jour affiché) ; « Copier hier » retire du frigo.
- **Muscu** : base `EX_DB` (40 exercices, 133 variantes poids libre / machine / poulie), photos free-exercise-db, fiche exercice allégée, série notée en 1 tap.
- **IA** : suggestions basées sur les objectifs du jour (`tDay`).
- **Tests** : `demo_seed.js` + `testscenarios.py` (76 vérifications), `testnut2.py`, `testcuisine.py`, `testmuscu.py`.
- Docs : `CLAUDE.md` (règles 1 et 2), `docs/` (vision, organisation, consignes, fiches).

## 17-21/11/2026 — V1 à V1.8
Voir `.private/projet/journal-developpement.md` (résumé : PWA hors ligne, synchro Supabase, IA Gemini, salle 3D UAX, corps 3D et mannequin animé, calories par série, séance fantôme, générateur de programme, frigo 3D, plan de repas, recettes chef, bilan hebdo, photos de physique, photos de plats Pollinations, app Mac).
