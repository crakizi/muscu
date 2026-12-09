# Fiches complètes, lot 2 (familles : tirage_vert, abduction, pompe, hack_squat, slam, arrache, ext_tete, l_sit,
# echauffement, sled, kettlebell_divers, svend, planche_cali, front_lever). Écrit à la main, aucun texte copié.
from s9_fiches_completes import FC, IMG

# ============================================================================================================
# TIRAGE VERTICAL (la fiche « prise large » est déjà écrite dans s9_fiches_completes.py : brief image seulement)
# ============================================================================================================
_A_TV = "De trois quarts arrière, pour voir le dos et le trajet des coudes."

IMG('Tirage vertical prise large (poulie)',
    voir="Poulie haute, cuisses sous les boudins, barre longue en pronation, mains bien plus larges que les épaules.",
    depart="Bras tendus au-dessus de la tête, buste à peine penché en arrière, dos étiré.",
    arrivee="Barre au haut de la poitrine, coudes descendus le long du corps, omoplates serrées.",
    angle=_A_TV, muscles="Grand dorsal en rouge vif ; biceps, trapèzes moyens et grand rond en rouge clair.")

FC('Tirage vertical supination (poulie)',
   "Le tirage vertical paumes tournées vers toi, mains à la largeur des épaules. Les biceps aident davantage et les coudes descendent devant le corps.",
   ["Prends la barre paumes vers toi, mains écartées de la largeur des épaules.",
    "Garde les coudes devant toi et ramène-les le long du buste, vers les hanches.",
    "Sors un peu la poitrine en fin de tirage pour qu'elle vienne vers la barre.",
    "Souffle en tirant, inspire en laissant remonter la barre."],
   ["Finir le mouvement en enroulant les poignets.",
    "Écarter les mains trop large : les poignets et les coudes forcent.",
    "Arrondir le dos pour aller chercher la barre plus bas."],
   ['tirage supination', 'tirage prise inversée', 'reverse grip pulldown', 'underhand pulldown', 'Reverse-Grip Lat Pulldown'],
   ['Tractions supination (chin-up)', 'Chin-up assistées (machine)', 'Tirage horizontal supination (poulie basse)',
    'Rowing inversé prise supination'], 'poly')
IMG('Tirage vertical supination (poulie)',
    voir="Poste de tirage à la poulie haute, barre droite tenue paumes vers soi, mains à la largeur des épaules, cuisses sous les boudins.",
    depart="Bras tendus au-dessus de la tête, buste à peine penché en arrière.",
    arrivee="Barre au haut de la poitrine, coudes devant le corps et près des côtes.",
    angle=_A_TV, muscles="Grand dorsal et biceps en rouge vif ; trapèzes moyens et grand rond en rouge clair.")

FC('Tirage vertical prise serrée neutre (poulie, triangle)',
   "Le tirage vertical avec la poignée en triangle, paumes face à face. La prise serrée allonge le trajet et fait aussi travailler les bras.",
   ["Accroche le triangle au câble et penche le buste d'environ 20° en arrière.",
    "Tire le triangle jusqu'au sternum en gardant les coudes collés aux côtes.",
    "En haut, laisse les bras s'allonger complètement pour bien étirer le dos.",
    "Souffle en tirant, inspire en remontant lentement."],
   ["Basculer le buste très loin en arrière, comme pour un rowing.",
    "Coudes qui s'écartent sur les côtés.",
    "Remonter à mi-chemin sans jamais étirer le dos."],
   ['tirage triangle', 'tirage serré', 'tirage prise neutre', 'close grip pulldown', 'V-bar pulldown', 'Close-Grip Lat Pulldown'],
   ['Tractions prise neutre', 'Tirage horizontal prise serrée neutre (poulie basse, triangle)',
    'Rowing unilatéral (haltère, appui sur banc)'], 'poly')
IMG('Tirage vertical prise serrée neutre (poulie, triangle)',
    voir="Poste de tirage à la poulie haute avec la poignée en triangle, paumes face à face, mains serrées, cuisses sous les boudins.",
    depart="Bras tendus au-dessus de la tête, buste penché d'environ 20° en arrière.",
    arrivee="Triangle contre le sternum, coudes collés aux côtes, poitrine sortie.",
    angle=_A_TV, muscles="Grand dorsal et brachial en rouge vif ; biceps, trapèzes moyens et grand rond en rouge clair.")

FC('Tirage vertical unilatéral (poulie)',
   "Le tirage vertical avec une poignée simple, un bras à la fois. Il corrige les écarts entre les deux côtés et permet un grand étirement.",
   ["Assieds-toi un peu de biais pour que le câble descende droit vers ta main.",
    "Laisse le bras monter jusqu'à sentir le côté du dos s'étirer.",
    "Tire le coude vers la hanche, sans tourner le buste.",
    "Souffle en tirant, inspire en laissant remonter."],
   ["Tourner le buste pour gagner quelques centimètres.",
    "Garder l'épaule haussée vers l'oreille pendant le tirage.",
    "Faire plus de répétitions d'un côté que de l'autre."],
   ['tirage un bras', 'tirage unilatéral', 'single arm pulldown', 'Single-Arm Lat Pulldown'],
   ['Rowing unilatéral (haltère, appui sur banc)', 'Tractions sur un bras (assistées)',
    'Tirage horizontal unilatéral (poulie basse)'], 'poly', unilateral=True)
IMG('Tirage vertical unilatéral (poulie)',
    voir="Poste de tirage à la poulie haute avec une poignée simple dans une main, assis un peu de biais, cuisses sous les boudins.",
    depart="Bras tendu au-dessus de la tête, épaule étirée, l'autre main sur la cuisse.",
    arrivee="Poignée au niveau de l'épaule, coude descendu contre la hanche.",
    angle=_A_TV, muscles="Grand dorsal du côté qui tire en rouge vif ; biceps, trapèzes moyens et grand rond en rouge clair.")

FC('Tirage vertical (machine guidée)',
   "Le tirage vertical sur une machine à bras articulés et à plaques. La trajectoire est guidée : idéal pour débuter ou pour finir à fond.",
   ["Règle le boudin pour bloquer les cuisses sans les écraser.",
    "Choisis une hauteur de siège où tu attrapes les poignées bras tendus, dos étiré.",
    "Garde la poitrine haute et ramène les poignées au niveau des épaules.",
    "Souffle en tirant, inspire en remontant."],
   ["Siège trop haut : les bras sont déjà pliés au départ.",
    "Laisser les plaques claquer en haut.",
    "Pencher la tête en avant en fin de tirage."],
   ['tirage machine', 'lat machine', 'pulldown machine', 'Lat Pulldown Machine'],
   ['Tractions assistées (machine)', 'Rowing assis (machine guidée, poitrine appuyée)', 'Tirage bras tendus (poulie, barre)'], 'poly')
IMG('Tirage vertical (machine guidée)',
    voir="Machine de tirage vertical à plaques avec deux poignées articulées, assis, cuisses sous le boudin, prise neutre.",
    depart="Bras tendus vers le haut, mains sur les poignées, dos droit.",
    arrivee="Poignées au niveau des épaules, coudes descendus le long du buste.",
    angle=_A_TV, muscles="Grand dorsal en rouge vif ; biceps, trapèzes moyens et grand rond en rouge clair.")

FC('Tirage vertical (élastique)',
   "Le tirage vertical avec un élastique accroché en hauteur. Parfait à la maison pour travailler le dos sans barre de traction.",
   ["Accroche l'élastique en hauteur, à une barre ou en haut d'une porte avec un ancrage.",
    "Mets-toi à genoux assez loin pour que l'élastique soit déjà tendu bras en haut.",
    "Pour durcir, recule d'un pas ou prends un élastique plus épais.",
    "Souffle en tirant, inspire en revenant."],
   ["Élastique mal fixé qui peut lâcher en pleine série.",
    "Revenir vite et laisser l'élastique tirer les bras vers le haut."],
   ['tirage élastique', 'tirage à la maison', 'band pulldown', 'Band Lat Pulldown'],
   ['Tractions avec élastique', 'Rowing inversé sous une table', 'Rowing assis (élastique)'], 'poly')
IMG('Tirage vertical (élastique)',
    voir="Élastique accroché en haut d'une porte, personne à genoux face à l'ancrage, un bout de l'élastique dans chaque main.",
    depart="Bras tendus vers le haut et en avant, élastique déjà tendu.",
    arrivee="Mains au niveau des épaules, coudes descendus le long du buste.",
    angle=_A_TV, muscles="Grand dorsal en rouge vif ; biceps, trapèzes moyens et grand rond en rouge clair.")

FC('Tirage vertical à la corde (poulie)',
   "Le tirage vertical avec la corde, paumes face à face. En bas, tu écartes les mains, ce qui permet de mieux serrer le dos.",
   ["Tiens la corde juste sous les embouts, paumes face à face.",
    "En bas, écarte les mains de chaque côté de la poitrine pour serrer les omoplates.",
    "Garde les poignets droits : ce sont les coudes qui tirent.",
    "Souffle en tirant, inspire en remontant."],
   ["Mains qui restent collées : on perd l'intérêt de la corde.",
    "Se pencher très en arrière pour finir le tirage."],
   ['tirage corde', 'rope pulldown', 'Rope Lat Pulldown'],
   ['Tractions prise neutre', 'Tirage horizontal à la corde (poulie basse)', 'Tirage bras tendus (poulie, corde)'], 'poly')
IMG('Tirage vertical à la corde (poulie)',
    voir="Poste de tirage à la poulie haute avec une corde, assis, cuisses sous les boudins, paumes face à face.",
    depart="Bras tendus au-dessus de la tête, mains proches l'une de l'autre.",
    arrivee="Mains écartées de chaque côté du haut de la poitrine, coudes bas.",
    angle=_A_TV, muscles="Grand dorsal en rouge vif ; biceps, trapèzes moyens et grand rond en rouge clair.")

FC('Tirage vertical derrière la nuque (poulie)',
   "Le tirage vertical en amenant la barre derrière la tête. Il demande des épaules très souples et n'apporte pas plus qu'un tirage devant.",
   ["Ne le fais que si tu lèves les bras bien droits au-dessus de la tête sans gêne.",
    "Prends léger et descends la barre juste à la base de la nuque, pas plus bas.",
    "Penche un peu la tête en avant, buste droit, pour laisser passer la barre.",
    "Souffle en tirant, inspire en remontant."],
   ["Forcer la barre jusqu'aux épaules en écrasant la nuque.",
    "Charger lourd alors que l'épaule est dans une position fragile.",
    "Rentrer la tête et arrondir le haut du dos."],
   ['tirage nuque', 'tirage derrière la tête', 'behind the neck pulldown', 'Behind-the-Neck Lat Pulldown'],
   ['Tractions prise large', 'Tirage horizontal prise large pronation (poulie basse)',
    'Pull-over à la poulie haute, debout (bras tendus)'], 'poly')
IMG('Tirage vertical derrière la nuque (poulie)',
    voir="Poste de tirage à la poulie haute, barre longue en pronation et prise large, buste vertical, tête légèrement penchée en avant.",
    depart="Bras tendus au-dessus de la tête, barre à l'aplomb de la nuque.",
    arrivee="Barre à la base de la nuque, derrière la tête, coudes pointés vers le sol.",
    angle=_A_TV, muscles="Grand dorsal en rouge vif ; biceps, trapèzes moyens et grand rond en rouge clair.")

FC('Tirage vertical convergent (machine à disques)',
   "Le tirage vertical sur une machine chargée avec des disques. Les poignées suivent un arc qui se resserre, souvent avec deux bras indépendants.",
   ["Charge les disques des deux côtés de façon égale.",
    "Si les bras sont indépendants, tu peux tirer d'un côté à la fois pour corriger un retard.",
    "Laisse les poignées monter haut pour étirer, puis tire les coudes vers les côtes.",
    "Souffle en tirant, inspire en remontant."],
   ["Décoller les cuisses du boudin quand la charge devient lourde.",
    "Un bras qui tire plus que l'autre sans t'en rendre compte."],
   ['tirage convergent', 'tirage machine à disques', 'iso-lateral pulldown', 'Plate-Loaded Lat Pulldown'],
   ['Tractions (pronation)', 'Rowing assis convergent (machine à disques)', 'Tractions assistées (machine)'], 'poly')
IMG('Tirage vertical convergent (machine à disques)',
    voir="Machine de tirage chargée de disques sur les côtés, deux poignées sur bras articulés, assis, cuisses sous le boudin.",
    depart="Bras tendus vers le haut et légèrement écartés, dos étiré.",
    arrivee="Poignées près des épaules, coudes ramenés contre les côtes.",
    angle=_A_TV, muscles="Grand dorsal en rouge vif ; biceps, trapèzes moyens et grand rond en rouge clair.")

FC('Tirage vertical à genoux unilatéral (poulie)',
   "Le tirage d'un bras à genoux devant une poulie haute. Sans siège ni boudin, tu dois gainer le ventre et les fessiers pour rester stable.",
   ["Mets le genou du côté qui tire au sol, l'autre pied posé devant toi.",
    "Règle la poulie tout en haut et place-toi pour que le câble arrive un peu devant toi.",
    "Serre les fessiers et le ventre : le bassin ne doit ni tourner ni se creuser.",
    "Souffle en tirant, inspire en remontant."],
   ["Cambrer le bas du dos pendant la traction.",
    "Laisser le buste tourner vers la poulie."],
   ['tirage un bras à genoux', 'half kneeling pulldown', 'Half-Kneeling Single-Arm Lat Pulldown'],
   ['Rowing à genoux unilatéral (poulie)', 'Rowing unilatéral (haltère, appui sur banc)', 'Tractions avec élastique'],
   'poly', unilateral=True)
IMG('Tirage vertical à genoux unilatéral (poulie)',
    voir="Poulie haute avec poignée simple, personne à genoux sur un genou face à la poulie, l'autre pied devant, buste droit.",
    depart="Bras tendu vers le haut en direction de la poulie, épaule étirée.",
    arrivee="Poignée près de l'épaule, coude descendu contre la hanche, bassin de face.",
    angle=_A_TV, muscles="Grand dorsal du côté qui tire en rouge vif ; biceps, trapèzes moyens, grand rond et abdos en rouge clair.")

# ============================================================================================================
# ABDUCTION DE HANCHE
# ============================================================================================================
_A_AB = "De face, un peu en hauteur, pour voir la jambe s'écarter."

FC('Abduction assise (machine)',
   "Assis à la machine, tu écartes les genoux contre les coussins. Elle isole le moyen fessier, le muscle qui stabilise le bassin à chaque pas.",
   ["Règle l'écart de départ pour sentir un léger étirement, sans forcer la hanche.",
    "Tiens les poignées et garde le dos contre le dossier.",
    "Marque une pause d'une seconde jambes écartées au maximum.",
    "Souffle en écartant, inspire en refermant."],
   ["Laisser les plaques claquer en refermant.",
    "Lancer les jambes avec de l'élan.",
    "Pousser avec les mains sur les genoux."],
   ['abducteurs', 'machine abducteurs', 'écarté des jambes', 'hip abduction', 'Hip Abduction Machine'],
   ['Fire hydrant (élastique)', 'Pont fessier (élastique aux genoux)', 'Kickback fessier (poulie, cheville)'], 'iso')
IMG('Abduction assise (machine)',
    voir="Machine à abduction, assis dos contre le dossier, coussins contre l'extérieur des genoux, mains sur les poignées.",
    depart="Genoux presque serrés, cuisses parallèles.",
    arrivee="Genoux écartés au maximum, pieds sur les repose-pieds.",
    angle=_A_AB, muscles="Moyen fessier en rouge vif ; grand fessier en rouge clair.")

FC('Abduction debout (poulie, cheville)',
   "Debout de profil à la poulie basse, tu écartes la jambe sur le côté. Le câble garde la tension sur le moyen fessier du début à la fin.",
   ["Attache la sangle à la cheville la plus éloignée de la poulie, réglée tout en bas.",
    "Tiens-toi au poteau et reste droit sur la jambe d'appui.",
    "Monte la jambe sur le côté jusqu'à environ 45°, pas plus.",
    "Souffle en écartant, inspire en revenant."],
   ["Pencher le buste de l'autre côté pour monter plus haut.",
    "Tourner la pointe du pied vers le plafond.",
    "Croiser la jambe devant l'autre au retour en relâchant tout."],
   ['abduction poulie', 'abduction câble', 'cable abduction', 'Cable Hip Abduction'],
   ['Fire hydrant (élastique)', 'Kickback fessier (poulie, cheville)', 'Montée sur banc latérale (haltères)'],
   'iso', unilateral=True)
IMG('Abduction debout (poulie, cheville)',
    voir="Poulie réglée tout en bas, sangle à la cheville la plus éloignée, debout de profil à la poulie, une main sur le poteau.",
    depart="Pied qui travaille près de l'autre, câble tendu en travers.",
    arrivee="Jambe écartée sur le côté à environ 45°, buste droit.",
    angle=_A_AB, muscles="Moyen fessier de la jambe qui monte en rouge vif ; grand fessier en rouge clair.")

FC('Clamshell (élastique)',
   "Allongé sur le côté, genoux pliés, tu ouvres le genou du dessus comme une coquille. Doux pour les hanches, idéal en échauffement ou en rééducation.",
   ["Place l'élastique juste au-dessus des genoux, hanches et genoux pliés à environ 45°.",
    "Garde les pieds collés : seul le genou du dessus s'ouvre.",
    "Pose la main sur la hanche du dessus pour vérifier qu'elle ne bascule pas.",
    "Souffle en ouvrant, inspire en refermant."],
   ["Rouler le bassin vers l'arrière pour ouvrir plus grand.",
    "Enchaîner vite sans contrôler la fermeture."],
   ['clamshell', 'coquillage', 'huître', 'clam', 'Banded Clamshell'],
   ['Fire hydrant (élastique)', 'Pont fessier (élastique aux genoux)', 'Frog pump (pont fessier pieds joints)'],
   'iso', unilateral=True)
IMG('Clamshell (élastique)',
    voir="Allongé sur le côté sur un tapis, tête sur le bras, hanches et genoux pliés, élastique au-dessus des genoux.",
    depart="Genoux l'un sur l'autre, pieds collés.",
    arrivee="Genou du dessus ouvert vers le plafond, pieds toujours collés, bassin immobile.",
    angle=_A_AB, muscles="Moyen fessier du dessus en rouge vif ; grand fessier en rouge clair.")

FC('Marche latérale (élastique)',
   "Des pas sur le côté en demi-squat, un élastique autour des jambes. Les fessiers restent sous tension à chaque pas : top pour s'échauffer.",
   ["Mets l'élastique au-dessus des genoux pour débuter, aux chevilles pour corser.",
    "Reste en demi-squat, fesses en arrière, sans te redresser entre deux pas.",
    "Fais des pas moyens et ne laisse jamais l'élastique se détendre.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Traîner le pied qui suit et laisser les genoux se toucher.",
    "Balancer le buste de gauche à droite à chaque pas."],
   ['marche latérale', 'pas chassés élastique', 'band walk', 'lateral band walk', 'Banded Lateral Walk'],
   ['Fire hydrant (élastique)', 'Fentes latérales au poids du corps', 'Pont fessier (élastique aux genoux)'], 'iso')
