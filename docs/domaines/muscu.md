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
