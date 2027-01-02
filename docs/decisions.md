# Décisions validées et idées abandonnées

_Sauf la section « À trancher avant la sortie App Store », ne contient que ce que Vuthy a réellement validé (sa réponse entre guillemets quand elle est connue). Les simples propositions de Claude sont dans `docs/ETAT.md` (« en attente ») ou les fiches de domaine._

## Produit
| Date | Décision | Réponse de Vuthy |
|---|---|---|
| 17/11 | PWA gratuite, hors ligne, synchro Supabase, IA Gemini avec clé saisie dans l'app | cahier des charges V1 |
| 17/11 | Objectif calorique ajusté chaque semaine selon le poids réel (façon MacroFactor) | cahier des charges V1 |
| 20/11 | Amis = fusion Hevy (social, muscu) + MyNetDiary (confidentialité, nutrition) ; privé par défaut | section 10 du cahier |
| 21/11 | On code d'abord pour Vuthy seul ; multi-comptes et public plus tard | journal V1.8 |
| 21/11 | Photos de plats via Pollinations, clé dans Profil | journal V1.8 |
| 22/11 | Positionnement : app nutrition pensée pour les sportifs, muscu détaillée, les deux reliées ; nutrition et sport soignés autant l'un que l'autre ; « tout-en-un mais pas trop lourd » | vision du 22/11 |
| 22/11 | Gratuit pour tout ce qui n'utilise pas l'IA ; IA payante (elle coûte) | vision du 22/11 |
| 22/11 | Salle personnalisée (photos, matériel) **en pause** jusqu'à ce que le reste soit au point | vision du 22/11 |
| 22/11 | Règle n°1 simplicité (« pas mille boutons, mille trucs à lire ») ; règle n°2 s'inspirer des meilleures apps « en y ajoutant notre touche » | messages du 22/11 |
| 22/11 | Économiser les tokens | « je veux bien économiser les tokens » |
| 22/11 | Fiche Nutrition + Cuisine validée | « oui c'est bien » |
| 22/11 | Copier hier retire du frigo ; préparer un batch retire ses ingrédients (puis « Mangé » ne retire plus rien) ; « Mangé » d'un batch au jour affiché ; séance commencée = jour muscu | consignes collées (valant validation) |
| 22/11 | Budget saisi à la main ; objectif du jour suit la séance prévue puis faite ; note façon Yuka reportée | choix par défaut non contestés |
| 22/11 | « Mes besoins » revient dans Nutrition ; supprimer l'ancienne `viewKitchen` | « ooui » (conversation Cuisine) |
| 22/11 | Pastille poids = tendance seule | « oui » (conversation Nutrition) |
| 22/11 | Muscu lot 1 (fiche exercice, 1 tap) poussé | « oui » (conversation Muscu) |
| 22/11 | Publication des lots 1-2 | « publie » |
| 22/11 | Amis : profil en 2 parties (🍽️ Alimentation, 🏋️ Sport), partage « sur mon profil », profil privé (code + acceptation) ou public (pseudo, sans validation), copie de diète recalculée selon ses objectifs | conversation Amis |
| 26/11 | Design inspiré de **Liftin'** | « j'aime bcp le design de lifting » |
| 26/11 | Accent du design : **bleu** `#1f6bff` (sombre `#3d86ff`), l'orange est écarté — **remplacé le soir même** par les couleurs par univers (ligne suivante) | « Bleu » |
| 26/11 | Design system par univers : palettes **validées** Nutrition = Deep Ocean (`#103B49 #208A91 #BBD9DD #EDF4F5 #172B36`), Cuisine = Warm Earth (`#81543D #B77C55 #D4AB86 #EBD6C1 #F6EFE6`), Progression = Slate Blue (`#303E5C #526889 #8296B5 #C6D2E4 #EDF0F6`) ; muscu : 5 finalistes (19, 21, 22, 25, 28) non tranchées ; identité commune non tranchée ; app premium, ni toute blanche ni toute noire, adaptée hommes et femmes, couleurs fonctionnelles indépendantes, WCAG AA | cahier « Direction artistique » du 26/11 (« palettes officiellement validées ») |
| 26/11 | Palette musculation : **Black Cherry** (option 19) ; couleurs **affirmées** comme sa maquette (fonds teintés, grande carte profonde par univers, boutons pastel) → style C renforcé | « je choisi black cherry » ; « pas assez prononcé […] on voit vrmt le contraste de couleur jaie bcp » |
| 26/11 | Identité des écrans communs : **neutre + accents par univers** (onglet actif à la couleur de son univers) | « Neutre + accents » |
| 26/11 | Écran **Accueil** en tuiles par univers (d'après sa maquette) ; il devient le premier onglet | « Oui, l'accueil » |
| 27/11 | Barre d'onglets : Accueil · Nutrition · Cuisine · [Scanner] · Séance · Progrès ; Coach et Profil en icônes en haut de l'accueil ; « Aujourd'hui » renommé « Nutrition » | « Oui, elle me va » |
| 27/11 | **Migration vers une vraie app mobile Expo** (iPhone d'abord), gratuite pour l'instant : refaire toutes les fonctions (Nutrition, Cuisine, Muscu, Progrès, Coach, Profil, IA, synchro Supabase, 3D) avec le design system actuel et le style Liftin', puis les fonctions iPhone (minuteur sur l'écran verrouillé, vibrations, Apple Santé, notifications). Tests avec Expo Go, simulateur iPhone, version web sur le Mac ; installation sur l'iPhone par Xcode avec le compte Apple gratuit ; App Store (99 $/an ≈ 92 €) plus tard. La nouvelle app retrouve toutes les données Supabase (même table `docs`, mêmes documents). **Aucune suppression de l'ancien code** tant que la nouvelle app ne fait pas tout. Méthode : pack Expo (`expo-overview`, `expo-web-to-native`) + règles de CLAUDE.md | message de Vuthy du 27/11 |
| 27/11 | Sur grand écran, l'app s'affiche **en format téléphone** (iPhone simulé) ; « Ouvrir en grand » pour l'écran entier | « je veux que l'appli soit format téléphone, une sorte de simulation téléphone » |
| 26/11 | Migrer tout le développement vers Claude Code, spécialisation par domaine et coordination centrale | demande du 26/11 |

## Séance de A à Z : les 10 décisions (17-18/12/2026)
_Prises par Vuthy avec Claude dans le projet « Mon app », après avoir vu les autres applis, les avis et des maquettes ; transmises le 18/12. **Définitives : ne pas les reposer.** Version complète (avec les applis citées) : privée, `.private/projet/decisions-2026-12-18.md`. Ce qui est codé ou non : `ETAT.md` et `domaines/muscu.md` § 30._

| N° | Sujet | Décision |
|---|---|---|
| 1 | Montre | D'abord la carte de l'écran verrouillé, qui s'affiche aussi sur la montre (cahier du 10/12 : « −1 rep · ✓ Série faite · +1 rep », charge exacte). La vraie appli montre vient après la sortie sur l'App Store : choisir la séance, noter avec la couronne, repos et cœur. |
| 2 | Récupérer son historique | Import depuis les deux grandes applis de musculation (leurs fichiers d'export) en premier, avant l'App Store. Ensuite, n'importe quel tableau (la personne choisit les colonnes). |
| 3 | Sortir ses données | Dans le Profil : « Sauvegarder » (un fichier à remettre plus tard) et « Tableau pour Excel ». |
| 4 | Carte à partager | Plusieurs cartes : résumé, record, fond transparent. Le détail sera revu plus tard en comparant aux cartes des applis connues. |
| 5 | HIIT, yoga, pilates | D'abord un seul minuteur « effort / repos » pour tous ces sports. Le mode guidé (voix, postures) vient plus tard, pour toutes les disciplines. La source des images et vidéos sera décidée plus tard. |
| 6 | Kilomètres course / vélo | Reporté. Il faut d'abord une vraie étude du marché des applis de course. |
| 7 | Faute de frappe | Une petite question « C'est bon ? » seulement si le chiffre est énorme par rapport à d'habitude (ou impossible la première fois). Plus un bouton « Annuler » pendant 5 s après une suppression. |
| 8 | Types de série | La rangée des types sort du clavier de chiffres. Le type se choisit en touchant le numéro de la série : une feuille s'ouvre, avec chaque type écrit en entier et une phrase d'explication. Les techniques avancées (rest-pause, myo-reps, pause, tempo, partielles, AMRAP, négatives) sont rangées en bas. Rest-pause et myo-reps s'écrivent « 6+3+2 ». |
| 9 | Widgets | 8 widgets, jamais de mélange sport et nutrition (maquette : planche 7 « Version finale » de l'artefact « Widgets iPhone — maquettes sport et nutrition »). **Sport** : A Aujourd'hui (petit ou moyen) ; B Ma série (petit seulement, place pour le personnage, à décider avec l'identité) ; C Course (km de la semaine + « Courir »). **Nutrition et cuisine** : D Calories (petit avec le chiffre et 3 macros, ou moyen) ; E Ajout rapide (photo, code-barres, voix, +250 ml d'eau) ; F Repas conseillé (moyen) ; H Mon frigo « à finir vite ». **Général** : G Mes amis (petit ou moyen). Écran verrouillé : 3 ronds + la carte « séance en cours ». Un widget ne montre que les parties activées dans le profil : nutrition désactivée → « Active la nutrition ». Siri plus tard. |
| 10 | Livres (lb) | Avant l'App Store, sans rien ajouter à l'écran de séance. 1) À l'inscription, kg ou lb déjà coché selon le pays du téléphone. 2) Profil › Unités : charges et poids du corps réglés séparément, seul endroit où on les change. 3) En voyage (fuseau horaire ou pays du réseau) : une seule proposition au début d'une séance (« Passer en lb ? », puis au retour « Revenir en kg ? »). Tout reste stocké en kg ; l'affichage en lb est arrondi aux vrais disques. Pas de choix par exercice. |

**Gardé de côté** : les types de série dans le clavier ; d'autres widgets (poids, records, récupération, programme, mon mois, minuteur HIIT) ; un personnage animé (ours ou Kettle) ; des boutons − / + directs sur les kg et les reps.

## Nutrition et Cuisine de A à Z : les décisions (18/12/2026)
_Même origine et même règle (définitives). Ce qui est codé ou non : `ETAT.md`, `domaines/nutrition.md` § 14 et `domaines/cuisine.md` § 13._

| N° | Sujet | Décision |
|---|---|---|
| 1 | Base d'aliments | France + États-Unis (bases publiques des deux pays). Une seule fiche par aliment, « cru » ou « cuit » écrit, source visible, fonctionne hors ligne. Les produits emballés de tous les pays passent par le scanner (base ouverte des produits). Le pays des aliments suit le pays (réglable dans le Profil). Espagne : aliments de base traduits en attendant, et on demande l'autorisation de la base espagnole. |
| 2 | Profil nutrition | Tout : sexe, « je ne mange pas », allergies, régime, budget, magasins, matériel de cuisine. Ces infos servent partout. Ce qu'on demande au début sera décidé avec le questionnaire du début, à la fin. |
| 2 bis | Idées gardées | Photo de la carte du restaurant (IA). Saisie par photo, description, voix, code-barres et étiquette. **Import de recettes des vidéos des réseaux, parfait** : si la recette est incomplète, l'IA **propose** d'ajouter ce qui manque, sinon on suit la recette telle quelle. « 30 plantes par semaine » = un défi. Calories programmées = une option. Mode magasin = oui, s'il reste propre. Plancher de sécurité = un **avertissement**, jamais un blocage. |
| 2 ter | Payant | Toute l'IA est payante. Ticket de caisse : quelques scans gratuits, puis payant par mois. |
| 3 | Diètes | Deux portes. 1) **Diètes toutes faites**, de toutes les cuisines (méditerranéenne, asiatique, américaine, italienne…), peut-être payantes. 2) **Diète personnalisée** avec un petit questionnaire au moment de la créer. Les deux donnent la semaine et la liste de courses. La diète personnalisée est **liée à l'entraînement seulement si la partie sport est cochée** (plus de glucides les jours d'entraînement). Grande variété, pas de répétition, pas d'erreurs. |
| 4 | Recettes | Trois sources, chacune avec une étiquette visible : « testée », « importée », « adaptée IA ». 1) **Base de confiance** : le meilleur de nos tableaux et d'Internet, réécrit à notre façon (étapes une par une, temps, repères visuels, ingrédients dans l'ordre d'utilisation), avec les sources. 2) **Import des vidéos des réseaux** : gardé dans les données de la personne, ne disparaît jamais tout seul. 3) **L'IA qui adapte une recette testée** (Pro) ; calories et macros toujours recalculées par notre base. Mode cuisine : une étape à la fois, minuteur, écran allumé. |
| 5 | Frigo, gratuit ou payant | **3 tickets gratuits par mois**, renouvelés chaque mois (peut-être 2 plus tard). Toujours gratuit : le frigo, l'ajout à la main, le code-barres, les rappels. Pro : tickets illimités et photo du frigo. Après un scan, une liste à vérifier : une ligne douteuse est signalée, jamais ajoutée en silence. |
| 6 | Affichage du frigo | **Une liste avec des gestes** : onglets Frigo / Congélo / Placard, à finir vite en haut, couleurs selon l'urgence. Glisser à droite = congeler (date recalculée, rappel de décongélation). Glisser à gauche = mangé. Un bouton « jeté » compte le gaspillage, des stats montrent l'argent sauvé, une petite animation accompagne chaque geste. La date limite est demandée quand un produit passe de la liste de courses au frigo. Le frigo dessiné vient plus tard. |
| 7 | Prix et budget | Trois étages. 1) **Prix moyen par pays, toujours marqué « ≈ »** (statistiques officielles + prix ouverts) ; jamais un prix d'un pays affiché dans un autre, toujours la monnaie du pays. 2) **Les vrais prix de la personne**, appris de ses tickets lus par l'IA. 3) Les prix des enseignes en direct plus tard, avec des partenariats. Ce qui est déjà au frigo n'est pas compté. |
| 8 | Coach IA | 1) **Bilan du lundi gratuit**, calculé sans IA : poids tendance, objectif ajusté, rien ne change sans « Accepter ». 2) **Un seul coach à qui on parle, en Pro, pour le sport ET la nutrition** : il connaît la séance, le frigo, le budget et le profil ; il propose et ne change rien sans « oui ». Aucun conseil médical. Si seule la nutrition est cochée, il ne parle que de nutrition. |
| 9 | Liste de courses | **Par rayon, avec des icônes.** Quantités des recettes additionnées, recette d'origine visible, ce qui est déjà chez soi barré, budget « ≈ ». **Mode magasin** : gros texte, écran allumé, liste partagée avec le foyer, ordre des rayons appris pour chaque magasin. À la fin, tout passe au frigo. Plus tard : l'envoi au drive, avec les légumes à l'unité. |
| 10 | Ordre de construction | 1) Suivi de base (journal, base France + États-Unis, code-barres, profil, bilan du lundi). 2) Recettes (base, mode cuisine, import). 3) Courses + frigo + prix « ≈ ». 4) Diètes. 5) IA en Pro (ticket, photo, carte du restaurant, adaptation, coach). 6) Plus tard : drive, frigo dessiné, mascotte. |

