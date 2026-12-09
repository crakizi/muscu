# Séance, écran verrouillé, île dynamique, notifications et sons — cahier des charges (10/12/2026)

Décisions prises avec Vuthy du 06/12 au 10/12, sur maquettes, après avoir regardé les autres applis et les avis. Ce document dit **quoi** faire ; le **comment** (code, découpage) revient à la session qui code.

Maquettes (sur le Mac de Vuthy, privées) : `.private/propositions/`
- `2026-12-10-seance-fin-carte-superset.jpg` : lot 1 (fin de séance option 2, carte épurée + note épinglée, superset relié)
- `2026-12-09-sons-autres-et-notifications-corrigees.jpg` : lots 2 et 3 (Sons et vibrations, Notifications : profils, longue liste, rappel de séance) + le son chez les autres
- `2026-12-09-notifications-ecrans-des-autres.jpg` : l'écran « À quoi servent les notifications ? » + les écrans de notifications des autres
- `2026-12-10-ecran-verrouille-final.jpg` : lot 4 (les 3 cartes de l'écran verrouillé, île fermée, île ouverte)
- `2026-12-09-ecran-verrouille-kilos.jpg`, `2026-12-09-ile-dynamique-autres-et-3e-tour.jpg` : les autres applis, la règle d'Apple, les avis

Les choix et les mots exacts de Vuthy : `.private/projet/mes-idees.md` (entrées du 06/12, du 09/12 à partir de 21 h 50, et du 10/12).

## 1. Ce que Vuthy a décidé

| Sujet | Choix | Écarté |
|---|---|---|
| Fin de séance | **Option 2** : une case par changement, **toutes cochées au départ**, un seul bouton « Terminer » | option 1 (deux boutons « garder » / « juste aujourd'hui ») |
| Carte d'exercice | **Épurée** : reps visées et repos sur une ligne grise sous le nom ; **note épinglée** 📌 | les pastilles séparées |
| Superset | **Relié par un trait** de couleur, « ⛓ SUPERSET · repos après les deux » | l'étiquette seule sur chaque carte |
| Son | **Hors des Notifications**, dans Profil › Réglages muscu › **« Sons et vibrations »**, avec 5 ajouts | une ligne « son » dans Notifications |
| Notifications | **N3** : 3 profils (Discret, Normal, Coach) + « Personnaliser » en groupes, **longue liste** | N1 seule, N2 |
| Profils | **Normal** = fin du repos, écran verrouillé, **relance après 1 semaine**, amis ; **Coach** = en plus **records, bilans**, rappels de séance, pesée, repas oublié | relance à 2 semaines ; records et bilans dans Normal |
| Rappel de séance | **Personnalisable** : jours et heure au choix, jour par jour | « lun · mer · ven à 18 h » fixe |
| Écran verrouillé, pendant la série | **K2** : −1 / +1 **rep** par défaut ; toucher les kilos → −2,5 / +2,5 **kg** ; ✓ Série faite | −2,5 / +2,5 seuls ; reps + kilos en 5 boutons |
| Après ✓ | **Retour aux reps** à chaque nouvelle série | garder les kilos sélectionnés |
| Écran verrouillé, repos | **V2** : chrono + **barre verte qui se vide** + « ensuite » + −15 s / Passer / +15 s | V3 (grand anneau) |
| Île fermée | **A** : anneau qui se vide + chrono | avec « 3/4 » au milieu |
| Île ouverte | la même carte que l'écran verrouillé, avec la barre | — |
| Nutrition et Amis | leurs notifications seront **ajoutées quand on fera ces parties** | — |

## 2. Lot 1 — La séance (app iPhone ; la fin de séance aussi sur le web)

### 2.1 Fin de séance : une case par changement
Aujourd'hui : « Terminer la séance ? » liste « Changé aujourd'hui », puis deux boutons « Terminer et garder » / « Terminer, juste aujourd'hui ».

À faire :
- Le bloc s'appelle **« À GARDER POUR LES PROCHAINES FOIS ? »**. Une ligne par changement, avec une **case cochée au départ**.
- Changements listés : exercice ajouté, retiré, remplacé, ordre changé (comme aujourd'hui) **et, nouveau, les séries ajoutées ou retirées** (« Développé couché : 4 séries au lieu de 3 »).
- Un seul bouton **« Terminer »** : les lignes cochées vont dans les prochaines séances du programme, les lignes décochées ne valent que pour aujourd'hui. Dessous : « Continuer la séance ».
- Sans changement, ou en séance libre : « Terminer » finit tout de suite, comme aujourd'hui.
- **Retiré** : les deux boutons « Terminer et garder » et « Terminer, juste aujourd'hui ».
- Inchangé : le bloc des séries pas faites (« Les marquer faites » / « Les retirer » / « Les garder pour la prochaine fois »), les règles de `liveChanges` / `finishLive`, « Remplacer » qui passe par cette fenêtre.
- Pas dans ce lot : le bonus « 3 fois de suite » (montré le 06/12, pas décidé).

### 2.2 Carte d'exercice épurée + note épinglée
- Sous le nom de l'exercice, **une seule ligne grise** : « 6 – 8 reps · ⏱ 2:30 ». Toucher ⏱ règle le repos de cet exercice. Elle remplace la pastille ⏱ et le texte « reps visées » séparés.
- L'étiquette des muscles (« Pecs · Triceps ») dans le bandeau Durée · Volume · Séries disparaît, si elle existe encore.
- **Note épinglée** : la note de l'exercice (celle du ⋯ « Note », qui revient déjà à chaque séance) s'affiche sous le nom, sur une ligne à part avec 📌 (« 📌 Banc n°2, prise un doigt plus large »). Toucher la ligne = la modifier. Pas de note = pas de ligne. Idée de Hevy et Strong (notes épinglées).
- Rien d'autre ne bouge dans la carte (tableau SÉRIE | PRÉCÉDENT | KG | RÉPS | ✓, « + Ajouter une série », menu ⋯).

### 2.3 Superset relié par un trait
- Les cartes d'un même superset sont **reliées par un trait vertical de couleur** à gauche, avec au-dessus « ⛓ SUPERSET · repos 2:00 après les deux » (la durée est celle du repos du groupe).
- Remplace l'étiquette « ⛓ Superset A · puis … » écrite sur chaque carte.
- Le fonctionnement ne change pas : on enchaîne, le repos part après le dernier exercice du groupe. Idée de Hevy, Strong et Lyfta (barre de couleur).

## 3. Lot 2 — Sons et vibrations

Pourquoi : aucune des applis regardées ne met le son dans les notifications (Hevy : Réglages d'entraînement › Sons ; Lyfta : Paramètres d'entraînement ; Strong : Minuteur de repos). Avis : son trop doux qu'on veut changer, bips avant la fin, son qu'on n'entend pas par-dessus la musique, son qui dérègle le volume de Spotify.

Aujourd'hui, dans Profil › Réglages muscu : « Fin du repos » (Son + vibr. / Vibr. seule, = la cloche de la pilule), « Son du record », « Vibration » du record.

À faire : dans Réglages muscu, une ligne **« Sons et vibrations › »** ouvre une page qui reprend ces 3 réglages et en ajoute 5.

| Groupe | Réglage | Départ | |
|---|---|---|---|
| Fin du repos | Son + vibration / Vibration seule | Son + vibration | existant (= la cloche) |
| | **Son** : 5 sons au choix, avec écoute | le son actuel | nouveau |
| | **Volume** : faible / moyen / fort | moyen | nouveau |
| | **Bips avant la fin** : petit bip à 10 s et à 5 s, puis le son de fin | éteint | nouveau |
| Quand je coche une série | **Son** | éteint | nouveau |
| | **Vibration** | allumée | nouveau |
| Record battu | Son | allumé | existant |
| | Vibration | allumée | existant |

- Les sons sont **créés pour l'app ou libres de droits** : ne pas reprendre les sons d'une autre appli.
- Le son passe **par-dessus la musique sans la couper** et rend le volume comme il était (c'est déjà le comportement du son de fin : à garder et à vérifier avec Spotify et Apple Music).
- La cloche de la pilule du repos reste le raccourci du 1er réglage.
- Bas de page : « Le son passe par-dessus ta musique, sans la couper. La cloche sur la pilule du repos coupe ou remet le son d'un toucher (même réglage). »
- Données : nouveaux champs du profil, rien de renommé ni supprimé.
- Plus tard (pas dans ce lot) : une voix qui annonce la série suivante (Jefit).

## 4. Lot 3 — Notifications

Pourquoi (avis) : ce qui énerve, ce sont les séries de jours qu'on ne peut pas couper, les notifications pour vendre, l'autorisation forcée (Liftoff) et « tu t'entraînes encore ? » au bout de 30 min (Hevy). Certains aiment les rappels, d'autres non : ils sont au choix. Aucune appli regardée n'offre un choix simple en un geste.

### 4.1 L'écran « Notifications » (Profil › Réglages)
- **3 profils**, un seul choisi : 🤫 Discret, 💪 Normal (choisi au départ), 📣 Coach.
- **« Personnaliser chaque notification »**, replié : la liste par groupes (§ 4.2).
- Un lien « Sons et vibrations : dans Réglages muscu › ».
- « 🔒 Jamais de pub ni de promo par notification. »
- Si les notifications sont coupées dans les réglages de l'iPhone : un bandeau le dit, avec « Ouvrir les réglages ».

### 4.2 Les profils et la liste

| Groupe | Notification | Discret | Normal | Coach | Détail (›) |
|---|---|---|---|---|---|
| Pendant la séance | Fin du repos (« Repos fini · à suivre : série 3 · 87,5 kg × 8 ») | ✓ | ✓ | ✓ | |
| | Écran verrouillé et île dynamique (lot 4) | — | ✓ | ✓ | |
| | Fin d'un exercice chronométré (gainage, cardio) | — | ✓ | ✓ | |
| | Record battu | — | — | ✓ | lesquels : charge, reps, volume |
| | Séance oubliée (une séance tourne sans série) | — | ✓ | ✓ | délai : 1 h, 2 h, 3 h (départ) |
| Rappels | Rappel de séance | — | — | ✓ | jours et heures (§ 4.3) |
| | Relance après 1 semaine sans séance | — | ✓ | ✓ | |
| | Pesée du matin | — | — | ✓ | heure (départ 8 h) |
| | Repas pas noté | — | — | ✓ | heure (départ 21 h) |
| Bilans | Bilan de la semaine (dimanche soir) | — | — | ✓ | |
| | Bilan du mois (le 1er) | — | — | ✓ | |
| Amis | Demandes d'amis ; J'aime et réactions ; Commentaires ; Un ami te relance (« Flemme ? ») ; Un ami t'a partagé une séance ou une recette | — | ✓ | ✓ | |
| | Un ami a fini sa séance | — | — | — | |

- **Aucun interrupteur qui ne fait rien** : une ligne ne s'affiche que si sa notification marche vraiment. Pesée, repas pas noté et le groupe Amis arriveront avec les parties Nutrition et Amis (Vuthy : « il faudra ajouter toutes les notifications quand on fera toute la partie nutrition et amis »). Les textes des profils ne citent que ce qui existe.
- Les bilans : seulement si l'écran de bilan existe ; la notification l'ouvre.
- La **relance** : un seul message, bienveillant, moins de 10 mots, jamais culpabilisant (avis Liftoff : « slacking off » énerve). Exemple : « Ça fait une semaine. On reprend en douceur ? ».
- **Record battu** éteint : pas de bandeau, pas de son, pas de vibration ; le 🏆 reste dans la ligne de la série. Allumé : comme aujourd'hui, avec les réglages de « Sons et vibrations ».
- Jamais de notification de série de jours, de badge, de promo.

### 4.3 Rappel de séance, personnalisable
Idée de Lyfta et Jefit (une heure par jour de la semaine). Ce qu'on améliore : les jours du programme se remplissent seuls, le message dit quelle séance, pas de rappel si elle est déjà faite.
- En haut, l'aperçu du message : « Pecs / Dos aujourd'hui ? » / « Ta séance t'attend. » (le nom de la séance prévue ce jour-là).
- Deux façons : **« Les jours de mon programme »** (les jours se cochent seuls et suivent le programme) ou **« Je choisis »**.
- 7 lignes, lundi → dimanche : un interrupteur et une heure chacune (ex. lundi 18:00, mercredi 12:30, samedi 10:00).
- « Pas de rappel si tu as déjà fait ta séance ce jour-là. »
- Toucher la notification ouvre l'app sur la séance du jour (comme Jefit).

### 4.4 Avant de demander l'autorisation
Idée de HeavySet. Un écran, la première fois que l'app a besoin des notifications, **avant** la question de l'iPhone :
- « À quoi servent les notifications ? » : ⏱ la fin du repos (téléphone verrouillé ou autre appli) ; 🏆 tes records et tes bilans ; 🔔 des rappels, seulement si tu les allumes. « 🔒 Jamais de pub ni de promo. »
- Boutons : « Activer les notifications » et **« Continuer sans »** (on n'est jamais forcé ; on peut les activer plus tard depuis l'écran Notifications).

## 5. Lot 4 — Écran verrouillé et île dynamique (activité en direct)

Pourquoi : c'est le premier manque d'après les avis (Strong : une dizaine d'avis le réclament, un utilisateur parti chez Hevy pour ça). Reproches faits à Hevy, qu'on corrige : on ne peut rien changer sans ouvrir l'appli ; le poids est arrondi ; ça ne marche pas avec les supersets.

Règle d'Apple à respecter : la carte de l'écran verrouillé fait **84 à 160 points de haut** ; boutons simples, peu nombreux. Les 3 cartes de `2026-12-10-ecran-verrouille-final.jpg` tiennent dans cette limite (le pointillé jaune).

### 5.1 Carte 1 — Pendant la série (K2)
- Ligne du haut : photo, nom de l'exercice, « série 3 / 4 · la dernière fois 85 × 7 », durée de la séance.
- En grand : **« 87,5 kg × 8 »**, charge **exacte** (avec la virgule). Le chiffre que les boutons changent est entouré en vert : **les reps au départ**.
- Boutons : « − 1 rep » · **« ✓ Série faite »** (gros) · « + 1 rep ».
- Toucher « 87,5 kg » : c'est lui qui s'entoure ; les boutons deviennent « − 2,5 kg » / « + 2,5 kg » (le pas de la charge de cet exercice, comme dans l'app). Toucher « 8 » revient aux reps.
- « ✓ Série faite » valide **les chiffres affichés** (comme la coche dans l'app), lance le repos et passe à la carte 2. **À la série suivante, les boutons reviennent toujours aux reps.**
- Superset : après ✓, la carte montre tout de suite l'exercice suivant du groupe ; le repos part après le dernier.
- Tout se fait **sans déverrouiller**.

### 5.2 Carte 2 — Pendant le repos (V2)
- Photo, nom de l'exercice, « série 2 faite ✓ · séance 24:12 » ; à droite « REPOS » et le **chrono** en grand.
- La **barre verte qui se vide** jusqu'à la fin du repos.
- « ENSUITE · Série 3 · 87,5 kg × 8 » sur une ligne.
- Boutons : « −15 s » · « Passer » · « +15 s ».

### 5.3 Carte 3 — Exercice fini, pendant le repos
- La carte montre l'**exercice suivant** : sa photo, « EXERCICE SUIVANT », son nom, « Série 1 · +20 kg × 8 », et rappelle « Développé couché fini ✓ » (🏆 s'il y a eu un record).
- Chrono, barre et boutons comme la carte 2.

### 5.4 Fin du repos
- Vibration et son selon les réglages ; la carte repasse à la carte 1 pour la série suivante.
- Si la carte ne peut pas se mettre à jour toute seule quand l'app est en arrière-plan : garder « 0:00 » et envoyer la notification « Repos fini » (c'est ce que fait Hevy), puis repasser à la carte 1 dès que possible. Le dire à Vuthy.

### 5.5 Île dynamique
- **Fermée, pendant le repos (A)** : à gauche un **anneau qui se vide**, à droite le **chrono**. Rien d'autre.
- Fermée, pendant la série : « 🏋 série 3/4 » et la durée de la séance.
- Quand une autre appli utilise aussi l'île (forme minimale) : l'anneau seul.
- **Ouverte** (appui long) : la même carte que l'écran verrouillé (cartes 1, 2 ou 3), avec la barre.
- Un toucher ouvre l'app sur la séance.

### 5.6 Début, fin, réglage
- L'activité démarre avec la séance et s'arrête **tout de suite** quand la séance est terminée, abandonnée ou fermée automatiquement.
- Elle suit l'interrupteur « Écran verrouillé et île dynamique » (§ 4.2).
- Clair et sombre ; lisible sur un écran toujours allumé.

## 6. À ne pas faire, à ne pas casser
- Pas de push sur `main` sans le « publie » de Vuthy ; ne rien supprimer ni remplacer d'autre sans lui demander.
- Ne rien payer, ne créer aucun compte, ne taper aucun mot de passe (compte développeur Apple compris) : si une étape le demande, s'arrêter et le dire.
- Données : champs ajoutés seulement ; les anciennes séances se lisent pareil ; hors ligne préservé.
- Le web garde sa séance actuelle ; il doit lire sans erreur ce que l'iPhone enregistre.
- Aucune clé ni donnée personnelle dans le dépôt public.

## 7. À vérifier avant de coder le lot 4, et à dire à Vuthy
1. L'activité en direct ne marche pas dans Expo Go : il faut notre propre app installée. Dire à Vuthy, en mots simples, ce qu'il faut pour l'avoir sur **son** iPhone, sans rien payer.
2. Expo SDK 58 a `expo-widgets` (widgets et activités en direct en composants React) : https://docs.expo.dev/versions/v58.0.0/sdk/widgets/ — vérifier dans la doc que les boutons, le chrono qui défile seul et la barre de progression sont possibles ; sinon proposer une autre voie.
3. Les boutons sur l'écran verrouillé demandent iOS 17 ou plus. Avant : la carte sans boutons (un toucher ouvre l'app).
4. L'île dynamique n'existe que sur iPhone 14 Pro et plus récents. **L'iPhone de Vuthy (11 Pro) n'a pas d'île** : il verra la carte de l'écran verrouillé, pas l'île. L'île se vérifie au simulateur.
5. Si un bouton (−1 / +1, kilos) ne peut pas être fiable, le dire **avant** de coder, avec ce qui est proposé à la place.
6. Notification de fin de repos « urgente » : si elle demande une autorisation spéciale ou un compte payant, le dire.

## 8. Ordre, tests, livraison
Ordre : **lot 1** (séance) → **lot 2** (sons) → **lot 3** (notifications) → **lot 4** (écran verrouillé et île). Un rapport à la fin de chaque lot.

Tests à ajouter, entre autres :
- fin de séance : tout coché → le programme reçoit tous les changements ; une ligne décochée → pas celle-là ; série ajoutée / retirée listée ;
- profils : Discret, Normal, Coach donnent exactement le tableau du § 4.2 ; un interrupteur changé à la main → « Personnalisé » ;
- rappel de séance : pas de rappel un jour où la séance est déjà faite ; les jours suivent le programme ;
- relance : un seul message après 7 jours sans séance, puis plus rien ;
- écran verrouillé : ✓ valide les chiffres affichés ; après ✓, retour aux reps ; charge affichée exacte ; superset enchaîné ; l'activité s'arrête à la fin de la séance.

Pour chaque lot : captures 390 × 844 avant / après (clair et sombre), `testscenarios.py`, docs à jour (`docs/ETAT.md`, `docs/journal.md`, `docs/domaines/muscu.md`), skill `livrer`.

## 9. Choix faits par la Coordination, à confirmer par Vuthy
Vuthy ne les a pas décidés un par un ; ils sont proposés pour ne pas bloquer.
1. **Discret** = la fin du repos seulement : la carte de l'écran verrouillé est éteinte dans ce profil.
2. À l'arrivée de la mise à jour, tout le monde est en **Normal** : le bandeau « record battu » s'éteint tant qu'on ne choisit pas Coach (ou qu'on ne l'allume pas à la main).
3. Après la relance d'1 semaine, **plus aucun rappel de séance** tant qu'on n'a pas refait une séance (étude de marché : arrêter les rappels après 7 jours d'inactivité).
4. Un interrupteur changé à la main → le profil affiche **« Personnalisé »**.
5. Séance oubliée : délai au choix 1 h / 2 h / 3 h, 3 h au départ (Hevy demande au bout de 30 min, les avis s'en plaignent).
6. Exercices à durée sur l'écran verrouillé : la durée visée et ✓, sans − / +.
7. Bips avant la fin : seulement quand l'app est ouverte, si c'est impossible en arrière-plan.
8. « Un ami a fini sa séance » : éteint dans les 3 profils (à revoir avec la partie Amis).
