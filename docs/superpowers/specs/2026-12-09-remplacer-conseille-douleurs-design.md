# Remplacer un exercice, « conseillé » et douleurs — cahier des charges (09/12/2026)

Décisions prises avec Vuthy le 06/12 et le 09/12, sur maquettes. Ce document dit **quoi** faire ; le **comment** (code, découpage) revient à la session qui code.

Maquettes (sur le Mac de Vuthy, privées) : `.private/propositions/`
- `2026-12-09-remplacer-c4-c7-corrige.jpg` : Remplacer, version corrigée (C5, C6, C7 retenus)
- `2026-12-09-douleurs-maquettes.jpg` : douleurs, 1er tour (1A, 3, 4c, 5, 6, bonus retenus)
- `2026-12-09-douleurs-2e-tour.jpg` : douleurs, 2e tour (2A et 4A retenus)
- `2026-12-09-mes-douleurs-autres-applis.jpg`, `2026-12-09-blessures-autres-applis.jpg` : ce que font les autres applis

Toutes les maquettes sont aussi dans le canevas de maquettes de Vuthy (tableaux « Ile0-3 », « Bless0-13 »).

## 1. Ce que Vuthy a décidé

| Sujet | Choix | Écarté |
|---|---|---|
| Remplacer | **C5 → C6 → C7** : tout part du menu ⋯ de l'exercice | C4 (une seule grande fenêtre) |
| « Pour de bon » | **retiré** : remplacer vaut pour aujourd'hui, la fenêtre de fin de séance demande déjà si on garde le changement | le choix « Juste aujourd'hui / Pour de bon » |
| Recherche | **au-dessus** de Suggestions / Récents / Tous | recherche en bas |
| « Voir la fiche » | **retiré du ⋯** : la fiche s'ouvre déjà en touchant la photo ou le nom | — |
| « conseillé » | classé par critères (§ 3), avec **la raison** sous le badge | « le plus proche » seul |
| Questionnaire du début | **1A** : zones en pastilles + intensité | 1B (silhouette à toucher) |
| Profil › Mes douleurs | **2A** : liste compacte, texte explicatif dans un **ⓘ**, détails dans le ⋯ | 2B (cartes), historique « Guéries » |
| Création d'un programme | **3** : une ligne « On tient compte de… » avec les échanges | — |
| « J'ai mal » en séance | **4A** : dans la fenêtre Remplacer (ligne fermée par défaut) | dans le ⋯ (trop chargé), 4B (fin de séance) |
| Exercice à risque | **4c** : ligne ⚠ sous le nom | — |
| Fenêtre Remplacer | **5** : badge « conseillé · raison », exercices à risque en bas avec ⚠ | — |
| Suivi | **6** : « Ton épaule, ça va mieux ? » toutes les 2 semaines | — |
| Fiche exercice | **bonus** : « Articulations sollicitées » dans l'onglet Instructions | — |

## 2. Remplacer : C5 → C6 → C7

Aujourd'hui, le ⋯ de l'exercice (`mobile/src/screens/seance/exercise-block.tsx`) a « Remplacer l'exercice », qui ouvre l'ancien écran « Pas envie de … ? » (`mobile/src/screens/exercice/refus.tsx`, moteur `refuseAlts` / `takeAlt` / `dropEx` / `banEx` dans `dev/src/program.js`, pont `bridge.ts`).

**C5 · le menu ⋯** (inspiré de Hevy et Alpha) :
1. Le nom de l'exercice en titre du menu.
2. Réorganiser · **Remplacer…** · Ajouter à un superset · Repos de cet exercice · Ajouter / Modifier la note.
3. Séparé, en bas : **Ne plus me le proposer** · **Retirer de la séance** (rouge).
4. Retirés : « Voir la fiche ». Le bouton « Pas envie » de la fiche (Résumé) disparaît aussi : un seul chemin, « Remplacer… » (validé le 06/12).