IMG('Marche latérale (élastique)',
    voir="Élastique en boucle au-dessus des genoux, debout en demi-squat, pieds écartés à la largeur des hanches.",
    depart="Demi-squat, pieds à la largeur des hanches, élastique tendu.",
    arrivee="Un pied écarté sur le côté, plus large, l'autre prêt à suivre, buste stable.",
    angle=_A_AB, muscles="Moyens fessiers en rouge vif ; grands fessiers en rouge clair.")

FC('Abduction debout (élastique)',
   "La version maison de l'abduction à la poulie : un élastique autour des chevilles, tu écartes une jambe sur le côté.",
   ["Passe l'élastique autour des deux chevilles et tiens-toi à un mur ou à une chaise.",
    "Garde la pointe du pied tournée vers l'avant pendant toute la montée.",
    "Pour durcir, fais un nœud dans l'élastique pour le raccourcir.",
    "Souffle en écartant, inspire en revenant."],
   ["Pencher le buste pour monter la jambe plus haut.",
    "Laisser la jambe revenir d'un coup."],
   ['abduction élastique', 'band abduction', 'Band Hip Abduction'],
   ['Fire hydrant (élastique)', 'Kickback fessier à quatre pattes (élastique)', 'Montée sur banc latérale (haltères)'],
   'iso', unilateral=True)
IMG('Abduction debout (élastique)',
    voir="Élastique en boucle autour des deux chevilles, debout, une main posée sur un mur.",
    depart="Pieds proches, élastique légèrement tendu.",
    arrivee="Une jambe écartée sur le côté, pied tourné vers l'avant, buste droit.",
    angle=_A_AB, muscles="Moyen fessier de la jambe qui monte en rouge vif ; grand fessier en rouge clair.")

FC('Abduction couché sur le côté',
   "Allongé sur le côté, tu montes la jambe du dessus tendue. Sans matériel, elle cible bien le moyen fessier si le bassin reste immobile.",
   ["Aligne épaules, hanches et pieds, et plie la jambe du dessous pour être stable.",
    "Monte la jambe du dessus légèrement en arrière de ton corps, talon en premier.",
    "Ajoute une chevillère lestée quand 20 répétitions deviennent faciles.",
    "Souffle en montant, inspire en redescendant."],
   ["Basculer le bassin vers l'arrière pour monter plus haut.",
    "Monter la jambe devant soi : ce n'est plus le bon muscle."],
   ['abduction au sol', 'relevé de jambe latéral', 'side leg raise', 'Side-Lying Hip Abduction'],
   ['Fire hydrant (à quatre pattes)', 'Pont fessier unilatéral', 'Gainage latéral'], 'iso', unilateral=True)
IMG('Abduction couché sur le côté',
    voir="Allongé sur le côté sur un tapis, tête posée sur le bras, jambe du dessous pliée, jambe du dessus tendue.",
    depart="Jambe du dessus tendue, posée dans le prolongement du corps.",
    arrivee="Jambe du dessus montée vers le plafond à environ 45°, talon en premier.",
    angle=_A_AB, muscles="Moyen fessier du dessus en rouge vif ; grand fessier en rouge clair.")

FC('Abduction assise buste penché (machine)',
   "L'abduction à la machine, buste penché en avant. La hanche pliée fait davantage travailler le haut des grands fessiers.",
   ["Penche le buste en avant, dos plat, mains sur les poignées ou l'avant de la machine.",
    "Garde exactement la même inclinaison du buste à chaque répétition.",
    "Pousse avec l'extérieur des genoux, pieds bien à plat sur les repose-pieds.",
    "Souffle en écartant, inspire en refermant."],
   ["Arrondir le dos en se penchant.",
    "Se redresser à chaque répétition pour prendre de l'élan."],
   ['abduction penchée', 'abduction buste en avant', 'leaning abduction', 'Leaning Hip Abduction Machine'],
   ['Fire hydrant (élastique)', 'Hip thrust (barre)', 'Pont fessier (élastique aux genoux)'], 'iso')
IMG('Abduction assise buste penché (machine)',
    voir="Machine à abduction, assis au bord du siège, buste penché en avant dos plat, coussins contre l'extérieur des genoux.",
    depart="Genoux presque serrés, buste penché.",
    arrivee="Genoux écartés au maximum, buste toujours penché et immobile.",
    angle=_A_AB, muscles="Grand et moyen fessiers en rouge vif.")

FC('Marche du monstre (élastique)',
   "Des pas en diagonale vers l'avant puis vers l'arrière, pieds écartés, élastique autour des jambes. Elle réveille les fessiers avant les jambes.",
   ["Écarte les pieds plus que la largeur des hanches pour tendre l'élastique.",
    "Avance en pas courts et en diagonale, comme un robot.",
    "Garde les genoux bien au-dessus des pieds, sans qu'ils rentrent.",
    "Respire régulièrement pendant toute la marche."],
   ["Rapprocher les pieds entre deux pas.",
    "Marcher jambes tendues au lieu de rester un peu fléchi."],
   ['marche du monstre', 'monster walk', 'marche en canard élastique', 'Monster Walk'],
   ['Fire hydrant (à quatre pattes)', 'Fentes latérales au poids du corps', 'Pont fessier (élastique aux genoux)'], 'iso')
IMG('Marche du monstre (élastique)',
    voir="Élastique en boucle aux chevilles, pieds écartés plus large que les hanches, genoux un peu fléchis.",
    depart="Pieds écartés, élastique tendu, buste légèrement penché.",
    arrivee="Un pied posé en avant et en diagonale vers l'extérieur, écart conservé.",
    angle=_A_AB, muscles="Moyens fessiers en rouge vif ; grands fessiers en rouge clair.")

# ============================================================================================================
# POMPES
# ============================================================================================================
_A_PO = "De profil, à hauteur du sol, pour voir la ligne du corps."
_M_PO = "Pectoraux en rouge vif ; épaules avant, triceps et abdos en rouge clair."

FC('Pompes',
   "Le mouvement de base au poids du corps pour les pectoraux, les épaules et les triceps. Faisable partout, sans aucun matériel.",
   ["Place les mains un peu plus larges que les épaules, à hauteur de la poitrine.",
    "Serre les fessiers et le ventre : ton corps reste droit comme une planche.",
    "Descends jusqu'à frôler le sol avec la poitrine, coudes à environ 45° du corps.",
    "Inspire en descendant, souffle en poussant."],
   ["Bassin qui s'affaisse vers le sol.",
    "Coudes écartés à 90° du corps.",
    "Descendre à moitié."],
   ['pompe', 'push-up', 'pushup', 'press-up', 'Push-Up'],
   ['Développé couché (barre)', 'Développé couché (haltères)', 'Chest press assis (machine guidée)',
    'Dips buste penché (pectoraux)'], 'poly')
IMG('Pompes',
    voir="Au sol, mains un peu plus larges que les épaules, pieds joints, corps droit de la tête aux talons.",
    depart="Bras tendus, corps gainé en planche.",
    arrivee="Poitrine à quelques centimètres du sol, coudes à 45° du corps.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes inclinées (mains surélevées)',
   "La pompe avec les mains sur un banc ou une table. Plus facile que la pompe au sol, elle sert de marche pour progresser.",
   ["Plus l'appui est haut, plus c'est facile : commence sur une table, puis passe au banc.",
    "Cale le banc contre un mur pour qu'il ne glisse pas.",
    "Amène le bas de la poitrine contre le bord du banc.",
    "Inspire en descendant, souffle en poussant."],
   ["Approcher le cou du banc au lieu de la poitrine.",
    "Fesses en l'air, corps cassé en deux."],
   ['pompes inclinées', 'pompes sur banc', 'incline push-up', 'Incline Push-Up'],
   ['Chest press assis (machine guidée)', 'Développé décliné (haltères)', 'Chest press debout (élastique)'], 'poly')
IMG('Pompes inclinées (mains surélevées)',
    voir="Mains posées sur le bord d'un banc plat, pieds au sol, corps droit et incliné.",
    depart="Bras tendus, corps en planche inclinée.",
    arrivee="Bas de la poitrine contre le bord du banc, coudes à 45°.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes sur les genoux',
   "La pompe avec les genoux posés au sol. Elle réduit le poids à pousser pour apprendre le bon geste avant les vraies pompes.",
   ["Pose les genoux sur un tapis et garde une ligne droite des genoux à la tête.",
    "Place les genoux assez loin derrière les mains pour que la poitrine passe entre elles.",
    "Dès que tu en fais 15 propres, ajoute quelques vraies pompes en fin de série.",
    "Inspire en descendant, souffle en poussant."],
   ["Plier les hanches et pousser les fesses en arrière.",
    "Laisser la tête tomber vers le sol."],
   ['pompes à genoux', 'pompes faciles', 'knee push-up', 'Knee Push-Up'],
   ['Chest press assis (machine guidée)', 'Chest press debout (élastique)', 'Développé couché (haltères)'], 'poly')
IMG('Pompes sur les genoux',
    voir="Au sol, genoux posés sur un tapis, pieds levés, mains un peu plus larges que les épaules.",
    depart="Bras tendus, ligne droite des genoux à la tête.",
    arrivee="Poitrine près du sol, hanches toujours alignées.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes prise serrée (triceps)',
   "La pompe avec les mains sous les épaules et les coudes le long du corps. Les triceps prennent le relais des pectoraux.",
   ["Place les mains sous les épaules, à la largeur de la poitrine.",
    "Frotte les coudes contre les côtes en descendant.",
    "Pointe les index vers l'avant pour ménager les poignets.",
    "Inspire en descendant, souffle en poussant."],
   ["Écarter les coudes en descendant.",
    "Coller les mains au point d'avoir mal aux poignets."],
   ['pompes serrées', 'pompes triceps', 'close grip push-up', 'Close-Grip Push-Up'],
   ['Dips buste droit (triceps)', 'Dips sur banc', 'Barre au front (barre EZ)', 'Extension poulie haute (corde)'], 'poly')
IMG('Pompes prise serrée (triceps)',
    voir="Au sol, mains sous les épaules à la largeur de la poitrine, corps droit.",
    depart="Bras tendus, corps gainé.",
    arrivee="Poitrine près du sol, coudes collés aux côtes et pointés vers l'arrière.",
    angle=_A_PO, muscles="Triceps et pectoraux en rouge vif ; épaules avant et abdos en rouge clair.")

FC('Pompes déclinées (pieds surélevés)',
   "La pompe avec les pieds sur un banc. Le corps penche tête en bas, ce qui charge davantage le haut des pectoraux et les épaules.",
   ["Pose les pieds sur un banc ou une chaise, le corps incliné tête en bas.",
    "Avance un peu les mains, sous le haut de la poitrine.",
    "Commence avec un appui bas, puis monte les pieds plus haut au fil des semaines.",
    "Inspire en descendant, souffle en poussant."],
   ["Cambrer le bas du dos.",
    "Toucher le sol avec le front plutôt qu'avec la poitrine."],
   ['pompes déclinées', 'pompes pieds surélevés', 'decline push-up', 'Decline Push-Up'],
   ['Développé incliné (haltères)', 'Développé incliné (barre)', 'Pompes piquées'], 'poly')
IMG('Pompes déclinées (pieds surélevés)',
    voir="Pieds posés sur un banc plat, mains au sol un peu plus larges que les épaules, corps droit incliné tête en bas.",
    depart="Bras tendus, corps gainé.",
    arrivee="Haut de la poitrine près du sol, coudes à 45°.",
    angle=_A_PO, muscles="Haut des pectoraux en rouge vif ; épaules avant, triceps et abdos en rouge clair.")

FC('Pompes lestées',
   "La pompe avec un gilet lesté ou un disque sur le dos. Pour continuer à progresser quand les pompes au poids du corps deviennent faciles.",
   ["Le plus pratique est un gilet lesté, sinon un disque posé par un partenaire.",
    "Le poids reste entre les omoplates, jamais sur le bas du dos.",
    "Ajoute environ 5 kg à la fois et garde la même descente.",
    "Inspire en descendant, souffle en poussant."],
   ["Disque posé sur les reins qui fait creuser le dos.",
    "Perdre de l'amplitude dès qu'on ajoute du poids."],
   ['pompes avec poids', 'pompes gilet lesté', 'weighted push-up', 'Weighted Push-Up'],
   ['Développé couché (barre)', 'Dips lestés', 'Développé couché (haltères)'], 'poly')
IMG('Pompes lestées',
    voir="Position de pompe classique avec un gilet lesté sur le buste, mains un peu plus larges que les épaules.",
    depart="Bras tendus, corps droit malgré le gilet.",
    arrivee="Poitrine près du sol, coudes à 45°, dos toujours plat.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes diamant',
   "La pompe avec les mains collées sous la poitrine, pouces et index en losange. C'est la version la plus dure pour les triceps.",
   ["Touche-toi les pouces et les index sous le sternum pour former un losange.",
    "Écarte un peu les pieds pour rester stable malgré l'appui étroit.",
    "Si les poignets tirent, reviens aux pompes prise serrée.",
    "Inspire en descendant, souffle en poussant."],
   ["Coudes qui partent sur les côtés.",
    "Mains placées sous le visage plutôt que sous la poitrine."],
   ['pompes diamant', 'pompes triangle', 'diamond push-up', 'Diamond Push-Up'],
   ['Dips buste droit (triceps)', 'Extension poulie haute (barre droite)', 'Barre au front (barre EZ)'], 'poly')
IMG('Pompes diamant',
    voir="Au sol, mains jointes sous le sternum, pouces et index formant un losange, pieds un peu écartés.",
    depart="Bras tendus, corps gainé.",
    arrivee="Poitrine qui touche presque les mains, coudes le long du corps.",
    angle=_A_PO, muscles="Triceps et pectoraux en rouge vif ; épaules avant et abdos en rouge clair.")

FC('Pompes claquées',
   "Une pompe explosive : tu pousses assez fort pour décoller les mains et taper dans tes mains. Elle développe la puissance du haut du corps.",
   ["Pousse le sol le plus fort possible pour décoller les mains.",
    "Claque vite et replace les mains avant de retomber.",
    "Reçois-toi bras légèrement pliés pour amortir.",
    "Inspire en descendant, souffle fort en poussant."],
   ["Retomber bras tendus et bloqués.",
    "Essayer sans savoir faire 20 pompes classiques propres.",
    "Continuer quand la poussée ralentit : la série est finie."],
   ['pompes claquées', 'pompes clap', 'clap push-up', 'Clap Push-Up'],
   ['Lancer de médecine-ball à la poitrine', 'Développé couché (barre)', 'Dips (barres parallèles)'], 'poly')
IMG('Pompes claquées',
    voir="Position de pompe classique sur un tapis, mains un peu plus larges que les épaules.",
    depart="Poitrine près du sol, prêt à pousser.",
    arrivee="Corps en l'air, mains décollées qui claquent devant la poitrine.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes avec élastique',
   "La pompe avec un élastique passé dans le dos. La résistance augmente en haut du mouvement, là où la pompe est d'habitude la plus facile.",
   ["Passe l'élastique dans ton dos, sous les aisselles, et bloque chaque bout sous une main.",
    "Pousse jusqu'au bout, l'élastique est le plus dur bras tendus.",
    "Choisis une tension qui te laisse faire 8 à 15 répétitions.",
    "Inspire en descendant, souffle en poussant."],
   ["Élastique qui remonte sur la nuque.",
    "Verrouiller les coudes d'un coup en haut."],
   ['pompes élastique', 'banded push-up', 'Banded Push-Up'],
   ['Chest press debout (élastique)', 'Développé couché (barre)', 'Dips lestés'], 'poly')
IMG('Pompes avec élastique',
    voir="Position de pompe, élastique passant sur le haut du dos, chaque bout coincé sous une main.",
    depart="Poitrine près du sol, élastique peu tendu.",
    arrivee="Bras tendus, élastique bien tendu sur le dos.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes sur médecine-ball',
   "La pompe avec une main sur un médecine-ball et l'autre au sol. L'appui instable et décalé force l'épaule et le ventre à stabiliser.",
   ["Choisis un ballon dur qui ne s'écrase pas sous la main.",
    "Pose la main bien au centre du ballon, doigts écartés.",
    "Fais toutes les répétitions d'un côté, puis change de main.",
    "Inspire en descendant, souffle en poussant."],
   ["Laisser le corps pencher vers le côté du ballon.",
    "Main sur le bord du ballon qui roule."],
   ['pompes ballon', 'pompes médecine ball', 'medicine ball push-up', 'Medicine Ball Push-Up'],
   ['Développé couché (haltères)', 'Chest press unilatérale (machine)', 'Dips (barres parallèles)'], 'poly', unilateral=True)
IMG('Pompes sur médecine-ball',
    voir="Position de pompe, une main posée sur un médecine-ball, l'autre main au sol, corps droit.",
    depart="Bras tendus, épaules à la même hauteur malgré le ballon.",
    arrivee="Poitrine descendue près du sol, coude sur le ballon plié.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes prise large',
   "La pompe avec les mains bien plus écartées que les épaules. Le trajet est plus court et les pectoraux s'étirent davantage.",
   ["Écarte les mains d'environ une fois et demie la largeur des épaules.",
    "Tourne un peu les doigts vers l'extérieur pour soulager les épaules.",
    "Descends moins bas si l'avant de l'épaule pince.",
    "Inspire en descendant, souffle en poussant."],
   ["Mains si larges que les coudes s'ouvrent à 90°.",
    "Bassin qui descend avant la poitrine."],
   ['pompes larges', 'pompes écartées', 'wide push-up', 'Wide Push-Up'],
   ['Écarté couché (haltères)', 'Développé couché (barre)', 'Dips buste penché (pectoraux)'], 'poly')
IMG('Pompes prise large',
    voir="Au sol, mains écartées d'une fois et demie la largeur des épaules, doigts un peu vers l'extérieur.",
    depart="Bras tendus, corps gainé.",
    arrivee="Poitrine près du sol, avant-bras presque verticaux.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes sur Swiss ball',
   "La pompe avec les mains posées sur un gros ballon de gym. Le ballon bouge sans arrêt : épaules et abdos travaillent pour le tenir.",
   ["Pose les mains sur les côtés du ballon, doigts vers le bas.",
    "Commence avec le ballon contre un mur pour qu'il ne roule pas.",
    "Descends lentement : la stabilité compte plus que le nombre.",
    "Inspire en descendant, souffle en poussant."],
   ["Laisser le ballon rouler vers l'avant.",
    "Bassin qui s'affaisse quand on perd l'équilibre."],
   ['pompes ballon de gym', 'pompes swiss ball', 'stability ball push-up', 'Stability Ball Push-Up'],
   ['Développé couché (haltères)', 'Gainage sur Swiss ball', 'Chest press debout (poulie)'], 'poly')
