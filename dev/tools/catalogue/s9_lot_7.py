# Fiches complètes, lot 7 (familles : elev_lat, rowing_assis, rowing_barre, hip_thrust, fente, good_morning, adduction,
# curl_concentration, row_inverse, rowing_menton, kickback, face_pull, pike_pushup, corde_sauter). Écrit à la main, aucun texte copié.
from s9_fiches_completes import FC, IMG

R_MONTE = "Souffle en montant, inspire en redescendant."
R_TIRE = "Souffle en tirant, inspire au retour."

# --- Élévations latérales (elev_lat) ---------------------------------------------------------------------------
A = "De face, caméra à hauteur des épaules."
M = "Milieu des épaules en rouge vif ; avant des épaules et haut des trapèzes en rouge clair."

IMG('Élévations latérales (haltères)',
    voir="Debout, pieds à largeur de hanches, un haltère dans chaque main, coudes à peine pliés.",
    depart="Haltères le long des cuisses, paumes vers le corps.",
    arrivee="Bras écartés sur les côtés à hauteur des épaules, coudes un peu plus hauts que les mains.",
    angle=A, muscles=M)

IMG('Élévations latérales unilatérales (poulie basse)',
    voir="Debout de profil à une poulie réglée tout en bas, poignée dans la main la plus éloignée, l'autre main tient la machine.",
    depart="Bras devant la hanche, câble qui passe devant le corps.",
    arrivee="Bras écarté sur le côté à hauteur de l'épaule, coude à peine plié.",
    angle=A, muscles=M)

FC('Élévations latérales (machine)',
   "Les élévations latérales assis dans une machine, les coudes poussent des coussins. La trajectoire est guidée et la tension reste la même du début à la fin.",
   ["Règle le siège pour que tes épaules soient en face des axes de rotation de la machine.",
    "Pousse les coussins avec les coudes, les mains restent détendues sur les poignées.",
    "Garde le dos collé au dossier, poitrine sortie.",
    R_MONTE],
   ["Siège mal réglé : l'épaule n'est pas dans l'axe de la machine.",
    "Laisser la pile de poids claquer entre deux répétitions.",
    "Hausser les épaules pour finir le mouvement."],
   ['élévations latérales machine', 'machine épaules', 'lateral raise machine', 'Lateral Raise Machine'],
   ['Rowing menton (poulie basse)', 'Développé épaules (machine guidée)'], 'iso')
IMG('Élévations latérales (machine)',
    voir="Machine à élévations latérales, assis, dos contre le dossier, avant-bras contre les coussins.",
    depart="Bras le long du corps, coussins contre l'extérieur des bras.",
    arrivee="Bras écartés à hauteur des épaules, coussins poussés vers le haut.",
    angle=A, muscles=M)

FC('Élévations latérales croisées (poulie, deux bras)',
   "Les élévations latérales entre deux poulies basses, câbles croisés devant toi. Les deux épaules travaillent ensemble, avec de la tension même en bas.",
   ["Place-toi pile au milieu des deux poulies, réglées tout en bas.",
    "Ta main droite tient le câble de gauche, et ta main gauche celui de droite.",
    "Fais un petit pas en avant pour que les câbles ne frottent pas tes cuisses.",
    R_MONTE],
   ["Être plus près d'une poulie : un bras travaille plus que l'autre.",
    "Tirer les mains vers l'arrière au lieu de les monter sur les côtés.",
    "Monter les mains plus haut que les coudes."],
   ['élévations latérales poulie', 'élévations croisées', 'cable lateral raise', 'Cable Lateral Raise (Both Arms)'],
   ['Rowing menton (poulie basse)', 'Développé épaules (poulie)'], 'iso')
IMG('Élévations latérales croisées (poulie, deux bras)',
    voir="Debout entre deux poulies basses, câbles croisés en X devant les cuisses, une poignée dans chaque main.",
    depart="Mains croisées devant les hanches, bras presque tendus.",
    arrivee="Bras écartés à hauteur des épaules, câbles en X devant le buste.",
    angle=A, muscles=M)

FC('Élévations latérales (élastique)',
   "Les élévations latérales avec un élastique sous les pieds. La résistance augmente en montant, et ça se fait partout, même en voyage.",
   ["Plus tes pieds sont écartés sur l'élastique, plus c'est dur.",
    "Croise l'élastique devant tes tibias pour avoir de la tension dès le départ.",
    "Contrôle la descente : l'élastique veut ramener tes bras d'un coup.",
    R_MONTE],
   ["Élastique trop dur : tu ne montes plus jusqu'aux épaules.",
    "Laisser l'élastique claquer les bras contre le corps.",
    "Pencher le buste sur le côté pour finir."],
   ['élévations latérales élastique', 'élastique épaules', 'band lateral raise', 'Band Lateral Raise'],
   ['Rowing menton (élastique)', 'Développé épaules (élastique)', 'Pompes piquées'], 'iso')
IMG('Élévations latérales (élastique)',
    voir="Debout sur le milieu d'un élastique, pieds à largeur de hanches, une poignée dans chaque main.",
    depart="Mains le long des cuisses, élastique déjà un peu tendu.",
    arrivee="Bras écartés à hauteur des épaules, élastique tendu de chaque côté.",
    angle=A, muscles=M)

FC('Élévations latérales assis (haltères)',
   "Les élévations latérales assis au bout d'un banc. Assis, tu ne peux plus t'aider des jambes ni du dos : l'épaule fait tout le travail.",
   ["Assieds-toi droit au bout du banc, pieds bien à plat au sol.",
    "Commence avec les haltères sur les côtés du banc, pas devant les cuisses.",
    "Prends un peu plus léger que debout.",
    R_MONTE],
   ["Se pencher en arrière pour monter.",
    "Poser les haltères sur le banc pour se reposer en bas."],
   ['élévations latérales assis', 'seated lateral raise', 'Seated Dumbbell Lateral Raise'],
   ['Développé épaules assis (haltères)', 'Rowing menton (haltères)'], 'iso')
IMG('Élévations latérales assis (haltères)',
    voir="Assis au bout d'un banc plat, buste droit, pieds au sol, un haltère dans chaque main.",
    depart="Haltères pendants de chaque côté du banc.",
    arrivee="Bras écartés à hauteur des épaules, coudes à peine pliés.",
    angle=A, muscles=M)

FC('Élévation latérale unilatérale (haltère)',
   "Les élévations latérales un bras à la fois, l'autre main tenue à un support. Tu te concentres mieux sur chaque épaule et tu repères le côté faible.",
   ["Tiens un poteau ou un banc avec la main libre pour rester stable.",
    "Penche-toi un tout petit peu vers le support : le bras monte plus librement sur le côté.",
    "Commence par ton côté le plus faible et fais le même nombre avec l'autre.",
    R_MONTE],
   ["Tirer sur le support pour aider le bras à monter.",
    "Tourner le buste vers l'haltère."],
   ['élévation latérale un bras', 'single arm lateral raise', 'Single-Arm Dumbbell Lateral Raise'],
   ['Rowing menton (haltères)', 'Développé épaules unilatéral (haltère)'], 'iso', unilateral=True)
IMG('Élévation latérale unilatérale (haltère)',
    voir="Debout, une main tient un poteau, l'autre tient un haltère, coude à peine plié.",
    depart="Haltère le long de la cuisse, buste légèrement penché vers le poteau.",
    arrivee="Bras écarté sur le côté à hauteur de l'épaule.",
    angle=A, muscles=M)

FC('Élévations latérales couché sur banc incliné (haltère)',
   "Allongé sur le côté sur un banc incliné, tu montes l'haltère jusqu'à la verticale. L'effort est le plus dur en bas, là où il est presque nul debout.",
   ["Règle le banc vers 30 à 45° et cale ton aisselle sur le haut du dossier.",
    "Pars bras devant la cuisse, coude un peu plié.",
    "Arrête quand le bras est vertical : au-delà, l'épaule se repose.",
    R_MONTE],
   ["Rouler sur le ventre ou sur le dos pendant le mouvement.",
    "Prendre une charge aussi lourde que debout."],
   ['élévation latérale couché', 'side lying lateral raise', 'Lying Incline Lateral Raise'],
   ['Rowing menton (haltères)', 'Développé épaules assis (haltères)'], 'iso', unilateral=True)
IMG('Élévations latérales couché sur banc incliné (haltère)',
    voir="Banc incliné à 45°, allongé sur le côté contre le dossier, haltère dans la main du dessus.",
    depart="Bras du dessus tendu le long du corps, haltère devant la cuisse.",
    arrivee="Bras vertical au-dessus de l'épaule, haltère pointé vers le plafond.",
    angle=A, muscles=M)

FC('Élévations latérales en Y (haltères)',
   "Tu montes les bras en diagonale, en forme de Y, un peu devant toi. En plus du milieu de l'épaule, ça fait travailler le bas des trapèzes.",
   ["Garde les pouces tournés vers le plafond pendant toute la montée.",
    "Les bras montent un peu devant le corps, à mi-chemin entre l'avant et les côtés.",
    "Prends très léger : le bas des trapèzes est un petit muscle.",
    R_MONTE],
   ["Se cambrer pour monter les bras au-dessus de la tête.",
    "Hausser les épaules au lieu de les garder basses."],
   ['élévation en Y', 'Y raise', 'Y raise haltères'],
   ['Y-T-W au sol ou sur banc', 'Face pull (poulie, corde)'], 'iso')
IMG('Élévations latérales en Y (haltères)',
    voir="Debout, un haltère léger dans chaque main, pouces vers le haut.",
    depart="Haltères devant les cuisses, bras tendus.",
    arrivee="Bras tendus au-dessus de la tête en forme de Y, un peu devant le corps.",
    angle=A, muscles="Milieu des épaules et bas des trapèzes en rouge vif ; avant des épaules et haut des trapèzes en rouge clair.")

FC('Élévation en Y (poulie)',
   "La version poulie de l'élévation en Y, entre deux poulies basses. Le câble garde la tension en bas, là où l'haltère n'en a presque pas.",
   ["Règle les deux poulies tout en bas et croise les câbles devant toi.",
    "Recule d'un petit pas pour que les câbles partent en diagonale.",
    "Finis les mains au-dessus de la tête, bras en V bien ouvert.",
    R_MONTE],
   ["Plier les coudes pour aider.",
    "Laisser les câbles ramener les bras trop vite en bas."],
   ['Y raise poulie', 'cable Y raise', 'Cable Y-Raise'],
   ['Y-T-W au sol ou sur banc', 'Face pull (poulie, corde)', 'Oiseau aux poulies croisées'], 'iso')
IMG('Élévation en Y (poulie)',
    voir="Debout entre deux poulies basses, câbles croisés devant les cuisses, pouces vers le haut.",
    depart="Mains croisées devant les hanches.",
    arrivee="Bras tendus au-dessus de la tête en forme de Y, câbles croisés devant le buste.",
    angle=A, muscles="Milieu des épaules et bas des trapèzes en rouge vif ; avant des épaules et haut des trapèzes en rouge clair.")

FC('Élévations 3 directions (haltères)',
   "Un enchaînement qui travaille les trois parties de l'épaule : devant, sur les côtés, puis buste penché. Idéal en fin de séance pour finir les épaules.",
   ["Prends des haltères légers : l'enchaînement fatigue vite.",
    "Compte une répétition quand les trois directions sont faites.",
    "Pour la partie penchée, buste presque parallèle au sol, dos plat.",
    R_MONTE],
   ["Bâcler une direction parce que la fatigue arrive.",
    "Se redresser pendant la partie penchée."],
   ['élévations 3 faces', 'triple élévation', '3 way raise', '3-Way Shoulder Raise'],
   ['Développé épaules assis (haltères)', 'Oiseau penché (haltères)', 'Élévations frontales (haltères)'], 'iso')
IMG('Élévations 3 directions (haltères)',
    voir="Debout, un haltère léger dans chaque main, trois positions montrées côte à côte.",
    depart="Haltères devant les cuisses, puis bras montés devant à hauteur d'épaules.",
    arrivee="Bras écartés sur les côtés, puis buste penché, bras ouverts vers l'arrière.",
    angle=A, muscles="Avant, milieu et arrière des épaules en rouge vif ; haut des trapèzes en rouge clair.")

FC('Élévations latérales (kettlebells)',
   "Les élévations latérales avec une kettlebell dans chaque main. Le poids est décalé sous la poignée, ce qui demande plus de contrôle du poignet.",
   ["Tiens la poignée bien serrée, la boule pend sous la main.",
    "Garde le poignet droit : il ne doit pas plier sous le poids de la boule.",
    "Commence très léger, la boule paraît plus lourde qu'un haltère du même poids.",
    R_MONTE],
   ["Laisser la boule se balancer entre deux répétitions.",
    "Poignets qui plient vers le bas en haut du mouvement."],
   ['élévations latérales kettlebell', 'kettlebell lateral raise', 'Kettlebell Lateral Raise'],
   ['Rowing menton (kettlebell)', 'Développé épaules (kettlebell)'], 'iso')
IMG('Élévations latérales (kettlebells)',
    voir="Debout, une kettlebell légère dans chaque main, boule sous la poignée.",
    depart="Kettlebells le long des cuisses.",
    arrivee="Bras écartés à hauteur des épaules, poignets droits, boules sous les mains.",
    angle=A, muscles=M)

FC('Élévations latérales derrière le dos (poulie)',
   "Élévation latérale à un bras, le câble passe derrière ton dos. Le bras part un peu en arrière du corps, ce qui étire bien le milieu de l'épaule.",
   ["Poulie tout en bas, tiens la poignée avec la main la plus loin de la machine.",
    "Fais passer le câble derrière tes fessiers, pas devant.",
    "Tiens la machine avec l'autre main pour rester bien droit.",
    R_MONTE],
   ["Laisser le câble frotter contre le dos ou la hanche.",
    "Tourner les épaules vers la poulie au retour."],
   ['élévation derrière le dos', 'behind the back lateral raise', 'Behind-the-Back Cable Lateral Raise'],
   ['Rowing menton (poulie basse)', 'Développé épaules (poulie)'], 'iso', unilateral=True)
IMG('Élévations latérales derrière le dos (poulie)',
    voir="Debout de profil à une poulie basse, câble passé derrière les fessiers jusqu'à la main éloignée.",
    depart="Main derrière la hanche, bras presque tendu.",
    arrivee="Bras écarté sur le côté à hauteur de l'épaule, câble derrière le dos.",
    angle=A, muscles=M)

FC('Lu raise (disques ou haltères)',
   "Une élévation latérale qui ne s'arrête pas aux épaules : les bras montent jusqu'au-dessus de la tête. Elle travaille l'épaule et le haut du dos, très léger.",
   ["Prends des disques de 1 à 5 kg : c'est un exercice de contrôle.",
    "Bras tendus, pouces vers le haut, tu montes en un seul grand arc.",
    "Ne monte au-dessus de la tête que si tes épaules sont souples et sans douleur.",
    R_MONTE],
   ["Se cambrer pour amener les bras en haut.",
    "Prendre trop lourd et plier les coudes."],
   ['Lu raise', 'élévation complète', 'élévation Lu Xiaojun', 'Lu Raise'],
   ['Développé militaire debout (barre)', 'Y-T-W au sol ou sur banc'], 'iso')
IMG('Lu raise (disques ou haltères)',
    voir="Debout, un petit disque dans chaque main, bras tendus, pouces vers le haut.",
    depart="Disques le long des cuisses.",
    arrivee="Bras tendus au-dessus de la tête, disques presque l'un au-dessus de l'autre.",
    angle=A, muscles=M)

FC('Élévations latérales partielles (haltères)',
   "Des élévations latérales sur la moitié basse du mouvement, enchaînées vite. Elles servent à finir l'épaule quand tu ne montes plus jusqu'en haut.",
   ["Fais-les juste après une série complète, avec les mêmes haltères.",
    "Vise la brûlure : 15 à 25 petites montées sans pause.",
    "Coudes légèrement pliés, les haltères ne touchent jamais les cuisses.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Monter de moins en moins haut jusqu'à ne plus bouger.",
    "Balancer le buste pour garder le rythme."],
   ['élévations partielles', 'demi élévations', 'lateral partials', 'Partial Lateral Raise'],
   ['Rowing menton (haltères)', 'Développé épaules assis (haltères)'], 'iso')
IMG('Élévations latérales partielles (haltères)',
    voir="Debout, un haltère dans chaque main, coudes légèrement pliés.",
    depart="Haltères à quelques centimètres des cuisses.",
    arrivee="Bras écartés à mi-hauteur, environ à 45° du corps.",
    angle=A, muscles=M)

FC('Élévations latérales penché en avant, appui incliné (haltère)',
   "Élévation latérale à un bras, buste penché en avant, une main posée sur un banc incliné. Le buste bloqué empêche toute aide du corps.",
   ["Pose la main libre sur le haut du dossier, bras tendu, pour bloquer le buste.",
    "Laisse l'haltère pendre sous l'épaule avant de monter.",
    "Monte le bras sur le côté, dans le prolongement de l'épaule.",
    R_MONTE],
   ["Tourner le buste en montant.",
    "Tirer l'haltère vers l'arrière comme un rowing."],
   ['élévation latérale penché', 'élévation appui banc', 'lean away lateral raise', 'Lean-Away Lateral Raise'],
   ['Oiseau penché (haltères)', 'Rowing menton (haltères)'], 'iso', unilateral=True)