**C6 · la fenêtre « Remplacer »** (feuille du bas) :
1. En haut : photo + « Remplacer » + nom de l'exercice, et « Annuler ».
2. Juste dessous : **🔍 Chercher** + filtres **Matériel ▾** et **Muscle ▾**.
3. Si une douleur est déclarée : une petite bande « 🩹 On tient compte de ton épaule · Modifier » (Modifier → Mes douleurs).
4. La ligne **« 🩹 J'ai mal à… »**, fermée par défaut (§ 4.5).
5. Onglets **Suggestions / Récents / Tous**.
6. Chaque ligne : photo, nom, une ligne grise (« ta dernière fois : 2 × 36 kg × 8 », « on part à 70 kg », « jamais fait · on part à 60 kg »), bouton **Prendre**.
7. Le 1er de Suggestions porte le badge **« conseillé · <raison> »** (§ 3).
8. En bas, s'il y en a : « ⚠ PEUVENT CHARGER TON ÉPAULE », avec les exercices à risque grisés mais toujours prenables.
9. Pas de « Juste aujourd'hui / Pour de bon ».

**Règles qui ne changent pas** :
- le remplacement vaut pour la séance du jour ;
- la fenêtre de fin de séance demande, case par case, si on garde le changement (`from`, `liveChanges`) ;
- les séries déjà faites restent sur l'ancien exercice, marqué terminé, et le nouveau s'ajoute juste dessous (règle du 29/11). Hevy les efface : c'est le défaut à éviter ;
- le poids de départ est proposé (« on part à … »).
  - **Précisé par Vuthy le 10/12** : le chiffre n'est écrit que pour **le même mouvement avec un autre matériel** (une variante de la fiche : même famille du catalogue, ou variante du même exercice de départ) ; si le mouvement change (développé couché → écarté) ou si le matériel est le même : « jamais fait » seulement. Départ : la série de travail la plus lourde de la **dernière séance** de l'exercice remplacé, sans l'échauffement ni les séries de 1 à 3 répétitions (pas un record). Conversion : barre 100 %, Smith 90 %, machine 100 %, poulie 60 %, haltères, kettlebell et poulie à une poignée par main 40 % par main ; marge 10 %, **20 % dès qu'une machine ou une poulie est en jeu** ; arrondi vers le bas ; « environ » devant le chiffre. Choix prudents ajoutés : d'une machine ou d'une poulie vers plus lourd (poulie → machine, poulie → barre) : pas de chiffre ; de deux mains vers une main : jamais plus de la moitié. Une fois l'exercice fait : seulement « ta dernière fois : … ». Récents / Tous (web et iPhone) : le chiffre pour les variantes, sinon muscle · matériel (`startGuess`, `altLine`, `dev/src/conseil.js`).
  - **Décidé par Vuthy le 10/12 (« Oui, pré-remplir »)** : après « Prendre », ce poids de départ est pré-rempli dans la 1re série du remplaçant, toujours « environ » et modifiable ; dès qu'une série est notée, on ne suit plus que ce qu'il a fait.
  - **Décidé par Vuthy le 10/12 (« Oui, mêmes règles »)** : une variante jamais faite déjà dans la séance (sans « Prendre ») suit les mêmes règles, sur le web et sur l'iPhone ; le point de départ est la variante du même mouvement faite le plus récemment. L'ancienne conversion entre variantes de l'iPhone (06/12) est retirée.

