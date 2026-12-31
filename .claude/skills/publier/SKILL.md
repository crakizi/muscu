---
name: publier
description: Procédure de la Coordination pour fusionner des branches de domaine dans main et publier l'app en ligne (crakizi.github.io/muscu). À utiliser dès qu'un travail est fini, testé et vérifié par un autre agent (Vuthy, 28/12/2026 : ne plus attendre son « publie »).
---
# Publier (Coordination seulement)

1. **Sauvegarde** : noter le commit actuel de `main` (`git rev-parse --short origin/main`) dans le rapport, pour pouvoir revenir en arrière.
2. **Branche d'intégration** : `git checkout -B integ-<date> origin/main`, puis fusionner les branches prêtes **une par une** (`git merge --no-edit origin/sec/<domaine>`). En cas de conflit : garder les changements des deux côtés (CSS : concaténer les sections), relancer les tests.
3. **Tests complets** : `build.py --local`, `testscenarios.py` et les tests de chaque domaine fusionné. Ne pas publier si une vérification nouvelle échoue.
4. **Vérifier, puis montrer** : un autre agent que celui qui a codé refait les tests et compare aux maquettes. Un échec = pas de publication. Les captures vont à Vuthy sans attendre sa réponse ; il corrige après. Ce qui demande toujours son oui : `CLAUDE.md`, règle 3.
5. **Publier** : `git checkout main && git merge --no-edit integ-<date>`, puis dans `dev/` : `python3 build.py --pwa` (**pendant l'essai d'Amis : `AMIS_ESSAI=1 python3 build.py --pwa`** ; lire la dernière ligne « Amis : … » et `dev/dist/version.json` → `"amis"` doit valoir `essai` pendant l'essai, `normal` sinon, jamais `test`), copier `dev/dist/*` à la racine (`index.html`, `sw.js`, `version.json`), vérifier rapidement la version racine dans un navigateur (aucune erreur JS, onglets qui s'ouvrent), commit « Publication : … », `git push origin main`. Le verrou ouvre alors une demande : prévenir Vuthy juste avant qu'il devra cliquer sur « Autoriser ».
6. **Vérifier en ligne** : après ~1 min, `curl -s https://crakizi.github.io/muscu/version.json` doit renvoyer la nouvelle version.
7. **Tracer** : ajouter une entrée datée en haut de `docs/journal.md` (domaines publiés, nouveautés, commits) et mettre `docs/ETAT.md` à jour (fonctions en ligne, lignes des domaines publiés → « en ligne », bugs).
8. **Prévenir les domaines** : les branches `sec/*` doivent fusionner `origin/main` avant leur prochaine tâche (c'est écrit dans `docs/ETAT.md`).
9. Rappeler à Vuthy de fermer puis rouvrir l'app sur l'iPhone et le Mac pour récupérer la mise à jour.
10. **Revue de la mémoire** : lancer la skill `revue-memoire` (revue courte, sur ce qui vient d'être publié).