IMG('Élévations latérales penché en avant, appui incliné (haltère)',
    voir="Debout à côté d'un banc incliné, une main sur le haut du dossier, buste penché, haltère dans l'autre main.",
    depart="Haltère pendant sous l'épaule, bras presque tendu.",
    arrivee="Bras écarté sur le côté à hauteur de l'épaule.",
    angle=A, muscles=M)

# --- Rowing assis (rowing_assis) -------------------------------------------------------------------------------
A = "De profil, côté droit, caméra à hauteur du buste."
M = "Grand dorsal et milieu du dos en rouge vif ; arrière des épaules et biceps en rouge clair."

IMG('Tirage horizontal prise serrée neutre (poulie basse, triangle)',
    voir="Banc de tirage à la poulie basse, poignée en triangle, pieds sur les cales, genoux un peu pliés.",
    depart="Bras tendus vers la poulie, buste droit, épaules un peu tirées vers l'avant.",
    arrivee="Triangle contre le nombril, coudes en arrière le long du corps, omoplates serrées.",
    angle=A, muscles=M)

FC('Tirage horizontal prise large pronation (poulie basse)',
   "Le tirage assis avec une barre longue tenue large, paumes vers le bas. Les coudes s'ouvrent : ça vise le milieu du dos et l'arrière des épaules.",
   ["Prends la barre un peu plus large que les épaules, paumes vers le sol.",
    "Tire la barre vers le bas de la poitrine, coudes à hauteur des côtes ou un peu plus haut.",
    "En fin de tirage, pense à rapprocher les omoplates, pas à reculer le buste.",
    R_TIRE],
   ["Coudes collés au corps : la cible n'est plus la même.",
    "Poignets cassés vers l'arrière."],
   ['tirage horizontal large', 'rowing prise large poulie', 'wide grip cable row', 'Wide-Grip Seated Cable Row'],
   ['Rowing T-bar prise large (machine)', 'Oiseau penché (haltères)', 'Rowing poitrine appuyée sur banc incliné (haltères)'], 'poly')
IMG('Tirage horizontal prise large pronation (poulie basse)',
    voir="Banc de tirage à la poulie basse, barre droite longue tenue large en pronation, pieds sur les cales.",
    depart="Bras tendus, barre devant les pieds, buste droit.",
    arrivee="Barre au bas de la poitrine, coudes ouverts sur les côtés, omoplates serrées.",
    angle=A, muscles="Milieu du dos et arrière des épaules en rouge vif ; grand dorsal en rouge clair.")

FC('Rowing assis (machine guidée, poitrine appuyée)',
   "Le rowing assis dans une machine, la poitrine contre un coussin. Le bas du dos est protégé et tu ne peux pas tricher avec le buste.",
   ["Règle le siège pour que les poignées arrivent à hauteur du bas de la poitrine.",
    "Règle le coussin pour que tes bras soient juste tendus au départ.",
    "Poignées verticales pour le grand dorsal, horizontales pour le milieu du dos.",
    R_TIRE],
   ["Décoller la poitrine du coussin pour tirer plus lourd.",
    "Laisser la charge revenir d'un coup."],
   ['rowing machine', 'tirage machine', 'seated row machine', 'Seated Row Machine'],
   ['Rowing poitrine appuyée sur banc incliné (haltères)', 'Rowing unilatéral (haltère, appui sur banc)', 'Rowing inversé (barre, australien)'], 'poly')
IMG('Rowing assis (machine guidée, poitrine appuyée)',
    voir="Machine de rowing guidée, assis, poitrine contre le coussin, poignées verticales.",
    depart="Bras tendus vers les poignées, épaules un peu en avant.",
    arrivee="Poignées au niveau des côtes, coudes en arrière, omoplates serrées.",
    angle=A, muscles=M)

FC('Tirage horizontal unilatéral (poulie basse)',
   "Le tirage assis un bras à la fois, avec une poignée simple. Le coude recule plus loin, pour un étirement et une contraction plus complets.",
   ["Tiens la poignée paume vers l'intérieur et tire vers la hanche.",
    "Au retour, laisse l'épaule avancer et le buste tourner un peu vers la poulie.",
    "Pose la main libre sur ta cuisse pour garder l'équilibre.",
    R_TIRE],
   ["Tourner tout le buste pour tirer au lieu d'utiliser le dos.",
    "Faire plus de répétitions d'un côté que de l'autre."],
   ['tirage un bras', 'rowing unilatéral poulie', 'single arm cable row', 'Single-Arm Seated Cable Row'],
   ['Rowing unilatéral (haltère, appui sur banc)', 'Rowing unilatéral (kettlebell)', 'Rowing Meadows (landmine, un bras)'], 'poly', unilateral=True)
IMG('Tirage horizontal unilatéral (poulie basse)',
    voir="Banc de tirage à la poulie basse, poignée simple dans une main, l'autre main sur la cuisse.",
    depart="Bras tendu vers la poulie, épaule avancée.",
    arrivee="Poignée contre la hanche, coude loin derrière le buste.",
    angle=A, muscles=M)

FC('Rowing haut, coudes ouverts (machine)',
   "Une machine où tu tires des poignées placées en haut et devant toi, vers le bas et l'arrière. Coudes ouverts, elle vise le haut du dos et l'arrière des épaules.",
   ["Règle le siège pour attraper les poignées bras tendus, sans décoller les fesses.",
    "Tire en diagonale vers le haut des côtes, coudes ouverts.",
    "Cale tes cuisses sous les boudins si la machine en a.",
    R_TIRE],
   ["Hausser les épaules en début de tirage.",
    "Raccourcir le retour au lieu d'étirer le dos."],
   ['rowing haut', 'rowing convergent haut', 'high row', 'High Row Machine'],
   ['Tirage vertical prise large (poulie)', 'Rowing T-bar prise large (machine)', 'Face pull (poulie, corde)'], 'poly')
IMG('Rowing haut, coudes ouverts (machine)',
    voir="Machine de rowing haut à disques, assis, poitrine contre le coussin, poignées en haut devant.",
    depart="Bras tendus vers le haut et l'avant, mains sur les poignées.",
    arrivee="Poignées à hauteur de la poitrine, coudes ouverts loin derrière.",
    angle=A, muscles="Milieu du dos, arrière des épaules et grand dorsal en rouge vif ; biceps en rouge clair.")

FC('Rowing assis (élastique)',
   "Le tirage assis au sol, avec un élastique sous les pieds ou accroché devant toi. C'est la version maison du tirage à la poulie.",
   ["Assieds-toi sur une serviette pliée si tu as du mal à garder le dos droit.",
    "Enroule l'élastique autour des pieds pour le raccourcir et durcir l'exercice.",
    "Tiens deux secondes coudes en arrière : c'est là que l'élastique tire le plus.",
    R_TIRE],
   ["S'enrouler le dos au retour.",
    "Élastique mal calé qui glisse des pieds."],
   ['rowing élastique', 'tirage élastique', 'seated band row', 'Seated Band Row'],
   ['Rowing inversé sous une table', 'Rowing à la serviette (towel row)', 'Rowing unilatéral (haltère, appui sur banc)'], 'poly')
IMG('Rowing assis (élastique)',
    voir="Assis au sol, jambes tendues, élastique passé sous la plante des pieds, une extrémité dans chaque main.",
    depart="Bras tendus vers les pieds, dos droit.",
    arrivee="Mains contre le ventre, coudes en arrière, omoplates serrées.",
    angle=A, muscles=M)

FC('Rowing assis convergent (machine à disques)',
   "Un rowing assis sur une machine à disques, poitrine appuyée, où les poignées se rapprochent en fin de tirage. Chaque bras a son levier.",
   ["Charge le même nombre de disques des deux côtés.",
    "Laisse les poignées s'écarter vers l'avant au retour pour bien étirer le dos.",
    "Tu peux tirer un bras après l'autre pour corriger un côté plus faible.",
    R_TIRE],
   ["Laisser les leviers taper en bout de course.",
    "Décoller la poitrine du coussin."],
   ['rowing convergent', 'rowing machine à disques', 'plate loaded row', 'Plate-Loaded Seated Row'],
   ['Rowing T-bar poitrine appuyée (machine)', 'Rowing poitrine appuyée sur banc incliné (haltères)', 'Rowing penché (barre, pronation)'], 'poly')
IMG('Rowing assis convergent (machine à disques)',
    voir="Machine de rowing à disques avec deux leviers séparés, assis, poitrine contre le coussin.",
    depart="Bras tendus, poignées écartées devant toi.",
    arrivee="Poignées rapprochées au niveau des côtes, coudes en arrière.",
    angle=A, muscles=M)

FC('Tirage horizontal à la corde (poulie basse)',
   "Le tirage assis avec une corde à la place du triangle. Tu écartes les mains en fin de tirage : le milieu du dos et l'arrière des épaules travaillent plus.",
   ["Tiens la corde juste sous les boules, pouces vers le haut.",
    "En fin de tirage, écarte les mains de chaque côté du ventre.",
    "Tire vers le bas des côtes, pas vers la poitrine.",
    R_TIRE],
   ["Garder les mains collées : tu perds l'intérêt de la corde.",
    "Lâcher la tension au retour."],
   ['rowing corde', 'tirage corde', 'rope cable row', 'Rope Seated Cable Row'],
   ['Rowing deltoïdes arrière (poulie, corde)', 'Rowing unilatéral (haltère, appui sur banc)', 'Rowing inversé (sangles TRX)'], 'poly')
IMG('Tirage horizontal à la corde (poulie basse)',
    voir="Banc de tirage à la poulie basse, corde tenue juste sous les boules, pouces vers le haut.",
    depart="Bras tendus vers la poulie, mains rapprochées.",
    arrivee="Mains écartées de chaque côté du ventre, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing debout (élastique)',
   "Le rowing debout, élastique accroché devant toi à hauteur du ventre. Pratique à la maison ou pour échauffer le dos avant une séance.",
   ["Accroche l'élastique à un point solide, porte bien fermée ou poteau.",
    "Recule jusqu'à sentir la tension bras tendus, genoux un peu pliés.",
    "Tire les coudes vers l'arrière en restant gainé, sans te pencher en arrière.",
    R_TIRE],
   ["Se pencher en arrière pour tirer.",
    "Point d'accroche qui glisse ou qui cède."],
   ['rowing debout élastique', 'standing band row', 'Standing Band Row'],
   ['Rowing inversé sous une table', 'Rowing à la serviette (towel row)', 'Face pull (élastique)'], 'poly')
IMG('Rowing debout (élastique)',
    voir="Debout, élastique accroché à un poteau à hauteur du ventre, une poignée dans chaque main, genoux souples.",
    depart="Bras tendus vers le poteau, élastique un peu tendu.",
    arrivee="Mains contre les côtes, coudes en arrière, omoplates serrées.",
    angle=A, muscles=M)

FC('Rowing debout (poulie)',
   "Le tirage horizontal debout, face à une poulie réglée à hauteur de poitrine. Il demande du gainage, car rien ne te tient le dos.",
   ["Règle la poulie à hauteur du bas de la poitrine.",
    "Pieds à largeur de hanches, un pied un peu devant si tu as besoin de stabilité.",
    "Garde les fessiers serrés pour ne pas te faire tirer vers l'avant.",
    R_TIRE],
   ["Se laisser tirer vers la poulie au retour.",
    "Charge trop lourde : tu recules le buste au lieu de tirer."],
   ['rowing debout poulie', 'standing cable row', 'Standing Cable Row'],
   ['Rowing inversé (barre, australien)', 'Rowing unilatéral (haltère, appui sur banc)', 'Rowing penché (barre, pronation)'], 'poly')
IMG('Rowing debout (poulie)',
    voir="Debout face à une poulie à hauteur de poitrine, poignée triangle ou barre, genoux souples.",
    depart="Bras tendus vers la poulie, buste droit et gainé.",
    arrivee="Poignée contre le ventre, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing unilatéral (machine)',
   "Le rowing assis à la machine, un bras après l'autre, poitrine appuyée. Utile pour équilibrer un côté plus faible.",
   ["Pose l'autre main sur la poignée libre ou sur le coussin pour rester droit.",
    "Pousse la poitrine contre le coussin pendant tout le tirage.",
    "Laisse l'épaule partir vers l'avant à la fin du retour pour étirer le dos.",
    R_TIRE],
   ["Tourner le buste pour aider le bras.",
    "Oublier de faire autant de répétitions avec l'autre bras."],
   ['rowing machine un bras', 'single arm machine row', 'Single-Arm Machine Row'],
   ['Rowing unilatéral (haltère, appui sur banc)', 'Rowing unilatéral (kettlebell)', 'Rowing Kroc (haltère lourd)'], 'poly', unilateral=True)
IMG('Rowing unilatéral (machine)',
    voir="Machine de rowing guidée, assis, poitrine contre le coussin, une seule poignée tenue.",
    depart="Bras tendu vers la poignée, l'autre main sur le coussin.",
    arrivee="Poignée au niveau des côtes, coude loin derrière.",
    angle=A, muscles=M)

FC('Rowing unilatéral debout à la poulie (shotgun row)',
   "Un rowing debout à un bras, face à la poulie basse, avec une légère rotation du buste. Le coude finit loin derrière la hanche : le grand dorsal serre fort.",
   ["Mets-toi en fente, le pied opposé au bras qui tire devant.",
    "Tire la poignée vers ta poche arrière, pas vers la poitrine.",
    "Au retour, laisse le bras s'allonger vers la poulie, épaule un peu devant.",
    R_TIRE],
   ["Tourner tout le buste au lieu de tirer avec le dos.",
    "Poulie trop haute : tu tires vers la poitrine."],
   ['shotgun row', 'rowing unilatéral debout', 'Shotgun Row'],
   ['Rowing unilatéral (haltère, appui sur banc)', 'Rowing Meadows (landmine, un bras)', 'Rowing unilatéral (kettlebell)'], 'poly', unilateral=True)
IMG('Rowing unilatéral debout à la poulie (shotgun row)',
    voir="Debout en fente face à une poulie basse, poignée simple dans une main, buste un peu penché.",
    depart="Bras tendu vers la poulie, épaule avancée.",
    arrivee="Poignée contre la hanche, coude loin derrière, buste légèrement tourné.",
    angle=A, muscles=M)

FC('Tirage horizontal supination (poulie basse)',
   "Le tirage assis avec une barre droite tenue paumes vers le haut. Les coudes restent près du corps : le grand dorsal et les biceps travaillent plus.",
   ["Prends la barre à largeur d'épaules, paumes vers le plafond.",
    "Tire vers le nombril en gardant les coudes près du corps.",
    "Garde les poignets droits, la barre repose dans la paume.",
    R_TIRE],
   ["Finir le mouvement en pliant seulement les bras.",
    "Prise trop large : les poignets souffrent."],
   ['tirage supination', 'rowing prise inversée', 'underhand cable row', 'Underhand Seated Cable Row'],
   ['Tractions supination (chin-up)', 'Rowing penché supination (barre)', 'Rowing inversé prise supination'], 'poly')
IMG('Tirage horizontal supination (poulie basse)',
    voir="Banc de tirage à la poulie basse, barre droite tenue à largeur d'épaules, paumes vers le haut.",
    depart="Bras tendus vers la poulie, buste droit.",
    arrivee="Barre contre le nombril, coudes le long du corps.",
    angle=A, muscles=M)

FC('Rowing à genoux unilatéral (poulie)',
   "Un tirage à un bras, un genou au sol face à la poulie. Le bassin est bloqué, donc impossible de tricher avec les jambes.",
   ["Règle la poulie à hauteur de ta poitrine quand tu es à genoux.",
    "Pose au sol le genou du côté qui tire, l'autre pied devant.",
    "Mets un tapis ou une serviette sous le genou.",
    R_TIRE],
   ["Se pencher sur le côté pour tirer.",
    "Laisser les hanches tourner vers la poulie."],
   ['rowing à genoux', 'half kneeling cable row', 'Half-Kneeling Cable Row'],
   ['Rowing unilatéral (haltère, appui sur banc)', 'Rowing unilatéral (kettlebell)'], 'poly', unilateral=True)
IMG('Rowing à genoux unilatéral (poulie)',
    voir="Un genou au sol face à une poulie à hauteur de poitrine, l'autre pied devant, poignée simple en main.",
    depart="Bras tendu vers la poulie, buste droit.",
    arrivee="Poignée contre les côtes, coude en arrière.",
    angle=A, muscles=M)

# --- Rowing à la barre (rowing_barre) --------------------------------------------------------------------------
A = "De profil, côté droit, caméra à hauteur des hanches."
M = "Grand dorsal et milieu du dos en rouge vif ; arrière des épaules, biceps et bas du dos en rouge clair."

IMG('Rowing penché (barre, pronation)',
    voir="Debout, buste penché à 45°, dos plat, genoux fléchis, barre tenue paumes vers le bas.",
    depart="Barre bras tendus sous les épaules, devant les genoux.",
    arrivee="Barre contre le nombril, coudes en arrière, omoplates serrées.",
    angle=A, muscles=M)

