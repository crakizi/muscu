# Fiches complètes, lot 8 (familles : mollet, shrug, elev_front, step_up, glute_machine, sauts, burpee, sit_up,
# dragon_flag, turkish, cou, etirement, genoux_hauts, sports_coll). Écrit à la main, aucun texte copié.
from s9_fiches_completes import FC, IMG

# --- Mollets ---------------------------------------------------------------------------------------------
_A = "Vue de profil, côté gauche, corps entier."
_M = "Jumeaux en rouge vif, soléaire en rouge clair."
_MS = "Soléaire en rouge vif, jumeaux en rouge clair."

FC('Mollets debout (machine)',
   "L'exercice de base pour les mollets à la salle. Debout, jambes tendues, ce sont surtout les jumeaux qui travaillent, la partie la plus visible du mollet.",
   ["Garde les genoux tendus mais pas bloqués : c'est ce qui fait travailler les jumeaux.",
    "Reste deux secondes en bas, talons au plus bas, sans rebondir.",
    "Pousse avec la base du gros orteil pour ne pas rouler vers l'extérieur du pied.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier les genoux pour aider à monter.",
    "Faire de petits rebonds rapides en bas.",
    "Charger si lourd que les talons ne montent qu'à moitié."],
   ['mollets machine', 'extension mollets debout', 'calf raise', 'calf machine', 'Standing Calf Raise Machine'],
   ['Corde à sauter', 'Machine à escaliers (StairMaster)', "Montée d'escaliers (extérieur)"], 'iso')
IMG('Mollets debout (machine)', voir="Machine à mollets debout, épaules sous les boudins, avant des pieds sur la cale, jambes tendues.",
    depart="Talons descendus au plus bas sous la cale, mollets étirés.", arrivee="Sur la pointe des pieds, talons au plus haut, corps droit.",
    angle=_A, muscles=_M)

FC('Mollets assis (machine)',
   "Les mollets assis, genoux pliés sous les boudins. Genou plié, c'est surtout le soléaire qui travaille, le muscle plat placé sous les jumeaux.",
   ["Règle les boudins pour qu'ils serrent le bas des cuisses, juste au-dessus des genoux.",
    "Monte lentement et marque une pause en haut : le soléaire aime les séries longues.",
    "Laisse les mains sur les poignées, sans pousser sur les cuisses.",
    "Souffle en montant, inspire en redescendant."],
   ["Décoller les fesses du siège pour lever la charge.",
    "Ne descendre les talons qu'à moitié.",
    "Lancer la charge avec un coup de genoux."],
   ['mollets assis', 'soléaire machine', 'seated calf', 'Seated Calf Raise'],
   ['Corde à sauter', 'Stepper', 'Sauts groupés à la corde (pogo)'], 'iso')
IMG('Mollets assis (machine)', voir="Machine à mollets assis, boudins sur le bas des cuisses, avant des pieds sur la cale, mains sur les poignées.",
    depart="Genoux pliés à 90°, talons descendus sous la cale.", arrivee="Sur la pointe des pieds, talons au plus haut, boudins soulevés.",
    angle=_A, muscles=_MS)

FC('Mollets au poids du corps',
   "Les mollets sans matériel, sur une marche ou un trottoir. Parfait pour débuter ou à la maison, avant d'ajouter une charge.",
   ["Tiens-toi du bout des doigts à un mur ou une rampe, juste pour l'équilibre.",
    "Quand vingt répétitions deviennent faciles, passe sur une seule jambe.",
    "Pieds parallèles, écartés à la largeur des hanches.",
    "Souffle en montant, inspire en redescendant."],
   ["Se tirer avec les bras sur la rampe.",
    "Rester à plat au sol : sans marche, l'étirement est limité.",
    "Enchaîner vite sans pause en haut."],
   ['mollets sans matériel', 'élévations sur pointes', 'calf raise', 'Bodyweight Calf Raise'],
   ['Corde à sauter', "Montée d'escaliers (extérieur)", 'Sauts groupés à la corde (pogo)'], 'iso')
IMG('Mollets au poids du corps', voir="Baskets, avant des pieds au bord d'une marche, une main posée contre le mur.",
    depart="Talons sous le niveau de la marche, mollets étirés.", arrivee="Sur la pointe des pieds, talons au plus haut.",
    angle=_A, muscles=_M)

FC('Mollets à la presse à cuisses',
   "Les mollets à la presse à cuisses : tu pousses la plateforme avec l'avant des pieds, jambes tendues. Pratique quand la machine à mollets est prise, sans charge sur le dos.",
   ["Laisse les sécurités de la presse en place : elles bloquent le chariot si un pied glisse.",
    "Pose seulement l'avant des pieds au bas de la plateforme, talons dans le vide.",
    "Jambes tendues mais genoux pas bloqués, du début à la fin.",
    "Souffle en poussant, inspire en laissant revenir la plateforme."],
   ["Plier les genoux : ça devient une petite presse à cuisses.",
    "Pieds trop hauts sur la plateforme, qui glissent.",
    "Charger lourd et ne bouger que de deux centimètres."],
   ['mollets presse', 'calf press', 'toe press', 'Leg Press Calf Raise'],
   ['Corde à sauter', 'Machine à escaliers (StairMaster)', 'Sauts groupés à la corde (pogo)'], 'iso')
IMG('Mollets à la presse à cuisses', voir="Presse à cuisses à 45°, dos calé, avant des pieds au bas de la plateforme, jambes tendues.",
    depart="Chevilles fléchies, plateforme descendue vers les orteils.", arrivee="Chevilles tendues, plateforme poussée par la pointe des pieds.",
    angle=_A, muscles=_M)

FC('Mollets debout (barre)',
   "Les mollets debout avec une barre sur le haut du dos. Ça permet de charger lourd sans machine, mais demande plus d'équilibre.",
   ["Décroche la barre d'un support à hauteur d'épaules, comme pour un squat.",
    "Pose l'avant des pieds sur un disque épais pour gagner de l'amplitude.",
    "Monte bien droit, sans laisser la barre partir vers l'avant.",
    "Souffle en montant, inspire en redescendant."],
   ["Charger trop lourd et perdre l'équilibre vers l'avant.",
    "Plier les genoux à chaque répétition.",
    "Rebondir en bas du mouvement."],
   ['mollets barre', 'extension mollets barre', 'barbell calf raise', 'Barbell Calf Raise'],
   ['Corde à sauter', "Montée d'escaliers (extérieur)", 'Stepper'], 'iso')
IMG('Mollets debout (barre)', voir="Dans une cage à squat, barre chargée sur le haut des trapèzes, avant des pieds sur un disque.",
    depart="Talons descendus derrière le disque, corps droit.", arrivee="Sur la pointe des pieds, barre montée de quelques centimètres.",
    angle=_A, muscles=_M)

FC('Mollets debout (haltères)',
   "Les mollets debout sur une marche, un haltère dans chaque main. Les charges se posent facilement, ce qui permet d'aller jusqu'à l'échec sans risque.",
   ["Laisse les haltères pendre le long du corps, bras tendus.",
    "Si l'équilibre est difficile, garde un seul haltère et tiens un appui de l'autre main.",
    "Des sangles aident quand la prise lâche avant les mollets.",
    "Souffle en montant, inspire en redescendant."],
   ["Balancer les haltères pour s'aider.",
    "Se pencher en avant en montant.",
    "Redescendre d'un coup."],
   ['mollets haltères', 'dumbbell calf raise', 'Dumbbell Calf Raise'],
   ['Corde à sauter', 'Machine à escaliers (StairMaster)', "Montée d'escaliers deux par deux"], 'iso')
IMG('Mollets debout (haltères)', voir="Debout sur une marche, un haltère dans chaque main le long du corps, avant des pieds sur le bord.",
    depart="Talons sous le niveau de la marche, bras tendus.", arrivee="Sur la pointe des pieds, talons au plus haut.",
    angle=_A, muscles=_M)

FC('Mollets (Smith machine)',
   "Les mollets debout sous la barre guidée. La barre ne bascule pas : tu te concentres sur l'amplitude et tu peux charger lourd.",
   ["Place une cale ou un disque sous l'avant des pieds, juste sous la barre.",
    "Tourne les crochets pour pouvoir reposer la barre à tout moment.",
    "Pieds à largeur de hanches, alignés sous la barre.",
    "Souffle en montant, inspire en redescendant."],
   ["Pieds trop en avant de la barre : le corps penche.",
    "Oublier de raccrocher la barre en fin de série.",
    "Faire de petits rebonds rapides."],
   ['mollets smith', 'mollets barre guidée', 'smith calf raise', 'Smith Machine Calf Raise'],
   ['Corde à sauter', 'Stepper', 'Sauts groupés à la corde (pogo)'], 'iso')
IMG('Mollets (Smith machine)', voir="Barre guidée sur le haut des trapèzes, avant des pieds sur une cale placée sous la barre.",
    depart="Talons descendus sous la cale, jambes tendues.", arrivee="Sur la pointe des pieds, barre montée le long des rails.",
    angle=_A, muscles=_M)

FC('Mollets unilatéral (haltère)',
   "Les mollets une jambe à la fois, un haltère dans la main du même côté. Chaque mollet travaille seul : idéal pour corriger un côté plus faible.",
   ["Tiens un mur ou une rampe avec la main libre.",
    "Croise l'autre pied derrière la cheville qui travaille.",
    "Commence par le mollet le plus faible, puis fais autant de répétitions de l'autre côté.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier le genou pour aider.",
    "Laisser la cheville rouler vers l'extérieur.",
    "Monter à moitié en fin de série."],
   ['mollet une jambe', 'mollets unipodal', 'single leg calf raise', 'Single-Leg Dumbbell Calf Raise'],
   ['Corde à sauter sur un pied', 'Sauts sur une jambe', "Montée d'escaliers (extérieur)"], 'iso', True)
IMG('Mollets unilatéral (haltère)', voir="Debout sur une jambe au bord d'une marche, haltère dans la main du même côté, autre main au mur.",
    depart="Talon de la jambe d'appui sous la marche, autre pied croisé derrière.", arrivee="Sur la pointe du pied, talon au plus haut.",
    angle=_A, muscles=_M)

FC('Mollets assis (haltère sur les genoux)',
   "La version maison des mollets assis : un haltère posé sur les genoux. Genoux pliés, c'est surtout le soléaire qui travaille.",
   ["Pose une serviette pliée sous l'haltère pour protéger les cuisses.",
    "Mets l'avant des pieds sur un disque ou un gros livre pour descendre plus bas.",
    "Tiens l'haltère à deux mains, sans pousser dessus.",
    "Souffle en montant, inspire en redescendant."],
   ["Pousser sur l'haltère avec les mains pour monter.",
    "Garder les talons au sol, sans amplitude.",
    "Charge trop légère avec des séries trop courtes."],
   ['mollets assis haltère', 'seated dumbbell calf raise', 'Seated Dumbbell Calf Raise'],
   ['Corde à sauter', 'Stepper', 'Machine à escaliers (StairMaster)'], 'iso')
IMG('Mollets assis (haltère sur les genoux)', voir="Assis sur un banc, haltère posé debout sur le bas des cuisses, avant des pieds sur un disque.",
    depart="Genoux pliés à 90°, talons descendus derrière le disque.", arrivee="Sur la pointe des pieds, haltère soulevé avec les genoux.",
    angle=_A, muscles=_MS)

FC('Mollets assis (barre sur les genoux)',
   "Les mollets assis sur un banc, une barre posée sur le bas des cuisses. Une bonne solution sans machine pour charger lourd le soléaire.",
   ["Entoure la barre d'une mousse : posée nue, elle fait mal aux cuisses.",
    "Place la barre juste au-dessus des genoux, pas au milieu des cuisses.",
    "Garde les mains sur la barre pour l'empêcher de rouler.",
    "Souffle en montant, inspire en redescendant."],
   ["Barre posée trop haut sur les cuisses.",
    "Laisser la barre rouler vers les genoux.",
    "Mouvements trop courts."],
   ['mollets assis barre', 'barbell seated calf raise', 'Barbell Seated Calf Raise'],
   ['Corde à sauter', 'Stepper', 'Sauts groupés à la corde (pogo)'], 'iso')
IMG('Mollets assis (barre sur les genoux)', voir="Assis sur un banc, barre avec mousse posée au-dessus des genoux, avant des pieds sur un disque.",
    depart="Genoux pliés à 90°, talons descendus derrière le disque.", arrivee="Sur la pointe des pieds, barre soulevée avec les genoux.",
    angle=_A, muscles=_MS)

FC("Mollets à l'âne (donkey calf raise)",
   "Les mollets buste penché en avant, jambes tendues, la charge posée sur le bas du dos. Cette position donne une très grande amplitude aux jumeaux.",
   ["Appuie les avant-bras sur le support et garde le dos plat.",
    "Le boudin repose sur le bassin et le bas du dos, jamais sur la colonne.",
    "Laisse les talons descendre au maximum à chaque répétition.",
    "Souffle en montant, inspire en redescendant."],
   ["Arrondir le dos.",
    "Plier les genoux en montant.",
    "Rebondir en bas."],
   ["mollets à l'âne", 'donkey', 'donkey calf raise', 'Donkey Calf Raise'],
   ['Corde à sauter', 'Machine à escaliers (StairMaster)', "Montée d'escaliers deux par deux"], 'iso')
IMG("Mollets à l'âne (donkey calf raise)", voir="Machine à l'âne, buste penché à 90°, avant-bras sur l'appui, boudin sur le bassin, avant des pieds sur la cale.",
    depart="Jambes tendues, talons descendus sous la cale.", arrivee="Sur la pointe des pieds, buste toujours à l'horizontale.",
    angle=_A, muscles=_M)

FC('Mollets (hack squat)',
   "Les mollets à la machine à hack squat, épaules sous les appuis, avant des pieds au bas de la plateforme. Le dos est calé, la charge peut être lourde.",
   ["Descends tes pieds au bord bas de la plateforme pour que les talons soient dans le vide.",
    "Règle les sécurités à la bonne hauteur avant de commencer.",
    "Pousse avec les gros orteils, chevilles bien alignées.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier les genoux pour lancer la charge.",
    "Pieds trop hauts qui glissent de la plateforme.",
    "Amplitude trop courte."],
   ['mollets hack', 'hack squat calf raise', 'Hack Squat Calf Raise'],
   ['Corde à sauter', 'Stepper', 'Sauts groupés à la corde (pogo)'], 'iso')
IMG('Mollets (hack squat)', voir="Machine à hack squat, dos contre le dossier, épaules sous les appuis, avant des pieds au bord bas de la plateforme.",
    depart="Jambes tendues, talons descendus sous le bord.", arrivee="Sur la pointe des pieds, chariot monté de quelques centimètres.",
    angle=_A, muscles=_M)

FC('Mollets (élastique)',
   "Les mollets assis au sol, jambes tendues, un élastique passé sous l'avant des pieds. Tu pousses comme sur une pédale : pratique à la maison ou pour s'échauffer.",
   ["Garde l'élastique tendu dès le départ, pointes des pieds tirées vers toi.",
    "Pousse loin avec la pointe, puis reviens doucement contre l'élastique.",
    "Double l'élastique ou raccourcis-le pour plus de résistance.",
    "Souffle en poussant, inspire en revenant."],
   ["Plier les genoux.",
    "Laisser l'élastique ramener les pieds d'un coup.",
    "Élastique qui glisse vers les orteils."],
   ['mollets élastique', 'flexion plantaire élastique', 'band calf raise', 'Band Calf Raise'],
   ['Corde à sauter', "Montée d'escaliers (extérieur)", 'Sauts groupés à la corde (pogo)'], 'iso')
IMG('Mollets (élastique)', voir="Assis au sol, jambes tendues, élastique passé sous l'avant des deux pieds, extrémités dans les mains.",
    depart="Pointes des pieds tirées vers soi, élastique tendu.", arrivee="Pointes des pieds poussées loin, chevilles tendues.",
    angle=_A, muscles=_M)

FC('Mollets sautés (pogo jumps)',
   "De petits sauts rapides sur l'avant des pieds, jambes presque tendues. Ils rendent le mollet et le tendon d'Achille plus réactifs, utile pour la course et les sports.",
   ["Touche le sol le moins longtemps possible, comme sur un sol brûlant.",
    "Les talons ne touchent jamais le sol.",
    "Commence par des séries de 20 secondes : le tendon d'Achille doit s'habituer.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Plier les genoux : ce sont alors les cuisses qui sautent.",
    "Retomber sur les talons.",
    "En faire trop d'un coup, au risque d'une douleur au tendon."],
   ['pogo', 'pogos', 'sauts de mollets', 'pogo jumps', 'Pogo Jumps'],
   ['Corde à sauter', 'Corde à sauter double (double unders)', 'Sauts groupés à la corde (pogo)'], 'iso')
IMG('Mollets sautés (pogo jumps)', voir="Debout, pieds à largeur de hanches, jambes presque tendues, bras le long du corps.",
    depart="Sur l'avant des pieds, talons décollés, juste avant l'impulsion.", arrivee="En l'air à quelques centimètres du sol, chevilles tendues.",
    angle=_A, muscles=_M)

# --- Shrugs ----------------------------------------------------------------------------------------------
_A = "Vue de trois quarts avant, corps entier."
_M = "Haut des trapèzes en rouge vif, milieu des trapèzes et avant-bras en rouge clair."

FC('Shrug (haltères)',
   "Le haussement d'épaules avec un haltère dans chaque main. Il cible le haut des trapèzes, et les bras le long du corps laissent les épaules monter librement.",
   ["Monte les épaules droit vers les oreilles, sans les faire rouler.",
    "Garde les bras relâchés comme des cordes : ce ne sont pas eux qui tirent.",
    "Tiens une seconde en haut avant de redescendre.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier les coudes pour aider.",
    "Rouler les épaules vers l'arrière.",
    "Avancer la tête en montant."],
   ['shrug', 'shrugs', "haussement d'épaules", 'trapèzes haltères', 'Dumbbell Shrug'],
   ['Rowing menton (haltères)', 'Marche du fermier (haltères)', 'Haussement explosif (power shrug)'], 'iso')
