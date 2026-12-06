> **État au 26/11/2026** : lot 1 **en ligne** (publié le 22/11). Fiche à tenir à jour par le domaine à chaque livraison (sections Fonctionnalités, Bugs, État, Prochaines étapes). Source : historique de la conversation claude.ai d'origine, lue en entier le 26/11.

# Contexte — section Muscu

Source : conversation claude.ai « Muscu » (f8ba5116-cae9-4260-b681-9bf2a6783f0f), 6 tours, lue en entier (le gros tour de travail lu via l'export, détails des commandes résumés). Dernière mise à jour : 22/11/2026.

## 1. Rôle et périmètre
- Fichiers possédés (dans `dev/src/`) : `program.js`, `fatigue.js`, `body3d.js`, `anim.js`, `scene3d.js`.
- Fichiers partagés : petites accroches seulement ; CSS en fin de `style.css` section « Muscu ».
- Contrats Nutrition/Cuisine à ne pas renommer : `dayType`, `dayTargets`, `tDay`, `pantry*`.
- Pas de fiche Muscu dans le projet (Claude a proposé de la rédiger ; pas de réponse).

## 2. Fonctionnalités développées (lot 1)
- **Base d'exercices `EX_DB`** (dans `program.js`) : 40/40 exercices complétés (matériel, photo, variantes) ; **133 variantes** rédigées avec ce qu'elles changent (ex. « Haltères debout : rien en bas, tout en haut ») ; libellés `EQ_LABEL`.
- **Photos free-exercise-db** (domaine public) : constante `FEDB`, chargées depuis le CDN `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@f00c92c/exercises/` ; 38/40 exercices ont une photo (2 images en alternance, début puis fin du mouvement), les 2 autres s'affichent en 3D.
- **Fiche exercice** (déplacée de `ui.js` vers `program.js`) : photo + bouton « 3D » (corps animé) ; muscles en pastilles « Ciblé » / « Aussi » ; variantes en 3 onglets Poids libre / Machine / Poulie, avec photo et phrase ; en séance, bouton « Utiliser » (`useVar`) remplace l'exercice ; repli « Bien le faire » (consignes, note scientifique, rôle des muscles) ; « Reps visées » (fourchette) ; « Pas envie », « Monter », « Retirer » (en rouge) en bas de la fiche. Hauteur 1 780 → 788 px.
- **Carte d'exercice en séance** (`exCard`, déplacée de `ui.js` vers `program.js`) : charge et reps toujours pré-remplies avec l'objectif du conseil (+1 rep vs dernière fois) ; bouton « ✓ 25 kg × 8 » (`logSet`) → **1 tap** pour noter une série (2 si on change reps/charge ; avant : 3 ou plus).
- Fonctions/actions vues dans le code : `exCard`, `exDraft`, `exMuscleSheet`, `ghostBadge`, `ghostCmp`, `ghostSummary`, `repRange`, `replacementsFor`, `suggestion`, `body3DHolderHTML`, `bodyThumbHTML` ; actions `exInfo`, `exEq`, `exMedia`, `useVar`, `logSet`, `dStep`, `dRir`, `dWu`, `delSet`, `exDone`, `exDrop`, `exMove`, `exReopen`, `refuse`, `range`, `showMusc`.
- Nouveau test `dev/testmuscu.py` (14 vérifications).

## 3. Décisions validées par Vuthy
- Consigne lot 1 (Vuthy) : « Rends la base d'exercices plus détaillée, sans alourdir l'écran : muscles ciblés et variantes en poids libre, machine et poulie, avec ce que chaque variante change. Pour les images, tu peux utiliser free-exercise-db (domaine public). La saisie d'une série doit se faire en 1 à 2 taps. Laisse la salle personnalisée de côté (en pause). Montre-moi des captures avant de pousser. »
- Après les captures, **Vuthy : « oui »** (≈ 22/11/2026) → branche poussée.

## 4. Idées retenues / abandonnées
Retiré ou replié (lot 1) :
- Boutons ⇄ 🚫 ↑ ✕ sur chaque exercice → remplacés par « ⋯ » qui ouvre la fiche.
- Fourchette de reps → dans la fiche (« Reps visées »).
- Ligne « 👻 Série N la dernière fois » (la série à battre est surlignée dans « Dernière fois ») et estimation kcal par série (le total reste en haut).
- Dans la fiche : boutons Mouvement/Statique, liste « Alternatives dans ta salle » (liée à la salle perso, en pause), détail des kcal.
- Photo de « Penché vers la poulie » retirée (montrait un buste penché en avant, pas sur le côté).
- Salle personnalisée : en pause (consigne de Vuthy).

## 5. Recherches et concurrents
- free-exercise-db (yuhonas, domaine public, 800+ exercices avec photos début/fin) clonée et fouillée pour faire correspondre les exercices.
- Pas d'analyse de concurrents dans cette conversation.

## 6. Choix techniques et visuels
- Photos via jsDelivr épinglé sur le commit `f00c92c` ; sans réseau la photo est masquée et la 3D reste.
- Cases vides cachées quand une variante n'a pas de photo ; « Retirer » en rouge ; minuteur de repos masqué sur les captures.

## 7. Consignes spécifiques de Vuthy
- Simplicité d'abord ; salle personnalisée en pause ; captures avant de pousser ; partir de `integ-lot1`.

## 8. Bugs connus et limites
- Élévation latérale à la poulie : la photo montre la version assise à deux bras, pas l'unilatérale (pas mieux dans la base).
- Curl Bayesian et tirage prise large : pas de photo → 3D.
- Photos hors ligne non garanties (CDN).
- `testscenarios.py` échouait tant que `vendor/`, `icons/`, `anatomy/` n'étaient pas copiés dans `dev/` (comme l'indique le README).