### Réponses aux questions Q44 à Q46 (18/12/2026, après-midi)
| N° | Sujet | Décision |
|---|---|---|
| Q44 | Import de recettes | 3 imports gratuits **par mois**, puis Pro. Les recettes déjà importées restent pour toujours. |
| Q45 | Frigo, glisser à gauche | Frigo personnel. Une recette retire ses produits du frigo, rien n'est compté deux fois au journal. Toucher un produit : « Combien en as-tu pris ? » (Tout · ½ · grammes · Autre…), le reste garde sa date. « ✓ Mangé » et « 🗑 Jeté » (gaspillage, jamais au journal) ; glisser jusqu'au bout = tout mangé. Barre épurée : un titre, puis « Noter au journal » · « Annuler », 5 s. |
| Q46 | Diètes | Environ 40 diètes en 6 familles, de tous les pays, pour sportifs et non-sportifs ; programmes de 7 à 28 jours et diètes sans fin qui changent ; plats repris d'Internet mais textes réécrits, jamais de photos copiées, recettes vérifiées par nous ; **diète personnalisée d'abord, très aboutie** ; beaucoup d'images à nous, légères ; **toute la bibliothèque en Pro**. |
| Q46 bis | Diètes santé | Oui (diabète de type 2, cholestérol, tension, cœliaque, sans lactose, FODMAP, grossesse) : recommandations officielles et source affichée, « à faire avec ton médecin… », jamais de promesse de soigner, relecture par une diététicienne si possible. **Précisé le 24/12** : aucun nom de maladie au lancement, grossesse retirée du lancement (« Sécurité, âge et diètes santé », plus bas). |
| Q46, complément | Sources et pays | Diètes et recettes récupérées partout sur Internet (sites, blogs, réseaux sociaux, vidéos, applis) : plats, ingrédients et quantités gardés, textes réécrits, jamais de photos ni de données d'utilisateurs copiées ; le gros du ramassage par Gemini, vérifié par Claude. Chacun voit d'abord les diètes et recettes de son pays (deviné comme « Pays des aliments », modifiable), avec des ingrédients trouvables dans ses magasins ; les autres cuisines restent accessibles. |
| Q47 | Images des diètes et recettes | Vraies photos réalistes (IA), pas de dessins. Vues **alternées au hasard** (dessus, 3/4, côté) et **décor qui change** (tables, nappes, couverts, assiettes, petits objets derrière), parfois épuré. Jamais de personnes, mains, texte ni logo. Rien dans l'app sans le choix de Vuthy ; poids annoncé. |