IMG('Shrug (haltères)', voir="Debout, un haltère dans chaque main le long du corps, paumes vers les cuisses.",
    depart="Épaules basses, bras tendus.", arrivee="Épaules montées vers les oreilles, bras toujours tendus.", angle=_A, muscles=_M)

FC('Shrug (barre)',
   "Le haussement d'épaules avec une barre tenue devant les cuisses. C'est la version qui permet de charger le plus lourd.",
   ["Décroche la barre d'un support à mi-cuisse plutôt que de la ramasser au sol.",
    "Mains un peu plus écartées que les hanches, paumes vers toi.",
    "Des sangles aident quand les mains lâchent avant les trapèzes.",
    "Souffle en montant, inspire en redescendant."],
   ["Se pencher en arrière pour monter la barre.",
    "Plier les genoux pour lancer la charge.",
    "Ne monter que d'un centimètre."],
   ['shrug barre', "haussement d'épaules barre", 'barbell shrug', 'Barbell Shrug'],
   ['Rowing menton (barre)', 'Marche du fermier (trap bar)', 'Haussement explosif (power shrug)'], 'iso')
IMG('Shrug (barre)', voir="Debout, barre tenue bras tendus devant les cuisses, prise en pronation un peu plus large que les hanches.",
    depart="Épaules basses, barre contre les cuisses.", arrivee="Épaules montées vers les oreilles, barre toujours contre les cuisses.", angle=_A, muscles=_M)

FC('Shrug (Smith machine)',
   "Le haussement d'épaules à la barre guidée. La barre monte droit et se repose facilement, pratique pour des séries lourdes seul.",
   ["Règle les crochets à mi-cuisse pour décrocher la barre sans plier le dos.",
    "Colle-toi à la barre : elle frôle les cuisses tout le long.",
    "Fais un quart de tour des poignets pour décrocher puis raccrocher.",
    "Souffle en montant, inspire en redescendant."],
   ["Rester trop loin de la barre.",
    "Tourner la tête pendant le mouvement.",
    "Rebondir en bas."],
   ['shrug smith', 'shrug barre guidée', 'smith machine shrug', 'Smith Machine Shrug'],
   ['Rowing menton (Smith machine)', 'Marche du fermier (haltères)', 'Tirage haut (high pull, barre)'], 'iso')
IMG('Shrug (Smith machine)', voir="Barre guidée tenue bras tendus devant les cuisses, corps collé à la barre.",
    depart="Épaules basses, bras tendus.", arrivee="Épaules montées vers les oreilles, barre montée le long des rails.", angle=_A, muscles=_M)

FC('Shrug (poulie basse)',
   "Le haussement d'épaules à la poulie basse, avec une barre ou deux poignées. Le câble garde la tension même quand les épaules sont basses.",
   ["Recule d'un petit pas pour que le câble tire légèrement vers l'avant.",
    "Monte les épaules un peu vers l'arrière pour suivre la ligne du câble.",
    "Laisse les épaules descendre bas pour bien étirer les trapèzes.",
    "Souffle en montant, inspire en redescendant."],
   ["Se laisser tirer vers la machine.",
    "Plier les coudes.",
    "Aller trop vite."],
   ['shrug poulie', 'shrug câble', 'cable shrug', 'Cable Shrug'],
   ['Rowing menton (poulie basse)', 'Face pull (poulie, corde)', 'Marche du fermier (haltères)'], 'iso')
IMG('Shrug (poulie basse)', voir="Face à la poulie basse, barre droite tenue bras tendus devant les cuisses, un petit pas en arrière.",
    depart="Épaules basses, câble tendu.", arrivee="Épaules montées vers les oreilles et légèrement vers l'arrière.", angle=_A, muscles=_M)

FC('Shrug (machine)',
   "Le haussement d'épaules à la machine dédiée, mains sur les poignées. Le mouvement est guidé et le dos reste calé.",
   ["Règle la hauteur pour tenir les poignées bras tendus, épaules basses.",
    "Garde le dos droit et la poitrine sortie.",
    "Serre fort les trapèzes une seconde en haut.",
    "Souffle en montant, inspire en redescendant."],
   ["Pousser avec les jambes.",
    "Laisser la charge claquer en bas.",
    "Monter une épaule plus haut que l'autre."],
   ['shrug machine', "haussement d'épaules machine", 'Shrug Machine'],
   ['Rowing menton (barre EZ)', 'Marche du fermier (trap bar)', 'Haussement explosif (power shrug)'], 'iso')
IMG('Shrug (machine)', voir="Machine à shrug, debout entre les poignées latérales, bras tendus, dos droit.",
    depart="Épaules basses, poignées tenues bras tendus.", arrivee="Épaules montées vers les oreilles, charge soulevée.", angle=_A, muscles=_M)

FC('Shrug (trap bar)',
   "Le haussement d'épaules à l'intérieur d'une barre hexagonale. Les poignées sur les côtés gardent les bras le long du corps, comme avec des haltères, avec une charge lourde.",
   ["Ramasse d'abord la barre en gardant le dos plat, comme un soulevé de terre.",
    "Prends les poignées hautes si la barre en a : il y a moins de chemin depuis le sol.",
    "Centre tes mains sur les poignées pour que la barre reste à plat.",
    "Souffle en montant, inspire en redescendant."],
   ["Arrondir le dos en ramassant la barre.",
    "Barre qui penche d'un côté.",
    "Se cambrer en haut."],
   ['shrug trap bar', 'shrug barre hexagonale', 'trap bar shrug', 'Trap Bar Shrug'],
   ['Marche du fermier (trap bar)', 'Rowing menton (barre)', 'Tirage haut (high pull, barre)'], 'iso')
IMG('Shrug (trap bar)', voir="Debout au centre d'une barre hexagonale chargée, poignées tenues de chaque côté, bras tendus.",
    depart="Épaules basses, barre à hauteur des cuisses.", arrivee="Épaules montées vers les oreilles, barre bien à plat.", angle=_A, muscles=_M)

FC('Shrug incliné, buste appuyé (haltères)',
   "Le haussement d'épaules allongé sur le ventre sur un banc incliné. Les épaules montent vers l'arrière, ce qui vise surtout le milieu des trapèzes.",
   ["Règle le banc vers 45° et pose la poitrine dessus, menton au-dessus du bord.",
    "Pense à monter les épaules vers les oreilles en les tirant un peu en arrière.",
    "Prends plus léger que debout : les trapèzes travaillent sous un autre angle.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier les coudes : ça devient un rowing.",
    "Décoller la poitrine du banc.",
    "Lever la tête et tendre la nuque."],
   ['shrug incliné', 'shrug sur banc', 'incline shrug', 'Incline Dumbbell Shrug'],
   ['Face pull (poulie, corde)', 'Rowing deltoïdes arrière (haltères)', 'Y-T-W au sol ou sur banc'], 'iso')
IMG('Shrug incliné, buste appuyé (haltères)', voir="Allongé sur le ventre sur un banc incliné à 45°, un haltère dans chaque main, bras pendants.",
    depart="Épaules basses et avancées, bras tendus vers le sol.", arrivee="Omoplates montées et serrées vers l'arrière, bras toujours tendus.",
    angle=_A, muscles="Milieu et haut des trapèzes en rouge vif, avant-bras en rouge clair.")

FC('Shrug derrière le dos (barre)',
   "Le haussement d'épaules avec la barre tenue derrière les fesses. Les épaules sont tirées vers l'arrière, ce qui fait plus travailler le milieu des trapèzes.",
   ["Décroche la barre d'un support à hauteur des fesses : la ramasser au sol est difficile.",
    "Penche à peine le buste en avant pour que la barre ne frotte pas.",
    "Commence léger, le temps de trouver la bonne ligne.",
    "Souffle en montant, inspire en redescendant."],
   ["Barre qui frotte et accroche les fesses.",
    "Plier les coudes pour tirer.",
    "Se cambrer."],
   ['shrug derrière le dos', 'shrug dos', 'behind the back shrug', 'Behind-the-Back Barbell Shrug'],
   ['Rowing menton (barre)', 'Face pull (poulie, corde)', 'Marche du fermier (haltères)'], 'iso')
IMG('Shrug derrière le dos (barre)', voir="Debout, barre tenue bras tendus derrière les fesses, paumes vers l'arrière.",
    depart="Épaules basses, barre contre l'arrière des cuisses.", arrivee="Épaules montées et tirées vers l'arrière.", angle=_A, muscles=_M)

FC('Shrug (élastique)',
   "Le haussement d'épaules debout sur un élastique, une extrémité dans chaque main. La résistance est la plus forte en haut : parfait à la maison ou en voyage.",
   ["Écarte les pieds sur l'élastique pour le tendre davantage.",
    "Garde la contraction deux secondes en haut, là où l'élastique tire le plus.",
    "Fais des séries longues, de quinze à vingt-cinq.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser l'élastique ramener les épaules d'un coup.",
    "Plier les coudes.",
    "Élastique qui glisse sous les pieds."],
   ['shrug élastique', 'band shrug', 'Band Shrug'],
   ['Rowing menton (élastique)', 'Face pull (élastique)', 'Marche valise (une seule charge)'], 'iso')
IMG('Shrug (élastique)', voir="Debout, pieds sur le milieu d'un élastique, une extrémité dans chaque main, bras le long du corps.",
    depart="Épaules basses, élastique déjà tendu.", arrivee="Épaules montées vers les oreilles, élastique très tendu.", angle=_A, muscles=_M)

FC('Shrug (kettlebells)',
   "Le haussement d'épaules avec une kettlebell dans chaque main. Les poignées épaisses font aussi travailler la prise et les avant-bras.",
   ["Tiens les poignées bien au centre pour que les boules ne cognent pas les cuisses.",
    "Écarte un peu les bras du corps pour laisser passer les charges.",
    "Serre fort les poignées : les avant-bras travaillent en même temps.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser les charges taper les jambes.",
    "Rouler les épaules.",
    "Avancer le menton."],
   ['shrug kettlebell', 'kettlebell shrug', 'Kettlebell Shrug'],
   ['Marche du fermier (kettlebells)', 'Rowing menton (kettlebell)', 'Tirage haut (kettlebell, sumo)'], 'iso')
IMG('Shrug (kettlebells)', voir="Debout, une kettlebell dans chaque main sur les côtés, bras tendus.",
    depart="Épaules basses, charges le long des cuisses.", arrivee="Épaules montées vers les oreilles.", angle=_A, muscles=_M)

# --- Élévations frontales --------------------------------------------------------------------------------
_A = "Vue de profil, côté gauche, corps entier."
_M = "Deltoïde avant en rouge vif, deltoïde latéral et haut des pectoraux en rouge clair."

FC('Élévations frontales (haltères)',
   "L'exercice d'isolation de l'avant de l'épaule. Les bras montent devant toi, un haltère dans chaque main.",
   ["Monte jusqu'à la hauteur des épaules, ou des yeux au plus.",
    "Garde une légère flexion des coudes, fixe tout le long.",
    "Paumes vers le sol ou pouces vers le haut : prends la position qui ne gêne pas l'épaule.",
    "Souffle en montant, inspire en redescendant."],
   ["Se balancer avec le dos.",
    "Hausser les épaules.",
    "Laisser retomber les haltères."],
   ['élévations frontales', 'levées frontales', 'front raise', 'Dumbbell Front Raise'],
   ['Développé épaules assis (haltères)', 'Développé militaire debout (barre)', 'Pompes piquées'], 'iso')
IMG('Élévations frontales (haltères)', voir="Debout, un haltère dans chaque main devant les cuisses, paumes vers le sol, coudes à peine fléchis.",
    depart="Haltères devant les cuisses, bras tendus vers le bas.", arrivee="Bras montés devant, parallèles au sol, à hauteur des épaules.",
    angle=_A, muscles=_M)

FC('Élévations frontales (barre)',
   "Les élévations frontales avec une barre tenue à deux mains. Les bras montent ensemble, le mouvement est plus stable et accepte un peu plus de charge.",
   ["Prends la barre à largeur d'épaules, paumes vers toi.",
    "Serre les fessiers pour ne pas te cambrer en montant.",
    "Une barre EZ soulage les poignets si la barre droite gêne.",
    "Souffle en montant, inspire en redescendant."],
   ["Se pencher en arrière.",
    "Monter la barre au-dessus de la tête.",
    "Plier les coudes pour tricher."],
   ['élévation frontale barre', 'front raise barre', 'Barbell Front Raise'],
   ['Développé militaire debout (barre)', 'Développé épaules assis (haltères)', 'Développé landmine (un bras)'], 'iso')
IMG('Élévations frontales (barre)', voir="Debout, barre droite tenue en pronation à largeur d'épaules, bras tendus devant les cuisses.",
    depart="Barre contre les cuisses.", arrivee="Barre montée à hauteur des épaules, bras presque tendus.", angle=_A, muscles=_M)

FC('Élévations frontales (poulie basse)',
   "Les élévations frontales à la poulie basse, dos à la machine, câble entre les jambes. La tension reste constante, même bras en bas.",
   ["Place-toi dos à la poulie, le câble passe entre tes jambes.",
    "Avance d'un pas pour que le câble soit déjà tendu au départ.",
    "Une barre droite ou une corde conviennent, monte à hauteur des épaules.",
    "Souffle en montant, inspire en redescendant."],
   ["Se laisser tirer en arrière par la charge.",
    "Lancer la poignée.",
    "Plier les coudes en montant."],
   ['élévations frontales câble', 'front raise poulie', 'Cable Front Raise'],
   ['Développé épaules (poulie)', 'Développé épaules assis (haltères)', 'Pompes piquées'], 'iso')
IMG('Élévations frontales (poulie basse)', voir="Dos à la poulie basse, câble entre les jambes, barre droite tenue à deux mains, un pas en avant.",
    depart="Barre devant les cuisses, câble tendu.", arrivee="Barre montée à hauteur des épaules, bras presque tendus.", angle=_A, muscles=_M)

FC('Élévations frontales (élastique)',
   "Les élévations frontales debout sur un élastique. La résistance grandit à mesure que le bras monte : idéal à la maison ou pour échauffer les épaules.",
   ["Bloque l'élastique sous le milieu des pieds.",
    "Marque une seconde en haut, là où l'élastique tire le plus.",
    "Raccourcis l'élastique dans la main pour plus de difficulté.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser l'élastique tirer les bras vers le bas.",
    "Se cambrer.",
    "Élastique trop dur : le geste devient saccadé."],
   ['élévations frontales élastique', 'front raise élastique', 'Band Front Raise'],
   ['Développé épaules (élastique)', 'Pompes piquées', 'Développé épaules assis (haltères)'], 'iso')
IMG('Élévations frontales (élastique)', voir="Debout, pieds sur le milieu d'un élastique, une extrémité dans chaque main devant les cuisses.",
    depart="Mains devant les cuisses, élastique tendu.", arrivee="Bras montés devant à hauteur des épaules.", angle=_A, muscles=_M)

FC('Élévations frontales alternées (haltères)',
   "Les élévations frontales un bras après l'autre. Pendant qu'un bras travaille, l'autre se repose, ce qui aide à garder une technique propre.",
   ["Le bras qui ne travaille pas reste immobile devant la cuisse.",
    "Garde le buste face à l'avant, sans tourner les épaules.",
    "Monte un bras, redescends-le complètement, puis passe à l'autre.",
    "Souffle en montant, inspire en redescendant."],
   ["Tourner le buste à chaque montée.",
    "Enchaîner les deux bras trop vite.",
    "Se balancer d'un côté à l'autre."],
   ['élévations frontales alternées', 'alternating front raise', 'Alternating Dumbbell Front Raise'],
   ['Développé épaules alterné (haltères)', 'Développé Arnold (haltères)', 'Pompes piquées'], 'iso')
IMG('Élévations frontales alternées (haltères)', voir="Debout, un haltère dans chaque main devant les cuisses, paumes vers le sol.",
    depart="Les deux haltères devant les cuisses.", arrivee="Bras droit monté à hauteur d'épaule, bras gauche immobile en bas.", angle=_A, muscles=_M)

FC('Élévations frontales (disque)',
   "Les élévations frontales en tenant un disque à deux mains. La prise sur les côtés du disque fait aussi travailler les avant-bras.",
   ["Tiens le disque à 3 h et 9 h, comme un volant.",
    "Monte jusqu'à hauteur des yeux, le disque face à toi.",
    "Un disque de 10 à 20 kg suffit largement.",
    "Souffle en montant, inspire en redescendant."],
   ["Se cambrer pour monter le disque.",
    "Plier les bras.",
    "Laisser le disque taper les cuisses en bas."],
   ['élévation disque', 'plate raise', 'front raise disque', 'Plate Front Raise'],
   ['Développé militaire debout (barre)', 'Développé épaules assis (haltères)', 'Pompes piquées'], 'iso')
IMG('Élévations frontales (disque)', voir="Debout, disque tenu à deux mains sur les côtés, bras tendus devant les cuisses.",
    depart="Disque devant les cuisses.", arrivee="Disque monté à hauteur des yeux, bras presque tendus.", angle=_A, muscles=_M)

FC('Élévations frontales couché sur banc incliné (haltères)',
   "Les élévations frontales allongé sur le ventre sur un banc incliné. Le buste appuyé empêche tout élan : l'avant de l'épaule travaille seul.",
   ["Règle le banc vers 30 à 45° et laisse les bras pendre sous toi.",
    "Prends léger : sans élan, la charge paraît bien plus lourde.",
    "Garde le menton dans le prolongement du banc, sans lever la tête.",
    "Souffle en montant, inspire en redescendant."],
   ["Décoller la poitrine du banc.",
    "Monter au-dessus de l'horizontale en haussant les épaules.",
    "Plier les coudes."],
   ['élévations frontales banc', 'incline front raise', 'Incline Front Raise', 'front raise poitrine appuyée'],
   ['Développé incliné (haltères)', 'Développé épaules assis (haltères)', 'Pompes piquées'], 'iso')
IMG('Élévations frontales couché sur banc incliné (haltères)', voir="Allongé sur le ventre sur un banc incliné à 45°, un haltère dans chaque main, bras pendants.",
    depart="Bras tendus vers le sol sous les épaules.", arrivee="Bras montés devant, dans le prolongement du buste.", angle=_A, muscles=_M)

