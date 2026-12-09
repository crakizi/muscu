# Fiches complètes, lot 1 (familles : squat, pushdown, leg_curl, kickback_fess, mountain_climber, curl_divers,
# jumping_jack, pulldown_bt, course, rot_ext, rameur, prise, handstand). Écrit à la main, aucun texte copié.
from s9_fiches_completes import FC, IMG

# ===== Famille squat (angle commun : de trois quarts avant) =====================================================
A_SQ = "De trois quarts avant, à hauteur de hanches."
M_SQ = "Quadriceps et grand fessier en rouge vif ; adducteurs, lombaires et abdos en rouge clair."

IMG('Squat (barre)', voir="Barre olympique posée sur le haut des trapèzes, pieds largeur d'épaules, pointes un peu ouvertes.",
    depart="Debout, barre sur le dos, mains serrées sur la barre, poitrine sortie.",
    arrivee="Cuisses parallèles au sol ou plus bas, genoux dans l'axe des pieds, talons au sol.", angle=A_SQ, muscles=M_SQ)

FC('Squat au poids du corps',
   "Le squat sans charge, à faire partout. Idéal pour apprendre le mouvement, s'échauffer ou enchaîner beaucoup de répétitions.",
   ["Tends les bras devant toi en descendant : ça aide à garder l'équilibre et le buste droit.",
    "Descends aussi bas que possible en gardant le dos plat et les talons au sol.",
    "Quand c'est trop facile, ralentis la descente à quatre secondes au lieu d'ajouter des répétitions.",
    "Inspire en descendant, souffle en remontant."],
   ["Ne descendre qu'au quart du mouvement.",
    "Arrondir le bas du dos en bas.",
    "Monter sur la pointe des pieds."],
   ['squat', 'squat sans poids', 'air squat', 'Bodyweight Squat', 'squat maison'],
   ['Fentes au poids du corps', 'Montée sur banc au poids du corps', 'Fente bulgare au poids du corps'], 'poly')
IMG('Squat au poids du corps', voir="Sans matériel, pieds largeur d'épaules, bras tendus devant à hauteur d'épaules.",
    depart="Debout, bras devant, poitrine sortie.", arrivee="Cuisses parallèles au sol, bras toujours devant, talons au sol.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat (haltères le long du corps)',
   "Le squat avec un haltère dans chaque main, bras tendus le long du corps. Simple à mettre en place, sans barre ni rack.",
   ["Laisse les bras pendre comme des cordes : ils tiennent les haltères, ils ne les portent pas.",
    "Garde les haltères à côté des chevilles en bas, pas devant les genoux.",
    "Prends des haltères à poignée épaisse ou des sangles si ta prise lâche avant tes jambes.",
    "Inspire en descendant, souffle en remontant."],
   ["Pencher le buste en avant pour que les haltères touchent le sol.",
    "Haltères qui se balancent et cognent les cuisses.",
    "Hausser les épaules pendant tout le mouvement."],
   ['squat haltères', 'dumbbell squat', 'Dumbbell Squat'],
   ['Fentes avant (haltères)', 'Montée sur banc (haltères)', 'Presse à cuisses à 45° (machine)'], 'poly')
IMG('Squat (haltères le long du corps)', voir="Un haltère dans chaque main, bras tendus le long du corps, paumes vers les cuisses.",
    depart="Debout, haltères le long des cuisses.", arrivee="Cuisses parallèles, haltères à côté des chevilles, buste droit.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat sauté',
   "Un squat suivi d'un saut vertical. Il développe l'explosivité des jambes et fait vite monter le cœur.",
   ["Lance les bras vers le haut au moment du saut : ils donnent de l'élan.",
    "Atterris sur l'avant du pied puis pose les talons, genoux souples.",
    "Arrête la série dès que la hauteur des sauts baisse nettement.",
    "Souffle en sautant, inspire pendant la descente."],
   ["Atterrir jambes tendues, talons d'abord.",
    "Genoux qui rentrent vers l'intérieur à la réception.",
    "Enchaîner si vite que le squat devient un quart de squat."],
   ['jump squat', 'squat jump', 'squat sauté', 'Jump Squat', 'pliométrie'],
   ['Saut sur box (box jump)', 'Burpees', 'Saut en longueur sans élan'], 'poly')
IMG('Squat sauté', voir="Sans matériel, pieds largeur d'épaules, bras qui accompagnent le saut.",
    depart="En bas du squat, cuisses parallèles, bras tendus vers l'arrière.",
    arrivee="En l'air, corps tendu, bras levés au-dessus de la tête.", angle=A_SQ, muscles=M_SQ)

FC('Squat (machine guidée)',
   "Le squat sur une machine où la charge suit un rail. Pas besoin d'équilibre : tu peux pousser fort sans crainte pour le dos.",
   ["Place les épaules bien sous les appuis avant de déverrouiller la machine.",
    "Avance un peu les pieds sur la plateforme si tes talons décollent en bas.",
    "Repère la sécurité de la machine et apprends à la remettre avant ta première série.",
    "Inspire en descendant, souffle en poussant."],
   ["Verrouiller les genoux en haut de chaque répétition.",
    "Décoller le dos du dossier en bas.",
    "Descendre à moitié parce que la charge est trop lourde."],
   ['squat machine', 'machine à squat', 'Squat Machine'],
   ['Presse à cuisses à 45° (machine)', 'Hack squat (machine)', 'Leg extension (machine)'], 'poly')
IMG('Squat (machine guidée)', voir="Machine à squat guidée, épaules sous les appuis, dos contre le dossier, pieds au milieu de la plateforme.",
    depart="Debout dans la machine, jambes presque tendues.", arrivee="Cuisses parallèles à la plateforme, dos collé au dossier.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat goblet (kettlebell)',
   "Le squat avec une kettlebell tenue contre la poitrine par les cornes. La charge devant aide à garder le buste droit.",
   ["Tiens la kettlebell par les deux cornes, la boule tournée vers le bas, collée au sternum.",
    "En bas, tes coudes passent entre tes genoux et les poussent un peu vers l'extérieur.",
    "Garde la kettlebell collée à toi : si elle s'éloigne, ton dos s'arrondit.",
    "Inspire en descendant, souffle en remontant."],
   ["Laisser la kettlebell descendre vers le ventre.",
    "Pencher la tête vers l'avant.",
    "Coudes qui écrasent les cuisses en bas."],
   ['goblet squat', 'squat gobelet', 'Kettlebell Goblet Squat', 'goblet KB'],
   ['Fentes (kettlebells)', 'Montée sur banc (kettlebell)', 'Presse à cuisses à 45° (machine)'], 'poly')
IMG('Squat goblet (kettlebell)', voir="Kettlebell tenue par les cornes contre la poitrine, boule en bas, pieds un peu plus larges que les épaules.",
    depart="Debout, kettlebell contre le sternum, coudes vers le bas.",
    arrivee="Squat profond, coudes entre les genoux, buste droit.", angle=A_SQ, muscles=M_SQ)

FC('Squat Zercher (barre)',
   "Un squat avec la barre portée dans le creux des coudes. Le buste reste très droit et les abdos travaillent fort.",
   ["Démarre avec la barre dans le rack à hauteur du ventre pour la prendre facilement.",
    "Mets une mousse ou une serviette autour de la barre : le creux du coude est sensible.",
    "Croise les mains ou serre les poings, et colle la barre contre ton corps.",
    "Inspire et gaine avant de descendre, souffle en haut."],
   ["Laisser la barre glisser vers les avant-bras.",
    "Arrondir le haut du dos sous la charge.",
    "Commencer trop lourd : la prise dans les coudes limite vite."],
   ['zercher', 'squat zercher', 'Zercher Squat'],
   ['Fentes avant (barre)', 'Hack squat (machine)', 'Presse à cuisses à 45° (machine)'], 'poly')
IMG('Squat Zercher (barre)', voir="Barre olympique tenue dans le creux des coudes, mains jointes devant la poitrine, mousse sur la barre.",
    depart="Debout, barre au creux des coudes, buste droit.", arrivee="Cuisses parallèles, coudes entre les genoux, buste presque vertical.",
    angle=A_SQ, muscles="Quadriceps et grand fessier en rouge vif ; abdos et biceps en rouge clair.")

FC('Squat goblet (haltère)',
   "Le squat avec un haltère tenu vertical contre la poitrine. C'est la meilleure façon d'apprendre à bien squatter avec une charge.",
   ["Tiens l'haltère debout, les mains en coupe sous le disque du haut.",
    "Garde l'haltère contre le sternum du début à la fin.",
    "Profite d'être en bas pour pousser les genoux vers l'extérieur avec les coudes.",
    "Inspire en descendant, souffle en remontant."],
   ["Laisser l'haltère partir vers l'avant.",
    "Arrondir le dos en bas.",
    "Talons qui décollent."],
   ['goblet squat', 'squat gobelet haltère', 'Dumbbell Goblet Squat'],
   ['Fentes avant (haltères)', 'Fente bulgare (haltères)', 'Presse à cuisses à 45° (machine)'], 'poly')
IMG('Squat goblet (haltère)', voir="Un haltère tenu debout contre la poitrine, mains en coupe sous le disque du haut.",
    depart="Debout, haltère contre le sternum.", arrivee="Squat profond, coudes entre les genoux, buste droit.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat sur box (barre)',
   "Un squat où tu t'assois brièvement sur un banc ou une box. Il apprend à reculer les hanches et à repartir sans rebond.",
   ["Règle la box pour que tes cuisses soient parallèles au sol quand tu t'assois.",
    "Recule bien les hanches et descends en gardant les tibias presque verticaux.",
    "Pose-toi en douceur, sans relâcher le gainage, puis repars d'un coup.",
    "Inspire et bloque l'air en descendant, souffle une fois debout."],
   ["Se laisser tomber sur la box.",
    "Se balancer en arrière puis en avant pour repartir.",
    "Relâcher les abdos une fois assis."],
   ['box squat', 'squat sur banc', 'Box Squat'],
   ['Presse à cuisses à 45° (machine)', 'Hip thrust (barre)', 'Fentes arrière (barre)'], 'poly')
IMG('Squat sur box (barre)', voir="Barre sur le haut du dos, box ou banc derrière, pieds un peu plus larges que les épaules.",
    depart="Debout devant la box, barre sur le dos.", arrivee="Fesses posées sur la box, tibias presque verticaux, buste gainé.",
    angle=A_SQ, muscles="Grand fessier et quadriceps en rouge vif ; ischios, lombaires et adducteurs en rouge clair.")

FC('Squat sur une jambe (pistol)',
   "Un squat complet sur une seule jambe, l'autre tendue devant. Il demande force, équilibre et mobilité de la cheville.",
   ["Commence en descendant sur un banc ou une chaise, puis baisse peu à peu la hauteur.",
    "Tends les bras devant toi pour faire contrepoids.",
    "Une petite cale sous le talon aide si ta cheville manque de souplesse.",
    "Inspire en descendant, souffle en remontant."],
   ["Genou qui part vers l'intérieur.",
    "Talon qui décolle en bas.",
    "Se laisser tomber en bas pour rebondir."],
   ['pistol squat', 'pistol', 'squat une jambe', 'Pistol Squat'],
   ['Fente bulgare au poids du corps', 'Montée sur banc au poids du corps', 'Presse à cuisses unilatérale'], 'poly', unilateral=True)
IMG('Squat sur une jambe (pistol)', voir="Sans matériel, en appui sur une jambe, l'autre tendue devant, bras tendus devant.",
    depart="Debout sur une jambe, l'autre jambe levée devant.", arrivee="Squat complet sur une jambe, l'autre tendue au ras du sol.",
    angle=A_SQ, muscles=M_SQ)

FC('Front squat (barre)',
   "Le squat avec la barre posée devant, sur les épaules. Le buste reste plus droit, ce qui vise davantage les quadriceps.",
   ["Pose la barre sur le haut des épaules, contre la gorge, du bout des doigts.",
    "Monte les coudes le plus haut possible, parallèles au sol.",
    "Si tes poignets coincent, croise les bras sur la barre ou utilise des sangles.",
    "Inspire et gaine avant de descendre, souffle en haut."],
   ["Coudes qui tombent : la barre roule vers l'avant.",
    "Porter la barre avec les mains au lieu des épaules.",
    "Haut du dos qui s'arrondit en bas."],
   ['front squat', 'squat avant', 'squat devant', 'Front Squat'],
   ['Hack squat (machine)', 'Presse à cuisses pieds bas (quadriceps)', 'Leg extension (machine)'], 'poly')
IMG('Front squat (barre)', voir="Barre olympique posée devant sur les épaules, coudes hauts, doigts sous la barre.",
    depart="Debout, barre en avant sur les épaules, coudes parallèles au sol.",
    arrivee="Squat profond, buste presque vertical, coudes toujours hauts.", angle=A_SQ,
    muscles="Quadriceps en rouge vif ; grand fessier, abdos et lombaires en rouge clair.")

FC('Squat sumo (kettlebell)',
   "Un squat pieds très écartés, la kettlebell tenue bras tendus entre les jambes. Il cible davantage l'intérieur des cuisses.",
   ["Ouvre les pointes de pied vers l'extérieur, à environ 45°.",
    "Laisse la kettlebell pendre au bout des bras, elle descend droit entre tes pieds.",
    "Pose les pieds sur deux steps pour descendre plus bas avec une grosse kettlebell.",
    "Inspire en descendant, souffle en remontant."],
   ["Genoux qui rentrent alors que les pieds sont ouverts.",
    "Tirer la kettlebell avec les bras.",
    "Buste qui plonge vers l'avant."],
   ['sumo squat', 'squat sumo KB', 'Kettlebell Sumo Squat'],
   ['Soulevé de terre sumo (barre)', 'Adduction assise (machine)', 'Presse à cuisses pieds écartés'], 'poly')
IMG('Squat sumo (kettlebell)', voir="Pieds très écartés, pointes ouvertes à 45°, kettlebell tenue à deux mains bras tendus entre les jambes.",
    depart="Debout, kettlebell qui pend devant le bassin.", arrivee="Cuisses parallèles, kettlebell près du sol entre les pieds.",
    angle=A_SQ, muscles="Quadriceps, grand fessier et adducteurs en rouge vif ; lombaires et abdos en rouge clair.")

FC('Squat sumo (haltère)',
   "Le squat sumo avec un haltère tenu vertical entre les jambes. Pieds larges, il insiste sur les adducteurs et les fessiers.",
   ["Tiens l'haltère par un seul disque, les deux mains l'une sur l'autre.",
    "Écarte les pieds bien plus que les épaules et garde les genoux au-dessus des orteils.",
    "Serre les fessiers en haut sans pousser le bassin vers l'avant.",
    "Inspire en descendant, souffle en remontant."],
   ["Pieds trop serrés : ça redevient un squat classique.",
    "Haltère qui se balance d'avant en arrière.",
    "Talons qui décollent."],
   ['sumo squat haltère', 'plié squat', 'Dumbbell Sumo Squat'],
   ['Fentes latérales (haltère)', 'Adduction assise (machine)', 'Soulevé de terre sumo (barre)'], 'poly')
IMG('Squat sumo (haltère)', voir="Pieds très écartés, pointes ouvertes, un haltère tenu debout par un disque entre les jambes.",
    depart="Debout, haltère qui pend devant le bassin.", arrivee="Cuisses parallèles, haltère entre les pieds, buste droit.",
    angle=A_SQ, muscles="Quadriceps, grand fessier et adducteurs en rouge vif ; lombaires et abdos en rouge clair.")

FC('Sissy squat',
   "Un squat où les genoux avancent loin et le corps bascule en arrière d'un bloc. Il isole les quadriceps sans aucune charge.",
   ["Tiens-toi à un poteau ou un rack d'une main pour l'équilibre.",
    "Monte sur la pointe des pieds et garde genoux, hanches et épaules alignés.",
    "Commence par une petite amplitude : le genou travaille beaucoup.",
    "Inspire en descendant, souffle en remontant."],
   ["Plier les hanches : ça devient un squat normal.",
    "Descendre trop bas dès le début avec des genoux sensibles.",
    "Lâcher la tension en bas."],
   ['sissy squat', 'Sissy Squat'],
   ['Leg extension (machine)', 'Hack squat (machine)', 'Presse à cuisses pieds bas (quadriceps)'], 'iso')
IMG('Sissy squat', voir="Sans charge, une main sur un poteau, sur la pointe des pieds, corps droit des genoux aux épaules.",
    depart="Debout sur la pointe des pieds, main sur le poteau.",
    arrivee="Genoux très en avant près du sol, corps penché en arrière d'un seul bloc.", angle=A_SQ,
    muscles="Quadriceps en rouge vif ; abdos en rouge clair.")

FC('Sissy squat (machine)',
   "Le sissy squat sur un appareil qui bloque les tibias et les chevilles. Plus stable, il permet d'ajouter de la charge.",
   ["Règle le boudin des tibias juste sous les genoux et cale bien tes talons.",
    "Tiens un disque contre ta poitrine quand le poids du corps devient facile.",
    "Garde les fesses serrées pour que le bassin reste aligné avec le buste.",
    "Inspire en descendant, souffle en remontant."],
   ["Casser au niveau des hanches.",
    "Boudin trop haut, sur la rotule.",
    "Remonter d'un coup en se jetant en avant."],
   ['sissy squat machine', 'Sissy Squat Machine'],
   ['Leg extension (machine)', 'Hack squat (machine)', 'Presse à cuisses pieds bas (quadriceps)'], 'iso')
IMG('Sissy squat (machine)', voir="Appareil à sissy squat, tibias calés sous le boudin, talons bloqués, disque tenu contre la poitrine.",
    depart="Debout dans l'appareil, corps droit.", arrivee="Genoux pliés en avant, corps penché en arrière d'un bloc.",
    angle=A_SQ, muscles="Quadriceps en rouge vif ; abdos en rouge clair.")

