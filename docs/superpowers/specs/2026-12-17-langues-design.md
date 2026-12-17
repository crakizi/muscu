# L'app dans plusieurs langues — cahier de l'étape 1 (17/12/2026)

Demande de Vuthy (17/12) : « je veux vraiment que ça soit disponible pour tous ». Ordre : français, anglais (US, UK), espagnol (Espagne, Mexique), allemand, néerlandais, portugais (Brésil, Portugal), italien. Les mots de la salle de chaque pays, pas du mot à mot.

## Choix de Vuthy (17/12)
- La langue du téléphone par défaut, mais on peut en choisir une autre **dès le premier lancement** : écran « Choisis ta langue », la langue du téléphone en tête marquée « Détectée ».
- Ensuite dans le **Profil** : « Langue · Language » et « Unités » (kg ou lb, km ou miles).

## Étapes
1. Système de langues + français et anglais complets (ce cahier).
2. Espagnol, allemand, néerlandais.
3. Portugais, italien.

## Comment c'est fait
**Le français reste la langue source.** Le code garde ses textes français ; chaque langue est un dictionnaire « texte français → texte traduit ». Une phrase qui manque reste affichée en anglais puis en français, jamais un nom technique.

**Web (et la partie web de l'app iPhone)** : un traducteur (`dev/src/i18n.js`) relit ce que l'app affiche, juste après chaque affichage, et remplace les textes connus (textes, `placeholder`, `title`, `aria-label`). Aucun fichier de domaine n'est réécrit, donc pas de conflit avec les autres sessions.
- Les chiffres sont remplacés par des repères (`Série {0} · la dernière fois {1} × {2}`) : une seule ligne du dictionnaire couvre tous les cas, et les nombres sont écrits à la façon du pays (12,5 ou 12.5).
- Ce que la personne écrit (champs de saisie, notes) n'est jamais traduit. Une zone peut être exclue avec `translate="no"`.
- En français, le traducteur ne fait rien : l'app reste exactement comme aujourd'hui.

**Écrans natifs de l'iPhone** : même dictionnaire, même règle des repères (`mobile/src/data/i18n.ts`, jumeau de `i18n.js`, mêmes cas de test `i18n.cases.json`). Les textes natifs passent par `t("…")`.

**Dictionnaires** : `dev/i18n/<langue>.json` (source), copiés tels quels dans l'app iPhone par `dev/tools/i18n_sync.py` ; un test vérifie qu'ils sont identiques.

**Contenu** : noms d'exercices, consignes, muscles, matériel, aliments de base et recettes de l'app sont des lignes du même dictionnaire, construites depuis le glossaire (privé) qui fait foi.

**Recherche d'exercices** : trouve l'exercice avec son nom dans la langue choisie, ses « autres noms », l'anglais et le français.

**Formats** : nombres, dates et heures suivent la langue et le pays (`Intl`).

**Unités** : poids gardés en kg dans les données (rien ne change dans les données ni dans la synchro) ; en lb, l'app affiche et saisit en livres et convertit à l'enregistrement. Par défaut : lb aux États-Unis, kg ailleurs.

**Réglage** : la langue et les unités sont gardées sur l'appareil (comme le thème clair/sombre) : rien n'est écrit dans le compte au démarrage.

**Premier lancement** : l'écran « Choisis ta langue » s'ouvre seulement sur une app neuve. Une personne qui a déjà des données garde la langue de son téléphone sans question (à valider).

## Contrôles
- Test qui ouvre chaque écran en anglais avec les données d'exemple et liste les textes restés en français : c'est le nombre de « trous » du compte rendu.
- Le français ne change pas : les tests existants tournent tels quels.
- Relecture d'au moins 10 % de chaque langue sur le fond.

## Complément de Vuthy (17/12, 23 h 30) : « ce n'est pas une traduction »
Dans chaque pays, l'app doit sembler faite sur place.
1. **Zéro mot oublié** : un test fait échouer la livraison si un texte manque dans une langue, ou s'il est identique au français (sauf une liste blanche : squat, burpees…). Couvre aussi notifications, écran verrouillé, widgets, Siri, messages d'erreur, e-mails, fiche App Store et captures, noms de programmes, consignes d'exercices, aliments, recettes, unités.
   - Dans le code, le texte français sert de clé (comme les grands outils de traduction) ; le test garantit que chaque clé affichée a sa traduction dans chaque langue. À valider avec Vuthy.
2. **Contenu local** : aliments et marques du pays, recettes du pays, portions du pays (cup aux États-Unis), premier jour de la semaine, formats de date, d'heure, de nombre et de devise, **pluriels propres à chaque langue** (forme `{0:one=set;other=sets}` dans les dictionnaires, règles `Intl.PluralRules`).
3. **Ton du pays** (tu ou vous, humour, encouragement) : fixé après la recherche « Langue native par pays » ; ne bloque pas le système, le français et l'anglais.
4. **Place à l'écran** : l'allemand et le néerlandais prennent jusqu'à 40 % de place en plus ; test « aucun texte coupé » dans chaque langue sur le plus petit iPhone (375 × 667).
5. **Droite à gauche** prévu dès maintenant (`dir="rtl"` pour l'arabe, plus tard).
6. **Langues en 3 niveaux** (liste à confirmer par Vuthy) : 1) français, anglais US, anglais UK ; 2) avant l'App Store : espagnol d'Espagne, espagnol d'Amérique latine, portugais du Brésil, allemand, italien, néerlandais ; 3) portugais du Portugal, polonais, suédois, danois, norvégien, turc, japonais, coréen, chinois simplifié et traditionnel, puis arabe, hindi, indonésien, thaï, vietnamien. Ajouter une langue = ajouter son fichier `dev/i18n/<code>.json` et sa ligne dans `LANGS`, rien d'autre.
7. Avant chaque lancement dans un pays : liste courte des points douteux pour une personne du pays.
