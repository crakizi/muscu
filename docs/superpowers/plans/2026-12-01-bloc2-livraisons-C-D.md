# Bloc 2 · Livraisons C et D — Séance avancée, Réglages muscu — plan et choix

> Exécution native, sans arrêt entre les livraisons (Vuthy, 01/12). Règles pures : `dev/src/seancerules.js` (testées dans Node) ; moteur et écrans web : `dev/src/seancec.js`, `dev/src/reglmuscu.js` ; iPhone : `mobile/src/screens/seance/`, `terminer/`, `exercice/`, pont `bridge.ts`.

## C1 — Pause (option B + D)
- Données de la séance : `pauses [{ a, b }]`, `paused`, `cut` (« Corriger la durée »), `askOff` (proposition refusée). Durée = fin (ou maintenant) − début − pauses − correction (`wDurMs`), utilisée par l'en-tête, la fenêtre de fin, les calories avec le métabolisme et l'historique.
- B : la durée « 32 min ▾ » ouvre « Mettre en pause » / « Corriger la durée ». D : après 15 min sans série ni pause, **proposition** « Pause depuis N min » (la pause commence à la dernière série) / « Je continue » (une seule fois par trou). Noter une série reprend la séance.
- **Fermeture automatique à 5 h** : décidée le 29/11 mais **jamais codée** jusqu'ici ; faite maintenant (réglable dans Réglages muscu). Règle choisie (à valider) : une séance en pause est fermée comme les autres après 5 h sans activité, **ses séries sont gardées**, durée arrêtée à la dernière activité, petite phrase au retour avec « Annuler » qui la rouvre. Jamais avant la synchro (pour ne pas écraser des séries d'un autre appareil).

## C2 — Supersets
- `ex[i].ss` = lettre du groupe ; « ⛓ Superset » dans la fiche de l'exercice → choisir un exercice **déjà dans la séance** (pas de recherche) ; « Délier ». Cartes marquées (trait + « ⛓ Superset A · puis … »). Repos seulement après le dernier exercice du groupe. Séries comptées normalement.
- Modèle : `ss { exId: lettre }` ; un superset ajouté ou retiré apparaît dans « Terminer la séance ? » (« ⛓ Superset : A + B ») et « Terminer et garder » le met dans le programme. Repris au prochain départ de la séance.

## C3 — Séries pas cochées
- Prévu = séries de la séance du programme (catalogue, générateur ou « Modifier ») ± décharge + séries à rattraper. Pour « Mon programme » sans nombre de séries prévu : rien à signaler (comportement d'avant : seules les séries faites sont enregistrées, rien n'est perdu, mais rien ne prévient).
- Dans la même fenêtre « Terminer la séance ? » : « Les marquer faites » (valeurs affichées, séries notées `filled`) / « Les retirer » / « Les garder pour la prochaine fois » (choix par défaut : elles s'ajoutent à la prochaine séance du même nom, une seule fois).

## C4 — Menu ⋯
- Mettre en pause · Note de séance (`w.notes`, la même note qu'avant) · Réglages de cette séance › (Noter le RIR, Séance légère pour aujourd'hui) · Abandonner la séance (rouge, confirmation). « Modifier » reste à côté du titre (pas en double).
- Web : la zone « Notes de séance » et le bouton « Abandonner » du bas de la séance passent dans le menu ⋯ ; la note s'affiche en bas si elle existe ; « Terminer la séance » reste en bas.

## D — Profil › Réglages muscu
- Plus petit disque (nouveau, 1,25 kg par défaut = comme avant) : charge conseillée à la barre = 2 × ce disque, calcul des disques ; Unités : kg ; Échauffement dans les stats (nouveau, éteint par défaut = comme avant : volume et records) ; Écran allumé en séance ; Fin du repos (= la cloche de la pilule, même réglage dans les deux sens) ; Fermeture auto (3 / 5 / 8 h ou jamais).
- Champs ajoutés au profil : `plateMin`, `wuStats`, `keepAwake`, `restAlert`, `autoClose` (rien d'effacé).

## Tests
`dev/testseance2.py` (règles + écrans, 45), `dev/testreglages.py` (13), `mobile/src/data/plates.test.ts` (4) ; iPhone : tsc, eslint, simulateur (captures 24*).
