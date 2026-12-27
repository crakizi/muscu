# Questions tranchées — ne jamais reposer

_Relevé du 24/12/2026 : **278 décisions** de Vuthy. Fichier public : aucune donnée personnelle, aucun nom d'appli concurrente._

**Mode d'emploi**
- Lire le bloc de son domaine, plus « Produit » et « Design », avant de proposer ou de demander quelque chose.
- Une décision par ligne, la plus récente en bas. Le détail est dans `decisions.md`, `journal.md` et les fiches de domaine.
- Vuthy change d'avis : ajouter la nouvelle ligne datée avec « (remplace le choix du …) » et corriger l'ancienne. La plus récente gagne.
- « Refusé : … » = idée écartée, ne pas la reproposer.
- Décidé ne veut pas dire codé : pour savoir ce qui est en ligne, lire `ETAT.md`.

## Produit (24)

- (date inconnue) — Refusé : roue de réduction, compte à rebours, écran de paiement avant d'avoir essayé, demande de note trop tôt, « IMC surpoids »
- 17/11 — L'app marche hors ligne, se synchronise avec Supabase, et la clé IA (Gemini) est saisie par la personne dans l'app
- 22/11 — Une app de nutrition pour sportifs et une muscu détaillée, reliées, aussi soignées l'une que l'autre ; tout-en-un mais léger
- 22/11 — Règle n°1 : la simplicité (« pas mille boutons, mille trucs à lire »)
- 22/11 — Règle n°2 : s'inspirer des meilleures applis « en y ajoutant notre touche »
- 27/11 — Refaire l'app en vraie app mobile avec Expo, iPhone d'abord, avec toutes les fonctions et les mêmes données Supabase
- 27/11 — Ne rien supprimer de l'ancien code tant que la nouvelle app mobile ne fait pas tout
- 27/11 — App Store plus tard ; en attendant, tests avec Expo Go, le simulateur et une installation par Xcode (compte Apple gratuit)
- 05/12 — « Mon app sert à : Nutrition · Les deux · Muscu » se règle dans le Profil et ne change que l'Accueil ; par défaut « Les deux »
- 06/12 — L'app web et l'app iPhone gardent chacune leur séance (« finalement change pas, c'est bien comme ça ») — **remplacé le 17/12** (ligne plus bas)
- 09/12 — Les notifications de Nutrition et d'Amis seront ajoutées aux mêmes réglages quand ces parties seront faites
- 10/12 — Tout est gratuit pour l'instant ; ce qui sera payant se décide ensemble à la toute fin, avant l'App Store (remplace la règle du 22/11)
- 12/12 — L'app doit rester légère : pas de vidéo ni de grosse image générée, et le poids de chaque visuel est annoncé avant de l'ajouter
- 02/12 — Le questionnaire du début vient avant la création du compte
- 04/12 — L'app est pour tout le monde, personnalisée pour chacun ; Vuthy est le premier testeur (remplace « d'abord pour Vuthy seul » du 21/11)
- 17/12 — L'app existe dans plusieurs langues (« je veux vraiment que ça soit disponible pour tous ») : français et anglais d'abord, puis espagnol, allemand, néerlandais, portugais, italien ; les mots de la salle de chaque pays, pas du mot à mot
- 17/12 — Choix de la langue : celle du téléphone par défaut, mais on peut en choisir une autre dès le premier lancement (la langue du téléphone y est marquée « Détectée »), puis la changer dans le Profil, avec les unités (exemples de Vuthy : apprendre une langue, expatrié, téléphone acheté dans un autre pays)
- 17/12 — L'onglet Séance du web est pareil que celui de l'app iPhone (« je préfère que tout soit pareil », pour suivre l'avancement sur le web) ; ce que le web avait en plus est rangé, à revoir avec V167 à V174 (remplace le choix du 06/12 ; `muscu.md` § 33)
- 24/12 — Âge minimum : 13 ans, les plus jeunes sont refusés ; **date de naissance demandée à l'inscription**, aussi après une connexion Apple ou Google (une case « j'ai 18 ans » ne suffit pas)
- 24/12 — Accord d'un parent en dessous de l'âge légal du pays (15 ans en France, 14 en Espagne, 16 en Allemagne…)
- 25/12 — Accord d'un parent (ferme Q87) : **un lien par e-mail, puis une confirmation le lendemain** ; « ce n'était pas moi » annule et efface le compte. Ni pièce d'identité, ni carte bancaire
- 24/12 — Toute l'IA est réservée aux 18 ans et plus (photo du repas, coach, plans, photos de plats) : cachée pour un mineur, et contrôlée **sur le serveur**
- 24/12 — Le coach et toute demande à l'IA se servent du profil de chaque personne, jamais d'un profil écrit dans le code ; champs facultatifs « depuis quand », « organisation des séances », « autres sports », à montrer en maquette avant de coder
- 25/12 — Analyse des photos et des repas (ferme Q85) : **une seule demande, à l'inscription**, sans nommer le service ; son nom est dans la politique de confidentialité. Jamais de question au moment de la photo
- 25/12 — Ce que le coach sait du sport de chacun (ferme Q92) : **ne demander que ce qui manque**. Le niveau au questionnaire du début (10/12), une seule question du coach sur les autres sports, les séances d'après le programme choisi, tout modifiable dans Profil › Mon entraînement
- 25/12 — **Compte obligatoire** pour utiliser l'app (ferme Q1) : pas de « Plus tard ». Le questionnaire du début reste avant la création du compte (02/12)

## Organisation (17)

