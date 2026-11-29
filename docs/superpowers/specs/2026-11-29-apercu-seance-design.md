# Aperçu de la séance : ouvrir la fiche exercice hors séance (app iPhone) — conception courte (29/11/2026)

Suite du point 5 : la fiche native ne s'ouvrait que depuis une carte de séance. Vuthy a choisi l'option **A · Aperçu** (idée de Liftin', détail de la séance avant de commencer) plutôt que B (liste « Mes exercices » à la Hevy / Strong).

## Décidé avec Vuthy (29/11)
1. Sur « Choisis ta séance », chaque carte garde « Commencer » ; on ajoute un petit lien « voir les exercices › » qui ouvre une feuille avec les exercices de la séance ; un tap sur un exercice ouvre sa fiche (onglets Exercice / Historique).
2. Hors séance, les **variantes sont seulement affichées** (pas de « Prendre », pas de case « Garder ») — comme la fiche web hors séance.

## Mes choix (dits à Vuthy)
- Ligne d'exercice dans l'aperçu : vignette, nom, « 8-12 reps · repos 1:45 ».
- La feuille d'aperçu a aussi « Commencer » en bas (comme Liftin'), pour ne pas devoir la fermer d'abord.
- Fiche hors séance : Repos et Reps visées réglables (synchronisés, comme en séance) ; Historique = toutes les séances passées ; « 🚫 Pas envie » caché (c'est une action de séance).

## Approche
- Le pont accepte un exercice désigné **par sa place dans la séance (nombre) ou par son identifiant (texte)** : `exSheet`, `exHist`, `setRest`, `setRange` ; nouvelle fonction `preview(nom)`.
- Nouvelle route `apercu` (feuille du bas, comme `exercice`) ; `exercice` reçoit `i` (en séance) ou `id` (hors séance).
- Rien à changer dans l'app web (sa fiche hors séance existe déjà, ouverte depuis la Salle 3D).
