# Remplacer, « conseillé » et douleurs — plan de travail

> **Pour les agents :** sous-skill conseillée : superpowers:executing-plans. Étapes en cases à cocher (`- [ ]`).

**But :** remplacer l'ancien « Pas envie » par C5 → C6 → C7, classer « conseillé » avec sa raison, et gérer les douleurs (accord, Mes douleurs, ⚠, suivi), sur le web et l'app iPhone.

**Architecture :** le moteur reste l'app web (`dev/src`), que l'app iPhone fait tourner dans sa vue web cachée. Deux nouveaux fichiers web portent toute la logique : `douleurs.js` (zones, douleurs, accord, charge des articulations, seuils) et `conseil.js` (classement pur + données de la fenêtre Remplacer). L'iPhone lit ces données par le pont (`bridge.ts`) ; si le moteur publié est plus ancien, il retombe sur l'ancien classement (`refuseAlts`), sans planter.

**Outils :** JS sans dépendance (web), React Native + expo-router + @expo/ui (iPhone), Python + Playwright (tests web), `node --test` (tests iPhone).

**Cahier des charges :** `docs/superpowers/specs/2026-12-09-remplacer-conseille-douleurs-design.md` (à lire avec ce plan).

## Contraintes générales
- Rien sur `main` sans le « publie » de Vuthy ; aucun fichier supprimé (CLAUDE.md) : `refus.tsx` reste, plus utilisé.
- Douleurs = donnée de santé : document à part `pains` du Store (synchro `docs`, RLS « chacun ses données ») ; jamais dans le dépôt, jamais vers les amis ; accord demandé la 1re fois : « On enregistre cette douleur dans ton compte pour adapter tes exercices. D'accord ? ».
- Textes : « peut charger », jamais « dangereux » ; « Pas un avis médical » discret ; pas de texte long à l'écran (ⓘ).
- Seuils « à risque » : légère → charge 3 ; moyenne → charge ≥ 2 ; forte → charge ≥ 1.
- Couleurs : ambre (`--fn-warn` / `t.fn.warn`) pour ⚠ et 🩹 ; jamais de rouge sauf « Retirer de la séance » ; carte principale foncée gardée.
- Captures 390 × 844, clair et sombre, avant / après, `dev/shots/remplacer/`.
- Fichiers du catalogue (`catalogue.json`, `exlib.py`, `exfiches.js`, `exfiches.json`, `instructions.tsx`, `instr-inject.ts`, `program.js`, `bridge.ts`) : **pas touchés tant que la session Catalogue travaille** (choix de Vuthy, 09/12). Tâches 1 et 2 d'abord, puis fusion du catalogue final, puis le reste.

## Points à surveiller (pas couverts par le cahier)
1. Exercice perso (sans fiche) : charge = celle de l'exercice « comme » (`like`), sinon aucune → jamais ⚠, jamais « doux ».
2. Douleur « Autre » (texte libre) : listée dans Mes douleurs, sans effet sur le classement.
3. Moteur web publié plus ancien que l'app iPhone : la fenêtre Remplacer s'ouvre avec l'ancien classement, sans raison ni ⚠.
4. Toutes les suggestions à risque : « conseillé » n'est donné à personne ; la section ⚠ les montre toutes.
5. Accord refusé : rien n'est enregistré, la liste ne change pas, on peut redemander plus tard.

---

### Tâche 1 : douleurs, articulations et seuils (`dev/src/douleurs.js`, nouveau)

