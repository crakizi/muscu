# Calories de la séance dans l'app iPhone — conception courte (29/11/2026)

Point 6 de « Ce qui manque dans l'écran Séance de l'app iPhone » (`docs/ETAT.md`). Idée de départ de Vuthy (V1.5, modèle Scott et al. 2014, `dev/src/energy.js`).

## Décidé avec Vuthy (29/11)
- **Total de la séance seulement** : pas de kcal sur chaque série (retiré le 22/11 avec son accord, lot 1 Muscu ; les chiffres par série sont petits, 1-3 kcal pour les bras).

## Ce que ça fait (mêmes informations que l'app web, rien de retiré)
- **En-tête de la séance** : sous « 38 min · 1/6 exercices », une ligne « 🔥 ≈ 6 kcal par les séries · ≈ 53 avec le repos · calcul › ». Toucher la ligne ouvre l'explication.
- **Explication** (feuille du bas, comme la fiche exercice) : le texte de `energyExplainSheet` du web (Scott 2014, ce qui est calculé, exemple avec ta taille et ton poids, précision ± 20-30 %), en natif.
- **Fin de séance** : message discret « Séance enregistrée 💪 · ≈ 120 kcal » quelques secondes sur l'écran Séance (le web affiche le même message).
- **Variantes prises dans la fiche** : elles reprennent le calcul de leur exercice d'origine au lieu du calcul « petit exercice d'isolation » par défaut (`enInfo` dans `energy.js`) ; même correction dans le web.
- Les calories **ne s'ajoutent pas** au budget nutrition (règle existante, inchangée).

## Approches
- Valeurs calculées par le moteur (app web) et envoyées par le pont (`vm.live.kcal = { net, gross }`, `vm.energy` pour l'exemple) — **retenue** : un seul calcul, le même partout.
- Recalcul en TypeScript — écarté (deux copies du modèle à tenir à jour).

## Laissé au constructeur
Mise en forme exacte de la ligne et de la feuille, dans les jetons du design system (clair et sombre).