FC('Iron cross (haltères)',
   "Les bras montent devant à hauteur d'épaules, puis s'ouvrent sur les côtés avant de redescendre. L'avant et le côté de l'épaule travaillent dans la même répétition.",
   ["Prends deux fois plus léger que pour des élévations simples.",
    "Garde les bras à hauteur d'épaules pendant toute l'ouverture.",
    "Redescends lentement par les côtés.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser les bras tomber pendant l'ouverture.",
    "Se pencher en arrière.",
    "Hausser les épaules."],
   ['iron cross', 'élévations avant et côtés', 'Dumbbell Iron Cross'],
   ['Élévations latérales (haltères)', 'Développé Arnold (haltères)', 'Élévations 3 directions (haltères)'], 'iso')
IMG('Iron cross (haltères)', voir="Debout, haltères légers dans chaque main, paumes vers le sol.",
    depart="Bras tendus devant, à hauteur des épaules.", arrivee="Bras ouverts sur les côtés, toujours à hauteur des épaules, en croix.",
    angle=_A, muscles="Deltoïdes avant et latéral en rouge vif, haut des pectoraux en rouge clair.")

FC('Élévations frontales (kettlebell)',
   "Les élévations frontales avec une kettlebell tenue par la poignée. La boule qui pend sous les mains rend la charge plus difficile à garder stable.",
   ["Tiens la poignée à deux mains, boule vers le bas, pour commencer.",
    "Garde les poignets droits : la boule ne doit pas les faire plier.",
    "Monte lentement pour que la boule ne se balance pas.",
    "Souffle en montant, inspire en redescendant."],
   ["Faire balancer la charge comme un swing.",
    "Poignets cassés vers le bas.",
    "Se cambrer."],
   ['front raise kettlebell', 'élévation frontale kettlebell', 'Kettlebell Front Raise'],
   ['Développé épaules (kettlebell)', 'Développé épaules assis (haltères)', 'Pompes piquées'], 'iso')
IMG('Élévations frontales (kettlebell)', voir="Debout, kettlebell tenue à deux mains par la poignée, boule vers le bas, devant les cuisses.",
    depart="Charge devant les cuisses, bras presque tendus.", arrivee="Charge montée à hauteur des yeux, poignets droits.", angle=_A, muscles=_M)

# --- Montée sur banc -------------------------------------------------------------------------------------
_A = "Vue de trois quarts avant, corps entier."
_M = "Quadriceps et grand fessier en rouge vif, moyen fessier et ischios en rouge clair."

FC('Montée sur banc (haltères)',
   "La montée sur banc avec un haltère dans chaque main. Une jambe pousse seule pour monter : cuisse, fessier et équilibre travaillent ensemble.",
   ["Choisis une hauteur où le genou arrive à peu près au niveau de la hanche, pied posé.",
    "Pousse avec le talon du pied posé sur le banc, pas avec la jambe d'en bas.",
    "Redescends en contrôlant, sans te laisser tomber.",
    "Souffle en montant, inspire en redescendant."],
   ["Sauter avec la jambe du sol pour s'aider.",
    "Genou qui rentre vers l'intérieur.",
    "Se pencher très en avant en arrondissant le dos."],
   ['step up', 'step-up haltères', 'montée sur box', 'Dumbbell Step-Up'],
   ['Fente bulgare (haltères)', 'Fentes avant (haltères)', 'Presse à cuisses unilatérale'], 'poly', True)
IMG('Montée sur banc (haltères)', voir="Banc plat à hauteur de genou, un haltère dans chaque main, pied droit entier posé sur le banc.",
    depart="Pied droit sur le banc, pied gauche au sol, buste à peine penché.", arrivee="Debout sur le banc, jambe droite tendue, pied gauche ramené à côté.",
    angle=_A, muscles=_M)

FC('Montée sur banc au poids du corps',
   "La montée sur un banc ou une marche, sans charge. Idéale pour apprendre le geste, à la maison ou en échauffement.",
   ["Commence sur une marche basse, puis monte la hauteur quand c'est facile.",
    "Balance les bras naturellement pour garder l'équilibre.",
    "Pour plus de difficulté, redescends en trois secondes.",
    "Souffle en montant, inspire en redescendant."],
   ["Pousser avec la jambe d'en bas.",
    "Poser seulement la pointe du pied sur la marche.",
    "Laisser le genou partir vers l'intérieur."],
   ['step up', 'montée sur marche', 'bodyweight step-up', 'Bodyweight Step-Up'],
   ['Fentes au poids du corps', 'Split squat au poids du corps', "Montée d'escaliers (extérieur)"], 'poly', True)
IMG('Montée sur banc au poids du corps', voir="Plot ou banc à hauteur de genou, mains libres, pied droit entier posé dessus.",
    depart="Pied droit sur le plot, pied gauche au sol.", arrivee="Debout sur le plot, jambe droite tendue, pied gauche ramené.",
    angle=_A, muscles=_M)

FC('Montée sur banc (barre)',
   "La montée sur banc avec une barre sur le haut du dos. Elle permet de charger lourd mais demande un très bon équilibre.",
   ["Prends une charge modérée : perdre l'équilibre avec la barre sur le dos est dangereux.",
    "Choisis un banc stable qui ne bascule pas.",
    "Regarde devant toi, poitrine haute, barre bien calée sur les trapèzes.",
    "Souffle en montant, inspire en redescendant."],
   ["Banc trop haut pour la charge.",
    "Se pencher en avant avec la barre.",
    "Redescendre en sautant."],
   ['step up barre', 'barbell step-up', 'Barbell Step-Up'],
   ['Fentes avant (barre)', 'Fente bulgare (barre)', 'Squat (barre)'], 'poly', True)
IMG('Montée sur banc (barre)', voir="Barre sur le haut des trapèzes, banc plat stable devant, pied droit entier posé dessus.",
    depart="Pied droit sur le banc, pied gauche au sol, buste droit.", arrivee="Debout sur le banc, jambes tendues, barre stable.",
    angle=_A, muscles=_M)

FC('Montée sur banc latérale (haltères)',
   "La montée sur banc de côté : le banc est à côté de toi et tu montes par le côté. Le moyen fessier et le côté intérieur de la cuisse travaillent davantage.",
   ["Place-toi de profil au banc, le pied le plus proche posé dessus.",
    "Choisis un banc plus bas que pour la version de face.",
    "Garde le genou aligné avec les orteils en montant.",
    "Souffle en montant, inspire en redescendant."],
   ["Pousser avec le pied resté au sol.",
    "Pencher le buste sur le côté.",
    "Genou qui rentre en montant."],
   ['step up latéral', 'lateral step-up', 'Lateral Step-Up'],
   ['Fentes latérales (haltère)', 'Squat cosaque', 'Fente bulgare (haltères)'], 'poly', True)
IMG('Montée sur banc latérale (haltères)', voir="De profil à un banc bas, un haltère dans chaque main, pied droit posé sur le banc.",
    depart="Pied droit sur le banc, pied gauche au sol sur le côté.", arrivee="Debout sur le banc, jambe droite tendue, pied gauche ramené à côté.",
    angle=_A, muscles=_M)

FC('Montée sur banc (kettlebell)',
   "La montée sur banc avec une kettlebell tenue contre la poitrine. La charge devant le corps aide à garder le buste droit.",
   ["Tiens la charge par les côtés de la poignée, contre le sternum, coudes vers le bas.",
    "Le buste reste droit : ne te penche pas vers la marche.",
    "Une seule charge suffit, pas besoin de deux.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser la charge s'éloigner du corps.",
    "Pousser avec la jambe d'en bas.",
    "Arrondir le haut du dos."],
   ['step up kettlebell', 'kettlebell step-up', 'Kettlebell Step-Up'],
   ['Fente bulgare (kettlebell, en goblet)', 'Squat goblet (kettlebell)', 'Fentes (kettlebells)'], 'poly', True)
IMG('Montée sur banc (kettlebell)', voir="Kettlebell tenue contre la poitrine à deux mains, pied droit entier posé sur un banc.",
    depart="Pied droit sur le banc, pied gauche au sol, buste droit.", arrivee="Debout sur le banc, charge toujours contre la poitrine.",
    angle=_A, muscles=_M)

FC('Montée sur chaise',
   "La montée sur une chaise solide, à la maison. Même geste que sur un banc, sans aucun matériel.",
   ["Cale la chaise contre un mur pour qu'elle ne glisse pas.",
    "Choisis une chaise sans roulettes, au siège dur.",
    "Pose tout le pied au centre du siège.",
    "Souffle en montant, inspire en redescendant."],
   ["Utiliser une chaise pliante ou instable.",
    "Poser le pied au bord du siège.",
    "Se jeter vers le haut avec l'élan des bras."],
   ['step up chaise', 'montée chaise', 'chair step-up', 'Chair Step-Up'],
   ['Fentes au poids du corps', 'Squat au poids du corps', 'Fente bulgare au poids du corps'], 'poly', True)
IMG('Montée sur chaise', voir="Chaise solide calée contre un mur, pied droit entier au centre du siège.",
    depart="Pied droit sur la chaise, pied gauche au sol.", arrivee="Debout sur la chaise, jambe droite tendue, pied gauche ramené.",
    angle=_A, muscles=_M)

# --- Fessiers (machines et câbles) -----------------------------------------------------------------------
_A = "Vue de profil, côté gauche, corps entier."
_M = "Grand fessier en rouge vif, ischios et moyen fessier en rouge clair."

FC('Pull-through (poulie basse, corde)',
   "Dos à la poulie basse, la corde entre les jambes, tu ramènes les hanches vers l'avant. C'est une charnière de hanche qui vise fessiers et ischios, sans charge sur le dos.",
   ["Éloigne-toi de deux grands pas pour que le câble soit tendu au départ.",
    "Recule les fesses en gardant le dos plat, comme pour fermer une porte avec elles.",
    "Finis debout en serrant fort les fessiers, sans te pencher en arrière.",
    "Inspire en reculant les hanches, souffle en te redressant."],
   ["Plier les genoux comme pour un squat.",
    "Tirer la corde avec les bras.",
    "Se cambrer en haut."],
   ['pull through', 'tirage entre les jambes', 'cable pull-through', 'Cable Pull-Through'],
   ['Hip thrust (barre)', 'Soulevé de terre roumain (haltères)', 'Swing à deux mains (kettlebell)'], 'poly')
IMG('Pull-through (poulie basse, corde)', voir="Dos à la poulie basse, corde passée entre les jambes et tenue à deux mains, pieds écartés.",
    depart="Hanches reculées, buste penché vers 45°, dos plat, mains entre les cuisses.", arrivee="Debout, hanches en avant, fessiers serrés, bras tendus devant le bassin.",
    angle=_A, muscles=_M)

FC('Pull-through (élastique)',
   "Le même mouvement avec un élastique accroché bas derrière toi. Parfait à la maison, avec une résistance qui grandit quand tu te redresses.",
   ["Accroche l'élastique à un point solide au ras du sol, comme un pied de meuble lourd.",
    "Pousse le bassin vers l'avant : les bras ne servent que de crochets.",
    "Tiens deux secondes debout, fessiers serrés.",
    "Inspire en reculant les hanches, souffle en te redressant."],
   ["Élastique mal fixé qui lâche.",
    "Dos qui s'arrondit en bas.",
    "Finir en se penchant en arrière."],
   ['pull through élastique', 'band pull-through', 'Band Pull-Through'],
   ['Hip thrust (élastique)', 'Pont fessier au sol', 'Soulevé de terre roumain (élastique)'], 'poly')
IMG('Pull-through (élastique)', voir="Dos à un élastique fixé au ras du sol, élastique passé entre les jambes et tenu à deux mains.",
    depart="Hanches reculées, buste penché, dos plat.", arrivee="Debout, hanches en avant, fessiers serrés, élastique tendu.",
    angle=_A, muscles=_M)

FC('Frog hip thrust (élastique)',
   "Un pont de hanches sur le dos, plantes des pieds collées et genoux ouverts, élastique autour des genoux. Cette position cible le grand fessier en laissant les ischios au repos.",
   ["Rapproche les talons des fesses pour que les ischios ne prennent pas le relais.",
    "Pousse les genoux vers l'extérieur contre l'élastique pendant toute la série.",
    "Bascule le bassin en haut, comme pour rentrer le ventre.",
    "Souffle en montant, inspire en redescendant."],
   ["Se cambrer en haut.",
    "Laisser les genoux se refermer.",
    "Pousser avec les orteils."],
   ['frog thrust', 'pont grenouille', 'frog pump élastique', 'Banded Frog Thrust'],
   ['Pont fessier (élastique aux genoux)', 'Hip thrust (barre)', 'Frog pump (pont fessier pieds joints)'], 'poly')
IMG('Frog hip thrust (élastique)', voir="Allongé sur le dos au sol, plantes des pieds collées, genoux ouverts, élastique au-dessus des genoux.",
    depart="Bassin au sol, genoux écartés sur les côtés.", arrivee="Bassin monté, corps aligné des épaules aux genoux, fessiers serrés.",
    angle=_A, muscles="Grand fessier en rouge vif, moyen fessier et ischios en rouge clair.")

FC('Glute drive (machine)',
   "Le hip thrust à la machine : dos contre un appui, une ceinture rembourrée sur les hanches. Pas de barre à installer : tu charges vite et sans douleur aux hanches.",
   ["Règle la ceinture pour qu'elle passe sur le haut des hanches, pas sur le ventre.",
    "Pieds à plat, écartés à la largeur des hanches, tibias verticaux en haut.",
    "Monte jusqu'à l'alignement épaules-genoux et bloque une seconde.",
    "Souffle en montant, inspire en redescendant."],
   ["Pousser avec les orteils.",
    "Monter trop haut en se cambrant.",
    "Redescendre sans contrôle."],
   ['glute drive', 'hip thrust machine', 'machine fessiers', 'Glute Drive Machine'],
   ['Hip thrust (barre)', 'Pont fessier (barre)', 'Kickback fessier (machine)'], 'poly')
IMG('Glute drive (machine)', voir="Machine glute drive, dos contre l'appui, ceinture rembourrée sur les hanches, pieds à plat sur la plateforme.",
    depart="Bassin descendu, hanches pliées.", arrivee="Hanches tendues, corps aligné des épaules aux genoux.",
    angle=_A, muscles="Grand fessier en rouge vif, ischios et moyen fessier en rouge clair.")

# --- Sauts -----------------------------------------------------------------------------------------------
_A = "Vue de trois quarts avant, corps entier."
_M = "Quadriceps, grand fessier et mollets en rouge vif, ischios en rouge clair."

FC('Saut sur box (box jump)',
   "Un saut pieds joints pour atterrir sur une caisse. Il développe l'explosivité des jambes, avec une réception plus douce qu'au sol.",
   ["Atterris en douceur, genoux fléchis, sans bruit.",
    "Redescends de la caisse en marchant, pas en sautant.",
    "Choisis une hauteur où tu atterris debout, pas accroupi au fond.",
    "Inspire avant de sauter, souffle au moment de l'impulsion."],
   ["Caisse trop haute : on replie les jambes au lieu de sauter haut.",
    "Atterrir genoux vers l'intérieur.",
    "Redescendre en sautant pour enchaîner plus vite."],
   ['box jump', 'saut sur caisse', 'saut sur plot', 'Box Jump'],
   ['Squat sauté', 'Fentes sautées', 'Burpees avec saut sur box'], 'poly')
IMG('Saut sur box (box jump)', voir="Caisse de saut d'environ 50 cm, pieds à largeur de hanches devant elle.",
    depart="Quart de squat, bras tirés en arrière, prêt à sauter.", arrivee="Debout sur la caisse, genoux légèrement fléchis, réception en douceur.",
    angle=_A, muscles=_M)

FC('Saut en longueur sans élan',
   "Un saut le plus loin possible vers l'avant, pieds joints et sans élan. Il développe la puissance des hanches et permet de mesurer ses progrès.",
   ["Lance fort les bras vers l'avant au moment de pousser.",
    "Tiens ta réception deux secondes avant de repartir.",
    "Mesure ton saut au talon le plus en arrière pour suivre tes progrès.",
    "Inspire en armant, souffle en sautant."],
   ["Retomber jambes tendues.",
    "Tomber en arrière à la réception.",
    "Enchaîner les sauts sans se replacer."],
   ['broad jump', 'saut en longueur', 'standing long jump', 'Broad Jump'],
   ['Squat sauté', 'Swing à deux mains (kettlebell)', 'Fentes sautées'], 'poly')
IMG('Saut en longueur sans élan', voir="Debout sur une piste ou de l'herbe, pieds joints derrière une ligne au sol.",
    depart="Hanches reculées, genoux fléchis, bras tirés en arrière.", arrivee="Réception loin devant, pieds joints, genoux fléchis, bras devant.",
    angle=_A, muscles=_M)

FC('Saut en contrebas (depth jump)',
   "Tu te laisses tomber d'une caisse basse, puis tu rebondis aussitôt vers le haut. Un exercice avancé de réactivité, pour ceux qui sont déjà à l'aise avec les sauts.",
   ["Fais un pas dans le vide depuis la caisse, ne saute pas vers le bas.",
    "Commence avec une caisse de 30 cm au plus.",
    "Touche le sol le moins longtemps possible avant de rebondir.",
    "Inspire en haut de la caisse, souffle en rebondissant."],
   ["Caisse trop haute dès le début.",
    "Rester longtemps accroupi au sol avant de sauter.",
    "Genoux qui rentrent à l'atterrissage."],
   ['depth jump', 'drop jump', 'saut en contrebas', 'Depth Jump'],
   ['Squat sauté', 'Fentes sautées', 'Sprints en côte'], 'poly')
IMG('Saut en contrebas (depth jump)', voir="Caisse basse de 30 cm, debout au bord, sol plat devant.",
    depart="Pied qui quitte la caisse, corps droit, prêt à tomber.", arrivee="Rebond vertical juste après l'atterrissage, bras levés, corps tendu.",
    angle=_A, muscles=_M)