**Interfaces produites :**
- `PAIN_ZONES` : `[{ k, pill, one, le, art }]` pour cou, epaule, coude, poignet, haut_dos, bas_dos, hanche, genou, cheville, autre (`pill` « Épaules », `one` « épaule », `le` « l'épaule », `art` lettre de charge ou null pour autre).
- `ART_KEYS` = `{ n: 'cou', e: 'epaule', c: 'coude', p: 'poignet', h: 'haut_dos', b: 'bas_dos', a: 'hanche', g: 'genou', k: 'cheville' }` ; format compact `"e3c2p1"`.
- `artParse(s) -> { [zone]: 0..3 }`, `artOf(exId) -> { [zone]: 1..3 }` (fiche du catalogue, sinon exercice « comme », sinon `{}`).
- `painsDoc() -> { ok: number|null, list: Pain[] }` avec `Pain = { zone, level: 1|2|3, since, source: 'questionnaire'|'profil'|'seance', lastAsk, txt? }`.
- `painsAgreed() -> boolean`, `painAgree()`, `painAdd(zone, level, source, txt?) -> Pain`, `painSet(zone, level)`, `painRemove(zone)`, `painUndo(zone)`.
- `riskLimit(level) -> 3|2|1` ; `riskZones(art, pains) -> zone[]` (zones où charge ≥ seuil, triées par charge décroissante).
- `painAvoidPrefer(zone) -> { avoid: string[], prefer: string[] }` (noms courts calculés avec `art`, au plus 3 chacun).
- `painFollowUp(now) -> Pain|null` : la plus ancienne dont `lastAsk || since` a ≥ 14 jours ; `painAskLater(zone)` met `lastAsk` = aujourd'hui.
- `userLevel() -> 1|2|3` : profil `level` s'il existe, sinon séances : 0 → 2, < 20 → 1, < 150 → 2, sinon 3 (à valider).

- [ ] Étape 1 : écrire `dev/testdouleurs.py` (Node, comme `testexsearch.py`) avec : `riskZones({epaule:3,coude:2,poignet:1}, [{zone:'epaule',level:1}])` = `['epaule']` ; même art, level 2 → `['epaule']`, pains `[{zone:'coude',level:2}]` → `['coude']`, `[{zone:'poignet',level:3}]` → `['poignet']`, `[{zone:'poignet',level:2}]` → `[]` ; `artParse('e3c2p1')` ; `painFollowUp` à 13 j → null, 14 j → la douleur, deux douleurs → la plus ancienne ; « Autre » sans effet ; accord absent → `painAdd` refusé.
- [ ] Étape 2 : lancer, voir échouer.
- [ ] Étape 3 : écrire `douleurs.js`, l'ajouter dans `dev/build.py` juste après `program.js`.
- [ ] Étape 4 : tests verts ; commit.

### Tâche 2 : classement « conseillé » (`dev/src/conseil.js`, nouveau)

**Interfaces produites :**
- `rankAlts(cands, ctx) -> { list: Alt[], risky: Alt[], best: Alt|null }`, pur. `cands` : `[{ id, sim, art, guided, done, niv: 1|2|3, pop: 0|1|2 }]` ; `ctx` : `{ pains, level, from: { art } }`. `Alt` = cand + `{ why: string|null, risk: zone[] }`.
- Ordre (cahier § 3) : 1) à risque → `risky` (triés par similarité) ; 2) palier de similarité (≥ 75 % du meilleur = 0, ≥ 50 % = 1, sinon 2) ; 3) déjà fait ; 4) adapté au niveau (débutant : guidé d'abord ; niveau d'exercice > niveau de l'utilisateur derrière) ; 5) popularité (0 essentiel) ; 6) similarité brute. Masqués et hors salle : déjà exclus par `replacementsFor`.
- `best` = 1er de `list`, avec `why` : « doux pour l'épaule » (douleur et charge plus basse que l'exercice remplacé) › « tu l'as déjà fait » › « guidé, idéal pour débuter » (débutant) › « le plus courant » (pop 0) › null.
- `startGuess(fromId, toId) -> number|null` : dernier poids haut de l'exercice remplacé × rapport de matériel (barre 1, smith 0,9, machine 1, poulie 0,6, haltères 0,4 par main, kettlebell 0,4) × 0,9, arrondi au cran ; null si rien (à valider).
- `altLine(id, fromId) -> string` : « ta dernière fois : 2 × 36 kg × 8 » / « on part à 70 kg » / « jamais fait · on part à 60 kg » / « poids du corps » / « jamais fait ».
- `replaceView(i) -> { name, id, img, sets, pains, hurt: zone[], sug: AltV[], recent: AltV[], all: AltV[], risky: AltV[] }` ; `AltV = { id, name, img, line, why, risk, eq, groups }`.

- [ ] Étape 1 : `dev/testconseil.py` : cas du cahier — douleur épaule moyenne : `bench_press` jamais `best`, jamais dans `list` ; la machine passe devant ; sans douleur, l'exercice déjà fait reste `best` avec « tu l'as déjà fait » et l'ordre est le même qu'avec `pains: []` ; débutant → guidé `best` avec « guidé, idéal pour débuter » ; tous à risque → `best` null ; raison « doux pour l'épaule » seulement s'il y a une douleur.
- [ ] Étape 2 : échouer ; Étape 3 : écrire ; Étape 4 : vert ; commit.

### Tâche 3 : fusion du catalogue final + `art` et niveau dans les données

Attendre la fin de la session Catalogue (branche poussée, rien de modifié dans son dossier), puis `git merge` de sa branche.

- [ ] `dev/tools/catalogue/s10_articulations.py` : charge par `famille_id` (113 familles) + règles de matériel (machine / poulie guidée : épaule − 1 sur les poussées, minimum 1 ; haltères prise neutre : épaule 2) + `articulations_ovr.json` pour les cas limites ; écrit `articulations: "e3c2p1"` dans `catalogue.json`. Exemples du cahier comme tests (`test_articulations.py`) : développé couché barre e3 c2 p1 ; haltères prise neutre e2 ; machine e1-2 ; dips e3 ; squat barre g3 b2.
- [ ] Niveau de difficulté : réutiliser `niveau` 1-3 déjà dans le catalogue ; relire les cas limites (barre au niveau 3) ; corrections dans le même fichier d'exceptions.
- [ ] `exlib.py` : colonne 11 de `EX_FICHE` = charge (`"e3c2p1"`) ; `artOf` la lit. Régénérer `exfiches.js` et `exfiches.json` ; tests du catalogue verts.

### Tâche 4 : C5, C6, C7 et fin de « Pas envie »

