# Feuille de route

_Ordre de priorité proposé ; Vuthy décide. Ce qui est en cours est dans `docs/ETAT.md`._

## Priorité n°1 : app mobile Expo (décision du 27/11)
Refaire toute l'app en vraie app iPhone avec Expo, gratuitement (Expo Go, simulateur, web sur le Mac, installation par Xcode avec le compte Apple gratuit ; App Store plus tard). Ordre proposé (à valider par Vuthy) :
0. Fondations : projet Expo dans `mobile/`, design system (couleurs par univers, Black Cherry, style Liftin'), connexion au compte et synchro Supabase (toutes les données retrouvées).
1. Coquille du premier jour : l'app actuelle complète dans l'app Expo, pour l'utiliser tout de suite sur l'iPhone.
2. Séance en natif (grosses lignes Liftin', minuteur de repos, vibrations, notifications, écran allumé).
3. Nutrition en natif (journal du jour, ajout d'aliment, scanner avec la caméra).
4. Accueil et barre d'onglets en natif.
5. Cuisine (frigo, recettes, plan, courses). 6. Progrès (graphiques, photos). 7. Coach / IA et Profil.
8. 3D (salle, corps) gardée en version web dans l'app pour l'instant.
9. Fonctions iPhone : Apple Santé, minuteur sur l'écran verrouillé (Live Activity), widgets (installation par Xcode).
   - **Santé / Health Connect (05/12)** : l'app Expo lira les pas et les kcal actives (Apple Santé sur iPhone, Health Connect sur Android) et les écrira dans le jour (`steps`, `health: { active, at }`) ; tout le reste passe déjà par `dev/src/activite.js` (« Stats du jour » à l'Accueil, carte « Santé · bientôt » dans le Profil à activer ce jour-là).
Tant que l'app Expo ne fait pas tout, l'app web reste en ligne et aucun fichier n'est supprimé.

**Décisions du 17/12 (Vuthy)** : d'abord « la séance de l'app iPhone au niveau du web » (étape 2, inventaire et lots dans `docs/domaines/muscu.md`, « Parité séance web / iPhone ») ; le questionnaire du début est repoussé **à la fin**, parce qu'il dépend de la séance, des programmes et de la nutrition.

**Ordre de la Nutrition et de la Cuisine (décidé le 18/12, `decisions.md`)** : 1) suivi de base sur iPhone (journal, base France + États-Unis, code-barres, profil, bilan du lundi) → **fait et en ligne le 18/12** (version `1797565133`, lots L0 à L5) ; 2) recettes (base de confiance, mode cuisine, import) ; 3) courses + frigo + prix « ≈ » ; 4) diètes (**agrandi le 18/12** : environ 40 diètes en 6 familles, programmes de 7 à 28 jours et diètes sans fin, diètes santé, la diète personnalisée en premier, toute la bibliothèque en Pro ; plan par lots à refaire) ; 5) IA en Pro (ticket, photo, carte du restaurant, adaptation, coach) ; 6) plus tard (ci-dessous).

## Sécurité, avant d'ouvrir les inscriptions (24/12)
La liste complète, avec les preuves, est dans `checklist-securite.md` ; les règles dans `securite.md`. Dans l'ordre :
1. Base : tout est appliqué (25/12), reste l'essai avec un compte (A15) ; e-mails (A13, A14) ; publication de la branche `claude/securite-suite-3ec291` : faite le 25/12 (version `1798162301`).
2. Accord à l'inscription : codé le 25/12. Date de naissance (Q86) : maquettes prêtes, à choisir puis à coder. « Mon entraînement » (question du coach et carte du Profil) : **en ligne le 25/12** (version `1798195651`) ; le questionnaire du début écrira `profile().level`. Accord d'un parent : choisi le 25/12 (lien, puis confirmation le lendemain), à coder après le service d'e-mails.
3. IA derrière notre serveur (âge, quota, abonnement), offre payante de Gemini avec plafond.
4. Politique de confidentialité et conditions relues, puis traduites.

