# Accueil « C revue » Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** refaire l'écran « Aujourd'hui » (web, visible dans l'app iPhone) selon la maquette « ★ C revue » : semaine en haut, calories inchangées, « à finir vite », séance du jour avec la ligne « pas faite », « Ta semaine », « Records de la semaine », « Communauté », « Explorer l'app ».

**Architecture:** tout dans `dev/src/accueil.js` (données pures `home…` testables + `homeHTML`) et la section Accueil de `dev/src/theme.css` ; aucune clé du Store créée ; les fonctions de Muscu (`progSkipNext`, `progUnskip`, `progSkipInfo`) sont appelées seulement si elles existent.

**Tech Stack:** JavaScript sans framework (HTML en chaînes), CSS à jetons (`theme.css`), tests Playwright + Chrome en Python (`dev/test*.py`), compilation `dev/build.py --local`.

**Spec:** `docs/superpowers/specs/2026-12-04-accueil-c-revue-design.md`

## Global Constraints
- Aucune donnée de Vuthy ni exemple personnel dans le code ; exemples neutres.
- Aucune clé du Store créée, renommée ou supprimée par l'Accueil.
- Pas de couleur en dur dans les composants : jetons `--home-done`, `--home-sport`, `--home-miss`, `--home-miss-txt`, `--home-today` (+ sombre) ; texte ≥ 4,5:1, pastilles ≥ 3:1, clair et sombre.
- Jamais de rouge ni de vert pour un écart ou un jour raté ; aucun texte qui gronde.
- Fichiers des autres domaines non modifiés (`nutri2.js`, `progs.js`, `ui.js`, `progres.js`, `navTabsHTML`).
- Garder `homeSession(k)` (lu par `testprog2`, `testseance2`) et la classe `hmrow` (lue par `testbloc2fix`).
- Textes exacts : « Aujourd'hui », « AUJ. », « séance faite », « sport », « séance ratée », « SÉANCE DU JOUR », « Séance de {jour} pas faite », « La faire maintenant », « Passer », « Annuler », « Ta semaine », « Séances », « cette semaine », « Records », « battus », « Poids moy. », « pas de pesée », « Records de la semaine », « Tout voir › », « Pas encore de record cette semaine : ta prochaine séance peut en apporter un. », « Communauté », « Ajoute des amis pour voir leurs séances », « Ajouter », « Explorer l'app », « bientôt ».

## Review Focus
1. Semaine qui chevauche deux mois (lundi 30 nov. → dimanche 6 déc.) : numéros et dates justes, touches sur le bon jour.
2. Séance faite tard le soir ou séance en cours depuis la veille : le jour compte d'après `start`, une séance en cours ne rend aucun jour rose.
3. Plusieurs séances le même jour : un seul rose ; le toucher ouvre le calendrier de Progrès sur ce jour.
4. Grand texte / 375 px : en-tête (titre + date + 2 icônes) et 7 colonnes sans débordement horizontal.
5. Données anciennes sans `end`, sans pesée, programme vide : ni « NaN », ni « undefined », ni case vide.

---

### Task 1: Données de la semaine (états des jours, plancher, prévues)

**Files:**
- Modify: `dev/src/accueil.js` (section « Accueil : les données »)
- Test: `dev/testaccueilc.py` (nouveau, même squelette que `testaccueil.py`, port 8832, captures `dev/shots/accueil/c-*.png`)