FC('Sauts latéraux par-dessus un obstacle',
   "Des sauts pieds joints d'un côté à l'autre d'un petit obstacle. Ils travaillent l'explosivité sur le côté et la stabilité des chevilles et des genoux.",
   ["Commence avec un obstacle bas, comme un cône ou une bouteille couchée.",
    "Reste sur l'avant des pieds et rebondis tout de suite.",
    "Garde le buste face à l'avant, bras en équilibre.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Atterrir jambes tendues.",
    "Genoux qui rentrent à la réception.",
    "Toucher l'obstacle avec les pieds."],
   ['lateral hurdle jumps', 'sauts latéraux', 'sauts de haies latéraux', 'Lateral Hurdle Jumps'],
   ['Corde à sauter', 'Pas chassés', 'Patineur (skater sans saut)'], 'poly')
IMG('Sauts latéraux par-dessus un obstacle', voir="Debout à côté d'une petite haie ou d'un cône, pieds joints.",
    depart="Pieds joints à gauche de l'obstacle, genoux fléchis.", arrivee="Pieds joints réceptionnés à droite de l'obstacle, genoux souples.",
    angle=_A, muscles=_M)

FC('Sauts genoux-poitrine (tuck jumps)',
   "Un saut vertical en montant les genoux vers la poitrine. Très intense, il travaille l'explosivité des jambes et fait vite monter le cardio.",
   ["Vise les mains tendues devant toi à hauteur de poitrine avec les genoux.",
    "Atterris sur l'avant des pieds, puis pose les talons.",
    "Fais de petites séries de 5 à 8 pour garder des sauts hauts.",
    "Souffle à chaque saut, respire entre les répétitions."],
   ["Arrondir le dos pour amener les genoux.",
    "Atterrir jambes tendues.",
    "Continuer quand les sauts deviennent bas."],
   ['tuck jumps', 'sauts groupés', 'sauts genoux poitrine', 'Tuck Jumps'],
   ['Squat sauté', 'Burpees', 'Montées de genoux (high knees)'], 'poly')
IMG('Sauts genoux-poitrine (tuck jumps)', voir="Debout, pieds à largeur de hanches, mains tendues devant à hauteur de poitrine.",
    depart="Quart de squat, prêt à sauter.", arrivee="En l'air, genoux remontés vers la poitrine et les mains.",
    angle=_A, muscles=_M)

FC('Sauts latéraux (skaters)',
   "Des bonds sur le côté d'une jambe sur l'autre, comme un patineur. Ils renforcent le côté des fessiers et la stabilité sur un pied.",
   ["Tiens chaque réception une seconde au début avant de repartir.",
    "La jambe libre passe derrière celle d'appui, sans toucher le sol.",
    "Atterris genou fléchi, aligné avec le pied.",
    "Respire régulièrement, à chaque bond."],
   ["Genou qui rentre à la réception.",
    "Faire de petits pas au lieu de vrais bonds.",
    "Buste qui tourne dans tous les sens."],
   ['skaters', 'sauts du patineur', 'skater jumps', 'Skater Jumps'],
   ['Patineur (skater sans saut)', 'Fentes latérales au poids du corps', 'Pas chassés'], 'poly')
IMG('Sauts latéraux (skaters)', voir="Debout sur la jambe droite, jambe gauche croisée derrière, buste penché vers l'avant.",
    depart="Appui sur la jambe droite, genou fléchi.", arrivee="Réception sur la jambe gauche, un mètre plus loin sur le côté, jambe droite croisée derrière.",
    angle=_A, muscles="Quadriceps, grand fessier et moyen fessier en rouge vif, ischios en rouge clair.")

FC('Sauts groupés à la corde (pogo)',
   "De petits sauts pieds joints sur l'avant des pieds, au rythme de la corde à sauter mais sans corde. Ils préparent les chevilles et les mollets à la course et aux sauts.",
   ["Garde les pieds collés l'un à l'autre à chaque saut.",
    "Saute à peine, de 2 à 5 cm, mais très vite.",
    "Mains devant les hanches, comme si tu tenais une corde.",
    "Respire calmement, au rythme des sauts."],
   ["Sauter trop haut et perdre le rythme.",
    "Retomber sur les talons.",
    "Plier les genoux à chaque saut."],
   ['pogo', 'sauts pieds joints', 'pogo hops', 'Pogo Hops'],
   ['Corde à sauter', 'Mollets sautés (pogo jumps)', 'Mollets au poids du corps'], 'cardio')
IMG('Sauts groupés à la corde (pogo)', voir="Debout, pieds joints, mains devant les hanches comme pour tenir une corde imaginaire.",
    depart="Sur l'avant des pieds, talons décollés.", arrivee="En l'air à quelques centimètres du sol, pieds joints, chevilles tendues.",
    angle=_A, muscles="Mollets en rouge vif, ischios en rouge clair.")

FC('Sauts sur une jambe',
   "Des sauts enchaînés sur une seule jambe, sur place ou en avançant. Ils renforcent la cheville, le genou et l'équilibre, utiles pour la course et les sports.",
   ["Commence sur place, puis avance quand l'équilibre est bon.",
    "Atterris sur l'avant du pied, genou souple et aligné.",
    "Fais le même nombre de sauts de chaque côté.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Genou qui rentre à la réception.",
    "Bassin qui penche du côté de la jambe libre.",
    "Atterrir jambe tendue."],
   ['cloche-pied', 'sauts unipodaux', 'single leg hops', 'Single-Leg Hops'],
   ['Corde à sauter sur un pied', 'Fente bulgare au poids du corps', 'Pistol squat assisté'], 'poly', True)
IMG('Sauts sur une jambe', voir="Debout sur la jambe droite, jambe gauche pliée en arrière, bras en équilibre.",
    depart="Appui sur la jambe droite, genou fléchi.", arrivee="En l'air vers l'avant sur la jambe droite, prêt à se réceptionner.",
    angle=_A, muscles=_M)

FC('Sauts sur step (montées rapides)',
   "Des montées et descentes très rapides sur une marche basse, pieds alternés. Un travail de vitesse des appuis qui fait monter le cardio.",
   ["Prends une marche basse, de 15 à 20 cm.",
    "Pose tout le pied sur la marche à chaque appui.",
    "Garde les bras actifs, comme en course.",
    "Respire régulièrement, au rythme des appuis."],
   ["Marche trop haute : on ralentit et on trébuche.",
    "Ne poser que la pointe du pied.",
    "Regarder ses pieds en baissant la tête."],
   ['step jumps', 'montées rapides', 'appuis sur step', 'Step Jumps'],
   ["Montée d'escaliers (extérieur)", 'Step basique (montée-descente)', 'Montées de genoux (high knees)'], 'cardio')
IMG('Sauts sur step (montées rapides)', voir="Face à une marche basse de step, en tenue de sport, bras pliés comme en course.",
    depart="Pied droit posé sur la marche, pied gauche au sol.", arrivee="Pieds inversés en l'air : pied gauche sur la marche, pied droit au sol.",
    angle=_A, muscles=_M)

FC('Sauts de grenouille (frog jumps)',
   "Des sauts vers l'avant en partant d'un squat profond, mains près du sol. Ils travaillent dur les cuisses et les fessiers, et font vite monter le cardio.",
   ["Descends en squat profond, mains entre les pieds, avant chaque saut.",
    "Saute vers l'avant plutôt qu'en hauteur.",
    "Atterris directement dans le squat, genoux ouverts.",
    "Souffle à chaque saut, inspire en te replaçant."],
   ["Dos rond en bas.",
    "Genoux qui rentrent à la réception.",
    "Atterrir sur les talons."],
   ['frog jumps', 'sauts de grenouille', 'Frog Jumps'],
   ['Squat sauté', 'Burpees', 'Fentes sautées'], 'poly')
IMG('Sauts de grenouille (frog jumps)', voir="Squat profond, pieds écartés, pointes ouvertes, mains au sol entre les pieds.",
    depart="Accroupi au fond, mains au sol.", arrivee="En l'air vers l'avant, corps tendu, bras lancés devant.",
    angle=_A, muscles=_M)

FC('Bonds (bounding)',
   "De grandes foulées bondissantes, en passant d'une jambe sur l'autre. Ça développe la puissance de la foulée et la vitesse, pour la course et les sports.",
   ["Cherche la distance et le temps en l'air, pas la vitesse.",
    "Monte bien le genou de devant et pousse fort avec la jambe d'appui.",
    "Fais-le sur herbe ou sur piste, pas sur du béton au début.",
    "Respire régulièrement, comme en course."],
   ["Faire de simples pas de course.",
    "Atterrir sur le talon, jambe tendue devant.",
    "Buste penché en arrière."],
   ['bounding', 'bonds', 'foulées bondissantes', 'Bounding'],
   ['Sprints en côte', 'Fractionné court (sprints)', 'Fentes sautées'], 'poly')
IMG('Bonds (bounding)', voir="Sur une piste ou de l'herbe, grande foulée bondissante, bras opposés aux jambes.",
    depart="Poussée sur la jambe droite tendue derrière, genou gauche monté devant.", arrivee="En l'air, grande foulée, prêt à atterrir sur l'avant du pied gauche.",
    angle=_A, muscles=_M)

# --- Burpees ---------------------------------------------------------------------------------------------
_A = "Vue de profil, côté gauche, corps entier."
_M = "Quadriceps, pectoraux et deltoïdes avant en rouge vif, abdos, fessiers et triceps en rouge clair."

FC('Burpees',
   "Le mouvement complet : accroupi, planche, pompe, retour et saut. Il fait travailler tout le corps et monte très vite le cardio, sans matériel.",
   ["Pose les mains au sol à largeur d'épaules, juste devant les pieds.",
    "Garde le ventre serré en planche : les hanches ne s'affaissent pas.",
    "Trouve un rythme que tu tiens toute la série plutôt que de partir trop vite.",
    "Souffle en remontant et au saut, respire à chaque répétition."],
   ["Hanches qui tombent en planche.",
    "Pompe à moitié, poitrine loin du sol.",
    "Réception du saut jambes tendues."],
   ['burpee', 'burpees', 'Burpee'],
   ['Squat-poussée (squat thrust)', 'Sprint 4 temps (squat, planche, retour, saut)', 'Mountain climbers'], 'cardio')
IMG('Burpees', voir="Sans matériel, en tenue de sport, sur un tapis.",
    depart="En planche, poitrine au sol en bas de la pompe.", arrivee="En l'air, bras tendus au-dessus de la tête, corps droit.",
    angle=_A, muscles=_M)

FC('Burpees sans pompe',
   "Le burpee sans la pompe : tu passes en planche puis tu reviens tout de suite. Plus accessible, il permet de garder un rythme élevé.",
   ["En planche, marque un court arrêt bras tendus, corps gainé.",
    "Ramène les pieds tout près des mains pour te relever facilement.",
    "Parfait pour les séries longues ou quand les bras fatiguent.",
    "Respire régulièrement, souffle au moment du saut."],
   ["Dos creusé en planche.",
    "Pieds ramenés loin derrière les mains.",
    "Saut final oublié ou bâclé."],
   ['burpee sans pompe', 'no push-up burpee', 'No Push-Up Burpee'],
   ['Squat-poussée (squat thrust)', 'Jumping jacks', 'Mountain climbers'], 'cardio')
IMG('Burpees sans pompe', voir="Sans matériel, en tenue de sport, sur un tapis.",
    depart="En planche bras tendus, corps gainé.", arrivee="En l'air, bras tendus au-dessus de la tête.",
    angle=_A, muscles=_M)

FC('Burpees avec saut sur box',
   "Le burpee terminé par un saut sur une caisse placée devant toi. La réception sur la caisse remplace le saut sur place.",
   ["Place la caisse à un demi-pas devant tes mains.",
    "Redescends de la caisse en marchant pour protéger les tendons d'Achille.",
    "Prends une caisse plus basse quand la fatigue arrive.",
    "Souffle au saut, respire en redescendant de la caisse."],
   ["Caisse posée trop loin.",
    "Sauter vers le bas pour enchaîner plus vite.",
    "Atterrir sur le bord de la caisse."],
   ['burpee box jump', 'burpee caisse', 'Burpee Box Jump'],
   ['Saut sur box (box jump)', 'Squat sauté', 'Devil press (haltères, burpee + arraché)'], 'cardio')
IMG('Burpees avec saut sur box', voir="Caisse de saut d'environ 50 cm juste devant la personne.",
    depart="En planche devant la caisse, poitrine au sol.", arrivee="Debout sur la caisse, genoux légèrement fléchis.",
    angle=_A, muscles=_M)

FC('Burpees saut par-dessus la barre',
   "Le burpee face à une barre posée au sol, avec un saut pieds joints par-dessus à chaque répétition. Un classique des séances en circuit.",
   ["Allonge-toi parallèle à la barre, à une main d'écart.",
    "Saute par-dessus à deux pieds, sans enjamber.",
    "Fais demi-tour à la réception pour repartir de l'autre côté.",
    "Souffle au saut, respire en descendant au sol."],
   ["Toucher la barre avec les pieds.",
    "Enjamber la barre au lieu de sauter.",
    "Se placer trop près et se taper les tibias."],
   ['bar facing burpee', 'burpee par-dessus la barre', 'Bar-Facing Burpee'],
   ['Sauts latéraux par-dessus un obstacle', 'Squat-poussée (squat thrust)', 'Sprint 4 temps (squat, planche, retour, saut)'], 'cardio')
IMG('Burpees saut par-dessus la barre', voir="Barre chargée posée au sol, personne allongée parallèle à elle.",
    depart="Poitrine au sol, barre à côté des mains.", arrivee="En l'air pieds joints au-dessus de la barre.",
    angle=_A, muscles=_M)

FC('Burpees avec traction',
   "Le burpee sous une barre de traction : au saut, tu attrapes la barre et tu fais une traction. Le dos et les biceps s'ajoutent au travail de tout le corps.",
   ["Place-toi juste sous une barre que tu attrapes en sautant.",
    "Utilise l'élan du saut pour démarrer la traction.",
    "Redescends de la barre en pliant les genoux.",
    "Souffle en tirant, respire en redescendant au sol."],
   ["Barre trop haute à atteindre.",
    "Lâcher la barre en haut et retomber.",
    "Traction à moitié, menton sous la barre."],
   ['burpee pull-up', 'burpee traction', 'Burpee Pull-Up'],
   ['Tractions (pronation)', 'Tractions kipping', 'Squat-poussée (squat thrust)'], 'cardio')
IMG('Burpees avec traction', voir="Barre de traction au-dessus de la personne, à portée de saut.",
    depart="En planche sous la barre, poitrine au sol.", arrivee="Suspendu à la barre, menton au-dessus.",
    angle=_A, muscles="Quadriceps, pectoraux et deltoïdes avant en rouge vif, grand dorsal, biceps, abdos et fessiers en rouge clair.")

FC('Burpees sans saut (en marchant)',
   "Le burpee pas à pas : les pieds reculent puis reviennent un par un, sans saut. Doux pour les genoux, il convient aux débutants et à la maison.",
   ["Recule un pied puis l'autre, en gardant les hanches stables.",
    "Pose les mains sur un banc ou une chaise si descendre au sol est difficile.",
    "Termine debout en montant les bras au-dessus de la tête.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Dos rond en posant les mains.",
    "Hanches trop hautes en planche.",
    "Aller trop vite et perdre l'appui."],
   ['burpee marché', 'step back burpee', 'burpee débutant', 'Step-Back Burpee'],
   ['Gainage dynamique (planche-pompe, up-down)', 'Jumping jacks sans saut (pas latéraux)', 'Inchworm (chenille)'], 'cardio')
IMG('Burpees sans saut (en marchant)', voir="Sans matériel, sur un tapis, en tenue de sport.",
    depart="Mains au sol, un pied reculé, l'autre encore près des mains.", arrivee="Debout, bras levés au-dessus de la tête, sans saut.",
    angle=_A, muscles=_M)

FC('Sprawl (burpee sans saut final)',
   "Tu lances les jambes en arrière, hanches près du sol, puis tu te relèves vite. Le geste vient de la lutte, pour éviter d'être attrapé aux jambes.",
   ["Lance les jambes en arrière en les écartant un peu, hanches basses.",
    "Relève-toi tout de suite en position de garde.",
    "Garde la tête haute, regard devant.",
    "Souffle en lançant les jambes, inspire en te relevant."],
   ["Rester en appui sur les genoux.",
    "Dos très cambré qui tire sur le bas du dos.",
    "Se relever lentement."],
   ['sprawl', 'sprawls', 'Sprawl'],
   ['Squat-poussée (squat thrust)', 'Mountain climbers', 'Shadow boxing'], 'cardio')
IMG('Sprawl (burpee sans saut final)', voir="Sans matériel, sur un tapis, en tenue de sport.",
    depart="Debout en garde, genoux fléchis, mains devant.", arrivee="Jambes lancées en arrière, hanches près du sol, mains au sol.",
    angle=_A, muscles=_M)

# --- Sit-ups ---------------------------------------------------------------------------------------------
_A = "Vue de profil, côté gauche, corps entier."
_M = "Grand droit de l'abdomen en rouge vif, obliques en rouge clair."

FC('Sit-up',
   "Le relevé de buste complet, du sol jusqu'à la position assise. Plus ample que le crunch, il fait aussi travailler les fléchisseurs de hanche.",
   ["Enroule le dos vertèbre par vertèbre, menton rentré.",
    "Croise les bras sur la poitrine plutôt que derrière la nuque.",
    "Si tes pieds décollent, cale-les sous un meuble.",
    "Souffle en montant, inspire en redescendant."],
   ["Tirer sur la nuque avec les mains.",
    "Se laisser tomber en arrière.",
    "Monter d'un coup de reins, dos plat."],
   ['sit up', 'relevé de buste', 'redressement assis', 'Sit-Up'],
   ['Crunch au sol', 'Crunch inversé', 'Relevé de jambes suspendu (barre)'], 'iso')
IMG('Sit-up', voir="Allongé sur un tapis, genoux pliés, pieds à plat, bras croisés sur la poitrine.",
    depart="Dos au sol, tête juste décollée.", arrivee="Assis, buste vertical, dos enroulé.", angle=_A, muscles=_M)