## 9. État de la branche
- `sec/muscu` depuis `integ-lot1` (départ `3a3c210`), commit **`1560b59`** « Muscu lot 1 : fiche exercice (photo free-exercise-db, muscles ciblés, variantes poids libre / machine / poulie) + saisie d'une série en 1 tap », **poussé**.
- Tests : scénarios 69/69, Muscu 14/14, animations 3D sans erreur. **Prêt à fusionner.**
- Pour la Coordination : `ui.js` modifié (carte de saisie + fiche exercice déplacées vers `program.js`, surtout du code retiré) ; 4 vérifs Muscu de `testscenarios.py` ajustées + `test.py`, `testanim.py`, `testbody.py`, `testph.py` adaptés ; nouveau `dev/testmuscu.py`.

## 10. Prochaines étapes
- Non abordé au-delà du lot 1 (salle perso en pause).

## 11. Dépendances
- Nutrition : une séance commencée = jour muscu (`dayType`).
- Design : Design propose un tableau de séance SÉRIE | PRÉC. | KG | REPS | ✓ et applique des composants communs ; la carte d'exercice est maintenant dans `program.js` (Muscu) → coordination nécessaire. Design a renommé « Séance » en « Sport ».
- Amis : « Copier une séance » remplace un exercice absent par un exercice des mêmes muscles (logique du refus 🚫, `replacementsFor`).
- Conflit possible à la fusion : `ui.js` est aussi modifié par Design (navigation), Nutrition (views.today), Amis (accroches).

## 12. Astuces techniques
- Copier `vendor/`, `icons/`, `anatomy/` dans `dev/` avant `python3 build.py --local`.
- Tests : `dev/testanim.py`, `dev/testmuscu.py`, `dev/testscenarios.py`.
- Captures dans `dev/shots/muscu/` (avant_*, apres_*), comparaisons `compare_saisie.jpg`, `compare_fiche.jpg`.
- Push : `git -c push.negotiate=true push -u origin sec/muscu`.

## 13. Progrès (bloc 3, depuis le 03/12/2026)
- Fichier : `dev/src/progres.js` (dernier de la liste de `build.py`). Calculs sans affichage : `recordLog`, `recentRecords`, `pgWeekSummary`, `myExercises` ; affichage : `progExosHTML` (3 cartes), `progSubHTML` (sous-écrans `records`, `semaine`, `exos`, gardés dans `S.progSub`) ; actions `pgSub`, `pgBack`, `pgEx`.
- Livraison A (03/12, `sec/mobile`, non publiée) : Records récents, Cette semaine (corps coloré `--vol-hi/mid/lo`), Mes exercices ; anciennes cartes derrière les liens. Test : `dev/testprogres.py`.
- Règles à valider (voir `docs/ETAT.md`) : un record par exercice, séries comptées comme la fiche d'une séance, meilleur de tous les temps, séance en cours exclue.
- Livraison B (03/12, `sec/mobile`, non publiée) : écran **Records** (`recordsHTML` : Moi | Amis). `recordLog` donne maintenant 3 types de records par exercice et par séance :
  - `top` : pastille 1RM (poids × reps, lesté, assisté ; REPS pour lesté sans lest ou assisté sans aide), REPS (reps seules), TEMPS (durée) ou DISTANCE (distance) ;
  - `charge` : la série la plus lourde jamais faite (poids × reps et lesté) ;
  - `reps` : plus de reps qu'avant à une charge **déjà faite** (assisté : la même aide), et pas moins que toute charge plus lourde ; parmi les séries qui n'ont pas déjà une ligne (relecture du 03/12).
  Chaque record a les champs `tag` et `pri`. Une même série n'a qu'une ligne ; deux séries différentes, deux lignes.
  - `recordGroups` : « Cette semaine », puis un groupe par mois.
  - `workoutRecords` (core.js) compte ces lignes. Le badge des séances et la tuile Records de l'Accueil ont donc le même nombre que l'écran.
  - L'ancienne liste « meilleure série par exercice » est repliée en bas de « Moi » (`S.pgOld`).
  - Onglet Amis : `friendRecords`, `friendRanking`, caché par la règle 3 (proposition SQL dans `docs/domaines/amis.md` §10).
  - Exercices des amis inconnus ici (exercice perso, variante) : nom = `title` du partage (`pgFrExName`), type = `payload.mt`.
  - Test : `dev/testrecords.py` (55 vérifications).
