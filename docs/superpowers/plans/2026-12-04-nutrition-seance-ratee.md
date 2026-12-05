# Jour de séance ratée = repos (règle C) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** un jour passé prévu « muscu » sans séance, sans activité et sans choix manuel devient « repos » (source `"raté"`) pour la nutrition, sans redonner ses calories aux autres jours.

**Architecture:** une condition de plus dans `dayTypeInfo` (`dev/src/nutri2.js`) ; dans `dayTargets`, la moyenne de la semaine compte un jour raté comme « muscu » ; un libellé `daySrcLabel(src)` pour la pastille (web) et le pont iPhone.

**Tech Stack:** JS sans module (fichiers concaténés par `dev/build.py`), tests Playwright en Python (`dev/test*.py`), pont iPhone `mobile/src/data/bridge.ts`.

**Spec:** `docs/superpowers/specs/2026-12-04-nutrition-seance-ratee-design.md`

## Global Constraints
- Contrat (§ 7 spec Accueil) : `dayTypeInfo(k)` → `{ type: "repos", src: "raté" }` ; noms `dayType`, `dayTargets`, `dayTypeInfo`, `plannedType` jamais renommés ; aucune clé du Store créée, renommée ou supprimée.
- Aujourd'hui et les jours à venir : comportement inchangé.
- Règle C : les objectifs des autres jours sont identiques avec ou sans le jour raté.
- Texte affiché : « séance pas faite » ; jamais de rouge, jamais « raté ! ».
- Tous les fichiers de `dev/src/` partagent les mêmes noms globaux : vérifier qu'un nom est libre (`grep -n "daySrcLabel" dev/src/*.js`).

## Review Focus
1. Jour à cheval sur deux semaines (lundi raté de la semaine en cours, dimanche raté de la semaine d'avant) : chaque semaine garde ses propres chiffres → test « autres jours inchangés » sur une semaine entièrement passée.
2. Séance commencée hier et jamais terminée (`live`) : compte comme faite (pas raté) → test.
3. Jours fixes (`progs.js` enveloppe `plannedType`) : un jour fixe passé sans séance est raté, un jour hors jours fixes n'est jamais raté → test.
4. Choix manuel « muscu » sur un jour passé vide : reste muscu (manuel) → test.
5. Écart désactivé (`cycleOn` faux) : objectif fixe tous les jours, même le jour raté → test.

---

### Task 1: règle « raté » dans `dayTypeInfo` + calcul C dans `dayTargets` + libellé

**Files:**
- Modify: `dev/src/nutri2.js` (`dayTypeInfo` l. 23-29, `dayTargets` l. 32-42, `dayTypePillHTML` l. 46-50, texte de `dayTypeCardHTML` l. 123)
- Modify: `mobile/src/data/bridge.ts:333` (`src` envoyé à l'écran natif)
- Create: `dev/testrate.py` (port 8774)

**Interfaces:**
- Produces: `dayTypeInfo(k, I)` → `{ type, src }` avec `src ∈ "manuel" | "fait" | "prévu" | "raté"` ; `daySrcLabel(src: string) -> string` (`"raté"` → `"séance pas faite"`, sinon `src`).

- [ ] **Step 1: Write the failing tests** (`dev/testrate.py`, données posées à la main relatives à `todayKey()`, `profile.weekPlan` tout « muscu » sauf indication) :
  - `dayTypeInfo(hier)` == `{"type":"repos","src":"raté"}` ; `dayTypeInfo(aujourd'hui)` == `{"type":"muscu","src":"prévu"}` ; `dayTypeInfo(demain)` == `{"type":"muscu","src":"prévu"}`.
  - hier avec `dayType: "muscu"` → `src == "manuel"` ; hier avec `acts: [{type:"Foot"}]` → `{"sport","fait"}` ; séance `w-…` hier (terminée, puis `live: true` sans `end`) → `{"muscu","fait"}`.
  - `weekPlan` avec « repos » hier → `{"repos","prévu"}` (pas raté) ; « sport » prévu hier sans rien → `{"sport","prévu"}`.
  - Semaine entièrement passée `W = weekKey(addDays(today,-14))`, `weekPlan = [muscu, repos, muscu, repos, muscu, repos, repos]`, séances lundi et mercredi, rien vendredi : `dayTargets(ven).kcal == dayTargets(mar).kcal` ; `dayTargets(lun).kcal` identique avant / après ajout d'une séance vendredi ; après ajout, `dayTargets(ven).kcal == dayTargets(lun).kcal`.
  - Total : Σ semaine sans séance vendredi == Σ avec séance − (muscu − repos) (± 3 kcal d'arrondi).
  - `cycleOn: false` → `dayTargets(ven).kcal == targets().kcal`.
  - Jours fixes : programme actif en jours fixes sur le jour de la semaine d'hier → raté ; `weekPlan` « muscu » mais jour hors jours fixes → pas raté.
  - Pastille : `S.day = hier`, onglet Nutrition › Journal → `.dtpill` contient « Jour repos » et « séance pas faite » ; `daySrcLabel("prévu") == "prévu"`.
  - Profil › Objectifs selon le jour : le texte contient « pas faite ».
  - 0 erreur JS.

- [ ] **Step 2: Run, expect FAIL** — `cd dev && python3 build.py --local && python3 testrate.py` → échecs sur raté, pastille, texte (les cas « inchangé » passent).

- [ ] **Step 3: Implement**
  - `dayTypeInfo` : après l'activité, `const p = plannedType(k, I); if (p === "muscu" && k < todayKey()) return { type: "repos", src: "raté" }; return { type: p, src: "prévu" };`
  - `dayTargets` : dans la somme de la semaine, `const t = dayTypeInfo(…); s += M[t.src === "raté" ? "muscu" : t.type] || 1;` (le multiplicateur du jour reste `M[type]`).
  - `daySrcLabel(src)` + pastille `· ${daySrcLabel(D.src)}` ; texte Profil : « Protéines identiques tous les jours. Moyenne de la semaine = ton objectif ; une séance prévue pas faite compte comme repos, sans redonner ses calories aux autres jours. »
  - Pont : `src: typeof daySrcLabel === 'function' ? daySrcLabel(ti.src) : ti.src`.

- [ ] **Step 4: Run, expect PASS** — `python3 testrate.py` → tout OK, 0 erreur.

- [ ] **Step 5: Commit** — `git add dev/src/nutri2.js dev/testrate.py mobile/src/data/bridge.ts && git commit`

### Task 2: anciens tests au nouveau comportement + test du vendredi

**Files:**
- Modify: `dev/testscenarios.py:49` (« jeudi sauté » → `{"type":"repos","src":"raté"}`), `:51` (moyenne hebdo : ajouter (muscu − repos) par jour raté de la semaine)
- Modify: `dev/testnut2.py:23-24` (même correction de la moyenne)
- Modify: `dev/testprog2.py:198` (demain : « pas muscu » au lieu de « repos »)

- [ ] **Step 1:** lancer `testscenarios`, `testnut2`, `testprog2` → noter les échecs attendus (jeudi sauté ; moyenne de `testnut2` selon le jour ; `testprog2` le vendredi).
- [ ] **Step 2:** corriger les 4 attentes comme ci-dessus.
- [ ] **Step 3:** relancer → verts ; puis toute la batterie (`testaccueil`, `testcuisine`, `testprog`, `testbloc2fix`, `testdesign2`…) → rien de nouveau en rouge.
- [ ] **Step 4: Commit.**
