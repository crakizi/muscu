---
name: revue-memoire
description: Revue de la mémoire du projet par l'agent « memoire » (contradictions, doublons, fichiers à ranger, vieilles questions, fausses règles, oublis de livraison), avec un rapport court pour Vuthy. À lancer chaque dimanche, après chaque « publie » de Vuthy, et quand il demande si tout est à jour ou bien rangé.
---
# Revue de la mémoire

Rien n'est supprimé, rien n'est décidé, rien ne va sur `main` sans le « publie » de Vuthy.

## 1. Quelle revue ?
- **Complète** : le dimanche, ou sur demande.
- **Courte** : après un « publie ». Seulement ce qui vient d'être publié : les oublis de livraison, les documents du domaine concerné, les questions que cette publication règle.

## 2. Préparer
1. Lire le dernier rapport de `~/Applications/Muscu-projet/.private/revues-memoire/`.
2. `git fetch`, puis travailler dans un worktree sur une branche `coord/revue-AAAA-MM-JJ` partie de `origin/main`. Jamais dans le dossier principal ni dans le worktree d'une autre session.
3. Lancer `python3 -I ~/Applications/Muscu-projet/.private/outils/memoire/controle.py --docs <worktree>` et garder le résultat dans un fichier temporaire.

## 3. Lancer l'agent « memoire »
- Revue courte : un seul agent.
- Revue complète : trois en même temps, **en lecture seule**, chacun sa partie : (a) les documents entre eux, les idées de Vuthy et les fausses règles ; (b) l'app comparée aux documents ; (c) les doublons, les fichiers perdus et les oublis de livraison.
- Donner à chacun le worktree, le résultat du script et le rapport précédent. Si l'agent « memoire » n'est pas dans la liste, prendre un agent général et lui faire lire `.claude/agents/memoire.md`.

## 4. Contrôler
- Rouvrir soi-même les deux sources de **chaque** contradiction avant de la mettre dans le rapport. Écarter les fausses et compter combien.
- Appliquer seulement ce que `.claude/agents/memoire.md` permet sans accord. Le reste devient une proposition.
- Nouvelle question pour Vuthy : l'ajouter aussi dans `docs/questions-ouvertes.md`, sans nom d'appli ni donnée personnelle.

## 5. Le rapport
Fichier `~/Applications/Muscu-projet/.private/revues-memoire/AAAA-MM-JJ.md` (une 2e revue le même jour : `AAAA-MM-JJ-2.md`). Deux pages au plus, en français simple, toujours avec ces parties :

```
# Revue de la mémoire — JJ/MM/AAAA (complète ou courte)
Chiffres : N contradictions · N doublons et fichiers à ranger · N questions de plus de 7 jours · N règles à confirmer · N mises à jour faites
## 1. Contradictions
| N° | Où | Ce qui ne va pas | Proposition |
## 2. Doublons et fichiers à ranger
| N° | Fichiers | Proposition |
## 3. Questions ouvertes depuis plus de 7 jours
Les 5 plus utiles d'abord, puis seulement les numéros des autres.
## 4. Règles à confirmer (5 au plus)
La règle, d'où elle vient, puis : A) garder partout · B) seulement pour <le cas d'origine> · C) l'enlever. Dire le choix conseillé.
## 5. Livraisons : ce qui a été oublié
## 6. Mis à jour automatiquement
## 7. Pas vérifié
```
Partie vide : écrire « Rien ».

## 6. Finir
- Commit des fichiers publics modifiés sur la branche de la revue, puis push de **cette branche** seulement.
- Dire à Vuthy les chiffres, les constats graves et **une seule** question à la fois. Après sa réponse : appliquer, puis noter la décision dans `docs/questions-tranchees.md`.