## Maintenant (décisions de Vuthy attendues)
1. **Design façon Liftin'** : accent bleu choisi (26/11), 2ᵉ passe (séance à grosses lignes, cartes illustrées, 5 onglets), puis publier.
2. **Corriger** le test « Copier hier retire du frigo » (l'app marche).
3. ~~**Alléger le Frigo**~~ **en ligne le 25/12** (version `1798186823`) : liste avec gestes, frigo 3D derrière une icône.
4. **Nutrition** : ~~« Mes besoins » ramené dans Nutrition~~ (en ligne le 25/12, dans le Journal) ; supprimer l'ancienne `viewKitchen`.
5. **Programmes** cardio / HIIT / camp / abdos (après validation de la liste) : un minuteur, 3 modes, 2 boutons visibles, séance comptée « cardio » pour la nutrition.
6. **Amis** : activer les comptes dans Supabase, tester en vrai, fusionner.

## Ensuite (idées validées ou issues des analyses, à proposer à Vuthy une par une)
- **Décidé le 19/12 (`decisions.md`, « Idées des applis d'Asie… »)** : étape 1 de la nutrition → huile de cuisson, lisser un écart, compléments (Pro) (**en ligne le 19/12**, version `1797654591`) ; étape 5 → pastille « Huile et sauce cachées ? » après la photo IA (pas codée) ; Ma salle → salles connues de tous les pays (**en ligne le 19/12**).
- **À ne pas oublier (Vuthy, 19/12)** : lot « sons et notifications » de la séance → case « Sons et vibrations » à part et rangée par catégorie, décompte 5-4-3-2-1, ligne Voix, « Couper tous les sons et vibrations », « Couper toutes les notifications », voix du coach proposée à la fin de la 1re séance, musique jamais en pause ; vérifier la vibration en mode silencieux et en Concentration. Le groupe de notifications « Nutrition et cuisine » attend les choix de Vuthy.
- **À ne pas oublier (Vuthy, 25/12)** : la petite animation d'explication (comme celle des gestes du frigo) la 1re fois qu'on ouvre chaque nouvel onglet ou chaque nouvelle fonction ; où et comment, à décider avec lui. Pas maintenant.
- **À ne pas oublier (Vuthy, 25/12)** : l'agencement complet d'Explorer sera refait par lui quand le catalogue sera fini (programmes, diètes, exercices, recettes) ; la version du 25/12 est volontairement simple.
- Bilan hebdo expliqué avec historique des décisions (Carbon) ; phases de diète avec date de fin (Carbon).
- Base d'aliments Ciqual (France) et BEDCA (Espagne), en plus d'Open Food Facts. → **Ciqual (France) et USDA (États-Unis) en ligne le 18/12** ; Espagne : valeurs françaises avec les noms espagnols en attendant (BEDCA pas fait).
- Saisie IA en langage naturel découpée en aliments modifiables, partout (MacrosFirst).
- Récap de fin de séance + image story (tonnage comparé à un objet, FitSelf).
- Série validée automatiquement quand charge + reps sont remplies (FitSelf) — réponse de Vuthy attendue depuis le 20/11.
- Échauffement calculé + disques sur l'échauffement (Alpha, Gravl, MyoAdapt).
- Charge conseillée selon la dernière fois et le RIR ; décharge automatique (Alpha, RP).
- Retours pump / courbatures / fatigue par muscle pour ajuster le volume (RP).
- Supersets et exercice alternatif prévu (FitSelf).
- Bouton « ? » d'aide par écran ; « Annuler » après suppression (→ **décidé le 18/12**, séance 7 : « Annuler » 5 s).
- Import Strong / Hevy, export CSV/JSON. → **décidé le 18/12** (`decisions.md`, séance 2 et 3) : import avant l'App Store, Profil › « Sauvegarder » et « Tableau pour Excel ». **En ligne** : export le 20/12 (version `1797728865`), import le 23/12 (version `1798061183`).
- Échauffement jambes ; nom exact de l'exercice de rotation à 90°.

## Questionnaire du début (pas encore construit : la liste de ses questions)
**À faire en dernier** (décision de Vuthy, 17/12). Le questionnaire du premier lancement n'existe pas encore ; chaque domaine y ajoute sa question ici, il sera construit d'un coup.
1. **« Mon app sert à »** : 🥗 Nutrition · Les deux · 🏋️ Muscu → `profile().appMode` (Accueil, décidé le 05/12, `docs/domaines/accueil.md`).
2. **« Une douleur ou une blessure en ce moment ? »** (Muscu, maquette 1A choisie par Vuthy le 09/12, cahier `docs/superpowers/specs/2026-12-09-remplacer-conseille-douleurs-design.md` § 4.3) :
   « Non, tout va bien » sélectionné par défaut ; sinon les zones en pastilles (cou, épaule, coude, poignet, haut du dos, bas du dos, hanche, genou, cheville, autre…)
   puis « C'est comment ? » Légère / Moyenne / Forte ; « Passer cette question ». L'accord (donnée de santé) est demandé avant d'enregistrer ;
   enregistré avec `painAdd(zone, level, "questionnaire")` (`dev/src/douleurs.js`). Le bloc zones + intensité existe déjà : `painPickerHTML(st, act)` (`dev/src/remplacer.js`).
3. **« Ton niveau en musculation ? »** (Muscu, décidé par Vuthy le 10/12 : « on le déterminera lors de l'inscription, au questionnaire, et on pourra changer dans le Profil ») :
   Débutant · Intermédiaire · Confirmé → `profile().level` (1, 2 ou 3). Sert au badge « conseillé » de la fenêtre Remplacer (`userLevel()`, `dev/src/douleurs.js` : il lit déjà ce réglage) :
   débutant = machines guidées d'abord, un exercice plus dur que son niveau passe derrière. Tant que le questionnaire n'existe pas, l'app devine avec le nombre de séances
   (moins de 20 → débutant, 150 et plus → confirmé, sinon intermédiaire). Réglage **en ligne le 25/12** : Profil › Mon entraînement › Niveau ; reste la question au questionnaire (~~maquette du réglage à montrer d'abord~~).

## Plus tard
- App native : remplacée par la migration Expo (priorité n°1 ci-dessus). Plus tard encore : Apple Watch autonome.
- Salle personnalisée par utilisateur (photos, matériel → programmes précis ; idée Gravl « trouvez votre salle »).
- Multi-comptes et ouverture au public : serveur intermédiaire (Edge Function Supabase) qui garde les clés IA, quotas, abonnement (~3,99 €/mois ou 30-35 €/an, essai sans piège), mentions légales et RGPD (données de santé), signalement et blocage.
- Spotify (app développeur à créer par Vuthy).
- **Gardé de côté le 18/12 (séance)** : les types de série dans le clavier de chiffres ; d'autres widgets (poids, records, récupération, programme, mon mois, minuteur HIIT) ; un personnage animé (ours ou Kettle) ; des boutons − / + directs sur les kg et les reps ; Siri.
- **Après la sortie sur l'App Store (séance)** : la vraie appli montre (choisir la séance, noter avec la couronne, repos et cœur) ; le mode guidé (voix, postures) pour toutes les disciplines ; kilomètres course et vélo, après une étude du marché des applis de course.
- **Gardé de côté le 18/12 (nutrition et cuisine)** : photo de la carte du restaurant (IA) ; saisie par photo, description, voix et étiquette ; défi « 30 plantes par semaine » ; calories programmées (option) ; envoi au drive avec les légumes à l'unité ; prix des enseignes en direct (partenariats) ; frigo dessiné ; mascotte.
