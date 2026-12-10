# Conseil de charge : règles, réglages et lignes dans la séance — cahier des charges (10/12/2026)

> À lire par toute session qui touche à la charge proposée dans la séance (domaine Muscu). Branche de ce document : `claude/conseil-de-charge` (documents seulement, aucun code).
> Maquettes : sur le Mac de Vuthy, dans `.private/propositions/` (liste au § 12).

## 1. Ce que veut Vuthy (10/12, ses mots)
- « je veux que ça soit un bon conseil personnalisé », « la meilleure personnalisation possible », et que l'app ne « conseille pas des poids n'importe comment ».
- « je veux que le RIR ça soit caché de base donc dans le clavier aussi ».
- « on trouve quelque chose de général et après pour certains programmes c'est personnalisé ».
- Pour l'instant tout est gratuit. Le découpage gratuit / payant se décidera à la toute fin, avant le store.

Conséquence : le conseil de charge doit marcher **sans le RIR**, avec les kilos et les reps seulement, et toujours à partir des **séries validées** de la personne.

## 2. Les décisions (toutes validées par Vuthy le 10/12/2026)

| # | Sujet | Décision |
|---|---|---|
| 1 | RIR | Caché de base, clavier compris. Se rallume dans les réglages experts du programme. |
| 2 | Page de réglages | Profil › Réglages muscu › « Conseil de charge », maquette **M2** : 2 interrupteurs visibles + « Avancé » replié. |
| 3 | Pendant la séance | Les séries suivantes **suivent la série du jour** (allumé de base, on peut le couper). |
| 4 | Organisation | Une **règle générale** pour tout le monde ; plus tard une **règle propre à certains programmes**. |
| 5 | Monter quand c'est trop léger | Paliers selon les reps de trop, plafond + 10 %. |
| 6 | Baisser | Tout de suite quand aucune série n'atteint le bas de la fourchette. |
| 7 | Reprise après une pause | 4 paliers selon la durée de la pause. |
| 8 | Stagnation | Maquette **S2** : l'app **propose**, la personne décide. |
| 9 | Progresser par les reps | « D'abord les reps, puis la charge » devient un choix à 2 niveaux : « Gros paliers seulement » (par défaut) ou « Toujours ». |

