# Accueil « ★ C revue » et séance ratée — design

_Domaine Accueil, branche `claude/accueil-b08481`. Écrit le 04/12/2026, d'après la maquette validée par Vuthy le 04/12 (planche « ★ C revue · accueil complet », canvas privé sur claude.ai), le message « Accueil » préparé avec le centre de contrôle et ses réponses dans cette conversation. Décision de la Coordination du 04/12 sur le partage entre domaines (§7)._

## 1. Pourquoi
L'Accueil doit dire en un coup d'œil où on en est **cette semaine** (séances faites, ratées, sport), ce qu'il reste à manger, la séance à faire, et ce qui avance (records, poids), sans jamais culpabiliser. Vuthy aime l'accueil de Liftoff et la semaine de Liftosaur (`mes-idees.md`, 04/12) ; il n'aime pas celui de HeavySet. L'app est pour tout le monde : aucune donnée de Vuthy en dur, exemples neutres.

**Inspiration et ce qu'on améliore** :
- semaine en haut : Liftoff, Liftosaur, Alpha (9 applis sur 18 l'ont). En mieux : la couleur dit le **type de jour** (séance, sport) ; un jour raté est gris, jamais rouge ;
- carte de la séance du jour : 11 applis sur 18. En mieux : une séance ratée se rattrape en un geste, sans rien perdre (Alpha, Liftosaur) ;
- résumé de la semaine : Lyfta, Setgraph, Gravl, Hevy. En mieux : le poids moyen de la semaine est relié à la nutrition, sur le même écran que les calories (aucune appli muscu ne le fait) ;
- Communauté : Hevy, Jefit, Liftoff. Privée par défaut, vide tant que les Amis ne sont pas activés.

## 2. Objectifs, non-objectifs, anti-objectifs
**Objectifs** : refaire l'écran « Aujourd'hui » (`homeHTML`, `dev/src/accueil.js`) exactement selon la maquette ; gérer simplement la séance ratée sur la carte de la séance ; même écran dans l'app iPhone (l'Accueil y est encore la page du site).

**Non-objectifs (pas maintenant)** : Accueil natif dans l'app iPhone (étape 4 de la migration, à part) ; mode vacances ou malade ; rappel ou notification ; « raccourcir la séance » ; série de régularité affichée ; 👏 réel (Décision 11, Amis) ; quêtes, rangs, classements (seulement « bientôt »).

