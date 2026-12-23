# Fichiers d'exemple pour « Récupérer mon historique »
Écrits à la main d'après les colonnes documentées (aides en ligne et forums), pas tirés de vrais comptes : à remplacer par de vrais fichiers dès qu'on en a.
Un fichier = une forme de fichier (le nom du lecteur dans `dev/src/recuperer.js`) :
- `series-nom-exercice-virgule.csv`, `series-nom-exercice-pointvirgule.csv` : lecteur `csvSeriesNomExercice` (ancienne et nouvelle version) ;
- `series-titre-debut.csv`, `series-titre-debut-lbs.csv` : lecteur `csvSeriesTitreDebut` ;
- `series-fait-prevu.csv` : lecteur `csvSeriesFaitPrevu` ;
- `tableau-libre.csv` : « Un tableau » (la personne choisit les colonnes).
Utilisés par `dev/testimport.py` et `mobile/src/data/import-histo.test.ts`.