FC('Jackknife (couteau suisse)',
   "Allongé, bras derrière la tête, tu montes en même temps les jambes tendues et le buste pour te replier. Plus dur que le sit-up, il fait travailler tout le ventre.",
   ["Monte bras et jambes en même temps, en un seul mouvement.",
    "Vise les tibias avec les mains, sans forcer pour toucher les pieds.",
    "Plie un peu les genoux si le bas du dos se creuse.",
    "Souffle en te repliant, inspire en revenant."],
   ["Lancer les bras pour s'aider.",
    "Laisser retomber jambes et buste d'un coup.",
    "Bas du dos creusé au départ."],
   ['jackknife', 'couteau suisse', 'couteau', 'Jackknife Sit-Up'],
   ['Relevé de jambes suspendu (barre)', 'Gainage creux (hollow hold)', 'Crunch inversé'], 'iso')
IMG('Jackknife (couteau suisse)', voir="Allongé sur le dos sur un tapis, jambes tendues, bras tendus derrière la tête.",
    depart="Corps allongé, bras et jambes juste décollés du sol.", arrivee="Jambes et buste montés, mains au niveau des tibias.", angle=_A, muscles=_M)

FC('Sit-up lesté (disque)',
   "Le sit-up avec un disque tenu contre la poitrine. La charge rend chaque répétition plus dure, pour progresser en force.",
   ["Serre le disque contre le sternum, bras croisés dessus.",
    "Commence avec 5 kg : la difficulté monte vite.",
    "Tenir le disque bras tendus au-dessus de la poitrine rend l'exercice plus dur.",
    "Souffle en montant, inspire en redescendant."],
   ["Lancer le disque vers l'avant.",
    "Monter d'un bloc, dos plat.",
    "Pieds qui décollent."],
   ['sit up lesté', 'sit up disque', 'weighted sit-up', 'Weighted Sit-Up'],
   ['Crunch lesté (disque)', 'Crunch à la poulie haute (à genoux)', 'Russian twist lesté (disque ou médecine-ball)'], 'iso')
IMG('Sit-up lesté (disque)', voir="Allongé, genoux pliés, pieds calés, disque serré contre la poitrine.",
    depart="Dos au sol, disque sur le sternum.", arrivee="Assis, buste vertical, disque toujours contre la poitrine.", angle=_A, muscles=_M)

FC('Sit-up décliné',
   "Le sit-up sur un banc incliné tête en bas, pieds coincés sous les boudins. La pente augmente l'amplitude et la difficulté.",
   ["Commence avec une pente faible, puis augmente-la quand tu fais 15 répétitions.",
    "Descends jusqu'à frôler le banc avec le dos, sans t'y reposer.",
    "Bloque bien les pieds sous les boudins avant de commencer.",
    "Souffle en montant, inspire en redescendant."],
   ["Se laisser tomber sur le banc.",
    "Tirer sur la nuque.",
    "Pente trop forte dès le début."],
   ['sit up décliné', 'abdos banc décliné', 'decline sit-up', 'Decline Sit-Up'],
   ['Crunch décliné', 'Relevé de jambes à la chaise romaine', 'Roue abdominale à genoux'], 'iso')
IMG('Sit-up décliné', voir="Banc décliné, pieds coincés sous les boudins, tête plus basse que les hanches, bras croisés.",
    depart="Dos presque contre le banc.", arrivee="Buste remonté jusqu'aux cuisses.", angle=_A, muscles=_M)

FC('Sit-up papillon',
   "Le sit-up avec les plantes des pieds collées et les genoux ouverts. Les fléchisseurs de hanche aident moins, les abdos font davantage le travail.",
   ["Colle les pieds près des fesses, genoux qui tombent sur les côtés.",
    "Pars bras tendus au-dessus de la tête et va toucher tes pieds en haut.",
    "Une serviette roulée sous le bas du dos donne plus d'amplitude.",
    "Souffle en montant, inspire en redescendant."],
   ["Pieds qui se décollent l'un de l'autre.",
    "Lancer les bras pour monter.",
    "Rester dos plat sans enrouler."],
   ['sit up papillon', 'sit-up pieds joints', 'butterfly sit-up', 'Butterfly Sit-Up'],
   ['Crunch papillon (pieds joints)', 'Crunch au sol', 'Gainage creux (hollow hold)'], 'iso')
IMG('Sit-up papillon', voir="Allongé sur un tapis, plantes des pieds collées, genoux ouverts, bras tendus derrière la tête.",
    depart="Dos et bras au sol.", arrivee="Assis, mains qui touchent les pieds devant soi.", angle=_A, muscles=_M)

FC('Relevé de buste en V alterné',
   "Allongé, tu montes une jambe tendue et le buste pour toucher ce pied avec la main opposée, puis tu changes. Plus facile que le V-up, il ajoute une rotation pour les obliques.",
   ["Garde la jambe qui reste au sol tendue et légèrement décollée.",
    "Tourne le buste vers la jambe qui monte.",
    "Alterne à un rythme lent, sans élan.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier la jambe qui monte.",
    "Lancer le bras pour atteindre le pied.",
    "Creuser le bas du dos."],
   ['V-up alterné', 'single leg V-up', 'alternating V-up', 'Alternating V-Up'],
   ['Crunch croisé (coude-genou)', 'Crunch bicyclette', 'Toucher des orteils (toe touches)'], 'iso')
IMG('Relevé de buste en V alterné', voir="Allongé sur le dos sur un tapis, jambes tendues, bras tendus derrière la tête.",
    depart="Corps allongé, bras et jambes au sol.", arrivee="Jambe droite tendue montée, main gauche qui touche le pied droit.", angle=_A, muscles=_M)

FC('Sit-up avec lancer (médecine-ball)',
   "Le sit-up avec un médecine-ball lancé contre un mur ou à un partenaire en haut du mouvement. L'effort devient explosif, comme dans les sports de lancer et de combat.",
   ["Lance le ballon depuis la poitrine au moment où tu arrives assis.",
    "Rattrape-le bras souples, puis redescends en contrôlant.",
    "Commence avec un ballon de 3 à 4 kg.",
    "Souffle fort au lancer, inspire en redescendant."],
   ["Ballon trop lourd qui tire le dos en arrière.",
    "Se laisser tomber en rattrapant.",
    "Lancer seulement avec les bras."],
   ['sit up lancer', 'sit up throw', 'medicine ball sit-up throw', 'Medicine Ball Sit-Up Throw'],
   ['Lancer de médecine-ball à la poitrine', 'Slam ball (au sol)', 'Russian twist lesté (disque ou médecine-ball)'], 'poly')
IMG('Sit-up avec lancer (médecine-ball)', voir="Allongé, genoux pliés, face à un mur, médecine-ball tenu contre la poitrine.",
    depart="Dos au sol, ballon sur la poitrine.", arrivee="Assis, bras tendus vers le mur, ballon qui vient d'être lancé.", angle=_A, muscles=_M)

FC('V-up (relevé jambes et buste)',
   "Bras et jambes tendus montent ensemble jusqu'à se toucher, en équilibre sur les fesses. L'un des exercices d'abdos au sol les plus complets, mais exigeant.",
   ["Touche le bout des pieds en haut, corps en forme de V.",
    "Serre le ventre avant de décoller, bas du dos collé au sol.",
    "Si c'est trop dur, commence par la version alternée.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier les genoux à chaque répétition.",
    "Retomber à plat d'un coup.",
    "Lancer les bras."],
   ['V-up', 'V up', 'relevé en V', 'V-Up'],
   ['Relevé de jambes suspendu (barre)', 'Gainage creux (hollow hold)', 'Posture du bateau (boat pose)'], 'iso')
IMG('V-up (relevé jambes et buste)', voir="Allongé sur le dos sur un tapis, jambes tendues, bras tendus derrière la tête.",
    depart="Corps allongé, bras et jambes juste décollés.", arrivee="En équilibre sur les fesses, mains qui touchent les pieds, corps en V.", angle=_A, muscles=_M)

# --- Dragon flag -----------------------------------------------------------------------------------------
_A = "Vue de profil, côté gauche, corps entier."
_M = "Grand droit de l'abdomen en rouge vif, obliques et grand dorsal en rouge clair."

FC('Dragon flag',
   "Allongé sur un banc, mains agrippées derrière la tête, tu lèves tout le corps droit en appui sur le haut du dos. Un exercice très avancé, pour des abdos et un dos déjà solides.",
   ["Le poids repose sur le haut du dos, jamais sur la nuque.",
    "Garde le corps droit comme une planche, des épaules aux pieds.",
    "Redescends très lentement, en quatre ou cinq secondes.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier les hanches pendant la descente.",
    "Se cambrer en bas.",
    "Mettre le poids sur la nuque."],
   ['dragon flag', 'drapeau du dragon', 'Dragon Flag'],
   ['Relevé de jambes suspendu (barre)', 'Roue abdominale debout', 'Gainage creux (hollow hold)'], 'iso')
IMG('Dragon flag', voir="Allongé sur un banc plat, mains agrippées au banc derrière la tête, corps gainé.",
    depart="Corps à la verticale, appui sur le haut du dos, pieds vers le plafond.", arrivee="Corps droit, descendu presque à l'horizontale juste au-dessus du banc.",
    angle=_A, muscles=_M)

FC('Dragon flag jambes pliées (tuck)',
   "La version plus facile : les genoux restent pliés vers la poitrine. Les jambes pliées pèsent moins, c'est la première étape vers le dragon flag.",
   ["Garde le même angle aux genoux de la montée jusqu'à la descente.",
    "Ouvre un peu les genoux quand ça devient facile, pour te rapprocher de la version complète.",
    "Le bassin reste haut, aligné avec le buste.",
    "Souffle en montant, inspire en redescendant."],
   ["Bassin qui tombe vers le banc.",
    "Genoux qui se replient sur la poitrine en descendant.",
    "Prendre de l'élan."],
   ['tuck dragon flag', 'dragon flag groupé', 'Tuck Dragon Flag'],
   ['Relevé de genoux suspendu (barre)', 'Front lever groupé (tuck)', 'Hollow rock'], 'iso')
IMG('Dragon flag jambes pliées (tuck)', voir="Allongé sur un banc plat, mains agrippées derrière la tête, genoux pliés.",
    depart="Bassin levé, appui sur le haut du dos, genoux au-dessus du visage.", arrivee="Corps descendu, bassin aligné avec le buste, genoux toujours pliés.",
    angle=_A, muscles=_M)

FC('Dragon flag négatif',
   "Tu ne fais que la descente du dragon flag, la plus lente possible, puis tu remontes comme tu peux. La meilleure façon de gagner la force pour le mouvement complet.",
   ["Monte en position haute avec un élan ou les genoux pliés.",
    "Compte au moins cinq secondes de descente.",
    "Arrête la descente dès que les hanches se plient.",
    "Inspire en haut, souffle doucement pendant la descente."],
   ["Descente rapide, en chute libre.",
    "Corps cassé aux hanches.",
    "Enchaîner trop de répétitions et perdre la forme."],
   ['dragon flag négatif', 'negative dragon flag', 'Negative Dragon Flag'],
   ['Roue abdominale à genoux', 'Gainage creux (hollow hold)', 'Relevé de jambes à la chaise romaine'], 'iso')
IMG('Dragon flag négatif', voir="Allongé sur un banc plat, mains agrippées derrière la tête, corps tendu.",
    depart="Corps à la verticale au-dessus des épaules.", arrivee="Corps droit à mi-descente, freiné, jambes tendues.",
    angle=_A, muscles=_M)

# --- Turkish get-up --------------------------------------------------------------------------------------
_A = "Vue de trois quarts avant, corps entier."
_M = "Deltoïde avant, abdos et grand fessier en rouge vif, obliques, coiffe des rotateurs et quadriceps en rouge clair."

FC('Turkish get-up (kettlebell)',
   "Un relevé complet du sol jusqu'à debout, puis retour, avec une kettlebell tenue bras tendu au-dessus de toi. Il renforce l'épaule, le gainage et la coordination.",
   ["Apprends d'abord chaque étape sans charge, une chaussure posée sur le poing.",
    "Le bras chargé reste vertical, poignet droit, tout le long.",
    "Avance étape par étape, sans te presser.",
    "Respire calmement à chaque étape, sans bloquer l'air longtemps."],
   ["Plier le coude qui tient la charge.",
    "Quitter la charge des yeux pendant le relevé.",
    "Enchaîner les étapes trop vite."],
   ['TGU', 'turkish get up', 'relevé turc', 'get-up', 'Kettlebell Turkish Get-Up'],
   ['Marche serveur (charge au-dessus de la tête)', 'Développé épaules unilatéral (kettlebell)', 'Gainage latéral'], 'poly', True)
IMG('Turkish get-up (kettlebell)', voir="Kettlebell tenue bras tendu au-dessus de l'épaule, poignet droit, regard sur la charge.",
    depart="Allongé sur le dos, jambe du côté chargé pliée, l'autre tendue au sol.", arrivee="Debout, pieds parallèles, bras chargé tendu à la verticale.",
    angle=_A, muscles=_M)

FC('Windmill (kettlebell)',
   "Debout, une kettlebell bras tendu au-dessus de la tête, tu descends l'autre main vers le pied en poussant la hanche sur le côté. Il travaille les obliques et la stabilité de l'épaule.",
   ["Tourne les pieds d'environ 45° vers le côté opposé à la charge.",
    "Pousse la hanche du côté chargé vers l'extérieur avant de descendre.",
    "Descends seulement tant que le dos reste long.",
    "Inspire en descendant, souffle en remontant."],
   ["Plier le bras qui tient la charge.",
    "Arrondir le dos pour aller plus bas.",
    "Quitter la charge des yeux."],
   ['windmill', 'moulin à vent', 'Kettlebell Windmill'],
   ['Flexion latérale (kettlebell)', 'Gainage latéral', 'Marche serveur (charge au-dessus de la tête)'], 'poly', True)
IMG('Windmill (kettlebell)', voir="Debout, kettlebell bras tendu au-dessus de la tête, pieds tournés à 45°, regard sur la charge.",
    depart="Debout droit, bras chargé vertical, autre bras le long de la cuisse.", arrivee="Buste penché sur le côté, main libre près du pied, bras chargé toujours vertical.",
    angle=_A, muscles="Obliques et deltoïde avant en rouge vif, ischios et grand fessier en rouge clair.")

FC("Demi turkish get-up (jusqu'à la main)",
   "La première moitié du relevé turc : du sol jusqu'à l'appui sur la main, puis retour. Plus court, il permet de travailler l'épaule et le gainage avec plus de répétitions.",
   ["Pousse avec le talon de la jambe pliée pour rouler sur le coude.",
    "Passe du coude à la main en gardant la poitrine ouverte.",
    "Fais toutes les répétitions d'un côté, puis change.",
    "Souffle en te relevant sur le coude, inspire en redescendant."],
   ["Monter sur le coude en tirant le bras chargé vers l'avant.",
    "Épaule chargée qui remonte vers l'oreille.",
    "Main d'appui posée trop près du corps."],
   ['demi TGU', 'half get-up', 'Half Turkish Get-Up'],
   ['Gainage latéral', 'Marche serveur (charge au-dessus de la tête)', 'Dead bug lesté'], 'poly', True)
IMG("Demi turkish get-up (jusqu'à la main)", voir="Kettlebell tenue bras tendu au-dessus de l'épaule, regard sur la charge.",
    depart="Allongé sur le dos, jambe du côté chargé pliée, l'autre tendue.", arrivee="Assis en appui sur la main libre, bras chargé tendu à la verticale.",
    angle=_A, muscles=_M)

FC('Turkish get-up (haltère)',
   "Le relevé turc avec un haltère au lieu d'une kettlebell. La charge est centrée dans la main, plus facile à garder stable pour débuter.",
   ["Tiens l'haltère par le milieu de la poignée, bien serré.",
    "Garde l'haltère parallèle aux épaules pour qu'il ne bascule pas.",
    "Choisis un haltère léger : le relevé est long.",
    "Respire lentement à chaque position, sans retenir ton souffle."],
   ["Laisser l'haltère pencher d'un côté.",
    "Plier le coude chargé.",
    "Se relever en tirant sur la main d'appui, sans gainage."],
   ['TGU haltère', 'relevé turc haltère', 'Dumbbell Turkish Get-Up'],
   ['Marche serveur (charge au-dessus de la tête)', 'Développé épaules unilatéral (haltère)', 'Gainage latéral'], 'poly', True)
IMG('Turkish get-up (haltère)', voir="Haltère tenu bras tendu au-dessus de l'épaule, parallèle aux épaules, regard sur la charge.",
    depart="Allongé sur le dos, jambe du côté chargé pliée, l'autre tendue au sol.", arrivee="Debout, bras chargé tendu à la verticale.",
    angle=_A, muscles=_M)

# --- Cou -------------------------------------------------------------------------------------------------
_A = "Vue de trois quarts avant, buste et tête."

FC('Extension du cou couché (lestée)',
   "Allongé sur le ventre sur un banc, la tête dépasse et tu la relèves avec un disque posé à l'arrière. Il renforce l'arrière du cou, utile pour les sports de contact.",
   ["Pose une serviette pliée entre le disque et la tête.",
    "Commence avec 2,5 kg : le cou progresse lentement.",
    "Monte la tête juste jusqu'à l'alignement avec le dos, pas plus.",
    "Souffle en relevant la tête, inspire en la baissant."],
   ["Faire des mouvements rapides ou saccadés.",
    "Renverser la tête très loin en arrière.",
    "Charge trop lourde dès le début."],
   ['extension nuque', 'cou arrière', 'neck extension', 'Weighted Lying Neck Extension'],
   ['Shrug (haltères)', 'Face pull (poulie, corde)', 'Marche du fermier (haltères)'], 'iso')
IMG('Extension du cou couché (lestée)', voir="Allongé sur le ventre sur un banc plat, tête et cou dépassant, disque sur une serviette derrière la tête.",
    depart="Tête baissée vers le sol, menton vers la poitrine.", arrivee="Tête relevée dans l'alignement du dos.",
    angle=_A, muscles="Muscles de l'arrière du cou et haut des trapèzes en rouge vif.")