IMG('Pompes sur Swiss ball',
    voir="Mains posées sur les côtés d'un gros ballon de gym, pieds au sol, corps droit et incliné.",
    depart="Bras tendus sur le ballon, corps gainé.",
    arrivee="Poitrine qui touche presque le haut du ballon, coudes à 45°.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes Spiderman',
   "Une pompe où tu ramènes un genou vers le coude en descendant. Elle ajoute un travail des obliques et de la souplesse de hanche.",
   ["Lance le genou vers le coude pendant la descente, pas après.",
    "Garde le pied décollé du sol pendant tout le passage.",
    "Alterne les côtés à chaque répétition.",
    "Inspire en descendant, souffle en poussant."],
   ["Lever les fesses pour amener le genou.",
    "Ne descendre qu'à moitié parce que la jambe gêne."],
   ['pompes spiderman', 'pompes araignée', 'spiderman push-up', 'Spiderman Push-Up'],
   ['Mountain climbers croisés', 'Développé couché (haltères)', 'Gainage avec toucher d\'épaule'], 'poly')
IMG('Pompes Spiderman',
    voir="Position de pompe classique au sol, corps gainé.",
    depart="Bras tendus, jambes tendues.",
    arrivee="Poitrine près du sol, un genou ramené sur le côté jusqu'au coude.",
    angle=_A_PO, muscles="Pectoraux en rouge vif ; épaules avant, triceps et obliques en rouge clair.")

FC('Pompes (sangles TRX)',
   "La pompe avec les mains dans des sangles suspendues. Les sangles bougent : tu dois les stabiliser, et l'inclinaison règle la difficulté.",
   ["Règle les sangles pour que les poignées soient à mi-mollet.",
    "Plus tes pieds avancent sous l'ancrage, plus c'est dur.",
    "Garde les poignées serrées près du corps : elles ne doivent pas s'écarter.",
    "Inspire en descendant, souffle en poussant."],
   ["Laisser les mains partir vers l'extérieur en bas.",
    "Descendre plus bas que les mains en forçant sur les épaules."],
   ['pompes TRX', 'pompes sangles', 'suspension push-up', 'Suspension Push-Up'],
   ['Dips aux anneaux', 'Développé couché (haltères)', 'Chest press debout (poulie)'], 'poly')
IMG('Pompes (sangles TRX)',
    voir="Sangles suspendues réglées à mi-mollet, une poignée dans chaque main, pieds au sol, corps incliné vers l'avant.",
    depart="Bras tendus devant soi, corps droit et penché.",
    arrivee="Mains à côté de la poitrine, coudes pliés à 45°.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes pseudo-planche',
   "La pompe avec les mains près des hanches et les épaules penchées loin devant. Elle prépare la planche et charge fort l'avant des épaules.",
   ["Tourne les doigts vers l'extérieur ou vers l'arrière pour soulager les poignets.",
    "Penche-toi d'abord en avant, puis descends sans reculer les épaules.",
    "Échauffe bien les poignets avant, ils portent beaucoup.",
    "Inspire en descendant, souffle en poussant."],
   ["Ramener les épaules au-dessus des mains en descendant.",
    "Plier les hanches pour se faciliter la tâche."],
   ['pseudo planche', 'PPPU', 'pseudo planche push-up', 'Pseudo Planche Push-Up'],
   ['Planche penchée (planche lean)', 'Pompes piquées', 'Développé épaules assis (haltères)'], 'poly')
IMG('Pompes pseudo-planche',
    voir="Mains au sol à hauteur des hanches, doigts tournés vers l'extérieur, épaules penchées bien devant les mains.",
    depart="Bras tendus, épaules loin devant les mains, corps droit.",
    arrivee="Poitrine près du sol, épaules toujours devant les mains.",
    angle=_A_PO, muscles="Pectoraux et épaules avant en rouge vif ; triceps et abdos en rouge clair.")

FC('Pompes sur haltères / poignées',
   "La pompe en tenant des haltères ou des poignées posés au sol. Les poignets restent droits et tu peux descendre plus bas.",
   ["Prends des haltères hexagonaux qui ne roulent pas, poignées parallèles.",
    "Profite de la hauteur pour descendre la poitrine sous le niveau des mains.",
    "Serre fort les poignées pour verrouiller les poignets.",
    "Inspire en descendant, souffle en poussant."],
   ["Utiliser des haltères ronds qui roulent.",
    "Descendre trop bas sans contrôle, épaules qui s'enroulent."],
   ['pompes sur poignées', 'pompes sur haltères', 'push-up handles', 'Push-Up on Handles'],
   ['Développé couché (haltères)', 'Dips (barres parallèles)', 'Chest press assis (machine guidée)'], 'poly')
IMG('Pompes sur haltères / poignées',
    voir="Deux haltères hexagonaux posés au sol, parallèles, mains sur les poignées, corps en position de pompe.",
    depart="Bras tendus, poignets droits.",
    arrivee="Poitrine descendue sous le niveau des mains, coudes à 45°.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes aux anneaux',
   "La pompe avec les mains dans des anneaux suspendus près du sol. Très instable, elle demande beaucoup aux épaules et aux pectoraux.",
   ["Règle les anneaux à quelques centimètres du sol.",
    "En haut, tourne les anneaux pour que les pouces pointent vers l'extérieur.",
    "Garde les anneaux près du corps pendant toute la descente.",
    "Inspire en descendant, souffle en poussant."],
   ["Anneaux qui s'écartent : risque pour l'épaule.",
    "Commencer sans maîtriser les pompes sur sangles."],
   ['pompes anneaux', 'ring push-up', 'Ring Push-Up'],
   ['Dips aux anneaux', 'Écarté couché (haltères)', 'Développé couché (haltères)'], 'poly')
IMG('Pompes aux anneaux',
    voir="Anneaux de gym suspendus à quelques centimètres du sol, mains dans les anneaux, corps en position de pompe.",
    depart="Bras tendus, pouces tournés vers l'extérieur.",
    arrivee="Poitrine entre les anneaux, coudes pliés près du corps.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes sur un bras',
   "La pompe sur une seule main, pieds écartés. Un vrai défi de force et de gainage qui demande des années de pompes solides.",
   ["Écarte bien les pieds pour faire un triangle stable avec ta main.",
    "Pose la main sous la poitrine et mets l'autre dans le dos.",
    "Prépare-toi avec la version mains surélevées sur un banc.",
    "Inspire en descendant, souffle en poussant."],
   ["Tourner le buste pour pousser avec l'épaule.",
    "Coude qui part loin sur le côté."],
   ['pompe un bras', 'pompes à une main', 'one arm push-up', 'One-Arm Push-Up'],
   ['Développé couché (haltères)', 'Chest press unilatérale (machine)', 'Gainage latéral'], 'poly', unilateral=True)
IMG('Pompes sur un bras',
    voir="Une main au sol sous la poitrine, l'autre dans le dos, pieds très écartés, corps droit.",
    depart="Bras d'appui tendu, épaules presque à plat.",
    arrivee="Poitrine près du sol, coude d'appui plié près du corps.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes archer',
   "La pompe mains très écartées, où tu descends vers une main pendant que l'autre bras reste tendu. La marche avant la pompe sur un bras.",
   ["Le bras tendu sert seulement à aider : pousse surtout avec le bras plié.",
    "Tourne la main du bras tendu, doigts vers l'extérieur.",
    "Alterne les côtés ou fais toutes les répétitions d'un côté d'abord.",
    "Inspire en descendant, souffle en poussant."],
   ["Plier les deux bras : ce n'est plus un archer.",
    "Laisser les hanches tourner vers le sol."],
   ['pompes archer', 'archer push-up', 'Archer Push-Up'],
   ['Développé couché (haltères)', 'Chest press unilatérale (machine)', 'Dips (barres parallèles)'], 'poly', unilateral=True)
IMG('Pompes archer',
    voir="Au sol, mains écartées d'environ deux fois la largeur des épaules, corps droit.",
    depart="Bras tendus, corps au centre.",
    arrivee="Poitrine descendue vers une main, bras opposé tendu sur le côté.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes T (avec rotation)',
   "Une pompe suivie d'une rotation du corps, un bras levé vers le plafond. Elle ajoute un travail des obliques et de la stabilité d'épaule.",
   ["Tourne tout le corps d'un bloc, pieds qui pivotent en même temps.",
    "Regarde la main qui monte pour bien ouvrir le buste.",
    "Prends un haltère léger dans chaque main pour corser la rotation.",
    "Inspire en descendant, souffle en tournant."],
   ["Laisser les hanches tomber pendant la rotation.",
    "Poser la main en vitesse sans contrôler le retour."],
   ['pompes T', 'pompes rotation', 'T push-up', 'T Push-Up'],
   ['Gainage latéral avec rotation', 'Développé couché (haltères)', 'Rowing renégat (haltères, position pompe)'], 'poly')
IMG('Pompes T (avec rotation)',
    voir="Position de pompe classique au sol, pieds un peu écartés.",
    depart="Poitrine près du sol, bas d'une pompe.",
    arrivee="Corps tourné sur le côté, un bras tendu vers le plafond, forme d'un T.",
    angle=_A_PO, muscles="Pectoraux en rouge vif ; épaules avant et obliques en rouge clair.")

FC('Pompes explosives',
   "La pompe poussée aussi vite que possible pour décoller les mains du sol. Elle développe la puissance, utile pour la boxe ou les sports de raquette.",
   ["Fais 3 à 6 répétitions par série : la vitesse compte plus que le nombre.",
    "Repose-toi assez longtemps entre les séries pour rester explosif.",
    "Amortis la réception en pliant les bras, puis repars aussitôt.",
    "Inspire en descendant, souffle fort en poussant."],
   ["Retomber bras tendus et bloqués.",
    "Enchaîner des répétitions lentes par fatigue."],
   ['pompes sautées', 'pompes pliométriques', 'plyo push-up', 'Plyometric Push-Up'],
   ['Lancer de médecine-ball à la poitrine', 'Développé couché (barre)', 'Dips (barres parallèles)'], 'poly')
IMG('Pompes explosives',
    voir="Position de pompe classique sur un tapis, mains un peu plus larges que les épaules.",
    depart="Poitrine près du sol, prêt à pousser.",
    arrivee="Corps en l'air, mains décollées du sol, corps gainé.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes hindoues',
   "Une pompe en vague : tu pars fesses en l'air, plonges la poitrine vers le sol et remontes en ouvrant la poitrine. Force et souplesse à la fois.",
   ["Fais passer la poitrine au ras du sol, comme sous une barre basse.",
    "Finis bras tendus, hanches basses et regard vers le haut.",
    "Écarte les pieds plus que pour une pompe classique.",
    "Inspire en plongeant, souffle en ouvrant la poitrine."],
   ["Plier seulement les bras sans faire la vague.",
    "Cambrer fort le bas du dos en fin de mouvement."],
   ['pompes hindoues', 'dand', 'hindu push-up', 'Hindu Push-Up'],
   ['Pompes piquées', 'Chien tête en haut (yoga)', 'Développé épaules assis (haltères)'], 'poly')
IMG('Pompes hindoues',
    voir="Au sol, mains plus larges que les épaules, pieds écartés, corps en V inversé.",
    depart="Fesses en l'air, bras et jambes tendus, tête entre les bras.",
    arrivee="Hanches basses, bras tendus, poitrine ouverte et regard vers l'avant.",
    angle=_A_PO, muscles="Pectoraux et épaules avant en rouge vif ; triceps et abdos en rouge clair.")

FC('Pompes sur les poings',
   "La pompe en appui sur les poings fermés. Les poignets restent droits et tu gagnes quelques centimètres de descente.",
   ["Appuie-toi sur les deux premières phalanges, celles de l'index et du majeur.",
    "Pose les poings sur un tapis ou une serviette pliée pour commencer.",
    "Garde les poignets bien alignés avec les avant-bras.",
    "Inspire en descendant, souffle en poussant."],
   ["Poignets qui se tordent vers l'intérieur.",
    "Commencer directement sur un sol dur."],
   ['pompes poings', 'pompes sur les phalanges', 'knuckle push-up', 'Knuckle Push-Up'],
   ['Développé couché (haltères)', 'Dips (barres parallèles)', 'Chest press assis (machine guidée)'], 'poly')
IMG('Pompes sur les poings',
    voir="Position de pompe en appui sur les poings fermés posés sur un tapis, poignets droits.",
    depart="Bras tendus, corps droit.",
    arrivee="Poitrine près du sol, coudes à 45°.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes négatives (descente lente)',
   "Tu ne fais que la descente de la pompe, très lentement, puis tu remontes à genoux. Idéal pour construire la force de ta première pompe.",
   ["Compte 4 à 5 secondes du haut jusqu'au sol.",
    "Une fois en bas, pose les genoux et remonte sans forcer.",
    "Quand la descente est contrôlée jusqu'en bas, essaie une vraie pompe.",
    "Inspire en descendant, souffle en remontant."],
   ["Lâcher d'un coup dans la deuxième moitié.",
    "Bassin qui touche le sol avant la poitrine."],
   ['pompes excentriques', 'négatives', 'negative push-up', 'Negative Push-Up'],
   ['Chest press assis (machine guidée)', 'Développé couché (haltères)', 'Dips négatifs'], 'poly')
IMG('Pompes négatives (descente lente)',
    voir="Position de pompe classique au sol, corps droit, avec un petit chronomètre suggéré.",
    depart="Bras tendus en haut de la pompe.",
    arrivee="Poitrine posée au sol après une descente lente, corps toujours droit.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes sur le bout des doigts',
   "La pompe en appui sur le bout des doigts écartés. Elle renforce fortement les doigts et la prise, en plus des pectoraux.",
   ["Écarte bien les doigts et garde-les légèrement pliés, comme des griffes.",
    "Commence sur les genoux pour habituer les doigts.",
    "Arrête si un doigt plie vers l'arrière ou fait mal.",
    "Inspire en descendant, souffle en poussant."],
   ["Doigts tendus qui se cambrent sous le poids.",
    "Faire beaucoup de répétitions dès la première séance."],
   ['pompes doigts', 'fingertip push-up', 'Fingertip Push-Up'],
   ['Développé couché (haltères)', 'Pince de disques (plate pinch)', 'Chest press assis (machine guidée)'], 'poly')
IMG('Pompes sur le bout des doigts',
    voir="Position de pompe en appui sur le bout des doigts écartés et un peu pliés, paumes décollées du sol.",
    depart="Bras tendus, corps droit.",
    arrivee="Poitrine près du sol, doigts toujours en griffe.",
    angle=_A_PO, muscles="Pectoraux en rouge vif ; épaules avant, triceps, avant-bras et abdos en rouge clair.")

FC('Pompes avec pause en bas',
   "La pompe avec un arrêt d'une à deux secondes poitrine près du sol. Sans rebond, les pectoraux doivent tout faire pour repartir.",
   ["Arrête-toi à un ou deux doigts du sol, sans te poser.",
    "Pendant la pause, garde le ventre serré et les coudes au même angle.",
    "Compte la pause à voix basse pour la garder identique.",
    "Inspire en descendant, garde l'air pendant la pause, souffle en poussant."],
   ["Poser la poitrine au sol et se relâcher.",
    "Raccourcir la pause au fil de la série."],
   ['pompes pause', 'pompes tempo', 'paused push-up', 'Paused Push-Up'],
   ['Développé couché (barre)', 'Floor press (haltères)', 'Dips (barres parallèles)'], 'poly')
IMG('Pompes avec pause en bas',
    voir="Position de pompe classique au sol, mains un peu plus larges que les épaules.",
    depart="Bras tendus, corps gainé.",
    arrivee="Poitrine immobile à quelques centimètres du sol, pause tenue.",
    angle=_A_PO, muscles=_M_PO)

FC('Pompes typewriter',
   "Une pompe mains très écartées où tu glisses en bas d'une main à l'autre. Chaque bras porte tour à tour presque tout le poids.",
   ["Reste bas pendant tout le glissement, poitrine au ras du sol.",
    "Le bras vers lequel tu glisses se plie, l'autre se tend.",
    "Commence avec un trajet court, puis élargis peu à peu.",
    "Respire calmement en glissant, souffle en remontant."],
   ["Remonter entre chaque côté au lieu de glisser.",
    "Laisser les hanches traîner derrière."],
   ['pompes machine à écrire', 'typewriter push-up', 'Typewriter Push-Up'],
   ['Développé couché (haltères)', 'Tractions typewriter', 'Chest press unilatérale (machine)'], 'poly')
IMG('Pompes typewriter',
    voir="Au sol, mains écartées d'environ deux fois la largeur des épaules, corps droit.",
    depart="Poitrine basse, décalée au-dessus de la main gauche.",
    arrivee="Poitrine basse, glissée au-dessus de la main droite, bras gauche tendu.",
    angle=_A_PO, muscles=_M_PO)

# ============================================================================================================
# HACK SQUAT
# ============================================================================================================
_A_HS = "De profil, pour voir le dossier, la flexion des genoux et des hanches."

FC('Hack squat (machine)',
   "Le squat sur un chariot incliné, dos contre le dossier. Le dos est soutenu, ce qui permet de pousser lourd en ciblant les quadriceps.",
   ["Place les pieds au milieu de la plateforme, à la largeur des hanches.",
    "Plus les pieds sont bas sur la plateforme, plus les quadriceps travaillent.",
    "Garde le dos et l'arrière de la tête collés au dossier.",
    "Inspire en descendant, souffle en poussant."],
   ["Talons qui décollent en bas.",
    "Genoux qui rentrent vers l'intérieur à la remontée.",
    "Charger lourd pour ne descendre qu'à mi-course."],
   ['hack squat', 'hack machine', 'Hack Squat Machine'],
   ['Presse à cuisses à 45° (machine)', 'Squat (barre)', 'Squat pendulaire (pendulum, machine)', 'Squat goblet (haltère)'], 'poly')
IMG('Hack squat (machine)',
    voir="Machine à hack squat inclinée, dos contre le dossier, épaules sous les boudins, pieds au milieu de la plateforme.",
    depart="Jambes presque tendues, sécurités ouvertes.",
    arrivee="Cuisses parallèles à la plateforme ou plus bas, dos collé au dossier.",
    angle=_A_HS, muscles="Quadriceps en rouge vif ; fessiers et adducteurs en rouge clair.")

FC('Hack squat (barre derrière les jambes)',
   "Le hack squat d'origine, avec une barre tenue derrière les jambes. Sans machine, il cible les quadriceps buste droit, mais la prise limite la charge.",
   ["Pose les talons sur de petits disques pour descendre plus bas, buste droit.",
    "Garde la barre au contact de l'arrière des jambes pendant toute la montée.",
    "Mets des sangles si la prise lâche avant les jambes.",
    "Inspire en bas, souffle en te redressant."],
   ["Arrondir le dos pour attraper la barre.",
    "Pousser les hanches loin en arrière comme pour un soulevé de terre."],
   ['hack squat barre', 'barbell hack squat', 'Barbell Hack Squat'],
   ['Squat (trap bar)', 'Squat goblet talons surélevés (haltère)', 'Presse à cuisses pieds bas (quadriceps)'], 'poly')
