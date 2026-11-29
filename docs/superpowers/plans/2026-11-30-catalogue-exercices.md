# Catalogue d'exercices (livraison 1 + 1b du bloc Exercices) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ajouter les 768 exercices de free-exercise-db (hors doublons) à l'app web et iPhone : noms français, muscles de l'app, vignettes hors ligne, 🎬 pour le mannequin, consignes françaises (1b).

**Architecture:** Un script Python génère, à partir de `exercises.json` (version `@f00c92c`) et de fichiers de traduction relus, `dev/src/exlib.js` (moteur web) et `mobile/src/data/exlib.json` (iPhone). Le chargeur ajoute les entrées dans `EX`. Le pont injecte les mêmes données tant que le web n'est pas publié. Les vignettes 192 px sont des fichiers de l'app iPhone, copiées dans le web au build.

**Tech Stack:** Python 3 + Pillow (génération), JS du moteur (`dev/src`), Expo SDK 58 (`expo-image`), Playwright (tests web), `node --test` (tests iPhone).

**Spec:** `docs/superpowers/specs/2026-11-30-bloc-exercices-design.md`

## Global Constraints

- Identifiant d'un exercice du catalogue : `f_<id free-exercise-db>` (stable).
- Photos : `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@f00c92c/exercises/<id>/<0|1>.jpg` (constante `FEDB` existante).
- Une entrée de la base dont la photo sert déjà dans `EX_DB` (108 photos) n'est pas ajoutée. Son nom anglais va dans `EX_EN[<notre id ou clé de variante>]`.
- Pas de mannequin deviné : sans `EX_ANIM` pour l'exercice ou son parent, le mouvement est `still` (debout, immobile).
- Matériel `eq` ∈ `poulie` · `halteres` · `machine` · `barre` · `corps` · `autre`. Correspondances depuis la base :
  - cable → `poulie` ;
  - dumbbell → `halteres` ;
  - machine → `machine` ;
  - barbell et e-z curl bar → `barre` ;
  - body only → `corps` ;
  - le reste → `autre`.
- Genre d'exercice `kind`, depuis la catégorie de la base :
  - strength → `muscu` ;
  - stretching → `etirement` ;
  - cardio → `cardio` ;
  - plyometrics → `sauts` ;
  - olympic weightlifting → `halterophilie` ;
  - powerlifting → `muscu` ;
  - strongman → `strongman`.
- Ne jamais écraser une entrée déjà présente dans `EX` ou dans les exercices perso.
- Commandes :
  - compiler le web : `cd dev && python3 build.py --local` ;
  - tests iPhone : `cd mobile && export PATH=/Users/vuthy/.local/node/bin:$PATH && node --test src/data/*.test.ts && npx tsc --noEmit && npx eslint src`.
- Rien n'est publié, ni poussé sur `main`.

## Review Focus

1. Sur l'iPhone, une séance passée contient un exercice `f_…` et le moteur en ligne est ancien → après l'injection, on voit le nom français (pas « f_Barbell_Curl »). Test en tâche 4.
2. Exercice de la base sans photo (3 entrées) → silhouette, jamais d'image cassée. Tests en tâches 2 et 3.
3. Ouvrir la fiche d'un exercice du catalogue → photos et corps 3D immobile, pas de mouvement de curl. Tests en tâches 2 et 4.
4. Un exercice perso ou une variante portant un id déjà présent n'est pas écrasé par le chargeur. Test en tâche 2.
5. La liste d'ajout web (≈ 900 lignes) reste fluide : images en `loading="lazy"`, pas de photo grand format dans la liste. Test en tâche 2.

---

### Task 1: Générateur du catalogue (muscles, doublons, noms français)

**Files:**
- Create: `dev/tools/exlib.py`, `dev/tools/exlib_fr.json`, `dev/tools/exlib_muscles.json`, `dev/tools/test_exlib.py`
- Generate: `dev/src/exlib.js`, `mobile/src/data/exlib.json`

