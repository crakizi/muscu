# Fiches complètes (cahier des charges § 7, 09/12/2026) : description, astuces, erreurs, synonymes, alternatives,
# type (poly-articulaire / isolation) et unilatéral. Clé = nom exact de la fiche (comme s0c_etapes_fiches).
# Écrit à la main, en français simple et en tutoiement ; aucun texte repris d'une autre appli.
# Les « variantes » ne sont pas écrites ici : ce sont les autres fiches de la même famille (calculées dans build.py).
# Les « alternatives » sont des NOMS de fiches d'autres familles qui travaillent les mêmes muscles (vérifiés au build).
# Lot 1 = les 20 fiches les plus populaires (à valider par Vuthy avant la suite).

FICHES = {}
BRIEFS = {}  # brief image (§ 8) de chaque fiche, pour la session « Visuels »


def IMG(nom, voir, depart, arrivee, angle, muscles):
  """Brief image : ce qu'on doit voir (matériel, posture, prise, réglage), position de départ, position d'arrivée,
  angle de caméra, muscles à colorer. Une phrase courte par champ."""
  BRIEFS[nom] = dict(voir=voir, depart=depart, arrivee=arrivee, angle=angle, muscles=muscles)


def FC(nom, description, astuces, erreurs, synonymes, alternatives, type_, unilateral=False):
  FICHES[nom] = dict(description=description, astuces=astuces, erreurs=erreurs, synonymes=synonymes,
                     alternatives=alternatives, type=type_, unilateral=unilateral)


# --- Lot 1 : les 20 plus populaires -------------------------------------------------------------
FC('Développé couché (barre)',
   "Le grand classique pour les pectoraux. La barre permet de charger plus lourd qu'avec les haltères et de suivre ses progrès.",
   ["Garde les coudes à environ 45° du corps : la barre descend vers le bas des pectoraux, pas vers le cou.",
    "Serre les omoplates et tire-les vers les fesses avant de décrocher la barre, et garde-les ainsi jusqu'à la fin.",
    "Pousse les pieds dans le sol comme pour glisser vers l'arrière du banc : tout le corps reste gainé.",
    "Inspire et bloque l'air en descendant, souffle une fois le point le plus dur passé."],
   ["Faire rebondir la barre sur la poitrine pour remonter.",
    "Fesses qui décollent du banc pendant la poussée.",
    "Poignets cassés vers l'arrière : la barre doit reposer au-dessus de l'avant-bras."],
   ['DC', 'développé couché', 'bench', 'bench press', 'Barbell Bench Press'],
   ['Pompes', 'Chest press assis (machine guidée)', 'Développé incliné (barre)'], 'poly')

FC('Tirage vertical prise large (poulie)',
   "L'exercice de base pour élargir le dos à la machine. La prise large vise surtout le grand dorsal, sans avoir à soulever son poids.",
   ["Pense à tirer avec les coudes, pas avec les mains : les mains ne font que tenir la barre.",
    "Descends les épaules avant de plier les bras, comme pour les ranger dans tes poches arrière.",
    "Amène la barre en haut de la poitrine, buste à peine penché en arrière.",
    "Souffle en tirant, inspire en laissant remonter la barre lentement."],
   ["Tirer la barre derrière la nuque.",
    "Se jeter en arrière pour descendre la barre.",
    "Laisser la barre remonter d'un coup en haut du mouvement."],
   ['tirage poitrine', 'tirage haut', 'lat pulldown', 'Wide-Grip Lat Pulldown', 'pulldown'],
   ['Tractions (pronation)', 'Tractions assistées (machine)', 'Pull-over à la poulie haute, debout (bras tendus)'], 'poly')