IMG('Hack squat (barre derrière les jambes)',
    voir="Barre posée au sol derrière les talons, talons sur de petits disques, prise en pronation derrière les jambes.",
    depart="Accroupi, buste droit, bras tendus tenant la barre derrière les mollets.",
    arrivee="Debout, jambes tendues, barre contre l'arrière des cuisses.",
    angle=_A_HS, muscles="Quadriceps en rouge vif ; fessiers et adducteurs en rouge clair.")

FC('Hack squat (Smith machine)',
   "Le hack squat imité à la Smith machine : barre sur le dos, pieds avancés devant toi. La barre guidée permet de garder le buste droit.",
   ["Avance les pieds d'environ 30 cm devant la barre pour garder le buste droit.",
    "Pose la barre sur le haut des trapèzes et déverrouille-la d'un quart de tour.",
    "Descends jusqu'à avoir les cuisses parallèles au sol.",
    "Inspire en descendant, souffle en poussant."],
   ["Pieds trop avancés : les fesses glissent et le bas du dos s'arrondit.",
    "Oublier de remettre les crochets en fin de série."],
   ['hack squat smith', 'squat smith pieds avancés', 'Smith Machine Hack Squat'],
   ['Squat (barre)', 'Presse à cuisses à 45° (machine)', 'Squat goblet (haltère)'], 'poly')
IMG('Hack squat (Smith machine)',
    voir="Smith machine, barre sur le haut du dos, pieds avancés d'environ 30 cm devant la barre, buste droit.",
    depart="Debout, jambes presque tendues, barre décrochée.",
    arrivee="Cuisses parallèles au sol, buste droit, genoux au-dessus des pieds.",
    angle=_A_HS, muscles="Quadriceps en rouge vif ; fessiers et adducteurs en rouge clair.")

FC('Hack squat inversé (machine)',
   "Le hack squat face au dossier, poitrine contre le coussin. Les hanches reculent davantage : les fessiers travaillent autant que les cuisses.",
   ["Colle la poitrine au coussin et place les épaules sous les boudins.",
    "Mets les pieds plus hauts sur la plateforme pour viser les fessiers.",
    "Pousse dans les talons et serre les fessiers en haut.",
    "Inspire en descendant, souffle en poussant."],
   ["Décoller la poitrine du coussin en remontant.",
    "Verrouiller les genoux d'un coup en haut."],
   ['hack squat inversé', 'reverse hack', 'Reverse Hack Squat'],
   ['Hip thrust (barre)', 'Presse à cuisses pieds hauts (fessiers, ischios)', 'Fente bulgare (haltères)'], 'poly')
IMG('Hack squat inversé (machine)',
    voir="Machine à hack squat utilisée face au dossier, poitrine contre le coussin, épaules sous les boudins.",
    depart="Debout, jambes presque tendues, buste penché contre le coussin.",
    arrivee="Hanches reculées, cuisses parallèles à la plateforme.",
    angle=_A_HS, muscles="Fessiers et quadriceps en rouge vif ; adducteurs en rouge clair.")

# ============================================================================================================
# SLAM ET LANCERS DE BALLON
# ============================================================================================================
_A_SL = "De trois quarts avant, pour voir le ballon et la rotation du buste."

FC('Slam ball (au sol)',
   "Tu lèves un ballon lesté au-dessus de la tête et tu l'écrases au sol de toutes tes forces. Explosif et cardio, il travaille tout le corps.",
   ["Prends un ballon mou fait pour ça, qui ne rebondit pas.",
    "Monte sur la pointe des pieds en levant le ballon, bras tendus.",
    "Lance vers le sol juste devant tes pieds, pas dessus.",
    "Souffle fort au lancer, inspire en remontant le ballon."],
   ["Arrondir le dos pour ramasser le ballon.",
    "Utiliser un ballon dur qui rebondit vers le visage.",
    "Lancer seulement avec les bras."],
   ['slam ball', 'ball slam', 'lancer au sol', 'Ball Slam'],
   ['Swing à deux mains (kettlebell)', 'Vagues simultanées', 'Bûcheron (médecine-ball)'], 'poly')
IMG('Slam ball (au sol)',
    voir="Ballon lesté mou tenu à deux mains, debout, pieds à la largeur des épaules.",
    depart="Ballon au-dessus de la tête, bras tendus, sur la pointe des pieds.",
    arrivee="Hanches fléchies, ballon qui touche le sol devant les pieds.",
    angle=_A_SL, muscles="Abdos et grand dorsal en rouge vif ; épaules avant, fessiers et quadriceps en rouge clair.")

FC('Lancer de médecine-ball à la poitrine',
   "Tu pousses un médecine-ball depuis la poitrine contre un mur ou vers un partenaire. C'est un développé couché explosif, debout.",
   ["Tiens-toi à environ un mètre du mur, ballon contre la poitrine.",
    "Tends les bras d'un coup, pouces vers le bas en fin de geste.",
    "Fais un pas en avant au lancer pour ajouter la poussée des jambes.",
    "Souffle fort en lançant, inspire en rattrapant."],
   ["Ballon trop lourd qui ralentit le geste.",
    "Lancer vers le haut plutôt que droit devant."],
   ['chest pass', 'passe poitrine', 'medicine ball chest pass', 'Medicine Ball Chest Pass'],
   ['Pompes claquées', 'Pompes explosives', 'Chest press debout (poulie)'], 'poly')
IMG('Lancer de médecine-ball à la poitrine',
    voir="Debout face à un mur, médecine-ball tenu à deux mains contre la poitrine, pieds décalés.",
    depart="Ballon contre la poitrine, coudes pliés.",
    arrivee="Bras tendus devant soi, ballon qui part vers le mur.",
    angle=_A_SL, muscles="Pectoraux et triceps en rouge vif ; épaules avant, fessiers et quadriceps en rouge clair.")

FC('Lancer de médecine-ball contre le mur (rotation)',
   "De profil au mur, tu lances le ballon en tournant le buste. Il développe la puissance de rotation, utile au foot, au padel ou à la boxe.",
   ["Place-toi de profil au mur, à environ un pas de distance.",
    "La rotation part des hanches et du pied arrière qui pivote.",
    "Rattrape le ballon et enchaîne sans pause.",
    "Souffle fort à chaque lancer, inspire en armant."],
   ["Tourner seulement les bras, hanches immobiles.",
    "Se tenir trop loin et courir après le ballon."],
   ['lancer rotation', 'rotational throw', 'scoop toss', 'Medicine Ball Rotational Throw'],
   ['Bûcheron poulie haute (wood chop)', 'Russian twist lesté (disque ou médecine-ball)', 'Rotation landmine (arc-en-ciel)'],
   'poly', unilateral=True)
IMG('Lancer de médecine-ball contre le mur (rotation)',
    voir="Debout de profil à un mur, médecine-ball tenu à deux mains au niveau de la hanche éloignée du mur.",
    depart="Buste tourné à l'opposé du mur, ballon à la hanche.",
    arrivee="Buste tourné vers le mur, bras tendus, ballon lâché, pied arrière pivoté.",
    angle=_A_SL, muscles="Obliques en rouge vif ; épaules avant, fessiers et quadriceps en rouge clair.")

FC('Lancer de médecine-ball au-dessus de la tête',
   "Tu lances le ballon depuis derrière la tête, comme une touche au foot. Il travaille les abdos et le dos de façon explosive.",
   ["Lance contre un mur proche ou vers un partenaire.",
    "Arme le ballon derrière la tête sans cambrer le bas du dos.",
    "Fais partir le geste du ventre, puis des bras.",
    "Souffle fort en lançant, inspire en armant."],
   ["Cambrer fort le bas du dos en armant.",
    "Lâcher le ballon trop tard, vers le sol."],
   ['lancer au-dessus de la tête', 'overhead throw', 'soccer throw', 'Medicine Ball Overhead Throw'],
   ['Pull-over à la poulie haute, debout (bras tendus)', 'Sit-up avec lancer (médecine-ball)',
    'Crunch à la poulie haute (à genoux)'], 'poly')
IMG('Lancer de médecine-ball au-dessus de la tête',
    voir="Debout face à un mur, pieds décalés, médecine-ball tenu à deux mains.",
    depart="Ballon derrière la tête, coudes pliés, buste droit.",
    arrivee="Bras tendus devant, ballon lâché vers le mur, buste un peu penché.",
    angle=_A_SL, muscles="Abdos et grand dorsal en rouge vif ; épaules avant, fessiers et quadriceps en rouge clair.")

FC('Slam latéral (rotation)',
   "Le slam ball écrasé en diagonale, à côté d'un pied, en tournant le buste. Il ajoute un gros travail des obliques au slam classique.",
   ["Monte le ballon au-dessus d'une épaule, puis écrase-le près du pied opposé.",
    "Pivote sur le pied arrière pour laisser tourner la hanche.",
    "Alterne les côtés à chaque lancer.",
    "Souffle fort à l'impact, inspire en remontant."],
   ["Garder les pieds bloqués : le dos se tord.",
    "Lancer le ballon trop loin du corps."],
   ['slam rotation', 'slam oblique', 'rotational slam', 'Rotational Ball Slam'],
   ['Bûcheron poulie haute (wood chop)', 'Russian twist', 'Vagues alternées'], 'poly')
IMG('Slam latéral (rotation)',
    voir="Ballon lesté mou tenu à deux mains, debout, pieds à la largeur des épaules.",
    depart="Ballon au-dessus de l'épaule droite, buste tourné, bras tendus.",
    arrivee="Ballon écrasé au sol à côté du pied gauche, pied droit pivoté.",
    angle=_A_SL, muscles="Obliques et abdos en rouge vif ; épaules avant, fessiers et quadriceps en rouge clair.")

# ============================================================================================================
# ARRACHÉ (haltérophilie)
# ============================================================================================================
_A_AR = "De profil, pour voir le trajet de la barre près du corps."
_M_AR = "Quadriceps, fessiers, ischios et trapèzes en rouge vif ; épaules avant, lombaires et trapèzes moyens en rouge clair."

FC('Arraché (barre, complet en squat)',
   "Le mouvement olympique où la barre passe du sol au-dessus de la tête en un seul geste, reçue en squat complet. Vitesse, souplesse et technique.",
   ["Prends la barre très large : bras tendus, elle doit reposer dans le pli des hanches.",
    "Décolle la barre lentement, puis accélère fort une fois au-dessus des genoux.",
    "Passe vite sous la barre et reçois-la en squat profond, bras verrouillés.",
    "Inspire et bloque l'air avant de tirer, souffle une fois debout."],
   ["Tirer avec les bras trop tôt.",
    "Barre qui s'éloigne du corps pendant la montée.",
    "Recevoir la barre bras mous."],
   ['arraché', 'snatch', 'squat snatch', 'Squat Snatch'],
   ['Épaulé (barre, complet en squat)', 'Squat aérien au-dessus de la tête (barre)', 'Swing à deux mains (kettlebell)'], 'poly')
IMG('Arraché (barre, complet en squat)',
    voir="Barre olympique avec disques au sol, prise très large en pronation, pieds à la largeur des hanches.",
    depart="Accroupi, dos plat, épaules devant la barre, bras tendus.",
    arrivee="Squat complet, barre au-dessus de la tête, bras verrouillés.",
    angle=_A_AR, muscles=_M_AR)

FC('Arraché (kettlebell, un bras)',
   "La kettlebell passe entre les jambes puis monte au-dessus de la tête d'un seul élan. Très bon pour la puissance des hanches et le cardio.",
   ["Laisse la kettlebell passer entre les jambes comme pour un swing.",
    "Garde-la près du corps et glisse la main dedans pour qu'elle ne tape pas l'avant-bras.",
    "Finis bras verrouillé à la verticale, biceps près de l'oreille.",
    "Souffle en lançant, inspire en redescendant."],
   ["Kettlebell qui retombe et frappe l'avant-bras.",
    "Monter en tirant de l'épaule plutôt qu'avec les hanches."],
   ['arraché kettlebell', 'snatch kettlebell', 'KB snatch', 'Kettlebell Snatch'],
   ['Swing à une main (kettlebell)', 'Épaulé-développé (kettlebell)', 'Jeté (kettlebell, un bras)'], 'poly', unilateral=True)
IMG('Arraché (kettlebell, un bras)',
    voir="Une kettlebell tenue d'une main, debout, pieds un peu plus larges que les hanches.",
    depart="Kettlebell entre les jambes, hanches reculées, dos plat.",
    arrivee="Debout, bras tendu au-dessus de la tête, kettlebell posée sur l'avant-bras.",
    angle=_A_AR, muscles=_M_AR)

FC('Arraché (haltère, un bras)',
   "L'arraché avec un haltère dans une main, du sol jusqu'au-dessus de la tête. Plus simple à apprendre qu'avec la barre.",
   ["Pars haltère entre les pieds, comme pour un soulevé de terre.",
    "Tire l'haltère près du corps, coude haut, puis passe dessous.",
    "Change de main en bas ou à chaque répétition.",
    "Souffle en lançant, inspire en redescendant."],
   ["Arrondir le dos au départ.",
    "Finir le bras plié au-dessus de la tête."],
   ['arraché haltère', 'dumbbell snatch', 'DB snatch', 'Dumbbell Snatch'],
   ['Swing à une main (kettlebell)', 'Devil press (haltères, burpee + arraché)', 'Épaulé (haltères)'], 'poly', unilateral=True)
IMG('Arraché (haltère, un bras)',
    voir="Un haltère posé au sol entre les pieds, tenu d'une main, l'autre bras libre sur le côté.",
    depart="Accroupi, dos plat, bras tendu tenant l'haltère au sol.",
    arrivee="Debout, haltère au-dessus de la tête, bras verrouillé.",
    angle=_A_AR, muscles=_M_AR)

FC('Arraché depuis la suspension (hang snatch)',
   "L'arraché qui part debout, barre au-dessus des genoux, et finit en squat complet. Sans départ du sol, tu travailles surtout l'extension rapide.",
   ["Pars debout, puis descends la barre jusqu'au-dessus des genoux, hanches en arrière.",
    "Garde les épaules devant la barre pendant cette descente.",
    "Concentre-toi sur la poussée des hanches, sans rebond.",
    "Inspire et bloque l'air avant de lancer, souffle une fois debout."],
   ["Faire rebondir la barre sur les cuisses.",
    "Descendre la barre sous les genoux en arrondissant le dos."],
   ['hang snatch', 'arraché suspension', 'Hang Snatch'],
   ['Épaulé depuis la suspension (hang clean)', 'Haussement explosif (power shrug)',
    'Squat aérien au-dessus de la tête (barre)'], 'poly')
IMG('Arraché depuis la suspension (hang snatch)',
    voir="Barre olympique tenue en prise très large, debout, sans disque posé au sol.",
    depart="Barre au-dessus des genoux, hanches reculées, épaules devant la barre.",
    arrivee="Squat complet, barre au-dessus de la tête, bras verrouillés.",
    angle=_A_AR, muscles=_M_AR)

FC("Tirage d'arraché (snatch pull)",
   "Le début de l'arraché seulement : tu tires la barre du sol jusqu'à l'extension complète, sans passer dessous. Pour renforcer la poussée.",
   ["Prends exactement la même prise large que pour l'arraché.",
    "Tu peux charger un peu plus lourd que ton arraché.",
    "Finis sur la pointe des pieds, épaules haussées, bras encore tendus.",
    "Inspire et bloque l'air avant de tirer, souffle en reposant la barre."],
   ["Plier les bras pour tirer.",
    "Se pencher en arrière en fin de tirage."],
   ['snatch pull', 'tirage arraché', 'Snatch Pull'],
   ['Soulevé de terre (barre)', 'Haussement explosif (power shrug)', "Tirage d'épaulé (clean pull)"], 'poly')
IMG("Tirage d'arraché (snatch pull)",
    voir="Barre olympique avec disques au sol, prise très large en pronation.",
    depart="Accroupi, dos plat, épaules devant la barre, bras tendus.",
    arrivee="Corps tendu sur la pointe des pieds, épaules haussées, bras tendus, barre au niveau des hanches.",
    angle=_A_AR, muscles="Fessiers, ischios et trapèzes en rouge vif ; épaules avant, lombaires et trapèzes moyens en rouge clair.")

FC('Arraché debout (power snatch)',
   "L'arraché reçu en quart de squat, cuisses au-dessus de l'horizontale. Il demande plus de puissance et moins de souplesse que l'arraché complet.",
   ["Reçois la barre en quart de squat, cuisses au-dessus de l'horizontale.",
    "Saute les pieds légèrement vers l'extérieur à la réception.",
    "Choisis une charge que tu reçois haut, sans devoir t'asseoir dessous.",
    "Inspire et bloque l'air avant de tirer, souffle une fois debout."],
   ["Finir en squat profond par manque de vitesse.",
    "Recevoir la barre devant le visage, bras pliés."],
   ['power snatch', 'arraché debout', 'Power Snatch'],
   ['Épaulé debout (power clean)', "Développé en position d'arraché (snatch grip push press)",
    'Swing américain (au-dessus de la tête)'], 'poly')
IMG('Arraché debout (power snatch)',
    voir="Barre olympique avec disques au sol, prise très large en pronation.",
    depart="Accroupi, dos plat, épaules devant la barre.",
    arrivee="Quart de squat, cuisses au-dessus de l'horizontale, barre au-dessus de la tête, bras verrouillés.",
    angle=_A_AR, muscles=_M_AR)

FC("Équilibre d'arraché (snatch balance)",
   "Barre sur le dos, tu te jettes sous elle pour la recevoir en squat, bras tendus. Il apprend à passer vite et sans peur sous la barre.",
   ["Pose la barre sur le haut du dos, mains en prise large d'arraché.",
    "Fais une petite flexion, puis pousse-toi sous la barre le plus vite possible.",
    "Commence léger : c'est un exercice de vitesse et de confiance.",
    "Inspire et bloque l'air avant de plonger, souffle une fois debout."],
   ["Pousser la barre vers le haut au lieu de descendre dessous.",
    "Recevoir avec les bras pas encore verrouillés."],
   ['snatch balance', 'équilibre arraché', 'Snatch Balance'],
   ['Squat aérien au-dessus de la tête (barre)', 'Squat en position de réception (pause en bas)', 'Jeté en squat (squat jerk)'],
   'poly')
IMG("Équilibre d'arraché (snatch balance)",
    voir="Barre posée sur le haut du dos, prise très large d'arraché, debout, pieds à la largeur des hanches.",
    depart="Debout, barre sur le dos, légère flexion des genoux.",
    arrivee="Squat complet, pieds un peu plus écartés, barre au-dessus de la tête, bras verrouillés.",
    angle=_A_AR, muscles="Quadriceps et épaules avant en rouge vif ; lombaires et trapèzes moyens en rouge clair.")

