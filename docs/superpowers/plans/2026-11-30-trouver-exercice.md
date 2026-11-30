# Trouver un exercice (livraison 2 du bloc Exercices) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Écran « Ajouter un exercice » (iPhone + web) d'après `maquette-recherche.png` : recherche FR/EN/synonymes avec fautes tolérées, bouton « Muscle » (silhouette face/dos), pastilles de matériel, onglets Récents / Plus utilisés / Tous, filtres actifs en étiquettes + nombre ; ajout à la séance en cours.

**Architecture:**
- **Moteur (web)** : il fournit la liste des exercices trouvables (nos exercices, catalogue, exercices perso, variantes pas encore prises) et les statistiques d'usage (`exPickItems()`, `exUseStats()` dans `program.js`). Le pont en garde une copie pour l'iPhone tant que le web n'est pas publié.
- **Recherche** : écrite deux fois, en TS (`mobile/src/data/exsearch.ts`) et en JS (`dev/src/exsearch.js`). Les deux versions passent les mêmes cas de test (`mobile/src/data/exsearch.cases.json`).
- **Matériel** de nos exercices et variantes : calculé par le générateur du catalogue (`EX_EQ`).

**Tech Stack:** Expo SDK 58 (expo-router formSheet, react-native-svg, FlatList), JS du moteur, Playwright, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-30-bloc-exercices-design.md` (section « Écran Ajouter un exercice », « Feuille Muscle », « Recherche »).

## Global Constraints

- **Au plus 3 lignes de commandes** au-dessus de la liste :
  - ligne 1 : recherche + « Muscle » ;
  - ligne 2 : pastilles de matériel ;
  - ligne 3 : onglets Récents / Plus utilisés / Tous, **ou**, dès qu'on tape ou qu'un filtre est actif, les étiquettes « Épaules ✕ · Poulie ✕ » + « N exercices ».
- **Pastilles de matériel** : `Tout`, `Poulie` (poulie), `Haltères` (halteres), `Machine` (machine), `Barre` (barre), `Poids du corps` (corps). `autre` n'apparaît que dans Tout.
- **Feuille Muscle** :
  - 7 noms : Pecs, Dos, Épaules, Biceps, Triceps, Jambes, Abdos (un nom = le groupe entier) ;
  - toucher le corps = la partie précise (groupe de volume de `MUSCLES[m][1]`, ex. « Mollets », « Épaules arrière ») ;
  - bouton « Voir N exercices ».
- **Recherche** :
  - texte sans accents, minuscules, sans tirets ;
  - chaque mot tapé correspond au début d'un mot du nom FR, du nom EN, d'un nom anglais de doublon (`EX_EN`) ou d'un synonyme ;
  - faute tolérée : 1 lettre dès 4 lettres, 2 dès 8 ;
  - petit dictionnaire d'abréviations et de mots FR↔EN.
- **Classement des résultats** :
  1. mots exacts avant fautes ;
  2. puis les plus utilisés ;
  3. puis nos exercices (🎬) et les perso ;
  4. puis muscu avant étirements / cardio / sauts ;
  5. puis le nom le plus court.
- **Ordre des onglets** :
  - Récents = date de dernière utilisation (seulement les exercices déjà faits) ;
  - Plus utilisés = nombre de séances ;
  - Tous = alphabétique.
- **Ligne d'exercice** :
  - vignette ;
  - nom, et 🎬 si mannequin ;
  - sous-titre « partie du muscle · matériel » (+ « · utilisé N fois » si N > 0) ; pour une variante pas encore prise, « variante de <exercice> ».
- **« Créer + »** : pas dans cette livraison (livraison 3).
- **Ajout** : à la fin de la séance en cours. Une variante pas encore prise est créée comme aujourd'hui (`ensureVariant`).
- **Point d'entrée sur l'iPhone** : « + Ajouter un exercice » en bas de la séance, au-dessus de « Terminer » (prévu au spec, livraison 4).
- **Design** : Black Cherry (`useTokens('muscu')`), clair et sombre.

## Review Focus

1. Une variante pas encore prise est choisie deux fois → un seul exercice créé (id stable `v_…`), deux cartes dans la séance. Test : tâche 3.
2. Recherche vide + aucun historique → l'onglet Récents montre une phrase d'aide, jamais une liste vide muette. Test : tâche 2 (TS) et tâche 5 (web).
3. Faute de frappe : « elevaton laterale » et « tricpes » trouvent bien les exercices. Mais « curl » ne doit pas faire remonter « crunch » devant les curls. Test : tâche 2 (cas partagés).
4. Filtre Muscle + matériel sans résultat → « 0 exercice » et une phrase pour enlever un filtre. Test : tâches 2 et 5.
5. Un exercice perso supprimé (`deleted: true`) n'apparaît pas. Test : tâche 3.

---

### Task 1: Matériel de nos exercices et variantes (`EX_EQ`)

**Files:** Modify `dev/tools/exlib.py`, `dev/tools/test_exlib.py`, `dev/tools/exlib_muscles.json` (+ correction « Bent Over Low-Pulley Side Lateral » → `delt_post`), `mobile/src/data/exlib-inject.ts`. Regenerate `dev/src/exlib.js`, `mobile/src/data/exlib.json` (`{lib, en, eq}`).

**Interfaces:**
- Produces : `window.EX_EQ: Record<id | clé de variante, 'poulie'|'halteres'|'machine'|'barre'|'corps'|'autre'>` pour les 40 exercices de `EX_DB` et leurs variantes (clé `varKey`). Le reste de `EX` passe par `x.eq` (catalogue).
- Règle :
  1. matériel de la base de la photo (cable → poulie, dumbbell → halteres…) ;
  2. sinon d'après le nom : `/smith|machine|presse|pec deck/` → machine, `/poulie|corde|câble/` → poulie, `/barre|ez/` → barre, `/haltère/` → halteres, `/traction|dips|pompe|poids du corps|lest/` → corps ;
  3. sinon la colonne `EX_DB` (poulie → poulie, machine → machine, libre → halteres).

- [ ] Test : `EX_EQ.lat_raise_cable == 'poulie'`, `EX_EQ.lat_raise_db == 'halteres'`, `EX_EQ.bench_press == 'barre'`, `EX_EQ.pull_up == 'corps'`, `EX_EQ.leg_press == 'machine'`, `EX_EQ['v_lat_raise_db_assis'] == 'halteres'`, toutes les valeurs sont dans la liste ; `Bent_Over_Low-Pulley_Side_Lateral` prim `['delt_post']`. → FAIL, implémenter, PASS. Le test d'injection iPhone vérifie `win.EX_EQ.bench_press === 'barre'`.
- [ ] Commit.

### Task 2: Recherche (TS + JS, mêmes cas)

**Files:** Create `mobile/src/data/exsearch.ts`, `mobile/src/data/exsearch.test.ts`, `mobile/src/data/exsearch.cases.json`, `dev/src/exsearch.js`, `dev/testexsearch.py` (exécute `exsearch.js` dans Node avec les mêmes cas).

**Interfaces:**
- `type PickItem = { id: string; name: string; sub?: string; en: string[]; syn: string[]; prim: string[]; eq: Eq; img: string | null; anim: boolean; kind: string; mine: boolean }` (`mine` = un des nôtres ou perso).
- `type Stats = Record<string, { n: number; last: number }>`
- `type Filter = { q: string; eq: Eq | null; mus: string[] | null; tab: 'recent' | 'top' | 'all' }` (`mus` = ids de muscles acceptés dans `prim`).
- `exNorm(s: string): string` ; `exSearch(items: PickItem[], f: Filter, stats: Stats): PickItem[]`. Sans `q` ni filtre, l'onglet s'applique ; sinon recherche sur tout.
- `GROUPS: { key: string; label: string; muscles: string[] }[]` (les 7 noms) ; `PARTS: Record<string, string[]>` (groupe de volume → muscles).
- Même API en JS (`exNorm`, `exSearch`, `EX_GROUPS`, `EX_PARTS`) dans `dev/src/exsearch.js`, chargé après `exlib.js`.

- [ ] Les cas partagés (`exsearch.cases.json`, une petite liste d'items + stats + requêtes → ids attendus, dans l'ordre) couvrent :
  - « élévation latérale » ;
  - « lat raise » → l'exercice dont l'`en` contient « Lateral Raise » ;
  - « elevaton laterale » (faute) ;
  - « tricpes » ;
  - « curl » → aucun « Crunch » avant un curl ;
  - « rdl » → soulevé de terre roumain ;
  - « pushdown » ;
  - filtre `eq: 'poulie'` ;
  - filtre muscle Épaules + Poulie ;
  - tab `recent` sans stats → `[]` ;
  - tab `top` trié par `n` ;
  - tab `all` alphabétique ;
  - égalité de score : le plus utilisé d'abord ;
  - `kind: 'etirement'` après la muscu.
- [ ] `node --test src/data/exsearch.test.ts` et `python3 testexsearch.py` → FAIL. Implémenter les deux, puis → PASS.
- [ ] Commit.

### Task 3: Liste et statistiques du moteur + ajout à la séance

**Files:** Modify `dev/src/program.js`, `dev/src/actions.js`, `mobile/src/data/bridge.ts` (polyfills `exPickItems`, `exUseStats` si absents ; `fn.exPick()` → `{ items, stats }` ; `fn.addEx(id)` → index ajouté ou null). Test : `dev/testajout.py` (partie moteur).

**Interfaces:**
- `exPickItems(): PickItem[]` contient :
  - `Object.values(EX)` ;
  - les exercices perso non supprimés ;
  - les variantes de `EX_DB` sans `v[3]` pas encore créées (`sub: 'variante de ' + nom du parent`, `anim` du parent, `img: v[4]`).
- `en` = `[x.en]` + `EX_EN[id]`.
- `eq` = `x.eq || EX_EQ[id] || 'autre'`.
- `img` = `exImgOf(id)`.
- `exUseStats(): Stats` sur toutes les séances terminées et en cours.
- `addExToLive(id): number | null` : `ensureVariant` si clé `v_` pas créée, puis `push({ id, sets: [] })`, puis `S.draft = {}`.

- [ ] Test (`testajout.py`) :
  - `exPickItems()` contient `f_Barbell_Curl`, `lat_raise_db`, `v_lat_raise_db_assis` (sub « variante de Élévation latérale haltères ») ;
  - aucun `deleted` ;
  - `exUseStats().lat_raise_cable.n == 1` après une séance ;
  - `addExToLive('v_lat_raise_db_assis')` deux fois → 2 cartes, 1 seul exercice perso créé.
  → FAIL, implémenter, PASS.
- [ ] Commit.

### Task 4: Écran iPhone + feuille Muscle + bouton de séance

**Files:**
- Create :
  - `mobile/src/app/ajout-exercice.tsx` (route, formSheet `[1]` plein, déclarée dans `_layout.tsx`) ;
  - `mobile/src/screens/ajout-exercice/index.tsx` (`AddExercise`) ;
  - `mobile/src/screens/ajout-exercice/muscle-sheet.tsx` (`MuscleSheet`, silhouette `react-native-svg` face/dos avec zones touchables + 7 noms + « Voir N exercices ») ;
  - `mobile/src/screens/ajout-exercice/body-zones.ts` (formes des zones et groupe de volume de chacune).
- Modify : `mobile/src/app/_layout.tsx`, `mobile/src/screens/seance/index.tsx` (bouton en pointillés « + Ajouter un exercice » au-dessus de « Terminer »).

- [ ] `tsc` + `eslint` OK.
- [ ] Vérifier au simulateur :
  - bouton → écran (3 lignes) ;
  - « lat raise » → élévations ;
  - Muscle → toucher le mollet (dos) → « Mollets ✕ » + nombre ;
  - Poulie → étiquette ;
  - toucher une ligne → retour à la séance, nouvelle carte en bas ;
  - captures clair et sombre.
- [ ] Commit.

### Task 5: Même écran sur le web

**Files:** Modify `dev/src/ui.js` (`exPickerSheet('add')` refait ; « swap » inchangé), `dev/src/actions.js` (`exEqSet`, `exTabSet`, `exMusOpen`, `exMusSet`, `exFilterDel`, `pickEx` → `addExToLive`), `dev/src/style.css`. Test : `dev/testajout.py` (partie écran).

- [ ] Test :
  - au plus 3 lignes de commandes au-dessus de `#exList` ;
  - « lat raise » ;
  - « tricpes » ;
  - pastille Poulie → étiquette « Poulie ✕ » + « N exercices » ;
  - Muscle → « Épaules » → étiquette ;
  - « ✕ » enlève le filtre ;
  - Récents vide = phrase d'aide ;
  - 0 résultat = phrase ;
  - toucher une ligne → carte ajoutée ;
  - sombre sans erreur JS.
  → FAIL, implémenter, PASS.
- [ ] Non-régression : scénarios, catalogue, variantes, refus.
- [ ] Commit.

### Task 6: Livraison

- [ ] Planche `mobile/shots/17-ajout-exercice.png` (iPhone clair/sombre, feuille Muscle, filtres actifs, web).
- [ ] ETAT, journal, ligne dans `mes-idees.md`.
- [ ] Commit (sans pousser ni publier).