FC('Squat landmine',
   "Un squat avec le bout d'une barre ancrée au sol, tenu contre la poitrine. La trajectoire en arc est douce pour le dos.",
   ["Tiens le bout de la barre à deux mains, devant le sternum.",
    "Recule les pieds pour que la barre soit un peu penchée vers toi.",
    "Penche-toi légèrement dans la barre : elle t'aide à garder l'équilibre.",
    "Inspire en descendant, souffle en remontant."],
   ["Pieds trop près de la barre : tu bascules en arrière.",
    "Laisser la barre s'éloigner de la poitrine.",
    "Pousser avec les bras au lieu des jambes."],
   ['landmine squat', 'squat mine', 'Landmine Squat'],
   ['Presse à cuisses à 45° (machine)', 'Fentes avant (haltères)', 'Hack squat (machine)'], 'poly')
IMG('Squat landmine', voir="Barre ancrée au sol dans un support, bout chargé tenu à deux mains contre la poitrine.",
    depart="Debout, penché légèrement vers la barre.", arrivee="Cuisses parallèles, barre toujours contre le sternum.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat (élastique)',
   "Un squat avec un élastique coincé sous les pieds et passé sur les épaules. Plus tu montes, plus c'est dur.",
   ["Choisis un élastique qui reste un peu tendu même en bas du mouvement.",
    "Écarte les pieds sur l'élastique pour qu'il ne glisse pas.",
    "Pousse jusqu'aux jambes tendues : c'est en haut que l'élastique résiste le plus.",
    "Inspire en descendant, souffle en remontant."],
   ["Élastique mal placé qui glisse sous la chaussure.",
    "Laisser l'élastique tirer les épaules vers l'avant.",
    "Remonter à moitié pour éviter la tension."],
   ['squat élastique', 'band squat', 'Band Squat'],
   ['Fentes au poids du corps', 'Presse à cuisses (élastique, couché)', 'Montée sur banc au poids du corps'], 'poly')
IMG('Squat (élastique)', voir="Grand élastique sous les deux pieds, passé derrière la nuque sur les épaules, mains qui le tiennent.",
    depart="En bas, cuisses parallèles, élastique peu tendu.", arrivee="Debout, jambes tendues, élastique très tendu.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat aérien au-dessus de la tête (barre)',
   "Un squat avec la barre tenue bras tendus au-dessus de la tête. Il demande beaucoup de mobilité et de stabilité des épaules.",
   ["Prends la barre très large, à peu près comme pour l'arraché.",
    "Pousse la barre vers le plafond et garde les bras verrouillés tout le long.",
    "Commence avec un manche à balai pour travailler la mobilité.",
    "Inspire et gaine avant de descendre, souffle une fois debout."],
   ["Barre qui part vers l'avant en bas.",
    "Coudes qui plient sous la charge.",
    "Buste qui plonge en avant."],
   ['overhead squat', 'OHS', 'squat bras tendus', 'Overhead Squat'],
   ['Arraché (barre, complet en squat)', 'Fentes avant (barre)', 'Marche serveur (charge au-dessus de la tête)'], 'poly')
IMG('Squat aérien au-dessus de la tête (barre)', voir="Barre tenue prise très large, bras tendus au-dessus de la tête, pieds largeur d'épaules.",
    depart="Debout, barre au-dessus de la tête, bras verrouillés.",
    arrivee="Squat profond, barre au-dessus de la nuque, bras toujours tendus.", angle=A_SQ,
    muscles="Quadriceps et grand fessier en rouge vif ; épaules avant, abdos et lombaires en rouge clair.")

FC('Squat avec pause (barre)',
   "Le squat à la barre avec un arrêt de deux ou trois secondes en bas. Sans rebond, il renforce le point le plus dur.",
   ["Compte la pause dans ta tête, sans relâcher le gainage.",
    "Enlève environ 20 % de ta charge habituelle de squat.",
    "En pause, reste immobile : ni rebond, ni petites montées.",
    "Inspire avant de descendre et garde l'air pendant la pause, souffle en haut."],
   ["Se détendre en bas et perdre la position du dos.",
    "Pause trop courte, qui devient un rebond.",
    "Charger aussi lourd que sans pause."],
   ['paused squat', 'squat pause', 'Paused Squat'],
   ['Hack squat (machine)', 'Presse à cuisses à 45° (machine)', 'Fente bulgare (barre)'], 'poly')
IMG('Squat avec pause (barre)', voir="Barre sur le haut du dos, pieds largeur d'épaules, chronomètre visible pour la pause.",
    depart="Debout, barre sur le dos.", arrivee="Immobile en bas, cuisses sous la parallèle, buste gainé.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat à la ceinture (belt squat)',
   "Un squat où la charge pend à une ceinture autour des hanches. Les jambes travaillent lourd sans rien peser sur le dos.",
   ["Serre la ceinture sur le haut des hanches, pas sur le ventre.",
    "Tiens les poignées de la machine pour l'équilibre, sans tirer dessus.",
    "Tu peux descendre très bas : le dos n'est pas chargé.",
    "Inspire en descendant, souffle en remontant."],
   ["Ceinture trop haute qui écrase le ventre.",
    "Se hisser avec les bras.",
    "Pieds mal centrés sous la charge."],
   ['belt squat', 'squat ceinture', 'Belt Squat'],
   ['Presse à cuisses à 45° (machine)', 'Hack squat (machine)', 'Fentes avant (haltères)'], 'poly')
IMG('Squat à la ceinture (belt squat)', voir="Machine à belt squat, ceinture autour des hanches reliée à la charge, mains sur les poignées.",
    depart="Debout sur la plateforme, ceinture tendue.", arrivee="Squat profond, buste droit, charge qui pend entre les jambes.",
    angle=A_SQ, muscles="Quadriceps et grand fessier en rouge vif ; adducteurs en rouge clair.")

FC('Squat sumo (barre)',
   "Le squat sumo avec la barre sur le dos. Pieds très écartés, il charge lourd l'intérieur des cuisses et les fessiers.",
   ["Écarte les pieds environ une fois et demie la largeur des épaules.",
    "Garde le buste plus droit qu'en squat classique.",
    "Pousse les genoux vers les murs pendant toute la descente.",
    "Inspire et bloque l'air en descendant, souffle en haut."],
   ["Genoux qui rentrent.",
    "Pieds si écartés que tu ne peux plus descendre.",
    "Talons qui décollent."],
   ['sumo squat barre', 'squat large', 'Barbell Sumo Squat'],
   ['Soulevé de terre sumo (barre)', 'Presse à cuisses pieds écartés', 'Adduction assise (machine)'], 'poly')
IMG('Squat sumo (barre)', voir="Barre sur le haut du dos, pieds très écartés, pointes ouvertes vers l'extérieur.",
    depart="Debout, barre sur le dos, pieds larges.", arrivee="Cuisses parallèles, genoux au-dessus des pieds, buste droit.",
    angle=A_SQ, muscles="Quadriceps, grand fessier et adducteurs en rouge vif ; lombaires et abdos en rouge clair.")

FC('Pistol squat lesté (kettlebell)',
   "Le squat sur une jambe avec une kettlebell tenue devant la poitrine. La charge devant aide même à garder l'équilibre.",
   ["Maîtrise au moins cinq pistols propres sans charge avant d'en ajouter.",
    "Tiens la kettlebell par les cornes, bras pliés, collée à toi.",
    "Une kettlebell légère tendue devant toi fait un bon contrepoids.",
    "Inspire en descendant, souffle en remontant."],
   ["Charge trop lourde qui fait tomber en arrière.",
    "Genou qui rentre vers l'intérieur.",
    "Rebondir en bas."],
   ['pistol lesté', 'weighted pistol', 'Kettlebell Pistol Squat'],
   ['Fente bulgare (kettlebell, en goblet)', 'Presse à cuisses unilatérale', 'Montée sur banc (kettlebell)'], 'poly', unilateral=True)
IMG('Pistol squat lesté (kettlebell)', voir="Kettlebell tenue contre la poitrine, en appui sur une jambe, l'autre tendue devant.",
    depart="Debout sur une jambe, kettlebell contre le sternum.", arrivee="Squat complet sur une jambe, l'autre tendue au ras du sol.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat (safety bar)',
   "Le squat avec une barre spéciale à poignées avant et rembourrage. Plus doux pour les épaules, il sollicite aussi le haut du dos.",
   ["Tiens les poignées devant toi et tire-les vers le bas pour garder la barre en place.",
    "La barre pousse vers l'avant : garde la poitrine haute et le haut du dos serré.",
    "Pratique si tes épaules ou tes poignets supportent mal la barre classique.",
    "Inspire et gaine avant de descendre, souffle en haut."],
   ["Se laisser enrouler vers l'avant par la barre.",
    "Lâcher les poignées.",
    "Barre posée trop haut sur la nuque."],
   ['safety bar squat', 'SSB', 'squat barre de sécurité', 'Safety Bar Squat'],
   ['Hack squat (machine)', 'Presse à cuisses à 45° (machine)', 'Fente bulgare (barre)'], 'poly')
IMG('Squat (safety bar)', voir="Barre de sécurité rembourrée sur les épaules, mains sur les deux poignées avant.",
    depart="Debout, barre sur le dos, poignées tenues.", arrivee="Cuisses parallèles, poitrine haute, poignées toujours tenues.",
    angle=A_SQ, muscles=M_SQ)

FC('Front squat (kettlebells)',
   "Le front squat avec deux kettlebells posées sur les avant-bras, devant les épaules. Il gaine beaucoup le ventre.",
   ["Monte les kettlebells en position par un épaulé, pas en les soulevant aux bras.",
    "Poignets droits, coudes serrés contre le corps, kettlebells posées sur l'avant-bras.",
    "Garde le buste droit : les kettlebells tirent vers l'avant.",
    "Inspire en descendant, souffle en remontant."],
   ["Poignets pliés vers l'arrière.",
    "Coudes qui s'écartent.",
    "Dos qui s'arrondit en bas."],
   ['front squat KB', 'double kettlebell front squat', 'Kettlebell Front Squat'],
   ['Fentes (kettlebells)', 'Thruster (kettlebells)', 'Presse à cuisses pieds bas (quadriceps)'], 'poly')
IMG('Front squat (kettlebells)', voir="Deux kettlebells en appui sur les avant-bras devant les épaules, coudes serrés.",
    depart="Debout, kettlebells devant les épaules.", arrivee="Squat profond, buste droit, kettlebells toujours en place.",
    angle=A_SQ, muscles="Quadriceps en rouge vif ; grand fessier et abdos en rouge clair.")

FC('Squat (sangles TRX)',
   "Un squat en tenant des sangles suspendues. Elles aident à garder l'équilibre et à descendre plus bas.",
   ["Recule jusqu'à ce que les sangles soient tendues, bras tendus devant toi.",
    "Aide-toi des bras seulement pour l'équilibre, pas pour te relever.",
    "Lâche peu à peu les sangles au fil des séances.",
    "Inspire en descendant, souffle en remontant."],
   ["Tirer sur les sangles pour remonter.",
    "Laisser les sangles se détendre en bas.",
    "Partir trop en arrière avec les hanches."],
   ['squat TRX', 'squat suspendu', 'Suspension Squat'],
   ['Fentes au poids du corps', 'Montée sur banc au poids du corps', 'Presse à cuisses à 45° (machine)'], 'poly')
IMG('Squat (sangles TRX)', voir="Sangles suspendues tenues à deux mains, bras tendus devant, corps face au point d'ancrage.",
    depart="Debout, sangles tendues.", arrivee="Squat profond, fesses basses, bras tendus vers les sangles.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat cosaque',
   "Un squat très large où tu descends sur une jambe, l'autre tendue sur le côté. Il travaille la force et la souplesse des adducteurs.",
   ["Sur la jambe tendue, la pointe du pied monte vers le plafond.",
    "Le talon de la jambe pliée reste collé au sol.",
    "Tends les bras devant toi pour équilibrer, ou tiens-toi à un poteau au début.",
    "Inspire en descendant, souffle en remontant."],
   ["Dos qui s'arrondit pour descendre plus bas.",
    "Talon qui décolle sur la jambe pliée.",
    "Genou tendu qui se plie."],
   ['cossack squat', 'squat cosaque', 'Cossack Squat'],
   ['Fentes latérales au poids du corps', 'Adduction assise (machine)', 'Gainage Copenhagen (adducteurs)'], 'poly')
IMG('Squat cosaque', voir="Sans matériel, pieds très écartés, bras tendus devant.",
    depart="Debout, pieds très larges.", arrivee="Assis sur une jambe pliée, l'autre tendue sur le côté, pointe vers le haut.",
    angle=A_SQ, muscles="Quadriceps, adducteurs et grand fessier en rouge vif ; lombaires et abdos en rouge clair.")

FC('Front squat (haltères)',
   "Le front squat avec deux haltères posés sur les épaules. Il garde le buste droit et cible les quadriceps sans barre.",
   ["Pose un bout de chaque haltère sur le haut de l'épaule, coudes devant.",
    "Garde les coudes hauts pour que les haltères ne glissent pas.",
    "Une solution simple pour les quadriceps quand le rack est pris.",
    "Inspire en descendant, souffle en remontant."],
   ["Laisser les haltères tomber vers l'avant.",
    "Coudes qui baissent en bas.",
    "Arrondir le haut du dos."],
   ['front squat haltères', 'Dumbbell Front Squat'],
   ['Fentes avant (haltères)', 'Hack squat (machine)', 'Montée sur banc (haltères)'], 'poly')
IMG('Front squat (haltères)', voir="Deux haltères posés par un bout sur les épaules, coudes vers l'avant.",
    depart="Debout, haltères sur les épaules.", arrivee="Squat profond, buste droit, coudes hauts.",
    angle=A_SQ, muscles="Quadriceps en rouge vif ; grand fessier et abdos en rouge clair.")

FC('Squat pendulaire (pendulum, machine)',
   "Un squat sur une machine à balancier, le dos calé sur un dossier qui suit un arc. Les quadriceps sont très étirés en bas.",
   ["Place les pieds au milieu de la plateforme ; plus haut, les fessiers travaillent plus.",
    "Descends le plus bas possible, la machine guide le dos.",
    "Les épaules restent bien calées sous les appuis du début à la fin.",
    "Inspire en descendant, souffle en poussant."],
   ["Ne descendre qu'à moitié.",
    "Verrouiller les genoux en haut.",
    "Talons qui décollent de la plateforme."],
   ['pendulum squat', 'squat pendule', 'Pendulum Squat'],
   ['Hack squat (machine)', 'Leg extension (machine)', 'Presse à cuisses pieds bas (quadriceps)'], 'poly')
IMG('Squat pendulaire (pendulum, machine)', voir="Machine pendulum, dos sur le dossier mobile, épaules sous les appuis, pieds sur la plateforme inclinée.",
    depart="Jambes presque tendues dans la machine.", arrivee="Squat très profond, genoux devant les orteils, dos calé.",
    angle=A_SQ, muscles="Quadriceps en rouge vif ; grand fessier en rouge clair.")

FC('Squat sauté (barre)',
   "Un squat sauté avec une barre légère sur le dos. Il travaille la puissance des jambes pour les sports.",
   ["Prends une charge très légère, environ 20 % de ton squat.",
    "Ne descends qu'au quart ou à la moitié avant de sauter.",
    "Serre fort la barre contre le dos pour qu'elle ne rebondisse pas.",
    "Souffle en sautant, inspire à la réception."],
   ["Charger lourd : les réceptions deviennent dangereuses.",
    "Atterrir jambes tendues.",
    "Barre qui se décolle du dos en l'air."],
   ['jump squat barre', 'squat jump lesté', 'Barbell Jump Squat'],
   ['Saut sur box (box jump)', 'Épaulé debout (power clean)', 'Saut en longueur sans élan'], 'poly')
IMG('Squat sauté (barre)', voir="Barre légère sur le haut du dos, pieds largeur de hanches.",
    depart="Demi-squat, barre sur le dos.", arrivee="En l'air, jambes tendues, barre serrée sur le dos.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat barre basse (barre)',
   "Le squat avec la barre posée plus bas, sur l'arrière des épaules. Le buste penche plus, et les fessiers et le dos aident davantage.",
   ["Pose la barre juste sous l'os à l'arrière de l'épaule, mains assez larges.",
    "Garde les poignets droits : la barre repose sur le dos, pas sur les mains.",
    "Recule les hanches plus qu'en barre haute, buste plus penché.",
    "Inspire et bloque l'air en descendant, souffle en haut."],
   ["Barre qui glisse vers le bas du dos.",
    "Poignets cassés qui portent la charge.",
    "Remonter en levant les fesses d'abord."],
   ['low bar', 'squat low bar', 'Low-Bar Back Squat'],
   ['Soulevé de terre (barre)', 'Hip thrust (barre)', 'Presse à cuisses pieds hauts (fessiers, ischios)'], 'poly')
IMG('Squat barre basse (barre)', voir="Barre posée bas, sur l'arrière des épaules, mains larges, poignets droits.",
    depart="Debout, barre basse sur le dos.", arrivee="Cuisses parallèles, buste nettement penché en avant, dos plat.",
    angle=A_SQ, muscles="Grand fessier et quadriceps en rouge vif ; ischios, lombaires et adducteurs en rouge clair.")

FC('Squat avec rebond (pulse, haltère)',
   "Un squat où tu restes en bas pour faire de petits allers-retours. La tension ne s'arrête jamais et les cuisses brûlent vite.",
   ["Tiens l'haltère contre la poitrine pour garder le buste droit.",
    "Les rebonds font une dizaine de centimètres, entre la parallèle et un peu plus haut.",
    "Ne remonte jamais complètement pendant la série.",
    "Garde une respiration courte et régulière pendant les rebonds."],
   ["Remonter trop haut à chaque rebond.",
    "Rebonds si rapides qu'on perd le contrôle des genoux.",
    "Dos qui s'arrondit à cause de la fatigue."],
   ['pulse squat', 'squat pulsé', 'Pulse Squat'],
   ['Fentes avant (haltères)', 'Pont fessier (haltère)', 'Montée sur banc (haltères)'], 'poly')
