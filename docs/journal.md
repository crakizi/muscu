# Journal des changements

_Les entrées les plus récentes en haut. Chaque publication (Coordination) et chaque changement important d'organisation ajoute une entrée. Les sessions lisent les 3 premières au démarrage. L'historique détaillé V1 → V1.8 (17-21/11) est dans le contexte privé `.private/projet/journal-developpement.md`._


## 02/01/2027 — Langues : quatre petits restes en français (branche `claude/langues-petits-defauts`)
- **App iPhone, rappel de séance** : « Jambes aujourd’hui ? » est traduit ; une séance nommée par la personne garde son nom. « …, pour demain » (à sortir du congélateur) aussi.
- **Carte à partager** : les muscles du jour sont traduits (« Jambes et pectoraux »).
- **Mes programmes** : « créé par moi » et, dans Mes créations, « retiré » sont traduits.
- **App iPhone, rappels du frigo** : les aliments sont traduits (ils restaient en français, le dictionnaire de l'iPhone ne les a pas). La page web envoie le nom déjà traduit, l'app iPhone ne s'alourdit pas. Un produit qui porte le nom d'une recette ou d'une préparation de la personne n'est pas traduit. **Limite** : le frigo n'enregistre pas qui a écrit un nom ; un autre produit tapé à la main et identique à un mot de l'app est traduit.
- `testjournalnatif.py` compare les favoris tels qu'ils sont enregistrés (le champ `fid` vide, ajouté le 27/12, n'y est pas).
- Textes français et données inchangés. **Test** : `tools/i18n_test.py --restes`, et un test dans `mobile/src/data/sons.test.ts`.

## 01/01/2027 — Langues : les noms de séances et de programmes restent comme tapés (branche `claude/langues-seances`, **en ligne (02/01)**, version `1798897207`)
- **Une séance ou un programme nommé par la personne, importé ou reçu d'un ami n'est plus jamais traduit** : Séance, Accueil, Mes programmes, historique, correction, fin de séance, messages, et la carte à partager.
- Les noms écrits par l'app restent traduits : « Jambes », « Mon programme », « Séance A », le catalogue, « Fait pour moi », et la fin « (ma version) » seule.
- **Corrigé au passage** : « Déplacer Jambes » et « Jambes passe à dimanche » gardaient « Jambes » en français dans les autres langues.
- Affichage seulement : données, calculs, champs à remplir et textes français inchangés. App iPhone : les 3 écrans qui traduisaient ces noms suivent la même règle.
- La liste des noms de l'app est calculée depuis ses propres tables (`seaApp`, `progApp`, dans `progs.js`).
- **Test** : `tools/i18n_test.py --seances`. Il échoue aussi si l'app gagne un nom de séance ou de programme absent de la liste.
- **Restes des recettes, corrigés sans rien enregistrer de plus** : une recette perso préparée pour Ma semaine garde son nom quand la préparation est supprimée, tant que la recette existe ; une idée gardée reste traduite dans le même cas, tant que l’idée existe.
- **Limite** : quand la recette ou l’idée a aussi été supprimée, et pour un plat repris depuis un favori après suppression ou changement de nom, rien ne dit plus qui a écrit le nom. Il faudrait enregistrer une marque en plus : pas fait.
- **Phrases à bouts facultatifs (02/01)** : quand un bout manquait, la phrase restait en français ou sortait fausse. Le message « Séance corrigée. Ton record… passe de… », « Séance supprimée. », la moyenne des calories brûlées, la dépense estimée, les rappels, la session expirée et 4 autres sont complets dans les 7 versions. Aucun texte français changé.
- **Test** : `tools/i18n_test.py --vides`, 40 phrases dans chaque version, lancé aussi avec le test complet.
- **Limite** : « Jambes » ou « Push » tapé à la main est aussi un nom de l'app, il reste traduit.
- **Aussi dans cette publication** : « Retirer » une série lisible en mode sombre (texte blanc sur rouge clair avant) ; tests d'Amis et de design qui ne peuvent plus sembler réussis à tort (`claude/tests-amis-codes`).
- **Reste (déjà là avant)** : rappel de séance de l'iPhone jamais traduit, muscles en français sur la carte à partager, « created by moi », « · retiré ».

## 01/01/2027 — Langues : les noms de recettes et de repas favoris restent comme tapés (branche `claude/langues-noms`, **en ligne**, version `1798845546`)
- **Une recette, une préparation ou un repas favori nommé par la personne n'est plus jamais traduit** (« Force » restait « Strength » en anglais) : journal, recettes, fiche, Ma semaine, frigo, courses, Explorer, Accueil, messages.
- Ce que l'app écrit reste traduit : « Favori », les aliments proposés comme nom d'un favori, les repas de Ma semaine, les idées gardées.
- Affichage seulement : rien ne change dans les données, et aucun texte français ne change.
- **Test** : `tools/i18n_test.py --plats` ouvre ces écrans dans chaque langue.
- **Après relecture** : aussi la bulle d'un jour à venir sur l'Accueil, la question « Déjà noté depuis le frigo ? », et une portion mangée dont la préparation a été supprimée. Un nom de favori très long ne ralentit plus l'écran.
- **Limite** : un nom tapé identique à un aliment de l'app reste traduit quand rien ne dit qui l'a écrit (repas favori, aliment récent).
- **Limite** : un plat noté une deuxième fois depuis les aliments récents ou un favori, puis dont la recette ou la préparation est supprimée ou renommée, peut de nouveau être traduit : sa ligne ne dit plus d'où il vient. Pareil pour une recette perso préparée pour Ma semaine. À l'inverse, une idée gardée par l'app, mangée depuis le frigo puis supprimée, peut ne plus être traduite. Affichage seulement, hors français.
- **Aussi dans cette publication** : « répartir l'écart d'hier » traduit en entier (une partie restait en français) ; Cuisine, onglets dans l'ordre Ma semaine · Frigo · Courses (demande du 31/12), la page ouverte par défaut reste le Frigo (`claude/cuisine-ordre-onglets`, `eeccaac`).
- **Reste** : les noms de séances et de programmes.

## 01/01/2027 — Muscu : le même exercice sur deux lignes, un seul historique (branche `claude/exercices-reunis`, **en ligne (02/01)**, version `1798897207`)
- Option A choisie par Vuthy : historique, record et charge proposée réunis à l'affichage ; ⋯ › « Séparer les historiques » pour revenir en arrière.
- Les séances enregistrées ne changent pas. Jamais deux mesures ni deux noms différents réunis. Amis : rien ne change.
- Détails : `docs/domaines/muscu.md` § 66.


## 01/01/2027 — Muscu : petit lot séance et import (branche `claude/seance-import-7`, **en ligne**, version `1798838476`)
- Import : « Lecture du fichier… » s'affiche avant la lecture ; « sans disques », « Hammer Strength » et « Leg Press Plate Loaded » mènent au bon exercice.
- Séance, petit écran : la ligne ne saute plus d'une série à l'autre ; elle reste visible quand on tourne le téléphone ; un repos de 10 minutes ou plus ne touche plus les boutons ; boutons des reps en réserve plus hauts ; « Cocher » part dès que tout est coché.
- Détails : `docs/domaines/muscu.md` § 65.

## 01/01/2027 — Langues : Amis réuni avec les corrections du frigo (branche `claude/langues-amis-2`, **en ligne**, version `1798836980`)
- `claude/langues-amis` (e1771dc) réunie avec `claude/langues-6` (3974957), mot par mot dans les dictionnaires. Une fusion ordinaire aurait remis des mots seuls retirés exprès (« Viande », les mois, « pot »), qui traduisaient des noms tapés par la personne.
- **Contrôlé par programme** : aucun mot retiré n'est revenu ; aucun texte d'Amis n'est perdu ; environ 900 textes affichés sur les écrans d'Amis, dans chaque langue, sont traduits exactement comme avant la réunion.
- **Trois restes corrigés** : « 3 pots · au frigo » dans la fiche d'un yaourt ; la phrase lue à voix haute sur les graphiques de pas (semaine, semaines, mois) ; les aliments conseillés pour la vitamine C. Le test des langues contrôle maintenant ces formes.
- **Ce que la personne écrit, suite** : un exercice créé, un plat, un ingrédient et un prix écrits par quelqu'un (« Menu 5€ ») restent comme tapés, à l'écran et dans l'image de partage ; les exercices et les aliments de l'app restent traduits.
- **Traductions ajoutées** : « Diète 7 jours » sur l'Accueil, le moment du repas dans un repas partagé (« Déjeuner : … »), le nombre d'aliments ; un seul mot pour « diète » dans Amis, par langue.
- **Après relecture** : un texte très long avec des prix ne fige plus l'écran ; une publication ou une notification au contenu abîmé s'affiche sans bloquer la page ; un exercice inconnu n'est plus pris pour un exercice du catalogue.
- **Petits écrans (moins de 375 points), français compris** : les boutons d'une demande d'ami passent sous le nom, « ⋯ » (signaler, bloquer) est toujours à l'écran ; pareil pour « Accepter » et « Refuser » d'un défi ; les longs mots allemands se coupent. Rien ne change à 390 points.
- Aucun texte français ne change.
- **Reste** : sous le graphique de pas par semaine, les dates sont en jour/mois aussi en anglais américain.

## 01/01/2027 — Langues : toute la partie Amis (branche `claude/langues-amis`, posée sur `claude/langues-6`, **en ligne**, version `1798836980`)
- **Amis, Communauté, groupes, défis, profil et partage** traduits dans les 7 versions, textes partagés et image de partage compris. Aucun texte français ni aucune fonction ne change. Amis reste fermé au public.
- **Ce que la personne écrit n'est jamais traduit** : prénom, pseudo, commentaire, nom de séance, de groupe ou de repas, même quand c'est un mot de l'app (« Force », « Repos »).
- **Affichage** : en allemand, le bouton « ⋯ » (signaler, bloquer) d'une demande d'ami sortait de l'écran ; les boutons passent à la ligne, en espagnol aussi.
- **Test des langues** : 101 écrans d'Amis par langue, avec des comptes inventés et un faux serveur dans la page (`tools/amis_exemple.js`) ; `python3 tools/i18n_test.py --amis` pour cette partie seule. Rien ne part vers la vraie base.
- **Textes avec une icône** (« 👥 Amis », « 💬 Commenter ») écrits en entier dans les dictionnaires, depuis le retrait de la règle générale sur `claude/langues-6`.
- Langues 124 contrôles, parcours complet 83/83, Communauté 272, Amis 102, onglet Amis 43, essai 31, filtre d'Amis 33, règles iPhone 703/703. `testamisfiltre.py` se lance maintenant sur la page d'essai (`AMIS_TEST=1 AMIS_TEST_PWA=1`).
- **Reste** : faire relire les textes de vie privée, d'âge et de signalement ; pas vu sur un vrai iPhone, pas relu par des natifs.

## 01/01/2027 — Scanner : toujours pouvoir en sortir (Coordination, **en ligne**, version `1798831558`)
- **Bug vu par Vuthy sur son iPhone** : « Fermer » était caché sous l'heure et la batterie. L'écran a maintenant une marge minimale en haut (62 points avec encoche ou îlot, 20 sinon) dans l'app iPhone et le raccourci.
- **Deux sorties** : « ‹ Retour » en haut à gauche, « Fermer » en grand en bas. Même chose depuis le frigo, l'Accueil et l'ajout d'un aliment, clavier ouvert compris. Échap ferme aussi.
- La caméra s'éteint si on ferme pendant qu'elle s'ouvre. Nouveau test : `testscanner.py`. Reste à voir sur le vrai iPhone.
- **Priorités de la nutrition données par Vuthy** : le suivi d'abord, « Ma semaine » ensuite, frigo et courses en bonus (`questions-tranchees.md`).

## 01/01/2027 — Langues : frigo et « Ma salle » (branche `claude/langues-6`, **en ligne**, version `1798831558`)
- **Le test était aveugle** : une page laissait le curseur dans un champ, l'app ne se redessinait plus et le test relisait la même fiche. Il enlève maintenant le curseur et vérifie que chaque écran a été refait. Il ouvre 21 pages du frigo, 2 de « Ma salle », et 36 gestes avec leur barre ou leur message. Il était rouge avant les corrections.
- **Français oublié** : « Ranger mes courses », « Comment ça marche », « date proposée », « à manger avant mars », « à finir avant… », « produit fini », glucides et lipides. Traduits dans les 7 versions.
- **« Jeté » et « Mangé » du frigo** ont leur propre traduction (`tSens`) : « Jeté » ne devient plus le mouvement d'haltérophilie, qui garde son nom.
- **Icône ou flèche collée au texte** : la règle générale du moteur est retirée. Elle traduisait aussi un nom de la personne avec un emoji (« ⭐ Force ») et pouvait bloquer l'app sur des milliers d'emojis. Les quelques textes de l'app concernés (« 🗄️ Placard », « ‹ Ajouter », « ≈ 3 mois ») sont écrits en entier dans les dictionnaires.
- **Conserves** : « lata », « can », « tin ». **États-Unis** : « Pantry » partout ; Royaume-Uni : « Cupboard ».
- **Ma salle** : « … est déjà dans ta liste » traduit ; un nom de 60 lettres passe à la ligne ; un matériel créé par la personne n'est jamais traduit, ceux de l'app le restent. Rien ne change dans ce qui est enregistré.
- Langues 87/87, parcours complet 83/83, frigo 281, `testsalle` 187/187, règles iPhone 703/703. Pas vu sur un vrai iPhone, pas relu par des natifs.
- **Deuxième relecture, sept corrections** : « ajouter tel quel », le sous-titre de « Ton matériel », « ‹ Cuisine », et les aliments proposés par l'app (yaourt nature, brocoli, bananes, riz basmati) sont traduits. « Déjà noté depuis le frigo ? » a sa phrase et son heure à la façon de chaque langue. Portugais : « Descartado ». Le test ouvre ces écrans.
- **Mots seuls** : « pot », « Viande », les mois, « produit fini », « Comment ça marche », « 🗄️ Placard » et « ‹ Ajouter » ne sont plus traduits quand c'est un nom de la personne ; l'app passe par `tSens` pour les siens. Contrôlé dans les 7 versions.
- **Reste** : un nom identique à un autre texte de l'app (« Force », « 2 boîtes », « ≈ 3 mois ») est encore traduit dans les listes du frigo, des recettes et des séances. Le mois du frigo peut montrer deux monnaies. La pastille « souvent bon après » dépasse à 320 points. La fiche d'un yaourt dit encore « 3 pots » dans une autre langue (prochain lot). Dans le test, l'étape « annulé » n'affiche pas de message, et la tolérance de 3 écrans le cache.

## 01/01/2027 — Muscu : import, même résultat dans toutes les langues (branche `claude/import-suite-6`, **en ligne**, version `1798821179`)
- Avec l'app en allemand ou en espagnol, les noms d'exercices d'un fichier sont cherchés comme en français. « Incline Press (Smith Machine) » ne propose plus une élévation des épaules.
- Annuler un import ne fait plus oublier les autres choix d'exercices, même si la liste gardée est abîmée.
- « Plate Loaded » mène à la machine à disques, plus à la machine guidée.
- Mieux trouvés : « Front Raises », « Ham Curl », « Bent Over Row », « Curl (Leg) », « Barre fixe », « Développé militaire Smith machine », « Hamstring Curl (Barbell) », « Incline Press ».
- Une variante déjà utilisée a son nom traduit ; « Plutôt : … ? » s'affiche dans deux cas oubliés.
- **Relu par un autre agent** : environ 12 000 noms en trois langues, aucun nom reconnu ne mène à un mauvais exercice. **Reste** : « sans disques » est encore lu « à disques » (à vérifier, très rare).
- Détails : `docs/domaines/muscu.md` § 64. Import 193/193, parcours complet 84/84, langues 69/69, règles iPhone 699/699. Pas essayé sur un vrai téléphone.

## 01/01/2027 — Muscu : trois petits défauts de la séance (branche `claude/seance-restes-53`, **en ligne**, version `1798821179`)
- Sur un petit écran, la barre de repos ne cache plus « OK » ni le premier exercice de « Réorganiser », ni la ligne qu'on remplit.
- « Cocher » revient si on annule « Faire plus tard » ou « Terminer », sur le web et dans l'app iPhone.
- **Corrigé après relecture** : « Autre exercice », « Note et réglage » et les autres pages entières ne descendent plus pendant un repos ; en allemand, « −15 s » ne passe plus sur le temps.
- **Change à l'écran** : pendant un repos, la barre est plus petite (une ligne) quand une fenêtre est ouverte, et aussi quand le clavier de chiffres est ouvert sur un écran peu haut. Détails : `docs/domaines/muscu.md` § 63.

## 01/01/2027 — Langues : six derniers petits restes (branche `claude/langues-5`, **en ligne**, version `1798821179`)
- **Mot tapé** : il reste tel quel aussi à l'ajout au frigo (liste, fiche, message « Ajouté ») et dans « Créer », « Supprimer » et le message d'ajout d'un matériel. Rien ne change dans ce qui est enregistré. **Reste** : une fois rangé, un produit du frigo nommé comme un mot du dictionnaire (« Force ») est encore traduit dans la liste.
- **Mot très long** : il passe à la ligne au lieu de dépasser, vérifié à 320 points sur 7 écrans.
- **Service d'analyse** : clé refusée, erreur ou réponse illisible donnent une phrase claire et traduite, jamais un message technique en anglais.
- **Recherche faite d'espaces** : plus de bouton vide. **Mexique** : « Configuración de esta sesión ».
- **iPhone** : le bouton « Produits de marque » passe par le traducteur ; le reste de cet écran est encore en français (étape des écrans iPhone). Pas vu sur un vrai iPhone.
- Langues 72/72, parcours complet 83/83, règles iPhone 700/700.

## 01/01/2027 — Muscu : import, le matériel écrit est respecté (branche `claude/import-suite-5`, **en ligne**, version `1798810968`)
- « Incline Press (Smith Machine) » proposait la presse à cuisses : quand le même exercice existe avec le matériel écrit, c'est lui qu'on propose, toujours à vérifier. Sinon, le bon mouvement avec un autre matériel.
- « Preacher Curl (Barbell) » et « Skullcrusher (Barbell) » étaient « reconnus » avec la barre EZ : maintenant à vérifier, barre droite proposée.
- **Nouveau contrôle** : sur environ 10 500 noms, aucun nom « reconnu » n'a un autre matériel que celui écrit. Détails : `docs/domaines/muscu.md` § 62.
- **Noms à double sens** : un ancien mauvais choix (« Fly » sur la natation papillon) est redemandé avec le bon exercice montré. « Dos », « Étirements » et « Leg curl » seuls ne sont plus « reconnus » d'office.
- **Plantage corrigé** : ajouter ou annuler un import marche même si les choix gardés sont abîmés. Les séances restent ; dans un cas rare (liste abîmée puis import annulé), des choix d'exercices peuvent être redemandés : prochain lot. Un nom très long ne sort plus de l'écran.
- **Relu par un autre agent** : environ 10 400 noms avec matériel, 0 reconnu avec un mauvais matériel ; 37 documents abîmés essayés, aucun plantage.
- **Reste** : pas essayé sur un vrai téléphone ; avec l'app en allemand, « Incline Press (Smith Machine) » est encore mal proposé (à vérifier).

## 01/01/2027 — Langues : petits restes corrigés (branche `claude/langues-4`, **en ligne**, version `1798809577`)
- **Recherche d'un aliment** : le texte d'aide cite « Scanner », le vrai nom de l'onglet, dans chaque langue. Le bouton « Produits de marque (en ligne) » est traduit.
- **Message d'échec** : « Ça n'a pas marché : … » remplace « Analyse impossible : … » (il sert aussi au coach et au plan de repas) ; la fin du message est traduite aussi.
- **Mot cherché** : il reste comme tapé. En anglais, « Force » s'affichait « Strength » dans les messages de 4 recherches (aliments, explorer, frigo, progrès). Il est encore traduit sur l'écran suivant du frigo et dans « Ma salle » : prochain lot.
- **Mexique** : « Configuración » et « Agregar » (57 textes ; il en reste deux, « Ajustes de esta sesión »). **Espagnol** : un message envoyait vers « Ajustes › Entrenamiento », l'écran s'appelle « Sesión ».
- **« Recomposition » coupé dans le profil** : l'app est bonne (0 image coupée sur 1 080, même sur un téléphone 6 fois plus lent) ; le test mesurait avant l'affichage, il attend maintenant.
- **Test des langues** : lit la version publiable (`python3 build.py --pwa` d'abord, sinon il le dit) ; contrôle aussi les noms d'écrans cités, les messages d'échec et le mot cherché. Langues 69/69, parcours complet 83/83, règles iPhone 699/699.

## 01/01/2027 — Muscu : import, espagnol du Mexique et noms à double sens (branche `claude/import-suite-4`, **en ligne**, version `1798807721`)
- Les noms courants du Mexique sont reconnus, et le matériel est mieux lu dans les noms étrangers (« Press de pecho en smith », « Squat multipower »).
- « Fly » ne propose plus la nage papillon ; « Remo máquina », « Mollets », « French Press » passent à vérifier ; « Haltères » tout seul ne propose plus rien.
- **Règle changée** : un exercice gardé d'un ancien import, sans preuve que la personne l'a choisi, est redemandé si les règles d'aujourd'hui ne disent pas la même chose. Détails : `docs/domaines/muscu.md` § 61.
- **Relu par un autre agent** : 1 621 noms écrits par lui, 1 063 reconnus avec certitude (777 avant), aucune nouvelle erreur certaine ; aucun choix perdu, aucune séance en double.
- **Reste** : aucun nom relu par une personne du pays ; pas essayé sur un vrai téléphone. Au lot suivant (`claude/import-suite-5`) : le matériel écrit entre parenthèses, « Dos » et « Étirements » seuls, encore reconnus à tort.

## 01/01/2027 — Textes sans le mot « IA » (branche `claude/sans-ia`, **en ligne**, version `1798805367`)
- **18 textes changés** dans l'app web et l'app iPhone, en français et dans les 7 versions : ils disent ce que fait la fonction (« Décrire », « Ranger mes courses »). Aucune fonction ne change.
- **Gardé exprès** : la mention des photos créées par ordinateur (elle restait en français dans les autres langues, maintenant traduite). Les textes de confidentialité ne sont pas touchés.
- **Test des langues** : refuse un nouveau « IA » dans le code ou les traductions ; ouvre aussi « Ajouter un aliment », l'étiquette et les courses. Deux libellés de l'étiquette (sucres, sel) traduits. Langues 58/58, parcours complet 83/83, règles iPhone 699/699.
- **Un texte gardé en attendant un choix** : « Bilan IA de la semaine » (Q110).
- **Relu par un autre agent**, tests complets relancés (21 séries web, langues 58/58, règles de l'app iPhone 699/699). **Petits restes, à corriger dans un prochain lot** : la recherche cite « Code-barres » alors que l'onglet s'appelle « Scanner » ; « Analyse impossible » s'affiche aussi pour le coach et le plan de repas ; le bouton « Produits de marque (en ligne) » reste en français dans les autres langues ; en espagnol du Mexique, 26 textes disent « Ajustes » au lieu de « Configuración ».

## 01/01/2027 — Muscu : import, noms étrangers et propositions jamais touchées (branche `claude/import-suite-3`, **en ligne**, version `1798801605`)
- Une proposition que la personne n'a jamais touchée reste « à vérifier » au prochain import, au lieu de devenir « reconnue » même fausse. Un vrai choix de la personne reste sûr.
- Les noms courants en espagnol, allemand, italien et portugais du Brésil sont reconnus avec leur matériel (« Levantamento terra » proposait le VTT). Ceux qui peuvent vouloir dire deux choses restent à vérifier.
- « Squat (sans lest) » va au squat au poids du corps ; « Ajouter » touché deux fois n'ouvre plus « Annuler cet import ». Détails : `docs/domaines/muscu.md` § 60.
- **Relu deux fois par un autre agent** (environ 2 100 noms écrits par lui, 7 langues) : 2 noms à double sens corrigés avant la publication. Tests : 21 séries web, langues 56/56, règles de l'app iPhone 699/699.
- **Reste** : imports faits avec une ancienne version, quelques propositions jamais touchées restent « reconnues » à tort (jusqu'à 6 % dans une mesure) ; espagnol du Mexique peu couvert ; aucun nom relu par une personne du pays ; pas essayé sur un vrai téléphone.

## 01/01/2027 — Muscu : import, suite de la relecture (branche `claude/import-suite-2`, **en ligne**, version `1798795406`)
- Un mot inconnu entre parenthèses mène toujours à « à vérifier » ; assisté et lesté compris en espagnol, allemand et italien ; une ligne redemandée dit pourquoi et montre le nouvel exercice  ; à l'ajout, l'appli ne cherche plus chaque nom deux fois (gain variable, de presque rien à la moitié du temps : § 58). Détails : `docs/domaines/muscu.md` § 58.
- **2e relecture** (branche `claude/import-suite-2`) : « Pull Up (Band Assisted) » va à l'élastique et plus à la machine ; « sans lest » et « con peso corporal » donnent la version simple ; une ligne jamais touchée n'est plus notée comme un choix de la personne ; les noms du fichier ne sont plus jamais traduits ; un double toucher ne choisit plus un exercice. Détails : § 59.
- **Tests** : 21 séries web, langues 56/56, règles de l'app iPhone 699/699. Pas essayé sur un vrai téléphone.
- **Reste** : « Squat (sans lest) » est rangé à la barre au lieu d'être à vérifier (nouveau). Une proposition à vérifier que la personne ne touche pas devient « reconnue » à l'import suivant, même si elle est fausse (comme avant).

## 01/01/2027 — Langues : récupération de l'historique traduite en entier (branches `claude/langues-3` et `claude/import-suite`, **en ligne**, version `1798795406`)
- **Écrans d'import** : une soixantaine de phrases restées en français ou traduites à moitié (« 12 Trainings seront hinzugefügtes… »), corrigées dans les 7 versions. Le contenu du fichier de la personne (colonnes, noms d'exercices) n'est plus traduit dans les colonnes et la liste.
- **Dates en chiffres** (06/03/2021) : écrites à la façon de chaque pays (03/06/2021 aux États-Unis, 06.03.2021 en Allemagne), sur le web et dans le noyau de l'app iPhone.
- **Espagnol, Sons** : « Ambiente » devient « Modo de sonido ». **Volume du son** : le réglage s'appelle maintenant « Volume du son » (en allemand, « Lautstärke » et non plus « Volumen »).
- **Correction après relecture** : une date tapée par la personne (« Leg day, 03/06/2021 ») n'est plus jamais réécrite ; seules les phrases de l'appli qui disent « du » ou « le 06/03/2021 » suivent le pays (contrôlé à partir du code : toute date en chiffres doit suivre « du » ou « le »). Frigo : mois d'abord pour qui lit l'appli en anglais des États-Unis. « 1 séance et 1 jour du journal » traduit en entier. Date impossible (31/02) laissée telle quelle. Fenêtres « Restaurer » et « Remplacer » traduites en entier.
- **Test des langues** : parcourt maintenant l'import étape par étape. Langues 49/49, import 138/138, règles iPhone 697/697.

## 01/01/2027 — Muscu : l'import respecte le matériel du fichier (branche `claude/noms-paires`, **en ligne**, version `1798787633`)
- « Lunge (Barbell) » d'un fichier partait, sans vérification, dans les fentes aux haltères. Le matériel est maintenant comparé ; au doute, l'exercice passe dans « à vérifier ». Les séances déjà importées ne changent pas.
- Le nombre de bras compte aussi : « Triceps Pushdown » va à l'extension poulie haute à deux mains, plus à celle à un bras. Un ancien choix fait par l'appli toute seule, et contredit par ces règles, est redemandé au prochain import ; ceux de la personne restent.
- Six noms corrigés : deux kettlebells ou deux haltères au lieu d'un. Détails : `docs/domaines/muscu.md` § 57.
- **Relu par deux agents** (noms, import), sans défaut bloquant. Tests : langues 49/49, 22 séries web (`testremplacer.py` : 2 contrôles cherchent un ancien texte, à mettre à jour), règles de l'app iPhone.
- **Reste** : à l'import, quelques mots entre parenthèses sont encore ignorés (« Asistidas », « Lastradas », « Rings »…), comme avant. Pas essayé sur un vrai téléphone.

## 01/01/2027 — Langues : corrections du lot 3 et textes oubliés (branche `claude/noms-paires`, **en ligne**, version `1798787633`)
- **Noms d'exercices** : 11 exercices corrigés après relecture, dont le « Clean » à deux kettlebells, faux dans les 7 versions.
- **Textes restés en français**, maintenant traduits : « Élastique » (Remplacer), « Haltérophilie », « Sports », « Partout », « Maison », « HIIT / circuit » (Ajouter un exercice › Filtres), « son » (Réglages › Sons).
- **Six noms français changés par Muscu** (un objet → deux) : traduits dans les 7 versions ; le test échoue maintenant si un nom de `exnoms.js` n'a pas sa traduction.
- **Test des langues** : il ouvre maintenant ces deux fenêtres, et un mot présent au milieu d'une donnée d'exemple n'est plus ignoré.

## 01/01/2027 — Muscu : 6 exercices en double réunis (branche `claude/noms-paires`, **en ligne**, version `1798787633`)
- Une seule ligne par exercice ; historique, programmes et calculs ne changent pas, les anciens noms restent trouvés dans les 8 langues. Deux paires au matériel douteux restent séparées. Détails : `docs/domaines/muscu.md` § 56.

## 01/01/2027 — Muscu : noms des exercices, lot 3, en français (branche `claude/noms-exercices`, **en ligne**, version `1798787633`)
- **219 noms** de plus avec le matériel entre parenthèses ; les anciens noms restent trouvés, rien d'enregistré ne change.
- **Calculs** comparés sur les 1 674 exercices : identiques. Un exercice en double (développé décliné à la Smith) réuni : une ligne, deux identifiants gardés. Détails : `docs/domaines/muscu.md` § 55.

## 01/01/2027 — Langues : mots de la salle pour chercher un exercice (branche `claude/langues-3`, **en ligne**, version `1798779682`)
- **Recherche** en espagnol, espagnol du Mexique, allemand et italien : environ 7 400 mots de plus (« polea al pecho », « chamorro », « Nackenheben »…), jamais affichés. Aucun nom affiché ne change ; français et anglais pareils.
- **Relecture par un autre agent**, pas natif : 144 mots faux et 125 approximatifs trouvés sur la première version, tous retirés. Ses propres recherches, bon exercice dans les 5 premiers : es 57 sur 60, es-MX 54 sur 54, de 63 sur 64, it 62 sur 63.
- **Tests** : langues 48/48, recherche 58/58, `testscenarios.py` 83/83, `testcharge7.py` 82/82.
- **Reste** : « obere Brust » (de) et « glúteo medio » (es) ne trouvent toujours pas le bon exercice. L'app iPhone ne lit pas encore ces fichiers.
- Documents remis à jour après la revue de la mémoire du 01/01.

## 01/01/2027 — Muscu : lot 8, partie 1, petits défauts de la séance (branche `claude/seance-reglages`, **en ligne**, version `1798776805`)
- **« Cocher »** ne fait plus revenir une ligne retirée ou changée de type ; le bilan ne demande plus une série de trop.
- **Messages du bas** : ils ne se recouvrent plus, même à 320 points.
- **Conseil de charge coupé** : il l'est aussi dans la page Coach. Deux programmes avec une séance du même nom gardent chacun leurs kilos.
- **Petits écrans** : « Cocher » attend la fermeture du clavier au lieu de passer derrière l'en-tête, et suit son exercice si l'ordre change. La ligne touchée reste visible au-dessus de la barre de repos.
- **Langues** (branche `claude/langues-3`) : une date ancienne sans année garde le bon jour de la semaine.
- **Coordination, avant la publication** : 23 séries de tests web vertes, langues 48/48. Un autre agent a relu trois fois à l'écran : une charge trop lourde avec un programme jamais fait, puis un rappel sur le mauvais exercice, corrigés avant la mise en ligne. Mise à jour en pleine séance : 14 cas, aucune série perdue. Pas vu sur un vrai iPhone.
- **Reste, sans gravité** : à 320 points, la ligne touchée reste cachée par la barre de repos ; sur écran court, la barre de repos couvre le premier exercice dans « Réorganiser ».
- Rien n'est retiré. Détails : `docs/domaines/muscu.md` § 53.

## 31/12/2026 — Muscu : le conseil de charge, lot 7 (branche `claude/seance-reglages`, **en ligne** le 01/01/2027, version `1798760033`)
- **La charge proposée** suit de vraies règles : monter (au plus 10 %), baisser, reprendre plus léger après 14, 28 ou 90 jours d'arrêt, d'abord plus de reps quand le palier est gros. Jamais sous la barre.
- **Suivre ma série du jour** : une autre charge à la première série, et les suivantes la reprennent. Une valeur tapée ne bouge pas.
- **Une ligne au-dessus des séries**, dans quatre cas seulement : forte hausse, baisse, reprise, trois séances sans progrès (« − 10 % et on remonte » ou « Autres choix », toujours avec « Annuler »).
- **Réglages** › Séance › Conseil de charge : deux interrupteurs, le reste replié dans « Avancé ».
- **Retiré** : « (RIR 1-2) » dans les phrases du conseil (le RIR suit le mode expert).
- **Corrigé aussi** : séries d'échauffement (W) à charge légère, phrases du mode expert, « 102,5 » dans sa case, colonne « Précédent » et fenêtre d'une série de montée à 320 points.
- **Relecture par un autre agent** : dix défauts reproduits, aucun plantage. Huit corrigés avec un test ; deux expliqués (V613 à relire ; programme « Progressif » : au changement de bloc, la phrase « aucune série n'a atteint 8 reps » peut sembler injuste). Recontrôle : ma première correction de la reprise pouvait donner à une séance les kilos d'une autre ; refaite, chaque séance repart de sa propre charge, même renommée dans le programme. Relecture de la Coordination, à l'écran : « Cocher » et le bilan notaient d'autres kilos que ceux affichés (corrigé, les reps aussi, déjà fausses en ligne) ; une séance pas refaite depuis plus de 5 semaines ne propose plus une charge trop haute ; la barre vide en livres reste à 45 lb ; « Annuler » ne cache plus « Cocher ».
- **Tests** : `testcharge7.py` 41/41 (clair, sombre, version à publier, huit langues), `testscenarios.py` 83/83, langues 48/48, banc iPhone du PC 102/102. Pas vu sur un vrai iPhone. `testcharge.py` et `testpagereglages.py` mis à jour. `testaccueil.py` et `testremplacer.py` échouent pareil sur la version en ligne.
- **Pour les autres domaines** : `suggestion()` rend de nouveaux `kind` (`off`, `down`, `back`, `more`, `less`) et `reps` (visées, série par série) ; `incOf(exId, top)`. Détails : `docs/domaines/muscu.md` § 52, choix V604 à V614.
- **Coordination, avant la publication** : 21 séries de tests web vertes. Trois tests de calendrier (`testhistorique`, `testprofilonglet`, `testprofilpage`) échouaient le 1er du mois, sur la version en ligne aussi, car le mois est encore vide : tests corrigés, l'app s'affichait bien.

## 31/12/2026 — Muscu : le mode expert, lot 6 (branche `claude/seance-reglages`, **en ligne**, version `1798742329`)
- **Mode expert**, éteint au départ, dans Réglages › Séance. Pour les autres, rien ne change.
- **Effort en couleur** : une pastille par série, vide pour le but, pleine pour ce qui est noté. Un programme où le RIR était allumé à la main le garde.
- **Montée en charge** : quelques séries légères avant le gros exercice, avec les disques à mettre de chaque côté ; jamais comptées. Les séries d'échauffement mises à la main prennent le même calcul.
- **Relecture** : la barre de la Smith et les barres sans nom sont comptées, jamais de disques faux, « Tous les gros » connaît le soulevé de terre et le développé militaire, les lignes pas faites suivent la charge du jour, mêmes chiffres en livres. Nouveau test avec le vrai catalogue (`monteereel.test.ts`).
- **À l'écran** : `testexpert.py` 75/75 (clair, sombre, version à publier), 48/48 pour les langues, banc iPhone du PC 111/111 en français (390 points clair et sombre, 320 points) et 55/55 dans cinq autres langues à 320 points. Pas vu sur un vrai iPhone. Corrigé en route : colonnes lisibles sur tout petit écran, cases à cocher de la montée à la bonne taille.
- **Tests mis à jour** : `testpagereglages.py` attend maintenant le Mode expert. `testpendant.py` s'arrête souvent au même endroit, aussi sur la version en ligne.
- **Avant la publication (Coordination)** : un autre agent a comparé la version en ligne et la nouvelle, avec les mêmes données. Mode expert éteint, une séance commencée avant la mise à jour reste identique ; rien de perdu. Il a trouvé un bug, corrigé avec un test : dans « Modifier une séance terminée », le RIR choisi n'avait plus de couleur (`build.py`, `.mfrir`).
- **À savoir** : même mode expert éteint, les séries d'échauffement (W) sans « dernière fois » prennent le nouveau calcul, comme écrit dans le cahier. À charge légère (25 kg), trois séries W peuvent se ressembler : à revoir au lot 7. À 390 points et moins, « 102,5 » touche les bords de sa case quand la colonne RIR est là.
- **Aussi** : la phrase « Jamais de pub… » retirée des réglages d'Amis (décision du 28/12) ; `testscenarios.py` ne dépend plus de l'heure (il échouait le jeudi après 18 h 30).
- **En attente** : Tempo, Pourcentage de ton max et Points de force n'ont pas de place sur les maquettes (Q107 à Q109).
- **Pour les autres domaines** : `ex[i].ru` n'existe que pendant la séance ; `RG_PAGES.expert`, `effort` et `montee` sont trois nouvelles pages des Réglages ; dix couleurs `effort…` de plus. Détails : `docs/domaines/muscu.md` § 51.

## 31/12/2026 — Amis : installé sur le vrai serveur, essai sur liste (Coordination, **en ligne**, version `1798731947`)
- **Accord du propriétaire du projet, 31/12.** Sauvegarde complète vérifiée d'abord, puis les 8 fichiers de `dev/migrations/` d'un coup (migration `amis_essai_sur_liste`). Résultat identique à la répétition : 530 objets, 0 différence.
- **Qui voit Amis** : seulement les comptes d'une liste tenue sur le serveur. Tous les autres, et les visiteurs, voient « Bientôt, ajoute tes amis ».
- **Six comptes de test** sans mot de passe, avec des noms et des adresses inventés. Essayés sur le vrai serveur : amis, publications, réactions, commentaires, copies, classement, défi, groupe, « On a mangé pareil », signaler, bloquer, 15 et 16 ans, arrêter Amis, supprimer un compte. Aucun compte n'a vu ce qu'il ne doit pas voir.
- **Pas encore essayé en vrai** : l'envoi d'une photo depuis l'app et l'écran sur un iPhone avec un compte connecté.
- **Pour tout le monde** : publier avec `AMIS_ESSAI=1` tant que l'essai dure, sinon Amis se referme pour la liste.
- **Bloquant avant d'inviter des amis** : une vraie adresse de contact, le filtre des photos et des textes, l'Indonésie et le Brésil, les phrases de confidentialité, les traductions.

## 31/12/2026 — L'onglet Communauté se voit toujours (Coordination, **en ligne**, version `1798718023`)
- **Corrigé par Vuthy** : il n'a jamais demandé de cacher cet onglet. La barre a toujours cinq onglets : Accueil, Nutrition, Séance, Communauté, Explorer. En nutrition seule ou sport seul, seul l'onglet de l'autre partie manque.
- **Avant l'ouverture d'Amis** : Amis, Classement, Défis et Groupes en haut, Kettle, « Bientôt, ajoute tes amis », une phrase par onglet, aucun bouton mort. Fichier `dev/src/communautebientot.js`, mis dans la page seulement sans la partie Amis : toujours aucun appel d'Amis.
- Les noms de la barre rapetissent ensemble s'ils ne tiennent pas (320 px, séance en cours en italien). 18 textes traduits, relus par deux agents.
- **Décisions notées** : Amis dès 16 ans, date de naissance à l'activation, recherche sans le prénom (`questions-tranchees.md`). Pas encore codées. La vraie base et l'ouverture attendent le oui de Vuthy.
- **Tests** : nouveau `testonglet.py` ; les anciens tests qui attendaient quatre onglets sont mis à jour.

## 31/12/2026 — Muscu : l'échauffement et la semaine légère, lot 5 (branche `claude/seance-reglages` `f21e29c`, **en ligne**, version `1798724428`)
- **Échauffement** : une ligne en haut de la séance à la place de la case, une liste adaptée aux muscles et au lieu du jour, un minuteur qui passe d'un mouvement à l'autre. Une croix le cache pour aujourd'hui.
- **Semaine légère** (on ne dit plus « décharge ») : une petite carte sur l'Accueil, une grande dans l'onglet Séance, avec les vrais chiffres ; 7 jours, mêmes kilos, moitié moins de séries ; possible pour un seul jour ; réglable.
- **Aussi** : un import annulé efface les photos de ses séances ; « Annuler » ne cache plus la carte de fin sur les petits écrans.
- **Pour les autres domaines** : `isDeload()` et le document `deload` n'ont pas changé ; les mouvements d'échauffement ne sont pas dans les exercices de la séance ; `RG_PAGES.echauf` et `RG_PAGES.legere` sont deux nouvelles pages des Réglages. Dans toutes les langues. Détails : `docs/domaines/muscu.md` § 50.

## 31/12/2026 — Langues : relecture des textes de la nuit (branche `claude/langues-3` `238115f`, **en ligne**, version `1798708826`)
- 159 textes des rangements A à E relus, 64 corrigés, puis 4 repris par un deuxième agent : rang, reps et « non noté » dits pareil partout, « Kilos » du graphique traduit par « Volume », équilibre musculaire, mots mexicains. En anglais, la cloche dit « To check » (« For you » est déjà une section de l'Accueil).
- **Contrôle** : langues 48, scénarios 83/83, accueil 114, profil 145, rangement 92, Journal 320 px 96. Pas relu par des personnes dont c'est la langue.

## 31/12/2026 — Rangement, lots D et E : communauté et groupes, cachés ; photo d'une recette (branche `claude/profil-communaute` `38db041`, **en ligne**, version `1798707116`)
- **Communauté et groupes** : le code est dans `main`, mais la page publiée n'en contient rien (`AMIS_TEST` éteint) et l'onglet ne s'affiche pas. Rien n'a été changé dans la vraie base : 4 fichiers SQL prêts dans `dev/migrations/`. Pour essayer : `AMIS_TEST=1 python3 build.py --local`.
- **Visible : une photo pour une recette à soi.** Elle reste sur le téléphone, réduite, sans le lieu. Corrigé avant de publier, chaque défaut vu en échec d'abord (`testrecettephoto.py`) : une erreur d'affichage n'efface plus la photo ; supprimer la recette efface sa photo (sauf si une autre recette porte le même nom) ; « Supprimer mon compte » en effaçant l'appareil efface aussi ces photos.
- **Corrigé après la relecture séparée** (chaque défaut vu en échec d'abord) : une image fabriquée ne peut plus remplacer la photo de la personne ; les photos sont rangées par compte (un autre compte du téléphone ne les voit pas et ne les efface pas) ; renommer une recette ne touche pas la photo d'une autre ; la photo se revoit après un redémarrage, même sans clé d'images ; mémoire pleine ou photo illisible : l'app le dit ; « Enregistrer » touché deux fois ne crée qu'une recette. Une seule photo par nom de plat. La photo n'est pas dans la sauvegarde des données.
- **Journal sur petit écran** (branche `claude/journal-320` `8711af7`) : les trois anneaux Protéines, Glucides, Lipides ne sortent plus de l'écran à 320 et 360 px, dans les 8 langues ; le mot long rapetisse au lieu d'être coupé. « Force, Corps, Séances » plus petits sous « Séance · Progrès ». Test `testjournal320.py` 96.
- **Contrôle de la Coordination** : scénarios 83/83, rangement 92, profil 145 + 98, accueil 88 + 57 + 62 + 114 + 96, pendant 123, fin de séance 121, souvenirs 86, cartes 87, records 64, modifier une séance 133, historique 28, semaine 42, statistiques 102, progrès 48 + 37, frigo 281, recherche 849, cuisine 30, photo de recette 30, journal 320 px 96, import 131, livres 107, comptes 88, mon compte 50, restauration 9, réglages 99, mode 52, langues 48, sans amis 4, hors ligne.
- **Tests réparés** : `testmoncompte`, `testcuisine` et `testcomptes` s'arrêtaient en route parce que la feuille « Choisis ta langue » couvrait l'écran ; ils disent maintenant que la langue est choisie. `testnut2` : même cause.

## 31/12/2026 — Rangement, lot A : la barre du bas et le haut des onglets (branche `claude/rangement-a`, **en ligne**, version `1798699262`)
- **Contrôle de la Coordination (lots A et B)** : relu par un autre agent (1 défaut bloquant et 10 défauts, tous corrigés), corrections relues. Tests : scénarios 83/83, rangement 91, profil 105, réglages 99, mode 52, accueil 57 + 62 + 114 + 96, pendant 123, fin de séance 117, modifier une séance 133, progrès 48 + 37, historique 28, statistiques 102, frigo 281, recherche 849, import 131, livres 107, cartes 100, langues 48, hors ligne. Tests anciens mis au nouveau rangement (plus d'onglet Profil). Connu, déjà en ligne avant : en allemand à 320 px, le troisième anneau du Journal dépasse à droite.
- **Barre du bas** : Accueil · Nutrition · Séance · Explorer ; Communauté s'ajoute quand Amis est ouvert. Plus d'onglet Profil.
- **En haut à droite de chaque onglet**, toujours au même endroit : cloche (seulement s'il y a quelque chose à voir), roue (Réglages), photo (le profil, Kettle sans photo).
- **Grands titres** « Journal · Cuisine » et « Séance · Progrès » à la place de la rangée grise ; « Progrès » ouvre Mes progrès (lot B). Le ‹ revient à l'onglet d'où l'on vient.
- **App iPhone** : même haut sur les écrans Nutrition et Séance ; le jour et « Plus » passent sous le titre. Test `testrangement.py`.
## 31/12/2026 — Rangement, lot B : le profil sur une page et « Mes progrès » (branche `claude/rangement-b`, **en ligne**, version `1798699262`)
- **Profil** (`openProfil()`) : photo (Kettle), nom, « Modifier », trois cases (rang en ombre, poids, objectif), bonne nouvelle de la semaine, semaine en barres (Temps, Séances, Kilos ; jours notés en nutrition seule), « Mes exercices » (avant, aujourd'hui, écart sur 1 mois, 3 mois ou 1 an), « Tous mes progrès », « Mes informations » (une case par ancienne ligne), « Je m'en sers pour », « Pro (essai) ».
- **Mes progrès** (`openProgres(section)`, la même page depuis Séance) : Force (Mes records, recherche de l'ajout d'exercice, Récents, Les plus faits, Mes meilleurs, une ligne par exercice avec sa courbe, 40 lignes puis « Voir plus »), Corps (tout l'ancien Corps et les muscles travaillés), Séances (la semaine, le calendrier du mois avec les records, la liste). « Un exercice » et « Plus de détails » sont nouveaux.
- Rien ne se perd : liste avant, après dans le rapport. Clés d'écran `profile` et `progress` inchangées, anciens liens gardés. Chaque page est une liste de blocs facile à changer.
- **Corrigé après relecture (branche `claude/rangement-b-corrections`)** : « ‹ » ne tourne plus en rond (l'origine est un vrai onglet, retenue au dessin de l'écran) ; la roue des Réglages dans l'en-tête du profil tant que `topIconsHTML()` n'existe pas ; semaine et calendrier des repas notés dans Corps (nutrition seule, ou aucune séance terminée) ; « Mes meilleurs » compare en pourcentage, écarts avec leur unité ; grand chiffre = meilleur de la période, écart = meilleur moins départ ; négatives, partielles et « 6+3+2 » comme dans les records ; « Par nombre de reps » = `hcRepBest` (N reps ou plus) ; radar : une série compte une fois par zone ; « Force estimée » écrit pour lesté et assisté ; recherche environ six fois plus rapide avec 300 exercices.

## 31/12/2026 — Accueil : corrections du lot 3 après relecture (branche `claude/accueil-3-corrections`, **en ligne**, version `1798694040`)
- **Contrôle de la Coordination** : relu par un autre agent (22 points, tous corrigés), puis corrections relues. Tests : accueil 88 + 57 + 62 + 114 + 96, mode 52, stats 102, frigo 281, profil 101, réglages 99, couleurs 38, pendant 123, fin de séance 117, noms 56, repos 17, semaine 42, langues 48, scénarios 83/83, hors ligne. Questions de l'eau renumérotées Q105 et Q106 (Q103 était déjà pris).
- **Cloche** : absente quand il n'y a rien à voir ; les aliments déjà vus ne cachent plus les suivants ; un aliment vu à l'avance revient le jour où il faut le finir ; 44 px à toucher.
- **Déplacer une séance** : proposé seulement si l'Accueil proposera vraiment la séance au jour annoncé (programme dans l'ordre, un jour libre, sans sauter par-dessus une autre séance). Pas en jours fixes.
- **Bulle d'un jour** : la séance prévue ouvre ses exercices ; aujourd'hui dit la séance prévue ou en cours ; un repas déjà prévu se voit ; « Voir le Journal » quand aucun repas n'est noté ; Échap la ferme. Après un repas ajouté à un autre jour, Nutrition s'ouvre sur aujourd'hui.
- **Stats** : le poids n'est plus jamais inventé et suit l'unité du corps ; l'eau s'écrit 0,25 L ou 0,75 L ; « Rangement d'origine » ; Nutrition seule a son propre rangement ; glisser reste visible et ignore un deuxième doigt.
- **Pour les autres domaines** : `theme.js`, l'Accueil attend aussi la fin d'un glissement (`S.dragging`) avant de se redessiner. `teststats.py` suit la ligne « Santé » des Réglages.

## 31/12/2026 — Accueil : nouvel accueil, lot 3 (branche `claude/accueil-2`, **en ligne**, version `1798694040`)
- **La cloche** : elle ne s'ouvre que si on la touche ; « À voir » liste les aliments à finir vite (si l'alerte du frigo est activée) et la séance pas faite. Le chiffre rouge part dès qu'on l'ouvre ; une ligne touchée ouvre sa page et disparaît partout (gardé dans le Store, synchro). Les autres domaines peuvent y ajouter leurs lignes (`homeBellMore`).
- **Toucher un jour** : une bulle sous le jour, deux boutons au plus. Jour passé : séances, sports, repas ; « Ajouter un repas » (feuille d'ajout sur ce jour), « Modifier la séance ». Rien de noté : « Rien de noté ce jour-là. », sans reproche. Jour à venir : séance prévue, objectif ; « Déplacer la séance » (puis « Jambes passe à dimanche », Annuler), « Prévoir un repas ». Un jour déjà pris est refusé.
- **Les stats** : pas, calories brûlées, eau au départ ; chaque case ouvre sa feuille ; « Mettre une autre stat à la place » ; page Stats du jour : « Sur ton accueil » / « Les autres », glisser ou Monter / Descendre. **L'eau** est nouvelle (+ 250 ml, + 500 ml, Annuler le dernier, 2 L).
- Corrigé en passant : « Toutes mes stats » laissait la feuille ouverte. Dans l'app iPhone, la ligne des repas d'un autre jour n'ouvre plus le Journal natif (il s'ouvrirait sur aujourd'hui).
- **Tests** : testaccueil4 (nouveau), anciens tests de l'Accueil, du mode et des stats mis au nouveau comportement. Textes en anglais, espagnol, allemand, italien et portugais. Changé pour les autres : rien hors de `accueil.js`, `theme.css`, les dictionnaires et les tests de l'Accueil, du mode et des stats.

## 31/12/2026 — Muscu : fin de séance, rangement lot C (branche `claude/rangement-c`, **en ligne**, version `1798701488`)
- **Contrôle de la Coordination** : corrections relues ; une séance faite de bout en bout (enregistrée à « Terminer », « Annuler » rend toutes les séries, rien de perdu au rechargement). Tests : scénarios 83/83, pendant 123, fin de séance 121, souvenirs 86, cartes 87, records 64, historique 28, modifier une séance 133, profil 145 + 98, accueil 88 + 62 + 114 + 96, rangement 91, réglages 99, langues 48, hors ligne. **Correction** : la publication `1798699262` (lots A et B) est partie avec 6 contrôles rouges pas vus (5 dans `testprofilpage`, 1 dans `testaccueil`) ; ils attendaient l'ancien rangement, l'app n'était pas cassée ; tests mis à jour et verts. Avec cette publication : les pages ouvertes depuis le profil allument l'onglet d'où l'on vient.
- **« Ta séance »** après « Terminer » : trois photos au plus, un petit mot, les records, ce qu'il restait, « Continuer ». Puis « Bien joué ! » avec la carte seule, Partager et Terminé.
- **Vie privée** : photos et mot restent sur le téléphone, avec la séance ; le lieu caché des photos est retiré ; « Supprimer mon compte » en effaçant l'appareil les efface aussi, et supprimer une séance efface ses photos une fois « Annuler » passé.
- **Après la relecture séparée** : C1 à C8 corrigés (photo perdue si l'écran se redessine, mise à jour au mauvais moment, messages, effacement, image partagée), chacun avec sa vérification. Pour les autres : supprimer une séance passe toujours par `Store.del`.
- **Rien de perdu** : la séance est enregistrée avant l'écran ; téléphone plein, seule la photo manque ; les anciennes photos de la carte sont montrées avec leur séance.
- **Pour les autres domaines** : `S.fin.step` dit l'écran montré ; un test qui touche « Partager » ou « Terminé » passe d'abord par « Continuer » (`ACT.finNext()`). Détails : `docs/domaines/muscu.md` § 49.

## 31/12/2026 — Rangement, lot E : les groupes (branche `claude/profil-communaute`, **pas en ligne**, Amis reste fermé)
- **Onglet Groupes** : la liste de mes groupes et des invitations (Rejoindre / Non, le refus n'est jamais annoncé), « Créer un groupe », « J'ai un code de groupe ». Vide : un seul grand bouton.
- **Créer** : un nom, une couleur (8), des amis à cocher. Rien d'autre à choisir.
- **Inviter** (responsable) : QR code, lien ou code de 6 lettres, qui marchent 7 jours et peuvent être changés (l'ancien ne marche plus). Avant d'entrer, on voit qui invite, combien ils sont, ce que le groupe verra (ses séances, s'il vient) et ce qu'il ne verra jamais (poids, calories, photos).
- **Page du groupe** : vide, « Vous êtes N. On fait quoi ? » avec Se retrouver et Lancer un défi. Ensuite : le rendez-vous, le défi, les phrases, les séances de la semaine de chacun.
- **Se retrouver** : jour, heure, séance, lieu écrit à la main (jamais de position), chaque semaine si on veut (la semaine suivante, les réponses repartent de zéro). Je viens / Peut-être / Non, « Qui vient ? ».
- **Défis du groupe** : 12 séances ensemble (proposé selon le nombre), chacun 3 fois par semaine, noter ses repas 5 jours, le plus de séances, « Créer le mien » ; 1 semaine / 2 semaines / 1 mois ; ensemble ou chacun pour soi ; le jour du début. Chacun dit s'il est partant ; celui qui ne répond pas n'est pas compté ; une séance par jour au plus, dès 10 minutes. Réussi : la fête et « On remet ça » ; manqué : « tout près » et « Essayer avec 10 », sans punir. Sortir du défi ne fait pas quitter le groupe ; seul un responsable l'arrête pour tous. La fin de séance dit en une ligne qu'elle compte pour le groupe.
- **Phrases toutes prêtes** (Vuthy, 29/12 : A) : J'arrive, 10 min de retard, Je suis là, Bravo !, Bon courage !, On remet ça ? Un toucher, le groupe est prévenu. Pas de texte libre ni de message privé.
- **⋯** : membres (en faire un responsable, retirer sans prévenir, annuler une invitation, signaler ou bloquer), notifications (couper ce soir, 1 semaine, toujours, sans que le groupe le sache), ce que le groupe voit de moi, inviter, nom et couleur, signaler le groupe, quitter (on garde ses séances ; le dernier responsable choisit qui prend la suite), supprimer (responsable, avec ce qui est perdu ; aucune séance effacée).
- **Pas encore** : « le plus gros progrès sur un exercice » (il faudrait partager les charges), le rappel 1 h avant (notifications du téléphone), les réglages de notification par type et par groupe (un seul réglage « groupes » + la sourdine du groupe), les 13-17 ans (Amis n'est pas ouvert aux mineurs), les traductions (comme tout Amis, au moment de l'ouvrir).
- **SQL** : `dev/migrations/2026-12-31-amis-groupes.sql`, aussi à la fin de `dev/schema.sql` (jamais appliqué sur le vrai serveur). Tests sur une base d'essai seulement.

## 31/12/2026 — Rangement, lot D : la Communauté adaptée (branche `claude/profil-communaute`, **pas en ligne**, Amis reste fermé)
- **Onglet Amis = le fil** : une grande carte par publication d'un ami (grande photo, ou ses muscles travaillés s'il n'y a pas de photo), le titre, « Copier » et 👏. Mes amis en une rangée au-dessus ; la semaine de chacun en images est gardée sur la page de l'ami.
- **Copier** : un seul bouton, « Ajuster » (Pro) ne s'affiche pas. Un appui : on reste dans la Communauté, « ✓ Copiée », une pastille sur l'onglet Séance (ou Nutrition pour un repas, une recette, une diète), et la séance attend sous « Prochaine séance ». Une publication ouverte montre son détail et « Copier » en bas.
- **Qui peut voir** : Moi seul, Amis, Tout le monde (grisé, « plus tard »). La base refuse « tout le monde » (`fr_shares_vis_ok`).
- **Défis** : une séance compte à partir de 10 minutes. Le défi commence le jour de celui qui accepte (heure du téléphone) : plus de « encore 6 jours » entre minuit et 1 h.
- **SQL** : `dev/migrations/2026-12-30-amis-communaute.sql` et `dev/schema.sql` mis à jour (jamais appliqué sur le vrai serveur). Tests sur une base d'essai seulement.

## 31/12/2026 — Muscu et Langues : noms complets des exercices et ordre des résultats, lot 1 (branche `claude/noms-exercices`, **en ligne**, version `1798683427`)
- **Contrôle de la Coordination** : les 1 673 exercices comparés entre la version en ligne et la nouvelle : aucun identifiant perdu, aucune catégorie ni aucun muscle changés, seulement les noms.
- **Noms** : « Développé couché (haltères) » partout, le matériel entre parenthèses, dans les 8 langues. Plus de nom court seul (« Assis », « Haltères ») ni de « variante de … ». Noms changés : français 293, anglais 576, espagnol 571 (Mexique 575), allemand 352, italien 289, portugais 286.
- **Recherche** : 116 recherches comparées, 76 bonnes avant, 115 après (la dernière est une erreur de la liste d'essai). Une seule ligne par exercice. Même ordre sur le web et l'iPhone (328 listes comparées).
- **Inchangé** : identifiants, historique, records, programmes, noms donnés par la personne, calculs. Anciens noms toujours trouvés, et reconnus à l'import.
- **Pour les autres domaines** : le nom affiché vient de `getEx(id).name` ; un calcul qui lit le matériel dans le nom utilise `exNomCalc`. Détails : `docs/domaines/muscu.md` § 48.
## 31/12/2026 — Accueil : nouvel accueil, lot 3 (branche `claude/accueil-2`, **prêt, à vérifier**)
- **La cloche** : elle ne s'ouvre que si on la touche ; « À voir » liste les aliments à finir vite (si l'alerte du frigo est activée) et la séance pas faite. Le chiffre rouge part dès qu'on l'ouvre ; une ligne touchée ouvre sa page et disparaît partout (gardé dans le Store, synchro). Les autres domaines peuvent y ajouter leurs lignes (`homeBellMore`).
- **Toucher un jour** : une bulle sous le jour, deux boutons au plus. Jour passé : séances, sports, repas ; « Ajouter un repas » (feuille d'ajout sur ce jour), « Modifier la séance ». Rien de noté : « Rien de noté ce jour-là. », sans reproche. Jour à venir : séance prévue, objectif ; « Déplacer la séance » (puis « Jambes passe à dimanche », Annuler), « Prévoir un repas ». Un jour déjà pris est refusé.
- **Les stats** : pas, calories brûlées, eau au départ ; chaque case ouvre sa feuille ; « Mettre une autre stat à la place » ; page Stats du jour : « Sur ton accueil » / « Les autres », glisser ou Monter / Descendre. **L'eau** est nouvelle (+ 250 ml, + 500 ml, Annuler le dernier, 2 L).
- Corrigé en passant : « Toutes mes stats » laissait la feuille ouverte. Dans l'app iPhone, la ligne des repas d'un autre jour n'ouvre plus le Journal natif (il s'ouvrirait sur aujourd'hui).
- **Tests** : testaccueil4 (nouveau), anciens tests de l'Accueil, du mode et des stats mis au nouveau comportement. Textes en anglais, espagnol, allemand, italien et portugais. Changé pour les autres : rien hors de `accueil.js`, `theme.css`, les dictionnaires et les tests de l'Accueil, du mode et des stats.

## 31/12/2026 — Accueil : nouvel accueil, lot 2 (branche `claude/accueil-2`, **en ligne**, version `1798680835`)
- **Contrôle de la Coordination** : code relu, séance faite depuis la carte de l'Accueil. Corrigé avant la publication : Kettle annonçait une charge différente de celle de la séance (il lit maintenant la même proposition). `testaccueilc.py` ne dépend plus de l'heure. Tests : accueil 62 + 57 + 88 + 95, pendant 123, mode 51, fin de séance 117, langues 48, scénarios 83/83, hors ligne.
- **La série à cocher depuis l'Accueil** : pendant une séance, la carte montre la série à faire et ✓ ; elle passe par `svCur` et `svLog` de l'onglet Séance (une seule séance, rien de recopié). Repos avec « Passer », − et + puis « Valider », exercice fini et « Continuer », tout fait et « Terminer », séance libre. Trois points : « Changer de séance ».
- **Kettle** sur la carte dont il parle, phrases des maquettes, le toucher ouvre le coach ; l'icône du coach part seulement quand il est là. Textes en anglais, espagnol, allemand, italien et portugais.
- **Tests** : testaccueil3 59/59 (dont fermer et rouvrir, hors ligne, la même séance dans l'onglet Séance, et par-dessus la branche `claude/seance-reglages` de Muscu), testaccueil2 57, testaccueil 88, testaccueilc 95, testprofilonglet 101, testcouleurs 38. Changé pour les autres : rien hors de `accueil.js`, `theme.css`, les dictionnaires et les tests de l'Accueil.

## 31/12/2026 — Muscu : la séance et les réglages, lot 4 sur 8, pendant la séance (branche `claude/seance-reglages`, **en ligne**, version `1798678145`)
- **Contrôle de la Coordination** : code relu, séance faite en entier (30 minutes, plus tard, carnet, 10 minutes, page rechargée, fin sans internet : rien de perdu), aussi en portugais et en allemand sur un petit écran. Corrigé avant la publication : « Moins de temps » ne s'ouvrait plus depuis le nouvel accueil ; la bulle « Nouveau record » restait en français dans les autres langues ; 107 textes portugais ajoutés et 12 traductions corrigées.
- **Tests** : pendant 123, fin de séance 117, séance 63, look 81, modifier 133, accueil 57 + 88 + 95, réglages 99, profil 101, programmes 85, recherche 45, clavier 42, langues 48, scénarios 83/83. Sur un PC chargé, `testscenarios` et `testaccueilc` échouent parce que la 3D est dessinée par le processeur : les lancer seuls, ou avec la carte graphique (`--use-angle=d3d11`).
- **« C'est pris ? »** en haut du menu ⋯ : Faire plus tard, Prendre des haltères (charge déjà calculée), Autre exercice (quatre idées faisables sur place). Aussi pendant le repos, par les trois points de la barre ; « Annuler » n'arrête pas le repos.
- **« Juste aujourd'hui »** : étiquette dorée après un remplacement ; on la touche pour choisir Toujours ou remettre l'exercice d'avant.
- **Petit carnet** : réglages de la machine (par lieu) et note au même endroit, point jaune s'il y a quelque chose.
- **« La prochaine fois 62,5 kg »** quand c'est gagné, puis la petite flèche dans les cases. **Repos en grand**, avec « Juste pour aujourd'hui ».
- **Moins de temps** : on touche la durée avant de partir. **Finir en 10 minutes** : dans « On s'arrête là ? ». Les exercices reportés restent dans la séance, avec « Remettre ».
- **Exercices gardés**, seulement si on l'a demandé : une ligne le soir, le personnage le lendemain, puis à la fin de la séance choisie.
- **Pour les autres domaines** : l'accueil gagne seulement ces petites cartes, posées par `pendant.js` autour de `homeSeaHTML` ; rien n'est déplacé. Nouveau document synchronisé : `carnet`.
- **Déplacé, rien de retiré** : l'ancien menu ⋯ est en deux étages (« Ordre, repos, superset »). Détails et tests : `docs/domaines/muscu.md` § 47.

## 31/12/2026 — Accueil : nouvel accueil, lot 1 (branche `claude/accueil-2`, **en ligne**, version `1798674112`)
- **Contrôle de la Coordination** : code relu, écran comparé aux maquettes dans 7 langues et 3 modes. Deux défauts corrigés avant la publication : la liste des exercices n'affichait jamais les répétitions (« 3 séries » au lieu de « 3 × 10 ») ; les initiales P, G, L restaient françaises (en portugais, « G » veut dire lipides). 17 textes portugais ajoutés et relus par Langues ; « balanço » remplacé par « check-in » dans 13 textes.
- **Tests** : testaccueil2 57, testaccueil 88, testaccueilc 95, testmode, testprofilonglet 101, testfinseance 117, testpagereglages 99, testfrigo 281, testallergies 247, langues 48, scénarios 83/83. `teststats` s'arrête sur l'ancienne carte « Santé » du Profil (déjà avant ce lot).
- **De haut en bas** : la semaine fine (plus de légende), la carte nutrition (kcal restantes, anneau en couleurs, barres P G L qu'on touche pour le détail, icônes ajouter, scanner, photo), la carte séance (prévue, en cours, faite, pas faite, repos avec « Bouger », aucun programme), les raccourcis Rang · Amis · Courses, Stats du jour (crayon), « à finir vite » + l'ami, « Pour toi », Ta semaine, les records. Le tout premier jour : une carte de bienvenue.
- **Retiré** (accord de Vuthy du 29/12) : « Explorer l'app », la Communauté (devenue la ligne de l'ami), l'icône Profil en haut, « Prochain repas » pour tous (seulement le plat prévu d'une diète).
- **Pour les autres domaines** : en mode Nutrition seule ou Muscu seule, `navTabsHTML` retire l'onglet de l'autre partie (règle du 29/12, remplace celle du 05/12). `homeSeaHTML` garde son nom (`finseance.js` y ajoute « c'est fait ! »). Les tests qui ouvraient le Profil par l'icône de l'Accueil passent par la barre (`testnut2.py`, `testsaisie.py`).

## 30/12/2026 — Langues : le portugais du Brésil (branche `claude/langues-3`, **en ligne**, version `1798671601`)
- **Portugais du Brésil complet** : 6 216 textes d'écran et 19 255 aliments, exercices et consignes. 8 langues proposées. Un téléphone réglé en portugais du Portugal reçoit pour l'instant la version du Brésil.
- **Allergies** : 557 mots tapés à la main (plats brésiliens compris : coxinha, pão de queijo, moqueca, paçoca…), pluriels portugais lus (camarões, pães, pastéis). Aucune alerte perdue sur 1 493 noms traduits et sur les 4 bases d'aliments.
- **Langues déjà en ligne, complétées** : aide aux tractions, « meilleurs de l'année », douleur déclarée il y a…, carte de séance. Erreur de sens corrigée en 4 langues : « Pas saisis à la main » (les pas comptés) disait « non saisis à la main ».
- **Tests** : `testrecherche.py` et `testallergies.py` ont leurs cas portugais.
- **Contrôle de la Coordination** : aucun texte manquant, aucune variable cassée, échantillon relu, cinq onglets ouverts sans français ni débordement, 16 aliments tapés en portugais avec les bonnes alertes. Même publication : le frigo indique « Réglages › Nutrition › Frigo ».
- **Reste** : relecture par une personne du Brésil (V553), portugais du Portugal, puis néerlandais, polonais, suédois, turc.

## 30/12/2026 — Nutrition : dernières alertes d'allergie, et documents du projet (**en ligne**, version `1798669063`)
- **Alertes ajoutées** : chocolat blanc et chocolat chaud, mozza, St Nectaire, cheese-burger (lait) ; mac & cheese, boulghour, pastilla, ale (gluten) ; mousse au chocolat (œufs, pas la végétale) ; bûche de Noël, cornes de gazelle, fritto misto. Un poisson garde son alerte même si sa marque contient un mot de coquillage. Aucun calcul de calories ni de macros touché.
- **Contrôle** : 0 alerte perdue sur toute la base (25 réglages langue × pays, session Nutrition) ; la Coordination a comparé la version en ligne et la nouvelle avec ses propres exemples.
- **Texte** : le réglage des protéines renvoie à « Réglages › Nutrition ». **Ensuite** (`correctif/textes-reglages`, en ligne avec le portugais) : `dev/src/frigovue.js` dit « Réglages › Nutrition › Frigo » ; `dev/testprofilnut.py` passe par la ligne « Mon profil nutrition » du Profil, sous « Objectif » (60 OK).
- **Consigne** : « lis `claude/xxx.md` » veut dire `.private/claude-projet/xxx.md` (voir `CLAUDE.md`).
- **Commencé** : noms des exercices et ordre des résultats dans toutes les langues (branche `claude/noms-exercices`, Muscu et Langues, après le lot 4 de la séance).

## 29/12/2026 — Muscu : la séance et les réglages, lot 3 sur 8, les réglages (**en ligne**, version `1798519230`)
- **Une page Réglages**, ouverte par la roue en haut de l'onglet Profil (Moi, Progrès, Communauté), avec une recherche. Chaque changement s'enregistre seul et peut s'annuler ; un petit i explique ce qui n'est pas évident. Le Profil est plus court.
- **Nouveau** : repos Court, Normal ou Long ; « Il part quand je coche » ; Silencieux, Simple ou Guidé pour les sons ; vibration de fin de repos à part ; relances espacées, qu'on peut arrêter par un appui long.
- **Pour les autres domaines** : les réglages de nutrition, de sons, de notifications et de compte sont maintenant dans `dev/src/reglages.js` (`RG_PAGES`). Écrire « Réglages › … » et plus « Profil › … » dans les textes ; ouvrir une page avec `rgGo('nutrition')`. Le calcul des calories n'a pas changé.
- **Retiré** : « Jamais de pub ni de promo », l'aperçu animé du décompte, le bouton ▶ d'une sonnerie. Détails, tests et ce qui n'est pas encore montré : `docs/domaines/muscu.md` § 46.
- **Contrôle avant publication**, corrigé ensuite (`2862b66`) : « Bilan de la semaine » plantait depuis le Profil ; Smith « Je ne sais pas » ne s'enregistrait pas ; un résultat de recherche pouvait rester fermé ; annuler un changement d'unité ; poids en livres. Calories, repos, barres, unités, sons et notifications déjà réglés : comparés à la version d'avant, identiques. Pas encore essayé sur un téléphone.

## 29/12/2026 — Muscu : le clavier de la séance valide la série, le RIR est éteint au départ (**en ligne**, version `1798514994`)
- **Clavier** (demande de Vuthy) : la touche du bas est → tant qu'il reste une case, ✓ sur la dernière (elle note la série, comme le ✓ de la ligne), puis ↓ vers la série suivante. Le clavier reste ouvert. Superset : tour par tour. « Modifier » une vieille séance garde →. Deux touchers rapides ne notent ni ne sautent rien. Bouton « Baisser le clavier » redessiné.
- **RIR** : éteint au départ. L'ancienne clé `rir`, recopiée dans les programmes sans choix de la personne, n'est plus lue ; `rirOn` n'est écrite que si on l'allume. Les RIR déjà notés restent.
- **Stockage plein** : le bilan dit « Pas encore enregistrée » avec « Réessayer », jamais « Séance enregistrée ».
- **Deux appareils** : si l'autre a changé la séance finie, cocher « Ce qu'il restait » ne l'écrase plus, et l'app le dit.
- **Tests** : `dev/testclavier.py` (42 contrôles). App : types et règles de code vérifiés, pas encore essayée sur un téléphone.

## 29/12/2026 — Le Profil devient un onglet, et l'accès aux rangs (lots 1 et 2 sur 4, **en ligne**, version `1798512590`)
- **Barre du bas** : Accueil, Nutrition, Séance, Explorer, Profil. Progrès est maintenant une partie du Profil, sans rien perdre (Corps, Exercices, Séances).
- **Moi** : la semaine sur une ligne (la toucher ouvre le mois : séances, repas notés, records), la bonne nouvelle de la semaine, puis tout le Profil d'avant. **Communauté** : « arrive bientôt », Amis reste éteint.
- **Rangs** : pages « Mon rang » et « Tous les rangs » avec les sept blasons provisoires (337 Ko, chargés seulement à l'ouverture, gardés hors ligne). Rien n'est calculé : « Les rangs arrivent bientôt ». On peut les cacher.
- **Contrôle avant publication** (par un autre agent), corrigé ensuite (`b850b85`) : un repas prévu s'affichait comme noté ; les allergies n'étaient plus atteignables en « Muscu » seule (lien discret en bas du Journal et de la Cuisine) ; le mois s'arrêtait à la première séance ; geste retour ; et 6 petits points.
- **Reste** : le profil en espagnol déborde un peu à 320 px (déjà le cas avant) ; foot et padel absents de la semaine du Profil (V522). Choix à valider : V520 à V537. Lots 3 et 4 après les lots 2 et 3 de la séance ; accord de Vuthy obligatoire avant la vraie base et avant d'ouvrir Amis.
- **Code** : `dev/src/profilonglet.js`, `dev/src/rangs.js`, blasons dans `mobile/assets/rangs/`, test `dev/testprofilonglet.py` (97 contrôles).

## 29/12/2026 — Muscu : la séance et les réglages, lot 2 sur 8, la fin de la séance (**en ligne**, version `1798511795`)
- **Règle** : la séance est enregistrée dès qu'on touche « Terminer », avant d'afficher le bilan, même si l'appli est quittée ou sans réseau. « Séance enregistrée · Annuler » reste 10 secondes et remet tout comme avant (séries, notes, chiffres tapés, records, calories, programme, profil), sans doublon.
- **Une seule petite fenêtre** : « On s'arrête là ? » s'il reste des exercices ; « Déjà fini ? » à la place avant 5 minutes ou avec une seule série (Continuer, Terminer quand même, Effacer avec « Annuler » 5 secondes) ; aucune s'il ne reste rien. « Séance oubliée ? » au retour après 3 h sans série (Terminer à l'heure de la dernière série, Changer l'heure, Je m'entraîne encore).
- **Bilan « Bien joué ! »** : la carte ouverte tout de suite, deux petits ronds dessus (ma photo ; Ma photo, Couleur, Noir et blanc), « Ce qu'il restait » fermé et sans rien de coché, Partager (le partage du téléphone, directement), Terminé (retour à l'accueil). Sur l'accueil : la carte « …, c'est fait ! » avec « Corriger ».
- **Pendant la séance** : la barre « Tout est fait » ; le personnage voit les séries laissées vides (« Séries 2 et 3 faites ? · Cocher », une fois par exercice).
- **Pour les autres domaines** : le moteur est `dev/src/finseance.js` ; l'app iPhone l'appelle par `FSX` (pont `fsAsk`, `fsGo`, `fsTog`, `fsUndo`…). Le bilan ne sait rien du type de séance : les autres sports pourront le reprendre. Le nom écrit sur la carte est à un seul endroit (`CARTE_NOM`, `mobile/src/data/carte-couverture.ts`). Les textes de la carte sont traduits avant le dessin (`crLangue`). Les deux images du personnage sont provisoires (`mobile/assets/kettle/`, 47 Ko ; `dev/tools/kettle_sync.py` pour le web, 63 Ko).
- **Retiré ou replié** : la fenêtre « Terminer la séance ? » avec ses cases cochées d'avance, la fenêtre « N séries pas faites » (trois choix), la pochette à ouvrir sur le bilan, les trois chiffres sous la carte (ils sont sur la carte), la page « Partager » entre le bilan et le partage (elle reste ouverte depuis ⋯ d'une séance et « Mes cartes »). « Finir en 10 minutes » n'est pas montré avant le lot 4.
- **Tests** : `dev/testfinseance.py` (112 contrôles), `testcartes`, `testseance2`, `testscenarios`, `testlook` adaptés. App : types et règles de code vérifiés, écrans vus sur le téléphone Android virtuel en clair et en sombre ; **pas encore vue sur un iPhone**.
- **Trouvé et corrigé pendant les essais** : sur Android, les cases du bilan ne répondaient pas ; « Cocher » et « Je les ai faites » notaient un chiffre énorme sans demander ; un message bloquait le bouton « Terminer » quelques secondes après « Annuler ».
- **Ajouté** : `expo-sharing` (Android seulement, 659 Ko de sources) ; `package-lock.json` monte aussi deux outils de compilation d'Expo d'un cran. Aucun réglage iPhone changé.
- **Contrôle avant publication** (par un autre agent) : aucune séance ni série perdue (app fermée d'un coup, hors ligne, stockage plein, minuit, séance oubliée, deux onglets). Corrigé ensuite (`61c283a`) : deux touchers rapides sur « Terminer » rouvraient la séance ; « Changer l'heure » avant la dernière série donnait l'heure de maintenant ; les messages du bilan ne s'affichaient pas. Nouveau test `dev/testdoubletoucher.py` (59 contrôles).
- **Reste à corriger** : quelques textes en français sur la carte dans les autres langues ; « Séance enregistrée » écrit alors que le stockage est plein ; une case de « Ce qu'il restait » cochée peut écraser un changement fait sur un autre appareil.
- **Corrigé à part (étape 1)** : 6 textes de la séance restés en français dans les autres langues.

## 29/12/2026 — Allergies : les alertes qui manquaient (branche `correctif/allergies-manquantes`, en ligne, version `1798505673`)
- **Avant** : beaucoup d'aliments ne disaient rien alors qu'ils contiennent un allergène, déjà dans la version en ligne. Quatre causes, dans les 5 langues, web et iPhone (même code) :
  1. **La ponctuation** : « Courge, spaghetti et pesto » passait pour une courge spaghetti. Une exception ne saute plus par-dessus une virgule, une parenthèse ou un tiret (`pnNormP`).
  2. **Les plats** dont l'allergène n'est pas dans le nom : panko, breadcrumbs, empanado, tiramisu, crêpe, nuggets, croque-monsieur, sauce soja, crème brûlée, frangipane, houmos… (`RECETTES`, `profilnut.js`).
  3. **Le pluriel** : « Camembert » alertait, « Camemberts » non. Le nom est lu aussi au singulier (`pnAuSing`).
  4. **Les noms tapés seuls** : Mimolette, Emmenthal, Capelan, Boudoirs… n'alertaient que sous le nom exact de la base.
- **Boisson végétale sans autre précision** (« bebida vegetal », « latte vegetale », « Pflanzendrink ») : gluten, soja et fruits à coque, faute de savoir. Avec la plante écrite, seulement elle.
- **Sans fausse alerte évitable** : un plat annoncé végane, sans lait, sans œuf ou sans gluten n'alerte pas à cause de sa recette ; « Riz soufflé », « Sucre glace », « Steak haché (hamburguesa) », « Tortitas de arroz » ne disent rien de plus.
- **Aucune alerte perdue sur nos bases** : les listes d'avant sont gardées à part (`.av`) et toujours lues en plus. Contrôle : 5 langues × 5 bases d'aliments, nom par nom contre la version en ligne, et 41 000 noms fabriqués au hasard : 0 perdue. Les alertes ajoutées sur les noms des bases ont été relues une par une.
- **Étiquette de forme inattendue** (un texte ou un nombre au lieu d'une liste) : dernier endroit protégé, « Ma semaine » (`moteur.js`) ; la recherche l'était depuis le 28/12.
- **Tests** : `testallergies.py` 214 contrôles (108 avant), écrits aussi pour les 5 langues ; ils échouent sur la version en ligne. `testmoteur.mjs` lit les nouvelles fonctions.
- **Laissé, faute d'être sûr** : vinaigrette, tapenade, nem, boulettes, falafel, corn flakes, cidre, paella, moussaka… Pas encore vu sur un iPhone.

## 29/12/2026 — Organisation : ne plus attendre « publie », Astra pas utilisé (consignes)
- **Décision de Vuthy (28 et 29/12)** : un travail fini, testé et vérifié par un autre agent se publie sans l'attendre, puis on lui montre. Astra ne sert pas pour l'instant : il dira lui-même quand.
- **Consignes mises d'accord** : `CLAUDE.md` (règle 3, Astra), `docs/regles.md`, `docs/checklist-securite.md`, skills `publier`, `livrer` et `revue-memoire`, agent `memoire`. L'app ne change pas.

## 28/12/2026 — Publication : alertes d'allergie d'un produit scanné, et nouveau look de la séance (version `1798498190`)
- **Accord** : Vuthy, 28/12 à 23 h 48, après images avant / après et écrans à côté des maquettes. Contenu : `correctif/etiquette-scan` jusqu'à `be3ab7c` (contient `correctif/creme-sesame`) et `claude/seance-reglages` jusqu'à `836c2b1` ; `main` d'avant : `425189c`.
- **Allergies** : l'alerte se voit sur la fiche dès le scan, avant « Ajouter », et dans la liste après une photo ; l'étiquette d'un produit scanné suit le journal, les récents, les favoris, le frigo et les copies ; les régimes et « Je ne mange pas » lisent l'étiquette. « Crème de sésame » seule n'alerte plus pour le lait ; l'alerte sésame reste.
- **Séance, lot 1 sur 8** : une seule liste de couleurs, bulles et reliefs, une seule série « en cours », barre de repos en grand, superset dans une seule carte. Sur l'iPhone, visible à la prochaine installation depuis le Mac.
- **Contrôles sur les deux réunis** : 20 séries de tests, 1 536 vérifications, 0 échec ; onglets ouverts sans erreur ; démarrage sans réseau. Allergies vérifiées par deux agents : 1 320 étapes d'un produit scanné, 0 alerte perdue.
- **Fausses alertes par prudence, à affiner** : deux produits de même nom et même marque avec des codes-barres différents ; un aliment fait maison du même nom qu'un produit étiqueté ; deux photos sans nom lu.
- **Pas vérifié** : un vrai iPhone, une vraie lecture de photo, la vraie base de produits en ligne (réponses simulées). `testpwa` et `testnav` ne marchent plus (anciens dossiers) : à refaire.
- **Règle nouvelle (Vuthy, 28/12)** : ne plus attendre son « publie ». Un travail fini, testé et vérifié se publie, puis il corrige après s'il le veut. Le reste ne change pas : rien de payant, aucune suppression, aucune donnée personnelle dans le dépôt.

## 28/12/2026 — Allergies : l'étiquette d'un produit scanné suit partout (branche `correctif/etiquette-scan`, en ligne, version `1798498190`)
- **Avant** : une fois noté au journal, un produit scanné perdait son étiquette ; revenu en « récent », il n'alertait plus si son nom ne disait rien. « Je ne mange pas » et les régimes ne lisaient jamais l'étiquette.
- **Maintenant** : l'étiquette suit la ligne du journal, les récents, les favoris (web et iPhone) et « Ajouter à mes aliments » (`foodAl`, `core.js`). Une ligne d'avant la retrouve dans « Mes aliments » (même nom, même marque).
- **Lignes déjà notées** : aucune n'est réécrite. L'étiquette est relue à l'affichage dans « Mes aliments ». Produit effacé ou renommé depuis : rien à relire, l'alerte par le nom reste comme avant, « Crème de sésame » comprise.
- **Copies** : hier, un jour, un favori, une ligne modifiée, un produit sorti du frigo gardent l'étiquette. Synchro et sauvegarde : la ligne voyage entière. La version en ligne d'avant lit et recopie une telle ligne sans erreur. Partage d'un repas entre amis : pas encore dans l'app.
- **Régimes et aliments évités** : lait, œufs, poisson, crustacés et mollusques de l'étiquette comptent. L'étiquette ne dit rien de la viande, du porc, du miel ni de l'alcool : là, seul le nom compte.
- **Fiche refaite** (photo du produit, saisie, iPhone) : sans nouvelle étiquette, celle qu'on connaissait est gardée (même code-barres, ou même nom et même marque) ; une nouvelle la remplace (`saveMyFood`). Avant, la photo l'effaçait. Une étiquette de forme inattendue ne bloque plus la recherche.
- **Alerte visible avant « Ajouter »** : la fiche ouverte (scan, recherche, récent ; web et iPhone) et la liste à vérifier après une photo montrent la même alerte que la recherche, sous le nom (`pnFoodLine`, `quantity.tsx`). Avant, rien ne s'affichait juste après un scan. Aucun blocage, aucun nouveau texte. L'iPhone n'a pas de liste après photo.
- **Tests** : allergies 108, recherche 755, frigo 281, huile 137, accueil 87, ajout 85, scénarios 83, profil nutrition 60, données 45, langues 41, cuisine 30, règle de sécurité de la page 21 ; règles de l'iPhone 505. Alerte vue traduite en anglais, espagnol, allemand et italien. Pas encore vue sur un iPhone.
- Un aliment sans étiquette s'enregistre exactement comme avant. Posée sur `correctif/creme-sesame`. Touche le français : accord de Vuthy reçu (28/12 à 23 h 48).

## 28/12/2026 — Allergies : la crème de sésame seule n'alerte plus pour le lait (branche `correctif/creme-sesame`, en ligne, version `1798498190`)
- **Décision de Vuthy (28/12)** : « Crème de sésame » toute seule est du sésame broyé (tahini), sans lait : l'alerte lait et « je ne mange pas de produits laitiers » partent, l'alerte sésame reste. Même règle en anglais, espagnol et italien.
- **Gardé** : l'alerte lait dans un plat (« Tarte à la crème de sésame ») et quand l'étiquette d'un produit scanné annonce du lait.
- **Réparé après la 2e vérification** : l'étiquette « lait » d'un produit scanné annule l'exception partout (allergie, régime végétalien, produits laitiers, « lactose » ou « laitages » tapés), aussi quand le produit revient en « récent » : son étiquette est relue par son nom dans « Mes aliments ». Pas d'exception non plus si le nom ou la marque contient une autre écriture ou un emoji, ni pour une fiche de famille laitière.
- **Contrôle** : 4 langues, bases française et américaine, contre `claude/langues-3` : un seul nom change par langue, aucun aliment de la base française en français.
- **Tests** : allergies 85 (dont 10 parcours complets : scanner, noter, rechercher à nouveau), profil nutrition 60, recherche 755, frigo 281. Posée sur la version en ligne `1798487164`. Touche le français : accord de Vuthy reçu (28/12 à 23 h 48).

## 28/12/2026 — Publication : langues, prix et recherche plus justes (version `1798487164`)
- **Accord** : Vuthy, 28/12 : les langues se publient sans l'attendre, une fois vérifiées par deux agents différents. Contenu : `claude/langues-3` jusqu'à `c134f0e` ; la crème de sésame viendra à part (`correctif/creme-sesame`) ; `main` d'avant : `450ffe8`.
- **Nouveau** : prix écrits à la façon du pays, exemples des champs traduits, textes oubliés traduits, recherche plus juste (« pollo » donne le poulet), mots de porc étrangers reconnus en halal.
- **Allergies** : comparées à la version en ligne, 7 langues sur 4 bases. Français : 0 différence sur 12 300 noms. Ailleurs, les seules alertes en moins portent sur des aliments seuls (chou-rave, sarrasin, saindoux) ou sur le lait de soja, comme en français. Alertes ajoutées : pancakes, chocolat au lait, crèmes et pâtes à tartiner aux noisettes, boissons végétales.
- **Recherche** : le plat du même nom sort en premier dans chaque langue, pluriels compris. Une version de plus refusée pour ça (`5049ae7` : « focaccia » et « asiago » introuvables en tête).
- **Deux versions refusées avant pour les allergies** (`504c4a3`, `a090520`) : des plats y perdaient une vraie alerte (gluten sur « Spaghetti, squash », lait sur « Torta alla crema di sesamo »). Règle depuis : une fausse alerte ne se retire que pour le nom entier de l'aliment, jamais dans un plat.
- **Pas lancés** : tests de l'app iPhone ; `testprog` (ancien test, écran regardé à la main).

## 28/12/2026 — Langues : prix, exemples des champs, porc en halal (branche `claude/langues-3`, en ligne le 28/12, version `1798487164`)
- **Prix à la façon de la langue** (« $1.68 » au Mexique, « €1.68 » en anglais, « 1,68 MX$ » en allemand), en un seul endroit : `i18nTr` (`i18n.js`). Toute monnaie passe par les phrases en « € » des dictionnaires. En français, rien ne change.
- **Exemples des champs** traduits (`i18nAttrs`), jamais ce que la personne tape. Textes oubliés : « Micro-ondes », « Grille-pain », disques en livres, poids du corps, formulaire de préparation, ingrédients retirés du frigo.
- **Halal** : mots de porc étrangers reconnus (« Kassler », « Eisbein », « Leberwurst », « Butifarra », « Torreznos », « Strutto », « Carnitas »…). « Geflügelwurst » et « Rindersalami » gardent l'alerte : elles peuvent contenir du porc. Fausses alertes connues : « Jamón de pavo », « Turkey bacon ».
- **Recherche** : « pollo » donne le poulet, plus « Pollock », avec les aliments du Royaume-Uni.
- **Suite de la 2e vérification** : ligne d'un aliment avec alerte (lipides, « récent ») traduite, portion « Moyenne », « Poids du corps » des unités en italien, restauration ; « Mot pas reconnu » ne s'affiche plus pour un mot juste.
- **Alertes d'allergie, hors français** : fausses alertes retirées (« Colinabo », « Leche de soya », « Trigo sarraceno », « Spaghetti squash », « Soy milk », « Weinbergschnecken »…) ; en italien, « Toast », « Piadina », « Cuscus », « Capesante », « Noccioline », « Sarde » alertent. Comparé à `cd743d4` sur 2 bases (française, américaine) et 5 langues : français identique, seules des fausses alertes en moins.
- **« Je ne mange pas »** : le mot tapé se compare au nom traduit, sa traduction au nom français (« ajo » marquait 117 aliments par « ajouté », 10 maintenant). L'allemand garde la lecture large, à cause des mots collés.
- **Textes** : « hier », « fait hier », « fait aujourd'hui », « j / semaine », tour de taille du bilan ; phrases des infos manquantes sans faute d'accord.
- **Mots** : aïoli, sauce Worcestershire, salade grecque, xérès, porto, cava, pignons, pâte filo, crackers, choux à la crème, tzatziki et surimi reconnus dans leur langue ; « Süßlupinen » alerte aussi dans l'app en français et en anglais.
- **Contrôle du 2e agent sur `504c4a3`, corrigé** : un nom avec un signe entre deux mots (« Spaghetti, squash », « Zucca (spaghetti) ») garde son alerte ; hors français, chaque morceau du nom est aussi lu à part. La courge spaghetti est de nouveau signalée « gluten » en anglais et en italien, par prudence. « Crepa » alerte pour le gluten, même au sarrasin.
- **Règle des plats** (contrôle de `a090520`) : hors français, une fausse alerte ne se retire que si l'expression est le nom entier de l'aliment ou le nom exact d'une fiche (`PN_SEULS`, `profilnut.js`). Dans un plat, l'alerte reste (« Blinis de trigo sarraceno », « Turkey ham and cheese », « Torta alla crema di sesamo »). Seule exception : le lait de soja, comme en français. La crème de sésame alerte partout pour le lait, même seule, en attendant la décision de Vuthy.
- **`mots.json` : la 1re traduction compte pour les allergies.** Elle doit porter tous les allergènes ; les suivantes servent à la recherche. Alertes qui manquaient déjà en ligne, ajoutées : « Milk chocolate », « Pancakes », « Panqueques », « Pfannkuchen », crèmes et pâtes à tartiner aux noisettes, boissons végétales, « Custard », « Natillas » ; « Rehkeule » compte comme viande.
- **Recherche de plats typiques** : un nom affiché qui commence par le mot cherché passe devant toute traduction (« focaccia », « Bratwurst », « Leberkäse », « tarta »), pluriels allemands et italiens compris ; une traduction compte peu si le nom affiché ne contient pas le mot. Tous les mots de `mots.json` comparés à la version en ligne `450ffe8` (6 langues, 8 couples langue et base).
- **Recherche en anglais** : singulier et pluriel se valent (« apple » : « Apples, raw »), ordre égal ou meilleur qu'en ligne sur 37 mots.
- **Recherche en espagnol, allemand et italien** : le mot exact du nom affiché passe d'abord, et le mot traduit ne compte qu'en entier (« Milch » : du lait ; « Zucker », « harina », « helado », « té » : le bon aliment en premier avec la base française). Reste imparfait avec la base américaine : « agua » donne l'avocat, « sale » un lait pauvre en sel.
- **Alertes comparées à la version en ligne `450ffe8`** (7 langues, 4 bases, avec les mots de `mots.json`) : français identique sur les noms des bases ; ailleurs, seules des fausses alertes en moins.
- **Tests** : recherche 755, langues 41, allergies 70, profil nutrition 60, aliments 39, pays 111, frigo 281, noms du frigo 18, accueil 87, semaine 42, cuisine 30, bilan 42, salle 187, scénarios 83/83, `test_aliments` 135 454, `tsc` sans erreur. Pas lancés : tests de l'app iPhone.
- **Reste** : noms d'aliments encore en anglais dans les bases du Royaume-Uni et d'Allemagne, en espagnol et en italien.

## 28/12/2026 — Muscu : la séance et les réglages, lot 1 sur 8, le nouveau look (branche `claude/seance-reglages`, en ligne, version `1798498190`)
- **Demande** : Vuthy, 28/12 : coder en 8 lots la séance et les réglages décidés sur maquettes ; un rapport et un arrêt à la fin de chaque lot.
- **Lot 1** : une seule liste de couleurs pour la séance (`dev/src/look-seance.json`, copiée pour l'iPhone), bulles et reliefs, une seule série « en cours », barre de repos en grand avec « Ensuite : … », superset dans une seule carte tour par tour (repos en fin de tour), feuille « Superset avec… ».
- **Pour les autres domaines** : le look ne touche que l'onglet Séance (`body.svlook`) ; les données d'une séance ne changent pas. Les décisions du 28/12 sont dans `docs/questions-tranchees.md` (bloc Muscu).
- **Corrections du 28/12 au soir** (Vuthy : pas assez proche des maquettes) : carte « Prochaine séance » cerise, en-tête sans bande, pavé et barre de repos rapprochés des maquettes, flèches dessinées, vrais fondus sur l'iPhone (dégradé intégré à React Native). Chaque écran est comparé à sa maquette (`dev/tools/compare_look.py`).
- **Retouches du 28/12, 21 h 30** (8 petits écarts relevés face aux maquettes, web et iPhone) : carte « Prochaine séance » plus foncée en sombre et petits textes presque blancs ; dans un tour de superset, la ligne en cours garde des cases de la même taille et le nom tient sur deux lignes ; nom court dans les tours et dans « Ensuite : » (la partie avant « – », sauf si deux exercices du même superset auraient le même nom ; nom complet gardé sur la carte normale et pour les lecteurs d'écran) ; exercice au poids du corps sans lest : la case montre « PDC » (affichage seulement, la série garde 0 kg, pavé et volume inchangés ; « BW », « PC », « EG » dans les autres langues) ; feuille « Superset avec… » : fond assombri sans flou ; « 6 à 8 reps visées » ; durée de l'écran de séance arrondie vers le bas (9:31 → « 9 min »), la durée gardée et le bilan ne changent pas. Tests : `testlook.py` 81, `superset-tours.test.ts` 26.
- **Vu sur le téléphone virtuel Android (28/12, 22 h)** : l'écran de séance ne s'ouvrait pas sur Android (le menu « ⋯ » d'un exercice était un menu du système iPhone) ; sur Android, les mêmes choix s'ouvrent maintenant dans une feuille du bas (`menu-android.tsx`), l'iPhone garde son menu. Voile des feuilles étendu à tout l'écran ; « PRÉCÉDENT » tient sur une ligne à 360 points. Fondus, « Retirer » en glissant, ombres des touches et barre de repos contrôlés sur 12 écrans. Restent à faire pour Android, hors de ce lot : les écrans « Remplacer » et « Ajouter un exercice » et les fenêtres de choix du système iPhone.
- **Retouches iPhone du 28/12, 22 h 45** (6 écarts relevés par la Coordination) : la série en cours a ses chiffres pleins, comme le web (dans un exercice et dans un tour) ; la coche, le minuteur et le calendrier sont dessinés (`icones.tsx`, mêmes tracés que le web) au lieu des caractères du téléphone, et le minuteur de l'en-tête est plus grand ; la lueur sous « Commencer », « Terminer », « Relier » et autour des coches vertes est écrite en `boxShadow`, pareille sur iPhone et Android ; une nouvelle séance démarrée sans quitter l'écran repart de sa première ligne (`sxLast`, 1 contrôle) ; sur Android, la page web restée sous l'écran natif ne déborde plus (une bande se voyait au-dessus de la barre d'onglets).
- **Limite** : la partie iPhone n'a pas été vue sur un vrai iPhone. Détail : `docs/domaines/muscu.md` § 43.

## 28/12/2026 — Publication : l'app en espagnol, en allemand et en italien (accord permanent de Vuthy pour les langues, version `1798467141`)
- **Accord** : Vuthy, 28/12 : les langues se publient sans l'attendre, une fois vérifiées par deux agents différents. Seulement les langues. Contenu : `claude/langues-2` jusqu'à `cd743d4` ; `main` d'avant : `647dd30`.
- **Nouveau** : « Español (España) », « Español (México) », « Deutsch » et « Italiano » dans Profil › « Langue », et d'office sur un téléphone réglé dans une de ces langues. Écrans, exercices, consignes et aliments. À télécharger seulement par qui choisit la langue : environ 0,7 Mo (0,9 Mo pour le Mexique). En français, rien à télécharger de plus.
- **Allergies** : alertes affichées dans la langue de l'app, anglais compris (elles restaient en français) ; mots tapés compris dans « Je ne mange pas ».
- **Contrôle par un deuxième agent, sur la version mise en ligne** : 7 choix de langue, 0 erreur à l'écran, 0 alerte perdue, 152 noms de plats tapés, aucun dit « sûr » à tort.
- **Limite** : aucune personne du pays n'a encore relu ces traductions (V497 à V499).

## 28/12/2026 — Publication : allergies, des plats mieux signalés en français (« oui publie » de Vuthy, version `1798465685`)
- **Contenu** : `correctif/sauce-poisson` (`6f3295d`), rien d'autre. `main` d'avant : `38aa58c`.
- **Contrôlé par la Coordination** : 158 noms mieux signalés sur les bases française (69), américaine (12), britannique (51) et allemande (26), 0 alerte perdue ; en anglais, 0 perdue. Allergies 70, `test_aliments` 135 454, profil nutrition 60, pays 111, aliments 39, frigo 281, accueil 87, recherche 113, scénarios 83/83, langues 13.

## 28/12/2026 — Allergies : la sauce de poisson de la base américaine alerte (branche `correctif/sauce-poisson`, en ligne le 28/12, version `1798465685`)
- **Défaut en ligne** : `usda:174531` (« fish sauce ») s'appelait seulement « Sauce » en français. Avec une allergie au poisson, l'app disait « à vérifier » au lieu de l'interdire.
- **Corrigé** : le nom devient « Sauce de poisson (nuoc-mâm) », l'ancien nom reste reconnu (`AL_RENOMMES`) et « nuoc-mâm » alerte toujours. Version de la base américaine changée (`2026-12-28`) pour que les appareils la rechargent.
- **Autres plats sans avertissement suffisant** : pâte filo, brick, samoussa, bagel, crackers, knödel de Bohême (gluten) ; pesto, tzatziki, gougère, salade grecque (lait) ; aïoli (œufs) ; produits de la mer, sauce Worcestershire (poisson) ; surimi (crustacés, œufs) ; « fruits à coque » écrits tels quels, pignon de pin, pesto (fruits à coque) ; porto, marsala et autres vins doux (sulfites). « Sans fruits à coque » n'alerte pas ; « avec ou sans fruits à coque » alerte. Le nem reste « à vérifier » (galette de riz).
- **Contrôle** : noms français et traduits comparés sur les bases américaine, britannique et allemande. Sur les 12 300 noms français, aucune alerte perdue et 158 noms mieux signalés. Tests : allergies 70, profil nutrition 60, frigo, pays, accueil, scénarios, `test_aliments.py`, langues.
## 28/12/2026 — Langues : retouches avant publication (branche `claude/langues-2`, en ligne le 28/12, version `1798467141`)
- **Italien** : « g » pour « jour » se lisait « grammes » ; remplacé par « giorno », « giorni » ou « gg » (10 textes).
- **« Créer ma diète »** : allergies, aliments évités et infos manquantes du profil dans la langue de l'app (`semaine.js`). En français, rien ne change.
- **Allemand** : « Ei » tapé dans « Je ne mange pas » compte (2 lettres acceptées, hors français).
- **Tests** : recherche 446, langues 41, allergies 67, profil nutrition 60, aliments 39, pays 111, frigo 281, accueil 87, semaine 42, scénarios 83/83.

## 28/12/2026 — Alertes d'allergie dans la langue de l'app, mots tapés compris (branche `claude/langues-2`, en ligne le 28/12, version `1798467141`)
- **Demande de la deuxième vérification** (espagnol et allemand). L'alerte « contient : lait », « tu ne manges pas : porc », les résumés du profil et « Allergènes à vérifier » s'affichaient en français dans toutes les autres langues, anglais en ligne compris. Ils sont traduits (`pnDit`, `pnLab`, `profilnut.js`) ; l'allemand garde ses majuscules. En français, rien ne change.
- **Champ libre « Je ne mange pas »** : un mot tapé dans la langue de l'app est compris (« peanuts », « Fisch », « frutos secos »), par les noms traduits des allergènes puis par `mots.json`. Sinon un message dit que le mot n'est pas reconnu et renvoie vers « Allergies » (pas en français).
- **Allemand** : pour les allergies, le début des mots collés se lit aussi (« Garnelensalat », « Käsekuchen ») ; « Vollmilch », « Molkeneiweiß » et « Milcheiweiß » alertent le lait. **Espagnol** : « Lasaña », « Espaguetis », « Mazapán », « Turrón », « Yoghurt », « Rape », « Huachinango », « Crema ».
- **« Noisette »** devient « Hazelnut », « Avellana », « Haselnuss », « Nocciola »  ; la portion de beurre « Noisette » (5 g) a sa propre traduction (« Pat », « Trocito », « Flöckchen », « Fiocchetto »), par `portionNom` (`data.js`).

## 28/12/2026 — Allergies : deux lectures d'un nom traduit (branche `claude/langues-2`, en ligne le 28/12, version `1798467141`)
- **Défaut de la branche, jamais en ligne** : le nom exact d'une fiche traduite n'était lu que par son nom français. « Fish sauce », « Mixed nuts », « Crackers, whole wheat » perdaient des alertes par rapport à la version en ligne.
- **Corrigé** : `pnFlags` garde les deux lectures (nom français exact et mot à mot, `alFrMots`) ; une alerte de l'une ou de l'autre compte. Les noms restés en anglais dans une base pas encore traduite se lisent aussi, dans toutes les langues.
- **Contrôle avec la version en ligne** : 6 langues, 4 bases. Les seules alertes en moins sont des fausses : « pan-fried » lu « pain », produits sans gluten, fromages à pâte molle ou pressée, produits « natural » et tomates « al sole ».
- **Tests** : recherche 360 (la lecture mot à mot ne doit rien perdre, sur 4 bases), langues 41, allergies 67, pays 111, profil nutrition 60, aliments 39, frigo 281, accueil 87, salle 187, salles connues 47, scénarios 83/83.

## 28/12/2026 — Italien complet, phrases coupées corrigées (branche `claude/langues-2`, en ligne le 28/12, version `1798467141`)
- **Fait** : app, exercices, consignes et aliments en italien, tutoiement. L'italien est proposé (`LANGS_READY`). 213 mots italiens de plus pour la recherche et les allergies, pluriels compris ; les laits végétaux en italien n'alertent plus pour le lait.
- **Corrigé dans toutes les langues** : après l'ajout d'un matériel, « 3 exercices reliés » s'affichait mal (« Übungen: 3verknüpft »). La phrase est écrite en entier dans `sallemat.js`, et un « s » de pluriel français seul n'est plus recopié (`i18n.js`).
- **Essais** : `testrecherche.py` ouvre 3 langues à la fois (7 saturaient le PC) ; `testsalle.py` et `testsallesconnues.py` marchent aussi sur le PC (variable `CHROME`).

## 28/12/2026 — Allemand complet (branche `claude/langues-2`, en ligne le 28/12, version `1798467141`)
- **Fait** : les 24 881 textes (app, exercices, consignes, aliments) en allemand, tutoiement « du ». L'allemand est proposé (`LANGS_READY`), sur le web et dans les données de l'app iPhone.
- **Aliments** : 208 mots allemands de plus pour la recherche et les allergies, pluriels et mots collés compris (« Erdbeerjoghurt » se lit comme un yaourt). « Hafermilch », « Leberkäse » et « Buchweizen » ne déclenchent pas de fausse alerte.
- **Tests** : langues 34, recherche 232 (dont 60 pour l'allemand et ses allergies), scénarios 83/83, allergies 67, pays 111, profil nutrition 60, aliments 39, accueil 87, `test_aliments.py`. Écrans ouverts en 390 × 844 : accueil, journal, séance, cuisine, profil, recherche, langue. Aucun texte coupé en 375 × 667 (test automatique).
- **Vu, pas corrigé** : les décimales des aliments s'affichent avec un point (« 18.1 ») dans toutes les langues, français compris.

## 28/12/2026 — Publication : l'app en anglais, aliments du Royaume-Uni et d'Allemagne, fausses alertes allergie retirées (« Publie » de Vuthy, version `1798453289`)
- **Contenu** : toute la branche `claude/langues-2` (`6c5a34e`), qui contient `correctif/allergies-4`. `main` d'avant : `ec9f6fd`.
- **Langues** : français, anglais américain et anglais britannique. L'app suit la langue du téléphone ; elle se change dans Profil › « Langue ». En français, rien de plus à télécharger.
- **Aliments** : bases du Royaume-Uni (2 506) et d'Allemagne (4 971), recherche en 7 langues, fautes de frappe acceptées.
- **Allergies** : laitue, haricot beurre, sucre glace, marron glacé, courge spaghetti, fruit à pain, farines de manioc et de pomme de terre n'alertent plus à tort ; le paneer alerte le lait.
- **Pas encore proposé** : l'espagnol (textes d'exercices à traduire).
- **Tests** : scénarios 83/83, allergies 67, profil nutrition 60, pays 111, recherche 113, langues 13, frigo 281, accueil 87, import 131, aliments 39 (le test comptait aussi le téléchargement d'avant le rechargement : corrigé). Page ouverte en français, en anglais (US et UK) et sur un téléphone espagnol : aucune erreur.

## 28/12/2026 — Espagnol complet, Espagne et Mexique (branche `claude/langues-2`, en ligne le 28/12, version `1798467141`)
- **Demande de Vuthy** : étape D, au moins 10 langues ; il a choisi Claude pour finir l'espagnol, Gemini étant épuisé jusqu'au 31/12.
- **Fait** : 24 895 textes (app, aliments, exercices, consignes) ; 8 100 ont une version du Mexique. « Español (España) » et « Español (México) » apparaissent dans Profil › Langue. Poids, seulement pour qui choisit l'espagnol : environ 0,7 Mo compressé (Espagne), 0,9 Mo (Mexique).
- **Allergies** : un aliment tapé sous son nom traduit alerte comme en français, sans aucune perte sur 3 300 noms, en espagnol et en anglais. Avant, 197 noms anglais étaient seulement « à vérifier ». Pluriels et mots espagnols ajoutés (camarones, macarrones, boquerones, altramuces…).
- **Affichage** : un nombre seul suit le pays (« 2.176 ») ; « Hidratos » et « Carbos » au lieu de « Carbohidratos », trop long.
- **Test plus sévère** : `tools/i18n_test.py` refuse une langue proposée dont un texte retombe sur l'anglais ; « battu » restait en français en anglais.
- **Tests** : i18n 27, recherche 167, pays 111, allergies 67, aliments 39, `test_aliments` 135 453, frigo 281, profil nutrition 60, scénarios 83, iPhone 12 + `tsc`. **À valider** : V497 (relecture par une personne espagnole et une mexicaine).

## 27/12/2026 — Un numéro fixe par aliment, et 10 langues en route (branche `claude/langues-2`, en ligne le 28/12, version `1798453289`)
- **Demande de Vuthy** : que se passe-t-il quand un pays a plus d'aliments ou d'autres noms ? Aucune erreur, le plus simple possible ; au moins 10 langues.
- **Numéro fixe** : le numéro officiel (`fid`, ex. `ciq:13005`) est écrit dans chaque ligne notée, les récents et les favoris. La fiche se retrouve par ce numéro, sinon par son nom : les lignes d'avant marchent toujours, aucune donnée n'est modifiée.
- **Deux pays, même nom, deux fiches** (ex. « Quinoa, cru ») : les deux se trouvent, chacune avec ses valeurs. Avant, l'aliment déjà noté cachait celui du nouveau pays.
- **Nom corrigé** : à noter dans `AL_RENOMMES` (`aliments.js`) ; `tools/test_aliments.py` échoue si un aliment en ligne disparaît ou change de nom sans cela.
- **Langues** : polonais, suédois et turc ajoutés à la liste (pas encore proposés à l'écran) ; milliers à la façon du pays. Une langue apparaît seulement quand son dictionnaire passe tous les contrôles.
- **Tests** : `testpays.py` 111, `tools/test_aliments.py` 120 499, `testallergies.py` 57, `testrecherche.py` 113, `testaliments.py` 39, `testfrigo.py` 281, `testscenarios.py` 83, `testprofilnut.py` 60. **À valider** : V495, V496.

## 27/12/2026 — Aliments du Royaume-Uni et d'Allemagne, alertes allergie complétées (branche `claude/langues-2`, en ligne le 28/12, version `1798453289`)
- **Demande de Vuthy** : « que chaque pays ait ses propres bases de données alimentaires » (étape C). 2 506 aliments britanniques (CoFID 2021, Open Government Licence v3.0) et 4 971 allemands (BLS 4.0, CC BY 4.0) s'ajoutent à la France, l'Espagne et les États-Unis.
- **Trois réglages séparés** : langue, pays des aliments, unités. Le pays est deviné d'après le téléphone (Irlande → Royaume-Uni, Autriche → Allemagne), sinon d'après la langue, et se change dans Profil nutrition. Seule la base du pays est téléchargée (Royaume-Uni 122 Ko, Allemagne 284 Ko compressés).
- **Noms** : l'app en anglais montre le nom officiel britannique ; le nom français reste la clé des données. On cherche dans la langue du pays, dans celle de l'app ou en français. Le journal garde ses valeurs et ses noms traduits après un changement de pays.
- **Portions habituelles** du pays proposées à la saisie (œuf, tranche de pain, verre de lait…) pour le Royaume-Uni, l'Allemagne et les États-Unis.
- **Allergies, défaut corrigé (en ligne depuis le 27/12, version `1798406893`)** : « Églefin » était jugé sûr pour une allergie au poisson ; 112 poissons et 86 laitages de la base française n'alertaient pas. L'alerte suit maintenant aussi la famille officielle de l'aliment, avec une centaine de mots en plus.
- **Tests** : `testpays.py` 105, `tools/test_aliments.py`, `testprofilnut.py` 60. **À valider** : V489, V492 à V494. **Pas fait** : base espagnole (BEDCA, accord à demander), allemand et espagnol à l'écran (étape D).

## 27/12/2026 — Langues : anglais complet et recherche en 7 langues (branche `claude/langues-2`, en ligne le 28/12, version `1798453289`)
- **Demande de Vuthy** : étape A (anglais à jour) puis étape B (recherche). Profil › « Langue · Language » : tout l'écran change d'un coup, les données ne changent pas.
- **A** : 3 400 textes ajoutés depuis l'app actuelle. Une langue n'est téléchargée que par la personne qui la choisit (environ 0,65 Mo compressé, une fois), puis marche hors ligne ; en français, rien de plus. Sans internet et sans copie, l'app garde la langue d'avant et le dit.
- **B, aliments** : fautes de frappe acceptées quand rien n'est trouvé, mots anglais, espagnols, portugais, allemands, italiens et néerlandais reliés à la base (`aliments/mots.json`, 41 Ko compressé), nom officiel américain cherché. 4 788 noms d'aliments en anglais, seulement à l'affichage.
- **B, exercices** : 3 140 noms d'exercices, de muscles et de matériel des autres langues, seulement quand la recherche habituelle ne trouve rien.
- **Sécurité alimentaire** : un aliment tapé en anglais donne la même alerte allergie, la même catégorie et la même durée de conservation que son nom français.
- **Assistant** : il répond dans la langue de l'app.
- **À valider** : V488 à V491. **Pas fait** : écrans natifs de l'iPhone, recettes et diètes (pas de champ de recherche aujourd'hui).

## 27/12/2026 — Suite du correctif allergies : fausses alertes retirées (branche `correctif/allergies-2`, en ligne le 27/12, version `1798412143` ; les « autres fausses alertes » ci-dessous sont dans `correctif/allergies-4`, en ligne le 28/12, version `1798453289`)
- **Défaut arrivé en ligne avec la version `1798406893`** : « brochet » attrapait aussi « brochette ». Sept fiches françaises (porc, bœuf, volaille, agneau, mixte, crevettes, yakitori) alertaient « Poisson » à tort, et « Tourteau » alertait « Gluten ». Des alertes en trop, aucun danger caché. Trouvé par la relecture après publication.
- **Correction** : mots exacts pour « brochet » et « tourte ». Toutes les fiches qui alertent en plus depuis le 25/12 ont été relues une par une (France 3 323, États-Unis 1 500).
- **À savoir** : la version `1798406893` contient aussi une liste de magasins allemands, visible seulement si la langue ou le pays est allemand.
- **Autres fausses alertes, plus anciennes, retirées** : laitue, haricot beurre, sucre glace, marron glacé, laitance (« Lait ») ; courge spaghetti, paneer, fruit à pain, farine de manioc ou de pomme de terre (« Gluten ») ; courge saint-Jacques (« Mollusques »). « Paneer » alerte « Lait » par son nom. Relu : « glace au sucre » et « donut glacé au sucre » alertent toujours.
- **Tests** : `testallergies.py` 67 sur 67 ; comparaison avant / après sur quatre pays : 36 alertes retirées, toutes relues, aucune vraie ; profil nutrition 60, scénarios 83, aliments 39, noms du frigo 18.

## 27/12/2026 — Correctif de sécurité : alertes allergie complétées (branche `correctif/allergies`, en ligne le 27/12, version `1798406893`)
- **Défaut corrigé** : « Églefin » était jugé sûr pour une allergie au poisson. Dans la base française, 105 poissons et fruits de mer, 14 pains et des laitages n'alertaient pas non plus (la plupart étaient notés « à vérifier »).
- **Correction** : l'alerte suit aussi la famille officielle de l'aliment (poisson, laitage, œuf, pain), en plus d'une centaine de mots ajoutés. « Groseille à maquereau » n'est plus prise pour un poisson. L'app iPhone utilise les mêmes règles.
- **Fichiers** : `dev/src/profilnut.js`, une ligne de `dev/build.py` (dossier temporaire sous Windows). Mêmes versions que sur `claude/langues-2` : aucun conflit à la fusion.
- **Tests** : `testallergies.py`, nouveau : 57 sur 57 ; la version d'avant échouait sur 31. Avant la publication, 12 séries de tests sur ce PC : 959 vérifications, 0 échec. Première publication faite depuis le PC Windows : la version d'avant, reconstruite ici, est identique à celle qui était en ligne. **À valider** : V494.

## 26/12/2026 — Après une coupure du PC : envoi toutes les heures et sauvegarde automatique (organisation, aucun code)
- **Contrôle** : aucun fichier perdu ni abîmé, dépôt sain.
- **Règle demandée par Vuthy** : pendant une longue tâche, chaque session envoie sa branche sur GitHub au moins toutes les heures, jamais `main` (`CLAUDE.md`, `docs/regles.md`, skill `livrer`).
- **Sauvegarde automatique du PC** : toutes les heures et au démarrage, vers deux espaces en ligne privés ; 7 jours gardés. Ce n'est qu'une copie : le projet ne se travaille jamais dedans.

## 26/12/2026 — Accès à tout le dossier `Projets`, et une carte de sources par agent (organisation, aucun code)
- **Demandes de Vuthy** : toutes les sessions et tous les sous-agents peuvent lire tout `Projets`, mais aucun ne relit tout à chaque tâche.
- **Une carte par domaine** dans `.private/cartes/` (privé) : nutrition, cuisine, muscu, programmes, amis, design, testeur, course et autres sports. Chaque carte donne les chemins exacts des idées, analyses, avis, recherches, tableurs et cahiers du domaine.
- **Règle** dans `CLAUDE.md`, les 8 agents et les skills `comparer-aux-concurrents` et `livrer` : lire le plan, la carte, puis seulement les fichiers utiles ; compléter la carte ; finir par « Sources lues ». Toute nouvelle recherche s'ajoute à la carte le jour même.
- L'agent `memoire` contrôle les cartes avec `.private/outils/memoire/cartes.py`. Rien n'a été supprimé ni déplacé.

## 25/12/2026 — « Mes besoins du jour » dans le Journal (branche `claude/besoins-journal`, en ligne le 25/12, version `1798203544`)
- **Choix de Vuthy** : la carte quitte la Cuisine (bas de Ma semaine) pour le Journal : pli « Mes besoins : fibres, sucres, sel… » de la carte principale, puis « Tous mes besoins du jour ». Même contenu, rien de retiré, aucun bouton visible en plus. Le test des boutons ne compte plus ceux d'un pli fermé : limite 20 → 17, aussi stricte qu'avant.
- **iPhone** : une ligne « Mes besoins du jour » sous « Mangé » ouvre la même partie de la page web. Les anciens liens vers « besoins » mènent au Journal.

## 25/12/2026 — « Mon entraînement » : ce que le coach sait de ton sport (branche `claude/securite-suite-3ec291`, ~~pas publié~~ en ligne le 25/12, version `1798195651`)
- **Choix de Vuthy (Q92, version D)** : ne demander que ce qui manque. À la première ouverture du coach, une seule question, « Tu fais un autre sport ? », avec « Passer ». Dans Profil, une carte « Mon entraînement » : niveau, séances, autres sports.
- **Le coach reçoit** le niveau, le programme choisi avec ses séances et les autres sports ; une ligne vide n'est pas envoyée. Le programme montré d'office n'est jamais présenté comme celui de la personne. Le niveau sert aussi aux exercices conseillés (`userLevel`).
- **Champs du profil** : `level` (1 à 3), `trSplit`, `trSports` (tableau, vide = aucun), `trAsked`. `trSince` n'est plus lu.
- **À valider** : V449. **Tests** : `testmonsport.py` 23 ; 56 suites sur 65, 3 378 vérifications (3 suites relancées seules, le Mac était saturé). Les 9 rouges sont les mêmes qu'avant.
- **Pas fait** : l'app iPhone (`mobile/`) ; le niveau au questionnaire du début (à la fin, décision du 17/12).
- **Publié** le 25/12 (« Publie » de Vuthy dans la conversation Sécurité) : `af62cd3`, réuni avec le nouveau frigo déjà en ligne. Avant, `main` était à `3b41579`. 15 suites relancées sur la version réunie, toutes les vérifications bonnes (`testscenarios` : 83/83, mais Chrome se ferme mal à la fin). Mise à jour simulée : aucune donnée perdue.

## 25/12/2026 — Nouveau frigo, Ma semaine, Explorer (nuit, branche `claude/frigo-liste`, ~~pas publié~~ en ligne le 25/12, version `1798186823`)
- **Frigo** : liste Frigo / Congélo / Placard avec gestes (mangé, jeté, congeler), « Combien ? », « Tout ranger », deux sortes de dates, rappels, « Mon frigo en <mois> ». 72 boutons visibles avant, 29 après. L'ancien frigo garde toutes ses données.
- **Ma semaine** : diète créée d'après ce que la personne mange déjà, remplacer un repas, baisser son budget en gardant calories et protéines. **Courses** et frigo suivent chaque changement. **Recettes** dans Explorer, une seule fiche partout.
- **Allergies** : une seule règle pour toute l'app (`pnJuge`) : interdit, sûr ou à vérifier. Avant, plusieurs écrans ne regardaient que le nom de l'aliment.
- **Aussi corrigé** : bœuf rangé avec les œufs, veau et poireau avec les boissons ; valeurs inconnues enregistrées à 0 ; repas comptés ou retirés du frigo deux fois.
- **Relectures** : deux, 30 défauts signalés, 29 corrigés avec un test ; le dernier (deux appareils hors connexion en même temps) concerne toute l'app et existait avant.
- **Ne bouge pas** : la base Supabase.
- **Publié** le 25/12 au matin (« Publie » de Vuthy) : `ba541ed`, et rien d'autre. Avant, `main` était à `50cb6f6`. Mise à jour simulée depuis la version d'avant : les 21 produits du frigo identiques, aucune donnée perdue, aucune erreur.

## 25/12/2026 — Test du profil : liste personnelle sortie du dépôt (branche `claude/securite-suite-3ec291`, pas publié)
- `dev/testcontexte.py` contenait en clair les informations qu'il cherche. Elles sont maintenant lues dans un fichier privé ; sans ce fichier, le test cherche seulement des formes générales et le dit. 39/39 dans les deux cas. L'app ne change pas.
- L'ancienne version reste visible dans l'historique (jamais réécrit).

## 25/12/2026 — Publication `1798162301` : suite de la sécurité (« Publie » de Vuthy dans la conversation Sécurité)
- **En ligne** : « Mot de passe oublié », « Supprimer mon compte » (mot de passe redemandé), « Se déconnecter de tous mes appareils », une seule demande à l'inscription avant toute analyse, analyses faites d'après le profil de chacun, page qui n'accepte que notre script et nos services, sauvegardes sans clés et appareil plein annoncé.
- **Commit publié** : `b535740` de `claude/securite-suite-3ec291`, et rien d'autre. Pas publiés : `claude/securite-amis` et les autres chantiers. Avant, `main` était à `c547436`.
- **Tests** : 55 suites sur 64 ; les 9 autres rataient déjà pareil avant (voir `domaines/tests.md`). Les 13 suites les plus touchées ont été relancées par la Coordination avant la mise en ligne.
- **Ne marche pas encore** : le lien de « Mot de passe oublié » demande le réglage de l'adresse de retour (A13). **Pas essayé** : une vraie suppression de compte (A15), un vrai iPhone.
- **Pour toutes les sessions** : fusionner `origin/main` ; plus de `onclick=` dans le HTML ; un nouveau service internet s'ajoute dans `dev/build.py`, sinon il est bloqué.

## 25/12/2026 — Base : « Supprimer mon compte » installé (appliqué sur Supabase, « Oui, installe-la » de Vuthy)
- `dev/supprimer-compte.sql` appliqué, et rien d'autre. Chacun ne peut supprimer que son compte, avec un mot de passe tapé moins de 10 minutes avant ; ses documents et son compteur partent avec.
- Contrôlé après : fonctions identiques au script testé, visiteur refusé, 0 avertissement. **Pas essayé** : une vraie suppression (aucun compte, A15). L'écran est en ligne depuis la publication `1798162301`.

## 25/12/2026 — Base : place limitée par compte (appliqué sur Supabase, « Oui, installe-la » de Vuthy)
- `dev/migrations/2026-12-24-2-limites.sql` appliqué, et rien d'autre : 1 Mo par document, 20 000 documents et 25 Mo par compte ; au-delà, refus 413 et la note reste sur l'appareil.
- Contrôlé après : les fonctions du serveur sont identiques, au caractère près, à celles testées (`testbase.mjs` 68/68) ; compteur invisible de l'extérieur ; 0 avertissement au Security Advisor. **Pas essayé** : une limite atteinte par un vrai compte.

## 25/12/2026 — Base : droits resserrés (appliqué sur Supabase, « oui » de Vuthy)
- `dev/migrations/2026-12-24-1-droits.sql` appliqué, et rien d'autre : plus aucun droit sans connexion, une règle par action pour chacun ses données, tables et fonctions futures fermées par défaut.
- Contrôlé après : lecture en visiteur refusée par le vrai serveur ; règles et droits relus ; 0 avertissement au Security Advisor. **Pas essayé** : une vraie synchro avec un compte (il n'y en a aucun).
- **Pour toutes les sessions** : une nouvelle table ou fonction n'est plus ouverte toute seule, il faut donner ses droits à la main dans la migration.

## 25/12/2026 — Décision : compte obligatoire (Q1, rien de codé)
- Vuthy : on ne pourra pas utiliser l'app sans se connecter. Ordre : questionnaire, compte avec l'accord unique, puis l'app. À coder avec le questionnaire du début (Accueil) ; aujourd'hui l'app s'ouvre encore sans compte.
- À garder : usage sans internet une fois connecté, et les notes déjà prises sans compte (`comptes.js`).

## 25/12/2026 — Base : dépôt de la musique fermé (appliqué sur Supabase, « Oui, ferme-le » de Vuthy)
- `dev/migrations/2026-12-24-3-musique.sql` appliqué, et rien d'autre. Contrôlé après : plus aucun droit de lecture, d'écriture ou d'appel, avec ou sans compte ; aucune donnée effacée (il n'y en avait pas) ; les droits des autres tables n'ont pas changé.
- Pour connecter Spotify un jour : rouvrir autrement, réservé à une personne connectée (`securite.md`).

## 25/12/2026 — Accord unique à l'inscription (branche `claude/securite-suite-3ec291`, ~~pas publié~~ en ligne le 25/12, version `1798162301`)
- **Choix de Vuthy (Q85)** : une seule demande, à « Créer le compte », sans nommer le service d'analyse ; son nom est dans la politique de confidentialité. Jamais de question au moment de la photo.
- **Dans l'app** : « J'accepte » ou « Non merci, je note à la main » ; les deux créent le compte. Sans « oui », un compte n'envoie rien à analyser (textes, photos, images de plats). Se change dans Profil.
- **Enregistré** dans le document `accord` (réponse et date), synchronisé ; ne passe jamais à un autre compte, ni par une sauvegarde.
- **Avant d'ouvrir les inscriptions** : mettre la politique de confidentialité en ligne et son adresse dans `ACCORD.url` (le lien reste caché tant qu'elle est vide).
- **À valider** : V448. **Tests** : `testmoncompte.py` 50.

## 24/12/2026 — Suite de la sécurité : profil, base, page, connexion (branches `claude/securite-suite-3ec291`, en ligne le 25/12, version `1798162301`, et `claude/securite-amis`, pas publiée)
- **Profil dans le code (Q37, choix C)** : plus rien d'écrit d'avance. Tout ce que l'IA sait vient du profil et du journal de chacun (`iactx.js`) ; données d'exemple inventées ; âge, taille et poids vides pour une nouvelle personne.
- **Base** : `schema.sql` au niveau du serveur, 3 corrections prêtes dans `dev/migrations/` (droits, limites par compte, musique) et `supprimer-compte.sql`. **Rien n'est appliqué** : A15 à A18.
- **Page** : règle de sécurité (`securite.md`). **Connexion** : « Se déconnecter » ferme aussi la session sur le serveur ; « de tous mes appareils ».
- **Amis** : tout ce qui vient d'un autre compte est filtré (`friendsclean.js`).
- **Relecture par Gemini** (36 remarques, triées une par une dans le code) : une sauvegarde ne change plus les clés, appareil plein dit clairement, plan de repas incomplet sans danger, textes envoyés à l'IA limités, diète d'ami incomplète jamais copiée.
- **Règles** : `securite.md` (34 règles) et `checklist-securite.md` (fait / à faire). Décisions du 24/12 rangées dans `decisions.md`.
- **À choisir par Vuthy** : Q85 à Q87 (maquettes prêtes). **À valider** : V441 à V447.
- **Tests** : `testbase.mjs` 68, `testrelecture.py` 15, `testmoncompte.py` 33, `testcomptes.py` 92, `testrestaure.py` 9, `testcontexte.py` 39, `testcsp.py` 21, `testdonnees.py` 45 ; Amis : base 153, écrans 88, filtre 32. Suites déjà rouges avant ce travail : voir `domaines/tests.md`.
- **Pas vérifié** : rien sur le vrai serveur ni sur un vrai iPhone.

## 24/12/2026 — « Mot de passe oublié » et « Supprimer mon compte » (branche `claude/securite-avant-sortie`, commit à part, ~~pas publié~~ en ligne le 25/12, version `1798162301`)
- **Mot de passe oublié** : lien sous la connexion (Profil), e-mail envoyé par le système de comptes, son lien rouvre l'app sur « Nouveau mot de passe ». Même message que l'adresse existe ou non ; lien expiré expliqué.
- **Supprimer mon compte** : sous « Se déconnecter ». L'écran dit ce qui part, propose la sauvegarde, garde les données de l'appareil par défaut, puis redemande le mot de passe. Tant que `dev/supprimer-compte.sql` n'est pas installé : « Pas encore disponible », rien n'est effacé.
- **iPhone** : mêmes écrans (page web dans l'app). Le lien de l'e-mail s'ouvre dans Safari ; on se reconnecte ensuite dans l'app avec le nouveau mot de passe.
- **À faire par Vuthy** : A13 à A15 dans `questions-ouvertes.md`. **Choix à valider** : V437 à V440.
- **Tests** : `testmoncompte.py` 32/32 (faux serveur local, aucun e-mail) ; relancés avec ces écrans, tous verts : `testcomptes.py` 78/78, `testrestaure.py` 9/9, testdonnees 46, testimport 134 et testmodifseance 141 (avec synchro), testscenarios 82, testsw 6, testlivres 107.
- **Pas vérifié** : aucun vrai e-mail, aucun vrai compte, le script SQL jamais exécuté, rien vu sur un vrai iPhone.

## 24/12/2026 — Publication : sécurité des comptes et des sauvegardes (« Publie la sécurité » de Vuthy)
- **Publié** (`integ-2026-12-24-securite`, version `1798101199`, `main` d'avant `278fea7`) : seulement les deux corrections de sécurité décrites juste en dessous.
- **Tests** sur la version publiée : 31 suites web, tous les contrôles verts (dont comptes 76, sauvegardes piégées 9, scénarios 82, import 131, modifier 133, contrastes 2 091).
- **Pas publié** : « Mot de passe oublié », « Supprimer mon compte », cartes, séances avec minuteur, écran verrouillé et widgets, défauts d'écrans. Réunis sur `integ-essai-2026-12-24`.
- **Pas vérifié** : aucun vrai compte, rien vu sur un vrai iPhone.

## 24/12/2026 — Sécurité : chaque compte garde ses données, une fausse sauvegarde ne peut rien exécuter publié le même jour (branche `claude/securite-avant-sortie`)
- **Défaut 1, données par compte** : se déconnecter n'effaçait que la session ; la personne suivante voyait les données de la précédente et les recevait dans son compte. Maintenant l'appareil range les données par compte (`dev/src/comptes.js`) : on n'envoie que celles du compte connecté, rien n'est effacé, chacun retrouve les siennes en se reconnectant, même ce qui n'était pas encore envoyé.
- **Sans compte, puis première connexion** : les notes vont dans le compte, comme avant. Si l'appareil a déjà servi à un compte, l'app demande d'abord (« Ajouter ces notes à ton compte ? »).
- **Mise à jour depuis l'ancienne version** : l'espace d'origine devient celui du compte connecté, sans copie. Si personne n'était connecté, le propriétaire est inconnu : reconnu tout seul s'il a la même séance ou la même journée, sinon à reprendre à la main dans Profil.
- **Défaut 2, fausse sauvegarde** : un fichier préparé exprès pouvait faire exécuter du code dans l'app. Les valeurs sont maintenant protégées là où elles s'affichent, et un fichier dont un nom de document contient `<`, `>` ou `"` est refusé. Une vraie sauvegarde ancienne revient mot pour mot.
- **iPhone** : l'app montre la page web, donc même correction dès la publication. Le code natif de synchro (`mobile/src/data/store.ts`, pas encore utilisé) avait le même défaut : même règle dans `mobile/src/data/comptes.ts`.
- **Tests** : `testcomptes.py` 78/78 (l'ancienne version : 16 échecs sur 28 dans la première partie) ; `testrestaure.py` 9/9, dont 1 216 valeurs et clés piégées sur 561 parcours d'écrans et de boutons (avant : du code exécuté 18 fois avec un seul fichier). 28 passages de suites existantes, tous verts, 2234 contrôles : testdonnees 45, testimport 131, testmodifseance 133, testmodifseance avec synchro 141, testdonnees avec synchro 46, testimport avec synchro 134, testscenarios 82, testlivres 107, testrelecture1220 30, testsw 6, testaccueil 86, testprofilnut 58, testsalle 187, testseance2 61, testtypesserie 84, testseanceweb 14, testhuile 137, testcuisine 28, testcomplements 62, testmesure 172, teststats 101, testecart 94, testdouleurs 26, testremplacer 104, testprogres 55, testbilan 42, testhistorique 29, testaliments 39. iPhone : 498 tests node (6 nouveaux), types et eslint.
- **Pas vérifié** : rien vu sur un vrai iPhone ni avec le vrai serveur ; le code natif n'est testé que pour ses règles.
- **Choix à valider** : V430 à V436.
## 24/12/2026 — Fin de séance et couverture à partager, prêt, pas publié (branche `claude/cartes-a-partager`)
- **Fait** (web et iPhone) : « Bien joué ! » après « Terminer », avec une pochette à ouvrir ; elle donne la couverture de magazine de la séance (photo de la personne ou fond uni) ; « Partager » : story ou carré, couleur, noir et blanc ou transparent, charges et nom à cacher ; collection « Mes cartes » dans Progrès.
- **Décidé par Vuthy** : la couverture est gardée, les idées comiques sont refusées. Tour, K.O., une, avis, monstre et Disque sont mis de côté derrière un seul réglage éteint, à revoir au design général ; aucun fichier supprimé.
- **Défaut corrigé** : les kg soulevés d'une séance comptaient l'aide d'un exercice assisté.
- **Tests** : `dev/testcartes.py` 101/101, deux fois de suite (dont 240 séances d'exemple : jamais une carte mise de côté ; anciens types montrés en couverture, documents inchangés ; photo sur l'écran de fin et dans « Mes cartes ») ; `mobile/` : 563 tests (dont 540 séances d'exemple), `tsc` et lint propres. Suites relancées sur cette version, sans échec : modifseance 133, fin 102, historique 29, progres 55, couleurs 38, scenarios 82, sons 52 ; relancées juste avant la mise de côté, sans échec : modifier 65, import 131, progresfix 36, records 63, seance2 61, seanceweb 14, bloc2fix 52, livres 107, semaine 42, typesserie 84. Certaines restent bloquées à la fermeture du navigateur, après leurs contrôles (défaut connu). `testscenarios.py` et `testsons.py` touchent maintenant « Terminé » avant la suite (choix V360).
- **Pas vérifié** : rien vu sur iPhone. Choix à valider : V358 à V368, V400, V401, V403, V404, V406. Détail : `domaines/muscu.md` § 44.

## 23/12/2026 — Publication : récupérer son historique et modifier une séance terminée (« Publie » de Vuthy)
- **Publié** (`integ-2026-12-23`, version `1798061183`, `main` d'avant `944ba1a`) : « Récupérer mon historique » (`domaines/muscu.md` § 41), « Modifier une séance terminée » (§ 42), et les mises à jour des documents de la revue du 20/12.
- **Tests** sur la branche publiée : 18 suites web, tous les contrôles verts (dont import 131, modifier 133, scénarios 82, mesures 172, livres 107, stats 101) ; app iPhone : 492 tests et types. Cinq suites (scénarios, données, modifier, livres, sons) ont fini tous leurs contrôles puis sont restées bloquées en fermant le navigateur : cause pas trouvée, à regarder. `testprog.py` est un vieux test qui ne se lance pas sur ce Mac.
- **Pas vérifié** : rien vu sur iPhone ; pas de vrai fichier d'export essayé. L'app iPhone doit être reconstruite pour le sélecteur de fichiers de l'import et la pastille qui s'efface pendant une correction.
- **Choix à valider** : V336 à V357.

## 23/12/2026 — Modifier une séance terminée, publié le même jour (branche `claude/modifier-seance-finie`)
- **Fait** (web, et iPhone par la même page) : bouton « Modifier » sur toute séance de l'historique ; nom, note, date, durée, séries, types et exercices ; brouillon, « Annuler », suppression confirmée avec retour ; la séance en cours ne bouge jamais.
- **Ce que ça modifie** : inventaire complet dans `domaines/muscu.md` § 42. Ne suivent pas : une séance déjà partagée aux amis, les bilans nutrition déjà acceptés.
- **Défaut ancien corrigé** : une séance changée pendant un envoi vers le serveur pouvait être écrasée par l'ancienne version.
- **Tests** : `testmodifseance` 133/133 en local, 141/141 avec la synchro (`PWA=1`, faux serveur) ; testimport 131/131, testdonnees 45/45, testscenarios 82/82, testlivres 107/107, testtypesserie 84/84, testseance2 61/61, teststats 101/101, testaccueil 86/86, testpasser 74/74, testhistorique 29/29, testmesure 172/172, testseanceweb 14/14 ; iPhone : 492 tests node, tsc, eslint.
- **Pas vérifié** : pas vu sur iPhone. Choix à valider : V347 à V357.

## 23/12/2026 — Récupérer mon historique, publié le même jour (branche `claude/import-historique`)
- **Fait** (web et iPhone) : importer ses séances depuis le fichier d'une autre appli ou un tableau. L'app devine le format, les colonnes, l'unité et la date, montre un aperçu, puis ajoute ; « Corriger » change une colonne, kg / lb ou jour / mois. Doublons laissés de côté, annulation pendant 30 jours. Tableau pour Excel : deux colonnes de plus à la fin (début et fin de la séance).
- **Décisions de Vuthy** : écran 1 à un seul gros bouton, valeurs bizarres ajoutées telles quelles, deviner puis corriger ; et, à part, pouvoir modifier n'importe quelle séance passée (pas commencé).
- **Tests** : import 131/131 en local, 134/134 avec la synchro ; 8 autres suites web et 492 tests iPhone verts.
- **Pas vérifié** : rien vu sur iPhone (pas de simulateur sur le Mac) ; pas de vrai fichier d'export essayé. Détail : `domaines/muscu.md` § 41.

## 20/12/2026 — Publication : sons, notifications et voix ; Sortir ses données et « C'est bon ? » ; types de série ; livres (lb) ; bande des jours sur l'iPhone (« publie sans que je te dise » de Vuthy, si tous les tests sont verts)
- **Accord** : le 20/12, Vuthy a écrit « publie sans que je te dise » pendant le dernier tour de tests. Le verrou de `main` demande quand même son clic.
- **Publié** (`integ-2026-12-20`, version `1797728865`, `main` d'avant `15fb063`) :
  - **Sons, vibrations, notifications, voix du coach** (Q62, web + iPhone) : Profil › Réglages › Notifications (Discret / Normal / Coach, « Personnaliser », rappel de séance, relance après 1 semaine, « Couper toutes ») et Sons et vibrations (5 sons, volume, décompte 5-4-3-2-1, voix, son et vibration à la série cochée et au record, vibration des boutons, « Couper tous ») ; voix proposée une fois après « Terminer » ; permission demandée au premier usage, jamais au lancement (`domaines/muscu.md` § 36).
  - **Sortir ses données + « C'est bon ? »** (décisions Séance 3 et 7, web + iPhone) : Profil › Mes données (Sauvegarder sans clés, Restaurer avec résumé, Tableau pour Excel), question au ✓ si un chiffre est énorme, « Annuler » 5 s après le retrait d'un exercice et après « Les retirer » (§ 37).
  - **Types de série** (décision 8, web + iPhone) : feuille au toucher du numéro, 4 types + 7 techniques avancées, saisie « 6+3+2 » ; records sur la plus longue mini-série, partielles et négatives hors records (§ 38).
  - **Livres (lb)** (décision 10, web + iPhone) : Profil › Unités, charges et poids du corps séparés, disques et barre en lb, proposition en voyage ; tout reste stocké en kg, les comptes existants restent en kg (§ 39).
  - **Bande des jours du journal Nutrition sur l'iPhone** (retour de Vuthy du 19/12, `domaines/nutrition.md`).
  - **Corrections de la relecture du 20/12** : 7 défauts (historique iPhone des techniques avancées, clés retirées du texte copié, deux faux « C'est bon ? », départ d'un remplaçant, carte de la Salle 3D, poids du corps au dixième) (§ 40).
- **Tests** : tour complet sur la branche publiée, tout vert (détail dans le rapport à Vuthy) ; nouveaux tests `testsons`, `testdonnees`, `testfautes`, `testtypesserie`, `testlivres`, `testrelecture1220`.
- **Relecture** : un 2e relecteur indépendant (lecture seule) sur tout le diff : 7 défauts, aucun grave, aucune perte de données, tous corrigés avec un test.
- **À savoir** : l'app iPhone doit être reconstruite pour avoir les sons, les notifications, la voix et les écrans natifs à jour ; une app iPhone d'avant ce lot lit une série « 6+3+2 » comme 11 reps. Pas vérifié au simulateur (mémoire du Mac trop juste).
- **Choix à valider** : V279-V280 (bande des jours), V281-V295, V301-V308, V311-V316, V321-V335 dans `questions-ouvertes.md`.

## 19/12/2026 (nuit) — Publication : huile de cuisson, lisser un écart, compléments (Pro), salles connues, tests remis au vert (« publie » donné à l'avance par Vuthy, si tous les tests sont verts)
- **Accord** : vers 2 h 25, Vuthy a écrit « Je donne mon « publie » à l'avance pour tout ce travail : publie à la fin, seulement si tous les tests sont verts ». Le verrou de `main` demande quand même son clic.
- **Publié** (`integ-2026-12-19`, version `1797654591`, `main` d'avant `dbb8230`) :
  - **Huile de cuisson** (web + iPhone) : ligne pré-remplie sous un aliment cuit nature, curseur Rien / Un peu / Moyen / Beaucoup / Très gras, Huile / Beurre / Spray, « Autre quantité », « Ne plus proposer » ; pas de ligne sous les plats tout prêts ni quand le gras est déjà compté (`domaines/nutrition.md` § 18).
  - **Lisser un écart** (web + iPhone) : le lendemain d'un surplus d'au moins 300 kcal, proposer de le répartir sur 3 jours (4 au-delà de 1 000 kcal), au plus −300 kcal par jour, protéines intactes, plancher ; le bilan du lundi garde l'objectif de base (§ 19).
  - **Compléments** derrière « Pro (essai) » (web + iPhone) : « Tout pris ✓ » avec le détail modifiable, whey comptée dans les protéines, carte « Créatine prise aujourd'hui ? » après la séance (§ 20).
  - **Salles connues** dans Ma salle : 99 enseignes dans 34 pays, 5 genres de salle, matériel pré-coché, carte « Vérifie dans ta salle » (`domaines/muscu.md` § 34).
  - **Séance web** : 2 régressions du 17/12 corrigées comme sur l'iPhone (reste impossible à charger sur la barre, pastille « Objectif » dans la fiche de l'exercice) (§ 35).
  - **Tests** : Copier hier (correction Q6), bilan du lundi, Ma salle et 7 tests de la séance adaptés au nouvel écran ; testcuisine marche sur le Mac.
  - Documents : décisions du 18-19/12 (Q50 à Q63) rangées, choix à valider V231 à V278.
- **Relectures** : 2e relecteur sur les salles (6 petits défauts, corrigés) et sur la nutrition (1 grave, 2 moyens, 4 petits, tous corrigés avec un test).
- **Tests sur la branche publiée** : testscenarios 82/82 et 30 tests de domaine sans échec (huile 137, écart 94, compléments 62, salles connues 47, Ma salle 187, mesures 159…) ; iPhone : tsc propre, 429/429. Les très vieux tests (Q30) ne tournent plus, comme avant.

## 18/12/2026 (après-midi) — Réponses de Vuthy aux questions Q44 à Q46 (Cuisine et diètes)
- **Tranché** : import de recettes 3 par mois gratuits puis Pro (déjà importées gardées) ; frigo personnel, « Combien en as-tu pris ? », « Mangé » et « Jeté », rien compté deux fois, barre épurée ; **diètes beaucoup plus larges** (environ 40 diètes en 6 familles, de tous les pays, programmes de 7 à 28 jours et diètes sans fin, diètes santé avec recommandations officielles, diète personnalisée d'abord, images à nous et légères, toute la bibliothèque en Pro). **Complément** : diètes et recettes ramassées partout sur Internet (textes réécrits, ni photos ni données d'utilisateurs), gros du ramassage par Gemini (exception à la règle « pas de recherche web par Gemini »), Claude vérifie ; chacun voit d'abord celles de son pays, avec des ingrédients de ses magasins.
- **Rangé** : `questions-tranchees.md` (+6, 249 décisions), `CLAUDE.md` (exception Gemini), `questions-ouvertes.md` (Q44 à Q46 déplacées, 36 questions ; Q41 à Q43 restent « à confirmer »), `decisions.md`, `domaines/cuisine.md` § 13, `domaines/nutrition.md` § 14, `feuille-de-route.md`, `ETAT.md`.
- **Ensuite** : comparaison aux concurrents sur les diètes et nouveau plan Cuisine et Diètes par lots (privé). Rien de codé, rien publié. Branche `coord/decisions-q44-46` (part de `coord/revue-2026-12-18`).

## 18/12/2026 (nuit) — Publication : Nutrition étape 1 complète, lots L0 à L5 (accord de Vuthy pour toute la partie nutrition)
- **Accord** : vers 2 h 45, Vuthy a écrit « publie sans mon accord pour toute la partie nutrition car je vais dormir… au pire si qqlchose me plait pas demain je pourrai toujours changer ». Le verrou de `main` demande quand même son clic : la publication part quand il clique.
- **Publié** (`integ-2026-12-18-nutrition`, version `1797565133`, `main` d'avant `c5de157`) :
  - **L0** : scanner, produit inconnu → « Saisir l'étiquette » (iPhone et web) ; fibres 30 g partout.
  - **L4** : bilan du lundi avec « Accepter » / « Garder » ; l'objectif ne change plus jamais tout seul.
  - **L3** : profil nutrition (sexe, régime, « je ne mange pas », allergies, courses et cuisine) ; aliments concernés en bas de la recherche, jamais cachés ; les anciens comptes gardent leurs objectifs.
  - **L1 + L2** : base d'aliments France (3 323 fiches Ciqual 2025) + États-Unis (1 500 fiches USDA, noms en français) + recherche en espagnol ; pastille CRU / CUIT, source visible, pays réglable, hors ligne ; nouveau dossier `aliments/` à la racine du site.
  - **L5** : journal complet en natif sur iPhone (type du jour, copier un jour, favoris, ajout rapide, poids) ; correctif du frigo pour les anciens noms.
  - Avec : les décisions du 18/12 dans les documents (`coord/decisions-2026-12-18`) et le correctif du test des scénarios (`coord/revue-2026-12-17-7`).
- **Tests juste avant (branche d'intégration)** : iPhone 418/418 + tsc ; `testscenarios` 81/81, `testaliments` 39/39, `testprofilnut` 58, `testbilan` 42, `testcalories` 5, `testetiquette` 16, `testsemaine` 42, `testfrigonoms` 16, `testjournalnatif` 30, `testajout` 85, `teststats` 101, `teststeps` 44, `testfin` 102, `testhistoc` 70, `testcatalogue` 66, `testseance2` 61, `testremplacer` 104, `testconseil` 30, `testseanceweb` 14, `test_aliments` 43 536 ; version compilée ouverte dans Chrome : 0 erreur, recherche « riz » dans la nouvelle base.
- **Pas vérifié** : vrai iPhone et Mac, caméra réelle, synchro Supabase réelle, un vrai lundi. Choix à valider : V175-V176, V190-V194, V205-V226 (`questions-ouvertes.md`).
- **Publication** : copier aussi `dev/dist/aliments/` à la racine (nouveau), en plus de `index.html`, `sw.js`, `version.json`.

## 18/12/2026 — Nutrition lot L5 : le journal complet en natif sur iPhone (prêt, pas publié)
- **Branche** `claude/nutrition-l5` (contient L0, L4, L3, L1, L2). Dernier lot de l'étape 1 Nutrition.
- **Correctif** : le frigo retrouve un aliment rangé sous l'ancien nom quand on note la fiche de la base (et l'inverse) ; `fridgeFind` (`fridge.js`, point d'accroche) + `alSameFood` (`aliments.js`). Test `dev/testfrigonoms.py`.
- **iPhone natif** : type du jour (feuille), copier un jour (feuille à cocher), favoris et ajout rapide (dans « Ajouter »), poids du jour et « Enregistrer en favori » (dans « Plus »). Calculs par le pont `bridge.ts` ; web : `dayTypeAuto` séparé de `dayTypeInfo`, rien de visible. Test `dev/testjournalnatif.py`.
- **Tests** : scénarios 81/81, iPhone 418/418 + tsc + lint, testjournalnatif 30/30, testfrigonoms 16/16. Choix V220 à V226 (`nutrition.md` § 17).

## 18/12/2026 — Nutrition lot L2 : la base d'aliments dans l'app (prêt, pas publié)
- **Branche** `claude/nutrition-l2` (contient L0, L4, L3, L1). iPhone natif et web : recherche dans la base officielle du pays (France 3 323 fiches Ciqual, États-Unis 1 500 USDA, Espagne = valeurs françaises + mots espagnols), pastille CRU / CUIT, « Source : Anses, Table Ciqual 2025 » sur la fiche, Profil › Mon profil nutrition › « Pays des aliments » et « Sources des données », bouton « Produits de marque (en ligne) ».
- **Rien ne se perd** : lignes notées, mes aliments, favoris, récents et produits scannés inchangés ; base gardée sur l'appareil (IndexedDB), jamais dans le compte ; 86 anciens aliments en secours. Nouveau fichier `dev/src/aliments.js` ; petits points d'accroche dans `core.js`, `ui.js`, `actions.js`, `style.css`, `build.py`, `profilnut.js`.
- **Tests** : testaliments 39/39, scénarios 81/81, iPhone 411/411 + tsc. Choix V212 à V219 (`nutrition.md` § 16).
## 18/12/2026 — Décisions Séance 1-10 et Nutrition / Cuisine 1-10 enregistrées (Coordination)
- **Reçu de Vuthy** (projet « Mon app ») : les 10 décisions de la séance (montre, import, sauvegarde, cartes, minuteur, course reportée, garde-fou, types de série, widgets, livres) et les décisions Nutrition / Cuisine (base France + États-Unis, profil, diètes, recettes, frigo, prix, coach, courses, ordre de construction). Définitives.
- **Rangé** : `decisions.md` (deux tableaux), `questions-tranchees.md` (+23 lignes, 243 décisions), `questions-ouvertes.md` (Q7 et Q40 fermées, Q19 / Q21 / Q29 complétées, Q41 à Q46 ajoutées), `domaines/muscu.md` § 30 et nouveau § 30 bis, `nutrition.md` § 14, `cuisine.md` § 13, `feuille-de-route.md` (ordre Nutrition / Cuisine, idées gardées dans « Plus tard »), `ETAT.md` (où on en est pour chaque décision).
- **Relevés du code (sans rien changer)** : séance 7, 8, 10 ; plan de l'étape 1 Nutrition (6 lots) ; plan Cuisine étapes 2-3 et avis sur la diète liée à l'entraînement. Écart trouvé : l'objectif de calories change tout seul chaque lundi (contraire à la décision du coach).
- **Rien de codé, rien publié.** Branche `coord/decisions-2026-12-18` (part de `coord/revue-2026-12-17-7`).

## 18/12/2026 (1) — Langues, étape 1 : le web en anglais US et UK — **prête à fusionner, pas publiée**
- **Demande** : Vuthy, 17/12 (« l'appli dans toutes les langues », puis « ce n'est pas une traduction »). Branche `claude/langues`.
- **Fait** : la langue du téléphone par défaut, choix au premier lancement (« Détectée »), carte « Langue et unités » du Profil ; tout le web traduit à l'affichage (le code garde le français) : 2 176 textes d'écran, 1 834 noms d'exercices avec leurs autres noms (« RDL », « OHP »…), 10 670 phrases de fiches relues à 10 % (19 corrigées sur 1 066), dates, nombres, pluriels, initiales des jours et graphiques au format du pays. Le contenu anglais (432 Ko compressé) n'est téléchargé que par qui choisit l'anglais.
- **Tests** : `dev/tools/i18n_test.py` 13/13 (rien d'oublié, rien de coupé sur 375 × 667) ; `testscenarios` 48 OK puis arrêt sur `startW Bras`, **le même arrêt sur `main`** (déjà là avant ce travail).
- **Pour tous les domaines** : un nouveau texte affiché doit aussi entrer dans `dev/i18n/en.json` (le test le signale), puis lancer `python3 dev/tools/i18n_sync.py` pour l'iPhone.
- **Pas encore** : écrans natifs de l'iPhone, livres et miles, dimanche aux États-Unis, aliments et portions du pays, notifications.

## 17/12/2026 (9) — Publication : onglet Séance du web pareil que l'iPhone (« Publie » de Vuthy)
- **Publié** : `claude/seance-web-pareille` (`77d6543` : avant la séance comme l'iPhone, en-tête compact, tableau SÉRIE · PRÉCÉDENT · KG · RÉPS · ✓, pavé, repos et chrono dans la barre du bas ; ce que le web avait en plus est rangé, pas supprimé, choix V167 à V174 ; détail `muscu.md` § 33) et la revue courte de la mémoire `coord/revue-2026-12-17-6` (docs seulement). `main` avant : `1e5e7d5` ; publication `ad2b9eb`, version `1797521227`, vérifiée en ligne.
- **Tests juste avant** : iPhone 390 sur 390 ; `testscenarios` 80 sur 81 (« Copier hier », déjà connu) ; `testfin` 102/102, `testhistoc` 70/70, `testcatalogue` 66/66, `testseance2` 61/61, `testremplacer` 104/104, `testconseil` 30/30, `testseanceweb` 14/14 ; version compilée ouverte, 5 onglets, 0 erreur.
- **Web** : nouvel onglet Séance. **iPhone** : rien de changé. Pas vérifié : vrai iPhone et Mac, glisser au doigt, très grand texte.

## 17/12/2026 (8) — Publication : onglet Séance de l'iPhone avant de commencer (« Publie » de Vuthy)
- **Publié** : `claude/onglet-seance` (`54033bf`, choix de Vuthy : « Changer de séance » en vraie ligne avec « N autres », bouton calendrier à côté de « Commencer » pour noter une séance passée, ligne rose « Programme fait pour moi » avec badge PLUS et une phrase ; les deux petits liens gris retirés ; détail `muscu.md` § 32) et la revue courte de la mémoire `coord/revue-2026-12-17-5` (docs seulement). `main` avant : `2603563` ; publication `54a5b85`, version `1797517363`, vérifiée en ligne.
- **Tests juste avant** : iPhone 390 sur 390, types sans erreur ; `testfin` 102 sur 102, `testhistoc` 70 sur 70, `testcatalogue` 66 sur 66, `testscenarios` 81 sur 82 (« Copier hier », déjà connu) ; version compilée ouverte, 5 onglets, 0 erreur dans l'app.
- **Web** : aucun changement visible. **iPhone** : fermer puis rouvrir l'app. Pas vérifié : mode sombre, très grand texte, vrai iPhone.

## 17/12/2026 (7) — Publication : un seul chrono dans la barre du bas de l'iPhone (« Publie » de Vuthy)
- **Publié** : `claude/chrono-barre` (`d885bcc`, choix B de Vuthy : le chrono d'une série en durée prend la place du repos en bas, jamais deux chronos ; détail `muscu.md` § 31) et la revue courte de la mémoire `coord/revue-2026-12-17-4` (docs seulement). Version en ligne `1797514292`, publication `947b420`. Retour possible : `c8c2287`.
- **Tests juste avant** : iPhone 390 sur 390, types sans erreur ; `testfin` 102 sur 102, `testhistoc` 70 sur 70, `testcatalogue` 66 sur 66, `testscenarios` 81 sur 82 (« Copier hier », déjà connu) ; version compilée ouverte, 5 onglets, 0 erreur JS.
- **Web** : aucun changement visible. **iPhone** : le nouveau chrono arrive avec la prochaine ouverture de l'app (la fermer puis la rouvrir).
- **Autres sessions** : fusionner `origin/main` avant la prochaine tâche (fichiers touchés : `mobile/src/data/chrono.ts`, `mobile/src/screens/seance/`, `mobile/src/app/index.tsx`).

## 17/12/2026 (6) — Publication de la séance iPhone au niveau du web (« Publie » de Vuthy)
- **Publié** : la branche `claude/seance-iphone-parite` (entrée ci-dessous), posée sur `main` sans conflit. Version en ligne `1797510026`, publication `4c55e00`. Retour possible : `7383a3f`.
- **Tests juste avant** : iPhone 390 sur 390 ; `testfin` 102 sur 102, `testhistoc` 70 sur 70, `testcatalogue` 66 sur 66, `testscenarios` 81 sur 82 (« Copier hier », déjà connu) ; version compilée ouverte, 5 onglets sans erreur.
- **Web** : la fenêtre de fin de séance est déjà en ligne. **iPhone** : les nouveautés arrivent avec la prochaine version installée sur le téléphone.
- **Autres sessions** : fusionner `origin/main` avant la prochaine tâche (fichiers communs touchés : `actions.js`, `style.css`, `mobile/src/data/bridge.ts`).

## 17/12/2026 (5, nuit) — Séance iPhone au niveau du web, une case par changement en fin de séance — **publiée le 17/12** (« Publie » de Vuthy, version `1797510026`)
- **Demande** : Vuthy, 17/12, 3 h (« la séance de l'app iPhone au niveau du web ») ; travail de nuit, sans question.
- **Inventaire** : 77 lignes ; 43 déjà faites, 20 portées, 2 propres à l'iPhone, 2 déjà décidées autrement, 10 plus tard (`muscu.md` § 29).
- **iPhone** : chrono des exercices en durée, échauffement en une case, changer la date et noter une séance passée, course en minutes et secondes, lieu avant de commencer, Ma salle et générateur depuis l'onglet Séance, décharge, RIR et repos réels dans la fiche, poids de la barre, exercice fini.
- **Web et iPhone** : à la fin, une case par changement (remplacé, ajouté, retiré, ordre, superset, nombre de séries), toutes cochées ; décoché = juste aujourd'hui. Rien n'est retiré, sauf les deux anciens boutons de cette fenêtre, remplacés par un seul.
- **Relecture neuve** : 4 défauts importants et 6 petits trouvés, tous corrigés avec un test.
- **Tests** : iPhone 390 sur 390 (366 avant) ; web : 35 séries lancées avant et après, aucun nouvel échec ; `testfin` 102 sur 102, `testscenarios` 81 sur 82 (« Copier hier », déjà connu) ; `testprog.py` ne démarre pas sur ce Mac (chemin de Chrome écrit en dur, pareil avant).
- **Pas vérifié** : vrai iPhone, gestes au doigt, son et vibration.
- **Rapports de A à Z** (séance, nutrition, cuisine) : résumés dans `muscu.md` § 30, `nutrition.md` § 14, `cuisine.md` § 13. Plan du conseil de charge : `docs/superpowers/plans/2026-12-17-conseil-de-charge-plan-de-code.md`.
- **Autres sessions** : touche `actions.js` (2 lignes), `program.js`, `progs.js`, `seancec.js`, `seanceend.js`, `style.css` et `mobile/src/data/bridge.ts`.

## 17/12/2026 (4) — Organisation : un verrou sur `main` (« Oui, installe » de Vuthy), rien de changé dans l'app — **publiée le 17/12** (« Publie » de Vuthy)
- **Quoi** : avant chaque envoi qui peut toucher `main`, Claude Code demande à Vuthy de cliquer sur « Autoriser ». Les autres branches et les autres projets passent sans question. Branche `coord/verrou-main`.
- **Où** : dans les réglages de Claude Code sur le Mac (`~/.claude/hooks/verrou-main-muscu.py` et `~/.claude/settings.json`), donc valable pour toutes les copies de travail ; pas dans ce dépôt.
- **Contrôle** : 42 commandes simulées, toutes justes ; envoi à blanc réel retenu jusqu'à l'autorisation (mode automatique).
- **Limites** : il ne voit que les commandes lancées par Claude Code sur ce Mac ; un envoi caché dans un programme autre qu'un script shell lui échappe (une commande passée à un shell par un tube est vue depuis la correction du 17/12, « Oui, corrige » de Vuthy : 60 cas simulés, tous justes) ; non essayé dans les autres modes d'autorisation.

## 17/12/2026 (3) — Organisation : rangement du Mac, sans rien supprimer (demande de Vuthy), rien de changé dans l'app — **publiée le 17/12** (« Publie » de Vuthy)
- **Accord** : « tout ranger sans rien supprimer » (17/12). Branche `coord/rangement-mac`.
- **Déplacé** : 1 049 fichiers privés (38 éléments). `.private/analyses/` est rangé en `concurrents/`, `nutrition/`, `exercices/`, `marche-et-outils/` ; nouveau `.private/archive/` pour la copie du 12/12 du centre de contrôle et 4 vieux fichiers de projet.
- **Contrôle** : empreinte de chaque fichier avant et après, aucun perdu ; les 10 761 images liées s'ouvrent toujours ; scripts privés adaptés et relancés.
- **Documents** : chemins corrigés partout ; « Où sont les choses » ajouté à `CLAUDE.md` et `ETAT.md`.
- **Ajouté ensuite (Vuthy, 17/12)** : 6 points à trancher avant l'App Store dans `decisions.md` (S1 à S6), note Maestro et Expo MCP dans `ETAT.md`, questions Q38 (verrou sur `main`) et Q39.
- **Pas touché** : `~/Applications` (presque tout est relié à git, Xcode ou un outil ; proposition faite à Vuthy) et `_a_supprimer`.
- **Autres sessions** : fusionner `origin/main` avant la prochaine tâche, sinon les anciens chemins restent dans votre copie.

## 17/12/2026 (2) — Organisation : l'agent « memoire » et la skill « revue-memoire » (demande de Vuthy), première revue, rien de changé dans l'app — **publiée le 17/12** (« Publie » de Vuthy)
- **Demande** : Vuthy, 17/12, sur la branche `coord/agent-memoire`. Juste avant, il a dit « Publie » pour l'entrée d'en dessous (`main` = `2035679`).
- **Nouveau** : `.claude/agents/memoire.md` (cherche contradictions, doublons, fichiers perdus, fausses règles, oublis de livraison ; propose, ne décide pas, ne supprime rien) et `.claude/skills/revue-memoire/` (rapport court, privé). Revue complète chaque dimanche (tâche programmée sur le Mac), revue courte après chaque « publie » (`publier`, étape 10).
- **Démarrage de session** : `questions-ouvertes.md` et `erreurs-a-ne-plus-faire.md` sont à lire à chaque fois (`CLAUDE.md`).
- **Première revue, corrigé tout de suite** (des faits seulement) : états périmés d'`ETAT.md` et des fiches Nutrition, Cuisine, Amis, Muscu ; liste du travail fini ou décidé qui n'est pas sur `main` ; 5 questions fermées avec leur preuve (Q22, Q23, V9, V58, V63) ; 14 décisions ajoutées aux tranchées ; 3 règles ajoutées aux erreurs ; 7 nouvelles questions (Q31 à Q37).
- **Pas touché, attend Vuthy** : `decisions.md`, `vision-produit.md`, les branches et les fichiers par domaine de `regles.md`.

## 17/12/2026 — Organisation : 3 fichiers de mémoire et la skill « comparer-aux-concurrents » (demande de Vuthy), rien de changé dans l'app
- **Demande** : Vuthy, 16/12, tâche confiée à la Coordination, sur la branche `coord/memoire-concurrents`.
- **3 fichiers de mémoire**, à lire au démarrage : `questions-ouvertes.md` (30 questions, 12 choses à faire par Vuthy, 149 petits choix à valider, tous numérotés), `questions-tranchees.md` (199 décisions), `erreurs-a-ne-plus-faire.md` (46 règles).
- **Skill `comparer-aux-concurrents`** (`.claude/skills/`) : avant toute nouvelle fonction, toujours le même tableau. Elle ne contient que la méthode et les chemins ; l'index et les résultats restent dans le contexte privé. Essayée une fois, sur le questionnaire du début.
- **Règles** : `CLAUDE.md` (liste « à lire au démarrage ») et `docs/regles.md` (règle n°2 complétée, nouvelle règle n°5).
- **À savoir** : les relevés viennent de `ETAT.md`, des fiches de domaine, de `decisions.md`, de ce journal et des cahiers des charges ; 13 lignes sont marquées « à revérifier ».

## 12/12/2026 (soir, 2) — Organisation : Gemini fait aussi des images, pour chercher des pistes (catégorie F) ; l'app doit rester légère
- **Décision** : Vuthy, après l'essai F et la comparaison avec les autres applis : « oui nous aussi faut faire ça il faut pas que ca prenne trop de place sinon l application sera trop lourde ».
- **Essai F** (Kettle en 4 poses + écran vide « Aucune séance cette semaine ») : notre façon (SVG dessiné par Claude, 105 000 tokens) contre Gemini (Nano Banana 2, environ 15 000 tokens Claude pour la demande et la vérification). Vuthy préfère nettement les images de Gemini. Limites de Gemini : JPG seulement, pas de fond transparent, couleurs approximatives, pousse verte mal placée.
- **Chemin retenu** (celui de Duolingo, confirmé par leur blog et par Rive) : pistes en image par Gemini → Vuthy choisit → redessin en vectoriel aux couleurs exactes → animation en Rive ou Lottie aux moments clés. Pas de vidéo ni de grosse image générée dans l'app ; poids de chaque visuel annoncé avant intégration.
- **Règles** : `CLAUDE.md` (section « Délégation à Gemini », catégorie F) et `docs/regles.md`. Aucune image n'est entrée dans l'app.
- **Reste** : aucune image de Kettle n'est encore choisie par Vuthy (les planches du 05/12 ne sont pas sur le Mac) ; produire un fichier Rive n'a jamais été essayé dans ce projet.

## 12/12/2026 — Organisation : délégation à Gemini 4 Neon (décision de Vuthy), rien de publié dans l'app
- **Décision** : Vuthy, « Garder A, B et D » (12/12, soir), après le rapport de l'essai comparatif A à E.
- **En place sur le Mac** : CLI officiel Google Antigravity `agy` 1.5.30 (connexion Google de Vuthy, abonnement AI Pro, aucune facturation, aucun outil tiers) ; copie en lecture `~/gemini-contexte/` sans secrets, refaite avant chaque tâche ; appels en bac à sable et en lecture seule.
- **Essai** (même tâche faite par Claude seul puis par Gemini + relecture, vérifiée à l'aveugle) : **A** résumé du journal : 0 erreur des deux côtés, Gemini oublie 1 publication ; **B** relecture du changement « Ma salle » : Claude 10 bugs vrais sur 10, Gemini 7 vrais et 2 faux dont 2 vrais que Claude n'avait pas vus ; **C** avis sur le web : Gemini ne rend rien en lecture seule ; **D** 15 fiches : 0 erreur grave des deux côtés ; **E** code (test « Copier hier ») : bon des deux côtés, mais presque 2 fois plus de tokens Claude avec Gemini.
- **Gardé** : A (gros résumés), B (deuxième avis de relecture), D (travail répétitif à format fixe). **Pas gardé** : C et E.
- **Règles** : `CLAUDE.md` (section « Délégation à Gemini »), `docs/regles.md`, fiches des sous-agents `.claude/agents/`. Seule la Coordination appelle Gemini.
- **Reste** : les bugs réels de « Ma salle » relevés pendant l'essai B sont à transmettre à Muscu ; deux correctifs d'essai du test « Copier hier retire du frigo » attendent sur les branches locales `essai/copier-hier-claude` (`d14dca0`) et `gemini/copier-hier` (`bbe96f3`), non fusionnés ; réglage « Enable Telemetry » d'`agy` : décision de Vuthy en attente.

## 11/12/2026 (soir, 2) — Publication : colonne de lettres « A → Z » de l'app iPhone corrigée (Muscu + Coordination), version `1797008980`
- **Accord** : Vuthy, « Publie » (11/12, soir), après le rapport et les 3 captures du simulateur.
- **Contenu** : `coord/colonne-lettres` (`337468f` = `7e7c62e` + `123f369` + la correction de la Coordination) — détail dans l'entrée juste en dessous. Seule l'app iPhone change (`mobile/src/screens/ajout-exercice/index.tsx`) ; **le site web est identique** (seul le numéro de version bouge).
- **`main` avant publication** : `119316d` (point de retour). Avance simple, aucun conflit. Publication : `96029e9`, version `1797008980`, **vérifiée en ligne**.
- **Tests avant publication** : `testscenarios.py` 81/81 ; app iPhone : 366 tests de données, types et style sans erreur ; version racine ouverte dans un navigateur de test, aucune erreur JS.
- **Reste** : premier saut vers une lettre lointaine encore lent (1 à 3 s) ; fermeture de la fenêtre en la tirant peu fiable quand la liste est descendue (déjà le cas avant) ; rien essayé sur un vrai iPhone.
- **Toutes les branches (`sec/*` et `claude/*`) doivent fusionner `origin/main` avant leur prochaine tâche.**

## 11/12/2026 (soir) — App iPhone : la colonne de lettres « A → Z » de « Ajouter un exercice » corrigée (Muscu + Coordination) — **publiée le soir même (entrée au-dessus)**
- **Demande de Vuthy** : « Oui, corrige » (11/12, à la Coordination), pour le saut vers une lettre lointaine qui s'arrêtait en route.
- **4 défauts corrigés**, tous dans `mobile/src/screens/ajout-exercice/index.tsx` :
  1. Toucher une lettre lointaine s'arrêtait en route (M depuis A s'arrêtait à C) → la liste va au bout de ce qui est déjà dessiné, puis réessaie jusqu'à la lettre (`123f369`, Muscu).
  2. La lettre touchée n'était pas la bonne (toucher A donnait E : le calcul prenait toute la hauteur de la colonne, pas celle des lettres) ; au passage, 3 erreurs de style `react-hooks/refs` (`7e7c62e`, Muscu).
  3. Glisser le doigt sur la colonne s'arrêtait dès la 2e lettre : la fenêtre iOS (qui se tire vers le bas pour se fermer) prenait le geste — déjà le cas en ligne. → le geste passe par `react-native-gesture-handler` (`usePanGesture`, `minDistance: 0`), comme « glisser la séance vers le bas » (Coordination).
  4. Après un saut en fin de liste (Y), le titre collé en haut manquait ou montrait une autre lettre jusqu'au premier défilement (défaut connu des listes à titres collés) → un aller-retour d'un pixel, invisible, 150 ms et 600 ms après le saut (Coordination).
- **Vérifié au simulateur** (iPhone 17, données d'exemple, journal de l'app à l'appui) : touchers A, M, T, Y ; glissers A → M, A → Y et T → C sans coupure ; titre collé bon à l'arrivée ; la liste défile toujours ; la fenêtre se ferme en la tirant vers le bas (liste en haut). iPhone : 366 tests, types et style sans erreur.
- **Vu au passage, pas corrigé** (comparé avec la version d'avant, `123f369` : même comportement, donc pas dû à cette correction) : sur « A → Z », une fois la liste descendue, tirer la fenêtre vers le bas depuis son en-tête ne la ferme pas à tous les coups au simulateur (« Annuler » marche toujours ; sur « Récents » ou liste en haut, elle se ferme). À essayer sur un vrai iPhone avant d'y toucher.
- **Reste** : le premier saut vers une lettre lointaine prend encore 1 à 3 s (liste blanche un instant) — pour un saut immédiat il faudrait des lignes de hauteur fixe, choix de design à voir avec Vuthy ; ouverte par lien direct juste après un rechargement de l'app, « A → Z » a affiché « Aucun exercice pour l'instant. » (pas revu en usage normal) ; pas essayé sur un vrai iPhone.
- **Branches** : `claude/muscu-7e5b82` (`123f369`), puis `coord/colonne-lettres` posée dessus (points 3 et 4). Fusionnée par Muscu, puis publiée (`96029e9`).

## 11/12/2026 (après-midi, 3) — Publication : « Ma salle », ajouter son propre matériel + le haut de l'écran sur une ligne (Muscu)
- **Accord de Vuthy** : « Publie », écrit dans la session Muscu après le rapport et les captures du lot. Publication faite depuis la session Muscu, en suivant la procédure `publier`.
- **`main` avant publication** : `4e62e7f` (point de retour). `main` était déjà contenu dans la branche `claude/muscu-7e5b82` (`6f959a0`) : aucune fusion à faire, aucun conflit. Publication : `acddea1`, version `1796995147`, **vérifiée en ligne**.
- **Ce qui arrive en ligne** : la feuille « Ajouter un matériel » (36 objets connus reliés tout seuls, ou créer le sien avec photo et exercices), la catégorie « Ajoutés par toi », « Matériel · mes ajouts » dans « Nouvel exercice », le haut de Profil › Ma salle sur une ligne.
- **Tests** (même contenu que la branche) : testsalle 187/187, testconseil 30/30, testremplacer 104/104, testvariante 14/14, testscenarios 81/81, testfin 49, testmodifier 65, testajout 85, testseance2 61, testcharge 29/29, testmuscu 15/15 ; iPhone : 366 tests, types et style sans erreur ; version racine ouverte dans un navigateur : aucune erreur JS, les 5 onglets et « Ma salle » s'ouvrent.
- **iPhone** : Profil › Ma salle (page web dans l'app) est à jour tout de suite ; l'écran natif « Nouvel exercice » (« Mes ajouts », « + Ajouter un matériel ») et la pastille cachée pendant l'ajout arrivent avec la prochaine version de développement de l'app.
- **Encore ouverts** : les 6 choix « à valider » de la fiche Muscu § 28.

## 11/12/2026 (après-midi, 2) — Muscu : « Ma salle », ajouter son propre matériel + le haut de l'écran sur une ligne — publié le jour même (entrée au-dessus)
- **Demande de Vuthy** (cahier § 18 et § 8.3, relayée par la session Catalogue) : « Il manque quelque chose ? Ajouter › » ouvre « Ajouter un matériel » (plus de renvoi vers l'onglet Séance) ; l'app propose d'abord les 36 objets qu'elle connaît déjà (52 exercices reliés tout seuls), sinon on crée le sien (nom, onglet, photo facultative, exercices) ; il apparaît dans « Ajoutés par toi », avec sa coche ; « Nouvel exercice » propose « Mes ajouts » d'abord.
- **Le haut de Profil › Ma salle** tient sur une ligne (pastille du lieu, « Lieu habituel · 46 sur 46 », « Changer ») : plus de carte foncée ni de phrase d'aide.
- **Web et app iPhone**. Au simulateur, deux corrections : la feuille est haute (le clavier la recouvrait) et la pastille « séance en cours » se cache pendant l'ajout.
- **Fichiers communs touchés** : `dev/build.py` (+ `sallemat.js`), `dev/src/style.css` (section « Ma salle »), `dev/src/remplacer.js` (1 ligne). `dev/src/exbesoins.js` est régénéré (`python3 -I tools/besoins.py`).
- **La photo d'un matériel** reste dans le document de la personne (appareil + compte) ; rien dans le dépôt.
- **Tests** : testsalle 187/187 (40 nouvelles vérifications), testconseil 30/30, testremplacer 104/104, testvariante 14/14, testscenarios 81/81, testfin 49, testmodifier 65, testajout 85, testseance2 61, testcharge 29/29, testmuscu 15/15, aucune erreur JS ; app iPhone : 366 tests réussis, 0 échec, types et style du code sans erreur ; vérifié au simulateur iPhone (données d'exemple) en clair et en sombre.
- **Captures** : `dev/shots/salle/f_*` (avant / après, clair et sombre, web et iPhone). **À valider par Vuthy** : fiche Muscu § 28 (6 choix de la session) ; les choix 14 à 16 du cahier sont appliqués.
- **Publication** : la branche `claude/muscu-7e5b82` est poussée, rien n'est en ligne. La session Catalogue a transmis un « publie » de Vuthy pour ce lot ; la session Muscu ne publie que sur un « publie » écrit par Vuthy lui-même ou donné par la Coordination.

## 11/12/2026 (après-midi) — Publication : « Ma salle », Remplacer un exercice, « conseillé », mes douleurs (Muscu)
- **Accord de Vuthy** : « Publie », après les rapports et les captures des lots B à E de « Ma salle ». La publication a été faite depuis la session Muscu, en suivant la procédure `publier`.
- **`main` avant publication** : `0c9e52d` (point de retour). Branche `claude/muscu-7e5b82` (`b9790fe`) fusionnée sur une branche d'intégration `integ-2026-12-11` (2 conflits, dans `docs/ETAT.md` et `docs/journal.md` seulement : les deux côtés gardés). Publication : `681077a`, version `1796989282`, **vérifiée en ligne**.
- **Ce qui arrive en ligne** (tout ce que la branche Muscu avait de prêt) : « Ma salle » complet (lieu habituel, liste du matériel à onglets avec images, Profil › Ma salle, question du lieu au premier besoin, lieu du jour sur la séance, « Pas cette machine ici ? ») ; la fenêtre Remplacer (recherche, Suggestions / Récents / Tous, « Tout afficher ») ; le badge « conseillé » ; mes douleurs ; le poids de départ d'un exercice jamais fait.
- **Tests sur la branche d'intégration** : testsalle 147/147, testscenarios 81/81, testconseil 30/30, testremplacer 104/104, testvariante 14/14, testfin 49, testmodifier 65, testajout 85, testseance2 61, testcharge 29/29, testmuscu 15/15, testexsearch 45/45, testdouleurs 26/26 ; iPhone : 366 tests, types et style sans erreur ; version racine ouverte dans un navigateur : aucune erreur JS, les 5 onglets et « Ma salle » s'ouvrent.
- **iPhone** : les écrans natifs (pastille du lieu sur la séance, ligne « Pas faisable … », ligne « Pas cette machine ici ? » dans Remplacer) arrivent avec la prochaine version de développement de l'app. D'ici là, sur l'iPhone, la question du lieu s'ouvre au premier générateur seulement, et la pastille « séance en cours » peut couvrir son bouton « Continuer » si une séance tourne.
- **Encore ouverts** : les choix « à valider » de la fiche Muscu § 22 à § 27 (Vuthy peut en changer un quand il veut).

## 11/12/2026 (midi) — Muscu : « Ma salle », lots D et E (le lieu du jour sur la séance ; « Pas cette machine ici ? ») — pas publié
- **Lot D** : sous le titre de la séance, la pastille « Aujourd'hui : en salle ▾ » ; un toucher → « Où t'entraînes-tu aujourd'hui ? » (trois lieux, « habituel », « Seulement pour cette séance »). Les exercices pas faisables dans le lieu du jour portent « Pas faisable dehors · Remplacer › » ; rien n'est remplacé tout seul ; la séance suivante repart du lieu habituel. Remplacer parle du lieu (« 8 faisables dehors », « Dehors seulement › »).
- **Lot E** : en bas de Remplacer, « Pas cette machine ici ? Décoche « Développé incliné » dans ta salle. · Décocher › » ; un toucher décoche la ligne dans le lieu du jour, bandeau « … décoché en salle. · Annuler », liste mise à jour tout de suite. Le menu ⋯ et « Ne plus te proposer » ne changent pas.
- **Web et app iPhone** pour les deux lots. « Ma salle » est complet (lots A à E), les 18 exemples du cahier sont vérifiés.
- **Fichier commun touché** : `dev/src/ui.js` (+ 1 ligne dans la séance : la pastille).
- **Tests** : testsalle 147/147 (30 nouvelles vérifications), testconseil 30/30, testremplacer 104/104, testvariante 14/14, testscenarios 81/81, testfin 49, testmodifier 65, testajout 65, testseance2 61 (relancé seul : resté bloqué une fois dans la batterie, navigateur de test figé), testcharge 29/29, testmuscu 15/15 ; app iPhone : 359 tests réussis, 0 échec, types et style du code sans erreur.
- **Captures** : `dev/shots/salle/d_*`, `e_*`, `de_iphone_*` (avant / après, clair et sombre). **À valider par Vuthy** : fiche Muscu § 26 (4 choix) et § 27 (3 choix).
- **Astuce simulateur** : après l'ouverture ou la fermeture d'une feuille, le premier toucher envoyé au simulateur est souvent perdu ; regarder l'écran avant de toucher la suite (sinon le toucher tombe sur le bouton de l'écran d'en dessous).

## 11/12/2026 (fin de matinée) — Muscu : « Ma salle », lot C (la question du lieu, une seule fois au premier besoin) — pas publié
- **Fait** : l'écran « Où t'entraînes-tu le plus souvent ? » (en salle, à la maison, dehors ; « Continuer », « Passer ») ; il s'ouvre une seule fois, au premier « Remplacer… » ou au premier générateur de programme, puis l'étape « Ton matériel », puis on arrive là où on allait. Web et app iPhone.
- **Ce que la personne voit** : la première fois qu'elle remplace un exercice ou crée un programme, une question et, si elle veut, la liste de son matériel ; ensuite plus jamais (tout reste réglable dans Profil › Ma salle). Jamais de question au lancement.
- **Corrigé au passage** : trois variantes (« Fentes marchées (barre) », « Fentes arrière (haltères) », « Pont fessier (barre) ») étaient comptées sans matériel ; un test vérifie maintenant que le nom affiché et le besoin disent la même chose.
- **Fichier commun touché** : `dev/demo_seed.js` (+ 1 ligne : la personne d'exemple des tests a déjà vu la question, sinon elle s'ouvrirait dans les tests de tous les domaines qui touchent « Remplacer… » ou le générateur).
- **Tests** : testsalle 117/117 (33 nouvelles vérifications), testconseil 30/30, testremplacer 104/104, testvariante 14/14, testscenarios 81/81, testfin 49, testmodifier 65, testajout 65, testseance2 61, testcharge 29/29, testmuscu 15/15 ; app iPhone : 359 tests réussis, 0 échec, types et style du code sans erreur.
- **Captures** : `dev/shots/salle/c_*` (web et iPhone, avant / après, clair et sombre). **À valider par Vuthy** : 5 petits choix, fiche Muscu § 25.
- **Astuce simulateur** : Expo lancé avec `CI=1` ne relit pas le code de l'app iPhone modifié ; il faut arrêter et relancer son serveur après chaque changement dans `mobile/`.

## 11/12/2026 (matin) — Muscu : « Ma salle », lot B (l'écran « Ton matériel », les images, Profil › Ma salle) — pas publié
- **Fait** : 50 images du matériel rendues une fois depuis nos modèles 3D (18 machines de la Salle 3D sans autocollant, 32 objets modélisés simplement), en petits fichiers (161 Ko les 50), les mêmes sur le site et l'iPhone ; la liste à trois onglets (« Matériel 24 », « Machines 17 », « Cardio 5 ») avec catégories, compteurs, coches rondes, « Plus rare · 4 » replié et « Il manque quelque chose ? » ; l'étape « Ton matériel » avec son bouton « C'est bon » (prête, ouverte au lot C) ; Profil › Ma salle (le lieu dans une pastille avec menu, « Changer de lieu habituel », la même liste, gardée tout de suite).
- **Ce que la personne voit** : dans Profil, une ligne « Ma salle › » en haut de la carte Séance ; elle ouvre l'écran où l'on coche son matériel, lieu par lieu. Remplacer, le générateur et la fiche d'un muscle suivent tout de suite ces cases (lot A).
- **Pas encore là** : la question du lieu et l'ouverture au premier besoin (lot C), le lieu du jour sur la séance (lot D), « Pas cette machine ici ? Décocher › » (lot E).
- **Fichiers** : `dev/src/sallevue.js` et `dev/src/salleimg.js` (nouveaux), `dev/tools/salle_objets.js`, `salle_images.html`, `salle_images.py` (outil des images), `mobile/assets/salle/*.webp` ; points d'accroche d'une ligne dans les fichiers partagés `dev/src/ui.js`, `dev/build.py`, `dev/src/theme.js` (Design : couleur Muscu de l'écran) et une section à la fin de `dev/src/style.css`. Le fichier du Profil n'est pas modifié (la ligne est ajoutée depuis le fichier Muscu, comme « Mes douleurs »).
- **Tests** : `testsalle.py` 84/84 (28 vérifications de plus pour le lot B : images, onglets, compteurs, cases gardées tout de suite, lieux, étape « Ton matériel »), `testconseil.py` 30/30, `testremplacer.py` 104/104, `testvariante.py` 14/14, `testscenarios.py` 81/81, `testfin` 49, `testmodifier` 65, `testajout` 65, `testseance2` 61, `testcharge` 29/29, `testmuscu` 15/15, iPhone 359/359, types et style du code 0 erreur.
- **Captures** : `dev/shots/salle/b_*` (web 390 × 844 et iPhone au simulateur, avant / après, clair et sombre).
- **À valider par Vuthy** : 7 petits choix, fiche Muscu § 24.

## 11/12/2026 (nuit) — Muscu : « Ma salle », lot A (données et branchements, aucun nouvel écran) — pas publié
- **Demande de Vuthy** (prompt `docs/superpowers/plans/2026-12-11-prompt-ma-salle.md`, cahier `docs/superpowers/specs/2026-12-11-ma-salle-design.md`) : 5 lots, un rapport à la fin de chacun. Ici le **lot A**.
- **Fait** : la liste des 50 lignes de matériel (46 + 4 rares) et les 3 lieux (en salle, à la maison, dehors) ; le besoin de chacun des 1 673 exercices (catalogue, base, variantes) : 438 sans besoin, 64 avec un besoin hors de la liste, **0 pas deviné** ; la règle « faisable » (tous les besoins cochés, ou déjà fait dans le lieu, sauf case décochée après) ; branchée dans Remplacer (lieu du jour), le générateur et la fiche d'un muscle (lieu habituel). `gymExIds()` ne lit plus la liste de la salle de Vuthy.
- **Ce que la personne voit dès maintenant** (aucun écran nouveau) : Remplacer propose plus d'exercices faisables, dont les variantes de nos exercices (« Développé couché (haltères) », « Squat (Smith machine) ») : développé couché 3 → 8, squat 6 → 8 ; le générateur écrit « Avec ce qui est faisable **en salle** » (plus « les machines de ta salle », avec le nom d'une salle précise). En salle, tout coché : mêmes programmes qu'avant.
- **Pas encore là** (lots B à E) : l'écran « Ton matériel » et Profil › Ma salle, la question du lieu, le lieu du jour sur la séance, « Pas cette machine ici ? Décocher › ». D'ici là, tout le monde est « en salle, tout coché ».
- **Fichiers** : `dev/src/salle.js`, `dev/src/exbesoins.js` (produit par `dev/tools/besoins.py` à partir de `dev/tools/salle_lignes.json` et `besoins_corrections.json`), `dev/src/program.js`, `conseil.js`, `body3d.js`, `actions.js`, `dev/build.py`. Rien de changé dans le code de l'app iPhone (elle lit l'app web). Aucun fichier d'un autre domaine touché.
- **Tests** : `testsalle.py` 56/56 (nouveau ; exemples 1 à 6, 9 à 12, 16, 17 du cahier), `testremplacer.py` 104/104, `testconseil.py` 30/30, `testscenarios.py` 81/81, le reste de la batterie vert, iPhone 359/359.
- **Captures** : `dev/shots/salle/` (web 390 × 844 et iPhone au simulateur, avant / après, clair et sombre).
- **Astuce pour les tests (toutes les sessions)** : cette nuit, après un test, le Chrome de test se fermait mais son petit processus « rapport de plantage » (`chrome_crashpad_handler`) restait ouvert plusieurs minutes et gardait la sortie du navigateur : Playwright attendait, le test ne rendait pas la main (0 % de processeur, plus de Chrome). Ce n'est pas un échec du test. Arrêter ce processus-là (celui dont la sortie d'erreur est branchée sur le pilote Playwright du test, jamais celui du Chrome de Vuthy) débloque tout de suite.
- **À valider par Vuthy** : les choix de la session sur les besoins (fiche Muscu § 23) et les 13 choix de la Coordination (cahier § 15). Le **lot B touchera l'écran Profil** (autre domaine) : accord demandé avant.

## 11/12/2026 (nuit) — Coordination : cahier des charges « Ma salle » (aucun code)
- **Demande de Vuthy** (réponse à une question de la session Muscu) : que l'app sache quels exercices sont faisables là où chacun s'entraîne, avec une liste qu'on personnalise jusqu'à chaque machine.
- **Décisions prises une par une avec lui** (10 et 11/12) : le type de matériel et chaque machine ; la question du lieu puis la liste dans le questionnaire du début, modifiables dans le Profil ; une ligne = image de l'objet, nom, coche ronde ; tout coché de base ; 46 lignes + 4 rares ; une page à 3 onglets (Matériel, Machines, Cardio) avec un seul bouton ; un lieu habituel et un lieu changeable pour une séance ; images tirées de nos modèles 3D.
- **Décidé aussi (11/12, 1 h 51)** : pas de bouton « Pas dans ma salle » (un seul bouton retire un exercice, « Ne plus me le proposer ») ; à la place, dans Remplacer, une ligne « Pas cette machine ici ? Décocher › » qui corrige la liste ; un exercice déjà fait dans un lieu y compte comme faisable.
- **Documents** (branche `claude/ma-salle`) : `docs/superpowers/specs/2026-12-11-ma-salle-design.md` (cahier des charges, 18 exemples à vérifier au § 14, 13 choix de la Coordination au § 15) et `docs/superpowers/plans/2026-12-11-prompt-ma-salle.md` (prompt pour la session Muscu, 5 lots).
- **Ajout du 11/12 à 13 h 06** : § 18 du cahier, « Ajouter son propre matériel » (idée de Vuthy, maquette validée) et prompt `docs/superpowers/plans/2026-12-11-prompt-ma-salle-ajouter-materiel.md`.
- **Rien n'est codé par la Coordination.**

## 11/12/2026 — Publication : tri A → Z de « Ajouter un exercice » (Muscu)
- **Accord de Vuthy** : « Publie », après les captures (menu ⇅, liste A → Z). Maquette B choisie le 09/12 (3 onglets maximum), avec sa demande : la ★ populaire reste affichée en A → Z.
- **`main` avant publication** : `daf0294`. Branche `claude/catalogue-exercices` (`a762620`) en avance rapide. Publication : `62c5882`, version `1796983861`, vérifiée en ligne.
- **Tests** : testscenarios 80/80, testajout 85/85, testexsearch 45/45, testcatalogue 66/66, iPhone node 364/364 + tsc ; version racine sans erreur JS. iPhone : arrive avec la prochaine version de développement.

## 09/12/2026 (nuit) — Muscu : Remplacer un exercice, badge « conseillé », mes douleurs (prêt à fusionner)
- **Décidé par Vuthy** (maquettes du 06/12 et du 09/12, cahier `docs/superpowers/specs/2026-12-09-remplacer-conseille-douleurs-design.md`) : C5 (menu ⋯), C6 (fenêtre Remplacer), C7 (« Ne plus me le proposer »), 2A (Profil › Mes douleurs), 3 (création de programme), 4A (« J'ai mal à… »), 4c (ligne ⚠ dans la séance), 6 (suivi « ça va mieux ? »), « Articulations sollicitées » dans la fiche.
- **Fait, web et iPhone** : « 🚫 Pas envie » de la fiche devient « ⇄ Remplacer… » ; fenêtre Remplacer (recherche, Matériel, Muscle, Suggestions / Récents / Tous, un seul « conseillé · raison », section « ⚠ Peuvent charger ton épaule » grisée mais prenable) ; C7 ; « J'ai mal à… » avec accord la 1re fois et « Annuler » ; Profil › Mes douleurs ; ligne ambre ⚠ sous l'exercice ; carte de suivi toutes les 2 semaines ; carte « On tient compte de : épaule (moyenne) » dans le générateur et avant « Rendre actif » d'un programme du catalogue ; « Articulations sollicitées » + cadre ambre dans la fiche › Instructions.
- **Données** : charge des articulations (0 à 3 par zone : cou, épaule, coude, poignet, haut et bas du dos, hanche, genou, cheville) par famille d'exercices + règles de matériel (`dev/tools/catalogue/s10_articulations.py`), branchée après la publication du catalogue (choix de Vuthy : attendre qu'il soit fini) : `catalogue.json` champ `articulations`, `EX_FICHE` 13e colonne (après le nom) web et iPhone, **979 fiches sur 1 023** (échauffement, étirements : rien). Niveau de difficulté : le champ `niveau` du catalogue.
- **Règles** : `dev/src/douleurs.js` (zones, accord, seuils, suivi 14 jours, niveau), `dev/src/conseil.js` (classement sécurité › muscles › déjà fait › niveau › popularité, raison, poids de départ).
- **Retiré ou renommé** : « 🚫 Pas envie » (→ « Remplacer… ») ; « Voir la fiche » du menu ⋯ (la fiche s'ouvre en touchant le nom) ; « Exercices écartés » → « Exercices masqués » ; la case « Ne plus jamais me proposer cet exercice » et « Juste le retirer de la séance » de l'ancienne fenêtre (devenus « Ne plus me le proposer » et « Retirer de la séance », à part dans la fiche).
- **Données de santé** : document `pains` du compte (jamais partagé), rien sans accord, « Je n'ai plus mal » efface.
- **Questionnaire du début** : la question « Une douleur ou une blessure en ce moment ? » est ajoutée à sa liste (`docs/feuille-de-route.md`), pas construite.
- **Tests** : testremplacer 71/71, testdouleurs 26/26, testconseil 15/15, test_articulations 10/10, testrefus 15/15, testscenarios 80/81 (« Copier hier », connu sur `main`), testfin 49/49, testmodifier 65/65, testajout 65/65, testprog2 85/85, testseance2 61/61, testaccueil 86/86, testmesure 158/158, testhistoc 70/70, test_exlib 19 856, iPhone node 357/357 + tsc ; `testcatalogue` s'arrête sur la vignette de « Curl barre » **aussi sur `main`** (voir Bugs).
- **Décisions de Vuthy du 10/12** (même branche) : tirage vertical = épaule 1 (« presque rien ») ; douleur moyenne à l'épaule → développé couché prise neutre aux haltères gardé en ⚠ ; niveau demandé au questionnaire du début et modifiable dans le Profil (question ajoutée à la liste) ; poids de départ : seulement pour le même mouvement avec un autre matériel, d'après les séries de travail de la dernière séance, « environ », machine et poulie −20 %, poulie à une poignée par main comme des haltères. Corrigé : filtre « Muscle » de la fenêtre Remplacer (web).
- **« Oui, pré-remplir » (Vuthy, 10/12)** : après « Prendre », le poids de départ « environ » est noté sur la ligne de la séance et pré-rempli dans la 1re série, modifiable (web : case kg + pastille « Départ : environ 10 kg × 6-8 » ; iPhone : poids en gris dans le tableau + ligne « Départ : environ 10 kg · change-le si besoin »). Seulement pour le même mouvement avec un autre matériel, jamais fait ; dès qu'une série est notée, on suit ce qu'il a fait. Tests : `testconseil` 26/26, `testremplacer` 85/85, `testvariante` 14/14, iPhone 359/359. Captures `dev/shots/remplacer/13_prendre_poids_depart.png` (web), `iphone_12_poids_depart.png`, `iphone_14_fiche_depart.png` (iPhone). Corrigé au passage : à la poulie, une variante pas encore créée suit son exercice de départ (une poignée par main). **iPhone, bug corrigé** : la fenêtre Remplacer devenait blanche et restait bloquée dès que le clavier de « Chercher » s'ouvrait (feuille du bas à deux hauteurs, livraison du 09/12) ; elle s'ouvre maintenant comme une fenêtre iOS en grand, comme « Ajouter un exercice », y compris depuis la fiche (« Annuler » revient à la fiche, « Prendre » ferme les deux) — l'aspect change : **validé par Vuthy le 10/12 (« Oui, en grand »)** (capture `iphone_13_recherche_clavier.png`). Textes « Départ : environ … » (pastille et ligne grise) : **validés par Vuthy le 10/12**. Lien « Voir sa fiche › » du cadre ⚠ de la fiche, hors séance : **validé par Vuthy le 10/12 (« Oui, ça me va »)**. **« Oui, mêmes règles » (Vuthy, 10/12)** : une variante jamais faite déjà dans la séance (programme, « + Ajouter un exercice ») reçoit le même poids de départ « environ », à partir de la variante du même mouvement faite le plus récemment (`seanceStart`, `lineStart`, `dev/src/conseil.js`) — sur le web (case kg et pastille, rien n'était proposé avant) et sur l'iPhone, où **l'ancienne conversion entre variantes du 06/12 est retirée** (`CONV`, `convFactor`) : sans poids de départ, aucune charge n'est inventée (captures `14_variante_dans_la_seance.png`, `iphone_15_variante_dans_la_seance.png`). Vu, pas touché : noms courts des variantes (« Haltères », « Unilatéral ») et doublon dans Récents / Tous / la recherche de Remplacer (web et iPhone), à décider.
- **« Tout afficher » (Vuthy, 10/12, option B)** : dans la fenêtre Remplacer, les suggestions restent celles de sa salle, avec une ligne « N dans ta salle · Tout afficher › » sous les onglets ; un toucher ajoute dessous jusqu'à 8 exercices proches hors de sa salle (« pas dans ta salle »), classés avec les mêmes règles, et « Ta salle seulement › » revient. Web et iPhone (`replaceView(i, all)`, `rankFor`, `replacementsFor(…, true)` ; pont `replace(i, all)`). Idée d'Alpha Progression. Choisi sur 3 maquettes (A seulement sa salle, B, C sa salle + 3 grisés). Le test `testremplacer` repart des données d'exemple avant ses captures sombres (elles montraient une séance vide). **Question ouverte par Vuthy** : comment l'app sait ce qu'il y a dans sa salle — 3 façons montrées en maquette, pas encore décidé.
- **Branche** `claude/muscu-7e5b82` : `e619de4` (Remplacer / douleurs, iPhone), fusion de `main` `d60b4f6`, `e7553b8` (articulations branchées) ; captures `dev/shots/remplacer/` (avant / après, web, iPhone). **7 choix prudents à valider** : `docs/domaines/muscu.md` § 22.

## 09/12/2026 (nuit, 2e) — Publication : catalogue de fiches complètes, « Ajouter un exercice » B1 et fiche Instructions B (Muscu)
- **Accord de Vuthy** : « Publie », après le rapport et les captures (liste, feuille Filtres, fiche clair / sombre).
- **`main` avant publication** : `7e93280` (pour revenir en arrière). Branche `claude/catalogue-exercices` (`b0ed08c`) fusionnée en avance rapide, sans conflit. Publication : `04d4c07`, version `1796850693`, vérifiée en ligne.
- **En ligne** : 1 027 fiches complètes hors ligne (`EX[id].fiche`), popularité et 7 catégories, ajouts maison / yoga ; « Ajouter un exercice » (2 petits boutons, feuille Filtres, onglet Populaires, badge ★) ; fiche › Instructions (aussi appelé, description, astuces, « Variantes et alternatives » replié, « Remplacer » en séance). Le code iPhone est dans `main` : il n'arrive sur l'iPhone qu'avec une nouvelle version de développement.
- **Tests** : testscenarios 79/80 (« Copier hier », connu), testajout 65/65, testcatalogue 66/66, testexsearch 38/38, test_exlib 19 856, iPhone node 357/357 + tsc ; version racine chargée sans erreur JS (5 onglets). La page passe à 2,8 Mo (fiches : 1,1 Mo).

## 09/12/2026 (nuit) — Muscu : fiches complètes, popularité et 7 catégories du catalogue (prêt à fusionner)
- **Popularité** de chaque fiche (11 applis : présence, puis usage réel Fitbod / Jefit / Boostcamp) : rang + niveau **194 essentiels** (≥ 8 applis), **403 courants**, **430 spécialisés**. Reconnaissance des noms refaite (un nom d'appli → une seule fiche, par mots communs) : fini « bicycle crunch » = course. Rangs publics seulement dans `dev/tools/catalogue/popularite.json` ; les listes des applis restent dans `.private/`.
- **7 catégories validées par Vuthy** (« trop de catégories, rassemble ») : Musculation, Haltérophilie, Calisthénie / poids du corps, Cardio, HIIT / circuit, Mobilité, Sports ; « À la maison » reste un filtre. Champ `rubrique` (l'ancien `categorie` garde le volume et la récupération).
- **Fiches complètes** (§ 7) pour les **1 027 fiches** : description, 2-4 astuces propres à la variante (dont la respiration), 2-3 erreurs, synonymes, variantes, 2-4 alternatives d'une autre famille, type, unilatéral. 20 premières validées par Vuthy (« Oui, continue »), puis toutes les familles. Contrôle `check_fiches.py` : 0 problème. Textes écrits par nous, rien de copié.
- **Briefs images** (§ 8) des 1 027 fiches pour la session « Visuels » : `docs/catalogue/briefs-images.md` (aucune image faite).
- **Maison / HIIT / yoga** : relevé des pages publiques de 9 applis (l'iPhone était verrouillé) → **27 fiches ajoutées** (sauts de grenouille, fente + montée de genou, squats et fentes au poids du corps, hip dips, crunch complet, cercles de poignets, grenouille, squat-to-stand, écart facial, 11 postures de yoga, anges inversés, genou au mur, équilibre sur une jambe). Décisions de Vuthy : famille **« Postures de yoga »** (17, dont enfant, chien tête en bas, cobra, chien tête en haut déplacés, ids gardés) ; **guerrier séparé en I et II** (l'ancien devient II, même id, historique gardé).
- **Dans l'app** (web et iPhone, hors ligne) : `dev/src/exfiches.js` / `mobile/src/data/exfiches.json` → `EX[id].fiche`, `pop`, `popNiv`, `rub` ; synonymes ajoutés à la recherche. 16 de nos exercices de départ reliés à leur fiche (15 fiches en double jamais publiées fusionnées). Écrans : « Ajouter un exercice » B1 (§ 19) et fiche › Instructions B (§ 20).
- **Sheet** : CSV privé régénéré avec les colonnes du § 9 (Popularité, Catégorie, Description, Astuces, Erreurs, Synonymes, Variantes, Alternatives, Brief image, Image vérifiée).

## 09/12/2026 (soir) — Coordination : cahier des charges « Remplacer, conseillé, douleurs » (aucun code)
- **Décisions de Vuthy sur maquettes** (06/12 et 09/12) : Remplacer = C5 → C6 → C7, sans « Pour de bon », recherche en haut, « Voir la fiche » retiré du ⋯ ; « conseillé » classé par critères (sécurité, muscles, salle, déjà fait, niveau, popularité, choix) avec sa raison ; douleurs : 1A (questionnaire), 2A (Profil › Mes douleurs, ⓘ, sans « Guéries »), 3 (création de programme), 4A (« J'ai mal à… » dans la fenêtre Remplacer), 4c, 5, 6, articulations dans la fiche.
- **Fichiers** : `docs/superpowers/specs/2026-12-09-remplacer-conseille-douleurs-design.md` (cahier) et `docs/superpowers/plans/2026-12-09-prompt-remplacer-douleurs.md` (prompt pour Claude Code), branche `claude/remplacer-douleurs`. Maquettes privées : `.private/propositions/2026-12-09-*.jpg`.
- **À savoir** : les données des exercices (articulations, niveau) touchent les mêmes fichiers que `claude/catalogue-exercices`.

## 09/12/2026 (soir) — Muscu : « Ajouter un exercice » façon Hevy (prêt à fusionner)
- **Décidé par Vuthy** (maquette B1, « boutons beaucoup trop gros ») : recherche sur toute la largeur, 2 petits boutons gris « Tous les muscles ▾ » · « Filtres ▾ », feuille Filtres (Catégorie · Lieu · Matériel, les pastilles de matériel y sont déplacées), étiquettes ✕, onglet « Populaires » (ancien « Tous », trié par popularité), badge « ★ populaire ». Web et iPhone, branche `claude/catalogue-exercices`. Détail et 3 points à valider : `docs/domaines/muscu.md` § 19.

## 09/12/2026 — Muscu : catalogue de fiches d'exercices sans image (prêt à fusionner)
- **Cahier des charges** (18 h, demandes de Vuthy : récurrence d'abord, catégories larges, musculation complète avec toutes les variantes, noms précis, images exactes, fiche complète avec astuces) : `docs/superpowers/specs/2026-12-09-catalogue-exercices-fiches-design.md`. Le travail suivant est confié à une session Claude Code par un prompt (projet claude.ai : `claude/prompt-catalogue-exercices.md`).
- **Mise à jour du soir** (demande de Vuthy : « des exos de toutes [les applis], pas que ces 3 là ») : comparaison avec **11 listes complètes** (Strong, Hevy, Liftoff, Caliber A→M, Lyfta, ChestPower + Jefit 1 273 par son connecteur, Liftosaur 402 par son code public, StrengthLog 405, Fitbod 1 055 avec le nombre de séries enregistrées, Boostcamp 733 relevés dans ses 133 programmes de coachs). **65 fiches ajoutées** (`s8_ajouts.py`) parmi les exercices présents dans plusieurs applis et absents : front squat haltères/kettlebells, squat trap bar, pistol squat lesté, pull-over barre, rowing penché poulie/élastique/trap bar, cable twist, développé Larsen et Spoto, genoux aux coudes, shotgun row, pont fessier sur Swiss ball, vacuum, iron cross, extension terminale du genou, couch stretch, posture du guerrier… → **1 000 fiches**, 742 nouvelles dans l'app (1 510 exercices). Reconnaissance des noms des applis améliorée (synonymes). Restent à relever sur l'iPhone (bloqué à distance ce soir) : Alpha Progression, MacroFactor, Gravl, Setgraph, HeavySet, MyoAdapt, Liftin', Caliber N→Z.
- **Demande de Vuthy** (09/12) : une app de sport en général (muscu d'abord, plus aérobic, cardio, calisthénie, maison, haltérophilie), avec les exercices que la plupart des applis ont en commun et **toutes leurs variantes** (machines, poids, barres, poulies…). Fiches **sans image** pour l'instant : l'image viendra plus tard (téléchargée, achetée ou créée).
- **Fait** (branche `claude/catalogue-exercices`) : **935 fiches** en **113 familles**, écrites à la main en français dans `dev/tools/catalogue/` (s1 à s7), générées dans `dev/tools/catalogue.json`. Chaque fiche contient : nom FR et EN, catégorie (muscu, calisthénie, haltérophilie, strongman, cardio, aérobic, mobilité), groupe, famille, matériel, muscles principaux et secondaires, type de mesure, niveau 1-3, lieux (salle, maison, dehors), 3 ou 4 étapes, « À éviter », `image: null`.
- **Dans l'app** : **687 fiches nouvelles** ajoutées au catalogue (`EX_LIB`, lignes `cat_…`, photo 0 : carré vide dans la liste, corps anatomique dans la fiche). Les **248 fiches déjà présentes** (nos 44 exercices, leurs variantes, free-exercise-db) ne sont **pas** ajoutées en double : elles reçoivent seulement leurs étiquettes (famille, niveau, lieux, catégorie) via `EX_CAT`, sans changer leur nom. Catalogue de l'app : 768 → **1 455** exercices (sans compter nos 44 et leurs variantes).
- **Rien de retiré ni de remplacé.** Les genres de l'app restent les mêmes (calisthénie → muscu, aérobic → cardio, mobilité → étirement, pour que le volume et la récupération ne changent pas) ; la catégorie fine est dans `cat2`.
- **Étapes adaptées au matériel** (même jour) : les étapes d'une famille étaient écrites pour la barre et se retrouvaient sur les variantes haltères, machine, poulie… Corrigé avec **86 couples famille + matériel** (`s0_etapes_materiel.py` ; le message du commit `a9aff8b` dit « 88 », c'est 86 au final) et **395 fiches** au mouvement différent de leur famille, avec leurs propres étapes (59 dans `s0b_etapes_variantes.py` : pompes archer, gainage latéral, Pallof, box jump, pierre d'Atlas… ; 336 dans `s0c_etapes_fiches.py` après une relecture complète des 935 fiches : tractions supination ou neutre, développés aux haltères et machines, élévations latérales à la poulie, squats spéciaux, fentes arrière, haltérophilie, échauffement, étirements…) et 35 « À éviter » propres à une fiche. Ordre de priorité : fiche (s0b, puis s0c) → couple famille + matériel → famille.
- **Tests** (état final) : `test_exlib` 19 017 vérifications, app iPhone `exlib-inject` 7/7 (2 nouveaux), `testcatalogue` 34/34 (4 nouveaux), `testexsearch` 27/27, `testscenarios` 79/80 (échec « Copier hier » connu, déjà sur `main`). Captures : `dev/shots/catalogue-fiches/`.

## 06/12/2026 (soir, 2e) — Publication : séance de l'app iPhone réduite en pastille (Muscu)
- **Accord de Vuthy** : « Publie », tapé à la Coordination après la planche avant/après (`.private/propositions/2026-12-06-seance-pastille.png`) et l'animation du geste (`2026-12-06-geste-glisser-seance.gif`).
- **`main` avant publication** : `4de93dd` (pour revenir en arrière). Fusion `integ-2026-12-06b` = `origin/main` + `claude/muscu-7e5b82` (`134eb1b` code, `d954f95` docs et captures) en avance rapide, sans conflit ni correction. Publication : `23b5dca`, version `1796576084`.
- **En ligne** : rien ne change sur le site web (seule la version change). Le code de l'app iPhone est dans `main` et `sec/mobile` : réduire la séance (⌄ ou glisser vers le bas) ne renvoie plus à l'Accueil, pastille « séance en cours » au-dessus des onglets, navigation libre, carte « Pas de série depuis… » alignée (« 4 h 44 »), barre de repos remise à sa place. Elle n'arrive sur le vrai iPhone qu'avec une nouvelle version de développement (pas encore essayé sur l'iPhone de Vuthy).
- **Tests sur la version fusionnée** : app iPhone node 335/335 (10 nouveaux), `tsc` et `eslint` OK ; toute la batterie web (39 séries) verte : `testscenarios` 80/80, `testhistoc` 70/70, `testprogresfix` 36/36, `testreglages` 16/16, `testmode` 54/54, `testaccueilc` 97, `teststats` 101, `testdesign2` 3430 contrastes (0 sous le seuil, 0 erreur JS)… ; `testcuisine` 28/28, `testnut` et `testnut2` sans erreur. Seul échec, déjà connu et lié à la date : `testbloc2fix` « séance renommée … (alias) » (51/52).
- **Données d'avant** : données créées avec la version en ligne `1796567700` puis ouvertes avec la nouvelle : rien de perdu ni modifié, Accueil identique, séance au format iPhone lue sans erreur, 0 erreur JS (26/26).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne : version `1796576084` environ 50 s après l'envoi, 5 onglets, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.

## 06/12/2026 (soir) — Muscu, app iPhone : séance réduite en pastille, glisser vers le bas, carte alignée (prêt à fusionner)
- **Retours de Vuthy** après la publication (transmis par la Coordination) : réduire la séance renvoyait à l'Accueil ; pas de pastille au-dessus des onglets ; il veut glisser la séance vers le bas ; naviguer librement ; boutons de la carte « Pas de série depuis… » mal alignés.
- **Fait** (branche `claude/muscu-7e5b82`, commit `134eb1b`) : réduire (⌄, glisser l'en-tête vers le bas avec une petite vibration, ou tirer la liste vers le bas tout en haut) laisse là où on était (onglet Séance, ou la page d'où on l'a ouverte) ; pastille « séance en cours » (nom + chrono) au-dessus de la barre sur tous les onglets, un tap la rouvre (elle monte du bas, la page reste dessous, sans rechargement) ; autres onglets libres pendant la séance (chrono et repos continuent) ; carte : texte centré, « 4 h 44 » insécable. Idée de Hevy, à notre sauce (couleurs de la muscu, « Séance » allumé dans la barre, page d'avant gardée dessous).
- **Causes** : ⌄ appelait `showWebTab('home')` ; la pastille n'avait jamais existé (pas une régression) ; boutons sans centrage. **Corrigé en passant** : hauteur de la barre d'onglets mal mesurée au démarrage (−66) → barre de repos mal placée après un rechargement (bug connu du § 16).
- **Touché hors Muscu** : Nutrition (`mobile/src/screens/nutrition/index.tsx`, 3 lignes) : « + Ajouter un aliment » remonte au-dessus de la pastille (`usePillSpace()`).
- **Tests** : app iPhone 335/335 (10 nouveaux, `shell.test.ts`), `tsc` OK, `eslint` 0 ; `dev/` pas touché. Simulateur iPhone 17, clair et sombre, ancienne version remise un moment pour les captures « avant ». Captures et 2 GIF du geste : `dev/shots/seance-pastille/` ; 8 choix « à valider » : `docs/domaines/muscu.md` § 17.

## 06/12/2026 — Publication : séance et fiche exercice façon Hevy (Muscu, app iPhone)
- **Accord de Vuthy** : « Publie », tapé à la Coordination après la planche avant/après (`.private/propositions/2026-12-06-seance-hevy.png`).
- **`main` avant publication** : `ab00683` (pour revenir en arrière). Fusion `integ-2026-12-06` = `origin/main` + `claude/muscu-7e5b82` (`84ea1d2` code, `98c8c28` docs) en avance rapide, sans conflit ; correction de test à la fusion `7dce82b` (`dev/testprogresfix.py` : la vérification de l'ancien message iPhone « 🏆 Nouveau record : charge max ! », remplacé par le bandeau doré de la maquette validée, lit maintenant le bandeau, qui dit toujours le type de record). Publication : `bce9ee0`, version `1796567700`.
- **En ligne** : sur le web, Réglages muscu « Son du record » et « Vibration » (allumés par défaut) ; le web lit sans erreur les séances notées sur l'iPhone (drop set, à l'échec). Le code de la séance et de la fiche exercice façon Hevy de l'app iPhone est dans `main` et `sec/mobile` ; il n'arrive sur le vrai iPhone qu'avec une nouvelle version de développement (pas encore essayé sur l'iPhone de Vuthy).
- **Tests sur la version fusionnée** : `testreglages` 16/16, `testprogresfix` 36/36 (après correction), `testscenarios` 80/80, `testhistoc` 70/70, `testmode` 54/54, `testaccueilc` 97, `testaccueil` 86, `teststats` 101, `teststeps` 44/44, `testepure` 61, `testrate` 21/21, `testpasser` 74, `testmuscu` 15/15, `testdesign2` 3430 contrastes (0 sous le seuil, 0 erreur JS), `testcouleurs` 38, `testrecords` 63, `testprogres` 55 et le reste de la batterie (39 séries) ; `testcuisine` 28/28, `testnut` et `testnut2` sans erreur ; app iPhone : tests node 325/325, `tsc` et `eslint` OK. Seul échec, déjà connu et lié à la date : `testbloc2fix` « séance renommée … (alias) » (51/52).
- **Problème rencontré** : le port 8765 des tests était pris par le serveur de la session Muscu (son propre dossier) ; `testhistoc`, `testnut` et `testnut2` avaient donc d'abord testé sa copie. Relancés sur un port libre contre la copie d'intégration : tous verts. À retenir : lancer ces tests avec un `PORT` libre.
- **Données d'avant** : données créées avec la version en ligne `1796508677` puis ouvertes avec la nouvelle : rien de perdu, aucune clé modifiée ni ajoutée, Accueil identique caractère pour caractère ; son et vibration du record allumés sans rien écrire dans le profil, coupables et rallumables ; une séance au format iPhone (drop set, à l'échec, `pend`) s'ouvre dans Accueil, Séance et Progrès, ses séries comptent normalement ; 0 erreur JS (26/26).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne : version `1796567700` environ 40 s après l'envoi, 5 onglets, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.

## 06/12/2026 — Muscu : app iPhone, séance et fiche exercice façon Hevy (prêt à fusionner, pas publié)
- **Demande** (Coordination, maquettes validées par Vuthy) : séance et fiche exercice de l'app iPhone dans le style de Hevy, à notre sauce.
- **Fait** (branche `claude/muscu-7e5b82`, commit `84ea1d2`) : tableau `SÉRIE | PRÉCÉDENT | KG | RÉPS | ✓` (gris proposé, ✓ valide, ▲ verte seulement si mieux, jamais de rouge pour « moins bien »), pavé numérique maison, types W / D / F, « + Ajouter une série », glisser → « Retirer » + « Annuler » 5 s, menu ⋯ à 7 entrées, séries pas faites, repos automatique ; records : 🏆, son et vibration (Réglages muscu, aussi sur le web), bandeau doré 3 s, bulle « avant → maintenant », très gros records en plein écran, écran « Records du jour » ; fiche exercice en 4 onglets (Résumé · Historique · Instructions · Classement) ; retirés : « Tu progresses… » et la grande carte − / +.
- **Données** : format additif (`k` sur une série, `pend` pendant la séance, profil `recSnd` / `recVib`) ; anciennes séances lues pareil (testé).
- **Corrigé** : un nouveau repos affichait un instant le temps de l'ancien ; après un « Retirer », plus aucune ligne ne se laissait glisser.
- **Tests** : app iPhone node 325/325 (34 nouveaux), `tsc`, `eslint` 0 ; web `testscenarios` 80/80, `testreglages` 16/16, `testmuscu` 15/15 ; simulateur iPhone 17 clair et sombre. Captures `dev/shots/seance-hevy/`, planche `.private/propositions/2026-12-06-seance-hevy.png`. Détail, 12 points à valider et bugs connus : `docs/domaines/muscu.md` § 16.

## 05/12/2026 (soir, 2e) — Publication : « Mon app sert à : Nutrition · Les deux · Muscu » (Accueil)
- **Accord de Vuthy** : « Publie », après les planches avant/après (`.private/propositions/2026-12-05-mode-accueils.png`, `2026-12-05-mode-profil-et-question.png`) ; d'abord dit dans la session Accueil, puis confirmé à la Coordination.
- **`main` avant publication** : `4a4d885` (pour revenir en arrière). Fusion `integ-2026-12-05d` = `origin/main` + `claude/accueil-b08481` (`dc71770` code, `deef968` docs) ; seuls `docs/ETAT.md` et `docs/journal.md` se chevauchaient (les deux textes gardés), commit de fusion `a53e79a`. Publication : `97ebfa8`, version `1796508677`.
- **En ligne** : carte « Mon app sert à » dans le Profil (🥗 Nutrition · Les deux · 🏋️ Muscu) ; elle ne change que l'Accueil ; par défaut « Les deux » = l'Accueil d'avant à l'identique ; en mode Muscu, pas de carte foncée (choix A de Vuthy).
- **Tests sur la version fusionnée** : `testmode` 54/54 (nouveau), `testaccueilc` 97, `testaccueil` 86, `teststats` 101, `teststeps` 44/44, `testepure` 61, `testrate` 21/21, `testpasser` 74, `testscenarios` 79/80, `testdesign2` 3346 contrastes (0 sous le seuil, 0 erreur JS), `testcouleurs` 38, `testprogres` 55 et le reste de la batterie (39 séries) ; `testcuisine` 28/28, `testnut` et `testnut2` sans erreur ; app iPhone : tests node 291/291, `tsc` et `eslint` OK. Seuls les 2 échecs déjà connus, liés à la date : `testbloc2fix` « séance renommée … (alias) » (51/52) et `testscenarios` « Copier hier retire du frigo ».
- **Données d'avant** : données créées avec la version en ligne `1796496500` puis ouvertes avec la nouvelle : rien de perdu, aucune clé modifiée ni ajoutée, Accueil identique caractère pour caractère sans réglage, passage en Nutrition puis retour à « Les deux » = Accueil de nouveau identique, 0 erreur JS (20/20).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne : version `1796508677` environ 30 s après l'envoi, 5 onglets, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.

## 05/12/2026 (soir) — Accueil : « Mon app sert à : Nutrition · Les deux · Muscu » (branche `claude/accueil-b08481`, pas publié)
- **Décidé par Vuthy** : chacun choisit pour quoi il utilise l'app ; le choix ne change **que l'Accueil** (la barre garde ses 5 onglets, aucune donnée cachée ni supprimée ailleurs). Par défaut : Les deux, l'Accueil d'avant à l'identique (vérifié octet pour octet).
- **Profil** : carte « Mon app sert à » juste après l'en-tête, 3 pastilles (🥗 Nutrition · Les deux · 🏋️ Muscu) comme « Objectif », enregistré au toucher ; `profile().appMode`, lu par `appMode()` (pour les autres domaines et le futur questionnaire du début). `ui.js` : une ligne.
- **Accueil en Nutrition** : ni séance du jour ni records ; la semaine marque les jours avec des repas notés (bleu Nutrition) et un jour touché ouvre son Journal ; Stats du jour à 2 cases ; Ta semaine = Jours notés « 4 / 7 » · Kcal moy. · Poids moy. **En Muscu** : ni calories ni « à finir vite » ; Ta semaine = Séances · Records · Séries.
- Tests : `dev/testmode.py` (nouveau) ; fiche `docs/domaines/accueil.md` § 2.
- **Choix de Vuthy** (après la planche `.private/propositions/2026-12-05-mode-profil-et-question.png`) : « A, comme demandé » : en mode Muscu, l'Accueil reste sans carte foncée ; la proposition B (Séance du jour en carte foncée Muscu) n'est pas faite. Exception voulue à la règle « la carte foncée ne disparaît jamais d'un écran ».

## 05/12/2026 (soir) — Publication : Progrès › Corps épuré (bulle d'aide ⓘ) et Séance sans la carte Récupération
- **Accord de Vuthy** : « Publie », après la planche avant/après (`.private/propositions/2026-12-05-epurer-corps-seance.png`).
- **`main` avant publication** : `157d7be` (pour revenir en arrière). Fusion `integ-2026-12-05c` = `origin/main` + `claude/muscu-7e5b82` (`ee601b4`, avance rapide : `6042ca3`, `79d0faf`, `ce1306d`, `255263c`, `18578cb`, `ee601b4`) + rangement `943ee49` (bloc du ⓘ déplacé avant le titre « PROGRÈS » de `ui.js`, sans changement de code). Publication : `8100df7`, version `1796496500`, en ligne environ 40 s après l'envoi.
- **En ligne** :
  - Progrès › Corps : « Bilan de la semaine » ne montre plus que le titre, « Faire mon bilan » et les vignettes ; « Photos de physique » : le titre, Face / Profil / Dos, « Ajouter une photo » et les vignettes. Les explications (dont « Dernier bilan : il y a … » et « Restent uniquement sur cet appareil… ») s'ouvrent dans une **petite bulle flottante** juste au-dessus du ⓘ, avec une pointe vers lui (en dessous s'il n'y a pas la place) ; la carte ne bouge pas ; fermeture par un 2e tap, un tap ailleurs, Échap ou le défilement ; une seule ouverte à la fois.
  - Séance : la carte « Récupération des muscles » (corps 3D, « Voir en 3D », « Anatomie 3D ») n'est plus affichée ; son code (`recoveryCardHTML`) est gardé. Rien d'autre ne l'affichait (web, app iPhone, pont).
  - Chemin de la demande : texte dans le ⓘ sous le titre (`6042ca3`), puis petite case encadrée (`ce1306d`), puis bulle flottante (`18578cb`, choix final de Vuthy : « une petite bulle … juste au-dessus »).
- **Tests sur la version fusionnée** : `testepure` 61/61 (nouveau), `teststats` 101, `teststeps` 44/44, `testaccueilc` 97, `testaccueil` 86, `testpasser` 74, `testrate` 21/21, `testscenarios` 79/80, `testdesign2` 3346 contrastes (0 sous le seuil, 0 erreur JS), `testcouleurs` 38, `testsemaine` 42, `testhistoc` 70, `testrecords` 63, `testprogres` 55, `testprogresfix` 36, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testmodifier` 65, `testfin` 49, `testmesure` 158, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testcharge` 29, `testhistorique` 29, `testdisques` 21, `testmuscu` 15, `testrefus` 15, `testvariante` 14, `testrepos` 17, `testsaisie` 12, `testcalories` 5, `testcuisine` 28/28, `testnut` et `testnut2` sans erreur ; app iPhone : tests node 291/291, `tsc` et `eslint` OK.
  - 2 échecs déjà connus, liés à la date (mêmes avant) : `testbloc2fix` « séance renommée … (alias) » (51/52) et `testscenarios` « Copier hier retire du frigo ».
- **Données d'avant** : données créées avec la version en ligne `1796485737` puis ouvertes avec la nouvelle : rien de perdu, aucune séance ni clé modifiée, 5 onglets, Stats du jour, plus de carte Récupération, ⓘ du Bilan et des Photos présents, 0 erreur JS (15/15).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne : version `1796496500`, 5 onglets, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.
- **Idées de Vuthy** : « Récupération musculaire sur une carte du corps » passée en ⏸ dans `.private/projet/mes-idees.md` (mise de côté le 05/12, code gardé).

## 05/12/2026 (soir) — Muscu : épurer Progrès › Corps et l'onglet Séance (prêt à fusionner, pas publié)
- **Mise à jour 2** (commit `18578cb`) : Vuthy veut une vraie bulle, « pas en dessous du truc, pas dans l'encadré … petite case en mode juste au-dessus ». Un tap sur le ⓘ ouvre maintenant une petite bulle flottante façon popover iOS, accrochée au ⓘ avec une pointe vers lui, juste au-dessus (en dessous s'il n'y a pas la place en haut) : elle passe par-dessus l'écran et rien ne bouge dans la carte. Une seule ouverte ; fermée par 2e tap, tap ailleurs, Échap (focus rendu au ⓘ), défilement ou changement d'écran. Pour tous les ⓘ (`.infopop`). La case encadrée de `ce1306d` est retirée par ce nouveau commit (historique gardé). Contenu inchangé. `testepure` 61/61 (bulle hors du flux, carte de même hauteur, dans l'écran à 375 px, une seule ouverte, tap ailleurs, Échap) ; texte de la bulle 15,2:1 en clair, 11,9:1 en sombre ; `testdesign2` 3346 (0 sous le seuil) ; batterie Muscu verte (seuls les 2 échecs connus : « Copier hier » de Nutrition, « séance renommée »).
- **Mise à jour** (commit `ce1306d`) : à la demande de Vuthy (« met le dans une petite fiche en mode case »), l'explication du ⓘ s'ouvre maintenant dans une petite case encadrée (fond légèrement teinté du thème, fin trait, coins arrondis), pour tous les ⓘ (`.infopanel`). Contenu inchangé (le dernier bilan reste dedans). Les 3 options « case Dernier bilan » montrées avant sont abandonnées (malentendu), rien n'en a été commité. `testepure` 47/47 ; `testdesign2` 3340 (0 sous le seuil), `testcouleurs` 38, `testprogres` 55.
- **Demande de Vuthy** (transmise par la Coordination, décision prise) : moins de texte gris visible ; les explications vont dans un petit ⓘ ; plus de corps 3D dans Séance pour l'instant.
- **Fait** (branche `claude/muscu-7e5b82`, commit `6042ca3`) :
  - composant partagé ⓘ repliable (`infoHeadHTML`, `ui.js` ; mode d'emploi `docs/design-system.md` § 8) ;
  - « Bilan de la semaine » : visibles = titre, « Faire mon bilan », vignettes ; le reste (comment faire, « Touche un bilan pour le comparer », dernier bilan) dans le ⓘ ;
  - « Photos de physique » : « Restent uniquement sur cet appareil… » et « Touche une photo… » dans le ⓘ ;
  - Séance : carte « Récupération des muscles » plus affichée (code gardé).
- **Tests** : `testepure` 44/44 (nouveau), `testprogres` 55, `testprogresfix` 36, `testcouleurs` 38, `testdesign2` 3340 contrastes (0 sous le seuil), `testseance2` 61, `testaccueil` 86, `testprog2` 85, `testpasser` 74, `testhistoc` 70, `testsemaine` 42, `testrecords` 63, `testfin` 49, `testmodifier` 65, `testreglages` 13, `testsaisie` 12, `testmesure` 158 ; échecs déjà sur `main` : `testscenarios` « Copier hier » (Nutrition), `testbloc2fix` « séance renommée ». ux-review (visuel, accessibilité, contenu) : bon.
- **Planche avant/après** : `.private/propositions/2026-12-05-epurer-corps-seance.png` ; captures `dev/shots/epure/`.

## 05/12/2026 (après-midi) — Publication : « Stats du jour » (Accueil) et les pas qui proposent un niveau (Nutrition)
- **Accord de Vuthy** : « Publie les deux », après la planche avant/après (`.private/propositions/2026-12-05-a-publier-stats-du-jour-et-pas.png`).
- **`main` avant publication** : `beefb79` (pour revenir en arrière). Fusion `integ-2026-12-05b` = `origin/main` + `claude/accueil-b08481` (`6b32a48`, fusion `0abee7c`, conflits ETAT et journal : les deux côtés gardés) + `claude/nutrition-2bbf64` (`88ac082`, fusion `dd330fa`, conflits ETAT et journal : les deux côtés gardés, décision « Calories du début » renumérotée 14) + correction de test `f1e8de2`. Publication : `b635757`, version `1796485737`, en ligne environ 40 s après l'envoi.
- **En ligne** :
  - Accueil : « Stats du jour » sous la carte des calories (👣 pas / 10 000, 🔥 kcal brûlées, 🏋️ séance, la source dessous ou « + Ajouter mes pas ») ; « Voir plus › » : Jour / Semaine / Mois (pas en barres, calories brûlées détaillées avec la digestion comprise dans « Ton corps au repos », « Ta dépense de la semaine ») ; Profil : carte « Santé · Connecter Santé — bientôt ». Les calories brûlées ne s'ajoutent jamais à ce qu'on peut manger.
  - Nutrition : dans le « Bilan de la semaine », après 7 jours avec des pas notés sur 14, l'app propose un autre niveau d'activité (« Passer à Actif » / « Non »), d'après les pas seuls ; jamais appliqué tout seul (choix C de Vuthy).
- **Correction pendant la fusion** (`f1e8de2`, test seulement) : `teststeps.py` simulait `actSource` puis la retirait avec `delete`, qui ne retire pas la vraie fonction de l'Accueil (`activite.js`) : la fausse restait et 5 vérifications échouaient. Remplacé par « garder l'originale, la remettre » : 44/44. Code de l'app non touché.
- **Tests sur la version fusionnée** : `teststats` 101, `teststeps` 44/44, `testaccueilc` 97, `testaccueil` 86, `testpasser` 74, `testrate` 21/21, `testscenarios` 79/80, `testdesign2` 3349 contrastes (0 sous le seuil, 0 erreur JS), `testcouleurs` 38, `testsemaine` 42, `testhistoc` 70, `testrecords` 63, `testprogres` 55, `testprogresfix` 36, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testmodifier` 65, `testfin` 49, `testmesure` 158, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testcharge` 29, `testhistorique` 29, `testdisques` 21, `testmuscu` 15, `testrefus` 15, `testvariante` 14, `testrepos` 17, `testsaisie` 12, `testcalories` 5, `testcuisine` 28/28, `testnut` et `testnut2` sans erreur ; app iPhone : tests node 291/291, `tsc` et `eslint` OK.
  - 2 échecs déjà connus, liés à la date (mêmes avant) : `testbloc2fix` « séance renommée … (alias) » (51/52) et `testscenarios` « Copier hier retire du frigo ».
- **Données d'avant** : des données créées avec la version en ligne `1796433892` puis ouvertes avec la nouvelle : rien de perdu, aucune séance ni clé modifiée, 5 onglets, « Stats du jour » et « Voir plus » s'ouvrent, Journal ouvert, 0 erreur JS (13/13).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne : version `1796485737`, 5 onglets, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.
- **iPhone** : l'Accueil et le Bilan sont la page web dans l'app ; la nouveauté arrive en fermant puis rouvrant l'app. Apple Santé n'est pas encore branché (carte « bientôt ») : les pas se notent à la main en attendant.

## 05/12/2026 — Nutrition : les pas proposent un niveau d'activité (branche `claude/nutrition-2bbf64`, non publié)
- **Demande** : l'Accueil proposait de prendre la dépense mesurée (`actAvg(14)`) comme calories de départ. Expliqué à Vuthy : elle oublie la digestion (≈ 10 %) et l'activité hors marche, et un jour sans données compte 0.
- **Choix de Vuthy** : « C : pas proposent » (la cible garde le niveau du Profil, les pas proposent un niveau), puis « A : bilan du lundi » pour l'endroit (parmi une carte dans le Journal ou le Profil seulement) ; son choix valait accord pour les règles montrées avec les maquettes.
- **Fait** (`dev/src/nutrition.js`) : `stepLevelSuggest` / `stepLevelHTML` dans le « Bilan de la semaine » ; « Passer à X » change seulement le niveau du Profil ; « Non » = 28 jours.
- **Tests** : nouveau `dev/teststeps.py`, vu rouge avant le code puis 32/32 ; après la relecture 45/45 (règle Santé alignée sur l'Accueil : un jour Santé sans heure de lecture est ignoré aussi, comme `actSource().partial`) ; `testrate` 21/21 ; `testnut2` sans échec ; `testscenarios` 79/80 (« Copier hier », lié au jour, déjà noté).
- **Relecture indépendante** (relecteur neuf) : 2 défauts corrigés, chacun avec un test vu rouge puis vert : un jour lu par Apple Santé le matin comptait comme une journée entière (proposait « Peu actif » à tort) ; le cran de la muscu pouvait faire du va-et-vient d'une quinzaine à l'autre. Aussi : moyenne arrondie vers le bas, séances dites dans la phrase, tests qui recopiaient la formule remplacés. Laissé : le message de confirmation dit l'objectif moyen (comme le bilan), pas celui du jour.
- **Après la relecture, choix de Vuthy** : « Non, les pas seuls » : le cran de la muscu est retiré (le niveau « Modéré (étudiant + muscu) » la compte déjà, un cran la comptait deux fois) ; la phrase ne parle plus des séances. `teststeps.py` 44/44 (5 contrôles changés, vus rouges puis verts).
- **Captures** : `dev/shots/nutrition/bilan-pas-niveau-avant.png`, `bilan-pas-niveau.png`.

## 05/12/2026 — Accueil : « Stats du jour » (branche `claude/accueil-b08481`, pas publié)
- **Demande** (maquette S2 « Une seule carte » + « Écran Voir plus ») ; maquettes faites dans la vraie app et montrées à Vuthy (`.private/propositions/2026-12-05-stats-du-jour-*.png`) ; **choix de Vuthy : A, la carte garde ses 3 cases quand aucun pas n'est noté**.
- **Fait** : sous la carte des calories, « Stats du jour » — 👣 pas / 10 000, 🔥 kcal brûlées, 🏋️ minutes de séance, une barre chacune, la source dessous (« Depuis Santé · il y a 5 min », « Pas saisis à la main », ou un seul lien « ＋ Ajouter mes pas ») ; « Voir plus › » → écran Jour / Semaine / Mois (pas en barres sur une carte foncée Nutrition, calories brûlées détaillées, « Ta dépense de la semaine », ajustement du lundi) ; Profil : carte « Santé · Connecter Santé — bientôt ». Idée : MacroFactor (la dépense ne gonfle pas ce qu'on peut manger) et les anneaux d'Apple Forme ; en mieux : jamais de chiffre inventé, le calcul expliqué ligne par ligne.
- **Calcul** (un seul endroit, nouveau `dev/src/activite.js`, expliqué dans `docs/domaines/nutrition.md` § 13) : corps au repos (Mifflin-St Jeor × part de la journée passée, digestion comprise) + montre × 0,85, ou + pas × 0,04 × poids / 70 + séance (`workoutKcal`) + sport noté. **Jamais ajouté à la cible.**
- **À valider** : séance comptée avec le calcul de fin de séance plutôt que « MET 5 × poids × heures » ; sport noté ajouté ; Semaine / Mois = 6 semaines / 6 mois ; carte avant « à finir vite ».
- **Digestion (choix 2 de Vuthy, 3 maquettes puis son idée en 2 versions)** : comprise dans « Ton corps au repos » = 10 % de ce qu'on doit manger ce jour-là, répartie sur la journée, avec en petit dessous « digestion comprise : N kcal » ; la phrase « Sans la digestion » est retirée. Idée : Cronometer (digestion en option, cachée) ; en mieux : toujours comptée, visible, sans rien noter (`.private/propositions/2026-12-05-digestion-*.png`).
- **Jour passé lu par Santé trop tôt** (remarque de Nutrition) : si l'app a lu Santé pour la dernière fois avant 20 h ce jour-là, ses pas et sa montre sont incomplets ; le jour compte comme non noté (`actSource(k).partial`), même règle que Nutrition.
- **Touché hors Accueil** : 1 nom dans `dev/build.py`, 1 ligne dans `ui.js` (`viewProfile`). Rien publié.

## 05/12/2026 (nuit) — Publication : séance ratée (Muscu, Nutrition) et Accueil « C revue »
- **Accord de Vuthy** : « Une fois que c'est fini, fusionne et publie tout seul sans que je te le dise parce que moi je vais dormir » (05/12), pour Muscu, Nutrition et Accueil. Le lot 2 d'Amis n'est pas dedans (voir plus bas).
- **`main` avant publication** : `14a8e4f` (pour revenir en arrière). Fusion `integ-2026-12-05` = `origin/main` + `claude/muscu-7e5b82` (`8ee98eb`, avance rapide) + `claude/nutrition-2bbf64` (`4a94ae9`, fusion `06bca4f`, conflit dans ETAT : les deux côtés gardés) + `claude/accueil-b08481` (`6260f39`, fusion `854157a`, conflits ETAT et journal : les deux côtés gardés) + correction de test `3421c73`. Publication : `fcb655c`, version `1796433892`, en ligne environ 1 min après l'envoi.
- **En ligne** :
  - Muscu : « Passer » la prochaine séance (annulable) ; « ＋ Noter une séance passée » en haut de Progrès › Séances (choisir le jour et la séance) ; champ « Date » corrigé.
  - Nutrition : un jour passé prévu muscu sans séance, sans activité et sans choix à la main devient « 😌 Jour repos · séance pas faite » (règle C : les autres jours ne bougent pas) ; phrase courte de Profil › Objectifs selon le jour.
  - Accueil « C revue » : semaine du lundi au dimanche (rose = séance faite, bleu ardoise = sport, gris = séance ratée, colonne foncée « AUJ. »), « Ta semaine », « Records de la semaine » avec la photo de l'exercice et la médaille 🏆, « Communauté », « Explorer l'app », ligne « Séance de … pas faite » avec « Passer » et « Annuler ».
- **Correction pendant la fusion** (`3421c73`, test seulement) : `testaccueilc.py` simulait l'absence des fonctions de Muscu avec `delete`, qui ne retire pas une fonction déclarée, d'où 2 échecs une fois les vraies fonctions de Muscu présentes. Remplacé par une affectation, et ajout d'une vérification « ligne pas faite avec les vraies fonctions de Muscu » : 97/97. Code de l'app non touché.
- **Tests sur la version fusionnée** : `testaccueilc` 97/97, `testaccueil` 86, `testpasser` 74, `testrate` 21/21, `testscenarios` 79/80, `testdesign2` 3331 contrastes (0 sous le seuil, 0 erreur JS), `testcouleurs` 38, `testsemaine` 42, `testhistoc` 70, `testrecords` 63, `testprogres` 55, `testprogresfix` 36, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testmodifier` 65, `testfin` 49, `testmesure` 158, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testcharge` 29, `testhistorique` 29, `testdisques` 21, `testmuscu` 15, `testrefus` 15, `testvariante` 14, `testrepos` 17, `testsaisie` 12, `testcalories` 5, `testcuisine` 28/28, `testnut` et `testnut2` sans erreur ; app iPhone : tests node 291/291, `tsc` et `eslint` OK.
  - 2 échecs déjà connus, liés à la date (mêmes sur la version d'avant, voir ETAT › Bugs) : `testbloc2fix` « séance renommée : la prochaine séance reste dans l'ordre (alias) » (51/52) et `testscenarios` « Copier hier retire du frigo » (le samedi 05/12).
- **Données d'avant** : des données créées avec la version en ligne `1796345792` puis ouvertes avec la nouvelle : rien de perdu, aucune séance ni aucune clé modifiée, 5 onglets ouverts, 0 erreur JS (10/10).
- **Vérifications** : version racine avant l'envoi (10/10, 0 erreur JS) ; site en ligne dans Chrome : version `1796433892`, 5 onglets, cartes bleues de Progrès, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés.
- **Pas publié** : Amis lot 2 (`sec/amis` `b4f22c2`, prêt) : Vuthy doit d'abord exécuter la partie AMIS de `dev/schema.sql` dans Supabase et activer les inscriptions ; sans ces tables, les écrans Amis ne marcheraient pas en ligne.
- **Rangé** : dans le dossier principal, 4 captures de l'Accueil et `docs/rapport-accessibilite-design.md` régénérés par d'anciens tests bloquaient la fusion ; mis de côté avec `git stash` (rien de perdu).
- **iPhone** : l'Accueil et Progrès sont la page web dans l'app, la nouveauté y arrive en fermant puis rouvrant l'app. Limite connue : le Journal natif s'ouvre toujours sur aujourd'hui (toucher un jour passé de la semaine ne l'ouvre pas ce jour-là).

## 05/12/2026 — Accueil : la photo de l'exercice dans « Records de la semaine » (branche `claude/accueil-b08481`, pas publié)
- **Demande de Vuthy** : « à la place du trophée […] je veux que l'image, ça soit l'exercice en question » ; 3 propositions en vraies captures (`.private/propositions/2026-12-05-accueil-records-trophee*.png`) ; **choix : la 3, « médaille »**.
- **Fait** : chaque ligne montre la vignette de l'exercice (la même que dans la séance, `exthumbs/`) avec un petit rond 🏆 dans son coin (idée Hevy, Strava : un badge sur le record) ; sans photo, la 1re lettre du nom dans un carré rose ; « avant : 100 kg » ne se coupe plus en fin de ligne. Remplacé : le rond rose avec 🏆 seul.

## 04/12/2026 (soir) — Accueil « C revue » (branche `claude/accueil-b08481`, pas publié)
- **Demande de Vuthy** (maquette « ★ C revue · accueil complet » validée, « Oui, vas-y ») : refaire l'Accueil selon la maquette et gérer simplement la séance ratée ; garder « aliments à finir vite » (« Je la garde »).
- **Fait** (`dev/src/accueil.js`, partie Accueil de `dev/src/theme.css`) : de haut en bas, en-tête (date, Coach, Profil) ; **semaine** lundi → dimanche (rose = séance faite, bleu ardoise = sport ou cardio, gris barré = séance ratée, colonne foncée « AUJ. ») ; carte des calories inchangée ; « à finir vite » juste dessous ; **séance du jour** en carte Muscu, avec la ligne « Séance de mercredi pas faite » (« La faire maintenant » / « Passer », puis « Annuler » 5 s) ; **Ta semaine** (Séances 2 / 3, Records, Poids moy. et écart) ; **Records de la semaine** (3 lignes, « avant : … ») ; **Communauté** ; **Explorer l'app** (4 lignes « bientôt »).
- **Remplacé** : les 3 tuiles Poids / Semaine / Records → « Ta semaine » ; « Tes amis » → « Communauté ». Rien d'autre retiré. L'écran passe de 10 à 22 boutons (7 jours, 3 records, « Tout voir », « Ajouter ») et s'allonge comme la maquette.
- **Relecture finale (relecteur neuf)** : rien de grave ; 2 points importants traités. 1) Un « Passer » appuyé le jour même d'un jour raté cachait ce jour : corrigé et testé. 2) Question posée à Vuthy, « mardi au lieu de mercredi » : **une séance faite un autre jour rattrape un jour prévu** (mercredi n'est plus gris ni « pas faite ») ; s'il manque des séances, seuls les jours prévus vides les plus récents sont gris. Aussi : le test « grand texte » mesure vraiment un agrandissement ×1,3, et le test de Progrès qui cherchait l'ancienne tuile Records lit la nouvelle case (écran Records).
- **Contrat** (ETAT › Dépendances) : la ligne « pas faite » n'apparaît que lorsque Muscu fournit `progSkipNext`, `progUnskip`, `progSkipInfo` ; ordre de fusion Muscu, Nutrition, puis Accueil.
- **Tests** : nouveau `dev/testaccueilc.py` (83/83) ; `testaccueil` 86/86, `testscenarios` 80/80, `testdesign2` 3331 contrastes (0 sous le seuil), `testcouleurs` 38/38 ; échecs déjà présents sur `main` : `testprog2` (« jours fixes », le vendredi), `testseance2` (ligne 168), `testbloc2fix` (alias, `.pbanner`).
- **iPhone** : l'Accueil est la page web dans l'app. Limite trouvée : l'onglet Nutrition natif s'ouvre toujours sur aujourd'hui, donc toucher un jour passé n'ouvre pas ce jour-là sur iPhone (à faire côté Nutrition). Simulateur bloqué par la fenêtre « Ouvrir dans Expo Go » : vérifié dans le code de l'app iPhone et sur le web à 390 × 844.
- **Captures** : `dev/shots/accueil/c-*.png` (normale avec amis de test, jour raté, sans amis, sans record, 375 px ; clair et sombre).

## 04/12/2026 — Nutrition : jour de séance ratée = repos, règle C (branche `claude/nutrition-2bbf64`, non publié)
- **Demande** : pièce Nutrition de l'Accueil refait (contrat § 7 de `docs/superpowers/specs/2026-12-04-accueil-c-revue-design.md`, branche `claude/accueil-b08481`), transmise par la Coordination. Expliquée à Vuthy avec un exemple chiffré et ce que font les autres applis (aucune ne redistribue : Carbon et MacroFactor ne changent rien, MyFitnessPal / Lose It! n'ajoutent les calories du sport que s'il est noté, RP Diet se règle à la main).
- **Choix de Vuthy** : « C : pas redonnées » (parmi A = calories redonnées aux autres jours, B = rien ne change, C = le jour raté passe en repos et les autres jours ne bougent pas).
- **Fait** (`dev/src/nutri2.js`) : un jour **passé** prévu « muscu » sans séance, sans activité et sans choix à la main → `{ type: "repos", src: "raté" }` ; dans `dayTargets`, la moyenne de la semaine compte ce jour comme prévu (muscu), donc les autres jours gardent leurs objectifs et le total de la semaine baisse de l'écart muscu / repos (−493 kcal sur l'exemple 2 500 kcal, 4 séances, écart 10 %). Noter la séance après coup ou choisir le type à la main rend les chiffres d'avant. Pastille « 😌 Jour repos · séance pas faite » (web ; pont iPhone `bridge.ts` par `daySrcLabel`) ; phrase de Profil › Objectifs selon le jour mise à jour. Aujourd'hui et les jours à venir : inchangés.
- **Tests** : nouveau `dev/testrate.py` (21 contrôles : la règle, choix manuel, foot, séance faite ou commencée, prévu repos / sport, règle C sur une semaine passée, écart désactivé, jours fixes, pastille, Profil), vu rouge (7 échecs) avant le code puis 21/21 ; `testnut2` (moyenne de la semaine), `testscenarios` (« jeudi sauté » = repos raté) mis à la règle ; `testprog2` « jours fixes … le lendemain repos » corrigé : il échouait chaque **vendredi** (le samedi des données d'exemple est un jour de foot → « sport », comportement juste).
- **Relecture indépendante** (relecteur neuf) : prêt à fusionner, 1 condition (voir ci-dessous) ; 1 défaut de test corrigé (la moyenne de la semaine de `testscenarios` pouvait valoir NaN les semaines qui n'ont encore que des jours ratés : reproduit, puis formule refaite) ; 3 petits points notés (« Repos » choisi à la main sur un jour raté redonne ses calories comme tout choix manuel ; une ancienne app iPhone écrirait « raté » jusqu'à sa mise à jour ; pas de test direct « objectif d'aujourd'hui identique avec ou sans un lundi raté », juste par construction).
- **Batterie** (version de la branche) : `testrate` 21/21, `testscenarios` 80/80, `testnut2` 20/20, `testnut` sans erreur, `testcuisine` 28/28, `testprog2` 85/85, `testaccueil` 86, `testseance2` 61, `testhistoc` 70, `testmesure` 159, `testrecords` 63, `testprogres` 54, `testprogresfix` 36, `testsemaine` 42, `testcouleurs` 38, `testmodifier` 65, `testfin` 49, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testcharge` 30, `testhistorique` 30, `testexsearch` 28, `testdisques` 22, `testrepos` 18, `testmuscu` 16, `testrefus` 16, `testvariante` 15, `testsaisie` 13, `testreglages` 13, `testcalories` 6, `testdesign2` OK ; `testbloc2fix` 51 + l'échec connu « séance renommée » (le même sur la version d'avant). Pas lancés ici : `testsw` (il faut la version PWA), `testviewer` / `testwk` (navigateur de Playwright absent du Mac). Anciens tests écrits pour Linux (`testprog`, `testbody`, `testgym`, `testgym2`, `testhover`, `testtoday`, `testrot`), lancés avec le Chrome du Mac : bloqués exactement de la même façon sur la version d'avant (ancienne interface), donc sans lien.
- **Problème rencontré** : plusieurs sessions lancent leurs tests en même temps sur le Mac avec les **mêmes ports fixes** ; un test peut alors parler au serveur d'une autre session et tester **sa** version (vu le 04/12 : `testscenarios` et `testseance2` en échec, puis 80/80 et 61/61 sur un port à part). `testmesure` : 1 échec de chrono une fois (minutage), puis 159/159 deux fois.
- **À savoir pour l'Accueil** : `accueil.js` compte les séances prévues de la semaine avec `dayTypeInfo` (l. 118) ; un jour raté n'y est plus compté tant que l'Accueil refait (qui compte avec `plannedType`) n'est pas fusionné. Ordre de fusion : Muscu, Nutrition, Accueil.

## 04/12/2026 (nuit) — Publication : couleurs de Progrès remises, branche `sec/mobile`
- **Accord de Vuthy** : « Publie » (04/12), après le rapport et la planche avant/après (`.private/propositions/2026-12-04-couleur-progres-avant-apres.png`).
- **`main` avant publication** : `afa109a` (pour revenir en arrière). Fusion : `integ-2026-12-04` = `origin/main` + `sec/mobile` (1 commit `31ab383`, avance rapide, sans conflit). Publication : `36d5449`, version `1796345792`, en ligne environ 40 s après l'envoi.
- **En ligne** : carte foncée bleu ardoise sur Progrès › Exercices (« Records récents »), « Cette semaine » et « Records » (1re carte) ; carte foncée dès l'affichage (plus de passage du blanc au foncé) ; légende du corps avec un contour sur le foncé ; « Tous les records › » lisible en sombre. Détail : entrée suivante.
- **Tests sur la version fusionnée** : `testcouleurs` 38/38, `testprogres` 54, `testrecords` 63, `testsemaine` 42, `testprogresfix` 36, `testhistorique` 29, `testaccueil` 86, `testreglages` 13, `testscenarios` 80/80, `testdesign2` 2618 contrastes (0 sous le seuil, 0 erreur JS) ; `testseance2` : 1 arrêt du test (« séance oubliée »), puis 61/61 en 2 relances (61/61 aussi sur la version d'avant) : test parfois instable, sans lien avec cette correction (affichage seulement).
- **Vérifications** : version racine avant l'envoi puis site en ligne dans Chrome : version `1796345792`, 5 onglets ouverts, carte bleue sur Exercices, Cette semaine, Records et Corps, 0 erreur JS (10/10) ; aucune clé secrète dans les fichiers publiés. Aucune donnée touchée (seulement l'affichage : `theme.js`, `theme.css`).
- **Fichiers publiés à la racine** : `index.html`, `sw.js`, `version.json`.
- **iPhone** : Progrès est la page du site dans l'app, la correction y arrive en fermant puis rouvrant l'app.

## 04/12/2026 — Couleurs de Progrès remises (branche `sec/mobile`, publié le 04/12)
- **Remarque de Vuthy** (après la publication du bloc 3) : « pourquoi les couleurs thème de Progrès ont disparu ? il faut jamais que les thèmes couleurs design disparaissent, toujours adapté selon notre appli ».
- **Cause** : la carte principale foncée de chaque écran (`.ds-hero`, style C) est posée par `dsAfter` (`dev/src/theme.js`) ; pour Progrès, il cherchait « la carte qui contient un graphique ». Les nouvelles cartes du bloc 3 (Records récents, Cette semaine, Mes exercices) n'ont pas de graphique Chart.js, donc plus aucune carte n'était bleu ardoise sur Progrès › Exercices (avant : « Progression par exercice »). La maquette validée était en gris et ne la montrait pas.
- **Choix de Vuthy** (2 planches de vraies captures, `.private/propositions/2026-12-04-couleur-progres*.png`) : « Records récents » en foncé sur Exercices ; sur « Cette semaine » et « Records », la 1re carte en foncé (il a d'abord préféré une teinte claire, puis : « stop en vrai t'as raison j'aimais bien avant… les propositions de la maquette d'avant »).
- **Fait** : `theme.js` choisit « Records récents », sinon la carte du graphique (Corps, Mes exercices : comme avant), sinon la 1re carte d'un sous-écran ; Séances reste sans carte foncée (comme avant). Légende du corps sur le foncé : carrés avec un contour clair ; en sombre, « Tous les records › » éclairci (4,05 → plus de 4,5:1).
- **Règle ajoutée** dans `docs/design-system.md` § 10 : une maquette grise ne veut pas dire sans couleur ; comparer avec la version d'avant en clair et en sombre avant de livrer.
- **Défaut trouvé en route** (déjà là avant, sur Progrès seulement) : à chaque ouverture, la carte foncée passait du blanc au foncé en 0,2 s, avec son texte déjà blanc (illisible pendant ce temps). Cause : les graphiques lisent les styles de la page avant que la carte devienne foncée, l'animation de couleur des cartes se déclenchait donc. Corrigé : la carte est foncée dès l'affichage (`.ds-now` coupe l'animation un instant). Nutrition et Séance n'avaient pas ce défaut.
- **Tests** : nouveau `dev/testcouleurs.py` (38 contrôles, clair et sombre : la bonne carte foncée sur chaque écran de Progrès, une vraie autre couleur, contraste du texte ≥ 4,5, légende, écrans sans séance, foncée dès l'affichage) ; vu rouge avant chaque correction (24 puis 6 échecs), vert après. `testprogres` mis à jour (il vérifiait l'ancienne maquette « sans carte foncée ») : 54/54. Batterie : `testrecords` 63, `testdesign2` 2618 contrastes (0 sous le seuil), `testsemaine` 42, `testprogresfix` 36, `testhistorique` 29, `testseance2` 61, `testaccueil` 86, `testscenarios` 80/80, `testreglages` 13, `testmodifier` 65, tous les autres verts, tests iPhone 291/291, tsc et eslint OK.
- **Échecs qui dépendent de la date** (pas liés à cette correction : ils échouent aussi sur la version publiée `afa109a`) : `testbloc2fix` « séance renommée : la prochaine séance reste dans l'ordre (alias) » et `testprog2` « jours fixes : jour muscu pour la nutrition, le lendemain repos ». À regarder séparément.
- **iPhone** : la page Progrès de l'app iPhone est la même page web, elle aura donc la correction après publication. Vérification dans le simulateur non faite : l'app de test (Expo Go) ne réagissait plus aux touchers ; vérifié à la place sur le web à la taille d'un iPhone (390 × 844), en clair et en sombre (`dev/shots/progres/couleurs-*.png`).

## 03/12/2026 (nuit) — Publication : bloc 3 (Progrès), branche `sec/mobile`
- **Accord de Vuthy** : « Publie » (03/12), après le rapport de la livraison D et ses planches (`docs/rapports/bloc3-*.png`).
- **`main` avant publication** : `d495f6d` (pour revenir en arrière). Fusion : `integ-2026-12-03` = `origin/main` + `sec/mobile` (9 commits, avance rapide, sans conflit). Publication : `c1e690d`, version `1796338441`, en ligne environ 45 s après l'envoi.
- **Nouveautés en ligne** :
  - Progrès › Exercices en 3 cartes : Records récents, Cette semaine (corps en couleur), Mes exercices ;
  - écran Records : une vraie série par record (« 120 kg × 6 ») avec son type écrit en clair (charge max, reps max, volume max (série)…), groupé par mois ; l'ancienne liste repliée en bas ;
  - fiche exercice › Historique : courbe (1RM estimé, charge max, volume ; 1M · 3M · 1A · Tout), Records personnels, meilleure charge par nombre de reps, séances avec ▲ ＝ ▼ ;
  - écran « Cette semaine » : séries par grand muscle avec la zone 10 à 20 en pointillés, détail de Dos et Épaules, muscles à 0 sur une ligne ;
  - message « 🏆 Nouveau record : charge max ! » (ou reps max…) de la séance, mêmes règles que Progrès ; pilule de repos arrêtée après « Abandonner ».
- **Partie iPhone native** (fiche Historique native, messages de record) : dans `mobile/`, livrée avec l'app iPhone, pas par le site ; la page Progrès de l'app iPhone vient du site et a donc la nouvelle version.
- **Tests avant publication (commit publié, `b3d1088`)** : `testsemaine` 42, `testhistoc` 70, `testrecords` 63, `testprogres` 54, `testprogresfix` 36, `testbloc2fix` 52, `testaccueil` 86, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testdesign2` 2619 contrastes (0 sous le seuil), `testsaisie` 12, `testdisques` 21, `testhistorique` 29, `testcharge` 29, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testmuscu` 15, `testvariante` 14, `testrepos` 17, `testrefus` 15, `testcalories` 5, `testmesure` 158, `testsw` 6, `testmodifier` 65, `testfin` 49, `testcuisine` 28, `testnut` sans erreur, tests iPhone 291/291, tsc et eslint OK ; `testscenarios` 78/80 (les 2 échecs connus : « Copier hier », volume des 7 jours).
- **Vérifications** :
  - version racine avant l'envoi puis site en ligne dans Chrome : version `1796338441`, 0 erreur JS, les 5 onglets, 3 cartes de Progrès, « Cette semaine », Records, tap sur un record → fiche Historique (18/18) ;
  - données d'un utilisateur de l'ancienne version (données d'exemple créées avec la version `1796117820`, puis ouverture de la nouvelle) : aucune donnée perdue ni modifiée, 0 erreur ;
  - dépôt public : aucune clé secrète, rien de `.private/`.
- **Fichiers publiés à la racine** : `index.html`, `sw.js`, `version.json` (icônes, `anatomy/`, `exthumbs/`, manifeste inchangés).
- **Restent à valider par Vuthy** : les choix prudents des livraisons A à D (voir `docs/ETAT.md`, bloc 3).

## 03/12/2026 (nuit) — Bloc 3, livraison D : écran « Cette semaine » (branche `sec/mobile`, non publié) — bloc 3 terminé
- **Demande de Vuthy** : « Oui, livraison D » (écran 5 de la maquette corrigée `maquette-progres-finale-v2.png`, privée : « ‹ Cette semaine », le résumé, le corps en couleur, les séries par muscle avec la zone 10 à 20 en pointillés ; « c'est l'écran Volume par muscle existant : réutilise-le »). Sa réponse avant le code : **comme la maquette** (grands groupes, seulement ceux travaillés, du plus au moins travaillé, détail en petit gris, muscles à 0 sur une seule ligne grise).
- **Fait** (web ; l'iPhone affiche la même page) : une ligne par grand groupe travaillé (« Épaules 11 séries ») avec une barre et deux traits pointillés à 10 et 20 ; sous Dos et Épaules le détail (« largeur 4 · épaisseur 4 ») ; « Pas travaillés cette semaine : … » ; « Repère 10 à 20 séries par muscle (pointillés) · un muscle secondaire compte ½ série. » ; le corps (ici et sur la carte de Progrès) lit les mêmes chiffres que la liste.
- **Rien de perdu** : chaque groupe est une ligne, un détail ou dans la ligne grise ; aucune clé du Store créée, renommée ou supprimée ; tout est recalculé depuis les séances ; `volumeOf` / `weeklyVolume` (coach, IA) inchangés.
- **Relecture indépendante** (3 relecteurs neufs + 3 sceptiques) : 0 grave, 4 défauts confirmés (1 moyen : le corps colorait une partie absente de la liste et une partie à 0 n'apparaissait nulle part ; 3 petits : détail affiché qui ne faisait pas le total, message « Pas encore de série » sous une semaine de cardio, exercice perso « comme » un cardio compté (déjà là avant, laissé et noté)) + 3 anciens tests qui lisaient l'ancien tableau. Tous les autres reproduits d'abord dans `testsemaine.py`, puis corrigés.
- **Tests** : `testsemaine` 42/42 (nouveau), `testprogres` 54/54, `testprogresfix` 36/36, `testhistorique` 29/29, tests iPhone 291/291, tsc et eslint OK ; batterie complète : tout passe sauf les 2 échecs connus de `testscenarios` (« Copier hier », volume des 7 jours).
- **Problèmes rencontrés** : le 1er détail (volume par petit groupe) donnait « Dos 8 séries : largeur 6 · épaisseur 6 » → règle changée (la part de chaque exercice est partagée entre ses parties, le détail fait le total) ; `testscenarios` s'arrêtait en route sur l'ancien tableau (les scénarios suivants ne tournaient plus) → adapté ; sur l'iPhone, la page Progrès suit le thème choisi dans l'app (Profil › Apparence), pas celui du téléphone : thème de test passé en sombre pour la capture, puis remis en clair.
- **iPhone (simulateur, version locale)** : Progrès › Exercices › Détail › : « Épaules 12 séries · avant 3 · latérales 3 · arrière 6 », « Dos 7,5 séries · largeur 4,5 · épaisseur 3 », ligne grise et repère en bas, mode sombre. Captures `dev/shots/progres/d1-d3`, `iphone-15..17` ; planches `docs/rapports/bloc3-D-web.png` et `bloc3-D-iphone.png`.
- **À valider par Vuthy** : voir `docs/ETAT.md` (15 grands groupes, 1 ou ½ série par grand groupe, partage du détail, parties à 0 écrites, couleur du corps, échelle de la barre).

## 03/12/2026 (nuit) — Bloc 3, livraison C : fiche exercice › Historique (branche `sec/mobile`, non publié)
- **Demande de Vuthy** : « Oui, livraison C » (écran 2 de la maquette corrigée `maquette-progres-finale-v2.png`, privée). Ses réponses avant le code : la carte « Record » est **remplacée** par « Records personnels » ; « 6 reps » = la charge la plus lourde pour **6 reps ou plus**. Plan : `docs/superpowers/plans/2026-12-03-bloc3-livraison-C.md`.
- **Fait** (web et iPhone, même contenu) : courbe avec la valeur de la dernière séance en gros et l'évolution (« ↑ » vert, « ↓ » gris), périodes 1M · 3M · 1A · Tout, mesures 1RM estimé · Charge max · Volume, ⓘ qui explique la mesure ; Records personnels (charge max, reps max (série), volume max (série) et (séance), adaptés aux autres types) ; Meilleure charge par nombre de reps (« (vrai 1RM) », « nouveau ») ; les 2 dernières séances puis « Toutes les séances (N) › ». Calculs communs `dev/src/exhist.js` / `mobile/src/data/history.ts`, cas communs `history.cases.json`.
- **Rien de perdu** : aucune clé du Store créée, renommée ou supprimée ; tout est recalculé depuis les séances ; les ▲ ＝ ▼ des séances restent.
- **Relecture indépendante** (8 relecteurs neufs + sceptiques) : 0 grave, 11 défauts confirmés (3 moyens : même exercice deux fois dans une séance compté comme 2 séances ; échauffement comparé aux séries de travail dans ▲ ＝ ▼ sur l'iPhone ; pastilles de période qui sautaient de ligne), tous reproduits par un test puis corrigés ; détail dans `docs/ETAT.md`.
- **Tests** : `testhistoc` 70/70 (nouveau), `testhistorique` 29/29, tests iPhone 291/291, tsc et eslint OK ; batterie complète (31 fichiers de tests web) : tout passe sauf les 2 échecs connus de `testscenarios` (« Copier hier », volume des 7 jours le jeudi soir), sans lien avec ce travail.
- **Problème rencontré** : un de mes nouveaux tests attendait « 2 230 kg » de volume pour la séance où le squat revient deux fois, alors que l'échauffement compte quand « Échauffement dans les stats » est activé (2 830 kg) : c'était le test qui se trompait ; il vérifie maintenant la charge max (105 kg ↑ 5 kg, sans fausse baisse).
- **iPhone (simulateur, version locale)** : Squat barre 129,5 kg ↑ 6,2 kg (3M), Records personnels, 6 et 7 reps « nouveau », Volume 2 100 kg ↑ 200 kg gardé après un aller-retour d'onglet, pastilles immobiles, mode sombre. Captures `dev/shots/progres/c1…c3`, `iphone-11…14`, planches `docs/rapports/bloc3-C-*.png`.
- **À valider par Vuthy** : voir `docs/ETAT.md` (période par défaut, durées des périodes, valeur et évolution, records de tous les temps, lesté / assisté, « Toutes les séances » sur place).

## 03/12/2026 (soir) — Bloc 3 : correction des records dans les livraisons A et B (branche `sec/mobile`, non publié)
- **Demande de Vuthy** : « la partie "Correction du 03/12 au soir" sur les records s'applique aussi aux livraisons A et B déjà faites. Corrige-les avant de passer à C ». Source : maquette corrigée `maquette-progres-finale-v2.png` et `stats-records-comparatif.md` (privés). Ses réponses : « d'après la maquette » ; **reps max = le plus de reps en une série, toutes charges confondues** ; le message de séance **suit les nouveaux records** (web et iPhone).
- **Fait** :
  - un record = **une vraie série** (« 120 kg × 6 ») avec son type **écrit en clair** sous le nom : charge max, 1 rep (vrai 1RM), moins d'aide / sans aide, reps max, volume max (série), durée max, distance max ; plus de pastille 1RM / CHARGE / REPS ni de légende ;
  - Records récents : « charge max · nouveau » / « · il y a N j » ; ligne d'un ami « Karim · Squat » / « charge max · ami » ; Mes exercices : « · 1RM estimé (calculé) » ; écran Records : date seulement dans les groupes de mois (« charge max · 18 nov. ») ;
  - Amis (toujours caché) : « Squat · hier » + la série ; classement avec la bascule **Charge max | 1RM estimé** ; « Change d'exercice ▾ · seulement les amis qui partagent (privé par défaut) » dans la carte ; partage proposé avec le type (`docs/domaines/amis.md` §10) ;
  - règles **communes web / iPhone** (`recordPrior`, `recordKinds`, `recordLabel` dans `measure.js` et `measure.ts`, 19 cas communs) ; message « 🏆 Nouveau record : charge max ! » (ou reps max, volume max (série)…) sur le web et dans l'écran Séance de l'iPhone (le pont envoie les meilleurs d'avant, calculés par une copie testée).
- **Rien de perdu** : aucune clé du Store créée, renommée ou supprimée ; tout est recalculé depuis les séances ; le 1RM estimé reste pour les courbes, Mes exercices, l'ancienne liste repliée et le classement.
- **Tests** : `testrecords` 63/63 (réécrit pour les types), `testprogres` 54/54, `testprogresfix` 36/36 (messages exacts), `testmesure` 158/158, `testseance2` 61/61, tests iPhone 244/244, tsc et eslint OK ; batterie complète : tout passe sauf les 2 échecs connus de `testscenarios` (« Copier hier », volume des 7 jours le jeudi soir).
- **Problème rencontré** : avec les nouveaux types, le message « 🏆 Nouveau record » vient plus souvent et **remplaçait** le message « Superset : enchaîne … » sur le web (un message chasse l'autre ; vu par `testseance2.py`). Corrigé : les deux dans un seul message (« 🏆 Nouveau record : reps max ! · Superset : enchaîne … ») ; l'iPhone n'a pas ce message de superset (pas de conflit).
- **Relecture indépendante** (3 relecteurs neufs + sceptiques) : 1 défaut confirmé (moyen) : la 1re séance après un changement de type de mesure (gainage noté autrefois en reps, puis chronométré) annonçait un record que l'écran Records ne montre pas. Reproduit d'abord, puis corrigé (`recordKindLive` : « jamais la 1re fois » lu sur les séances d'avant seulement, web et iPhone ; le pont envoie à part `prior` et `dayOther`). 6 fausses alertes écartées.
- **iPhone (simulateur, version locale)** : Records récents, écran Records, ancienne liste et messages « 🏆 Nouveau record : volume max (série) ! » (105 × 8 au squat) et « charge max ! » (107,5 × 8, après la correction de la relecture ; pas de message pour une 2ᵉ série identique). Captures `dev/shots/progres/`, planches `docs/rapports/bloc3-B-*.png`.
- **À valider par Vuthy** : voir `docs/ETAT.md` (ordre des types, « sans aide », durée / distance, classement).

## 03/12/2026 — Bloc 3, livraison B : écran Records (branche `sec/mobile`, non publié)
- **Demande de Vuthy** : « Oui, livraison B » (maquette écrans 3 et 4). Ses réponses avant le plan : **une ligne par record** (2 records le même jour sur le même exercice = 2 lignes ; une même série qui bat plusieurs records = 1 ligne) ; l'ancienne liste « meilleure série par exercice » **repliée en bas de « Moi »**. Plan : `docs/superpowers/plans/2026-12-03-bloc3-livraison-B.md`.
- **Fait** (`dev/src/progres.js`, ouvert par « Tous les records › ») :
  - titre « Records », sélecteur **Moi | Amis** seulement si un ami partage un record (règle 3) ;
  - **Moi** : tous les records groupés « Cette semaine » puis par mois ; chaque ligne : exercice (sur 2 lignes au plus), valeur sans « kg », pastille **1RM / CHARGE / REPS** (TEMPS, DISTANCE), date courte ; tap = fiche sur Historique ; légende des pastilles affichées ; « Ma meilleure série par exercice » repliée en bas ;
  - 3 types de records calculés à partir des séances (`recordLog`) : 1RM estimé (règle d'avant), CHARGE (la plus lourde jamais faite), REPS (plus de reps qu'avant à une charge déjà faite) ;
  - le badge 🏆 des séances, la tuile Records de l'Accueil et « Records récents » (avec sa pastille) suivent les mêmes lignes ;
  - **Amis** prêt mais caché (« Derniers records de tes amis », « Classement entre amis » au 1RM, « Change d'exercice », ligne « privé par défaut ») ; 👏 et réglage de partage **non créés** : proposition SQL dans `docs/domaines/amis.md` §10 (ETAT, Décision 11).
- **Rien de perdu** : aucune clé du Store créée, renommée ou supprimée ; tout est recalculé depuis les séances.
- **Relecture indépendante** (4 relecteurs neufs + sceptiques) : 0 grave, 6 défauts confirmés, tous reproduits d'abord dans `dev/testrecords.py` puis corrigés (REPS à une charge jamais faite, REPS caché par le 1RM, noms coupés en 375 px, pastille 1RM pour « 11 reps », et 3 défauts de l'onglet Amis caché) ; petits défauts en plus corrigés (légende, pastille dans « Records récents », `testscenarios.py`) ; détail dans `docs/ETAT.md`.
- **Tests** : nouveau `dev/testrecords.py` 55/55 ; `testprogres` 53/53 et `testprogresfix` 30/30 ouvrent la liste repliée ; `testscenarios` ouvre aussi la liste repliée.
- **Problème rencontré** : la vérification « volume des 7 jours : Quadriceps > 0 » de `testscenarios.py` échoue le jeudi soir (les séances « Jambes » de démo sont le jeudi : celle de la semaine d'avant sort de la fenêtre de 7 × 24 h après son heure) ; elle ne dépend pas de ce travail (elle échoue aussi avant la livraison B, à la même heure).
- **iPhone (simulateur, version locale)** : Records récents avec pastille, écran Records (noms sur 2 lignes, légende « 1RM » seule avec les données de démo), liste repliée qui s'ouvre. Captures `dev/shots/progres/b1…b5`, `iphone-6…8`, planches `docs/rapports/bloc3-B-*.png`.

## 03/12/2026 — Bloc 3, livraison A : Progrès › Exercices en 3 cartes (branche `sec/mobile`, non publié)
- **Demande de Vuthy** (03/12, message préparé avec le centre de contrôle, maquette privée validée) : l'onglet Progrès › Exercices n'a plus que 3 cartes ; le reste à un tap. Ses réponses avant le plan : semaine = lundi → aujourd'hui, comparée aux mêmes jours de la semaine d'avant ; corps : beaucoup = 10 séries ou plus, un peu = 1 à 9, rien = 0 ; anciennes cartes rangées derrière les liens.
- **Fait** (nouveau fichier `dev/src/progres.js`) :
  - **Records récents** : 3 derniers records (un par exercice, même règle que la fiche d'une séance), « NOUVEAU » si de la dernière séance, sinon « il y a N j » ; ligne d'un ami prête mais invisible tant qu'Amis n'est pas actif et qu'aucun ami ne partage de record ;
  - **Cette semaine** : « N séances · N séries », « ↑ % » vert ou « ↓ % » gris (jamais rouge), corps 3D coloré par groupe (nouveaux jetons `--vol-hi/mid/lo`, clair et sombre) ;
  - **Mes exercices** : les 3 plus faits, 1RM estimé ou meilleure série, mini-courbe ; tap = fiche de l'exercice sur Historique ;
  - **derrière les liens** : « Tous les records › » (ancienne carte Records), « Détail › » (ancien tableau de volume, calculé maintenant sur la semaine), « Tous mes exercices › » (liste avec recherche sans accents + ancienne courbe « Progression par exercice ») ; le bouton Progrès de la barre du bas ramène toujours à l'écran principal.
- **Rien de perdu** : aucune clé du Store créée, renommée ou supprimée ; tout est recalculé depuis les séances. `weeklyVolume` garde son résultat (il passe par le nouveau `volumeOf`) ; `workoutRecords` lit le poids du corps une fois (même résultat, plus rapide).
- **Vérification 2 (pilule de repos après « Abandonner »)** : corrigée sur le web (`cancelWok` appelle `restStop()`) et alignée dans le pont iPhone ; l'écran Séance natif était déjà bon.
- **Vérifications 1 et 3 (rapport seulement)** : données personnelles en dur (~15 endroits) et « séries prévues = 3 » (pas partout) : détail et propositions dans `docs/ETAT.md`, Décisions 9 et 10.
- **Relecture indépendante** (4 relecteurs neufs, chaque défaut revérifié par un sceptique) : 0 grave, 10 petits défauts confirmés (dont 2 déjà là avant), 4 fausses alertes écartées. Tous reproduits d'abord dans `dev/testprogresfix.py` (le test échouait), puis corrigés :
  - « Mes exercices » d'un exercice noté à 0 kg montrait les reps de la 1re série, pas la meilleure ;
  - le message « 🏆 Nouveau record » en séance (web **et** iPhone) annonçait un record à égalité de 1RM estimé (80 × 5 après 70 × 10) ou en oubliant le réglage « Échauffement dans les stats », record ensuite compté nulle part (déjà là avant) ;
  - « Tous les records › » et la courbe de « Tous mes exercices › » comptaient la séance en cours, contrairement aux cartes et à la fiche (3 chiffres différents) ;
  - glisser vers la droite dans un sous-écran menait à l'onglet Séance (c'est maintenant le retour) ; revenir sur Progrès en glissant rouvrait le sous-écran sans les onglets ;
  - lignes impossibles à ouvrir au clavier (Entrée / Espace, app Mac) ;
  - le menu « Progression par exercice » ne changeait la courbe qu'après un clic ailleurs (déjà là avant) ;
  - tableau « Détail » : barres rouges pour un volume faible, presque toutes rouges en début de semaine → mêmes couleurs que le corps ;
  - « un peu » et « rien » trop proches sur le corps (contraste 2,2 à 2,6:1) → nouveau bleu `#768AAA` (au moins 3:1 avec ses voisins, clair et sombre).
- **Contre-vérification des corrections** (2 relecteurs neufs + 2 sceptiques ; la 1re tentative s'était arrêtée sur la limite d'utilisation) : les 10 corrections tiennent, sans régression. 5 petits défauts de plus, tous jugés mineurs et presque tous déjà là avant :
  - **corrigés** (tests d'abord : `testprogresfix.py` 30/30, `measure.test.ts` et `history.test.ts`) :
    - « 🏆 Nouveau record » répété à chaque série à la nouvelle charge (105 × 5 trois fois = 3 messages) : les séries déjà notées dans la séance comptent maintenant (web et iPhone) ;
    - au passage, 2 cas rares suivent aussi la règle de Progrès : un exercice noté avant seulement à 0 kg, et l'échauffement quand « Échauffement dans les stats » est allumé (iPhone : le pont transmet `best: null` la 1re fois et `wuStats`) ;
    - exercice noté à 0 kg : « Tous les records » et la fiche (web et iPhone) prennent la série avec le plus de reps, comme « Mes exercices » ;
    - glisser « retour » pendant la recherche de « Tous mes exercices » (clavier ouvert) ne faisait rien jusqu'au tap suivant : le clavier se ferme et l'écran change tout de suite ;
  - **laissé tel quel (à valider)** : sur le corps 3D, l'éclairage rapproche les 3 teintes (environ 2,4 à 2,8:1 mesurés sur l'image, 3:1 en couleur pure). Avec cet éclairage, l'écart entre la teinte la plus foncée et la plus claire est d'environ 6,9:1 : 3:1 sur les 2 paires (9:1 au total) n'est pas atteignable sans toucher à l'éclairage du corps. Les 3 niveaux restent distinguables, la légende est à côté et « Détail › » donne les chiffres.
- **Problème rencontré** : une fonction `weekSummary` du nouveau fichier portait le même nom qu'une fonction du coach IA (`ui.js`) et l'écrasait sans erreur ; vue par `testmesure.py`, renommée `pgWeekSummary`.
- **Tests** : nouveau `dev/testprogres.py` 53/53 et `dev/testprogresfix.py` 30/30 ; tests adaptés sans rien retirer : `testhistorique` (3 cartes puis chaque sous-écran), `testscenarios` (records, volume et courbe dans les sous-écrans), `testmesure` (« 51 s », « Meilleur temps »). Batterie complète après les corrections : tout OK sauf « Copier hier » (connu, `testscenarios` 79/80) ; iPhone : tests node 197/197, tsc et eslint OK ; contrastes `testdesign2` 2619, 0 sous le seuil. Captures `dev/shots/progres/`, planches `docs/rapports/bloc3-A-*.png`.
- **iPhone (simulateur, version locale, après les corrections)** : 3 cartes aux nouvelles couleurs, fiche sur Historique, « Tous mes exercices », retour par la barre du bas et en glissant vers la droite depuis un sous-écran ; dans une séance de test, « 🏆 Nouveau record » ne s'affiche qu'une fois (65 × 8 puis 65 × 8 : un seul message ; 70 × 8 : message).

## 01/12/2026 — Publication : bloc 2 (navigation, Accueil, programmes, séance avancée), branche `sec/mobile`
- **Accord de Vuthy** : « Publie » (01/12), après le rapport final du bloc 2 et ses 7 planches (`docs/rapports/bloc2-*.png`).
- **`main` avant publication** : `1a68ac9` (pour revenir en arrière). Fusion : `integ-2026-12-01` = `origin/main` + `sec/mobile` (13 commits, avance rapide, sans conflit). Publication : `6904df5`, version `1796117820`.
- **Nouveautés en ligne** :
  - barre Accueil · Nutrition · Séance · Progrès · Explorer ; Cuisine dans Nutrition (« Journal | Cuisine ») ; Accueil « Aujourd'hui » ; Explorer ; page Amis vide (en attente de l'activation des comptes) ;
  - programmes : catalogue de 4, Mes programmes, fiche, « Modifier le programme », série par série, réglages avancés, prochaine séance dans l'ordre ;
  - séance : pause, « Corriger la durée », supersets, séries pas cochées dans « Terminer la séance ? », menu ⋯, fermeture automatique après 5 h sans activité ;
  - Profil › Réglages muscu.
- **Restent à valider par Vuthy** (choix prudents faits pendant le travail autonome) : catalogue, décharge, « Progressif », fermeture auto, « Les garder pour la prochaine fois » par défaut, Explorer sans « populaires », séries prévues quand le programme ne dit rien, durée estimée.
- **Tests avant publication (branche fusionnée)** : `testbloc2fix` 52, `testaccueil` 86, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testcuisine` 28, `testnut` sans erreur, `testdesign2` 2619 contrastes (0 sous le seuil), `testsaisie` 12, `testdisques` 21, `testhistorique` 26/27 (« bloqué au mois en cours », échoue le 1er du mois, connu), `testcharge` 29, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testmuscu` 15, `testvariante` 14, `testrepos` 17, `testrefus` 15, `testcalories` 5, `testmesure` 130, `testsw` 6, `testmodifier` 65, `testfin` 49, `testscenarios` 77/78 (« Copier hier », connu) ; iPhone 193/193, tsc / eslint propres ; copie à publier ouverte dans Chrome : 0 erreur JS, 5 onglets.
- **Vérifications après publication (3 vérificateurs indépendants)** :
  - site en ligne dans Chrome : version `1796117820`, 0 erreur JS, 5 onglets, Journal | Cuisine, Explorer et les 4 programmes, séance (série, menu ⋯, Abandonner), Réglages muscu ;
  - données d'un utilisateur de l'ancienne version (profil, 3 séances, journal, frigo, réglages) : rien de perdu ni de modifié à l'ouverture de la nouvelle version, « Mon programme » = le programme d'avant, « Dernière fois » = les séries d'avant ; aller-retour vers un programme du catalogue sans perte ;
  - dépôt public : aucune clé secrète, rien de `.private/`, seule la clé publique « anon » de Supabase.
- **App iPhone (simulateur, sur le site publié)** : Accueil, onglet Séance natif (« Mon programme », prochaine séance), séance fermée toute seule après 5 h avec « Annuler / OK », séance en cours, menu ⋯ à 4 choix.
- **Relevé pendant les vérifications (déjà là avant cette publication)** : la pilule de repos continue après « Abandonner la séance » ; des données personnelles écrites en dur dans le code et 3 captures de tests (voir `docs/ETAT.md`, Bugs connus).
- **Fichiers publiés à la racine** : `index.html`, `sw.js`, `version.json` (icônes, `anatomy/`, `exthumbs/` inchangés).

## 01/12/2026 — Bloc 2 : relecture complète des 4 livraisons et corrections (branche `sec/mobile`, non publié)
- **Relecture complète** (7 relecteurs neufs, chaque point revérifié par un autre) : 40 défauts confirmés (1 grave, 27 importants, 12 petits) + 17 petits non vérifiés. Chacun reproduit d'abord dans `dev/testbloc2fix.py` (le test échouait), puis corrigé.
- **Grave** : disques de 0,5 et 1 kg (Réglages muscu) → la séance plantait (dessin de la barre, web et iPhone).
- **Séries à rattraper (« Les garder pour la prochaine fois »)** refaites : gardées dans la séance terminée (`carryOut`), jamais dans le document programme (plus de conflit entre l'iPhone et le Mac) ; seulement les séries du plan de base (plus d'accumulation) ; retrouvées après « ma version » ou une séance renommée ; une séance abandonnée ne les perd pas.
- **Séance** : fermeture auto d'une séance oubliée sans série = retirée comme « Abandonner » (plus de fausse séance faite) ; une pause acceptée reste enlevée à la fermeture ; « Je continue » tient pour tout le trou (une note ne refait pas proposer la pause) ; « Séance légère : non » l'emporte sur une décharge ; le remplaçant d'un exercice garde son superset ; séries prévues = celles réglées, sinon celles de la dernière fois, sinon 3 (même nombre partout) ; la pilule de repos passe en haut quand une fenêtre est ouverte (« Terminer et garder » n'est plus caché).
- **Programmes** : superset dans « Modifier le programme › exercice » ; « Créer + » dans « Ajouter un exercice » de Modifier ; exercices écartés ou supprimés qui ne reviennent plus en changeant de programme ; remplacement gardé = séries, reps, repos, série par série et superset suivent ; fiche du catalogue ouverte depuis Explorer = la copie déjà dans Mes programmes ; séance renommée = garde sa place dans l'ordre ; même durée estimée sur la fiche et dans Séance (séries × (repos + 40 s) + 1 min par exercice + 5 min d'échauffement : catalogue ~50 / 45 / 55 / 40 min) ; « fait hier » en jours du calendrier ; glisser une ligne de Mes programmes montre « ✓ Rendre actif » / « Retirer », et la question « Retirer ? » apparaît sous les yeux.
- **Accueil / Explorer** : carte des calories et recettes d'Explorer = aujourd'hui (pas le jour ouvert dans le Journal) ; « Semaine x / N » = jours du programme actif.
- **iPhone** : cloche de fin de repos synchronisée sur tous les onglets sans écraser « vibration seule » ; l'app ne montre que les boutons que l'app web en ligne sait faire (`vm.caps`) ; message de fin avec les calories après « Les marquer faites ».
- **Relecture des corrections (relecteur neuf)** : 1 grave — l'iPhone réécrivait tout seul le profil au démarrage quand la cloche n'avait jamais été choisie (un téléphone neuf pouvait écraser taille, poids et objectif du compte) ; corrigé : le profil n'est écrit que quand on touche la cloche. 1 important — un exercice remplacé après 2 séries donnait tout le plan au remplaçant (fausses « séries pas cochées ») ; corrigé. 6 petits corrigés (« Séries − » bloqué si la dernière fois > 10 séries, ancien nom de séance réutilisé, refus de renommage visible, « Séance légère » limitée à la séance, carte de décharge = même nombre, synchro de la cloche sans redessiner toute l'app). Reste à valider : séries prévues = celles de la dernière fois quand le programme ne dit rien (voir ETAT).
- **Tests** : `testbloc2fix.py` 52/52 (nouveau) ; `testaccueil` 86, `testprog2` 85, `testseance2` 61, `testreglages` 13, `testmodifier` 65, `testfin` 49, `testmesure` 130, Cuisine 28, saisie 12, disques 21, charge 29, perso 44, ajout 36, catalogue 30, recherche 27, muscu 15, variantes 14, repos 17, refus 15, calories 5, sw 6, design (contrastes) 2619 — tout OK ; scénarios 77/78 (« Copier hier », connu) ; `testhistorique` 26/27 (« bloqué au mois en cours », le 1er du mois, aussi sur `main`) ; iPhone : 193 tests node, tsc, eslint OK ; simulateur sur la version locale (menu ⋯, durée, « Je continue », « Série 1/3 »).
- **Rangé** : un lien qui pointait sur lui-même (`mobile/assets/exthumbs/exthumbs`, créé par erreur pendant les tests du matin, jamais commité) faisait boucler la construction de l'app (213 Mo copiés en trop dans `dev/dist`) ; déplacé hors du projet (rien supprimé).
- **Tests adaptés au nouveau comportement** : repère « Série 1/3 » (saisie), « fin immédiate » seulement si toutes les séries prévues sont faites (fin), durée du catalogue calculée (programmes), séries à rattraper dans la séance terminée (séance).

## 01/12/2026 — Bloc 2, livraisons C et D : séance avancée, Réglages muscu (branche `sec/mobile`, non publié)
- **C (web + iPhone)** : pause (durée « N min ▾ » → Mettre en pause / Corriger la durée ; proposée après 15 min sans série, jamais toute seule ; bandeau « Séance en pause » + Reprendre ; noter une série reprend ; durée finale sans les pauses) ; supersets (lier à un exercice de la séance, repos après le dernier, question de fin) ; séries pas cochées dans « Terminer la séance ? » (marquer faites / retirer / garder pour la prochaine fois) ; menu ⋯ (pause, note de séance, réglages de cette séance, abandonner).
- **Fermeture automatique à 5 h** : décidée le 29/11 mais jamais codée ; faite maintenant, avec « Annuler » (règle pour une séance en pause à valider).
- **D (web, réglages utilisés aussi par l'iPhone)** : Profil › Réglages muscu (plus petit disque, unités, échauffement dans les stats, écran allumé, fin du repos = la cloche, fermeture auto).
- **Corrigé au passage** : « Ressemble à… › Autre… » de l'exercice perso (une ligne coupée par un commentaire depuis la livraison 3a).
- **Relectures (relecteurs neufs)** : A (3 importants + 6 petits), B (1 grave + 7 importants + 5 petits), C (1 grave + 7 importants + petits) — tous corrigés avec un test qui échouait avant. Le plus grave : en B, ré-ajouter un programme du catalogue écrasait « ma version » ; en C, changer la date d'une séance (noter une séance passée) la fermait aussitôt comme « oubliée ». Trouvé en plus par les tests : la pilule de repos cachait « Terminer la séance » tout en bas de la page.
- **Tests** : `testseance2.py` 61/61, `testprog2.py` 85/85, `testaccueil.py` 86/86, `testreglages.py` 13/13, scénarios 77/78 (« Copier hier », connu), tous les autres tests de l'app OK (`testhistorique` : « bloqué au mois en cours » échoue le 1er du mois, déjà sur `main`) ; iPhone tsc / eslint propres, 193 tests node, simulateur (captures 22* à 24*).

## 01/12/2026 — Bloc 2, livraison B : programmes (branche `sec/mobile`, non publié)
- **Fait (web ; iPhone : onglet Séance natif, pages programmes web dans l'app)** : catalogue de 4 programmes (à valider), Mes programmes (option 1 sans favoris : actif en haut, autres par dernière utilisation, « Activer », glisser → / ←, 📁 Mes créations, « Supprimer pour de bon… »), fiche (sans graphique du cycle), Modifier le programme (nom, jours, séances ≡ ⊖ ＋, exercices ≡ ⊖ ＋, séries, reps visées, repos, variante, série par série), réglages avancés repliés (RIR, décharge toutes les N semaines, reps fixes / progressives, échauffement auto, jours fixes) ; l'onglet Séance propose la prochaine séance dans l'ordre avec « Changer de séance ».
- **Données** : `templates` reste le programme actif ; liste dans `program.progs` créée à la première action, avec copie de sécurité `migr2` ; « Mon programme » = ton programme actuel, sans rien perdre (vérifié : séances et exercices identiques après aller-retour).
- **À valider par Vuthy** : liste du catalogue, valeurs de décharge (moitié des séries, mêmes charges), règle « Progressif » (+2, +1, 0, −1 rep sur 4 semaines).
- **Tests** : `testprog2.py` 70/70 ; `testaccueil.py` 86/86 (dont 7 corrections de la relecture de A) ; iPhone tsc / eslint propres, simulateur (captures 23*).

## 01/12/2026 — Bloc 2, livraison A : barre, Accueil « Aujourd'hui », page Amis, Explorer (branche `sec/mobile`, non publié)
- **Demande de Vuthy** (message du bloc 2, maquettes `accueil-valide` et `accueil-scanner-finir`, décisions du 30/11) ; exécuté sans arrêt entre les livraisons (« passe tout seul à toutes les étapes », 01/12).
- **Fait (web, et dans l'app iPhone)** :
  - barre **Accueil · Nutrition · Séance · Progrès · Explorer** ; plus de Scanner au centre ni d'onglet Cuisine ; le point « • » reste sur Séance ;
  - Nutrition = sélecteur **« Journal | Cuisine »** (la Cuisine entière : Frigo 3D large, Recettes, Plan, Courses, budget) ; il retient le dernier côté ; anciens liens « Cuisine » → côté Cuisine ;
  - **Accueil « Aujourd'hui »** : carte calories en grand (restantes, anneau, P/G/L, prochain repas + « ＋ Noter », bouton scanner), ligne séance (prochaine dans l'ordre + Commencer / Reprendre / Séance faite ✓ / Repos · prochaine séance demain), « N aliments à finir vite » seulement s'il y en a, 3 chiffres (poids, semaine, records) ; les 4 tuiles disparaissent ;
  - **Explorer** : recherche, Programmes (« Fait pour moi » = générateur), Recettes (les tiennes, les plus mangées d'abord) ; pas de rangée Diètes (aucune n'existe) ; lien « 👥 Amis › » ;
  - **page Amis** : état vide honnête tant que les Amis ne sont pas activés ; tout est prêt pour `friends.js` (cartes, filtres, Copier), testé avec de faux amis dans le test seulement ;
  - iPhone : Journal natif avec la même commande « Journal | Cuisine » ; « ＋ Noter » ouvre l'écran natif « Ajouter » sur le bon repas ; le scanner de la carte ouvre le scanner natif.
- **Pas fusionné** : `sec/amis` (108 commits de retard, serveur non installé, pas de flux de partages).
- **Tests** : `testaccueil.py` 77/77 ; scénarios 77/78 (« Copier hier », connu) ; Cuisine 28/28 ; testnut2, saisie, modifier 65, fin 49, catalogue 30, perso 44, ajout 36, sw 6 OK ; `testhistorique` « › bloqué au mois en cours » échoue aussi sur `main` (le 1er du mois) ; iPhone tsc / eslint propres, 192/192 ; simulateur sur la version locale (`EXPO_PUBLIC_WEB_URL`) avec les données d'exemple.

## 30/11/2026 (soir) — Publication : bloc « Exercices » livraisons 4 et 5, branche `sec/mobile`
- **Accord de Vuthy** : « Oui, publie » (30/11, soir), après les captures `mobile/shots/20-modifier-seance*.png` et `21-question-fin*.png`.
- **`main` avant publication** : `5311388` (pour revenir en arrière). Fusion : `integ-2026-11-30-soir` = `origin/main` + `sec/mobile` (14 commits, avance rapide, sans conflit). Publication : `fb6f53b`, version `1796075888`.
- **Nouveautés en ligne** : « Modifier » à côté du titre de la séance (≡ glisser, « − » retirer avec confirmation et séries gardées, « + » ajouter, OK) ; « Terminer la séance ? » en une seule fenêtre (« Changé aujourd'hui », « Terminer et garder » / « Terminer, juste aujourd'hui », « Continuer la séance ») ; la case « Garder pour mes prochaines séances » des variantes est remplacée par cette question.
- **Tests sur la version publiée** : `testfin` 49, `testmodifier` 65, `testmesure` 130, `testsaisie` 12, `testdisques` 21, `testhistorique` 27, `testcharge` 29, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testmuscu` 15, `testvariante` 14, `testrepos` 17, `testrefus` 15, `testcalories` 5, `testsw` 6, `testscenarios` 77/78 (« Copier hier », connu) ; site en ligne ouvert dans Chrome : 0 erreur JS, 5 onglets, fonctions des livraisons 4 et 5 présentes.
- **Fichiers publiés à la racine** : `index.html`, `sw.js`, `version.json` (photos `exthumbs/`, icônes et `anatomy/` inchangés).
- **App iPhone** : elle lit maintenant le moteur publié avec les livraisons 4 et 5 ; ses copies dans le pont (`edit-inject`, `end-inject`) ne s'activent plus.

## 30/11/2026 — Bloc « Exercices », livraison 5 : question de fin de séance (branche `sec/mobile`, non publié) — bloc terminé
- **Choix de Vuthy (maquette du 30/11, option B)** : une seule fenêtre « Terminer la séance ? » avec ce qui a changé et deux boutons ; écartées : deux questions à la suite (A), question sur un écran de fin (C).
- **Fait (iPhone + web)** :
  - « Changé aujourd'hui » : « + » ajouté, « − » retiré (avec « Modifier » ou « Juste le retirer »), « ⇄ A → B » variante ou remplaçant, « Ordre changé » ;
  - « Terminer et garder » met à jour le modèle de la séance ; « Terminer, juste aujourd'hui » ne touche à rien ; « Continuer la séance » ferme ;
  - pas de question pour une Séance libre, ni pour les poids et reps ; sans changement, fin comme avant ;
  - la case « Garder pour mes prochaines séances » des variantes est remplacée par une phrase qui annonce la question de fin.
- **Code** : `dev/src/seanceend.js` (règle, cas partagés), `liveChanges` / `finishLive` (`program.js`), copie `mobile/src/data/end-inject.ts`, fenêtre `mobile/src/screens/terminer/`.
- **Relecture finale** : 2 corrections (retour à l'exercice d'origine, exercice perso supprimé), chacune avec un test qui échouait avant.
- **Tests** : `testfin.py` 37/37 (+ écran), iPhone 192/192, tsc / eslint propres, tous les autres tests web OK (scénarios 77/78 : « Copier hier », connu).

## 30/11/2026 — Bloc « Exercices », livraison 4 : « Modifier » la séance en cours (branche `sec/mobile`, non publié)
- **Choix de Vuthy (maquette B, 29/11)** : « Modifier » à côté du titre → liste compacte ≡ − + OK ; retirer toujours confirmé ; aucun bouton de plus sur les cartes.
- **Fait (iPhone + web)** :
  - liste « Modifier la séance » : glisser ≡ (iPhone : liste d'édition d'iOS ; web : souris ou doigt), « − » avec confirmation (« Retirer Curl Bayesian ? Tes 2 séries faites restent notées. »), ✓ pour un exercice terminé (déplaçable, sans « − »), « + Ajouter un exercice », « OK » ;
  - retiré avec des séries = caché, séries enregistrées à « Terminer » ; sans série = quitte la séance ; remis = revient avec ses séries ; son chrono s'arrête sans rien noter ;
  - fiche web : « Retirer » passe par la même confirmation (avant : l'exercice et ses séries étaient effacés) ; « ↑ Monter » saute les exercices retirés ;
  - iPhone : un double toucher sur « Modifier », « + Ajouter un exercice » ou « OK » n'ouvre / ne ferme qu'une fois (bug trouvé au simulateur, existait aussi pour « + Ajouter » depuis la livraison 2).
- **Code** : `dev/src/seanceedit.js` + `mobile/src/data/seance-edit.ts` (mêmes cas), moteur `setLiveOrder` / `removeExLive` / `livePlacesChanged` (`program.js`), copie pour le moteur publié `mobile/src/data/edit-inject.ts` (testée dans Node), écran `mobile/src/screens/modifier-seance/`.
- **Relecture finale** : 3 corrections (correction de série ouverte, Salle 3D, glisser pendant la synchro), chacune avec un test qui échouait avant.
- **Tests** : `testmodifier.py` 65/65, iPhone 168/168, tsc / eslint propres, tous les autres tests web OK (scénarios 77/78 : « Copier hier », connu). Simulateur clair / sombre vérifié.

## 30/11/2026 — Publication : séance améliorée + bloc « Exercices » (livraisons 1 à 3b), branche `sec/mobile`
- **Accord de Vuthy** : « Oui, publie » (30/11), puis « Oui, tout » après avoir vu la liste complète ci-dessous et les captures (`dev/shots/publication-30-11-*.png`).
- **`main` avant publication** : `1c95e1a` (pour revenir en arrière). Fusion : `integ-2026-11-30` = `main` + `sec/mobile`, sans conflit. Version en ligne : `1796063988` (commit `8d68964`).
- **Nouveautés de l'app web** (toutes faites et validées sur `sec/mobile` entre le 28 et le 30/11) :
  - séance : repère « Série 2 · la dernière fois 80 × 8 », tap sur une série pour la corriger, note d'exercice qui revient ; ▲ ＝ ▼ par rapport à la fois d'avant ; variantes qui se prennent toutes (« Garder ») ; refus 🚫 ;
  - calculateur de disques (barre droite, EZ, Smith ; poids des barres dans Profil → Séance) ;
  - minuteur de repos : durée de base par exercice dans la fiche (gros 2:30, petits 1:45, échauffement 1:00) ;
  - charge conseillée en pastille « ▲ Objectif 12,5 kg × 6+ » et « Reps visées » par exercice ;
  - fiche exercice à 2 onglets Exercice / Historique (record, courbe, toutes les séances) ; Progrès à 3 onglets Corps / Exercices / Séances ; liste « Historique » de l'onglet Séance retirée (choix A de Vuthy, tout est dans Progrès → Séances) ;
  - bloc Exercices : catalogue de 768 exercices (noms et consignes en français, 873 vignettes hors ligne dans `exthumbs/`), « Ajouter un exercice » (recherche + Muscle), exercice perso (« Ressemble à… »), types de mesure (reps seules, lesté, assisté, durée avec chrono, distance).
- **Tests sur la version publiée** : `testscenarios` 77/78 (« Copier hier », bug connu, échoue aussi sur l'ancienne version), `testmesure` 130, `testsaisie` 12, `testdisques` 21, `testhistorique` 27, `testcharge` 29, `testperso` 44, `testajout` 36, `testcatalogue` 30, `testexsearch` 27, `testmuscu` 15, `testvariante` 14, `testrepos` 17, `testrefus` 15, `testcalories` 5, `testsw` 6, `testviewer` 14, `testdesign2` 2393 contrastes (0 sous le seuil) ; iPhone 142/142, tsc et eslint propres ; version publiée ouverte dans Chrome : 0 erreur JS, 5 onglets, 808 exercices, vignettes servies.
- **Fichiers publiés à la racine** : `index.html`, `sw.js`, `version.json`, `exthumbs/` (nouveau). Icônes et `anatomy/` inchangés (logo identique).
- **App iPhone** : elle lit l'app web publiée ; ses copies dans le pont restent (elles ne s'activent que si une fonction manque).

## 30/11/2026 — Bloc « Exercices », livraison 3b : types de mesure en séance (branche `sec/mobile`, non publié)
- **Choix de Vuthy (maquettes du 30/11)** : option B, les champs de la carte changent selon « Ce que je note », avec un chrono dans la carte pour la durée.
- **Fait (iPhone + web)** :
  - reps seules (un champ), lesté « Lest +kg » (« +10 kg × 8 »), assisté « Aide −kg » (« Aide 20 kg × 8 »), distance km + min (« 2,5 km · 12:30 »), durée « Durée (s) » ;
  - chrono : « ▶ Lancer le chrono » → compteur (vert et vibration une fois l'objectif passé) → « Arrêter et noter » (le repos démarre) ou « Annuler » ; « Noter 45 s sans chrono » ; le chrono continue quand on ouvre la fiche ;
  - appliqué au catalogue (gainage = durée, pompes = reps seules, rameur = distance), à nos tractions et dips (lesté) et à leurs variantes (assistées = assisté, machine = poids × reps) ;
  - « Dernière fois », ▲＝▼ et résumé, record, courbe de l'historique, charge conseillée (gainage : meilleur temps + 5 s ; assisté : un cran d'aide en moins), détail de séance et Progrès du web suivent le type ;
  - fourchette « Reps visées » cachée pour la durée et la distance.
  - Idée Hevy / Strong (minuteur dans la série), en mieux : rien à taper pendant un gainage, objectif affiché.
- **Code** : `dev/src/measure.js` + `mobile/src/data/measure.ts` (mêmes cas `measure.cases.json`), `mtOf` (`program.js`, copie dans le pont), chrono iPhone `mobile/src/data/chrono.ts`.
- **Tests** :
  - `testmesure.py` 117/117 (module 66, moteur 21, écran 30) ;
  - iPhone node 134/134, tsc et eslint propres ;
  - non-régression web : saisie 12/12, historique 27/27, charge 29/29, perso 44/44, ajout 36/36, catalogue 30/30, muscu, variantes, refus, repos, disques OK ; scénarios 77/78 (échec connu « Copier hier »).
- **Simulateur (clair + sombre)** : chrono 0:08 → 0:35 vert, survit à la fiche, « Arrêter et noter » → « 39 s » + repos, « Noter sans chrono », « Annuler » ; tractions « +5 kg × 8 » ; séance suivante : « Dernière fois 39 s · 39 s », « Objectif 44 s » ; fiche → Historique « Record 39 s », « Meilleur temps ».
- **Pas encore** : les séries en durée / distance ne comptent pas dans les calories.
- Captures `mobile/shots/19-types-de-mesure.png` (iPhone) et `19b-types-de-mesure-web.png`.
- **Relecture finale** (relecteur neuf, verdict « oui, avec corrections » ; il a aussi rejoué le pont iPhone contre l'ancienne app web en ligne : OK). 8 corrections, chacune avec un test qui échouait avant :
  - pompes (reps seules) au-dessus de la fourchette : pré-rempli à +1 rep au lieu de retomber au bas ;
  - « Objectif aide 0 kg » → « Objectif sans aide » ;
  - distance sans temps la fois d'avant : ＝ au lieu de ▼ ;
  - le chrono suit l'exercice (avant : la place de la carte, il pouvait noter sur un autre exercice si on montait / retirait un exercice) ;
  - anciennes séries notées en kg × reps sur un exercice devenu « durée » : affichées telles quelles, plus de « 0 s » ni « Objectif 5 s » ;
  - résumé de la semaine envoyé au coach IA : « 45 s » au lieu de « 0kg×0 » ;
  - légende de la courbe de Progrès selon le type ;
  - les étirements chronométrés ne comptent plus dans la fatigue des muscles (défaut d'avant, rendu facile par la 3b).
- **Noté pour plus tard** : poids du corps relu à chaque comparaison (lenteur possible avec beaucoup de données) ; durée vidée → bouton « Noter sans chrono » sans effet sur l'iPhone ; test automatique du pont contre l'ancienne app web.

## 30/11/2026 — Bloc « Exercices », livraison 3a : exercice perso (branche `sec/mobile`, non publié)
- **Maquettes montrées avant de coder.** Choix de Vuthy :
  - carte de séance pour les autres mesures = B (champs adaptés + chrono pour la durée), pour la 3b ;
  - muscle principal = B (proposé d'après le nom).
  - Ses 6 petits choix validés (deux temps 3a / 3b, « Créer + » en haut, Plus d'options replié, photo sur l'appareil, Modifier / Supprimer dans la fiche, variantes du modèle).
- **Fait (iPhone + web)** :
  - « Créer + » (nom pré-rempli par la recherche) ;
  - proposition « Ressemble à … ? Oui / Autre… / Non » ;
  - modèle repris : mannequin animé, muscles, variantes, repos (1:45 vérifié), type de mesure ;
  - « Non » → muscle principal sur la silhouette ;
  - matériel ;
  - « Plus d'options » : muscles secondaires, ce que je note, photo / vidéo sur l'appareil, note ;
  - fiche : Modifier / Supprimer.
  - Idées : Hevy (exercice perso avec photo / vidéo), StrengthLog (illimité). En mieux : la proposition d'après le nom, vue dans aucune app testée.
- **Trouvé au simulateur et corrigé** :
  - « Rotation Panatta » proposait « Élévation latérale Panatta » (même marque). Un mot d'appui doit maintenant être un mot connu des exercices.
  - La silhouette était presque invisible en mode sombre (défaut de la livraison 2), sur l'iPhone et le web.
- **Tests** :
  - `testperso.py` 30/30 ;
  - recherche et proposition 27/27 (web), 26/26 (iPhone, 59 tests au total) ;
  - ajout 36/36, catalogue 30/30, muscu, variantes, refus, charge, historique, disques, repos, saisie, visionneuse : OK ;
  - scénarios 77/78 (échec connu « Copier hier »).
- **Autorisations iPhone** : galerie (nouvelle, phrase claire) ; caméra pour le scanner seulement ; pas de micro.
- **Pas vérifié** : choisir une vraie photo ou vidéo dans la galerie (le simulateur n'en a pas) → à essayer sur l'iPhone.
- Capture `mobile/shots/18-exercice-perso.png`.
- **Relecture finale** (relecteur neuf, verdict « oui, avec corrections ») : 9 corrections, chacune testée.
  - Modèle = un exercice perso ou une variante : on remonte au vrai modèle (mannequin, variantes), jamais de boucle. Une boucle venue d'un autre appareil ne fait plus planter la fiche.
  - Supprimer : l'exercice disparaît aussi de « Pas envie », du générateur et des programmes.
  - Web : « Autre… » abandonné ne détourne plus l'ajout suivant.
  - Web : pas de Modifier / Supprimer sur une variante.
  - Mesure du modèle reprise si on n'y touche pas.
  - Renommer ne change plus les muscles secondaires.
  - iPhone :
    - la photo est retrouvée après une mise à jour de l'app (on garde le nom du fichier, pas le chemin) ;
    - pas de cadre vide si elle manque ;
    - pas de « Modifier » sur un exercice supprimé.

## 30/11/2026 — Bloc « Exercices », livraison 2 : écran « Ajouter un exercice » (branche `sec/mobile`, non publié)
- **Demande de Vuthy** : écran d'après `maquette-recherche.png` (mélange A + B, décidé le 29/11). Plan `docs/superpowers/plans/2026-11-30-trouver-exercice.md`.
- **Fait (iPhone + web)** : écran à 3 lignes de commandes au plus :
  - recherche (français / anglais / synonymes / abréviations comme « rdl », fautes tolérées : « elevaton laterale », « tricpes ») + bouton « Muscle » ;
  - pastilles de matériel ;
  - onglets Récents / Plus utilisés / Tous, ou étiquettes « Épaules ✕ · Poulie ✕ » + nombre.
- **Feuille Muscle** : silhouette face / dos touchable + 7 noms + « Voir N exercices ».
- **Ajout** : à la fin de la séance en cours ; une variante pas encore prise est créée une seule fois.
- **iPhone** : bouton « + Ajouter un exercice » en pointillés en bas de la séance.
- **Idées reprises** : Hevy (récents d'abord), Strong et JEFIT (recherche qui comprend l'anglais et les variantes, filtres muscle et matériel), StrengthLog (fautes tolérées) ; en mieux : silhouette touchable et étiquettes à un tap.
- **Problème rencontré** : en feuille du bas, iOS « accroche » la première liste qui défile (la ligne des pastilles sautait en haut, puis la liste ne s'affichait plus). L'écran s'ouvre donc en fenêtre iOS, comme « Ajouter » de Nutrition.
- **Corrections du catalogue** repérées en relisant la liste : « Air bike » = crunch vélo ; adduction à la poulie → adducteurs ; oiseau à la poulie basse → arrière d'épaule.
- **Tests** :
  - recherche 18/18 (iPhone) et 19/19 (web), mêmes cas ;
  - `testajout.py` 30/30 ;
  - catalogue 30/30, muscu 15/15 (test adapté au catalogue), variantes, refus, charge, historique, disques, repos, saisie : OK ;
  - scénarios 77/78 (échec « Copier hier » déjà connu).
- **Vérifié au simulateur** : écran clair / sombre conforme à la maquette, Poulie (94 exercices), mollet touché → « Mollets », Épaules + Poulie → 5, ajout → nouvelle carte en bas de la séance.
- **Pas vérifié au simulateur** : la saisie au clavier (le simulateur ne prend pas les touches envoyées), couverte par les tests.
- Capture `mobile/shots/17-ajout-exercice.png`.
- **Relecture finale** (relecteur neuf, « oui, avec corrections ») : 7 corrections, chacune testée.
  - Le web garde « Exercice qui n'est pas dans la liste ? Le créer » (replié sous la liste) jusqu'à « Créer + ».
  - Épaule touchée sur la silhouette ≠ nom « Épaules » (groupe entier) : la zone de face s'appelle « Épaules (avant, côtés) ».
  - Matériel de 9 variantes corrigé (poulie à la cheville, élastique, ballon, goblet squat…).
  - Recherche environ 10 fois plus rapide (mots calculés une fois, 1re lettre exacte pour tolérer une faute).
  - « biceps » ne montre plus de leg curl.
  - Une variante supprimée ne revient pas.
  - Ajouter un exercice n'efface plus les kg / reps déjà tapés dans les autres cartes.

## 30/11/2026 — Bloc « Exercices », livraison 1 : catalogue de 768 exercices (branche `sec/mobile`, non publié)
- **Demande de Vuthy**, décidée le 29/11 : le bloc « Exercices » (catalogue, recherche, exercice perso, « Modifier » la séance, question de fin), en 5 livraisons. Questions posées avant de coder.
  - Choix de Vuthy (30/11) : 2-3 consignes en français pour chaque exercice ; vignettes dans l'app et grandes photos gardées une fois vues.
  - Design validé : `docs/superpowers/specs/2026-11-30-bloc-exercices-design.md`.
- **Fait (web + iPhone)** :
  - **768 exercices** de free-exercise-db (domaine public, 876 moins 108 doublons déjà utilisés par nos exercices ou variantes), noms français, muscles reliés aux nôtres (règles d'après le nom anglais + corrections à la main).
  - Générateur `dev/tools/exlib.py` → `dev/src/exlib.js` + `mobile/src/data/exlib.json` (injecté par le pont tant que le web n'est pas publié).
  - **🎬** sur nos exercices et leurs variantes.
  - **Mannequin immobile** (muscles qui clignotent) quand il n'y a pas de vrai mouvement : on ne devine plus un mouvement d'après le muscle.
  - **Vignettes** 192 px dans l'app (873, 4,6 Mo) : visibles sans réseau. Grandes photos gardées une fois vues (iPhone : `expo-image` ; web : service worker, cache `muscu-photos-1`).
  - **Consignes françaises** (livraison 1b) : écrites par 6 sous-agents « muscu », contrôle automatique, relues sur échantillon ; 2 noms corrigés.
- **Tests** :
  - `tools/test_exlib.py` : 10 001 vérifications ;
  - `testcatalogue.py` : 25/25 (clair + sombre) ;
  - iPhone : 31/31 (node), `tsc` et `eslint` OK ;
  - non-régression : historique 27/27, charge 29/29, disques 21/21, repos 17/17, variantes 14/14, refus 15/15, visionneuse 12/12, scénarios 77/78 (échec « Copier hier » déjà connu, aussi sur la base).
- **Vérifié au simulateur** : fiche « Curl barre » (catalogue) en clair et sombre, photos début/fin, consignes, vignette locale sur la carte de séance. Capture `mobile/shots/16-catalogue.png`.
- **Relecture finale** (relecteur neuf, verdict « oui, avec corrections ») : 5 corrections testées.
  - Exercices sans photo sans image cassée.
  - Cache des photos seulement pour les bonnes réponses, en CORS (`testsw.py` 6/6).
  - Étirements et cardio hors volume et récupération.
  - Visionneuse : mouvement inconnu = immobile.
  - Catalogue isolé dans le pont.
- **À savoir** :
  - Les exercices perso déjà créés n'ont plus de mouvement deviné : mannequin immobile jusqu'à « Ressemble à… ».
  - Le web grossit d'environ 0,27 Mo (catalogue + consignes).
  - Sur l'iPhone, pas encore de bouton « Ajouter un exercice » : c'est la livraison 2.
  - Le type de mesure (durée, lesté…) est stocké mais pas encore utilisé (livraison 3).

## 29/11/2026 — Chrono de repos : partout dans l'app, son de fin, notifications, cloche (branche `sec/mobile`, non publié)
- Demande de Vuthy : ne pas perdre le chrono en utilisant l'app, le voir hors de l'onglet Séance, le retrouver app fermée, un son à la fin, pouvoir le couper. **Proposé en maquettes (3 options par point), choisi par Vuthy** : A « même pilule partout » (idée Strong), B « heure de fin + fin », son de l'app + notification, réglage dans la pilule (cloche).
- **Trouvé avant de coder** : le chrono continuait hors de l'onglet Séance mais était invisible, et à la fin rien ne se passait (la vibration venait de la pilule de Séance ; la notification était coupée app ouverte).
- **Fait (app iPhone)** : `rest.ts` = horloge commune à toute l'app (fin → vibration + son, même dans Nutrition / Accueil…) ; pilule posée au-dessus de la barre d'onglets sur tous les onglets (`app/index.tsx`, retirée de l'écran Séance) ; notification « Repos jusqu'à 21:16 · Élévation latérale … · série 3 ensuite » au début (centre de notifications / écran verrouillé, pas de bannière app ouverte), « Repos terminé » + son à la fin si l'app est fermée (même identifiant pour qu'elle prenne la place) ; **son de fin** `assets/sounds/repos-fin.wav` (deux notes douces, créé pour l'app) avec `expo-audio` : passe en mode silencieux, baisse la musique ~1 s ; **cloche** dans la pilule (son + notifications / vibration seulement), gardée sur l'appareil ; repos repris au relancement si iOS ferme l'app ; fin constatée en retard (app fermée) = pas de son en double. Règles testées : `rest-logic.ts` (26/26 tests node avec les autres).
- **Vérifié au simulateur** : pilule dans Séance, Nutrition et Accueil (web) ; notification « Repos jusqu'à 21:46 · Élévation latérale … · série 3 ensuite » dans le centre de notifications ; app en arrière-plan → bannière « Repos terminé » à 21:46, qui a **remplacé** la première (une seule notification) ; retour dans l'app sans son en double ; cloche barrée → aucune notification posée ; fin dans l'app → pilule verte « C'est reparti ! » puis fermée. **Pas vérifiable au simulateur** : le son (pas de haut-parleur testé) et la vibration → à essayer sur l'iPhone. Config : micro retiré (`expo-camera` et `expo-audio` l'ajoutaient sans servir), pas de lecture en arrière-plan. Capture `mobile/shots/15-chrono.png`.
- **Plus tard** : compte à rebours en direct sur l'écran verrouillé (Live Activity) = notre propre app iPhone (pas Expo Go). La « pastille en haut » (Dynamic Island) n'existe que sur iPhone 14 Pro et +, pas sur l'iPhone 11 Pro de Vuthy.

## 29/11/2026 — Charge conseillée : pastille courte « ▲ Objectif 12,5 kg × 6+ » + « ? » (branche `sec/mobile`, non publié)
- Demande de Vuthy (point 5, option B de la maquette du 28/11). App iPhone + web.
- **Inchangé** : le calcul (`suggestion()` de `core.js`, double progression) et le pré-remplissage kg / reps. `suggestion()` renvoie juste en plus `kind` / `top` / `lo` / `hi` pour écrire la pastille ; le pont les recalcule avec les mêmes règles si l'app web en ligne est plus ancienne.
- **Changé (affichage seulement)** : la phrase de 2 lignes dans le cadre rose devient une pastille sur une ligne (Black Cherry, `t.soft` / texte foncé ; web : jetons `--acc2` / `--on-action-soft`, lisible aussi sur la carte foncée) : charge qui monte « ▲ Objectif 12,5 kg × 6+ » ; on garde « Objectif 10 kg × 8 » (+1 rep par série, dit dans la raison) ; en dessous de la fourchette « Objectif 10 kg × 6-8 » ; première fois « Trouve une charge pour 6-8 reps » ; poids du corps « Objectif 12 reps ». Le « ? » (ou la pastille) ouvre la raison en une phrase, fermée par défaut, 2e tap la referme (web : reste ouverte si la page se redessine). Rien de retiré : la raison garde l'info de l'ancienne phrase (RIR 1-2 pour la première fois).
- Tests : `testcharge.py` 18/18 (calcul et pré-remplissage identiques à avant, textes, ouverture / fermeture), `sug.test.ts` (mêmes textes, 22/22 avec les autres), scénarios 78/78, séance (muscu, saisie, variantes, refus, repos, disques, calories, historique) tous OK, contrastes 0 sous le seuil (pastille ajoutée au contrôle). Simulateur iPhone clair et sombre. Capture `mobile/shots/12-charge-conseillee.png`.
- Ajouté pour le dépannage : le pont affiche dans le terminal (mode développement) quand le résumé de la séance ne peut pas être calculé.
- **Précision de Vuthy (même jour) : Reps visées.** La pastille utilise la fourchette de chaque exercice (`repRange`, `program.ranges`), jamais 6-8 en dur : vérifié avec son exemple (8-12, dernière fois 10×12·12·12 → « ▲ Objectif 12,5 kg × 8+ », pré-rempli 12,5 × 8). **Ajouté** : ligne « Reps visées » dans l'onglet Exercice de la fiche iPhone, sous « Repos » (même roue iOS, composant commun `wheel-row.tsx`), pont `exSheet.rr` + `setRange` (copie dans le pont si l'app en ligne est plus ancienne). **Web** : « Repos » et « Reps visées » maintenant aussi dans la fiche ouverte hors séance (Salle 3D) ; `setRange()` dans `core.js`. En changeant la fourchette, le kg / reps pré-rempli suit le nouveau conseil (web : brouillon remis à zéro ; iPhone : la carte se recharge). Tests : `testcharge.py` 29/29, `sug.test.ts` (23/23 avec les autres), scénarios 78/78, séance OK, contrastes 0 sous le seuil ; simulateur iPhone (roue, 8-12 gardé après fermeture / réouverture, remis à 6-8 ensuite). Capture `mobile/shots/13-reps-visees.png`.
- Limite signalée à Vuthy : la fiche native ne s'ouvre que depuis une carte de séance → **réglée le même jour** (entrée ci-dessous).
- **Aperçu de la séance (option A, choix de Vuthy ; B = liste « Mes exercices » écartée).** Conception `docs/superpowers/specs/2026-11-29-apercu-seance-design.md`. Sur « Choisis ta séance », chaque carte garde « Commencer » et gagne « voir les exercices › » (idée Liftin' : détail de la séance avant de commencer) → feuille « Bras · 6 exercices » : vignette, nom, « 6-8 reps · repos 1:45 », « Commencer » en bas. Un tap sur un exercice ouvre sa fiche **hors séance** : onglets Exercice / Historique (toutes les séances passées), Repos et Reps visées réglables (synchronisés) ; **variantes seulement affichées** (choix de Vuthy : « Pour changer de variante, fais-le pendant la séance. ») ; « 🚫 Pas envie » caché (action de séance). Pont : `exAt` (place dans la séance ou identifiant), `preview(nom)` ; route `apercu`. La fiche dit « Cette fiche n'est plus disponible » au lieu de tourner sans fin si l'exercice n'existe plus. Lien : zone de toucher agrandie (le haut du texte ne répondait pas). Vérifié au simulateur, clair et sombre ; « Commencer » de la feuille non touché au simulateur (même action que celui de la carte). Rien changé dans l'app web. Capture `mobile/shots/14-apercu-seance.png`.

## 29/11/2026 — Historique : fiche exercice à 2 onglets, Progrès à 3 onglets avec toutes les séances et le calendrier (branche `sec/mobile`, non publié)
- Demande de Vuthy (point 4, maquette du 28/11 : option B + option 3). Conception `docs/superpowers/specs/2026-11-29-historique-design.md`.
- **Fiche exercice** (iPhone natif + web) : onglets « Exercice » / « Historique » en haut (idée Hevy). Historique = carte Record (meilleure série au 1RM estimé + date), courbe du 1RM estimé sur tout l'historique (temps réel en abscisse), toutes les séances passées de l'exercice avec ▲ ＝ ▼ vs la fois d'avant (verdict de la séance fantôme). Variantes : leur propre historique. La séance en cours n'y est pas (sa carte la montre déjà). iPhone : commande segmentée iOS (`@expo/ui`), l'onglet Exercice reste chargé (le mannequin 3D ne se recharge pas). Calculs `mobile/src/data/history.ts` (tests node 17/17 avec les autres) ; pont : `exHist` (historique brut, déjà dans le moteur en ligne).
- **Progrès** (web, donc dans l'app iPhone après publication — choix de Vuthy « Dans le web ») : 3 onglets « Corps » (bilan, poids, calories, photos) / « Exercices » (progression, volume, records) / « Séances » (nouveau) : toutes les séances par mois, **sans limite**, ligne = nom, date, durée, séries, records battus (1re fois non comptée) ; icône calendrier : jours d'entraînement en couleur (Slate Blue), « N séances · ≈ x par semaine », tap sur un jour = la séance. Rien retiré : volume (kg soulevés) et calories quittent la ligne de liste mais sont ajoutés en haut de la séance ouverte.
- **Retiré (choix A de Vuthy, montré avant sur la planche `mobile/shots/11-seance-historique-choix.png`)** : la liste « Historique » (30 dernières séances) de l'onglet Séance du web. Tout est dans Progrès → Séances. L'écran Séance natif de l'iPhone n'avait pas de liste.
- Tests : `testhistorique.py` 27/27 (dont 51 séances affichées, au-delà de 30), scénarios 78/78 (vérif. Progrès adaptée aux onglets), variantes 14/14, refus 15/15, repos 17/17, disques 21/21, saisie 12/12, muscu 15/15, calories 5/5, contrastes 0 sous le seuil ; simulateur iPhone clair et sombre. Capture `mobile/shots/10-historique.png`.

## 29/11/2026 — Minuteur de repos : durée de base par exercice dans la fiche, ±15 s pour ce repos seulement (branche `sec/mobile`, non publié)
- Demande de Vuthy (point 2, décidé avec lui le 29/11). Pilule de repos **inchangée** (design, position, −15 s / +15 s / fermer, fin en vert).
- **Changé** : −15 s / +15 s ne modifient plus la durée mémorisée de l'exercice (retiré : `act('rest')` dans `rest.ts`, `restSave` dans la pilule web).
- **Durée de base** réglable dans la **fiche exercice** : ligne « Repos 1:45 » ; un tap ouvre une **roue iOS** (`@expo/ui` Picker style roue, 0:30 → 5:00 par 15 s). Web : même choix dans la fiche « ⋯ » (« Repos après chaque série »), sinon le web n'aurait plus aucun moyen de la régler.
- **Durées de départ** (`restDefault`) : gros 2:30, petits 1:45, échauffement 1:00. Liste `COMPOUND` vérifiée : **Fentes ajoutées**. Variantes = classe de leur exercice d'origine, sauf le pull-over (petit). Liste montrée à Vuthy.
- **Fiabilité** : durées de base dans `program.rest` (synchronisé Supabase) au lieu de `localStorage.muscu_rest`. **Reprise douce** (choix de Vuthy : « Nouvelles durées ») : les anciennes valeurs (venues des ±15 s) sont copiées une fois par appareil dans un document synchronisé à part `rest-old-<date>`, sans servir de base ; `muscu_rest` n'est pas effacé. Copie faite **après** `Store.init` (sinon risque d'écraser les données). Supprimée au passage : la ligne qui effaçait `muscu_rest` sur un appareil sans le drapeau `muscu_rest_v2`. Copie du moteur dans le pont pour l'app web en ligne (plus ancienne).
- Tests : `testrepos.py` 17/17 ; simulateur iPhone (roue clair/sombre, valeur enregistrée dans `program.rest`, pilule démarrée à 1:45, +15 s → ce repos seulement). Corrigé en testant : la roue se refermait après chaque choix. Capture `mobile/shots/9-repos.png`.

## 29/11/2026 — Refus d'exercice 🚫 dans l'app iPhone ; règle des séries et « Exercices écartés » (branche `sec/mobile`, non publié)
- Idée de départ de Vuthy (V1.5). Conception `docs/superpowers/specs/2026-11-29-refus-exercice-design.md`.
- **Décidé avec Vuthy** : (1) bouton « 🚫 Pas envie » en bas de la fiche iPhone, qui affiche la liste des remplaçants à la place de la fiche (« ‹ Retour ») ; (2) **même règle que les variantes** pour les séries déjà faites, dans les deux apps (le web les déplaçait vers le nouvel exercice : corrigé) ; (3) « **Exercices écartés** » dans Profil → Séance (web) avec « Remettre ».
- **Ce que ça fait** : jusqu'à 4 exercices de la salle pour les mêmes muscles (`refuseAlts`, même calcul qu'avant), photo, muscle ciblé, « conseillé » sur le premier, « Prendre » ; case « Ne plus jamais me proposer cet exercice » (écarté + remplacé dans les programmes, comme avant) ; « Juste le retirer de la séance ».
- **Changé (mon choix, dit à Vuthy)** : « Juste le retirer » n'efface plus de séries : sans série l'exercice quitte la séance, avec des séries il passe « terminé ». Moteur commun `takeAlt`, `dropEx`, `unbanEx` (`program.js`), copie dans le pont pour l'app web en ligne.
- Tests : `testrefus.py` 15/15 ; simulateur iPhone clair et sombre (liste, confirmation « Ta série de … reste notée », série gardée sur l'ancien exercice). Capture `mobile/shots/8-refus.png`.
- Pas encore dans l'app iPhone : la liste « Exercices écartés » (le Profil iPhone est encore l'écran web, qui l'a).

## 29/11/2026 — Calories de la séance dans l'app iPhone (branche `sec/mobile`, non publié)
- Décidé avec Vuthy : **total seulement** (pas de kcal par série, retiré le 22/11 avec son accord). Conception `docs/superpowers/specs/2026-11-29-calories-seance-design.md`.
- **En haut de la séance** : « 🔥 ≈ 10 kcal par les séries · ≈ 20 avec le repos · calcul › » (modèle Scott 2014 calculé par le moteur, `vm.live.kcal = { net, bmrMin }` ; le chiffre « avec le repos » avance avec le chrono). Toucher → feuille « Comment j'estime les calories » (même texte que le web, `call('energy')`). **Fin de séance** : « Séance enregistrée 💪 · ≈ N kcal » 3,5 s.
- **Corrigé** (web, `energy.js` `enInfo`) : une variante prise dans la fiche reprend le calcul de son exercice d'origine (avant : calcul « petit exercice d'isolation » par défaut). Test `testcalories.py` 5/5.
- Rien de retiré ; les calories ne s'ajoutent toujours pas au budget nutrition.
- Fausse alerte corrigée : une séance Pecs/Dos apparue dans le simulateur faisait croire qu'il était relié au compte de Vuthy ; c'était Vuthy qui essayait l'app dans le simulateur. Vérifié en lisant ses données (sans les modifier) : aucune connexion, rien jamais envoyé, données de test locales seulement. Ensuite vérifiés dans le simulateur (clair et sombre) : feuille « calcul » (taille corrigée en « 176,5 cm ») et message « Séance enregistrée 💪 · ≈ 2 kcal ».

## 29/11/2026 — Calculateur de disques : barre dessinée, barre droite / EZ / Smith (branche `sec/mobile`, non publié)
- Idée de départ de Vuthy (V1.6), refaite dans l'app iPhone et améliorée dans l'app web. Conception `docs/superpowers/specs/2026-11-29-calculateur-disques-design.md`, plan `docs/superpowers/plans/2026-11-29-calculateur-disques.md`.
- **Décidé avec Vuthy** : il utilise la barre droite, l'EZ et la Smith ; **la charge notée compte la barre** (comme StrongLifts, Hevy, Caliber — recherche du 29/11) ; affichage **barre dessinée** (idée Liftin' / StrongLifts) plutôt qu'une ligne de texte.
- **Ce que ça fait** : sous le champ kg, un côté de la barre avec ses disques (hauteur selon le poids) et le calcul écrit à côté (« 25 + 5 + 1,25 · par côté · barre 20 kg »), mis à jour à chaque + / − ou frappe. 27 exercices concernés (avant : 5) grâce à `barOf` (identifiant, nom, photo free-exercise-db), variantes prises dans la fiche comprises.
- **Poids des barres** (`profile.bars`) : barre 20 kg, EZ 10 kg, **Smith sans valeur par défaut** (« Règle le poids de la barre Smith ») ; 0 = juste les disques. iPhone : toucher le dessin ; web : Profil → Séance. Cas limites : « Barre seule », « Moins lourd que la barre (20 kg) », « + 1 kg impossible avec ces disques ».
- **Corrigés au passage** (web) : l'ancien calcul arrondissait au dixième (82,5 kg affichait « +0,1 kg impossible ») ; le « Shrugs » de base (aux haltères) n'a plus de barre de 20 kg (sa variante barre l'a). **Remplacé** : la ligne de texte du web par le dessin (le texte reste à côté).
- Tests : `testdisques.py` 21/21, `plates.test.ts` + `ghost.test.ts` 11/11 ; `testmuscu.py` 15/15, `testsaisie.py` 12/12, `testvariante.py` 14/14, `testscenarios.py` 77/77 ; simulateur iPhone clair/sombre (variante EZ prise dans la fiche, poids de barre changé à 7 kg). Captures `mobile/shots/7-disques.png`, `dev/shots/disques/`.
- Hors champ : disques disponibles réglables, arrondi des charges conseillées aux disques réels.

## 29/11/2026 — Séance fantôme dans l'app iPhone (branche `sec/mobile`, non publié)
- Idée de départ de Vuthy (V1.5, 18/11 ; `.private/projet/mes-idees.md`), déjà dans l'app web (`program.js` `ghostCmp` / `ghostSummary`), refaite dans l'écran Séance natif.
- **Sur chaque série validée** : ▲ (vert, mieux), ＝ (gris, pareil) ou ▼ (rouge, moins bien) par rapport à **la même série la dernière fois** ; la forme de la flèche porte l'info (pas seulement la couleur), et VoiceOver lit « mieux / pareil / moins bien que la dernière fois ».
- **Sous les séries** : « Tu progresses / Stable / Un peu en dessous vs la dernière fois : 2▲ 1＝ 0▼ · volume +5 % » avec une petite icône de tendance.
- **Règle (choix du 29/11, Vuthy : « comme tu veux, on changera plus tard »)** : la même que le web — à poids égal on compare les reps ; si le poids change, force estimée (Epley), ± 1 % = pareil. Ex. : 60 × 8 puis 62,5 × 6 → ▼. Les échauffements et les séries en plus de la dernière fois ne sont pas comparés. Code : `mobile/src/data/ghost.ts` (+ test `ghost.test.ts`, 8/8, `node --test`).
- Inspiration : colonne « Précédent » de Hevy / Strong ; ce qu'on ajoute : on dit si c'est mieux ou moins bien (Hevy ne le dit pas).
- Rien de retiré. Captures `mobile/shots/6-seance-fantome.png` (clair / sombre, simulateur iPhone 17).

## 29/11/2026 — Fiche exercice : vignette, mannequin qui clignote, variantes (branche `sec/mobile`, non publié)
- Décidé avec Vuthy (questions du 28/11, `.private/projet/mes-idees.md` §9) ; design `docs/superpowers/specs/2026-11-28-fiche-exercice-design.md`, plan `docs/superpowers/plans/2026-11-28-fiche-exercice.md`.
- **Carte de séance (iPhone)** : vignette fixe = photo de départ free-exercise-db à gauche du nom (idée Liftin'), silhouette neutre si pas de photo ou hors ligne ; un tap (vignette ou nom) ouvre la **fiche** en feuille du bas (moitié d'écran, s'agrandit en défilant).
- **Fiche** (iPhone et web, même ordre) : 1. **mannequin animé dont les muscles qui travaillent clignotent** (portion précise la plus forte, autres principaux en rouge, secondaires en rouge pâle) — la nouveauté : réunit `anim.js` et `body3d.js` (option `work`) ; 2. « Ciblé · Aussi » ; 3. variantes poids libre / machine / poulie avec la phrase de ce qu'elles changent, « Prendre » sur **toutes** (141, dont 112 créées comme vrais exercices `v_<origine>_<nom>` avec leur propre historique) + case « Garder pour mes prochaines séances » ; 4. « Bien le faire » replié avec les **photos début/fin** (déplacées là, accord de Vuthy), consignes, rôles des muscles.
- **Règles des variantes** (Vuthy) : aucune série → remplace ; séries faites → elles restent sur l'ancien exercice (terminé), la variante s'ajoute dessous, confirmation « Tes N séries de … restent notées. On continue avec … ? » ; nouvelle variante = ses propres charges sinon conseil de départ ; « Garder » ne change que le programme. Inspiré de Lyfta / StrongLifts.
- **Hors ligne** : visionneuse 3D `dev/build.py --viewer` (mêmes fichiers que le web : `scene3d.js`, `body3d.js`, `anim.js`, `viewer.js`) embarquée dans l'app (`mobile/assets/viewer/`, ~5,7 Mo), copiée dans le dossier de l'app au 1er affichage.
- **Retiré / replié** : le choix « Photo / 3D » en haut de la fiche web (le mannequin est toujours affiché, les photos sont dans « Bien le faire ») ; sur l'iPhone, le mannequin ne tourne pas au doigt (un glissement fait défiler la fiche) ; la carte web garde sa miniature corps 3D.
- Corrigés en testant : variante d'un exercice voisin non retrouvée ; une variante sans photo montrait la photo de l'exercice d'origine (autre matériel) → silhouette ; boutons « Prendre » illisibles en sombre ; feuille impossible à faire défiler depuis le mannequin ; singulier « Ta série de … reste notée ».
- Tests : `testvariante.py` 14/14, `testviewer.py` 12/12, `testmuscu.py` 15/15, `testsaisie.py` 12/12, `testscenarios.py` 77/77, contrastes 0 sous le seuil ; simulateur iPhone clair/sombre, vidéo du mannequin. Captures `mobile/shots/5-*.png`.
- Limites : 1er affichage du mannequin ≈ 15 s dans Expo Go (copie du modèle), ensuite ≈ 2 s ; mode avion non testé dans le simulateur (il partage le réseau du Mac).

## 28/11/2026 — Règle « identité de l'app » + liste de ce qui manque dans la Séance iPhone
- Nouvelle règle (CLAUDE.md règle 3, `docs/regles.md` règle n°4) : avant de retirer, cacher, replier ou remplacer une fonction, lire `.private/projet/mes-idees.md` (privé, sur le Mac) et poser des questions à Vuthy, une à la fois ; on décide ensemble. Ajoutée aussi sur `main` (local, non publié) pour que toutes les sessions la voient.
- `docs/ETAT.md` : tableau des 7 fonctions de l'app web absentes de l'écran Séance de l'app iPhone (animation, corps 3D, fiche exercice, séance fantôme, disques, calories par série, refus 🚫) + autres écarts. Rien n'est codé à ce stade : l'animation attend les réponses de Vuthy.

## 28/11/2026 — Saisir une série en un geste (branche `sec/mobile`, non publié)
- Source : analyse concurrentielle du 28/11 (`.private/analyses/concurrents/analyses-2026-11-28/`, point 1, ligne « Saisie rapide d'une série » du comparatif ; fiches Hevy, Strong, Liftin'). Idées reprises : colonne « Précédent » par série (Hevy, Strong, solidité forte), validation en 1 tap (Liftin'), réglage « Précédent = même routine » (aide Hevy). Ce qu'on améliore : la note d'exercice qui revient (manque chez Hevy et Strong) et la correction d'une série par un simple tap.
- **Repère série par série** : au-dessus du bouton Valider, « Série 2 · la dernière fois 80 × 8 » (même série de la séance précédente). Pré-remplissage : la série d'avant de la séance, sinon le conseil de charge, sinon la même série la dernière fois ; plus de 0 kg quand une valeur existe. Après une série sans conseil de charge, l'app iPhone pré-remplit la série suivante avec la même série de la dernière fois.
- **Corriger une série** : tap sur une série validée → elle se surligne (`t.soft`), les champs kg/reps la reprennent, boutons « ✓ Enregistrer » / « Supprimer » (texte rouge + mot) / « Annuler ». L'appui long pour supprimer est **retiré** (pas découvrable). Web : même chose (la croix ✕ sur chaque série est **retirée**).
- **Note d'exercice** : dans « Options » (app iPhone) ou la fiche « ⋯ » (web), champ « Note » ; la dernière note s'affiche sous le nom à la séance suivante (icône + texte discret). Données : champ `note` sur l'exercice de la séance (`w-…`), rien d'autre ne change.
- **Réglage** Profil → Séance : « Dernière fois = n'importe quelle séance (défaut) / même routine » (`profile.lastScope`).
- Fichiers : `dev/src/core.js` (`lastScope`, `routineOf`, `lastNote`, `exerciseHistory`/`suggestion` avec routine), `program.js` (carte web), `actions.js` (`editSet`, `editCancel`, `exNote`, `lastScope`, `drOf`), `ui.js` (réglage), `theme.css` (série en correction) ; `mobile/src/data/bridge.ts` (calcul côté pont, marche même avec l'ancienne app web en ligne ; actions `edit`, `note`), `mobile/src/screens/seance/exercise-card.tsx`. Nouveau test `dev/testsaisie.py` (12/12).
- Corrigé en testant : le clavier cachait la note (défilement automatique ajouté) ; « Enregistrer 10 kg × 8 » passait sur 2 lignes (→ « ✓ Enregistrer »).
- Captures avant/après clair et sombre : `mobile/shots/4-saisie-avant-apres.png`.

## 27/11/2026 — App iPhone : écrans natifs dans l'app + correctif scanner
- Retour de Vuthy : « jamais demandé un écran à part pour Nutrition ». Nutrition et Séance s'affichent maintenant **à la place du contenu**, la barre d'onglets du web restant visible (plus de page séparée ni de « Retour »). Le pont suit l'onglet touché (`useShell`) ; bouton Scanner de la barre aplati dans l'app et branché sur le scanner natif.
- Scanner : la caméra s'affichait mais aucun code n'était lu. Cause probable : l'autofocus d'expo-camera est désactivé par défaut (image floue de près) → `autofocus="on"`, types de codes élargis, journal `[scanner]` pour confirmer sur l'iPhone.

## 27/11/2026 — App iPhone : étape 3, Nutrition native (branche `sec/mobile`)
- Toucher « Nutrition » (barre ou tuile de l'accueil) ouvre l'écran natif : jour (‹ › Aujourd'hui), type de jour, carte Deep Ocean avec anneaux kcal + P/G/L (jamais de rouge), « Mangé » groupé par repas (toucher → quantité / supprimer), bouton « + Ajouter un aliment ».
- Ajout : récents quand le champ est vide (MyFitnessPal / MacroFactor), recherche dans la base, « Chercher sur Open Food Facts », portions toutes prêtes (½ filet, 1 filet…), macros en direct, repas facultatif. Scanner caméra natif (expo-camera) + saisie du code à la main.
- **Replié** dans « Plus » : la version complète (IA « que manger ensuite », micro-nutriments, copier hier, favoris), qui reste dans l'app web.
- Pont : appels avec réponse (`call()`), données rechargées à chaque changement (`useWebVersion`). Corrigé : la fenêtre « Ajouter » doit être déclarée dans `_layout.tsx` (sinon iOS ignore la présentation).
- Testé dans le simulateur (clair, sombre). Non testé : scan réel (pas de caméra dans le simulateur) et Open Food Facts.

## 27/11/2026 — App iPhone : premier essai sur l'iPhone de Vuthy
- L'app s'ouvre sur son iPhone 11 Pro avec Expo Go. Blocage rencontré : Expo exige maintenant un compte Expo connecté dans Expo Go et sur le Mac (`npx expo login --browser`) ; compte créé par Vuthy (Google).

## 27/11/2026 — App iPhone Expo : étape 2, Séance native (branche `sec/mobile`)
- Toucher « Séance » dans l'app ouvre l'écran natif (le pont intercepte le clic). Choix de la séance en grandes cartes Black Cherry (Liftin'), séance en cours : grosses lignes de séries, steppers kg/reps, un bouton « Valider », RIR et échauffement repliés dans « Options » (**replié**), « Fini » replie l'exercice, appui long pour supprimer une série.
- Minuteur de repos natif : ±15 s mémorisés par exercice (comme le web), vibration à la fin, notification si l'iPhone est verrouillé ; écran allumé pendant la séance ; record (1RM estimé) signalé.
- Pont `mobile/src/data/bridge.ts` : l'app web calcule (suggestions, historique, records) et enregistre (même document `w-…`), une seule connexion et une seule synchro.
- Bug trouvé et corrigé : le React Compiler gardait d'anciennes données → abonnement standard `useSyncExternalStore`.
- Testé dans le simulateur iPhone 17 (clair et sombre). Capture : `mobile/shots/2-seance-native.png`.

## 27/11/2026 — App iPhone Expo : étapes 0 et 1 (branche `sec/mobile`)
- Node.js 26 installé dans `~/Applications/node` (sans mot de passe). Projet Expo SDK 58 dans `mobile/` (Expo Router, TypeScript).
- `mobile/src/theme.ts` (mêmes couleurs que le web), `mobile/src/data/store.ts` (même synchro Supabase que le web : toutes les données retrouvées).
- Étape 1 : l'app web complète affichée dans l'app iPhone (vue web), testée dans le simulateur avec Expo Go : onglets, fenêtres et 3D fonctionnent. Limite : il faut internet pour l'ouvrir (le mode hors ligne reviendra avec les écrans natifs).
- Choix technique : la vue web garde sa propre connexion (partager la session ferait révoquer le jeton par Supabase).

## 27/11/2026 — Publication : correctif format téléphone
- En ligne : téléphone simulé correct sur Safari / app Mac, bouton « Format téléphone » en mode grand, mise à jour qui recharge aussi le cadre. Avant publication : `main` = `f0ea217`.

## 27/11/2026 — Correctif format téléphone (branche `sec/design-systeme`)
- Bug signalé par Vuthy : sur le Mac (Safari / app Mac), bande blanche à droite du téléphone, barre d'onglets au milieu. Cause : `zoom` CSS sur le cadre, que WebKit applique une 2ᵉ fois dans l'iframe (prouvé avec une page minimale : contenu à 60 % avec `zoom`, 100 % avec `transform`). Correctif : `transform: scale()`.
- « Ouvrir en grand » : ajout d'un bouton « Format téléphone » pour revenir.
- Mises à jour : l'app dans le cadre recharge aussi le cadre (sinon l'ancien cadre restait jusqu'au redémarrage).
- Nouveau test `dev/testwebkit.swift` (moteur de Safari) : OK en 1280×860, 900×600, 1440×900, 760×1000 ; scénarios 77/77, contrastes 0 sous le seuil.

## 27/11/2026 — Publication : format téléphone
- En ligne : sur grand écran (Mac, ordinateur, iPad), l'app s'affiche dans un iPhone simulé ; « Ouvrir en grand » pour l'écran entier. Avant publication : `main` = `82522d0`.

## 27/11/2026 — Format téléphone (branche `sec/design-systeme`)
- Sur grand écran, l'app s'affiche dans un iPhone simulé (`dev/src/phone.js`, styles en fin de `theme.css`), lien « Ouvrir en grand ». Tests : scénarios 77/77, contrastes 0 sous le seuil, cadre vérifié en 1440×900, 1024×700 et 390×844 (pas de cadre sur téléphone), aucune erreur JS.

## 27/11/2026 — Publication : design system 2
- En ligne : nouveau design par univers (Nutrition Deep Ocean, Cuisine Warm Earth, Musculation Black Cherry, Progression Slate Blue ; écrans communs neutres + accents), couleurs affirmées (style C), mode sombre retravaillé, **Accueil** en 4 tuiles, barre Accueil · Nutrition · Cuisine · [Scanner] · Séance · Progrès (Coach et Profil en haut de l'Accueil).
- Avant publication : `main` était `45069f8`. Branche publiée : `sec/design-systeme` via `integ-2026-11-27`.
- Tests : scénarios 77/77, Cuisine 28/28, Muscu 14/14, Nutrition OK, contrastes 0 sous le seuil ; version compilée vérifiée (onglets, aucune erreur JS).

## 27/11/2026 — Design system 2 intégré (branche `sec/design-systeme`, non publié)
- Nouveau design actif par défaut : Black Cherry, style C, neutre + accents, l'app s'ouvre sur l'Accueil, barre 5 onglets + Scanner (Coach et Profil en haut de l'Accueil). `?ds=0` = ancien design pour comparer.
- Couleurs en dur branchées sur les jetons : graphiques (`dsChartColors`), bandeaux, scanner (Coordination) ; corps 3D, salle 3D, récupération 4 niveaux, décharge (sous-agent Muscu).
- Tests adaptés à l'Accueil (`tab()` de testscenarios, testnut2) : scénarios 77/77, Cuisine 28/28, Muscu 14/14, Nutrition OK, contrastes 2 132 mesures 0 sous le seuil, aucune erreur JS. Les 2 échecs connus de la veille (« Copier hier », volume Quadriceps) passent aujourd'hui : probablement liés à la date, à surveiller.

## 26/11/2026 (soir) — Design system 2 : aperçu par univers (non publié)
- Branche `sec/design-systeme` : `dev/src/theme.css` (jetons primitifs → rôles par univers → sémantiques → modes et intensités → composants), `dev/src/theme.js` (actif seulement avec `?ds=` dans l'adresse), 2 lignes dans `build.py`. Sans `?ds`, l'app est identique (vérifié).
- Page de comparaison `dev/apercu-design.html` (vraie app + données de démo, localhost seulement) : 5 palettes muscu, 3 intensités, clair/sombre, 3 identités communes, accueil proposé, mobile/ordinateur, avant/après.
- Accessibilité : `dev/testdesign2.py`, 2 343 contrastes mesurés, 0 sous le seuil WCAG AA (`docs/rapport-accessibilite-design.md`). Tests de l'app : 74/76 comme avant (2 échecs déjà connus).
- `testscenarios.py` trouve maintenant Chrome sur Mac.
- Docs : `docs/design-system.md` réécrit (audit, jetons, règles, palettes validées / en attente).
- Puis, d'après la maquette de Vuthy : **Black Cherry** choisie, style C renforcé (couleurs affirmées) et accueil en tuiles par univers ; contrastes toujours 0 sous le seuil. Identité commune : neutre + accents par univers. Accueil validé : premier onglet, barre 7 → 5 onglets + Scanner (Coach et Profil en haut de l'accueil). Tests : contrastes 0 sous le seuil, app 74/76 comme avant.

## 26/11/2026 — Migration vers Claude Code
- Organisation : `CLAUDE.md` réécrit ; source de vérité dans `docs/` (ETAT, architecture, règles, design system, décisions, feuille de route, journal, fiches par domaine) ; sous-agents `.claude/agents/` (nutrition, cuisine, muscu, programmes, amis, design, testeur) ; skills `.claude/skills/livrer` et `publier`.
- Anciennes règles des conversations claude.ai déplacées dans `docs/archive/`.
- Contexte privé (profil de Vuthy, cahier des charges complet, analyses des concurrents, historique des conversations) dans `.private/` et `CLAUDE.local.md`, ignorés par git.
- Sauvegarde complète avant migration (bundle de toutes les branches) sur le Mac.
- Branche `sec/design-liftin` (design façon Liftin') créée le 26/11, non publiée.

## 22/11/2026 — Publication lots 1 + 2 (`d7b808a`)
- **Nutrition** : type de jour automatique (muscu / cardio / sport / repos, d'après la séance faite puis prévue) et objectifs selon le jour (±10 % glucides, moyenne hebdo conservée) ; anneaux « restant » sans rouge ; objectif par repas ; portion automatique ; ajout rapide ; poids tendance lissé ; écran Aujourd'hui épuré (29 → 19 contrôles) avec menu « ⋯ » ; bilan de la semaine en 3 lignes.
- **Cuisine** : une seule navigation Frigo · Recettes · Plan · Courses ; « À finir vite » ; recettes « avec ce que j'ai » ; courses avec seulement le manquant, par rayon ; budget ; batch cooking (préparer retire du frigo, « Mangé » au jour affiché) ; « Copier hier » retire du frigo.
- **Muscu** : base `EX_DB` (40 exercices, 133 variantes poids libre / machine / poulie), photos free-exercise-db, fiche exercice allégée, série notée en 1 tap.
- **IA** : suggestions basées sur les objectifs du jour (`tDay`).
- **Tests** : `demo_seed.js` + `testscenarios.py` (76 vérifications), `testnut2.py`, `testcuisine.py`, `testmuscu.py`.
- Docs : `CLAUDE.md` (règles 1 et 2), `docs/` (vision, organisation, consignes, fiches).

## 17-21/11/2026 — V1 à V1.8
Voir `.private/projet/journal-developpement.md` (résumé : PWA hors ligne, synchro Supabase, IA Gemini, salle 3D, corps 3D et mannequin animé, calories par série, séance fantôme, générateur de programme, frigo 3D, plan de repas, recettes chef, bilan hebdo, photos de physique, photos de plats Pollinations, app Mac).