FC('Flexion du cou couché (lestée)',
   "Allongé sur le dos, la tête dépasse du banc et tu la relèves menton vers la poitrine, un disque sur le front. Il renforce l'avant du cou, souvent oublié.",
   ["Tiens le disque à deux mains sur le front, une serviette dessous.",
    "Rentre d'abord le menton, puis enroule la tête vers la poitrine.",
    "Redescends seulement jusqu'à l'alignement avec le corps.",
    "Souffle en montant la tête, inspire en redescendant."],
   ["Laisser la tête tomber en arrière en bas.",
    "Pousser sur le disque avec les mains.",
    "Aller vite."],
   ['flexion du cou', 'cou avant', 'neck flexion', 'Weighted Lying Neck Flexion'],
   ['Shrug (haltères)', 'Face pull (poulie, corde)'], 'iso')
IMG('Flexion du cou couché (lestée)', voir="Allongé sur le dos sur un banc plat, tête dépassant du bout, disque tenu sur le front avec une serviette.",
    depart="Tête dans l'alignement du corps.", arrivee="Menton rentré vers la poitrine, tête relevée.",
    angle=_A, muscles="Muscles de l'avant du cou en rouge vif, haut des trapèzes en rouge clair.")

FC('Flexion latérale du cou (élastique)',
   "Debout, un élastique tenu sur le côté de la tête, tu penches l'oreille vers l'épaule opposée. Il renforce les côtés du cou, à faire léger et lentement.",
   ["Passe l'élastique sur une serviette ou un bandeau placé sur la tempe.",
    "Garde les épaules basses et immobiles.",
    "Fais des séries de 15 à 20, sans forcer.",
    "Souffle en penchant la tête, inspire en revenant."],
   ["Hausser l'épaule pour aider.",
    "Tourner la tête au lieu de la pencher.",
    "Élastique trop dur."],
   ['flexion latérale cou', 'cou côté', 'lateral neck flexion', 'Band Lateral Neck Flexion'],
   ['Shrug (élastique)', 'Face pull (élastique)'], 'iso', True)
IMG('Flexion latérale du cou (élastique)', voir="Debout, élastique passé autour de la tête au-dessus de l'oreille droite, tenu de la main droite sur le côté.",
    depart="Tête droite, élastique tendu sur le côté.", arrivee="Oreille gauche penchée vers l'épaule gauche, épaules immobiles.",
    angle=_A, muscles="Muscles du côté du cou en rouge vif, haut des trapèzes en rouge clair.")

FC('Harnais de cou (extension)',
   "Un harnais posé sur la tête porte une charge suspendue, buste penché en avant. Tu relèves la tête : la façon la plus simple de charger l'arrière du cou.",
   ["Pose les mains sur les cuisses ou un banc pour soutenir le buste.",
    "Pose la charge au sol entre les séries, sans la lâcher d'un coup.",
    "Descends la tête lentement, sans te laisser pendre au harnais.",
    "Souffle en relevant la tête, inspire en la baissant."],
   ["Faire balancer la charge.",
    "Renverser la tête trop loin.",
    "Charger lourd sans échauffement."],
   ['harnais cou', 'neck harness', 'Neck Harness Extension'],
   ['Shrug (barre)', 'Face pull (poulie, corde)', 'Marche du fermier (haltères)'], 'iso')
IMG('Harnais de cou (extension)', voir="Assis au bout d'un banc, buste penché, mains sur les cuisses, harnais sur la tête avec un disque suspendu.",
    depart="Tête baissée, menton vers la poitrine, disque près du sol.", arrivee="Tête relevée dans l'alignement du dos.",
    angle=_A, muscles="Muscles de l'arrière du cou et haut des trapèzes en rouge vif.")

FC('Isométrie du cou (main contre la tête)',
   "Tu pousses la tête contre ta main sans bouger, devant, derrière et sur les côtés. Sans matériel, c'est la façon la plus sûre de commencer à renforcer le cou.",
   ["Pousse doucement jusqu'à environ la moitié de ta force.",
    "Tiens 10 à 15 secondes dans chaque direction.",
    "La tête reste droite : c'est la main qui résiste.",
    "Respire normalement pendant la poussée, sans bloquer l'air."],
   ["Pousser d'un coup sec.",
    "Laisser la tête bouger.",
    "Bloquer la respiration."],
   ['isométrie cou', 'gainage du cou', 'neck isometric', 'Neck Isometric Hold'],
   ['Shrug (haltères)', 'Face pull (élastique)'], 'tenue')
IMG('Isométrie du cou (main contre la tête)', voir="Assis droit sur un banc, une main à plat sur le front.",
    depart="Tête droite, main posée sans pousser.", arrivee="Tête qui pousse contre la main sans bouger, cou contracté.",
    angle=_A, muscles="Muscles du cou en rouge vif, haut des trapèzes en rouge clair.")

# --- Étirements ------------------------------------------------------------------------------------------
_A = "Vue de trois quarts avant, corps entier."

FC('Étirement des fessiers (figure 4 / pigeon)',
   "Un étirement des fessiers, en figure 4 allongé sur le dos ou en pigeon au sol. Il soulage aussi le bas du dos après les squats et les longues heures assis.",
   ["Allongé, croise la cheville sur le genou opposé et tire la cuisse du dessous vers toi.",
    "En pigeon, garde le bassin face au sol, sans basculer sur le côté.",
    "Si le genou tire, reste en figure 4 sur le dos : c'est plus doux.",
    "Respire lentement et relâche un peu plus à chaque expiration."],
   ["Forcer sur le genou.",
    "Faire des à-coups pour aller plus loin.",
    "Laisser le bassin tourner."],
   ['pigeon', 'figure 4', 'étirement fessier', 'figure four stretch', 'Pigeon Stretch'],
   ['Rotation de hanches 90/90', 'Plus grand étirement du monde', 'Cercles de hanches'], 'mobilite', True)
IMG('Étirement des fessiers (figure 4 / pigeon)', voir="Allongé sur le dos sur un tapis, cheville droite posée sur le genou gauche.",
    depart="Pied gauche au sol, genou gauche plié, jambes en forme de 4.", arrivee="Mains derrière la cuisse gauche, jambes ramenées vers la poitrine.",
    angle=_A, muscles="Grand fessier droit en rouge vif.")

FC('Cobra',
   "Allongé sur le ventre, tu redresses le buste sur les mains en gardant le bassin au sol. Il étire les abdos et mobilise le bas du dos.",
   ["Garde les coudes un peu pliés et les épaules loin des oreilles.",
    "Le bassin reste collé au sol : monte seulement jusqu'où le dos est à l'aise.",
    "Pousse le pubis vers le sol pour allonger le bas du dos.",
    "Inspire en montant, respire lentement une fois en haut."],
   ["Décoller les hanches du sol.",
    "Rentrer la tête dans les épaules.",
    "Forcer si le bas du dos pince."],
   ['cobra', 'bhujangasana', 'cobra stretch', 'Cobra Stretch'],
   ['Chat-vache (cat-cow)', 'Salutation au soleil', 'Ouvertures thoraciques à quatre pattes'], 'mobilite')
IMG('Cobra', voir="Allongé sur le ventre sur un tapis, mains au sol sous les épaules, dessus des pieds au sol.",
    depart="Front et poitrine au sol, coudes pliés.", arrivee="Buste redressé, coudes légèrement pliés, bassin au sol.",
    angle=_A, muscles="Abdos en rouge vif.")

FC('Étirement des ischios (assis ou debout)',
   "Un étirement de l'arrière des cuisses, assis jambes tendues ou debout talon posé sur un support. Utile après la course, le foot et les soulevés de terre.",
   ["Penche-toi en basculant le bassin, dos long, sans l'arrondir.",
    "Garde le genou très légèrement fléchi si ça tire derrière le genou.",
    "Debout, tire la pointe du pied vers toi pour étirer aussi le mollet.",
    "Respire lentement et descends un peu plus à chaque expiration."],
   ["Arrondir le dos pour toucher les pieds.",
    "Faire des rebonds.",
    "Bloquer le genou en extension forcée."],
   ['étirement ischios', 'étirement arrière cuisse', 'hamstring stretch', 'Hamstring Stretch'],
   ['Balancements de jambes avant-arrière', 'Inchworm (chenille)', 'Plus grand étirement du monde'], 'mobilite')
IMG('Étirement des ischios (assis ou debout)', voir="Assis au sol sur un tapis, jambes tendues serrées devant soi.",
    depart="Buste droit, mains sur les cuisses.", arrivee="Buste penché en avant dos long, mains vers les chevilles.",
    angle=_A, muscles="Ischios en rouge vif.")

FC('Étirement des pectoraux (contre un mur)',
   "Avant-bras contre un mur ou un cadre de porte, tu tournes le buste à l'opposé pour ouvrir la poitrine. Il soulage les épaules enroulées par le travail assis.",
   ["Place le coude à hauteur d'épaule, avant-bras collé au mur.",
    "Monte le coude un peu plus haut pour étirer le bas des pectoraux.",
    "Avance doucement le pied du même côté pour accentuer.",
    "Respire calmement, 20 à 40 secondes par côté."],
   ["Forcer jusqu'à la douleur dans l'épaule.",
    "Cambrer le dos pour ouvrir plus.",
    "Hausser l'épaule."],
   ['étirement pecs', 'étirement pectoraux porte', 'doorway stretch', 'Doorway Chest Stretch'],
   ["Passage de bâton (dislocations d'épaules)", 'Ouvertures thoraciques à quatre pattes', 'Glissements au mur (wall slides)'], 'mobilite', True)
IMG('Étirement des pectoraux (contre un mur)', voir="Debout de profil à un mur, avant-bras droit collé au mur, coude à hauteur d'épaule.",
    depart="Corps parallèle au mur, avant-bras posé.", arrivee="Buste tourné vers la gauche, poitrine droite étirée.",
    angle=_A, muscles="Pectoraux et deltoïde avant droits en rouge vif.")

FC('Rouleau de massage (foam roller)',
   "Tu roules lentement les muscles sur un rouleau de mousse, avec ton poids. Il détend les muscles avant ou après la séance et diminue la sensation de raideur.",
   ["Roule lentement, environ un centimètre par seconde.",
    "Reste 20 à 30 secondes sur une zone sensible, sans écraser.",
    "Évite de rouler sur le bas du dos et sur les articulations.",
    "Respire lentement pour laisser le muscle se relâcher."],
   ["Rouler très vite d'un bout à l'autre.",
    "Appuyer jusqu'à une douleur vive.",
    "Rouler sur le genou ou la colonne."],
   ['foam roller', 'rouleau de massage', 'auto-massage', 'rouleau', 'Foam Rolling'],
   ['Balancements de jambes avant-arrière', 'Squat profond tenu (deep squat hold)', 'Plus grand étirement du monde'], 'mobilite')
IMG('Rouleau de massage (foam roller)', voir="Assis au sol, rouleau de mousse sous l'arrière des cuisses, mains au sol derrière soi.",
    depart="Rouleau sous le haut des ischios.", arrivee="Rouleau près des genoux, après avoir roulé vers le bas.",
    angle=_A, muscles="Ischios, quadriceps et mollets en rouge vif.")

FC('Étirement des mollets (contre un mur)',
   "Mains contre un mur, une jambe tendue en arrière, talon au sol. Il étire le mollet, utile après la course, la corde à sauter et les séries de mollets.",
   ["Garde le pied arrière bien droit, orteils vers le mur.",
    "Plie ensuite le genou arrière pour étirer le bas du mollet.",
    "Pousse le talon dans le sol, sans le décoller.",
    "Respire calmement, 30 secondes par jambe."],
   ["Talon qui décolle.",
    "Pied arrière tourné vers l'extérieur.",
    "Cambrer le dos en poussant le mur."],
   ['étirement mollet', 'calf stretch', 'Wall Calf Stretch'],
   ['Cercles de chevilles', 'Squat profond tenu (deep squat hold)', 'Inchworm (chenille)'], 'mobilite', True)
IMG('Étirement des mollets (contre un mur)', voir="Face à un mur, mains dessus, jambe gauche pliée devant, jambe droite tendue derrière.",
    depart="Pieds l'un devant l'autre, talons au sol.", arrivee="Bassin avancé vers le mur, talon droit au sol, mollet droit étiré.",
    angle=_A, muscles="Mollet droit en rouge vif.")

FC('Étirement des triceps (main dans le dos)',
   "Un bras plié derrière la tête, l'autre main pousse doucement le coude vers le bas. Il étire le triceps et l'arrière de l'épaule.",
   ["Garde la tête droite, sans la pencher vers l'avant.",
    "Tire le coude vers l'arrière de la tête, pas sur le côté.",
    "Une serviette tenue derrière le dos aide si l'épaule est raide.",
    "Respire lentement, 20 à 30 secondes par bras."],
   ["Cambrer le bas du dos.",
    "Tirer fort sur le coude.",
    "Pencher la tête en avant."],
   ['étirement triceps', 'triceps stretch', 'Overhead Triceps Stretch'],
   ["Passage de bâton (dislocations d'épaules)", 'Cercles de bras', 'Glissements au mur (wall slides)'], 'mobilite', True)
IMG('Étirement des triceps (main dans le dos)', voir="Debout, bras droit plié derrière la tête, main gauche sur le coude droit.",
    depart="Coude droit pointé vers le plafond, main droite entre les omoplates.", arrivee="Main gauche qui pousse doucement le coude droit vers l'arrière.",
    angle=_A, muscles="Triceps droit en rouge vif.")

FC("Posture de l'enfant",
   "À genoux, fesses sur les talons, tu allonges les bras devant et poses le front au sol. Une position de repos qui étire le dos et les dorsaux.",
   ["Écarte les genoux pour laisser de la place au ventre.",
    "Allonge les mains loin devant pour étirer les dorsaux.",
    "Glisse un coussin sous les fesses si les genoux tirent.",
    "Respire dans le dos, en sentant les côtes s'ouvrir."],
   ["Garder les épaules crispées.",
    "Forcer les fesses vers les talons malgré une douleur aux genoux."],
   ["posture de l'enfant", 'balasana', "child's pose", "Child's Pose"],
   ['Chat-vache (cat-cow)', 'Ouvertures thoraciques à quatre pattes', 'Salutation au soleil'], 'mobilite')
IMG("Posture de l'enfant", voir="À genoux sur un tapis, genoux écartés, gros orteils qui se touchent.",
    depart="À quatre pattes, mains sous les épaules.", arrivee="Fesses sur les talons, bras tendus loin devant, front au sol.",
    angle=_A, muscles="Muscles du bas du dos et grand dorsal en rouge vif.")

FC('Chien tête en bas',
   "Mains et pieds au sol, bassin levé haut, le corps forme un V à l'envers. Il étire en même temps l'arrière des jambes, les mollets et le dos.",
   ["Pousse le bassin vers le haut et l'arrière, dos long.",
    "Plie les genoux si le dos s'arrondit : le dos droit passe avant les talons au sol.",
    "Écarte les doigts et pousse le sol avec toute la main.",
    "Respire lentement par le nez, cinq à huit respirations."],
   ["Dos rond.",
    "Épaules qui remontent vers les oreilles.",
    "Tout le poids sur les poignets."],
   ['chien tête en bas', 'adho mukha svanasana', 'downward dog', 'down dog', 'Downward Dog'],
   ['Inchworm (chenille)', 'Salutation au soleil', 'Plus grand étirement du monde'], 'mobilite')
IMG('Chien tête en bas', voir="Sur un tapis, mains à largeur d'épaules, pieds à largeur de hanches.",
    depart="À quatre pattes, orteils retournés.", arrivee="Bassin levé haut, bras et jambes tendus, corps en V inversé, talons vers le sol.",
    angle=_A, muscles="Ischios, mollets et grand dorsal en rouge vif.")

FC('Étirement des épaules (bras croisé)',
   "Un bras passe devant la poitrine, l'autre main le tire vers toi. Il étire l'arrière de l'épaule, souvent raide quand on tire beaucoup.",
   ["Tire au-dessus du coude, pas sur l'articulation.",
    "Garde l'épaule basse et loin de l'oreille.",
    "Le buste reste face à l'avant, sans tourner avec le bras.",
    "Respire calmement, 20 à 30 secondes par bras."],
   ["Tourner le buste avec le bras.",
    "Hausser l'épaule.",
    "Tirer directement sur le coude."],
   ['étirement épaule', 'bras croisé', 'cross body stretch', 'Cross-Body Shoulder Stretch'],
   ['Rotations des épaules', 'Cercles de bras', "Passage de bâton (dislocations d'épaules)"], 'mobilite', True)
IMG('Étirement des épaules (bras croisé)', voir="Debout, bras droit tendu en travers de la poitrine, main gauche au-dessus du coude droit.",
    depart="Bras droit tendu devant soi à hauteur d'épaule.", arrivee="Bras droit ramené contre la poitrine par la main gauche.",
    angle=_A, muscles="Deltoïde arrière droit en rouge vif.")

FC('Étirement du canapé (couch stretch)',
   "Un genou au sol contre un mur ou un canapé, le pied remonté derrière toi. L'un des étirements les plus forts pour l'avant de la cuisse et de la hanche.",
   ["Commence buste penché en avant, puis redresse-toi petit à petit.",
    "Serre le fessier de la jambe arrière pour bien ouvrir la hanche.",
    "Mets un coussin épais sous le genou posé au sol.",
    "Respire lentement, une à deux minutes par côté."],
   ["Se cambrer au lieu de serrer le fessier.",
    "Se redresser d'un coup en forçant.",
    "Genou nu sur un sol dur."],
   ['couch stretch', 'étirement canapé', 'Couch Stretch'],
   ['Plus grand étirement du monde', 'Balancements de jambes avant-arrière', 'Rotation de hanches 90/90'], 'mobilite', True)
IMG('Étirement du canapé (couch stretch)', voir="Genou droit au sol contre un mur, tibia droit remonté le long du mur, pied gauche posé devant.",
    depart="Buste penché en avant, mains sur le genou avant.", arrivee="Buste redressé, fessier droit serré, hanche droite ouverte.",
    angle=_A, muscles="Quadriceps droit en rouge vif, grand fessier en rouge clair.")

