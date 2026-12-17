# Historique (point 4) — conception courte (29/11/2026)

Demande de Vuthy du 29/11 (maquette `.private/analyses/concurrents/analyses-2026-11-28/planches/maquette-historique.png` : option B en haut, option 3 en bas). Domaine Muscu + Progrès, branche `sec/mobile`.

## Décidé avec Vuthy (29/11)
1. **Pendant la séance (option B)** : la fiche de l'exercice a 2 onglets en haut, « Exercice » (l'existant) et « Historique » : carte Record (meilleure série + 1RM estimé + date), graphique du 1RM estimé sur tout l'historique (même calcul que Progrès), toutes les séances de cet exercice de la plus récente à la plus ancienne (date, séries, ▲ ＝ ▼ vs la fois d'avant, même calcul que la séance fantôme). Les variantes ont leur propre historique. App iPhone (natif) + web.
2. **Historique général (option 3)** : Progrès a 3 onglets en haut : « Corps » (bilan, poids, calories, photos), « Exercices » (progression par exercice, volume par muscle, records), « Séances » (nouveau) : toutes les séances par mois (« Novembre 2026 · 12 séances »), sans limite ; ligne = nom, date, durée, séries, records battus ; un tap ouvre la séance comme aujourd'hui ; icône calendrier en haut = le mois, jours d'entraînement en couleur, tap sur un jour = la séance.
3. **Progrès reste la page web** (choix de Vuthy : « Dans le web ») : dans l'app iPhone, il apparaîtra après le « publie ».
4. Liste « Historique » de l'onglet Séance : disparaître ou lien « Voir l'historique › » → montré à Vuthy (planche `mobile/shots/11-seance-historique-choix.png`), **choix A : retirée**.

## Approches
- **Retenue** : fiche iPhone en natif, calculs en TypeScript testés (`mobile/src/data/history.ts`, qui réutilise `ghost.ts`) à partir de l'historique brut donné par le moteur (`exerciseHistory`, déjà dans l'app web en ligne : pas de copie dans le pont) ; web : mêmes règles dans `core.js` (`exHistInfo`, `workoutRecords`).
- Écartée : refaire Progrès en natif maintenant (étape entière de la migration, non demandée).

## Mes choix (à vérifier par Vuthy)
- L'onglet Historique de la fiche montre les séances **passées** (pas la séance en cours : sa carte la montre déjà, avec les flèches).
- **Record battu** = la meilleure série d'un exercice (1RM estimé) dépasse toutes les séances d'avant ; la toute première fois ne compte pas.
- ▲ ＝ ▼ d'une séance = verdict du résumé de la séance fantôme (plus de ▲ que de ▼ → ▲, l'inverse → ▼, sinon ＝), séries comparées une à une.
- Graphique : abscisse au temps réel (les pauses de l'été se voient), un point par séance.
- Durée affichée « 58 min » / « 1 h 12 ». Volume (kg soulevés) et calories quittent la ligne de la liste mais restent dans la séance ouverte (ajoutés en haut de la feuille).
- Calendrier : remplace la liste (l'icône repasse en liste) ; semaine du lundi au dimanche ; « 12 séances · ≈ 3 / semaine » (semaines écoulées du mois) ; jour touché = la séance (s'il y en a 2 ce jour-là, elles s'affichent dessous).
- Onglet Progrès par défaut : « Corps ».
