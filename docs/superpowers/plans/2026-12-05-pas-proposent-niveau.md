# Les pas proposent un niveau d'activité — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dans le « Bilan de la semaine », proposer en un toucher un autre niveau d'activité quand les pas notés le montrent, sans jamais changer la cible tout seul.

**Architecture:** Une fonction pure `stepLevelSuggest()` dans `dev/src/nutrition.js` (à côté de `weekReview` / `checkinCardHTML`) calcule la proposition ; `stepLevelHTML()` l'affiche dans la carte du bilan ; deux actions `NUT_ACT` (« Passer à X », « Non »). Aucune autre fonction ne change, `targets()` non plus.

**Tech Stack:** JS sans framework concaténé par `dev/build.py --local` ; test Playwright Python + Chrome du Mac.

**Spec:** `docs/superpowers/specs/2026-12-05-pas-proposent-niveau-design.md`

## Global Constraints
- Niveaux : `[[1.4, "Peu actif"], [1.55, "Modéré"], [1.7, "Actif"], [1.85, "Très actif"]]` (mêmes valeurs que la liste du Profil, `ui.js:569`).
- Limites de pas : 7 500 · 10 000 · 12 500 ; marge 500 pas ; au moins 7 jours avec pas sur les 14 derniers jours finis ; « Non » = 28 jours ; cran muscu dès 3 séances terminées par semaine.
- Seulement si `!profile().manualKcal && !adaptiveTDEE().ok`.
- Jamais de changement de `targets()` / `tDay()` ; la cible ne bouge que par le toucher « Passer à X ».
- Textes exacts : « Tes pas : **{avg} par jour** ({n} j notés). Plutôt « {to} » que « {from} ». » ; avec cran : « Tes pas : **{avg} par jour** ({n} j notés) et {s} séances par semaine. Plutôt … » ; « {±kcal} kcal par jour » ; boutons « Passer à {to} » et « Non ».
- Français simple ; couleurs Nutrition (Deep Ocean) gardées.

