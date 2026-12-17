# Modifier la séance en cours (livraison 4 du bloc Exercices) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** « Modifier » à côté du titre de la séance en cours ouvre une liste compacte (≡ glisser, « − » retirer avec confirmation, « + » ajouter, « OK »), sur l'iPhone et sur le web, sans bouton de plus sur les cartes.

**Architecture:** Règles pures jumelles (`dev/src/seanceedit.js` / `mobile/src/data/seance-edit.ts`, mêmes cas JSON) ; moteur web (`program.js`) pour l'ordre, le retrait (caché si séries, sinon supprimé) et le nettoyage à la fin ; copie du moteur dans le pont (`bridge.ts` INJECT, `typeof … !== 'function'`) tant que le web n'est pas republié. iPhone : écran `modifier-seance` en fenêtre iOS, liste native SwiftUI (`@expo/ui` `List` + `List.ForEach` `onMove`, `environment('editMode','active')`, « − » à nous + `Alert`). Web : feuille avec glisser à la souris / au doigt (pointer events).

**Tech Stack:** JS (app web), Expo SDK 58 + `@expo/ui/swift-ui`, node:test, Playwright (Chrome).

**Spec:** `docs/superpowers/specs/2026-11-30-bloc-exercices-design.md` (objectif 4 et « Modifier la séance »), maquette B `.private/analyses/concurrents/analyses-2026-11-28/planches/maquette-modifier-seance.png`, idée de Vuthy `.private/projet/mes-idees.md` (29/11).

## Global Constraints