- (date inconnue) — Refusé : une conversation par section coordonnée à la main (trop de copier-coller)
- (date inconnue) — Refusé : des tâches planifiées par section (bloquées sans accord, « galère »)
- 22/11 — Économiser les tokens
- 26/11 — Tout le développement se fait dans Claude Code, un spécialiste par domaine et une coordination centrale
- 27/11 — Ordre de la migration vers l'app iPhone validé
- 09/12 — Avant chaque conseil, montrer ce que font les autres applis et ce que disent les avis
- 11/12 — Quand on analyse une appli, la parcourir en entier et tout relever, pas seulement le sujet du moment
- 12/12 — Gemini aide pour 3 choses : gros résumés, deuxième avis de relecture, travail répétitif à format fixe
- 12/12 — Refusé : confier à Gemini la recherche sur le web et l'écriture de code
- 12/12 — Gemini sert aussi à chercher des pistes en image
- 18/12 — Exception à la règle du 12/12 : le **ramassage de diètes et de recettes sur Internet** (sites, blogs, réseaux sociaux, vidéos, applis) peut être confié à Gemini (gros du travail), Claude vérifie ; la recherche sur le web reste sinon faite par Claude
- 17/12 — Un agent « memoire » et une revue chaque dimanche, programmée, et après chaque « publie » (exception au refus des tâches planifiées par section)
- 20/12 — Verrou sur `main` : « bah j'ai pas besoin du verrou » ; il reste installé tel quel (en mode automatique il ne lui demande rien), pas de réparation ; seul le « publie » de Vuthy autorise une publication (remplace la décision du 17/12)
- 17/12 — Verrou sur `main` : Vuthy clique « Autoriser » avant chaque envoi (« Oui, installe », ancienne Q38) ; refusé : tout bloquer, ou pas de verrou
- 24/12 — Données personnelles dans le code (ferme Q37, choix C ; remplace « pas grave pour l'instant » du 01/12) : remplacées maintenant ; tests et exemples avec un profil inventé
- 24/12 — Le dépôt GitHub reste public pour l'instant, la version web reste sur GitHub Pages ; on en reparle avant l'ouverture au public
- 24/12 — Pas de fichier de licence sans l'accord de Vuthy ; ne pas supprimer `mobile/LICENSE`

## Design (19)

- (date inconnue) — Refusé : le design vert (« jaime pas le rendu »)
- (date inconnue) — Refusé : l'orange comme couleur d'accent
- 26/11 — Design inspiré d'une appli de muscu de référence, qu'il aime beaucoup
- 26/11 — Une palette par univers : Nutrition Deep Ocean, Cuisine Warm Earth, Progrès Slate Blue (remplace l'accent bleu unique)
- 26/11 — Palette de la musculation : Black Cherry
- 26/11 — Couleurs affirmées : fonds teintés, grande carte foncée par univers, boutons pastel
- 26/11 — Écrans communs neutres, avec la couleur de chaque univers en accent
- 26/11 — App premium, ni toute blanche ni toute noire, pour hommes et femmes, avec des contrastes lisibles
- 27/11 — Sur grand écran, l'app s'affiche dans un téléphone simulé, avec « Ouvrir en grand »
- 30/11 — Barre du bas : Accueil, Nutrition, Séance, Progrès, Explorer (remplace celle du 27/11 avec Cuisine et Scanner)
- 04/12 — Les couleurs de thème ne disparaissent jamais d'un écran, même si la maquette était grise
- 04/12 — Progrès : carte foncée sur « Records récents », et sur la 1re carte de « Cette semaine » et de « Records »
- 05/12 — Moins de texte gris visible : les explications vont derrière un petit ⓘ
- 05/12 — Le ⓘ ouvre une petite bulle flottante juste au-dessus de lui (remplace le texte dans la carte et la case encadrée)
- 12/12 — Visuels : pistes en image par Gemini, Vuthy choisit, redessin en vectoriel, puis animation Rive ou Lottie
- 12/12 — Pour la mascotte Kettle, Vuthy préfère les images de Gemini au dessin vectoriel de Claude
- 05/12 — La mascotte est Kettle, avec sa pousse verte pour la nutrition
- 05/12 — La mascotte apparaît aux moments clés, pas partout ; pas de série de jours ni de points imposés
- 05/12 — Une appli normale, à onglets, avec un style qui se démarque

## Accueil (11)

- 26/11 — L'Accueil est le premier onglet
- 27/11 — Coach et Profil sont des icônes en haut de l'Accueil
- 30/11 — Les calories en grand sur l'Accueil, avec le bouton scanner dans leur carte (remplace les 4 tuiles du 26/11)
- 30/11 — « Aliments à finir vite » s'affiche seulement s'il y en a ; reconfirmé le 04/12 (« Je la garde »)
- 04/12 — Accueil « C revue » validé : semaine, calories, séance du jour, Ta semaine, records, Communauté, Explorer l'app
- 04/12 — Séance ratée : une simple ligne « pas faite » avec « La faire maintenant » ou « Passer »
- 04/12 — Une séance faite un autre jour de la semaine rattrape un jour prévu
- 05/12 — Records de la semaine : la photo de l'exercice avec une petite médaille (remplace le trophée seul)
- 05/12 — « Stats du jour » garde ses 3 cases même quand aucun pas n'est noté
- 05/12 — En mode Muscu, l'Accueil reste sans carte foncée (exception voulue)
- 04/12 — Stats du jour sous la carte des calories : pas, calories brûlées, séance (ferme V9)

## Nutrition (25)

- 19/12 — Lisser un écart : proposé le lendemain matin, une seule fois, dès +300 kcal, sur 3 jours (4 au-delà de 1 000 kcal), au plus −300 kcal par jour, protéines intactes, jamais obligé (Q53 B, Q54, Q55 B)
- 19/12 — Huile de cuisson : ligne déjà remplie sous un aliment cuit nature, départ Moyen et « Rien » pour le cuit à l'eau (Q50 C), habitude retenue par famille d'aliments (Q51 B), ligne à part dans le journal (Q52 A), une seule information par cran du curseur ; pas de ligne quand le gras est déjà compté
- 19/12 — Calories cachées après la photo IA (Pro) : une seule pastille « Huile et sauce cachées ? », jamais en silence ; avec l'étape 5 (Q63 A)
- 19/12 — Compléments : Pro et caché jusqu'à l'activation, interrupteur « Pro (essai) » en attendant les abonnements (Q56 A) ; journal : un bouton « Tout pris ✓ » et le détail replié aux cases modifiables (Q57) ; whey comptée dans les protéines ; rappel de créatine en fin de séance, même case que le journal
- 19/12 — Notifications « Nutrition et cuisine » : un groupe dans Personnaliser, contenu à décider plus tard avec Vuthy, rien de codé avant
- (date inconnue) — Refusé : choisir à la main une diète « jour ON / jour OFF » ; le type de jour est automatique
- (date inconnue) — Refusé : les calories par photo comme méthode principale ; l'IA découpe le plat en aliments modifiables
- (date inconnue) — Refusé : ajouter telles quelles les calories de la montre au budget du jour
- 17/11 — L'objectif de calories s'ajuste chaque semaine selon le poids réel
- 22/11 — La pastille du poids montre seulement la tendance
- 22/11 — Une séance commencée suffit pour que le jour compte comme jour muscu
- 22/11 — « Mes besoins » est dans Nutrition, pas dans Cuisine ; 25/12 : **dans le Journal** (ferme Q5) ; placé dans la carte principale, replié
- 27/11 — Refusé : un écran Nutrition à part sur iPhone ; il s'affiche dans l'app, avec la barre d'onglets toujours visible
- 04/12 — Séance prévue mais ratée : ce jour passe en repos et ses calories ne sont pas redonnées aux autres jours (règle C)
- 05/12 — La cible garde le niveau d'activité du Profil ; les pas proposent un autre niveau, jamais appliqué tout seul
- 05/12 — La proposition de niveau d'après les pas s'affiche dans le « Bilan de la semaine », pas dans le Journal
- 05/12 — Le niveau proposé vient des pas seuls : les séances de muscu ne comptent pas en plus
- 05/12 — Refusé : prendre la dépense mesurée par l'Accueil comme calories de départ
- 05/12 — La digestion est comprise dans « Ton corps au repos » (10 % de ce qu'on doit manger), écrite en petit dessous
- 18/12 — Base d'aliments : France + États-Unis (bases publiques des deux pays) ; une seule fiche par aliment, « cru » ou « cuit » écrit, source visible, hors ligne ; produits emballés de tous les pays par le scanner (base ouverte des produits) ; pays des aliments selon le pays, réglable dans le Profil ; Espagne : aliments de base traduits en attendant, et demande d'autorisation à la base espagnole
- 18/12 — Profil nutrition complet (sexe, « je ne mange pas », allergies, régime, budget, magasins, matériel de cuisine), qui sert partout ; ce qu'on demande au début sera décidé avec le questionnaire du début, à la fin
- 18/12 — Idées gardées : photo de la carte du restaurant (IA) ; saisie par photo, description, voix, code-barres et étiquette ; « 30 plantes par semaine » = un défi ; calories programmées = une option ; plancher de sécurité = un avertissement, jamais un blocage
- 18/12 — Payant : toute l'IA ; ticket de caisse : quelques scans gratuits, puis payant par mois
- 18/12 — Coach : un bilan du lundi gratuit, calculé sans IA (poids tendance, objectif ajusté, rien ne change sans « Accepter ») ; un seul coach à qui on parle, en Pro, pour le sport et la nutrition (connaît séance, frigo, budget, profil ; propose, ne change rien sans « oui » ; aucun conseil médical ; si seule la nutrition est cochée, il ne parle que de nutrition)
- 18/12 — Ordre de construction : 1) suivi de base (journal, base France + États-Unis, code-barres, profil, bilan du lundi) ; 2) recettes ; 3) courses + frigo + prix « ≈ » ; 4) diètes ; 5) IA en Pro (ticket, photo, carte du restaurant, adaptation, coach) ; 6) plus tard : drive, frigo dessiné, mascotte

