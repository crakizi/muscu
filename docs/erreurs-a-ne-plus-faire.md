# Erreurs à ne plus faire

_77 règles au 02/01/2027. Une règle par erreur déjà faite. Fichier public : aucune donnée personnelle, aucun nom d'appli concurrente._

**Mode d'emploi** : lire le bloc 1 au démarrage, puis le bloc qui correspond à sa tâche. Après chaque erreur (vue par Vuthy, un test ou une relecture), ajouter tout de suite une ligne : la règle à suivre, puis ce qui s'était passé.

## 1. D'abord celles-ci (données par Vuthy)

| Règle | Ce qui s'était passé |
|---|---|
| Image avec transparence : la poser sur un fond **blanc** avant de la convertir, jamais gris | Une image à fond transparent avait été convertie avec un fond gris |
| Relire la demande exacte de Vuthy avant d'écrire ou de livrer, et garder ses mots | Il avait demandé une **brique**, Claude avait écrit « pot » |
| Ne jamais recopier dans un prompt une information non vérifiée : la contrôler à la source, ou écrire « à vérifier » | Une information fausse ou incertaine recopiée devient une consigne pour la session suivante |

## 2. Comprendre la demande et vérifier ses informations (10)

| Date | Règle | Ce qui s'était passé |
|---|---|---|
| 17/12 | Après une recherche par mots-clés, lire un échantillon avant de donner un chiffre | Dans l'index des applis, « running » ramenait des « up and running » et « menus » des menus de restaurant : les nombres étaient trop grands |
| 11/12 | Quand on analyse une appli, parcourir tous les onglets, menus et réglages, pas seulement le sujet du moment | Des analyses s'arrêtaient à nos propres points ; Vuthy : « il faut plus que tu fasses cette erreur » |
| 09/12 | Comparer à toutes les applis demandées, pas à un petit échantillon | La première version du catalogue n'était comparée qu'à 3 applis ; Vuthy en voulait « de toutes » |
| 09/12 | Recompter avant d'annoncer un chiffre dans un message d'enregistrement ou un rapport | Un message annonçait 88 couples d'étapes ; il y en avait 86 |
| 09/12 | Contrôler les rapprochements faits d'après les noms, surtout en anglais | « Bicycle crunch » était pris pour de la course ; « Air bike » est un crunch, pas un vélo |
| 05/12 | Faire préciser un mot ambigu (« case », « fiche ») avant de faire des propositions | 3 options d'une « case Dernier bilan » montrées par malentendu, et 3 versions avant la bonne petite bulle |
| 30/11 | Ne pas deviner à partir d'une marque ou d'un muscle : s'appuyer sur un mot connu, sinon ne rien affirmer | Un exercice perso était rapproché d'un autre à cause de la même marque de machine ; des mouvements étaient devinés d'après le muscle |
| 29/11 | Vérifier à qui sont les données avant de conclure à un problème de compte | Fausse alerte : une séance apparue au simulateur venait de Vuthy qui essayait l'app, pas d'un compte relié |
| 27/11 | Demander avant de créer un écran à part, pas changer la navigation de soi-même | Nutrition s'ouvrait sur une page séparée sur iPhone ; Vuthy : « jamais demandé un écran à part pour Nutrition » |
| 17/12 | Avant d'ajouter une question, chercher aussi dans les notes privées (idées, mémoire du centre de contrôle), pas seulement dans `docs/` | La question du compte au début ou à la fin a été posée alors que Vuthy avait répondu le 02/12 |

## 3. Design et écrans (9)