## Review Focus
1. Niveau du Profil hors liste (ex. 1,5 d'un vieux profil) → étiquette du niveau le plus proche, calcul des kcal avec la vraie valeur.
2. Pas notés en texte (« 11500 ») → comptés comme un nombre.
3. Faute de frappe énorme (ex. 115 000 pas) → jour ignoré (plus de 50 000 pas = impossible, _choix de Claude_), sinon il fausse la moyenne.
4. Pas d'aujourd'hui (jour pas fini) → pas comptés.
5. Séance en cours (`live`) → pas comptée comme séance terminée.

---

### Task 1: Calcul et affichage de la proposition

**Files:**
- Modify: `dev/src/nutrition.js` (près de `weekReview` / `checkinCardHTML` l.141-165, et `NUT_ACT`)
- Create: `dev/teststeps.py` (serveur propre, `PORT` par défaut 8859, comme `dev/testrate.py`)

**Interfaces:**
- Produces: `stepLevelSuggest() -> null | { avg: int, n: int, sess: number, from: number, to: number, fromL: string, toL: string, dKcal: int }` ; `stepLevelHTML() -> string` ; actions `NUT_ACT.stepLvlYes`, `NUT_ACT.stepLvlNo` ; donnée synchronisée `stepLvlNo = { at: "AAAA-MM-JJ" }`.
- Consumes: `actSource(k)` si défini (branche Accueil), sinon `day(k).steps` ; `workouts()`, `bmr`, `latestWeight`, `GOALS`, `adaptiveTDEE`, `profile`.

- [ ] **Step 1: Écrire `dev/teststeps.py`** — chaque `check` remet à zéro (`clearAll`, profil `{activity: 1.55, goal: "recomp"}`), pose des jours `d-<date>` avec `steps` sur les jours finis, puis vérifie :
  - aucun pas → `stepLevelSuggest() === null`
  - 6 jours à 11 500 → `null`
  - 7 jours à 11 500 → `{from: 1.55, to: 1.7, avg: 11500, n: 7}` et `dKcal == round10(bmr × 0,15 × 0,95)` (> 0)
  - 7 jours à 11 500 + 7 jours sans pas → `avg == 11500`
  - 7 jours à 10 300 → `null` (marge)
  - 7 jours à 5 000 → `to == 1.4`, `dKcal < 0`
  - 7 jours à 8 500 + 6 séances terminées sur 6 jours différents → `to == 1.7` ; avec 2 séances → `null` ; avec 5 terminées + 1 `live` → `null`
  - `manualKcal: 2500` → `null` ; dépense mesurée (14 jours de repas à 2 500 kcal + 4 pesées sur 12 jours) → `null`
  - activité 1.5 + 7 jours à 11 500 → `fromL == "Modéré"`, `dKcal == round10(bmr × 0,2 × 0,95)`
  - pas en texte « 11500 » → compté ; un jour à 115 000 + 7 jours à 11 500 → `avg == 11500`
  - 6 jours à 11 500 + aujourd'hui à 11 500 → `null`
  - Journal d'aujourd'hui, sans pesée ni repas : la carte « Bilan de la semaine » montre la phrase exacte et « +N kcal par jour » ; « Non » → la phrase disparaît et `stepLvlNo.at == today` ; `stepLvlNo.at` il y a 28 jours → revient ; « Passer à Actif » → `profile().activity == 1.7`, plus de phrase
  - avec cran : la phrase contient « et 3 séances par semaine »
  - aucune erreur de console

- [ ] **Step 2: Lancer et voir ROUGE** — `cd dev && python3 build.py --local && PORT=8859 python3 teststeps.py` → échecs « stepLevelSuggest is not defined ».

- [ ] **Step 3: Coder dans `dev/src/nutrition.js`** — constantes `STEP_LEVELS`, `STEP_BANDS = [7500, 10000, 12500]`, `STEP_MARGIN = 500`, `STEP_MIN_DAYS = 7`, `STEP_WINDOW = 14`, `STEP_NO_DAYS = 28`, `STEP_MAX = 50000`. Niveau proposé : `lvl(x) = min(3, nb de limites ≤ x + (séances/sem ≥ 3 ? 1 : 0))` ; `cur` = index du niveau le plus proche de `profile().activity` ; proposer `lvl(avg)` seulement si `lvl(avg) > cur` et `lvl(avg − 500) > cur`, ou `lvl(avg) < cur` et `lvl(avg + 500) < cur`. Séances = jours distincts avec une séance non `live` dans la fenêtre, ÷ 2. `dKcal` = arrondi à 10 de `bmr × (to − p.activity) × (1 + GOALS[goal].factor)`. Dans `checkinCardHTML` : la carte s'affiche si `R.n || R.I.n || suggestion` ; l'encadré va après le bloc `wkrev-l` (hors du lien vers l'historique). « Passer à X » : `Store.set("profile", …activity: to)` puis toast « Niveau d'activité : X. Objectif N kcal ».

- [ ] **Step 4: Lancer et voir VERT** — même commande → tout OK, puis `PORT=8853 python3 testrate.py` et `PORT=8856 python3 testscenarios.py` (seul échec admis : « Copier hier », lié au jour).

- [ ] **Step 5: Commit** — `git add dev/src/nutrition.js dev/teststeps.py docs/superpowers/` ; message en français.

**Rulings (après la relecture) :** jour Santé lu avant 20 h ignoré (`STEP_HEALTH_H`) ; cran de la muscu : monter dès 3 séances par semaine, le garder dès 2 (fonctions `up` / `down`) ; séances dites dès qu'il y en a ; moyenne affichée `Math.floor` à la centaine ; `teststeps.py` passe à 44 contrôles. Coût si faux : une proposition de niveau en moins ou en retard, jamais une cible changée toute seule.

**Ruling (choix de Vuthy, 05/12, « Non, les pas seuls ») :** cran de la muscu retiré (`up` / `down` et le champ `sess` supprimés) ; la phrase ne parle plus des séances ; `teststeps.py` à 44 contrôles.

### Task 2: Livraison

**Files:** `dev/shots/nutrition/bilan-pas-niveau.png` (390×844, clair), `docs/ETAT.md`, `docs/domaines/nutrition.md`, `docs/journal.md`, `docs/architecture.md` (ligne du nouveau test).

- [ ] Capture de la carte avec la proposition (données d'exemple + 7 jours de pas).
- [ ] ETAT (ligne Nutrition, dernier commit), fiche Nutrition (Fait, décision), journal (entrée du 05/12), architecture (test `teststeps.py`).
- [ ] Remettre les fichiers modifiés par les tests (`git checkout` des captures et de `dev/index.local.html`) ; commit.
