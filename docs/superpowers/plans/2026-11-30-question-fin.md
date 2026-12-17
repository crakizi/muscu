# Question de fin de séance (livraison 5 du bloc Exercices) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** À « Terminer », si la séance a été changée (exercice ajouté, retiré, déplacé, variante ou remplaçant pris), une seule fenêtre « Terminer la séance ? » montre la liste « Changé aujourd'hui » et propose « Terminer et garder » / « Terminer, juste aujourd'hui » ; « garder » met à jour le modèle de la séance.

**Architecture:** Règle pure `sessionChanges(tpl, ex)` dans `dev/src/seanceend.js` (cas JSON partagés) ; le moteur web marque les remplacements (`from`) et les retraits « Pas envie » (`dropped`), calcule les changements avant `finishW`, et `finishLive(keep)` met à jour `program.templates[nom]`. L'iPhone lit le moteur publié : copie dans `mobile/src/data/end-inject.ts` (règle + enveloppes de `takeVar` / `takeAlt` / `dropEx`), testée dans Node avec les mêmes cas. Écran iPhone : fenêtre `terminer` (formSheet) à la place de l'`Alert`.

**Tech Stack:** JS (app web), Expo SDK 58, node:test, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-30-bloc-exercices-design.md` (objectif 5, « Question de fin », « Livraison 5 : décidé ») ; maquette `.private/analyses/concurrents/analyses-2026-11-28/planches/maquette-question-fin.png` (option B).

## Global Constraints

- Une seule fenêtre ; titre « Terminer la séance ? » ; ligne « 52 min · 15 séries · ≈ 210 kcal » ; encadré « Changé aujourd'hui » ; question « Les garder pour tes prochaines séances {nom} ? » ; boutons « Terminer et garder », « Terminer, juste aujourd'hui » ; lien « Continuer la séance ».
- Lignes : « + {nom} » (ajouté), « − {nom} » (retiré), « {ancien} → {nouveau} » (variante ou remplaçant), « Ordre changé ».
- Pas de question pour une « Séance libre » ni une séance sans modèle, ni pour les poids et les reps.
- Le programme ne change que sur « Terminer et garder ». La case « Garder pour mes prochaines séances » des variantes disparaît (iPhone et web).
- Sans changement : iPhone = la même fenêtre avec « Terminer » seul (+ « Les exercices sans série ne seront pas gardés. ») ; web = fin immédiate comme aujourd'hui.
- Le « Ne plus jamais me proposer » de « Pas envie » ne change pas.

## Review Focus

1. Variante prise après des séries (ancien terminé + nouveau dessous) puis « garder » : le modèle a le nouveau à la place de l'ancien, pas les deux.
2. Exercice retiré avec séries (caché) ou « Juste le retirer » avec séries (terminé) puis « garder » : il sort du modèle ; ses séries restent dans l'historique.
3. Ajout en fin de séance seul : « + nom », pas « Ordre changé ».
4. Moteur publié (iPhone avant « publie ») : remplacements et retraits « Pas envie » bien vus grâce aux enveloppes.
5. Double toucher sur « Terminer et garder » : une seule fin de séance.

---

### Task 1: Règle commune `sessionChanges`

**Files:** Create `dev/src/seanceend.js`, `mobile/src/data/seance-end.cases.json`, `dev/testfin.py` (partie module) ; Modify `dev/build.py`.

**Interfaces:** Produces `sessionChanges(tpl: string[], ex: {id, hidden?, dropped?, from?}[]) → { changes: {k: 'add'|'rm'|'swap'|'order', id?, from?}[], next: string[] } | null` ; `changeLines(changes, nameOf) → {sym: '+'|'−'|'→'|'↕', text}[]`.

- [ ] Step 1: cas (au moins) — rien changé → null ; ajout en fin → add seul ; retrait caché et `dropped` → rm ; déplacement → order ; variante sans série (`from`) → swap, `next` remplace à la même place ; variante après séries (ancien terminé visible + nouveau `from`) → swap, l'ancien sort de `next` ; chaîne X→Y→Z → swap X→Z ; ajout + retrait + ordre ensemble ; doublons du modèle ignorés ; lignes « + », « − », « A → B », « Ordre changé ».
- [ ] Step 2: RED (`python3 testfin.py module`). Step 3: implémenter. Step 4: GREEN. Step 5: commit.

### Task 2: Moteur web

**Files:** Modify `dev/src/program.js` (takeVar, takeAlt, dropEx, useVar : `from` / `dropped` ; `liveChanges()`, `finishLive(keep)`), `dev/src/actions.js` (swap du sélecteur : `from`) ; `dev/testfin.py` (partie moteur).

**Interfaces:** Produces `liveChanges() → ({changes, next, lines}) | null` (null : pas de séance, Séance libre, sans modèle, rien changé) ; `finishLive(keep: boolean)` (garde : `program.templates[nom].ex = next`, puis `ACT.finishW()`).

- [ ] Step 1: tests moteur (dans la page) : variante après séries → `from` ; « Juste le retirer » avec séries → `dropped` ; `liveChanges` null sans changement et pour « Séance libre » ; `finishLive(true)` → modèle = next, séance enregistrée ; `finishLive(false)` → modèle inchangé.
- [ ] Step 2-5: RED, implémenter, GREEN (+ testmodifier, testvariante, testrefus, testscenarios), commit.

### Task 3: Écran web

**Files:** Modify `dev/src/ui.js` (boutons « Terminer la séance » → `finishAsk`), `dev/src/program.js` (feuille `finishSheet`, actions `finishAsk` / `finishKeep` / `finishOnly`, case des variantes retirée), `dev/src/style.css` ; `dev/testfin.py` (partie écran).

- [ ] Step 1: tests écran : sans changement « Terminer » finit tout de suite ; avec changements la feuille montre les lignes et la question avec le nom de la séance ; « Terminer et garder » change le modèle ; « Terminer, juste aujourd'hui » non ; « Continuer la séance » ferme sans finir ; la fiche n'a plus la case « Garder » ; clair / sombre ; aucune erreur JS ; captures `shots/fin/`.
- [ ] Step 2-5: RED, implémenter, GREEN, commit.

### Task 4: Pont et écran iPhone

**Files:** Create `mobile/src/data/end-inject.ts` + `end-inject.test.ts` (mêmes cas JSON que Task 1, enveloppes), `mobile/src/app/terminer.tsx`, `mobile/src/screens/terminer/index.tsx`, `mobile/src/data/ended.ts` (message « Séance enregistrée » après la fenêtre) ; Modify `bridge.ts` (inject, `fn.endInfo`, `fn.finishLive`), `seance/index.tsx` (« Terminer la séance » ouvre la fenêtre), `app/_layout.tsx`, `screens/exercice/index.tsx` (case « Garder » retirée).

- [ ] Step 1: tests node : cas JSON joués sur la copie ; enveloppes takeVar / takeAlt / dropEx sur un faux moteur publié ; copie inactive si le moteur a déjà `sessionChanges`.
- [ ] Step 2-4: RED, implémenter, GREEN + tsc + eslint ; simulateur clair / sombre : avec et sans changement, garder / juste aujourd'hui, « Continuer la séance ».
- [ ] Step 5: commit.

### Task 5: Captures et documents

- [ ] Planches `mobile/shots/21-question-fin.png` (iPhone) et `21b-question-fin-web.png` ; ETAT, journal, architecture ; commit.
