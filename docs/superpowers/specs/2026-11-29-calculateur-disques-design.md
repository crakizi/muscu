# Calculateur de disques — conception courte (29/11/2026)

Point 5 de la liste « Ce qui manque dans l'écran Séance de l'app iPhone » (`docs/ETAT.md`). Idée de départ de Vuthy (V1.6, `.private/projet/mes-idees.md`), déjà dans l'app web (`extras.js` `platesFor` / `plateHTML`), à refaire dans l'app iPhone.

## Pourquoi
Charger la barre sans calcul mental entre deux séries. Aujourd'hui le calculateur web ne sert jamais à Vuthy : il ne couvre que 5 exercices à la barre droite de 20 kg, alors que son programme est fait de poulies et de machines, et que les variantes qu'il peut maintenant prendre (fiche exercice) comptent 18 exercices à la barre droite, 8 à la Smith et 1 à la barre EZ.

## Décidé avec Vuthy (29/11)
- Il utilise **la barre droite de 20 kg, la barre EZ et la Smith**.
- **La charge notée compte la barre** (comme StrongLifts, Hevy, Caliber, et comme l'app web aujourd'hui) : l'historique ne change pas.
- Affichage **B : barre dessinée** (idée Liftin' / StrongLifts) : un côté de la barre avec ses disques, et le calcul écrit à côté (« 25 + 5 + 1,25 · par côté · barre 20 kg »).

## Approches envisagées
- Charge = barre comprise, un poids par type de barre — **retenue** (norme des autres apps, historique inchangé ; une Smith à 0 kg revient à « juste les disques »).
- Charge = disques seuls — écartée par Vuthy.
- Affichage A (une ligne de texte, comme le web) — écarté au profit de B.

## Ce que ça fait
- **Quels exercices** : chaque exercice reçoit un type de barre — `barre` (barre droite), `ez`, `smith` ou aucun — d'après son identifiant, son nom et sa photo (« Barbell », « barre », « EZ », « Smith »). Une même fonction `barOf(exId)` dans le moteur (app web), utilisée par les deux apps.
- **Poids des barres** (réglés une fois, dans `profile.bars`) : barre droite 20 kg, EZ 10 kg ; **Smith : pas de valeur par défaut** (elle varie de 0 à 20 kg selon la machine) → tant qu'elle n'est pas réglée, le dessin est remplacé par « Règle le poids de la barre Smith » ; 0 kg = juste les disques.
- **Où les régler** : iPhone → toucher le dessin ouvre « Poids de la barre EZ (kg) » avec le clavier numérique ; web → Profil → carte Séance (trois champs).
- **Disques** : 25, 20, 15, 10, 5, 2,5, 1,25 kg (jeu standard, pas de réglage pour l'instant). Le dessin se met à jour quand on touche + / − ou qu'on tape la charge.
- **Cas limites** : charge = barre → « Barre seule » ; charge < barre → « Moins lourd que la barre (20 kg) » ; reste impossible → « + 0,5 kg impossible avec ces disques » ; charge vide ou 0 → rien.
- **Dessin** : barre grise, butée, disques de hauteur et largeur selon leur poids ; disques de 15 kg et plus en couleur d'action (`t.action`), plus petits en `palette.cherry[400]` ; même dessin en clair et sombre. Le texte à côté porte toute l'info (pas seulement la couleur) ; VoiceOver lit « Par côté : 25, 5 et 1,25 kilos, barre de 20 kilos ».
- **App web** : même dessin (SVG) à la place de la ligne de texte actuelle, mêmes règles, mêmes réglages.

## Laissé au constructeur
Taille exacte du dessin (≈ 120 × 60 points), libellés des champs du Profil.

## Hors champ
Disques disponibles réglables (Liftin', Liftosaur), arrondi automatique des charges conseillées aux disques réels, barres en livres.