## 3. Mots utilisés dans ce document
- **Fourchette** : les reps visées de l'exercice (exemple 6-8). **Bas** = 6, **haut** = 8.
- **Palier** : le pas de l'exercice, celui que l'app utilise déjà (barre : 2 fois le plus petit disque ; haltères : 2 kg ; machine : 5 kg).
- **Séries de référence** : les séries de travail faites à la charge la plus lourde, lors de la dernière séance de référence (comme aujourd'hui).
- **Séance de référence** : la dernière fois que l'exercice a été fait, dans la même séance du programme (réglable, voir § 5).

## 4. Lot A — RIR caché de base
- Le réglage RIR d'un programme vaut **éteint** par défaut (aujourd'hui : allumé). Un programme où la personne l'a allumé à la main le garde.
- Tant que le RIR est éteint : pas de rangée RIR dans le clavier de la séance (le clavier passe de 25 à 20 touches), pas de RIR dans les lignes.
- Le RIR se rallume aux mêmes endroits qu'aujourd'hui : en bas de « Modifier le programme » (réglages experts) et « juste aujourd'hui » dans le menu ⋯ de la séance.
- Les phrases de l'app ne parlent plus de RIR quand il est éteint. Exemple : « Première fois : trouve une charge pour 6-8 reps en gardant 1 ou 2 reps en réserve. »
- **Replié** (rien n'est supprimé) : la rangée RIR du clavier.

## 5. Lot A — Page « Conseil de charge » (maquette M2)
Emplacement : Profil › Réglages muscu, une ligne « Conseil de charge ».

**Visibles (2 interrupteurs, allumés de base)**
1. **Conseil de charge** — « L'app propose une charge en gris, d'après tes séances. Tu peux toujours la changer. »
   Coupé : les cases grises montrent simplement la dernière séance (même série), sans conseil et sans aucune des lignes des § 7 et 8.
2. **Suivre ma série du jour** — « Si tu fais une autre charge que celle proposée, les séries suivantes la reprennent. » (voir § 6)

**« Avancé », replié au départ (3 réglages)**
1. **Séance de référence** : « La même séance » (par défaut : la même séance du programme) ou « Toutes mes séances ».
2. **D'abord les reps, puis la charge** : un choix à 2 niveaux. Quand la règle joue, on ne monte la charge que lorsque toutes les séries de référence dépassent le haut de la fourchette de 2 reps.
   - **Gros paliers seulement** (par défaut) : la règle ne joue que lorsqu'un palier représente plus de 10 % de la charge (petits haltères).
   - **Toujours** : la règle joue pour tous les exercices. La charge monte moins souvent, on progresse davantage par les reps.

   Idée venue d'Alpha Progression, de RP et du réglage « Expand Rep Range » de MacroFactor Workouts. Ce qu'on améliore : la personne choisit son rythme, en deux mots simples.
3. **Plus petit disque** : un lien vers le réglage qui existe déjà. Ce réglage reste aussi à sa place actuelle.

En bas de page : « Le conseil part seulement de tes séries validées. Il marche sans le RIR. »

Idée venue de la page « Smart Progression » de MacroFactor Workouts. Ce qu'on améliore : 2 choix visibles au lieu de 4, une ligne d'explication en français simple pour chacun, et tout marche sans RIR.

## 6. Lot B — Suivre ma série du jour
- Quand une série de travail est validée avec une **charge différente** de la charge grise proposée, les séries de travail suivantes du même exercice, pas encore validées, prennent cette charge **en gris**.
- **Seule la charge suit.** Les reps grises ne changent pas : elles restent celles de la même série à la dernière séance, plus une, dans la fourchette (règle actuelle). Raison : à charge égale, les reps baissent d'une série à l'autre.
- Une valeur **tapée** par la personne n'est jamais remplacée.
- Les séries d'échauffement ne bougent pas. Le drop set garde sa règle (75 % de la ligne du dessus).
- Le calcul pour la séance d'après ne change pas : il part toujours des séries validées.
- Sur le site, la charge suit déjà la série d'avant ; sur l'iPhone (tableau de la séance), non. Il faut le même comportement des deux côtés.
- Interrupteur coupé : comportement actuel de l'iPhone (la charge grise reste le conseil).

Idée venue de Lyfta, Alpha Progression et MacroFactor Workouts. Ce qu'on améliore : les reps ne sont pas recopiées, et on peut couper la fonction.

## 7. Lot C — La règle générale (monter, baisser, reprise)
À chaque séance, pour chaque exercice au poids, l'app calcule la charge proposée dans cet ordre. La première règle qui s'applique gagne.

### 7.1 Reprise après une pause
La pause se compte en jours depuis la dernière séance qui contenait l'exercice **ou une de ses variantes**.

| Pause | Charge proposée |
|---|---|
| Moins de 14 jours | Pas de reprise : règles suivantes |
| 14 à 27 jours | Charge de la dernière séance − 10 % |
| 28 à 90 jours | − 20 % |
| Plus de 90 jours | − 30 % |

- Arrondi au palier le plus proche.
- Ligne : « ↺ Reprise après 5 semaines · on repart à 65 kg ».
- La séance d'après, les règles normales reprennent à partir de ce qui a été fait.

### 7.2 Baisser
- Si **au moins une** série de référence atteint le bas de la fourchette : on garde la charge (règle actuelle, + 1 rep visée).
- Si **aucune** série de référence n'atteint le bas : on baisse dès cette séance.
  - Reps manquantes = bas de la fourchette − meilleures reps des séries de référence.
  - Baisse = 2 % de la charge par rep manquante, arrondie au palier le plus proche, **au moins 1 palier**, **jamais plus de 10 %**.
  - Ligne : « ▼ 77,5 kg · aucune série n'a atteint 6 reps la dernière fois ».

### 7.3 Monter
Si **toutes** les séries de référence atteignent le haut de la fourchette, on monte. Reps de trop = plus petit nombre de reps des séries de référence − haut de la fourchette.

| Reps de trop | Hausse |
|---|---|
| 0 à 2 | + 1 palier (règle actuelle), **sans ligne** |
| 3 à 5 | + 2 paliers, sans dépasser + 10 % (au moins 1 palier) |
| 6 ou plus | + 10 %, arrondi au palier du dessous, au moins 1 palier |

- **Jamais plus de + 10 %**, sauf si un seul palier fait déjà plus (alors : 1 palier, et le réglage « D'abord les reps » du § 5 s'applique).
- Comme aujourd'hui, les reps visées repartent du bas de la fourchette.
- Quand « D'abord les reps, puis la charge » joue (§ 5) : avec 0 ou 1 rep de trop, on garde la charge et on vise 1 rep de plus (les reps visées peuvent alors dépasser le haut de la fourchette, de 2 au plus) ; avec 2 reps de trop, + 1 palier ; le reste du tableau ne change pas.
- Ligne, seulement à partir de + 2 paliers : « ▲ 55 kg · 15 reps au lieu de 8 la dernière fois : on monte de 10 % ».

### 7.4 Sinon
Même charge, + 1 rep visée (règle actuelle), sans ligne.

### 7.5 Les lignes dans la carte de l'exercice
- Une bande fine, entre le titre de l'exercice et le tableau des séries.
- Elle n'apparaît que dans 4 cas : forte hausse (§ 7.3), baisse (§ 7.2), reprise (§ 7.1), stagnation (§ 8). Le reste du temps, la carte ne change pas : le conseil est le gris des cases.
- La charge proposée reste toujours modifiable. Si la personne tape une autre charge, c'est elle qui compte.

## 8. Lot D — Stagnation (maquette S2)
- **Quand** : 3 séances de suite sans progrès sur l'exercice (la détection existe déjà dans le code, elle n'est pas affichée). Pas pendant une reprise, pas si une ligne de hausse ou de baisse s'applique, pas pendant une semaine légère.
- **Ce qui s'affiche** : la ligne « ＝ 3 séances sans progrès à 80 kg », avec un bouton « − 10 % et on remonte » et un lien « Autres choix ▾ ». Les cases restent sur la proposition normale tant que la personne n'a pas choisi.
- **« − 10 % et on remonte »** : la charge proposée passe à − 10 % (arrondi au palier le plus proche) pour cette séance. Ensuite, les règles normales la font remonter.
- **« Autres choix »** ouvre une feuille avec 4 possibilités :
  1. − 10 % et on remonte (cochée d'avance) ;
  2. Changer les reps (ouvre le choix des reps visées qui existe déjà, avec la fourchette suivante proposée) ;
  3. Remplacer l'exercice (ouvre la fenêtre Remplacer qui existe déjà) ;
  4. Garder la charge.
- « Garder la charge » fait disparaître la ligne. Elle revient après 2 nouvelles séances sans progrès.
- Si plusieurs exercices stagnent en même temps, c'est de la fatigue : la proposition de semaine légère (décidée le 01/12) existe déjà et ne change pas.

Idée venue de StrongLifts et Greyskull (− 10 % puis on remonte). Ce qu'on change : l'app propose au lieu d'imposer, parce qu'une stagnation peut venir du sommeil ou de l'alimentation.

## 9. Pas maintenant
- **Règle propre à un programme** (Greyskull, 5/3/1, GZCLP, nSuns…) : elle viendra avec ces programmes. Dès maintenant, le code doit permettre qu'un programme fournisse sa règle à la place de la règle générale. Aucun écran pour l'instant.
- **Monter dès la série suivante de la même séance** : pas décidé.
- **Trois profils** (Carnet / Conseil / Coach) : maquette M3, écartée.
- **Gratuit / payant** : rien pour l'instant.

## 10. À vérifier pendant le travail
1. **Échauffement** : les séries d'échauffement calculées (50 %, 70 %, 85 %) ne doivent jamais tomber sous le poids de la barre. Elles se calculent sur la charge proposée après les règles (reprise comprise).
2. **Conversions entre matériels** : il existe deux tables différentes dans le code (celle des cases grises de la séance iPhone et celle du poids de départ). Il n'en faut qu'une.
3. **Mêmes règles sur le site et sur l'iPhone** : une seule écriture des règles, partagée.
4. Aucun interrupteur qui ne fait rien.

## 11. Ordre, tests et exemples chiffrés
Ordre : lot A (RIR + page), lot B (série du jour), lot C (règle générale + lignes), lot D (stagnation). Un rapport à la fin de chaque lot.

Exemples à mettre en tests (fourchette 6-8, palier 2,5 kg, sauf mention) :

| Cas | Dernière séance | Proposition |
|---|---|---|
| Série du jour | proposé 50 ; série 1 validée à 80 | séries 2 et 3 : 80 en gris ; une série 3 tapée à 70 reste à 70 |
| Hausse normale | 80 × 8, 8, 8 | 82,5 × 6, sans ligne |
| Hausse de 2 paliers | 80 × 11, 11, 12 | 85, avec ligne |
| Hausse de 10 % | 50 × 15, 15, 14 | 55, avec ligne |
| Petits haltères (8 kg, palier 2 kg, fourchette 10-15) | 8 × 15, 15, 15 | 8 kg, viser 16 ; 10 kg seulement après 17, 17, 17 |
| Réglage « Toujours » | 80 × 8, 8, 8 | 80, viser 9 ; 82,5 × 6 seulement après 10, 10, 10 |
| On garde | 80 × 6, 5, 5 | 80 |
| Baisse d'un palier | 80 × 5, 5, 4 | 77,5, avec ligne |
| Baisse plus forte | 80 × 3, 3, 2 | 75, avec ligne |
| Pause de 10 jours | 80 | règles normales |
| Pause de 20 jours | 80 | 72,5, avec ligne |
| Pause de 35 jours | 80 | 65, avec ligne |
| Pause de 120 jours | 80 | 55, avec ligne |
| Stagnation | 80 × 7, 6, 6 quatre séances de suite | ligne ; « − 10 % » → 72,5 ; « Garder » → plus de ligne à la séance suivante |
| RIR | nouveau programme | pas de rangée RIR dans le clavier ; elle revient si on l'allume dans les réglages experts |
| Conseil coupé | n'importe | cases grises = dernière séance, aucune ligne |

Plus : `testscenarios.py`, les tests iPhone, des captures 390 × 844 avant / après en clair et en sombre, et la mise à jour de `docs/ETAT.md`, `docs/journal.md`, `docs/domaines/muscu.md`.

## 12. Choix de la Coordination (pas décidés un par un par Vuthy)
À appliquer tels quels, et à lui rappeler dans le rapport :
1. Seule la charge suit la série du jour, pas les reps.
2. « Conseil de charge » coupé : les cases montrent la dernière séance.
3. « D'abord les reps, puis la charge » : 2 reps au-dessus du haut de la fourchette sur toutes les séries avant de monter ; « gros palier » = plus de 10 % de la charge ; réglé sur « Gros paliers seulement » par défaut ; pas de position « Jamais ».
4. « Plus petit disque » reste à sa place actuelle ; la page n'a qu'un lien.
5. Les lignes n'apparaissent que dans 4 cas (forte hausse, baisse, reprise, stagnation).
6. Seuils de reprise en jours : 14, 28 et 90.
7. Stagnation : « Garder » retire la ligne, qui revient après 2 nouvelles séances sans progrès ; pas de ligne pendant une semaine légère.
8. Le RIR passe à « caché » pour tous les programmes où il n'a pas été réglé à la main.
9. Pas de hausse dans la même séance pour l'instant.

Maquettes (Mac de Vuthy, `.private/propositions/`) :
- `2026-12-10-conseil-de-charge-reglages-v2.jpg` : la page « Conseil de charge », version M2 à jour (choix « Gros paliers seulement » / « Toujours ») ;
- `2026-12-10-stagnation-et-lignes-des-regles.jpg` : stagnation S2 (ligne, bouton, « Autres choix ») et les lignes de hausse, de baisse et de reprise ;
- `2026-12-10-charge-trop-basse-adaptation.jpg` : la série du jour (aujourd'hui / proposé) ;
- `2026-12-10-claviers-nous-et-les-autres.jpg` : notre clavier avec la rangée RIR à cacher.

## 13. D'où viennent les chiffres
Les seuils sont une synthèse faite pour ce projet, à partir de références publiques. Aucune étude ne donne ces paliers tels quels.
- **Monter** : l'ACSM (2009) conseille + 2 à 10 % quand on dépasse la cible d'une à deux reps ; la règle « 2 pour 2 » de la NSCA ; la méthode APRE (table des corrections selon les reps faites ; Mann et coll., 2010) ; les programmes Greyskull (palier doublé à 10 reps ou plus) et nSuns. Aucune de ces sources ne dépasse environ + 10 % ou + 10 kg d'un coup.
- **Valeur d'une rep** (2 % par rep) : méta-régression de Nuzzo et coll. (2024, 269 études) ; au développé couché, environ 5 reps séparent 70 % et 80 % du maximum.
- **Progresser par les reps** : dans un essai de 8 semaines sur 43 pratiquants (Plotkin et coll., 2022), ajouter des reps à charge égale a donné autant de muscle qu'ajouter de la charge ; la force a un peu plus progressé avec la charge.
- **Les reps ne sont pas recopiées** : à charge égale, les reps baissent d'une série à l'autre, même avec 3 minutes de repos (Ratamess et coll., 2007 ; Senna et coll., 2011).
- **Reprise** : la force maximale tient presque entièrement jusqu'à 4 semaines d'arrêt (méta-analyse de Bosquet et coll., 2013) ; les paliers choisis sont un peu plus prudents.
- **Stagnation** : − 10 % puis on remonte est la règle de StrongLifts, Greyskull et Dr. Muscle ; une semaine d'arrêt n'améliore pas la force (Coleman et coll., 2024).