FC('Développé couché (haltères)',
   "Le développé couché avec un haltère par main. Chaque bras travaille seul et la descente va un peu plus bas qu'avec la barre.",
   ["Pose les haltères sur les cuisses, puis allonge-toi en les remontant avec les genoux pour te mettre en place.",
    "En bas, les avant-bras restent bien verticaux sous les haltères.",
    "En montant, rapproche un peu les haltères sans les cogner : la tension reste sur les pectoraux.",
    "Inspire en descendant lentement, souffle en poussant."],
   ["Descendre trop bas en perdant le contrôle des épaules.",
    "Laisser les haltères partir vers l'extérieur en bas.",
    "Lâcher les haltères sur le côté à la fin, au risque de se blesser l'épaule."],
   ['DC haltères', 'développé haltères', 'dumbbell bench', 'Dumbbell Bench Press'],
   ['Pompes', 'Chest press assis (machine guidée)', 'Développé incliné (haltères)'], 'poly')

FC('Leg extension (machine)',
   "Le seul exercice qui isole vraiment les quadriceps. Idéal en fin de séance de jambes, ou pour échauffer les genoux.",
   ["Aligne ton genou avec l'axe de rotation de la machine avant de commencer.",
    "Tiens les poignées pour garder les fesses collées au siège.",
    "Marque une seconde en haut, jambes tendues, puis redescends en trois secondes.",
    "Souffle en montant, inspire en redescendant."],
   ["Donner un coup de jambe pour lancer la charge.",
    "Laisser les poids retomber et claquer en bas.",
    "Siège mal réglé : le genou n'est pas en face de l'axe de la machine."],
   ['extension des jambes', 'leg ext', 'Leg Extension'],
   ['Squat goblet (haltère)', 'Presse à cuisses à 45° (machine)', 'Fentes avant (haltères)'], 'iso')

FC('Squat (barre)',
   "Le roi des exercices de jambes : cuisses, fessiers et gainage en même temps. La barre posée sur le haut du dos permet de charger lourd.",
   ["Pose la barre sur le haut des trapèzes, pas sur la nuque, et serre-la fort dans les mains.",
    "Prends une grande inspiration, gonfle le ventre et garde l'air pendant la descente.",
    "Écarte un peu les genoux vers l'extérieur en descendant : ils suivent la direction des pieds.",
    "Remonte en poussant le sol avec tout le pied, poitrine et hanches montent ensemble."],
   ["Genoux qui rentrent vers l'intérieur à la remontée.",
    "Talons qui décollent du sol.",
    "Fesses qui montent plus vite que les épaules : le dos fait tout le travail."],
   ['back squat', 'squat arrière', 'Barbell Back Squat', 'squat barre haute'],
   ['Presse à cuisses à 45° (machine)', 'Fentes avant (barre)', 'Hack squat (machine)'], 'poly')

FC('Élévations latérales (haltères)',
   "L'exercice le plus simple pour élargir les épaules. Il cible le côté de l'épaule, avec des charges légères.",
   ["Imagine que tu écartes les bras vers les murs, pas vers le plafond.",
    "Monte jusqu'à la hauteur des épaules, pas plus haut.",
    "Coudes et mains montent ensemble, les coudes un tout petit peu plus haut que les mains.",
    "Souffle en montant, inspire en redescendant lentement."],
   ["Lancer les haltères avec le corps.",
    "Hausser les épaules vers les oreilles.",
    "Prendre trop lourd et ne plus monter jusqu'aux épaules."],
   ['élévations latérales', 'lat raise', 'side raise', 'Dumbbell Lateral Raise'],
   ['Rowing menton (haltères)', 'Développé épaules assis (haltères)', 'Pompes piquées'], 'iso')

FC('Curl (haltères, simultané)',
   "Le curl de base pour les biceps, les deux bras en même temps. Les haltères laissent tourner le poignet, ce qui fait bien contracter le biceps.",
   ["Commence paumes face aux cuisses et tourne-les vers le plafond en montant.",
    "Les coudes restent collés aux côtes et ne bougent pas.",
    "Redescends jusqu'aux bras complètement tendus à chaque répétition.",
    "Souffle en montant, inspire en redescendant."],
   ["Se balancer avec le dos pour monter.",
    "Avancer les coudes en haut du mouvement.",
    "Ne faire que la moitié du mouvement en bas."],
   ['curl biceps', 'curl haltères', 'dumbbell curl', 'Dumbbell Curl'],
   ['Curl incliné (haltères)', 'Curl concentré (haltère)', 'Tractions supination (chin-up)'], 'iso')