FC('Étirement des fléchisseurs de hanche (fente à genoux)',
   "Un genou au sol, l'autre pied devant, tu avances le bassin. Il étire l'avant de la hanche, raccourci par la position assise.",
   ["Rentre le bassin comme pour aplatir le bas du dos avant d'avancer.",
    "Lève le bras du côté du genou au sol pour étirer plus haut.",
    "Avance le bassin de quelques centimètres seulement.",
    "Respire calmement, 30 secondes par côté."],
   ["Se cambrer au lieu d'avancer le bassin.",
    "Pencher le buste en avant.",
    "Genou posé sur un sol dur sans protection."],
   ['étirement psoas', 'étirement fléchisseurs hanche', 'hip flexor stretch', 'Kneeling Hip Flexor Stretch'],
   ['Plus grand étirement du monde', 'Balancements de jambes avant-arrière', 'Rotation de hanches 90/90'], 'mobilite', True)
IMG('Étirement des fléchisseurs de hanche (fente à genoux)', voir="En fente, genou droit au sol sur un tapis, pied gauche à plat devant, buste droit.",
    depart="Bassin au-dessus du genou arrière, mains sur les hanches.", arrivee="Bassin avancé, bras droit levé, avant de la hanche droite étiré.",
    angle=_A, muscles="Avant de la hanche et quadriceps droits en rouge vif.")

FC('Étirement des avant-bras (poignet)',
   "Bras tendu devant, paume vers le haut, l'autre main tire doucement les doigts vers le bas. Il étire l'avant-bras, utile après les tractions et les séances de prise.",
   ["Garde le coude bien tendu pour étirer plus.",
    "Fais aussi l'inverse, paume vers le bas, pour l'autre face de l'avant-bras.",
    "À genoux, mains au sol doigts tournés vers toi, c'est une autre option.",
    "Respire calmement, 20 secondes par position."],
   ["Tirer fort sur les doigts.",
    "Plier le coude."],
   ['étirement poignet', 'étirement avant-bras', 'wrist stretch', 'Wrist Flexor Stretch'],
   ['Suspension à la barre (dead hang)', 'Cercles de bras'], 'mobilite', True)
IMG('Étirement des avant-bras (poignet)', voir="Debout, bras droit tendu devant à hauteur d'épaule, paume vers le haut.",
    depart="Main gauche posée sur les doigts de la main droite.", arrivee="Doigts droits tirés doucement vers le bas, poignet en extension.",
    angle=_A, muscles="Avant-bras droit en rouge vif.")

FC('Étirement des adducteurs (papillon)',
   "Assis, plantes des pieds collées, genoux qui tombent sur les côtés. Il étire l'intérieur des cuisses et assouplit les hanches.",
   ["Tiens les pieds avec les mains et grandis le dos.",
    "Penche le buste en avant, dos droit, pour accentuer.",
    "Rapproche les pieds du bassin pour plus d'étirement.",
    "Respire lentement et laisse les genoux descendre à chaque expiration."],
   ["Appuyer fort sur les genoux avec les coudes.",
    "Arrondir le dos."],
   ['papillon', 'étirement adducteurs', 'butterfly stretch', 'Butterfly Stretch'],
   ['Squat cosaque', 'Balancements de jambes latéraux', 'Squat profond tenu (deep squat hold)'], 'mobilite')
IMG('Étirement des adducteurs (papillon)', voir="Assis sur un tapis, plantes des pieds collées, mains autour des pieds.",
    depart="Buste droit, genoux ouverts sur les côtés.", arrivee="Buste penché en avant dos droit, genoux plus près du sol.",
    angle=_A, muscles="Adducteurs en rouge vif.")

FC('Étirement des quadriceps (debout)',
   "Debout sur une jambe, tu attrapes la cheville de l'autre et ramènes le talon vers la fesse. Un étirement rapide de l'avant de la cuisse, faisable partout.",
   ["Garde les genoux côte à côte, le genou plié pointé vers le sol.",
    "Tiens-toi à un mur si l'équilibre est difficile.",
    "Rentre le bassin pour sentir plus l'étirement.",
    "Respire calmement, 30 secondes par jambe."],
   ["Genou qui part vers l'avant ou sur le côté.",
    "Se cambrer."],
   ['étirement quadriceps', 'étirement cuisse', 'quad stretch', 'Standing Quad Stretch'],
   ['Balancements de jambes avant-arrière', 'Plus grand étirement du monde', 'Cercles de hanches'], 'mobilite', True)
IMG('Étirement des quadriceps (debout)', voir="Debout sur la jambe gauche, main droite tenant la cheville droite, main gauche contre un mur.",
    depart="Debout, genou droit plié, pied droit derrière.", arrivee="Talon droit contre la fesse, genoux côte à côte.",
    angle=_A, muscles="Quadriceps droit en rouge vif.")

FC('Étirement des biceps (contre un mur)',
   "La paume contre un mur, bras tendu derrière toi à hauteur d'épaule, tu tournes le corps à l'opposé. Il étire le biceps et l'avant de l'épaule.",
   ["Pouce vers le haut pour étirer surtout le biceps.",
    "Tourne les pieds en même temps que le buste.",
    "Descends la main plus bas sur le mur si l'épaule tire trop.",
    "Respire lentement, 20 à 30 secondes par bras."],
   ["Plier le coude.",
    "Tourner trop vite."],
   ['étirement biceps', 'biceps stretch', 'Biceps Stretch'],
   ["Passage de bâton (dislocations d'épaules)", 'Cercles de bras', 'Rotations des épaules'], 'mobilite', True)
IMG('Étirement des biceps (contre un mur)', voir="Debout de profil à un mur, paume droite contre le mur, bras droit tendu à hauteur d'épaule.",
    depart="Corps parallèle au mur, bras droit tendu derrière.", arrivee="Buste tourné vers la gauche, bras droit toujours tendu.",
    angle=_A, muscles="Biceps droit en rouge vif, pectoraux et deltoïde avant en rouge clair.")

FC('Chien tête en haut (yoga)',
   "Allongé sur le ventre, tu tends les bras pour relever le buste, cuisses et genoux décollés du sol. Plus intense que le cobra, il étire les abdos, la poitrine et l'avant des épaules.",
   ["Le dessus des pieds pousse le sol pour décoller les cuisses.",
    "Les épaules restent au-dessus des poignets, loin des oreilles.",
    "Regarde devant toi, nuque longue.",
    "Respire lentement, trois à cinq respirations."],
   ["Laisser les hanches s'effondrer.",
    "Rentrer la tête dans les épaules.",
    "Mains posées loin devant les épaules."],
   ['chien tête en haut', 'urdhva mukha svanasana', 'upward dog', 'up dog', 'Upward-Facing Dog'],
   ['Salutation au soleil', 'Chat-vache (cat-cow)', 'Ouvertures thoraciques à quatre pattes'], 'mobilite')
IMG('Chien tête en haut (yoga)', voir="Sur un tapis, allongé sur le ventre, mains sous les épaules, dessus des pieds au sol.",
    depart="Corps au sol, coudes pliés.", arrivee="Bras tendus, buste redressé, cuisses et genoux décollés du sol.",
    angle=_A, muscles="Abdos et pectoraux en rouge vif, bas du dos et deltoïde avant en rouge clair.")

FC('Étirement des dorsaux (suspendu ou à genoux)',
   "Suspendu à une barre, ou à genoux mains loin devant sur un banc, tu laisses le haut du corps s'allonger. Il étire les dorsaux, raidis par les tractions et les tirages.",
   ["Suspendu, laisse les épaules monter doucement vers les oreilles.",
    "À genoux, pousse les fesses vers les talons et la poitrine vers le sol.",
    "Penche-toi un peu sur le côté pour étirer un dorsal à la fois.",
    "Respire profondément dans les côtes."],
   ["Se balancer à la barre.",
    "Creuser fort le bas du dos à genoux."],
   ['étirement dorsaux', 'étirement grand dorsal', 'lat stretch', 'Lat Stretch'],
   ['Suspension à la barre (dead hang)', 'Ouvertures thoraciques à quatre pattes', "Passage de bâton (dislocations d'épaules)"], 'mobilite')
IMG('Étirement des dorsaux (suspendu ou à genoux)', voir="À genoux devant un banc, coudes posés sur le banc, mains jointes.",
    depart="Buste droit, coudes sur le banc.", arrivee="Fesses reculées vers les talons, poitrine descendue vers le sol, bras au-dessus de la tête.",
    angle=_A, muscles="Grand dorsal en rouge vif.")

FC('Étirement du bas du dos (genoux à la poitrine)',
   "Allongé sur le dos, tu ramènes les deux genoux contre la poitrine. Un étirement doux qui détend le bas du dos.",
   ["Tiens l'arrière des cuisses si les genoux sont sensibles.",
    "Laisse la tête et les épaules posées au sol.",
    "Berce-toi doucement d'un côté à l'autre pour masser le bas du dos.",
    "Respire lentement par le ventre."],
   ["Décoller la tête et tirer sur la nuque.",
    "Tirer brutalement sur les genoux."],
   ['genoux poitrine', 'étirement lombaires', 'knees to chest', 'Knees-to-Chest Stretch'],
   ['Chat-vache (cat-cow)', 'Rotation au sol jambes pliées (essuie-glaces)', 'Cercles de hanches'], 'mobilite')
IMG('Étirement du bas du dos (genoux à la poitrine)', voir="Allongé sur le dos sur un tapis, mains autour des genoux.",
    depart="Genoux pliés, pieds au sol.", arrivee="Les deux genoux ramenés contre la poitrine, tête au sol.",
    angle=_A, muscles="Muscles du bas du dos en rouge vif.")

FC('Torsion allongée',
   "Allongé sur le dos, un genou plié bascule de l'autre côté du corps, bras ouverts. Elle étire en douceur les obliques et le bas du dos.",
   ["Garde les deux épaules au sol, même si le genou ne touche pas le sol.",
    "Tourne la tête à l'opposé du genou pour allonger toute la colonne.",
    "Glisse un coussin sous le genou s'il reste en l'air.",
    "Respire lentement, en relâchant un peu plus à chaque expiration."],
   ["Décoller l'épaule opposée.",
    "Forcer le genou vers le sol."],
   ['torsion', 'torsion au sol', 'supine twist', 'Supine Spinal Twist'],
   ['Rotations du buste', 'Rotation au sol jambes pliées (essuie-glaces)', 'Ouvertures thoraciques à quatre pattes'], 'mobilite', True)
IMG('Torsion allongée', voir="Allongé sur le dos sur un tapis, bras ouverts en croix.",
    depart="Genou droit plié, pied droit posé près du genou gauche.", arrivee="Genou droit basculé vers la gauche au sol, tête tournée à droite, épaules au sol.",
    angle=_A, muscles="Obliques et bas du dos en rouge vif.")

FC('Posture du guerrier II (yoga)',
   "Grande fente, buste de côté et bras tendus à l'horizontale, tu tiens la position. Elle renforce les cuisses et ouvre les hanches en même temps.",
   ["Le genou avant reste au-dessus de la cheville, pas plus loin.",
    "Ouvre bien les hanches et le buste sur le côté, comme entre deux murs.",
    "Bras tendus à hauteur d'épaules, épaules basses, regard au-dessus de la main avant.",
    "Respire lentement par le nez, cinq respirations par côté."],
   ["Genou avant qui rentre vers l'intérieur.",
    "Buste penché vers la jambe avant.",
    "Bras qui retombent sous la hauteur des épaules."],
   ['guerrier', 'guerrier 2', 'guerrier II', 'virabhadrasana 2', 'warrior 2', 'warrior pose', 'Warrior II'],
   ['Plus grand étirement du monde', 'Squat cosaque', 'Salutation au soleil'], 'mobilite', True)
IMG('Posture du guerrier II (yoga)', voir="Sur un tapis, grande fente, pied gauche devant, pied droit derrière tourné vers l'extérieur.",
    depart="Jambes écartées, buste droit de côté, bras le long du corps.", arrivee="Genou gauche plié au-dessus de la cheville, buste de côté, bras tendus à l'horizontale, regard vers la main gauche.",
    angle="Vue de face, corps entier.", muscles="Quadriceps et fessiers en rouge vif, adducteurs et deltoïdes avant en rouge clair.")

# --- Montées de genoux et éducatifs de course ------------------------------------------------------------
_A = "Vue de trois quarts avant, corps entier."
_M = "Quadriceps et mollets en rouge vif, abdos et fessiers en rouge clair."

FC('Skips (montées de genoux sautées)',
   "Des sautillés en avançant, en montant un genou à chaque appui, bras qui accompagnent. Un éducatif de course qui travaille la coordination et la réactivité des chevilles.",
   ["Monte le genou à hauteur de hanche et pose le pied sous le corps.",
    "Les bras bougent à l'opposé des jambes, coudes à 90°.",
    "Cherche le rythme et la légèreté plutôt que la vitesse.",
    "Respire régulièrement, au rythme des appuis."],
   ["Se pencher en arrière.",
    "Poser le pied loin devant soi.",
    "Bras immobiles."],
   ['skips', 'gammes', 'montées de genoux sautées', 'A-skips', 'A-Skips'],
   ['Corde à sauter', 'Course à pied (extérieur)', 'Navettes (shuttle run)'], 'cardio')
IMG('Skips (montées de genoux sautées)', voir="Sur une piste, en tenue de course, bras pliés à 90°.",
    depart="Appui sur le pied droit, genou gauche qui commence à monter.", arrivee="Petit saut sur le pied droit, genou gauche à hauteur de hanche, bras droit devant.",
    angle=_A, muscles=_M)

FC('Montées de genoux (high knees)',
   "Une course sur place en montant les genoux le plus haut possible. Elle fait vite monter le cardio et réveille les muscles de l'avant de la hanche.",
   ["Reste sur l'avant des pieds, talons décollés.",
    "Vise la hauteur des hanches avec les genoux.",
    "Garde le buste droit et le ventre serré.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Se pencher en arrière pour monter plus haut.",
    "Genoux qui ne montent presque pas.",
    "Taper fort les talons au sol."],
   ['montées de genoux', 'genoux hauts', 'high knees', 'High Knees'],
   ['Corde à sauter', 'Mountain climbers', 'Jumping jacks'], 'cardio')
IMG('Montées de genoux (high knees)', voir="Sur place, en tenue de sport, buste droit, bras pliés.",
    depart="Sur l'avant des pieds, genou droit qui monte.", arrivee="Genou droit à hauteur de hanche, bras gauche devant.",
    angle=_A, muscles=_M)

FC('Talons-fesses (butt kicks)',
   "Une course sur place ou en avançant, les talons viennent toucher les fesses. Elle échauffe l'arrière des cuisses et rend la foulée plus rapide.",
   ["Ramène le talon sous la fesse, genou pointé vers le sol.",
    "Fais des appuis courts et rapides.",
    "Les bras accompagnent comme en course.",
    "Respire régulièrement, au rythme de la course."],
   ["Genoux qui partent vers l'avant.",
    "Buste penché en avant.",
    "Taper les talons au sol."],
   ['talons fesses', 'talons-fesses', 'butt kicks', 'Butt Kicks'],
   ['Course à pied (extérieur)', 'Corde à sauter', 'Balancements de jambes avant-arrière'], 'cardio')
IMG('Talons-fesses (butt kicks)', voir="Sur place, en tenue de sport, buste droit, bras pliés.",
    depart="Sur l'avant des pieds, jambes sous le corps.", arrivee="Talon droit contre la fesse, genou pointé vers le sol.",
    angle=_A, muscles="Ischios et mollets en rouge vif, abdos et fessiers en rouge clair.")

FC('Pas chassés',
   "Des déplacements rapides sur le côté, pieds qui se rapprochent sans se croiser. Utiles pour les sports de raquette et le foot, ils travaillent le côté des fessiers.",
   ["Reste bas, genoux fléchis, comme un gardien de but.",
    "Les pieds ne se touchent pas et ne se croisent jamais.",
    "Pousse avec le pied opposé à la direction.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Se relever entre chaque pas.",
    "Croiser les pieds.",
    "Pencher le buste sur le côté."],
   ['pas chassés', 'déplacements latéraux', 'side shuffle', 'Side Shuffles'],
   ['Marche latérale (élastique)', 'Sauts latéraux (skaters)', 'Navettes (shuttle run)'], 'cardio')
IMG('Pas chassés', voir="Position basse, genoux fléchis, pieds écartés, buste légèrement penché, mains devant.",
    depart="Pieds écartés, poids réparti.", arrivee="Pied droit rapproché du gauche sans le toucher, déplacement vers la gauche.",
    angle=_A, muscles="Quadriceps et moyen fessier en rouge vif, abdos et grand fessier en rouge clair.")

FC('Sprint sur place',
   "Une course sur place à fond, aussi vite que possible, sur des temps courts. Idéal pour du fractionné sans place ni matériel.",
   ["Penche légèrement le buste vers l'avant, bras rapides.",
    "Fais des efforts de 10 à 20 secondes, puis récupère.",
    "Reste sur l'avant des pieds avec des appuis très courts.",
    "Souffle fort pendant l'effort, respire calmement pendant la récupération."],
   ["Partir à fond sans échauffement.",
    "Bras qui croisent devant le corps.",
    "Rester sur les talons."],
   ['sprint sur place', 'sprint statique', 'sprint in place', 'Sprint in Place'],
   ['Fractionné court (sprints)', 'Vélo à air (Assault / Echo bike)', 'Corde à sauter double (double unders)'], 'cardio')
IMG('Sprint sur place', voir="Sur place, buste légèrement penché en avant, bras pliés en mouvement rapide.",
    depart="Sur l'avant des pieds, genou gauche qui monte.", arrivee="Genou droit monté, bras gauche devant, appuis très rapides.",
    angle=_A, muscles=_M)

FC('Course sur place',
   "Une course tranquille sans avancer, pour s'échauffer ou bouger à la maison. Le rythme est modéré et se tient plusieurs minutes.",
   ["Garde un rythme où tu peux encore parler.",
    "Pose l'avant du pied en douceur pour limiter le bruit et les chocs.",
    "Fais des blocs de deux à cinq minutes.",
    "Respire régulièrement, par le nez et la bouche."],
   ["Partir trop vite.",
    "Courir sur les talons.",
    "Buste avachi."],
   ['course sur place', 'jogging sur place', 'running in place', 'Running in Place'],
   ['Course à pied (extérieur)', 'Marche rapide (extérieur)', 'Corde à sauter'], 'cardio')
