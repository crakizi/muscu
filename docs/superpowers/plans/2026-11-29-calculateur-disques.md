# Calculateur de disques — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** barre dessinée avec les disques par côté sous le champ kg, pour la barre droite, l'EZ et la Smith, dans l'app iPhone et l'app web.

**Architecture:** le moteur (app web) décide du type de barre (`barOf`) et garde les poids des barres (`profile.bars`) ; le pont envoie `bar: { kind, kg }` par exercice à l'app iPhone, qui calcule les disques en direct (`plates.ts`) et dessine (`plate-bar.tsx`). Exécution native dans cette session (Vuthy : « Oui, lance »).

**Tech Stack:** JS concaténé (`dev/src`), Playwright (`dev/test*.py`), Expo / React Native, react-native-svg, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-29-calculateur-disques-design.md`

## Global Constraints
- Charge notée = barre comprise. Poids par défaut : barre 20, ez 10, smith `null` (non réglé).
- Disques : 25, 20, 15, 10, 5, 2.5, 1.25 kg.
- Textes : « 25 + 5 + 1,25 » · « par côté · barre 20 kg » / « barre EZ 10 kg » / « barre Smith 15 kg » ; « Barre seule » ; « Moins lourd que la barre (20 kg) » ; « + 0,5 kg impossible avec ces disques » ; Smith non réglée : « Règle le poids de la barre Smith ».
- Jetons du design system seulement (`t.action`, `palette.cherry[400]`, `t.muted`, `t.text`), clair et sombre.
- Rien publié sans « publie ».

## Review Focus
1. Pushdown « Barre en V » / « Barre droite » à la poulie → pas de calculateur (ce n'est pas une barre chargée).
2. Charge tapée avec une virgule ou vide → pas de plantage, rien d'affiché si 0.
3. Smith réglée à 0 kg → disques = charge / 2 (juste les disques), pas « Règle le poids ».
4. App web en ligne plus ancienne (sans `barOf`) → le pont doit marcher quand même (polyfill).
5. Changement du poids d'une barre → le dessin se met à jour tout de suite (iPhone et web).

---

### Task 1: moteur web (`barOf`, poids des barres, dessin, Profil)
**Files:** Modify `dev/src/extras.js` (calculateur), `dev/src/program.js` (`exCard`, ligne `BARBELL.has(e.id)`), `dev/src/ui.js` (carte Profil « Séance »), `dev/src/actions.js` (change `barKg`), `dev/src/theme.css` (styles `.plates`). Test : create `dev/testdisques.py`.

**Interfaces — Produces:**
- `BAR_DEFAULT = { barre: 20, ez: 10, smith: null }`
- `barOf(exId: string): "barre" | "ez" | "smith" | null` — `smith` si « smith » dans id / nom / photo ; `ez` si photo ou nom contient « EZ » ; `barre` si `BARBELL.has(id)` ou photo contient « Barbell » ; sinon `null`.
- `barKg(kind): number | null`, `setBarKg(kind, kg: number | null)` (dans `profile.bars`).
- `platesFor(total, bar)` inchangé ; `plateHTML(total, kind): string` → `<div class="plates">` avec `<svg>` + texte, ou message (barre seule / moins lourd / Smith à régler).

- [ ] Test `testdisques.py` : `barOf` (squat, bench_press, rdl → barre ; lat_raise_cable → null ; variante « Barre en V » → null ; variante skull crusher créée → ez ; variante Smith créée → smith) ; `platesFor(82.5,20).out == [25,5,1.25]`, `platesFor(21,20).rest == 0.5`, `platesFor(10,20) == null` ; carte squat à 82,5 kg : `.plates svg` présent et texte « 25 + 5 + 1,25 » ; Smith non réglée : « Règle le poids de la barre Smith » ; Profil → champ Smith à 15 → `barKg("smith") == 15` et la carte Smith montre « barre Smith 15 kg » ; Smith à 0 → 40 kg donne « 20 » par côté.
- [ ] Le lancer : échoue (`barOf` absent).
- [ ] Coder ; relancer : tout passe ; `testmuscu.py`, `testsaisie.py`, `testscenarios.py` toujours verts.

### Task 2: pont + app iPhone
**Files:** Modify `mobile/src/data/bridge.ts` (type `LiveEx.bar`, vm, act `bar`, polyfill `barOf`/`barKg`) ; create `mobile/src/data/plates.ts` + `plates.test.ts`, `mobile/src/screens/seance/plate-bar.tsx` ; modify `mobile/src/screens/seance/exercise-card.tsx`.

**Interfaces — Produces:**
- `LiveEx.bar: { kind: 'barre' | 'ez' | 'smith'; kg: number | null } | null`
- `act('bar', { kind, kg })`
- `platesFor(total: number, bar: number): { per: number; out: number[]; rest: number } | null`
- `plateView(total: number, bar: number | null): { type: 'none' } | { type: 'unset' } | { type: 'below' | 'bare'; bar: number } | { type: 'plates'; out: number[]; rest: number; bar: number }`
- `PlateBar({ total, bar, t, onPress })`

- [ ] `plates.test.ts` : mêmes valeurs que Task 1 + `plateView(0, 20).type == 'none'`, `plateView(40, null).type == 'unset'`, `plateView(20, 20).type == 'bare'`, `plateView(15, 20).type == 'below'`, `plateView(40, 0)` → out `[20]`.
- [ ] Le lancer : échoue ; coder ; passe.
- [ ] Carte : `PlateBar` sous les champs kg / reps quand `ex.bar && w > 0` ; toucher → `Alert.prompt` « Poids de la barre EZ » (clavier décimal) → `act('bar', …)`.
- [ ] `tsc`, lint ; simulateur clair / sombre (variante EZ et variante barre prises dans la fiche) ; captures `mobile/shots/7-disques.png`.
- [ ] ETAT, journal, `mes-idees.md` ; commit sur `sec/mobile`.
