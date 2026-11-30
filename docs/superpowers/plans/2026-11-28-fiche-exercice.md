# Fiche exercice (vignette, mannequin qui clignote, variantes) — plan

> Exécution : la Coordination elle-même, tâche par tâche (méthode « native »), revue de la branche à la fin.

**Goal :** vignette photo sur chaque carte de la séance iPhone ; tap → feuille avec mannequin animé qui clignote, muscles, variantes à prendre, « Bien le faire » ; même moteur dans l'app web.
**Architecture :** le moteur web (`dev/src`) gère variantes et séances ; une visionneuse `viewer.html` (mêmes fichiers 3D) est embarquée dans l'app iPhone et affichée dans une feuille native.
**Tech :** JS « global » existant + Three.js 0.147 (web) ; Expo SDK 58, Expo Router, react-native-webview, expo-image, expo-file-system, expo-asset.
**Spec :** `docs/superpowers/specs/2026-11-28-fiche-exercice-design.md`

## Global Constraints
- Jetons du design system uniquement (`mobile/src/theme.ts`, univers `muscu`) ; clair et sombre.
- Séries déjà validées jamais effacées ni déplacées ; ancien exercice → `done: true`.
- Rien de visible en plus sur la carte que la vignette ; carte web inchangée (miniature corps 3D).
- Rien ne sort de `sec/mobile` ; pas de push.

## Review Focus
1. Changer deux fois de variante sur le même exercice (A → B → C) : chaque étape garde ses séries ; pas de doublon de variante créée.
2. Prendre la variante qui est déjà l'exercice courant : bouton absent / sans effet.
3. « Garder » quand l'exercice n'est pas dans le programme (exercice ajouté) : la séance change, le programme ne change pas, pas d'erreur.
4. Hors ligne au premier lancement de la feuille avant copie des fichiers : message clair, pas d'écran blanc.
5. Variante créée puis supprimée de l'historique : `getEx` la retrouve toujours (elle reste dans `program.customEx`).

---

### Task 1 : moteur des variantes (web)
**Files :** Modify `dev/src/program.js`, `dev/src/anim.js` (`animFor`), `dev/src/actions.js` ; Test `dev/testvariante.py`.
**Produces :**
- `varKey(v) -> string` : clé stable d'une ligne de `EX_DB` (`"<id>"` si la variante a un id, sinon `"v_<parent>_<slug(nom)>"`).
- `exVariants(exId) -> [{ key, eq, name, desc, id|null, img|null, current: bool }]` (liste du parent pour une variante créée, avec la version de départ en tête).
- `ensureVariant(parentId, key) -> id` : crée l'exercice perso si besoin dans `program.customEx` (`{ id, name, cat, prim, sec, focus, parent, img }`), idempotent.
- `takeVar(i: number, key: string, keep: boolean) -> { id, added: bool }` : sans série → remplace `ex[i].id` ; avec séries → `ex[i].done = true` + insère `{ id, sets: [] }` en `i+1` ; `keep` → remplace dans `program.templates[w.name].ex` (si présent) ; remet `S.draft = {}`.
- `exImgOf(exId) -> string|null`, `animFor` remonte `getEx(exId).parent`.
**Tests (`testvariante.py`)** : `takeVar` sans série remplace ; avec 2 séries → ancien `done` avec ses 2 séries, nouveau en `i+1` vide ; brouillon kg du nouveau ≠ charge de l'ancien quand il n'a pas d'historique ; variante sans id créée une seule fois (deux prises → même id, un seul `customEx`) ; `keep` change le programme et pas un `keep:false` ; historique séparé (`exerciseHistory(nouveau)` vide) ; A → B → C garde les séries de A et B ; exercice hors programme + `keep` → pas d'erreur.

### Task 2 : clignotement « séance » + visionneuse locale
**Files :** Modify `dev/src/body3d.js` (option `work` : `bodyPaint` range les meshes `focus` / `prim` / `sec`, `S3.tick` pulse focus 0.9, prim 0.55, sec 0.3, sec en rouge pâle = mélange `--musc-prim`/couleur de repos ; chargement XHR si `location.protocol === "file:"`) ; Create `dev/src/viewer.js` ; Modify `dev/build.py` (cible `--viewer` → `dev/dist-viewer/viewer.html` tout-en-un + `body2.json` intégré, copie `body2.bin`).
**Interface visionneuse :** `viewer.html?p=<json encodé>` et `window.viewerShow({ prim, sec, focus, pat, view, dark, colors: { prim, bg } })` ; message `{ type: "ready" | "error" }` vers `ReactNativeWebView`.
**Tests :** `dev/testviewer.py` (Chrome) : aucune erreur, le canvas se dessine, l'intensité émissive d'un muscle principal change entre deux instants, celle d'un muscle non travaillé reste 0 ; 4 captures du mannequin à des instants différents.

### Task 3 : app iPhone — vignette + feuille
**Files :** Modify `mobile/src/data/bridge.ts` (vm : `img`, `pat` ; `fn.exSheet(i)`, `fn.takeVar(i, key, keep)`), `mobile/src/screens/seance/exercise-card.tsx` (vignette 64 px, `radius.md`, `t.sunken`, silhouette `figure.strengthtraining.traditional` si erreur ; tap vignette/nom → `/exercice?i=`), `mobile/src/app/_layout.tsx` (route `exercice` en `formSheet`, détentes 0.6 / 1) ; Create `mobile/src/app/exercice.tsx`, `mobile/src/screens/exercice/index.tsx`, `mobile/src/components/body-viewer.tsx` (copie des fichiers dans `Paths.document/viewer/`, vue web `file://`), `mobile/assets/viewer/` (sorties de la tâche 2), `mobile/metro.config.js` (extensions `bin`).
**Vérif :** simulateur : vignette, feuille ouverte (clair / sombre), « Prendre » sans série (remplace) et avec séries (confirmation, ajout dessous), mode avion (mannequin OK, silhouette), vidéo `simctl recordVideo`.

### Task 4 : fiche web dans le même ordre
**Files :** Modify `dev/src/program.js` (`exMuscleSheet` : mannequin d'abord, « Ciblé · Aussi », variantes avec « Prendre » + case « Garder », « Bien le faire » replié avec photos début/fin, consignes, rôles, puis reps visées / note / refus / monter / retirer inchangés), `dev/src/body3d.js` (`bodyAfterSheet` passe `work: true`).
**Tests :** `testmuscu.py` adapté (la photo est dans « Bien le faire »), `testsaisie.py`, `testscenarios.py`, `testvariante.py`, `testdesign2.py`.

### Task 5 : docs
ETAT (ligne Séance + liste « ce qui manque » mise à jour), journal, `mes-idees.md` (cocher animation / corps 3D / fiche côté iPhone, noter les ajustements §9).