- **Correction du 03/12 au soir (remplace les pastilles 1RM / CHARGE / REPS de B)** — maquette `maquette-progres-finale-v2.png` (privée) ; réponses de Vuthy : d'après la maquette, reps max = le plus de reps en une série toutes charges confondues, le message de séance suit les nouveaux records.
  - Règles **communes web / iPhone** : `recordPrior(sets, base)` (meilleurs d'avant : `nR`, `maxW`, `maxR`, `maxVol`, `minAid` (null si aucune), `maxSec`, `maxKm`), `recordKinds(set, prior, mt)` (tous les types battus, dans l'ordre), `recordKind` (le 1er), `recordLabel(kind, set)` (texte en clair) — dans `dev/src/measure.js` et `mobile/src/data/measure.ts`, testés par les mêmes cas « rec » de `mobile/src/data/measure.cases.json` (`dev/testmesure.py` et `measure.test.ts`).
  - Types : `charge` « charge max » (wr, lest ; plus lourd qu'avant), `one` « 1 rep (vrai 1RM) » (charge max en 1 rep, wr), `aid` « moins d'aide » / « sans aide » (assist), `reps` « reps max » (toutes charges), `volume` « volume max (série) » (wr, kg × reps), `time` « durée max », `dist` « distance max ». Jamais la 1re fois ; égalité exclue ; durée / distance seulement s'il y en avait déjà une avant.
  - `recordLog` : par exercice et par séance, la meilleure série de chaque type, comparée aux séances d'avant seulement ; une ligne par série (une série qui bat plusieurs records = 1 ligne, type de plus haute priorité : charge/one, aid, reps, volume, time/dist) ; champs `type`, `label`, `set`, `pri`. `best` (score) et `hv` (série la plus lourde) restent pour Mes exercices et le classement.
  - Affichage : `<span class="pgtwo"><span class="pgn">nom</span><span class="pgkind">type · quand</span></span>` + la série (`pgRecVal`, avec « kg ») ; plus de légende ; date seulement dans les groupes de mois.
  - Message de séance : `recordKindLive(set, base, today, mt)` (measure.js / measure.ts, cas communs « recLive ») : maxima = séances d'avant (`base`) + séries déjà notées aujourd'hui (`today`), mais « jamais la 1re fois » lu sur `base` seulement, comme `recordLog` (relecture du 03/12 au soir : changement de type de mesure). Web `logSet` (actions.js) ; iPhone : le pont `bridge.ts` envoie `prior` (séances d'avant, `recPrior` = `recordPriorJs` de `mobile/src/data/record-inject.ts`, copie ES5 testée) et `dayOther` (séries des autres cartes du même exercice) ; `liveRecordKind` y ajoute les séries de la carte → « 🏆 Nouveau record : <type> ! ». Web : avec un superset, « · Superset : enchaîne … » est ajouté au même message.
  - Classement des amis : `friendRanking(exId, by)` avec `by` = `charge` (série la plus lourde) ou `e1rm` (1RM estimé) ; bascule `S.pgRankBy` (action `pgRankBy`) seulement pour poids × reps ; assisté retiré du classement.
  - Tests : `dev/testrecords.py` (63), `dev/testprogresfix.py` (36, messages exacts).
- **Livraison C (03/12, `sec/mobile`, non publiée) : fiche exercice › Historique** — écran 2 de la maquette v2 ; plan `docs/superpowers/plans/2026-12-03-bloc3-livraison-C.md`.
  - Calculs (sans affichage) : `dev/src/exhist.js` (web) et `mobile/src/data/history.ts` (iPhone), mêmes noms et mêmes cas (`mobile/src/data/history.cases.json`) :
    `hcMerge(rows)` (une ligne par séance : même `wid`, sinon même date ; séries mises bout à bout), `hcMetrics(mt)` (`rm`, `load`, `vol` pour poids × reps ; `rm` seul sinon), `hcMetLabel`, `hcInfoText`,
    `hcCurve(rows, mt, bw, met, per, now)` → `{ pts: [{ date, v }], cur, delta }` (points à 0 retirés ; `delta` = dernière − première séance de la période), `hcDefaultPer` (3M si 2 séances en 91 j, sinon Tout), `hcHasCurve` (carte cachée pour un exercice noté à 0 kg),
    `hcValText`, `hcDeltaText` (« ↑ 9,7 kg », « ↓ 10 kg », « ＝ »), `hcPRs(rows, mt, bw, now)` → `[{ k, label, val, note }]`, `hcRepBest(rows, mt)` → `[{ n, w, val, one, isNew }]` (N reps ou plus ; `one` = vraie série d'une rep en poids × reps).
  - Écran web : `exHistHTML` (core.js), état `S.hc` (remis à zéro à chaque ouverture de fiche), actions `hcPer`, `hcMet`, `hcInfo`, `hcAll` (program.js, `hcSet` ne redessine que l'onglet), styles `.hc…` (theme.css). `exHistInfo` passe par `hcMerge` ; `histVerdict` ignore l'échauffement.
  - Écran iPhone : `mobile/src/screens/exercice/historique.tsx` (gardé chargé après la 1re ouverture de l'onglet, `index.tsx`) ; pont `exHist` (`statSets`, avec `wid` et `wu`).
  - Tests : `dev/testhistoc.py` (70), `dev/testhistorique.py` (29), `mobile/src/data/history.test.ts`.
- **Livraison D (03/12, `sec/mobile`, non publiée) : écran « Cette semaine »** (`progSubHTML("semaine")`, ouvert par « Détail › ») — écran 5 de la maquette v2 ; plan `docs/superpowers/plans/2026-12-03-bloc3-livraison-D.md`.
  - Grands groupes : `PG_BIG` (15 : les 18 groupes de `VOLUME_GROUPS`, sauf Dos = largeur + épaisseur et Épaules = avant + latérales + arrière ; noms courts du détail), `PG_BIG_OF` (groupe → grand groupe).
  - `pgBigVol(ws)` → `{ big, part, sub }` : `big` = séries par grand groupe (un exercice compte 1 s'il y travaille un muscle en principal, sinon ½ en secondaire, jamais 1,5) ; `part` = détail par groupe (la part de l'exercice partagée à parts égales entre ses groupes du même niveau dans ce grand groupe : le détail fait le total) ; `sub` = `volumeOf` (inchangé). Exercices sans charge musculaire (`noMuscleLoad` : cardio, étirements) ignorés.
  - `pgWeekSummary` donne aussi `big` et `part` ; `level[g]` (couleur du corps, ici et sur la carte de Progrès) = couleur du grand groupe (`hi` dès `PG_VOL_HI` = 10) si `part[g] > 0`, sinon `lo`.
  - `pgWeekRows(wk)` → `{ rows: [{ n, v, sub: [[court, v]] }], zero }` (lignes du plus au moins travaillé, égalité dans l'ordre de `PG_BIG` ; détail = toutes les parties, même à 0, arrondies ensemble par `pgSplit(total, vals)` pour faire le total affiché) ; `pgSeries(v)` (« 9,5 séries », « 1 série »).
  - Styles `.pgv…` et `.pgz` (traits pointillés) dans `theme.css`. Semaine sans série de musculation mais avec du cardio : message à part.
  - Test : `dev/testsemaine.py` (42 ; calcul refait en Python, clair, sombre, 375 px).
- Attention : les noms sont globaux à tous les fichiers de `dev/src/` (un `weekSummary` en double a écrasé celui du coach).

## 14. Séance ratée : « Passer » et « Noter une séance passée » (04/12/2026, branche `claude/muscu-7e5b82`)
- **Demande** : la Coordination, pour l'Accueil « C revue » (design validé par Vuthy le 04/12, « Oui, vas-y ») ; contrat : `docs/superpowers/specs/2026-12-04-accueil-c-revue-design.md` § 7 (branche `claude/accueil-b08481`). Idée d'Alpha et de Liftosaur : une séance ratée se rattrape ou se passe en un geste, sans rien perdre ; on garde l'ordre du programme (rater un jour n'est pas grave).
- **« Passer »** (`progs.js`) :
  - `progSkipNext()` → `{ name, next }` (séance passée, nouvelle prochaine) ou `null` (séance en cours, jours fixes, programme d'une seule séance, programme vide) ;
  - `progUnskip()` → `true` / `false` (annule le dernier « Passer » encore en vigueur) ;
  - `progSkipInfo()` → `{ name, at }` (ms) ou `null` ;
  - donnée : `skips: [{ prog, name, at }]` dans le document `program` (anciennes données sans `skips`, ou abîmées : rien de passé) ; un « Passer » reste en vigueur tant qu'aucune séance de ce programme n'est **commencée** après lui (date de début, comme l'ordre de `progNext` : une séance plus ancienne notée après coup ne l'annule pas), pour le programme actif et ses anciens identifiants (`alias` : « Modifier » un programme du catalogue le garde), jamais en jours fixes ; changer de programme (`progActivate`) ou activer les jours fixes (`progSaveEdit`) les efface ;
  - écriture refusée (toast « Synchro en cours ») seulement pendant la 1re synchro du lancement, en ligne, avec un compte (`progSyncOk`) : sinon la copie de cet appareil écraserait un programme modifié ailleurs ; hors ligne (salle en sous-sol) ou synchro en échec : on écrit, comme « Modifier » ; pendant une synchro suivante : on écrit et le programme est renvoyé à la fin de la synchro (`progResyncLater`) ; la version claude.ai (pas de « 1re synchro ») n'est jamais bloquée ;
  - `progNext()` applique les « Passer » en vigueur l'un après l'autre (passer deux fois = deux séances plus loin) ; une séance faite après reprend l'ordre normal (après la dernière faite) ; une séance renommée suit (`progSesName`) ;
  - `progSesMin(name)` : la durée habituelle d'une séance (moyenne des 5 dernières, sinon l'estimation), sortie de `progNext` (même résultat).
- **Champ « Date » de la séance en cours** (défaut trouvé en route, déjà là avant) : changer la date ajoutait l'écart à la durée (2 jours plus tôt = 48 h de séance) et faisait proposer « Pause depuis 2 j ». Nouvelle règle `sxMoveDay(o, k, now)` (`seancerules.js`) : seul le début change de jour (même heure, jamais après maintenant), les séries gardent leur vraie heure, la durée ne bouge pas (`cut` compense), la fermeture à 5 h compte depuis maintenant (`touch`), pas de proposition de pause tant qu'aucune série n'est notée (`askOff`). Le minuteur de l'app iPhone (`durBase` du pont) lit la même durée.
- **Fin d'une séance d'un jour passé** : `sxMoveDay` la marque `past` ; à « Terminer » (`ACT.finishW`, enveloppé dans `seancec.js`, aussi pour l'iPhone) et à la fermeture à 5 h (`autoCloseCheck`), `sxSettle` remet sa fin ce jour-là (début + durée ; pauses et correction comprises dans la durée) : la récupération des muscles et la décharge lisent l'heure de fin.
- **« ＋ Noter une séance passée »** (Progrès › Séances, liste et calendrier, en haut) : fenêtre « Jour » (hier par défaut, jamais après aujourd'hui, gardé dans `S.pastDay` si l'écran se redessine) + les séances du programme (« prochaine » signalée) + « Annuler » → la séance s'ouvre dans Séance à ce jour-là ; sa durée part de la durée habituelle de cette séance, aujourd'hui compris (séance oubliée ce matin), puis compte le temps de saisie (« Corriger la durée » si besoin). Un jour passé ne prend pas les séries à rattraper (la vraie séance suivante les garde). Séance déjà en cours : la fenêtre le dit, rien n'est écrasé. Fichiers : `progres.js` (`pastBtnHTML`, `pastSheet`, `pastGo`, actions `pastOpen`, `pastGo`), accroche dans `ui.js` (`viewProgress`), styles `.pgpast`, `.pastl`, `.pastnx` (`theme.css`).
- **Relecture indépendante** (04/12) : 8 défauts trouvés (4 importants : séance plus ancienne notée après « Passer » qui l'annulait, « Passer » perdu après « Modifier » un programme du catalogue, fin d'une séance passée à « maintenant » (muscles affichés fatigués), écriture du programme avant la synchro ; 4 petits : durée 0 pour aujourd'hui, jour remis à « hier » par un rendu, séries à rattraper prises deux fois, « Passer » revenu après les jours fixes ; + année sur 2 chiffres) : tous reproduits dans le test puis corrigés.
- **2e relecture indépendante** (05/12) : les 8 corrections sont justes ; 3 nouveaux défauts, reproduits dans le test puis corrigés : « Passer » bloqué toute la séance hors ligne avec un compte (faux message « Synchro en cours ») et « Annuler » souvent refusé 1,5 à 3 s après « Passer » (important) ; dans la version claude.ai, « Passer » toujours refusé avec un compte (trouvé en écrivant le test) ; le message « Séance enregistrée · ≈ N kcal » donnait les kcal de la séance la plus récente au lieu de celle qu'on termine (`actions.js`, `finishW`, petit).
- **Test** : `dev/testpasser.py` (74 vérifications, captures `dev/shots/passer/`). Batterie complète relancée le 05/12 : tout le Muscu au vert ; échecs connus, aussi sur la version d'avant : `testaccueil` « séance faite sans heure de fin » (le test crée une séance « il y a 1 h » : après minuit elle tombe la veille), `testscenarios` « Copier hier » (Nutrition), `testbloc2fix` « séance renommée » ; `testsw`, `testcuisine`, `testnut` ne démarrent pas sur ce Mac (dossier `dist/` absent, chemin de Chrome).
- **Validé par Vuthy (05/12)** (« Oui, ça me va », choix prudents) : jour proposé = hier ; durée de départ d'une séance passée = sa durée habituelle ; heure d'une séance passée = l'heure actuelle (comme le champ « Date ») ; plusieurs « Passer » à la suite permis ; changer de programme efface les « Passer ».
- **Pour l'Accueil** : la ligne « Séance de jeudi pas faite », « La faire maintenant », « Passer » et « Annuler » sont faites par l'Accueil (`accueil.js`), pas ici.

## 15. Épurer Progrès › Corps et l'onglet Séance (05/12/2026, branche `claude/muscu-7e5b82`)
- **Demande de Vuthy** (transmise par la Coordination, décision prise, pas de questions avant le code) : moins de texte visible sur les cartes ; les explications restent, dans un petit ⓘ ; plus de corps 3D sur l'écran Séance pour l'instant.
- **Composant partagé ⓘ** (`ui.js`) : `infoHeadHTML(titre, clé, explication)` = titre de la carte + `infoBtnHTML(clé, nom)` (petit ⓘ gris en haut à droite) + `infoPanelHTML(clé, html)` (la bulle de l'explication, `hidden` quand fermée). **Bulle flottante** (demandée par Vuthy le 05/12 au soir : « une petite bulle, pas en dessous du truc, pas dans l'encadré … petite case en mode juste au-dessus ») : un tap sur le ⓘ ouvre une bulle façon popover iOS, accrochée au ⓘ avec une pointe vers lui, juste au-dessus (en dessous s'il n'y a pas la place en haut), par-dessus l'écran : rien ne bouge dans la carte. Une seule ouverte ; fermée par un 2e tap, un tap ailleurs, Échap (focus rendu au ⓘ), Tab vers autre chose, le défilement, un changement de taille ou un redessin (changement d'onglet…). Remplace la case encadrée sous le titre (commit `ce1306d`, retirée par un nouveau commit, historique gardé). Logique `infoShow` / `infoHide` / `infoToggle` (`ui.js`), action `infoTog` (`actions.js`) ; plus d'état `S.info`. Vrai bouton : `aria-expanded`, `aria-controls`, nom lu « <titre> : explications », zone tactile 44 × 44 px. Styles `.infohead`, `button.infobtn`, `.infopop` (`theme.css`) : ⓘ gris `--mut` (fermé), couleur du texte (ouvert) ; bulle `position:fixed`, fond de la carte à peine teinté de l'accent (surélevé en sombre), coins 14 px, ombre légère, pointe `::after`. Décrit dans `docs/design-system.md` § 8 pour les autres domaines.
- **Bilan de la semaine** (`bilan.js`, `bilanCardHTML`) : visibles = titre, « Faire mon bilan », vignettes. Dans le ⓘ : « Une fois par semaine, le même jour, le matin à jeun… », « Touche un bilan pour le comparer » (s'il y a des bilans) et « Dernier bilan : il y a … » (choix prudent : ce texte était à retirer ; il est gardé dans le ⓘ pour ne rien perdre, à valider).
- **Photos de physique** (`photos.js`, `photosCardHTML`) : dans le ⓘ : « Restent uniquement sur cet appareil (jamais envoyées ni synchronisées). Astuce : … » et « Touche une photo pour choisir « avant » (orange) puis « après » (bleu) » (s'il y a des photos). « Aucune photo pour l'instant. » reste visible.
- **Onglet Séance** : la carte « Récupération des muscles » n'est plus affichée (les 2 appels dans `viewWorkout`, `ui.js`). Son code est gardé (`recoveryCardHTML`, `recipes.js` ; fenêtres `bodyRecoverySheet`, `bodyAtlasSheet`, `body3d.js`). Personne d'autre ne l'affichait (web, app iPhone `mobile/src`, pont). Conséquence : « Voir en 3D » et « Anatomie 3D » n'ont plus d'entrée dans l'app. Idée notée « ⏸ mise de côté le 05/12 » dans `.private/projet/mes-idees.md`.
- **Retiré de l'écran (rien du fond)** : Bilan 3 textes gris → 0 visible (1 ⓘ) ; Photos 2 textes gris → 0 visible (1 ⓘ) ; Séance : 1 carte (corps 3D, 2 boutons, légende de 4 couleurs, 2 textes) en moins.
- **ux-review** (05/12, visuel, accessibilité, contenu) : zone tactile, clavier (Entrée / Espace, contour de focus du thème), lecteur d'écran, contraste (ⓘ : 5,3:1 en clair, 6,5:1 en sombre ; texte dans la bulle : 15,2:1 en clair, 11,9:1 en sombre ; avant, dans la case : 4,8 et 5,8), sombre, 375 px : bons. Point à surveiller : la phrase rassurante « Restent uniquement sur cet appareil » des photos n'est plus visible d'office.
- **Test** : `dev/testepure.py` (61 vérifications, dont la bulle : hors du flux, carte de même hauteur ouverte ou fermée, largeur 280 px, dans l'écran à 390 et 375 px, juste au-dessus du ⓘ (en dessous quand il est tout en haut), pointe vers le ⓘ, ombre, devant la barre d'onglets, une seule ouverte, fermeture par 2e tap, vrai tap ailleurs (un tap dans la bulle la laisse ouverte), Échap (focus rendu au ⓘ), Tab, défilement, redessin ; texte ≥ 4,5:1 en clair (15,2) et en sombre (11,9) ; captures `dev/shots/epure/` : avant / après, clair et sombre, bulle ouverte sur Bilan (`…-ouvert.png`) et sur Photos (`…-ouvert-photos.png`)). Planche privée : `.private/propositions/2026-12-05-epurer-corps-seance.png`.

## 16. App iPhone : séance et fiche exercice façon Hevy, à notre sauce (06/12/2026, branche `claude/muscu-7e5b82`, commit `84ea1d2`)
- **Demande** (transmise par la Coordination, validée par Vuthy sur maquettes) : refaire l'écran de séance et la fiche exercice de l'app iPhone (`mobile/`) dans le style de Hevy, avec nos couleurs. **Idée de Hevy** : le tableau par exercice avec la colonne « PRÉCÉDENT », les chiffres proposés en gris et la coche. **Ce qu'on améliore** : PRÉCÉDENT comparé par type et par rang (un échauffement en plus ne décale rien), jamais de rouge pour « moins bien » (seulement ▲ verte si mieux), charge conseillée en gris, records fêtés (🏆, bandeau, bulle « avant → maintenant », très gros records, « Records du jour »), séries pas faites jamais comptées comme ratées.
- **Séance** (`src/screens/seance/index.tsx`, `exercise-block.tsx`, `numpad.tsx`, `rest-pill.tsx`) :
  - une carte par exercice : photo, nom (ouvre la fiche), ⋯, pastille ⏱ du repos, « 6-8 reps visées », tableau `SÉRIE | PRÉCÉDENT | KG | RÉPS | ✓` ; valeurs proposées en gris, tapées ou validées en noir ; ✓ valide la ligne telle quelle ; ligne validée teintée en vert ;
  - pavé numérique maison (`pad.ts`) : 0-9, virgule, ⌫, « − 2,5 » / « + 2,5 » (pas selon le matériel), case suivante, RIR ; la 1re touche remplace le gris ; type de série en touchant le numéro : W (échauffement), D (drop set), F (à l'échec) ;
  - « + Ajouter une série » (reprend la ligne du dessus en gris) ; glisser une ligne vers la gauche : « Retirer » puis « Annuler » pendant 5 s ;
  - menu ⋯ (7 entrées) : Réorganiser, Remplacer, Superset, Repos de cet exercice, Note, Voir la fiche, Retirer l'exercice (en rouge) ;
  - séries pas faites : demandées en passant à l'exercice suivant (une fois par exercice) et à « Terminer » : « Les faire » / « Les retirer » ; retirées, elles ne sont pas enregistrées et une ligne grise les rappelle (« La dernière fois : 1 série de plus · 30 × 7 ») ;
  - repos lancé tout seul à chaque ✓ (barre −15 s / +15 s / Passer) ; en-tête : nom de la séance, chrono en minutes:secondes, Terminer ; bandeau Durée · Volume · Séries (sans les échauffements).
- **Records** (`records-live.ts`, `record-caps.ts`, `record-fx.ts`, écran `records-jour`) : mêmes types que Progrès et le web (`measure.ts`), jamais à la 1re fois ; 🏆 à la place du numéro ; son (`assets/sounds/record.wav`, créé pour l'app) et vibration selon Réglages muscu ; bandeau doré 3 s « avant / maintenant » ; un tap sur 🏆 = bulle (type en clair, « 85 × 8 (18 nov.) → 87,5 × 8 », écart) ; très gros record (palier rond franchi pour la 1re fois : développé couché 100 / 140, squat 140 / 180 / 200, soulevé de terre et sumo 180 / 200 / 250) en plein écran avec confettis ; « Records du jour » à la fin : 🥇 de tous les temps, 🥈 meilleur des 12 derniers mois, « avant » = le record d'avant la séance.
- **Fiche exercice** (`src/screens/exercice/` : `index.tsx`, `resume.tsx`, `instructions.tsx`, `classement.tsx`, `parts.tsx` ; fait par le sous-agent Muscu) : 4 onglets Résumé · Historique · Instructions · Classement ; rien de perdu des 2 onglets d'avant. Résumé : « Pour ta séance » (Variante, Repos, Reps visées ; « Réglages » hors séance), « La dernière fois » + charge conseillée, muscles principal / secondaires, Pas envie, Lier en superset, Modifier / Supprimer (exercice perso). Instructions : photos, « Voir en 3D », étapes numérotées, « Erreurs fréquentes », « Pourquoi ça marche » replié (textes pour 17 exercices, `src/data/ex-tips.ts` ; sans texte, la section n'apparaît pas). Classement : état vide honnête tant qu'Amis n'est pas en ligne.
- **Retiré ou déplacé** : la phrase « Tu progresses… » (flèches ▲ ＝ ▼ et volume) et la grande carte − / + de la série en cours (4 boutons − / +, 6 pastilles RIR / Échauff., 1 bouton Valider) : chaque ligne n'a plus que 3 zones (KG, RÉPS, ✓), RIR et types passent dans le pavé ; le message « 🏆 Nouveau record : charge max ! » est remplacé par le 🏆 + bandeau ; le texte « Ciblé » de la fiche est remplacé par Principal / Secondaires (le muscle précis reste sur le mannequin).
- **Données** (format additif, rien de renommé ni supprimé ; les anciennes séances se lisent pareil, testé) : série notée + `k` facultatif (`'d'` drop set, `'f'` à l'échec ; sans `k` = comme avant) ; `w.ex[i].pend` = lignes pas encore validées, seulement pendant la séance, retiré à la fin (enveloppe `ACT.finishW` du pont) ; profil `recSnd` / `recVib` (allumés tant qu'on ne les coupe pas). Pont (`bridge.ts`) : `prev`, `planK`, `planN`, `pend`, `eq`, `sib`, `best` ; actions `ins`, `pend`, type de série ; enveloppe `sxPlanOf`.
- **Règles PRÉCÉDENT** (`seance-rows.ts`, 18 tests) : comparer par type et par rang avec la dernière séance du même exercice (même variante) : W avec W, 1re série de travail avec la 1re, D avec D ; un échauffement en plus ne décale rien ; séries en plus = « — » ; série retirée au milieu : les suivantes remontent et se recomparent ; autre variante = « — », charge proposée convertie et « 1re fois en haltères » ; jamais « 0 kg × 8 » inventé.
- **Web** : Réglages muscu « Son du record » et « Vibration » (`dev/src/reglmuscu.js`, `testreglages` 16/16). Le web garde sa séance actuelle ; il lit les séances de l'iPhone sans erreur (une série `k` = d / f y compte comme une série normale).
- **Corrigé en passant** : (1) repos : un nouveau repos de 1:45 affichait un instant 3:18 (`rest.ts`, heure du changement gardée) ; (2) après un « Retirer », plus aucune ligne ne se laissait glisser jusqu'au redémarrage de l'app : la ligne disparaissait pendant que le geste était encore en cours ; maintenant elle se referme d'abord, puis elle est retirée (0,25 s) ; vérifié au simulateur (glisser → Retirer → glisser une autre ligne, « Annuler » remet la série et le volume).
- **Tests** : app iPhone `node --test src/data/*.test.ts` 325/325 (34 nouveaux : `seance-rows` 18, `records-live` 7, `ex-tips` 9), `tsc` OK, `eslint` 0 ; web `testscenarios` 80/80, `testreglages` 16/16, `testmuscu` 15/15. Vérifié au simulateur iPhone 17 (clair et sombre) : valider, pavé, types, glisser / Retirer / Annuler, ⋯, records (bandeau, bulle, très gros record), séries pas faites, Terminer → Records du jour, fiche par lien direct.
- **Captures** : `dev/shots/seance-hevy/` (35 captures avant / après, clair et sombre, 390 px). Planche privée : `.private/propositions/2026-12-06-seance-hevy.png`.
- **À valider par Vuthy** :
  1. paliers des très gros records (liste ci-dessus, un seul fichier à changer : `record-caps.ts`) ;
  2. 🥈 « meilleur de l'année » = 12 derniers mois glissants ;
  3. son et vibration du record allumés par défaut ;
  4. « Annuler » visible 5 s ; « Retirer » une série validée retire aussi la ligne ;
  5. séries pas faites demandées en passant à l'exercice suivant (en plus de « Terminer ») ;
  6. fiche : héritage des textes « Erreurs fréquentes » limité à une liste fermée de variantes (sinon textes faux, ex. « coude derrière le corps » sur le curl face à la poulie) ;
  7. fiche hors séance : le bloc s'appelle « Réglages » (Variante en lecture, Repos, Reps visées) ;
  8. Classement : phrase propre aux exercices à la poulie et à ceux qui ne se mesurent pas en charge, sans bouton « Ajouter des amis » ;
  9. avec `open=refuse`, « ‹ Retour » ferme la fiche ;
  10. exercice perso en séance : jusqu'à 4 actions en bas (plus que la règle des 2-3, comme la maquette) ;
  11. textes des 17 exercices (`ex-tips.ts`) à relire ; la phrase du squat sur la descente basse vient d'une étude (Kubo 2019) non citée à l'écran ;
  12. libellés du contrôle à 4 onglets en grand texte / petit écran.
- **Pas fait** : Classement avec de vraies données (attend Amis) ; la séance du web n'a pas changé de style (seulement l'iPhone) ; pas d'essai sur le vrai iPhone de Vuthy (simulateur seulement).
- **Observations / bugs connus** (pas corrigés) : barre de repos mal placée (sous la barre d'onglets) sur l'Accueil web après un rechargement (`navH` du pont, existait avant) ; la feuille de « Terminer » met un moment à s'ouvrir ; le menu ⋯ demande parfois un 2e tap ; 1re ouverture d'un onglet de la fiche un peu lente ; au démarrage, le 1er appui sur Séance montre la page web avant l'écran natif ; après « Retirer » de la dernière série, la carte « Pas de série depuis … min » peut apparaître tout de suite (dernière activité recalculée) ; une fois au simulateur, la coche a mis ~1 s à s'afficher ; valider dans le désordre (une ligne plus bas d'abord) : à revérifier ; si une séance commencée sur l'iPhone est terminée sur le web, `pend` reste dans la séance (sans effet visible).