Q41 à Q43 (Nutrition) : appliquées le 18/12 selon le conseil, Vuthy n'a rien demandé de changer ; restent « à confirmer » dans `questions-ouvertes.md`.

## Idées des applis d'Asie, huile de cuisson, sons et notifications (18-19/12/2026)

_Choix définitifs de Vuthy (18/12 avec Claude, détails le 19/12 vers 2 h 30 sur maquettes, Q50 à Q63). Ne pas les reposer._

| N° | Sujet | Décision |
|---|---|---|
| 1 | Lisser un écart | Après une journée au-dessus de l'objectif, l'app **propose** (jamais une obligation) de répartir l'écart. **Le lendemain matin**, une seule fois, dès **+300 kcal** ; sur 3 jours (4 si l'écart dépasse 1 000 kcal) ; au plus −300 kcal par jour, jamais sous le plancher ; protéines intactes ; « Arrêter » à tout moment ; le bilan du lundi compare à l'objectif de base. Idée vue dans une appli japonaise. |
| 2 | Huile de cuisson | Sous un aliment **cuit nature**, la ligne « 🫒 Huile » est **déjà remplie avec l'habitude** (retenue par famille d'aliments) : on appuie juste sur « Ajouter ». Départ **Moyen**, « Rien » pour ce qui est cuit à l'eau. Toucher la ligne ouvre un **curseur** : Rien · Un peu (1 c. à café ≈ 40 kcal) · Moyen (1 c. à soupe ≈ 120) · Beaucoup (2 c. à soupe ≈ 240) · Très gras (3+ ≈ 360), **une seule information par cran** à l'écran. Huile / Beurre (≈ 100 kcal la c. à soupe) / Spray (≈ 5-10). « Poêle ▾ » replié cache Friture et Four / air fryer (l'app calcule ce que l'aliment absorbe). « Autre quantité » (− / +, cuillères ou grammes). Après « Rien » 3 fois : « Ne plus proposer » ; la ligne se remet dans Profil nutrition › Cuisson. Dans le journal : **une petite ligne à part sous l'aliment**. Pas de ligne quand le gras est déjà compté (produit scanné, recette, plat préparé, « frites », « poêlé »…) ; nos recettes comptent déjà leur huile. Idée vue dans une appli coréenne, plus l'idée de Vuthy. |
| 3 | Calories cachées (photo IA, Pro) | Après le scan photo ou pour un repas au restaurant, **une seule pastille** « Huile et sauce cachées ? +X kcal », avec « Ajouter » / « Non ». Jamais ajouté en silence. Étape 5 de la nutrition. (Une étude de 2026 montre que les applis photo sous-estiment d'environ un tiers, surtout les graisses.) |
| 4 | Compléments | **Pro seulement, et caché** : rien n'est visible tant que la personne ne l'active pas. En attendant les abonnements, un interrupteur « Pro (essai) » caché dans les Réglages, éteint au départ. Une fois activé : une ligne « 💊 Mes compléments » dans le journal avec **un seul bouton « Tout pris ✓ »**, le détail replié où chaque case reste modifiable ; la whey comptée dans les protéines ; un rappel de créatine dans l'écran de fin de séance (la même case que le journal). Idée vue dans une appli coréenne. |
| 5 | Salles connues dans « Ma salle » | Les salles connues sont déjà remplies : on choisit son enseigne en haut de Profil › Ma salle, le matériel annoncé par le site de l'enseigne se coche, avec « Vérifie dans ta salle » (chaque club varie). **Pour tout le monde, dans tous les pays** (Vuthy : « si c'est possible, même si ça prend du temps, on la met ») : chaque enseigne a un type de salle, et « Salle indépendante / autre » permet de choisir seulement le type. Idée vue dans une appli coréenne. |
| 6 | Voix du coach | **Éteinte au départ**, proposée **une seule fois**, à la fin de la 1re séance : « Tu veux que l'appli te parle pendant le repos ? » (« Oui, essayer » / « Non merci »). La musique n'est **jamais mise en pause** : elle baisse 2 s puis revient. Le son de l'app n'est jamais plus fort que la musique dans les écouteurs. |
| 7 | Sons et vibrations | **Une case à part dans Profil › Réglages, juste sous « Notifications »** (sort de Réglages muscu : change la décision du 10/12). Rangée par catégorie : **Séance** (les 8 réglages du 10/12 ; les bips à 10 s et 5 s deviennent un **décompte 5-4-3-2-1**, un bip par seconde, chiffres en grand, son de fin différent, la voix compte si elle est allumée, éteint au départ ; nouvelle ligne **Voix**) ; **Nutrition et cuisine** (bip du scanner, vibrations à l'ajout et à l'objectif, gestes du frigo : détail à décider plus tard avec Vuthy) ; **Général** (vibration des boutons). Tout en bas, petit et gris : « Couper tous les sons et vibrations ». Dans Réglages muscu : « Sons de la séance › » mène à la partie Séance. À vérifier : vibration en mode silencieux et en Concentration. **Pas codé le 19/12 (Q62), à ne pas oublier.** Planche privée : `.private/propositions/2026-12-18-notifications-sons-ajouts-v2.png`. |
| 8 | Notifications | Les 3 profils (Discret, Normal par défaut, Coach) et « Personnaliser » restent. Tout en bas, petit et gris : « Couper toutes les notifications », avec la confirmation « Tu ne recevras plus rien, même la fin du repos. Couper ? ». Un groupe **« Nutrition et cuisine »** dans Personnaliser : **son contenu se décidera plus tard avec Vuthy, ne pas le coder avant** (pistes : bilan du lundi, repas pas noté, pesée, frigo à finir, compléments). |

