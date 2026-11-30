# Exercice perso (livraison 3a du bloc Exercices) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Créer, modifier et supprimer un exercice perso (iPhone + web) d'après la maquette B + C : nom, exercice proche proposé d'après le nom (« Ressemble à… ? Oui / Autre… / Non »), muscle principal sur la silhouette si « Non », matériel, « Plus d'options » replié (muscles secondaires, ce que je note, photo ou vidéo sur l'appareil, note).

**Architecture:**
- **Moteur web (`program.js`)** : `saveCustomEx`, `deleteCustomEx`, `customExForm` ; copies dans le pont pour l'iPhone.
- **Proposition d'après le nom** : `exSuggest` (TS + JS, mêmes cas que la recherche).
- **Photo ou vidéo** :
  - sur l'iPhone, fichier dans `Documents/exmedia` (expo-file-system) et liste dans AsyncStorage ;
  - sur le web, dans IndexedDB ;
  - jamais synchronisée.

**Tech Stack:** Expo SDK 58 (expo-image-picker, expo-video : galerie seulement, pas d'appareil photo ni de micro), JS du moteur, Playwright, node --test.

**Spec:** `docs/superpowers/specs/2026-11-30-bloc-exercices-design.md` (section « Livraison 3 »).

## Global Constraints

- **Exercice perso** : `program.customEx[id]` (synchronisé).
  - Forme : `{ id: 'c_<uid>', name, cat, prim, sec, focus, eq, mt, note, like?, deleted?, created }`.
  - `focus = [prim[0]]`.
  - `cat` = groupe de `prim[0]` (même table que le catalogue).
- **« Ressemble à » (`like`)** : le modèle donne
  - le mannequin (`animFor` / `patOf` / `hasAnim` suivent `like`) ;
  - les muscles (`prim`, `sec`, `focus`) ;
  - les variantes (`varRoot` suit `like`) ;
  - le repos (`program.rest[id] = restDefault(like)` à la création) ;
  - le type de mesure (`mt` du modèle, sinon `wr`) ;
  - le matériel (proposé, modifiable).
- **Modifier** : garde le même `id`, donc l'historique suit.
- **Supprimer** : `deleted: true`, après confirmation. L'exercice disparaît de la recherche, mais `getEx` le trouve encore (historique lisible).
- **Proposition `exSuggest(items, nom)`** :
  - on prend l'exercice qui reconnaît le plus de mots du nom (≥ la moitié des mots, au moins 1 mot de 4 lettres ou plus) ;
  - à égalité : les nôtres d'abord, puis les plus utilisés, puis le nom le plus court ;
  - on ne propose jamais un exercice perso supprimé ni une variante pas encore prise ;
  - rien si le nom a moins de 3 lettres.
- **« Ce que je note »** : Poids × reps (`wr`), Reps seules (`r`), Lesté +kg (`lest`), Assisté −kg (`assist`), Durée (`time`), Distance (`dist`). Enregistré en 3a, utilisé en séance en 3b.
- **Matériel** : Poulie, Haltères, Machine, Barre, Corps, Autre.
- **Bouton du bas** :
  - en création pendant une séance : « Créer et ajouter à la séance » (la carte s'ajoute à la fin) ;
  - en création hors séance : « Créer » ;
  - en modification : « Enregistrer ».
- **« Créer + »** en haut à droite de « Ajouter un exercice ». Le nom est pré-rempli avec le texte de la recherche.
- **Photo ou vidéo** :
  - choisie dans la galerie (pas d'appareil photo : pas d'autorisation caméra ni micro en plus) ;
  - vignette dans la séance (photo ; vidéo = pictogramme ▶) ;
  - affichée dans la fiche, « Bien le faire » ;
  - « Retirer » possible.
- **Design** : Black Cherry, clair et sombre. Annuler / Créer en haut, comme la maquette.

## Review Focus

1. Créer « Élévation latérale Panatta » → proposition « Élévation latérale haltères » ; « Oui » → mannequin 🎬, muscles épaules latérales, repos 1:45, matériel modifiable. Test : tâches 1 et 2.
2. Modifier le nom d'un exercice déjà fait → l'historique garde ses séances (même id). Test : tâche 1.
3. Supprimer → absent de la recherche, refusé à l'ajout, l'historique l'affiche encore avec son nom. Test : tâche 1.
4. Nom vide, ou ni modèle ni muscle → « Créer » montre ce qui manque, rien n'est créé. Test : tâches 1 (moteur) et 4 (écran web).
5. Photo d'un exercice supprimé ou absente sur cet appareil → vignette / silhouette, jamais une image cassée. Test : tâche 3 (simulateur) et 4.

---

### Task 1: Moteur (créer, modifier, supprimer, modèle)
**Files:** `dev/src/program.js` (+ `anim.js` si besoin), `dev/src/actions.js` (`createEx` passe par `saveCustomEx`), `mobile/src/data/bridge.ts` (copies + `fn.saveEx`, `fn.delEx`, `fn.exForm` ; `exSheet` renvoie `custom`, `note`, `likeName`) ; test `dev/testperso.py` (partie moteur).
- [ ] Test : `saveCustomEx({ name: 'Élévation latérale Panatta', like: 'lat_raise_db', eq: 'machine' })` →
  - id `c_…`, `prim ['delt_lat']`, `mt 'wr'` ;
  - `restDefault(id) == restDefault('lat_raise_db')` ;
  - `animFor(id) === animFor('lat_raise_db')` ;
  - `hasAnim(id)` vrai ;
  - `exVariants(id)` = celles du modèle.
- [ ] Test : sans modèle, `prim: ['obliques']` → `cat 'Abdos'`.
- [ ] Test : sans nom, ou sans modèle ni muscle → `{ error }`, rien créé.
- [ ] Test : modification → même id, nouveau nom, séance passée toujours comptée.
- [ ] Test : `deleteCustomEx(id)` → absent de `exPickItems`, `addExToLive` refusé, `getEx(id).name` toujours lisible.
- [ ] Test : `customExForm(id)` renvoie les champs.
- [ ] FAIL → implémenter → PASS → commit.

### Task 2: Proposition d'après le nom (TS + JS)
**Files:** `mobile/src/data/exsearch.ts`, `dev/src/exsearch.js`, cas `suggest` dans `exsearch.cases.json`, `exsearch.test.ts`, `testexsearch.py`.
- [ ] Cas :
  - « Élévation latérale Panatta » → `lat_raise_db` ;
  - « Curl marteau poulie » → `hammer_rope` ;
  - « Rotation Panatta » → rien (aucun mot reconnu de ≥ 4 lettres dans les cas) ;
  - « el » → rien ;
  - jamais une variante `v_` ni un exercice supprimé.
- [ ] FAIL → implémenter → PASS → commit.

### Task 3: iPhone
**Files:**
- Créer :
  - `mobile/src/app/exercice-perso.tsx` (modal) ;
  - `mobile/src/screens/exercice-perso/index.tsx` (`CustomExercise({ id?, q? })`) ;
  - `mobile/src/data/exmedia.ts` (photo/vidéo sur l'appareil : `useExMedia(id)`, `pickExMedia(id)`, `removeExMedia(id)`) ;
  - `mobile/src/data/pick.ts` (choix « Autre… » renvoyé par l'écran de recherche).
- Modifier :
  - `_layout.tsx` ;
  - `screens/ajout-exercice/index.tsx` (« Créer + », mode choix `?pick=1`) ;
  - `muscle-sheet.tsx` (libellé du bouton) ;
  - `components/ex-thumb.tsx` (`exId` → photo de l'appareil) ;
  - `screens/exercice/index.tsx` (photo/vidéo dans « Bien le faire » ; Modifier / Supprimer pour un exercice perso) ;
  - `app.json` (`expo-image-picker` : `cameraPermission: false`, `microphonePermission: false`).
- Installer : `npx expo install expo-image-picker expo-video`.
- [ ] `tsc` + `eslint` + tests node OK.
- [ ] Simulateur, en clair et en sombre :
  - Créer + depuis la recherche ;
  - proposition « Ressemble à » → Oui ;
  - Créer et ajouter → carte en séance ;
  - fiche → Modifier → nom changé ;
  - Supprimer → absent de la recherche ;
  - « Non » → silhouette → muscle.
- [ ] Commit.

### Task 4: Web
**Files:** `dev/src/ui.js` (feuille « Nouvel exercice » / « Modifier l'exercice », bouton « Créer + » de la feuille d'ajout qui remplace le « Le créer » provisoire, Modifier / Supprimer dans la fiche), `dev/src/actions.js`, `dev/src/photos.js` (photo / vidéo d'exercice dans IndexedDB), `dev/src/style.css` ; test `dev/testperso.py` (partie écran).
- [ ] Test :
  - « Créer + » → nom pré-rempli avec la recherche ;
  - proposition affichée → Oui → « Ressemble à » rempli ;
  - Plus d'options replié par défaut ;
  - « Créer et ajouter » → carte ajoutée ;
  - nom vide → message, rien créé ;
  - fiche d'un exercice perso → « Modifier » / « Supprimer » (confirmation) ;
  - sombre sans erreur JS.
- [ ] FAIL → implémenter → PASS ; non-régression (ajout, catalogue, scénarios, variantes, refus) → commit.

### Task 5: Livraison
- [ ] Planche `mobile/shots/18-exercice-perso.png`.
- [ ] ETAT, journal, mes-idees.
- [ ] Relecture finale par un relecteur neuf, corrections testées.
- [ ] Commit (sans pousser ni publier).
