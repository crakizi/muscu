# Liste de contrôle de la sécurité

_Au 24/12/2026. ✅ = fait, avec la preuve. « Fait » ne veut pas dire « en ligne » : la branche est écrite. Règles : `securite.md`. À mettre à jour à chaque changement qui touche la sécurité._

## ✅ Fait
| Quoi | Preuve | Où |
|---|---|---|
| Chaque compte garde ses données sur l'appareil | `testcomptes.py` | En ligne (24/12) |
| Une fausse sauvegarde ne peut rien exécuter | `testrestaure.py` | En ligne (24/12) |
| Chaque compte ne lit que ses documents (RLS) | `testbase.mjs` ; réglage relu sur le serveur le 24/12 | En ligne |
| Aucune clé secrète dans le dépôt (recherche du 24/12 sur les fichiers actuels, pas sur tout l'historique) | règle 1 | — |
| Le contexte envoyé à l'IA vient du profil de chacun | `testcontexte.py` | en ligne (25/12) |
| Photos de repas réencodées avant l'envoi (EXIF et GPS partent avec) | `shrinkImage`, `core.js` (lu, pas testé) | En ligne |
| La page n'accepte que notre script et nos services | `testcsp.py` | en ligne (25/12) |
| « Se déconnecter » ferme aussi la session sur le serveur ; « de tous mes appareils » | `testcomptes.py` partie 3 | en ligne (25/12) |
| Une note refusée par le serveur reste sur l'appareil, et c'est dit | `testcomptes.py` partie 3 | en ligne (25/12) |
| Une sauvegarde ne change jamais les clés et ne rouvre pas une vieille séance ; appareil plein : rien n'est changé | `testrelecture.py` | en ligne (25/12) |
| Textes tapés : longueur limitée et caractères invisibles retirés avant l'IA ; réponse incomplète de l'IA sans danger pour l'écran Plan | `testrelecture.py` | en ligne (25/12) |
| Connexion renouvelée une seule fois à la fois | `testrelecture.py` | en ligne (25/12) |
| Lien « Mot de passe oublié » ouvert sur un grand écran : lu une seule fois, dans le téléphone affiché | `testmoncompte.py` | en ligne (25/12) |
| Taille d'une sauvegarde limitée à 30 Mo | `donnees.js`, `mobile/src/data/files.ts` | en ligne (25/12) |
| Tout ce qui vient d'un ami est nettoyé ; photos d'amis : bon dossier, vraie image, 2 Mo au plus ; actions en attente rangées par compte | `testamisfiltre.py` | `claude/securite-amis` |
| « Mot de passe oublié » : même message que l'adresse existe ou non | `testmoncompte.py` | en ligne (25/12) |

## 🟠 Avant d'ouvrir les inscriptions
**Attend l'accord de Vuthy** (rien n'est appliqué ; un oui par ligne)
- [x] Droits de la base resserrés : `dev/migrations/2026-12-24-1-droits.sql`, **appliqué le 25/12** avec l'accord de Vuthy et contrôlé
- [x] Place par compte limitée : `dev/migrations/2026-12-24-2-limites.sql`, **appliqué le 25/12** avec l'accord de Vuthy et contrôlé
- [x] Dépôt de la musique fermé : `dev/migrations/2026-12-24-3-musique.sql`, **appliqué le 25/12** avec l'accord de Vuthy et contrôlé
- [x] « Supprimer mon compte » : `dev/supprimer-compte.sql`, **appliqué le 25/12** avec l'accord de Vuthy et contrôlé
- [ ] Essai en vrai de « Supprimer mon compte » et de la synchro avec un compte d'essai créé par Vuthy (A15)
- [ ] Adresse de retour des e-mails (A13) et service d'envoi, avec SPF, DKIM, DMARC, sans suivi des clics (A14)

