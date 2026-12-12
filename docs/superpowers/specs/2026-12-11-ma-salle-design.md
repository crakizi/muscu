# Ma salle : lieux, matériel et exercices faisables — cahier des charges (11/12/2026)

> À lire par toute session qui touche à « ta salle », au remplacement d'un exercice, au générateur de programme ou au futur questionnaire du début (domaine Muscu). Branche de ce document : `claude/ma-salle` (documents seulement, aucun code).
> Maquettes : sur le Mac de Vuthy, dans `.private/propositions/` (liste au § 16).

## 1. Ce que veut Vuthy (10 et 11/12, ses mots)
- « le type de matériel et chaque machine, c'est bien, genre un mélange des deux ».
- « il faut qu'il y ait dans le questionnaire du début » ; « il faut qu'on puisse le modifier, bien sûr, […] dans le profil ».
- « si je mets en salle, je peux pas voir les exos de dehors, alors que parfois je voudrais faire des séances dehors ».
- « j'aime bien la liste […] des machines. On voit bien, les images, elles sont bien. Mais pour sélectionner, je préfère » la coche.
- « il faut que de base, tout soit coché ».
- « je pense qu'il manque du matériel » (médecine-ball, disques…).
- « onglets parfait ».
- « tu penses pas que ça fait trop entre pas dans ma salle et ne plus me le proposer ? […] au final ça fait le même résultat ».

Le problème d'aujourd'hui : « ta salle » est la même liste pour tout le monde. Elle vient des machines de la Salle 3D (`gymExIds()` dans `dev/src/program.js`), soit une quarantaine d'exercices sur plus de 1 500. Le pire reproche fait aux applis de ce genre est de proposer un exercice qu'on ne peut pas faire là où on s'entraîne.

## 2. Les décisions (validées par Vuthy les 10 et 11/12/2026)

| # | Sujet | Décision |
|---|---|---|
| 1 | Niveau de détail | Le **type de matériel** et **chaque machine**. Pas le détail des charges (plus tard). |
| 2 | Où ça se règle | Dans le **questionnaire du début** (le lieu, puis le matériel), et **modifiable dans le Profil**. |
| 3 | La ligne | Une **image** de l'objet seul, le **nom**, une **coche ronde**. Rangé par catégorie. |
| 4 | De base | **Tout est coché** (en salle). On décoche ce qu'on n'a pas. |
| 5 | Contenu | **46 lignes** + 4 rares repliées (§ 5). |
| 6 | Rangement | **Une seule page, 3 onglets** (Matériel, Machines, Cardio), un seul bouton « C'est bon ». |
| 7 | Lieux | Un **lieu habituel**, et un bouton pour **changer de lieu le temps d'une séance**. |
| 8 | Images | **Nos propres modèles 3D**, rendus en petites images. |
| 9 | Corriger sa salle | **Pas de bouton « Pas dans ma salle ».** Un seul bouton retire un exercice : « Ne plus me le proposer », déjà là. Dans Remplacer, une ligne propose de **décocher la machine** (§ 8.6). Un exercice **déjà fait** dans un lieu y compte comme faisable (§ 6). |

## 3. Mots utilisés dans ce document
- **Lieu** : En salle, À la maison ou Dehors. Chaque lieu a sa propre liste de matériel coché.
- **Lieu habituel** : celui de la question du début. C'est le lieu utilisé quand rien d'autre n'est dit.
- **Lieu du jour** : le lieu choisi pour une séance. Il vaut pour cette séance seulement.
- **Ligne** : un matériel ou une machine de la liste (§ 5).
- **Besoins** d'un exercice : les lignes qu'il faut avoir pour le faire.
- **Faisable** : tous les besoins de l'exercice sont cochés dans le lieu.

## 4. Les lieux
- Trois lieux fixes : **En salle**, **À la maison**, **Dehors**. Pas de salle avec un nom, pas de 4e lieu pour l'instant.
- Chaque lieu garde sa liste. Décocher une machine « en salle » ne change rien « à la maison ».
- Le **lieu habituel** vient de la question « Où t'entraînes-tu le plus souvent ? ». Il se change dans le Profil.
- Le **lieu du jour** se choisit sur la séance. Le lieu ne change **jamais tout seul**.
- Le poids du corps est toujours compté : ce n'est pas une ligne.