**Interfaces:**
- Produces (Python) : `map_muscles(entry: dict) -> tuple[list[str], list[str]]`, `measure_type(entry) -> str`, `used_photos(program_js: str) -> set[str]`.
- Format d'une ligne `EX_LIB` : `[fedbId, nomFR, nomEN, prim[], sec[], eq, kind, mt, syn[], cues[]]` (`cues` vide jusqu'à 1b).
  - `mt` ∈ `wr`, `r`, `lest`, `assist`, `time`, `dist`.
  - `focus` = `[prim[0]]`, calculé au chargement.
- Produces (JS, `dev/src/exlib.js`, chaque nom posé sur `window`) :
  - `EX_LIB` ;
  - `EX_EN: Record<id, string[]>` ;
  - `exLibLoad(): void`, qui ajoute dans `EX` des objets `{id, name, en, cat, prim, sec, focus, note:'', img, eq, kind, mt, syn, cues, lib:true}`.
- `cat` du chargeur :
  - « Étirements » si `kind=etirement`, « Cardio » si `kind=cardio` ;
  - sinon, d'après `prim[0]` : Épaules (delt_*, rot_cuff), Pectoraux (pec_*), Biceps (biceps_*, brachialis, brachioradialis), Avant-bras (forearm), Triceps, Dos (lats, teres, traps_*, erectors), Abdos (abs, obliques), Jambes (glutes_*, quads, hamstrings, adductors, calves).

- [ ] **Step 1: Write the failing tests** (`dev/tools/test_exlib.py`, simples `assert`, lancé par `python3 -I dev/tools/test_exlib.py <exercises.json>`) :
  - `map_muscles` :
    - Side_Lateral_Raise → prim `['delt_lat']` ;
    - Face_Pull → prim contient `delt_post` ;
    - Incline_Dumbbell_Press → prim[0] `pec_up` ;
    - Hammer_Curls → prim `['brachialis','brachioradialis']` ;
    - Lying_Triceps_Press (skull) → `triceps_long` ;
    - Russian_Twist → contient `obliques`.
  - `measure_type` : Plank → `time` ; Pullups → `lest` ; Band_Assisted_Pull-Up → `assist` ; Pushups → `r` ; Barbell_Curl → `wr`.
  - Données générées :
    - `len(EX_LIB) == 876 - len(used_photos)` ;
    - aucun `fedbId` présent dans `used_photos` ;
    - toutes les entrées ont un nom FR non vide et différent de l'anglais (sauf liste blanche : « Face pull », « Hip thrust », « Good morning »…) ;
    - tous les muscles sont des clés de `MUSCLES` ;
    - `eq` et `kind` sont dans les listes ci-dessus.
- [ ] **Step 2: Run** `python3 -I dev/tools/test_exlib.py …/exercises.json` → FAIL (module absent).
- [ ] **Step 3: Implement `exlib.py`**
  - Règles de muscles du spec, puis surcharges de `exlib_muscles.json` (`{id: {prim, sec}}`).
  - `used_photos` lit les chaînes `"Majuscule_…"` de `EX_DB` dans `program.js` et garde celles qui sont des ids de la base.
  - `EX_EN` relie chaque photo en double à l'id qui l'utilise : la photo principale → l'exercice ; une photo de variante → `varKey(root, v)`. La clé de variante est recalculée en Python avec la même règle que `slugVar` : minuscules, sans accents, `[^a-z0-9]+`→`_`, 40 caractères.
- [ ] **Step 4: Écrire `exlib_fr.json`** (`{id: "nom FR"}` ou `{id: ["nom FR", [synonymes]]}`) pour les 768 entrées.
  - Glossaire fixe : Curl, Développé, Élévation, Tirage, Rowing, Écarté, Extension, Fente, Soulevé de terre, Squat, Tractions, Pompes, Gainage, Étirement, haltère(s), barre, poulie, machine, élastique, kettlebell, incliné / décliné, assis / debout / couché, unilatéral, prise serrée / large / neutre / pronation / supination.
- [ ] **Step 5: Run** les tests → PASS. Le générateur écrit `dev/src/exlib.js` et `mobile/src/data/exlib.json` (même tableau).
- [ ] **Step 6: Commit** — `Catalogue : générateur free-exercise-db (768 exercices, noms FR, muscles de l'app, doublons fusionnés)`

### Task 2: Moteur web (chargement, mannequin immobile, fiche, liste, hors ligne)