FC('Arraché depuis les blocs',
   "L'arraché qui démarre avec la barre posée sur des blocs, à hauteur des genoux. Il isole la partie la plus rapide du mouvement.",
   ["Règle les blocs pour que la barre parte juste au-dessus ou sous les genoux.",
    "Mets-toi en tension avant chaque répétition : épaules devant la barre, dos plat.",
    "Repose la barre sur les blocs au lieu de la lâcher de haut.",
    "Inspire et bloque l'air avant de tirer, souffle une fois debout."],
   ["Arracher la barre des blocs sans se mettre en tension.",
    "Laisser tomber la barre sur les blocs."],
   ['block snatch', 'arraché des blocs', 'Block Snatch'],
   ['Épaulé depuis les blocs', 'Haussement explosif (power shrug)', 'Squat aérien au-dessus de la tête (barre)'], 'poly')
IMG('Arraché depuis les blocs',
    voir="Barre olympique posée sur deux blocs à hauteur des genoux, prise très large en pronation.",
    depart="Hanches reculées, dos plat, barre sur les blocs juste au-dessus des genoux.",
    arrivee="Squat complet, barre au-dessus de la tête, bras verrouillés.",
    angle=_A_AR, muscles=_M_AR)

FC('Arraché debout depuis la suspension',
   "L'arraché qui part debout, barre au-dessus des genoux, et finit en quart de squat. Le plus simple pour apprendre ou pour un circuit.",
   ["Le départ debout et la réception haute en font la version la plus facile à apprendre.",
    "Garde la barre au contact des cuisses jusqu'à l'extension.",
    "Idéal en circuit avec une barre légère.",
    "Inspire et bloque l'air avant de lancer, souffle une fois debout."],
   ["Tirer la barre en arc, loin du corps.",
    "Atterrir les pieds trop écartés."],
   ['hang power snatch', 'HPS', 'Hang Power Snatch'],
   ['Épaulé debout depuis la suspension', 'Swing américain (au-dessus de la tête)', 'Tirage haut (high pull, barre)'], 'poly')
IMG('Arraché debout depuis la suspension',
    voir="Barre olympique tenue en prise très large, debout, sans disque posé au sol.",
    depart="Barre au-dessus des genoux, hanches reculées, épaules devant la barre.",
    arrivee="Quart de squat, barre au-dessus de la tête, bras verrouillés.",
    angle=_A_AR, muscles=_M_AR)

FC('Arraché musculaire (muscle snatch)',
   "L'arraché sans repasser sous la barre : tu finis jambes tendues et tu montes la barre avec les épaules. Un exercice technique pour le haut du corps.",
   ["Ne replie pas les jambes : tu finis debout, genoux tendus.",
    "Tire les coudes haut et sur les côtés, puis tourne les bras sous la barre.",
    "Prends léger : c'est un exercice de placement des épaules.",
    "Inspire et bloque l'air avant de tirer, souffle bras tendus."],
   ["Rebondir sur les jambes pour finir le geste.",
    "Laisser la barre s'éloigner du visage."],
   ['muscle snatch', 'arraché musculaire', 'Muscle Snatch'],
   ['Rowing menton (barre)', 'Développé militaire debout (barre)', 'Tirage haut (high pull, barre)'], 'poly')
IMG('Arraché musculaire (muscle snatch)',
    voir="Barre olympique légère, prise très large en pronation, debout.",
    depart="Barre au-dessus des genoux, hanches reculées.",
    arrivee="Debout jambes tendues, barre au-dessus de la tête, bras verrouillés.",
    angle=_A_AR, muscles="Épaules avant et trapèzes en rouge vif ; fessiers et ischios en rouge clair.")

FC('Arraché en fente (split snatch)',
   "L'arraché reçu en fente, un pied devant et un pied derrière, au lieu du squat. Utile si la position de squat profond est difficile.",
   ["À la réception, le pied avant avance et le pied arrière recule, genou arrière un peu plié.",
    "Ramène d'abord le pied avant, puis le pied arrière pour te relever.",
    "Garde le buste droit au-dessus du bassin, barre au-dessus de la nuque.",
    "Inspire et bloque l'air avant de tirer, souffle une fois debout."],
   ["Fente trop courte qui déséquilibre.",
    "Pieds sur une même ligne, comme sur un fil."],
   ['split snatch', 'arraché fente', 'Split Snatch'],
   ['Jeté fente (split jerk)', 'Fentes arrière (barre)', 'Squat aérien au-dessus de la tête (barre)'], 'poly')
IMG('Arraché en fente (split snatch)',
    voir="Barre olympique avec disques au sol, prise très large en pronation.",
    depart="Accroupi, dos plat, épaules devant la barre.",
    arrivee="Fente, pied avant à plat, pied arrière sur la pointe, barre au-dessus de la tête.",
    angle=_A_AR, muscles=_M_AR)

FC('Sots press (barre)',
   "Assis en squat complet, tu pousses la barre au-dessus de la tête sans te relever. Il teste la mobilité et la force du haut du dos en position basse.",
   ["Installe-toi d'abord en squat profond, buste droit, barre sur les épaules.",
    "Commence avec une barre vide ou un bâton.",
    "Pousse la barre juste au-dessus de la nuque, en ligne avec le bassin.",
    "Souffle en poussant, inspire en redescendant la barre."],
   ["Talons qui décollent en poussant.",
    "Buste qui bascule en avant."],
   ['sots press', 'développé en squat', 'Sots Press'],
   ['Squat aérien au-dessus de la tête (barre)', 'Développé militaire assis (barre)',
    'Squat en position de réception (pause en bas)'], 'poly')
IMG('Sots press (barre)',
    voir="Barre posée sur le haut du dos, prise large, accroupi en squat complet, talons au sol.",
    depart="Squat profond, barre derrière la nuque, coudes sous la barre.",
    arrivee="Toujours en squat profond, bras tendus, barre au-dessus de la tête.",
    angle=_A_AR, muscles="Épaules avant et quadriceps en rouge vif ; lombaires et trapèzes moyens en rouge clair.")

FC("Tirage haut d'arraché (snatch high pull)",
   "Le tirage d'arraché poursuivi jusqu'à amener la barre haut sur la poitrine, coudes hauts. Il renforce la fin du tirage et les trapèzes.",
   ["Tire jusqu'à amener la barre au niveau du sternum, coudes hauts et sur les côtés.",
    "Les jambes et les hanches lancent la barre, les bras ne font que finir.",
    "Garde la barre au contact du corps tout le long.",
    "Inspire et bloque l'air avant de tirer, souffle en reposant."],
   ["Tirer avec les bras avant l'extension des hanches.",
    "Coudes qui passent sous la barre."],
   ['snatch high pull', 'tirage haut arraché', 'Snatch High Pull'],
   ['Tirage haut (high pull, barre)', 'Rowing menton (barre)', "Tirage haut d'épaulé (clean high pull)"], 'poly')
IMG("Tirage haut d'arraché (snatch high pull)",
    voir="Barre olympique avec disques au sol, prise très large en pronation.",
    depart="Accroupi, dos plat, épaules devant la barre.",
    arrivee="Sur la pointe des pieds, barre au sternum, coudes hauts et écartés.",
    angle=_A_AR, muscles="Trapèzes, épaules et fessiers en rouge vif ; lombaires et trapèzes moyens en rouge clair.")

# ============================================================================================================
# EXTENSION DES TRICEPS AU-DESSUS DE LA TÊTE
# ============================================================================================================
_A_ET = "De profil, pour voir l'angle du coude derrière la tête."
_M_ET = "Longue portion du triceps en rouge vif ; reste du triceps en rouge clair."

FC('Extension au-dessus de la tête (poulie, corde)',
   "Dos à la poulie, tu tends les bras au-dessus de la tête avec la corde. Le bras levé étire la longue portion du triceps et le câble garde la tension.",
   ["Règle la poulie en bas ou à hauteur de hanche, puis tourne-lui le dos.",
    "Fais un pas en avant, pieds décalés, buste un peu penché.",
    "En fin de geste, écarte les bouts de la corde.",
    "Souffle en tendant les bras, inspire en revenant."],
   ["Coudes qui s'ouvrent largement.",
    "Bouger les épaules au lieu des seuls avant-bras."],
   ['extension nuque poulie', 'french press poulie', 'overhead cable extension', 'Cable Overhead Triceps Extension'],
   ['Barre au front (barre EZ)', 'Dips buste droit (triceps)', 'Pompes diamant'], 'iso')
IMG('Extension au-dessus de la tête (poulie, corde)',
    voir="Poulie basse avec une corde, debout dos à la poulie, pieds décalés, buste un peu penché.",
    depart="Corde derrière la tête, coudes pliés et pointés vers l'avant.",
    arrivee="Bras tendus devant et au-dessus de la tête, bouts de corde écartés.",
    angle=_A_ET, muscles=_M_ET)

FC('Extension au-dessus de la tête (haltère, deux mains)',
   "Un haltère tenu à deux mains descend derrière la tête puis remonte. Simple et efficace pour la longue portion du triceps.",
   ["Tiens l'haltère par un disque, les deux paumes sous le plateau.",
    "Descends jusqu'à sentir l'arrière des bras s'étirer.",
    "Serre le ventre pour ne pas cambrer.",
    "Souffle en montant, inspire en descendant."],
   ["Cambrer le bas du dos.",
    "Coudes écartés vers les côtés.",
    "Laisser tomber l'haltère trop bas sans contrôle."],
   ['extension nuque haltère', 'french press', 'triceps derrière la tête', 'Dumbbell Overhead Triceps Extension'],
   ['Barre au front (barre EZ)', 'Extension poulie haute (corde)', 'Dips buste droit (triceps)'], 'iso')
IMG('Extension au-dessus de la tête (haltère, deux mains)',
    voir="Debout, un haltère tenu à deux mains par un disque, paumes sous le plateau, bras au-dessus de la tête.",
    depart="Bras tendus, haltère au-dessus de la tête.",
    arrivee="Haltère derrière la nuque, coudes pliés pointés vers le plafond.",
    angle=_A_ET, muscles=_M_ET)

FC('Extension au-dessus de la tête (barre)',
   "La même extension avec une barre droite en prise serrée. Elle permet de charger plus, mais les poignets sont un peu plus contraints.",
   ["Prends la barre en prise serrée, mains à environ 20 cm l'une de l'autre.",
    "Monte la barre depuis la poitrine comme un développé avant de commencer.",
    "Ne descends pas plus bas que la nuque si les poignets tirent.",
    "Souffle en montant, inspire en descendant."],
   ["Mains si serrées que les poignets se tordent.",
    "Coudes qui partent vers l'avant."],
   ['extension nuque barre', 'french press barre', 'Barbell Overhead Triceps Extension'],
   ['Barre au front (barre droite)', 'Extension poulie haute (barre droite)', 'Dips (barres parallèles)'], 'iso')
IMG('Extension au-dessus de la tête (barre)',
    voir="Debout ou assis, barre droite tenue en pronation, mains écartées d'environ 20 cm.",
    depart="Bras tendus, barre au-dessus de la tête.",
    arrivee="Barre derrière la nuque, coudes pliés pointés vers le plafond.",
    angle=_A_ET, muscles=_M_ET)

FC('Extension au-dessus de la tête assis (haltère)',
   "L'extension à l'haltère, assis sur un banc à dossier droit. Le dossier bloque le dos et évite de tricher avec les jambes.",
   ["Règle le dossier presque vertical pour soutenir tout le dos.",
    "Plaque le bas du dos contre le dossier pendant toute la série.",
    "Monte l'haltère en le posant d'abord sur la cuisse, puis sur l'épaule.",
    "Souffle en montant, inspire en descendant."],
   ["Décoller le dos du dossier en poussant.",
    "Donner un coup de reins pour remonter."],
   ['extension nuque assis', 'french press assis', 'Seated Overhead Triceps Extension'],
   ['Barre au front (barre EZ)', 'Extension poulie haute (corde)', 'Dips sur banc'], 'iso')
IMG('Extension au-dessus de la tête assis (haltère)',
    voir="Assis sur un banc au dossier presque vertical, un haltère tenu à deux mains par un disque.",
    depart="Bras tendus, haltère au-dessus de la tête, dos contre le dossier.",
    arrivee="Haltère derrière la nuque, coudes pliés pointés vers le plafond.",
    angle=_A_ET, muscles=_M_ET)

FC('Extension au-dessus de la tête (barre EZ)',
   "L'extension au-dessus de la tête avec la barre coudée. Les poignets un peu tournés sont plus à l'aise qu'avec la barre droite.",
   ["Tiens la barre EZ dans les creux intérieurs, poignets légèrement tournés.",
    "Garde les coudes pointés vers le plafond, à la largeur de la tête.",
    "Fais-la assis ou debout, mais toujours le ventre serré.",
    "Souffle en montant, inspire en descendant."],
   ["Laisser la barre taper la nuque.",
    "Arrondir le haut du dos."],
   ['extension nuque barre EZ', 'french press EZ', 'EZ-Bar Overhead Triceps Extension'],
   ['Barre au front (barre EZ)', 'Extension poulie haute (barre en V)', 'Dips buste droit (triceps)'], 'iso')
IMG('Extension au-dessus de la tête (barre EZ)',
    voir="Assis sur un banc, barre EZ tenue dans les creux intérieurs, bras au-dessus de la tête.",
    depart="Bras tendus, barre au-dessus de la tête.",
    arrivee="Barre derrière la nuque, coudes pliés pointés vers le plafond.",
    angle=_A_ET, muscles=_M_ET)

FC('Extension au-dessus de la tête unilatérale (haltère)',
   "L'extension avec un haltère dans une seule main. Chaque bras travaille seul, pour corriger un côté plus faible.",
   ["Prends un haltère léger et soutiens le coude avec l'autre main.",
    "Descends l'haltère derrière la tête, vers l'épaule opposée.",
    "Garde le coude pointé vers le plafond.",
    "Souffle en montant, inspire en descendant."],
   ["Coude qui part sur le côté.",
    "Pencher le buste de l'autre côté."],
   ['extension nuque un bras', 'french press un bras', 'one arm overhead extension', 'Single-Arm Overhead Triceps Extension'],
   ['Kickback (haltère)', 'Extension poulie haute unilatérale', 'Extension couché unilatérale (haltère)'], 'iso', unilateral=True)
IMG('Extension au-dessus de la tête unilatérale (haltère)',
    voir="Assis ou debout, un haltère dans une main au-dessus de la tête, l'autre main tenant le coude.",
    depart="Bras tendu, haltère au-dessus de la tête.",
    arrivee="Haltère derrière la tête vers l'épaule opposée, coude pointé vers le plafond.",
    angle=_A_ET, muscles=_M_ET)

FC('Extension au-dessus de la tête (machine)',
   "L'extension assis à la machine, coudes posés sur un coussin. La trajectoire guidée permet de pousser jusqu'à l'échec sans risque.",
   ["Règle le siège pour que les coudes soient en face de l'axe de la machine.",
    "Garde les coudes posés sur le coussin pendant tout le mouvement.",
    "Contrôle le retour pour que les plaques ne claquent pas.",
    "Souffle en tendant, inspire en revenant."],
   ["Siège trop bas : les épaules forcent.",
    "Décoller les coudes du coussin."],
   ['machine triceps nuque', 'extension machine', 'Overhead Triceps Extension Machine'],
   ['Extension triceps (machine)', 'Barre au front (barre EZ)', 'Dips (machine guidée)'], 'iso')
IMG('Extension au-dessus de la tête (machine)',
    voir="Machine à triceps, assis, coudes posés sur le coussin devant soi, poignées derrière la tête.",
    depart="Coudes pliés, poignées derrière la tête.",
    arrivee="Bras tendus au-dessus de la tête, coudes toujours sur le coussin.",
    angle=_A_ET, muscles=_M_ET)

FC('Extension au-dessus de la tête (élastique)',
   "L'extension avec un élastique bloqué sous le pied arrière. La version maison, plus dure en fin de mouvement.",
   ["Mets-toi en fente et coince l'élastique sous le pied arrière.",
    "Tiens l'élastique derrière la nuque, coudes près de la tête.",
    "Raccourcis l'élastique pour durcir la fin du mouvement.",
    "Souffle en tendant, inspire en revenant."],
   ["Élastique qui frotte la nuque.",
    "Cambrer pour finir le mouvement."],
   ['extension élastique', 'band overhead extension', 'Band Overhead Triceps Extension'],
   ['Extension vers le bas (élastique)', 'Pompes diamant', 'Dips sur chaise'], 'iso')
IMG('Extension au-dessus de la tête (élastique)',
    voir="Debout en fente, élastique coincé sous le pied arrière, tenu à deux mains derrière la tête.",
    depart="Mains derrière la nuque, coudes pliés pointés vers le haut.",
    arrivee="Bras tendus au-dessus de la tête, élastique tendu.",
    angle=_A_ET, muscles=_M_ET)

FC('Extension au-dessus de la tête (kettlebell)',
   "L'extension avec une kettlebell tenue par les côtés de la poignée. La boule en dessous change l'équilibre et demande des poignets solides.",
   ["Tiens la kettlebell par les côtés de la poignée, boule vers le bas.",
    "Prends plus léger qu'avec un haltère : la boule tire plus bas.",
    "Garde les poignets droits, sans laisser la kettlebell tourner.",
    "Souffle en montant, inspire en descendant."],
   ["Laisser la boule taper le haut du dos.",
    "Coudes qui s'écartent."],
   ['extension kettlebell', 'Kettlebell Overhead Triceps Extension'],
   ['Barre au front (barre EZ)', 'Extension poulie haute (corde)', 'Pompes diamant'], 'iso')
IMG('Extension au-dessus de la tête (kettlebell)',
    voir="Debout, kettlebell tenue à deux mains par les côtés de la poignée, boule vers le bas.",
    depart="Bras tendus, kettlebell au-dessus de la tête.",
    arrivee="Kettlebell derrière la nuque, coudes pliés pointés vers le plafond.",
    angle=_A_ET, muscles=_M_ET)

FC('Extension au-dessus de la tête unilatérale (poulie)',
   "L'extension d'un bras à la poulie, dos au câble, avec une poignée simple. Tension constante et chaque côté travaille seul.",
   ["Règle la poulie en bas avec une poignée simple et tourne le dos au câble.",
    "Le câble passe derrière toi, coude pointé vers le haut.",
    "Commence par ton côté le plus faible.",
    "Souffle en tendant, inspire en revenant."],
   ["Tourner le buste avec le câble.",
    "Coude qui descend un peu plus à chaque répétition."],
   ['extension nuque poulie un bras', 'Single-Arm Cable Overhead Extension'],
   ['Kickback (poulie)', 'Extension poulie haute unilatérale', 'Extension couché unilatérale (haltère)'], 'iso', unilateral=True)
