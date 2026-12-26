---
name: comparer-aux-concurrents
description: Compare une fonction de l'app à ce que font les applis déjà analysées, toujours avec le même tableau (qui la fait et comment, ce que disent les avis, ce que personne ne fait bien, notre version). À utiliser AVANT de concevoir ou de modifier n'importe quelle fonction ou n'importe quel écran, avant toute maquette et avant tout code, et quand Vuthy demande « comment font les autres ».
---
# Comparer une fonction aux concurrents

Le dépôt est **public**. Cette skill contient seulement la méthode et les chemins. Aucun nom d'appli, aucun chiffre d'avis, aucune capture d'une autre appli ne va dans un fichier suivi par git (code, `docs/`, message de commit). Les résultats vont dans `.private/analyses/concurrents/comparaisons/`.

Les sources sont privées, sur le Mac de Vuthy, dans le dossier principal `~/Applications/Muscu-projet/.private/` (pas dans les worktrees). Si ce dossier est absent : s'arrêter et le dire, ne rien écrire de mémoire.

## 1. Cadrer
- Nommer **une** fonction, en une phrase : ce que la personne veut faire, sur quel écran. Une demande large (« refaire la séance ») = plusieurs comparaisons.
- Si `.private/analyses/concurrents/comparaisons/<fonction>.md` existe déjà, le lire et le compléter au lieu de recommencer.
- Lire `docs/questions-tranchees.md` (ne pas rouvrir ce qui est décidé), `docs/questions-ouvertes.md`, `docs/erreurs-a-ne-plus-faire.md` et `.private/projet/mes-idees.md` : chercher ce que Vuthy a déjà dit de cette fonction.

## 2. Trouver les sources
0. **La carte du domaine** : `.private/cartes/<domaine>.md`, qui donne les chemins exacts. N'ouvrir que les fichiers utiles à la fonction.
1. **L'index** : `.private/analyses/concurrents/references-concurrents.md`, section de la fonction : partie de la base, fiches, captures et avis par appli.
2. **Le détail**, depuis `~/Applications/Muscu-projet` (environ 1 min) :
   ```
   python3 -I .private/outils/concurrents/index_concurrents.py --liste
   python3 -I .private/outils/concurrents/index_concurrents.py --fonction "<nom>" --avis 60
   python3 -I .private/outils/concurrents/index_concurrents.py --mots "mot1|mot2" --avis 60
   ```
   `--appli <nom>` limite à une appli. Fonction absente de l'index : `--mots`, puis l'ajouter au script et relancer `--index`.
3. **La base complète** : `.private/analyses/concurrents/BASE-COMPLETE-analyses.md`, aux lignes données par l'index (ne jamais la lire en entier).
4. **Les analyses par appli** : `.private/analyses/concurrents/revue-complete/`, `.private/analyses/concurrents/analyses-2026-11-28/`, et les autres fiches citées.
5. **Les avis** : `.private/analyses/concurrents/BASE-COMPLETE-annexe-avis.md` (synthèse) et les textes donnés par le script.
6. **Les Sheets** (exercices, programmes, diètes, aliments) seulement si la fonction porte sur ce contenu.

## 3. Lire et vérifier (obligatoire)
- Lire les passages cités, pas seulement leurs titres.
- **Ouvrir** au moins une capture pour chaque appli décrite en détail. On ne décrit jamais un écran qu'on n'a pas vu ou lu dans une fiche. Écran non vu = écrire « non vu ». Pour aller vite, assembler 6 captures côte à côte dans une seule image temporaire, hors du dépôt.
- **Avis** : le script compte des mots, pas des opinions. Lire au moins 40 textes, dont tous ceux à 1-2 étoiles s'il y en a moins de 40, retirer les hors sujet et classer par plainte et par compliment.
- Donner toujours deux nombres distincts : les avis **trouvés par mots-clés** (approximatif) et les avis **lus**. Compter les avis par script avec une recherche précise quand on veut un nombre sur l'ensemble, et le dire.
- **Mesurer la part de vrais** : pour chaque plainte, lire 15 à 30 extraits et écrire « 28 vrais sur 30 ». Moins de la moitié de vrais = resserrer les mots et recommencer. (Exemple vu : « registrar » ramenait des aliments enregistrés, pas des inscriptions.)
- Ne pas comparer les nombres bruts entre applis : elles n'ont pas le même nombre d'avis relevés. Comparer des pourcentages.
- Dater ce qui peut changer (prix, écran).

## 4. Écrire le résultat, toujours avec ce modèle
Fichier `.private/analyses/concurrents/comparaisons/<fonction>.md` :

```
# <Fonction> — comparaison aux concurrents
_Date · question posée · sources : N fiches lues, N captures ouvertes, N avis trouvés, N avis lus_

## En bref (5 lignes au plus)

## 1. Qui fait cette fonction, et comment
| Appli | Écrans et étapes | Ce qui est bien | Ce qui gêne | Captures qu'on a |
(les applis qui ne l'ont pas : une seule ligne à la fin ; les « non vu » aussi)

## 2. Ce que disent les avis
| Plainte ou compliment | Avis trouvés | Vrais dans l'échantillon lu | Applis les plus touchées (et en %) | Exemple court, résumé |
(plaintes d'abord, puis compliments ; du plus au moins fréquent)

## 3. Ce que personne ne fait bien
(3 à 5 points, chacun appuyé sur le tableau 1 ou 2)

## 4. Notre version
| Élément | Idée venue de | Ce qu'on améliore | Ce qu'on retire pour rester simple |
- Aujourd'hui chez nous : …
- Déjà décidé par Vuthy : … (avec la date)
- Avis de Claude : … (une recommandation claire)
- Questions pour Vuthy : … (2 ou 3 au plus)

## 5. Limites
(non vu, avis peu nombreux, doutes)
```

## 5. Après
- Ajouter la nouvelle comparaison dans la ou les cartes concernées (`.private/cartes/`), le jour même.
- La partie 4 respecte les 3 règles de `CLAUDE.md` : un écran = un but, 2 ou 3 actions visibles. On ne copie ni textes, ni images, ni style exact.
- Montrer à Vuthy en français simple : le tableau court, les captures des autres, 2 ou 3 options en maquettes, puis l'avis de Claude. Pas de code avant son choix.
- Ajouter ses questions dans `docs/questions-ouvertes.md` **sans nom d'appli** ; quand il décide, les déplacer dans `docs/questions-tranchees.md`.
- Dans le rapport, dire combien de captures et d'avis ont vraiment été lus.