IMG('Squat avec rebond (pulse, haltère)', voir="Un haltère tenu contre la poitrine, pieds largeur d'épaules.",
    depart="En bas du squat, cuisses parallèles.", arrivee="Dix centimètres plus haut, toujours en position de squat.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat (trap bar)',
   "Un squat en tenant une barre hexagonale à poignées hautes, bras le long du corps. La charge au centre ménage le dos.",
   ["Utilise les poignées hautes pour pouvoir descendre en vrai squat.",
    "Centre-toi bien dans l'hexagone, la charge passe au milieu des pieds.",
    "Plie davantage les genoux qu'au soulevé de terre : le buste reste droit.",
    "Inspire et gaine en bas, souffle en haut."],
   ["Le transformer en soulevé de terre, fesses hautes.",
    "Hausser les épaules en remontant.",
    "Se placer trop en avant dans la barre."],
   ['trap bar squat', 'squat hex bar', 'Trap Bar Squat'],
   ['Soulevé de terre (trap bar)', 'Presse à cuisses à 45° (machine)', 'Fentes avant (haltères)'], 'poly')
IMG('Squat (trap bar)', voir="Barre hexagonale, debout au centre, mains sur les poignées hautes, bras tendus.",
    depart="Debout, barre tenue bras tendus.", arrivee="Squat profond, buste droit, barre près du sol.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat sauté (haltères)',
   "Un squat sauté avec un haltère léger dans chaque main. Il ajoute un peu de charge pour travailler la puissance.",
   ["Prends des haltères légers, sous le quart de ton poids de corps.",
    "Bras tendus, les haltères ne bougent pas pendant le saut.",
    "Prends une seconde au sol pour te replacer entre chaque saut.",
    "Souffle en sautant, inspire à la réception."],
   ["Haltères qui tapent les cuisses.",
    "Réception bruyante, jambes raides.",
    "Charger lourd au point de ne plus décoller."],
   ['jump squat haltères', 'Dumbbell Jump Squat'],
   ['Saut sur box (box jump)', 'Saut en longueur sans élan', 'Fentes avant (haltères)'], 'poly')
IMG('Squat sauté (haltères)', voir="Un haltère léger dans chaque main, bras le long du corps.",
    depart="Demi-squat, haltères le long des jambes.", arrivee="En l'air, jambes tendues, bras toujours le long du corps.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat sauté (trap bar)',
   "Un saut en tenant une barre hexagonale chargée. La charge au centre rend le saut lesté plus sûr qu'avec la barre sur le dos.",
   ["Prends les poignées hautes et une charge légère.",
    "Saute vers le haut, pas vers l'avant : la barre reste centrée.",
    "Repose la barre au sol et replace-toi entre chaque saut si besoin.",
    "Souffle en sautant, inspire à la réception."],
   ["Bras pliés qui tirent la barre.",
    "Atterrir talons d'abord.",
    "Enchaîner fatigué avec un dos qui s'arrondit."],
   ['trap bar jump', 'saut hex bar', 'Trap Bar Jump Squat'],
   ['Épaulé debout (power clean)', 'Saut sur box (box jump)', 'Soulevé de terre (trap bar)'], 'poly')
IMG('Squat sauté (trap bar)', voir="Barre hexagonale chargée léger, tenue aux poignées hautes, bras tendus.",
    depart="Demi-squat au centre de la barre.", arrivee="En l'air, jambes tendues, barre au bout des bras.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat aérien unilatéral (kettlebell)',
   "Un squat avec une seule kettlebell tenue bras tendu au-dessus de la tête. Il travaille jambes, épaule et gainage contre la rotation.",
   ["Monte la kettlebell au-dessus de la tête avant de descendre, bras verrouillé.",
    "Regarde la kettlebell ou devant toi, mais garde le bras à la verticale.",
    "Tends l'autre bras sur le côté pour l'équilibre.",
    "Inspire en descendant, souffle en remontant."],
   ["Bras qui part vers l'avant.",
    "Buste qui se tord vers le côté chargé.",
    "Coude qui plie en bas."],
   ['overhead squat un bras', 'single arm OHS', 'Single-Arm Overhead Squat'],
   ['Marche serveur (charge au-dessus de la tête)', 'Turkish get-up (kettlebell)', 'Windmill (kettlebell)'], 'poly', unilateral=True)
IMG('Squat aérien unilatéral (kettlebell)', voir="Une kettlebell tenue bras tendu au-dessus de la tête, l'autre bras ouvert sur le côté.",
    depart="Debout, kettlebell en haut, bras verrouillé.", arrivee="Squat profond, bras chargé toujours vertical.",
    angle=A_SQ, muscles="Quadriceps et grand fessier en rouge vif ; abdos, obliques et épaule avant en rouge clair.")

FC('Pistol squat assisté',
   "Le squat sur une jambe en tenant des sangles ou un support. Les bras soulagent juste ce qu'il faut pour apprendre le mouvement.",
   ["Tiens les sangles bras tendus, sans tirer au début de la descente.",
    "Aide-toi des bras seulement dans la partie dure de la remontée.",
    "Réduis l'aide peu à peu : une main, puis deux doigts.",
    "Inspire en descendant, souffle en remontant."],
   ["Se hisser uniquement avec les bras.",
    "Jambe libre qui touche le sol.",
    "Genou qui rentre vers l'intérieur."],
   ['pistol assisté', 'assisted pistol', 'Assisted Pistol Squat'],
   ['Fente bulgare au poids du corps', 'Montée sur banc au poids du corps', 'Presse à cuisses unilatérale'], 'poly', unilateral=True)
IMG('Pistol squat assisté', voir="Sangles suspendues tenues à deux mains, appui sur une jambe, l'autre tendue devant.",
    depart="Debout sur une jambe, sangles tendues.", arrivee="Squat complet sur une jambe, bras tendus vers les sangles.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat cosaque (haltère)',
   "Le squat cosaque avec un haltère tenu devant la poitrine. La charge t'aide à descendre et rend l'effort plus intense.",
   ["Tiens l'haltère en goblet : il sert aussi de contrepoids vers l'avant.",
    "Change de côté en restant bas, sans te relever complètement.",
    "Ne cherche pas la profondeur maximale avec la charge si tes adducteurs tirent trop.",
    "Inspire en descendant, souffle en remontant."],
   ["Haltère trop lourd qui arrondit le dos.",
    "Talon de la jambe pliée qui se lève.",
    "Pied de la jambe tendue qui reste à plat."],
   ['cossack squat haltère', 'Dumbbell Cossack Squat'],
   ['Fentes latérales (haltère)', 'Adduction assise (machine)', 'Presse à cuisses pieds écartés'], 'poly')
IMG('Squat cosaque (haltère)', voir="Haltère tenu en goblet contre la poitrine, pieds très écartés.",
    depart="Debout, pieds très larges, haltère contre le sternum.",
    arrivee="Assis sur une jambe pliée, l'autre tendue sur le côté, pointe vers le haut.", angle=A_SQ,
    muscles="Quadriceps et grand fessier en rouge vif ; adducteurs, lombaires et abdos en rouge clair.")

FC('Squat crevette (shrimp)',
   "Un squat sur une jambe, l'autre pliée et tenue derrière toi. Le genou arrière vient frôler le sol.",
   ["Tiens ton pied arrière avec la main du même côté.",
    "Penche le buste en avant pour garder l'équilibre au-dessus du pied d'appui.",
    "Pose un coussin sous le genou arrière pour savoir quand t'arrêter.",
    "Inspire en descendant, souffle en remontant."],
   ["Laisser le genou arrière taper le sol.",
    "Talon d'appui qui décolle.",
    "Se relever en lâchant le pied arrière."],
   ['shrimp squat', 'squat crevette', 'Shrimp Squat'],
   ['Fente bulgare au poids du corps', 'Fentes arrière (haltères)', 'Presse à cuisses unilatérale'], 'poly', unilateral=True)
IMG('Squat crevette (shrimp)', voir="Sans matériel, en appui sur une jambe, l'autre pliée derrière, pied tenu par la main.",
    depart="Debout sur une jambe, pied arrière tenu.", arrivee="Genou arrière qui frôle le sol, buste penché en avant.",
    angle=A_SQ, muscles=M_SQ)

FC('Front squat unilatéral (kettlebell)',
   "Un front squat avec une seule kettlebell posée sur un avant-bras. La charge d'un seul côté oblige le tronc à résister.",
   ["Garde les épaules à la même hauteur : ne penche pas vers la kettlebell.",
    "Serre le poing de l'autre main et gaine comme si on allait te pousser.",
    "Fais toutes les répétitions d'un côté, puis change.",
    "Inspire en descendant, souffle en remontant."],
   ["Buste qui se tord vers le côté chargé.",
    "Coude qui s'écarte et kettlebell qui glisse.",
    "Prendre trop lourd dès le départ."],
   ['front squat un bras', 'offset squat', 'Single-Arm Kettlebell Front Squat'],
   ['Fentes (kettlebells)', 'Marche en rack (charges aux épaules)', 'Gainage latéral'], 'poly', unilateral=True)
IMG('Front squat unilatéral (kettlebell)', voir="Une seule kettlebell posée sur l'avant-bras devant une épaule, l'autre bras libre.",
    depart="Debout, kettlebell devant l'épaule.", arrivee="Squat profond, épaules à niveau, buste droit.",
    angle=A_SQ, muscles="Quadriceps en rouge vif ; grand fessier, abdos et obliques en rouge clair.")

FC('Squat (Smith machine)',
   "Le squat sur une barre guidée par des rails. L'équilibre est géré par la machine, et tu peux avancer les pieds.",
   ["Avance un peu les pieds devant la barre pour garder le dos bien droit.",
    "Repère les crochets et tourne les poignets pour bloquer la barre à tout moment.",
    "Règle les butées de sécurité juste sous ta position la plus basse.",
    "Inspire en descendant, souffle en remontant."],
   ["Pieds juste sous la barre : les genoux partent loin devant.",
    "Oublier de régler les butées.",
    "Se reposer en haut en verrouillant les genoux."],
   ['squat Smith', 'squat barre guidée', 'Smith Machine Squat'],
   ['Hack squat (machine)', 'Presse à cuisses à 45° (machine)', 'Fente bulgare (Smith machine)'], 'poly')
IMG('Squat (Smith machine)', voir="Barre guidée sur rails posée sur le haut du dos, pieds un peu en avant de la barre.",
    depart="Debout, barre déverrouillée sur le dos.", arrivee="Cuisses parallèles, dos droit, barre dans les rails.",
    angle=A_SQ, muscles=M_SQ)

FC('V-squat (machine)',
   "Un squat sur une machine en V où les épaules poussent des appuis inclinés. Le dos est calé et les jambes poussent lourd.",
   ["Cale bien le haut du dos contre le coussin et les épaules sous les appuis.",
    "Pieds plus hauts pour les fessiers, plus bas pour les quadriceps.",
    "Freine la descente : la machine prend de la vitesse en bas.",
    "Inspire en descendant, souffle en poussant."],
   ["Laisser les épaules glisser des appuis.",
    "Rebondir en bas.",
    "Verrouiller les genoux en haut."],
   ['V squat', 'V-Squat Machine'],
   ['Hack squat (machine)', 'Presse à cuisses à 45° (machine)', 'Leg extension (machine)'], 'poly')
IMG('V-squat (machine)', voir="Machine V-squat, épaules sous les appuis inclinés, pieds sur la plateforme.",
    depart="Jambes presque tendues dans la machine.", arrivee="Cuisses parallèles à la plateforme, dos calé.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat (sac lesté / sandbag)',
   "Un squat avec un sac lesté serré contre la poitrine ou posé sur l'épaule. La charge bouge et oblige à bien gainer.",
   ["Serre le sac contre toi en le prenant par en dessous, comme un gros carton.",
    "Sur l'épaule, change de côté à chaque série.",
    "Choisis un sac à moitié rempli au début : il est plus facile à tenir.",
    "Inspire en descendant, souffle en remontant."],
   ["Laisser le sac glisser vers le ventre.",
    "Dos qui s'arrondit pour suivre le sac.",
    "Garder toujours le sac sur la même épaule."],
   ['sandbag squat', 'squat sac', 'Sandbag Squat'],
   ['Fentes avant (haltères)', 'Marche en rack (charges aux épaules)', 'Montée sur banc (haltères)'], 'poly')
IMG('Squat (sac lesté / sandbag)', voir="Sac lesté serré à deux bras contre la poitrine, pieds largeur d'épaules.",
    depart="Debout, sac contre la poitrine.", arrivee="Cuisses parallèles, sac toujours serré, buste droit.",
    angle=A_SQ, muscles=M_SQ)

FC('Squat isométrique contre le mur (chaise)',
   "Tu restes assis dans le vide, dos au mur, cuisses parallèles au sol. Les quadriceps brûlent sans bouger.",
   ["Genoux à 90° au-dessus des chevilles, ni devant, ni derrière.",
    "Pose les mains sur la poitrine, pas sur les cuisses.",
    "Pour progresser, tiens plus longtemps ou pose un disque sur les cuisses.",
    "Respire calmement et régulièrement, sans bloquer l'air."],
   ["Mains qui poussent sur les genoux.",
    "Fesses plus hautes que les genoux.",
    "Bloquer sa respiration."],
   ['chaise', 'wall sit', 'la chaise', 'squat mural', 'Wall Sit'],
   ['Leg extension (machine)', 'Fentes au poids du corps', 'Pont fessier tenu (isométrique)'], 'tenue')
IMG('Squat isométrique contre le mur (chaise)', voir="Dos plaqué contre un mur, cuisses parallèles au sol, genoux à 90°, mains sur la poitrine.",
    depart="Debout dos au mur, pieds avancés.", arrivee="Assis dans le vide, cuisses à l'horizontale, position tenue.",
    angle=A_SQ, muscles="Quadriceps en rouge vif ; grand fessier en rouge clair.")


# ===== Famille pushdown (angle commun : de profil) ============================================================
A_PD = "De profil, côté du bras qui travaille."
M_PD = "Triceps (chefs latéral et médial) en rouge vif ; chef long du triceps en rouge clair."

IMG('Extension poulie haute (barre droite)', voir="Poulie haute avec barre droite, prise en pronation largeur d'épaules, coudes collés aux côtes.",
    depart="Avant-bras à l'horizontale, barre à hauteur de poitrine.", arrivee="Bras tendus, barre devant les cuisses.",
    angle=A_PD, muscles=M_PD)

FC('Extension poulie haute (corde)',
   "La version à la corde de l'extension poulie haute. La corde permet d'écarter les mains en bas pour bien contracter les triceps.",
   ["Tiens la corde juste sous les boules, pouces vers le haut.",
    "En bas, écarte les deux bouts de la corde vers l'extérieur des cuisses.",
    "Prends un peu moins lourd qu'à la barre : la contraction compte plus que la charge.",
    "Souffle en poussant, inspire en remontant."],
   ["Laisser les mains se rejoindre en bas.",
    "Coudes qui s'écartent du corps.",
    "Remonter la corde jusqu'au menton."],
   ['pushdown corde', 'rope pushdown', 'triceps corde', 'Rope Triceps Pushdown'],
   ['Barre au front (barre EZ)', 'Dips sur banc', 'Pompes diamant'], 'iso')
IMG('Extension poulie haute (corde)', voir="Poulie haute avec corde, prise neutre pouces vers le haut, coudes collés aux côtes.",
    depart="Avant-bras à l'horizontale, mains près de la poitrine.", arrivee="Bras tendus, bouts de la corde écartés à côté des cuisses.",
    angle=A_PD, muscles=M_PD)

FC('Extension triceps (machine)',
   "L'extension des triceps sur une machine guidée, assis. Les bras sont calés : il ne reste plus qu'à pousser.",
   ["Règle le siège pour que tes coudes soient en face de l'axe de la machine.",
    "Pose bien l'arrière des bras sur le coussin et laisse-les-y.",
    "Garde le dos contre le dossier pendant toute la série.",
    "Souffle en poussant, inspire en revenant."],
   ["Siège trop haut : les épaules font le travail.",
    "Décoller les coudes du coussin.",
    "Revenir trop vite et laisser claquer les poids."],
   ['machine triceps', 'triceps machine', 'Triceps Extension Machine'],
   ['Dips assistés (machine)', 'Barre au front (barre EZ)', 'Pompes diamant'], 'iso')
IMG('Extension triceps (machine)', voir="Machine à triceps assise, arrière des bras sur le coussin incliné, mains sur les poignées.",
    depart="Coudes pliés à 90°, poignées près des épaules.", arrivee="Bras tendus, poignées en bas.",
    angle=A_PD, muscles=M_PD)

FC('Extension poulie haute unilatérale',
   "L'extension poulie haute un bras à la fois, avec une poignée. Chaque triceps travaille seul, ce qui corrige les écarts entre les bras.",
   ["Mets-toi de trois quarts face à la poulie, câble devant l'épaule qui travaille.",
    "Pose l'autre main sur la hanche ou sur la machine pour rester stable.",
    "Commence par ton bras le plus faible et fais le même nombre de l'autre côté.",
    "Souffle en poussant, inspire en remontant."],
   ["Tourner le buste pour pousser.",
    "Coude qui avance au retour.",
    "Faire plus de répétitions avec le bras fort."],
   ['pushdown un bras', 'triceps poulie unilatéral', 'Single-Arm Triceps Pushdown'],
   ['Kickback (haltère)', 'Extension au-dessus de la tête unilatérale (haltère)', 'Dips sur banc'], 'iso', unilateral=True)
IMG('Extension poulie haute unilatérale', voir="Poulie haute avec poignée simple, tenue d'une main, coude collé aux côtes.",
    depart="Avant-bras à l'horizontale.", arrivee="Bras tendu le long du corps, main à côté de la cuisse.",
    angle=A_PD, muscles=M_PD)

FC('Extension poulie haute prise inversée',
   "L'extension poulie haute avec les paumes vers le haut. La prise inversée oblige à garder les coudes serrés et cible le chef médial.",
   ["Prends la barre paumes vers le plafond, mains un peu plus serrées que les épaules.",
    "Prends nettement plus léger que la prise normale : les poignets limitent.",
    "Garde les poignets bien droits, dans le prolongement des avant-bras.",
    "Souffle en poussant, inspire en remontant."],
   ["Poignets qui se plient vers l'arrière.",
    "Charge trop lourde qui fait lever les coudes.",
    "Pencher le buste pour finir le mouvement."],
   ['reverse pushdown', 'pushdown prise supination', 'Reverse-Grip Triceps Pushdown'],
   ['Kickback (poulie)', 'Barre au front (barre EZ)', 'Pompes prise serrée (triceps)'], 'iso')