**Suggestions : sa salle d'abord, « Tout afficher » pour le reste (décidé par Vuthy le 10/12)**
- Question posée : « Suggestions de Remplacer : seulement les exercices faisables dans ta salle ? ». Trois façons montrées en maquette : **A** seulement sa salle (comme avant) ; **B** sa salle d'abord, avec une ligne « N dans ta salle · Tout afficher › » ; **C** sa salle, puis 3 exercices grisés toujours visibles. **Vuthy a choisi B** (« oui je suis chaud »). Idée d'Alpha Progression (« Tout afficher ») ; à notre sauce : les exercices en plus suivent les mêmes règles de classement, avec le poids de départ quand il existe. Les planches (autres applis et maquettes) restent dans le dossier privé.
- Sous les onglets, dans Suggestions et sans recherche : « N dans ta salle » (ou « Aucun dans ta salle ») à gauche, « Tout afficher › » à droite. Un toucher : la ligne devient « Tous les exercices proches · Ta salle seulement › » et jusqu'à 8 exercices proches hors de sa salle s'ajoutent sous ceux de sa salle, chacun marqué « … · pas dans ta salle ». Un 2e toucher revient à sa salle.
- Règles (`replacementsFor(id, exclude, true)`, `rankFor(id, exclude, true)`, `replaceView(i, all)` → `gym`, `all`, `out`) : mêmes muscles, mêmes critères que « conseillé » (les 60 plus proches suffisent) ; ni un exercice de la séance, ni un exercice masqué ; avec une douleur, seulement ceux qui la ménagent (pas de 2e section ⚠) ; « conseillé » reste au meilleur de sa salle, et va au meilleur des autres seulement si sa salle n'a rien.
- **Choix de Claude, à valider** : (a) le choix est gardé d'un remplacement à l'autre tant que l'app reste ouverte, sans être enregistré (au lancement suivant : sa salle seulement) ; (b) 8 exercices en plus au maximum ; (c) quand sa salle remplit déjà l'écran, les exercices en plus arrivent dessous (il faut faire défiler) ; (d) hors de sa salle, pas de section ⚠.
- **Suite ouverte par Vuthy le 10/12** (« faudra travailler sur l'option de ma salle, genre comment savoir ? ») : aujourd'hui « sa salle » = les exercices des 26 machines de la salle 3D + ses exercices perso (`gymExIds`, 40 exercices sur 1 561), la même pour tout le monde. Trois façons montrées en maquette, **pas encore décidé** : 1 une question au début « Où t'entraînes-tu le plus souvent ? » (en salle / à la maison / dehors) ; 2 la liste du matériel déjà cochée, dans Profil › Ma salle ; 3 « Pas dans ma salle » sur un exercice de la fenêtre Remplacer (l'app apprend). À savoir pour la suite : chaque exercice est déjà rangé par lieu (`exLieuxOf` : salle 1 530, maison 839, dehors 572) et par matériel (`exEqOf`) ; ça ne sert aujourd'hui qu'aux filtres de recherche. La « salle personnalisée » (photos, matériel) reste en pause (décision du 22/11) tant que Vuthy n'a pas choisi.

**C7 · « Ne plus me le proposer »** : confirmation en feuille du bas.
- Photo de l'exercice.
- « Ne plus te proposer « Développé couché (barre) » ? »
- Texte : « Il sera retiré de tes séances à venir et n'apparaîtra plus dans les suggestions. Tes anciennes séries restent dans l'historique. Tu peux le remettre dans Profil › Exercices masqués. »
- Boutons : **Ne plus le proposer** / Annuler.
- Profil › Exercices masqués existe déjà sous le nom « Exercices écartés » : garder une seule liste et l'appeler « Exercices masqués ».

## 3. Le badge « conseillé » : critères, dans cet ordre (validé par Vuthy)

Candidats = les remplaçants actuels : mêmes muscles (`exSimilarity`), dans la salle de l'utilisateur, pas masqués, pas déjà dans la séance.

1. **Sécurité** : un exercice qui charge une zone douloureuse n'est **jamais** conseillé. Il passe dans la section ⚠ en bas (seuils au § 4.2).
2. **Mêmes muscles** : la similarité actuelle.
3. **Sa salle** : déjà filtré.
4. **Ce qu'il connaît** : un exercice déjà fait passe devant, parce qu'on a son poids de départ.
5. **Niveau / facilité** :
   - débutant → les exercices guidés (machines, poulies) d'abord ;
   - confirmé → les poids libres sont aussi bien placés.

   Niveau pris dans le profil s'il existe, sinon déduit de l'historique (nombre de séances), sinon « intermédiaire ».
