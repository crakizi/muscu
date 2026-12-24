# Design system

_Référence pour toutes les sessions. Mis à jour le 27/11/2026 : design system 2 **intégré** sur la branche `sec/design-systeme` (actif par défaut), **en ligne depuis le 27/11/2026**._

## 0. Où en est-on ?
| Sujet | Statut |
|---|---|
| Formes façon **Liftin'** (cartes très arrondies, grands titres, police système, barre floutée) | ✅ Validé (26/11) — gardé dans le design system 2 |
| Palettes **Nutrition** (Deep Ocean), **Cuisine** (Warm Earth), **Progression** (Slate Blue) | ✅ Validées par Vuthy (26/11) |
| Palette **Musculation** : **Black Cherry (option 19)** | ✅ Choisie par Vuthy (26/11, « je choisi black cherry ») ; les 4 autres restent dans l'aperçu pour mémoire |
| **Identité commune** (accueil, barre d'onglets, profil, réglages) : **neutre + accents par univers** (« contextuel ») | ✅ Choisie par Vuthy (26/11, « Neutre + accents ») : surfaces neutres, l'onglet actif prend la couleur de son univers. Neutre seul et bleu pétrole écartés |
| **Intensité** : couleurs **affirmées** demandées (« pas assez prononcé ») d'après sa maquette : fonds bien teintés, grande carte profonde par univers, boutons pastel pleins à texte profond → style **C renforcé** | ✅ Direction validée (26/11) ; C est la valeur par défaut de l'aperçu. A et B restent comparables |
| Accent unique bleu `#1f6bff` (`sec/design-liftin`, choisi le 26/11 en journée) | ⚠️ Remplacé par les couleurs par univers ; le bleu du logo reste possible pour la marque (identité commune non tranchée) |
| **Écran Accueil** + barre à 5 onglets (Accueil · Nutrition · Cuisine · [Scanner] · Séance · Progrès) ; Coach et Profil en icônes en haut de l'accueil | ✅ Accueil validé par Vuthy (26/11, « Oui, l'accueil ») ; barre d'onglets validée aussi (27/11, « Oui, elle me va »), avec « Nutrition » à la place de « Aujourd'hui » |
| Personnalisation par l'utilisateur (mode, palette muscu, intensité) | 🧩 Architecture prête, **pas** dans les réglages avant validation |