IMG('Extension poulie haute prise inversée', voir="Poulie haute avec barre droite, prise paumes vers le haut, coudes collés aux côtes.",
    depart="Avant-bras à l'horizontale, paumes vers le haut.", arrivee="Bras tendus, barre devant les cuisses.",
    angle=A_PD, muscles=M_PD)

FC('Extension croisée à la poulie (cross-body)',
   "Une extension un bras où le câble traverse devant le corps. Le bras pousse vers l'extérieur, ce qui change l'angle de travail.",
   ["Prends le câble de la poulie haute opposée, sans poignée ou avec une poignée simple.",
    "Pars avec la main près de l'épaule opposée.",
    "Tends le bras vers l'extérieur en gardant le coude à la même place.",
    "Souffle en tendant, inspire en revenant."],
   ["Coude qui bouge et transforme l'exercice en tirage.",
    "Tourner le buste vers la poulie.",
    "Revenir trop vite."],
   ['cross body pushdown', 'extension croisée', 'Cross-Body Cable Triceps Extension'],
   ['Kickback (poulie)', 'Extension au-dessus de la tête unilatérale (poulie)', 'Dips buste droit (triceps)'], 'iso', unilateral=True)
IMG('Extension croisée à la poulie (cross-body)', voir="Poulie haute du côté opposé, câble tenu d'une main qui passe devant le corps.",
    depart="Main près de l'épaule opposée, coude plié devant la poitrine.", arrivee="Bras tendu vers l'extérieur, à côté de la hanche.",
    angle=A_PD, muscles=M_PD)

FC('Extension vers le bas (élastique)',
   "L'extension des triceps avec un élastique accroché en hauteur. Parfaite à la maison ou en voyage.",
   ["Accroche l'élastique en haut d'une porte ou d'une barre bien solide.",
    "Recule d'un pas si l'élastique est trop mou en haut du mouvement.",
    "Marque une pause bras tendus : c'est là que l'élastique tire le plus.",
    "Souffle en poussant, inspire en remontant."],
   ["Point d'accroche qui glisse ou qui cède.",
    "Coudes qui partent vers l'avant.",
    "Laisser l'élastique remonter d'un coup."],
   ['pushdown élastique', 'triceps élastique', 'Band Triceps Pushdown'],
   ['Dips sur chaise', 'Pompes diamant', 'Extension au-dessus de la tête (élastique)'], 'iso')
IMG('Extension vers le bas (élastique)', voir="Élastique accroché en haut d'une porte, tenu à deux mains, coudes collés aux côtes.",
    depart="Avant-bras à l'horizontale, élastique peu tendu.", arrivee="Bras tendus vers le bas, élastique très tendu.",
    angle=A_PD, muscles=M_PD)

FC('Extension poulie haute (barre en V)',
   "L'extension poulie haute avec une barre en V. La prise mi-neutre est confortable pour les poignets et permet de charger lourd.",
   ["Place les pouces en haut de la barre en V, mains serrées.",
    "La barre doit descendre jusqu'aux cuisses sans que les coudes bougent.",
    "Bonne option pour charger lourd si la barre droite fait mal aux poignets.",
    "Souffle en poussant, inspire en remontant."],
   ["Se pencher au-dessus de la barre.",
    "Coudes qui s'écartent sous la charge.",
    "Amplitude trop courte en haut."],
   ['V-bar pushdown', 'pushdown barre V', 'V-Bar Triceps Pushdown'],
   ['Développé couché prise serrée (barre)', 'Dips (machine guidée)', 'Barre au front (barre droite)'], 'iso')
IMG('Extension poulie haute (barre en V)', voir="Poulie haute avec barre en V, mains serrées en prise mi-neutre, coudes collés aux côtes.",
    depart="Avant-bras à l'horizontale.", arrivee="Bras tendus, barre en V devant les cuisses.",
    angle=A_PD, muscles=M_PD)

FC('Extension poulie haute unilatérale prise inversée',
   "L'extension poulie haute à un bras, paume vers le haut. Elle isole bien le triceps avec une charge légère.",
   ["Tiens la poignée paume vers le plafond, le petit doigt côté machine.",
    "Avant-bras et poignet restent alignés du début à la fin.",
    "Choisis une charge légère et fais des répétitions lentes et propres.",
    "Souffle en poussant, inspire en remontant."],
   ["Tourner la paume vers le bas en cours de route.",
    "Coude qui sort sur le côté.",
    "Compenser avec l'épaule."],
   ['pushdown inversé un bras', 'Single-Arm Reverse Pushdown'],
   ['Kickback (haltère)', 'Kickback (poulie)', 'Pompes diamant'], 'iso', unilateral=True)
IMG('Extension poulie haute unilatérale prise inversée', voir="Poulie haute avec poignée simple tenue d'une main, paume vers le haut, coude collé aux côtes.",
    depart="Avant-bras à l'horizontale, paume vers le haut.", arrivee="Bras tendu le long du corps.",
    angle=A_PD, muscles=M_PD)


# ===== Famille leg_curl (angle commun : de profil) ============================================================
A_LC = "De profil, côté de la jambe qui travaille."
M_LC = "Ischio-jambiers en rouge vif ; mollets en rouge clair."

IMG('Leg curl assis (machine)', voir="Machine de leg curl assise, boudin du dessus sur les cuisses, boudin du bas derrière les chevilles.",
    depart="Jambes presque tendues devant, genoux face à l'axe.", arrivee="Talons ramenés sous le siège, genoux pliés au maximum.",
    angle=A_LC, muscles=M_LC)

FC('Leg curl couché (machine)',
   "Le leg curl allongé sur le ventre. La hanche est tendue, ce qui fait travailler les ischios dans une autre position que le leg curl assis.",
   ["Place le boudin juste au-dessus des talons, pas sur les mollets.",
    "Appuie le bassin contre le banc pendant tout le mouvement.",
    "Pointe un peu les pieds vers toi pour mieux sentir les ischios.",
    "Souffle en pliant, inspire en revenant."],
   ["Lever les fesses pour aider.",
    "Donner un coup pour lancer la charge.",
    "Laisser les poids retomber en bas."],
   ['leg curl couché', 'lying leg curl', 'ischios couché', 'Lying Leg Curl'],
   ['Soulevé de terre roumain (haltères)', 'Good morning (barre)', 'Swing à deux mains (kettlebell)'], 'iso')
IMG('Leg curl couché (machine)', voir="Machine de leg curl couché, à plat ventre, boudin derrière les chevilles, mains sur les poignées.",
    depart="Jambes tendues, bassin collé au banc.", arrivee="Talons ramenés vers les fesses, bassin toujours collé.",
    angle=A_LC, muscles=M_LC)

FC('Glute-ham raise (GHR)',
   "Sur un banc spécial, tu remontes le corps en pliant les genoux, pieds bloqués. Ischios et fessiers travaillent ensemble, et fort.",
   ["Règle le banc pour que tes genoux soient juste derrière le coussin.",
    "Pousse les pieds contre la plaque et serre les fessiers en montant.",
    "Débute en t'aidant des mains ou avec un élastique.",
    "Souffle en remontant, inspire en redescendant."],
   ["Plier les hanches au lieu des genoux.",
    "Genoux posés sur le coussin : ça bloque le mouvement.",
    "Se laisser tomber à la descente."],
   ['GHR', 'glute ham raise', 'Glute-Ham Raise'],
   ['Soulevé de terre roumain (barre)', 'Extension lombaire (banc à 45°)', 'Reverse hyperextension (machine)'], 'poly')
IMG('Glute-ham raise (GHR)', voir="Banc GHR, pieds calés contre la plaque, cuisses sur le coussin rond, corps à l'horizontale.",
    depart="Corps à l'horizontale, tête vers le sol, hanches tendues.", arrivee="Corps vertical, genoux pliés à 90°.",
    angle=A_LC, muscles="Ischio-jambiers et grand fessier en rouge vif ; mollets en rouge clair.")

FC('Leg curl debout unilatéral (machine)',
   "Le leg curl debout, une jambe à la fois. Chaque ischio travaille seul, la hanche est tendue.",
   ["Cale la cuisse contre le coussin avant et tiens bien les poignées.",
    "La jambe d'appui reste légèrement fléchie.",
    "Garde la cuisse immobile : seule la jambe du bas bouge.",
    "Souffle en pliant, inspire en revenant."],
   ["Cambrer le dos pour ramener le talon.",
    "Laisser la cuisse avancer.",
    "Revenir trop vite."],
   ['leg curl debout', 'standing leg curl', 'Standing Leg Curl'],
   ['Soulevé de terre roumain unilatéral (kettlebell)', 'Soulevé de terre jambes tendues (haltères)', 'Pull-through (poulie basse, corde)'], 'iso', unilateral=True)
IMG('Leg curl debout unilatéral (machine)', voir="Machine de leg curl debout, cuisse contre le coussin, boudin derrière une cheville.",
    depart="Jambe tendue, cuisse contre le coussin.", arrivee="Talon ramené vers la fesse, cuisse immobile.",
    angle=A_LC, muscles=M_LC)

FC('Leg curl unilatéral couché (machine)',
   "Le leg curl couché fait une jambe à la fois. Utile quand un ischio est plus faible que l'autre.",
   ["Pose la jambe qui ne travaille pas à côté du boudin, détendue.",
    "Prends à peu près la moitié de ta charge à deux jambes, puis ajuste.",
    "Garde les hanches bien à plat : le bassin ne doit pas tourner.",
    "Souffle en pliant, inspire en revenant."],
   ["Bassin qui pivote d'un côté.",
    "Fesses qui se lèvent.",
    "Faire plus de répétitions avec la bonne jambe."],
   ['leg curl une jambe', 'Single-Leg Lying Leg Curl'],
   ['Soulevé de terre roumain unilatéral (kettlebell)', 'Pont fessier unilatéral', 'Good morning (barre)'], 'iso', unilateral=True)
IMG('Leg curl unilatéral couché (machine)', voir="Machine de leg curl couché, boudin derrière une seule cheville, l'autre jambe posée à côté.",
    depart="Jambe tendue, bassin collé au banc.", arrivee="Talon ramené vers la fesse.",
    angle=A_LC, muscles=M_LC)

FC('Leg curl nordique (nordic curl)',
   "À genoux, pieds bloqués, tu te laisses tomber vers l'avant le plus lentement possible. Un des exercices les plus durs pour les ischios.",
   ["Cale tes chevilles sous un banc lourd, une barre chargée ou demande à quelqu'un de les tenir.",
    "Mets un coussin épais sous les genoux.",
    "Freine la descente le plus longtemps possible, puis rattrape-toi avec les mains comme une pompe.",
    "Inspire en descendant, souffle en te repoussant."],
   ["Plier les hanches pour freiner.",
    "Lâcher d'un coup dès le début.",
    "Pieds mal bloqués qui se soulèvent."],
   ['nordic', 'nordic curl', 'nordic hamstring', 'Nordic Hamstring Curl'],
   ['Soulevé de terre roumain (barre)', 'Good morning au poids du corps', 'Pont fessier pieds surélevés'], 'iso')
IMG('Leg curl nordique (nordic curl)', voir="À genoux sur un coussin, chevilles bloquées sous un banc, corps droit des genoux à la tête.",
    depart="À genoux, corps vertical, bras croisés devant.", arrivee="Corps presque à plat vers le sol, mains prêtes à se poser.",
    angle=A_LC, muscles=M_LC)

FC('Leg curl sur Swiss ball',
   "Allongé sur le dos, talons sur un gros ballon, tu le ramènes vers toi en gardant les hanches levées. Ischios et fessiers travaillent ensemble.",
   ["Lève les hanches avant de ramener le ballon et garde-les en l'air.",
    "Écarte les bras au sol, paumes vers le bas, pour la stabilité.",
    "Quand c'est facile, fais-le sur une seule jambe.",
    "Souffle en ramenant le ballon, inspire en le repoussant."],
   ["Fesses qui retombent au retour.",
    "Ballon qui part sur le côté.",
    "Aller trop vite et perdre le contrôle."],
   ['leg curl ballon', 'swiss ball curl', 'Stability Ball Leg Curl'],
   ['Pont fessier sur Swiss ball', 'Pont fessier pieds surélevés', 'Soulevé de terre roumain (haltères)'], 'iso')
IMG('Leg curl sur Swiss ball', voir="Allongé sur le dos, talons sur un gros ballon, bras écartés au sol, hanches levées.",
    depart="Jambes tendues sur le ballon, corps droit des épaules aux pieds.", arrivee="Ballon ramené sous les fesses, genoux pliés, hanches hautes.",
    angle=A_LC, muscles="Ischio-jambiers et grand fessier en rouge vif ; mollets en rouge clair.")

FC('Leg curl (poulie, cheville)',
   "Le leg curl debout à la poulie basse, une sangle à la cheville. Une solution quand il n'y a pas de machine à leg curl.",
   ["Attache la sangle autour de la cheville et recule d'un pas pour tendre le câble.",
    "Tiens-toi à la machine et penche-toi un peu en avant.",
    "Garde le genou qui travaille à côté de l'autre, sans le laisser avancer.",
    "Souffle en pliant, inspire en revenant."],
   ["Cuisse qui part en avant.",
    "Câble trop court : aucune tension en bas.",
    "Cambrer le dos pour aider."],
   ['leg curl poulie', 'cable leg curl', 'Cable Leg Curl'],
   ['Pull-through (poulie basse, corde)', 'Soulevé de terre roumain (haltères)', 'Good morning (barre)'], 'iso', unilateral=True)
IMG('Leg curl (poulie, cheville)', voir="Poulie basse avec sangle à la cheville, debout face à la machine, mains sur le montant.",
    depart="Jambe tendue, câble tendu.", arrivee="Talon ramené vers la fesse, genou aligné avec l'autre.",
    angle=A_LC, muscles=M_LC)

FC('Leg curl (haltère entre les pieds)',
   "Allongé sur le ventre, un haltère coincé entre les pieds, tu le ramènes vers les fesses. Une solution sans machine.",
   ["Demande à quelqu'un de placer l'haltère entre tes pieds, ou prends-le assis avant de t'allonger.",
    "Serre fort les pieds autour du disque du haut.",
    "Arrête-toi quand tes tibias sont verticaux : au-delà, l'haltère risque de tomber.",
    "Souffle en pliant, inspire en revenant."],
   ["Haltère trop lourd qui glisse.",
    "Fesses qui se lèvent.",
    "Dépasser la verticale avec les tibias."],
   ['leg curl haltère', 'Dumbbell Leg Curl'],
   ['Soulevé de terre roumain (haltères)', 'Soulevé de terre jambes tendues (haltères)', 'Pont fessier pieds surélevés'], 'iso')
IMG('Leg curl (haltère entre les pieds)', voir="À plat ventre sur un banc plat, un haltère tenu debout entre les pieds.",
    depart="Jambes tendues, haltère au bout des pieds.", arrivee="Tibias verticaux, haltère au-dessus des genoux.",
    angle=A_LC, muscles=M_LC)

FC('Leg curl nordique assisté (élastique)',
   "Le nordic curl avec un élastique attaché en hauteur et passé sous les aisselles. L'élastique t'aide là où c'est le plus dur.",
   ["Accroche l'élastique derrière toi, à hauteur de tête ou plus haut.",
    "Prends un élastique plus fin quand tu freines jusqu'en bas sans difficulté.",
    "Garde le corps bien droit des genoux à la tête.",
    "Inspire en descendant, souffle en remontant."],
   ["Laisser l'élastique faire tout le travail.",
    "Plier les hanches.",
    "Élastique mal fixé qui glisse."],
   ['nordic assisté', 'band nordic', 'Band-Assisted Nordic Curl'],
   ['Good morning au poids du corps', 'Pont fessier pieds surélevés', 'Soulevé de terre roumain (haltères)'], 'iso')
IMG('Leg curl nordique assisté (élastique)', voir="À genoux, chevilles bloquées, élastique accroché derrière et passé sur la poitrine.",
    depart="Corps vertical, élastique tendu.", arrivee="Corps penché vers l'avant, freiné par l'élastique.",
    angle=A_LC, muscles=M_LC)

FC('Leg curl (élastique)',
   "Le leg curl allongé sur le ventre, un élastique attaché aux chevilles. Pratique à la maison.",
   ["Attache l'élastique à un pied de meuble lourd, à hauteur des pieds.",
    "Éloigne-toi du point d'accroche pour que l'élastique soit tendu dès le départ.",
    "Fais des répétitions lentes : l'élastique pardonne peu les à-coups.",
    "Souffle en pliant, inspire en revenant."],
   ["Élastique trop mou en début de mouvement.",
    "Lever les hanches.",
    "Revenir d'un coup."],
   ['leg curl élastique', 'band leg curl', 'Band Leg Curl'],
   ['Good morning au poids du corps', 'Pont fessier pieds surélevés', 'Soulevé de terre roumain (kettlebell)'], 'iso')
IMG('Leg curl (élastique)', voir="À plat ventre au sol, élastique autour des chevilles, accroché à un pied de meuble devant les pieds.",
    depart="Jambes tendues, élastique tendu.", arrivee="Talons ramenés vers les fesses.",
    angle=A_LC, muscles=M_LC)

FC('Leg curl glissé au sol (serviette)',
   "Sur le dos, les talons sur une serviette qui glisse, tu ramènes les pieds vers toi hanches levées. Sans matériel, sur un sol lisse.",
   ["Utilise un sol lisse : parquet ou carrelage, avec une serviette ou des chaussettes.",
    "Garde les hanches en l'air pendant tout le mouvement.",
    "Le retour lent est le plus efficace : compte trois secondes.",
    "Souffle en ramenant les talons, inspire en tendant les jambes."],
   ["Hanches qui retombent au sol.",
    "Le faire sur la moquette.",
    "Bras qui poussent dans le sol pour aider."],
   ['sliding leg curl', 'leg curl serviette', 'Sliding Leg Curl'],
   ['Pont fessier pieds surélevés', 'Pont fessier unilatéral', 'Good morning au poids du corps'], 'iso')
