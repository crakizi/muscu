# Nutrition — jour de séance ratée = repos (règle C) — design court

_04/12/2026, domaine Nutrition. Demande de la Coordination (contrat § 7 de `2026-12-04-accueil-c-revue-design.md`), règle choisie par Vuthy le 04/12 : « C : pas redonnées »._

## Intention
Un jour passé où une séance de muscu était prévue mais n'a pas été faite ne doit plus compter comme un jour de muscu pour la nutrition : pas de séance, pas de calories de séance. L'Accueil montre déjà ce jour en gris (« séance ratée ») ; la nutrition doit dire la même chose.

## Règle
Pour un jour **passé** (avant aujourd'hui) : pas de type choisi à la main, pas de séance, pas d'activité, et prévu « muscu » (`plannedType(k) === "muscu"`, jours fixes compris) → `dayTypeInfo(k)` = `{ type: "repos", src: "raté" }`. Aujourd'hui et les jours à venir ne changent pas. Pas de date plancher (avant la 1re séance, « repos » est juste pour la nutrition).

## Calories (règle C)
- Le jour raté prend l'objectif d'un jour de repos.
- Les autres jours **ne bougent pas** : dans `dayTargets`, la moyenne de la semaine compte un jour raté comme « muscu » (ce qui était prévu). Les calories en plus prévues pour la séance ne sont donc **pas redonnées** aux autres jours ; le total de la semaine baisse d'autant (−493 kcal sur l'exemple 2 500 kcal / 4 séances / écart 10 %).
- Noter la séance après coup (ou choisir le type à la main) remet le jour en muscu et ses chiffres d'avant.

## Approches considérées (choix de Vuthy : C)
| | Jour raté | Autres jours | Total semaine |
|---|---|---|---|
| A (contrat d'origine) | repos | + (calories redonnées) | inchangé |
| B (Carbon, MacroFactor) | reste muscu | inchangés | inchangé |
| **C (MyFitnessPal, Lose It!)** | repos | inchangés | plus bas |
Raisons de C : la séance n'a pas été dépensée ; A donne plus à manger quand on rate (bizarre, surtout en sèche) ; B contredit le gris de l'Accueil. Le recalcul du lundi (poids réel) corrige la suite dans tous les cas.

## Affichage
- Pastille du jour (web et iPhone natif) : « 😌 Jour repos · séance pas faite » (même mots que la ligne de l'Accueil « Séance de jeudi pas faite »). _Choix de Claude, à valider._
- Profil › Objectifs selon le jour : la phrase sur la moyenne de la semaine dit l'exception. _Choix de Claude, à valider._

## Hors périmètre
- L'Accueil (compte des séances prévues, pastille grise, « Passer », « Noter une séance passée ») : autres domaines. L'Accueil ne dépend pas de ce changement. Sur `sec/mobile`, `accueil.js` compte encore les séances prévues avec `dayTypeInfo` : un jour raté n'y serait plus compté tant que l'Accueil refait n'est pas fusionné (signalé à la Coordination).
- Sport / cardio prévus mais pas faits : inchangés (la règle ne vise que « muscu »).

## Tests
- `dayTypeInfo` : jour passé raté → repos / « raté » ; aujourd'hui prévu muscu sans séance → muscu / « prévu » ; jour à venir → « prévu » ; choix manuel, séance faite, activité → inchangés ; jours fixes.
- `dayTargets` : jour raté = objectif repos ; les autres jours identiques avec ou sans le jour raté ; noter la séance après coup rend les chiffres d'avant.
- Pastille : « séance pas faite ».
- Mettre à jour les anciens tests qui attendaient l'ancien comportement (`testscenarios` « jeudi sauté », moyenne hebdo de `testnut2`) ; corriger `testprog2` « jours fixes … le lendemain repos » qui échoue les vendredis (le samedi des données d'exemple est un jour de foot → « sport », comportement juste).