## 0b. Format téléphone (27/11, demande de Vuthy)
Sur grand écran (Mac, navigateur d'ordinateur, iPad : largeur ≥ 700 px), l'app s'affiche dans un **iPhone simulé** 390 × 844 (cadre, îlot, barre d'état avec l'heure, barre du bas), mis à l'échelle pour tenir dans la fenêtre. `dev/src/phone.js` : la page devient un « support » (classe `phone-host`) qui ne lance pas l'app et contient un cadre `?inphone=1` (classe `in-phone`) où tourne la seule vraie app. Pas de cadre sur téléphone, dans l'app iPhone (pont Santé), avec `?ds` (aperçu), au retour Spotify (`?code=`) ou avec `?nophone=1` (lien « Ouvrir en grand » sous le téléphone). Le thème clair/sombre du support suit celui de l'app. Le support ne vérifie pas les mises à jour : l'app du cadre le fait et recharge **toute la page** (cadre compris). En mode « grand », un bouton « Format téléphone » (en haut à droite) ramène au téléphone simulé.
**Mise à l'échelle : toujours `transform: scale()`, jamais `zoom`** — Safari / l'app Mac (WebKit) appliquent `zoom` une 2ᵉ fois à l'intérieur du cadre (bug du 27/11 : bande blanche à droite, barre d'onglets au milieu). Vérification WebKit : `dev/testwebkit.swift` (Mac seulement, voir l'en-tête du fichier), en plus des tests Chrome.

## 1. Comment voir et comparer (sans toucher au code)
- Page **`dev/apercu-design.html`** : elle affiche la **vraie app** dans des cadres avec des **données de démonstration** (`dev/demo_seed.js`). Boutons : palette muscu, intensité A/B/C, clair/sombre, identité commune, écran (accueil, nutrition, cuisine, séance, séance en cours, minuteur de repos, progression, profil, fenêtre d'ajout), vues côte à côte (5 palettes, 3 intensités, 4 univers, écrans communs, mobile/ordinateur, avant/après), et « Actuel (en ligne) » pour revenir au design actuel.
- Lancement : serveur local sur le dossier `dev/` (config `apercu-design` de `.claude/launch.json` sur le Mac, port 8790), puis http://localhost:8790/apercu-design.html. La page **refuse de tourner hors localhost** (sinon les données de démo pourraient se mélanger aux vraies).
- Planches fixes : `dev/shots/design2/planche-*.png` (régénérées par `dev/testdesign2.py`).

## 2. Architecture des jetons (`dev/src/theme.css`)
Le fichier est concaténé **après** `style.css` par `build.py`. **Tout est sous `html[data-ds]`**, attribut que `dev/src/theme.js` pose **par défaut** depuis le 27/11 (Black Cherry, style C, neutre + accents, ouverture sur l'Accueil). `?ds=0` dans l'adresse rend l'ancien design intact (comparaison, vérifié par `testdesign2.py`). Les paramètres `?ds=1&m=…&s=…&c=…&mode=…&screen=…` et `postMessage` ne servent qu'à la page d'aperçu. Rien n'est écrit dans le stockage.
Couleurs pour canvas et 3D : `dsColor(nom, repli, élément)` → « rgb(…) » (Chart.js, SVG), `dsHex(nom, repli)` → 0xRRGGBB (Three.js) ; les deux renvoient le repli avec `?ds=0`. Graphiques : `dsChartColors(canvas)` (rôles `point`, `trend`, `bars`, `target`, `rm`).

| Couche | Exemples | Règle |
|---|---|---|
| 1. Primitives | `--ocean-900`, `--earth-600`, `--ruby-200`, `--n-500`, `--d-card` | Valeurs d'origine des palettes. Ne jamais les utiliser directement dans un composant. |
| 2. Rôles par univers | `--nut-*`, `--cui-*`, `--mus-*`, `--pro-*`, `--com-*` : `deep`, `accent`, `mid`, `soft`, `pastel`, `wash`, `on`, `*-dk` | Un univers = un jeu de rôles. La palette muscu choisie remplit `--mus-*` (`data-ds-muscu`). |
| 2b. Univers courant | `--u-*` | Recopié depuis le rôle selon `data-u` (posé sur `<html>` par écran, ou sur n'importe quel élément : ex. les cartes de l'accueil). |
| 3. Sémantique | `--surface-page`, `--surface-card`, `--surface-soft`, `--surface-sunken`, `--text-1`, `--text-2`, `--border`, `--separator`, `--action`, `--on-action`, `--action-soft`, `--on-action-soft`, `--accent`, `--title`, `--focus`, `--chart-1..3` | **Ce que les composants utilisent.** Recalculé partout où `data-u` change. |
| 3b. Alias historiques | `--bg`, `--card`, `--txt`, `--mut`, `--line`, `--chip`, `--acc`, `--acc2`, `--grad`, `--kc`, `--p/--c/--f`, `--red/--org/--grn` | Branchés sur la couche 3 : tout le code existant suit sans modification. |
| 4. Modes et intensités | `.dark`, `data-ds-style=a|b|c`, `.ds-hero` | Le sombre n'est pas une inversion : fond commun `#0F1114`, surfaces `#181B20`/`#20242A`, accents éclaircis (`*-dk`). |
| Fonctionnel | `--fn-ok/err/warn/info`, `--fn-record`, `--fn-up/down`, `--mac-p/c/f/fib`, `--musc-prim/sec`, `--rec-ok/mid/low` | **Indépendant des univers** (voir §4). |
| Fondations | `--font`, `--fs-xs…2xl`, `--fw-*`, `--sp-1…6` (4/8/12/16/24/32), `--r-sm/md/lg/pill` (10/14/20/999), `--dur-fast/--dur/--ease`, `--elev-1/2` | Communes à tous les univers. |

Attributs sur `<html>` : `data-ds` (allumé), `data-u` (univers de l'écran), `data-ds-muscu` (`cherry|ruby|pome|graphite|carbon`), `data-ds-style` (`a|b|c`), `data-ds-commun` (`neutre|petrole|contextuel`), classe `dark`.
Dans l'aperçu, l'app s'ouvre sur l'**Accueil** (`S.tab = "home"`) ; la barre d'onglets devient Accueil · Nutrition · Cuisine · [Scanner] · Séance · Progrès (`dsNavHTML`), l'onglet « Aujourd'hui » s'appelle « Nutrition », Coach et Profil sont en icônes en haut de l'accueil (barre 7 → 5 onglets + Scanner).
Univers par écran : Accueil → `commun`, Aujourd'hui → `nutrition`, Cuisine → `cuisine`, Séance → `muscu`, Progrès → `progression`, Coach/Profil/barre d'onglets/accueil → `commun`. Le minuteur de repos garde la couleur muscu sur tous les onglets.
Valeurs par défaut de l'aperçu : Black Cherry et style C (choix de Vuthy) ; identité commune « contextuel » (choix de Vuthy).

## 3. Les palettes et leurs rôles
| Univers | deep (actions) | accent (texte) | mid (graphiques) | pastel | wash (fond) | Sombre : accent / bouton |
|---|---|---|---|---|---|---|
| Nutrition — Deep Ocean ✅ | `#103B49` | `#1A6F75`* | `#208A91` | `#BBD9DD` | `#EDF4F5` | `#6EB2B7`* / `#BBD9DD` (texte `#103B49`) ; teinte `#172B36` |
| Cuisine — Warm Earth ✅ | `#81543D` | `#81543D` | `#B77C55` | `#EBD6C1` | `#F6EFE6` | `#D4AB86` / `#D4AB86` (texte `#2B1A10`*) |
| Progression — Slate Blue ✅ | `#303E5C` | `#526889` | `#526889` | `#C6D2E4` | `#EDF0F6` | `#8296B5` / `#C6D2E4` (texte `#303E5C`) |
| Muscu 19 Black Cherry ✅ choisie | `#702D44` | `#702D44` | `#702D44` | `#DFC0CE` | `#F6EAF0` | `#DFC0CE` / `#DFC0CE` |
| Muscu 21 Ruby ⏳ | `#A12C53` | `#A12C53` | `#A12C53` | `#F1C9D8` | `#FCEFF4` | `#DE88A6`* / `#F1C9D8` |
| Muscu 22 Pomegranate ⏳ | `#B34559` | `#B34559` | `#B34559` | `#F1CED5` | `#FBEFF1` | `#DD8998` / `#F1CED5` |
| Muscu 25 Graphite ⏳ | `#181818` | `#383838` | `#383838` | `#C7C7C7` | `#F0F0F0` | `#C7C7C7` / `#F0F0F0` |
| Muscu 28 Carbon Yellow ⏳ | `#20211D` (texte jaune `#E9DB76`) | `#494B39` | `#C7BA49` | `#E9DB76` | `#F7F5E5` | `#C7BA49` / `#E9DB76` |
| Commun neutre (proposition) | `#1F2329` | `#1F2329` | `#4A515C` | `#DADDE2` | `#F3F4F6` | `#E6E8EB` |
| Commun bleu pétrole (proposition) | = Nutrition | | | | `#F1F5F6` | = Nutrition |
| Commun contextuel ✅ choisi | = neutre, mais l'onglet actif de la barre prend la couleur de son univers | | | | | |

\* Nuances **dérivées** pour l'accessibilité (les couleurs d'origine restent dans les primitives) : `#1A6F75` (turquoise assombri : `#208A91` ne fait que 4,1:1 sur blanc), `#6EB2B7` (mélange turquoise/pastel), `#2B1A10` (texte sur sable), `#DE88A6` (rubis éclairci pour le sombre), `#5E3A28` (carte principale Cuisine en style C).
Les teintes « 900 » des palettes muscu (`#361923`, `#50182D`, `#58232D`…) servent aux cartes principales du style C et au minuteur de repos.

## 4. Couleurs fonctionnelles (identiques dans tous les univers)
| Rôle | Clair | Sombre | Règle |
|---|---|---|---|
| Succès / objectif atteint | `#2E7D4F` | `#6CC495` | Toujours avec ✓ ou un texte |
| Erreur | `#C8372D` | `#F2867C` | Seulement pour une vraie erreur, avec texte. Jamais pour « dépassé » (règle 3 : gris neutre) |
| Avertissement | texte `#9A5B00`, pastille `#E9A23B` | `#F0B44C` | Avec « ! » ou texte |
| Avertissement, petite lettre sur fond teinté (« W » d'une série d'échauffement, 24/12) | `#794A07` = 75 % du texte ci-dessus + 25 % de `--txt` (iPhone : `fn.warnInk`) | `#EFC275` | Lisible aussi sur une ligne verte (validée) |
| Information | `#2F5FB3` | `#8DB2F0` | |
| Record personnel | `#A0710A` | `#E8C15A` | Toujours avec 🏆 ou « record » |
| Évolution positive / négative | succès / **gris neutre** | | ▲ ▼ toujours affichés ; jamais de rouge pour une baisse |
| Protéines / Glucides / Lipides / Fibres | `#4F6BED` / `#B87512` / `#9B6BDF` / `#3F8A5D` | `#8EA2F5` / `#E9A23B` / `#B99AEE` / `#6CC495` | Toujours avec le nom ou P/G/L |
| Muscle principal / secondaire | `#C8553D` / `#E3A15A` | `#EE8A70` / `#F2BE7E` | Anatomie et étiquettes de muscles |
| Récupération ok / en cours / fatigué | `#3F9C6B` / `#E3A15A` / `#C8553D` | éclaircis | Avec texte (« récupéré », « 48 h »…) |
| Semaine de l'Accueil (04/12, maquette « C revue ») : `--home-done` / `--home-sport` / `--home-miss` + `--home-miss-txt` / `--home-today` | séance faite `#A0446A` (chiffre blanc) / sport `--slate-600` (chiffre blanc) / raté `#E4E4E8` + chiffre `#55555E` barré / aujourd'hui `--mus-hero` (Black Cherry 900), « AUJ. » `--cherry-50` | faite `--mus-accent-dk` + chiffre `--mus-on-dk` / sport `--slate-200` + `--slate-900` / raté `#2C313A` + `#C2C7CF` / aujourd'hui mélange 24 % `--mus-accent-dk` sur `--d-card` | Toujours avec la légende « séance faite · sport · séance ratée » et le nom lu (« mercredi 2 : séance ratée ») ; le raté est porté par le chiffre barré (la pastille grise reste pâle, comme la maquette) |
| Médaille des records de l'Accueil (05/12) : `--home-badge-sh` | ombre du petit rond 🏆 posé sur la photo de l'exercice (`0 1px 3px rgba(0,0,0,.25)`, sombre `.6`) ; fond du rond = `--card` |

Pourquoi : une palette muscu rouge ne doit pas faire ressembler les boutons à des erreurs (les boutons muscu sont bordeaux/framboise profonds, l'erreur est un rouge-orangé avec texte) ; Carbon Yellow met le jaune en **texte sur fond noir**, jamais en fond de toutes les actions (le jaune resterait « avertissement »).

## 5. Les trois intensités
- **A — Minimaliste** : fond neutre légèrement teinté de l'univers, cartes blanches, couleur seulement sur les actions et repères.
- **B — Immersif** : fond et cartes teintés, puces et cartes secondaires colorées, titres colorés.
- **C — Premium contrasté (renforcé, retenu)** : d'après la maquette de Vuthy du 26/11. Fond bien teinté (pastel 30 % + fond de l'univers), cartes légèrement teintées, **une carte principale profonde** (`.ds-hero` : anneaux du jour, exercice en cours, frigo « à finir vite », graphique de poids), boutons secondaires **pastel pleins** avec texte profond, titres en couleur profonde. Accueil : une tuile par univers (titre coloré, carte profonde avec icône, valeur, barre, bouton « Consulter » pastel).
Répartition visée (direction, pas une règle) : ~60 % surfaces neutres/teintées, ~30 % couleurs secondaires (pastels), ~10 % accents profonds.

## 6. Règles de design (pour toutes les sessions)
1. **Aucune couleur en dur** dans un composant : utiliser les jetons sémantiques (couche 3) ou fonctionnels. Nouvelle couleur = nouveau jeton documenté ici.
2. Un écran appartient à **un univers** (`data-u`) ; les écrans communs restent `commun`. Un élément d'un autre univers posé ailleurs (ex. carte Cuisine sur l'accueil) porte son propre `data-u`.
3. Une seule action « pleine » (`--action`) par zone ; les autres en `button.sec` (`--action-soft`) ou `ghost`.
4. Jamais d'information **par la couleur seule** (icône, signe ou texte en plus).
5. Pas de dégradé (l'ancien `--grad` est maintenant une couleur pleine), ombres légères (`--elev-1`), pas d'écran entièrement blanc ou entièrement noir.
6. Transitions courtes (`--dur` 200 ms) et respect de « réduire les animations » du téléphone.
7. Mêmes formes partout (arrondis, espacements, icônes, barre d'onglets) : seule la couleur change d'un univers à l'autre.

## 7. Accessibilité (WCAG 2.2 AA)
- Seuils : texte ≥ 4,5:1 ; gros texte et éléments graphiques (anneaux, pastilles, bouton Scanner) ≥ 3:1 ; focus clavier visible (`outline` 2 px `--focus`).
- Vérification automatique : `dev/testdesign2.py` mesure les contrastes **réels dans l'app** pour 5 palettes × 3 intensités × 2 modes × 3 identités × 8 écrans. Rapport : `docs/rapport-accessibilite-design.md` (26/11 : **0 sous le seuil** ; ~2 100 mesures depuis l'accueil en tuiles).
- Toute nouvelle combinaison (nouvel écran, nouvelle palette) doit repasser ce test.

## 8. Composants partagés (classes existantes, branchées sur les jetons)
`.card` (+ `.ds-hero`), `button` (principal), `button.sec`, `button.ghost`, `button.danger`, `.chip` / `.chip.on`, `.seg`, `.stepper`, `.scale`, `input/select/textarea`, `.banner`, `.reco`, `.tag` (+ `.red/.grn/.org/.soon`), `.toast`, `.sheet`, `nav.tabs` (+ `.scanbtn`), `.wd` (jours), `.ktab` (onglets Cuisine), `.ring` / `.mring` (anneaux), `.bar`, `.restbar` (minuteur), `.musc` (anatomie), `.mtag` (muscles), `.gh` (▲ ▼), `.avatar`. Accueil (proposition) : `.dsh-grid`, `.dsh-card`, `.dsh-hero`.

**ⓘ et sa bulle d'aide** (05/12, pour épurer une carte sans rien perdre) : `infoHeadHTML(titre, clé, explication)` (`ui.js`) remplace le `<h2>` d'une carte : titre à gauche, petit ⓘ gris discret en haut à droite. Un tap ouvre l'explication dans une petite **bulle flottante** (05/12 soir, Vuthy : « une petite bulle … juste au-dessus », façon popover iOS) : accrochée au ⓘ avec une pointe vers lui, juste au-dessus (ou en dessous s'il n'y a pas la place en haut de l'écran), par-dessus l'écran : elle ne pousse rien, la carte garde sa hauteur. Une seule bulle ouverte à la fois ; elle se ferme par un 2e tap sur le ⓘ, un tap ailleurs, Échap (le focus revient sur le ⓘ), Tab vers autre chose, le défilement, un changement de taille, ou quand l'écran se redessine (changement d'onglet…). Morceaux séparés si besoin : `infoBtnHTML(clé, nom)` et `infoPanelHTML(clé, html)` (même `clé`, unique dans l'écran ; la bulle reste dans la carte, juste après le titre, pour être lue juste après le ⓘ). Logique : `infoShow` / `infoHide` / `infoToggle` (`ui.js`) : largeur min(280 px, écran − 16 px), bords à 8 px de l'écran au moins, sous l'îlot en format téléphone. Styles : `.infohead`, `button.infobtn` (gris `--mut`, couleur du texte quand ouvert, zone tactile 44 × 44 px, contour de focus du thème), `.infopop` = la bulle : `position:fixed`, `z-index` 45 (devant la barre d'onglets, sous les feuilles), fond = la carte à peine teintée de l'accent du thème (`--acc` 5 % ; en sombre, surface surélevée `--d-raise` + 8 % d'accent), fin trait, coins 14 px, ombre légère, pointe `::after` (position `--ax`, classe `.below` quand la bulle est en dessous), texte 13 px `--txt` (15,2:1 en clair, 11,9:1 en sombre), apparition en fondu 0,14 s (aucune si « réduire les animations »). Accessibilité comprise : vrai bouton, `aria-expanded`, `aria-controls`, nom lu « <titre> : explications ». À utiliser pour les textes gris d'explication (comment faire, où vont les données, astuces) ; jamais pour une information dont on a besoin pour agir. Premières cartes : « Bilan de la semaine », « Photos de physique » (Progrès › Corps).

## 9. Personnalisation future (prête, non activée)
Les choix tiennent en 4 valeurs : mode (`clair|sombre|auto`, existe déjà dans Profil), `muscu`, `style`, `commun`. Pour les proposer un jour : un réglage « Apparence » qui appelle `dsSet({...})` et mémorise les valeurs (avec « Réinitialiser » = valeurs par défaut). **À ne pas ajouter avant le choix de Vuthy** ; l'expérience par défaut ne doit pas changer.

## 10. Conventions pour la suite
- Code d'un domaine : n'utiliser que `var(--…)` sémantiques ; si l'écran a une carte principale, la marquer (aujourd'hui `theme.js` la devine).
- **Règle de Vuthy (04/12)** : « il faut jamais que les thèmes couleurs design disparaissent, toujours adapté selon notre appli ». Un écran nouveau ou refait garde la couleur de son univers et sa carte principale profonde, **même si la maquette est en gris** (une maquette grise montre la structure, pas l'absence de couleur). Avant de livrer : comparer avec la version d'avant, en clair et en sombre. Exemple : après le bloc 3, Progrès › Exercices n'avait plus de carte foncée (`theme.js` cherchait la carte du graphique) ; corrigé le 04/12 (`dev/testcouleurs.py`).
- Progrès (choix de Vuthy du 04/12) : carte foncée = « Records récents » sur Exercices, la carte du graphique sur Corps et « Mes exercices », la 1re carte sur « Cette semaine » et « Records », aucune sur Séances. Sur la carte foncée, les carrés de la légende du corps ont un contour clair.
- Graphiques Chart.js : `drawCharts` (ui.js) lit `dsChartColors` ; marquer chaque jeu de données avec `_ds: { borderColor: "trend" }` pour qu'il suive la carte foncée.
- 3D (Three.js) : `dsHex("--musc-prim", repli)`, `dsHex("--surface-sunken", repli)`, `dsHex("--accent", repli)` (fait par Muscu le 27/11). Les matériaux réalistes (métal, caoutchouc, peau, os) restent des couleurs d'objet.
- Fait le 27/11 : graphiques, bandeaux (`.banner.err`, `.banner.health`), scanner, récupération 4 niveaux (`--rec-ok/near/mid/low`), décharge, corps 3D, salle 3D. Reste en dur (volontaire) : Spotify (couleur de marque), visionneuse photos (fond noir), page de connexion Spotify.
- Plus tard (nettoyage, sans effet visible) : retirer les anciens jetons en tête de `style.css` quand on ne voudra plus comparer avec `?ds=0` ; couleur de la barre d'état et de l'icône (`theme_color` dans `build.py`) à revoir avec la couleur de marque.

## 11. Audit du design actuel (26/11/2026, version en ligne)
- **Une seule couleur pour tout** : bleu `#2563eb` + dégradé bleu→indigo sur tous les boutons, puces et onglets ; aucun repère d'univers (nutrition, cuisine, séance se ressemblent).
- **Conflits de sens** : protéines = même bleu que les boutons ; glucides = même orange que les avertissements ; muscles sollicités en rouge « erreur ».
- **Couleurs en dur** : 42 couleurs différentes dans `style.css` (dont une quinzaine hors jetons : minuteur `#111827` + dégradé bleu/violet, ombres bleues, étiquettes rouges/vertes/oranges, ▲▼ rouge/vert, violet de la « séance fantôme ») ; ~35 dans le JS (`ui.js` graphiques et pastilles roses `#fde8ef`, `#22c55e`, Spotify `#1db954` ; `scene3d.js` / `body3d.js` décor 3D ; `recipes.js`, `scanner.js`) ; plus de 200 attributs `style="…"` dans les vues.
- **Sombre** : simple inversion de quelques jetons ; décors 3D (frigo, salle) restent clairs.
- **Dépendances** : `ui.js` (navigation, Progrès, Profil) est partagé ; anneaux dans `nutri2.js` (Nutrition), cartes de séance dans `program.js` (Muscu), Cuisine dans `cuisine2.js`/`fridge.js`. Le design system 2 ne modifie **aucun** de ces fichiers (seuls ajouts : `theme.css`, `theme.js`, 2 lignes dans `build.py`).
- **Limites connues** : le fond d'une scène 3D est lu à sa création (ne suit pas un changement clair/sombre sans recharger, comme avant) ;  décors 3D (frigo, salle) et photos d'exercices non recolorés ; emojis encore présents dans certains titres ; l'accueil est une proposition (pas d'écran Accueil dans l'app aujourd'hui).

## Historique
- 24/12 : minuteur effort / repos, jetons locaux `--mn-*` posés sur `#mnv` (écran) et `.mnset` (réglage) dans `style.css`, tous dérivés de `--mus-*` : `--mn-fill` (ce qui reste de l'étape), `--mn-gone` (partie vidée), `--mn-ink`, `--mn-ac` / `--mn-onac` (bouton principal, étiquette), `--mn-soft` (boutons discrets) ; mêmes valeurs sur l'iPhone dans `mobile/src/screens/minuteur/ui.tsx`. Effort = cerise plein, repos = clair (sombre en mode sombre).
- 24/12 : défauts d'écrans (`claude/defauts-ecrans`) : petits boutons = zone sensible d'au moins 44 points par un `::after` invisible, sans changer le dessin ; message court (`.toast`) au-dessus de la barre de repos et du pavé, en haut quand une fenêtre est ouverte pendant la séance ; valeurs proposées en gris plus foncé (≥ 4,5).
- 05/12 : composant partagé ⓘ repliable (`infoHeadHTML`, § 8), demande de Vuthy pour épurer Progrès › Corps ; le soir, l'explication ouverte devient une petite case encadrée (`.infopanel`), puis, à la demande de Vuthy, une bulle flottante au-dessus du ⓘ (`.infopop`, la case est retirée).
- 22/11 : direction verte (`sec/design`) — non retenue.
- 26/11 (journée) : direction Liftin' (`sec/design-liftin`), accent bleu choisi.
- 26/11 (soir) : design system 2 par univers (`sec/design-systeme`) : 3 palettes validées ; puis Black Cherry choisie pour la muscu et couleurs affirmées (style C renforcé, accueil en tuiles) d'après la maquette de Vuthy. Puis identité commune « neutre + accents par univers » choisie.

## Références visuelles
Captures réelles des apps concurrentes (privées, sur le Mac) : `~/Applications/WDA/_shots/galerie-muscu.jpg`, `galerie-nutrition.jpg`, et `liftin/` (10 écrans de Liftin').