IMG('Leg curl glissé au sol (serviette)', voir="Sur le dos, talons sur une serviette posée sur parquet, hanches levées, bras au sol.",
    depart="Jambes presque tendues, hanches levées.", arrivee="Talons ramenés près des fesses, hanches hautes.",
    angle=A_LC, muscles="Ischio-jambiers et grand fessier en rouge vif ; mollets en rouge clair.")


# ===== Famille kickback_fess (angle commun : de profil) ========================================================
A_KB = "De trois quarts arrière, côté de la jambe qui travaille : on voit la poussée et l'ouverture."
M_KB = "Grand fessier en rouge vif ; ischio-jambiers en rouge clair."
M_FH = "Moyen fessier et grand fessier en rouge vif ; ischio-jambiers en rouge clair."

FC('Kickback fessier (poulie, cheville)',
   "Debout face à la poulie basse, tu pousses la jambe vers l'arrière. Il isole le grand fessier avec une tension continue.",
   ["Fixe la sangle à la cheville et penche le buste légèrement vers la machine.",
    "Pousse le talon vers l'arrière, comme pour repousser une porte.",
    "Arrête-toi quand la hanche est tendue : aller plus haut cambre le dos.",
    "Souffle en poussant, inspire en revenant."],
   ["Cambrer le bas du dos pour monter la jambe plus haut.",
    "Balancer la jambe avec élan.",
    "Tourner le bassin vers l'extérieur."],
   ['kickback fessier', 'cable kickback', 'Cable Glute Kickback', 'extension de hanche poulie'],
   ['Hip thrust (barre)', 'Pont fessier unilatéral', 'Fente bulgare buste penché (fessiers)'], 'iso', unilateral=True)
IMG('Kickback fessier (poulie, cheville)', voir="Poulie basse, sangle à la cheville, debout face à la machine, mains sur le montant, buste un peu penché.",
    depart="Pied qui travaille à côté du pied d'appui.", arrivee="Jambe tendue vers l'arrière, hanche tendue, dos neutre.",
    angle=A_KB, muscles=M_KB)

FC('Kickback fessier (machine)',
   "Le kickback sur une machine dédiée, avec un appui pour le buste ou les avant-bras. Le mouvement est guidé, facile à charger.",
   ["Règle l'appui pour que ton dos soit plat, sans le creuser.",
    "Pousse avec le talon ou la plante du pied, pas avec la pointe.",
    "Marque une pause d'une seconde en haut, fessier serré.",
    "Souffle en poussant, inspire en revenant."],
   ["Lancer la charge avec le dos.",
    "Laisser la plaque revenir d'un coup.",
    "Appui mal réglé qui fait creuser les reins."],
   ['glute kickback machine', 'machine fessiers', 'Glute Kickback Machine'],
   ['Hip thrust (machine)', 'Pont fessier unilatéral', 'Fentes arrière (haltères)'], 'iso', unilateral=True)
IMG('Kickback fessier (machine)', voir="Machine à kickback, avant-bras sur l'appui, pied sur la plaque mobile.",
    depart="Genou plié sous le bassin, pied sur la plaque.", arrivee="Jambe poussée vers l'arrière, hanche tendue.",
    angle=A_KB, muscles=M_KB)

FC('Kickback fessier à quatre pattes (élastique)',
   "À quatre pattes, un élastique passé sous les mains et autour du pied, tu pousses la jambe vers l'arrière. Simple et efficace à la maison.",
   ["Passe l'élastique sous les mains et autour de la plante du pied qui travaille.",
    "Garde le genou plié à 90° et pousse le pied vers le plafond.",
    "Rentre légèrement le ventre pour que le dos ne se creuse pas.",
    "Souffle en poussant, inspire en revenant."],
   ["Creuser le dos en haut.",
    "Tourner les hanches pour monter plus haut.",
    "Élastique qui glisse du pied."],
   ['donkey kick élastique', 'kickback élastique', 'Band Donkey Kick'],
   ['Pont fessier (élastique aux genoux)', 'Hip thrust (élastique)', 'Pont fessier unilatéral'], 'iso', unilateral=True)
IMG('Kickback fessier à quatre pattes (élastique)', voir="À quatre pattes sur un tapis, élastique sous les mains et autour d'un pied.",
    depart="Genou sous la hanche, élastique peu tendu.", arrivee="Cuisse à l'horizontale, genou plié, pied vers le plafond.",
    angle=A_KB, muscles=M_KB)

FC('Fire hydrant (à quatre pattes)',
   "À quatre pattes, tu ouvres le genou plié sur le côté. Il cible le moyen fessier, sur le côté de la hanche.",
   ["Garde le genou plié à 90° pendant toute l'ouverture.",
    "Monte le genou sans que le bassin bascule de l'autre côté.",
    "Monte jusqu'à hauteur de hanche si ta mobilité le permet.",
    "Souffle en ouvrant, inspire en revenant."],
   ["Pencher tout le corps de l'autre côté.",
    "Tendre la jambe en montant.",
    "Aller trop vite."],
   ['fire hydrant', 'abduction à quatre pattes', 'Fire Hydrant'],
   ['Clamshell (élastique)', 'Abduction couché sur le côté', 'Marche latérale (élastique)'], 'iso', unilateral=True)
IMG('Fire hydrant (à quatre pattes)', voir="À quatre pattes sur un tapis, mains sous les épaules, genoux sous les hanches.",
    depart="Les deux genoux au sol.", arrivee="Un genou ouvert sur le côté à hauteur de hanche, toujours plié à 90°.",
    angle=A_KB, muscles=M_FH)

FC('Fire hydrant (élastique)',
   "Le fire hydrant avec un élastique autour des cuisses. La résistance augmente quand le genou s'ouvre.",
   ["Place l'élastique juste au-dessus des genoux, pas sur les mollets.",
    "Pousse le genou de la jambe d'appui dans le sol pour rester stable.",
    "Garde une petite tension même quand le genou revient.",
    "Souffle en ouvrant, inspire en revenant."],
   ["Élastique qui roule vers les mollets.",
    "Bassin qui tourne pour aider.",
    "Relâcher complètement entre les répétitions."],
   ['fire hydrant élastique', 'banded fire hydrant', 'Banded Fire Hydrant'],
   ['Abduction assise (machine)', 'Abduction debout (élastique)', 'Clamshell (élastique)'], 'iso', unilateral=True)
IMG('Fire hydrant (élastique)', voir="À quatre pattes, petit élastique autour des cuisses juste au-dessus des genoux.",
    depart="Les deux genoux au sol, élastique peu tendu.", arrivee="Un genou ouvert sur le côté, élastique tendu.",
    angle=A_KB, muscles=M_FH)

FC('Donkey kick au poids du corps',
   "À quatre pattes, genou plié, tu pousses le pied vers le plafond. La version sans matériel du kickback fessier.",
   ["Imagine que tu imprimes la plante du pied au plafond.",
    "Le genou ne dépasse pas la hauteur de la hanche.",
    "Pour corser, pose-toi sur les avant-bras ou ajoute une pause en haut.",
    "Souffle en montant, inspire en redescendant."],
   ["Cambrer le bas du dos.",
    "Ouvrir la hanche sur le côté.",
    "Faire des répétitions rapides sans contrôle."],
   ['donkey kick', 'ruade', 'Donkey Kick'],
   ['Pont fessier unilatéral', 'Pont fessier au sol', 'Hip thrust au poids du corps'], 'iso', unilateral=True)
IMG('Donkey kick au poids du corps', voir="À quatre pattes sur un tapis, sans matériel, genou plié à 90°.",
    depart="Genou sous la hanche.", arrivee="Cuisse à l'horizontale, plante du pied vers le plafond.",
    angle=A_KB, muscles=M_KB)

FC('Kickback fessier (Smith machine, à quatre pattes)',
   "À quatre pattes sous une barre guidée, tu la pousses avec la plante du pied. Permet de charger lourd le fessier, une jambe à la fois.",
   ["Règle la barre juste au-dessus de ton pied quand le genou est sous la hanche.",
    "Cale la barre au creux de la voûte plantaire, chaussure bien lacée.",
    "Garde une main près du crochet pour pouvoir bloquer la barre.",
    "Souffle en poussant, inspire en revenant."],
   ["Barre mal placée qui glisse du pied.",
    "Creuser le dos pour finir le mouvement.",
    "Oublier de régler les butées de sécurité."],
   ['donkey kick Smith', 'kickback barre guidée', 'Smith Machine Donkey Kick'],
   ['Hip thrust (Smith machine)', 'Pont fessier unilatéral', 'Fente bulgare (Smith machine)'], 'iso', unilateral=True)
IMG('Kickback fessier (Smith machine, à quatre pattes)', voir="À quatre pattes sous une barre guidée, plante d'un pied sous la barre.",
    depart="Genou sous la hanche, barre posée sur le pied.", arrivee="Cuisse à l'horizontale, barre poussée vers le haut.",
    angle=A_KB, muscles=M_KB)


# ===== Famille mountain_climber (angle commun : de profil) =====================================================
A_MC = "De profil, à hauteur du sol."
M_MC = "Abdos et quadriceps en rouge vif ; épaules avant et obliques en rouge clair."

FC('Mountain climbers',
   "En position de pompe, tu ramènes les genoux vers la poitrine l'un après l'autre, vite. Il fait monter le cœur et gaine le ventre.",
   ["Garde les épaules juste au-dessus des mains pendant toute la série.",
    "Les fesses restent à la hauteur des épaules, ni plus haut ni plus bas.",
    "Commence lentement pour placer le corps, puis accélère.",
    "Respire régulièrement, sans bloquer l'air, même quand tu accélères."],
   ["Fesses qui montent vers le plafond.",
    "Épaules qui reculent derrière les mains.",
    "Pointe du pied qui ne touche pas le sol au retour."],
   ['mountain climber', 'grimpeur', 'alpiniste', 'Mountain Climbers'],
   ['Gainage (planche sur les avant-bras)', 'Montées de genoux (high knees)', 'Burpees', 'Planche avec saut des pieds (plank jacks)'], 'cardio')
IMG('Mountain climbers', voir="Sans matériel, en position de pompe bras tendus, mains sous les épaules.",
    depart="Corps droit, un genou ramené sous la poitrine.", arrivee="Jambes inversées : l'autre genou sous la poitrine.",
    angle=A_MC, muscles=M_MC)

FC('Mountain climbers (sangles TRX)',
   "Les mountain climbers avec les pieds dans des sangles suspendues. Les pieds instables obligent les abdos à travailler plus fort.",
   ["Règle les sangles pour que les pieds soient à environ 30 cm du sol.",
    "Installe-toi à plat ventre sous l'ancrage, pieds dans les sangles, puis monte en position de pompe.",
    "Va moins vite qu'au sol : le contrôle compte plus que la vitesse.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Corps qui se balance d'avant en arrière.",
    "Bassin qui s'affaisse.",
    "Sangles trop basses qui frottent le sol."],
   ['mountain climber TRX', 'mountain climber suspendu', 'Suspension Mountain Climbers'],
   ['Gainage (sangles TRX, pieds suspendus)', 'Relevé de genoux suspendu (barre)', 'Burpees'], 'cardio')
IMG('Mountain climbers (sangles TRX)', voir="Position de pompe, pieds dans des sangles suspendues à environ 30 cm du sol.",
    depart="Corps droit, un genou ramené vers la poitrine.", arrivee="Jambes inversées, l'autre genou vers la poitrine.",
    angle=A_MC, muscles=M_MC)

FC('Mountain climbers croisés',
   "Les mountain climbers en ramenant chaque genou vers le coude opposé. La rotation fait davantage travailler les obliques.",
   ["Vise le coude opposé avec le genou, en passant sous le ventre.",
    "Garde les mains fixes et les épaules au-dessus d'elles.",
    "Ralentis si tes hanches tournent trop.",
    "Respire régulièrement, une expiration à chaque genou si tu peux."],
   ["Genou qui vient tout droit au lieu de croiser.",
    "Bassin qui se lève très haut.",
    "Pieds qui traînent au sol."],
   ['cross body mountain climber', 'mountain climber oblique', 'Cross-Body Mountain Climbers'],
   ['Crunch bicyclette', 'Gainage latéral avec rotation', 'Pompes Spiderman'], 'cardio')
IMG('Mountain climbers croisés', voir="Position de pompe bras tendus, sans matériel.",
    depart="Corps droit, genou droit ramené vers le coude gauche.", arrivee="Genou gauche ramené vers le coude droit.",
    angle=A_MC, muscles="Obliques et abdos en rouge vif ; épaules avant en rouge clair.")

FC('Mountain climbers glissés (serviette)',
   "Les mountain climbers les pieds sur des serviettes qui glissent au sol. Sans sauts, c'est plus doux pour les articulations et dur pour les abdos.",
   ["Pose une serviette ou un chiffon sous chaque pied, sur un sol lisse.",
    "Fais glisser les pieds sans les lever, en gardant la pression sur les serviettes.",
    "Ralentis pour sentir les abdos tirer le genou vers toi.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Le faire sur la moquette : ça bloque.",
    "Bassin qui descend.",
    "Mains qui avancent au fil de la série."],
   ['sliding mountain climber', 'mountain climber glissé', 'Sliding Mountain Climbers'],
   ['Gainage bras tendus', 'Jackknife (couteau suisse)', "Marche de l'ours (bear crawl)"], 'cardio')
IMG('Mountain climbers glissés (serviette)', voir="Position de pompe sur parquet, une serviette sous chaque pied.",
    depart="Corps droit, un pied glissé sous la poitrine.", arrivee="Pieds inversés en glissant, sans les lever.",
    angle=A_MC, muscles=M_MC)


# ===== Famille curl_divers (angle commun : de profil) ==========================================================
A_CD = "De profil, côté du bras le plus visible."
M_CD = "Biceps en rouge vif ; brachial et avant-bras en rouge clair."

FC('Curl allongé sur banc plat (haltères, bras pendants)',
   "Un curl allongé sur le dos, les bras qui pendent sous le banc. Le biceps part très étiré, surtout sa partie longue.",
   ["Allonge-toi en haut du banc pour que les bras pendent librement de chaque côté.",
    "Commence avec des haltères très légers : l'étirement est fort au départ.",
    "Laisse les coudes pointés vers le sol pendant toute la montée.",
    "Souffle en montant, inspire en redescendant."],
   ["Remonter les coudes vers le plafond.",
    "Descendre trop vite au fond de l'étirement.",
    "Haltères qui touchent le sol."],
   ['lying curl', 'curl couché haltères', 'Lying Dumbbell Curl'],
   ['Curl incliné (haltères)', 'Curl (poulie basse, barre)', 'Tractions supination (chin-up)'], 'iso')
IMG('Curl allongé sur banc plat (haltères, bras pendants)', voir="Allongé sur le dos sur un banc plat haut, un haltère dans chaque main, bras qui pendent sous le banc.",
    depart="Bras tendus vers le sol, paumes vers le plafond.", arrivee="Coudes pliés, haltères près des épaules, coudes toujours vers le sol.",
    angle=A_CD, muscles="Chef long du biceps en rouge vif ; brachial et avant-bras en rouge clair.")

FC('Curl couché à la poulie haute',
   "Allongé sur le dos sous une poulie haute, tu tires la barre vers le front. Le câble tire vers le haut et garde la tension tout le long.",
   ["Allonge-toi sur un banc ou au sol, la tête sous la poulie.",
    "Les bras restent verticaux, seuls les avant-bras bougent.",
    "Amène la barre vers le front et serre une seconde.",
    "Souffle en pliant, inspire en tendant les bras."],
   ["Tirer avec le dos en descendant les bras.",
    "Coudes qui s'écartent.",
    "Laisser le câble repartir d'un coup."],
   ['lying cable curl', 'curl couché poulie', 'Lying Cable Curl'],
   ['Curl poulie haute (double biceps)', 'Curl (haltères, simultané)', 'Curl (machine)'], 'iso')
IMG('Curl couché à la poulie haute', voir="Allongé sur le dos sous une poulie haute, barre courte tenue en supination, bras verticaux.",
    depart="Bras tendus vers la poulie.", arrivee="Coudes pliés, barre près du front, bras toujours verticaux.",
    angle=A_CD, muscles=M_CD)

FC('Curl du serveur (haltère tenu à plat)',
   "Un curl où tu portes l'haltère à plat sur les paumes, comme un plateau. Le poignet reste fixe et le biceps travaille seul.",
   ["Tiens l'haltère debout, les deux paumes sous le disque du bas, comme un plateau.",
    "Garde l'haltère bien à plat du début à la fin.",
    "Contracte fort en haut : avec une charge légère, c'est la contraction qui compte.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser l'haltère pencher et glisser.",
    "Avancer les coudes en haut.",
    "Prendre trop lourd pour la prise."],
   ['waiter curl', 'curl plateau', 'Waiter Curl'],
   ['Curl concentré (haltère)', 'Curl (barre EZ)', 'Curl (élastique)'], 'iso')
IMG('Curl du serveur (haltère tenu à plat)', voir="Debout, un haltère posé debout sur les deux paumes ouvertes, comme un plateau.",
    depart="Bras tendus, haltère à plat devant les cuisses.", arrivee="Coudes pliés, haltère à plat devant les épaules.",
    angle=A_CD, muscles=M_CD)

FC('Curl avec disque',
   "Un curl en tenant un disque de fonte par les côtés. Pratique quand il n'y a pas d'haltère, et la prise travaille aussi les avant-bras.",
   ["Tiens le disque à 3 h et 9 h, les doigts derrière et les pouces devant.",
    "Garde le disque vertical et près du corps en montant.",
    "Un disque à bord épais rend la prise plus dure : commence léger.",
    "Souffle en montant, inspire en redescendant."],
   ["Se balancer pour monter le disque.",
    "Laisser le disque pencher vers soi.",
    "Coudes qui s'écartent."],
   ['plate curl', 'curl disque', 'Plate Curl'],
   ['Curl (barre EZ)', 'Curl marteau (haltères)', 'Curl (élastique)'], 'iso')