## Cuisine (22)

- 21/11 — Photos des plats créées avec Pollinations ; la clé se saisit dans le Profil
- 22/11 — « Copier hier » retire aussi les aliments du frigo
- 22/11 — Préparer un batch retire ses ingrédients du frigo ; « Mangé » ne retire ensuite plus rien et se note au jour affiché
- 22/11 — La fiche de conception Nutrition + Cuisine est validée (« oui c'est bien »)
- 22/11 — L'ancien écran Cuisine (`viewKitchen`) peut être supprimé
- 30/11 — La Cuisine est dans l'onglet Nutrition, avec le choix « Journal / Cuisine » en haut (remplace l'onglet Cuisine du 27/11)
- 18/12 — Diètes, deux portes : des diètes toutes faites de toutes les cuisines (peut-être payantes) et une diète personnalisée avec un petit questionnaire ; les deux donnent la semaine et la liste de courses ; la personnalisée suit l'entraînement (plus de glucides les jours d'entraînement) seulement si la partie sport est cochée ; grande variété, pas de répétition, pas d'erreurs
- 18/12 — Recettes, trois sources avec une étiquette visible : « testée » (base de confiance réécrite à notre façon, étapes une par une, temps, repères visuels, ingrédients dans l'ordre d'utilisation, sources), « importée » (vidéos des réseaux, gardée dans les données de la personne, ne disparaît jamais toute seule ; si elle est incomplète, l'IA propose d'ajouter ce qui manque), « adaptée IA » (Pro) ; calories et macros toujours recalculées par notre base ; mode cuisine : une étape à la fois, minuteur, écran allumé
- 18/12 — Frigo : toujours gratuit (frigo, ajout à la main, code-barres, rappels) ; 3 tickets de caisse gratuits par mois (peut-être 2 plus tard) ; Pro : tickets illimités et photo du frigo ; après un scan, une liste à vérifier, une ligne douteuse est signalée, jamais ajoutée en silence
- 18/12 — Affichage du frigo : une liste avec des gestes (onglets Frigo / Congélo / Placard ; à finir vite en haut, couleurs selon l'urgence ; glisser à droite = congeler, date recalculée et rappel de décongélation ; glisser à gauche = mangé ; bouton « jeté » qui compte le gaspillage ; stats de l'argent sauvé ; petite animation à chaque geste) ; date limite demandée quand un produit passe des courses au frigo ; frigo dessiné plus tard (ferme Q7)
- 18/12 — Prix et budget, trois étages : prix moyen par pays toujours marqué « ≈ », jamais le prix d'un pays dans un autre, toujours sa monnaie ; puis les vrais prix de la personne appris de ses tickets ; plus tard, les prix des enseignes en direct ; ce qui est déjà au frigo n'est pas compté
- 18/12 — Liste de courses par rayon avec des icônes ; quantités des recettes additionnées, recette d'origine visible, ce qui est déjà chez soi barré, budget « ≈ » ; mode magasin (gros texte, écran allumé, liste partagée avec le foyer, ordre des rayons appris par magasin) ; à la fin tout passe au frigo ; plus tard, envoi au drive
- 18/12 — Import de recettes des réseaux : **3 imports gratuits par mois** (comme les tickets de caisse), puis Pro ; les recettes déjà importées restent gardées pour toujours, même après la limite (ferme Q44 ; remplace « gratuit pour le texte, Pro pour la vidéo »)
- 18/12 — Frigo, glisser à gauche (ferme Q45) : frigo **personnel** (pas de frigo partagé pour l'instant) ; un produit utilisé dans une recette sort du frigo tout seul et n'est **jamais compté deux fois** au journal ; toucher un produit ouvre « Combien en as-tu pris ? » (Tout · ½ · grammes · Autre…), le reste reste au frigo avec sa date ; « 🗑 Jeté » à côté de « ✓ Mangé » (gaspillage, jamais au journal) ; glisser jusqu'au bout = tout mangé ; barre épurée : un titre puis deux boutons « Noter au journal » · « Annuler », 5 s
- 18/12 — Diètes, beaucoup plus large (ferme Q46, remplace « seulement nos recettes testées, ~150 recettes ») : environ 40 diètes en 6 familles (Sport · Poids et équilibre · Cuisines du monde, dont française, italienne, marocaine, portugaise, méditerranéenne… · Façons de manger · Choix et croyances · Santé), pour sportifs et non-sportifs ; programmes de 7, 14, 21 ou 28 jours et diètes sans fin dont les repas changent ; on peut reprendre plats, ingrédients et quantités trouvés sur Internet en réécrivant les textes, jamais de photos copiées ; recettes vérifiées par nous (« testée », calories recalculées) ; **la diète personnalisée d'abord et très aboutie** (sportif ou non, objectif, goûts, allergies, régime, budget, temps, matériel, liée à l'entraînement si le sport est coché) ; beaucoup d'images à nous, chargées à la demande ; **toute la bibliothèque de diètes en Pro** (ce qui reste gratuit : à proposer)
- 18/12 (**noms et grossesse précisés le 24/12, plus bas**) — Diètes « santé » (diabète de type 2, cholestérol, tension, cœliaque, sans lactose, pauvre en FODMAP, grossesse) : **oui**, d'après les recommandations officielles avec la source affichée, phrase en tête « à faire avec ton médecin, cette diète ne remplace pas un traitement », jamais de promesse de soigner, relecture par une diététicienne avant la sortie si possible
- 18/12 — Diètes et recettes : récupérées partout sur Internet (sites, blogs, réseaux sociaux, vidéos, applis) en gardant plats, ingrédients et quantités, textes réécrits, jamais de photos ni de données d'utilisateurs copiées ; **chacun voit d'abord celles de son pays** (deviné comme « Pays des aliments », modifiable), avec des ingrédients trouvables dans ses magasins ; les cuisines des autres pays restent accessibles
- 18/12 — Images des diètes et recettes (ferme Q47) : **vraies photos réalistes** faites par IA, jamais de dessins ; on **alterne au hasard** les vues (de dessus, de 3/4, de côté) et on **change le décor** (tables, nappes, planches, couverts, assiettes, petits objets ou ingrédients derrière), parfois très épuré ; jamais de personnes, de mains, de texte ni de logo ; aucune image n'entre dans l'app sans le choix de Vuthy, poids annoncé (≈ 45 à 65 Ko par photo sur iPhone)
- 24/12 — Diètes santé (précise le 18/12) : au lancement, **aucun nom de maladie** : « Index glycémique bas », « Pauvre en sel (type DASH) », « Riche en fibres, peu de graisses saturées » ; « Sans gluten », « Sans lactose » et « Pauvre en FODMAP » gardent leur nom ; source affichée et phrase « à faire avec ton médecin… » gardées ; diètes **fixes**, l'IA ne les adapte jamais à une maladie ; **grossesse retirée du lancement** ; noms de maladies seulement plus tard, après relecture par une diététicienne
- 25/12 — Nouveau frigo : les 12 écrans choisis tels quels ; deux sortes de dates ; messages seulement dans l'onglet Frigo sauf choix de la personne ; « Activer / Plus tard » ; gestes montrés une fois ; frigo 3D derrière une icône (détail : `decisions.md`, 25/12)
- 25/12 — Onglets de la Cuisine : Frigo · Ma semaine · Courses ; les recettes vont dans Explorer, avec une seule fiche recette partout (remplace « Frigo · Recettes · Plan · Courses »)
- 25/12 — Tout agit sur tout dans les deux sens (diète, courses, budget, habitudes, séance, frigo), budget → diète et habitudes → diète compris