FC('Rowing Pendlay (barre)',
   "Un rowing où la barre repart du sol à chaque répétition, buste presque à l'horizontale. Chaque tirage part d'un arrêt complet : force et explosivité.",
   ["Place la barre au-dessus du milieu des pieds avant chaque répétition.",
    "Le buste reste parallèle au sol : il ne se relève pas en tirant.",
    "Tire vite et fort, puis repose la barre en contrôle, sans la lâcher.",
    "Prends ton air barre au sol, souffle une fois la barre contre la poitrine."],
   ["Se redresser à chaque tirage.",
    "Faire rebondir la barre sur le sol.",
    "Dos qui s'arrondit pour atteindre la barre."],
   ['Pendlay row', 'rowing Pendlay', 'rowing depuis le sol', 'Pendlay Row'],
   ['Rowing T-bar (landmine)', 'Rowing Kroc (haltère lourd)', 'Rowing unilatéral (haltère, appui sur banc)'], 'poly')
IMG('Rowing Pendlay (barre)',
    voir="Barre chargée posée au sol, buste parallèle au sol, dos plat, prise un peu plus large que les épaules.",
    depart="Barre au sol, bras tendus.",
    arrivee="Barre contre le bas de la poitrine, buste toujours horizontal.",
    angle=A, muscles=M)

FC('Rowing penché (Smith machine)',
   "Le rowing penché avec la barre guidée de la Smith machine. La trajectoire est fixe : tu penses seulement à tirer avec le dos.",
   ["Règle les sécurités juste sous la position bras tendus.",
    "Recule les pieds pour que la barre descende devant les tibias, pas dessus.",
    "Tourne les poignets pour décrocher et raccrocher la barre en sécurité.",
    R_TIRE],
   ["Se placer trop près : la barre frotte les cuisses.",
    "Oublier de reverrouiller la barre en fin de série."],
   ['rowing smith', 'rowing barre guidée', 'smith machine row', 'Smith Machine Bent-Over Row'],
   ['Rowing T-bar poitrine appuyée (machine)', 'Rowing unilatéral (haltère, appui sur banc)', 'Rowing assis (machine guidée, poitrine appuyée)'], 'poly')
IMG('Rowing penché (Smith machine)',
    voir="Smith machine, buste penché à 45°, dos plat, barre guidée tenue paumes vers le bas.",
    depart="Barre bras tendus devant les genoux.",
    arrivee="Barre contre le nombril, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing penché supination (barre)',
   "Le rowing penché paumes vers le haut. Les coudes restent près du corps : le grand dorsal et les biceps travaillent plus.",
   ["Prends la barre à largeur d'épaules, paumes tournées vers l'avant.",
    "Tire la barre vers le bas du ventre, coudes qui frôlent les côtes.",
    "Redresse un peu plus le buste qu'en pronation si tes bras tirent trop.",
    R_TIRE],
   ["Tirer avec les biceps en avançant les coudes.",
    "Prise trop serrée qui fait mal aux poignets."],
   ['rowing supination', 'rowing prise inversée', 'underhand row', 'Underhand Barbell Row'],
   ['Tirage horizontal supination (poulie basse)', 'Tractions supination (chin-up)', 'Rowing inversé prise supination'], 'poly')
IMG('Rowing penché supination (barre)',
    voir="Debout, buste penché à 45°, dos plat, barre tenue paumes vers l'avant, à largeur d'épaules.",
    depart="Barre bras tendus devant les genoux.",
    arrivee="Barre contre le bas du ventre, coudes le long du corps.",
    angle=A, muscles="Grand dorsal et milieu du dos en rouge vif ; biceps et arrière des épaules en rouge clair.")

FC('Rowing penché (élastique)',
   "Le rowing penché avec un élastique sous les pieds. Bonne option à la maison, plus doux pour le bas du dos qu'une barre lourde.",
   ["Écarte les pieds sur l'élastique pour augmenter la résistance.",
    "Croise l'élastique en X devant toi pour que les mains montent le long du corps.",
    "Tiens une seconde en haut, là où l'élastique tire le plus.",
    R_TIRE],
   ["Se relever un peu plus à chaque répétition.",
    "Élastique qui glisse sous les pieds."],
   ['rowing élastique', 'band row', 'Band Bent-Over Row'],
   ['Rowing inversé sous une table', 'Rowing unilatéral (haltère, appui sur banc)', 'Rowing à la serviette (towel row)'], 'poly')
IMG('Rowing penché (élastique)',
    voir="Debout sur un élastique, buste penché à 45°, dos plat, une poignée dans chaque main.",
    depart="Bras tendus sous les épaules, élastique un peu tendu.",
    arrivee="Mains près des hanches, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing penché (poulie)',
   "Le rowing penché face à la poulie basse, avec une barre. Le câble tire en diagonale et garde la tension en bas du mouvement.",
   ["Recule d'un ou deux pas pour que le câble parte en diagonale.",
    "Fléchis bien les genoux pour garder l'équilibre face à la poulie.",
    "Tire vers le nombril, coudes le long du corps.",
    R_TIRE],
   ["Se laisser tirer vers l'avant par le câble.",
    "Se placer trop près : le câble frotte les tibias."],
   ['rowing poulie', 'cable bent over row', 'Cable Bent-Over Row'],
   ['Tirage horizontal prise serrée neutre (poulie basse, triangle)', 'Rowing unilatéral (haltère, appui sur banc)', 'Rowing T-bar (landmine)'], 'poly')
IMG('Rowing penché (poulie)',
    voir="Face à une poulie basse, barre droite en main, buste penché à 45°, dos plat, genoux fléchis.",
    depart="Bras tendus vers la poulie, câble en diagonale.",
    arrivee="Barre contre le nombril, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing Seal (barre, buste à plat)',
   "Le rowing allongé sur le ventre sur un banc haut, la barre sous toi. Le buste est soutenu : ni le bas du dos ni l'élan ne peuvent aider.",
   ["Monte le banc sur des cales pour que la barre ne touche pas le sol bras tendus.",
    "Garde le menton et la poitrine sur le banc.",
    "Tire la barre jusqu'à toucher le dessous du banc.",
    R_TIRE],
   ["Lever la tête et la poitrine pour tirer plus haut.",
    "Banc trop bas : la barre touche le sol avant l'étirement."],
   ['seal row', 'rowing phoque', 'rowing à plat ventre barre', 'Seal Row'],
   ['Rowing sur banc plat, à plat ventre (haltères)', 'Rowing poitrine appuyée sur banc incliné (haltères)', 'Rowing T-bar poitrine appuyée (machine)'], 'poly')
IMG('Rowing Seal (barre, buste à plat)',
    voir="Allongé à plat ventre sur un banc plat surélevé, barre sous le banc, prise un peu plus large que les épaules.",
    depart="Bras tendus vers le sol, barre suspendue sous le banc.",
    arrivee="Barre contre le dessous du banc, coudes au-dessus du dos.",
    angle=A, muscles="Grand dorsal et milieu du dos en rouge vif ; arrière des épaules et biceps en rouge clair.")

FC('Rowing penché (trap bar)',
   "Le rowing penché debout dans la trap bar, poignées sur les côtés. La prise neutre et la charge centrée soulagent les épaules et le bas du dos.",
   ["Mets-toi bien au centre du cadre pour que la barre reste équilibrée.",
    "Prends les poignées hautes si tu manques de souplesse pour garder le dos plat.",
    "Tire les poignées vers les hanches, coudes le long du corps.",
    R_TIRE],
   ["Barre qui bascule vers l'avant : tu n'es pas centré.",
    "Hausser les épaules en tirant."],
   ['rowing trap bar', 'rowing hex bar', 'trap bar row', 'Trap Bar Bent-Over Row'],
   ['Rowing penché deux bras (haltères)', 'Rowing T-bar (landmine)', 'Rowing gorilla (kettlebells)'], 'poly')
IMG('Rowing penché (trap bar)',
    voir="Debout au centre d'une trap bar, buste penché à 45°, dos plat, poignées tenues paumes face à face.",
    depart="Bras tendus, barre sous les épaules.",
    arrivee="Poignées près des hanches, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing penché (barre EZ)',
   "Le rowing penché avec la barre coudée. La prise légèrement tournée soulage les poignets et les coudes.",
   ["Prends la barre sur les angles extérieurs, paumes vers le bas ou vers le haut selon ton confort.",
    "La barre étant courte, garde les mains à largeur d'épaules.",
    "Garde la barre près des cuisses pendant la montée.",
    R_TIRE],
   ["Barre qui part loin des jambes.",
    "Arrondir le dos en fin de série."],
   ['rowing EZ', 'rowing barre coudée', 'EZ bar row', 'EZ-Bar Bent-Over Row'],
   ['Rowing penché deux bras (haltères)', 'Rowing T-bar (landmine)', 'Tirage horizontal prise serrée neutre (poulie basse, triangle)'], 'poly')
IMG('Rowing penché (barre EZ)',
    voir="Debout, buste penché à 45°, dos plat, barre EZ tenue sur les angles extérieurs.",
    depart="Barre bras tendus devant les genoux.",
    arrivee="Barre contre le nombril, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing Yates (barre)',
   "Un rowing penché en supination, buste plus redressé, vers 30°. Il permet de charger lourd en visant le grand dorsal.",
   ["Penche juste assez pour que la barre parte de devant les genoux.",
    "Tire la barre vers le bas du ventre, coudes serrés contre les côtes.",
    "Utilise des sangles si ta prise lâche avant ton dos.",
    R_TIRE],
   ["Se redresser complètement : ça devient un haussement d'épaules.",
    "Donner un coup de hanches pour monter la charge."],
   ['Yates row', 'rowing Dorian Yates', 'Yates Row'],
   ['Rowing T-bar (landmine)', 'Rowing Kroc (haltère lourd)', 'Tirage horizontal supination (poulie basse)'], 'poly')
IMG('Rowing Yates (barre)',
    voir="Debout, buste penché à environ 30°, dos plat, barre tenue paumes vers l'avant.",
    depart="Barre bras tendus devant les cuisses, au-dessus des genoux.",
    arrivee="Barre contre le bas du ventre, coudes serrés en arrière.",
    angle=A, muscles=M)

FC('Rowing penché prise large (barre)',
   "Le rowing penché avec une prise bien plus large que les épaules. Les coudes s'ouvrent : ça cible le milieu du dos et l'arrière des épaules.",
   ["Écarte les mains d'une fois et demie la largeur des épaules.",
    "Tire la barre vers le bas de la poitrine, coudes ouverts.",
    "Prends nettement moins lourd qu'en prise normale.",
    R_TIRE],
   ["Tirer vers le nombril comme en prise normale.",
    "Hausser les épaules vers les oreilles."],
   ['rowing large', 'rowing prise large', 'wide grip row', 'Wide-Grip Barbell Row'],
   ['Rowing T-bar prise large (machine)', 'Oiseau penché (haltères)', 'Tirage horizontal prise large pronation (poulie basse)'], 'poly')
IMG('Rowing penché prise large (barre)',
    voir="Debout, buste penché à 45°, dos plat, barre tenue très large, paumes vers le bas.",
    depart="Barre bras tendus devant les genoux.",
    arrivee="Barre contre le bas de la poitrine, coudes ouverts sur les côtés.",
    angle=A, muscles="Milieu du dos et arrière des épaules en rouge vif ; grand dorsal en rouge clair.")

# --- Hip thrust (hip_thrust) -----------------------------------------------------------------------------------
A = "De profil, côté droit, caméra au niveau des hanches."
M = "Grand fessier en rouge vif ; ischios, quadriceps et moyen fessier en rouge clair."

IMG('Hip thrust (barre)',
    voir="Haut du dos contre un banc plat, barre avec mousse posée au pli des hanches, pieds à plat.",
    depart="Fesses près du sol, hanches pliées, barre tenue des deux mains.",
    arrivee="Hanches hautes, alignées avec les genoux et les épaules, tibias verticaux.",
    angle=A, muscles=M)

FC('Hip thrust au poids du corps',
   "Le hip thrust sans charge, le haut du dos sur un banc. Parfait pour apprendre le mouvement ou pour s'échauffer.",
   ["Croise les mains sur la poitrine ou pose-les sur les hanches.",
    "Fais des séries longues et tiens deux secondes en haut pour sentir les fessiers.",
    "Quand 20 répétitions deviennent faciles, passe à une jambe.",
    R_MONTE],
   ["Aller trop vite et rebondir en bas.",
    "Pousser avec le bas du dos plutôt qu'avec les fessiers."],
   ['hip thrust sans charge', 'pont de hanches', 'bodyweight hip thrust', 'Bodyweight Hip Thrust'],
   ['Pont fessier au sol', 'Kickback fessier (poulie, cheville)', 'Fentes arrière au poids du corps'], 'poly')
IMG('Hip thrust au poids du corps',
    voir="Haut du dos contre un banc plat, sans charge, mains croisées sur la poitrine, pieds à plat.",
    depart="Fesses près du sol, hanches pliées.",
    arrivee="Hanches hautes, corps aligné des genoux aux épaules.",
    angle=A, muscles=M)

FC('Hip thrust unilatéral',
   "Le hip thrust sur une seule jambe, l'autre levée. Chaque fessier travaille seul, et le bassin doit rester bien droit.",
   ["Ramène la jambe levée contre ta poitrine pour protéger le bas du dos.",
    "Garde les deux hanches à la même hauteur en montant.",
    "Pose le pied d'appui pour que le tibia soit vertical en position haute.",
    R_MONTE],
   ["Bassin qui penche du côté de la jambe levée.",
    "Lancer la jambe levée pour aider à monter."],
   ['hip thrust une jambe', 'single leg hip thrust', 'Single-Leg Hip Thrust'],
   ['Pont fessier au sol', 'Fente bulgare (haltères)', 'Kickback fessier (poulie, cheville)'], 'poly', unilateral=True)
IMG('Hip thrust unilatéral',
    voir="Haut du dos contre un banc, un pied à plat au sol, l'autre jambe levée genou plié.",
    depart="Fesses près du sol, jambe levée en l'air.",
    arrivee="Hanches hautes et à niveau, jambe toujours levée.",
    angle=A, muscles=M)

FC('Hip thrust (élastique)',
   "Le hip thrust avec un élastique tendu sur les hanches et bloqué sous le banc ou sous les mains. La résistance augmente en haut, où les fessiers serrent le plus.",
   ["Passe l'élastique sous les pieds du banc pour qu'il ne bouge pas.",
    "Choisis un élastique assez dur pour qu'il tire encore en bas.",
    "Tiens deux secondes en haut : c'est là que l'élastique est le plus tendu.",
    R_MONTE],
   ["Élastique qui glisse vers le ventre.",
    "Monter d'un coup et laisser l'élastique te ramener."],
   ['hip thrust élastique', 'band hip thrust', 'Band Hip Thrust'],
   ['Pont fessier au sol', 'Pull-through (poulie basse, corde)', 'Kickback fessier (poulie, cheville)'], 'poly')
IMG('Hip thrust (élastique)',
    voir="Haut du dos contre un banc, élastique passé sur les hanches et bloqué sous les pieds du banc.",
    depart="Fesses près du sol, élastique un peu tendu.",
    arrivee="Hanches hautes, élastique très tendu sur le bassin.",
    angle=A, muscles=M)

FC('Hip thrust (machine)',
   "Le hip thrust sur une machine dédiée : le dossier et la ceinture sont déjà en place. Plus rapide à installer qu'avec une barre et plus confortable.",
   ["Règle le dossier pour que le bas de tes omoplates s'y appuie.",
    "Ajuste la ceinture ou le coussin juste au pli des hanches.",
    "Place les pieds sur la plate-forme pour avoir les tibias verticaux en haut.",
    R_MONTE],
   ["Ceinture trop haute, sur le ventre.",
    "Pousser sur la pointe des pieds."],
   ['hip thrust machine', 'glute drive', 'Hip Thrust Machine'],
   ['Pont fessier (barre)', 'Kickback fessier (poulie, cheville)', 'Soulevé de terre roumain (haltères)'], 'poly')
IMG('Hip thrust (machine)',
    voir="Machine à hip thrust à disques, dos contre le dossier, ceinture rembourrée au pli des hanches.",
    depart="Hanches basses, pieds à plat sur la plate-forme.",
    arrivee="Hanches hautes, corps aligné des genoux aux épaules.",
    angle=A, muscles=M)

FC('Hip thrust (haltère)',
   "Le hip thrust avec un haltère posé au pli des hanches. Pratique à la maison ou quand les barres sont prises.",
   ["Pose l'haltère à l'horizontale sur les hanches et tiens-le par les deux bouts.",
    "Mets une serviette pliée dessous si l'haltère appuie sur les os du bassin.",
    "Quand ton haltère le plus lourd devient léger, fais une pause de deux secondes en haut.",
    R_MONTE],
   ["Haltère qui roule vers le ventre.",
    "Lâcher l'haltère pour se tenir au banc."],
   ['hip thrust haltère', 'dumbbell hip thrust', 'Dumbbell Hip Thrust'],
   ['Pont fessier au sol', 'Soulevé de terre roumain (haltères)', 'Fente bulgare (haltères)'], 'poly')
IMG('Hip thrust (haltère)',
    voir="Haut du dos contre un banc, un haltère posé à l'horizontale au pli des hanches, tenu aux deux bouts.",
    depart="Fesses près du sol.",
    arrivee="Hanches hautes, haltère toujours bien centré.",
    angle=A, muscles=M)

