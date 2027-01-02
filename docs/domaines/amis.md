> **État au 31/12/2026** : Amis est **installé sur le vrai serveur** (migration `amis_essai_sur_liste`, 8 fichiers de `dev/migrations/`, voir son `LISEZMOI.md`) et **ouvert seulement à une liste de comptes**. Toujours publier avec `AMIS_ESSAI=1`. Essayé avec six comptes de test. **Ne plus exécuter `dev/schema.sql` ni un ancien fichier SQL.** Avant d'inviter de vraies personnes : une vraie adresse de contact, le filtre des photos et des textes, l'Indonésie et le Brésil, les phrases de confidentialité, la relecture des traductions (en ligne depuis le 01/01/2027, version `1798836980`), puis l'accord de Vuthy. Le paragraphe suivant est l'ancien état.

> **État au 17/12/2026** : **lot 2 prêt à fusionner** (05/12) sur `origin/sec/amis` (`b4f22c2`), avec la version à jour de cette fiche et de `dev/schema.sql` ; SQL non appliqué dans Supabase. Ce qui suit décrit encore le lot 1. Fiche à tenir à jour par le domaine à chaque livraison (sections Fonctionnalités, Bugs, État, Prochaines étapes). Source : historique de la conversation claude.ai d'origine, lue en entier le 26/11.

# Contexte — section Amis (+ historique « Photos des plats » V1.8)

