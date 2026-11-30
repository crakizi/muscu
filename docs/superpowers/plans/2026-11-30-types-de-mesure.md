# Types de mesure en séance (livraison 3b du bloc Exercices) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** La carte de séance, l'historique et la charge conseillée suivent le type de mesure de l'exercice (option B choisie par Vuthy) : poids × reps, reps seules, lesté (+kg), assisté (−kg), durée (chrono ▶ dans la carte, « Arrêter et noter », « Noter sans chrono »), distance (km + durée). iPhone + web.

**Architecture:**
- **Un module de mesure pur**, écrit deux fois avec les mêmes cas de test (comme la recherche) :
  - `dev/src/measure.js` (moteur web) ;
  - `mobile/src/data/measure.ts` (iPhone) ;
  - cas communs `mobile/src/data/measure.cases.json`.
- **Moteur web** : `core.js`, `program.js`, `actions.js`, `ui.js`, `fatigue.js` passent par ce module (filtre des séries, comparaison ▲ ＝ ▼, record, courbe, conseil, affichage).
- **iPhone** :
  - le pont calcule dans la vue web ce qui demande l'historique (filtre, record) et envoie `mt` + le poids du corps ;
  - le reste (affichage, ▲ ＝ ▼, pastille du conseil hors poids × reps) est calculé côté iPhone avec `measure.ts` ;
  - `mtOf` est copié dans le pont (l'app web publiée ne l'a pas encore).

**Tech Stack:** Expo SDK 58 (expo-haptics), JS du moteur, Playwright, node --test.

**Spec:** `docs/superpowers/specs/2026-11-30-bloc-exercices-design.md` (section « Livraison 3 : décidé avec Vuthy le 30/11 », option B de la carte).

## Global Constraints

- **Types** (`mt`) : `wr` Poids × reps, `r` Reps seules, `lest` Lesté +kg, `assist` Assisté −kg, `time` Durée, `dist` Distance. Absent = `wr`.
- **`mtOf(id)`** :
  - `getEx(id).mt` (catalogue, exercice perso) ;
  - sinon `EX_MT` : `pull_up` et `dips` → `lest` (spec : « tractions = lesté ») ;
  - sinon variante (`parent`) : nom contenant « assist » → `assist` ; variante machine ou poulie → `wr` ; sinon le type du parent ;
  - sinon `wr`.