IMG('Curl avec disque', voir="Debout, un disque de fonte tenu à deux mains par les côtés, bras tendus.",
    depart="Disque devant les cuisses.", arrivee="Coudes pliés, disque devant la poitrine.",
    angle=A_CD, muscles="Biceps en rouge vif ; brachial et avant-bras en rouge clair.")

FC('Curl vis-à-vis aux deux poulies hautes',
   "Debout entre deux poulies hautes, bras écartés à l'horizontale, tu plies les coudes vers la tête. La pose de bodybuilding, version exercice.",
   ["Règle les deux poulies un peu au-dessus des épaules.",
    "Place-toi au milieu, bras à l'horizontale : les coudes ne bougent pas.",
    "Amène les poignées vers les oreilles et serre une seconde.",
    "Souffle en pliant, inspire en tendant."],
   ["Coudes qui descendent vers le corps.",
    "Se pencher en avant.",
    "Charge trop lourde qui tire les bras vers l'arrière."],
   ['double biceps poulie', 'curl poulie haute', 'Double High Cable Curl'],
   ['Curl (haltères, simultané)', 'Curl pupitre (poulie)', 'Tractions supination (chin-up)'], 'iso')
IMG('Curl vis-à-vis aux deux poulies hautes', voir="Debout entre deux poulies hautes, une poignée dans chaque main, bras écartés à l'horizontale.",
    depart="Bras tendus vers les poulies.", arrivee="Coudes pliés, poignées près des oreilles, bras toujours à l'horizontale.",
    angle=A_CD, muscles=M_CD)


# ===== Famille jumping_jack (angle commun : de face) ===========================================================
A_JJ = "De face, en pied."
M_JJ = "Mollets, quadriceps et deltoïdes latéraux en rouge vif ; fessiers en rouge clair."

FC('Jumping jacks',
   "Le saut classique où tu écartes bras et jambes en même temps. Parfait pour s'échauffer ou faire monter le cœur.",
   ["Reste sur l'avant du pied, talons légers, pour amortir chaque saut.",
    "Tape les mains au-dessus de la tête et garde les bras presque tendus.",
    "Commence doucement une minute, puis accélère.",
    "Respire régulièrement, au rythme des sauts."],
   ["Atterrir talons d'abord, jambes raides.",
    "Bras qui ne montent qu'à moitié.",
    "Genoux qui rentrent quand les pieds s'écartent."],
   ['jumping jack', 'saut écarté', 'Jumping Jacks'],
   ['Corde à sauter', 'Montées de genoux (high knees)', 'Burpees sans pompe'], 'cardio')
IMG('Jumping jacks', voir="Sans matériel, debout, en baskets.",
    depart="Pieds joints, bras le long du corps.", arrivee="Pieds écartés, bras tendus au-dessus de la tête.",
    angle=A_JJ, muscles=M_JJ)

FC('Star jumps (sauts en étoile)',
   "Depuis un demi-squat, tu sautes haut en ouvrant bras et jambes en étoile. Plus explosif et plus dur que le jumping jack.",
   ["Descends en demi-squat et lance les bras pour sauter le plus haut possible.",
    "Referme les jambes avant de toucher le sol.",
    "Prends une seconde pour te replacer entre deux sauts si besoin.",
    "Souffle en sautant, inspire à la réception."],
   ["Atterrir jambes écartées.",
    "Réception bruyante et raide.",
    "Sauter sans flexion de départ."],
   ['star jump', 'saut étoile', 'Star Jumps'],
   ['Squat sauté', 'Saut sur box (box jump)', 'Burpees'], 'cardio')
IMG('Star jumps (sauts en étoile)', voir="Sans matériel, en baskets.",
    depart="Demi-squat, bras croisés devant les tibias.", arrivee="En l'air, bras et jambes écartés en étoile.",
    angle=A_JJ, muscles="Quadriceps, mollets et deltoïdes latéraux en rouge vif ; fessiers en rouge clair.")

FC('Jumping jacks croisés',
   "Des jumping jacks où bras et jambes se croisent devant, au lieu de revenir côte à côte. La coordination travaille davantage.",
   ["Alterne la jambe qui passe devant à chaque saut.",
    "Croise les bras devant la poitrine, à l'horizontale.",
    "Garde des sauts bas et rapides.",
    "Respire régulièrement, au rythme des sauts."],
   ["Croiser toujours la même jambe devant.",
    "Pieds qui s'emmêlent parce qu'on va trop vite.",
    "Bras qui tombent avec la fatigue."],
   ['cross jacks', 'jumping jack croisé', 'Cross Jacks'],
   ['Corde à sauter', 'Pas chassés', 'Sauts latéraux (skaters)'], 'cardio')
IMG('Jumping jacks croisés', voir="Sans matériel, bras tendus à l'horizontale devant.",
    depart="Pieds et bras écartés.", arrivee="Jambes croisées, bras croisés devant la poitrine.",
    angle=A_JJ, muscles=M_JJ)

FC('Jumping jacks sans saut (pas latéraux)',
   "Le jumping jack sans sauter : une jambe sort sur le côté pendant que les bras montent. Doux pour les genoux et les voisins.",
   ["Pose le pied sur le côté en même temps que les bras montent.",
    "Alterne droite et gauche à chaque répétition.",
    "Va vite pour garder le cœur haut malgré l'absence de saut.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Bras qui ne montent pas jusqu'en haut.",
    "Toujours sortir la même jambe.",
    "Rythme trop lent pour faire monter le cœur."],
   ['jumping jack sans saut', 'low impact jumping jack', 'Low-Impact Jumping Jacks'],
   ['Marche rapide (extérieur)', 'Burpees sans saut (en marchant)', 'Elliptique'], 'cardio')
IMG('Jumping jacks sans saut (pas latéraux)', voir="Sans matériel, debout, en baskets.",
    depart="Pieds joints, bras le long du corps.", arrivee="Un pied posé sur le côté, bras tendus au-dessus de la tête.",
    angle=A_JJ, muscles=M_JJ)

FC('Squat jacks',
   "Des sauts pieds écartés puis joints, en restant en position de squat. Les cuisses travaillent beaucoup plus qu'au jumping jack.",
   ["Garde les mains jointes devant la poitrine.",
    "Reste en squat : la hauteur de tes hanches ne change presque pas.",
    "Atterris pieds écartés en descendant les fesses.",
    "Respire régulièrement, au rythme des sauts."],
   ["Se redresser à chaque saut.",
    "Genoux qui rentrent à la réception.",
    "Dos qui s'arrondit avec la fatigue."],
   ['squat jack', 'jumping squat jack', 'Squat Jacks'],
   ['Squat sauté', 'Sauts latéraux (skaters)', 'Fentes au poids du corps'], 'cardio')
IMG('Squat jacks', voir="Sans matériel, mains jointes devant la poitrine.",
    depart="Pieds joints, genoux fléchis.", arrivee="Pieds écartés, en squat, cuisses presque parallèles.",
    angle=A_JJ, muscles="Quadriceps, grand fessier et adducteurs en rouge vif.")

FC('Seal jacks (bras devant)',
   "Un jumping jack où les bras s'ouvrent et se ferment devant toi, à l'horizontale. Il travaille davantage l'arrière des épaules.",
   ["Tends les bras devant toi à hauteur d'épaules.",
    "Ouvre les bras en grand quand les pieds s'écartent, comme pour serrer les omoplates.",
    "Tape des mains devant toi quand les pieds se rejoignent.",
    "Respire régulièrement, au rythme des sauts."],
   ["Bras qui descendent vers les hanches.",
    "Ouvrir les bras à moitié.",
    "Sauts trop hauts qui cassent le rythme."],
   ['seal jack', 'Seal Jacks'],
   ['Écartés arrière (élastique, pull-apart)', 'Corde à sauter', 'Planche avec saut des pieds (plank jacks)'], 'cardio')
IMG('Seal jacks (bras devant)', voir="Sans matériel, bras tendus devant à hauteur d'épaules.",
    depart="Pieds joints, mains jointes devant.", arrivee="Pieds écartés, bras ouverts sur les côtés à l'horizontale.",
    angle=A_JJ, muscles="Mollets, quadriceps et deltoïdes en rouge vif ; fessiers en rouge clair.")


# ===== Famille pulldown_bt (angle commun : de profil) ==========================================================
A_BT = "De profil, côté du bras le plus visible."
M_BT = "Grand dorsal en rouge vif ; grand rond et chef long du triceps en rouge clair."

FC('Tirage bras tendus (poulie, barre)',
   "Debout face à la poulie haute, tu abaisses la barre bras tendus jusqu'aux cuisses. Il isole le grand dorsal sans les biceps.",
   ["Recule d'un grand pas et penche le buste à environ 30° en avant.",
    "Garde une petite flexion des coudes, figée pendant tout le mouvement.",
    "Ramène la barre jusqu'aux cuisses en serrant le dos, puis remonte lentement.",
    "Souffle en abaissant la barre, inspire en la laissant remonter."],
   ["Plier les coudes : ça devient un tirage.",
    "Se redresser pour descendre la barre.",
    "Hausser les épaules en haut."],
   ['straight arm pulldown', 'pull-over poulie', 'tirage bras tendus', 'Straight-Arm Cable Pulldown'],
   ['Pull-over (haltère)', 'Pull-over (machine)', 'Tirage vertical prise large (poulie)'], 'iso')
IMG('Tirage bras tendus (poulie, barre)', voir="Poulie haute avec barre droite, debout, buste penché à 30°, bras presque tendus.",
    depart="Bras tendus devant, barre à hauteur des yeux.", arrivee="Barre contre les cuisses, bras toujours tendus.",
    angle=A_BT, muscles=M_BT)

FC('Tirage bras tendus (élastique)',
   "Le tirage bras tendus avec un élastique accroché en hauteur. Idéal pour échauffer le dos ou le travailler à la maison.",
   ["Accroche l'élastique en haut d'une porte ou à une barre de traction.",
    "Recule jusqu'à ce que l'élastique soit tendu bras devant toi.",
    "Serre une seconde en bas, mains près des cuisses.",
    "Souffle en abaissant les bras, inspire en les laissant remonter."],
   ["Élastique trop mou en haut.",
    "Coudes qui plient.",
    "Buste qui se redresse."],
   ['straight arm pulldown élastique', 'Band Straight-Arm Pulldown'],
   ['Pull-over (élastique)', 'Tractions avec élastique', 'Tirage vertical (élastique)'], 'iso')
IMG('Tirage bras tendus (élastique)', voir="Élastique accroché en hauteur, tenu à deux mains, buste penché, bras presque tendus.",
    depart="Bras devant à hauteur des yeux.", arrivee="Mains près des cuisses, bras tendus, élastique tendu.",
    angle=A_BT, muscles=M_BT)

FC('Tirage bras tendus (poulie, corde)',
   "Le tirage bras tendus avec une corde. Les mains s'écartent en bas, ce qui permet d'aller plus loin et de mieux serrer le dos.",
   ["Tiens la corde sous les boules, pouces vers le haut.",
    "En bas, écarte les mains de chaque côté des hanches.",
    "Laisse les bras monter jusqu'au-dessus de la tête pour bien étirer le dos.",
    "Souffle en abaissant la corde, inspire en remontant."],
   ["Mains collées en bas.",
    "Plier les coudes pour aider.",
    "Cambrer le dos en fin de mouvement."],
   ['rope straight arm pulldown', 'pull-over corde', 'Straight-Arm Rope Pulldown'],
   ['Pull-over (haltère)', 'Tirage vertical à la corde (poulie)', 'Pull-over couché à la poulie'], 'iso')
IMG('Tirage bras tendus (poulie, corde)', voir="Poulie haute avec corde, buste penché, bras presque tendus, pouces vers le haut.",
    depart="Bras tendus devant au-dessus de la tête.", arrivee="Mains de chaque côté des hanches, bouts de corde écartés.",
    angle=A_BT, muscles=M_BT)

FC('Tirage bras tendus unilatéral (poulie)',
   "Le tirage bras tendus un bras à la fois avec une poignée. Tu peux suivre un arc plus naturel et mieux sentir chaque côté du dos.",
   ["Mets-toi de trois quarts face à la poulie, main libre sur la hanche.",
    "Fais descendre la poignée en arc jusqu'à côté de la hanche.",
    "Pense à rapprocher le coude de la hanche, bras tendu.",
    "Souffle en abaissant le bras, inspire en le laissant remonter."],
   ["Tourner le buste pour tirer.",
    "Plier le coude.",
    "Épaule qui monte vers l'oreille."],
   ['straight arm pulldown un bras', 'Single-Arm Straight-Arm Pulldown'],
   ['Tirage vertical unilatéral (poulie)', 'Rowing unilatéral (haltère, appui sur banc)', 'Pull-over (haltère)'], 'iso', unilateral=True)
IMG('Tirage bras tendus unilatéral (poulie)', voir="Poulie haute avec poignée simple, tenue d'une main, buste légèrement penché.",
    depart="Bras tendu vers la poulie, au-dessus de la tête.", arrivee="Bras tendu le long du corps, main à côté de la hanche.",
    angle=A_BT, muscles=M_BT)


# ===== Famille course (angle commun : de profil) ===============================================================
A_CO = "De profil, en pied, en pleine foulée."
M_CO = "Quadriceps, fessiers, ischio-jambiers et mollets en rouge vif ; abdos en rouge clair."

FC('Course sur tapis',
   "Courir sur un tapis de salle, à vitesse et pente réglées. Pratique pour contrôler son allure, quel que soit le temps dehors.",
   ["Mets une pente de 1 % : la sensation se rapproche de la course dehors.",
    "Cours au milieu du tapis, sans te tenir aux barres.",
    "Commence par cinq minutes de marche rapide avant d'accélérer.",
    "Respire par le nez et la bouche, à un rythme régulier : tu dois pouvoir dire quelques mots."],
   ["Se tenir aux poignées en courant.",
    "Regarder ses pieds : la tête et le dos s'enroulent.",
    "Descendre du tapis sans l'arrêter."],
   ['tapis de course', 'treadmill', 'running tapis', 'Treadmill Running'],
   ['Elliptique', "Vélo d'appartement", 'Marche inclinée sur tapis (12-3-30)'], 'cardio')
IMG('Course sur tapis', voir="Tapis de course de salle, pente légère, coureur au milieu de la bande, en tenue de sport.",
    depart="Pied droit qui attaque le sol sous le bassin.", arrivee="Pied gauche en avant, bras opposé devant.",
    angle=A_CO, muscles=M_CO)

FC('Course à pied (extérieur)',
   "Courir dehors, sur route ou chemin. Le meilleur exercice d'endurance sans matériel, avec des appuis variés.",
   ["Pose le pied sous ton bassin, pas loin devant toi.",
    "Fais des petits pas rapides plutôt que de grandes enjambées.",
    "Change de chaussures tous les 600 à 800 km environ.",
    "Respire à un rythme régulier ; si tu ne peux plus parler, ralentis."],
   ["Partir trop vite et finir en marchant.",
    "Augmenter la distance de plus de 10 % par semaine.",
    "Courir sans s'échauffer par temps froid."],
   ['running', 'jogging', 'footing', 'run', 'Outdoor Running'],
   ['Vélo (extérieur)', 'Marche rapide (extérieur)', 'Corde à sauter'], 'cardio')
IMG('Course à pied (extérieur)', voir="Coureur sur une route ou un chemin, en tenue de course et baskets.",
    depart="Pied droit qui touche le sol sous le bassin.", arrivee="Pied gauche en avant, bras opposé devant.",
    angle=A_CO, muscles=M_CO)

FC('Fractionné court (sprints)',
   "Des sprints courts à fond, séparés par de la récupération. Il développe la vitesse et brûle beaucoup en peu de temps.",
   ["Échauffe-toi au moins dix minutes avec des accélérations progressives.",
    "Exemple pour débuter : 8 fois 20 secondes vite, 1 min 40 de marche.",
    "Arrête la séance si ta vitesse baisse nettement.",
    "Récupère en respirant profondément, et souffle fort pendant l'effort."],
   ["Sprinter à froid.",
    "Récupération trop courte : les sprints deviennent lents.",
    "En faire tous les jours."],
   ['sprints', 'fractionné', 'HIIT course', 'Sprint Intervals', 'intervalles'],
   ['Fractionné à vélo', 'Vélo à air (Assault / Echo bike)', 'Burpees'], 'cardio')
IMG('Fractionné court (sprints)', voir="Coureur qui sprinte sur un terrain plat, buste un peu penché, bras qui frappent fort.",
    depart="Genou avant haut, pied arrière qui pousse le sol.", arrivee="Jambes inversées, en pleine vitesse.",
    angle=A_CO, muscles=M_CO)

FC('Trail',
   "La course sur sentiers, en nature, avec des montées et des descentes. Les appuis changent sans cesse et renforcent les chevilles.",
   ["Dans les montées raides, marche vite en poussant les mains sur les cuisses.",
    "En descente, fais des petits pas rapides et regarde trois mètres devant toi.",
    "Prends des chaussures à crampons et de l'eau pour plus d'une heure.",
    "Respire à un rythme régulier et compte au temps plus qu'à l'allure."],
   ["Vouloir courir toutes les montées.",
    "Freiner en descente avec de grands pas talons en avant.",
    "Partir sans eau ni téléphone."],
   ['trail running', 'course nature', 'Trail Running'],
   ['Marche nordique', 'Machine à escaliers (StairMaster)', 'Vélo (extérieur)'], 'cardio')
IMG('Trail', voir="Coureur sur un sentier de montagne, chaussures de trail, petit sac d'hydratation.",
    depart="Montée, buste penché, pied qui attaque le sentier.", arrivee="Jambe inversée, bras qui aident à monter.",
    angle=A_CO, muscles=M_CO)

FC('Course au tapis incurvé (sans moteur)',
   "Courir sur un tapis courbé sans moteur : c'est toi qui fais tourner la bande. Plus dur qu'un tapis classique pour la même vitesse.",
   ["Avance vers le haut de la courbe pour accélérer, recule pour ralentir.",
    "Reste sur l'avant du pied, la courbe y invite.",
    "Commence par des efforts courts : 30 secondes suffisent pour sentir la différence.",
    "Respire régulièrement et souffle fort dans les accélérations."],
   ["Courir trop en avant : la bande s'emballe.",
    "Se tenir aux poignées.",
    "Faire de longues séances dès la première fois."],
   ['curve', 'tapis incurvé', 'Assault runner', 'Curved Treadmill Run'],
   ['Vélo à air (Assault / Echo bike)', 'SkiErg fractionné', 'Elliptique fractionné'], 'cardio')