FC('Tirage horizontal prise serrée neutre (poulie basse, triangle)',
   "Le tirage assis à la poulie avec la poignée en triangle. Il épaissit le milieu du dos et le grand dorsal, sans charger le bas du dos.",
   ["Garde le buste presque immobile : il ne bascule que de quelques degrés.",
    "Tire le triangle vers le nombril en serrant les omoplates l'une contre l'autre.",
    "Laisse les épaules partir vers l'avant au retour pour bien étirer le dos.",
    "Souffle en tirant, inspire au retour."],
   ["Se balancer d'avant en arrière avec le buste.",
    "Hausser les épaules en tirant.",
    "Tirer seulement avec les bras, omoplates immobiles."],
   ['tirage horizontal', 'seated row', 'rowing assis poulie', 'Seated Cable Row'],
   ['Rowing unilatéral (haltère, appui sur banc)', 'Rowing penché (barre, pronation)', 'Rowing inversé (barre, australien)'], 'poly')

FC('Développé épaules assis (haltères)',
   "Le développé pour les épaules, assis avec un dossier. Le dossier protège le bas du dos et les haltères laissent les épaules bouger librement.",
   ["Règle le dossier presque droit, juste un peu incliné en arrière.",
    "En bas, les haltères arrivent à hauteur des oreilles, avant-bras bien verticaux.",
    "Pousse en ramenant un peu les haltères l'un vers l'autre au-dessus de la tête.",
    "Souffle en poussant, inspire en redescendant."],
   ["Se cambrer pour finir la poussée.",
    "Descendre à moitié seulement.",
    "Cogner les haltères en haut."],
   ['développé épaules', 'shoulder press', 'développé militaire haltères', 'Seated Dumbbell Shoulder Press'],
   ['Pompes piquées', 'Pompes en équilibre contre le mur (handstand push-up)', 'Épaulé-développé (haltères)'], 'poly')

FC('Soulevé de terre (barre)',
   "Le mouvement le plus complet : soulever une barre du sol. Il fait travailler fessiers, ischios et tout le dos, et permet les charges les plus lourdes.",
   ["Avant de tirer, tends les bras et « casse la barre » en tirant les coudes vers les hanches : le dos se verrouille.",
    "Prends ton air et gaine fort avant chaque répétition, puis souffle une fois debout.",
    "La barre frôle les tibias puis les cuisses : elle monte en ligne droite.",
    "En haut, serre les fessiers sans te pencher en arrière."],
   ["Dos qui s'arrondit au départ.",
    "Barre qui s'éloigne des jambes.",
    "Tirer d'un coup sec au lieu de pousser le sol progressivement."],
   ['SDT', 'deadlift', 'soulevé de terre conventionnel', 'Barbell Deadlift'],
   ['Soulevé de terre roumain (haltères)', 'Hip thrust (barre)', 'Good morning (barre)'], 'poly')

FC('Extension poulie haute (barre droite)',
   "L'exercice de triceps le plus utilisé en salle. La barre droite permet de pousser lourd en gardant les poignets fixes.",
   ["Colle les coudes contre les côtes : seuls les avant-bras bougent.",
    "Penche le buste à peine en avant, et garde-le immobile tout le long.",
    "En bas, tends complètement les bras et serre les triceps une seconde.",
    "Souffle en poussant, inspire en remontant."],
   ["Coudes qui avancent quand la barre remonte.",
    "Se pencher au-dessus de la barre pour pousser avec les épaules.",
    "Laisser la barre remonter jusqu'au visage."],
   ['pushdown', 'extension triceps poulie', 'triceps poulie', 'Straight-Bar Triceps Pushdown'],
   ['Barre au front (barre EZ)', 'Dips buste droit (triceps)', 'Extension au-dessus de la tête (poulie, corde)'], 'iso')

