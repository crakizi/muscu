# Idée mise de côté : séance web = séance de l'app iPhone (06/12/2026)

Demande de Vuthy (06/12), annulée ensuite par lui : « finalement change pas comme jai bien comparer et voir ce que jai changé cest bien comme ca ».
Rien de ceci n'est dans l'app : branche `idee/web-pareil-iphone` seulement, pour que l'idée puisse revenir.

## Ce qui était fait (lot 1, arrêté au début)
- `dev/src/seancerows.js` : copie JavaScript des règles de l'app iPhone, rangée dans un seul nom global `HV` :
  tableau SÉRIE · PRÉCÉDENT · KG · RÉPS · ✓ (`mobile/src/data/seance-rows.ts`), pavé (`pad.ts`), records pendant la séance (`records-live.ts`).
  Pas encore branchée dans `build.py` ni testée (le test node prévu, `mobile/src/data/web-twins.test.ts`, n'était pas écrit).
- Captures « avant » de la séance web (clair et sombre, 390 px) : `avant-*.png` ; script de captures : `capweb.py avant|apres`.

## Découpage prévu (accepté par la Coordination le 06/12)
- **Lot 1** : salle 3D cachée (code gardé, `S.wMode === "3d"` → liste) ; onglet Séance comme l'iPhone ; séance en cours façon Hevy
  (en-tête nom + chrono + Terminer, bandeau Durée · Volume · Séries, carte par exercice, tableau, pavé maison, types W / D / F,
  « + Ajouter une série », glisser → Retirer + Annuler, menu ⋯, 🏆 + bandeau + son / vibration selon `recSnd` / `recVib`,
  carte « Pas de série depuis… »).
- **Lot 2** : fiche exercice en 4 onglets ; « Terminer » (séries pas faites, « Records du jour », très gros records, bulle du 🏆) ;
  « Ajouter un exercice » et « Modifier la séance » alignés ; pastille réduite au-dessus des onglets (⌄, glisser, navigation libre).

## Notes pour reprendre
- Le moteur de la séance web reste le même (`updW`, `restStart`, `wResume`, `ssSkipRest`…) : reprendre les actions du pont iPhone
  (`mobile/src/data/bridge.ts`, `__mb.vm` et `__mb.act` : `log`, `pend`, `edit`, `del`, `ins`) pour écrire les mêmes données.
- Enveloppes à reprendre du pont : `sxPlanOf` (les lignes `pend` comptent) et `ACT.finishW` (retirer `pend` ; poser `ACT.__pendFin = 1`
  pour que le pont n'enveloppe pas deux fois).
- Dans l'app iPhone, la pastille web ne doit jamais s'afficher (la pastille native suffit).
- Fonctions web sans équivalent sur l'iPhone à ranger (liste « à valider » prévue pour Vuthy) : champ Date, ligne kcal, « Échauffement fait »,
  pastille « Objectif » + « ? », bouton « Fini », chrono des exercices en durée, repos entre séries, ligne « Décharge », barre Spotify.