- iPhone : `exercise-block.tsx` menu ⋯ = titre (nom) ; Réorganiser · Remplacer… · superset · Repos · note ; section : Ne plus me le proposer · Retirer de la séance (rouge). « Voir la fiche » retiré.
- iPhone : `src/app/remplacer.tsx` (feuille) + `src/screens/remplacer/index.tsx` : en-tête photo + « Remplacer » + nom + Annuler ; 🔍 Chercher + Matériel ▾ + Muscle ▾ (recherche `exsearch.ts`) ; onglets Suggestions / Récents / Tous ; ligne = photo, nom, ligne grise, Prendre ; badge « conseillé · raison » ; Prendre → `takeAlt` (règle du 29/11 inchangée, alerte si séries notées).
- iPhone : `src/app/masquer.tsx` (feuille C7, textes du cahier § 2) → `dropEx(i, true)` ou `banEx` ; « Exercices écartés » renommé « Exercices masqués » (web, Profil).
- Fiche : bouton « Pas envie » retiré (`exercice/index.tsx`) ; `open=refuse` ouvre désormais Remplacer.
- Web : la fiche (`exCard`) perd « 🚫 Pas envie » ; le menu ⋯ de l'exercice (séance web) gagne Remplacer… (feuille C6 web) et Ne plus me le proposer (C7 web).
- Pont : `replaceView`, `banLive(i)` ; repli sur `refuseAlts` si le moteur n'a pas `replaceView`.
- Tests : `node --test` (pont et repli), `testremplacer.py` (web : ouvrir, chercher, Prendre avec et sans séries, masquer, Profil › Exercices masqués), `testscenarios.py`.

### Tâche 5 : Mes douleurs (2A) et bloc zones + intensité

- Web (Profil, visible aussi sur l'iPhone) : ligne « Mes douleurs » (« 2 en cours ») → page : titre + ⓘ (bulle « Ce que ça change ») + ＋ ; une ligne par douleur (petit corps zone en rouge, zone, « moyenne · depuis le 2 déc. », ⋯) ; ⋯ → feuille : On évite / On privilégie, Modifier (intensité), ✓ Je n'ai plus mal (vert) ; vide : « Aucune douleur » + « ＋ Ajouter une douleur » ; pied « 🔒 Donnée de santé… ».
- Bloc réutilisable `painPickerHTML(state)` (pastilles de zones + Légère / Moyenne / Forte) : sert à ＋ et servira au questionnaire.
- Doc : la question 1A ajoutée à la liste du futur questionnaire (`docs/domaines/muscu.md` et `accueil.js` commentaire).
- Tests web dans `testdouleurs.py` (partie page) : accord, ajout, modifier, je n'ai plus mal, vide, ⓘ.

### Tâche 6 : « J'ai mal à… » (4A), ligne ⚠ (4c), section ⚠

- C6 (web et iPhone) : bande « 🩹 On tient compte de ton épaule · Modifier » ; ligne « 🩹 J'ai mal à… » fermée ; pastilles = `hurt` puis « Autre… » ; toucher → accord (1re fois) → `painAdd(zone, 2, 'seance')` → nouveau tri → message « Épaule ajoutée à Mes douleurs · Annuler » ; section « ⚠ PEUVENT CHARGER TON ÉPAULE » en bas, lignes grisées, Prendre actif.
- Séance : `LiveEx.risk` (zone) ; ligne ambre « ⚠ Peut charger ton épaule · Remplacer › » sous le nom (iPhone `exercise-block.tsx`, web carte d'exercice) → ouvre C6.
- Tests : douleur ajoutée depuis C6 → ligne ⚠ sur la carte, tri changé, Annuler la retire.

### Tâche 7 : création de programme (3)

- `genProgram` : candidats à risque retirés ; `progActivate` (programme du catalogue) : exercices à risque échangés par `rankAlts` (`best`) ; liste des échanges `{from, to}`.
- Carte ambre « 🩹 On tient compte de : épaule (moyenne) · Modifier », au plus 3 échanges puis « +N » : dans la feuille du générateur et avant « Rendre actif ».
- Tests : avec douleur épaule moyenne, aucun exercice ≥ 2 à l'épaule dans le programme généré ; carte affichée ; sans douleur rien ne change.

### Tâche 8 : suivi (6) et « Articulations sollicitées »

- Onglet Séance (iPhone `Choose`, web) : carte « 🩹 Ton épaule, ça va mieux ? · déclarée il y a 2 semaines » + Je n'ai plus mal / Encore un peu / ✕ ; une seule à la fois.
- Fiche › Instructions (modèle B du catalogue) : « Articulations sollicitées », une ligne par zone (barre 1-3) ; cadre ambre si douleur : « Tu as une douleur à l'épaule : <best> est plus doux. Voir les remplaçants › ».
- Tests : 14 jours → carte ; « Encore un peu » → disparaît ; fiche avec et sans douleur.

### Tâche 9 : livrer

- Tests iPhone (`node --test`, `tsc`, `eslint`), web (`testdouleurs`, `testconseil`, `testremplacer`, `testscenarios`, batterie Muscu), captures avant / après clair et sombre (web Playwright, iPhone simulateur sans compte de Vuthy), `docs/ETAT.md`, `docs/journal.md`, `docs/domaines/muscu.md`, skill `livrer`, rapport.