IMG('Course au tapis incurvé (sans moteur)', voir="Tapis incurvé sans moteur, coureur au milieu de la courbe.",
    depart="Pied qui attaque le haut de la courbe.", arrivee="Pied qui pousse la bande vers l'arrière, autre genou devant.",
    angle=A_CO, muscles=M_CO)

FC('Course en côte',
   "Courir en montée, sur une route ou un chemin en pente. Les fessiers et les mollets travaillent plus, avec moins de chocs.",
   ["Raccourcis la foulée et garde le même effort, pas la même vitesse.",
    "Penche-toi un peu en avant depuis les chevilles, pas depuis la taille.",
    "Redescends en marchant ou en trottinant pour récupérer.",
    "Respire au rythme des pas, sans bloquer l'air."],
   ["Grandes enjambées qui épuisent vite.",
    "Se plier en deux en regardant le sol.",
    "Dévaler la descente pour gagner du temps."],
   ['côtes', 'hill running', 'Hill Running'],
   ['Machine à escaliers (StairMaster)', 'Marche inclinée sur tapis (12-3-30)', 'Montée sur banc au poids du corps'], 'cardio')
IMG('Course en côte', voir="Coureur sur une route en pente, buste légèrement penché vers l'avant.",
    depart="Pied qui attaque la pente sous le bassin.", arrivee="Jambe arrière tendue qui pousse, bras qui aident.",
    angle=A_CO, muscles="Fessiers, mollets et quadriceps en rouge vif ; ischio-jambiers et abdos en rouge clair.")

FC('Course sur piste (400 m)',
   "Courir sur une piste d'athlétisme de 400 m. Les distances sont exactes, idéal pour travailler une allure précise.",
   ["Cours dans le couloir 1 pour avoir exactement 400 m par tour.",
    "Change de sens d'une séance à l'autre si la piste le permet.",
    "Note ton temps à chaque tour pour garder une allure régulière.",
    "Respire régulièrement, une expiration toutes les deux ou trois foulées."],
   ["Premier tour bien plus rapide que les autres.",
    "Courir dans le couloir 1 quand des coureurs plus rapides arrivent.",
    "Oublier de compter les tours."],
   ['piste', 'tour de piste', 'Track Running'],
   ['Vélo (extérieur)', 'Natation crawl', 'Elliptique'], 'cardio')
IMG('Course sur piste (400 m)', voir="Coureur sur une piste d'athlétisme rouge, couloir 1.",
    depart="Pied qui touche la piste sous le bassin.", arrivee="Jambes inversées, bras opposé devant.",
    angle=A_CO, muscles=M_CO)

FC('Footing lent (zone 2)',
   "Courir doucement, assez lentement pour pouvoir parler. C'est la base de l'endurance et ça fatigue peu les muscles.",
   ["Tu dois pouvoir dire des phrases complètes en courant.",
    "Si ton cœur monte trop, alterne course et marche sans culpabiliser.",
    "Vise des sorties de 30 à 60 minutes plutôt que des sorties rapides.",
    "Respire calmement, si possible par le nez."],
   ["Courir trop vite par fierté.",
    "Regarder l'allure au lieu des sensations.",
    "Faire toutes ses sorties à ce rythme sans jamais varier."],
   ['zone 2', 'footing', 'endurance fondamentale', 'EF', 'Easy Run (Zone 2)'],
   ["Vélo d'appartement", 'Marche inclinée sur tapis (12-3-30)', 'Elliptique', 'Natation crawl'], 'cardio')
IMG('Footing lent (zone 2)', voir="Coureur détendu sur un chemin plat, montre au poignet, foulée courte.",
    depart="Pied qui touche le sol sous le bassin.", arrivee="Jambes inversées, épaules relâchées.",
    angle=A_CO, muscles=M_CO)

FC('Fractionné sur tapis',
   "Alterner vite et lent sur un tapis de course. La vitesse est imposée, pratique pour respecter ses temps.",
   ["Pendant la récupération, baisse la vitesse sans descendre du tapis.",
    "Laisse deux ou trois secondes au tapis pour changer de vitesse.",
    "Exemple : 6 fois 1 minute rapide et 1 minute 30 de trot.",
    "Souffle fort pendant les accélérations, respire calmement en récupération."],
   ["Sauter sur les côtés du tapis pendant qu'il tourne vite.",
    "Vitesse trop haute dès la première répétition.",
    "Se tenir aux barres pendant l'effort."],
   ['intervalles tapis', 'HIIT tapis', 'Treadmill Intervals'],
   ['Fractionné à vélo', 'Elliptique fractionné', 'SkiErg fractionné'], 'cardio')
IMG('Fractionné sur tapis', voir="Tapis de course, écran qui affiche une vitesse élevée, coureur au milieu de la bande.",
    depart="Foulée rapide, genou haut.", arrivee="Jambes inversées, bras qui frappent.",
    angle=A_CO, muscles=M_CO)

FC('Navettes (shuttle run)',
   "Des allers-retours entre deux plots, avec demi-tour rapide. Il travaille vitesse, freinage et changements de direction.",
   ["Place deux plots à 10 ou 20 mètres l'un de l'autre.",
    "Avant le plot, raccourcis tes pas et baisse le bassin pour freiner.",
    "Touche le sol de la main au demi-tour pour bien t'abaisser.",
    "Souffle fort pendant l'effort, récupère en respirant profondément."],
   ["Tourner toujours du même côté.",
    "Freiner jambes tendues.",
    "Faire des navettes sans échauffement."],
   ['shuttle run', 'navette', 'aller-retour', 'Shuttle Run'],
   ['Pas chassés', 'Sauts latéraux (skaters)', 'Burpees'], 'cardio')
IMG('Navettes (shuttle run)', voir="Deux plots au sol, coureur qui fait demi-tour près d'un plot.",
    depart="Course vers le plot, buste penché.", arrivee="Demi-tour, bassin bas, main qui touche le sol.",
    angle=A_CO, muscles=M_CO)

FC('Sprints en côte',
   "Des sprints très courts en montée, à fond. La pente limite la vitesse et protège un peu les ischios, mais l'effort est maximal.",
   ["Choisis une pente moyenne, assez longue pour 8 à 10 secondes de sprint.",
    "Monte les genoux et pousse fort le sol avec chaque pied.",
    "Redescends en marchant : c'est ta récupération.",
    "Souffle fort pendant le sprint, respire calmement en redescendant."],
   ["Pente trop raide qui casse la foulée.",
    "Sprints trop longs qui deviennent lents.",
    "Repartir sans avoir récupéré."],
   ['hill sprints', 'côtes courtes', 'Hill Sprints'],
   ['Machine à escaliers (StairMaster)', 'Vélo à air (Assault / Echo bike)', 'Saut sur box (box jump)'], 'cardio')
IMG('Sprints en côte', voir="Coureur qui sprinte sur une pente, buste penché, genou avant haut.",
    depart="Pied qui pousse la pente, genou opposé haut.", arrivee="Jambes inversées, bras qui frappent.",
    angle=A_CO, muscles="Fessiers, quadriceps et mollets en rouge vif ; ischio-jambiers et abdos en rouge clair.")


# ===== Famille rot_ext (angle commun : de trois quarts avant) ==================================================
A_RE = "De trois quarts avant, à hauteur d'épaules."
M_RE = "Coiffe des rotateurs en rouge vif ; arrière de l'épaule en rouge clair."

FC('Rotation externe (poulie)',
   "Debout à côté d'une poulie, tu tournes l'avant-bras vers l'extérieur, coude collé au corps. Il renforce la coiffe et protège l'épaule.",
   ["Règle la poignée à hauteur de coude et mets-toi de profil, la poulie du côté opposé.",
    "Glisse une serviette roulée entre le coude et les côtes pour bien le caler.",
    "Prends très léger : ces petits muscles se fatiguent vite.",
    "Souffle en tournant vers l'extérieur, inspire en revenant."],
   ["Décoller le coude du corps.",
    "Tourner le buste au lieu de l'avant-bras.",
    "Charger lourd comme pour un gros muscle."],
   ['rotation externe', 'coiffe des rotateurs', 'external rotation', 'Cable External Rotation'],
   ['Face pull (poulie, corde)', 'Écartés arrière (élastique, pull-apart)', 'Glissements au mur (wall slides)'], 'iso', unilateral=True)
IMG('Rotation externe (poulie)', voir="Poulie réglée à hauteur de coude, debout de profil, serviette roulée entre coude et côtes.",
    depart="Coude plié à 90°, avant-bras devant le ventre.", arrivee="Avant-bras tourné vers l'extérieur, coude toujours collé.",
    angle=A_RE, muscles=M_RE)

FC('Rotation interne (poulie)',
   "À côté d'une poulie, tu ramènes l'avant-bras vers le ventre, coude collé au corps. Il renforce les rotateurs internes de l'épaule.",
   ["Mets-toi de profil, la poulie du côté du bras qui travaille.",
    "Garde le coude plié à 90° et immobile contre les côtes.",
    "Fais des mouvements lents, sans à-coups.",
    "Souffle en ramenant le bras, inspire en revenant."],
   ["Coude qui s'écarte.",
    "Pencher le buste pour aider.",
    "Revenir trop vite vers la poulie."],
   ['rotation interne', 'internal rotation', 'Cable Internal Rotation'],
   ['Pompes', 'Pull-over (haltère)', 'Glissements au mur (wall slides)'], 'iso', unilateral=True)
IMG('Rotation interne (poulie)', voir="Poulie à hauteur de coude, debout de profil, poulie du côté du bras qui travaille.",
    depart="Avant-bras tourné vers l'extérieur, coude collé.", arrivee="Avant-bras ramené contre le ventre.",
    angle=A_RE, muscles=M_RE)

FC('Rotation interne (élastique)',
   "La rotation interne avec un élastique accroché à hauteur de coude. À faire à la maison ou en échauffement.",
   ["Accroche l'élastique à une poignée de porte à hauteur de coude.",
    "Éloigne-toi pour qu'il soit tendu dès le début.",
    "Garde le poignet droit pendant toute la rotation.",
    "Souffle en ramenant le bras, inspire en revenant."],
   ["Élastique trop dur qui fait tricher.",
    "Coude qui part vers l'avant.",
    "Hausser l'épaule."],
   ['rotation interne élastique', 'Band Internal Rotation'],
   ['Pompes', 'Pull-over (élastique)', 'Glissements au mur (wall slides)'], 'iso', unilateral=True)
IMG('Rotation interne (élastique)', voir="Élastique accroché à une poignée de porte à hauteur de coude, debout de profil.",
    depart="Avant-bras tourné vers l'extérieur, élastique tendu.", arrivee="Avant-bras ramené contre le ventre.",
    angle=A_RE, muscles=M_RE)

FC('Cuban press (haltères)',
   "Un enchaînement en trois temps : rowing menton, rotation des avant-bras vers le haut, puis développé. Il travaille la coiffe et les épaules.",
   ["Prends des haltères très légers, bien plus que pour les élévations.",
    "Monte les coudes à hauteur d'épaules avant de tourner les avant-bras.",
    "Redescends en sens inverse, en contrôlant chaque étape.",
    "Souffle en montant, inspire en redescendant."],
   ["Tourner les avant-bras avant que les coudes soient en place.",
    "Se cambrer pendant le développé.",
    "Charges trop lourdes qui font bâcler la rotation."],
   ['cuban press', 'press cubain', 'Cuban Press'],
   ['Face pull (poulie, corde)', 'Rowing menton (haltères)', 'Élévations latérales (haltères)'], 'poly')
IMG('Cuban press (haltères)', voir="Debout, deux haltères légers, prise en pronation.",
    depart="Coudes à hauteur d'épaules, avant-bras pendants vers le bas.", arrivee="Avant-bras tournés vers le haut puis bras tendus au-dessus de la tête.",
    angle=A_RE, muscles="Coiffe des rotateurs et deltoïdes latéraux en rouge vif ; arrière de l'épaule en rouge clair.")

FC('Rotation externe couché sur le côté (haltère)',
   "Couché sur le côté, tu montes un petit haltère en tournant l'avant-bras vers le plafond. Une des meilleures façons de renforcer la coiffe.",
   ["Pose une serviette roulée sous le coude qui travaille.",
    "Garde le coude collé à la hanche pendant toute la rotation.",
    "Monte jusqu'où ton épaule va sans douleur, souvent l'avant-bras à 45°.",
    "Souffle en montant, inspire en redescendant."],
   ["Tourner le buste vers l'arrière pour monter plus haut.",
    "Haltère trop lourd.",
    "Coude qui décolle de la hanche."],
   ['rotation externe couché', 'side lying external rotation', 'Side-Lying Dumbbell External Rotation'],
   ['Face pull (élastique)', 'Oiseau penché (haltères)', 'Glissements au mur (wall slides)'], 'iso', unilateral=True)
IMG('Rotation externe couché sur le côté (haltère)', voir="Couché sur le côté sur un banc ou au sol, petit haltère dans la main du dessus, serviette sous le coude.",
    depart="Avant-bras posé devant le ventre.", arrivee="Avant-bras tourné vers le plafond, coude collé à la hanche.",
    angle=A_RE, muscles=M_RE)

FC('Rotation externe (élastique)',
   "La rotation externe avec un élastique accroché à hauteur de coude. Parfaite en échauffement avant le développé ou les tractions.",
   ["Accroche l'élastique sur le côté, du côté opposé au bras qui travaille.",
    "Garde le coude plié à 90° et collé aux côtes.",
    "Fais deux séries légères avant chaque séance haut du corps.",
    "Souffle en tournant vers l'extérieur, inspire en revenant."],
   ["Ouvrir le coude vers l'extérieur.",
    "Pencher le buste en arrière.",
    "Élastique trop dur qui empêche un mouvement propre."],
   ['rotation externe élastique', 'Band External Rotation'],
   ['Face pull (élastique)', 'Écartés arrière (élastique, pull-apart)', 'Glissements au mur (wall slides)'], 'iso', unilateral=True)
IMG('Rotation externe (élastique)', voir="Élastique accroché à hauteur de coude du côté opposé, debout de profil.",
    depart="Avant-bras devant le ventre, élastique tendu.", arrivee="Avant-bras tourné vers l'extérieur, coude collé.",
    angle=A_RE, muscles=M_RE)

FC('Rotation externe à 90° (poulie)',
   "La rotation externe le bras levé à l'horizontale, coude à 90°. Elle renforce l'épaule dans la position du lancer et du développé.",
   ["Règle la poulie à hauteur d'épaule et mets-toi face à elle.",
    "Lève le coude à hauteur d'épaule et garde-le immobile.",
    "Tourne l'avant-bras vers le plafond jusqu'à la verticale, pas plus loin.",
    "Souffle en tournant vers le haut, inspire en revenant."],
   ["Coude qui descend au fil de la série.",
    "Se cambrer pour aller plus loin.",
    "Charge trop lourde pour l'épaule."],
   ['rotation externe 90', 'rotation 90/90', 'Cable 90° External Rotation'],
   ['Face pull (poulie, corde)', 'Oiseau aux poulies croisées', 'Marche serveur (charge au-dessus de la tête)'], 'iso', unilateral=True)
IMG('Rotation externe à 90° (poulie)', voir="Poulie à hauteur d'épaule, face à la poulie, bras levé à l'horizontale, coude à 90°.",
    depart="Avant-bras horizontal pointé vers la poulie.", arrivee="Avant-bras vertical vers le plafond, coude toujours à hauteur d'épaule.",
    angle=A_RE, muscles=M_RE)

FC('Élévation en W (haltères)',
   "Penché en avant, tu montes les coudes en W en serrant les omoplates. Il travaille l'arrière des épaules, le milieu du dos et la coiffe.",
   ["Allonge-toi à plat ventre sur un banc incliné à 30° pour ne pas tricher avec le dos.",
    "Pars coudes pliés, mains près des épaules, puis serre les omoplates.",
    "Tourne un peu les pouces vers l'extérieur en haut.",
    "Souffle en montant, inspire en redescendant."],
   ["Hausser les épaules vers les oreilles.",
    "Haltères trop lourds.",
    "Lever la poitrine du banc."],
   ['W raise', 'élévation W', 'Dumbbell W-Raise'],
   ['Oiseau penché (haltères)', 'Face pull (poulie, corde)', 'Rowing deltoïdes arrière (haltères)'], 'iso')
IMG('Élévation en W (haltères)', voir="À plat ventre sur un banc incliné à 30°, un haltère léger dans chaque main.",
    depart="Bras pendants, coudes pliés.", arrivee="Coudes levés, bras formant un W, omoplates serrées.",
    angle=A_RE, muscles="Arrière de l'épaule, milieu des trapèzes et coiffe des rotateurs en rouge vif.")

FC('Y-T-W au sol ou sur banc',
   "Trois positions de bras enchaînées à plat ventre : en Y, en T puis en W. Un échauffement complet pour le haut du dos et les épaules.",
   ["Fais-le sans charge d'abord, puis avec des haltères de 1 ou 2 kg.",
    "Pouces vers le plafond en Y et en T.",
    "Tiens une seconde en haut de chaque lettre.",
    "Souffle en levant les bras, inspire en les reposant."],
   ["Lever la tête et la poitrine.",
    "Bras qui se plient en Y et en T.",
    "Aller vite pour finir la série."],
   ['YTW', 'Y T W', 'Y-T-W Raise'],
   ['Face pull (élastique)', 'Oiseau couché sur banc incliné (haltères)', 'Glissements au mur (wall slides)'], 'iso')
IMG('Y-T-W au sol ou sur banc', voir="À plat ventre sur un banc incliné, deux haltères très légers, pouces vers le haut.",
    depart="Bras pendants vers le sol.", arrivee="Bras levés en Y, puis en T, puis en W.",
    angle=A_RE, muscles="Bas des trapèzes, arrière de l'épaule et coiffe des rotateurs en rouge vif.")