- « Modifier » à côté du titre ; liste compacte : ≡ pour l'ordre, « − » pour retirer, « + » pour ajouter, « OK » pour fermer. « + Ajouter un exercice » reste toujours en bas de la séance.
- Retirer demande toujours une confirmation : titre « Retirer {nom} ? » ; message « Tes {n} séries faites restent notées. » (n ≥ 2), « Ta série faite reste notée. » (n = 1), rien (n = 0). Boutons « Annuler » / « Retirer ».
- Avec des séries : l'exercice est caché de la séance (`hidden: true`), ses séries sont enregistrées à « Terminer » (le drapeau est retiré à ce moment-là). Sans série : il quitte la séance.
- Exercices terminés (✓) : déplaçables, sans « − ».
- Les cartes de séance n'ont aucun bouton en plus. Une série faite ne disparaît jamais.
- Note sous la liste : « Glisse ≡ pour changer l'ordre · − pour retirer (les séries déjà faites restent notées) ».
- Les changements s'appliquent tout de suite (pas d'« Annuler » global) ; « OK » ferme.
- Clair et sombre, design system (Black Cherry, formes Liftin'), français simple.
- L'app iPhone lit l'app web publiée : toute nouvelle fonction du moteur est aussi dans le pont, gardée par `typeof X !== 'function'`.

## Review Focus

1. Exercice retiré avec séries puis séance terminée : les séries sont dans l'historique, sans `hidden`.
2. Déplacer quand un exercice caché est entre deux visibles : ordre juste ; les cartes, brouillons kg/reps et le chrono restent sur le bon exercice.
3. Retirer l'exercice dont le chrono tourne : le chrono s'arrête sans rien noter (web `S.chrono`, iPhone `Chrono.cancel`), jamais noté sur un exercice caché.
4. Ré-ajouter un exercice qu'on vient de retirer avec des séries : il revient (même entrée, séries gardées), pas de doublon.
5. Tout retirer : la séance reste utilisable (0/0, « + Ajouter », « Terminer »).

---

### Task 1: Règles communes (ordre, retrait, textes)

**Files:**
- Create: `dev/src/seanceedit.js`, `mobile/src/data/seance-edit.ts`, `mobile/src/data/seance-edit.cases.json`, `mobile/src/data/seance-edit.test.ts`, `dev/testmodifier.py` (partie « module »)
- Modify: `dev/build.py` (ajouter `seanceedit.js` après `measure.js`)

**Interfaces:**
- Produces (JS et TS, mêmes noms) :
  - `visibleIdx(ex: {hidden?: boolean}[]): number[]` — places réelles des exercices visibles.
  - `orderAfterMove(ex, from: number, to: number): number[]` — `from` / `to` en places visibles, `to` compté avant le retrait (sémantique SwiftUI `onMove`, 0…nVisibles) ; rend la permutation complète des places réelles : visibles dans le nouvel ordre, puis les cachés.
  - `removeInfo(e: {done?: boolean; sets?: unknown[]}): { can: boolean; kind: 'hide' | 'drop'; n: number }` — `can` faux si terminé ; `hide` si au moins une série.
  - `removeText(name: string, n: number): { title: string; msg: string }`.

- [ ] **Step 1: Write the failing tests** — cas JSON (au moins) : `orderAfterMove` [a,b,c,d] 3→1 = [0,3,1,2] ; 0→4 = [1,2,3,0] ; caché au milieu [a,b(h),c,d] visibles 2→0 = [3,0,2,1] ; `to` = `from` ou `from+1` = ordre inchangé ; `removeInfo` terminé → can false ; 0 série → drop ; 2 séries → hide n 2 ; `removeText('Curl Bayesian', 2)` = « Retirer Curl Bayesian ? » / « Tes 2 séries faites restent notées. » ; n 1 et n 0. Node : `node --test src/data/seance-edit.test.ts` ; web : `python3 testmodifier.py module`.
- [ ] **Step 2: Run them** — Expected: FAIL (module introuvable / fonctions absentes).
- [ ] **Step 3: Implement** les deux modules (mêmes cas) et `build.py`.
- [ ] **Step 4: Run** — Expected: PASS node et web.
- [ ] **Step 5: Commit** « Modifier la séance : règles communes (ordre, retrait, textes) ».

### Task 2: Moteur web

**Files:**
- Modify: `dev/src/program.js` (fonctions séance + `chronoIdx`), `dev/src/actions.js` (`finishW`), `dev/testmodifier.py` (partie « moteur »)

**Interfaces:**
- Consumes: Task 1.
- Produces (globales du moteur) :
  - `setLiveOrder(order: number[]): boolean` — refuse tout ce qui n'est pas une permutation exacte ; remet `S.draft = {}`.
  - `removeExLive(i: number): { kind: 'hide' | 'drop' } | null` — null si terminé ou absent ; arrête `S.chrono` s'il vise cet exercice ; `S.draft = {}`.
  - `addExToLive(id)` : si une entrée cachée du même exercice existe, elle redevient visible et passe à la fin (rend sa place).
  - `chronoIdx(w)` ignore les entrées cachées ; `finishW` retire `hidden` des exercices gardés.

- [ ] **Step 1: Write the failing tests** (`testmodifier.py moteur`, dans la page) : ordre appliqué et refus d'une fausse permutation ; retrait sans série = supprimé, avec 2 séries = caché puis, après `finishW`, séries dans la séance enregistrée sans `hidden` ; terminé = refusé ; chrono sur l'exercice retiré = arrêté, rien noté ; ré-ajout d'un caché = même entrée visible à la fin, pas de doublon.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `testmodifier.py module moteur`, puis `testmesure.py`, `testajout.py`, `testscenarios.py` — Expected: PASS (scénarios 77/78, « Copier hier » connu).
- [ ] **Step 5: Commit** « Modifier la séance : moteur web ».

### Task 3: Écran web

**Files:**
- Modify: `dev/src/ui.js` (`liveView` : bouton « Modifier » à côté du titre, cartes et liste Salle 3D sans les cachés), `dev/src/program.js` (feuille « Modifier la séance », actions), `dev/src/style.css`, `dev/testmodifier.py` (partie « écran »)

**Interfaces:**
- Consumes: Task 2.
- Produces: actions `editW` (ouvre la feuille), `editRm` (confirmation dans la feuille), `editRmOk`, `editAdd` (ferme et ouvre « Ajouter un exercice ») ; glisser ≡ par pointer events (souris et doigt) qui appelle `orderAfterMove` puis `setLiveOrder`. La fiche garde « ↑ Monter » et « Retirer » ; son « Retirer » passe par la même confirmation.

- [ ] **Step 1: Write the failing tests** (`testmodifier.py ecran`) : « Modifier » visible seulement en séance ; feuille avec ✓ sans « − » pour un terminé ; glisser la 4ᵉ ligne en 2ᵉ change l'ordre des cartes ; « − » avec séries montre « Tes 2 séries faites restent notées. », « Retirer » cache la carte et la séance garde les séries à la fin ; « − » sans série retire ; « + » ouvre « Ajouter un exercice » ; cartes : même nombre de boutons qu'avant ; clair et sombre ; aucune erreur JS ; captures `shots/modifier/`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `testmodifier.py`, `testsaisie.py`, `testvariante.py`, `testrefus.py`, `testscenarios.py` — Expected: PASS (scénarios 77/78).
- [ ] **Step 5: Commit** « Modifier la séance sur le web ».

### Task 4: Pont et écran iPhone

**Files:**
- Modify: `mobile/src/data/bridge.ts` (copies du moteur, `LiveEx.hidden`, `fn.order`, `fn.removeEx`), `mobile/src/screens/seance/index.tsx` (« Modifier » dans `ScreenHeader`, cartes cachées sautées, compte « n/N » sans les cachés)
- Create: `mobile/src/app/modifier-seance.tsx` (route, fenêtre iOS), `mobile/src/screens/modifier-seance/index.tsx`
- Modify: `mobile/src/app/_layout.tsx` (écran modal)

**Interfaces:**
- Consumes: Tasks 1-2 (mêmes noms dans le pont).
- Produces: `call('order', order: number[]) → boolean`, `call('removeEx', i) → {kind} | null` ; liste native (`Host` › `List` › `List.ForEach` `data` = visibles, `onMove` → `orderAfterMove` → `call('order')`) ; « − » = `Button` + `Image minus.circle.fill` → `Alert` (`removeText`) → `call('removeEx')` + `Chrono.cancel(`${wid}:${id}`)` ; ✓ pour un terminé ; vignette `ExThumb` dans `RNHostView` ; « + Ajouter un exercice » → `/ajout-exercice` ; « OK » → `router.back()`.

- [ ] **Step 1: Write the failing tests** — node : cas de la Task 1 déjà là ; ajouter dans `seance-edit.test.ts` un cas « vm » : `visibleIdx` sur une liste avec `hidden` donne les places à afficher dans l'ordre.
- [ ] **Step 2: Run** — Expected: FAIL si absent, sinon le cas protège l'existant.
- [ ] **Step 3: Implement** pont + écrans.
- [ ] **Step 4: Run** `node --test src/data/*.test.ts`, `npx tsc --noEmit`, `npx eslint src` — Expected: PASS ; simulateur (clair et sombre) : « Modifier » ouvre la liste, glisser change l'ordre des cartes, « − » avec séries → message et carte cachée, « + » ajoute et revient, « OK » ferme, chrono arrêté si on retire son exercice.
- [ ] **Step 5: Commit** « Modifier la séance sur l'iPhone ».

### Task 5: Captures et documents

**Files:**
- Create: `mobile/shots/20-modifier-seance.png`, `mobile/shots/20b-modifier-seance-web.png`
- Modify: `docs/ETAT.md`, `docs/journal.md`, `docs/architecture.md`

- [ ] **Step 1:** Planches iPhone (liste, confirmation, séance après) et web (feuille clair / sombre).
- [ ] **Step 2:** ETAT (livraison 4 ✅ sur `sec/mobile`, non publié), journal, architecture (`seanceedit.js`).
- [ ] **Step 3: Commit** « Livraison 4 du bloc Exercices : ETAT, journal, architecture, captures ».