**À coder, après le choix des maquettes**
- [ ] Date de naissance à l'inscription, enregistrée côté serveur ; moins de 13 ans refusés (Q86)
- [ ] Accord d'un parent sous l'âge du pays, avec preuve ; table des pays revérifiée dans la loi de chacun, modifiable sans nouvelle version (choisi le 25/12 : lien, puis confirmation le lendemain ; il faut le service d'e-mails, A14)
- [x] Accord avant tout envoi à l'IA, demandé une fois à l'inscription, enregistré, retirable dans Profil (`moncompte.js`, `testmoncompte.py` ; en ligne le 25/12)
- [ ] Politique de confidentialité en ligne, qui nomme le service d'analyse, et son adresse dans `ACCORD.url` : **avant d'ouvrir les inscriptions**
- [ ] Accord vérifié aussi côté serveur, quand l'IA passera par lui ; sans compte, la clé personnelle n'est pas concernée par l'accord
- [ ] Amis : 16 ans minimum (ou l'âge du pays s'il est plus haut), date de naissance à l'activation, contrôle sur le serveur ; recherche sans le prénom (décidé le 31/12)
- [ ] IA cachée et refusée côté serveur avant 18 ans
- [ ] Moins de 18 ans : même appli, sans objectif « perdre du poids » ni calories réduites, et une ligne « Tu as 17 ans ? Corriger » à l'inscription (décidé le 31/12, à revoir avant l'ouverture au public ; à coder avec la date de naissance)
- [ ] Moins de 18 ans : poids caché par défaut dans les partages (à valider, V446)
- [ ] Cycle (option, éteinte au départ) : les dates restent sur le téléphone ; ni base en ligne, ni IA, ni amis, ni statistiques ; un test le vérifie (décidé le 31/12)

- [ ] Compte obligatoire (décidé le 25/12) : pas d'usage sans connexion ; une fois connecté, l'app marche toujours sans internet ; les notes déjà prises sans compte vont dans le compte créé
- [ ] Compte de démonstration pour l'équipe de vérification d'Apple (règle 2.1), et raisons du compte à écrire dans la fiche (synchro, amis ; règle 5.1.1(v))

**À faire sur le serveur**
- [ ] IA derrière une Edge Function : abonnement, âge, quota, fréquence, modèle fixe (règle 21), `safetySettings` (règle 22)
- [ ] Offre payante de Gemini (l'offre gratuite peut réutiliser les envois), projet Google Cloud de production, clé limitée à l'API Gemini, alertes de budget et plafond qui coupe
- [ ] Mention claire que c'est une IA, images générées marquées, bouton « Signaler »
- [ ] Amis : signaler et bloquer ; les fonctions aux pleins pouvoirs d'Amis sont dans la partie exposée (fermées aux visiteurs, elles vérifient le compte) : les ranger dans le schéma privé (règle 8)
- [ ] Sauvegarde externe chiffrée de la base, et une restauration **essayée**
- [ ] Fiche incident : qui prévenir, dans quel ordre, CNIL sous 72 h

**Comptes de Vuthy : c'est lui qui le fait** (A19). Double authentification par application ou clé, jamais par SMS ; codes de secours gardés hors ligne.
- [ ] GitHub · [ ] Supabase · [ ] Google · [ ] Expo · plus tard : [ ] Apple · [ ] Google Play

**Réglages GitHub, gratuits sur un dépôt public : Vuthy valide** (A20)
- [ ] Analyse des secrets (*Secret scanning*) · [ ] Blocage à l'envoi (*Push protection*) · [ ] *Dependabot alerts* · [ ] CodeQL · [ ] Protection de `main` (pas d'envoi forcé ni de suppression)

## 🔵 Avant l'App Store
- [ ] Compte Apple Developer (payant : Vuthy décide)
- [ ] Politique de confidentialité et conditions publiques (brouillons du 24/12 à relire par Vuthy, puis par un juriste ; ensuite anglais, espagnol, allemand et italien)
- [ ] Compte de démo permanent et notes pour la revue d'Apple
- [ ] Phrases de permission : appareil photo et photos ✅ (`mobile/app.json`) ; Santé et notifications à écrire
- [ ] Vraies captures d'écran ; étiquettes de confidentialité exactes ; **âge de la fiche = 13 ans et plus, pareil que dans l'app**
- [ ] Signaux d'âge d'Apple (Declared Age Range) et de Google (Play Age Signals)
- [ ] Jetons dans `expo-secure-store` avant d'allumer la synchro native ; `android.allowBackup = false` (règle 24)
- [ ] Supprimer son compte quand on s'est inscrit avec Apple : révoquer aussi la connexion Apple
- [ ] Aucun nom de maladie dans les diètes (décision du 24/12) ; aucun aujourd'hui dans le code, à revérifier quand les diètes seront faites
- [ ] `/.well-known/security.txt` (adresse pour signaler une faille ; demande une adresse à nous)