IMG('Extension au-dessus de la tête unilatérale (poulie)',
    voir="Poulie basse avec poignée simple, debout dos à la poulie, câble passant derrière l'épaule.",
    depart="Main derrière la tête, coude plié pointé vers le haut.",
    arrivee="Bras tendu au-dessus de la tête, câble tendu.",
    angle=_A_ET, muscles=_M_ET)

# ============================================================================================================
# L-SIT
# ============================================================================================================
_A_LS = "De profil, pour voir l'angle entre le buste et les jambes."
_M_LS = "Abdos et triceps en rouge vif ; épaules avant et quadriceps en rouge clair."

FC('L-sit (barres parallèles)',
   "En appui sur deux barres, bras tendus, tu tiens les jambes tendues à l'horizontale. Il renforce fortement les abdos, les triceps et les hanches.",
   ["Pousse fort dans les barres pour éloigner les épaules des oreilles.",
    "Verrouille les genoux et pointe les orteils.",
    "Fais plusieurs tenues de 10 à 20 secondes plutôt qu'une seule longue.",
    "Respire calmement par petites inspirations, sans bloquer l'air."],
   ["Épaules haussées vers les oreilles.",
    "Jambes qui descendent sous l'horizontale.",
    "Bras pliés."],
   ['L-sit', 'L sit', 'équerre', 'Parallel Bar L-Sit'],
   ['Relevé de jambes suspendu (barre)', 'Gainage creux (hollow hold)', 'Support aux barres parallèles (tenue bras tendus)'],
   'tenue')
IMG('L-sit (barres parallèles)',
    voir="Barres parallèles, appui sur les mains bras tendus, jambes tendues et serrées.",
    depart="Support bras tendus, jambes pendantes.",
    arrivee="Jambes tendues à l'horizontale devant soi, corps en forme de L.",
    angle=_A_LS, muscles=_M_LS)

FC('V-sit',
   "L'évolution du L-sit : les jambes montent au-dessus de l'horizontale, en V. Il demande beaucoup de force et de souplesse des ischios.",
   ["Travaille la souplesse de l'arrière des cuisses à côté.",
    "Penche un peu les épaules en arrière pour laisser monter les jambes.",
    "Maîtrise un L-sit de 20 secondes avant de t'y mettre.",
    "Respire calmement par petites inspirations, sans bloquer l'air."],
   ["Plier les genoux pour monter plus haut.",
    "Arrondir fort le dos."],
   ['V-sit', 'V sit', 'V-Sit'],
   ['Posture du bateau (boat pose)', 'Pieds à la barre (toes to bar)', 'Gainage creux (hollow hold)'], 'tenue')
IMG('V-sit',
    voir="Barres parallèles basses, appui sur les mains bras tendus, jambes tendues et serrées.",
    depart="Position de L-sit, jambes à l'horizontale.",
    arrivee="Jambes tendues montées au-dessus de l'horizontale, corps en V.",
    angle=_A_LS, muscles=_M_LS)

FC('L-sit au sol',
   "Le L-sit avec les mains posées au sol à côté des hanches. Sans barres, il faut plus de souplesse et de force pour décoller les talons.",
   ["Pose les mains à plat à côté des hanches, doigts vers l'avant.",
    "Si tes bras sont courts, pose les mains sur deux livres épais.",
    "Commence par décoller juste les fesses, pieds au sol.",
    "Respire calmement par petites inspirations, sans bloquer l'air."],
   ["Talons qui traînent au sol.",
    "Dos rond et buste qui tombe en arrière."],
   ['L-sit sol', 'équerre au sol', 'Floor L-Sit'],
   ['Posture du bateau (boat pose)', 'Relevé de jambes au sol', 'Dips sur banc'], 'tenue')
IMG('L-sit au sol',
    voir="Assis au sol, mains à plat à côté des hanches, jambes tendues devant soi.",
    depart="Assis, jambes tendues au sol.",
    arrivee="Fesses et talons décollés, bras tendus, jambes à l'horizontale.",
    angle=_A_LS, muscles=_M_LS)

FC('L-sit aux anneaux',
   "Le L-sit en appui sur des anneaux. Les anneaux bougent : épaules et bras travaillent bien plus pour rester stables.",
   ["Serre les anneaux contre les côtés des cuisses pour limiter les tremblements.",
    "Commence par tenir 30 secondes en simple appui aux anneaux.",
    "Tourne légèrement les pouces vers l'extérieur.",
    "Respire calmement par petites inspirations, sans bloquer l'air."],
   ["Anneaux qui s'écartent du corps.",
    "Bras qui plient pour se stabiliser."],
   ['L-sit anneaux', 'Ring L-Sit'],
   ['Support aux anneaux', 'Relevé de jambes aux anneaux', 'Gainage creux (hollow hold)'], 'tenue')
IMG('L-sit aux anneaux',
    voir="Anneaux de gym à hauteur de hanche, appui sur les anneaux bras tendus, anneaux près des cuisses.",
    depart="Appui bras tendus, jambes pendantes.",
    arrivee="Jambes tendues à l'horizontale, corps en L, anneaux immobiles.",
    angle=_A_LS, muscles=_M_LS)

FC('L-sit jambes pliées (tuck)',
   "Le L-sit genoux ramenés contre la poitrine. C'est la première étape avant d'étendre les jambes.",
   ["Ramène les genoux vers la poitrine, pieds décollés.",
    "Étends une jambe puis l'autre quand la position devient facile.",
    "Descends les épaules, loin des oreilles.",
    "Respire calmement par petites inspirations, sans bloquer l'air."],
   ["Pieds qui touchent le sol.",
    "S'affaisser entre les épaules."],
   ['L-sit groupé', 'tuck L-sit', 'Tuck L-Sit'],
   ['Relevé de genoux suspendu (barre)', 'Support aux barres parallèles (tenue bras tendus)', 'Gainage creux (hollow hold)'],
   'tenue')
IMG('L-sit jambes pliées (tuck)',
    voir="Barres parallèles, appui sur les mains bras tendus.",
    depart="Support bras tendus, jambes pendantes.",
    arrivee="Genoux ramenés contre la poitrine, pieds décollés, bras tendus.",
    angle=_A_LS, muscles=_M_LS)

FC('L-sit suspendu (barre)',
   "Suspendu à une barre, tu montes les jambes tendues à l'horizontale et tu tiens. Les abdos tiennent les jambes et la prise travaille aussi.",
   ["Suspends-toi bras tendus, épaules engagées, sans te balancer.",
    "Monte les jambes tendues à l'horizontale et tiens.",
    "Pour débuter, plie les genoux à 90°.",
    "Respire calmement par petites inspirations, sans bloquer l'air."],
   ["Se balancer pour monter les jambes.",
    "Laisser les jambes retomber petit à petit."],
   ['L-sit barre', 'L-sit suspendu', 'Hanging L-Sit'],
   ['Relevé de jambes suspendu (barre)', 'Tractions L-sit', 'Gainage creux (hollow hold)'], 'tenue')
IMG('L-sit suspendu (barre)',
    voir="Suspendu à une barre de traction, prise en pronation, bras tendus.",
    depart="Suspension bras tendus, jambes pendantes.",
    arrivee="Jambes tendues à l'horizontale, corps en L sous la barre.",
    angle=_A_LS, muscles="Abdos en rouge vif ; avant-bras, grand dorsal et quadriceps en rouge clair.")

# ============================================================================================================
# ÉCHAUFFEMENT ET MOBILITÉ
# ============================================================================================================
_A_EC = "De trois quarts avant, pour voir l'amplitude du mouvement."

FC('Cercles de bras',
   "Bras tendus sur les côtés, tu dessines des cercles qui grandissent peu à peu. Un réveil simple des épaules avant le haut du corps.",
   ["Commence par de petits cercles, puis agrandis-les peu à peu.",
    "Fais 10 à 15 tours vers l'avant, puis autant vers l'arrière.",
    "Garde les bras tendus et les épaules basses.",
    "Respire calmement pendant tout le mouvement."],
   ["Partir directement sur de grands cercles rapides.",
    "Hausser les épaules vers les oreilles."],
   ['moulinets', 'cercles des bras', 'arm circles', 'Arm Circles'],
   ['Rotation externe (élastique)', 'Face pull (élastique)', 'Jumping jacks'], 'mobilite')
IMG('Cercles de bras',
    voir="Debout, pieds à la largeur des hanches, bras tendus à l'horizontale sur les côtés.",
    depart="Bras tendus sur les côtés, à hauteur des épaules.",
    arrivee="Bras qui tracent un cercle, flèche circulaire dessinée autour de chaque main.",
    angle=_A_EC, muscles="Épaules (avant et côté) en rouge vif.")

FC('Cercles de chevilles',
   "Tu fais tourner la cheville dans un sens puis dans l'autre. Indispensable avant la course, les sauts ou le foot.",
   ["Lève un pied ou garde la pointe posée au sol, et tourne la cheville lentement.",
    "Dessine le plus grand cercle possible avec le gros orteil.",
    "Fais 10 tours dans chaque sens, puis change de pied.",
    "Respire normalement, sans te presser."],
   ["Tourner toute la jambe au lieu de la cheville.",
    "Aller vite avec de tout petits cercles."],
   ['rotations des chevilles', 'mobilité cheville', 'ankle circles', 'Ankle Circles'],
   ['Étirement des mollets (contre un mur)', 'Relevé de pointes contre le mur', 'Corde à sauter'], 'mobilite', unilateral=True)
IMG('Cercles de chevilles',
    voir="Debout sur une jambe, une main contre un mur, l'autre pied levé devant soi.",
    depart="Pied levé, pointe vers l'avant.",
    arrivee="Pied qui trace un cercle, flèche circulaire autour de la pointe.",
    angle=_A_EC, muscles="Mollets en rouge vif.")

FC('Chat-vache (cat-cow)',
   "À quatre pattes, tu creuses puis tu arrondis le dos en suivant ta respiration. Il assouplit toute la colonne en douceur.",
   ["Place les mains sous les épaules et les genoux sous les hanches.",
    "Fais bouger le dos vertèbre par vertèbre, en partant du bassin.",
    "Va lentement : 8 à 10 allers-retours suffisent.",
    "Inspire en creusant le dos, souffle en l'arrondissant."],
   ["Ne bouger que le cou.",
    "Forcer en fin de mouvement."],
   ['chat vache', 'cat-cow', 'cat cow', 'Cat-Cow'],
   ["Posture de l'enfant", 'Cobra', 'Bird dog (quatre pattes)'], 'mobilite')
IMG('Chat-vache (cat-cow)',
    voir="À quatre pattes sur un tapis, mains sous les épaules, genoux sous les hanches.",
    depart="Dos creusé, ventre vers le sol, regard vers l'avant.",
    arrivee="Dos arrondi vers le plafond, menton vers la poitrine.",
    angle=_A_EC, muscles="Muscles du bas du dos et abdos en rouge vif.")

FC('Rotations du buste',
   "Debout, tu tournes le buste d'un côté à l'autre, hanches fixes. Il prépare le dos aux rotations du foot, du padel ou des lancers.",
   ["Plie légèrement les genoux et garde le bassin face à l'avant.",
    "Laisse le regard suivre la rotation pour tourner aussi le haut du dos.",
    "Commence doucement, puis augmente l'amplitude.",
    "Souffle en tournant, inspire en revenant au centre."],
   ["Faire tourner les hanches avec le buste.",
    "Lancer le buste avec élan dès le début."],
   ['rotation du buste', 'torsions debout', 'torso twists', 'Torso Twists'],
   ['Torsion allongée', 'Russian twist', 'Rotation du buste à la poulie (cable twist)'], 'mobilite')
IMG('Rotations du buste',
    voir="Debout, pieds écartés, genoux souples, bras croisés devant la poitrine.",
    depart="Buste face à l'avant.",
    arrivee="Buste tourné sur un côté, bassin toujours de face.",
    angle=_A_EC, muscles="Obliques en rouge vif.")

FC('Balancements de jambes latéraux',
   "Face à un mur, tu balances une jambe d'un côté à l'autre devant toi. Il ouvre les hanches avant les jambes ou les sports.",
   ["Tiens-toi face à un mur, les deux mains posées dessus.",
    "Balance la jambe devant toi d'un côté à l'autre, en croisant.",
    "Laisse l'amplitude grandir toute seule au fil des balancements.",
    "Respire régulièrement pendant les balancements."],
   ["Pencher tout le buste avec la jambe.",
    "Forcer l'écart dès les premiers balancements."],
   ['leg swings latéraux', 'balancier latéral', 'Leg Swings (Side to Side)'],
   ['Étirement des adducteurs (papillon)', 'Fentes latérales au poids du corps', 'Squat cosaque'], 'mobilite', unilateral=True)
IMG('Balancements de jambes latéraux',
    voir="Debout face à un mur, deux mains posées dessus, une jambe libre.",
    depart="Jambe libre écartée sur le côté.",
    arrivee="Jambe libre balancée devant l'autre, croisée.",
    angle=_A_EC, muscles="Adducteurs et moyens fessiers en rouge vif.")

FC('Plus grand étirement du monde',
   "Une grande fente suivie d'une rotation du buste, bras vers le plafond. En un seul geste, il ouvre les hanches, l'arrière des cuisses et le dos.",
   ["Fais une grande fente, genou arrière tendu ou posé au sol.",
    "Pose le coude vers la cheville avant, puis ouvre le bras vers le plafond.",
    "Tiens 2 secondes dans chaque position avant de changer.",
    "Souffle en ouvrant le bras, inspire en revenant."],
   ["Dos rond pendant la fente.",
    "Enchaîner trop vite sans sentir l'étirement."],
   ['world greatest stretch', 'WGS', "World's Greatest Stretch"],
   ['Étirement des fléchisseurs de hanche (fente à genoux)', 'Inchworm (chenille)', 'Étirement des ischios (assis ou debout)'],
   'mobilite', unilateral=True)
IMG('Plus grand étirement du monde',
    voir="Grande fente avant au sol, main opposée au pied avant posée au sol.",
    depart="Fente, coude descendu près de la cheville avant.",
    arrivee="Buste tourné, bras tendu vers le plafond, regard vers la main.",
    angle=_A_EC, muscles="Ischios, fessiers et obliques en rouge vif.")

FC('Ouvertures thoraciques à quatre pattes',
   "À quatre pattes, une main derrière la tête, tu tournes le haut du dos pour monter le coude. Il débloque le haut du dos, souvent raide.",
   ["Recule un peu les fesses vers les talons pour bloquer le bas du dos.",
    "Suis le coude du regard en montant.",
    "Monte jusqu'où tu peux sans que les hanches bougent.",
    "Souffle en ouvrant, inspire en refermant."],
   ["Tourner les hanches au lieu du haut du dos.",
    "Laisser plier le bras d'appui."],
   ['rotation thoracique', 'ouverture thoracique', 'thoracic rotation', 'Quadruped Thoracic Rotation'],
   ['Torsion allongée', 'Bird dog (quatre pattes)', 'Face pull (élastique)'], 'mobilite', unilateral=True)
IMG('Ouvertures thoraciques à quatre pattes',
    voir="À quatre pattes sur un tapis, une main derrière la tête, l'autre au sol sous l'épaule.",
    depart="Coude pointé vers la main au sol, buste fermé.",
    arrivee="Buste tourné, coude pointé vers le plafond, hanches immobiles.",
    angle=_A_EC, muscles="Trapèzes moyens et obliques en rouge vif.")

FC('Glissements au mur (wall slides)',
   "Dos et bras collés au mur, tu fais glisser les bras vers le haut. Il réveille le bas des trapèzes et prépare les épaules aux charges au-dessus de la tête.",
   ["Colle le dos, l'arrière de la tête et les bras au mur, coudes pliés à 90°.",
    "Glisse les bras vers le haut sans que les mains décollent du mur.",
    "Rentre un peu les côtes pour ne pas creuser le dos.",
    "Souffle en montant, inspire en descendant."],
   ["Cambrer le dos pour garder les bras au mur.",
    "Hausser les épaules en montant."],
   ['wall slides', 'glissements au mur', 'Wall Slides'],
   ['Face pull (élastique)', 'Rotation externe (élastique)', 'Étirement des pectoraux (contre un mur)'], 'mobilite')
IMG('Glissements au mur (wall slides)',
    voir="Debout dos au mur, tête, dos et bras collés au mur, bras en forme de W.",
    depart="Coudes pliés à 90° à hauteur des épaules, bras contre le mur.",
    arrivee="Bras glissés vers le haut en forme de Y, toujours collés au mur.",
    angle=_A_EC, muscles="Bas des trapèzes et coiffe des rotateurs en rouge vif.")

FC('Cercles de hanches',
   "Mains sur les hanches, tu dessines de grands cercles avec le bassin. Un échauffement doux des hanches et du bas du dos.",
   ["Écarte les pieds à la largeur des hanches, genoux souples.",
    "Dessine un grand cercle avec le bassin, la tête reste au-dessus des pieds.",
    "Fais 10 tours dans chaque sens.",
    "Respire calmement pendant les cercles."],
   ["Bouger les épaules au lieu du bassin.",
    "Garder les genoux bloqués."],
   ['rotations de hanches', 'cercles du bassin', 'hip circles', 'Hip Circles'],
   ['Étirement des fessiers (figure 4 / pigeon)', 'Étirement des adducteurs (papillon)', 'Squat au poids du corps'], 'mobilite')
IMG('Cercles de hanches',
    voir="Debout, pieds à la largeur des hanches, mains sur les hanches, genoux souples.",
    depart="Bassin au centre.",
    arrivee="Bassin poussé sur un côté, flèche circulaire autour des hanches.",
    angle=_A_EC, muscles="Fessiers et adducteurs en rouge vif.")

FC('Balancements de jambes avant-arrière',
   "De côté à un mur, tu balances une jambe d'avant en arrière. Il prépare l'arrière des cuisses et les fléchisseurs de hanche à courir.",
   ["Tiens-toi de côté à un mur, une main dessus.",
    "Balance la jambe vers l'avant puis vers l'arrière, genou souple.",
    "Garde le buste droit : c'est la hanche qui bouge.",
    "Respire régulièrement pendant les balancements."],
   ["Cambrer le dos quand la jambe part en arrière.",
    "Donner des coups de pied brusques."],
   ['leg swings', 'balancier avant arrière', 'Leg Swings (Front-Back)'],
   ['Étirement des ischios (assis ou debout)', 'Étirement des fléchisseurs de hanche (fente à genoux)', 'Fentes au poids du corps'],
   'mobilite', unilateral=True)
IMG('Balancements de jambes avant-arrière',
    voir="Debout de côté à un mur, une main dessus, jambe extérieure libre.",
    depart="Jambe libre balancée vers l'arrière.",
    arrivee="Jambe libre balancée vers l'avant, à hauteur de hanche, buste droit.",
    angle=_A_EC, muscles="Ischios et fessiers en rouge vif.")