FC('Hip thrust (Smith machine)',
   "Le hip thrust sous la barre guidée de la Smith machine. La barre reste en place sur les hanches, tu n'as rien à équilibrer.",
   ["Place le banc pour que la barre descende pile au pli des hanches.",
    "Règle les sécurités juste sous la position basse.",
    "Mets une mousse sur la barre avant de te glisser dessous.",
    R_MONTE],
   ["Banc mal placé : la barre tombe sur le ventre.",
    "Oublier de tourner la barre pour la décrocher."],
   ['hip thrust smith', 'smith machine hip thrust', 'Smith Machine Hip Thrust'],
   ['Pont fessier (barre)', 'Presse à cuisses à 45° (machine)', 'Kickback fessier (poulie, cheville)'], 'poly')
IMG('Hip thrust (Smith machine)',
    voir="Smith machine, banc plat placé dessous, haut du dos contre le banc, barre guidée avec mousse sur les hanches.",
    depart="Fesses près du sol, mains sur la barre.",
    arrivee="Hanches hautes, barre montée le long des rails.",
    angle=A, muscles=M)

FC('Hip thrust b-stance (barre)',
   "Un hip thrust où une jambe fait presque tout : l'autre pied est avancé, posé sur le talon, juste pour l'équilibre. Le pas entre les deux et une jambe.",
   ["Avance le pied d'aide d'une demi-longueur de pied, pointe vers le plafond.",
    "Pense à pousser surtout avec la jambe arrière, l'autre ne fait que t'équilibrer.",
    "Prends environ la moitié de ta charge du hip thrust classique.",
    R_MONTE],
   ["Appuyer de plus en plus sur le pied avancé.",
    "Bassin qui tourne vers la jambe d'aide."],
   ['b-stance', 'hip thrust décalé', 'hip thrust b stance', 'B-Stance Hip Thrust'],
   ['Fente bulgare (haltères)', 'Pont fessier au sol', 'Kickback fessier (poulie, cheville)'], 'poly', unilateral=True)
IMG('Hip thrust b-stance (barre)',
    voir="Haut du dos contre un banc, barre sur les hanches, un pied à plat, l'autre avancé posé sur le talon.",
    depart="Fesses près du sol, pieds décalés.",
    arrivee="Hanches hautes, pied avancé toujours sur le talon.",
    angle=A, muscles=M)

FC('Hip thrust (kettlebell)',
   "Le hip thrust avec une kettlebell tenue sur les hanches. La charge se tient facilement, mais elle reste limitée.",
   ["Pose la kettlebell sur le côté, poignée vers tes pieds, et tiens-la à deux mains.",
    "Garde-la bien au centre du bassin pendant toute la montée.",
    "Ralentis la descente sur trois secondes pour compenser la charge légère.",
    R_MONTE],
   ["Kettlebell qui bascule sur le côté.",
    "Rebondir en bas pour relancer."],
   ['hip thrust kettlebell', 'kettlebell hip thrust', 'Kettlebell Hip Thrust'],
   ['Swing à deux mains (kettlebell)', 'Pont fessier au sol', 'Soulevé de terre roumain (haltères)'], 'poly')
IMG('Hip thrust (kettlebell)',
    voir="Haut du dos contre un banc, une kettlebell couchée sur les hanches, tenue à deux mains.",
    depart="Fesses près du sol.",
    arrivee="Hanches hautes, kettlebell bien centrée.",
    angle=A, muscles=M)

FC('Hip thrust avec pause (barre)',
   "Le hip thrust à la barre avec un arrêt de deux à trois secondes en haut. La pause supprime l'élan et fait brûler les fessiers.",
   ["Compte la pause dans ta tête, fessiers serrés à fond.",
    "Prends 10 à 20 % de moins que pour ton hip thrust normal.",
    "Si tu ne tiens plus la pause, la série est finie.",
    "Souffle en montant, respire calmement pendant la pause, inspire en redescendant."],
   ["Raccourcir la pause au fil de la série.",
    "Tenir la pause en se cambrant au lieu de serrer les fessiers."],
   ['hip thrust pause', 'paused hip thrust', 'Paused Hip Thrust'],
   ['Pont fessier (barre)', 'Kickback fessier (poulie, cheville)', 'Soulevé de terre roumain (barre)'], 'poly')
IMG('Hip thrust avec pause (barre)',
    voir="Haut du dos contre un banc, barre avec mousse sur les hanches, pieds à plat.",
    depart="Fesses près du sol, barre tenue des deux mains.",
    arrivee="Hanches hautes tenues immobiles, petit chronomètre affiché à côté.",
    angle=A, muscles=M)

# --- Fentes (fente) --------------------------------------------------------------------------------------------
A = "De trois quarts avant, caméra à hauteur des hanches."
M = "Quadriceps et grand fessier en rouge vif ; adducteurs, ischios et moyen fessier en rouge clair."
R_FENTE = "Inspire en descendant, souffle en remontant."

FC('Fentes avant (haltères)',
   "Un grand pas en avant, un haltère dans chaque main, puis retour. Ça travaille cuisses et fessiers une jambe à la fois, avec de l'équilibre en plus.",
   ["Fais un pas assez grand pour que le genou avant reste au-dessus de la cheville en bas.",
    "Garde les haltères le long du corps, épaules basses.",
    "Pousse fort sur le talon avant pour revenir en un seul mouvement.",
    R_FENTE],
   ["Pas trop court : le talon avant décolle.",
    "Buste qui tombe vers l'avant.",
    "Laisser le genou arrière taper le sol."],
   ['fentes', 'fentes haltères', 'fente avant', 'lunge', 'Dumbbell Forward Lunge'],
   ['Fente bulgare (haltères)', 'Montée sur banc (haltères)', 'Squat goblet (haltère)'], 'poly', unilateral=True)
IMG('Fentes avant (haltères)',
    voir="Debout, un haltère dans chaque main le long du corps, buste droit.",
    depart="Debout pieds à largeur de hanches.",
    arrivee="Grand pas en avant, genou avant au-dessus de la cheville, genou arrière près du sol.",
    angle=A, muscles=M)

FC('Fentes au poids du corps',
   "La fente sans charge, pour apprendre le mouvement ou travailler à la maison. Elle travaille les cuisses, les fessiers et l'équilibre.",
   ["Mets les mains sur les hanches pour vérifier qu'elles restent à niveau.",
    "Imagine que tes pieds sont sur deux rails, pas sur une seule ligne.",
    "Fais 15 à 20 répétitions par jambe avant de prendre des haltères.",
    R_FENTE],
   ["Pieds alignés l'un devant l'autre : tu perds l'équilibre.",
    "Descendre à moitié seulement."],
   ['fentes sans poids', 'fente avant', 'bodyweight lunge', 'Bodyweight Lunge'],
   ['Squat au poids du corps', 'Montée sur banc au poids du corps', 'Squat sur une jambe (pistol)'], 'poly', unilateral=True)
IMG('Fentes au poids du corps',
    voir="Debout sans charge, mains sur les hanches, buste droit.",
    depart="Debout pieds à largeur de hanches.",
    arrivee="Grand pas en avant, les deux genoux pliés à 90°, genou arrière près du sol.",
    angle=A, muscles=M)

FC('Fentes avant (barre)',
   "La fente avant avec une barre sur le haut du dos. Elle permet de charger plus lourd qu'avec les haltères, mais demande plus d'équilibre.",
   ["Sors la barre du rack comme pour un squat, puis recule de deux pas.",
    "Serre la barre fort et garde les coudes sous elle pour stabiliser le haut du corps.",
    "Commence avec la barre vide pour trouver ton équilibre.",
    R_FENTE],
   ["Pencher le buste en avant sous le poids de la barre.",
    "Pieds trop alignés : la barre tangue sur les côtés."],
   ['fentes barre', 'fente avant barre', 'barbell lunge', 'Barbell Forward Lunge'],
   ['Squat (barre)', 'Fente bulgare (haltères)', 'Hack squat (machine)'], 'poly', unilateral=True)
IMG('Fentes avant (barre)',
    voir="Debout, barre posée sur le haut des trapèzes, mains serrées sur la barre.",
    depart="Debout pieds à largeur de hanches.",
    arrivee="Grand pas en avant, genou arrière près du sol, buste droit sous la barre.",
    angle=A, muscles=M)

FC('Fentes marchées (haltères)',
   "Les fentes en avançant, une jambe après l'autre, haltères en main. Plus dur que sur place, car tu ne te reposes jamais entre deux pas.",
   ["Prévois un couloir libre d'une dizaine de mètres.",
    "Amène le pied arrière directement devant pour le pas suivant, sans t'arrêter debout.",
    "Compte les pas d'une seule jambe, ou fixe une distance.",
    R_FENTE],
   ["Faire de tout petits pas pour aller plus vite.",
    "Zigzaguer : les pieds se croisent."],
   ['fentes marchées', 'fentes en marchant', 'walking lunge', 'Dumbbell Walking Lunge'],
   ['Montée sur banc (haltères)', 'Split squat, pied arrière au sol (haltères)', 'Marche du fermier (haltères)'], 'poly', unilateral=True)
IMG('Fentes marchées (haltères)',
    voir="Dans un couloir, un haltère dans chaque main, buste droit.",
    depart="En bas d'une fente, jambe droite devant.",
    arrivee="Pas suivant : en bas d'une fente, jambe gauche devant, un mètre plus loin.",
    angle=A, muscles=M)

FC('Fentes arrière (haltères)',
   "La fente en reculant le pied, haltères en main. Plus douce pour les genoux que la fente avant, elle travaille un peu plus les fessiers.",
   ["Garde le poids sur la jambe avant : la jambe arrière sert juste d'appui.",
    "Penche très légèrement le buste vers l'avant pour mieux sentir le fessier.",
    "Pose le pied arrière sur la pointe, sans le mettre à plat.",
    R_FENTE],
   ["Pousser avec la jambe arrière pour revenir.",
    "Reculer en diagonale et perdre l'équilibre."],
   ['fentes arrière', 'fentes en arrière', 'reverse lunge', 'Dumbbell Reverse Lunge'],
   ['Fente bulgare (haltères)', 'Montée sur banc (haltères)', 'Hip thrust (haltère)'], 'poly', unilateral=True)
IMG('Fentes arrière (haltères)',
    voir="Debout, un haltère dans chaque main le long du corps.",
    depart="Debout pieds à largeur de hanches.",
    arrivee="Une jambe reculée sur la pointe, genou arrière près du sol, buste à peine penché.",
    angle=A, muscles="Grand fessier et quadriceps en rouge vif ; adducteurs, ischios et moyen fessier en rouge clair.")

FC('Fentes marchées (barre)',
   "Les fentes en avançant avec une barre sur le dos. La version la plus lourde des fentes, qui demande de la place et un bon équilibre.",
   ["Choisis un espace dégagé, sans obstacle et loin des autres.",
    "Regarde un point fixe devant toi pour garder ton équilibre.",
    "Avance avec des pas réguliers, toujours de la même longueur.",
    R_FENTE],
   ["Laisser la barre glisser sur la nuque.",
    "Accélérer en fin de série et bâcler les pas."],
   ['fentes marchées barre', 'barbell walking lunge', 'Barbell Walking Lunge'],
   ['Squat (barre)', 'Fente bulgare (haltères)', 'Presse à cuisses à 45° (machine)'], 'poly', unilateral=True)
IMG('Fentes marchées (barre)',
    voir="Dans un espace dégagé, barre sur le haut des trapèzes, buste droit.",
    depart="En bas d'une fente, jambe droite devant.",
    arrivee="Pas suivant : en bas d'une fente, jambe gauche devant, un mètre plus loin.",
    angle=A, muscles=M)

FC('Fentes latérales (haltère)',
   "Un grand pas sur le côté, haltère contre la poitrine, une jambe pliée et l'autre tendue. L'intérieur des cuisses travaille en plus des quadriceps et des fessiers.",
   ["Garde les deux pieds pointés vers l'avant pendant tout le mouvement.",
    "Pousse les fesses en arrière en descendant, comme pour t'asseoir.",
    "Le talon de la jambe pliée reste à plat au sol.",
    R_FENTE],
   ["Genou plié qui part vers l'intérieur.",
    "Plier les deux jambes au lieu d'en tendre une."],
   ['fente latérale', 'fente de côté', 'side lunge', 'Dumbbell Lateral Lunge'],
   ['Squat cosaque', 'Squat sumo (haltère)', 'Adduction assise (machine)'], 'poly', unilateral=True)
IMG('Fentes latérales (haltère)',
    voir="Debout, un haltère tenu debout contre la poitrine à deux mains.",
    depart="Debout pieds joints.",
    arrivee="Grand pas sur le côté, jambe du côté pliée, l'autre tendue, fesses en arrière.",
    angle=A, muscles="Quadriceps, adducteurs et grand fessier en rouge vif ; ischios et moyen fessier en rouge clair.")

FC('Fentes arrière (barre)',
   "La fente arrière avec une barre sur le haut du dos. Le pas en arrière garde la jambe avant stable, ce qui permet de charger lourd en ménageant le genou.",
   ["Pose la barre sur les trapèzes et gaine le ventre avant chaque pas.",
    "Ramène le pied arrière à côté de l'autre avant de changer de jambe.",
    "Monte la charge petit à petit : l'équilibre lâche avant les cuisses.",
    R_FENTE],
   ["Tourner le buste en reculant.",
    "Barre qui penche d'un côté."],
   ['fente arrière barre', 'barbell reverse lunge', 'Barbell Reverse Lunge'],
   ['Squat (barre)', 'Fente bulgare (haltères)', 'Hip thrust (barre)'], 'poly', unilateral=True)
IMG('Fentes arrière (barre)',
    voir="Debout, barre posée sur le haut des trapèzes.",
    depart="Debout pieds à largeur de hanches.",
    arrivee="Une jambe reculée sur la pointe, genou arrière près du sol, buste droit.",
    angle=A, muscles="Grand fessier et quadriceps en rouge vif ; adducteurs, ischios et moyen fessier en rouge clair.")

FC('Fentes arrière au poids du corps',
   "La fente arrière sans charge. C'est la fente la plus facile à apprendre, car la jambe avant ne bouge pas.",
   ["Tiens-toi à un mur ou à une chaise au début si tu perds l'équilibre.",
    "Reviens en poussant dans le talon avant, pas avec la jambe arrière.",
    "Garde le buste droit, regard devant toi.",
    R_FENTE],
   ["Descendre le genou trop vite et le cogner au sol.",
    "Pied arrière qui part trop sur le côté."],
   ['fente arrière sans poids', 'bodyweight reverse lunge', 'Bodyweight Reverse Lunge'],
   ['Squat au poids du corps', 'Montée sur banc au poids du corps', 'Pont fessier au sol'], 'poly', unilateral=True)
IMG('Fentes arrière au poids du corps',
    voir="Debout sans charge, mains sur les hanches.",
    depart="Debout pieds à largeur de hanches.",
    arrivee="Une jambe reculée sur la pointe, genou arrière près du sol.",
    angle=A, muscles=M)

FC('Fentes sautées',
   "Des fentes où tu changes de jambe en sautant. Ça fait monter le cœur vite tout en travaillant la puissance des jambes.",
   ["Commence par des petits sauts avant de chercher de la hauteur.",
    "Atterris doucement sur l'avant du pied, puis pose tout le pied.",
    "Aide-toi des bras pour monter, comme quand tu cours.",
    "Respire régulièrement : souffle à chaque saut."],
   ["Atterrir jambes raides, en faisant du bruit.",
    "Pieds qui se retrouvent sur la même ligne à la réception."],
   ['fentes sautées', 'fentes jump', 'jump lunge', 'Jumping Lunge'],
   ['Squat sauté', 'Burpees', 'Saut sur box (box jump)'], 'poly')
IMG('Fentes sautées',
    voir="Sans matériel, en tenue de sport, bras qui accompagnent le saut.",
    depart="En bas d'une fente, jambe droite devant.",
    arrivee="Atterrissage en bas d'une fente, jambe gauche devant, après un saut.",
    angle=A, muscles=M)

FC('Fentes latérales au poids du corps',
   "La fente sur le côté sans charge. Un bon mouvement pour échauffer les hanches et assouplir l'intérieur des cuisses.",
   ["Tends les bras devant toi pour faire contrepoids en descendant.",
    "Descends seulement tant que ta jambe tendue reste vraiment tendue.",
    "Alterne les côtés, ou fais toutes les répétitions d'un côté puis change.",
    R_FENTE],
   ["Arrondir le dos en descendant.",
    "Lever le talon de la jambe pliée."],
   ['fente latérale', 'side lunge', 'Bodyweight Lateral Lunge'],
   ['Squat cosaque', 'Adduction couché sur le côté', 'Squat au poids du corps'], 'poly', unilateral=True)
IMG('Fentes latérales au poids du corps',
    voir="Debout sans charge, bras tendus devant la poitrine.",
    depart="Debout pieds joints.",
    arrivee="Grand pas sur le côté, jambe du côté pliée, l'autre tendue.",
    angle=A, muscles="Quadriceps, adducteurs et grand fessier en rouge vif ; ischios et moyen fessier en rouge clair.")

FC('Fentes marchées au poids du corps',
   "Les fentes en avançant, sans charge. Une bonne façon d'échauffer les jambes ou de finir une séance, à la maison ou dehors.",
   ["Garde les mains sur les hanches ou croisées sur la poitrine.",
    "Fais une pause d'une seconde en bas de chaque pas pour plus d'effort.",
    "Fais demi-tour au bout du couloir et continue sans t'arrêter.",
    R_FENTE],
   ["Taper le genou arrière au sol à chaque pas.",
    "Pencher le buste vers l'avant en fin de série."],
   ['fentes marchées', 'walking lunge', 'Bodyweight Walking Lunge'],
   ['Squat au poids du corps', 'Montée sur banc au poids du corps', 'Squat sauté'], 'poly', unilateral=True)