# ===== Famille rameur (angle commun : de profil) ===============================================================
A_RA = "De profil, en entier."
M_RA = "Grand dorsal, quadriceps et fessiers en rouge vif ; ischios, biceps et abdos en rouge clair."

FC('Rameur (endurance)',
   "Ramer à un rythme régulier sur un rameur de salle. Il fait travailler jambes, dos et bras, sans chocs pour les articulations.",
   ["Dans l'ordre : jambes, puis buste, puis bras ; et au retour : bras, buste, jambes.",
    "Règle la résistance entre 3 et 5 : plus haut, ce sont les muscles qui lâchent avant le cœur.",
    "Vise environ 20 à 24 coups par minute en endurance.",
    "Souffle pendant la poussée des jambes, inspire au retour."],
   ["Tirer avec les bras avant d'avoir poussé avec les jambes.",
    "Dos rond en fin de mouvement.",
    "Revenir trop vite vers l'avant."],
   ['rameur', 'rowing machine', 'ergomètre', 'Concept2', 'Rowing Machine'],
   ['SkiErg', "Vélo d'appartement", 'Natation crawl'], 'cardio')
IMG('Rameur (endurance)', voir="Rameur de salle à air, pieds sanglés, poignée tenue à deux mains.",
    depart="Genoux pliés, bras tendus, buste penché en avant.", arrivee="Jambes tendues, buste un peu en arrière, poignée sous la poitrine.",
    angle=A_RA, muscles=M_RA)

FC('Aviron (extérieur)',
   "Ramer sur l'eau dans un bateau d'aviron. Même mouvement qu'au rameur, avec en plus l'équilibre du bateau.",
   ["Prends quelques cours dans un club avant de sortir seul.",
    "Garde les mains à la même hauteur pour que le bateau reste stable.",
    "Les jambes font l'essentiel de la poussée, les bras finissent le coup.",
    "Souffle en poussant, inspire en revenant vers l'avant."],
   ["Sortir seul sans savoir nager ou sans gilet.",
    "Tirer surtout avec les bras.",
    "Se pencher sur le côté."],
   ['aviron', 'rowing', 'Outdoor Rowing'],
   ['Natation crawl', 'Vélo (extérieur)', 'SkiErg'], 'cardio')
IMG('Aviron (extérieur)', voir="Rameur sur un bateau d'aviron individuel, sur l'eau calme, deux avirons.",
    depart="Genoux pliés, bras tendus, avirons dans l'eau à l'avant.", arrivee="Jambes tendues, mains près du ventre, avirons à l'arrière.",
    angle=A_RA, muscles=M_RA)

FC('Rameur fractionné',
   "Alterner des efforts intenses et de la récupération au rameur. Très efficace pour le cardio, car presque tout le corps travaille.",
   ["Exemple : 8 fois 250 m vite, avec 1 minute de récupération à rythme lent.",
    "Pendant l'effort, pousse plus fort avec les jambes plutôt que d'aller plus vite.",
    "Regarde le temps aux 500 m sur l'écran pour garder un effort régulier.",
    "Souffle fort à chaque poussée, respire calmement en récupération."],
   ["Augmenter seulement la cadence avec des coups faibles.",
    "Dos rond quand la fatigue arrive.",
    "Premier effort trop rapide."],
   ['rameur HIIT', 'intervalles rameur', 'Rowing Intervals'],
   ['SkiErg fractionné', 'Fractionné à vélo', 'Vélo à air (Assault / Echo bike)'], 'cardio')
IMG('Rameur fractionné', voir="Rameur de salle à air, écran qui affiche le temps aux 500 m, effort intense.",
    depart="Genoux pliés, bras tendus, prêt à pousser.", arrivee="Jambes tendues, poignée sous la poitrine.",
    angle=A_RA, muscles=M_RA)


# ===== Famille prise (angle commun : de trois quarts avant) ====================================================
A_PR = "De trois quarts avant, en entier, mains bien visibles."
M_PR = "Avant-bras en rouge vif ; haut des trapèzes et long supinateur en rouge clair."

FC('Suspension à la barre (dead hang)',
   "Tu restes suspendu à une barre de traction, bras tendus, le plus longtemps possible. Il renforce la prise et étire les épaules.",
   ["Prends la barre à pleine main, pouces autour, largeur d'épaules.",
    "Laisse les épaules monter un peu, mais sans perdre le contrôle.",
    "Pose les pieds sur une caisse au début pour régler combien de poids tu portes.",
    "Respire calmement et régulièrement pendant toute la tenue."],
   ["Se balancer pour tenir plus longtemps.",
    "Lâcher d'un coup et tomber sans fléchir les jambes.",
    "Pouces posés au-dessus de la barre."],
   ['dead hang', 'suspension', 'hang', 'Dead Hang'],
   ['Marche du fermier (haltères)', 'Rouleau à poignets (wrist roller)', 'Tractions scapulaires'], 'tenue')
IMG('Suspension à la barre (dead hang)', voir="Barre de traction, prise en pronation largeur d'épaules, pieds dans le vide.",
    depart="Mains qui saisissent la barre, pieds au sol ou sur une caisse.", arrivee="Suspendu, bras tendus, corps immobile.",
    angle=A_PR, muscles=M_PR)

FC('Pince de disques (plate pinch)',
   "Tu tiens deux disques lisses face contre face, du bout des doigts. Il renforce la pince entre le pouce et les doigts.",
   ["Colle deux disques lisses, faces lisses vers l'extérieur.",
    "Tiens-les sur le côté du corps, bras tendu, comme une valise.",
    "Commence avec deux disques de 5 kg.",
    "Respire normalement pendant la tenue, sans bloquer l'air."],
   ["Coincer les disques contre la cuisse.",
    "Utiliser des disques à prise ou à poignées.",
    "Lâcher les disques sur les pieds."],
   ['plate pinch', 'pince disques', 'Plate Pinch'],
   ['Marche du fermier (haltères)', 'Curl poignets (barre)', 'Rouleau à poignets (wrist roller)'], 'tenue', unilateral=True)
IMG('Pince de disques (plate pinch)', voir="Deux disques lisses collés, tenus d'une main en pince sur le côté du corps.",
    depart="Disques au sol ou sur un banc, main qui les pince.", arrivee="Debout, disques tenus bras tendu le long du corps.",
    angle=A_PR, muscles=M_PR)

FC('Pince à main (hand gripper)',
   "Tu serres une pince à ressort jusqu'à ce que les poignées se touchent. Pratique pour travailler la prise n'importe où.",
   ["Place la pince bien au fond de la paume, poignée du haut contre le pouce.",
    "Serre jusqu'au contact des poignées, puis relâche lentement.",
    "Change de main à chaque série et garde la même dureté des deux côtés.",
    "Souffle en serrant, inspire en relâchant."],
   ["Pince trop dure qui ne se ferme jamais.",
    "Relâcher d'un coup.",
    "En faire tous les jours au point d'avoir mal aux doigts."],
   ['hand gripper', 'pince main', 'gripper', 'Hand Gripper'],
   ['Curl poignets (haltères)', 'Rouleau à poignets (wrist roller)', 'Marche du fermier (haltères)'], 'iso', unilateral=True)
IMG('Pince à main (hand gripper)', voir="Une pince à main à ressort tenue dans une main, bras le long du corps ou coude plié.",
    depart="Poignées écartées, pince en main.", arrivee="Poignées serrées jusqu'au contact.",
    angle=A_PR, muscles="Avant-bras en rouge vif ; long supinateur en rouge clair.")

FC('Suspension à un bras',
   "La suspension à la barre d'un seul bras. Elle demande beaucoup de force de prise et de stabilité de l'épaule.",
   ["Maîtrise au moins une minute à deux bras avant d'essayer.",
    "Garde l'épaule légèrement engagée, sans pendre complètement.",
    "Garde l'autre main près de la barre pour te rattraper.",
    "Respire calmement, sans bloquer l'air."],
   ["Corps qui tourne sur lui-même sans contrôle.",
    "Épaule complètement relâchée sous la charge.",
    "Essayer trop tôt et se blesser le coude."],
   ['one arm hang', 'suspension un bras', 'One-Arm Dead Hang'],
   ['Tractions sur un bras (assistées)', 'Marche valise (une seule charge)', 'Tractions de corde (rope climb)'], 'tenue', unilateral=True)
IMG('Suspension à un bras', voir="Barre de traction, suspendu d'une seule main, l'autre main près de la barre.",
    depart="Les deux mains sur la barre.", arrivee="Suspendu d'une main, épaule engagée, corps immobile.",
    angle=A_PR, muscles=M_PR)

FC('Tenue de barre lourde (static hold)',
   "Tu tiens une barre très chargée debout, bras tendus, le plus longtemps possible. La prise travaille avec plus lourd qu'au soulevé de terre.",
   ["Pars d'un rack réglé à mi-cuisses pour ne pas avoir à soulever la barre du sol.",
    "Prends la barre en double pronation, sans sangles.",
    "Serre la barre comme pour la tordre, épaules basses.",
    "Respire par petites bouffées en gardant le ventre gainé."],
   ["Utiliser des sangles : ça annule l'exercice.",
    "Arrondir le dos pour sortir la barre.",
    "Laisser tomber la barre sans maîtrise."],
   ['static hold', 'tenue barre', 'Barbell Static Hold'],
   ['Soulevé de terre partiel depuis les blocs (rack pull)', 'Marche du fermier (trap bar)', 'Rouleau à poignets (wrist roller)'], 'tenue')
IMG('Tenue de barre lourde (static hold)', voir="Barre olympique très chargée, sortie d'un rack à mi-cuisses, prise en double pronation.",
    depart="Barre posée sur les sécurités du rack, mains dessus.", arrivee="Debout, barre tenue bras tendus contre les cuisses.",
    angle=A_PR, muscles=M_PR)


# ===== Famille handstand (angle commun : de profil) ============================================================
A_HS = "De profil, en entier."
M_HS = "Épaules avant et haut des trapèzes en rouge vif ; triceps et abdos en rouge clair."

FC('Équilibre en corbeau (crow pose)',
   "Accroupi, mains au sol, tu poses les genoux sur l'arrière des bras et décolles les pieds. Une première figure d'équilibre sur les mains.",
   ["Écarte bien les doigts et appuie avec le bout des doigts pour corriger l'équilibre.",
    "Pose un coussin devant toi : la peur de tomber en avant diminue.",
    "Regarde un point au sol devant tes mains, pas tes pieds.",
    "Respire calmement pendant la tenue."],
   ["Regarder entre ses mains : on bascule.",
    "Bras trop pliés qui s'écartent.",
    "Sauter pour décoller les pieds."],
   ['crow pose', 'corbeau', 'bakasana', 'Crow Pose'],
   ['Planche penchée (planche lean)', 'Gainage creux (hollow hold)', 'Pompes piquées'], 'tenue')
IMG('Équilibre en corbeau (crow pose)', voir="Mains à plat au sol, genoux posés sur l'arrière des bras, coudes un peu pliés.",
    depart="Accroupi, mains au sol, genoux contre les bras.", arrivee="Pieds décollés, corps en équilibre sur les mains.",
    angle=A_HS, muscles="Épaules avant et abdos en rouge vif ; triceps en rouge clair.")

FC('Marche sur les mains',
   "Avancer en équilibre sur les mains, corps à la verticale. Il demande un équilibre solide et beaucoup de force d'épaules.",
   ["Tiens au moins 30 secondes en équilibre libre avant d'essayer d'avancer.",
    "Fais de petits pas avec les mains, en laissant le corps pencher un peu devant.",
    "Apprends à sortir en roulade ou en pivotant pour tomber sans te faire mal.",
    "Respire régulièrement, sans bloquer l'air."],
   ["Grands pas qui font tomber.",
    "Dos très cambré, jambes qui pendent.",
    "S'entraîner près de meubles ou d'objets durs."],
   ['handstand walk', 'marche ATR', 'Handstand Walk'],
   ['Pompes en équilibre contre le mur (handstand push-up)', "Marche de l'ours (bear crawl)", 'Planche penchée (planche lean)'], 'poly')
IMG('Marche sur les mains', voir="En équilibre sur les mains, corps vertical, jambes jointes, sur un sol dégagé.",
    depart="Équilibre stable, mains à largeur d'épaules.", arrivee="Une main posée un peu plus loin, corps légèrement penché devant.",
    angle=A_HS, muscles=M_HS)

FC('Équilibre contre le mur (dos au mur)',
   "L'équilibre sur les mains, les talons appuyés contre le mur. Le mur aide à tenir et à travailler la force des épaules.",
   ["Pose les mains à une main de distance du mur, doigts écartés.",
    "Monte en lançant une jambe puis l'autre, talons qui touchent le mur.",
    "Pousse le sol pour monter les épaules vers les oreilles.",
    "Respire calmement pendant la tenue."],
   ["Mains trop loin du mur : le dos se cambre beaucoup.",
    "Bras pliés qui fatiguent vite.",
    "Lancer les jambes trop fort contre le mur."],
   ['ATR au mur', 'wall handstand', 'poirier au mur', 'Wall Handstand'],
   ['Pompes piquées pieds surélevés', 'Développé militaire debout (barre)', 'Gainage creux (hollow hold)'], 'tenue')
IMG('Équilibre contre le mur (dos au mur)', voir="Dos au mur, en équilibre sur les mains, talons contre le mur, bras tendus.",
    depart="Penché en avant, mains au sol près du mur, une jambe levée.", arrivee="Corps vertical, talons appuyés au mur.",
    angle=A_HS, muscles=M_HS)

FC('Marche au mur (wall walk)',
   "Depuis la position de pompe, pieds contre le mur, tu remontes les pieds le long du mur en reculant les mains. Puis tu redescends.",
   ["Pars à plat ventre, pieds contre le mur.",
    "Recule les mains par petits pas pendant que les pieds montent.",
    "Arrête-toi quand le ventre approche du mur, sans forcer au début.",
    "Respire régulièrement pendant la montée et la descente."],
   ["Grands pas de mains qui déséquilibrent.",
    "Dos très creusé en haut.",
    "Redescendre en se laissant tomber."],
   ['wall walk', 'marche au mur', 'Wall Walk'],
   ['Pompes piquées', "Marche de l'ours (bear crawl)", 'Gainage dynamique (planche-pompe, up-down)'], 'poly')
IMG('Marche au mur (wall walk)', voir="Mur derrière, pieds contre le mur, mains au sol.",
    depart="Position de pompe, pieds posés au bas du mur.", arrivee="Corps presque vertical, ventre près du mur, mains proches du mur.",
    angle=A_HS, muscles=M_HS)

FC('Poirier (tête au sol)',
   "L'équilibre à l'envers en appui sur la tête et les mains, qui forment un triangle. Plus facile que l'équilibre sur les mains.",
   ["Forme un triangle : les mains et le front, à une main de distance.",
    "Pose le haut du front, pas le sommet du crâne, et pousse fort dans les mains.",
    "Monte les genoux sur les coudes d'abord, puis tends les jambes lentement.",
    "Respire calmement, sans bloquer l'air."],
   ["Tout le poids sur la tête et la nuque.",
    "Lancer les jambes d'un coup.",
    "Le faire avec des douleurs de nuque."],
   ['poirier', 'headstand', 'sirsasana', 'Headstand'],
   ['Pompes piquées', 'Gainage ours (bear hold)', 'Gainage (planche sur les avant-bras)'], 'tenue')
IMG('Poirier (tête au sol)', voir="Tapis épais, front et mains au sol en triangle.",
    depart="Genoux posés sur les coudes, pieds décollés.", arrivee="Jambes tendues à la verticale, corps aligné.",
    angle=A_HS, muscles="Épaules avant et abdos en rouge vif ; haut des trapèzes et triceps en rouge clair.")

FC('Équilibre libre',
   "L'équilibre sur les mains sans aucun appui. Il demande des heures de pratique, mais il construit des épaules et un gainage solides.",
   ["Pratique-le souvent mais peu à la fois, dix minutes par jour valent mieux qu'une heure.",
    "Corrige l'équilibre avec les doigts : appuie dessus si tu tombes vers l'avant.",
    "Serre les fessiers et les jambes : un corps gainé tient mieux.",
    "Respire calmement, sans bloquer l'air."],
   ["Dos en banane, jambes qui pendent.",
    "Bras pliés.",
    "Ne pas savoir tomber : apprends la sortie en roulade."],
   ['handstand', 'ATR', 'équilibre sur les mains', 'Freestanding Handstand'],
   ['Pompes en équilibre libre', 'Planche penchée (planche lean)', 'Gainage creux (hollow hold)'], 'tenue')
IMG('Équilibre libre', voir="En équilibre sur les mains, sans mur, corps droit, jambes jointes, pointes tendues.",
    depart="Mains posées au sol, une jambe lancée vers le haut.", arrivee="Corps vertical aligné, mains-épaules-hanches-pieds.",
    angle=A_HS, muscles=M_HS)

FC('Équilibre face au mur (chest to wall)',
   "L'équilibre sur les mains, le ventre face au mur. Le corps reste plus droit qu'avec le dos au mur, pour apprendre la bonne ligne.",
   ["Monte en marchant avec les pieds le long du mur, comme en marche au mur.",
    "Rapproche les mains du mur, entre 10 et 20 cm, pour un corps bien droit.",
    "Seuls les orteils touchent le mur ; essaie de les décoller une seconde.",
    "Respire calmement pendant la tenue."],
   ["Mains trop loin du mur : le corps fait un angle.",
    "Dos creusé, ventre relâché.",
    "Redescendre d'un coup."],
   ['chest to wall', 'ATR face au mur', 'Chest-to-Wall Handstand'],
   ['Pompes piquées pieds surélevés', 'Gainage creux (hollow hold)', 'Développé épaules assis (haltères)'], 'tenue')
IMG('Équilibre face au mur (chest to wall)', voir="En équilibre sur les mains, ventre face au mur, orteils contre le mur.",
    depart="Position de pompe, pieds au bas du mur.", arrivee="Corps vertical, mains près du mur, seuls les orteils au mur.",
    angle=A_HS, muscles=M_HS)
