# Bloc 2 · Livraison B — Programmes — plan et choix

> Exécution native, sans arrêt entre les livraisons (Vuthy, 01/12). Les points que Vuthy voulait valider avant le code (catalogue, décharge, reps progressives) sont codés avec la proposition la plus prudente, faciles à changer (données en tête de `progs.js` / `progrules.js`), et listés dans le rapport.

**Spec** : message du bloc 2 (§ B1-B5), maquettes `mes-programmes-2` (option 1, sans favoris), `mes-programmes` (écrans C et E seulement), `programmes` (écran 4, sans graphique du cycle), `personnaliser-programme`, `series-reps`, `reglages-experts` (écran 1), références `ref-serie-par-serie`, `ref-seance-autres-apps` (écran 5).

## Données (rien de supprimé ni renommé)
- `program.templates` (+ `only`) reste **les séances du programme actif** : toute l'app (séance, question de fin, refus, exercices perso, générateur, pont iPhone) continue de lire et d'écrire là.
- Nouveau dans le même document : `progs` (liste « Mes programmes »), `active`, `migr2` (copie de `templates` / `only` au moment où la liste est créée).
- La liste n'est écrite qu'à la **première action** de Vuthy (ajouter, activer, modifier) ; avant, « Mon programme » est calculé depuis `templates`. Passer d'un programme à l'autre range les séances de l'ancien dans sa fiche puis copie celles du nouveau dans `templates` (`only = true`).
- Par séance : `sets`, `reps`, `rest`, `plan` (série par série) en plus de `ex` et `warmup`. `repRange` / `restDefault` lisent d'abord la séance en cours ; la fiche de l'exercice met aussi à jour la séance si elle a sa propre valeur.
- Réglages du programme (`adv`) : `rir`, `deload`, `every`, `wave` (« fixe » / « prog »), `warm`, `fixed`, `fdays`.

## Règles (progrules.js, testées dans Node)
- Prochaine séance = celle après la dernière faite, dans l'ordre (séances vides et Séance libre ignorées) ; jours fixes = séance du jour, sinon « Repos aujourd'hui · prochaine séance … ».
- Semaine du programme = semaines depuis son activation (lundi → dimanche) ; « semaine N » affiché seulement pour un programme activé dans l'app (pas de durée fixe au catalogue, donc jamais « 3/6 »).
- **Décharge (à valider)** : la dernière semaine de chaque bloc de N semaines (6 par défaut, réglable 3-12) ; environ **moitié moins de séries**, **mêmes charges**, 3-4 reps en réserve — la règle déjà utilisée par la carte de décharge de l'app. Sources : Bell et al. 2023, consensus Delphi d'entraîneurs (*Sports Medicine – Open*) ; Rogerson et al. 2024, enquête sur les pratiques de décharge (*Sports Medicine – Open*) : surtout baisser le volume, garder à peu près les charges, s'éloigner de l'échec, toutes les 4-8 semaines environ.
- **Reps « Progressif » (à valider)** : sur 4 semaines, la fourchette visée se décale de +2, +1, 0, −1 rep puis recommence ; la charge conseillée (double progression actuelle) monte quand le haut de la fourchette est atteint. Comme les modes « linear » de MacroFactor Workouts, en règle fixe, gratuite et expliquée.

## Catalogue (à valider) — 4 programmes, nos exercices (avec mannequin)
| Programme | Jours | Niveau | Durée | Séances |
|---|---|---|---|---|
| Full Body · 3 jours | 3 | débutant | ~50 min | Full Body A, Full Body B (en alternance) |
| Haut / Bas · 4 jours | 4 | intermédiaire | ~55 min | Haut A, Bas A, Haut B, Bas B |
| Push / Pull / Legs · 6 jours | 6 | avancé | ~70 min | Push, Pull, Legs (2 fois) |
| Full Body · 2 jours | 2 | débutant | ~45 min | Full Body A, Full Body B (machines) |
Repères : ~10-20 séries dures par muscle et par semaine (Schoenfeld 2017, Pelland 2024), chaque muscle 2×/semaine (Schoenfeld 2016), repos 2-3 min sur les gros exercices.

## Écrans (web ; dans l'app iPhone : l'onglet Séance est natif, Mes programmes / fiche / Modifier sont les pages web)
- Séance : nom du programme actif en haut (un tap = Mes programmes), « Prochaine séance » en grand + Commencer, « Changer de séance » replié.
- Mes programmes : l'actif en haut en grand ; les autres triés par dernière utilisation avec « Activer » ; glisser → Rendre actif, ← Retirer (catalogue : bandeau « Annuler » ; création : confirmation, 📁 Mes créations, « Supprimer pour de bon… » avec 2e confirmation) ; « ＋ » = Fait pour moi / Programme vide ; « Découvrir des programmes » = Explorer.
- Fiche : ‹, Modifier, nom, ligne « volume · niveau · ~durée », séances (nom + muscles), Rendre actif / ＋ Ajouter à mes programmes / ✓ Programme actif.
- Modifier : Annuler / Enregistrer, nom, jours par semaine, séances (≡ ⊖ ＋), séance (exercices ≡ ⊖ ＋ avec le même écran « Ajouter un exercice »), exercice (Séries, Reps visées, Repos, Variante, Charge de départ auto, « Régler série par série › »), réglages avancés repliés. Un programme du catalogue modifié devient « … (ma version) ».
- Générateur « Remplacer mon programme » : crée une nouvelle création active, l'ancien reste dans Mes programmes.

## Tests
`dev/testprog2.py` (règles dans Node + écrans et données dans le navigateur, 70 vérifications) ; iPhone : `tsc`, `eslint`, simulateur.