IMG('Fentes marchées au poids du corps',
    voir="Dehors ou dans un couloir, sans charge, mains sur les hanches.",
    depart="En bas d'une fente, jambe droite devant.",
    arrivee="Pas suivant : en bas d'une fente, jambe gauche devant, un mètre plus loin.",
    angle=A, muscles=M)

FC('Fentes (kettlebells)',
   "Les fentes avec une kettlebell dans chaque main, ou une seule tenue contre la poitrine. Pratique quand tu n'as pas d'haltères.",
   ["Tiens les kettlebells le long du corps, poignées bien serrées.",
    "Avec une seule kettlebell, tiens-la contre la poitrine par les côtés de la poignée.",
    "Garde les coudes près du corps pour que les boules ne se balancent pas.",
    R_FENTE],
   ["Kettlebells qui tapent contre les cuisses.",
    "Buste qui penche du côté de la charge."],
   ['fentes kettlebell', 'kettlebell lunge', 'Kettlebell Lunge'],
   ['Squat goblet (kettlebell)', 'Swing à deux mains (kettlebell)', 'Fente bulgare (haltères)'], 'poly', unilateral=True)
IMG('Fentes (kettlebells)',
    voir="Debout, une kettlebell dans chaque main le long du corps.",
    depart="Debout pieds à largeur de hanches.",
    arrivee="Grand pas en avant, genou arrière près du sol, kettlebells immobiles.",
    angle=A, muscles=M)

FC('Fentes croisées (curtsy, haltères)',
   "Une fente où la jambe arrière passe en diagonale derrière l'autre, comme une révérence. Elle vise surtout les fessiers, en particulier le moyen fessier.",
   ["Croise le pied arrière juste assez pour qu'il dépasse l'autre de quelques centimètres.",
    "Garde les hanches face à l'avant, sans tourner le bassin.",
    "Le poids reste sur la jambe avant, genou dans l'axe du pied.",
    R_FENTE],
   ["Croiser trop loin et tordre le genou.",
    "Tourner le bassin vers la jambe arrière."],
   ['curtsy lunge', 'fente croisée', 'fente révérence', 'Curtsy Lunge'],
   ['Fente bulgare (haltères)', 'Hip thrust (haltère)', 'Squat sumo (haltère)'], 'poly', unilateral=True)
IMG('Fentes croisées (curtsy, haltères)',
    voir="Debout, un haltère dans chaque main le long du corps.",
    depart="Debout pieds à largeur de hanches.",
    arrivee="Une jambe croisée en diagonale derrière l'autre, genoux pliés, hanches face à l'avant.",
    angle=A, muscles="Grand fessier, moyen fessier et quadriceps en rouge vif ; adducteurs et ischios en rouge clair.")

FC('Fente arrière (sangles TRX)',
   "La fente arrière en tenant les poignées des sangles. Les bras aident à garder l'équilibre et à remonter : idéal pour débuter ou descendre plus bas.",
   ["Règle les sangles à mi-longueur et garde-les tendues devant toi.",
    "Aide-toi des bras le moins possible : les jambes font le travail.",
    "Profite de l'appui pour descendre plus bas qu'en fente libre.",
    R_FENTE],
   ["Tirer fort sur les sangles pour remonter.",
    "Laisser les sangles se détendre et perdre l'appui."],
   ['fente TRX', 'fente sangles', 'suspension lunge', 'Suspension Reverse Lunge'],
   ['Squat au poids du corps', 'Montée sur banc au poids du corps', 'Squat sur une jambe (pistol)'], 'poly', unilateral=True)
IMG('Fente arrière (sangles TRX)',
    voir="Face à l'ancrage des sangles, une poignée dans chaque main, bras tendus devant.",
    depart="Debout, sangles tendues.",
    arrivee="Une jambe reculée, genou arrière près du sol, bras toujours tendus sur les sangles.",
    angle=A, muscles=M)

FC('Fentes arrière (Smith machine)',
   "La fente arrière sous la barre guidée de la Smith machine. Tu n'as pas à gérer l'équilibre : tu te concentres sur la jambe avant.",
   ["Place le pied avant un peu devant la barre, pas juste en dessous.",
    "Règle les sécurités à hauteur du bas du mouvement.",
    "Fais toutes les répétitions d'une jambe avant de changer.",
    R_FENTE],
   ["Pied avant trop en arrière : la barre pousse le buste vers l'avant.",
    "Oublier de reverrouiller la barre entre les deux jambes."],
   ['fente smith', 'fente arrière barre guidée', 'smith machine lunge', 'Smith Machine Reverse Lunge'],
   ['Fente bulgare (haltères)', 'Hack squat (machine)', 'Presse à cuisses à 45° (machine)'], 'poly', unilateral=True)
IMG('Fentes arrière (Smith machine)',
    voir="Smith machine, barre guidée sur le haut des trapèzes, pied avant un peu devant la barre.",
    depart="Debout sous la barre.",
    arrivee="Une jambe reculée, genou arrière près du sol, barre descendue le long des rails.",
    angle=A, muscles=M)

FC('Fentes (élastique)',
   "La fente avec un élastique bloqué sous le pied avant, poignées aux épaules ou le long du corps. Une version maison, plus dure quand tu remontes.",
   ["Bloque l'élastique sous le milieu du pied avant.",
    "Tiens les poignées à hauteur des épaules pour garder l'élastique tendu en bas.",
    "Prends un élastique plus dur si tu fais 20 répétitions facilement.",
    R_FENTE],
   ["Élastique qui glisse sous la chaussure.",
    "Laisser l'élastique tirer le buste vers l'avant."],
   ['fentes élastique', 'band lunge', 'Band Lunge'],
   ['Squat au poids du corps', 'Squat sur une jambe (pistol)', 'Montée sur banc au poids du corps'], 'poly', unilateral=True)
IMG('Fentes (élastique)',
    voir="En position de fente, élastique bloqué sous le pied avant, poignées tenues à hauteur des épaules.",
    depart="En bas de la fente, élastique peu tendu.",
    arrivee="Jambes presque tendues, élastique bien tendu.",
    angle=A, muscles=M)

FC('Fentes avec déficit (haltères, pied avant surélevé)',
   "La fente arrière avec le pied avant sur une marche ou un disque. Tu descends plus bas : fessiers et cuisses sont plus étirés et travaillent plus.",
   ["Monte le pied avant sur 5 à 10 cm, pas plus au début.",
    "Laisse le genou arrière descendre sous le niveau du pied avant.",
    "Prends plus léger qu'en fente classique.",
    R_FENTE],
   ["Marche qui glisse ou qui bascule.",
    "Talon avant qui dépasse de la marche."],
   ['fente déficit', 'fente pied surélevé', 'deficit lunge', 'Deficit Reverse Lunge'],
   ['Fente bulgare (haltères)', 'Montée sur banc (haltères)', 'Split squat, pied arrière au sol (haltères)'], 'poly', unilateral=True)
IMG('Fentes avec déficit (haltères, pied avant surélevé)',
    voir="Debout sur une marche basse ou un disque, un haltère dans chaque main.",
    depart="Les deux pieds sur la marche.",
    arrivee="Une jambe reculée au sol, genou arrière plus bas que le pied avant resté sur la marche.",
    angle=A, muscles=M)

FC('Fentes avant (poulie basse)',
   "La fente avec une poignée de poulie basse tenue dans une main. Le câble tire de côté, ce qui oblige à gainer davantage.",
   ["Tiens la poignée dans la main opposée à la jambe avant pour travailler l'équilibre.",
    "Éloigne-toi assez de la poulie pour garder la tension en haut.",
    "Garde les épaules à l'horizontale malgré le câble.",
    R_FENTE],
   ["Se laisser tirer vers la poulie en remontant.",
    "Tourner le buste vers la machine."],
   ['fente poulie', 'cable lunge', 'Cable Lunge'],
   ['Fente bulgare (haltères)', 'Presse à cuisses à 45° (machine)', 'Squat goblet (haltère)'], 'poly', unilateral=True)
IMG('Fentes avant (poulie basse)',
    voir="Debout près d'une poulie basse, poignée dans la main opposée à la jambe avant, buste droit.",
    depart="Debout, câble tendu.",
    arrivee="Grand pas en avant, genou arrière près du sol, poignée le long de la cuisse.",
    angle=A, muscles=M)

FC('Fentes landmine (arrière)',
   "La fente arrière en tenant le bout d'une barre landmine contre la poitrine. La barre guide un peu le mouvement, sans rien poser sur le dos.",
   ["Tiens le bout de la barre à deux mains, collé au haut de la poitrine.",
    "Place-toi face à l'ancrage, assez loin pour que la barre soit bien inclinée.",
    "Laisse le buste se pencher légèrement vers la barre.",
    R_FENTE],
   ["Bras qui s'éloignent du corps et laissent la barre descendre.",
    "Reculer en diagonale."],
   ['landmine lunge', 'fente landmine', 'Landmine Reverse Lunge'],
   ['Squat goblet (haltère)', 'Fente bulgare (haltères)', 'Hack squat (machine)'], 'poly', unilateral=True)
IMG('Fentes landmine (arrière)',
    voir="Face à l'ancrage d'une barre landmine, bout de la barre tenu à deux mains contre la poitrine.",
    depart="Debout pieds à largeur de hanches.",
    arrivee="Une jambe reculée, genou arrière près du sol, barre toujours contre la poitrine.",
    angle=A, muscles=M)

FC('Fentes avant-arrière (pendule)',
   "Une fente avant puis une fente arrière avec la même jambe, sans poser le pied entre les deux. Beaucoup d'équilibre, et les cuisses restent sous tension.",
   ["Passe le pied près de l'autre jambe en balancier, sans le poser.",
    "Garde le genou de la jambe d'appui légèrement plié pendant le passage.",
    "Va lentement au début, l'équilibre vient avec la pratique.",
    R_FENTE],
   ["Poser le pied entre les deux fentes.",
    "Faire des pas de plus en plus courts."],
   ['fente pendule', 'fente avant arrière', 'pendulum lunge', 'Pendulum Lunge'],
   ['Squat sur une jambe (pistol)', 'Montée sur banc au poids du corps', 'Squat au poids du corps'], 'poly', unilateral=True)
IMG('Fentes avant-arrière (pendule)',
    voir="Sans matériel, mains sur les hanches, la même jambe passe de l'avant à l'arrière.",
    depart="En bas d'une fente avant, jambe droite devant.",
    arrivee="En bas d'une fente arrière, la même jambe droite reculée.",
    angle=A, muscles=M)

# --- Good morning (good_morning) -------------------------------------------------------------------------------
A = "De profil, côté droit, caméra à hauteur des hanches."
M = "Ischios et bas du dos en rouge vif ; fessiers en rouge clair."
R_GM = "Inspire et gaine avant de descendre, souffle en remontant."

FC('Good morning (barre)',
   "Une bascule du buste vers l'avant, barre sur le haut du dos, jambes presque tendues. Il renforce les ischios et le bas du dos, utile pour le squat et le soulevé de terre.",
   ["Commence très léger, barre vide : le bas du dos se fatigue vite.",
    "Recule les hanches comme pour fermer une porte avec les fesses.",
    "Arrête la descente dès que tu sens les ischios tirer.",
    R_GM],
   ["Plier les genoux comme pour un squat.",
    "Dos qui s'arrondit en bas.",
    "Barre posée sur la nuque."],
   ['good morning', 'GM', 'bonjour', 'Barbell Good Morning'],
   ['Soulevé de terre roumain (barre)', 'Extension lombaire (banc à 45°)', 'Pull-through (poulie basse, corde)'], 'poly')
IMG('Good morning (barre)',
    voir="Debout, barre sur le haut des trapèzes, pieds à largeur de hanches, genoux à peine pliés.",
    depart="Debout, buste droit.",
    arrivee="Buste penché vers l'avant presque à l'horizontale, dos plat, hanches reculées.",
    angle=A, muscles=M)

FC('Good morning au poids du corps',
   "Le good morning sans charge, mains derrière la tête. Idéal pour apprendre à basculer depuis les hanches ou pour échauffer les ischios.",
   ["Garde les coudes ouverts sur les côtés, sans tirer sur la nuque.",
    "Fais-le de profil devant un miroir pour vérifier que ton dos reste plat.",
    "Pose un bâton le long du dos : il doit toucher la tête, le haut du dos et les fesses.",
    R_GM],
   ["Pencher la tête vers le bas.",
    "Garder les genoux bloqués."],
   ['good morning sans charge', 'bodyweight good morning', 'Bodyweight Good Morning'],
   ['Superman (au sol)', 'Pont fessier au sol', 'Extension lombaire (banc à 45°)'], 'poly')
IMG('Good morning au poids du corps',
    voir="Debout sans charge, mains derrière la tête, coudes ouverts, genoux à peine pliés.",
    depart="Debout, buste droit.",
    arrivee="Buste penché vers l'avant, dos plat, hanches reculées.",
    angle=A, muscles=M)

FC('Good morning (machine)',
   "Le good morning assis dans une machine, coussin sur le haut du dos. Le bassin est calé et la trajectoire guidée : plus sûr pour débuter avec une charge.",
   ["Règle le coussin pour qu'il appuie sur le haut du dos, pas sur la nuque.",
    "Cale les pieds et serre les poignées pour ne pas glisser.",
    "Va lentement : évite tout mouvement brusque avec le dos chargé.",
    R_GM],
   ["Arrondir le dos pour aller plus loin.",
    "Revenir d'un coup en lançant le buste."],
   ['good morning machine', 'machine lombaires', 'Machine Good Morning'],
   ['Extension lombaire (banc à 45°)', 'Leg curl couché (machine)', 'Reverse hyperextension (machine)'], 'poly')
IMG('Good morning (machine)',
    voir="Machine à good morning, assis, coussin sur le haut du dos, pieds calés.",
    depart="Buste droit contre le coussin.",
    arrivee="Buste penché vers l'avant, dos plat, coussin poussé vers le bas.",
    angle=A, muscles=M)

FC('Good morning (élastique)',
   "Le good morning avec un élastique sous les pieds, passé derrière le haut du dos. La résistance est forte en haut et douce en bas, ce qui ménage le dos.",
   ["Passe l'élastique sur le haut du dos, pas sur la nuque.",
    "Écarte les pieds à largeur de hanches pour bien tendre l'élastique.",
    "Serre les fessiers en fin de remontée, quand l'élastique tire le plus.",
    R_GM],
   ["Élastique qui remonte sur la nuque.",
    "Finir en se penchant en arrière."],
   ['good morning élastique', 'band good morning', 'Band Good Morning'],
   ['Superman (au sol)', 'Pont fessier au sol', 'Soulevé de terre roumain (haltères)'], 'poly')
IMG('Good morning (élastique)',
    voir="Debout sur un élastique, l'élastique passé derrière le haut du dos, mains qui le tiennent aux épaules.",
    depart="Debout, élastique tendu.",
    arrivee="Buste penché vers l'avant, dos plat, élastique moins tendu.",
    angle=A, muscles=M)

FC('Good morning assis (barre)',
   "Le good morning assis sur un banc, barre sur le dos, jambes écartées. Les jambes ne participent plus : le bas du dos travaille encore plus.",
   ["Écarte bien les pieds pour que le buste puisse passer entre les genoux.",
    "Prends beaucoup plus léger que debout.",
    "Descends le buste vers le banc sans arrondir le bas du dos.",
    R_GM],
   ["Arrondir le haut du dos pour descendre plus bas.",
    "Décoller les fesses du banc."],
   ['good morning assis', 'seated good morning', 'Seated Good Morning'],
   ['Extension lombaire (banc à 45°)', 'Superman (au sol)'], 'poly')
IMG('Good morning assis (barre)',
    voir="Assis sur un banc plat, pieds très écartés, barre sur le haut des trapèzes.",
    depart="Assis buste droit.",
    arrivee="Buste penché vers l'avant entre les genoux, dos plat.",
    angle=A, muscles=M)

FC('Good morning (haltère)',
   "Le good morning avec un haltère tenu contre la poitrine. Plus facile à installer qu'une barre, parfait à la maison.",
   ["Tiens l'haltère debout contre le haut de la poitrine, à deux mains.",
    "Garde-le collé au corps pendant toute la bascule.",
    "Ralentis la descente sur trois secondes pour mieux sentir les ischios.",
    R_GM],
   ["Haltère qui s'éloigne de la poitrine en descendant.",
    "Plier les genoux de plus en plus."],
   ['good morning haltère', 'dumbbell good morning', 'Dumbbell Good Morning'],
   ['Soulevé de terre roumain (haltères)', 'Superman (au sol)', 'Pont fessier au sol'], 'poly')
IMG('Good morning (haltère)',
    voir="Debout, un haltère tenu debout contre la poitrine à deux mains, genoux à peine pliés.",
    depart="Debout, buste droit.",
    arrivee="Buste penché vers l'avant, dos plat, haltère toujours contre la poitrine.",
    angle=A, muscles=M)