## 🔁 Après la sortie
_Suivi par la conversation « Sécurité ». **Rythme proposé, à valider par Vuthy** : rien n'est programmé, aucun service n'est activé._

| Quand | Contrôle | Bon signe |
|---|---|---|
| Avant chaque mise à jour de l'app | Relire ce qui change dans la base, la connexion, l'IA, les paiements, les partages et les fichiers (`securite.md`) ; lancer les tests de sécurité (`domaines/tests.md`) ; chercher une clé ou une donnée personnelle dans ce qui part ; étiquettes de confidentialité toujours exactes | tests verts, aucune clé trouvée |
| Chaque semaine | Alertes de Supabase (*Security Advisor*) et de GitHub ; place utilisée, échecs de connexion, dépenses de l'IA ; signalements reçus | aucune alerte non expliquée |
| Chaque mois | Failles connues des dépendances (`npm audit`, bibliothèques web de `build.py`) ; tables et droits du serveur comparés à `schema.sql` ; sauvegarde externe présente et récente | aucun écart |
| Tous les 3 mois | **Restaurer** une sauvegarde sur une base d'essai et compter les documents ; essayer « Supprimer mon compte » et « Mot de passe oublié » avec un compte d'essai ; revoir qui a accès aux comptes | la restauration marche, le compte d'essai disparaît |
| Tous les 6 mois | Renouveler les clés secrètes du serveur (IA, e-mails, paiements) ; relire la politique de confidentialité, les âges par pays et les règles d'Apple et de Google ; double authentification et codes de secours | anciennes clés refusées |
| Tout de suite | Clé vue en public, téléphone ou ordinateur perdu, départ de quelqu'un qui a un accès, alerte grave d'un fournisseur | voir « En cas d'incident » |

**En cas d'incident**
1. **Arrêter** : couper la fonction touchée ou révoquer la clé chez le fournisseur. L'effacer du code ne suffit pas.
2. **Garder les traces** : date, heure, journaux, ce qui a été vu. Ne rien effacer.
3. **Mesurer** : quelles données, combien de personnes, depuis quand.
4. **Prévenir** : Vuthy tout de suite. Si des données personnelles sont touchées, la CNIL dans les 72 h, sauf si le risque pour les personnes est improbable ; les personnes elles-mêmes si le risque est élevé. À confirmer avec un juriste.
5. **Corriger**, avec un test qui échoue avant et passe après, puis publier dès que c'est vérifié par un autre agent, et le dire à Vuthy tout de suite. La vraie base de données demande toujours son oui.
6. **Noter** la leçon dans `erreurs-a-ne-plus-faire.md`, sans détail exploitable ; le reste dans le suivi privé.

## ⚪ Plus tard
- [ ] three.js : r147 → version actuelle, sur une branche à part (couleurs, chargement en module, tests 3D)
- [ ] `react-native-svg` : les 2 alertes hautes touchent une partie qu'on n'utilise pas (`react-native-svg/css`) ; mise à jour quand l'auteur publie la correction
- [ ] Paquets installés mais jamais importés, à retirer après un essai de l'app iPhone, avec l'accord de Vuthy : `expo-device`, `expo-glass-effect`, `expo-system-ui`, `expo-web-browser`, `react-native-web`, `react-dom`
- [ ] Surveillance sans données personnelles (règle 32)
- [ ] Questions ouvertes : Q88 (hébergement), Q89 (pause de la base), Q90 (parrainage), Q91 (signature des mises à jour)

## Pas vérifié
- La règle de sécurité de la page sur un vrai iPhone (testée dans Chrome seulement).
- Les fichiers de base de données : essayés sur une copie locale de Postgres, jamais sur le vrai serveur.