FC('Rotation de hanches 90/90',
   "Assis, genoux pliés à 90°, tu fais basculer les deux genoux d'un côté à l'autre. Il travaille les rotations de hanche dans les deux sens.",
   ["Assieds-toi avec une jambe devant et une sur le côté, genoux pliés à 90°.",
    "Bascule les deux genoux de l'autre côté sans t'aider des mains si tu peux.",
    "Garde le buste droit et grand.",
    "Souffle en basculant, inspire une fois en place."],
   ["Dos rond et affaissé.",
    "S'appuyer sur les mains en permanence."],
   ['90/90', 'hip switch', 'rotation 90 90', '90/90 Hip Switch'],
   ['Étirement des fessiers (figure 4 / pigeon)', 'Étirement des adducteurs (papillon)', 'Torsion allongée'], 'mobilite')
IMG('Rotation de hanches 90/90',
    voir="Assis au sol, une jambe devant pliée à 90°, l'autre sur le côté pliée à 90°, buste droit.",
    depart="Genoux tournés vers la gauche.",
    arrivee="Genoux basculés vers la droite, buste toujours droit.",
    angle=_A_EC, muscles="Fessiers (grand et moyen) en rouge vif.")

FC('Salutation au soleil',
   "Un enchaînement de postures de yoga au rythme de la respiration. Il échauffe tout le corps en quelques minutes.",
   ["Enchaîne les postures sans t'arrêter, un mouvement par respiration.",
    "Plie les genoux en te penchant si l'arrière des cuisses est raide.",
    "Fais 3 à 5 tours en début de séance.",
    "Inspire en levant les bras ou en ouvrant la poitrine, souffle en te penchant."],
   ["Bloquer sa respiration.",
    "Creuser fort le bas du dos dans le cobra."],
   ['salut au soleil', 'surya namaskar', 'sun salutation', 'Sun Salutation'],
   ['Chien tête en bas', 'Cobra', 'Inchworm (chenille)'], 'mobilite')
IMG('Salutation au soleil',
    voir="Sur un tapis de yoga, enchaînement debout, penché, planche, cobra, chien tête en bas.",
    depart="Debout, bras tendus au-dessus de la tête.",
    arrivee="Chien tête en bas, fesses en l'air, bras et jambes tendus.",
    angle=_A_EC, muscles="Ischios et muscles du bas du dos en rouge vif ; mollets, grand dorsal et épaules avant en rouge clair.")

FC("Passage de bâton (dislocations d'épaules)",
   "Avec un bâton ou un élastique, tu passes les bras tendus de devant à derrière la tête. Il assouplit les épaules et ouvre la poitrine.",
   ["Tiens un bâton ou un élastique avec les mains très écartées.",
    "Passe de devant à derrière en un seul arc, bras tendus.",
    "Rapproche un peu les mains d'une séance à l'autre, sans jamais forcer.",
    "Respire calmement pendant les passages."],
   ["Plier les coudes pour réussir à passer.",
    "Cambrer le dos pour faire passer le bâton."],
   ['dislocations', 'pass through', 'passage de bâton', 'shoulder dislocates', 'Shoulder Dislocates'],
   ['Face pull (élastique)', 'Rotation externe (élastique)', 'Étirement des pectoraux (contre un mur)'], 'mobilite')
IMG("Passage de bâton (dislocations d'épaules)",
    voir="Debout, élastique ou bâton tenu à deux mains, mains très écartées, bras tendus.",
    depart="Bras tendus devant soi, à hauteur des hanches.",
    arrivee="Bras tendus passés derrière le dos, bâton au niveau des fesses.",
    angle=_A_EC, muscles="Coiffe des rotateurs et épaules avant en rouge vif.")

FC('Rotations des épaules',
   "Bras détendus, tu fais rouler les épaules vers l'arrière puis vers l'avant. Il détend les trapèzes après une journée assis.",
   ["Laisse les bras pendre, détendus le long du corps.",
    "Monte les épaules vers les oreilles, recule-les, puis descends-les.",
    "Fais 10 tours vers l'arrière, puis 10 vers l'avant.",
    "Inspire en montant les épaules, souffle en les descendant."],
   ["Faire des cercles minuscules.",
    "Pencher la tête en avant."],
   ['roulements des épaules', 'haussements circulaires', 'shoulder rolls', 'Shoulder Rolls'],
   ['Shrug (haltères)', 'Face pull (élastique)', 'Étirement des épaules (bras croisé)'], 'mobilite')
IMG('Rotations des épaules',
    voir="Debout, bras détendus le long du corps.",
    depart="Épaules relâchées, en position basse.",
    arrivee="Épaules montées vers les oreilles et tirées en arrière, flèche circulaire autour de l'épaule.",
    angle=_A_EC, muscles="Trapèzes du haut en rouge vif.")

FC('Squat profond tenu (deep squat hold)',
   "Tu restes accroupi en bas du squat, talons au sol. Il assouplit les chevilles, les hanches et le bas du dos.",
   ["Pieds un peu plus larges que les hanches, pointes vers l'extérieur.",
    "Tiens-toi à un poteau si tu bascules en arrière.",
    "Commence par 30 secondes et monte jusqu'à 2 minutes.",
    "Respire lentement et profondément pendant la tenue."],
   ["Talons qui décollent.",
    "Dos très arrondi en bas."],
   ['squat tenu', 'deep squat', 'position accroupie', 'Deep Squat Hold'],
   ['Squat goblet (haltère)', 'Étirement des adducteurs (papillon)', 'Squat au poids du corps'], 'mobilite')
IMG('Squat profond tenu (deep squat hold)',
    voir="Accroupi au plus bas, talons au sol, pieds un peu ouverts, coudes poussant les genoux vers l'extérieur.",
    depart="Debout, pieds un peu plus larges que les hanches.",
    arrivee="Squat complet tenu, buste droit, mains jointes devant la poitrine.",
    angle=_A_EC, muscles="Quadriceps et adducteurs en rouge vif.")

# ============================================================================================================
# TRAÎNEAU
# ============================================================================================================
_A_SD = "De profil, pour voir l'inclinaison du corps et la poussée des jambes."

FC('Poussée de traîneau',
   "Tu pousses un traîneau chargé sur une distance, à petits pas puissants. Jambes, cardio et mental, sans choc pour les articulations.",
   ["Bras tendus pour aller vite, bras pliés et buste bas pour pousser lourd.",
    "Pousse le sol derrière toi avec l'avant du pied, à petits pas rapides.",
    "Garde le dos plat et la tête dans l'alignement du dos.",
    "Respire fort et régulièrement, sans bloquer l'air."],
   ["Se redresser et pousser seulement avec les bras.",
    "Faire de grands pas lents qui cassent l'élan."],
   ['sled push', 'prowler', 'pousser le traîneau', 'Sled Push'],
   ['Course en côte', 'Fentes marchées (haltères)', 'Presse à cuisses à 45° (machine)'], 'poly')
IMG('Poussée de traîneau',
    voir="Traîneau chargé de disques sur gazon synthétique, mains sur les montants hauts, corps penché à environ 45°.",
    depart="Corps penché, une jambe en avant, bras tendus.",
    arrivee="Jambe arrière tendue qui pousse, genou avant qui monte, dos plat.",
    angle=_A_SD, muscles="Quadriceps et fessiers en rouge vif ; mollets, ischios et abdos en rouge clair.")

FC('Tirage de traîneau (harnais, en avant)',
   "Harnais à la taille, tu marches en avant en tirant le traîneau derrière toi. Les fessiers et l'arrière des jambes font le gros du travail.",
   ["Règle le harnais à la taille, sangle bien tendue avant de partir.",
    "Penche le buste en avant et fais des pas puissants.",
    "Pousse loin derrière avec la jambe arrière pour viser les fessiers.",
    "Respire fort et régulièrement, sans bloquer l'air."],
   ["Partir avec une sangle détendue et donner un à-coup dans le dos.",
    "Faire des pas trop courts, sur la pointe des pieds."],
   ['sled drag', 'traîneau au harnais', 'Forward Sled Drag'],
   ['Course en côte', 'Marche lestée (sac à dos, rucking)', 'Fentes marchées (haltères)'], 'poly')
IMG('Tirage de traîneau (harnais, en avant)',
    voir="Harnais à la taille relié par une sangle à un traîneau chargé posé derrière soi.",
    depart="Corps penché en avant, sangle tendue, une jambe en avant.",
    arrivee="Grand pas, jambe arrière tendue, traîneau tiré derrière.",
    angle=_A_SD, muscles="Fessiers, ischios et mollets en rouge vif ; abdos en rouge clair.")

FC('Tirage de traîneau en marchant à reculons',
   "Face au traîneau, tu marches en arrière en le tirant par une sangle. Les quadriceps brûlent sans aucun choc pour les genoux.",
   ["Tiens les poignées de la sangle bras tendus, face au traîneau.",
    "Assieds-toi un peu, genoux pliés, et recule à petits pas.",
    "Pousse sur l'avant du pied à chaque pas pour charger les cuisses.",
    "Respire fort et régulièrement, sans bloquer l'air."],
   ["Se redresser jambes tendues.",
    "Tirer avec les bras au lieu des jambes."],
   ['backward sled drag', 'traîneau à reculons', 'marche arrière traîneau', 'Backward Sled Drag'],
   ['Leg extension (machine)', 'Spanish squat (élastique derrière les genoux)', 'Presse à cuisses pieds bas (quadriceps)'], 'poly')
IMG('Tirage de traîneau en marchant à reculons',
    voir="Face au traîneau chargé, sangle tenue à deux mains bras tendus, genoux pliés, buste droit.",
    depart="Demi-squat, une jambe en arrière, sangle tendue.",
    arrivee="Pas en arrière terminé, genou avant plié, traîneau qui avance vers soi.",
    angle=_A_SD, muscles="Quadriceps en rouge vif ; mollets, ischios et abdos en rouge clair.")

FC('Rowing au traîneau (corde, bras)',
   "Sur place, tu ramènes le traîneau vers toi en tirant une corde main après main. Il travaille le dos, les bras et la prise.",
   ["Mets-toi en demi-squat, pieds bien ancrés, face au traîneau.",
    "Tire la corde main après main en ramenant les coudes derrière toi.",
    "Garde le dos plat : ce sont les bras et le dos qui tirent.",
    "Respire fort et régulièrement, sans bloquer l'air."],
   ["Se pencher en arrière et tirer avec le poids du corps.",
    "Laisser la corde glisser dans les mains."],
   ['sled rope pull', 'tirage de corde au traîneau', 'hand over hand', 'Sled Rope Pull'],
   ['Tractions de corde (rope climb)', 'Rowing assis (élastique)', 'Tirage horizontal à la corde (poulie basse)'], 'poly')
IMG('Rowing au traîneau (corde, bras)',
    voir="Corde longue attachée à un traîneau chargé, debout en demi-squat face au traîneau.",
    depart="Un bras tendu devant qui saisit la corde.",
    arrivee="Coude tiré derrière le corps, l'autre main qui saisit la corde plus loin.",
    angle=_A_SD, muscles="Grand dorsal et biceps en rouge vif ; mollets, ischios et abdos en rouge clair.")

# ============================================================================================================
# KETTLEBELL (DIVERS)
# ============================================================================================================
_A_KB = "De trois quarts avant, pour voir le trajet de la kettlebell autour du corps."

FC('Around the world (autour de la taille)',
   "Tu fais passer la kettlebell d'une main à l'autre autour de la taille. Le ventre travaille pour garder le bassin immobile.",
   ["Passe la kettlebell d'une main à l'autre, devant puis derrière toi.",
    "Serre les fessiers et le ventre : le bassin ne bouge pas.",
    "Change de sens à chaque série.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Laisser les hanches suivre la kettlebell.",
    "Lâcher la kettlebell au passage dans le dos."],
   ['around the world', 'tour de taille', 'Kettlebell Around the World'],
   ['Russian twist lesté (disque ou médecine-ball)', 'Pallof press (poulie)', 'Marche valise (une seule charge)'], 'poly')
IMG('Around the world (autour de la taille)',
    voir="Debout, pieds à la largeur des hanches, kettlebell tenue par la poignée d'une main, à hauteur de taille.",
    depart="Kettlebell devant le ventre, passée d'une main à l'autre.",
    arrivee="Kettlebell derrière le dos, passée de l'autre main, bassin face à l'avant.",
    angle=_A_KB, muscles="Abdos et obliques en rouge vif ; coiffe des rotateurs et trapèzes en rouge clair.")

FC('Halo (kettlebell autour de la tête)',
   "Tu fais tourner une kettlebell tenue à l'envers autour de la tête. Il assouplit et renforce les épaules en douceur.",
   ["Tiens la kettlebell à l'envers par les côtés de la poignée, boule en haut.",
    "Passe-la près de la tête, autour du cou.",
    "Garde les côtes basses pour ne pas cambrer.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Faire un cercle trop large, loin de la tête.",
    "Cambrer le dos en passant derrière la tête."],
   ['halo', 'kettlebell halo', 'Kettlebell Halo'],
   ["Passage de bâton (dislocations d'épaules)", 'Face pull (élastique)', 'Développé épaules debout (haltères)'], 'poly')
IMG('Halo (kettlebell autour de la tête)',
    voir="Debout ou à genoux, kettlebell tenue à l'envers par les côtés de la poignée, boule vers le haut.",
    depart="Kettlebell devant le visage, à hauteur du menton.",
    arrivee="Kettlebell passée derrière la nuque, coudes pliés autour de la tête.",
    angle=_A_KB, muscles="Épaules avant, abdos et obliques en rouge vif ; coiffe des rotateurs et trapèzes en rouge clair.")

FC('Passe en huit entre les jambes (figure 8)',
   "Penché en avant, tu passes la kettlebell d'une main à l'autre entre les jambes en dessinant un 8. Gainage, prise et coordination.",
   ["Garde les genoux un peu pliés et le dos plat.",
    "Passe la kettlebell autour d'une jambe puis de l'autre, en dessinant un 8.",
    "Va lentement au début, puis accélère.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Arrondir le dos pour aller chercher la kettlebell.",
    "Lâcher la kettlebell entre les jambes."],
   ['figure 8', 'passe en huit', 'Kettlebell Figure 8'],
   ['Swing à deux mains (kettlebell)', 'Russian twist', 'Soulevé de terre (kettlebell)'], 'poly')
IMG('Passe en huit entre les jambes (figure 8)',
    voir="Pieds écartés, buste penché dos plat, genoux pliés, kettlebell tenue d'une main.",
    depart="Kettlebell passée entre les jambes, d'avant en arrière, d'une main.",
    arrivee="Kettlebell reprise par l'autre main derrière la jambe opposée, trajet en 8.",
    angle=_A_KB, muscles="Abdos, obliques et fessiers en rouge vif ; coiffe des rotateurs et trapèzes en rouge clair.")

FC("Press under (développé barre à l'horizontale, sangles)",
   "Sous une barre basse ou des sangles, corps gainé, tu tends les bras pour éloigner ton corps des mains. Il renforce les épaules et les triceps.",
   ["Commence avec le corps peu incliné, pieds proches de l'ancrage.",
    "Garde le corps droit des talons à la tête pendant tout le geste.",
    "Tends les bras jusqu'au bout en gardant les épaules basses.",
    "Souffle en tendant les bras, inspire en revenant."],
   ["Plier les hanches pendant la poussée.",
    "Laisser les poignets se casser."],
   ['press under', 'Press Under'],
   ['Pompes piquées', 'Dips (barres parallèles)', 'Développé épaules assis (haltères)'], 'poly')
IMG("Press under (développé barre à l'horizontale, sangles)",
    voir="Sangles suspendues ou barre basse, corps gainé et incliné sous les mains, comme pour un rowing inversé.",
    depart="Coudes pliés, mains près de la poitrine.",
    arrivee="Bras tendus, corps reculé, toujours droit.",
    angle=_A_KB, muscles="Épaules avant et triceps en rouge vif ; coiffe des rotateurs et trapèzes en rouge clair.")

FC("Bottoms-up carry (kettlebell à l'envers)",
   "Tu marches avec une kettlebell tenue à l'envers, boule en haut, à hauteur d'épaule. Elle renforce la prise et stabilise l'épaule.",
   ["Serre la poignée très fort, boule vers le haut.",
    "Garde l'avant-bras vertical et le coude sous la kettlebell.",
    "Marche lentement à petits pas, sans balancer le bras.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Poignet qui se casse et kettlebell qui bascule.",
    "Hausser l'épaule pour stabiliser."],
   ['bottoms up carry', "marche kettlebell à l'envers", 'Bottoms-Up Kettlebell Carry'],
   ['Marche serveur (charge au-dessus de la tête)', 'Marche en rack (charges aux épaules)', 'Rotation externe (élastique)'],
   'poly', unilateral=True)
IMG("Bottoms-up carry (kettlebell à l'envers)",
    voir="Debout, une kettlebell tenue à l'envers d'une main, boule vers le haut, coude plié à 90° devant l'épaule.",
    depart="Debout, kettlebell à l'envers immobile, avant-bras vertical.",
    arrivee="En marche, un pied en avant, kettlebell toujours droite.",
    angle=_A_KB, muscles="Coiffe des rotateurs et avant-bras en rouge vif ; trapèzes en rouge clair.")

# ============================================================================================================
# SVEND PRESS ET DÉVELOPPÉS SERRÉS
# ============================================================================================================
_A_SV = "De profil, pour voir les mains serrées et le trajet vers l'avant."

FC('Svend press (disque)',
   "Debout, tu serres deux disques entre tes paumes et tu les pousses devant toi. Même léger, il fait travailler fort l'intérieur des pectoraux.",
   ["Serre deux petits disques l'un contre l'autre, paume contre paume.",
    "Pousse les disques droit devant toi, à hauteur de poitrine.",
    "Plus tu serres fort, plus les pectoraux travaillent, même avec peu de poids.",
    "Souffle en poussant, inspire en ramenant."],
   ["Relâcher la pression des mains bras tendus.",
    "Monter les disques vers le visage."],
   ['svend press', 'plate press', 'Plate Svend Press'],
   ['Écarté (pec deck / machine)', 'Écarté à la poulie vis-à-vis (poulies hautes)', 'Pompes diamant'], 'poly')
IMG('Svend press (disque)',
    voir="Debout, deux disques plats serrés entre les paumes, doigts vers l'avant.",
    depart="Disques serrés contre la poitrine, coudes pliés.",
    arrivee="Bras tendus devant soi, disques toujours serrés à hauteur de poitrine.",
    angle=_A_SV, muscles="Pectoraux en rouge vif ; épaules avant en rouge clair.")

