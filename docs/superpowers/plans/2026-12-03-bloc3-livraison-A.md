# Bloc 3 · Livraison A — Progrès › Exercices en 3 cartes

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** l'onglet Progrès › Exercices montre 3 cartes (Records récents, Cette semaine, Mes exercices). Les 3 anciennes cartes restent à un tap derrière les liens.

**Architecture :**
- Un nouveau fichier `dev/src/progres.js` contient tout le code, ajouté à la liste de `build.py` après `reglmuscu.js`.
  - Les calculs sont faits par des fonctions sans affichage : `recordLog`, `recentRecords`, `weekSummary`, `myExercises`.
  - L'affichage est fait par `progExosHTML` et `progSubHTML`.
  - Les actions sont déclarées dans `PG_ACT`, ajouté à `ACT`.
- `viewProgress()` (ui.js) délègue l'onglet Exercices et les sous-écrans à `progres.js`.
- `weeklyVolume` garde son comportement : il passe par un nouveau `volumeOf(ws)`.
- `workoutRecords` calcule le poids du corps une seule fois. Le résultat est identique, en 2 ms au lieu de 50.
- Sur l'iPhone, Progrès est la page web dans la WebView : il n'y a rien de natif à faire.

**Tech :** JS sans framework (fichiers concaténés), Chart.js (courbe existante), SVG (mini-courbes), tests Playwright Python.

**Spec :** `.private/archive/message-bloc3-progres.md` (privé, sur le Mac de Vuthy), maquette `.private/analyses/concurrents/analyses-2026-11-28/planches/maquette-progres-finale.png` écran 1. Carte du code : `docs/superpowers/plans/` (cette page) + lecture du 03/12.

## Décisions de Vuthy (03/12, questions posées avant le plan)
- **Semaine** : de lundi à aujourd'hui (comme la tuile « Semaine » de l'Accueil). Le « ↑ % » compare avec **les mêmes jours de la semaine d'avant** (lundi → même jour).
- **Corps** : par groupe de muscles, sur la semaine. **Beaucoup** = 10 séries ou plus ; **un peu** = plus de 0 et moins de 10 ; **rien** = 0. Même calcul que le volume : muscle principal = 1, secondaire = ½.
- **Anciennes cartes, rangées derrière les liens** :
  - liste des records → « Tous les records › » ;
  - tableau de volume → « Détail › » ;
  - courbe par exercice → en bas de « Tous mes exercices › ».