## Nouveau frigo, tout est relié, Explorer (Vuthy, 25/12/2026, 2 h 28 à 3 h 30)

_Choix faits sur maquettes, avec Claude. Codés la nuit même sur `claude/frigo-liste`, en ligne le 25/12 (version `1798186823`). Ne pas les reposer._

| N° | Sujet | Décision |
|---|---|---|
| 1 | Écrans du frigo | Les 12 écrans tels quels : liste Frigo / Congélo / Placard, gestes, « Combien ? », ajout par petites icônes, « Tout ranger », frigo vide, congeler, placard en 3 états, restes, « Mon frigo en <mois> » |
| 2 | Ce qui compte le plus | Rester épuré, facile pour tout le monde, ne jamais perdre la personne ; un frigo relié à toute la nutrition et au profil |
| 3 | Deux sortes de dates | « À consommer jusqu'au » (stricte) et « De préférence avant » (souvent bon après) ; l'app choisit, la personne peut changer |
| 4 | Jamais compté deux fois | « Déjà noté depuis le frigo ? » ; ranger ses courses ne les rachète pas |
| 5 | Messages du frigo | Seulement dans l'onglet Frigo. Ailleurs (Journal, Accueil, notification) si la personne le choisit, demandé une fois quand elle s'en sert beaucoup |
| 6 | Première fois | « Activer mon frigo » ou « Plus tard », puis les 3 gestes montrés, une seule fois ; revoir depuis les réglages |
| 7 | Frigo 3D | Gardé, derrière une petite icône ; le frigo dessiné à étagères viendra plus tard |
| 8 | Tout agit sur tout, dans les deux sens | Diète, courses, budget, habitudes, séance, frigo : un changement met le reste à jour, protéines et calories du jour gardées |
| 9 | Budget → diète | Demander moins de dépense remplace des aliments de la semaine, montrés un par un, « Garder » ou « Annuler » |
| 10 | Habitudes → diète | « Créer ma diète » part de ce que la personne mange déjà |
| 11 | Onglets de la Cuisine | **Frigo · Ma semaine · Courses** (remplace les 4 onglets de novembre). Ordre remplacé le 31/12 : **Ma semaine · Frigo · Courses** |
| 12 | Explorer | Tout ce qu'on découvre et choisit (diètes, recettes, programmes, favoris) ; Nutrition › Cuisine = la vie de tous les jours. Une seule fiche recette partout. Version simple pour l'instant |
| 13 | Plus tard | Petite animation d'explication à la 1re ouverture de chaque nouvel onglet ou fonction ; agencement complet d'Explorer refait par Vuthy |