Ce qui est coché au départ :

| Lieu | Coché au départ |
|---|---|
| En salle | Les 46 lignes. |
| À la maison | Haltères, élastiques, banc réglable. Le reste est décoché. |
| Dehors | Barre de traction, barres de dips. Le reste est décoché. |

Les 4 lignes rares sont décochées partout au départ.

## 5. La liste : 46 lignes + 4 rares

Chaque ligne ajoutée par rapport à la première idée (26 lignes) sert à des exercices déjà présents dans le catalogue. Le nombre entre parenthèses est le nombre approximatif d'exercices qui s'en servent (comptage par mots-clés, à refaire proprement au lot A).

**Onglet « Matériel » (24 lignes)**

| Catégorie | Lignes |
|---|---|
| Poids libres (7) | Haltères · Barre · Disques (17) · Barre EZ (15) · Kettlebell · Trap bar (7) · Landmine / barre en T (18) |
| Bancs et racks (4) | Banc réglable · Rack + banc · Smith machine (23) · Banc à lombaires |
| Poids du corps (5) | Barre de traction · Barres de dips · Anneaux (9) · Sangles (TRX) (19) · Roue abdominale (3) |
| Accessoires (8) | Élastiques · Médecine-ball (14) · Ballon de gym (14) · Box de saut (16) · Corde à sauter (5) · Cordes ondulatoires (5) · Rouleau de massage (14) · Traîneau (13) |
| Plus rare (4, replié) | Chaînes (8) · Sac de frappe (2) · Corde à grimper (2) · Matériel strongman (18) |

**Onglet « Machines » (17 lignes)**

| Catégorie | Lignes |
|---|---|
| Pecs et épaules (4) | Développé couché · Développé incliné · Développé épaules · Pec fly / Oiseau |
| Dos (4) | Tirage vertical · Tirage horizontal · Tirage iso-latéral · Rowing iso-latéral |
| Jambes (5) | Presse à cuisses · Hack squat · Leg extension · Leg curl assis · Adducteurs / abducteurs |
| Bras (1) | Pupitre biceps |
| Poulies (2) | Poulie double réglable · Multi-poste poulies |
| Assistance (1) | Tractions et dips assistés |

**Onglet « Cardio » (5 lignes)** : Tapis de course · Vélo · Rameur · Elliptique · Escalier.

Pas dans la liste pour l'instant : le détail des charges (quels haltères, quels disques), les petits accessoires (chaussures, cales de talon, sangle de cheville, harnais de nuque).