FC('Good morning (kettlebell)',
   "Le good morning avec une kettlebell tenue contre la poitrine. Même mouvement qu'à l'haltère, avec une prise par les côtés de la poignée.",
   ["Tiens la kettlebell par les côtés de la poignée, boule vers le bas.",
    "Coudes serrés contre le buste pour que la charge ne bouge pas.",
    "Garde le menton rentré, regard vers le sol devant toi.",
    R_GM],
   ["Laisser la kettlebell glisser vers le ventre.",
    "Lever la tête en bas du mouvement."],
   ['good morning kettlebell', 'kettlebell good morning', 'Kettlebell Good Morning'],
   ['Swing à deux mains (kettlebell)', 'Soulevé de terre (kettlebell)', 'Pont fessier au sol'], 'poly')
IMG('Good morning (kettlebell)',
    voir="Debout, une kettlebell tenue contre la poitrine par les côtés de la poignée.",
    depart="Debout, buste droit.",
    arrivee="Buste penché vers l'avant, dos plat, kettlebell collée à la poitrine.",
    angle=A, muscles=M)

FC('Good morning (Smith machine)',
   "Le good morning sous la barre guidée de la Smith machine. La barre ne peut pas rouler, mais la trajectoire fixe oblige à bien placer les pieds.",
   ["Place les pieds un peu devant la barre pour que les hanches puissent reculer.",
    "Règle les sécurités à hauteur du point le plus bas.",
    "Décroche la barre debout, genoux souples, avant de commencer.",
    R_GM],
   ["Pieds sous la barre : tu ne peux plus reculer les hanches.",
    "Descendre plus bas que ta souplesse le permet."],
   ['good morning smith', 'smith good morning', 'Smith Machine Good Morning'],
   ['Soulevé de terre (Smith machine)', 'Extension lombaire (banc à 45°)', 'Soulevé de terre roumain (barre)'], 'poly')
IMG('Good morning (Smith machine)',
    voir="Smith machine, barre guidée sur le haut des trapèzes, pieds un peu devant la barre.",
    depart="Debout, buste droit.",
    arrivee="Buste penché vers l'avant, dos plat, hanches reculées.",
    angle=A, muscles=M)

FC('Good morning (safety bar)',
   "Le good morning avec la barre de sécurité à poignées avant. Les mains tiennent les poignées devant toi, ce qui soulage les épaules.",
   ["Tiens les poignées devant toi, coudes vers le bas.",
    "Garde les poignées immobiles : si tu les lâches, la barre tire le buste vers l'avant.",
    "Pense que cette barre pèse souvent plus de 20 kg à vide.",
    R_GM],
   ["Laisser les poignées tirer le buste vers le bas.",
    "Arrondir le haut du dos sous la barre."],
   ['good morning SSB', 'safety squat bar good morning', 'Safety Bar Good Morning'],
   ['Soulevé de terre roumain (barre)', 'Extension lombaire (banc à 45°)', 'Glute-ham raise (GHR)'], 'poly')
IMG('Good morning (safety bar)',
    voir="Debout, barre de sécurité rembourrée sur les épaules, poignées tenues devant la poitrine.",
    depart="Debout, buste droit.",
    arrivee="Buste penché vers l'avant, dos plat, hanches reculées.",
    angle=A, muscles=M)

# --- Adduction (adduction) -------------------------------------------------------------------------------------
A = "De face, caméra à hauteur des hanches."
M = "Adducteurs (intérieur des cuisses) en rouge vif."

FC('Adduction assise (machine)',
   "Assis dans la machine, tu serres les jambes contre des coussins. Le moyen le plus simple de cibler l'intérieur des cuisses.",
   ["Règle l'ouverture de départ pour sentir un léger étirement, pas plus.",
    "Place les coussins contre l'intérieur des genoux.",
    "Marque une seconde jambes serrées avant de rouvrir.",
    "Souffle en serrant, inspire en ouvrant."],
   ["Ouvrir plus loin que ta souplesse.",
    "Se pencher en avant pour finir le mouvement."],
   ['adducteurs machine', 'adduction', 'hip adduction', 'Hip Adduction Machine'],
   ['Squat sumo (haltère)', 'Squat cosaque', 'Fentes latérales (haltère)'], 'iso')
IMG('Adduction assise (machine)',
    voir="Machine à adducteurs, assis, dos contre le dossier, coussins contre l'intérieur des genoux.",
    depart="Jambes écartées, léger étirement à l'intérieur des cuisses.",
    arrivee="Jambes serrées, coussins qui se touchent.",
    angle=A, muscles=M)

FC('Adduction debout (poulie, cheville)',
   "Debout de profil à la poulie basse, sangle à la cheville, tu ramènes la jambe devant l'autre. Chaque jambe travaille seule, sur une grande amplitude.",
   ["Fixe la sangle à la cheville la plus proche de la poulie.",
    "Tiens la machine et garde la jambe d'appui légèrement pliée.",
    "Ramène la jambe jusqu'à la croiser un peu devant l'autre.",
    "Souffle en ramenant la jambe, inspire en la laissant repartir."],
   ["Pencher le buste pour aider la jambe.",
    "Laisser le câble ramener la jambe trop vite."],
   ['adduction poulie', 'adduction debout', 'cable hip adduction', 'Cable Hip Adduction'],
   ['Fentes latérales (haltère)', 'Squat cosaque', 'Squat sumo (haltère)'], 'iso', unilateral=True)
IMG('Adduction debout (poulie, cheville)',
    voir="Debout de profil à une poulie basse, sangle à la cheville proche, une main sur la machine.",
    depart="Jambe écartée sur le côté vers la poulie.",
    arrivee="Jambe ramenée et croisée un peu devant la jambe d'appui.",
    angle=A, muscles=M)

FC('Adduction (élastique)',
   "Le travail des adducteurs avec un élastique accroché bas, une jambe à la fois. Facile à faire à la maison.",
   ["Accroche l'élastique bas, à un pied de table ou de porte.",
    "Place la boucle juste au-dessus de la cheville.",
    "Éloigne-toi un peu plus de l'accroche pour augmenter la tension.",
    "Souffle en serrant la jambe, inspire en la laissant repartir."],
   ["Élastique trop court : la jambe ne peut pas revenir.",
    "Tourner le pied vers l'extérieur."],
   ['adduction élastique', 'band adduction', 'Band Hip Adduction'],
   ['Fentes latérales au poids du corps', 'Squat cosaque'], 'iso', unilateral=True)
IMG('Adduction (élastique)',
    voir="Debout de profil à un pied de table, élastique en boucle autour de la cheville proche.",
    depart="Jambe écartée vers l'accroche, élastique tendu.",
    arrivee="Jambe ramenée devant la jambe d'appui.",
    angle=A, muscles=M)

FC('Gainage Copenhagen (adducteurs)',
   "Un gainage sur le côté, le pied du dessus posé sur un banc, l'autre jambe dans le vide. Il renforce les adducteurs et les obliques, utile contre les blessures à l'aine.",
   ["Commence avec le genou sur le banc plutôt que le pied : c'est plus facile.",
    "Garde le corps bien aligné, des épaules aux pieds.",
    "Tiens 10 à 20 secondes au début, puis augmente.",
    "Respire calmement pendant toute la tenue."],
   ["Laisser les hanches tomber vers le sol.",
    "Coude trop loin de l'épaule."],
   ['Copenhagen', 'planche Copenhague', 'gainage adducteurs', 'Copenhagen Plank'],
   ['Gainage latéral', 'Squat cosaque', 'Fentes latérales au poids du corps'], 'tenue', unilateral=True)
IMG('Gainage Copenhagen (adducteurs)',
    voir="Sur le côté, avant-bras au sol sous l'épaule, pied du dessus posé sur un banc plat.",
    depart="Hanche au sol, jambe du dessous pliée.",
    arrivee="Corps aligné en l'air, porté par l'avant-bras et le pied sur le banc.",
    angle=A, muscles="Adducteurs en rouge vif ; obliques en rouge clair.")

FC('Adduction couché sur le côté',
   "Allongé sur le côté, tu montes la jambe du dessous. Sans matériel, parfait pour débuter ou à la maison.",
   ["Plie la jambe du dessus et pose le pied devant la jambe du dessous.",
    "Monte la jambe du dessous de 10 à 20 cm, pointe de pied vers l'avant.",
    "Ajoute un petit lest à la cheville quand c'est trop facile.",
    R_MONTE],
   ["Rouler le bassin vers l'arrière.",
    "Lancer la jambe au lieu de la monter."],
   ['adduction au sol', 'side lying adduction', 'Side-Lying Hip Adduction'],
   ['Fentes latérales au poids du corps', 'Squat cosaque'], 'iso', unilateral=True)
IMG('Adduction couché sur le côté',
    voir="Allongé sur le côté, tête sur le bras, jambe du dessus pliée, pied posé devant.",
    depart="Jambe du dessous tendue au sol.",
    arrivee="Jambe du dessous levée de 10 à 20 cm.",
    angle=A, muscles=M)

FC('Serrage de ballon entre les genoux',
   "Couché ou assis, tu serres un ballon entre les genoux. Un exercice doux pour réveiller les adducteurs, souvent utilisé en rééducation.",
   ["Allonge-toi sur le dos, genoux pliés, ballon entre les genoux.",
    "Serre fort 5 secondes, puis relâche doucement.",
    "Un coussin roulé fait l'affaire si tu n'as pas de ballon.",
    "Souffle en serrant, inspire en relâchant."],
   ["Bloquer la respiration pendant le serrage.",
    "Décoller les fesses du sol."],
   ['serrage genoux', 'ballon adducteurs', 'ball squeeze', 'Ball Squeeze'],
   ['Fentes latérales au poids du corps', 'Squat sumo (haltère)'], 'iso')
IMG('Serrage de ballon entre les genoux',
    voir="Allongé sur le dos, genoux pliés, pieds à plat, un ballon entre les genoux.",
    depart="Ballon tenu sans forcer.",
    arrivee="Genoux serrés fort, ballon écrasé.",
    angle=A, muscles=M)

# --- Curl concentré et curl araignée (curl_concentration) -----------------------------------------------------
A = "De trois quarts avant, caméra à hauteur des bras."
M = "Biceps (surtout la courte portion) en rouge vif ; longue portion et brachial en rouge clair."

FC('Curl concentré (haltère)',
   "Assis, le coude calé contre l'intérieur de la cuisse, tu montes l'haltère vers l'épaule. Le bras ne peut pas tricher : tout le travail est pour le biceps.",
   ["Cale l'arrière du bras, juste au-dessus du coude, contre l'intérieur de la cuisse.",
    "Penche un peu le buste vers l'avant pour que le bras pende verticalement.",
    "En haut, serre le biceps une seconde, petit doigt tourné vers le haut.",
    R_MONTE],
   ["Relever le buste pour monter l'haltère.",
    "Ne pas tendre le bras en bas."],
   ['curl concentré', 'curl concentration', 'concentration curl', 'Concentration Curl'],
   ['Curl pupitre (haltère, un bras)', 'Curl unilatéral (poulie basse)', 'Curl (élastique)'], 'iso', unilateral=True)
IMG('Curl concentré (haltère)',
    voir="Assis au bout d'un banc, jambes écartées, arrière du bras calé contre l'intérieur de la cuisse, haltère en main.",
    depart="Bras tendu vers le sol, paume vers l'autre jambe.",
    arrivee="Haltère près de l'épaule, coude toujours contre la cuisse.",
    angle=A, muscles=M)

FC('Curl araignée (haltères, sur banc incliné)',
   "Allongé à plat ventre sur un banc incliné, les bras pendent devant toi. Le biceps travaille surtout en haut du mouvement, sans aucune aide du dos.",
   ["Règle le banc vers 45° et cale le haut de la poitrine contre le haut du dossier.",
    "Bras verticaux vers le sol au départ, ils ne bougent plus ensuite.",
    "Prends plus léger que pour un curl debout : le haut du mouvement est très dur.",
    R_MONTE],
   ["Avancer les coudes pour finir le mouvement.",
    "Se soulever du banc pour aider."],
   ['curl araignée', 'spider curl', 'Spider Curl'],
   ['Curl pupitre (barre EZ)', 'Curl pupitre (machine)', 'Curl (haltères, simultané)'], 'iso')
IMG('Curl araignée (haltères, sur banc incliné)',
    voir="À plat ventre sur un banc incliné à 45°, poitrine en haut du dossier, un haltère dans chaque main.",
    depart="Bras pendants à la verticale, tendus.",
    arrivee="Haltères près des épaules, coudes toujours sous les épaules.",
    angle=A, muscles=M)

FC('Curl concentré (poulie)',
   "Le curl concentré avec la poignée de la poulie basse. Le câble garde la tension jusqu'en haut, là où l'haltère devient plus léger.",
   ["Place le banc assez loin de la poulie pour que le câble tire déjà bras tendu.",
    "Mets-toi face à la poulie, le câble dans l'axe de ton avant-bras.",
    "Tu peux faire des séries plus longues : le câble ne lâche jamais.",
    R_MONTE],
   ["Banc trop près : aucune tension en bas.",
    "Tirer avec l'épaule en fin de mouvement."],
   ['curl concentré poulie', 'cable concentration curl', 'Cable Concentration Curl'],
   ['Curl unilatéral (poulie basse)', 'Curl pupitre (poulie)', 'Curl pupitre (haltère, un bras)'], 'iso', unilateral=True)
IMG('Curl concentré (poulie)',
    voir="Assis sur un banc face à une poulie basse, coude calé contre la cuisse, poignée simple en main.",
    depart="Bras tendu vers la poulie, câble tendu.",
    arrivee="Poignée près de l'épaule, coude toujours contre la cuisse.",
    angle=A, muscles=M)

FC('Curl araignée (barre EZ)',
   "Le curl araignée avec une barre EZ, à plat ventre sur un banc incliné. La barre coudée permet de charger un peu plus et ménage les poignets.",
   ["Prends la barre sur les angles intérieurs, mains à largeur d'épaules.",
    "Pose la barre au sol devant le banc, ou demande qu'on te la passe.",
    "Laisse la barre descendre jusqu'aux bras tendus sans qu'elle touche le banc.",
    R_MONTE],
   ["Barre qui cogne le banc en montant.",
    "Coudes qui reculent vers le buste."],
   ['spider curl barre EZ', 'curl araignée EZ', 'EZ bar spider curl', 'EZ-Bar Spider Curl'],
   ['Curl pupitre (barre EZ)', 'Curl (barre EZ)', 'Curl pupitre (machine)'], 'iso')
IMG('Curl araignée (barre EZ)',
    voir="À plat ventre sur un banc incliné à 45°, barre EZ tenue sur les angles intérieurs.",
    depart="Bras pendants à la verticale, barre sous le banc.",
    arrivee="Barre près des épaules, coudes toujours sous les épaules.",
    angle=A, muscles=M)

# --- Rowing inversé (row_inverse) ------------------------------------------------------------------------------
A = "De profil, côté droit, caméra à hauteur de la barre."
M = "Grand dorsal et milieu du dos en rouge vif ; arrière des épaules, biceps et abdos en rouge clair."

FC('Rowing inversé (barre, australien)',
   "Allongé sous une barre basse, tu tires ta poitrine vers elle, corps droit. C'est le meilleur tirage au poids du corps avant les tractions.",
   ["Règle la barre à hauteur de hanches : plus elle est haute, plus c'est facile.",
    "Prends la barre un peu plus large que les épaules, paumes vers les pieds.",
    "Touche la barre avec le bas de la poitrine à chaque répétition.",
    R_TIRE],
   ["Tendre le cou vers la barre au lieu de tirer la poitrine.",
    "Hanches qui tombent en fin de série."],
   ['rowing australien', 'tractions australiennes', 'australian pull-up', 'inverted row', 'Inverted Row'],
   ['Tractions (pronation)', 'Tirage horizontal prise serrée neutre (poulie basse, triangle)', 'Rowing unilatéral (haltère, appui sur banc)'], 'poly')
IMG('Rowing inversé (barre, australien)',
    voir="Sous une barre fixée à hauteur de hanches, corps droit, talons au sol, prise en pronation.",
    depart="Bras tendus, corps suspendu en planche sous la barre.",
    arrivee="Bas de la poitrine contre la barre, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing inversé (sangles TRX)',
   "Le rowing inversé avec des sangles de suspension. Il suffit d'avancer ou reculer les pieds pour régler la difficulté.",
   ["Avance les pieds pour rendre l'exercice plus dur, recule-les pour le rendre plus facile.",
    "Paumes face à face au départ, elles peuvent tourner un peu en tirant.",
    "Garde les sangles tendues, sans qu'elles frottent contre tes bras.",
    R_TIRE],
   ["Sangles qui se touchent ou se croisent.",
    "Plier les hanches pour remonter."],
   ['rowing TRX', 'TRX row', 'suspension row', 'Suspension Row'],
   ['Rowing assis (élastique)', 'Tractions (pronation)', 'Rowing unilatéral (haltère, appui sur banc)'], 'poly')