## Sécurité, âge et diètes santé (Vuthy, 24/12/2026)
| Sujet | Décision |
|---|---|
| Âge | 13 ans au moins. Date de naissance à l'inscription, aussi après Apple ou Google. Plus tard : les signaux d'âge gratuits d'Apple et de Google. |
| Accord d'un parent | Sous l'âge légal du pays : 15 ans en France, 14 en Espagne, 16 en Allemagne… (pays inconnu : 16). Façon : un lien par e-mail, puis une confirmation le lendemain, avec « ce n'était pas moi » pour tout effacer (25/12). |
| IA | 18 ans et plus, pour tout. Contrôle sur le serveur, d'après la date de naissance enregistrée là-bas. Raison : le contrat de l'API Gemini. |
| Diètes santé | Noms neutres au lancement : « Index glycémique bas », « Pauvre en sel (type DASH) », « Riche en fibres, peu de graisses saturées ». « Sans gluten », « Sans lactose », « Pauvre en FODMAP » gardent leur nom. Source affichée, « à faire avec ton médecin, cette diète ne remplace pas un traitement », jamais de promesse de soigner. Diètes fixes, jamais adaptées par l'IA à une maladie. Grossesse : plus tard, après relecture par une diététicienne. |
| Dépôt | Public pour l'instant, à revoir avant l'ouverture. Pas de licence ajoutée sans accord. |
| Données personnelles dans le code (Q37) | Choix C : remplacées. Le contexte de l'IA vient du profil de chacun. |