**Files:**
- Modify :
  - `dev/build.py` : `exlib.js` après `data.js` ; copie de `../mobile/assets/exthumbs/` vers `dist/exthumbs/` ; service worker ;
  - `dev/src/anim.js` : `PATTERNS.still = { base: "stand", eq: "none", A: {}, B: {} }` ; `animFor` renvoie `still` au lieu de deviner ;
  - `dev/src/program.js` : `hasAnim(id)`, `exThumb(img)`, consignes `x.cues` ;
  - `dev/src/ui.js` (`exPickerSheet`) : vignette + 🎬.
- Test: `dev/testcatalogue.py`

**Interfaces:**
- Produces :
  - `hasAnim(exId: string): boolean` = `!!(EX_ANIM[exId] || EX_ANIM[getEx(exId).parent])` ;
  - `exThumb(img: string): string` = `"exthumbs/" + img + ".jpg"`.
- Service worker : les URL de `cdn.jsdelivr.net/gh/yuhonas/free-exercise-db` et de `/exthumbs/` sont mises dans le cache `muscu-photos-1`, gardé lors des mises à jour (comme `muscu-anatomy`).

- [ ] **Step 1: Write the failing test** `dev/testcatalogue.py` (Playwright, page `index.local.html` servie sur 8765). Il vérifie :
  - `getEx('f_Barbell_Curl').name === 'Curl barre'` et `.lib === true` ;
  - `Object.keys(EX).filter(k => k.startsWith('f_')).length === 768` ;
  - `animFor('f_Plank') === PATTERNS.still` ;
  - `animFor('lat_raise_cable') === PATTERNS.latRaiseCable` ;
  - `hasAnim('v_hammer_rope_curl_marteau_halteres') === true` (variante) ;
  - `hasAnim('f_Plank') === false` ;
  - un exercice perso `customEx['f_Plank']` posé avant le chargement garde son nom ;
  - la feuille d'ajout montre 🎬 sur « Élévation latérale haltères », une `img[loading=lazy]` sur « Curl barre », et aucune `img` pour une entrée sans photo ;
  - la fiche `exMuscleSheet('f_Barbell_Curl')` montre 2 photos et ses consignes (si présentes) ;
  - une séance avec `f_Barbell_Curl` compte dans le volume Biceps de la semaine.
- [ ] **Step 2: Run** `cd dev && python3 build.py --local && python3 testcatalogue.py` → FAIL.
- [ ] **Step 3: Implement** (fichiers ci-dessus). `exLibLoad()` relance `render()` s'il existe (séances déjà affichées).
- [ ] **Step 4: Run** `testcatalogue.py` → PASS. Puis non-régression `testscenarios.py`, `testanim.py`, `testvariante.py`, `testrefus.py`, `testpwa.py` → tous OK.
- [ ] **Step 5: Commit** — `Catalogue web : 768 exercices chargés dans EX, mannequin immobile si pas de mouvement, 🎬 et vignettes dans la liste, photos gardées hors ligne`

### Task 3: Vignettes hors ligne (iPhone + web)

**Files:**
- Create :
  - `dev/tools/exthumbs.py` : télécharge les `0.jpg` (version figée) et produit `mobile/assets/exthumbs/<id>.jpg`, 192 px de large, JPEG qualité 70 ;
  - `mobile/src/data/exthumbs.ts` (généré) ;
  - `mobile/src/data/thumb-id.ts` + `thumb-id.test.ts` ;
  - `mobile/src/components/ex-thumb.tsx`.
- Modify : `mobile/src/screens/seance/exercise-card.tsx` (Thumb), `mobile/src/screens/apercu/index.tsx`, `mobile/src/screens/exercice/refus.tsx`.

**Interfaces:**
- Produces :
  - `THUMBS: Record<string, number>` (`require` des fichiers) ;
  - `thumbId(uri: string | null): string | null` (extrait `<id>` de `…/exercises/<id>/0.jpg`) ;
  - `<ExThumb uri={string|null} t={Tokens} size?={number} />`. Fichier de l'app si connu, sinon URL distante (`cachePolicy="disk"`), sinon silhouette (fond `t.sunken` + SF Symbol `figure.strengthtraining.traditional`).

