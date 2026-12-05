# Stats du jour — plan de travail

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** une carte « Stats du jour » (pas, kcal brûlées, séance) sous les calories de l'Accueil, son écran « Voir plus » (Jour / Semaine / Mois) et une carte « Santé · bientôt » dans le Profil, avec un seul endroit pour la source d'activité et le calcul.

**Architecture:** nouveau fichier `dev/src/activite.js` (source + calcul + carte Santé, sans dépendance à l'Accueil) ; l'Accueil (`accueil.js`) affiche la carte et un sous-écran `S.homeSub = "stats"` ; `ui.js` reçoit une seule ligne pour la carte Santé.

**Tech Stack:** JS sans framework (globals partagés, build `dev/build.py`), CSS `theme.css`, tests Playwright Python + Chrome.

**Spec:** `docs/superpowers/specs/2026-12-05-stats-du-jour-design.md`

## Global Constraints
- Base = `bmr(profile(), latestWeight())` × minutes écoulées / 1440 aujourd'hui, × 1 un jour fini.
- Montre : `0.85 × health.active` seulement si `health.active > 0` ; alors ni pas, ni séance, ni sport.
- Pas : `steps × 0.04 × poids / 70`. Séance : `workoutKcal(w)` des séances terminées du jour. Sport : somme de `acts[].kcal`.
- Jamais de chiffre inventé : pas absents = « — ». Jamais ajouté à `targets()` / `tDay()`.
- Objectif de pas 10 000. Écran testé à 390 px, clair et sombre, sans débordement horizontal.
- Couleurs : jetons du thème (`--nut-*`, `--earth-600`, `--home-done`, `--card`, `--chip`, `--mut`) ; carte foncée `--nut-deep` sur l'écran « Voir plus ».
- Ne pas commiter `dev/index.local.html`. Rien sur `main`, pas de push.

## Review Focus
1. Jour avec `health` mais `active` à 0 (iPhone sans montre) : on doit retomber sur pas + séance + sport, source « Depuis Santé ».
2. Séance en cours (live) aujourd'hui : minutes comptées, kcal de séance pas encore ajoutées, barre partielle.
3. Lundi matin : Semaine / Mois n'ont pas de jour fini dans la période → moyennes sur les 7 / 30 derniers jours finis, jamais NaN.
4. Changement d'onglet depuis « Voir plus » puis retour à l'Accueil : on revient sur l'Accueil, pas sur le sous-écran.
5. Objectif réglé à la main ou ajustement coupé : le texte « ajusté lundi » ne doit pas mentir.

---

### Task 1: source d'activité et calcul (`activite.js`)

**Files:** Create `dev/src/activite.js` ; Modify `dev/build.py` (ajouter `'activite.js'` après `'energy.js'`) ; Test `dev/teststats.py`.

**Interfaces — Produces:**
- `actSource(k) -> { kind: "sante"|"main"|null, steps: number, active: number|null, at: number|null }`
- `actBurn(k) -> { mode: "montre"|"pas", base, montre?, pas?, seance?, sport?, total, steps, min, live: bool, done: bool, sportMin, src }` (kcal arrondies à l'unité, `min` = minutes de séance du jour, pauses exclues)
- `actAvg(n) -> { base, pas, seance, sport, montre, total, n }` : moyenne par jour des n derniers jours finis (hier en arrière).
- `ACT_STEP_GOAL = 10000`

- [ ] Step 1 : écrire `teststats.py` (serveur port 8838, date figée 2026-12-04 12:00, outils `T_reset`, `T_w`, `T_d` comme `testaccueilc.py`) avec les checks : base à midi = bmr/2 (±1) ; pas 6240 → `6240×0.04×w/70` ; séance terminée → `workoutKcal` ; sport `acts` ajouté ; total = somme ; montre (active 520) → montre 442, total = base + 442, pas absents ; `health.active` 0 + pas → mode « pas » et `src.kind` « sante » ; séance live → `live` vrai, `seance` 0, `min` > 0 ; `targets().kcal` et `tDay(today).kcal` identiques avant/après pas + montre ; `actAvg(7)` le lundi sans NaN.
- [ ] Step 2 : lancer → FAIL (`actBurn is not defined`).
- [ ] Step 3 : écrire `activite.js` (commentaires qui expliquent le calcul), ajouter au build.
- [ ] Step 4 : relancer → PASS. Commit.

### Task 2: carte de l'Accueil et écran « Voir plus » (`accueil.js`, `theme.css`)

**Interfaces — Consumes:** Task 1. **Produces:** `homeStatsHTML()`, `statsScreenHTML()`, actions `statsOpen`, `statsBack`, `statsPer`, `statsAddSteps` ; état `S.homeSub` (remis à `null` par `tabResolve` quand on va sur l'Accueil), `S.statsPer` (« jour » par défaut).

- [ ] Step 1 : ajouter à `teststats.py` : `.hstat` juste après `.hcal` ; 3 cases ; textes « 6 240 », « pas · / 10 000 », « Depuis Santé · il y a 5 min » / « Pas saisis à la main » ; sans rien : « — » dans la case pas, aucun chiffre, bouton « Ajouter mes pas » qui ouvre « Suivi du jour » avec `#inSteps` sur aujourd'hui ; repos → « Repos » ; séance faite 52 min → « 52 » + barre 100 % ; prévue → « / ~N » ; sport → « min · sport » ; « Voir plus › » ouvre l'écran (titre, 3 onglets, lignes Jour « Ton corps au repos (depuis minuit) », « Pas », « Séance … », « Total » ; montre « Activité de la montre ») ; Semaine et Mois : 6 barres et titre « moyenne par jour · 7 / 30 derniers jours » ; textes de « Ta dépense » (lundi, départ, manuel, coupé) ; ‹ revient ; changer d'onglet puis Accueil → Accueil ; 390 px sans débordement clair et sombre. Dans `testaccueilc.py`, l'ordre devient semaine, calories, Stats du jour, à finir vite, …
- [ ] Step 2 : lancer → FAIL.
- [ ] Step 3 : coder la carte, le sous-écran, les actions et le CSS.
- [ ] Step 4 : relancer `teststats.py` et `testaccueilc.py` → PASS. Commit.

### Task 3: carte Santé du Profil, docs

**Files:** `activite.js` (`santeCardHTML()`), `dev/src/ui.js` (1 ligne après la carte « Mes infos »), docs `domaines/nutrition.md`, `domaines/accueil.md`, `ETAT.md`, `feuille-de-route.md`, `journal.md`, `architecture.md`.

- [ ] Step 1 : test : Profil contient `.sd-sante` après « Mes infos », « bientôt », interrupteur `aria-disabled="true"` sans action.
- [ ] Step 2 : FAIL. Step 3 : coder. Step 4 : PASS. Commit.
- [ ] Step 5 : docs + message à la session Nutrition (contrat `actBurn`, cible jamais gonflée, idée « base + activité moyenne » pour les premières semaines). Commit.

### Fin
- Toute la batterie (`teststats`, `testaccueilc`, `testaccueil`, `testscenarios`, `testprogres`, `testdesign2`, `testcouleurs`), captures 390 px (Accueil avec / sans pas, avec / sans séance, Voir plus Jour / Semaine / Mois, Profil, sombre), relecture par un agent neuf, rapport.