IMG('Course sur place', voir="Sur place à la maison, en tenue de sport, buste droit, bras détendus.",
    depart="Appui sur le pied gauche, pied droit qui décolle.", arrivee="Appui sur le pied droit, pied gauche décollé, genoux bas.",
    angle=_A, muscles=_M)

# --- Sports et activités ---------------------------------------------------------------------------------
_A = "Vue de trois quarts avant, corps entier, en action."
_M = "Quadriceps, fessiers, ischios et mollets en rouge vif, abdos en rouge clair."

FC('Ski',
   "Le ski alpin sollicite surtout les cuisses et les fessiers, tenus fléchis pendant de longues descentes. C'est aussi un bon travail d'équilibre et de gainage.",
   ["Prépare tes cuisses un mois avant avec des squats et de la chaise contre le mur.",
    "Fais une pause avant que les jambes tremblent : la fatigue cause beaucoup de chutes.",
    "Fais régler tes fixations à ton poids et ton niveau par le loueur.",
    "Respire régulièrement dans les virages, sans bloquer l'air."],
   ["Skier à froid dès la première descente.",
    "Rester assis en arrière sur les skis.",
    "Continuer quand les cuisses brûlent en fin de journée."],
   ['ski', 'ski alpin', 'skiing', 'Skiing'],
   ['Squat isométrique contre le mur (chaise)', 'Vélo (extérieur)', 'Elliptique'], 'cardio')
IMG('Ski', voir="Skieur en tenue, casque, skis parallèles, bâtons en main, sur une piste enneigée.",
    depart="Position fléchie, genoux et chevilles pliés, buste penché en avant.", arrivee="En virage, skis sur la carre, corps incliné vers l'intérieur.",
    angle=_A, muscles=_M)

FC('Yoga',
   "Une suite de postures tenues et enchaînées avec la respiration. Elle améliore la souplesse, l'équilibre et la récupération entre les séances de muscu.",
   ["Commence par un cours pour débutants ou une séance guidée courte.",
    "Plie les genoux dans les postures dès que le dos s'arrondit.",
    "Place une séance douce le lendemain d'une grosse séance de jambes.",
    "Respire lentement par le nez et cale tes mouvements sur ton souffle."],
   ["Forcer pour imiter une posture.",
    "Bloquer la respiration dans les postures difficiles.",
    "Comparer sa souplesse à celle des autres."],
   ['yoga', 'hatha yoga', 'vinyasa', 'Yoga'],
   ['Salutation au soleil', 'Plus grand étirement du monde', 'Chat-vache (cat-cow)'], 'cardio')
IMG('Yoga', voir="Sur un tapis de yoga, en tenue souple, pieds nus.",
    depart="Debout, pieds joints, mains jointes devant la poitrine.", arrivee="Posture du guerrier, jambe avant pliée, bras tendus à l'horizontale.",
    angle=_A, muscles=_M)

FC('Pilates',
   "Des exercices lents au sol ou sur machine, centrés sur le gainage profond et le contrôle du geste. Un bon complément pour le dos et la posture.",
   ["Cherche la précision avant le nombre de répétitions.",
    "Garde le nombril rentré vers la colonne pendant les exercices.",
    "Sur machine, demande à l'enseignant de régler les ressorts pour toi.",
    "Souffle en contractant le ventre, inspire en revenant."],
   ["Aller vite et perdre le contrôle.",
    "Tirer sur la nuque dans les exercices d'abdos.",
    "Creuser le bas du dos."],
   ['pilates', 'méthode pilates', 'reformer', 'Pilates'],
   ['Le cent (Pilates)', 'Dead bug', 'Gainage (planche sur les avant-bras)'], 'cardio')
IMG('Pilates', voir="Sur un tapis, en tenue souple, pieds nus.",
    depart="Allongé sur le dos, genoux pliés, bras le long du corps.", arrivee="Tête et épaules décollées, jambes tendues en l'air, bras tendus qui battent le long du corps.",
    angle=_A, muscles="Abdos en rouge vif.")

FC('Roller / patin',
   "Le patin à roulettes ou à glace travaille les cuisses, les fessiers et l'équilibre, en poussées sur le côté. C'est un bon cardio, doux pour les articulations.",
   ["Porte un casque et des protections aux poignets et aux genoux au début.",
    "Reste fléchi sur les jambes, le poids au-dessus des patins.",
    "Apprends à freiner avant de prendre de la vitesse.",
    "Respire régulièrement, au rythme des poussées."],
   ["Patiner jambes tendues.",
    "Se lancer sans savoir freiner.",
    "Regarder ses pieds."],
   ['roller', 'patin', 'patinage', 'patin à glace', 'skating', 'Skating'],
   ['Sauts latéraux (skaters)', 'Patineur (skater sans saut)', 'Vélo (extérieur)'], 'cardio')
IMG('Roller / patin', voir="Patineur en rollers, casque et protections, sur une piste lisse.",
    depart="Fléchi sur les deux jambes, bras détendus.", arrivee="Poussée de la jambe droite sur le côté, appui sur la jambe gauche fléchie.",
    angle=_A, muscles=_M)

FC('Escalade',
   "Grimper sur un mur ou un bloc fait travailler le dos, les avant-bras et les biceps, avec beaucoup de gainage. C'est aussi un sport de technique où les jambes portent le corps.",
   ["Pousse avec les jambes autant que possible : les bras se fatiguent vite.",
    "Garde les bras tendus quand tu es suspendu, pour économiser les avant-bras.",
    "Échauffe les doigts et les épaules avant les voies difficiles.",
    "Respire calmement sur les prises de repos, secoue un bras puis l'autre."],
   ["Tout tirer avec les bras.",
    "Enchaîner les voies dures sans échauffement : les doigts se blessent.",
    "Sauter du haut d'un bloc au lieu de désescalader."],
   ['escalade', 'grimpe', 'bloc', 'climbing', 'bouldering', 'Climbing'],
   ['Tractions (pronation)', 'Suspension à la barre (dead hang)', 'Tractions de corde (rope climb)'], 'cardio')
IMG('Escalade', voir="Grimpeur en chaussons sur un mur d'escalade en salle, prises colorées.",
    depart="Pieds sur deux prises, bras tendus, corps proche du mur.", arrivee="Jambe droite poussée, bras gauche qui attrape une prise plus haute.",
    angle=_A, muscles="Grand dorsal, avant-bras et biceps en rouge vif, abdos en rouge clair.")

FC('Snowboard',
   "Le snowboard sollicite les cuisses, les fessiers et le gainage, en position fléchie sur la planche. L'équilibre et les chevilles travaillent beaucoup.",
   ["Porte des protège-poignets : les chutes vers l'avant sont fréquentes au début.",
    "Garde le poids sur la jambe avant dans les virages.",
    "Renforce tes jambes avec des fentes et du gainage avant la saison.",
    "Respire régulièrement, sans te crisper dans les virages."],
   ["Tendre les bras pour amortir une chute.",
    "Mettre le poids sur la jambe arrière.",
    "Rester sur des pistes difficiles une fois fatigué."],
   ['snowboard', 'snow', 'surf des neiges', 'Snowboarding'],
   ['Squat isométrique contre le mur (chaise)', 'Fentes au poids du corps', 'Gainage latéral'], 'cardio')
IMG('Snowboard', voir="Planchiste en tenue, casque, pieds fixés sur la planche, sur une piste enneigée.",
    depart="Position fléchie, genoux pliés, bras ouverts pour l'équilibre.", arrivee="En virage sur la carre, corps incliné, poids sur la jambe avant.",
    angle=_A, muscles=_M)

FC('Arts martiaux / MMA',
   "Les arts martiaux mêlent frappes, déplacements et souvent lutte au sol. Ils travaillent le cardio, la puissance et la coordination de tout le corps.",
   ["Commence par des cours de technique avant de faire des combats.",
    "Protège-toi : protège-dents, gants et coquille selon la discipline.",
    "Garde un jour de repos entre un gros entraînement de combat et une séance de jambes.",
    "Souffle à chaque frappe, respire par le nez entre les échanges."],
   ["Faire des combats sans protections.",
    "Bloquer sa respiration pendant les échanges.",
    "S'entraîner blessé."],
   ['MMA', 'arts martiaux', 'judo', 'jiu-jitsu', 'karaté', 'Martial Arts'],
   ['Shadow boxing', 'Sac de frappe', 'Kickboxing'], 'cardio')
IMG('Arts martiaux / MMA', voir="Combattant en short et gants ouverts, sur un tapis de combat.",
    depart="En garde, poings devant le visage, genoux fléchis.", arrivee="Coup de pied circulaire de la jambe droite, bras en protection.",
    angle=_A, muscles=_M)

FC('Badminton',
   "Un sport de raquette très rapide, avec des fentes, des sauts et des changements de direction. Il travaille les jambes, les épaules et la vitesse de réaction.",
   ["Échauffe tes épaules avec des cercles de bras avant de frapper fort.",
    "Reviens au centre du terrain après chaque coup.",
    "Porte des chaussures de salle avec un bon maintien sur les côtés.",
    "Respire profondément entre les échanges pour récupérer."],
   ["Jouer en chaussures de course.",
    "Frapper fort sans avoir échauffé l'épaule.",
    "Rester sur les talons."],
   ['badminton', 'bad', 'Badminton'],
   ['Pas chassés', 'Navettes (shuttle run)', 'Corde à sauter'], 'cardio')
IMG('Badminton', voir="Joueur en tenue de salle, raquette de badminton en main, sur un terrain intérieur.",
    depart="Position d'attente au centre, genoux fléchis, raquette devant.", arrivee="Grande fente avant jambe droite pour aller chercher le volant bas.",
    angle=_A, muscles=_M)

FC('Basket-ball',
   "Un sport de course, de sauts et d'arrêts brusques. Il travaille le cardio, l'explosivité des jambes et l'adresse.",
   ["Travaille tes réceptions de saut genoux fléchis, alignés avec les pieds.",
    "Porte des chaussures montantes qui tiennent la cheville.",
    "Renforce tes chevilles avec des exercices sur une jambe.",
    "Respire profondément à chaque arrêt de jeu."],
   ["Atterrir jambes tendues après un rebond.",
    "Jouer sans échauffer les chevilles.",
    "Enchaîner les matchs sans récupération."],
   ['basket', 'basket-ball', 'basketball', 'Basketball'],
   ['Saut sur box (box jump)', 'Navettes (shuttle run)', 'Corde à sauter'], 'cardio')
IMG('Basket-ball', voir="Joueur en tenue de basket, ballon en main, sur un terrain intérieur.",
    depart="Genoux fléchis, ballon tenu devant la poitrine.", arrivee="En l'air, bras tendus vers le panier au moment du tir.",
    angle=_A, muscles=_M)

FC('Danse',
   "La danse travaille le cardio, la coordination et l'équilibre en musique. L'intensité dépend du style, du plus doux au plus soutenu.",
   ["Choisis un cours adapté à ton niveau pour apprendre les pas de base.",
    "Échauffe les chevilles et les hanches avant les pas rapides.",
    "Bois régulièrement : on transpire plus qu'on ne le croit.",
    "Respire au rythme de la musique, sans bloquer l'air."],
   ["Forcer sur les sauts ou les grands écarts sans échauffement.",
    "Danser sur un sol trop glissant ou trop dur."],
   ['danse', 'zumba', 'salsa', 'dance', 'Dance'],
   ['Step basique (montée-descente)', 'Jumping jacks', 'Corde à sauter'], 'cardio')
IMG('Danse', voir="Personne en tenue souple dans une salle de danse, sol en parquet.",
    depart="Debout, pieds joints, bras détendus.", arrivee="Pas latéral dynamique, genou fléchi, bras ouverts en rythme.",
    angle=_A, muscles=_M)

FC('Football',
   "Un sport de course par à-coups : sprints, accélérations, frappes et changements de direction. Il travaille surtout l'endurance et l'explosivité des jambes.",
   ["Échauffe-toi dix minutes avant le match : course légère, talons-fesses et pas chassés.",
    "Renforce tes ischios toute l'année, ce sont eux qui lâchent sur les sprints.",
    "Garde 48 heures entre un match et une grosse séance de jambes.",
    "Respire profondément pendant les arrêts de jeu pour récupérer."],
   ["Jouer à froid, directement en match.",
    "Faire une grosse séance de jambes la veille d'un match.",
    "Ignorer une douleur à l'arrière de la cuisse."],
   ['foot', 'football', 'foot à 5', 'futsal', 'soccer', 'Soccer'],
   ['Navettes (shuttle run)', 'Fractionné court (sprints)', 'Leg curl nordique (nordic curl)'], 'cardio')
IMG('Football', voir="Joueur en crampons et tenue de foot, ballon au pied, sur un terrain en herbe.",
    depart="En course, ballon devant le pied droit.", arrivee="Frappe du pied droit, jambe d'appui fléchie, bras ouverts pour l'équilibre.",
    angle=_A, muscles=_M)

FC('Handball',
   "Un sport de course, de sauts et de tirs, avec beaucoup de contacts. Il travaille les jambes, les épaules et le cardio.",
   ["Échauffe bien les épaules avant de tirer, avec un élastique ou des cercles de bras.",
    "Travaille tes réceptions sur une jambe, genou dans l'axe du pied.",
    "Renforce l'arrière de l'épaule avec des rotations externes en muscu.",
    "Respire profondément pendant les temps morts et les changements."],
   ["Tirer fort avec une épaule froide.",
    "Se réceptionner genou vers l'intérieur.",
    "Négliger une douleur à l'épaule."],
   ['hand', 'handball', 'Handball'],
   ['Navettes (shuttle run)', 'Lancer de médecine-ball au-dessus de la tête', 'Saut sur box (box jump)'], 'cardio')
IMG('Handball', voir="Joueur en tenue de handball, ballon en main, dans une salle.",
    depart="En course d'élan, ballon tenu à deux mains.", arrivee="En suspension, bras armé derrière la tête, prêt à tirer.",
    angle=_A, muscles=_M)

FC('Padel',
   "Un sport de raquette à deux contre deux, sur un petit terrain entouré de vitres. Il travaille les jambes, l'épaule et les réflexes, à une intensité modérée.",
   ["Échauffe les épaules, les poignets et les mollets avant de jouer.",
    "Fléchis les jambes pour les balles basses au lieu de plier le dos.",
    "Porte des chaussures de padel ou de terre battue, qui accrochent sans bloquer.",
    "Respire entre les points et bois à chaque changement de côté."],
   ["Jouer en chaussures de course.",
    "Frapper seulement avec le bras, sans tourner les épaules.",
    "Reprendre après une longue pause sans échauffement : le mollet peut lâcher."],
   ['padel', 'paddle', 'Padel'],
   ['Pas chassés', 'Navettes (shuttle run)', 'Rotation du buste à la poulie (cable twist)'], 'cardio')
IMG('Padel', voir="Joueur en tenue de sport, raquette de padel en main, sur un terrain entouré de vitres.",
    depart="Position d'attente au filet, genoux fléchis, raquette devant.", arrivee="Coup droit, épaules tournées, jambes fléchies, poids sur la jambe avant.",
    angle=_A, muscles=_M)

FC('Rugby',
   "Un sport de contact avec courses, plaquages et poussées. Il demande force, puissance et endurance de tout le corps.",
   ["Renforce ton cou et tes épaules en muscu pour encaisser les contacts.",
    "Apprends à plaquer et à tomber avec un entraîneur.",
    "Mange et dors bien après les matchs : la récupération est longue.",
    "Respire profondément à chaque arrêt de jeu."],
   ["Plaquer tête en avant.",
    "Rejouer après un choc à la tête.",
    "Négliger l'échauffement des épaules et du cou."],
   ['rugby', 'rugby à 7', 'rugby à XV', 'Rugby'],
   ['Poussée de traîneau', 'Navettes (shuttle run)', 'Squat (barre)'], 'cardio')
IMG('Rugby', voir="Joueur en maillot et crampons, ballon ovale sous le bras, sur un terrain en herbe.",
    depart="En course, ballon tenu contre la poitrine.", arrivee="Accélération, buste penché en avant, ballon protégé sous le bras.",
    angle=_A, muscles=_M)

FC('Tennis',
   "Un sport de raquette avec des courses courtes, des appuis sur le côté et des frappes en rotation. Il travaille les jambes, l'épaule et le tronc.",
   ["Tourne les épaules et les hanches pour frapper, pas seulement le bras.",
    "Échauffe l'épaule et le coude avant de servir fort.",
    "Renforce tes avant-bras et la rotation externe de l'épaule en muscu.",
    "Souffle au moment de la frappe, respire calmement entre les points."],
   ["Servir fort à froid.",
    "Raquette trop lourde ou cordage trop tendu pour ton niveau.",
    "Rester sur les talons."],
   ['tennis', 'Tennis'],
   ['Pas chassés', 'Navettes (shuttle run)', 'Lancer de médecine-ball contre le mur (rotation)'], 'cardio')
IMG('Tennis', voir="Joueur en tenue de tennis, raquette en main, sur un court en dur.",
    depart="Position d'attente en fond de court, genoux fléchis, raquette devant.", arrivee="Coup droit, épaules tournées, raquette qui finit au-dessus de l'épaule opposée.",
    angle=_A, muscles=_M)

FC('Volley-ball',
   "Un sport de sauts répétés, d'appuis rapides et de frappes au-dessus de la tête. Il travaille l'explosivité des jambes et les épaules.",
   ["Travaille tes réceptions de saut sur deux pieds, genoux fléchis.",
    "Échauffe tes doigts et tes épaules avant les premières attaques.",
    "Sur le sable, les sauts sont moins hauts mais plus fatigants : réduis le volume.",
    "Respire profondément entre les points."],
   ["Retomber sur un seul pied.",
    "Attaquer fort à froid.",
    "Négliger une douleur sous la rotule."],
   ['volley', 'volley-ball', 'beach volley', 'volleyball', 'Volleyball'],
   ['Saut sur box (box jump)', 'Squat sauté', 'Lancer de médecine-ball au-dessus de la tête'], 'cardio')
IMG('Volley-ball', voir="Joueur en tenue de volley, genouillères, dans une salle avec un filet.",
    depart="Élan en deux pas, bras tirés en arrière.", arrivee="En l'air au filet, bras armé, prêt à frapper le ballon.",
    angle=_A, muscles=_M)