- [ ] **Step 1: Write the failing test** `thumb-id.test.ts` :
  - `thumbId('https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@f00c92c/exercises/Barbell_Curl/0.jpg') === 'Barbell_Curl'` ;
  - `thumbId(null) === null` ;
  - `thumbId('https://x/y.jpg') === null`.
- [ ] **Step 2: Run** `node --test src/data/thumb-id.test.ts` → FAIL.
- [ ] **Step 3: Implement.** Lancer `exthumbs.py`, qui fait les fichiers et la carte ; les images téléchargées vont dans un dossier vide du scratchpad, lu avec `python3 -I`. Brancher `ExThumb` dans les 3 écrans.
- [ ] **Step 4: Run** tests node + `tsc` + `eslint` → OK. `du -sh mobile/assets/exthumbs` ≈ 7 Mo.
- [ ] **Step 5: Commit** — `Vignettes d'exercices dans l'app (873, 192 px) : visibles sans réseau`

### Task 4: Pont iPhone et visionneuse

**Files:**
- Modify :
  - `mobile/src/data/bridge.ts` :
    - injection : si `typeof EX_LIB === 'undefined'`, poser `window.EX_LIB` et `window.EX_EN` depuis `exlib.json`, définir `exLibLoad` (copie du chargeur), l'appeler, puis `render()` ;
    - `patOf` renvoie `'still'` sans `EX_ANIM` pour l'exercice ou son parent ;
    - `exSheet.cues` = `EX_CUES[id] || EX_CUES[root] || x.cues || []`.
  - `dev/src/viewer.js` : rien, `still` vient d'`anim.js`.
  - Recompiler `python3 build.py --viewer` et copier `dist-viewer/*` dans `mobile/assets/viewer/`.
- Test : `mobile/src/data/bridge-inject.test.ts`.

- [ ] **Step 1: Write the failing test** :
  - `INJECT` contient `typeof EX_LIB === 'undefined'` ;
  - en évaluant la partie catalogue dans un faux `window` avec `EX = { lat_raise_db: {...} }` : 768 entrées `f_`, `EX.lat_raise_db` inchangé, `EX.f_Barbell_Curl.name === 'Curl barre'`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS, puis `tsc` et `eslint`.
- [ ] **Step 5: Vérifier dans le simulateur** :
  - `exp://127.0.0.1:8081/--/exercice?id=f_Barbell_Curl` → fiche « Curl barre », 2 photos, corps 3D immobile, muscles qui clignotent ;
  - captures clair et sombre ;
  - une séance avec vignette locale, en mode avion du simulateur si possible.
- [ ] **Step 6: Commit** — `Catalogue sur l'iPhone : injecté par le pont avant publication, mannequin immobile sans mouvement connu, visionneuse recompilée`

### Task 5 (livraison 1b): Consignes françaises

**Files:** Create `dev/tools/exlib_cues.json` (`{id: ["…", "…", "…"]}`). Modify `exlib.py` (10ᵉ champ), `test_exlib.py`.

- [ ] **Step 1: Test** : chaque entrée a 2 ou 3 consignes, chacune ≤ 110 caractères, en français (aucun mot anglais du glossaire `the|your|and|with`).
- [ ] **Step 2: Run** → FAIL. **Step 3: Écrire les consignes**. On résume les instructions anglaises au ton de `EX_CUES` (impératif court, sécurité d'abord), par lots de ≈ 100.
- [ ] **Step 4: Run** générateur + tests Python + `testcatalogue.py` (consignes visibles dans la fiche) + test du pont → PASS.
- [ ] **Step 5: Commit** — `Catalogue : 2-3 consignes en français pour les 768 exercices`

### Task 6: Livraison

- [ ] Tous les tests web (`testscenarios.py` 78/78 + nouveaux) et iPhone (node, `tsc`, `eslint`).
- [ ] Planche de captures `mobile/shots/16-catalogue.png` : liste web avec 🎬 et vignettes, fiche web d'un exercice de la base, fiche iPhone en clair et sombre.
- [ ] `docs/ETAT.md`, `docs/journal.md`, `docs/architecture.md` (catalogue, générateur, vignettes). Ligne dans `.private/projet/mes-idees.md` (consignes FR, photos : choix du 30/11).
- [ ] Commit, sans pousser ni publier.