6. **Popularité** : le niveau Essentiel / Courant / Spécialisé du catalogue (cahier `2026-12-09-catalogue-exercices-fiches-design.md`, § 3). Seulement le niveau, jamais le nom des applis.
7. **Ses choix** : masqués exclus. Plus tard, « plus souvent / moins souvent ».

**La raison** sous le badge vient du critère qui a fait gagner l'exercice, en quelques mots :
- « doux pour l'épaule » ;
- « tu l'as déjà fait » ;
- « guidé, idéal pour débuter » ;
- « le plus courant ».

Tests attendus : avec une douleur à l'épaule (moyenne), le développé couché barre n'est jamais conseillé et les haltères prise neutre ou la machine passent devant. Sans douleur, rien ne change pour un exercice déjà fait.

## 4. Douleurs et blessures

### 4.1 Données de l'utilisateur
- Dans le profil, une liste `pains` : `{ zone, level (1 légère · 2 moyenne · 3 forte), since (date), source ("questionnaire" | "profil" | "seance"), lastAsk (date) }`.
- Zones : cou, épaules, coudes, poignets, haut du dos, bas du dos, hanches, genoux, chevilles, autre (texte libre).
- **Donnée de santé** :
  - accord demandé la 1re fois, avec une courte feuille : « On enregistre cette douleur dans ton compte pour adapter tes exercices. D'accord ? » ;
  - stockée comme le reste du profil (hors ligne d'abord, synchro du compte, règles RLS) ;
  - jamais dans le dépôt public, jamais partagée avec les amis.
- « Je n'ai plus mal » retire la douleur de la liste. Pas d'écran d'historique : personne ne l'a, et Vuthy ne le veut pas.
- Partout, le texte « Pas un avis médical » est discret. On dit « peut charger », jamais « dangereux ».

### 4.2 Données des exercices
- Chaque exercice reçoit :
  - `art` : la charge par articulation (épaule, coude, poignet, cou, haut du dos, bas du dos, hanche, genou, cheville), de 0 à 3 ;
  - `niv` : débutant, intermédiaire ou avancé.
- Calcul par règles famille + matériel dans `dev/tools/catalogue`, comme les étapes, puis relecture des cas limites.
- Exemples :
  - développé couché barre : épaule 3, coude 2, poignet 1 ;
  - haltères prise neutre : épaule 2 ;
  - machine guidée : épaule 1 à 2 ;
  - dips : épaule 3 ;
  - squat barre : genou 3, bas du dos 2.
- **Seuil « à risque »** :
  - douleur légère → charge 3 ;
  - moyenne → charge 2 ou plus ;
  - forte → charge 1 ou plus.
- ⚠ La branche `claude/catalogue-exercices` (1 000 fiches, rang et niveau de popularité déjà calculés, fiche Instructions modèle B choisie par Vuthy le 09/12) touche les mêmes fichiers : ajouter `art` et `niv` **en partant de cette branche**. « Articulations sollicitées » (§ 4.9) se place dans le modèle B de la fiche Instructions.

### 4.3 Questionnaire du début (1A)
- Il n'existe pas encore (`accueil.js` parle du « futur questionnaire du début »). Ajouter cette question à sa liste dans la doc. Ne pas construire tout le questionnaire maintenant.
- La question : « Une douleur ou une blessure en ce moment ? », « Non, tout va bien » par défaut. Si « Oui » : pastilles de zones, puis « C'est comment ? » Légère / Moyenne / Forte. Lien « Passer cette question ».
- Faire ce bloc **zones + intensité** comme un composant réutilisable : il sert aussi pour « ＋ Ajouter une douleur » (4.4).

### 4.4 Profil › Mes douleurs (2A)
- Dans le Profil : une ligne « Mes douleurs », avec « 2 en cours » s'il y en a.
- La page :
  - titre « Mes douleurs », un **ⓘ** à côté et un **＋** à droite. Le ⓘ ouvre une bulle « Ce que ça change » : « conseillé » ne propose plus d'exercice qui charge ces zones ; ⚠ sur les exercices à risque de tes séances ; on te demande toutes les 2 semaines si ça va mieux ;
  - une ligne par douleur : petit corps avec la zone en rouge (comme Hevy), zone, « moyenne · depuis le 2 déc. », bouton ⋯ ;
  - le ⋯ ouvre une feuille du bas : « On évite : … / On privilégie : … » (calculé avec `art`), **Modifier (intensité)**, **✓ Je n'ai plus mal** (vert) ;
  - vide : « Aucune douleur » + « ＋ Ajouter une douleur » ;
  - en bas, en petit : « 🔒 Donnée de santé : seulement avec ton accord, dans ton compte. Pas un avis médical. »

### 4.5 « J'ai mal à… » dans la fenêtre Remplacer (4A)
- Le menu ⋯ ne change pas.
- Dans C6, une ligne « 🩹 J'ai mal à… », fermée par défaut. En la touchant, des pastilles apparaissent : d'abord les zones que l'exercice charge (selon `art`), puis « Autre… ».
- Toucher une zone :
  1. la douleur est ajoutée (intensité moyenne par défaut, modifiable dans Mes douleurs) ;
  2. la liste se trie de nouveau ;
  3. un message s'affiche : « Épaule ajoutée à Mes douleurs · Annuler ».
- Deux touches au plus.

### 4.6 Exercice à risque dans la séance (4c)
- Sous le nom de l'exercice, une ligne ambre : « ⚠ Peut charger ton épaule · Remplacer › ». Elle ouvre C6.
- Seulement si une douleur est déclarée et que l'exercice dépasse le seuil.
- Pas de réécriture automatique d'un programme existant : la ligne ⚠ suffit. Si une autre idée paraît meilleure, la proposer à Vuthy avec une maquette d'abord.

### 4.7 Création d'un programme (3)
- Dans le générateur et quand on rend actif un programme du catalogue, s'il y a des douleurs, une seule carte ambre :
  - « 🩹 On tient compte de : épaule (moyenne) · Modifier » ;
  - au plus 3 échanges (« Développé couché barre → haltères prise neutre », « Dips → machine pectoraux »…), puis « +N ».
- Modifier → Mes douleurs.
- Le générateur évite les exercices à risque et choisit les remplaçants avec les critères du § 3.

### 4.8 Le suivi (6)
- En haut de l'onglet Séance, une petite carte apparaît **14 jours** après `lastAsk` (ou `since`) : « 🩹 Ton épaule, ça va mieux ? · déclarée il y a 2 semaines », avec **Je n'ai plus mal** / **Encore un peu** / ✕.
- « Encore un peu » ou ✕ → `lastAsk` = aujourd'hui.
- Une seule carte à la fois (la douleur la plus ancienne).

### 4.9 Fiche exercice › Instructions (bonus)
- Après les étapes et l'astuce : « Articulations sollicitées », une ligne par zone chargée (barre de 1 à 3).
- Si l'utilisateur a une douleur sur l'une d'elles : un cadre ambre « Tu as une douleur à l'épaule : <remplaçant conseillé> est plus doux. Voir les remplaçants › ».

## 5. À ne pas faire
- Pas de « Pour de bon », pas de « Guéries », pas de « J'ai mal » dans le ⋯, pas de silhouette à toucher.
- Rien de médical : pas de diagnostic, pas de conseil de soin.
- Pas de texte long à l'écran : l'explication va dans un ⓘ.
- Ne rien supprimer d'autre sans demander à Vuthy.

## 6. Ordre conseillé
1. Données des exercices (`art`, `niv`, niveau de popularité).
2. Classement « conseillé » + raison (avec ses tests).
3. C6 et C5, puis C7. Retirer « Pas envie » de la fiche.
4. Douleurs : données, accord, Profil › Mes douleurs (2A), composant zones + intensité.
5. 4A dans C6, 4c, section ⚠ de C6.
6. Création de programme (3).
7. Suivi (6), puis fiche › Instructions (bonus).

Chaque étape : app iPhone et web, tests, captures 390 × 844 avant / après, skill `livrer`. Rien sur `main` sans le « publie » de Vuthy.