IMG('Rowing inversé (sangles TRX)',
    voir="Sangles de suspension accrochées en hauteur, une poignée dans chaque main, corps penché en arrière.",
    depart="Bras tendus, corps droit incliné, talons au sol.",
    arrivee="Mains de chaque côté de la poitrine, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing inversé aux anneaux',
   "Le rowing inversé aux anneaux de gymnastique. Les anneaux bougent librement : épaules et poignets trouvent leur trajectoire naturelle.",
   ["Règle les anneaux à hauteur de la taille au début.",
    "En fin de tirage, tourne légèrement les anneaux, pouces vers l'extérieur.",
    "Ne laisse pas les anneaux s'écarter : garde-les à largeur d'épaules.",
    R_TIRE],
   ["Laisser les anneaux trembler et partir sur les côtés.",
    "Tirer avec les bras en gardant les omoplates écartées."],
   ['rowing anneaux', 'ring row', 'Ring Row'],
   ['Tractions (pronation)', 'Rowing assis (élastique)', 'Tirage horizontal prise serrée neutre (poulie basse, triangle)'], 'poly')
IMG('Rowing inversé aux anneaux',
    voir="Anneaux de gymnastique à hauteur de taille, corps droit penché en arrière, talons au sol.",
    depart="Bras tendus, anneaux tenus paumes face à face.",
    arrivee="Anneaux de chaque côté de la poitrine, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing inversé sous une table',
   "Le rowing inversé à la maison, sous une table solide. Aucun matériel : juste une table qui ne bascule pas.",
   ["Vérifie que la table est lourde et ne peut pas basculer vers toi.",
    "Tiens le bord de la table, mains écartées à largeur d'épaules.",
    "Plie les genoux pour rendre l'exercice plus facile.",
    R_TIRE],
   ["Utiliser une table légère ou pliante.",
    "Tirer le menton en avant au lieu de la poitrine."],
   ['rowing table', 'rowing maison', 'table row', 'Table Row'],
   ['Rowing assis (élastique)', 'Rowing penché (élastique)', 'Tractions avec élastique'], 'poly')
IMG('Rowing inversé sous une table',
    voir="Allongé sur le dos sous une table solide, mains sur le bord du plateau, genoux pliés.",
    depart="Bras tendus, dos au-dessus du sol, corps gainé.",
    arrivee="Poitrine près du bord de la table, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing inversé prise supination',
   "Le rowing inversé paumes vers toi. Les biceps aident davantage et les coudes restent près du corps.",
   ["Prends la barre à largeur d'épaules, paumes tournées vers ton visage.",
    "Tire la barre vers le bas des pectoraux, coudes qui frôlent les côtes.",
    "Bonne étape pour préparer les tractions en supination.",
    R_TIRE],
   ["Coudes qui s'écartent vers l'extérieur.",
    "Finir le mouvement en levant le menton."],
   ['rowing inversé supination', 'underhand inverted row', 'Underhand Inverted Row'],
   ['Tractions supination (chin-up)', 'Tirage horizontal supination (poulie basse)', 'Rowing penché supination (barre)'], 'poly')
IMG('Rowing inversé prise supination',
    voir="Sous une barre fixée à hauteur de hanches, prise en supination à largeur d'épaules, talons au sol.",
    depart="Bras tendus, corps droit sous la barre.",
    arrivee="Bas des pectoraux contre la barre, coudes le long du corps.",
    angle=A, muscles="Grand dorsal et biceps en rouge vif ; arrière des épaules et abdos en rouge clair.")

FC('Rowing à la serviette (towel row)',
   "Un rowing maison avec une serviette passée autour d'un poteau ou d'une poignée solide. Tu te penches en arrière et tu te tires vers l'avant.",
   ["Prends une serviette épaisse et un appui qui ne bouge pas, comme une rambarde ou un poteau.",
    "Plus tes pieds sont proches de l'appui, plus c'est dur.",
    "Serre la serviette fort : ça travaille aussi la force des mains.",
    R_TIRE],
   ["Utiliser une poignée de porte qui peut s'ouvrir.",
    "Plier les hanches au lieu de garder le corps droit."],
   ['rowing serviette', 'towel row', 'Towel Row'],
   ['Rowing assis (élastique)', 'Rowing penché (élastique)', 'Tractions avec élastique'], 'poly')
IMG('Rowing à la serviette (towel row)',
    voir="Serviette passée autour d'un poteau solide, un bout dans chaque main, pieds près du poteau.",
    depart="Bras tendus, corps droit penché en arrière.",
    arrivee="Mains contre la poitrine, coudes en arrière, corps plus près du poteau.",
    angle=A, muscles=M)

FC('Rowing inversé (Smith machine)',
   "Le rowing inversé sous la barre de la Smith machine. La barre est bloquée et se règle à la hauteur que tu veux.",
   ["Verrouille la barre et vérifie qu'elle ne peut pas descendre avant de te suspendre.",
    "Monte la barre d'un cran pour rendre l'exercice plus facile.",
    "Place ta poitrine juste sous la barre, pas tes épaules.",
    R_TIRE],
   ["Barre mal verrouillée.",
    "Pieds qui glissent sur le sol."],
   ['rowing inversé smith', 'smith inverted row', 'Smith Machine Inverted Row'],
   ['Tractions (pronation)', 'Tirage horizontal prise serrée neutre (poulie basse, triangle)', 'Rowing assis (machine guidée, poitrine appuyée)'], 'poly')
IMG('Rowing inversé (Smith machine)',
    voir="Sous la barre verrouillée d'une Smith machine à hauteur de hanches, prise en pronation, talons au sol.",
    depart="Bras tendus, corps droit sous la barre.",
    arrivee="Bas de la poitrine contre la barre, coudes en arrière.",
    angle=A, muscles=M)

FC('Rowing inversé pieds surélevés',
   "Le rowing inversé avec les pieds sur un banc ou une box. Le corps est à l'horizontale : c'est la version la plus dure.",
   ["Mets les pieds sur un banc à la même hauteur que la barre.",
    "Serre fort les fessiers pour garder le corps droit comme une planche.",
    "Ajoute un gilet lesté quand 15 répétitions deviennent faciles.",
    R_TIRE],
   ["Bassin qui tombe entre la barre et le banc.",
    "Banc qui glisse sous les pieds."],
   ['rowing inversé pieds surélevés', 'feet elevated inverted row', 'Feet-Elevated Inverted Row'],
   ['Tractions (pronation)', 'Rowing penché (barre, pronation)', 'Tractions lestées'], 'poly')
IMG('Rowing inversé pieds surélevés',
    voir="Sous une barre basse, talons posés sur un banc à la même hauteur, corps à l'horizontale.",
    depart="Bras tendus, corps droit et horizontal.",
    arrivee="Bas de la poitrine contre la barre, coudes en arrière.",
    angle=A, muscles=M)

# --- Rowing menton (rowing_menton) -----------------------------------------------------------------------------
A = "De trois quarts avant, caméra à hauteur de la poitrine."
M = "Milieu des épaules et haut des trapèzes en rouge vif ; avant des épaules et biceps en rouge clair."

FC('Rowing menton (barre)',
   "Debout, tu montes une barre le long du corps en menant avec les coudes. Il travaille le milieu des épaules et le haut des trapèzes.",
   ["Écarte les mains un peu plus que les épaules : une prise serrée pince l'épaule.",
    "Arrête-toi quand les coudes arrivent à hauteur des épaules.",
    "Garde la barre près du corps tout le long.",
    R_MONTE],
   ["Monter la barre jusqu'au menton, coudes au-dessus des épaules.",
    "Se pencher en arrière pour finir."],
   ['rowing menton', 'tirage menton', 'upright row', 'Barbell Upright Row'],
   ['Élévations latérales (haltères)', 'Shrug (barre)', 'Développé militaire debout (barre)'], 'poly')
IMG('Rowing menton (barre)',
    voir="Debout, barre droite tenue paumes vers soi, mains un peu plus écartées que les épaules.",
    depart="Barre devant les cuisses, bras tendus.",
    arrivee="Barre au bas de la poitrine, coudes à hauteur des épaules.",
    angle=A, muscles=M)

FC('Rowing menton (haltères)',
   "Le rowing menton avec un haltère dans chaque main. Les mains bougent librement, plus confortable pour les poignets et les épaules qu'avec la barre.",
   ["Laisse les haltères s'écarter un peu en montant : les mains suivent les coudes.",
    "Tiens les haltères devant les cuisses, paumes vers toi.",
    "Monte les coudes sur les côtés, pas vers l'avant.",
    R_MONTE],
   ["Coller les haltères l'un contre l'autre.",
    "Hausser les épaules dès le départ."],
   ['rowing menton haltères', 'dumbbell upright row', 'Dumbbell Upright Row'],
   ['Élévations latérales (haltères)', 'Shrug (haltères)', 'Développé épaules assis (haltères)'], 'poly')
IMG('Rowing menton (haltères)',
    voir="Debout, un haltère dans chaque main, paumes vers le corps.",
    depart="Haltères devant les cuisses.",
    arrivee="Haltères au bas de la poitrine, un peu écartés, coudes à hauteur des épaules.",
    angle=A, muscles=M)

FC('Rowing menton (poulie basse)',
   "Le rowing menton avec une barre ou une corde à la poulie basse. Le câble garde la tension du début à la fin.",
   ["Tiens-toi tout près de la poulie pour que le câble monte à la verticale.",
    "Avec la corde, écarte les mains en montant pour libérer les épaules.",
    "Redescends lentement, la pile de poids ne doit pas claquer.",
    R_MONTE],
   ["Se tenir loin : le câble tire vers l'avant.",
    "Monter les coudes plus haut que les épaules."],
   ['rowing menton poulie', 'cable upright row', 'Cable Upright Row'],
   ['Élévations latérales croisées (poulie, deux bras)', 'Shrug (poulie basse)', 'Face pull (poulie, corde)'], 'poly')
IMG('Rowing menton (poulie basse)',
    voir="Debout tout près d'une poulie basse, barre droite courte tenue paumes vers soi.",
    depart="Barre devant les cuisses, câble vertical.",
    arrivee="Barre au bas de la poitrine, coudes à hauteur des épaules.",
    angle=A, muscles=M)

FC('Rowing menton (Smith machine)',
   "Le rowing menton avec la barre guidée de la Smith machine. La barre monte droit : tu te concentres sur les coudes.",
   ["Place-toi pour que la barre frôle tes cuisses en montant.",
    "Règle les sécurités juste sous la hauteur des mains, bras tendus.",
    "Décroche la barre d'un quart de tour des poignets.",
    R_MONTE],
   ["Rester trop loin de la barre.",
    "Oublier de reverrouiller la barre en fin de série."],
   ['rowing menton smith', 'smith upright row', 'Smith Machine Upright Row'],
   ['Élévations latérales (machine)', 'Shrug (Smith machine)', 'Développé épaules (machine guidée)'], 'poly')
IMG('Rowing menton (Smith machine)',
    voir="Debout face à une Smith machine, barre guidée tenue paumes vers soi, un peu plus large que les épaules.",
    depart="Barre devant les cuisses.",
    arrivee="Barre au bas de la poitrine, coudes à hauteur des épaules.",
    angle=A, muscles=M)

FC('Rowing menton (élastique)',
   "Le rowing menton avec un élastique sous les pieds. La tension augmente en montant, ce qui ménage les épaules en bas.",
   ["Place les deux pieds sur l'élastique, à largeur de hanches.",
    "Tiens l'élastique avec les deux mains écartées à largeur d'épaules.",
    "Plus tu raccourcis l'élastique, plus c'est dur.",
    R_MONTE],
   ["Élastique qui glisse sous les chaussures.",
    "Laisser l'élastique ramener les bras d'un coup."],
   ['rowing menton élastique', 'band upright row', 'Band Upright Row'],
   ['Élévations latérales (élastique)', 'Pompes piquées', 'Développé épaules (élastique)'], 'poly')
IMG('Rowing menton (élastique)',
    voir="Debout sur un élastique, pieds à largeur de hanches, élastique tenu à deux mains.",
    depart="Mains devant les cuisses.",
    arrivee="Mains au bas de la poitrine, coudes à hauteur des épaules, élastique tendu.",
    angle=A, muscles=M)

FC('Rowing menton (kettlebell)',
   "Le rowing menton avec une kettlebell tenue à deux mains par la poignée. Pratique à la maison, mais la prise est forcément serrée.",
   ["Tiens la poignée des deux mains, les pouces vers toi.",
    "Arrête plus bas qu'avec la barre : la prise serrée limite la montée.",
    "Garde la boule près du corps, elle ne doit pas se balancer.",
    R_MONTE],
   ["Monter la kettlebell sous le menton, coudes très hauts.",
    "Donner un coup de reins pour la lancer."],
   ['rowing menton kettlebell', 'kettlebell upright row', 'Kettlebell Upright Row'],
   ['Élévations latérales (kettlebells)', 'Développé épaules (kettlebell)', 'Tirage haut (kettlebell, sumo)'], 'poly')
IMG('Rowing menton (kettlebell)',
    voir="Debout, une kettlebell tenue à deux mains par la poignée, boule vers le bas.",
    depart="Kettlebell devant les cuisses.",
    arrivee="Kettlebell sous la poitrine, coudes un peu sous la hauteur des épaules.",
    angle=A, muscles=M)

FC('Rowing menton (barre EZ)',
   "Le rowing menton avec la barre coudée. Les poignets sont un peu tournés, ce qui les soulage par rapport à la barre droite.",
   ["Prends la barre sur les angles extérieurs pour une prise assez large.",
    "Garde les poignets droits, sans les plier vers le bas.",
    "Si tes épaules gênent, arrête la montée un peu sous leur hauteur.",
    R_MONTE],
   ["Prendre la barre au milieu, mains collées.",
    "Lancer la barre avec les jambes."],
   ['rowing menton EZ', 'EZ bar upright row', 'EZ-Bar Upright Row'],
   ['Élévations latérales (haltères)', 'Shrug (barre)', 'Développé épaules (machine guidée)'], 'poly')
IMG('Rowing menton (barre EZ)',
    voir="Debout, barre EZ tenue sur les angles extérieurs, paumes vers soi.",
    depart="Barre devant les cuisses.",
    arrivee="Barre au bas de la poitrine, coudes à hauteur des épaules.",
    angle=A, muscles=M)

# --- Kickback triceps (kickback) -------------------------------------------------------------------------------
A = "De profil, côté droit, caméra à hauteur du buste."
M = "Triceps (chefs externe et interne) en rouge vif ; longue portion du triceps en rouge clair."
R_TRI = "Souffle en tendant le bras, inspire en revenant."

FC('Kickback (poulie)',
   "Buste penché, tu tends l'avant-bras vers l'arrière avec la poignée de la poulie basse. Le câble garde la tension bras tendu, là où l'haltère n'en a plus.",
   ["Règle la poulie en bas et tiens le câble sans poignée, ou avec une poignée simple.",
    "Recule d'un pas pour que le câble soit déjà tendu coude plié.",
    "Garde le haut du bras collé au corps, parallèle au sol.",
    R_TRI],
   ["Laisser le coude descendre pendant le mouvement.",
    "Tourner le buste vers la poulie."],
   ['kickback poulie', 'extension arrière poulie', 'cable kickback', 'Cable Triceps Kickback'],
   ['Extension poulie haute (corde)', 'Extension poulie haute unilatérale', 'Dips sur banc'], 'iso', unilateral=True)
IMG('Kickback (poulie)',
    voir="Face à une poulie basse, buste penché presque à l'horizontale, câble dans une main, haut du bras collé au corps.",
    depart="Coude plié à 90°, main sous l'épaule.",
    arrivee="Bras tendu vers l'arrière, dans le prolongement du buste.",
    angle=A, muscles=M)

FC('Kickback (haltère)',
   "Penché en avant, une main sur un banc, tu tends le bras vers l'arrière avec un haltère. Il finit le triceps en contraction maximale, avec une charge légère.",
   ["Pose une main et un genou sur le banc pour avoir le dos plat.",
    "Monte le coude un peu plus haut que le buste avant de commencer.",
    "Serre le triceps une seconde bras tendu.",
    R_TRI],
   ["Balancer l'haltère avec l'épaule.",
    "Prendre trop lourd : le bras ne se tend plus jusqu'au bout."],
   ['kickback', 'kick back', 'extension arrière haltère', 'Dumbbell Triceps Kickback'],
   ['Extension poulie haute (corde)', 'Dips sur banc', 'Pompes diamant'], 'iso', unilateral=True)
IMG('Kickback (haltère)',
    voir="Une main et un genou sur un banc plat, dos plat, haltère dans l'autre main, haut du bras collé au corps.",
    depart="Coude plié à 90°, haltère sous l'épaule.",
    arrivee="Bras tendu vers l'arrière, haltère au niveau de la hanche.",
    angle=A, muscles=M)

FC('Kickback (élastique)',
   "Le kickback avec un élastique sous les pieds, buste penché, les deux bras ensemble. Une version maison, plus dure bras tendu.",
   ["Bloque l'élastique sous les deux pieds et croise-le si tu veux plus de tension.",
    "Penche-toi presque à l'horizontale, genoux pliés.",
    "Commence avec un élastique léger, le triceps fatigue vite.",
    R_TRI],
   ["Laisser l'élastique ramener les mains d'un coup.",
    "Arrondir le dos pour aller plus loin."],
   ['kickback élastique', 'band kickback', 'Band Triceps Kickback'],
   ['Dips sur banc', 'Pompes diamant', 'Pompes prise serrée (triceps)'], 'iso')
IMG('Kickback (élastique)',
    voir="Debout sur un élastique, buste penché presque à l'horizontale, une poignée dans chaque main, bras collés au corps.",
    depart="Coudes pliés à 90°, mains sous les épaules.",
    arrivee="Bras tendus vers l'arrière, élastique tendu.",
    angle=A, muscles=M)

