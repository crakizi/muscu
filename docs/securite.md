# Sécurité — les règles à garder pour toujours

_Demandées par Vuthy le 24/12/2026. À lire **avant** toute modification de la base, de la connexion, de l'IA, des paiements, des partages ou des fichiers. Où on en est : `checklist-securite.md`. Fichier public : aucun secret, aucun détail de faille (ces détails vont dans `.private/securite/`)._

**Trois mots pour notre code**
- « HTML brut » = `innerHTML`, `insertAdjacentHTML` et tout gabarit `${…}` sans `esc()`.
- « L'appli » = la version web (`dev/src/`) et l'app iPhone (`mobile/`).
- « Edge Function » = du code qui tourne chez Supabase, pas dans l'appli. On n'en a encore aucune.

## Secrets
1. Le dépôt est PUBLIC. N'écris, n'affiche et ne committe jamais de clé, jeton, mot de passe ni donnée personnelle réelle.
2. Côté client, seules l'URL Supabase et la clé publique (`anon` / `sb_publishable_`) sont permises. Toute variable `EXPO_PUBLIC_` est publique. Jamais de `sb_secret_` / `service_role`, de clé Gemini ou Pollinations du projet, de clé Stripe (`sk_`, `whsec_`) ou RevenueCat secrète dans l'appli, `app.json` ou `eas.json`.
3. Les secrets du projet ne vivent que dans les secrets des Edge Functions. Ne lis ni ne modifie les fichiers `.env*` sans demande explicite.
4. Une clé publiée doit être révoquée et remplacée chez le fournisseur ; la supprimer du code ne suffit pas.

## Supabase
5. Chaque `CREATE TABLE` est suivi, dans la même migration, de `ENABLE ROW LEVEL SECURITY`, `REVOKE ALL FROM anon`, et de politiques séparées SELECT / INSERT / UPDATE / DELETE en `TO authenticated` avec `(select auth.uid()) = user_id` (USING et WITH CHECK). Toute table installée sur le serveur figure dans `dev/schema.sql` ou dans `dev/migrations/`.
6. Jamais `USING (true)`, `WITH CHECK (true)` ni `OR auth.uid() IS NULL` sur des données d'utilisateurs.
7. Jamais `user_metadata` pour un rôle, un abonnement ou un crédit. Les colonnes d'abonnement, de quota IA, de parrainage et de rôle ne sont jamais modifiables par `anon` ou `authenticated`.
8. Toute vue en `WITH (security_invoker = true)`. Toute fonction avec `SET search_path = ''` ; les `SECURITY DEFINER` dans un schéma privé, sans `EXECUTE` pour `anon` sauf besoin écrit.
9. Tous les espaces de stockage de photos sont privés, avec taille maximale et types autorisés, chemins `{user_id}/{fichier}`, liens signés courts.
10. Taille et nombre de documents limités par compte, côté serveur.
11. Pour chaque nouvelle table ou Edge Function, un test prouve qu'un visiteur non connecté et un deuxième compte sont refusés (modèle : `dev/testbase.mjs`).
12. Jamais de commande destructive (`DROP`, `DELETE` sans `WHERE`, reset) ni de migration sur le vrai serveur sans l'accord explicite de Vuthy et une sauvegarde.