## 6. Quel exercice est faisable
- Chaque exercice a ses **besoins** : zéro, une ou plusieurs lignes du § 5.
- Un besoin peut être « l'une de ces lignes » (exemple : un exercice à la poulie est faisable avec la poulie double **ou** le multi-poste).
- Un exercice est **faisable** dans un lieu quand tous ses besoins y sont cochés.
- Un exercice au poids du corps sans matériel n'a aucun besoin : il est faisable partout.
- Un exercice créé par la personne est toujours faisable (comme aujourd'hui).
- Un exercice que la personne a **déjà fait dans un lieu** (au moins une série validée avec ce lieu du jour) est faisable dans ce lieu, même si un de ses besoins n'y est pas coché. Aucun bouton, aucun écran : c'est une règle invisible. Elle sert quand la salle a une machine qui n'est pas dans la liste.
- Exception : si la personne **décoche ensuite** un de ses besoins dans ce lieu, c'est la case décochée qui compte, jusqu'à ce qu'elle refasse l'exercice dans ce lieu.
- Les séances d'avant cette fonction comptent pour le lieu habituel.
- Quand un besoin ne correspond à aucune ligne du § 5 (une machine qu'on n'a pas listée), l'exercice garde son rangement par lieu d'aujourd'hui (`lieux`).
- Le cardio et les sports (course dehors, natation, vélo dehors, football…) ne sont jamais retirés ni signalés à cause du lieu.

Aujourd'hui le catalogue ne connaît que 8 matériels larges (`eq` : barre, haltères, kettlebell, poulie, machine, élastique, corps, autre) et un rangement par lieu (`lieux`). Il faut donc écrire les besoins de chaque exercice. La façon de le faire est laissée à la session Muscu (table générée par un outil à partir du matériel et du nom, puis relue), avec deux règles :
- la table est un fichier de données généré, comme le catalogue, pas du code écrit à la main exercice par exercice ;
- le rapport du lot A donne, pour chaque ligne du § 5, le nombre d'exercices qui en ont besoin, et la liste des exercices dont le besoin n'a pas pu être deviné.

Vérification de départ (catalogue du 10/12) : 31 exercices seulement ne sont pas rangés « en salle » aujourd'hui (26 de plein air, 5 de maison comme les dips sur chaise). Avec tout coché, « En salle » doit donc rendre faisable tout le reste.

## 7. Ce que le lieu change dans l'app

| Endroit | Aujourd'hui | Demain |
|---|---|---|
| Remplacer un exercice (« N dans ta salle · Tout afficher › ») | liste de la Salle 3D | exercices faisables dans le **lieu du jour** |
| Générateur de programme, séance faite pour la personne | liste de la Salle 3D | exercices faisables dans le **lieu habituel** |
| Fiche d'un exercice, « Alternatives dans ta salle » | liste de la Salle 3D | exercices faisables dans le lieu habituel |
| Recherche, « Ajouter un exercice » | tout le catalogue | **inchangé : jamais filtré par le lieu** |
| Salle 3D | la salle modélisée | inchangée |

« Tout afficher » reste toujours disponible dans Remplacer. Le lieu ne retire jamais un exercice de la recherche.

## 8. Les écrans

### 8.1 La question du lieu
- Titre : « Où t'entraînes-tu le plus souvent ? ». Sous-titre : « C'est juste ton lieu habituel. »
- Trois choix : « En salle » (machines, poulies, barres, haltères), « À la maison » (ton matériel à toi), « Dehors » (poids du corps, barre de traction).
- Une phrase : « Tu t'entraînes à plusieurs endroits ? Choisis le plus fréquent. Tu pourras changer de lieu pour une séance, et la recherche montre toujours tous les exercices. »
- Boutons : « Continuer », « Passer » (= En salle, tout coché).
- Pas de nombre d'exercices sur cet écran : il laissait croire qu'on perdait les autres.

### 8.2 « Ton matériel »
- Titre « Ton matériel ». Sous-titre en salle : « En salle · tout est déjà coché (46 sur 46). Décoche seulement ce que ta salle n'a pas. »
- Trois onglets avec leur nombre : « Matériel 24 », « Machines 17 », « Cardio 5 ».
- Dans un onglet : les catégories du § 5, avec un titre et un compteur (« 7 sur 7 »).
- Une ligne : une petite image de l'objet seul sur une pastille claire, le nom en gras, une coche ronde à droite. Décochée : image estompée, nom gris, rond vide. Toute la ligne se touche.
- En bas de l'onglet Matériel : « Plus rare · 4 » replié (« Afficher › »).
- En bas de la liste : « Il manque quelque chose ? Cherche-le dans les exercices et ajoute-le. » (ouvre la recherche d'exercices).
- Un seul bouton, collé en bas de l'écran, visible sans faire défiler : « C'est bon ». Il valide les trois onglets. Dessous : « Tu changes quand tu veux dans Profil › Ma salle. »
- À la maison et dehors : même écran, cases cochées selon le § 4, sous-titre « on a coché le plus courant. Coche ce que tu as. »

### 8.3 Profil › Ma salle
- En haut, **sur une seule ligne** (décision de Vuthy, 11/12 à 13 h 10) : le lieu affiché dans une pastille avec un menu (« En salle ▾ »), « Lieu habituel · 46 sur 46 » et « Changer ». Pas de grande carte foncée : la liste commence tout de suite.
- Dessous : le même écran que 8.2 (onglets, lignes, coches), pour le lieu affiché. Les changements sont gardés tout de suite, sans bouton « Enregistrer ».

### 8.4 Sur la séance : le lieu du jour
- Une pastille sous le titre de la séance : « Aujourd'hui : en salle ▾ ».
- Un toucher ouvre une feuille « Où t'entraînes-tu aujourd'hui ? » avec les trois lieux, le mot « habituel » sur le lieu habituel, et la phrase « Seulement pour cette séance. Ton lieu habituel ne change pas. »
- Si un exercice de la séance n'est pas faisable dans le lieu du jour, sa carte porte une ligne « Pas faisable dehors · Remplacer › ». L'app ne remplace **jamais** toute seule.
- À la séance suivante, le lieu du jour redevient le lieu habituel.

### 8.5 Tant que le questionnaire du début n'existe pas
Le questionnaire du premier lancement n'est pas encore construit. En attendant :
- les écrans 8.1 et 8.2 s'ouvrent **une seule fois**, la première fois qu'on en a besoin (première ouverture de Remplacer ou du générateur de programme), avec « Passer » ;
- ils sont toujours accessibles par Profil › Ma salle ;
- ils sont construits comme deux étapes réutilisables, pour entrer tels quels dans le questionnaire quand il sera fait.

Pour une personne qui a déjà l'app : rien ne change tant qu'elle n'a pas répondu (lieu habituel = En salle, tout coché).

### 8.6 Dans Remplacer : « Pas cette machine ici ? »
Tout est coché de base : la liste sera fausse pour beaucoup de salles. Elle doit pouvoir se corriger au moment où on s'en aperçoit, sans aller dans le Profil.
- Dans la fenêtre Remplacer, une ligne collée en bas : « **Pas cette machine ici ?** Décoche « Développé incliné » dans ta salle. » avec « Décocher › ».
- Elle n'apparaît que si l'exercice qu'on remplace a un besoin **coché** dans le lieu du jour. Elle nomme la ligne du § 5 concernée. Pour un matériel qui n'est pas une machine, le texte devient « Pas ce matériel ici ? ».
- Un toucher décoche cette ligne **dans le lieu du jour seulement**. Un bandeau confirme : « « Développé incliné » décoché en salle. » avec « Annuler ».
- La liste de Remplacer se met à jour tout de suite : les exercices qui ont besoin de cette ligne passent sous « Tout afficher », avec « pas dans ta salle ».
- Le menu ⋯ de l'exercice (7 lignes) et la feuille « Ne plus te proposer » **ne changent pas**.

## 9. Les images
- Une image par ligne, **la même** sur le site et sur l'iPhone, lisible en clair et en sombre (fond transparent posé sur une pastille).
- Elles viennent de nos modèles 3D. 24 modèles existent déjà (`buildMachine()` dans `dev/src/scene3d.js`). Les autres objets (haltères, barre, disques, barre EZ, kettlebell, trap bar, landmine, banc, Smith, barres de traction et de dips, anneaux, sangles, roue, élastiques, médecine-ball, ballon, box, cordes, rouleau, traîneau, machine assistée, les 5 appareils de cardio) sont à modéliser simplement, dans le même style.
- Les images sont **fabriquées une fois** (à la compilation) et livrées comme de petits fichiers : la liste ne doit pas lancer le moteur 3D.
- Aucun autocollant ni nom de la salle de Vuthy sur les images (règle « rien de propre à Vuthy en dur »).

## 10. « Pas dans ma salle » : écarté (décision du 11/12)
La première idée était un bouton « Pas dans ma salle » sur un exercice. Elle est écartée :
- il ferait presque la même chose que « Ne plus me le proposer », qui existe déjà : un seul bouton retire un exercice ;
- une seule chose décide de ce qui est faisable dans un lieu : la liste du matériel de ce lieu ;
- ce qui était utile dans l'idée est gardé autrement : la ligne « Pas cette machine ici ? » dans Remplacer (§ 8.6), qui corrige la liste elle-même, et la règle invisible de l'exercice déjà fait (§ 6).

Il n'y a donc pas de liste « Appris par l'app » dans le Profil.

## 11. Pas maintenant
- Le détail des charges disponibles (quels haltères, quels disques, le poids maximum d'une machine).
- Des salles avec un nom, plus de trois lieux, la recherche de sa vraie salle.
- La photo de sa propre machine.
- Un filtre « Ma salle » dans la recherche (idée notée, éteinte de base si elle est faite un jour).
- Ce qui sera gratuit ou payant : décidé à la toute fin, avant le store.

## 12. Données
- Rangé avec les autres réglages de la personne, synchronisé comme eux, gardé hors ligne.
- Une personne qui a déjà l'app garde toutes ses données ; son lieu habituel est « En salle », tout coché.
- `gymExIds()` n'est plus la source de « ta salle » : tous ses appels (Remplacer, générateur, alternatives de la fiche, pont de l'iPhone) passent par la nouvelle règle.
- Mêmes règles sur le site et sur l'iPhone.

## 13. Les lots
1. **Lot A · Les données** : la liste du § 5, les trois lieux et leurs cases de départ, les besoins de chaque exercice, la règle « faisable » (avec l'exercice déjà fait, § 6), et le branchement de Remplacer, du générateur et des alternatives. Aucun nouvel écran : avec tout coché, l'app doit proposer plus d'exercices qu'avant, jamais moins.
2. **Lot B · « Ton matériel » et Profil › Ma salle** : l'écran à onglets, les images (§ 9), la page du Profil.
3. **Lot C · La question du lieu** et l'ouverture au premier besoin (§ 8.5).
4. **Lot D · Le lieu du jour** sur la séance, et la ligne « Pas faisable … · Remplacer › ».
5. **Lot E · Corriger sa salle dans Remplacer** : la ligne « Pas cette machine ici ? » (§ 8.6).

## 14. Exemples à vérifier (tests)
1. En salle, tout coché : Remplacer « Développé couché (barre) » propose des variantes aux haltères, à la machine et à la Smith.
2. En salle, « Smith machine » décochée : plus aucune variante à la Smith n'est proposée ; elles apparaissent sous « Tout afficher » avec « pas dans ta salle ».
3. À la maison, cases de départ : « Développé couché (haltères) » est faisable ; « Développé couché (barre) » ne l'est pas ; « Tractions » non plus ; « Pompes » oui.
4. À la maison, on coche « Barre de traction » : « Tractions » devient faisable, sans rien changer en salle.
5. Dehors, cases de départ : tractions, dips et pompes sont faisables ; aucun exercice à la barre.
6. Un lieu où rien n'est coché : seuls les exercices sans matériel sont faisables.
7. Lieu du jour « Dehors » sur une séance qui contient « Développé couché (barre) » : la carte porte « Pas faisable dehors · Remplacer › » ; Remplacer propose des exercices faisables dehors ; rien n'est remplacé tout seul.
8. La séance suivante s'ouvre avec le lieu habituel.
9. Un exercice créé par la personne est faisable dans les trois lieux.
10. « Course à pied (extérieur) » avec le lieu « En salle » : jamais signalé.
11. Recherche d'exercices : le même nombre de résultats quel que soit le lieu.
12. Une personne qui avait l'app avant : aucune question au lancement ; ses séances, programmes et exercices perso sont intacts.
13. En salle, on remplace « Développé incliné machine » : la ligne « Pas cette machine ici ? » nomme « Développé incliné ». Un toucher : la ligne est décochée en salle seulement, le bandeau propose « Annuler », et les exercices de cette machine passent sous « Tout afficher ».
14. « Annuler » sur le bandeau : la ligne est recochée, la liste revient comme avant.
15. On remplace « Pompes » (aucun besoin) : pas de ligne « Pas cette machine ici ? ».
16. À la maison (machines décochées de base), la personne fait « Leg extension » avec le lieu du jour « À la maison » : cet exercice devient faisable à la maison ; les autres exercices de machines ne le deviennent pas.
17. En salle, la personne a déjà fait « Squat à la Smith », puis décoche « Smith machine » : l'exercice n'est plus proposé. Si elle le refait en salle, il redevient faisable.
18. Le menu ⋯ de l'exercice a les mêmes 7 lignes qu'avant.

## 15. Choix de la Coordination, à confirmer par Vuthy
Vuthy n'a pas tranché ces points un par un. Ils sont appliqués tels quels et rappelés dans le rapport.
1. Trois lieux fixes, pas de salle avec un nom.
2. Cases de départ à la maison (haltères, élastiques, banc) et dehors (barre de traction, barres de dips).
3. Les 4 lignes rares sont décochées partout au départ.
4. Tant que le questionnaire n'existe pas : ouverture une seule fois au premier besoin, avec « Passer ».
5. Dans le Profil : le lieu dans une pastille avec un menu, les familles en onglets (pas deux rangées d'onglets).
6. Le lieu ne filtre jamais la recherche ; le cardio et les sports ne sont jamais signalés.
7. Un exercice infaisable dans le lieu du jour est signalé, jamais remplacé tout seul.
8. Les besoins « l'une de ces lignes » (poulies, bancs) sont décidés par la session Muscu et listés dans son rapport.
9. Les images sont des rendus fixes de nos modèles 3D, sans rien qui vienne de la salle de Vuthy.
10. Les noms des lignes sont ceux du § 5.
11. « Pas cette machine ici ? » : si l'exercice a plusieurs besoins, la ligne propose le plus précis (une machine avant un matériel) ; s'il n'en a aucun, elle n'apparaît pas.
12. Une case décochée par la personne l'emporte sur « déjà fait », jusqu'à ce qu'elle refasse l'exercice dans ce lieu.
13. Les séances d'avant comptent pour le lieu habituel ; un besoin sans ligne garde le rangement par lieu d'aujourd'hui.

## 16. Maquettes (Mac de Vuthy, `.private/propositions/`)
- `2026-12-11-ma-salle-v3-ranger-la-liste.jpg` : l'écran « Ton matériel » à onglets (maquette **B**, celle qui est choisie), à côté des deux façons écartées.
- `2026-12-11-ma-salle-v3-liste-complete.jpg` : les trois onglets en entier, avec les 46 lignes.
- `2026-12-11-ma-salle-v2-liste-et-lieux.jpg` : la question du lieu, la version « À la maison », le lieu du jour sur la séance, Profil › Ma salle. La liste y est encore sur une seule page : c'est la version à onglets qui fait foi.
- `2026-12-11-corriger-sa-salle-dans-remplacer.jpg` : la ligne « Pas cette machine ici ? » dans Remplacer, et le bandeau après le toucher.
- `2026-12-11-pas-dans-ma-salle-menu-exercice.jpg` : le vrai menu ⋯ d'aujourd'hui et les deux façons **écartées** d'ajouter « Pas dans ma salle ».
- `2026-12-11-machines-3d-vignettes.jpg` : les 24 modèles 3D existants rendus en images, et 6 petits objets d'essai.
- `2026-12-10-ma-salle-maquettes.jpg` : les premières maquettes de la session Muscu (la feuille de la question du lieu ; « Pas dans ma salle » y figure encore, il est écarté).

## 17. D'où viennent les idées
- La liste déjà cochée et les onglets : Liftoff.
- La ligne avec l'image de l'objet seul, rangée par catégorie, et le lieu écrit sur la séance : MyoAdapt.
- Une seule liste par catégorie : MacroFactor Workouts.
- Régler son matériel pendant la séance : MyoAdapt.
- Un seul bouton pour retirer un exercice : MyoAdapt, Fitbod, Gravl.
- Ce qu'on fait mieux : tout est coché d'avance et un seul bouton suffit ; une coche au lieu d'une croix ; des images qui sont nos propres machines ; le lieu ne cache jamais la recherche ; trois lieux prêts sans rien créer ; la liste se corrige en un toucher, au moment où on remplace.

## 18. Ajouter son propre matériel (décision de Vuthy, 11/12 à 13 h 06)
Idée de Vuthy : « l'utilisateur remplit lui-même et ajoute ce qu'il souhaite […] (et il peut même ajouter une photo), et ça aura une coïncidence directe avec un exercice, soit qui est déjà dispo avec la machine qu'il a rajoutée, soit un exo qu'il a créé lui-même, et inversement ». Maquette validée (« Très bien ») : `.private/propositions/2026-12-11-ma-salle-ajouter-un-materiel.jpg`.

Ce que ça remplace : la ligne « Il manque quelque chose ? Cherche-le dans les exercices et ajoute-le. », qui menait à l'onglet Séance quand aucune séance n'était en cours. Elle devient « **Il manque quelque chose ? Ajouter ›** ».

### 18.1 La feuille « Ajouter un matériel »
- Un champ **Nom**. Dès qu'on tape, la feuille propose sous « On connaît déjà » les objets que le catalogue attend sans les avoir dans la liste (les besoins « hors de la liste » du lot A : machine à mollets, belt squat, machine à abdos…), avec le nombre d'exercices reliés. Un toucher sur « Ajouter » : la ligne est créée et ses exercices sont reliés tout seuls.
- Sous « Sinon » : « Créer « <le nom tapé> » ».

### 18.2 Créer le sien
- **Nom** (obligatoire).
- **Où le ranger** : Matériel, Machines ou Cardio.
- **Photo** : facultative. Sans photo, une image neutre. La photo reste sur l'appareil et dans le compte de la personne, comme ses autres données ; elle n'est jamais dans le dépôt.
- **« Tu fais quoi avec ? »** : zéro, un ou plusieurs exercices, choisis dans l'app (« + Choisir des exercices ») ou créés (« + Créer un exercice »).
- Bouton « Ajouter à ma salle ».

### 18.3 Dans la liste
- Le matériel ajouté apparaît en haut de son onglet, dans une catégorie « **Ajoutés par toi** », avec sa photo, « ajouté par toi · N exercices · Modifier », et une coche comme les autres lignes.
- Il est créé coché dans le lieu affiché, décoché dans les deux autres lieux.
- Le compteur de l'onglet et « N cochés sur M » le comptent.
- « Modifier » rouvre la feuille (renommer, changer la photo, les exercices) et permet de le supprimer, avec confirmation. Supprimer un matériel ne supprime aucun exercice ni aucune série.
- Pas de limite de nombre.

### 18.4 La règle « faisable »
- Un exercice relié à un matériel ajouté a ce matériel pour besoin, en plus ou à la place de son besoin « hors de la liste » : il est faisable dans un lieu quand cette ligne y est cochée.
- **Décision de Vuthy du 12/12** (« Oui, applique ») : pour un objet « On connaît déjà », dans un lieu où la personne n'a jamais touché sa case, les exercices reliés tout seuls gardent leur rangement d'avant (ajouter « Step » à la maison ne retire pas ses exercices de la salle). Dès qu'elle touche la case dans ce lieu, la case compte. La règle ci-dessus reste entière pour un matériel créé à la main et pour un lien qu'elle a posé elle-même.
- La ligne « Pas cette machine ici ? » de Remplacer (§ 8.6) fonctionne aussi pour un matériel ajouté.

### 18.5 Dans l'autre sens : créer un exercice
- Dans « Créer un exercice », le choix du matériel montre d'abord « Mes ajouts », puis la liste. Un lien « + Ajouter un matériel » ouvre la feuille 18.1.

### 18.6 Pas maintenant
- Les charges disponibles de ce matériel.
- Le partage d'un matériel ajouté entre amis.

### 18.7 Exemples à vérifier
19. On tape « mollets » : la feuille propose au moins une machine à mollets avec son nombre d'exercices. « Ajouter » : la ligne apparaît dans « Ajoutés par toi », cochée, et ses exercices deviennent faisables dans ce lieu (ailleurs, rien ne change — décision du 12/12, § 18.4).
20. On crée « Belt squat de ma salle » dans Machines, sans photo, relié à un exercice : l'image neutre s'affiche ; l'exercice suit la coche de cette ligne.
21. On décoche la ligne ajoutée : ses exercices ne sont plus proposés dans ce lieu.
22. On supprime la ligne : les exercices et leurs séries sont intacts ; ils reprennent leur rangement d'avant.
23. En créant un exercice, « Mes ajouts » est proposé avant la liste.
24. Sans aucune séance en cours, « Il manque quelque chose ? Ajouter › » ouvre bien la feuille (plus de renvoi vers l'onglet Séance).

### 18.8 Choix de la Coordination, à confirmer
14. Le matériel ajouté est coché dans le lieu affiché et décoché ailleurs.
15. Catégorie « Ajoutés par toi » en haut de l'onglet.
16. Un matériel ajouté peut n'être relié à aucun exercice.