Source : conversation claude.ai « Amis » (99c60807-9ad1-41ad-a3a3-70905c3a1564), 36 tours, lue en entier (dernier tour lu via l'export). Dernière mise à jour : 22/11/2026. La conversation a 3 phases : (A) question amis → section 10 du cahier des charges (20/11/2026) ; (B) photos des plats V1.8 publiées directement sur `main` (nuit du 21/11/2026) ; (C) lancement de la section Amis sur `sec/amis` (22/11/2026).

## 1. Rôle et périmètre
- Section Amis : fichier possédé **`dev/src/friends.js`** (nouveau), la partie « AMIS » de **`dev/schema.sql`**, le test **`dev/testamis.py`**.
- Petits ajouts dans `ui.js`, `actions.js`, `build.py`, `style.css`. 0 fichier d'une autre section modifié : les boutons « Ajouter à mon profil » sont ajoutés depuis `friends.js` (hooks `frHooks`).
- Historique de cette conversation : elle a aussi créé **`dev/src/dishimg.js`** (photos des plats) et modifié `platform_pwa.js`, `nutrition.js`, `recipes.js`, `ui.js`, `actions.js`, `build.py`, `style.css`.
- Contrat Supabase : la table `docs` (données perso) reste lisible par son seul propriétaire.

## 2. Fonctionnalités développées
### B. Photos des plats (V1.8, en ligne sur crakizi.github.io/muscu)
- `dishimg.js` : chaque plat/collation/recette créé par l'IA reçoit une photo générée **une seule fois**, mise en cache dans IndexedDB `muscu_dishimg` (non synchronisée), réduite ≤ 900 px JPEG (`diShrink`).
- Fonctions : `dishKey`, `dishHash`, `diDB/diGet/diPut/diDel`, `dishPrompt` (prompt anglais photoréaliste, sans texte ni mains), `diPollinations`, `diGemini`, `diGenerate`, `diPump` (file d'attente), `diEnsure`, `diShow`, `diInner`, `diRevoke`, `diImgErr`, `dishImg(name, {desc, ings, size})` (tailles `thumb`, `mini`, `wide`, `big`), `aiRich(texte)` (transforme les lignes « 🍽️ Nom | description anglaise » en blocs avec photo), `dishSheet`, actions `DISH_ACT` (`dishView`, `dishRegen`).
- Règle `DISH_RULE` ajoutée aux `CHEF_RULES` et au prompt du coach ; plan de repas avec champ JSON `photo_en`.
- 7 emplacements : « 💡 Que manger ensuite ? », « 🧊 Recette avec mon frigo », Idées recettes (+ gardées), Plan de repas (vignette), Coach, Recettes perso (liste + fiche), Journal (mini-photo pour entrées `src` plan/recette).
- Service : **Pollinations avec clé** (`https://gen.pollinations.ai/image/<prompt>?model=…&width=1024&height=768&seed=…`, en-tête `Authorization: Bearer sk_…`), modèles `DIMG_MODELS` : `tongyi-mai/z-image-turbo` (« Réaliste », ≈ 0,004 $/photo, défaut) et `black-forest-labs/flux.1.1-pro` (« Très réaliste », ≈ 0,03 $). Repli Gemini image (`DIMG_GEMINI` : gemini-3.1-flash-image, …-lite-image, …-preview, gemini-2.5-flash-image) seulement sans clé Pollinations ; modèle refusé ignoré 24 h (`localStorage dimg_bad`).
- Erreurs gérées : `nokey` (« Clé à ajouter »), `badkey` (401), `nobalance` (402, « Solde vide »), `offline`, `busy` (429 avec retry-after).
- Réglages : carte **Profil → Photos des plats** dans `platform_pwa.js` (`#pollKey` type password, `#pollModel`, action `pollSave` qui exige le préfixe `sk_`) ; clé stockée dans `settings` (synchronisée), jamais dans le code.
- Tailles finales (après retours de Vuthy) : `.dimg-thumb` 84 px, `.dimg-mini` 46 px, `.dimg-wide` 16/9 max 200 px, `.dimg-big` max 70vh ; plan de repas = vignette 84 px à gauche ; plus de bouton « ↻ Nouvelle photo » dans la feuille.
- Tests : `dev/testdish.py`, `dev/testdish2.py` (Pollinations simulé par `page.route`), `testdish3.py`.

### C. Amis lot 1 (branche `sec/amis`, non fusionnée)
- **Désactivé par défaut** ; carte « Amis · Activer » dans Profil ; tant que désactivé, aucun bouton de partage et aucun appel serveur.
- **Pseudo** unique (seul nom visible). **Profil privé par défaut** ; public en option (réglages repliés : pseudo, privé/public, « Désactiver Amis »).
- Ajout d'un ami : par code ou lien d'invitation (« 🔗 Inviter ») → demande à accepter/refuser si profil privé ; profil public ajouté directement par pseudo. Code d'invitation visible seulement par son propriétaire.
- **Profil en 2 sections : 🍽️ Alimentation** (recettes, repas, diètes) **et 🏋️ Sport** (séances, programmes) ; « Retirer » sur son propre profil.
- **« Ajouter à mon profil »** sur séance terminée (en bas de sa fiche), recette, repas du journal, plan de repas : copie figée sans notes ni dates.
- **« Copier »** chez un ami : séance → mes séances (renommée si doublon) ; recette → mes recettes ; repas → journal au jour affiché ; diète → remplace mon plan après confirmation en ligne « Remplacer mon plan ? » (pas de pop-up), **portions ajustées à mes kcal**.
- Désactiver retire du serveur profil, partages et amis ; ce qui a été copié reste.
- Fonctions : `viewFriends`, `frProfileView`, `frProfileCard`, `frShareBtn`, `frHooks`, `frApply`, `frBuild`, `frHash`, `frLoad`, `frLoadShares`, `frApi`, `frRpc`, `frInit`, `frOn`, `frAvail`, `frErr`, `frFriends`, `frRequests`, `frSent`, `frMeId` ; `FR_ACT`, `FR_KIND` ; actions `frEnable`, `frDisable`, `frCreate`, `frRename`, `frPublic`, `frInvite`, `frAdd`, `frAnswer`, `frOpen`, `frBack`, `frSec`, `frShare`, `frUnshare`, `frCopy`, `frRemove`, `frSetT` ; état `S.frView`, `S.frSec`, `S.frSet`, `S.frConfirm`, `S.frPrefill`.
- SQL (`dev/schema.sql`, partie AMIS) : tables `fr_profiles`, `fr_links`, `fr_shares` ; fonctions `fr_add`, `fr_answer`, `fr_me`, `fr_leave`, `fr_is_friend`, `fr_can_see` ; politiques RLS (« fr profils le sien / lecture », « fr liens lecture / retirer », « fr partages les miens / lecture »). Testé sur Postgres 16 local : 11 tests de confidentialité OK, script relançable.

### D. Sécurité avant la sortie (24/12, branche `claude/securite-avant-sortie`, ~~pas publiée~~ en ligne le 24/12, version `1798101199`)
- **Un espace par compte sur l'appareil** (`dev/src/comptes.js`) : seul l'espace du compte connecté est envoyé ; se déconnecter n'efface rien ; notes prises sans compte et ancienne version reprises sans perte. Même règle dans `mobile/src/data/comptes.ts` (synchro native, pas encore utilisée par l'app). Test `testcomptes.py`.
- **Fausse sauvegarde sans danger** : les valeurs venues des données passent par `esc()`, `escv()` ou `+x` là où elles s'affichent. Tout nouvel affichage doit faire pareil ; `testrestaure.py` le contrôle sur tous les écrans.

### E. « Mot de passe oublié » et « Supprimer mon compte » (24/12, même branche, commit à part, ~~pas publié~~ en ligne le 25/12, version `1798162301`)
- `dev/src/moncompte.js`, script serveur `dev/supprimer-compte.sql` (jamais exécuté), test `testmoncompte.py`. Une future table (amis, partages) doit avoir `on delete cascade` vers `auth.users`, sinon la suppression du compte sera refusée.

## 3. Décisions validées par Vuthy
- (20/11) « est-ce que la fonctionnalité des amis est dispo dans les autres applis ? j'aimerais bien l'ajouter… partager des séances/photos… recette ou diète ou journée diète » → proposition → **« ok parfait prends les meilleures fonctionnalités de Hevy j'aime bcp et MyNetDiary ça me paraît très bien si tu mélanges les deux »** → section 10 du cahier des charges.
- (20/11) **« ou plus tard mettre l'app grand public donc ils peuvent aussi suivre diète et séance »** → V4 multi-comptes, V5 ouverture au public (10.6).
- (21/11) **« fais ça mtn »** : photo réaliste à côté de chaque plat créé par l'IA, dès qu'un plat/collation/recette est créé.
- (21/11) **« ok pour l'instant on code pour moi, on verra quand j'aurai fini l'appli là on adaptera »** : pas de multi-comptes/serveur IA pour l'instant.
- (21/11) « du coup je laisse Gemini ou je crée Pollinations » → conseil Pollinations → **« vasy je me suis connecté… je te laisse faire le reste »** ; puis « c bon » (connecté dans le navigateur intégré) ; « c bon j'ai copié » ; puis « ça marche pas copie toi » / « je peux pas copier ».
- (21/11) **« ne propose pas de nouvelle photo lorsque j'appuie sur la photo. et aussi mets-les en plus grand car c'est tout petit »** → fait ; puis **« non mais là c'est bcp trop grand »** → taille intermédiaire.
- (22/11) Lancement section Amis ; sur la maquette : **« moi je pense que c'est bien d'avoir la section alimentation d'un côté et la section sport de l'autre, moi je peux décider de partager sur mon profil et qqn qui m'a en amis peut m'ajouter, et on peut ajouter soit en privé soit en public (on peut changer dans les paramètres) »**.
- (22/11) Aux 2 questions (ouvrir l'inscription Supabase ? diète copiée telle quelle ou recalculée ?) : **« oui »** → Claude interprète : inscription ouverte + portions recalculées automatiquement (interprétation de Claude pour la 2e question, à confirmer si besoin).

## 4. Idées retenues / abandonnées
- Cahier des charges section 10 (proposé et accepté) : fil d'amis Hevy (cartes de séance, j'aime, commentaires, copier séance/programme, comparaison sur un exercice, visibilité en fin de séance Privée/Amis/Amis choisis, image de partage) + MyNetDiary (journal partagé ami par ami, désactivé par défaut ; poids/mensurations/photos/bilans/sommeil toujours privés ; recette/repas/journée/diète copiables avec portions recalculées) ; notifications = pastille seulement ; 10.6 public : suivre un profil public, fil Découvrir, signalement, RGPD.
- **Repoussé hors du lot 1** (simplicité) : j'aime, commentaires, classements, comparaison, fil d'actualité/Découvrir, photos/vidéos jointes, notifications, partage auto du journal, 8e onglet (entrée par Profil).
- Remplacé par le choix de Vuthy : partage à des amis précis (« Tous mes amis / Choisir ») → partage **sur son profil** en 2 sections.
- Photos : **Pollinations sans clé abandonné** (1 image / 45 s puis image jaune « Free limit reached », origine localhost bloquée, réalisme moyen) ; Gemini « Nano Banana » non retenu (pas dans l'offre gratuite ; activer la facturation rendrait payants tous les appels IA → il faudrait une 2e clé plafonnée) ; Pexels (vraies photos mais pas la recette exacte) non retenu ; bouton « Nouvelle photo » retiré à la demande de Vuthy.
- Pour le public (plus tard) : serveur intermédiaire (Edge Function Supabase) qui garde les clés, quotas par compte, abonnement premium (Stripe), cache partagé, option « mettre sa propre clé » ; l'offre gratuite Gemini ne convient pas (quotas, données utilisées par Google).

## 5. Recherches et concurrents
- **Hevy** : fil des séances des gens suivis (stats durée/volume/records), partage de routines/dossiers, selfies/vidéos, j'aime/commentaires, copier une séance, profil privé avec demande, séance privée possible.
- **Strong, Fitbod** : aucune fonction sociale. **Arvo** : « Gym Crew » sur invitation, 8 partenaires, réactions emoji.
- **MyFitnessPal** : amis limités, pas de partage de recette direct, copie de repas d'un ami si partage activé, fil d'actualité retiré fin juin 2024.
- **MyNetDiary** : journal visible par un ami choisi, poids/mensurations/notes privés, désactivé par défaut, réglage ami par ami, groupes de recettes.
- Apps IA (MacroFactor, Cal AI, Fitbod) : clé côté serveur, IA payée par l'abonnement, limites par personne, modèles bon marché, cache.
- Pollinations (site enter.pollinations.ai) : porte-monnaie prépayé, rechargeable gratuitement par des « Quêtes » ; doc API `APIDOCS.md`.

## 6. Choix techniques et visuels
- Supabase existant (table `docs` RLS) ; Amis = 3 tables + RLS (un ami ne lit un partage que si l'amitié est acceptée et la visibilité le permet) ; on ajoute uniquement par code (personne ne peut lister les comptes) sauf profil public par pseudo.
- Partage = copie figée (snapshot) de l'élément.
- Photos : une par plat, cache local, pas de synchro (Mac et iPhone génèrent chacun les leurs).

## 7. Consignes spécifiques de Vuthy
- On code pour Vuthy seul pour l'instant ; ouverture au public plus tard.
- Pas de bouton « Nouvelle photo » ; photos ni trop petites ni trop grandes.
- Partage organisé en Alimentation / Sport, sur son profil, privé ou public réglable.

## 8. Bugs connus et limites
- **La clé Pollinations n'a peut-être jamais été collée dans l'app** : Vuthy n'arrivait pas à la copier (« ça marche pas copie toi », « je peux pas copier »). Claude a refusé de la copier lui-même et l'a seulement sélectionnée (cadre orange) dans le navigateur intégré. Génération avec la vraie clé **jamais testée** ; logo Pollinations sur les photos avec clé non vérifié. [clé saisie par Vuthy, non recopiée] — clé « App Muscu - photos des plats », plafond 2 $, solde des Quêtes uniquement, droits Texte + Image ; 0,25 $ de solde gagné (Quête « créer une clé »), d'autres Quêtes (+0,25 $ chacune : modèle image, modèle texte).
- Le bouton « Copy » de Pollinations ne marchait pas dans le navigateur intégré.
- Amis : (ancien, avant le 31/12) **rien testé sur le vrai Supabase** ; SQL non appliqué ; inscription non encore ouverte. Dans l'aperçu `build.py --local`, Amis affiche seulement « Connecte-toi » (pas de synchro).
- Corrigé : les réglages Amis se refermaient à chaque action (impossible de confirmer « Désactiver »).
- Phase B : les commits photos ont été **poussés directement sur `main`** avec `index.html`/`sw.js`/`version.json` à la racine (avant l'organisation par sections ; contraire aux règles actuelles).
- Le Test a signalé `testdish2.py` comme vieux test qui échoue.
- Un premier refus d'écriture GitHub venait d'un contrôle de sécurité de la session (accès demandé de lui-même), accordé après confirmation de Vuthy.

- Amis lot 1 (`sec/amis`) a été écrit avant les espaces par compte : à la fusion, vérifier que ses réglages et son cache restent propres à chaque compte.
- Se déconnecter n'annule pas la session côté serveur (choix à valider) ; une règle de contenu (CSP) serait une 2e protection, pas faite.

## 9. État de la branche
- `sec/amis` depuis `integ-lot1` (rebasée sur la dernière version), commit **`fcc2301`** « Amis lot 1 : profil Alimentation/Sport, ajout par code ou pseudo, privé/public, copie en 1 tap, SQL + RLS », poussé. Tests : `testamis.py` 33/33 (faux serveur Supabase), `testscenarios.py` 69/69. **Prêt à fusionner** selon Claude.
- Commits sur `main` (phase B) : « Photos réalistes des plats créés par l'IA (Pollinations), réglages Profil → Photos des plats » ; « Photos des plats plus grandes, plus de bouton « Nouvelle photo » » ; « Photos des plats : taille intermédiaire ».
- **Ancien, remplacé le 31/12, ne plus faire** (rien à coller dans Supabase) : (1) coller la partie AMIS de `dev/schema.sql` dans Supabase SQL Editor et l'exécuter ; (2) Authentication → Sign In / Providers → Email → activer « Allow new users to sign up » ; (3) dire à la Coordination que `sec/amis` est prête ; (4) coller la clé Pollinations dans Profil → Photos des plats et vérifier une première vraie photo ; faire les Quêtes.

## 10. Prochaines étapes
- **Idées 22 à 25 du 3e tour (31/12, branche `claude/profil-communaute`, visible seulement pour la liste d'essai)** : 22 « Ta séance, en un lien » (tout dans le lien après `#`, jamais sur le serveur ; ouvert, on voit la séance et on la copie, même sans compte ; avec le code pour ajouter l'ami) ; 23 « Cuisiné par tes amis », une rangée dans Explorer avant les programmes ; 24 « La même séance, côte à côte » sur une séance copiée puis faite, avec « Dire bravo » ; 25 l'auteur est prévenu quand un ami fait sa séance ou cuisine sa recette (pas à la copie), plusieurs amis = une ligne. Migration `2026-12-31-amis-copies.sql`, installée le 31/12. À valider : les charges dans le lien suivent « Montrer mes charges » (oui par défaut).
- **Choix de la Coordination du 31/12, à valider par le propriétaire du projet** : un responsable nommé ne peut pas retirer le créateur d'un groupe (le créateur peut partir seul) ; une notification de groupe dit le nom du groupe et ouvre ce groupe, et les Réglages Amis ont un interrupteur « Groupes » ; si quelqu'un quitte seulement un groupe, ses phrases restent sous « Ancien membre », sans nom ni lien (quitter Amis ou supprimer son compte les efface).
- **Après la relecture des idées 22 à 25 (31/12), choix de la Coordination à valider par le propriétaire du projet** : lien de séance sans les charges de base (case « Montrer mes charges » non cochée dans la feuille d'envoi, jamais de charges si le réglage est coupé ; sans charges, seulement les répétitions) ; la feuille d'envoi dit quelle séance part (nom, date), retire le prénom d'un autre ami du nom (« Jambes (Lucas) » part en « Jambes ») et demande confirmation pour une séance « Moi seul » ; si la visibilité par défaut ou la séance est « Moi seul », l'auteur n'est pas prévenu (sinon une courte phrase à la copie dit qu'il le saura) ; pas d'interrupteur en plus : « a fait » et « a cuisiné » restent sous « Commentaires et autres » ; « Cuisiné par tes amis » ne propose jamais une recette que les allergies ou « ce que je ne mange pas » interdisent (« Allergènes à vérifier » si on ne sait pas), et rien en mode « muscu seule ». Copies de signalement effacées 6 mois après l'examen, 12 mois au plus (durées à valider), sans tâche planifiée : lancé au plus une fois par jour par un signalement ou une notification.
- **L'âge pour Amis (questions O6 réglées par le propriétaire du projet le 31/12)** : Amis dès 16 ans, comme les adultes ; l'âge du pays s'il est plus haut (table sur le serveur, aucun pays connu au-dessus de 16 au 31/12). Date de naissance demandée à l'activation, âge calculé montré avec « Corriger ». Contrôle sur le serveur à chaque porte d'Amis et à chaque écriture directe dans ses tables. Avant 16 ans : « Amis s'ouvre à 16 ans. », tout le reste marche, Amis s'ouvre tout seul le jour venu ; une date fausse se corrige (5 fois par jour). Gardé : « âge atteint » ou le jour d'ouverture, jamais la date de naissance. La recherche se fait seulement par l'identifiant (plus par le prénom). L'inscription à l'app reste à 13 ans avec l'accord d'un parent (décision du 24/12) ; l'analyse des repas reste réservée aux 18 ans et plus. Onglet Communauté : visible même sans compte (« Créer mon compte ») ou sans Amis activé (« Ajoute ton premier ami »).
- **Adresse des signalements (décision du propriétaire du projet, 31/12)** : fictive pour l'instant, `contact@example.com` (domaine réservé, aucun message n'arrive chez quelqu'un), écrite une seule fois (`FR_CONTACT`, `dev/src/friendsclean.js`) et montrée sous « Signaler ». Bloquant avant l'ouverture : `build.py` refuse `AMIS_OPEN=1` tant qu'elle est fictive (test : `dev/testongletamis.py`).
- **Essai avec une liste de comptes (accord du propriétaire du projet, 31/12)** : Amis s'ouvre seulement aux comptes d'une liste gardée sur le serveur (`dev/migrations/2026-12-31-amis-acces.sql`), d'abord le sien et ceux de test, plus tard quelques amis. La page faite avec `AMIS_ESSAI=1` contient Amis, mais montre « Bientôt, ajoute tes amis » tant que le serveur n'a pas répondu « ouvert » (sans compte, hors ligne, hors liste, retiré de la liste). Tests : `dev/testamis_sql.mjs` (partie « liste d'accès ») et `dev/testessai.py`.
  - Un compte retiré de la liste, ou sans l'âge, est caché à tous comme s'il avait bloqué tout le monde ; rien n'est effacé, il réapparaît s'il est remis. Les règles des tables et des photos demandent la liste et l'âge.
  - Laissé de côté pour plus tard (relecture du serveur, 31/12) : le refus d'un défi, le pays donné avec l'âge (sans effet aujourd'hui), un groupe sans responsable après un effacement de compte depuis le tableau de bord, les jours gardés après avoir quitté un groupe.
- **Sécurité et compte (24/12)** : Vuthy valide V430 à V440, fait A13 à A15 ; les deux corrections sont en ligne depuis le 24/12, « Mot de passe oublié » et « Supprimer mon compte » sont en ligne depuis le 25/12 ; relancer `testcomptes.py` et `testrestaure.py` après la fusion.
- **Proposition du bloc 3, livraison B (03/12, à valider par Vuthy, rien d'exécuté)** — l'écran Progrès › Records a un onglet « Amis » (derniers records des amis, classement entre amis par exercice) **prêt mais caché** : il n'apparaît que si Amis est actif et qu'un ami partage un record (`friendRecords()` dans `dev/src/progres.js`). Il manque côté Amis :
  1. **un type de partage `record`** dans `fr_shares` : `title` = nom de l'exercice, `summary` = « 150 kg × 3 », `payload` = `{ exId, mt, type, w, r, sec, km, e1rm, date }` (`type` = le type du record depuis la correction du 03/12 au soir : `charge`, `one`, `aid`, `reps`, `volume`, `time` ou `dist`, affiché en clair « charge max », « reps max »… ; `e1rm` = score de la série : 1RM estimé, avec le poids du corps pour lesté / assisté, utilisé par la bascule « 1RM estimé » du classement ; `w` × `r` = la série, utilisée par « Charge max »). Si l'exercice n'existe pas chez l'ami qui lit (exercice perso, variante), Progrès affiche le `title` et prend `mt` du partage ; un `name` dans le payload serait aussi lu (relecture du 03/12) ;
  2. **un réglage « Partager mes records »** dans le profil Amis, ~~non par défaut~~ (**allumé dès qu'Amis est activé**, décidé le 05/12) ; quand il est allumé, chaque nouveau record (écran Records) est partagé ; il reste visible seulement par ceux qui voient déjà le profil (`fr_can_see` : amis, ou tout le monde si profil public) ;
  3. **le bouton 👏** (un tap par ami et par record, compteur visible par l'auteur) : nouvelle table `fr_cheers`.
  SQL proposé (à relire avec Vuthy avant de l'ajouter à `dev/schema.sql`) :
  ```sql
  alter table public.fr_shares drop constraint if exists fr_shares_kind_check;
  alter table public.fr_shares add constraint fr_shares_kind_check check (kind in ('workout', 'recipe', 'meal', 'diet', 'record'));
  alter table public.fr_profiles add column if not exists share_records boolean not null default false;
  grant select (share_records), insert (share_records), update (share_records) on public.fr_profiles to authenticated;
  create table if not exists public.fr_cheers (
    share_id uuid not null references public.fr_shares on delete cascade,
    user_id uuid not null default auth.uid() references auth.users on delete cascade,
    created_at timestamptz not null default now(),
    primary key (share_id, user_id));
  alter table public.fr_cheers enable row level security;
  create policy "fr bravos lecture" on public.fr_cheers for select to authenticated
    using (exists (select 1 from public.fr_shares s where s.id = share_id and public.fr_can_see(s.owner)));
  create policy "fr bravos donner" on public.fr_cheers for insert to authenticated
    with check (user_id = auth.uid() and exists (select 1 from public.fr_shares s where s.id = share_id and s.owner <> auth.uid() and public.fr_can_see(s.owner)));
  create policy "fr bravos retirer" on public.fr_cheers for delete to authenticated using (user_id = auth.uid());
  revoke all on public.fr_cheers from anon; grant select, insert, delete on public.fr_cheers to authenticated;
  ```
- Test réel sur Supabase après application du SQL.
- Plus tard (V4/V5) : multi-comptes complet (tout ce qui est propre à Vuthy devient réglage : programme, salle, aliments), serveur IA, ouverture au public.
- Journal de dev (« À faire ») : coller la clé Pollinations, installer l'app native iPhone + widget, positions des machines, Spotify, idées RP Hypertrophy/Liftosaur/décharge, récap de fin de séance, série validée auto, salle 3D par utilisateur, décor dips/presse, échauffement jambes, nom de la rotation à 90°.

## 11. Dépendances
- Muscu : copier une séance (remplacement d'exercice absent, `replacementsFor`), `saveWorkout`, `workouts`, `sessions`, `program`.
- Nutrition/Cuisine : `recipes`, `mealplan`, `makeEntry`, `updDay`, `targets()` (recalcul des portions), `recipeTotals`, `recipeAsFood`.
- Design : entrée Amis depuis Profil (Profil devient un onglet de Progrès dans `sec/design`).
- Photos des plats utilisées par Nutrition (`nutEntryRow`) et Cuisine.
- Supabase (`platform_pwa.js` : `auth`, `Sync`).

## 12. Astuces techniques
- Pollinations : CORS OK pour `https://crakizi.github.io` ; sans clé, l'origine localhost est bloquée (403).
- Tester les photos sans réseau : `page.route("https://gen.pollinations.ai/**", …)` qui renvoie une image locale.
- Build PWA : `python3 build.py --pwa` → `dev/dist/` (index.html, sw.js, version.json) ; publication (Coordination seulement) = copie à la racine puis push `main` ; vérif en ligne : `curl -s https://crakizi.github.io/muscu/index.html | grep -c <marqueur>` après ~40 s.
- Serveur de test à la racine du dépôt pour `/dev/dist/index.html` : `python3 -m http.server 8765` depuis `/home/claude/muscu`.
- SQL testé dans un Postgres 16 jetable local (avec `auth.uid()` simulé).
- Navigateur intégré (remote-devices Claude_Browser) : séparé du Chrome/Safari de Vuthy ; Cmd+Maj+B pour l'afficher.