| Date | Règle | Ce qui s'était passé |
|---|---|---|
| 11/12 | Vérifier que le nom affiché d'un exercice et le matériel demandé disent la même chose | Trois variantes à la barre ou aux haltères étaient comptées « sans matériel » |
| 10/12 | Essayer chaque écran iPhone avec le clavier ouvert, pas seulement clavier fermé | La fenêtre Remplacer devenait blanche et bloquée dès l'ouverture du clavier ; avant, il cachait la note et une autre feuille |
| 10/12 | Ouvrir en fenêtre iOS en grand un écran avec recherche et liste, pas en feuille du bas | Le problème de feuille du bas vu le 30/11 (liste qui saute) est revenu autrement le 09/12 (écran blanc avec le clavier) |
| 04/12 | Comparer avec la version d'avant, en clair et en sombre, avant de livrer ; ne pas prendre une maquette grise pour un écran sans couleur | La maquette validée était grise : les cartes colorées de Progrès ont disparu et Vuthy l'a vu après la publication |
| 03/12 | Vérifier que le détail affiché fait bien le total | Le premier détail par muscle donnait « Dos 8 séries : largeur 6, épaisseur 6 » |
| 03/12 | Quand un message devient plus fréquent, vérifier qu'il n'en efface pas un autre | Le message de record remplaçait celui du superset ; les deux sont maintenant réunis |
| 29/11 | Vérifier que la photo montre le bon mouvement et le bon matériel, sinon mettre la silhouette | Une variante sans photo montrait celle d'un autre matériel ; une autre photo montrait le mauvais mouvement |
| 27/11 | Vérifier l'affichage sur Mac avec le moteur de Safari, pas seulement avec Chrome | Bande blanche et barre d'onglets mal placée dans Safari et l'app Mac, signalées par Vuthy après la publication |
| 01/01 | Un écran posé par-dessus tout a une sortie en haut avec une marge minimale (l'iPhone peut annoncer 0) et une autre en bas ; le tester avec une marge à 0 | Le « Fermer » du scanner était caché sous l'heure et la batterie : Vuthy s'est retrouvé bloqué |

## 4. Tests et captures (20)

| Date | Règle | Ce qui s'était passé |
|---|---|---|
| 12/12 | Regarder la liste des fichiers avant d'enregistrer le lot, pas y laisser ceux que les tests régénèrent | Le rapport d'accessibilité régénéré par les tests avait été ajouté par erreur ; il a fallu le retirer du lot |
| 11/12 | Si un test ne rend pas la main, chercher un processus du Chrome de test resté ouvert, pas conclure à un échec | Un petit processus de rapport de plantage gardait la sortie du navigateur et bloquait le test |
| 11/12 | Relancer le serveur Expo après chaque changement dans `mobile/` quand il est lancé avec `CI=1` | Dans ce mode, Expo ne relit pas le code modifié : on regarde l'ancienne version |
| 11/12 | Au simulateur, regarder l'écran avant le toucher suivant, pas enchaîner à l'aveugle | Après l'ouverture ou la fermeture d'une feuille, le premier toucher est souvent perdu et le suivant tombe sur l'écran d'en dessous |
| 10/12 | Remettre les données d'exemple avant chaque série de captures, puis regarder les captures | Les captures sombres de la fenêtre Remplacer montraient une séance vide |
| 06/12 | Lancer les tests sur un port libre propre à la session, pas sur le port fixe commun | Le port était pris par une autre session : les tests vérifiaient sa copie de l'app, sans le dire (vu le 04/12, puis encore le 06/12) |
| 05/12 | Ranger les captures et rapports régénérés par les tests avant de fusionner, pas les laisser traîner dans le dossier principal | 4 captures et le rapport d'accessibilité régénérés par d'anciens tests bloquaient la fusion |
| 05/12 | Écrire des tests qui marchent à toute date et à toute heure, pas liés au jour où on les lance. Un échec entre minuit et 2 h : relancer le test en journée avant de toucher à l'app | Des vérifications échouaient le vendredi, le jeudi soir, le 1er du mois ou entre minuit et 1 h alors que l'app était bonne. Encore arrivé la nuit du 01 au 02/01 : dans `testcommunaute.py`, la fausse base compte en heure UTC et l'app en heure locale ; dans `i18n_test.py`, des données d'essai de la veille |
| 05/12 | Pour simuler une fonction dans un test, garder l'originale et la remettre ; ne pas utiliser `delete` | `delete` ne retire pas une fonction déclarée : des tests échouaient après la fusion, deux fois le même jour |
| 05/12 | Vérifier un résultat attendu écrit à part, pas recopier la formule de l'app dans le test | Des tests des pas recopiaient la formule, ils ne pouvaient donc pas la contredire ; remplacés après la relecture |
| 04/12 | Vérifier que le test mesure vraiment ce qu'il annonce | Le test « grand texte » ne mesurait pas un vrai agrandissement ; corrigé à ×1,3 après la relecture |
| 04/12 | Essayer les calculs d'un test sur une semaine sans données, pas seulement sur une semaine remplie | La moyenne attendue par un test devenait invalide (NaN) les semaines qui n'ont que des jours ratés |
| 03/12 | Quand un test échoue, vérifier aussi le chiffre attendu avant de toucher à l'app | Un nouveau test attendait 2 230 kg en oubliant l'échauffement compté par le réglage : c'était le test qui se trompait |
| 03/12 | Quand un écran change, adapter les tests qui le lisent et vérifier que la série va jusqu'au bout | La série de scénarios s'arrêtait sur l'ancien tableau : les scénarios suivants ne tournaient plus |
| 01/12 | Vérifier les liens créés pendant les tests et le poids du dossier construit | Un lien qui pointait sur lui-même, créé par erreur, faisait copier 213 Mo en trop |
| 01/12 | Ne jamais écrire de données personnelles en dur dans le code ni dans les captures de tests | Une relecture en a trouvé après une publication |
| 11/12 | Essayer au simulateur iPhone toute nouveauté de l'app iPhone **avant** de publier, pas seulement les tests de données | Tri A → Z publié sans essai au simulateur (`docs/domaines/muscu.md` § 19) : la colonne de lettres est partie en ligne alors qu'une lettre lointaine tombait au mauvais endroit ; corrigé le soir même |
| 19/12 | Un test doit sortir avec un code d'erreur quand un contrôle échoue, sinon une série de tests lancée d'un coup peut le croire vert | `testdisques.py` et `testcharge.py` finissaient sans code d'erreur même en échec ; corrigé le 19/12, le jour où le testeur a trouvé deux fonctions perdues de la séance web qu'ils vérifient |
| 28/12 | Ouvrir chaque écran changé sur le téléphone virtuel, et le mettre à côté de sa maquette, avant de dire « fini » | L'écran de séance ne s'ouvrait pas sur Android alors que les tests étaient verts ; Vuthy a trouvé le lot 1 trop loin des maquettes |
| 02/01 | Avant de dire qu'un test est vert, lire le nombre de vérifications faites : aucun nombre, ou zéro, veut dire que rien n'a été vérifié. Pour Amis, donner la variable `PGLITE` | Sans `PGLITE`, `testamis.py` et `testcommunaute.py` écrivent « faux Supabase pas démarré » et finissent avec le code 0, comme un test réussi. Ils finissent aussi avec le code 0 quand des contrôles échouent |

## 5. Code, données et publication (35)

| Date | Règle | Ce qui s'était passé |
|---|---|---|
| 12/12 | Faire relire un gros lot par un deuxième relecteur avant de publier, pas après | La relecture de « Ma salle » faite après la publication a trouvé 10 défauts à corriger ; Claude seul en avait manqué 2 |
| 09/12 | Écrire les étapes pour le matériel de chaque variante, pas recopier celles de la barre | Les étapes écrites pour la barre se retrouvaient sur les variantes haltères, machine et poulie |
| 05/12 | Vérifier qu'un élément n'est pas déjà compté avant de l'ajouter à un calcul | La proposition de niveau ajoutait un cran pour la muscu, déjà comptée dans le niveau d'activité |
| 05/12 | Ne pas traiter une journée incomplète comme une journée entière | Un jour lu par Apple Santé le matin faisait proposer « Peu actif » à tort |
| 03/12 | Chercher si un nom de fonction existe déjà dans tout le code avant de le créer | Une nouvelle fonction portait le même nom qu'une fonction du coach IA et la remplaçait sans aucune erreur affichée |
| 01/12 | Faire relire aussi les corrections, pas seulement le code de départ | Une correction faisait réécrire le profil tout seul au démarrage de l'iPhone, au risque d'effacer des données du compte |
| 01/12 | N'écrire dans le profil que lorsque la personne touche un réglage, jamais tout seul au démarrage | Un téléphone neuf pouvait écraser des données du profil en synchronisant la cloche |
| 01/12 | Ajouter un programme déjà présent sans écraser la version modifiée par la personne | Ré-ajouter un programme du catalogue effaçait « ma version » ; trouvé à la relecture |
| 01/12 | Relire la liste des décisions et vérifier que chacune est vraiment codée | La fermeture automatique après 5 h, décidée le 29/11, n'avait jamais été codée |
| 01/12 | Relire le code autour d'un commentaire ajouté sur une ligne existante | Une ligne coupée par un commentaire avait cassé « Ressemble à… › Autre… » depuis une livraison précédente. Encore arrivé le 19/12 : le son de la série cochée a été ajouté après un commentaire `//` sur la même ligne (carte de la Salle 3D), il ne jouait jamais ; trouvé par la relecture du 20/12, corrigé avant la publication |
| 17/12 | Quand on remplace un écran, lister toutes les fonctions de l'ancien et vérifier que chacune est reprise | Le chrono des exercices en durée a disparu de la séance iPhone le 06/12, sans que personne le note. Encore arrivé avec la séance web du 17/12 : deux fonctions décidées par Vuthy le 29/11 (reste impossible à charger sur la barre, pastille « Objectif ») avaient disparu ; trouvé par le testeur, corrigé le 19/12 |
| 17/12 | Quand une demande peut se lire dans les deux sens (« A au niveau de B »), relire ce qui a déjà été demandé avant, et dans le doute poser la question avant de coder | « La séance de l'app iPhone au niveau du web » a été lue comme « ajouter le web dans l'iPhone » ; on voulait le web au niveau de l'iPhone, comme le 06/12. Une nuit de travail est partie dans l'autre sens |
| 18/12 | Quand les noms d'une liste changent (nouvelle base d'aliments, exercices renommés), chercher tous les endroits qui retrouvent un élément par son nom (frigo, recettes, favoris, récents) et les tester avec l'ancien et le nouveau nom | La base d'aliments du lot L2 donnait de nouveaux noms : manger la fiche « Poulet, filet… grillé/poêlé » ne retirait plus le « Blanc de poulet (cuit) » rangé au frigo ; vu au lot L5 et corrigé avant la publication |
| 19/12 | Une règle appliquée à toute une base (ex. la ligne d'huile sous les aliments cuits) : la passer sur toute la base et relire la liste des cas touchés, pas seulement quelques exemples | La ligne d'huile apparaissait sous 54 conserves, plats tout prêts et produits déjà gras (concentré de tomate : +120 kcal sous 20 kcal) ; trouvé par la 2e relecture et corrigé avant la publication (`nutrition.md` § 18) |
| 20/12 | Quand une série reçoit un nouveau champ ou un nouveau type, chercher toutes les fonctions qui lisent les séries (records, 1RM, historique de la fiche, poids de départ, garde-fous) et tester chacune, web et iPhone | Les techniques avancées (« 6+3+2 », partielles, négatives) étaient mal comptées à 3 endroits oubliés : historique de la fiche sur l'iPhone, poids de départ d'un remplaçant, « C'est bon ? » ; trouvé par la relecture du 20/12, corrigé avant la publication (`domaines/muscu.md` § 40) |
| 20/12 | Avant de pousser, chercher les noms d'autres applis dans tout ce qui part dans le dépôt public, commentaires du code et des tests compris, pas seulement dans `docs/` | Deux commentaires de code et une ligne de la fiche Muscu citaient des applis par leur nom ; retirés juste avant la publication du 20/12 (`bd041ea`) |
| 20/12 | Ne jamais dire à Vuthy qu'il a fait quelque chose (cliqué, validé, essayé) sans l'avoir vu : dire « l'envoi est passé, je ne vois pas qui l'a validé » | Après la publication du 20/12, Claude a écrit « Tu as cliqué sur le verrou, merci » ; ce n'était pas lui : en mode automatique, la demande du verrou est validée sans lui |
| 24/12 | Quand une liste est gardée « allégée » hors ligne, marquer chaque élément incomplet et interdire de le copier | Une diète d'ami gardée sans son contenu pouvait être copiée et remplaçait la sienne par du vide ; trouvé à la relecture, corrigé avant toute publication |
| 24/12 | Vérifier la forme d'une réponse de l'IA avant de l'enregistrer, pas seulement qu'elle existe | Un jour sans repas dans la réponse bloquait l'écran Plan à chaque ouverture |
| 25/12 | Un test qui cherche des informations personnelles les lit dans un fichier privé, jamais dans une liste écrite dans le test ; avant de pousser, chercher ces mots dans tout ce qui part, tests compris | Un test écrit pour vérifier que rien de personnel ne restait dans l'app contenait lui-même la liste, partie dans le dépôt public avec la publication du 25/12 |
| 27/12 | Une alerte allergie ne doit pas dépendre seulement d'une liste de mots : utiliser aussi la famille officielle de l'aliment, et contrôler toute la base à chaque ajout (`testallergies.py`) | « Églefin » était jugé sûr pour une allergie au poisson dans l'app en ligne ; trouvé en ajoutant les bases d'autres pays |
| 27/12 | Un mot de liste terminé par « * » attrape tout ce qui commence pareil : avant de publier, lister les fiches qui alertent en plus, y compris celles qui ne devraient pas | « brochet* » faisait passer les brochettes de viande pour du poisson, et « tourte* » le tourteau pour du gluten, dans la version publiée le 27/12 |
| 28/12 | Quand un nom d'aliment est traduit ou raccourci, comparer ses alertes d'allergie à celles du nom officiel, sur toute la base | La sauce de poisson de la base américaine s'appelait seulement « Sauce » en français : l'app disait « à vérifier » au lieu de l'interdire, en ligne du 18/12 au 28/12 |
| 28/12 | Dans chaque langue, contrôler aussi les textes fabriqués par le code (alertes, résumés, exemples des champs), pas seulement les dictionnaires | L'alerte « contient : lait » restait en français dans l'app en anglais ; le test automatique ne la voyait pas, la deuxième vérification l'a trouvée |
| 28/12 | Une étiquette d'allergène lue une fois doit suivre l'aliment partout : noté, revu en « récent », copié, sorti du frigo, refait par photo | Un produit scanné perdait son étiquette une fois noté : revenu en « récent », il n'alertait plus |
| 28/12 | Avant de retirer une fausse alerte, vérifier que l'étiquette du produit passe avant l'exception | La première version de « Crème de sésame » effaçait l'alerte lait d'un produit scanné qui en contient ; vue par la deuxième vérification, jamais en ligne |
| 29/12 | Tester une liste de mots d'allergie aussi au pluriel, avec une ponctuation au milieu, et avec le nom court que les gens tapent, pas seulement avec les noms de la base | « Camemberts », « Courge, spaghetti et pesto » et « Mimolette » n'alertaient pas dans la version en ligne, alors que toutes les fiches de la base alertaient |
| 31/12 | Ne jamais cacher un onglet ou une fonction sans que Vuthy l'ait demandé : montrer « Bientôt » si ce n'est pas prêt | L'onglet Communauté avait été caché ; il ne l'avait jamais demandé |
| 31/12 | Quand on touche aux couleurs de la séance, ouvrir aussi « Modifier une séance terminée » et mesurer la couleur du bouton choisi | Le RIR choisi y était devenu transparent, même mode expert éteint ; vu par le relecteur, jamais en ligne |
| 31/12 | Un test ne doit pas dépendre de l'heure ni du jour où on le lance | `testscenarios.py` échouait le jeudi après 18 h 30 : la séance d'exemple avait plus de 7 jours |
| 31/12 | Quand un SQL est installé, marquer tout de suite les anciennes consignes « à exécuter » comme remplacées | Deux documents demandaient encore de relancer un ancien fichier sur la vraie base |
| 01/01 | Un bouton qui note des séries à la place de la personne doit noter exactement ce qui est affiché ; le tester avec une valeur changée | « Cocher » et le bilan notaient d'autres kilos que ceux de l'écran ; les reps étaient déjà fausses en ligne |
| 01/01 | Un message gardé pour plus tard retrouve son exercice par son identifiant, jamais par sa place dans la liste | Le rappel « Cocher » pouvait s'appliquer au mauvais exercice après un changement d'ordre ; vu par le relecteur, jamais en ligne |
| 01/01 | Tester un calcul de charge avec un programme jamais fait, deux séances du même nom, une séance renommée et une séance importée | Une charge trop lourde était proposée avec un programme jamais fait ; vue par le relecteur, jamais en ligne |
| 01/01 | Un résultat ne se dit « certain » que si le matériel concorde, et le nombre de bras ou de jambes aussi ; sinon « à vérifier » | À l'import, « Lunge (Barbell) » partait, sûr, dans les fentes aux haltères, et « Triceps Pushdown » dans l'extension à un bras ; c'était déjà en ligne |
