# Stats du jour — conception courte (05/12/2026)

Demande de la Coordination (maquette S2 « Une seule carte » + « Écran Voir plus », artifact `5hh8KVpA24G7dHbNsc1E5u`). Maquettes faites dans la vraie app et montrées à Vuthy le 05/12 (`.private/propositions/2026-12-05-stats-du-jour-*.png`) ; **choix de Vuthy : A, la carte garde ses 3 cases quand aucun pas n'est noté.**

## Pourquoi
Voir d'un coup d'œil ses pas, ce qu'on a brûlé et sa séance, sans que ces calories gonflent ce qu'on peut manger (règle MacroFactor : la dépense réelle est rattrapée par l'ajustement du lundi, d'après le poids et ce qu'on mange).

## Ce qu'on fait
1. **Accueil** : sous la carte des calories (avant « à finir vite »), titre « Stats du jour » + « Voir plus › », une carte blanche à 3 cases avec une barre chacune :
   - 👣 pas « / 10 000 » (barre = pas / 10 000) ; « — » si rien n'est noté ;
   - 🔥 kcal brûlées (barre = brûlées / dépense de la semaine `targets().tdee`) ;
   - 🏋️ minutes de séance : séances terminées du jour (barre pleine), en cours (minutes / durée habituelle `homeNextSession().min`, sinon 60), prévue pas faite « 0 · min · séance / ~55 », sport noté sans séance « 90 · min · sport », jour sans séance « Repos · aujourd'hui ».
   - Dessous, une ligne : « Depuis Santé · il y a 5 min », « Pas saisis à la main », ou sans rien un seul lien « ＋ Ajouter mes pas » (ouvre « Suivi du jour » sur aujourd'hui).
2. **Écran « Voir plus »** (sous-écran de l'Accueil, en-tête ‹) : Jour / Semaine / Mois.
   - Carte foncée Nutrition (`--nut-deep`) des pas : Jour = lundi → dimanche (aujourd'hui en blanc) + « moyenne N / jour » ; Semaine = 6 dernières semaines (moyenne par jour) ; Mois = 6 derniers mois.
   - Carte « Calories brûlées » : Jour = aujourd'hui ; Semaine = moyenne des 7 derniers jours finis ; Mois = des 30 derniers. Lignes : Ton corps au repos · Pas · Séance(s) · Sport (s'il y en a) · Total, ou avec la montre : Ton corps au repos · Activité de la montre · Total.
   - Carte « Ta dépense de la semaine ≈ X kcal / jour » (`targets().tdee`) avec le texte selon le cas (ajustement du lundi, estimation de départ, objectif manuel, ajustement coupé) et « Les calories brûlées ne s'ajoutent pas à ce que tu peux manger ».
   - La source en bas.
3. **Profil** : carte « Santé » sous « Mes infos », « Connecter Santé » avec un interrupteur grisé et « bientôt ».

## Le calcul (un seul endroit : `dev/src/activite.js`)
- **Source** `actSource(k)` : Santé si le jour a `health` (pont Apple Santé de l'ancienne app native, plus tard Santé / Health Connect par Expo), sinon pas notés à la main, sinon rien.
- **Base** = métabolisme de repos Mifflin-St Jeor (`bmr(profile(), latestWeight())`) × part de la journée écoulée (aujourd'hui) ; journée entière pour un jour fini.
- **Avec la montre** (`health.active > 0`) : base + 0,85 × kcal actives (les montres surestiment, on retire 15 %) ; pas, séance et sport ne s'ajoutent pas (déjà comptés par la montre).
- **Sinon** : base + pas × 0,04 × poids / 70 + séances terminées (`workoutKcal`, le calcul déjà affiché à la fin d'une séance : seulement le surplus au-dessus du repos) + sport noté (`acts[].kcal`).
- **Jamais ajouté à la cible** : `targets()` et `dayTargets()` ne changent pas.
- **Ajout du 05/12, digestion (choix 2 de Vuthy)** : + 10 % de ce qu'on doit manger ce jour-là (`tDay(k).kcal`) × la même part de la journée, dans les deux cas (montre ou pas). L'écran la range dans la ligne « Ton corps au repos » avec en petit dessous « digestion comprise : N kcal » ; plus de phrase « Sans la digestion ».

## Approches envisagées
- **Une seule carte à 3 cases (retenue, S2)** : tout visible, rien à faire glisser.
- Cartes séparées ou carrousel : plus de place, plus de gestes ; écartées par la maquette S2.
- Ajouter les calories brûlées à la cible (« manger ce qu'on brûle ») : écarté (règle MacroFactor de la demande).

## Choix faits par la session (à valider)
- Séance comptée avec `workoutKcal` (Scott 2014, net) plutôt que « MET 5 × poids × heures » de la demande, pour avoir le même chiffre que l'écran de fin de séance et ne pas compter deux fois le repos.
- Le sport noté (foot, padel) s'ajoute aux calories brûlées sans montre.
- « Stats du jour » passe entre les calories et « à finir vite ».
- Semaine = 6 semaines, Mois = 6 mois ; moyennes Semaine / Mois sur les 7 / 30 derniers jours finis.

## Hors champ
- Brancher Santé / Health Connect (app Expo) : noté dans la feuille de route ; `activite.js` est l'endroit où cette source arrivera.
- Changer la cible des premières semaines (« base + activité moyenne ») : proposition envoyée à Nutrition, c'est son domaine.

## Fichiers
- Nouveau `dev/src/activite.js` (+ 1 nom dans la liste de `dev/build.py`).
- `dev/src/accueil.js` (carte, sous-écran, actions), partie Accueil de `dev/src/theme.css`.
- `dev/src/ui.js` : 1 ligne dans `viewProfile` pour la carte Santé (signalée dans ETAT).
- Tests `dev/teststats.py`.