FC('Curl marteau (haltères)',
   "Un curl avec les pouces vers le haut. Il vise surtout le muscle sous le biceps et l'avant-bras, ce qui épaissit le bras.",
   ["Les pouces restent vers le plafond du début à la fin.",
    "Monte l'haltère vers l'épaule du même côté, sans le croiser devant toi.",
    "Les coudes restent fixes, près du corps.",
    "Souffle en montant, inspire en redescendant."],
   ["Tourner les poignets en montant.",
    "Se balancer pour aider le mouvement.",
    "Remonter les épaules en même temps que les haltères."],
   ['hammer curl', 'curl prise neutre', 'Dumbbell Hammer Curl'],
   ['Curl inversé (barre EZ)', 'Curl (haltères, simultané)', 'Tractions prise neutre'], 'iso')

FC('Curl (barre droite)',
   "Le curl qui permet de charger le plus lourd. Les deux bras travaillent ensemble et les mains restent fixes, paumes vers le haut.",
   ["Prends la barre à largeur d'épaules, les paumes vers le haut.",
    "Monte la barre sans que les coudes avancent : ils restent le long du corps.",
    "Redescends en deux ou trois secondes jusqu'aux bras tendus.",
    "Souffle en montant, inspire en redescendant."],
   ["Lancer la barre avec les hanches.",
    "Coudes qui partent vers l'avant en haut.",
    "Poignets pliés vers soi pour tricher."],
   ['curl barre', 'barbell curl', 'Barbell Curl'],
   ['Curl pupitre (barre EZ)', 'Curl incliné (haltères)', 'Tractions supination (chin-up)'], 'iso')

FC('Élévations latérales unilatérales (poulie basse)',
   "Les élévations latérales un bras à la fois, à la poulie. La poulie garde la tension même en bas du mouvement, là où l'haltère n'en a presque plus.",
   ["Tiens-toi au montant de la machine avec la main libre pour rester stable.",
    "Commence avec la main devant la cuisse opposée : le câble passe devant toi.",
    "Monte jusqu'à la hauteur de l'épaule, puis reviens lentement.",
    "Souffle en montant, inspire en redescendant."],
   ["Pencher le buste de l'autre côté pour aider.",
    "Hausser l'épaule vers l'oreille.",
    "Laisser la poignée retomber d'un coup."],
   ['élévation latérale poulie', 'cable lateral raise', 'Single-Arm Cable Lateral Raise'],
   ['Rowing menton (poulie basse)', 'Développé épaules assis (haltères)'], 'iso', True)

FC('Écarté couché (haltères)',
   "Un exercice d'isolation des pectoraux : les bras s'ouvrent en grand arc. Il étire bien la poitrine avec des charges modérées.",
   ["Garde la même petite flexion des coudes du début à la fin, comme si tu serrais un gros tonneau.",
    "Descends jusqu'à sentir l'étirement de la poitrine, les mains à hauteur des épaules.",
    "Remonte en pensant à rapprocher les coudes, pas les mains.",
    "Inspire en ouvrant, souffle en refermant."],
   ["Plier puis tendre les coudes : ça devient un développé.",
    "Descendre trop bas, au risque de tirer sur l'épaule.",
    "Prendre trop lourd et perdre le contrôle en bas."],
   ['écarté', 'fly', 'dumbbell fly', 'Dumbbell Fly'],
   ['Développé couché (haltères)', 'Pompes', 'Chest press assis (machine guidée)'], 'iso')

FC('Rowing penché (barre, pronation)',
   "Le grand exercice pour épaissir le dos, debout penché en avant. Il fait travailler tout le dos, le haut comme le bas, qui reste gainé.",
   ["Plie les hanches en reculant les fesses, jusqu'à avoir le buste à 45° environ.",
    "Tire la barre vers le bas du ventre, coudes près du corps.",
    "Le buste ne bouge pas : s'il remonte à chaque répétition, la charge est trop lourde.",
    "Souffle en tirant, inspire en redescendant."],
   ["Dos qui s'arrondit.",
    "Se redresser pour tirer la barre.",
    "Tirer la barre vers la poitrine en écartant trop les coudes."],
   ['rowing barre', 'bent over row', 'Bent-Over Barbell Row', 'rowing buste penché'],
   ['Rowing unilatéral (haltère, appui sur banc)', 'Tirage horizontal prise serrée neutre (poulie basse, triangle)', 'Rowing T-bar (landmine)'], 'poly')