# --- Face pull (face_pull) -------------------------------------------------------------------------------------
A = "De trois quarts arrière, côté droit, caméra à hauteur des épaules."
M = "Arrière des épaules et milieu du dos en rouge vif ; coiffe des rotateurs et bas des trapèzes en rouge clair."

FC('Face pull (poulie, corde)',
   "Tu tires une corde vers ton visage en écartant les mains. Il renforce l'arrière des épaules et le haut du dos, et aide à garder des épaules en bonne santé.",
   ["Règle la poulie à hauteur de tes yeux ou un peu plus haut.",
    "Finis comme si tu montrais tes biceps, mains à hauteur des oreilles.",
    "Prends léger et fais 12 à 20 répétitions.",
    R_TIRE],
   ["Se pencher en arrière pour tirer lourd.",
    "Poulie trop basse : le mouvement devient un rowing."],
   ['face pull', 'facepull', 'tirage visage', 'Cable Face Pull'],
   ['Oiseau penché (haltères)', 'Oiseau (pec deck inversé)', 'Écartés arrière (élastique, pull-apart)'], 'poly')
IMG('Face pull (poulie, corde)',
    voir="Debout face à une poulie réglée à hauteur des yeux, corde tenue pouces vers soi.",
    depart="Bras tendus vers la poulie, corde devant le visage.",
    arrivee="Mains de chaque côté de la tête, coudes ouverts à hauteur des épaules.",
    angle=A, muscles=M)

FC('Face pull (élastique)',
   "Le face pull avec un élastique accroché à hauteur des yeux. Idéal à la maison ou pour échauffer les épaules avant le développé couché.",
   ["Accroche l'élastique à un poteau ou à une porte fermée, au niveau des yeux.",
    "Tiens l'élastique pouces vers toi, mains un peu écartées.",
    "Recule d'un pas pour avoir de la tension bras tendus.",
    R_TIRE],
   ["Élastique accroché trop bas.",
    "Laisser les coudes descendre sous les épaules."],
   ['face pull élastique', 'band face pull', 'Band Face Pull'],
   ['Écartés arrière (élastique, pull-apart)', 'Y-T-W au sol ou sur banc', 'Oiseau penché (haltères)'], 'poly')
IMG('Face pull (élastique)',
    voir="Debout face à un poteau, élastique accroché à hauteur des yeux, tenu à deux mains.",
    depart="Bras tendus vers le poteau.",
    arrivee="Mains de chaque côté de la tête, coudes ouverts, élastique tendu.",
    angle=A, muscles=M)

FC('Face pull assis (poulie)',
   "Le face pull assis sur un banc face à la poulie. Assis, tu ne peux pas t'aider des jambes ni te pencher en arrière.",
   ["Place le banc assez loin pour que la corde soit tendue bras tendus.",
    "Règle la poulie un peu au-dessus de tes yeux en position assise.",
    "Garde le buste droit, sans te laisser partir vers l'arrière.",
    R_TIRE],
   ["Reculer le buste à chaque tirage.",
    "Tirer vers le cou au lieu du front."],
   ['face pull assis', 'seated face pull', 'Seated Face Pull'],
   ['Oiseau (pec deck inversé)', 'Rowing deltoïdes arrière (poulie, corde)', 'Oiseau penché (haltères)'], 'poly')
IMG('Face pull assis (poulie)',
    voir="Assis sur un banc face à une poulie réglée au-dessus des yeux, corde tenue pouces vers soi.",
    depart="Bras tendus vers la poulie, buste droit.",
    arrivee="Mains de chaque côté de la tête, coudes ouverts.",
    angle=A, muscles=M)

FC('Face pull (sangles TRX)',
   "Le face pull au poids du corps avec des sangles : penché en arrière, tu tires tes mains de chaque côté de la tête. La position des pieds règle la difficulté.",
   ["Commence presque debout, puis avance les pieds pour rendre l'exercice plus dur.",
    "Écarte les sangles en tirant, coudes à hauteur des épaules.",
    "Garde le corps gainé comme une planche.",
    R_TIRE],
   ["Plier les hanches au lieu de garder le corps droit.",
    "Laisser tomber la tête vers l'arrière."],
   ['face pull TRX', 'suspension face pull', 'Suspension Face Pull'],
   ['Oiseau (sangles TRX)', 'Écartés arrière (élastique, pull-apart)', 'Rowing inversé (sangles TRX)'], 'poly')
IMG('Face pull (sangles TRX)',
    voir="Sangles accrochées en hauteur, une poignée dans chaque main, corps droit penché en arrière.",
    depart="Bras tendus vers l'ancrage.",
    arrivee="Mains de chaque côté de la tête, coudes ouverts, corps remonté.",
    angle=A, muscles=M)

# --- Pompes piquées et en équilibre (pike_pushup) --------------------------------------------------------------
A = "De profil, côté droit, caméra au niveau du sol."
M = "Avant des épaules et triceps en rouge vif ; milieu des épaules et bas des trapèzes en rouge clair."
R_POUSSE = "Inspire en descendant, souffle en poussant."

FC('Pompes en équilibre contre le mur (handstand push-up)',
   "Les pompes la tête en bas, en équilibre sur les mains, talons contre un mur. C'est le développé épaules au poids du corps, très exigeant.",
   ["Place les mains à une vingtaine de centimètres du mur, un peu plus larges que les épaules.",
    "En bas, ta tête et tes mains forment un triangle au sol.",
    "Pose un coussin plié sous la tête pour amortir.",
    R_POUSSE],
   ["Descendre d'un coup et taper la tête.",
    "Coudes complètement ouverts sur les côtés.",
    "Se cambrer fort contre le mur."],
   ['HSPU', 'pompes poirier', 'handstand push-up', 'Wall Handstand Push-Up'],
   ['Développé militaire debout (barre)', 'Développé épaules assis (haltères)', 'Dips (barres parallèles)'], 'poly')
IMG('Pompes en équilibre contre le mur (handstand push-up)',
    voir="En équilibre sur les mains face au sol, talons appuyés contre un mur, coussin sous la tête.",
    depart="Bras tendus, corps vertical.",
    arrivee="Coudes pliés, sommet de la tête posé sur le coussin.",
    angle=A, muscles=M)

FC('Pompes piquées',
   "Les pompes fesses en l'air, corps en V inversé. La poussée part vers le haut : ce sont les épaules qui travaillent, pas les pectoraux.",
   ["Rapproche les pieds des mains pour mettre plus de poids sur les épaules.",
    "Garde les coudes à environ 45° du corps, pas grands ouverts.",
    "Monte les fesses le plus haut possible, jambes tendues ou genoux un peu pliés.",
    R_POUSSE],
   ["Laisser les hanches descendre : ça redevient une pompe classique.",
    "Coudes ouverts à 90°."],
   ['pike push-up', 'pompes pike', 'pompes en V', 'Pike Push-Up'],
   ['Développé épaules (élastique)', 'Développé épaules assis (haltères)', 'Pompes'], 'poly')
IMG('Pompes piquées',
    voir="Mains au sol à largeur d'épaules, fesses hautes, corps en V inversé, jambes tendues.",
    depart="Bras tendus, tête entre les bras.",
    arrivee="Coudes pliés, sommet de la tête près du sol.",
    angle=A, muscles=M)

FC('Pompes en équilibre libre',
   "Les pompes en équilibre sur les mains, sans mur. Il faut à la fois une grande force des épaules et un équilibre bien maîtrisé.",
   ["Maîtrise d'abord 30 secondes d'équilibre libre et 5 pompes contre le mur.",
    "Doigts bien écartés, appuie du bout des doigts pour corriger l'équilibre.",
    "Entraîne-toi sur un sol souple, loin des meubles.",
    R_POUSSE],
   ["Essayer sans savoir sortir de l'équilibre en roulant ou en pivotant.",
    "Plier les hanches pendant la descente."],
   ['HSPU libre', 'pompes poirier libre', 'freestanding HSPU', 'Freestanding Handstand Push-Up'],
   ['Développé militaire debout (barre)', 'Dips (barres parallèles)'], 'poly')
IMG('Pompes en équilibre libre',
    voir="En équilibre sur les mains au milieu d'un tapis, sans mur, doigts écartés.",
    depart="Bras tendus, corps vertical et gainé.",
    arrivee="Coudes pliés, tête près du sol, corps toujours vertical.",
    angle=A, muscles=M)

FC('Pompes en équilibre aux barres parallèles (90°)',
   "En équilibre sur des barres parallèles ou des parallettes, tu descends jusqu'aux coudes à 90°. La tête passe entre les barres : la descente va plus loin qu'au sol.",
   ["Monte en équilibre avec l'aide d'un partenaire ou avec un mur derrière toi.",
    "Serre les barres fort, poignets sous les épaules.",
    "Descends lentement, la tête passe entre les barres.",
    R_POUSSE],
   ["Barres trop écartées : les épaules sont en danger.",
    "Descendre plus bas que tu ne peux remonter."],
   ['HSPU parallèles', 'pompes poirier parallettes', 'parallette handstand push-up', '90-Degree Push-Up'],
   ['Dips (barres parallèles)', 'Développé militaire debout (barre)'], 'poly')
IMG('Pompes en équilibre aux barres parallèles (90°)',
    voir="En équilibre sur deux barres parallèles basses, mains sur les barres, corps vertical.",
    depart="Bras tendus, corps vertical.",
    arrivee="Coudes pliés à 90°, tête entre les barres.",
    angle=A, muscles=M)

FC('Pompes en équilibre négatives',
   "Seulement la descente des pompes en équilibre, très lente, contre le mur. La bonne étape pour gagner de la force avant de savoir remonter.",
   ["Compte 3 à 5 secondes entre les bras tendus et la tête au sol.",
    "Une fois la tête posée, redescends les pieds du mur et remonte en équilibre.",
    "Arrête la série dès que tu ne contrôles plus la descente.",
    "Inspire en haut, puis souffle doucement pendant toute la descente."],
   ["Se laisser tomber à la fin de la descente.",
    "Faire trop de répétitions : chaque descente fatigue beaucoup."],
   ['HSPU négatives', 'négatives poirier', 'negative handstand push-up', 'Negative Handstand Push-Up'],
   ['Développé épaules assis (haltères)', 'Dips (barres parallèles)'], 'poly')
IMG('Pompes en équilibre négatives',
    voir="En équilibre sur les mains, talons contre un mur, coussin sous la tête, flèche lente vers le bas.",
    depart="Bras tendus, corps vertical.",
    arrivee="Tête posée sur le coussin après une descente lente.",
    angle=A, muscles=M)

FC('Pompes piquées pieds surélevés',
   "Les pompes piquées avec les pieds sur un banc ou une box. Le buste est plus vertical : plus de poids sur les épaules, plus proche de l'équilibre.",
   ["Commence avec une box à hauteur de genoux, puis monte.",
    "Rapproche les mains de la box pour redresser le buste.",
    "Cale bien la box contre un mur pour qu'elle ne glisse pas.",
    R_POUSSE],
   ["Box trop haute dès le début.",
    "Hanches qui tombent vers le sol."],
   ['pike push-up surélevé', 'pompes piquées box', 'elevated pike push-up', 'Elevated Pike Push-Up'],
   ['Développé militaire debout (barre)', 'Développé épaules (élastique)', 'Dips (barres parallèles)'], 'poly')
IMG('Pompes piquées pieds surélevés',
    voir="Pieds sur une box, mains au sol près de la box, hanches hautes, buste presque vertical.",
    depart="Bras tendus, corps en L inversé.",
    arrivee="Coudes pliés, sommet de la tête près du sol.",
    angle=A, muscles=M)

# --- Corde à sauter (corde_sauter) -----------------------------------------------------------------------------
A = "De profil, côté droit, caméra à hauteur des hanches."
M = "Mollets en rouge vif ; quadriceps et avant des épaules en rouge clair."

FC('Corde à sauter',
   "Le cardio le plus simple à emporter : une corde, et tu sautes. Il travaille l'endurance, les mollets et la coordination.",
   ["Règle la longueur : un pied sur la corde, les poignées arrivent sous les aisselles.",
    "Saute à quelques centimètres du sol, sur l'avant des pieds, genoux souples.",
    "Commence par 30 secondes de saut et 30 secondes de repos.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Atterrir sur les talons.",
    "Corde trop longue qui traîne et accroche.",
    "Sauter sur du béton sans chaussures qui amortissent."],
   ['corde', 'sauter à la corde', 'skipping', 'jump rope', 'Jump Rope'],
   ['Jumping jacks', 'Course à pied (extérieur)', 'Montées de genoux (high knees)'], 'cardio')
IMG('Corde à sauter',
    voir="Debout, une poignée de corde dans chaque main, coudes près du corps, baskets.",
    depart="Sur l'avant des pieds, corde derrière les talons.",
    arrivee="Pieds à quelques centimètres du sol, corde qui passe dessous.",
    angle=A, muscles=M)

FC('Corde à sauter double (double unders)',
   "La corde passe deux fois sous les pieds à chaque saut. Plus intense, elle demande un saut un peu plus haut et des poignets très rapides.",
   ["Maîtrise d'abord une minute de sauts simples sans erreur.",
    "Accélère les poignets, pas les bras : les coudes restent près du corps.",
    "Essaie d'abord un double tous les trois sauts simples.",
    "Respire régulièrement, même pendant les enchaînements."],
   ["Plier les jambes vers l'arrière pour gagner du temps.",
    "Corde lourde ou trop longue pour ce rythme."],
   ['double unders', 'DU', 'double saut', 'Double Unders'],
   ['Burpees', 'Squat sauté', 'Saut sur box (box jump)'], 'cardio')
IMG('Corde à sauter double (double unders)',
    voir="Debout, corde fine de vitesse en main, coudes près du corps.",
    depart="Sur l'avant des pieds, corde derrière les talons.",
    arrivee="En l'air un peu plus haut, corde en train de passer pour la deuxième fois sous les pieds.",
    angle=A, muscles=M)

FC('Corde à sauter lestée',
   "La corde à sauter avec des poignées ou un câble plus lourds. Les épaules et les avant-bras travaillent plus, et le rythme est plus lent.",
   ["Commence avec une corde de 0,5 à 1 kg.",
    "Garde le même saut bas que d'habitude : c'est le haut du corps qui force plus.",
    "Fais des blocs plus courts qu'avec une corde légère.",
    "Respire régulièrement, au rythme des sauts."],
   ["Faire tourner la corde avec les épaules, bras écartés.",
    "Corde trop longue qui frappe fort le sol."],
   ['corde lestée', 'corde lourde', 'weighted jump rope', 'Weighted Jump Rope'],
   ['Burpees', 'Jumping jacks', 'Rameur (endurance)'], 'cardio')
IMG('Corde à sauter lestée',
    voir="Debout, corde épaisse et lourde en main, poignées larges, coudes près du corps.",
    depart="Sur l'avant des pieds, corde derrière les talons.",
    arrivee="Pieds à quelques centimètres du sol, corde épaisse qui passe dessous.",
    angle=A, muscles="Mollets en rouge vif ; avant des épaules, avant-bras et quadriceps en rouge clair.")

FC('Corde à sauter pas de boxeur',
   "Tu sautes en passant le poids d'un pied sur l'autre, comme les boxeurs. Moins fatigant que pieds joints, ça permet de tenir longtemps.",
   ["Change de pied d'appui à chaque tour, l'autre pied effleure juste le sol.",
    "Reste léger et détendu, épaules basses.",
    "Accélère seulement quand le rythme lent est fluide.",
    "Respire régulièrement, sans te crisper."],
   ["Lever les genoux trop haut.",
    "Se crisper des épaules."],
   ['pas de boxeur', 'corde boxe', 'boxer skip', 'Boxer Skip'],
   ['Montées de genoux (high knees)', 'Course à pied (extérieur)', 'Jumping jacks'], 'cardio')
IMG('Corde à sauter pas de boxeur',
    voir="Debout, corde en main, poids sur un pied, l'autre pied qui effleure le sol.",
    depart="Poids sur le pied droit, corde derrière.",
    arrivee="Poids passé sur le pied gauche, corde sous les pieds.",
    angle=A, muscles=M)

FC('Corde à sauter sur un pied',
   "La corde à sauter sur une seule jambe. Elle renforce surtout la cheville et le mollet, et travaille l'équilibre.",
   ["Fais 10 à 20 sauts sur un pied, puis change.",
    "Garde le genou d'appui légèrement plié à chaque réception.",
    "Plie la jambe libre derrière toi, sans qu'elle touche la corde.",
    "Respire régulièrement, sans bloquer."],
   ["Atterrir jambe tendue.",
    "Faire beaucoup plus de sauts d'un côté que de l'autre."],
   ['corde un pied', 'corde à cloche-pied', 'single leg jump rope', 'Single-Leg Jump Rope'],
   ['Mollets unilatéral (haltère)', 'Mollets au poids du corps', 'Skips (montées de genoux sautées)'], 'cardio', unilateral=True)
IMG('Corde à sauter sur un pied',
    voir="Debout sur un pied, l'autre jambe pliée derrière, corde en main.",
    depart="Sur l'avant du pied d'appui, corde derrière.",
    arrivee="Pied d'appui à quelques centimètres du sol, corde qui passe dessous.",
    angle=A, muscles=M)