## Fonctions serveur et argent
13. `verify_jwt = true` par défaut. Ne le désactive jamais pour « réparer » une erreur 401 ; seuls les webhooks signés en sont dispensés.
14. L'identité vient du jeton vérifié (`auth.getUser`), jamais d'un `user_id`, `isPremium`, âge ou prix envoyé par l'appli.
15. Aucun droit (abonnement, crédit IA, code promo, récompense, accès selon l'âge) n'est décidé dans l'appli : toujours une Edge Function + Postgres.
16. Webhooks : signature vérifiée sur le corps brut, `event_id` UNIQUE, Sandbox refusé en production. Prix et paiements toujours vérifiés côté serveur.
17. Codes promo, parrainages, crédits : transaction atomique ; parrainage crédité seulement après un paiement confirmé, annulé si remboursement.
18. Requêtes SQL paramétrées seulement : jamais de texte d'utilisateur collé dans une requête.
19. CORS des Edge Functions limité à nos adresses (`crakizi.github.io` et l'appli), jamais « * » avec des identifiants. Si un jour la connexion passe par des cookies : HttpOnly, Secure, SameSite et une protection CSRF.
20. Aucune page ni route d'administration sans contrôle du rôle côté serveur.

## IA
21. À l'ouverture au public : tout appel à l'IA passe par une Edge Function authentifiée qui vérifie l'abonnement, l'âge (18 ans et plus) et le quota, limite la fréquence par compte, fixe `maxOutputTokens` et le modèle.
22. `safetySettings` explicites (harcèlement, haine, sexuel, dangereux). Consignes séparées des entrées de la personne, caractères invisibles retirés, chaque sortie validée (format strict, bornes numériques).
23. Jamais de nom, e-mail, identifiant, position GPS ou photo du corps dans une demande ; EXIF et GPS retirés des photos de repas ; jamais d'envoi à l'IA sans l'accord enregistré de la personne. Le contexte envoyé vient du profil de la personne (`iaCtx()`, `dev/src/iactx.js`), jamais d'un profil écrit dans le code. L'IA ne donne jamais de conseil médical et n'adapte jamais une diète à une maladie.

## Appli et web
24. iPhone : jetons dans `expo-secure-store` (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`, adaptateur au-delà de 2 048 octets), jamais `AsyncStorage` pour du sensible ; `android:allowBackup = false` ; au premier lancement après une réinstallation, effacer les jetons restés dans le trousseau.
25. HTTPS seulement (ni `NSAllowsArbitraryLoads` ni `usesCleartextTraffic`) ; connexion en PKCE, adresses de retour exactes, liens profonds vérifiés.
26. Chaque photo est réencodée (EXIF et GPS retirés) avant l'envoi. Profils et parcours GPS privés par défaut, départ et arrivée tronqués côté serveur.
27. Jamais de texte venu d'un utilisateur, d'une IA, d'Open Food Facts, d'un import, d'une sauvegarde ou d'un ami dans du HTML sans `esc()` ; `textContent` par défaut ; nombres et identifiants forcés à leur type à l'arrivée.
28. Taille et type de tout fichier importé ou restauré limités.
29. Messages neutres en connexion et en « mot de passe oublié » (ne jamais révéler si un e-mail existe) ; liens de réinitialisation courts (1 h au plus).
30. Mode debug, aperçus de développement et paramètres d'adresse de test inactifs en production.

## Journaux, surveillance et dépendances
31. Jamais de jeton, mot de passe, e-mail, lien signé, poids, douleur, cycle, photo ou GPS dans `console.log` ou un outil de suivi des plantages.
32. Repérer l'anormal sans données personnelles : échecs de connexion répétés, pics d'appels à l'IA ou de dépenses, refus RLS en série, et alerte à Vuthy.
33. Aucun nouveau paquet npm / Expo sans vérifier qu'il existe vraiment et qu'il est maintenu (les IA inventent des noms de paquets) ; retirer les paquets inutilisés ; jamais de correction forcée des failles des dépendances.
34. Pour toute modification de la base, de la connexion, des paiements, des partages ou des Edge Functions, explique à Vuthy en français simple ce qui pourrait être abusé, comment on a vérifié que la protection marche, et fais-la relire par Gemini (Neon), appelé par la Coordination ou la conversation « Sécurité ».

## Chez nous, en pratique

**La page web n'accepte que ce qui est prévu** (`dev/build.py`, test `dev/testcsp.py`)
- La page publiée porte une règle de sécurité (Content-Security-Policy) : un seul script, le nôtre, reconnu par son empreinte, et la liste des services autorisés.
- **Nouveau service externe** : ajouter son adresse dans `build.py`, sinon il est bloqué en silence. Ajouter aussi la ligne au test.
- **Jamais de `onclick=`, `onerror=` ni `style` posé par un script externe** : utiliser `data-act` (gestes), `data-imgko` (image qui manque), `data-nmore` (plus / moins).
- Essayer avec la règle : `python3 build.py --local --csp`.

**La base** (`dev/migrations/`, `dev/schema.sql`, test `dev/testbase.mjs`)
- `schema.sql` = l'état voulu, complet. `migrations/` = les étapes, avec « Appliqué ? » dans son `LISEZMOI.md`. Un fichier du dépôt n'est **pas** un fichier appliqué.
- Compte plein ou note trop grosse : le serveur répond 413, l'appli garde la note sur l'appareil et le dit. Une note refusée n'est jamais perdue.

**Ce qui vient d'un ami** passe par `frClean` (liste de ce qui est permis, branche `claude/securite-amis`). Nouveau champ partagé = l'ajouter à la liste et au test `testamisfiltre.py`.

**La musique (pas en service)** : quand on la branchera, la page de retour ne déposera que le code à usage unique ; le secret de vérification reste sur l'appareil, et la case de dépôt est ouverte par un compte connecté. Jamais de jeton déposé en clair.

**Âge et accord d'un parent** (décision du 24/12) : 13 ans minimum, date de naissance à l'inscription, accord d'un parent sous l'âge du pays (15 en France, 14 en Espagne, 16 quand on ne sait pas), IA à partir de 18 ans. L'âge est calculé sur le serveur.