- **Série enregistrée** (compatible avec l'ancien moteur, jamais de NaN) :
  - `wr` / `r` / `lest` / `assist` : `{ w, r, rir, wu, t }` (`w` = charge, 0, lest ou aide) ;
  - `time` : `{ w: 0, r: 0, sec, wu, t }` ;
  - `dist` : `{ w: 0, r: 0, km, sec, wu, t }`.
- **Série de travail** : pas échauffement et (`r > 0` ou `sec > 0` ou `km > 0`).
- **Score d'une série** (`bw` = dernier poids du corps, sinon 75) :
  - `wr` : 1RM estimé `w × (1 + r/30)` ;
  - `lest` : 1RM estimé de `bw + w` ;
  - `assist` : 1RM estimé de `max(0, bw − w)` ;
  - `r` : reps ; `time` : secondes ; `dist` : km.
- **▲ ＝ ▼ d'une série** (`setCmp`) :
  - `wr` / `lest` / `assist` : même `w` → les reps ; sinon le score à ± 1 % près ;
  - `r` : les reps ; `time` : les secondes ;
  - `dist` : même km → le plus rapide gagne ; sinon les km.
- **Affichage** (`fmtSet` / `fmtShort`) :
  - `wr` : « 80 kg × 8 » / « 80×8 » ;
  - `r` : « 12 reps » / « 12 » ;
  - `lest` : « +10 kg × 8 » / « +10×8 », et à 0 kg « 8 reps » / « 8 » ;
  - `assist` : « Aide 20 kg × 8 » / « −20×8 », et à 0 kg « 8 reps » / « 8 » ;
  - `time` : « 45 s », « 1:30 » à partir d'une minute (pareil en court) ;
  - `dist` : « 2,5 km · 12:30 » / « 2,5 km ».
- **Conseil (pastille)** :
  - `wr` : inchangé ;
  - `lest` : règle de `wr`, textes avec « + » (« ▲ Objectif +12,5 kg × 6+ ») ;
  - `r` :
    - toutes ≥ haut → « ▲ Objectif 12+ reps » (« continue à monter, ou ajoute du lest ») ;
    - une < bas → « Objectif 8-12 reps » ;
    - sinon « Objectif 12 reps » ;
  - `assist` (aide la plus petite de la dernière fois) :
    - toutes ≥ haut → aide − incrément : « ▲ Objectif aide 15 kg × 8+ », ou « ▲ Objectif sans aide × 8+ » à 0 ;
    - une < bas → « Objectif aide 20 kg × 8-12 » ;
    - sinon « Objectif aide 20 kg × 12 » ;
  - `time` :
    - 1re fois « Tiens le plus longtemps possible » ;
    - sinon « Objectif {meilleur + 5 s} » ;
  - `dist` :
    - 1re fois « Note ta distance et ton temps » ;
    - sinon « Objectif 2,5 km en moins de 12:30 » (la meilleure distance de la dernière fois, son temps).
- **Pré-remplissage** :
  - `r` / `lest` / `assist` : comme `wr` ;
  - `time` : la série d'avant, sinon l'objectif, sinon la même série la dernière fois, sinon 30 s ;
  - `dist` : la série d'avant, sinon la même série la dernière fois, sinon 1 km en 10 min.
- **Carte** (iPhone et web, option B) :
  - `wr` : inchangée ;
  - `r` : un seul champ « Reps » ;
  - `lest` : « Lest +kg » × « Reps » ;
  - `assist` : « Aide −kg » × « Reps » ;
  - `dist` : « km » (± 0,5) et « min » (± 1) ;
  - `time` : « Durée (s) » (± 5), le bouton principal « ▶ Lancer le chrono », et en dessous « Noter 45 s sans chrono ».
  - **Chrono en marche** :
    - gros compteur m:ss, « Objectif 50 s » ;
    - « ■ Arrêter et noter » et « Annuler » ;
    - vibration quand l'objectif est atteint.
  - Le chrono survit à un nouveau dessin de la carte et au passage dans la fiche.
  - Barre de disques seulement pour `wr`. RIR caché pour `time` et `dist`.
- **Historique (fiche)** :
  - Record :
    - `wr` : « 80 kg × 8 » + « 1RM estimé 101 kg » ;
    - `lest` / `assist` : `fmtSet` + « Force estimée 112 kg (avec ton poids) » ;
    - `r` / `time` / `dist` : `fmtSet`.
  - Titre de la courbe :
    - `wr` : « 1RM estimé » ;
    - `lest` / `assist` : « Force estimée » ;
    - `r` : « Meilleure série » ;
    - `time` : « Meilleur temps » ;
    - `dist` : « Plus longue distance ».
  - Unité sous la courbe selon le type.
- **Fourchette de reps** de la fiche : cachée pour `time` et `dist`.
- **Calories** : les séries `time` / `dist` ne comptent pas encore (`setKcal` renvoie 0 sans reps), à noter pour plus tard.

## Review Focus

1. **Tractions déjà notées avant** (`w` = 0 ou un lest) : ▲ ＝ ▼, record et conseil restent justes, l'affichage devient « 8 reps » / « +10 kg × 8 ». Test : tâche 2.
2. **Série chronométrée** : elle apparaît dans « Dernière fois », l'historique, le record et le conseil suivant (pas filtrée comme une série à 0 rep). Tests : tâches 1, 2 et 4.
3. **Chrono lancé, puis la carte redessinée** (autre série validée, fiche ouverte puis fermée) : il continue. « Annuler » ne note rien. Tests : tâche 3 (web) et 4 (simulateur).
4. **Assisté** : moins d'aide avec autant de reps = ▲ (jamais ▼). Test : tâche 1.
5. **Progrès / détail de séance du web** avec des séries en durée : pas de « 0 kg × 0 », pas d'erreur JS. Test : tâche 3.

---

### Task 1: Module de mesure (JS + TS, mêmes cas)
**Files:** créer `dev/src/measure.js`, `mobile/src/data/measure.ts`, `mobile/src/data/measure.cases.json`, `mobile/src/data/measure.test.ts`, `dev/testmesure.py` (partie module, Node) ; `dev/build.py` (measure.js après exsearch.js).
**Produces:** `MT_KINDS`, `isWorkSet(s)`, `setScore(s, mt, bw)`, `setCmp(cur, prev, mt, bw)`, `fmtSet(s, mt)`, `fmtShort(s, mt)`, `fmtDur(sec)`, `sugM(mt, lastSets, [lo, hi], inc)` → `{ kind, w, sec, km, lo, hi, top }`, `sugPillM(s, mt)` → `{ up, goal, why }`, `volM(sets, mt, bw)`, `curveLabel(mt)`, `scoreUnit(v, mt)`.
- [ ] Cas (JSON) :
  - `fmtSet` / `fmtShort` des 6 types, y compris lest / aide à 0 et 1:30 ;
  - `setCmp` :
    - assisté : moins d'aide, mêmes reps → 1 ;
    - lesté : `+10×5` vs `+5×10` à 80 kg → −1 ;
    - durée : 50 vs 45 → 1 ;
    - distance : mêmes km plus vite → 1 ;
  - `sugM` + `sugPillM` : `r` (up / under / keep), `assist` (up vers 0 → « sans aide »), `time` (first, keep + 5 s), `dist` ;
  - `isWorkSet` d'une série `{ sec: 40 }`.
- [ ] FAIL (node + python) → implémenter → PASS → commit.

### Task 2: Moteur web
**Files:** `dev/src/core.js` (`workSets`, `exHistInfo`, `exHistHTML`, `workoutRecords`, `suggestion`, `sugPill`, `stalled`), `dev/src/program.js` (`EX_MT`, `mtOf`, `ghostCmp` / `ghostSummary` avec `mt`, `exDraft`), `dev/src/fatigue.js` ; test `dev/testmesure.py` (partie moteur, Playwright).
- [ ] Test :
  - `mtOf` : `pull_up` lest, gainage catalogue time, variante « Tractions assistées » assist, « Dips machine » wr, exercice perso time ;
  - `exerciseHistory` garde une série `{ sec: 40 }` ;
  - record / `exHistInfo` en durée = meilleur temps ;
  - `suggestion` d'un gainage → objectif + 5 s ;
  - tractions à `w` 0 → `suggestion` dit des reps ;
  - `ghostCmp` assisté.
- [ ] FAIL → implémenter → PASS ; non-régression (historique, charge, muscu) → commit.

### Task 3: Carte web + chrono
**Files:** `dev/src/program.js` (`exCard`, `setLbl`), `dev/src/actions.js` (`logSet`, `editSet`, `dStep`, `chronoGo`, `chronoStop`, `chronoCancel`), `dev/src/ui.js` (détail de séance, Progrès, fourchette cachée), `dev/src/style.css` ; test `dev/testmesure.py` (partie écran).
- [ ] Test :
  - gainage : champ Durée, « ▶ Lancer le chrono » → compteur → « Arrêter et noter » → série « x s » ;
  - « Noter 45 s sans chrono » → série 45 s ;
  - « Annuler » → rien ;
  - chrono qui survit à `render()` ;
  - reps seules : un seul champ ;
  - tractions « +10 kg × 8 » ;
  - assisté « Aide 20 kg × 8 » ;
  - distance « 2,5 km · 12:30 » ;
  - historique en durée ;
  - Progrès et détail de séance sans « 0 kg » ;
  - sombre sans erreur JS.
- [ ] FAIL → implémenter → PASS ; non-régression (scénarios, saisie, disques, historique, charge, perso, ajout) → commit.

### Task 4: iPhone
**Files:**
- Modifier :
  - `mobile/src/data/bridge.ts` : `mtOf` copié, `work` et `best` avec la mesure, `mt` / `bw` / `draft.sec` / `draft.km` dans la vue, `log` / `edit` avec `sec` et `km`, `exHist` avec `mt` / `bw` / `sec` / `km`, `exSheet.mt` ;
  - `ghost.ts`, `history.ts`, `sug.ts` (avec `mt`, + tests) ;
  - `screens/seance/exercise-card.tsx`, `sug-pill.tsx` ;
  - `screens/exercice/historique.tsx`, `screens/exercice/index.tsx` (fourchette cachée).
- Créer : `mobile/src/data/chrono.ts` (chrono par séance + carte, hors du composant, + test).
- [ ] Tests node, `tsc`, `eslint`.
- [ ] Simulateur, clair et sombre :
  - gainage : chrono ▶ → compteur → Arrêter et noter → série ;
  - Noter sans chrono ;
  - tractions lestées ;
  - historique en durée.
- [ ] Commit.

### Task 5: Livraison
- [ ] Planche `mobile/shots/19-types-de-mesure.png`.
- [ ] ETAT, journal.
- [ ] Relecture finale par un relecteur neuf, corrections testées.
- [ ] Commit (sans pousser ni publier).