**Anti-objectifs (raté même si ça marche)** :
- du rouge, un mot qui gronde (« raté ! », « tu as manqué ») ou une série qui casse ;
- une carte ou une liste vide (un cadre « aucun record ») ; un chiffre vrai à 0 reste permis (« 0 / 3 séances », « 0 battus ») ;
- un jour marqué raté avant même la première séance (nouvel utilisateur, semaine type ou programme qu'on vient de régler) ;
- plus de 2-3 actions visibles dans une carte ;
- la perte d'un accès qui existe aujourd'hui (Coach, Profil, scanner, « + Noter », à finir vite) ;
- un Accueil sans la couleur de ses univers (règle de Vuthy du 04/12, `design-system.md` § 10).

## 3. Contraintes
- Rien de propre à Vuthy dans le code ; aucune clé du Store créée, renommée ou supprimée par l'Accueil (tout est **calculé** à partir des séances, du journal et des pesées).
- Jetons du design system seulement (pas de couleur en dur dans les composants) ; contrastes ≥ 4,5:1 pour le texte, ≥ 3:1 pour les pastilles, en clair et en sombre (`testdesign2.py`).
- Les fichiers des autres domaines ne sont pas touchés par l'Accueil (décision de la Coordination, §7) : l'Accueil appelle leurs fonctions par des accroches protégées par `typeof`.
- La barre d'onglets (`navTabsHTML`) n'est pas modifiée.

## 4. Façons de faire envisagées
| Façon | Ce qu'elle donne | Retenue ? |
|---|---|---|
| **A. Refaire l'Accueil du site** (`accueil.js`), visible aussi dans l'app iPhone | Tout le monde l'a d'un coup (site, Mac, iPhone) ; mêmes tests qu'avant | **Oui** : c'est ce que demande le message (compiler, tester à 390 px, captures) |
| B. Faire directement l'Accueil natif (étape 4) | Plus fluide sur l'iPhone, mais rien sur le site ; double travail tant que le web reste la référence | Non, plus tard : l'étape 4 reprendra ce design |
| C. Les deux en même temps | Livraison deux fois plus grosse, plus de risques | Non |

## 5. L'écran, de haut en bas
Univers : la page reste `commun` ; chaque carte garde son univers (`data-u`) comme aujourd'hui.

### 5.0 En-tête
« Aujourd'hui » à gauche ; la date courte à droite (« ven. 4 déc. », `toLocaleDateString('fr-FR', {weekday:'short', day:'numeric', month:'short'})`) ; **les icônes Coach et Profil restent** à droite de la date (seul accès à ces écrans ; absentes de la maquette : choix à valider, §10). Si la place manque (375 px, grand texte), la date passe sous le titre. Le bandeau d'état (`statusBanner`) reste au-dessus.

### 5.1 Semaine (lundi → dimanche de la semaine en cours)
Une carte blanche, 7 colonnes : la lettre du jour (L M M J V S D), dessous une pastille ronde avec le numéro du jour.

| État du jour | Règle (dans l'ordre) | Dessin |
|---|---|---|
| **Séance faite** | au moins une séance terminée (pas en cours) ce jour-là | pastille pleine rose (maquette `#A0446A`), chiffre blanc |
| **Sport** | sinon, une activité notée ce jour-là (`actType(day(k))` : sport **ou** cardio) | pastille pleine bleu-gris (maquette `#526889`), chiffre blanc |
| **Séance ratée** | sinon, jour **passé** (avant aujourd'hui), **au plus tôt le jour de la première séance terminée** (et, en « jours fixes », pas avant l'activation du programme si sa date est connue), prévu « muscu » : `day(k).dayType === "muscu"` ou, sans type choisi à la main, `plannedType(k) === "muscu"` (un type choisi à la main autre que « muscu » n'est jamais raté) | pastille grise (maquette `#E4E4E8`), chiffre gris foncé **barré** |
| Rien | jours de repos, jours à venir (pas d'état « prévu ») | chiffre seul, sans pastille |

- `plannedType` (Nutrition, enveloppé par `progs.js` pour les jours fixes) : jours d'entraînement du profil (« semaine type »), sinon devinés sur les 4 dernières semaines. Avec la date plancher (première séance terminée), un nouvel utilisateur, ou quelqu'un qui règle sa semaine type un jeudi avant toute séance, n'a **aucun** jour raté ; la ligne « pas faite » (§5.4) suit la même règle.
- **Ajout du 05/12 (choix de Vuthy, après la relecture finale)** : une séance faite n'importe quel jour passé de la semaine rattrape un jour prévu (« mardi au lieu de mercredi » : mercredi n'est pas raté). S'il manque D séances dans la semaine (jours prévus passés − jours passés avec une séance), seuls les D jours prévus vides les plus récents sont gris ; la ligne « pas faite » suit.
- **Aujourd'hui** : toute la colonne sur fond foncé (maquette `#361923`, Black Cherry 900), « AUJ. » à la place de la lettre ; la pastille du jour est blanche à chiffre foncé, ou rose si la séance du jour est faite (sport fait : bleu-gris).
- **Légende** sous la carte, en petit : « ● séance faite · ● sport · ● séance ratée » (toujours les trois).
- **Toucher un jour** (chaque colonne est un vrai bouton, nom lu « jeudi 3 : séance ratée ») :
  - séance(s) faite(s) ce jour-là : une seule → sa fiche (`histSheet`, comme le calendrier de Progrès) ; plusieurs → Progrès › Séances, calendrier ouvert sur ce jour (`S.calDay`) ;
  - sinon → le Journal de Nutrition à ce jour-là (`S.day = k`, onglet `today`), jours à venir compris.

### 5.2 Calories : **inchangée**
La carte foncée actuelle (restant, protéines / glucides / lipides, anneau, scanner, « Prochain repas » + « ＋ Noter ») ne bouge pas. C'est la carte profonde de l'Accueil.

### 5.3 « N aliments à finir vite » : **gardée** (réponse de Vuthy du 04/12 : « Je la garde »)
Même ligne qu'aujourd'hui (couleur Cuisine, « Recettes › »), seulement les jours où il y en a, **juste sous la carte des calories**.

### 5.4 Séance du jour
Carte pastel muscu : petit titre « SÉANCE DU JOUR », le nom en gros, la ligne « 5 exercices · ~50 min », un bouton plein à droite. Les cas d'aujourd'hui restent (`homeSession`) :
| Cas | Titre | Ligne | Bouton |
|---|---|---|---|
| séance en cours | nom | « 2/5 exercices · 32 min » / « en pause » | Reprendre |
| faite aujourd'hui | « Séance faite ✓ · nom » | exercices · durée | — |
| à faire | nom de la prochaine séance | exercices · ~durée | Commencer |
| repos prévu | « Repos » | « prochaine séance demain · nom » | — |
| programme vide | « Séance » | « Ton programme n'a pas encore d'exercice » | Ouvrir |

**Séance ratée (version simple)** — une ligne de plus, en petit, dans cette carte :
- **Quand** : rien de fait aujourd'hui, pas de séance en cours, et un jour **raté** (règle §5.1) dans les **7 derniers jours**, **après la dernière séance terminée** (une séance faite depuis efface la ligne), sans « Passer » fait depuis ce jour-là (`progSkipInfo().at` postérieur au jour raté), programme **dans l'ordre** (pas « jours fixes » : là, la séance dépend du jour de la semaine). Les fonctions de Muscu (§7) doivent exister : sinon la ligne n'apparaît pas.
- **Texte** : « Séance de jeudi pas faite » (jour de la semaine du jour raté le plus récent ; jamais « hier », jamais de reproche).
- **Boutons** (ils remplacent « Commencer », pour rester à 2 actions) : **« La faire maintenant »** (plein, par défaut : démarre la prochaine séance, qui est la séance ratée puisque l'ordre continue) et **« Passer »** (secondaire). Les jours de repos, la carte garde « Repos » et la ligne apparaît quand même dessous (rattraper un jour de repos est permis).
- **Passer** : appelle `progSkipNext()` ; la carte montre aussitôt la séance suivante ; un petit message « Haut du corps passée · **Annuler** » reste **5 secondes** ; « Annuler » appelle `progUnskip()`. Le jour raté reste gris dans la semaine (il n'a pas été fait).
- **Noter après coup** : dans Progrès › Séances (Muscu, §7). Une séance notée à la date d'un jour raté rend ce jour rose tout seul (règle §5.1).

### 5.5 « Ta semaine »
Titre de section, puis 3 cases blanches côte à côte (chacune un bouton) :
| Case | Grand chiffre | Petite ligne | Toucher |
|---|---|---|---|
| Séances | « 2 / 4 » (faites depuis lundi / prévues ; sans prévision : « 2 ») | « cette semaine » | Progrès › Séances |
| Records | nombre de records battus depuis lundi (mêmes lignes que l'écran Records, « Cette semaine ») | « battus » | écran Records |
| Poids moy. | moyenne des pesées de lundi à aujourd'hui, 1 décimale (« 80,2 ») | écart avec la moyenne de la semaine d'avant (« −0,2 kg », « +0,3 kg », « = ») ; sans pesée la semaine d'avant : « kg » | Progrès › Corps |

- Sans pesée cette semaine : grand chiffre « — », ligne « pas de pesée ». Écart toujours en gris neutre (jamais rouge ni vert).
- Les 3 cases sont **toujours là** (structure de la maquette) ; un 0 vrai s'affiche tel quel (« 0 / 3 », « 0 battus ») : c'est un chiffre, pas une case vide.
- Les « Séances 2 / 4 » comptent **par semaine** : c'est la régularité de l'app ; rater un jour ne casse rien (aucune série par jour pour le sport). Les **prévues** = jours du programme actif par semaine (hors « jours fixes ») ; sinon le nombre de jours de la semaine prévus « muscu » comptés avec **`plannedType`** et le type choisi à la main (même règle que §5.1, **pas** `dayTypeInfo`, que Nutrition va changer : un jour raté reste dans le total, « 2 / 4 » colle aux pastilles grises) ; jamais moins que les faites.
- **Remplace** les 3 tuiles actuelles Poids (tendance, « −0,3 kg / 30 j »), Semaine (« 1/3 »), Records (« 6 🏆 ») : la tendance du poids reste dans Progrès › Corps.

### 5.6 « Records de la semaine »
Titre de section + lien « Tout voir › » (écran Records de Progrès). Une carte avec **3 lignes au plus**, les plus récentes d'abord, **une ligne par record** (comme l'écran Records : `recordLog(pgDone()).ev` depuis lundi, ordre `pgEvSort`) :
- 🏆 dans un rond pastel ; le nom de l'exercice ; dessous en petit : le type en clair, le jour et l'ancien meilleur : « charge max · mer. 2 · avant : 105 kg » ;
- à droite, en grand et en rose : la vraie série, comme sur l'écran Records (« 110 kg × 3 », « +25 kg × 6 », « 12 reps », « 1:30 », « 2,5 km ») ;
- « avant » = le meilleur du **même type** avant cette séance (`recordPrior` sur les séances d'avant, calculé dans `accueil.js`) : charge max → « 105 kg » (lesté « +20 kg ») ; reps max → « 10 reps » ; volume max (série) → « 900 kg » ; moins d'aide → « aide 20 kg » ; durée → « 1:15 » ; distance → « 2 km ».
- Toucher une ligne → la fiche de l'exercice sur Historique (comme l'écran Records).
- **Aucun record cette semaine** : une seule ligne, sans carte vide : « Pas encore de record cette semaine : ta prochaine séance peut en apporter un. » (« Tout voir › » reste s'il y a des records plus anciens).

### 5.7 « Communauté »
- Amis **pas activés** (`amisOn()` faux : c'est le cas aujourd'hui) ou aucun ami : **une seule ligne** « Ajoute des amis pour voir leurs séances » + un bouton « Ajouter » → la page Amis existante (`viewAmis`). Pas de lien « Amis » en titre dans ce cas.
- Amis activés avec de l'activité (plus tard, `amisFeed()`) : 3 lignes au plus (« **Prénom** a battu son record au squat : **150 kg** », « a fini Jambes · 55 min ») avec le moment ; le bouton 👏 n'apparaît que si la fonction d'encouragement existe (`typeof frCheer === "function"`, Décision 11) ; titre avec le lien « Amis › ». Remplace la rangée « Tes amis » (cachée aujourd'hui).

### 5.8 « Explorer l'app », tout en bas
Une carte, 4 lignes **non cliquables**, chacune avec une icône, un nom, une phrase courte et une étiquette grise « bientôt » : Classements (« entre amis, par exercice »), Quêtes (« petits défis de la semaine »), Rangs (« ton niveau qui monte »), Nouveaux programmes (« calisthénie, cardio, maison… »). Rien d'autre (l'onglet Explorer de la barre ne change pas).

## 6. Couleurs (règle de Vuthy : les couleurs du thème ne disparaissent jamais)
- Cartes profondes de l'Accueil : la carte des calories (Deep Ocean, inchangée) et la colonne « aujourd'hui » (Black Cherry 900). Carte de la séance en pastel muscu, comme la maquette.
- Nouveaux jetons, déclarés dans la section Accueil de `theme.css` (là où vit déjà le CSS de l'Accueil) et ajoutés au tableau de `design-system.md` : `--home-done` (rose de la maquette), `--home-sport` (= bleu ardoise de Progrès), `--home-miss` / `--home-miss-txt` (gris + chiffre), `--home-today` (= Black Cherry 900), avec leurs versions sombres. Les teintes de la maquette sont le point de départ ; on les fonce ou éclaircit juste assez pour passer les seuils (le gris `#8A8A92` de la maquette sur `#E4E4E8` est trop pâle pour du texte : il faut un gris plus foncé).
- Comparer avec la version d'avant en clair et en sombre avant de livrer.

## 7. Partage avec les autres domaines (décision de la Coordination du 04/12) — contrat
L'Accueil n'écrit dans aucun de ces fichiers. Ces fonctions sont fournies par leurs domaines ; l'Accueil les appelle seulement si elles existent.

**Muscu (`progs.js`) — « Passer »** :
- `progSkipNext()` → passe la prochaine séance du programme actif (mode « dans l'ordre ») : `progNext()` renvoie ensuite la séance d'après, tant qu'aucune séance de ce programme n'est faite après le « passer ». Renvoie `{ name, next }` (nom passé, nouvelle prochaine) ou `null` si rien à passer. Donnée gardée dans le document `program` (format au choix de Muscu ; les anciennes données restent lisibles, rien n'est écrit pendant une séance).
- `progUnskip()` → annule le dernier « Passer » encore en vigueur ; renvoie `true` / `false`.
- `progSkipInfo()` → `{ name, at }` (dernier « Passer » encore en vigueur, `at` en millisecondes) ou `null`.
- Une séance faite après un « Passer » reprend l'ordre normal (après la dernière faite).

**Muscu (`ui.js`, Progrès › Séances) — noter après coup** : un bouton « ＋ Noter une séance passée » : choisir le jour (aujourd'hui ou avant) et la séance → la séance s'ouvre à cette date (même mécanisme que le champ `wDate`). L'Accueil n'en dépend pas.

**Nutrition (`nutri2.js` `dayTypeInfo`) — jour raté = repos** : pour un jour **passé** sans type choisi à la main, sans séance et sans activité, prévu « muscu » (`plannedType(k) === "muscu"`) → type `repos` (source `"raté"`). Aujourd'hui et les jours à venir ne changent pas. Même règle que la pastille grise de l'Accueil (§5.1), sans la date plancher (avant la première séance, « repos » est de toute façon juste pour la nutrition). Conséquence (à expliquer par Nutrition) : la moyenne de la semaine change, donc l'objectif des jours restants. L'Accueil lit `plannedType` directement et ne dépend pas de ce changement.

Ordre de fusion (Coordination) : Muscu, Nutrition, puis Accueil.

## 8. Ce qui est retiré, remplacé ou replié
- **Remplacé** : les 3 tuiles Poids / Semaine / Records → « Ta semaine » (la tendance du poids sur 30 jours n'est plus sur l'Accueil : elle reste dans Progrès › Corps) ; la rangée « Tes amis » (jamais visible) → « Communauté ».
- **Déplacé** : « à finir vite » passe juste sous la carte des calories (avant : sous la séance).
- **Rien d'autre n'est retiré** : calories, scanner, « + Noter », Coach, Profil, carte de la séance et ses cas restent.

## 9. Tests et livraison
- `dev/testaccueil.py` mis à jour (les tuiles changent) + nouveaux cas : états des 7 jours (fait, sport, cardio, raté, choix manuel « repos », nouvel utilisateur sans raté, jour à venir), aujourd'hui fait / pas fait, toucher un jour (fiche, calendrier, journal), ligne de séance ratée (avec et sans les fonctions de Muscu, simulées dans le test ; disparaît après une séance ou un « Passer » ; « Annuler »), jours fixes sans ligne, « Ta semaine » (moyenne, écart, sans pesée), records (3 au plus, « avant » par type, ligne vide), Communauté sans amis, Explorer l'app.
- Captures 390 × 844, clair et sombre : semaine normale, avec un jour raté, sans amis, sans record ; plus 375 px et grand texte.
- `testdesign2.py` (contrastes), `testcouleurs.py`, `testscenarios.py` ; dans l'app iPhone (simulateur, données de test, jamais le compte de Vuthy) : l'Accueil s'affiche, toucher un jour passé ouvre le bon jour dans le Journal natif (sinon, noter la limite pour Nutrition).
- Livraison avec la skill `livrer` ; fiche `docs/domaines/accueil.md` et ligne « Accueil » dans le tableau de `docs/ETAT.md` ; pas de publication sans « publie ».

## 10. Choix faits par l'Accueil, à valider par Vuthy
1. Coach et Profil gardés en icônes à côté de la date.
2. Cardio fait = pastille bleu-gris, comme le sport.
3. Jour « prévu » = semaine type du profil, sinon devinée sur 4 semaines (comme la nutrition).
4. Ligne « pas faite » : seulement le jour raté le plus récent, dans les 7 derniers jours, pas en « jours fixes » ; elle remplace « Commencer ».
5. « Passer » : message « Annuler » pendant 5 secondes.
6. Records de la semaine : une ligne par record (comme l'écran Records), la vraie série en grand.
7. Poids moyen : écart avec la moyenne de la semaine d'avant, en gris.
8. Pas de série de régularité affichée (la case « Séances » compte par semaine).
9. Aucun jour raté avant la première séance terminée (ni avant l'activation d'un programme à jours fixes).
10. « Ta semaine » toujours affichée avec ses 3 cases, même à 0 ; les séances prévues gardent les jours ratés dans le total.

## 11. Laissé au constructeur
Noms internes des fonctions et des classes de `accueil.js`, tailles exactes, texte lu par VoiceOver, découpage en livraisons, forme exacte du petit message « Annuler ».