## Global Constraints
- Jetons du design system uniquement ; univers Progrès = Slate Blue (`--pro-*`, `--u-*`).
- Une baisse s'affiche en `--fn-down` (gris), **jamais en rouge**. Une hausse s'affiche en `--fn-up`.
- Aucune clé du Store créée, renommée ou supprimée. Tout est calculé à partir des séances `w-*`.
- La ligne « record d'un ami » ne s'affiche **que si** `amisOn()` est vrai **et** qu'un partage `kind: 'record'` existe dans `FR.shares` d'un ami de `frFriends()`. Aucun appel réseau depuis Progrès.
- Pas de score de force, de rang, d'XP ni de ligue. Pas d'« équilibre des muscles ».
- Séance en cours **exclue** des 3 cartes (comme `workoutRecords` et l'Accueil).
- Séries comptées avec `statSets` (réglage « Échauffement dans les stats »).
- Format court des records : `fmtSet(s, mt)` sans « kg » avant « × » (« 120 × 6 », « +12,5 × 6 »).
- Mes exercices : 1RM entier pour poids × reps (« 140 ») ; sinon `fmtShort` de la meilleure série (« +12,5×6 »).

## Règles de calcul (mes choix, à valider dans le rapport)
- **Record** : même règle que `workoutRecords`. C'est la meilleure série d'un exercice dans une séance terminée (selon `setScore`), strictement au-dessus de toutes les séances d'avant. La 1re fois sur un exercice ne compte pas.
- **Records récents** : les 3 derniers records, **un seul par exercice**.
  - Pastille « NOUVEAU » si le record vient de la dernière séance terminée.
  - Sinon : « aujourd'hui », « hier », « il y a N j ».
- **« N séries »** : toutes les séries `statSets` des séances terminées de la semaine, comme la fiche d'une séance. Pas de % si la semaine d'avant vaut 0 ou si l'écart est de 0 %.
- **Mes exercices** :
  - les 3 exercices faits dans le plus de séances terminées ; à égalité, le plus récent d'abord ;
  - valeur affichée = meilleur score de tous les temps ;
  - mini-courbe = meilleur score des 12 dernières séances de l'exercice.

## Review Focus
1. Aucune séance, ou seulement une séance en cours : pas de NaN ni de « undefined ». Les 3 cartes montrent un texte d'attente.
2. Exercices au temps, à la distance, au poids du corps ou assistés : la valeur et le record s'écrivent sans « 0 kg ».
3. La recherche de « Tous mes exercices » garde le clavier (pas de `render()` pendant la frappe) et ignore les accents.
4. Le bouton Progrès de la barre du bas ramène toujours à l'écran principal, jamais à un sous-écran resté ouvert.
5. Mode sombre : le corps et les pastilles restent lisibles (jetons `--vol-*` propres au sombre).

---

### Task 1 : calculs (progres.js + core.js)
**Files :** Create `dev/src/progres.js` ; Modify `dev/src/core.js` (`weeklyVolume` → `volumeOf`, `workoutRecords` bw sorti de la boucle), `dev/build.py` (liste) ; Test `dev/testprogres.py`.

**Interfaces (produit) :**
- `volumeOf(ws: Workout[]) -> {groupe: séries}` ; `weeklyVolume(d)` = `volumeOf(workouts().filter(w => w.start >= since))`.
- `recordLog(ws, { bw, sets, mt }) -> { ev: [{exId, mt, wid, date, set, value, prev}], best: {exId: {sc, set, wid, date, n, pts:[{date, sc}]}}, lastWid }`. `ws` = séances terminées, dans n'importe quel ordre. Le résultat est trié par date.
- `recentRecords(n = 3) -> [{exId, mt, set, date, wid, isNew}]`.
- `pgWeekSummary(today = todayKey()) -> { n, sets, prevN, prevSets, pct, vol, level: {groupe: "hi"|"mid"|"lo"} }`.
- `myExercises(limit) -> [{id, mt, n, last, best, pts}]` (`limit` absent = tous).
- `agoShort(days) -> "aujourd'hui" | "hier" | "il y a N j"`.

- [ ] Test (testprogres.py, partie 1) : on injecte des séances datées (Store.set) puis on vérifie avec `J(...)` :
  - `recordLog` donne les mêmes comptes par séance que `workoutRecords()` ;
  - 1re séance d'un exercice = pas de record ;
  - égalité = pas de record ;
  - `recentRecords()` : 1 seul par exercice, ordre du plus récent, `isNew` seulement pour la dernière séance ;
  - `weekSummary` : lundi → aujourd'hui, mêmes jours la semaine d'avant, `pct` arrondi, séance en cours exclue, niveaux 10 / >0 / 0 ;
  - `weeklyVolume(7)` inchangé (même résultat avant et après, comparé à une copie de l'ancienne fonction) ;
  - `myExercises(3)` : tri par nombre de séances puis par la plus récente.
- [ ] Lancer : FAIL (fonctions absentes).
- [ ] Coder dans progres.js, puis le refactor de core.js.
- [ ] Lancer : PASS. Commit.

### Task 2 : écran principal (3 cartes)
**Files :** Modify `dev/src/ui.js` (`viewProgress`, branche « exos ») ; `dev/src/progres.js` (`progExosHTML`, `friendRecordHTML`, `miniCurveSVG`) ; `dev/src/theme.css` (jetons `--vol-hi/mid/lo`, clair et sombre) ; `dev/src/style.css` (`.pgnew`, `.pgrow`, `.pgleg`, `.pgfr`).

- [ ] Test (partie 2) :
  - seulement 3 cartes `.pgcard` dans l'onglet ;
  - les titres « Records récents », « Cette semaine », « Mes exercices » ;
  - « NOUVEAU » sur le record de la dernière séance ;
  - le chiffre « N séances · N séries » est égal à `pgWeekSummary()` ;
  - « ↑ » en couleur `--fn-up` ; « ↓ » jamais rouge ;
  - mini-courbe `svg.pgspark` ;
  - pas de ligne ami (`.pgfr`) sans Amis ;
  - avec FAKE_FR + partage record : la ligne apparaît (« Léo · Squat », « ami ») ; FAKE_FR sans partage record : rien ; NOFR : rien ;
  - vide : textes d'attente, ni NaN ni undefined ;
  - `#chE`, `table.vol` absents de l'écran principal.
- [ ] Coder, puis lancer : PASS. Commit.

### Task 3 : sous-écrans et taps
**Files :** `dev/src/progres.js` (`progSubHTML`, `PG_ACT` : `pgSub`, `pgBack`, `pgEx`, écouteur `input` de `pgQ`) ; `dev/src/accueil.js:25` (`tabResolve` : aller sur progress remet `S.progSub = null`).

- [ ] Test (partie 3) :
  - « Tous les records › » → `‹ Records`, avec la liste complète (ancien texte « 1RM ≈ ») ; un tap sur une ligne ouvre la fiche sur Historique ;
  - « Détail › » → `‹ Cette semaine`, avec le corps, `table.vol` (18 groupes) dont la valeur Quadriceps = `pgWeekSummary().vol` ;
  - « Tous mes exercices › » → `‹ Mes exercices` :
    - champ de recherche ; taper « squ » ne garde que Squat sans redessiner la page (le champ garde le focus) ;
    - la carte « Progression par exercice » avec `#chE` ;
  - un tap sur une ligne de Mes exercices ouvre la fiche avec `S.exTab === "hist"` et `.extp[data-p=hist].on` ;
  - le bouton ‹ revient à l'écran principal ;
  - la barre du bas « Progrès » depuis un sous-écran revient à l'écran principal ;
  - la tuile « Records » de l'Accueil mène toujours à l'onglet Exercices.
- [ ] Coder, puis lancer : PASS. Commit.

### Task 4 : tests existants déplacés (rien n'est supprimé)
**Files :**
- `dev/testhistorique.py:70-71` : 3 cartes + sous-écrans ;
- `dev/testscenarios.py:226-233` : records via `S.progSub='records'`, volume via `pgWeekSummary().vol`, `#chE` via `S.progSub='exos'` ;
- `dev/testmesure.py:190-193` : « 51 s » dans Records, « Meilleur temps » dans Mes exercices.

- [ ] Adapter, lancer les 3 : PASS. Commit.

### Task 5 : pilule de repos après « Abandonner » (vérification 2)
**Files :** `dev/src/actions.js:215` (`cancelWok` : `restStop(); clearInterval(window._wt);`) ; `mobile/src/data/bridge.ts:272` (`act('cancel')` : `if (typeof restStop === 'function') restStop();`) ; Test : `dev/testprogres.py` partie 4.

- [ ] Test : noter une série, la pilule `#restBar` apparaît ; Abandonner, puis confirmer : `#restBar` disparaît tout de suite. Lancer : FAIL.
- [ ] Corriger, puis lancer : PASS. Tests node iPhone (`node --test`), tsc. Commit.

### Task 6 : livrer (skill `livrer`)
- [ ] `build.py --local`. Lancer testprogres, testhistorique, testscenarios, testmesure, testaccueil, testdesign2, testbloc2fix et la batterie habituelle. Échecs connus : « Copier hier », « bloqué au mois en cours ».
- [ ] Captures 390×844, clair et sombre, avec `demoSeed()` → `dev/shots/progres/`. Tester dans l'app iPhone (simulateur, `EXPO_PUBLIC_WEB_URL` vers la version locale).
- [ ] Relecture indépendante de toute la branche, puis corrections.
- [ ] ETAT, journal, fiche du domaine muscu. Push `sec/mobile` (jamais `main`). Rapport à Vuthy avec captures et les points « à valider ».