## À trancher avant la sortie App Store
_Ajouté le 17/12/2026 à la demande de Vuthy, d'après une recherche. **Rien n'est encore décidé** : la colonne « Proposé » est à valider point par point. Les règles d'Apple et de la loi sont à revérifier dans les textes officiels au moment de la sortie._

| N° | Sujet | Proposé | Pourquoi | Aujourd'hui |
|---|---|---|---|---|
| S1 | Suppression de compte | Un bouton dans l'app qui efface vraiment le compte et les données | Apple 5.1.1(v) : obligatoire si l'app permet de créer un compte | Bouton prêt sur `claude/securite-suite-3ec291` (24/12), pas publié ; script installé dans Supabase le 25/12, reste l'essai avec un vrai compte (A15) |
| S2 | Accord avant l'IA | Une seule demande à l'inscription, qui dit qu'un service extérieur fait l'analyse, sans le nommer ; la politique de confidentialité le nomme. Refuser laisse l'app utilisable | RGPD art. 9 (données de santé) et Apple 5.1.2(i) | **Choisi par Vuthy le 25/12**, codé, pas publié. Risque accepté : Apple peut demander que le service soit nommé dans la demande |
| S3 | Vocabulaire médical | Aucun mot médical dans l'app, la fiche du magasin et la consigne du coach IA | Risque d'être classé comme dispositif médical ou refusé (Apple 1.4.1) | Diètes : aucun nom de maladie au lancement (décidé le 24/12) ; consigne « aucun conseil médical » dans toutes les demandes à l'IA ; le reste à relire écran par écran |
| S4 | Scanner de codes-barres | Toujours gratuit | Le rendre payant est très mal vécu par les utilisateurs | Gratuit, comme toute l'app |
| S5 | Abonnements | Passer par RevenueCat, s'il y a un jour un abonnement | Évite de coder soi-même les achats et leur vérification | Rien de payant ; le découpage gratuit / payant se décide à la fin (10/12) |
| S6 | Pause de la base Supabase | Une parade : appel automatique régulier, ou offre payante à la sortie | L'offre gratuite met un projet en pause après 7 jours sans activité | La base s'était bien mise en pause ; réveillée le 24/12. Question Q89 |