FC('Squeeze press (haltères)',
   "Couché sur un banc, tu pousses deux haltères collés l'un contre l'autre. La pression des mains garde les pectoraux contractés tout le long.",
   ["Allonge-toi sur un banc plat et colle les deux haltères l'un contre l'autre.",
    "Serre les haltères tout le long, de la poitrine aux bras tendus.",
    "Prends des haltères hexagonaux, ils restent bien collés.",
    "Inspire en descendant, souffle en poussant."],
   ["Laisser les haltères s'écarter en bas.",
    "Descendre vite et taper la poitrine."],
   ['squeeze press', 'développé serré haltères', 'crush press', 'Dumbbell Squeeze Press'],
   ['Développé couché (haltères)', 'Pompes diamant', 'Écarté (pec deck / machine)'], 'poly')
IMG('Squeeze press (haltères)',
    voir="Allongé sur un banc plat, deux haltères hexagonaux collés l'un contre l'autre, prise neutre.",
    depart="Haltères collés posés sur le milieu de la poitrine.",
    arrivee="Bras tendus au-dessus de la poitrine, haltères toujours collés.",
    angle=_A_SV, muscles="Pectoraux en rouge vif ; épaules avant en rouge clair.")

FC('Développé écrasé (kettlebell)',
   "Tu tiens une kettlebell par les côtés de la poignée et tu la pousses en l'écrasant entre tes mains. Une version simple à la maison.",
   ["Écrase la poignée entre tes paumes avant même de pousser.",
    "Fais-le debout ou couché au sol, selon ton matériel.",
    "Garde la boule en bas et les poignets droits.",
    "Souffle en poussant, inspire en ramenant."],
   ["Relâcher la pression des mains.",
    "Laisser la kettlebell basculer vers l'avant."],
   ['kettlebell squeeze press', 'crush press kettlebell', 'Kettlebell Squeeze Press'],
   ['Floor press (kettlebell)', 'Pompes diamant', 'Écarté (pec deck / machine)'], 'poly')
IMG('Développé écrasé (kettlebell)',
    voir="Debout, kettlebell tenue à deux mains par les côtés de la poignée, boule vers le bas, contre la poitrine.",
    depart="Kettlebell contre la poitrine, coudes pliés.",
    arrivee="Bras tendus devant soi, kettlebell toujours écrasée entre les paumes.",
    angle=_A_SV, muscles="Pectoraux en rouge vif ; épaules avant en rouge clair.")

# ============================================================================================================
# PLANCHE (calisthénie)
# ============================================================================================================
_A_PL = "De profil, à hauteur du sol, pour voir la ligne du corps et la position des épaules."
_M_PL = "Épaules avant et pectoraux en rouge vif ; abdos, triceps et biceps en rouge clair."

FC('Planche complète',
   "Le corps tendu à l'horizontale au-dessus du sol, en appui sur les mains seulement. Une des figures les plus dures de la calisthénie.",
   ["Garde les bras verrouillés, plis des coudes tournés vers l'avant.",
    "Écarte les omoplates et arrondis légèrement le haut du dos.",
    "Plus les épaules penchent devant les mains, plus les jambes montent.",
    "Respire par petites inspirations, ventre serré."],
   ["Plier les bras pour tenir.",
    "Bassin qui tombe ou fesses trop hautes.",
    "S'y mettre sans maîtriser la planche jambes écartées."],
   ['planche', 'full planche', 'Full Planche'],
   ['Pompes pseudo-planche', 'Pompes en équilibre contre le mur (handstand push-up)', 'Support aux barres parallèles (tenue bras tendus)'],
   'tenue')
IMG('Planche complète',
    voir="Mains au sol, doigts un peu vers l'extérieur, bras tendus, corps entier tendu à l'horizontale, pieds joints.",
    depart="Planche penchée, pointe des pieds au sol.",
    arrivee="Corps droit à l'horizontale, pieds décollés, épaules devant les mains.",
    angle=_A_PL, muscles=_M_PL)

FC('Pompes en planche groupée',
   "Une pompe faite en planche groupée, pieds décollés du sol. Elle construit la force de poussée propre à la planche.",
   ["Pars en planche groupée, genoux sous la poitrine, pieds décollés.",
    "Descends en gardant les épaules devant les mains.",
    "Fais peu de répétitions, mais propres.",
    "Inspire en descendant, souffle en poussant."],
   ["Poser les pieds pendant la descente.",
    "Ramener les épaules au-dessus des mains."],
   ['tuck planche push-up', 'pompes planche groupée', 'Tuck Planche Push-Up'],
   ['Pompes pseudo-planche', 'Dips (barres parallèles)', 'Équilibre en corbeau (crow pose)'], 'poly')
IMG('Pompes en planche groupée',
    voir="Mains au sol, genoux groupés sous la poitrine, pieds décollés, épaules devant les mains.",
    depart="Planche groupée bras tendus.",
    arrivee="Coudes pliés, poitrine près du sol, pieds toujours décollés.",
    angle=_A_PL, muscles=_M_PL)

FC('Planche jambes écartées (straddle)',
   "La planche avec les jambes tendues et écartées. L'écart rapproche le poids des mains : c'est l'étape avant la planche complète.",
   ["Écarte les jambes le plus possible : le poids se rapproche des mains.",
    "Travaille la souplesse des adducteurs à côté.",
    "Pointe les pieds et serre les fessiers.",
    "Respire par petites inspirations, ventre serré."],
   ["Plier les jambes.",
    "Hanches qui descendent sous la ligne des épaules."],
   ['straddle planche', 'planche écartée', 'Straddle Planche'],
   ['Pompes pseudo-planche', 'Gainage bras tendus', 'Support aux barres parallèles (tenue bras tendus)'], 'tenue')
IMG('Planche jambes écartées (straddle)',
    voir="Mains au sol, bras tendus, corps à l'horizontale, jambes tendues et très écartées.",
    depart="Planche groupée avancée, dos plat.",
    arrivee="Jambes tendues et écartées à l'horizontale, épaules devant les mains.",
    angle=_A_PL, muscles=_M_PL)

FC('Planche groupée (tuck)',
   "La première vraie planche : genoux ramenés contre la poitrine, pieds décollés. On la tient en premier pour apprendre l'équilibre.",
   ["Ramène les genoux contre la poitrine et décolle les pieds.",
    "Arrondis le haut du dos et pousse le sol loin de toi.",
    "Commence par des tenues de 5 à 10 secondes.",
    "Respire par petites inspirations, ventre serré."],
   ["Plier les bras pour décoller.",
    "Poser les genoux sur les coudes : c'est la posture du corbeau."],
   ['tuck planche', 'planche groupée', 'Tuck Planche'],
   ['Équilibre en corbeau (crow pose)', 'Pompes pseudo-planche', 'Gainage bras tendus'], 'tenue')
IMG('Planche groupée (tuck)',
    voir="Mains au sol, bras tendus, genoux ramenés contre la poitrine, dos arrondi.",
    depart="Accroupi, mains au sol, épaules au-dessus des mains.",
    arrivee="Pieds décollés, genoux contre la poitrine, épaules devant les mains.",
    angle=_A_PL, muscles=_M_PL)

FC('Planche groupée avancée',
   "La planche groupée avec le dos plat et les hanches ouvertes. Le levier est plus long, donc bien plus dur.",
   ["Ouvre l'angle des hanches : dos plat, genoux sous les hanches.",
    "Garde les hanches à la hauteur des épaules.",
    "Passe à cette étape quand tu tiens 15 secondes en planche groupée.",
    "Respire par petites inspirations, ventre serré."],
   ["Dos rond comme en planche groupée.",
    "Hanches plus basses que les épaules."],
   ['advanced tuck planche', 'planche groupée avancée', 'Advanced Tuck Planche'],
   ['Pompes pseudo-planche', 'Équilibre en corbeau (crow pose)', 'Support aux barres parallèles (tenue bras tendus)'], 'tenue')
IMG('Planche groupée avancée',
    voir="Mains au sol, bras tendus, dos plat à l'horizontale, genoux pliés sous les hanches.",
    depart="Planche groupée, dos arrondi.",
    arrivee="Dos plat, hanches à hauteur des épaules, genoux pliés, pieds décollés.",
    angle=_A_PL, muscles=_M_PL)

FC('Planche penchée (planche lean)',
   "En position de pompe bras tendus, tu penches les épaules loin devant les mains. Le premier exercice pour préparer la planche.",
   ["Mets-toi en pompe bras tendus, doigts tournés vers l'extérieur.",
    "Avance les épaules loin devant les mains, sur la pointe des pieds.",
    "Garde le corps droit et les bras tendus pendant toute la tenue.",
    "Respire par petites inspirations, ventre serré."],
   ["Plier les bras.",
    "Lever les fesses."],
   ['planche lean', 'planche penchée', 'Planche Lean'],
   ['Pompes pseudo-planche', 'Gainage bras tendus', 'Pompes piquées'], 'tenue')
IMG('Planche penchée (planche lean)',
    voir="Position de pompe bras tendus, doigts tournés vers l'extérieur, sur la pointe des pieds.",
    depart="Pompe bras tendus, épaules au-dessus des mains.",
    arrivee="Épaules penchées loin devant les mains, corps droit, bras tendus.",
    angle=_A_PL, muscles=_M_PL)

FC('Planche sur parallettes',
   "La planche en appui sur deux petites barres posées au sol. Les poignets sont plus à l'aise et les pieds ont plus de place.",
   ["Les parallettes soulagent les poignets et laissent plus de place aux pieds.",
    "Serre fort les poignées pour mieux contrôler l'équilibre.",
    "Commence par une planche groupée dessus avant de tendre les jambes.",
    "Respire par petites inspirations, ventre serré."],
   ["Parallettes trop écartées.",
    "Plier les bras."],
   ['planche parallettes', 'Parallettes Planche'],
   ['Pompes pseudo-planche', 'Support aux barres parallèles (tenue bras tendus)', 'Équilibre en corbeau (crow pose)'], 'tenue')
IMG('Planche sur parallettes',
    voir="Deux parallettes au sol à la largeur des épaules, mains sur les poignées, bras tendus.",
    depart="Planche groupée sur les parallettes.",
    arrivee="Corps tendu à l'horizontale au-dessus des parallettes, épaules devant les mains.",
    angle=_A_PL, muscles=_M_PL)

# ============================================================================================================
# FRONT LEVER
# ============================================================================================================
_A_FL = "De profil, pour voir la ligne horizontale du corps sous la barre."
_M_FL = "Grand dorsal et abdos en rouge vif ; trapèzes moyens et bas, longue portion du triceps en rouge clair."

FC('Front lever avec élastique',
   "Le front lever aidé par un élastique passé sous les hanches ou les pieds. Il apprend la position avant d'avoir toute la force.",
   ["Accroche l'élastique à la barre et passe-le sous les hanches ou sous les pieds.",
    "Sous les pieds, l'aide est plus grande que sous les hanches.",
    "Prends un élastique plus fin dès que tu tiens 15 secondes.",
    "Respire par petites inspirations, ventre serré."],
   ["Plier les bras.",
    "Corps mou qui laisse l'élastique faire tout le travail."],
   ['front lever élastique', 'band front lever', 'Band-Assisted Front Lever'],
   ['Tirage bras tendus (poulie, barre)', 'Dragon flag', 'Rowing inversé (barre, australien)'], 'tenue')
IMG('Front lever avec élastique',
    voir="Barre de traction, élastique accroché à la barre et passé sous les hanches, prise en pronation.",
    depart="Suspendu bras tendus, élastique tendu sous les hanches.",
    arrivee="Corps horizontal face au plafond, bras tendus, soutenu par l'élastique.",
    angle=_A_FL, muscles=_M_FL)

FC('Front lever complet',
   "Suspendu à une barre, bras tendus, tu tiens le corps entier à l'horizontale, face au plafond. Une figure de force avancée.",
   ["Pousse la barre vers les hanches, bras tendus, comme pour un tirage bras tendus.",
    "Serre fessiers et abdos : corps droit des épaules aux pieds.",
    "Fais des tenues courtes de 3 à 5 secondes, répétées.",
    "Respire par petites inspirations, ventre serré."],
   ["Plier les bras.",
    "Hanches qui cassent vers le bas.",
    "Tête qui part en arrière."],
   ['front lever', 'Full Front Lever'],
   ['Tirage bras tendus (poulie, barre)', 'Dragon flag', 'Tractions (pronation)'], 'tenue')
IMG('Front lever complet',
    voir="Barre de traction, prise en pronation à la largeur des épaules, bras tendus, jambes serrées.",
    depart="Suspendu bras tendus, corps vertical.",
    arrivee="Corps entier à l'horizontale face au plafond, bras tendus.",
    angle=_A_FL, muscles=_M_FL)

FC('Front lever groupé (tuck)',
   "La première étape du front lever : genoux contre la poitrine, dos à l'horizontale. Le levier court la rend accessible.",
   ["Ramène les genoux contre la poitrine, dos un peu arrondi.",
    "Abaisse les omoplates avant de monter.",
    "Monte jusqu'à 15 secondes de tenue avant l'étape suivante.",
    "Respire par petites inspirations, ventre serré."],
   ["Hanches plus hautes que les épaules.",
    "Bras qui plient."],
   ['tuck front lever', 'front lever groupé', 'Tuck Front Lever'],
   ['Relevé de genoux suspendu (barre)', 'Tirage bras tendus (poulie, barre)', 'Rowing inversé (barre, australien)'], 'tenue')
IMG('Front lever groupé (tuck)',
    voir="Barre de traction, prise en pronation, bras tendus, genoux ramenés contre la poitrine.",
    depart="Suspendu bras tendus, genoux groupés.",
    arrivee="Dos à l'horizontale face au plafond, genoux contre la poitrine.",
    angle=_A_FL, muscles=_M_FL)

FC('Front lever groupé avancé (advanced tuck)',
   "Le front lever groupé avec le dos plat et les hanches ouvertes. Les genoux s'éloignent de la poitrine, ce qui allonge le levier.",
   ["Garde le dos plat à l'horizontale, cuisses à 90° du buste.",
    "Les genoux restent pliés, mais loin de la poitrine.",
    "Avant d'aller plus loin, teste la tenue avec une jambe tendue.",
    "Respire par petites inspirations, ventre serré."],
   ["Dos qui s'arrondit comme en version groupée.",
    "Hanches qui tombent sous la ligne des épaules."],
   ['advanced tuck front lever', 'front lever groupé avancé', 'Advanced Tuck Front Lever'],
   ['Dragon flag', 'Tirage bras tendus (poulie, barre)', 'Relevé de jambes suspendu (barre)'], 'tenue')
IMG('Front lever groupé avancé (advanced tuck)',
    voir="Barre de traction, prise en pronation, bras tendus, dos plat, genoux pliés à 90°.",
    depart="Front lever groupé, dos arrondi.",
    arrivee="Dos plat à l'horizontale, cuisses à 90° du buste, genoux pliés.",
    angle=_A_FL, muscles=_M_FL)

FC('Front lever jambes écartées (straddle)',
   "Le front lever avec les jambes tendues et écartées. L'écart raccourcit le levier : la dernière étape avant le complet.",
   ["Écarte les jambes au maximum pour raccourcir le levier.",
    "Pointe les pieds et garde les genoux tendus.",
    "Garde une seule ligne horizontale des épaules aux pieds.",
    "Respire par petites inspirations, ventre serré."],
   ["Plier les genoux.",
    "Bassin qui descend sous les épaules."],
   ['straddle front lever', 'front lever écarté', 'Straddle Front Lever'],
   ['Dragon flag', 'Tirage bras tendus (poulie, barre)', 'Back lever jambes écartées'], 'tenue')
IMG('Front lever jambes écartées (straddle)',
    voir="Barre de traction, prise en pronation, bras tendus, jambes tendues et très écartées.",
    depart="Suspendu bras tendus, jambes écartées.",
    arrivee="Corps à l'horizontale face au plafond, jambes écartées et tendues.",
    angle=_A_FL, muscles=_M_FL)

FC('Front lever raises (montées)',
   "Suspendu, tu montes le corps tendu jusqu'à l'horizontale puis tu redescends lentement. Il construit la force du front lever en mouvement.",
   ["Monte depuis la suspension, corps tendu, jusqu'à l'horizontale.",
    "Redescends en au moins trois secondes.",
    "Commence en position groupée si le corps tendu est trop dur.",
    "Souffle en montant, inspire en descendant."],
   ["Se balancer pour monter.",
    "Plier les bras."],
   ['front lever raises', 'montées en front lever', 'Front Lever Raise'],
   ['Tirage bras tendus (poulie, barre)', 'Dragon flag', 'Pieds à la barre (toes to bar)'], 'poly')
IMG('Front lever raises (montées)',
    voir="Barre de traction, prise en pronation, bras tendus, corps tendu.",
    depart="Suspendu, corps vertical sous la barre.",
    arrivee="Corps tendu monté à l'horizontale, face au plafond.",
    angle=_A_FL, muscles=_M_FL)

FC('Front lever rows (tractions horizontales)',
   "En position de front lever, tu tires la barre vers le ventre puis tu tends les bras. Un rowing inversé sans les pieds au sol.",
   ["Depuis le front lever, groupé si besoin, tire la barre vers le bas du ventre.",
    "Le corps reste à l'horizontale pendant toute la traction.",
    "Fais peu de répétitions avec une forme parfaite.",
    "Souffle en tirant, inspire en revenant."],
   ["Corps qui bascule pendant la traction.",
    "Faire des demi-répétitions."],
   ['front lever rows', 'front lever pull-ups', 'Front Lever Row'],
   ['Rowing inversé pieds surélevés', 'Tractions (pronation)', 'Tirage bras tendus (poulie, barre)'], 'poly')
IMG('Front lever rows (tractions horizontales)',
    voir="Barre de traction, prise en pronation, corps à l'horizontale face au plafond, genoux groupés ou tendus.",
    depart="Front lever bras tendus.",
    arrivee="Coudes pliés, barre au niveau du bas du ventre, corps toujours horizontal.",
    angle=_A_FL, muscles=_M_FL)

FC('Front lever une jambe',
   "Le front lever avec une jambe tendue et l'autre pliée. L'étape idéale entre le groupé avancé et le straddle.",
   ["Tends une jambe et garde l'autre pliée, genou vers la poitrine.",
    "Change de jambe tendue à chaque tenue.",
    "Garde le bassin à plat, sans le laisser tourner.",
    "Respire par petites inspirations, ventre serré."],
   ["Jambe tendue qui tombe sous l'horizontale.",
    "Bassin qui tourne vers le côté de la jambe tendue."],
   ['one leg front lever', 'front lever une jambe', 'One-Leg Front Lever'],
   ['Dragon flag', 'Tirage bras tendus (poulie, barre)', 'Relevé de jambes suspendu (barre)'], 'tenue')
IMG('Front lever une jambe',
    voir="Barre de traction, prise en pronation, bras tendus, une jambe tendue, l'autre pliée.",
    depart="Front lever groupé avancé.",
    arrivee="Corps horizontal, une jambe tendue dans la ligne du corps, l'autre genou plié.",
    angle=_A_FL, muscles=_M_FL)