**Interfaces:**
- Produces:
  - `homeFloor() → string|null` : date (`YYYY-MM-DD`) de la 1re séance terminée ; `null` sans séance.
  - `homePlanned(k) → boolean` (remplace l'ancienne `homePlanned`) : `day(k).dayType ? day(k).dayType === "muscu" : plannedType(k) === "muscu"`.
  - `homeDayState(k, I?) → "done" | "sport" | "miss" | ""` (règle §5.1 de la spec, plancher compris ; en « jours fixes », pas avant `progRec(progActiveId()).actAt` s'il existe).
  - `homeWeek(k = todayKey()) → [{ k, n, l, state, today, wids }]` × 7 (lundi → dimanche, `n` = numéro du jour, `l` = L M M J V S D, `wids` = séances terminées ce jour, plus récente d'abord).
  - `homePlanCount(k) → number` : jours du programme actif par semaine (hors jours fixes), sinon nombre de jours `homePlanned` de la semaine ; jamais moins que les faites.

- [ ] **Step 1: tests qui échouent** (`testaccueilc.py`, données posées par le test avec `Store.set`, date du jour figée par les jours relatifs à `weekKey`)
  - « semaine : 7 jours, lundi d'abord » : `homeWeek().length == 7`, `[d.l for d] == ["L","M","M","J","V","S","D"]`, `homeWeek()[0].k == weekKey(parseKey(todayKey()))`.
  - « fait » : une séance terminée lundi → `state == "done"`, `wids` contient son id ; une séance `live` seule → pas « done ».
  - « sport » : `acts: [{type:"Foot"}]` mardi → `"sport"` ; `acts: [{type:"Vélo"}]` → `"sport"` (cardio dessiné comme le sport).
  - « raté » : semaine type tout « muscu », une séance terminée il y a 10 jours, rien mercredi passé → `"miss"`.
  - « pas raté » : même chose avec `day(mercredi).dayType = "repos"` → `""` ; jour à venir → `""` ; aujourd'hui → `""`.
  - « plancher » : aucune séance terminée, semaine type tout « muscu » → aucun `"miss"` dans `homeWeek()`.
  - « prévues » : semaine type 4 jours muscu, 1 jour raté → `homePlanCount() == 4` (le raté reste dans le total).
- [ ] **Step 2:** `cd dev && python3 build.py --local && python3 testaccueilc.py` → FAIL (`homeWeek is not defined`).
- [ ] **Step 3:** écrire les 5 fonctions dans `accueil.js` ; `homeNums` lit `homePlanCount` (la case Séances garde sa règle de `progRec(...).days`).
- [ ] **Step 4:** relancer → PASS ; `python3 testaccueil.py` toujours vert (sauf ce que la Task 3 change).
- [ ] **Step 5:** commit « Accueil : états des jours de la semaine (fait, sport, raté), plancher, séances prévues ».

### Task 2: « Ta semaine », « Records de la semaine », ligne « pas faite »

**Files:**
- Modify: `dev/src/accueil.js`
- Test: `dev/testaccueilc.py`

**Interfaces:**
- Consumes: Task 1 (`homeWeek`, `homeDayState`, `homePlanCount`, `homeFloor`).
- Produces:
  - `homeWeight(k) → { avg: number|null, diff: number|null }` : moyenne des pesées (`Store.get("d-"+x).weight`) de lundi à `k`, 1 décimale ; `diff` = avg − moyenne lundi→dimanche de la semaine d'avant (null si l'une manque).
  - `homeWeekRecords(k, n = 3) → { total, list: [{ exId, name, type, label, k, setTxt, before }] }` : `recordLog(pgDone()).ev` avec `date ≥ lundi`, ordre `pgEvSort`, `total` = toutes les lignes, `list` = les `n` premières ; `setTxt` = même texte que la série de l'écran Records ; `before` = texte de l'ancien meilleur du même type (`recordPrior` sur les séances d'avant : charge « 105 kg » / lesté « +20 kg », reps « 10 reps », volume « 900 kg », aide « aide 20 kg », durée `fmtSec`, distance « 2 km »).
  - `homeMissed(k = todayKey()) → { k, jour } | null` : règle §5.4 (fonctions Muscu présentes, pas de séance aujourd'hui ni en cours, pas « jours fixes », jour `"miss"` le plus récent dans les 7 derniers jours, après la dernière séance terminée, `progSkipInfo()` absent ou `at` avant ce jour) ; `jour` = nom du jour (« jeudi »).
  - `homeData()` gagne `week`, `wnum` (`{ done, plan, rec, w }`), `recs`, `miss` ; garde `kcal`, `mac`, `next`, `sea`, `fin`, `amis`.

- [ ] **Step 1: tests qui échouent**
  - « poids moyen » : pesées 80,0 et 80,4 cette semaine, 80,6 la semaine d'avant → `avg == 80.2`, `diff == -0.4` ; sans pesée cette semaine → `avg is None`.
  - « records de la semaine » : séance d'avant 100×5 au développé couché, cette semaine 105×5 → 1 ligne `type == "charge"`, `before == "100 kg"`, `setTxt` contient « 105 kg » ; 4 records cette semaine → `total == 4`, `len(list) == 3`, le plus récent d'abord ; record de la semaine d'avant absent.
  - « pas faite » : avec `window.progSkipNext/progUnskip/progSkipInfo` simulées par le test, mercredi raté, rien depuis → `homeMissed().jour == "mercredi"` ; sans ces fonctions → `None` ; séance faite jeudi → `None` ; `progSkipInfo` → `{at: jeudi}` → `None` ; `progFixedOn` vrai → `None` ; séance en cours → `None`.
- [ ] **Step 2:** lancer → FAIL.
- [ ] **Step 3:** écrire `homeWeight`, `homeWeekRecords`, `homeMissed`, et compléter `homeData`.
- [ ] **Step 4:** relancer → PASS.
- [ ] **Step 5:** commit « Accueil : Ta semaine, records de la semaine, séance pas faite (données) ».

### Task 3: L'écran (`homeHTML`), les actions et les couleurs

**Files:**
- Modify: `dev/src/accueil.js` (`homeHTML`, `Object.assign(ACT, …)`), `dev/src/theme.css` (section « Bloc 2 · livraison A » : partie Accueil ; nouveaux jetons en tête de cette partie, versions `html.dark`)
- Modify: `dev/testaccueil.py` (les 3 tuiles et « Tes amis » deviennent « Ta semaine » et « Communauté » ; reste inchangé)
- Test: `dev/testaccueilc.py`

**Interfaces:**
- Consumes: `homeData()` (Task 2).
- Produces: classes `.hweek` (carte), `.hday` (bouton jour, `data-act="homeDay" data-v="{k}"`, `.done/.sport/.miss/.today`), `.hleg`, `.hsea` (garde `hmrow`), `.hmiss`, `.hwk` + `.hwk-c[data-k=seances|records|poids]`, `.hrecs` + `.hrec`, `.hcom`, `.hexp` ; actions `ACT.homeDay(el)`, `ACT.homeSkip()`, `ACT.homeUndo()`.

- [ ] **Step 1: tests qui échouent** (390 × 844, jeu `demoSeed()` + données du test)
  - ordre des blocs : `.hweek`, `.hcal`, `.hfin` (si présent), `.hsea`, `.hwk`, `.hrecs` ou la ligne vide, `.hcom`, `.hexp` dans cet ordre dans `#app`.
  - en-tête : date `toLocaleDateString('fr-FR', {weekday:'short', day:'numeric', month:'short'})` affichée, icônes `.hhead [data-v=coach]` et `[data-v=profile]` présentes.
  - semaine : 7 `.hday`, 1 `.hday.today` contenant « AUJ. », jour raté `.miss` avec `text-decoration-line` `line-through`, nom lu « mercredi 2 : séance ratée » (`aria-label`), légende de 3 entrées.
  - toucher : jour à 1 séance → `S.sheet` ouvert (fiche) ; jour à 2 séances → `[S.tab, S.progTab, S.calDay] == ["progress","seances",k]` ; jour sans séance → `[S.tab, S.day] == ["today", k]`.
  - carte des calories : même HTML qu'avant (anneau, scanner, « ＋ Noter »).
  - « pas faite » (fonctions simulées) : `.hmiss` contient « Séance de mercredi pas faite », 2 boutons « La faire maintenant » (`data-start`) et « Passer » ; pas de bouton « Commencer » ; « Passer » appelle `progSkipNext` une fois, la ligne disparaît, un message avec « Annuler » apparaît puis part après 5 s ; « Annuler » appelle `progUnskip`.
  - « Ta semaine » : 3 cases Séances « {done} / {plan} », Records « {total} », Poids moy. ; touches → Progrès › Séances, écran Records (`S.progSub == "records"`), Progrès › Corps.
  - records : 3 lignes au plus, « avant : » présent ; sans record → la phrase exacte, aucune `.hrec`.
  - Communauté sans amis : « Ajoute des amis pour voir leurs séances » + « Ajouter » → `S.tab == "amis"` ; avec `FAKE_FR` → 3 lignes au plus, pas de 👏 tant que `frCheer` n'existe pas.
  - Explorer l'app : 4 lignes « Classements », « Quêtes », « Rangs », « Nouveaux programmes », chacune « bientôt », aucune n'est un bouton.
  - pas de débordement à 390 et 375 px, grand texte (`font-size` racine ×1,3) ; ni « NaN » ni « undefined » ; aucune erreur JS ; aucune clé du Store en plus.
- [ ] **Step 2:** lancer → FAIL.
- [ ] **Step 3:** réécrire `homeHTML` (calories et `fin` repris tels quels ; `hfin` juste sous `.hcal`), ajouter les 3 actions (message « Annuler » : petit élément `.toast` avec un bouton, 5000 ms, un seul à la fois), les styles et les jetons ; mettre à jour `testaccueil.py`.
- [ ] **Step 4:** relancer `testaccueilc.py` et `testaccueil.py` → PASS.
- [ ] **Step 5:** commit « Accueil C revue : semaine, Ta semaine, records, Communauté, Explorer l'app ».

### Task 4: Vérifications et captures

**Files:**
- Modify (si un test lisait les anciennes tuiles) : `dev/testdesign2.py`, `dev/testscenarios.py`
- Captures : `dev/shots/accueil/c-normale.png`, `c-rate.png`, `c-sans-amis.png`, `c-sans-record.png`, et `-sombre`, `c-375.png`

- [ ] **Step 1:** `python3 testdesign2.py` → 0 sous le seuil, 0 erreur JS (ajuster les jetons sinon) ; `python3 testcouleurs.py`, `testscenarios.py`, `testprog2.py`, `testseance2.py`, `testbloc2fix.py` → mêmes résultats qu'avant (échecs connus liés à la date seulement).
- [ ] **Step 2:** captures 390 × 844 clair et sombre (4 états) + 375 px ; comparer avec `dev/shots/accueil/a2-accueil.png` et `a2c-accueil-sombre.png` (carte foncée des calories toujours là).
- [ ] **Step 3:** simulateur iPhone (données de test, jamais le compte de Vuthy ; `EXPO_PUBLIC_WEB_URL` = adresse locale) : l'Accueil s'affiche, toucher un jour passé ouvre le Journal sur ce jour (sinon, noter la limite pour Nutrition).
- [ ] **Step 4:** commit « Accueil C revue : captures et tests ».

### Task 5: Relecture indépendante puis livraison
- [ ] **Step 1:** relecteur neuf sur la branche (spec + diff) ; chaque défaut confirmé est reproduit par un test, puis corrigé.
- [ ] **Step 2:** skill `livrer` : `docs/domaines/accueil.md` (fichiers possédés, en ligne, ce qui attend), ligne « Accueil » du tableau de `docs/ETAT.md`, entrée de `docs/journal.md`, jetons dans `docs/design-system.md` ; rapport à Vuthy (fait / remplacé / d'où vient l'idée / tests / à valider) ; pas de push sur `main`.