## Idées abandonnées ou refusées
| Idée | Raison |
|---|---|
| Diète ON/OFF manuelle (FitSelf) | Vuthy n'en veut pas ; remplacée par le type de jour automatique |
| Pollinations sans clé | 1 image / 45 s puis « Free limit reached » |
| Design vert (`sec/design`) | « jaime pas le rendu » ; remplacé par la direction Liftin' |
| Une conversation claude.ai par section coordonnée à la main | trop de copier-coller, compactage fréquent |
| Tâches planifiées par section | bloquées sans accord, jugées « galère » |
| Fil social imposé, j'aime, commentaires, classements (lot 1 Amis) | règle de simplicité ; le social doit être facultatif |
| Roue de réduction, compte à rebours, paywall avant usage, demande de note précoce, « IMC surpoids » | pratiques détestées dans les apps analysées |
| Calories par photo comme méthode principale | sous-estimation ≈ 33 % ; l'IA doit découper en aliments modifiables |
| Calories de la montre ajoutées telles quelles | ≈ 28 % d'erreur ; la dépense vient du poids tendance et des apports |
| Bouton « Recette avec mon frigo » dans Aujourd'hui | doublon (retiré par Nutrition, à confirmer par Vuthy) |
| Photo « Penché vers la poulie » | montrait le mauvais mouvement |
