# Fiche exercice dans la séance : vignette, mannequin qui clignote, variantes — design

_28/11/2026 · domaine Muscu · branche `sec/mobile` · décidé avec Vuthy (questions du 28/11)._

## Pourquoi
Les idées de départ de Vuthy (`.private/projet/mes-idees.md` : animation de l'exercice, corps 3D qui clignote, fiche exercice) existent dans l'app web mais pas dans l'écran Séance de l'app iPhone. Liftin' montre l'image de l'exercice en haut de la carte ; on veut l'équivalent, en mieux : la fiche montre le **mannequin animé dont les muscles qui travaillent clignotent**, ce qu'aucune app concurrente ne fait.

## Ce qui est décidé (par Vuthy)
1. **Carte d'exercice non terminé** : vignette **fixe** = photo de départ (free-exercise-db) à gauche du nom. Rien d'autre de visible en plus. Exercice terminé : ligne repliée actuelle, sans vignette.
2. **Tap sur la vignette ou le nom** → feuille du bas, dans cet ordre : (1) mannequin animé, muscles qui clignotent en rouge ; (2) « Ciblé : … · Aussi : … » ; (3) variantes poids libre / machine / poulie avec la phrase de ce qu'elles changent + bouton « Prendre » + case « Garder pour mes prochaines séances » (décochée = aujourd'hui seulement) ; (4) « Bien le faire » replié.
3. **Toutes les variantes se prennent** (141). Les 112 qui ne sont qu'une phrase deviennent, la première fois, un vrai exercice (mêmes muscles, même mannequin que l'exercice d'origine, photo si elle existe) avec **son propre historique**.
4. **Nouvelle variante** : elle reprend ses propres dernières charges, sinon le conseil de départ ; jamais la charge de l'ancien exercice.
5. **Séries déjà faites** quand on change de variante : elles restent sur l'ancien exercice (historique, records), jamais effacées ni déplacées ; l'ancien passe « terminé » ; la variante s'ajoute juste en dessous. Confirmation courte avant : « Tes N séries de [ancien] restent notées. On continue avec [variante] ? » (Continuer / Annuler). Aucune série faite : la variante remplace l'exercice, sans question.
6. **« Garder pour mes prochaines séances »** ne change que le programme, pas la séance commencée.
7. **Hors ligne** : le mannequin marche sans internet ; si la photo de la vignette ne charge pas, silhouette neutre.
8. **Ajustements acceptés (règle n°4)** : l'animation passe de la carte à la fiche (carte = photo fixe) ; les photos début/fin du mouvement vont dans « Bien le faire » (replié) ; la **portion précise clignote le plus fort**, les autres muscles principaux clignotent en rouge, les secondaires en rouge pâle, plus doucement.
9. Design : design system (`mobile/src/theme.ts`, univers muscu Black Cherry, formes Liftin'), jetons uniquement, clair et sombre. Même comportement dans l'app web (même moteur) ; la carte web **garde** sa miniature corps 3D (rien n'est retiré).

## Approches (choix technique de la Coordination, Vuthy a laissé le « comment »)
- **Retenue — visionneuse 3D locale** : une petite page `viewer.html` générée par `dev/build.py --viewer` à partir des **mêmes fichiers** que le web (`scene3d.js`, `body3d.js`, `anim.js`, Three.js) + le modèle `anatomy/body2.bin`, embarquée dans l'app iPhone et affichée dans une vue web au sein de la feuille native. Hors ligne, un seul code pour le mannequin.
- Écartée — réécrire le mannequin en natif (expo-gl) : ~400 lignes dupliquées, deux versions à maintenir.
- Écartée — ouvrir la fiche du site : pas hors ligne, pas une vraie feuille iPhone.

## Comment (décisions de la Coordination)
- **Moteur (web, `dev/src`)** : `takeVar(i, variante, garder)` dans `program.js` ; variante sans exercice → exercice perso `v_<parent>_<slug>` dans `program.customEx` (`{ id, name, cat, prim, sec, focus, parent, img }`, muscles copiés du parent) ; `animFor` et la photo remontent au parent ; `exVariants(id)` donne la liste (celle du parent pour une variante créée, + la version de départ). « Garder » remplace l'exercice dans `program.templates[nom de la séance]`.
- **Clignotement** (`body3d.js`) : option `work` de `bodyMount` / `bodyPaint` : focus ≈ pulsation forte, autres principaux moyenne, secondaires rouge pâle faible ; la vue Récupération n'est pas touchée.
- **Visionneuse** : `dev/src/viewer.js` (petite colle : reçoit `{ prim, sec, focus, pat, view, dark, colors }` par l'adresse ou un message, monte `bodyMount`), chargement du modèle par XHR quand la page est en `file://`.
- **App iPhone** : feuille = route Expo Router `/exercice` en `formSheet` (moitié d'écran puis plein écran) ; vue web locale (fichiers copiés au premier lancement dans le dossier de l'app) ; vignette `expo-image` en cache disque, silhouette (symbole iOS) si erreur ; données via le pont (`call('exSheet', i)`, `call('takeVar', …)`).
- **App web** : fiche réordonnée (mannequin d'abord, photos dans « Bien le faire », bouton « Prendre » sur toutes les variantes + case « Garder »), mêmes règles de séries ; reps visées, note, refus, monter, retirer restent sous « Bien le faire ».

## Hors champ
Refus d'exercice, disques, calories par série, séance fantôme dans l'app iPhone (liste « ce qui manque » de `docs/ETAT.md`). Phase concentrique/excentrique affichée sur le mannequin : web seulement.

## Vérification
`dev/testvariante.py` (moteur : remplacer, ajouter dessous, garder, historique propre, pas de recopie de charge) ; tests existants ; visionneuse testée dans Chrome (clignotement mesuré) puis dans le simulateur iPhone (clair, sombre, mode avion) ; vidéo du mannequin.