FC('Hip thrust (barre)',
   "L'exercice qui cible le plus les fessiers. Le haut du dos sur un banc, tu montes les hanches avec une barre posée dessus.",
   ["Mets un coussin ou une mousse sous la barre pour protéger les hanches.",
    "Le bas du banc touche le bas de tes omoplates.",
    "Regarde devant toi, menton rentré : le buste bascule d'un bloc.",
    "Souffle en montant, garde une seconde en haut, inspire en redescendant."],
   ["Se cambrer en haut au lieu de serrer les fessiers.",
    "Pieds trop loin : les ischios prennent le relais.",
    "Pousser avec la pointe des pieds au lieu des talons."],
   ['hip thrust', 'pont de hanches barre', 'Barbell Hip Thrust'],
   ['Pont fessier au sol', 'Soulevé de terre roumain (haltères)', 'Fente bulgare (haltères)'], 'poly')

FC('Curl incliné (haltères)',
   "Un curl assis sur un banc incliné, les bras qui pendent derrière le corps. Le biceps est très étiré au départ, surtout sa partie longue.",
   ["Règle le banc entre 45° et 60° et garde la tête contre le dossier.",
    "Laisse les bras pendre bien droits vers le sol au départ.",
    "Prends plus léger que pour le curl debout : c'est normal.",
    "Souffle en montant, inspire en redescendant lentement."],
   ["Avancer les coudes en montant.",
    "Décoller les épaules du dossier.",
    "Remonter trop vite depuis la position étirée."],
   ['curl incliné', 'incline curl', 'Incline Dumbbell Curl'],
   ['Curl (haltères, simultané)', 'Curl (poulie basse, barre)', 'Curl pupitre (haltère, un bras)'], 'iso')

FC('Écarté (pec deck / machine)',
   "L'écarté à la machine : la trajectoire est guidée, la tension reste constante. Facile à apprendre, il isole bien les pectoraux.",
   ["Règle le siège pour que les poignées soient à hauteur du milieu de la poitrine.",
    "Garde le dos et la tête collés au dossier.",
    "Serre une seconde quand les poignées se rejoignent, puis reviens lentement.",
    "Souffle en fermant, inspire en ouvrant."],
   ["Ouvrir trop loin en arrière en fin de mouvement.",
    "Avancer les épaules en fermant.",
    "Laisser les poids claquer au retour."],
   ['pec deck', 'butterfly', 'écarté machine', 'Pec Deck Fly'],
   ['Chest press assis (machine guidée)', 'Pompes', 'Développé couché (haltères)'], 'iso')

FC('Leg curl assis (machine)',
   "Le leg curl assis isole les ischios. Assis, la cuisse est déjà pliée à la hanche, ce qui étire bien les ischios.",
   ["Baisse le boudin du dessus contre tes cuisses pour qu'elles ne bougent pas.",
    "Ton genou doit être en face de l'axe de la machine.",
    "Ramène les talons sous le siège le plus loin possible, puis remonte lentement.",
    "Souffle en pliant, inspire en revenant."],
   ["Décoller les fesses du siège.",
    "Revenir trop vite et laisser la charge claquer.",
    "Ne plier qu'à moitié."],
   ['leg curl', 'ischios assis', 'Seated Leg Curl'],
   ['Soulevé de terre roumain (haltères)', 'Good morning (barre)', 'Swing à deux mains (kettlebell)'], 'iso')


# --- Lots suivants (familles dans l'ordre de popularité), un fichier par lot : s9_lot_<n>.py ------------------
import glob as _glob, importlib as _il, os as _os
for _p in sorted(_glob.glob(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 's9_lot_*.py'))):
  _il.import_module(_os.path.basename(_p)[:-3])
