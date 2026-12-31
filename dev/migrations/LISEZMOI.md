# Corrections de la base de données

Chaque fichier est une correction à appliquer **une fois** sur Supabase, dans l'ordre. **Aucun n'est appliqué sans l'accord de Vuthy, donné pour ce fichier précis.** Tous peuvent être relancés sans danger et ne touchent à aucune donnée.

| Fichier | Ce qu'il fait, en une phrase | Appliqué ? |
|---|---|---|
| `2026-12-24-1-droits.sql` | Seule une personne connectée peut toucher à ses documents ; un visiteur n'a plus aucun droit. | **oui, le 25/12/2026** (migration `droits_documents`) |
| `2026-12-24-2-limites.sql` | Un compte ne peut pas remplir la base : taille et nombre de documents limités. | **oui, le 25/12/2026** (migration `limites_par_compte`) |
| `2026-12-24-3-musique.sql` | Ferme le dépôt utilisé par la connexion à Spotify, qui n'est pas en service. | **oui, le 25/12/2026** (migration `fermer_depot_musique`) |
| `../supprimer-compte.sql` | Permet à l'app d'effacer le compte de la personne qui le demande, et seulement le sien. | **oui, le 25/12/2026** (migration `supprimer_mon_compte`), puis la version qui refuse s'il reste des photos (migration `supprimer_mon_compte_photos`) |
| `../schema.sql`, partie AMIS | Tables, fonctions, limites et dossier privé des photos de la partie Amis. L'app en ligne ne s'en sert pas encore. | **oui, le 25/12/2026** (migration `amis_base`) |
| `2026-12-30-amis-communaute.sql` (aussi à la fin de `../schema.sql`) | Communauté (lot 3 du Profil) : code d'invitation à 6 lettres, nouveau code, mes jours (nombre de séances, repas notés oui/non), classement de la semaine entre amis, comparaison avec un ami, défis à deux. Lot D (31/12) : « qui peut voir » (`vis`, « tout le monde » refusé), jour local au début d'un défi. | **non** : à faire seulement avec l'accord de Vuthy, après avoir vérifié que la partie AMIS du 25/12 est bien installée |
| `2026-12-31-amis-groupes.sql` (aussi à la fin de `../schema.sql`) | Groupes (lot E du rangement) : créer, inviter (amis cochés, ou code et lien de 7 jours), rejoindre, responsables, quitter, supprimer ; se retrouver (jour, heure, séance, lieu écrit à la main, chaque semaine) ; phrases toutes prêtes ; défis du groupe ; notifications coupées par groupe. Aucun droit direct sur les tables. | **non** : à faire seulement avec l'accord de Vuthy, après `2026-12-30-amis-communaute.sql` |
| `2026-12-31-amis-repas.sql` (aussi à la fin de `../schema.sql`) | « On a mangé pareil » (lot D du rangement) : envoyer un plat noté à 1 à 5 amis avec la quantité de chacun ; l'ami l'ajoute à son journal ou dit non (celui qui envoie ne le sait pas) ; 7 jours sans envoi après un non, une notification par 24 h, 3 jours pour répondre, 20 envois par jour. Aucun droit direct sur la table. | **non** : à faire seulement avec l'accord du propriétaire du projet, après `2026-12-31-amis-groupes.sql` |
| `2026-12-31-amis-identifiants.sql` (aussi à la fin de `../schema.sql`) | Identifiant déjà pris : le serveur propose jusqu'à 3 identifiants libres du même début (lot D du rangement). Même compteur que « est-il libre ? ». | **non** : à faire seulement avec l'accord du propriétaire du projet, après `2026-12-31-amis-repas.sql` |

- `../schema.sql` est l'état complet voulu, avec ces corrections : pour une base neuve, lui seul suffit (puis `supprimer-compte.sql`).
- Test sur un Postgres jetable, jamais sur le vrai : `dev/testbase.mjs` (mode d'emploi en haut du fichier). Il part de l'état installé, montre le défaut, applique le fichier, puis vérifie.
