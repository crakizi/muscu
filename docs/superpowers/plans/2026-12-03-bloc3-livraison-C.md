# Bloc 3, livraison C — Fiche exercice › Historique (plan)

> Exécution native dans la session de coordination (Vuthy : « Oui, livraison C », 03/12/2026).

**But :** réorganiser l'onglet « Historique » de la fiche exercice (web et app iPhone) comme l'écran 2 de la maquette corrigée
(`.private/analyses/concurrents/analyses-2026-11-28/planches/maquette-progres-finale-v2.png`).

**Spec :** `.private/archive/message-bloc3-progres.md` (livraison C) + maquette v2 écran 2 + réponses de Vuthy du 03/12 :
1. la carte « Record » est **remplacée** par « Records personnels » ;
2. « 6 reps » = la charge la plus lourde soulevée pour **6 reps ou plus** (100×6 puis 105×8 → 105 kg).

## Contenu (de haut en bas)
1. **Courbe** : titre de la mesure + ⓘ (explication repliée), valeur actuelle en gros + évolution sur la période
   (« ↑ 12 kg » en vert, « ↓ » en gris, jamais en rouge) ; périodes **1M · 3M · 1A · Tout** ; mesures **1RM estimé · Charge max · Volume**
   (poids × reps seulement ; les autres types gardent leur courbe unique : force estimée, reps, durée, distance).
2. **Records personnels** (de tous les temps) : poids × reps = Charge max « 120 kg » « × 6 », Reps max (série) « 12 reps » « à 90 kg »,
   Volume max (série) « 1 080 kg » « 90 × 12 », Volume max (séance) « 2 040 kg » « 2 déc. » ; adapté aux autres types.
3. **Meilleure charge par nombre de reps** (poids × reps et lesté) : une ligne par nombre de reps déjà fait, charge max pour N reps ou plus ;
   « (vrai 1RM) » sur la ligne 1 rep seulement si cette charge a vraiment été faite en 1 rep ; « nouveau » en gris si battu à la dernière séance.
4. **Séances** : les 2 dernières (▲＝▼ gardés), puis « Toutes les séances (N) › » qui déplie la liste complète.

## Choix prudents (à valider par Vuthy)
- Période par défaut 3M ; « Tout » si l'exercice n'a pas 2 séances sur 3 mois. 1M = 30 j, 3M = 91 j, 1A = 365 j.
- Valeur en gros = dernière séance de la période ; évolution = dernière − première séance de la période (rien avec une seule séance).
- Records et tableau des reps = tout l'historique (la période ne change que la courbe).
- Lignes du tableau à 0 kg cachées ; carte cachée si vide. Tableau aussi pour le lesté (« +20 kg »), pas pour l'assisté.
- « Toutes les séances › » déplie sur place (pas d'écran en plus).
- App iPhone : l'historique compte l'échauffement quand « Échauffement dans les stats » est activé, comme le web.

## Fichiers
- Calculs communs : `dev/src/core.js` (web) et `mobile/src/data/history.ts` (iPhone), mêmes noms :
  `hcMetrics(mt)`, `hcCurve(rows, mt, bw, met, per, now) → { pts:[{date,v}], cur, delta }`, `hcDefaultPer(rows, now)`,
  `hcPRs(rows, mt, bw, now) → [{ k, label, val, note }]`, `hcRepBest(rows, mt) → [{ n, w, val, one, isNew }]`,
  `hcValText(v, mt, met)`, `hcDeltaText(d, mt, met)`, `hcMetLabel(met, mt)`, `hcInfoText(met, mt)`.
  `rows` = séances (séries de travail ou stats), plus récente d'abord : `[{ date, sets:[{ w, r, sec?, km? }] }]`.
- Cas communs : `mobile/src/data/history.cases.json` ; tests `mobile/src/data/history.test.ts` et `dev/testhistoc.py` (+ écran web).
- Écran web : `exHistHTML` (core.js), état `S.hc`, actions `hcPer`, `hcMet`, `hcAll`, `hcInfo` (program.js), styles `theme.css`.
- Écran iPhone : `mobile/src/screens/exercice/historique.tsx` ; pont `exHist` (statSets).

## Étapes
1. Cas communs + tests (rouge), puis calculs web et iPhone (vert).
2. Écran web + test d'écran (`testhistoc.py`), `testhistorique.py` mis à jour (la carte Record devient Records personnels).
3. Écran iPhone + tsc/eslint/tests node ; vérification au simulateur.
4. Batterie complète, captures (web clair/sombre, iPhone), relecture indépendante, corrections.
5. ETAT, journal, fiche Muscu, planche, push `sec/mobile`, rapport.