## Muscu (147)

- 19/12 — Salles connues dans Ma salle : choix de l'enseigne en haut de Profil › Ma salle (Q59 A), matériel annoncé par le site coché avec « Vérifie dans ta salle » (Q60 A), pour tous les pays grâce au type de salle (remplace Q61)
- 19/12 — Voix du coach : éteinte au départ, proposée une fois à la fin de la 1re séance ; musique jamais en pause, baissée 2 s ; jamais plus forte que la musique
- 19/12 — « Sons et vibrations » devient une case à part dans Profil › Réglages, sous Notifications, rangée par catégorie (Séance, Nutrition et cuisine, Général) avec « Couper tous les sons et vibrations » en bas ; décompte 5-4-3-2-1 au lieu des bips à 10 s et 5 s ; « Sons de la séance › » dans Réglages muscu (remplace la décision du 10/12) ; pas codé le 19/12, à ne pas oublier (Q62) — **codé et en ligne le 20/12** (version `1797728865`, `domaines/muscu.md` § 36 ; partie « Nutrition et cuisine » : titre seul, Q64)
- 19/12 — Notifications : « Couper toutes les notifications » en bas, petit et gris, avec confirmation ; profils inchangés (codé et en ligne le 20/12)
- 22/11 — La fiche exercice allégée et la série notée en 1 tap sont validées
- 28/11 — Fiche exercice : un mannequin animé dont les muscles qui travaillent clignotent
- 28/11 — Les photos début / fin du mouvement vont avec les consignes, pas en haut de la fiche
- 28/11 — Changer de variante après des séries : elles restent sur l'ancien exercice, la variante s'ajoute dessous
- 28/11 — Chaque variante a son propre historique et ses propres charges
- 29/11 — Remplacer un exercice suit la même règle que les variantes : les séries déjà faites restent sur l'ancien (web et iPhone)
- 29/11 — Une liste dans le Profil montre les exercices que la personne ne veut plus, avec « Remettre »
- 29/11 — Disques : la charge notée compte le poids de la barre, et l'écran montre une barre dessinée
- 29/11 — Calories de la séance : le total seulement, pas de calories par série
- 29/11 — Minuteur : −15 s / +15 s changent ce repos seulement ; la durée de base se règle dans la fiche de l'exercice
- 29/11 — Les anciennes durées de repos sont mises de côté : on repart des nouvelles durées de base
- 29/11 — Chrono de repos : la même pastille sur tous les onglets
- 29/11 — Fin du repos : son de l'app et notification (heure de fin, puis fin), avec une cloche dans la pastille pour couper
- 29/11 — Charge conseillée : une pastille courte « ▲ Objectif 12,5 kg × 6+ », la raison derrière un « ? »
- 29/11 — La charge conseillée suit les « Reps visées » de chaque exercice, jamais 6-8 pour tous
- 29/11 — Avant de commencer, « voir les exercices » ouvre l'aperçu de la séance
- 29/11 — Refusé : une liste séparée « Mes exercices » pour ouvrir les fiches hors séance (l'aperçu de la séance suffit)
- 29/11 — Hors séance, les variantes sont seulement affichées : on en change pendant la séance
- 29/11 — Progrès a 3 onglets : Corps, Exercices, Séances (avec calendrier et toutes les séances)
- 29/11 — Sur iPhone, Progrès reste la page web de l'app
- 29/11 — La liste « Historique » de l'onglet Séance est retirée : tout est dans Progrès › Séances
- 29/11 — Une séance oubliée se ferme toute seule après 5 h, avec « Annuler »
- 29/11 — « Modifier » à côté du titre de la séance : déplacer, retirer (toujours confirmé), ajouter ; aucun bouton de plus sur les cartes
- 30/11 — Chaque exercice du catalogue a ses consignes en français
- 30/11 — Petites photos d'exercices dans l'app ; les grandes sont gardées sur l'appareil une fois vues
- 30/11 — Pas de mouvement deviné : sans vraie animation, le mannequin reste immobile et ses muscles clignotent
- 30/11 — Exercice perso : l'app propose le muscle principal d'après le nom
- 30/11 — Exercice perso : « Créer + » en haut, « Plus d'options » replié, photo sur l'appareil, Modifier / Supprimer dans la fiche
- 30/11 — En séance, les champs changent selon l'exercice (reps seules, lesté, aide, durée, distance), avec un chrono pour la durée
- 30/11 — Refusé : deux questions à la suite en fin de séance, ou la question sur un écran de fin
- 01/12 — Pause de séance : l'app la propose après 15 min sans série, jamais toute seule
- 01/12 — Séries pas cochées à la fin : les marquer faites, les retirer ou les garder pour la prochaine fois
- 01/12 — On peut lier deux exercices de la séance en superset
- 01/12 — Onglet Nutrition dans Progrès : oui, à concevoir plus tard
- 03/12 — Progrès › Exercices n'a que 3 cartes (Records récents, Cette semaine, Mes exercices) ; le reste est derrière les liens
- 03/12 — « Cette semaine » va du lundi à aujourd'hui, comparée aux mêmes jours de la semaine d'avant
- 03/12 — Couleur du corps par muscle : beaucoup = 10 séries ou plus, un peu = 1 à 9, rien = 0
- 03/12 — Écran Records : une ligne par record ; une même série qui bat plusieurs records = une seule ligne
- 03/12 — « Ma meilleure série par exercice » est repliée en bas de l'écran Records
- 03/12 — Un record montre une vraie série (« 120 kg × 6 ») avec son type écrit en clair (remplace les pastilles 1RM / CHARGE / REPS)
- 03/12 — Record « reps max » = le plus de reps en une série, toutes charges confondues
- 03/12 — Le message de record en séance suit les mêmes règles que l'écran Records (web et iPhone)
- 03/12 — Fiche › Historique : « Records personnels » remplace l'ancienne carte « Record »
- 03/12 — Meilleure charge pour « 6 reps » = la charge la plus lourde faite pour 6 reps ou plus
- 03/12 — Écran « Cette semaine » : grands groupes travaillés, du plus au moins travaillé ; les muscles à 0 sur une seule ligne grise
- 05/12 — La carte « Récupération des muscles » (corps 3D) est retirée de Séance pour l'instant ; son code est gardé
- 05/12 — Choix de « Passer » et de « Noter une séance passée » validés
- 06/12 — Fin de séance : une seule fenêtre, une case par changement, toutes cochées au départ : garder ou juste pour aujourd'hui (précise le choix du 30/11)
- 06/12 — Réduire la séance laisse où on était, avec une pastille « séance en cours » sur tous les onglets ; on peut naviguer librement
- 06/12 — La séance se réduit aussi en la glissant vers le bas
- 06/12 — Séance iPhone en tableau : Série, Précédent, Kg, Reps, ✓, avec la valeur proposée en gris (remplace la grande carte − / +)
- 06/12 — Jamais de rouge quand on fait moins bien que la dernière fois (remplace le ▼ rouge du 29/11)
- 06/12 — Record en séance : bandeau de 3 s et bulle sous la série ; plein écran seulement pour les très gros ; records du jour en fin de séance ; deux réglages, son et vibration
- 06/12 — Fiche exercice iPhone à 4 onglets : Résumé, Historique, Instructions, Classement (remplace les 2 onglets du 29/11)
- 06/12 — Séries prévues = celles du programme, sinon celles de la dernière fois, sinon 3
- 06/12 — Écran de séance = liste de tous les exercices ; « un exercice à la fois » est gardé en idée
- 06/12 — Pavé de chiffres maison, avec −2,5 / +2,5
- 06/12 — Colonne « Précédent » toujours affichée, comparée par type de série (échauffement avec échauffement, travail avec travail)
- 06/12 — Retirer une série : la glisser vers la gauche
- 06/12 — Type de série : une rangée Normale / W / D / F sur le pavé, Normale au départ
- 06/12 — Le menu ⋯ d'un exercice est un petit menu juste à côté
- 06/12 — Carte d'exercice épurée, avec la note épinglée
- 06/12 — Deux exercices en superset sont reliés par un trait
- 09/12 — Le catalogue couvre le sport en général (muscu d'abord), avec les exercices courants et toutes leurs variantes
- 09/12 — Les nouvelles fiches du catalogue sont sans image pour l'instant ; l'image viendra plus tard
- 09/12 — Pour compléter le catalogue, comparer à toutes les applis, pas à 3 seulement
- 09/12 — 7 catégories : Musculation, Haltérophilie, Calisthénie, Cardio, HIIT, Mobilité, Sports ; « À la maison » reste un filtre
- 09/12 — Contenu des fiches validé sur 20 exemples (description, astuces, erreurs, variantes, alternatives)
- 09/12 — Une famille « Postures de yoga » ; le guerrier est séparé en I et II
- 09/12 — « Ajouter un exercice » : recherche large, 2 petits boutons « Tous les muscles » et « Filtres » (remplace les pastilles du 29/11)
- 09/12 — « Ajouter un exercice » a 3 onglets au maximum ; le tri A → Z est dans un menu et garde l'étoile « populaire »
- 09/12 — Remplacer : un seul bouton dans le menu ⋯, une fenêtre avec la recherche en haut (remplace « Pas envie »)
- 09/12 — Refusé : l'option « Pour de bon » dans Remplacer
- 09/12 — « Voir la fiche » est retiré du menu ⋯
- 09/12 — « Conseillé » suit cet ordre : sécurité, muscles, salle, déjà fait, niveau, popularité, choix ; la raison est affichée
- 09/12 — Douleurs : demandées au début, puis réglables dans Profil › Mes douleurs (sans section « Guéries »)
- 09/12 — « J'ai mal à… » se trouve dans la fenêtre Remplacer, et un exercice à risque porte une ligne ⚠ dans la séance
- 09/12 — L'app redemande régulièrement si la douleur va mieux
- 09/12 — Les articulations sollicitées sont écrites dans la fiche de l'exercice
- 09/12 — Séance réduite en pastille (iPhone) : les 8 choix validés
- 09/12 — Carte « Pas de série depuis… », pause et fermeture automatique à 5 h gardées
- 09/12 — Écran verrouillé : −/+ changent les reps ; toucher les kilos pour changer la charge ; après ✓ on revient aux reps
- 09/12 — Écran verrouillé : pendant le repos, une barre qui se vide et la série ou l'exercice suivant
- 09/12 — Île dynamique fermée : un anneau qui se vide et le chrono, rien d'autre
- 09/12 — Notifications : 3 profils (Discret, Normal, Coach) et « Personnaliser » avec une longue liste
- 09/12 — Notifications : la relance après 1 semaine sans séance est dans Normal ; records et bilans sont dans Coach
- 09/12 — Rappel de séance : les jours et l'heure se choisissent jour par jour
- 10/12 — Le tirage vertical charge « presque rien » l'épaule (niveau 1)
- 10/12 — Douleur moyenne à l'épaule : le développé couché prise neutre aux haltères reste proposé, avec ⚠
- 10/12 — Le niveau de la personne est demandé au questionnaire du début et modifiable dans le Profil
- 10/12 — Poids de départ seulement pour le même mouvement avec un autre matériel, écrit « environ » ; machine et poulie −20 %
- 10/12 — Le poids de départ est pré-rempli et modifiable (« Oui, pré-remplir »), textes « Départ : environ … » validés
- 10/12 — Mêmes règles de poids de départ pour une variante jamais faite déjà présente dans la séance
- 10/12 — La fenêtre Remplacer s'ouvre en grand sur iPhone (« Oui, en grand »)
- 10/12 — Le lien « Voir sa fiche » reste dans le cadre ⚠ de la fiche, hors séance
- 10/12 — Remplacer montre les exercices de sa salle ; « Tout afficher » ajoute les autres dessous (option B)
- 10/12 — Un écran « À quoi servent les notifications ? » avant la question du téléphone
- 10/12 — ~~Les sons sont hors des Notifications : Profil › Réglages muscu › « Sons et vibrations »~~ (remplacé le 19/12 : case à part dans Profil › Réglages) (choix du son, volume, bips, son et vibration au ✓)
- 10/12 — RIR caché au départ, clavier compris ; il se rallume dans les réglages experts du programme
- 10/12 — Page « Conseil de charge » : 2 interrupteurs allumés au départ, le reste dans « Avancé » replié
- 10/12 — Pendant la séance, la charge proposée suit la série du jour (on peut le couper)
- 10/12 — Conseil de charge : une règle générale pour tous, et plus tard une règle propre à certains programmes
- 10/12 — Charge trop lourde : on baisse seulement si aucune série n'atteint le bas de la fourchette, d'environ 2 % par rep manquante, 10 % au plus
- 10/12 — Reprise après une pause : même charge avant 2 semaines, puis −10 %, −20 % (après 1 mois), −30 % (après 3 mois)
- 10/12 — 3 séances sans progrès : l'app propose, elle ne baisse jamais toute seule
- 10/12 — « D'abord les reps, puis la charge » : « Gros paliers seulement » au départ, ou « Toujours »
- 11/12 — « Ma salle » : on coche le type de matériel et chaque machine ; tout est coché de base (remplace la pause du 22/11)
- 11/12 — « Ma salle » : question du lieu puis liste du matériel au questionnaire du début, modifiables dans le Profil
- 11/12 — « Ma salle » : une seule page à 3 onglets (Matériel, Machines, Cardio) avec un seul bouton
- 11/12 — « Ma salle » : chaque ligne = image de l'objet, nom, coche ronde ; les images viennent de nos modèles 3D
- 11/12 — « Ma salle » : un lieu habituel, et un autre lieu possible pour une seule séance
- 11/12 — Refusé : un bouton « Pas dans ma salle » ; un seul bouton retire un exercice, « Ne plus me le proposer »
- 11/12 — Dans Remplacer, la ligne « Pas cette machine ici ? Décocher » corrige la liste du matériel
- 11/12 — Un exercice déjà fait dans un lieu y compte comme faisable
- 11/12 — On peut ajouter son propre matériel : l'app propose d'abord les objets qu'elle connaît, sinon on crée le sien
- 11/12 — Le haut de Profil › Ma salle tient sur une ligne, sans carte foncée
- 11/12 — « Chercher › » remplacé par « Ajouter › »
- 12/12 — Ajouter un objet connu dans un lieu ne retire pas ses exercices des autres lieux tant qu'on n'a pas touché sa case
- 12/12 — Images des exercices : nos vidéos 3D maison
- 05/12 — Bilan de la semaine : « Dernier bilan : il y a … » reste dans la bulle ⓘ (ferme V58)
- 06/12 — Séance iPhone : les séries pas faites sont demandées en passant à l'exercice suivant ou en terminant (ferme V63)
- 17/12 — « La séance de l'app iPhone au niveau du web » : tout porter, dans cet ordre : chrono, échauffement en une case, date et séance passée, autres types de mesure, générateur et Ma salle, fin de séance par cases, le reste ; musique, salle 3D, corps 3D et écran verrouillé plus tard (ancienne Q15)
- 17/12 — Séance iPhone : remettre le chrono des exercices en durée (ancienne Q31 : oui)
- 17/12 — Séance iPhone : un seul chrono, dans la barre du bas. Le chrono d'une série en durée prend la place du repos (jamais les deux) ; « Fini » note la série et la barre passe au repos (choix B, « B, un seul en bas » ; remplace la bande sous l'exercice de la nuit du 17/12)
- 17/12 — Onglet Séance de l'iPhone, avant de commencer : « Changer de séance » en vraie ligne bien visible (« 3 autres », la liste n'affiche que les autres) ; un bouton calendrier à côté de « Commencer » pour noter une séance passée ; « Programme fait pour moi » en ligne rose avec badge PLUS et la phrase « Ton matériel, tes jours, ton niveau ». Les deux petits liens gris sont retirés (règle Q41, V155 et V159). Refusé : une grosse carte pour le programme sur mesure (« beaucoup trop gros »)
- 17/12 — Le questionnaire du début se fait à la fin : il dépend de la séance, des programmes et de la nutrition
- 18/12 — Montre : d'abord la carte de l'écran verrouillé, qui s'affiche aussi sur la montre (« −1 rep · ✓ Série faite · +1 rep », charge exacte) ; la vraie appli montre après la sortie sur l'App Store (choisir la séance, noter avec la couronne, repos et cœur)
- 18/12 — Récupérer son historique : import depuis les deux grandes applis de musculation (leurs fichiers d'export) en premier, avant l'App Store ; ensuite n'importe quel tableau, ~~la personne choisit les colonnes~~ (remplacé le 23/12 : l'app devine, la personne corrige)
- 18/12 — Sortir ses données : dans le Profil, « Sauvegarder » (un fichier à remettre plus tard) et « Tableau pour Excel »
- 18/12 — Carte à partager : plusieurs cartes (résumé, record, fond transparent) ; le détail sera revu plus tard
- 18/12 — HIIT, yoga, pilates : d'abord un seul minuteur « effort / repos » pour tous ; le mode guidé (voix, postures) plus tard, pour toutes les disciplines ; la source des images et vidéos sera décidée plus tard
- 18/12 — Kilomètres course et vélo : reporté ; d'abord une vraie étude du marché des applis de course
- 18/12 — Faute de frappe : une petite question « C'est bon ? » seulement si le chiffre est énorme par rapport à d'habitude (ou impossible la première fois) ; plus un bouton « Annuler » pendant 5 s après une suppression
- 18/12 — Types de série : la rangée des types sort du clavier de chiffres ; le type se choisit en touchant le numéro de la série (feuille : chaque type écrit en entier avec une phrase d'explication ; techniques avancées rest-pause, myo-reps, pause, tempo, partielles, AMRAP, négatives rangées en bas) ; rest-pause et myo-reps s'écrivent « 6+3+2 »
- 18/12 — Widgets : 8 widgets, jamais de mélange sport et nutrition (maquette : planche 7 « Version finale ») ; Sport : A Aujourd'hui (petit ou moyen), B Ma série (petit, place pour le personnage), C Course (km de la semaine + « Courir ») ; Nutrition et cuisine : D Calories (petit : chiffre + 3 macros, ou moyen), E Ajout rapide (photo, code-barres, voix, +250 ml d'eau), F Repas conseillé (moyen), H Mon frigo « à finir vite » ; Général : G Mes amis (petit ou moyen) ; écran verrouillé : 3 ronds + la carte « séance en cours » ; un widget ne montre que les parties activées dans le profil (sinon « Active la nutrition ») ; Siri plus tard
- 18/12 — Livres (lb), avant l'App Store, rien de plus sur l'écran de séance : kg ou lb déjà coché à l'inscription selon le pays du téléphone ; Profil › Unités, charges et poids du corps réglés séparément, seul endroit où on les change ; en voyage (fuseau horaire ou pays du réseau), une seule proposition au début d'une séance (« Passer en lb ? », puis « Revenir en kg ? ») ; tout stocké en kg, lb arrondi aux vrais disques ; pas de choix par exercice
- 18/12 — Gardé de côté (pas maintenant) : les types de série dans le clavier ; d'autres widgets (poids, records, récupération, programme, mon mois, minuteur HIIT) ; un personnage animé ; les boutons − / + directs sur kg et reps (ferme Q40)
- 23/12 — Récupérer son historique, le parcours : un fichier, un aperçu, les exercices à vérifier, le résultat ; import d'un fichier gratuit ; lecture des captures, PDF, notes et carnets en Pro (« Bientôt » pour l'instant) ; montres plus tard ; ne pas dire dans l'app que c'est automatique par « IA »
- 23/12 — Import, valeurs bizarres : « L'ajouter quand même », la personne peut changer quand elle veut ; « La laisser de côté » à un toucher
- 23/12 — Import, écran 1 : un seul gros bouton « Choisir mon fichier » ; pas une ligne par appli puisque le format est le même ; la liste des applis passe derrière « Je n'ai pas encore mon fichier » ; plus de badge « Gratuit »
- 23/12 — Import : l'app devine toute seule les colonnes, l'unité et la date ; la personne peut corriger ensuite (remplace « la personne choisit les colonnes » du 18/12)
- 23/12 — Il faut pouvoir modifier n'importe quelle séance de l'historique, quand on veut, importée ou non (fait sur la branche `claude/modifier-seance-finie`, pas publié)
- 23/12 — Modifier une séance terminée : façon « bouton Modifier » (lire d'abord, puis « Annuler » / « Enregistrer »), et tout ce qui dépend de la séance doit suivre

## Programmes (8)

- 30/11 — « Mes programmes » : le programme actif en haut, les autres par dernière utilisation, sans favoris
- 30/11 — La fiche d'un programme n'a pas de graphique du cycle
- 30/11 — Un programme se modifie en détail : jours, séances, exercices, séries, reps, repos, et série par série
- 01/12 — Les réglages experts (effort restant, décharge, reps progressives…) sont repliés en bas de « Modifier le programme »
- 01/12 — Décharge : mélange de semaine prévue et de détection de la fatigue, avec interrupteur (principe ; les valeurs restent ouvertes)
- 29/11 — Toujours plusieurs maquettes avant le code, donc aussi pour le minuteur des programmes (ferme Q22)
- 04/12 — Plein de programmes de différents types, pas seulement la musculation
- 14/12 — Récolter un maximum de programmes d'abord ; le choix vient après

## Amis (8)

- (date inconnue) — Refusé : un fil social imposé ; le social doit rester facultatif
- 20/11 — Amis couvre la muscu et la nutrition ; tout est privé par défaut
- 22/11 — Profil en 2 parties, Alimentation et Sport
- 22/11 — Profil privé (code et acceptation) ou public (pseudo, sans validation), au choix
- 22/11 — Copier la diète d'un ami la recalcule selon ses propres objectifs
- 05/12 — Records partagés automatiquement dès qu'Amis est activé (remplace « éteint par défaut »)
- 05/12 — Réactions emoji, commentaires et réponses entre amis (ferme Q23, remplace le 👏 seul ; seul un fil « imposé » reste refusé)
- 05/12 — Refusé : messagerie privée
