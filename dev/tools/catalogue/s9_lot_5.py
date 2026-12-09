# Fiches complètes, lot 5 (familles : curl, curl_marteau, traction, swing, pullover, chest_press, dips_pecs, oiseau,
# farmer, curl_inverse, cali_divers, elliptique, tibia, back_lever, natation). Écrit à la main, aucun texte copié.
from s9_fiches_completes import FC, IMG

# ============================== CURL ==============================
A_CURL = "De profil, côté droit, caméra à hauteur de taille."
M_CURL = "Biceps en rouge vif ; brachial et avant-bras en rouge clair."

IMG('Curl (haltères, simultané)', voir="Debout, un haltère dans chaque main, pieds largeur de hanches, coudes collés au corps.",
    depart="Bras tendus le long du corps, paumes face aux cuisses.",
    arrivee="Coudes pliés, haltères près des épaules, paumes tournées vers le plafond.", angle=A_CURL, muscles=M_CURL)

IMG('Curl (barre droite)', voir="Debout, barre droite tenue en supination, mains largeur d'épaules, coudes collés.",
    depart="Bras tendus, barre contre le haut des cuisses.",
    arrivee="Coudes pliés, barre à hauteur des épaules, coudes toujours le long du corps.", angle=A_CURL, muscles=M_CURL)

FC('Curl (poulie basse, barre)',
   "Le curl debout face à la poulie basse, avec une barre droite. Le câble garde les biceps sous tension du bas jusqu'en haut.",
   ["Recule d'un petit pas : le câble doit tirer un peu vers l'avant quand tes bras sont tendus.",
    "Arrête-toi en bas juste avant que les plaques ne se posent.",
    "Écarte les mains à largeur d'épaules sur la barre.",
    "Souffle en montant, inspire en redescendant."],
   ["Se pencher en arrière pour finir le mouvement.",
    "Laisser les plaques claquer entre deux répétitions.",
    "Avancer les coudes en haut."],
   ['curl poulie', 'curl câble', 'cable curl', 'Cable Curl'],
   ['Curl concentré (haltère)', 'Curl pupitre (barre EZ)', 'Tractions supination (chin-up)'], 'iso')
IMG('Curl (poulie basse, barre)', voir="Debout face à une poulie basse, barre droite courte en supination, un pas en arrière.",
    depart="Bras tendus, barre devant les cuisses, câble tendu.",
    arrivee="Coudes pliés, barre à hauteur des épaules, coudes fixes.", angle=A_CURL, muscles=M_CURL)

FC('Curl (machine)',
   "Le curl assis sur une machine, bras posés sur un pupitre. La trajectoire guidée isole les biceps sans aide possible du dos.",
   ["Règle le siège pour que tes aisselles touchent le haut du coussin.",
    "Aligne tes coudes avec l'axe de rotation de la machine.",
    "Garde le buste droit, sans t'enrouler sur le coussin pour finir.",
    "Souffle en montant, inspire en redescendant."],
   ["Décoller les coudes du coussin.",
    "Siège trop bas : les épaules montent et font le travail.",
    "Laisser la charge retomber et claquer."],
   ['curl machine', 'machine biceps', 'Biceps Curl Machine'],
   ['Curl pupitre (barre EZ)', 'Curl concentré (haltère)', 'Curl incliné (haltères)'], 'iso')
IMG('Curl (machine)', voir="Assis sur une machine à biceps, arrière des bras posé sur le pupitre incliné, poignées en supination.",
    depart="Bras presque tendus sur le coussin.",
    arrivee="Coudes pliés, poignées près des épaules, coudes toujours sur le coussin.", angle=A_CURL, muscles=M_CURL)

FC('Curl (barre EZ)',
   "Le curl debout avec la barre coudée. La prise un peu tournée soulage les poignets et les coudes par rapport à la barre droite.",
   ["Prends la barre sur les parties coudées extérieures.",
    "Garde les épaules en arrière et la poitrine sortie du début à la fin.",
    "Freine la descente en trois secondes jusqu'aux bras tendus.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier les poignets vers soi en haut.",
    "Laisser la barre taper les cuisses pour relancer.",
    "Monter la barre jusqu'au menton en avançant les coudes."],
   ['curl EZ', 'curl barre EZ', 'EZ curl', 'EZ-Bar Curl'],
   ['Curl pupitre (barre EZ)', 'Curl incliné (haltères)', 'Curl concentré (haltère)'], 'iso')
IMG('Curl (barre EZ)', voir="Debout, barre EZ tenue sur les parties coudées extérieures, coudes collés au corps.",
    depart="Bras tendus, barre contre le haut des cuisses.",
    arrivee="Coudes pliés, barre à hauteur des épaules.", angle=A_CURL, muscles=M_CURL)

FC('Curl assis (haltères)',
   "Le curl avec haltères, assis au bout d'un banc. Assis, tu ne peux plus t'aider des jambes ni du dos.",
   ["Assieds-toi au bout du banc, pieds bien à plat au sol.",
    "Laisse pendre les haltères sans qu'ils touchent le banc en bas.",
    "Si ton banc a un dossier droit, garde le dos collé contre lui.",
    "Souffle en montant, inspire en redescendant."],
   ["Se pencher en arrière pour aider la montée.",
    "Poser les haltères sur les cuisses entre les répétitions."],
   ['curl assis', 'seated curl', 'Seated Dumbbell Curl'],
   ['Curl incliné (haltères)', 'Curl concentré (haltère)', 'Curl pupitre (haltère, un bras)'], 'iso')
IMG('Curl assis (haltères)', voir="Assis droit au bout d'un banc plat, un haltère dans chaque main, pieds à plat.",
    depart="Bras tendus de chaque côté du banc, paumes vers l'avant.",
    arrivee="Coudes pliés, haltères près des épaules, coudes fixes.", angle=A_CURL, muscles=M_CURL)

FC('Curl à la corde (poulie basse)',
   "Le curl à la poulie basse avec une corde, paumes face à face au départ. Cette prise ajoute du travail pour le brachial et l'avant-bras.",
   ["Tiens la corde juste sous les boules d'arrêt, pouces en haut.",
    "Écarte un peu les bouts de la corde en haut pour mieux contracter.",
    "Place-toi assez près pour que la corde pende droit devant tes cuisses.",
    "Souffle en montant, inspire en redescendant."],
   ["Tirer avec les épaules en fin de mouvement.",
    "Laisser les poignets se plier vers l'arrière."],
   ['curl corde', 'rope curl', 'Rope Cable Curl'],
   ['Curl marteau (haltères)', 'Curl concentré (haltère)', 'Curl pupitre (poulie)'], 'iso')
IMG('Curl à la corde (poulie basse)', voir="Debout face à une poulie basse, corde tenue à deux mains sous les boules, pouces en haut.",
    depart="Bras tendus, corde devant les cuisses.",
    arrivee="Coudes pliés, mains près des épaules, bouts de corde un peu écartés.", angle=A_CURL,
    muscles="Biceps et brachial en rouge vif ; avant-bras en rouge clair.")

FC('Curl drag (barre)',
   "Un curl à la barre où la barre glisse le long du ventre pendant que les coudes reculent. Il vise surtout la longue portion du biceps.",
   ["Garde la barre en contact avec ton corps de bas en haut.",
    "Tire les coudes en arrière, comme pour les rapprocher dans ton dos.",
    "Prends moins lourd qu'au curl classique : le mouvement est plus court mais plus dur.",
    "Souffle en montant, inspire en redescendant."],
   ["Avancer les coudes comme dans un curl normal.",
    "Écarter la barre du ventre en montant.",
    "Hausser les épaules pour monter plus haut."],
   ['drag curl', 'curl traîné', 'Drag Curl'],
   ['Curl incliné (haltères)', 'Curl pupitre (barre EZ)', 'Tractions supination (chin-up)'], 'iso')
IMG('Curl drag (barre)', voir="Debout, barre droite en supination, mains largeur d'épaules, barre collée au corps.",
    depart="Bras tendus, barre contre le haut des cuisses.",
    arrivee="Barre remontée contre le bas de la poitrine, coudes tirés loin derrière le buste.", angle=A_CURL,
    muscles="Longue portion du biceps en rouge vif ; brachial et avant-bras en rouge clair.")

FC('Curl (élastique)',
   "Le curl debout avec un élastique bloqué sous les pieds. Pratique à la maison ou en voyage, la résistance augmente à mesure que tu montes.",
   ["Bloque l'élastique sous la plante des pieds, pieds écartés pour plus de tension.",
    "Si c'est trop facile, raccourcis l'élastique ou passe à un plus dur.",
    "Freine bien la descente : l'élastique veut ramener tes mains d'un coup.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser l'élastique claquer en bas.",
    "Utiliser un élastique fendu ou abîmé : il peut casser.",
    "Coudes qui partent vers l'avant pour finir."],
   ['curl élastique', 'curl bande', 'band curl', 'Band Curl'],
   ['Curl marteau (élastique)', 'Rowing inversé prise supination', 'Curl concentré (haltère)'], 'iso')
IMG('Curl (élastique)', voir="Debout, élastique bloqué sous les deux pieds, une poignée dans chaque main en supination.",
    depart="Bras tendus le long du corps, élastique déjà un peu tendu.",
    arrivee="Coudes pliés, mains près des épaules, élastique très tendu.", angle=A_CURL, muscles=M_CURL)

FC('Curl derrière le corps (poulie, bayesian)',
   "Le curl à la poulie basse, dos à la machine, bras tiré derrière le corps. Le biceps travaille étiré, surtout sa longue portion.",
   ["Fais un grand pas en avant pour que le bras parte bien derrière toi.",
    "Garde le coude un peu en arrière du buste du début à la fin.",
    "Avance une jambe pour garder l'équilibre, buste droit.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser le coude revenir devant le corps en montant.",
    "Pencher le buste en avant pour réduire l'étirement."],
   ['bayesian curl', 'curl bayésien', 'curl derrière le dos', 'Bayesian Cable Curl'],
   ['Curl incliné (haltères)', 'Curl concentré (haltère)', 'Curl pupitre (poulie)'], 'iso', unilateral=True)
IMG('Curl derrière le corps (poulie, bayesian)', voir="Dos à une poulie basse, une poignée dans la main droite, un pas en avant, jambes décalées.",
    depart="Bras droit tendu, tiré en arrière du corps par le câble.",
    arrivee="Coude plié, main près de l'épaule, coude toujours en arrière du buste.", angle=A_CURL,
    muscles="Longue portion du biceps en rouge vif ; brachial et avant-bras en rouge clair.")

FC('Curl unilatéral (poulie basse)',
   "Le curl à la poulie basse avec une poignée, un bras à la fois. Chaque biceps travaille seul, ce qui aide à rattraper un bras plus faible.",
   ["Mets-toi un peu de côté pour que le câble passe le long de ta jambe.",
    "Tourne la paume vers le plafond en montant.",
    "Commence par ton bras le plus faible, puis fais autant de répétitions de l'autre.",
    "Souffle en montant, inspire en redescendant."],
   ["Pencher le buste du côté du bras qui tire.",
    "Faire moins de répétitions d'un côté."],
   ['curl un bras poulie', 'single arm cable curl', 'Single-Arm Cable Curl'],
   ['Curl concentré (haltère)', 'Curl pupitre (haltère, un bras)', 'Curl incliné (haltères)'], 'iso', unilateral=True)
IMG('Curl unilatéral (poulie basse)', voir="Debout face à une poulie basse, une poignée dans la main droite, main gauche sur la hanche.",
    depart="Bras droit tendu, paume vers l'avant.",
    arrivee="Coude plié, poignée près de l'épaule, coude contre les côtes.", angle=A_CURL, muscles=M_CURL)

FC('Curl poulie haute (double biceps)',
   "Le curl entre deux poulies hautes, bras à l'horizontale, comme une pose de double biceps. Le biceps finit contracté au maximum, bras levés.",
   ["Règle les deux poulies juste au-dessus de la hauteur des épaules.",
    "Garde les coudes à hauteur des épaules : seuls les avant-bras bougent.",
    "Tiens une seconde mains près des oreilles avant de revenir.",
    "Souffle en pliant les bras, inspire en les tendant."],
   ["Laisser les coudes descendre en tirant.",
    "Se pencher vers une poulie au lieu de rester au milieu."],
   ['curl poulie haute', 'curl double biceps', 'high cable curl', 'High Cable Curl'],
   ['Curl concentré (haltère)', 'Curl pupitre (poulie)', 'Curl couché à la poulie haute'], 'iso')
IMG('Curl poulie haute (double biceps)', voir="Debout au milieu de deux poulies hautes, une poignée dans chaque main, bras écartés à l'horizontale.",
    depart="Bras tendus sur les côtés à hauteur des épaules, paumes vers le plafond.",
    arrivee="Coudes pliés, mains près des oreilles, coudes toujours à hauteur des épaules.",
    angle="De face, caméra à hauteur de poitrine.", muscles=M_CURL)

FC('Curl alterné (haltères)',
   "Le curl avec haltères, un bras après l'autre. Chaque bras se repose un court instant et tu te concentres mieux sur la rotation du poignet.",
   ["Attends que le bras soit revenu tendu avant de lancer l'autre.",
    "Garde l'haltère au repos le long de la cuisse, sans le laisser balancer.",
    "Compte tes répétitions par bras, pas au total.",
    "Souffle en montant, inspire en redescendant."],
   ["Tourner le buste à chaque répétition.",
    "Enchaîner trop vite, les deux bras en même temps à mi-course."],
   ['curl alterné', 'alternate curl', 'Alternating Dumbbell Curl'],
   ['Curl incliné (haltères)', 'Curl concentré (haltère)', 'Curl pupitre (barre EZ)'], 'iso', unilateral=True)
IMG('Curl alterné (haltères)', voir="Debout, un haltère dans chaque main, coudes collés au corps.",
    depart="Les deux bras tendus, paumes face aux cuisses.",
    arrivee="Bras droit plié, haltère près de l'épaule, bras gauche tendu le long du corps.", angle=A_CURL, muscles=M_CURL)

FC('Curl prise large (barre)',
   "Le curl à la barre droite, mains plus écartées que les épaules. Cette prise met l'accent sur la courte portion du biceps, à l'intérieur du bras.",
   ["Place chaque main une largeur de main plus loin que les épaules.",
    "Garde les coudes contre les côtes même si les mains sont écartées.",
    "Prends un peu moins lourd que ton curl habituel.",
    "Souffle en montant, inspire en redescendant."],
   ["Écarter les coudes vers l'extérieur.",
    "Mains trop écartées : les poignets et les coudes forcent."],
   ['curl prise large', 'wide grip curl', 'Wide-Grip Barbell Curl'],
   ['Curl pupitre (barre droite)', 'Curl concentré (haltère)', 'Curl araignée (barre EZ)'], 'iso')
IMG('Curl prise large (barre)', voir="Debout, barre droite en supination, mains nettement plus écartées que les épaules, coudes collés.",
    depart="Bras tendus, barre contre les cuisses.",
    arrivee="Coudes pliés, barre à hauteur des épaules.", angle="De face, caméra à hauteur de taille.",
    muscles="Courte portion du biceps en rouge vif ; brachial et avant-bras en rouge clair.")

FC('Curl (sangles TRX)',
   "Le curl au poids du corps avec des sangles, corps penché en arrière. Plus tes pieds avancent sous le point d'ancrage, plus c'est dur.",
   ["Recule les pieds pour rendre l'exercice plus facile, avance-les pour le durcir.",
    "Garde le corps gainé et droit comme une planche.",
    "Lève les coudes à hauteur des épaules et garde-les là.",
    "Souffle en remontant, inspire en redescendant."],
   ["Plier les hanches pour remonter.",
    "Laisser les coudes descendre pendant la montée."],
   ['curl TRX', 'curl sangles', 'TRX curl', 'Suspension Biceps Curl'],
   ['Rowing inversé prise supination', 'Curl concentré (haltère)', 'Tractions supination (chin-up)'], 'iso')
IMG('Curl (sangles TRX)', voir="Sangles TRX accrochées en hauteur, poignées en supination, corps droit penché en arrière, talons au sol.",
    depart="Bras tendus devant à hauteur des épaules, corps incliné vers l'arrière.",
    arrivee="Coudes pliés, mains près du front, corps remonté, coudes toujours hauts.", angle=A_CURL, muscles=M_CURL)

FC('Curl prise serrée (barre EZ)',
   "Le curl à la barre EZ, mains sur la partie coudée intérieure. Les mains rapprochées visent un peu plus la longue portion du biceps.",
   ["Prends la barre sur le coude intérieur, mains à environ 15 cm l'une de l'autre.",
    "Garde les coudes contre le corps : ils ne s'écartent pas avec la prise serrée.",
    "Ne monte pas plus haut que le point où les coudes restent fixes.",
    "Souffle en montant, inspire en redescendant."],
   ["Écarter les coudes pour aider.",
    "Laisser la barre rouler vers les doigts."],
   ['curl EZ serré', 'close grip EZ curl', 'Close-Grip EZ-Bar Curl'],
   ['Curl pupitre (barre EZ)', 'Curl incliné (haltères)', 'Curl concentré (haltère)'], 'iso')
IMG('Curl prise serrée (barre EZ)', voir="Debout, barre EZ tenue sur les parties coudées intérieures, mains rapprochées, coudes collés.",
    depart="Bras tendus, barre contre les cuisses.",
    arrivee="Coudes pliés, barre à hauteur des épaules.", angle=A_CURL,
    muscles="Longue portion du biceps en rouge vif ; brachial et avant-bras en rouge clair.")

FC('Curl haltères en supination (rotation)',
   "Un curl où tu pars paumes vers les cuisses et finis paumes vers le haut. La rotation fait travailler le biceps sur ses deux rôles : plier le coude et tourner la main.",
   ["Commence pouces devant, paumes contre les cuisses.",
    "Tourne la paume pendant toute la montée, pas seulement en haut.",
    "Finis en tournant le petit doigt un peu plus haut que le pouce.",
    "Souffle en montant, inspire en redescendant."],
   ["Tourner le poignet d'un coup à la fin.",
    "Prendre trop lourd : la rotation devient impossible."],
   ['curl supination', 'curl rotation', 'supinating curl', 'Supinating Dumbbell Curl'],
   ['Curl incliné (haltères)', 'Curl concentré (haltère)', 'Curl pupitre (haltère, un bras)'], 'iso')
IMG('Curl haltères en supination (rotation)', voir="Debout, un haltère dans chaque main, coudes collés au corps.",
    depart="Bras tendus, paumes face aux cuisses, pouces vers l'avant.",
    arrivee="Coudes pliés, haltères près des épaules, paumes tournées vers le plafond.",
    angle="De trois quarts avant, caméra à hauteur de taille.", muscles=M_CURL)

FC('Curl (kettlebell)',
   "Le curl avec une kettlebell tenue à deux mains par la poignée. La cloche pend sous les mains, ce qui charge plus l'avant-bras et la prise.",
   ["Tiens la poignée par les deux côtés, la cloche pendue en dessous.",
    "Serre fort la poignée : la cloche veut faire basculer tes poignets.",
    "Garde la cloche loin des avant-bras pour qu'elle ne cogne pas.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser la kettlebell se balancer entre les répétitions.",
    "Casser les poignets en haut du mouvement."],
   ['curl kettlebell', 'kettlebell curl', 'Kettlebell Curl'],
   ['Curl concentré (haltère)', 'Curl marteau (haltères)', 'Curl pupitre (barre EZ)'], 'iso')
IMG('Curl (kettlebell)', voir="Debout, une kettlebell tenue à deux mains par les côtés de la poignée, cloche en bas.",
    depart="Bras tendus, kettlebell devant les cuisses.",
    arrivee="Coudes pliés, poignée à hauteur des épaules, cloche sous les mains.", angle=A_CURL,
    muscles="Biceps en rouge vif ; brachial et avant-bras en rouge clair.")

FC('Curl 21 (barre)',
   "Une série de 21 répétitions à la barre : 7 en bas, 7 en haut, 7 complètes. Elle allonge le temps d'effort et brûle fort les biceps.",
   ["Prends environ 60 % de ton poids habituel de curl.",
    "Partie basse : arrête-toi quand les avant-bras sont à l'horizontale.",
    "Partie haute : pars de l'horizontale et monte jusqu'en haut.",
    "Souffle en montant, inspire en redescendant."],
   ["Se balancer quand la fatigue arrive.",
    "Raccourcir les demi-mouvements au fil de la série."],
   ['21', '21s', 'curl 21', 'vingt-et-un', '21s Curl'],
   ['Curl pupitre (barre EZ)', 'Curl concentré (haltère)', 'Curl incliné (haltères)'], 'iso')
IMG('Curl 21 (barre)', voir="Debout, barre droite en supination, mains largeur d'épaules, coudes collés.",
    depart="Bras tendus, barre contre les cuisses.",
    arrivee="Avant-bras à l'horizontale, coudes à 90° : le point de bascule entre les deux demi-mouvements.",
    angle=A_CURL, muscles=M_CURL)

FC('Curl au poids du corps (sous une barre)',
   "Le curl sans charge, suspendu sous une barre basse, corps penché en arrière. Tu tires ton corps vers la barre en ne pliant que les coudes.",
   ["Règle la barre à hauteur de hanches : plus elle est haute, plus c'est facile.",
    "Garde les coudes pointés vers tes pieds pendant toute la montée.",
    "Serre fessiers et abdos pour garder le corps droit.",
    "Souffle en tirant, inspire en redescendant."],
   ["Tirer avec le dos comme dans un rowing inversé.",
    "Laisser les hanches tomber."],
   ['curl poids du corps', 'bodyweight curl', 'curl sous la barre', 'Bodyweight Curl'],
   ['Rowing inversé prise supination', 'Tractions supination (chin-up)', 'Rowing à la serviette (towel row)'], 'iso')
IMG('Curl au poids du corps (sous une barre)', voir="Sous une barre basse (rack ou Smith), mains en supination, corps droit, talons au sol.",
    depart="Bras tendus, corps incliné sous la barre.",
    arrivee="Coudes pliés, front près de la barre, coudes pointés vers les pieds.", angle=A_CURL, muscles=M_CURL)

FC('Curl triché contrôlé (barre)',
   "Un curl à la barre où un petit élan des hanches aide à monter une charge plus lourde. Tout le travail se fait ensuite dans une descente très lente.",
   ["Réserve-le aux dernières séries, une fois tes curls stricts faits.",
    "L'élan vient d'un léger coup de hanches, pas d'un grand balancement du dos.",
    "Descends en trois à quatre secondes en freinant fort.",
    "Souffle en montant, inspire pendant la descente lente."],
   ["Lancer la barre avec tout le dos.",
    "Laisser tomber la barre au lieu de la freiner.",
    "En faire à chaque séance : c'est une technique d'intensité."],
   ['cheat curl', 'curl triché', 'Cheat Curl'],
   ['Curl pupitre (barre EZ)', 'Curl concentré (haltère)', 'Tractions supination (chin-up)'], 'iso')
IMG('Curl triché contrôlé (barre)', voir="Debout, barre droite chargée en supination, genoux légèrement fléchis.",
    depart="Bras tendus, hanches un peu en arrière, prêtes à donner l'élan.",
    arrivee="Barre en haut à hauteur des épaules, buste redressé, prêt à freiner la descente.", angle=A_CURL, muscles=M_CURL)

# ============================== CURL MARTEAU ==============================
A_MART = "De profil, côté droit, caméra à hauteur de taille."
M_MART = "Brachial et brachio-radial (dessus de l'avant-bras) en rouge vif ; biceps en rouge clair."

IMG('Curl marteau (haltères)', voir="Debout, un haltère dans chaque main, paumes face à face, coudes collés au corps.",
    depart="Bras tendus le long du corps, pouces vers l'avant.",
    arrivee="Coudes pliés, haltères près des épaules, pouces vers le haut.", angle=A_MART, muscles=M_MART)

FC('Curl marteau assis (haltères)',
   "Le curl marteau assis sur un banc, paumes face à face. Assis, le dos et les jambes ne peuvent plus aider.",
   ["Assieds-toi droit au bout du banc, épaules basses.",
    "Tiens les haltères au milieu de la poignée, pouces vers le haut tout le long.",
    "Monte jusqu'à ce que le pouce arrive vers l'épaule, pas plus.",
    "Souffle en montant, inspire en redescendant."],
   ["Se pencher en arrière en fin de série.",
    "Laisser les haltères frotter les cuisses."],
   ['marteau assis', 'seated hammer curl', 'Seated Hammer Curl'],
   ['Curl inversé (barre EZ)', 'Curl pupitre marteau (haltère)', 'Curl incliné marteau (haltères)'], 'iso')
IMG('Curl marteau assis (haltères)', voir="Assis droit au bout d'un banc plat, un haltère dans chaque main, paumes face à face.",
    depart="Bras tendus de chaque côté du banc.",
    arrivee="Coudes pliés, haltères près des épaules, pouces vers le haut.", angle=A_MART, muscles=M_MART)

FC('Curl marteau à la corde (poulie basse)',
   "Le curl marteau à la poulie basse avec une corde. Le câble garde la tension en bas du mouvement, sur le brachial et l'avant-bras.",
   ["Tiens les deux bouts de la corde, pouces en haut, poings serrés.",
    "Recule d'un pas pour que la tension reste présente bras tendus.",
    "Garde les bouts de corde serrés l'un contre l'autre en montant.",
    "Souffle en montant, inspire en redescendant."],
   ["Tirer la corde vers la poitrine en levant les coudes.",
    "Laisser le câble tirer les épaules vers l'avant."],
   ['marteau corde', 'rope hammer curl', 'Rope Hammer Curl'],
   ['Curl inversé (poulie)', 'Curl pupitre marteau (haltère)', 'Curl incliné marteau (haltères)'], 'iso')
IMG('Curl marteau à la corde (poulie basse)', voir="Debout face à une poulie basse, corde tenue à deux mains, pouces en haut, un pas en arrière.",
    depart="Bras tendus, corde devant les cuisses.",
    arrivee="Coudes pliés, poings près des épaules, bouts de corde serrés.", angle=A_MART, muscles=M_MART)

FC('Curl marteau croisé devant le corps (haltère)',
   "Le curl marteau où l'haltère monte en diagonale vers l'épaule opposée. Il insiste sur le brachial et le dessus de l'avant-bras.",
   ["Vise le haut de la poitrine du côté opposé, pas le menton.",
    "Garde le coude près du corps : seul l'avant-bras traverse.",
    "Fais toutes les répétitions d'un bras, puis change.",
    "Souffle en montant, inspire en redescendant."],
   ["Tourner le buste pour accompagner l'haltère.",
    "Lever l'épaule en fin de mouvement."],
   ['marteau croisé', 'curl pinwheel', 'cross body hammer curl', 'Cross-Body Hammer Curl'],
   ['Curl inversé (haltères)', 'Curl pupitre marteau (haltère)', 'Curl concentré (haltère)'], 'iso', unilateral=True)
IMG('Curl marteau croisé devant le corps (haltère)', voir="Debout, un haltère dans la main droite, paume tournée vers le corps.",
    depart="Bras droit tendu le long du corps.",
    arrivee="Haltère monté en diagonale devant la poitrine vers l'épaule gauche, coude fixe.",
    angle="De face, caméra à hauteur de poitrine.", muscles=M_MART)

FC('Curl marteau (élastique)',
   "Le curl marteau debout avec un élastique sous les pieds, paumes face à face. Une bonne option maison pour le brachial et l'avant-bras.",
   ["Prends l'élastique avec une poignée dans chaque main, ou ses deux bouts directement.",
    "Choisis un élastique assez dur pour finir ta série avec difficulté.",
    "Garde les poings fermés et alignés avec les avant-bras.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser l'élastique ramener les mains d'un coup.",
    "Ouvrir les poignets vers l'extérieur."],
   ['marteau élastique', 'band hammer curl', 'Band Hammer Curl'],
   ['Curl inversé (haltères)', 'Curl incliné marteau (haltères)', 'Curl pupitre marteau (haltère)'], 'iso')
IMG('Curl marteau (élastique)', voir="Debout, élastique bloqué sous les deux pieds, une poignée dans chaque main, paumes face à face.",
    depart="Bras tendus le long du corps.",
    arrivee="Coudes pliés, poings près des épaules, pouces vers le haut.", angle=A_MART, muscles=M_MART)

FC('Curl marteau alterné (haltères)',
   "Le curl marteau un bras après l'autre, paumes face à face. Chaque bras récupère pendant que l'autre travaille, ce qui aide à garder un geste propre.",
   ["Lance le second bras seulement quand le premier est revenu en bas.",
    "Garde l'haltère au repos immobile le long de la cuisse.",
    "Garde le buste de face : il ne pivote pas à chaque répétition.",
    "Souffle en montant, inspire en redescendant."],
   ["Balancer le corps d'un côté à l'autre.",
    "Accélérer et perdre la descente lente."],
   ['marteau alterné', 'alternating hammer curl', 'Alternating Hammer Curl'],
   ['Curl inversé (haltères)', 'Curl pupitre marteau (haltère)', 'Curl incliné marteau (haltères)'], 'iso', unilateral=True)
IMG('Curl marteau alterné (haltères)', voir="Debout, un haltère dans chaque main, paumes face à face, coudes collés.",
    depart="Les deux bras tendus le long du corps.",
    arrivee="Bras droit plié, haltère près de l'épaule, pouce en haut, bras gauche tendu.", angle=A_MART, muscles=M_MART)

FC('Curl marteau (barre multiprise)',
   "Le curl marteau avec la barre à poignées parallèles, aussi appelée barre suisse. Tu peux charger plus lourd qu'avec deux haltères, poignets stables.",
   ["Prends les poignées parallèles du milieu, à largeur d'épaules.",
    "Garde la barre à l'horizontale : les deux bras montent ensemble.",
    "Freine la descente jusqu'aux bras tendus.",
    "Souffle en montant, inspire en redescendant."],
   ["Pousser les hanches vers l'avant pour lancer la barre.",
    "Monter la barre jusqu'au menton en levant les coudes."],
   ['barre suisse', 'curl barre multiprise', 'swiss bar curl', 'Multi-Grip Bar Hammer Curl'],
   ['Curl inversé (barre EZ)', 'Curl pupitre marteau (haltère)', 'Curl incliné marteau (haltères)'], 'iso')
IMG('Curl marteau (barre multiprise)', voir="Debout, barre multiprise (barre suisse) tenue par les poignées parallèles du milieu, coudes collés.",
    depart="Bras tendus, barre devant les cuisses.",
    arrivee="Coudes pliés, barre à hauteur des épaules, pouces vers le haut.", angle=A_MART, muscles=M_MART)

# ============================== CURL INVERSÉ ==============================
A_INV = "De profil, côté droit, caméra à hauteur de taille."
M_INV = "Brachio-radial (dessus de l'avant-bras) et brachial en rouge vif ; avant-bras et biceps en rouge clair."

FC('Curl Zottman (haltères)',
   "Un curl qui monte paumes vers le haut et redescend paumes vers le bas. Il travaille le biceps à la montée et le dessus de l'avant-bras à la descente.",
   ["Tourne les poignets en haut, quand les haltères sont près des épaules.",
    "Descends lentement en prise inversée : c'est la partie la plus utile.",
    "Prends un poids que tu peux freiner en prise inversée, pas celui de ton curl.",
    "Souffle en montant, inspire en redescendant."],
   ["Tourner les poignets à mi-hauteur.",
    "Lâcher la descente trop vite."],
   ['Zottman', 'curl zottman', 'Zottman Curl'],
   ['Curl marteau (haltères)', 'Extension des poignets (haltères)', 'Curl pupitre inversé (barre EZ)'], 'iso')
IMG('Curl Zottman (haltères)', voir="Debout, un haltère dans chaque main, coudes collés au corps.",
    depart="Bras tendus, paumes vers l'avant, prêts à monter en supination.",
    arrivee="Haltères près des épaules, poignets tournés paumes vers le sol pour la descente.", angle=A_INV,
    muscles="Biceps et brachio-radial en rouge vif ; avant-bras en rouge clair.")

FC('Curl inversé (poulie)',
   "Le curl paumes vers le sol à la poulie basse, avec une barre droite. Il vise le dessus de l'avant-bras et le brachial, avec une tension continue.",
   ["Prends la barre en pronation, mains à largeur d'épaules.",
    "Garde les poignets droits, alignés avec les avant-bras.",
    "Recule d'un petit pas pour garder le câble tendu en bas.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier les poignets vers le bas pendant la montée.",
    "Laisser les plaques se poser entre deux répétitions."],
   ['reverse curl poulie', 'cable reverse curl', 'Cable Reverse Curl'],
   ['Curl marteau à la corde (poulie basse)', 'Curl pupitre inversé (barre EZ)', 'Rouleau à poignets (wrist roller)'], 'iso')
IMG('Curl inversé (poulie)', voir="Debout face à une poulie basse, barre droite courte tenue en pronation, un pas en arrière.",
    depart="Bras tendus, barre devant les cuisses, dos des mains vers l'avant.",
    arrivee="Coudes pliés, barre à hauteur des épaules, poignets droits.", angle=A_INV, muscles=M_INV)

FC('Curl inversé (barre)',
   "Le curl à la barre droite en prise pronation, paumes vers le sol. Il renforce le dessus de l'avant-bras et le brachial.",
   ["Prends une charge nettement plus légère que pour un curl classique.",
    "Serre la barre fort pour garder les poignets bloqués.",
    "En haut, les jointures des doigts regardent vers l'avant, pas vers toi.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser les poignets partir vers le bas en haut.",
    "Se balancer pour compenser une charge trop lourde."],
   ['curl inversé', 'reverse curl', 'Barbell Reverse Curl'],
   ['Curl marteau (haltères)', 'Curl pupitre inversé (barre EZ)', 'Extension des poignets (barre)'], 'iso')
IMG('Curl inversé (barre)', voir="Debout, barre droite tenue en pronation, mains largeur d'épaules, coudes collés.",
    depart="Bras tendus, barre contre les cuisses, dos des mains vers l'avant.",
    arrivee="Coudes pliés, barre à hauteur des épaules, poignets alignés.", angle=A_INV, muscles=M_INV)

FC('Curl inversé (haltères)',
   "Le curl inversé avec un haltère dans chaque main. Chaque bras travaille seul et tu peux faire un bras à la fois.",
   ["Pars bras le long du corps, dos des mains vers l'avant.",
    "Garde les haltères parallèles au sol pendant toute la montée.",
    "Tu peux alterner les bras pour mieux contrôler chaque côté.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser l'haltère pencher du côté du pouce.",
    "Lever les coudes en fin de mouvement."],
   ['curl inversé haltères', 'dumbbell reverse curl', 'Dumbbell Reverse Curl'],
   ['Curl marteau (barre multiprise)', 'Extension des poignets (haltères)', 'Curl pupitre inversé (barre EZ)'], 'iso')
IMG('Curl inversé (haltères)', voir="Debout, un haltère dans chaque main en pronation, coudes collés.",
    depart="Bras tendus, dos des mains vers l'avant.",
    arrivee="Coudes pliés, haltères à hauteur des épaules, paumes vers le sol.", angle=A_INV, muscles=M_INV)

FC('Curl inversé (barre EZ)',
   "Le curl inversé avec la barre coudée. La prise un peu tournée est plus douce pour les poignets qu'avec la barre droite.",
   ["Prends la barre sur les parties coudées extérieures, paumes vers le sol.",
    "Commence léger : les poignets lâchent avant les bras.",
    "Garde la barre au-dessus des avant-bras, jamais au bout des doigts.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier les poignets pour finir.",
    "Écarter les coudes."],
   ['curl inversé EZ', 'EZ reverse curl', 'EZ-Bar Reverse Curl'],
   ['Curl marteau (haltères)', 'Curl pupitre inversé (barre EZ)', 'Rouleau à poignets (wrist roller)'], 'iso')
IMG('Curl inversé (barre EZ)', voir="Debout, barre EZ tenue en pronation sur les parties coudées, coudes collés.",
    depart="Bras tendus, barre contre les cuisses.",
    arrivee="Coudes pliés, barre à hauteur des épaules, poignets droits.", angle=A_INV, muscles=M_INV)

# ============================== TRACTIONS ==============================
A_TRAC = "De trois quarts avant, caméra un peu en dessous de la barre."
M_TRAC = "Grand dorsal en rouge vif ; biceps, trapèzes moyens et grand rond en rouge clair."

FC('Tractions supination (chin-up)',
   "La traction paumes vers toi, mains à largeur d'épaules. Les biceps aident beaucoup : c'est souvent la traction la plus facile à réussir.",
   ["Commence suspendu bras tendus, épaules tirées vers le bas.",
    "Monte jusqu'à passer le menton au-dessus de la barre, poitrine vers elle.",
    "Serre les fessiers et croise les pieds pour ne pas te balancer.",
    "Souffle en montant, inspire en redescendant."],
   ["Remonter sans repartir bras tendus.",
    "Tendre le cou pour passer le menton.",
    "Se balancer avec les jambes."],
   ['chin-up', 'chin up', 'traction supination', 'traction prise inversée', 'Chin-Up'],
   ['Tirage vertical supination (poulie)', 'Rowing inversé prise supination', 'Tirage vertical (élastique)'], 'poly')
IMG('Tractions supination (chin-up)', voir="Suspendu à une barre fixe, mains en supination à largeur d'épaules, jambes croisées.",
    depart="Bras tendus, épaules engagées vers le bas.",
    arrivee="Menton au-dessus de la barre, coudes le long du corps, poitrine vers la barre.", angle=A_TRAC,
    muscles="Grand dorsal et biceps en rouge vif ; trapèzes moyens et brachial en rouge clair.")

FC('Tractions (pronation)',
   "La traction de base, paumes vers l'avant, mains un peu plus larges que les épaules. Elle travaille surtout le grand dorsal.",
   ["Pense à amener la barre vers ta poitrine plutôt que ton menton vers la barre.",
    "Avant de plier les bras, descends les épaules loin des oreilles.",
    "Si tu bloques à un nombre, ajoute des descentes lentes en fin de séance.",
    "Souffle en montant, inspire en redescendant."],
   ["Ne faire que la moitié haute du mouvement.",
    "Monter en tendant le menton vers l'avant.",
    "Épaules qui remontent vers les oreilles en bas."],
   ['pull-up', 'pull up', 'traction', 'traction pronation', 'Pull-Up'],
   ['Tirage vertical prise large (poulie)', 'Rowing inversé (barre, australien)', 'Tirage vertical (élastique)'], 'poly')
IMG('Tractions (pronation)', voir="Suspendu à une barre fixe, mains en pronation un peu plus larges que les épaules.",
    depart="Bras tendus, épaules engagées vers le bas.",
    arrivee="Menton au-dessus de la barre, coudes tirés vers le bas et l'arrière.", angle=A_TRAC, muscles=M_TRAC)

FC('Tractions assistées (machine)',
   "La traction sur une machine où un coussin sous les genoux enlève une partie de ton poids. Idéal pour apprendre le geste et faire des séries complètes.",
   ["Plus tu choisis de poids sur la machine, plus elle t'aide.",
    "Baisse l'aide petit à petit, semaine après semaine.",
    "Pose les genoux au milieu du coussin, buste droit.",
    "Souffle en montant, inspire en redescendant."],
   ["Garder la même aide pendant des mois.",
    "Relâcher les épaules en bas au lieu de rester engagé."],
   ['traction assistée', 'gravitron', 'assisted pull-up', 'Assisted Pull-Up'],
   ['Tirage vertical prise large (poulie)', 'Tirage vertical (machine guidée)', 'Rowing inversé (barre, australien)'], 'poly')
IMG('Tractions assistées (machine)', voir="Machine de traction assistée, genoux sur le coussin, mains en pronation sur les poignées hautes.",
    depart="Bras tendus, genoux sur le coussin.",
    arrivee="Menton au-dessus des poignées, coussin remonté avec le corps.", angle=A_TRAC, muscles=M_TRAC)

FC('Tractions prise large',
   "La traction pronation, mains bien plus écartées que les épaules. Le mouvement est plus court et l'effort porte sur le haut du grand dorsal.",
   ["Écarte les mains d'environ une fois et demie la largeur des épaules, pas plus.",
    "Vise le menton à hauteur de barre : la poitrine touche rarement avec cette prise.",
    "Pousse les coudes vers le bas et vers l'arrière.",
    "Souffle en montant, inspire en redescendant."],
   ["Mains trop écartées : les épaules souffrent.",
    "Se cambrer fort pour gagner quelques centimètres."],
   ['traction large', 'wide grip pull-up', 'Wide-Grip Pull-Up'],
   ['Tirage vertical prise large (poulie)', 'Tirage vertical convergent (machine à disques)', 'Rowing inversé (barre, australien)'], 'poly')
IMG('Tractions prise large', voir="Suspendu à une barre fixe, mains en pronation très écartées, environ une fois et demie les épaules.",
    depart="Bras tendus, épaules engagées.",
    arrivee="Menton à hauteur de la barre, coudes écartés vers le bas.", angle="De face, caméra un peu en dessous de la barre.",
    muscles=M_TRAC)

FC('Tractions scapulaires',
   "Suspendu à la barre, bras tendus, tu ne bouges que les omoplates. Ce petit mouvement apprend à engager le dos avant chaque traction.",
   ["Garde les bras tendus : les coudes ne plient jamais.",
    "Descends les épaules loin des oreilles, puis relâche lentement.",
    "Place-les en échauffement juste avant tes tractions.",
    "Souffle en abaissant les épaules, inspire en relâchant."],
   ["Plier les coudes pour monter.",
    "Relâcher d'un coup en bas : l'épaule tire."],
   ['traction scapulaire', 'scap pull-up', 'scapular pull-up', 'Scapular Pull-Up'],
   ['Suspension active (omoplates engagées)', 'Tirage bras tendus (poulie, barre)', 'Suspension à la barre (dead hang)'], 'iso')
IMG('Tractions scapulaires', voir="Suspendu à une barre fixe, mains en pronation largeur d'épaules, bras tendus tout le long.",
    depart="Épaules relâchées, montées vers les oreilles.",
    arrivee="Épaules tirées vers le bas, corps remonté de quelques centimètres, coudes toujours tendus.",
    angle="De dos, caméra à hauteur des épaules.", muscles="Trapèzes bas et moyens en rouge vif ; grand dorsal en rouge clair.")

FC('Tractions prise neutre',
   "La traction paumes face à face, sur des poignées parallèles. Cette prise ménage souvent les épaules et les poignets.",
   ["Utilise les poignées parallèles de la barre ou d'un cadre de traction.",
    "Monte en gardant les coudes devant toi, près du corps.",
    "Pousse la poitrine vers les poignées en haut.",
    "Souffle en montant, inspire en redescendant."],
   ["Se balancer d'avant en arrière entre les poignées.",
    "Remonter les épaules en bas du mouvement."],
   ['traction neutre', 'traction prise marteau', 'neutral grip pull-up', 'Neutral-Grip Pull-Up'],
   ['Tirage vertical prise serrée neutre (poulie, triangle)', 'Rowing inversé (barre, australien)', 'Tirage vertical (élastique)'], 'poly')
IMG('Tractions prise neutre', voir="Suspendu à des poignées parallèles, paumes face à face, mains un peu plus serrées que les épaules.",
    depart="Bras tendus, épaules engagées.",
    arrivee="Menton au-dessus des poignées, coudes devant le corps.", angle=A_TRAC,
    muscles="Grand dorsal et brachial en rouge vif ; biceps, trapèzes moyens et grand rond en rouge clair.")

FC('Chin-up assistées (machine)',
   "La traction supination sur la machine d'aide. Les biceps participent beaucoup : une bonne étape avant les chin-up sans aide.",
   ["Prends les poignées paumes vers toi, mains à largeur d'épaules.",
    "Règle l'aide pour réussir 8 à 12 répétitions propres.",
    "Descends jusqu'aux bras tendus à chaque répétition.",
    "Souffle en montant, inspire en redescendant."],
   ["Garder les coudes pliés en bas.",
    "Pousser avec les genoux sur le coussin."],
   ['chin-up assistée', 'assisted chin-up', 'Assisted Chin-Up'],
   ['Tirage vertical supination (poulie)', 'Rowing inversé prise supination', 'Tirage vertical (machine guidée)'], 'poly')
IMG('Chin-up assistées (machine)', voir="Machine de traction assistée, genoux sur le coussin, mains en supination largeur d'épaules.",
    depart="Bras tendus, genoux sur le coussin.",
    arrivee="Menton au-dessus des poignées, coudes le long du corps.", angle=A_TRAC,
    muscles="Grand dorsal et biceps en rouge vif ; trapèzes moyens et grand rond en rouge clair.")

FC('Tractions avec élastique',
   "La traction aidée par un gros élastique accroché à la barre, sous un pied ou un genou. L'aide est forte en bas et faiblit en haut.",
   ["Accroche l'élastique en nœud coulant sur la barre et vérifie qu'il tient.",
    "Pose le genou ou le pied dans la boucle avant de te suspendre.",
    "Passe à un élastique plus fin dès que tu fais 10 répétitions propres.",
    "Souffle en montant, inspire en redescendant."],
   ["Rebondir en bas sur l'élastique.",
    "Sortir le pied de la boucle sans contrôle : l'élastique peut fouetter."],
   ['traction élastique', 'traction avec bande', 'band-assisted pull-up', 'Band-Assisted Pull-Up'],
   ['Tirage vertical (élastique)', 'Tirage vertical prise large (poulie)', 'Rowing inversé (barre, australien)'], 'poly')
IMG('Tractions avec élastique', voir="Suspendu à une barre fixe en pronation, gros élastique noué à la barre, un genou dans la boucle.",
    depart="Bras tendus, élastique très tendu sous le genou.",
    arrivee="Menton au-dessus de la barre, élastique détendu.", angle=A_TRAC, muscles=M_TRAC)

FC('Tractions lestées',
   "La traction avec une charge en plus : ceinture lestée, gilet ou haltère entre les pieds. Pour progresser en force quand tu passes 10 à 12 tractions.",
   ["Ajoute 2,5 à 5 kg à la fois, pas plus.",
    "Avec une ceinture, laisse la charge pendre entre les jambes et serre les abdos.",
    "Garde la même amplitude qu'au poids du corps.",
    "Souffle en montant, inspire en redescendant."],
   ["Charger trop lourd et ne plus descendre bras tendus.",
    "Laisser la charge se balancer."],
   ['traction lestée', 'traction avec poids', 'weighted pull-up', 'Weighted Pull-Up'],
   ['Tirage vertical prise large (poulie)', 'Rowing penché (barre, pronation)', 'Tirage vertical convergent (machine à disques)'], 'poly')
IMG('Tractions lestées', voir="Suspendu en pronation, ceinture de lest avec un disque pendu entre les jambes.",
    depart="Bras tendus, disque immobile sous le bassin.",
    arrivee="Menton au-dessus de la barre, disque toujours immobile.", angle=A_TRAC, muscles=M_TRAC)

FC('Tractions prise serrée',
   "La traction pronation avec les mains rapprochées, à moins de la largeur d'épaules. Le mouvement est plus long et les bras travaillent davantage.",
   ["Laisse environ deux largeurs de main entre tes mains.",
    "Monte la poitrine vers la barre, coudes vers l'avant.",
    "Si tes poignets tirent, passe en prise neutre.",
    "Souffle en montant, inspire en redescendant."],
   ["Mains collées : les poignets et les coudes forcent.",
    "Arrondir le dos en haut."],
   ['traction serrée', 'close grip pull-up', 'Close-Grip Pull-Up'],
   ['Tirage vertical prise serrée neutre (poulie, triangle)', 'Rowing inversé (barre, australien)', 'Tirage vertical (machine guidée)'], 'poly')
IMG('Tractions prise serrée', voir="Suspendu à une barre fixe, mains en pronation rapprochées, plus serrées que les épaules.",
    depart="Bras tendus, épaules engagées.",
    arrivee="Haut de la poitrine près de la barre, coudes devant le corps.", angle=A_TRAC, muscles=M_TRAC)

FC('Tractions archer',
   "Tu montes vers une main pendant que l'autre bras reste presque tendu sur la barre. Une étape vers la traction sur un bras.",
   ["Prends la barre très large, mains en pronation.",
    "Le bras tendu aide le moins possible : il pousse juste un peu sur la barre.",
    "Fais toutes les répétitions d'un côté, puis de l'autre.",
    "Souffle en montant, inspire en redescendant."],
   ["Plier les deux bras autant.",
    "Tourner le corps pour tricher."],
   ['traction archer', 'archer pull-up', 'Archer Pull-Up'],
   ['Tirage vertical unilatéral (poulie)', 'Rowing inversé (barre, australien)', 'Front lever rows (tractions horizontales)'], 'poly', unilateral=True)
IMG('Tractions archer', voir="Suspendu à une barre fixe, mains en pronation très écartées.",
    depart="Bras tendus, corps centré sous la barre.",
    arrivee="Menton au-dessus de la main droite, bras droit plié, bras gauche presque tendu le long de la barre.",
    angle="De face, caméra un peu en dessous de la barre.", muscles=M_TRAC)

FC('Tractions sur un bras (assistées)',
   "Un seul bras tire, l'autre main aide en tenant le poignet, une serviette ou un élastique. Pour les pratiquants avancés.",
   ["Plus la main d'aide tient bas, moins elle aide : descends-la petit à petit.",
    "Garde l'épaule du bras qui tire basse et engagée.",
    "Serre abdos et fessiers pour limiter la rotation du corps.",
    "Souffle en montant, inspire en redescendant."],
   ["Tirer surtout avec la main d'aide.",
    "Laisser l'épaule monter vers l'oreille."],
   ['traction un bras', 'OAP', 'one-arm pull-up', 'Assisted One-Arm Pull-Up'],
   ['Tirage vertical unilatéral (poulie)', 'Rowing unilatéral (haltère, appui sur banc)', 'Front lever rows (tractions horizontales)'], 'poly', unilateral=True)
IMG('Tractions sur un bras (assistées)', voir="Main droite sur la barre, main gauche tenant une serviette pendue à la barre plus bas.",
    depart="Bras droit tendu, bras gauche tendu sur la serviette.",
    arrivee="Menton au-dessus de la barre, bras droit plié, main gauche sur la serviette à hauteur de poitrine.",
    angle=A_TRAC, muscles=M_TRAC)

FC('Tractions kipping',
   "La traction avec un élan des hanches, utilisée en CrossFit pour enchaîner beaucoup de répétitions. Elle demande des épaules solides et des tractions strictes maîtrisées.",
   ["Réussis d'abord au moins 5 tractions strictes.",
    "L'élan vient du balancier corps creux puis cambré, pas de coups de jambes.",
    "Repousse la barre en haut pour relancer la descente.",
    "Respire en haut à chaque répétition, sans bloquer longtemps."],
   ["Se lancer sans tractions strictes : risque pour les épaules.",
    "Plier les genoux pour créer l'élan."],
   ['kipping', 'traction avec élan', 'kipping pull-up', 'Kipping Pull-Up'],
   ['Muscle-up (barre)', 'Tirage vertical prise large (poulie)', 'Rowing inversé (barre, australien)'], 'poly')
IMG('Tractions kipping', voir="Suspendu en pronation à une barre fixe, corps qui balance d'avant en arrière.",
    depart="Corps cambré, poitrine en avant de la barre, bras tendus.",
    arrivee="Menton au-dessus de la barre après le coup de hanches, corps légèrement creusé.",
    angle="De profil, caméra un peu en dessous de la barre.", muscles=M_TRAC)

FC('Tractions négatives',
   "Tu ne fais que la descente : tu pars menton au-dessus de la barre et tu descends lentement. La meilleure façon d'apprendre la traction.",
   ["Monte en haut en sautant ou avec une chaise.",
    "Descends en 3 à 5 secondes, jusqu'aux bras tendus.",
    "Commence par 3 à 5 descentes par série.",
    "Inspire en haut, puis souffle doucement pendant la descente."],
   ["Se laisser tomber dans la dernière moitié.",
    "Sauter trop fort et arriver en haut déséquilibré."],
   ['traction négative', 'traction excentrique', 'negative pull-up', 'Negative Pull-Up'],
   ['Tirage vertical prise large (poulie)', 'Rowing inversé (barre, australien)', 'Tirage vertical (élastique)'], 'poly')
IMG('Tractions négatives', voir="Suspendu en pronation à une barre fixe, une chaise sous les pieds pour monter.",
    depart="Menton au-dessus de la barre, coudes pliés.",
    arrivee="Bras tendus en bas après une descente lente.", angle=A_TRAC, muscles=M_TRAC)

FC('Tractions aux anneaux',
   "La traction suspendue à deux anneaux. Les anneaux bougent : les poignets tournent librement et il faut plus de stabilité.",
   ["Règle les anneaux à la même hauteur, assez haut pour pendre bras tendus.",
    "Pars paumes face à face et tourne-les vers toi en montant.",
    "Garde les anneaux près du corps en haut, sans les laisser s'écarter.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser les anneaux tourner dans tous les sens.",
    "Ouvrir les bras en haut : les épaules partent vers l'avant."],
   ['traction anneaux', 'ring pull-up', 'Ring Pull-Up'],
   ['Rowing inversé aux anneaux', 'Tirage vertical prise serrée neutre (poulie, triangle)', 'Tirage vertical (élastique)'], 'poly')
IMG('Tractions aux anneaux', voir="Suspendu à deux anneaux de gymnastique, paumes face à face, jambes serrées.",
    depart="Bras tendus, anneaux à largeur d'épaules.",
    arrivee="Menton au-dessus des anneaux, paumes tournées vers soi, anneaux contre la poitrine.", angle=A_TRAC, muscles=M_TRAC)

FC('Tractions butterfly',
   "La traction en cercle continu utilisée en CrossFit, plus rapide que le kipping. Réservée à ceux qui maîtrisent déjà le kipping.",
   ["Apprends le kipping avant le butterfly.",
    "Dessine un cercle avec tes hanches, sans t'arrêter en haut ni en bas.",
    "Commence par de petites séries de 3 à 5 pour trouver le rythme.",
    "Garde une respiration régulière, une prise d'air à chaque tour."],
   ["Perdre le rythme et finir avec les bras.",
    "Se lancer sans épaules échauffées."],
   ['butterfly', 'butterfly pull-up', 'Butterfly Pull-Up'],
   ['Muscle-up (barre)', 'Tirage vertical prise large (poulie)', 'Rowing inversé (barre, australien)'], 'poly')
IMG('Tractions butterfly', voir="Suspendu en pronation à une barre fixe, corps en mouvement circulaire.",
    depart="Bas du cercle, bras tendus, jambes en avant sous la barre.",
    arrivee="Haut du cercle, menton au-dessus de la barre, jambes tirées vers l'arrière.",
    angle="De profil, caméra un peu en dessous de la barre.", muscles=M_TRAC)

FC('Chin-up lestées',
   "La traction supination avec une charge en plus, à la ceinture ou entre les pieds. Pour gagner en force dans le dos et les biceps.",
   ["Monte la charge seulement si tu descends bras tendus à chaque répétition.",
    "Accroche la charge court pour qu'elle ne tape pas les genoux.",
    "Garde les coudes devant toi en montant, poitrine vers la barre.",
    "Souffle en montant, inspire en redescendant."],
   ["Raccourcir le mouvement en bas avec la charge.",
    "Tirer avec un coup de reins."],
   ['chin-up lestée', 'weighted chin-up', 'Weighted Chin-Up'],
   ['Tirage vertical supination (poulie)', 'Rowing penché supination (barre)', 'Curl pupitre (barre EZ)'], 'poly')
IMG('Chin-up lestées', voir="Suspendu en supination, mains largeur d'épaules, ceinture de lest avec un disque entre les jambes.",
    depart="Bras tendus, disque immobile sous le bassin.",
    arrivee="Menton au-dessus de la barre, coudes le long du corps.", angle=A_TRAC,
    muscles="Grand dorsal et biceps en rouge vif ; trapèzes moyens et grand rond en rouge clair.")

FC('Tractions L-sit',
   "La traction jambes tendues à l'horizontale devant toi. Elle ajoute un gros travail des abdos et empêche tout élan.",
   ["Monte d'abord les jambes en L, puis tire.",
    "Si les jambes tendues sont trop dures, plie les genoux à 90°.",
    "Pointe les pieds et serre les cuisses l'une contre l'autre.",
    "Souffle en montant, inspire en redescendant."],
   ["Laisser les jambes descendre pendant la montée.",
    "Arrondir le dos pour garder les jambes hautes."],
   ['traction en L', 'L-sit pull-up', 'L-Sit Pull-Up'],
   ['L-sit suspendu (barre)', 'Relevé de jambes suspendu (barre)', 'Tirage vertical prise large (poulie)'], 'poly')
IMG('Tractions L-sit', voir="Suspendu en pronation, jambes tendues et levées à l'horizontale devant soi.",
    depart="Bras tendus, corps en L sous la barre.",
    arrivee="Menton au-dessus de la barre, jambes toujours à l'horizontale.", angle="De profil, caméra un peu en dessous de la barre.",
    muscles="Grand dorsal et abdos en rouge vif ; biceps en rouge clair.")

FC('Tractions explosives (poitrine à la barre)',
   "La traction rapide où la poitrine vient toucher la barre. Elle demande de la puissance et prépare au muscle-up.",
   ["Tire fort et vite dès le départ, bras tendus.",
    "Vise le bas de la poitrine contre la barre, coudes loin derrière.",
    "Redescends contrôlé, puis relance.",
    "Souffle fort en tirant, inspire en redescendant."],
   ["S'arrêter au menton.",
    "Se cambrer fort et projeter les jambes vers l'avant."],
   ['chest-to-bar', 'C2B', 'chest to bar pull-up', 'Chest-to-Bar Pull-Up'],
   ['Muscle-up (barre)', 'Tirage vertical prise large (poulie)', 'Front lever rows (tractions horizontales)'], 'poly')
IMG('Tractions explosives (poitrine à la barre)', voir="Suspendu en pronation à une barre fixe, mains un peu plus larges que les épaules.",
    depart="Bras tendus, épaules engagées.",
    arrivee="Bas de la poitrine contre la barre, coudes tirés loin derrière le corps.",
    angle="De profil, caméra un peu en dessous de la barre.", muscles=M_TRAC)

FC('Tractions typewriter',
   "Tu glisses en haut d'une main à l'autre, comme le chariot d'une machine à écrire. Chaque bras porte tour à tour la majeure partie du poids.",
   ["Prends la barre très large en pronation.",
    "Garde le menton au-dessus de la barre pendant tout le déplacement.",
    "Le bras du côté où tu vas plie, l'autre se tend presque.",
    "Souffle en te déplaçant, inspire en revenant au centre."],
   ["Redescendre entre les deux côtés.",
    "Se balancer pour passer d'un côté à l'autre."],
   ['traction machine à écrire', 'typewriter', 'typewriter pull-up', 'Typewriter Pull-Up'],
   ['Tirage vertical unilatéral (poulie)', 'Front lever rows (tractions horizontales)', 'Rowing inversé (barre, australien)'], 'poly')
IMG('Tractions typewriter', voir="Suspendu en pronation, mains très écartées sur une barre fixe.",
    depart="Menton au-dessus de la barre, côté droit : bras droit plié, bras gauche presque tendu.",
    arrivee="Menton au-dessus de la barre, côté gauche : bras gauche plié, bras droit presque tendu.",
    angle="De face, caméra un peu en dessous de la barre.", muscles=M_TRAC)

# ============================== SWING ==============================
A_SWING = "De profil, côté droit, caméra à hauteur de hanches."
M_SWING = "Fessiers et ischios en rouge vif ; lombaires, abdos et épaules avant en rouge clair."
ALT_SWING = ['Soulevé de terre roumain (kettlebell)', 'Hip thrust (barre)', 'Pull-through (poulie basse, corde)']

FC('Swing à deux mains (kettlebell)',
   "Un mouvement de hanches explosif avec une kettlebell. Fessiers et ischios propulsent la charge, les bras ne font que guider.",
   ["Pousse les hanches en arrière comme pour fermer une porte avec les fesses.",
    "Fais passer la cloche haut entre les cuisses, près de l'entrejambe.",
    "En haut, serre les fessiers : la cloche monte à hauteur de poitrine, pas plus.",
    "Souffle fort quand les hanches se tendent, inspire en redescendant."],
   ["S'accroupir comme un squat au lieu de pousser les hanches en arrière.",
    "Monter la kettlebell avec les bras.",
    "Dos qui s'arrondit en bas."],
   ['swing', 'kettlebell swing', 'KB swing', 'swing russe', 'Kettlebell Swing'],
   ALT_SWING, 'poly')
IMG('Swing à deux mains (kettlebell)', voir="Debout, pieds un peu plus larges que les hanches, kettlebell tenue à deux mains par la poignée.",
    depart="Hanches poussées en arrière, dos plat, cloche entre les cuisses.",
    arrivee="Debout, hanches tendues, bras tendus devant, cloche à hauteur de poitrine.", angle=A_SWING, muscles=M_SWING)

FC('Swing à une main (kettlebell)',
   "Le swing avec une seule main sur la kettlebell. Le buste doit résister à la rotation, ce qui ajoute du gainage.",
   ["Tiens la poignée par le coin pour que la cloche reste droite.",
    "Garde les épaules de face : la cloche ne doit pas te faire tourner.",
    "Laisse le bras libre suivre le mouvement le long du corps.",
    "Souffle fort en haut, inspire en redescendant."],
   ["Laisser l'épaule du bras qui tient partir en avant.",
    "Tourner le buste en bas."],
   ['swing une main', 'one arm swing', 'Single-Arm Kettlebell Swing'],
   ['Soulevé de terre roumain unilatéral (kettlebell)', 'Hip thrust (barre)', 'Pull-through (poulie basse, corde)'], 'poly', unilateral=True)
IMG('Swing à une main (kettlebell)', voir="Debout, pieds un peu plus larges que les hanches, kettlebell dans la main droite.",
    depart="Hanches en arrière, dos plat, cloche entre les cuisses.",
    arrivee="Debout, hanches tendues, bras droit tendu devant, cloche à hauteur de poitrine.", angle=A_SWING,
    muscles="Fessiers et ischios en rouge vif ; lombaires, obliques et épaule avant en rouge clair.")

FC('Swing américain (au-dessus de la tête)',
   "Le swing où la kettlebell monte jusqu'au-dessus de la tête. Le mouvement est plus grand et les épaules travaillent davantage.",
   ["Prends une charge plus légère qu'au swing classique.",
    "En haut, le fond de la cloche pointe vers le plafond, bras tendus près des oreilles.",
    "Si tes épaules manquent de souplesse, reste au swing classique.",
    "Souffle fort en haut, inspire en redescendant."],
   ["Se cambrer en haut pour finir.",
    "Tirer la cloche avec les bras au lieu des hanches."],
   ['swing américain', 'american swing', 'American Kettlebell Swing'],
   ['Thruster (kettlebells)', 'Soulevé de terre roumain (kettlebell)', 'Pull-through (poulie basse, corde)'], 'poly')
IMG('Swing américain (au-dessus de la tête)', voir="Debout, kettlebell tenue à deux mains par la poignée.",
    depart="Hanches en arrière, dos plat, cloche entre les cuisses.",
    arrivee="Debout, bras tendus au-dessus de la tête, fond de la cloche vers le plafond.", angle=A_SWING,
    muscles="Fessiers et ischios en rouge vif ; épaules, lombaires et abdos en rouge clair.")

FC('Swing (haltère)',
   "Le swing fait avec un haltère tenu à deux mains par une tête. Pratique si la salle n'a pas de kettlebell.",
   ["Tiens l'haltère vertical, mains sous la tête du haut.",
    "Prends un haltère qui passe entre les cuisses sans les cogner.",
    "Garde le même coup de hanches qu'avec une kettlebell.",
    "Souffle fort en haut, inspire en redescendant."],
   ["Tenir l'haltère par la barre du milieu : il peut glisser.",
    "Monter l'haltère au-dessus des épaules."],
   ['swing haltère', 'dumbbell swing', 'Dumbbell Swing'],
   ALT_SWING, 'poly')
IMG('Swing (haltère)', voir="Debout, un haltère tenu vertical à deux mains sous la tête du haut.",
    depart="Hanches en arrière, dos plat, haltère entre les cuisses.",
    arrivee="Debout, hanches tendues, bras tendus, haltère à hauteur de poitrine.", angle=A_SWING, muscles=M_SWING)

FC('Swing alterné (kettlebell)',
   "Le swing en changeant de main en haut du mouvement. Il ajoute de la coordination et du gainage contre la rotation.",
   ["Passe la poignée d'une main à l'autre au point haut, quand la cloche flotte.",
    "Entraîne-toi d'abord au swing à une main de chaque côté.",
    "Garde les yeux sur la cloche pendant les premiers essais.",
    "Souffle fort en haut, inspire en redescendant."],
   ["Changer de main en bas : risque de lâcher.",
    "Saisir la poignée en retard et tirer avec le bras."],
   ['swing alterné', 'hand to hand swing', 'Alternating Kettlebell Swing'],
   ['Soulevé de terre roumain unilatéral (kettlebell)', 'Hip thrust (barre)', 'Pont fessier au sol'], 'poly', unilateral=True)
IMG('Swing alterné (kettlebell)', voir="Debout, kettlebell tenue d'une main, l'autre main prête à la saisir.",
    depart="Hanches en arrière, cloche entre les cuisses dans la main droite.",
    arrivee="Debout, cloche à hauteur de poitrine, passage de la main droite à la main gauche.",
    angle="De trois quarts avant, caméra à hauteur de hanches.", muscles=M_SWING)

# ============================== PULL-OVER ==============================
A_PULL = "De profil, caméra à hauteur du banc."
M_PULL = "Grand dorsal et pectoraux en rouge vif ; long chef du triceps et grand rond en rouge clair."
ALT_PULL = ['Tirage bras tendus (poulie, barre)', 'Tirage vertical prise large (poulie)', 'Écarté couché (haltères)']

FC('Pull-over (haltère)',
   "Couché sur un banc, tu passes un haltère derrière la tête, bras presque tendus. Il étire et travaille le grand dorsal et les pectoraux.",
   ["Tiens l'haltère à deux mains, paumes à plat sous la tête du haut.",
    "Garde les coudes légèrement pliés et figés.",
    "Descends jusqu'à sentir l'étirement, bras à peu près dans l'axe du corps.",
    "Inspire en descendant, souffle en ramenant l'haltère au-dessus de la poitrine."],
   ["Plier et tendre les coudes : ça devient un exercice de triceps.",
    "Descendre trop bas en cambrant le dos.",
    "Ramener l'haltère jusqu'au-dessus du ventre."],
   ['pullover', 'pull over', 'dumbbell pullover', 'Dumbbell Pullover'],
   ALT_PULL, 'iso')
IMG('Pull-over (haltère)', voir="Couché sur un banc plat, haltère tenu à deux mains par la tête du haut, coudes un peu pliés.",
    depart="Bras au-dessus de la poitrine, haltère vertical.",
    arrivee="Bras dans l'axe du corps derrière la tête, haltère sous le niveau du banc.", angle=A_PULL, muscles=M_PULL)

FC('Pull-over (machine)',
   "Le pull-over assis sur une machine, bras appuyés sur des coussins. La machine garde la tension sur le grand dorsal tout le long.",
   ["Règle le siège pour que tes épaules soient alignées avec l'axe de la machine.",
    "Pousse avec les coudes sur les coussins, mains détendues.",
    "Attache la ceinture si la machine en a une.",
    "Souffle en ramenant les bras, inspire en les laissant remonter."],
   ["Tirer avec les mains et les avant-bras.",
    "Décoller le dos du dossier."],
   ['pullover machine', 'pull-over machine', 'Pullover Machine'],
   ALT_PULL, 'iso')
IMG('Pull-over (machine)', voir="Assis sur une machine de pull-over, coudes posés sur les coussins, mains sur la barre.",
    depart="Bras levés derrière la tête, coudes en haut.",
    arrivee="Coudes ramenés vers le bas jusqu'aux côtés du ventre.", angle="De profil, caméra à hauteur d'épaules.",
    muscles="Grand dorsal en rouge vif ; pectoraux, grand rond et long chef du triceps en rouge clair.")

FC('Pull-over à la poulie haute, debout (bras tendus)',
   "Debout face à la poulie haute, tu descends une barre ou une corde bras tendus jusqu'aux cuisses. Il isole le grand dorsal sans les biceps.",
   ["Recule de deux pas et penche le buste à environ 30°.",
    "Garde les bras presque tendus et descends jusqu'aux cuisses.",
    "Remonte jusqu'à sentir l'étirement sous les aisselles.",
    "Souffle en descendant, inspire en remontant."],
   ["Plier les coudes en tirant.",
    "Se pencher de plus en plus pour aider."],
   ['tirage bras tendus', 'straight-arm pulldown', 'pullover poulie', 'Cable Pullover'],
   ['Tractions (pronation)', 'Tirage vertical prise large (poulie)', 'Rowing unilatéral (haltère, appui sur banc)'], 'iso')
IMG('Pull-over à la poulie haute, debout (bras tendus)', voir="Debout face à une poulie haute, barre droite en pronation, buste penché à 30°.",
    depart="Bras tendus devant, barre à hauteur des yeux.",
    arrivee="Bras tendus, barre contre le haut des cuisses.", angle="De profil, caméra à hauteur de poitrine.",
    muscles="Grand dorsal en rouge vif ; grand rond et long chef du triceps en rouge clair.")

FC('Pull-over (barre)',
   "Le pull-over couché avec une barre droite légère. Les mains sont fixes, ce qui demande plus de souplesse d'épaules.",
   ["Prends la barre à largeur d'épaules, prise pronation.",
    "Place ta tête au bout du banc pour laisser passer la barre.",
    "Commence avec une barre légère : l'étirement en bas est fort.",
    "Inspire en descendant, souffle en remontant."],
   ["Plier fortement les coudes en bas.",
    "Perdre le contrôle derrière la tête."],
   ['pullover barre', 'barbell pullover', 'Barbell Pullover'],
   ALT_PULL, 'iso')
IMG('Pull-over (barre)', voir="Couché sur un banc plat, tête au bout, barre droite en pronation largeur d'épaules.",
    depart="Bras au-dessus de la poitrine, barre au-dessus des yeux.",
    arrivee="Bras derrière la tête dans l'axe du corps, barre sous le niveau du banc.", angle=A_PULL, muscles=M_PULL)

FC('Pull-over (barre EZ)',
   "Le pull-over couché avec la barre coudée. La prise un peu tournée est plus confortable pour les poignets et les coudes.",
   ["Prends la barre sur les coudes intérieurs.",
    "Fixe l'angle de tes coudes au départ et garde-le pendant toute la série.",
    "Garde le bas du dos collé au banc pendant tout le mouvement.",
    "Inspire en descendant, souffle en remontant."],
   ["Écarter les coudes vers l'extérieur.",
    "Cambrer le bas du dos en bas du mouvement."],
   ['pullover EZ', 'EZ bar pullover', 'EZ-Bar Pullover'],
   ['Tirage bras tendus (poulie, barre)', 'Tirage vertical prise large (poulie)', 'Écarté incliné (haltères)'], 'iso')
IMG('Pull-over (barre EZ)', voir="Couché sur un banc plat, barre EZ tenue sur les coudes intérieurs, coudes un peu pliés.",
    depart="Bras au-dessus de la poitrine.",
    arrivee="Bras derrière la tête, barre sous le niveau du banc.", angle=A_PULL, muscles=M_PULL)

FC('Pull-over couché à la poulie',
   "Couché sur un banc, tête vers une poulie basse, tu tires une barre ou une corde jusqu'au-dessus de la poitrine. Le câble garde la tension même en haut.",
   ["Place le banc à un ou deux pas de la poulie, tête côté poulie.",
    "Tire jusqu'au-dessus de la poitrine, pas plus loin.",
    "Laisse le câble étirer les bras derrière la tête au retour.",
    "Souffle en tirant, inspire au retour."],
   ["Plier les coudes pour tirer.",
    "Banc trop près : le câble frotte la tête."],
   ['pullover couché poulie', 'lying cable pullover', 'Lying Cable Pullover'],
   ALT_PULL, 'iso')
IMG('Pull-over couché à la poulie', voir="Couché sur un banc plat, tête vers une poulie basse, barre droite courte tenue bras presque tendus.",
    depart="Bras derrière la tête, tirés par le câble.",
    arrivee="Bras au-dessus de la poitrine, câble tendu.", angle=A_PULL, muscles=M_PULL)

FC('Pull-over (kettlebell)',
   "Le pull-over couché avec une kettlebell tenue par les côtés de la poignée. La cloche pend sous les mains, ce qui demande une prise ferme.",
   ["Tiens la poignée par les deux côtés, cloche vers le bas.",
    "Fais-le au sol si tu veux : le sol limite la descente et protège les épaules.",
    "Garde la cloche loin du visage au départ, bras au-dessus de la poitrine.",
    "Inspire en descendant, souffle en remontant."],
   ["Laisser la cloche basculer vers le visage.",
    "Cambrer le bas du dos."],
   ['pullover kettlebell', 'kettlebell pullover', 'Kettlebell Pullover'],
   ALT_PULL, 'iso')
IMG('Pull-over (kettlebell)', voir="Couché sur un banc plat, kettlebell tenue à deux mains par les côtés de la poignée.",
    depart="Bras au-dessus de la poitrine, cloche en bas.",
    arrivee="Bras derrière la tête, cloche au niveau du banc.", angle=A_PULL, muscles=M_PULL)

FC('Pull-over (élastique)',
   "Le pull-over avec un élastique attaché en hauteur, debout ou allongé au sol. Une option simple à la maison pour le grand dorsal.",
   ["Attache l'élastique en hauteur, par exemple à une porte, et recule pour le tendre.",
    "Descends les mains jusqu'aux cuisses, bras tendus.",
    "Plus tu recules, plus la résistance augmente.",
    "Souffle en descendant les bras, inspire en les remontant."],
   ["Laisser l'élastique ramener les bras d'un coup.",
    "Ancrage mal fixé : vérifie-le avant chaque série."],
   ['pullover élastique', 'band pullover', 'Band Pullover'],
   ['Tirage vertical (élastique)', 'Tractions (pronation)', 'Rowing inversé sous une table'], 'iso')
IMG('Pull-over (élastique)', voir="Debout, élastique fixé en haut d'une porte, une main à chaque bout, buste un peu penché.",
    depart="Bras tendus devant, mains à hauteur des yeux.",
    arrivee="Bras tendus, mains contre les cuisses, élastique tendu.", angle="De profil, caméra à hauteur de poitrine.",
    muscles=M_PULL)

# ============================== CHEST PRESS ==============================
A_CP = "De profil, caméra à hauteur de poitrine."
M_CP = "Pectoraux en rouge vif ; épaules avant et triceps en rouge clair."

FC('Chest press assis (machine guidée)',
   "Le développé assis sur une machine guidée. La trajectoire est fixée : idéal pour apprendre ou finir les pectoraux en sécurité.",
   ["Règle le siège pour que les poignées arrivent au milieu de la poitrine.",
    "Serre les omoplates contre le dossier avant de pousser.",
    "Arrête la poussée juste avant de verrouiller les coudes.",
    "Souffle en poussant, inspire en revenant."],
   ["Siège trop haut : les épaules prennent le travail.",
    "Décoller le dos du dossier en poussant.",
    "Laisser la charge claquer au retour."],
   ['chest press', 'presse pectoraux', 'développé machine', 'Seated Chest Press Machine'],
   ['Développé couché (barre)', 'Pompes', 'Développé couché (haltères)'], 'poly')
IMG('Chest press assis (machine guidée)', voir="Assis sur une machine de chest press, dos au dossier, poignées à hauteur du milieu de la poitrine.",
    depart="Coudes pliés, mains près de la poitrine.",
    arrivee="Bras presque tendus devant, poignées poussées loin.", angle=A_CP, muscles=M_CP)

FC('Chest press convergente (machine à disques)',
   "La chest press à disques où les bras se rapprochent en poussant, comme avec des haltères. Chaque bras est indépendant.",
   ["Charge les disques de façon égale des deux côtés.",
    "Laisse les poignées se rapprocher naturellement en fin de poussée.",
    "Descends jusqu'à sentir l'étirement des pectoraux, coudes un peu sous les épaules.",
    "Souffle en poussant, inspire en revenant."],
   ["Pousser plus fort d'un côté.",
    "Arrondir les épaules vers l'avant en fin de poussée."],
   ['chest press convergente', 'hammer strength', 'iso-lateral chest press', 'Converging Chest Press'],
   ['Développé couché (haltères)', 'Pompes', 'Développé couché (machine à disques)'], 'poly')
IMG('Chest press convergente (machine à disques)', voir="Assis sur une machine convergente chargée de disques, deux bras indépendants, dos au dossier.",
    depart="Coudes pliés, poignées écartées près de la poitrine.",
    arrivee="Bras presque tendus, poignées rapprochées devant le milieu de la poitrine.",
    angle="De trois quarts avant, caméra à hauteur de poitrine.", muscles=M_CP)

FC('Chest press debout (poulie)',
   "Debout entre deux poulies à hauteur de poitrine, tu pousses les poignées vers l'avant. Debout, les abdos doivent stabiliser tout le corps.",
   ["Règle les deux poulies à hauteur de poitrine.",
    "Fais un pas en avant, un pied devant l'autre, pour être stable.",
    "Pousse vers l'avant en rapprochant un peu les mains.",
    "Souffle en poussant, inspire en revenant."],
   ["Se pencher en avant pour pousser.",
    "Cambrer le dos sous la charge."],
   ['chest press poulie', 'développé debout poulie', 'cable chest press', 'Standing Cable Chest Press'],
   ['Pompes', 'Développé couché (haltères)', 'Écarté à la poulie vis-à-vis (poulies à mi-hauteur)'], 'poly')
IMG('Chest press debout (poulie)', voir="Debout entre deux poulies à hauteur de poitrine, dos aux poulies, un pied devant l'autre.",
    depart="Coudes pliés derrière le buste, mains près des pectoraux.",
    arrivee="Bras presque tendus devant la poitrine, mains rapprochées.", angle=A_CP,
    muscles="Pectoraux en rouge vif ; épaules avant, triceps et abdos en rouge clair.")

FC('Chest press debout (élastique)',
   "Le développé debout avec un élastique fixé derrière toi. Une version maison simple pour les pectoraux.",
   ["Fixe l'élastique à hauteur de poitrine derrière toi, par exemple à une porte.",
    "Avance d'un pas pour avoir de la tension dès le départ.",
    "Garde les poignets droits, dans l'axe des avant-bras.",
    "Souffle en poussant, inspire en revenant."],
   ["Laisser l'élastique tirer les coudes loin en arrière.",
    "Pousser les mains vers le haut au lieu de devant."],
   ['chest press élastique', 'développé élastique', 'band chest press', 'Standing Band Chest Press'],
   ['Pompes', 'Développé couché (élastique)', 'Pompes inclinées (mains surélevées)'], 'poly')
IMG('Chest press debout (élastique)', voir="Debout dos à une porte, élastique fixé à hauteur de poitrine, une poignée dans chaque main.",
    depart="Coudes pliés, mains près des pectoraux, élastique tendu.",
    arrivee="Bras presque tendus devant la poitrine.", angle=A_CP, muscles=M_CP)

FC('Chest press unilatérale (machine)',
   "La chest press guidée en poussant d'un seul bras. Elle aide à rattraper un côté plus faible.",
   ["Tiens la poignée libre ou le siège avec l'autre main pour rester stable.",
    "Garde les deux épaules collées au dossier.",
    "Commence par ton bras le plus faible.",
    "Souffle en poussant, inspire en revenant."],
   ["Tourner le buste pour pousser plus loin.",
    "Faire moins de répétitions avec le bras faible."],
   ['chest press un bras', 'single arm chest press', 'Single-Arm Chest Press Machine'],
   ['Développé couché unilatéral (haltère)', 'Pompes', 'Écarté unilatéral (poulie)'], 'poly', unilateral=True)
IMG('Chest press unilatérale (machine)', voir="Assis sur une machine de chest press, dos au dossier, une seule poignée en main droite.",
    depart="Coude droit plié, main près de la poitrine, main gauche sur le siège.",
    arrivee="Bras droit presque tendu devant.", angle="De trois quarts avant, caméra à hauteur de poitrine.", muscles=M_CP)

FC('Chest press prise haute (machine)',
   "La chest press avec les poignées larges prises par le dessus, coudes plus ouverts. Elle vise davantage les pectoraux et un peu moins les triceps.",
   ["Prends les poignées horizontales, mains plus larges que les épaules.",
    "Garde les coudes un peu sous la hauteur des épaules, jamais au-dessus.",
    "Réduis la charge par rapport à la prise verticale.",
    "Souffle en poussant, inspire en revenant."],
   ["Coudes à hauteur d'épaules : l'avant de l'épaule souffre.",
    "Avancer les épaules en fin de poussée."],
   ['chest press large', 'wide chest press', 'Wide Chest Press Machine'],
   ['Développé couché prise large (barre)', 'Pompes prise large', 'Écarté (pec deck / machine)'], 'poly')
IMG('Chest press prise haute (machine)', voir="Assis sur une machine de chest press, mains en pronation sur les poignées horizontales larges.",
    depart="Coudes pliés et ouverts, un peu sous les épaules, mains près de la poitrine.",
    arrivee="Bras presque tendus devant, mains toujours larges.", angle="De trois quarts avant, caméra à hauteur de poitrine.",
    muscles=M_CP)

# ============================== DIPS ==============================
A_DIPS = "De profil, caméra à hauteur des barres."
M_DIPS = "Pectoraux et triceps en rouge vif ; épaules avant en rouge clair."
M_DIPS_T = "Triceps en rouge vif ; pectoraux et épaules avant en rouge clair."

FC('Dips (machine guidée)',
   "Assis sur une machine, tu pousses deux poignées vers le bas. Les pectoraux et les triceps travaillent sans porter ton poids.",
   ["Règle le siège pour que les poignées soient à hauteur des côtes en haut.",
    "Garde le dos contre le dossier et les épaules basses.",
    "Pousse jusqu'aux bras presque tendus, sans verrouiller.",
    "Souffle en poussant, inspire en remontant."],
   ["Remonter les épaules vers les oreilles.",
    "Laisser les poignées remonter trop haut : l'épaule s'étire trop."],
   ['dips machine', 'dip machine', 'Seated Dip Machine'],
   ['Extension poulie haute (barre droite)', 'Développé couché prise serrée (barre)', 'Pompes diamant'], 'poly')
IMG('Dips (machine guidée)', voir="Assis sur une machine à dips, dos au dossier, mains sur les poignées de chaque côté.",
    depart="Coudes pliés, poignées à hauteur des côtes.",
    arrivee="Bras presque tendus, poignées poussées vers le bas le long des hanches.", angle=A_DIPS, muscles=M_DIPS)

FC('Dips assistés (machine)',
   "Les dips aux barres sur la machine d'aide, genoux sur un coussin. Elle enlève une partie de ton poids pour apprendre le geste.",
   ["Plus la charge choisie est lourde, plus la machine t'aide.",
    "Descends jusqu'à ce que les bras fassent un angle droit.",
    "Retire 5 kg d'aide quand tu fais 12 répétitions propres.",
    "Souffle en poussant, inspire en descendant."],
   ["Descendre trop bas en forçant sur l'avant des épaules.",
    "Garder la même aide pendant des mois."],
   ['dips assistés', 'gravitron dips', 'assisted dip', 'Assisted Dips'],
   ['Développé couché (machine guidée)', 'Pompes', 'Extension poulie haute (corde)'], 'poly')
IMG('Dips assistés (machine)', voir="Machine d'assistance, genoux sur le coussin, mains sur les poignées de dips.",
    depart="Bras tendus, corps droit au-dessus des poignées.",
    arrivee="Coudes pliés à 90°, buste un peu penché, coussin descendu.", angle=A_DIPS, muscles=M_DIPS)

FC('Dips sur banc',
   "Mains sur un banc derrière toi, tu descends les fesses en pliant les coudes. Un exercice simple pour les triceps, au poids du corps.",
   ["Mains au bord du banc, doigts vers l'avant, à largeur d'épaules.",
    "Garde les fesses tout près du banc pendant la descente.",
    "Plie les genoux pour faciliter, tends les jambes pour durcir.",
    "Souffle en poussant, inspire en descendant."],
   ["Descendre trop bas : les épaules partent vers l'avant.",
    "S'éloigner du banc avec les fesses.",
    "Pousser avec les jambes."],
   ['dips banc', 'dips triceps', 'bench dips', 'Bench Dips'],
   ['Pompes diamant', 'Extension poulie haute (corde)', 'Barre au front (barre EZ)'], 'poly')
IMG('Dips sur banc', voir="Dos à un banc plat, mains au bord, doigts vers l'avant, jambes tendues, talons au sol.",
    depart="Bras tendus, fesses juste devant le banc.",
    arrivee="Coudes pliés à 90°, pointés vers l'arrière, fesses descendues près du banc.", angle=A_DIPS, muscles=M_DIPS_T)

FC('Dips buste droit (triceps)',
   "Les dips aux barres en restant vertical, coudes serrés. Le buste droit met l'accent sur les triceps.",
   ["Garde le buste vertical et les jambes sous toi.",
    "Coudes vers l'arrière, collés au corps.",
    "Descends jusqu'à environ 90° aux coudes.",
    "Souffle en poussant, inspire en descendant."],
   ["Laisser les coudes s'ouvrir sur les côtés.",
    "Se pencher en avant : le travail passe aux pectoraux."],
   ['dips triceps', 'dips droit', 'triceps dips', 'Triceps Dips'],
   ['Pompes diamant', 'Développé couché prise serrée (barre)', 'Extension poulie haute (barre droite)'], 'poly')
IMG('Dips buste droit (triceps)', voir="En appui sur des barres parallèles, buste vertical, jambes tendues sous soi.",
    depart="Bras tendus, épaules basses.",
    arrivee="Coudes pliés à 90°, pointés vers l'arrière, buste toujours vertical.", angle=A_DIPS, muscles=M_DIPS_T)

FC('Dips (barres parallèles)',
   "Le dips classique en appui sur deux barres parallèles. Pectoraux, triceps et épaules travaillent ensemble.",
   ["Monte en appui bras tendus, épaules basses, avant de descendre.",
    "Penche-toi un peu en avant en descendant.",
    "Remonte jusqu'aux bras tendus sans hausser les épaules.",
    "Souffle en poussant, inspire en descendant."],
   ["Descendre trop bas sans échauffement.",
    "Hausser les épaules en bas.",
    "Se balancer avec les jambes."],
   ['dips', 'dip', 'parallel bar dips', 'Parallel Bar Dips'],
   ['Pompes', 'Développé couché (barre)', 'Développé décliné (barre)'], 'poly')
IMG('Dips (barres parallèles)', voir="En appui sur des barres parallèles, buste légèrement penché, jambes pliées et croisées.",
    depart="Bras tendus, épaules basses.",
    arrivee="Coudes pliés à 90°, buste un peu penché en avant.", angle=A_DIPS, muscles=M_DIPS)

FC('Dips buste penché (pectoraux)',
   "Les dips avec le buste bien penché en avant et les coudes un peu ouverts. L'effort se déplace vers le bas des pectoraux.",
   ["Croise les pieds derrière toi et regarde vers le sol pour pencher le buste.",
    "Laisse les coudes s'écarter un peu du corps.",
    "Prends des barres un peu plus larges si la salle en propose.",
    "Souffle en poussant, inspire en descendant."],
   ["Rester vertical : le travail repasse aux triceps.",
    "Descendre plus bas que l'étirement confortable des pectoraux."],
   ['dips pecs', 'dips pectoraux', 'chest dips', 'Chest Dips'],
   ['Développé décliné (barre)', 'Écarté à la poulie vis-à-vis (poulies hautes)', 'Pompes déclinées (pieds surélevés)'], 'poly')
IMG('Dips buste penché (pectoraux)', voir="En appui sur des barres parallèles, buste penché à environ 30°, pieds croisés derrière.",
    depart="Bras tendus, buste déjà penché.",
    arrivee="Coudes pliés à 90°, un peu ouverts, poitrine vers l'avant.", angle=A_DIPS,
    muscles="Pectoraux (surtout le bas) en rouge vif ; triceps et épaules avant en rouge clair.")

FC('Dips aux anneaux',
   "Les dips sur des anneaux suspendus. Les anneaux bougent : il faut les stabiliser, ce qui rend l'exercice bien plus dur.",
   ["Réussis d'abord 10 dips propres aux barres.",
    "En haut, tourne les paumes vers l'avant et serre les anneaux contre les hanches.",
    "Garde les anneaux près du corps pendant la descente.",
    "Souffle en poussant, inspire en descendant."],
   ["Laisser les anneaux s'écarter.",
    "Descendre sans contrôle les premières fois."],
   ['dips anneaux', 'ring dips', 'Ring Dips'],
   ['Pompes aux anneaux', 'Développé couché (haltères)', 'Pompes déclinées (pieds surélevés)'], 'poly')
IMG('Dips aux anneaux', voir="En appui sur deux anneaux de gymnastique, anneaux serrés contre les hanches.",
    depart="Bras tendus, paumes tournées vers l'avant.",
    arrivee="Coudes pliés à 90°, anneaux près des côtes.", angle="De profil, caméra à hauteur des anneaux.", muscles=M_DIPS)

FC('Dips lestés',
   "Les dips aux barres avec une charge à la ceinture. Pour gagner en force quand tu dépasses 12 à 15 dips.",
   ["Accroche la charge entre les jambes avec une chaîne courte.",
    "Ajoute 2,5 à 5 kg à la fois.",
    "Garde exactement la même profondeur qu'au poids du corps.",
    "Souffle en poussant, inspire en descendant."],
   ["Raccourcir la descente avec la charge.",
    "Laisser la charge osciller."],
   ['dips lestés', 'weighted dips', 'Weighted Dips'],
   ['Développé couché prise serrée (barre)', 'Développé décliné (barre)', 'Pompes lestées'], 'poly')
IMG('Dips lestés', voir="En appui sur des barres parallèles, ceinture de lest avec un disque pendu entre les jambes.",
    depart="Bras tendus, disque immobile.",
    arrivee="Coudes pliés à 90°, buste un peu penché.", angle=A_DIPS, muscles=M_DIPS)

FC('Dips sur chaise',
   "Les dips sur banc, faits à la maison avec une chaise stable. Les triceps travaillent avec ton poids du corps.",
   ["Cale la chaise contre un mur pour qu'elle ne glisse pas.",
    "Prends le bord de l'assise, doigts tournés vers l'avant.",
    "Commence jambes pliées, pieds à plat au sol.",
    "Souffle en poussant, inspire en descendant."],
   ["Utiliser une chaise à roulettes ou bancale.",
    "Descendre trop bas."],
   ['dips chaise', 'chair dips', 'Chair Dips'],
   ['Pompes diamant', 'Pompes prise serrée (triceps)', 'Extension au-dessus de la tête (élastique)'], 'poly')
IMG('Dips sur chaise', voir="Dos à une chaise calée contre un mur, mains au bord de l'assise, genoux pliés, pieds à plat.",
    depart="Bras tendus, fesses devant l'assise.",
    arrivee="Coudes pliés à 90°, fesses descendues près de la chaise.", angle="De profil, caméra à hauteur de l'assise.",
    muscles=M_DIPS_T)

FC('Dips coréens',
   "Dos à une barre, mains derrière toi, tu descends en laissant la barre glisser le long du dos. Il étire fort l'avant des épaules : réservé aux avancés.",
   ["Apprends-le sur une barre à hauteur de hanches, pieds au sol.",
    "Garde le corps droit et gainé.",
    "Augmente la profondeur petit à petit : l'avant de l'épaule est très étiré.",
    "Souffle en poussant, inspire en descendant."],
   ["Descendre trop bas d'entrée.",
    "Arrondir le dos en bas."],
   ['dips coréen', 'korean dips', 'Korean Dips'],
   ['Pompes déclinées (pieds surélevés)', 'Développé incliné (haltères)', 'Pompes'], 'poly')
IMG('Dips coréens', voir="Dos à une barre droite, mains derrière soi sur la barre, en appui bras tendus, corps droit.",
    depart="Bras tendus, barre contre le bas des fesses.",
    arrivee="Coudes pliés, barre glissée vers le bas du dos, corps toujours droit.", angle="De profil, caméra à hauteur de la barre.",
    muscles="Épaules avant et pectoraux en rouge vif ; long chef du triceps en rouge clair.")

FC('Dips avec élastique',
   "Les dips aux barres avec un élastique tendu entre les deux barres, sous les genoux. L'élastique aide surtout en bas, là où c'est le plus dur.",
   ["Tends l'élastique entre les barres et pose les genoux dessus.",
    "Prends un élastique plus fin dès que tu fais 10 dips.",
    "Contrôle la remontée : l'élastique pousse fort en bas.",
    "Souffle en poussant, inspire en descendant."],
   ["Glisser de l'élastique en cours de série.",
    "Rebondir en bas sur l'élastique."],
   ['dips élastique', 'band-assisted dips', 'Band-Assisted Dips'],
   ['Pompes sur les genoux', 'Développé couché (machine guidée)', 'Extension vers le bas (élastique)'], 'poly')
IMG('Dips avec élastique', voir="En appui sur des barres parallèles, élastique tendu d'une barre à l'autre, genoux posés dessus.",
    depart="Bras tendus, genoux sur l'élastique.",
    arrivee="Coudes pliés à 90°, élastique très tendu sous les genoux.", angle=A_DIPS, muscles=M_DIPS)

FC('Dips négatifs',
   "Tu ne fais que la descente : tu pars bras tendus et tu descends lentement. La meilleure façon d'arriver à ton premier dips.",
   ["Monte en appui en t'aidant d'une marche ou d'un saut.",
    "Descends en 3 à 5 secondes jusqu'à 90° aux coudes.",
    "Remets les pieds au sol en bas, puis remonte sans pousser.",
    "Inspire en haut, souffle doucement pendant la descente."],
   ["Se laisser tomber dans la deuxième moitié.",
    "Descendre plus bas que 90°."],
   ['dips négatif', 'dips excentrique', 'negative dips', 'Negative Dips'],
   ['Pompes négatives (descente lente)', 'Pompes sur les genoux', 'Développé couché (machine guidée)'], 'poly')
IMG('Dips négatifs', voir="En appui sur des barres parallèles, une marche sous les pieds pour monter.",
    depart="Bras tendus en haut, corps droit.",
    arrivee="Coudes pliés à 90° après une descente lente.", angle=A_DIPS, muscles=M_DIPS)

FC('Dips à la barre droite',
   "Les dips sur une seule barre droite, mains devant toi. La position est plus instable qu'aux barres parallèles et prépare au muscle-up.",
   ["Mets les mains à largeur d'épaules, pouces autour de la barre.",
    "Garde les jambes un peu devant toi pour équilibrer le buste penché.",
    "Descends jusqu'à ce que la barre arrive au bas de la poitrine.",
    "Souffle en poussant, inspire en descendant."],
   ["Laisser les coudes partir sur les côtés.",
    "Basculer en avant par-dessus la barre."],
   ['dips barre droite', 'straight bar dips', 'Straight Bar Dips'],
   ['Muscle-up (barre)', 'Pompes', 'Développé décliné (barre)'], 'poly')
IMG('Dips à la barre droite', voir="En appui sur une barre droite, mains en pronation largeur d'épaules, jambes un peu devant.",
    depart="Bras tendus, barre contre le haut des cuisses.",
    arrivee="Coudes pliés, buste penché, barre au bas de la poitrine.", angle="De profil, caméra à hauteur de la barre.",
    muscles=M_DIPS)

# ============================== OISEAU (arrière d'épaule) ==============================
A_OIS = "De trois quarts arrière, caméra à hauteur d'épaules."
M_OIS = "Arrière des épaules en rouge vif ; trapèzes moyens et coiffe des rotateurs en rouge clair."
ALT_OIS = ['Face pull (poulie, corde)', 'Élévation en W (haltères)', 'Y-T-W au sol ou sur banc']

FC('Oiseau aux poulies croisées',
   "Debout entre deux poulies, tu tires les câbles croisés vers l'extérieur, bras tendus. Le câble garde l'arrière des épaules sous tension tout le long.",
   ["Règle les poulies à hauteur d'épaules et tiens directement les câbles, sans poignée.",
    "Main droite sur le câble gauche, main gauche sur le câble droit.",
    "Ouvre les bras en arc, jusqu'à ce que les mains soient dans l'axe du corps.",
    "Souffle en ouvrant, inspire en revenant."],
   ["Plier les coudes pour tirer : ça devient un rowing.",
    "Se pencher en arrière."],
   ['oiseau poulie', 'reverse cable fly', 'cable rear delt fly', 'Cable Rear Delt Fly'],
   ['Face pull (poulie, corde)', 'Élévation en W (haltères)', 'Rowing haut, coudes ouverts (machine)'], 'iso')
IMG('Oiseau aux poulies croisées', voir="Debout entre deux poulies à hauteur d'épaules, câbles croisés devant soi, un câble dans chaque main.",
    depart="Bras tendus devant, mains croisées à hauteur de poitrine.",
    arrivee="Bras ouverts en croix, mains dans l'axe des épaules.", angle=A_OIS, muscles=M_OIS)

FC('Oiseau (pec deck inversé)',
   "Assis face au dossier du pec deck, tu ouvres les bras vers l'arrière. La machine guide le geste et isole bien l'arrière des épaules.",
   ["Règle les bras de la machine vers l'arrière et le siège pour avoir les mains à hauteur d'épaules.",
    "Prends les poignées verticales paumes face à face, ou horizontales paumes vers le sol.",
    "Arrête-toi quand les bras sont dans l'alignement du corps.",
    "Souffle en ouvrant, inspire en revenant."],
   ["Serrer fort les omoplates : le travail passe aux trapèzes.",
    "Revenir trop vite et laisser les poids claquer."],
   ['oiseau machine', 'reverse pec deck', 'reverse fly', 'Reverse Pec Deck'],
   ALT_OIS, 'iso')
IMG('Oiseau (pec deck inversé)', voir="Assis face au dossier d'un pec deck, poitrine contre le coussin, poignées à hauteur d'épaules.",
    depart="Bras tendus devant, mains proches l'une de l'autre.",
    arrivee="Bras ouverts dans l'alignement des épaules.", angle=A_OIS, muscles=M_OIS)

FC('Oiseau penché (haltères)',
   "Debout, buste penché presque à l'horizontale, tu ouvres les bras sur les côtés. Un classique pour l'arrière des épaules, sans machine.",
   ["Penche le buste presque à l'horizontale, genoux un peu pliés, dos plat.",
    "Prends léger : 4 à 8 kg suffisent souvent.",
    "Mène le geste avec les petits doigts, pas avec les pouces.",
    "Souffle en ouvrant, inspire en redescendant."],
   ["Redresser le buste en cours de série.",
    "Monter avec un élan du dos."],
   ['oiseau', 'bent-over fly', 'rear delt fly', 'Bent-Over Dumbbell Rear Delt Fly'],
   ALT_OIS, 'iso')
IMG('Oiseau penché (haltères)', voir="Debout, buste penché presque à l'horizontale, dos plat, un haltère dans chaque main.",
    depart="Bras pendants sous les épaules, coudes un peu pliés.",
    arrivee="Bras ouverts sur les côtés à hauteur du dos.", angle=A_OIS, muscles=M_OIS)

FC('Rowing deltoïdes arrière (haltères)',
   "Buste penché, tu tires les haltères vers le haut avec les coudes très ouverts. Plus lourd que l'oiseau, il vise l'arrière des épaules plutôt que le dos.",
   ["Garde les bras à environ 90° du corps, coudes pointés vers l'extérieur.",
    "Tire vers le haut de la poitrine, pas vers le ventre.",
    "Arrête-toi quand les coudes sont à hauteur du dos.",
    "Souffle en tirant, inspire en redescendant."],
   ["Coller les coudes au corps : ça devient un rowing pour le dos.",
    "Hausser les épaules en tirant."],
   ['rowing deltoïdes postérieurs', 'rear delt row', 'Rear Delt Dumbbell Row'],
   ['Face pull (poulie, corde)', 'Rowing haut, coudes ouverts (machine)', 'Y-T-W au sol ou sur banc'], 'poly')
IMG('Rowing deltoïdes arrière (haltères)', voir="Debout, buste penché à 45° ou plus, dos plat, un haltère dans chaque main en pronation.",
    depart="Bras tendus sous les épaules.",
    arrivee="Coudes pliés et ouverts à 90° du corps, à hauteur du dos.", angle=A_OIS, muscles=M_OIS)

FC('Écartés arrière (élastique, pull-apart)',
   "Bras tendus devant toi, tu écartes un élastique jusqu'à la poitrine. Simple et efficace en échauffement ou pour la posture.",
   ["Prends l'élastique à largeur d'épaules, bras à hauteur de poitrine.",
    "Rapproche les mains pour plus de tension, écarte-les pour moins.",
    "Fais 2 séries de 15 à 20 avant tes séances du haut du corps.",
    "Souffle en écartant, inspire en revenant."],
   ["Plier les coudes pour finir.",
    "Cambrer le dos en fin de mouvement."],
   ['pull apart', 'écarté élastique', 'band pull-apart', 'Band Pull-Apart'],
   ['Face pull (élastique)', 'Y-T-W au sol ou sur banc', 'Élévation en W (haltères)'], 'iso')
IMG('Écartés arrière (élastique, pull-apart)', voir="Debout, élastique tenu à deux mains en pronation, bras tendus devant à hauteur de poitrine.",
    depart="Bras tendus devant, mains largeur d'épaules.",
    arrivee="Bras ouverts en croix, élastique contre la poitrine.", angle=A_OIS,
    muscles="Arrière des épaules et trapèzes moyens en rouge vif ; coiffe des rotateurs en rouge clair.")

FC('Oiseau assis penché (haltères)',
   "L'oiseau assis au bout d'un banc, buste posé près des cuisses. Assis, tu ne peux plus t'aider du dos.",
   ["Assieds-toi au bout du banc et penche le buste jusqu'à frôler les cuisses.",
    "Laisse les haltères pendre derrière les mollets au départ.",
    "Garde les coudes un peu pliés et figés.",
    "Souffle en ouvrant, inspire en redescendant."],
   ["Relever le buste en montant.",
    "Balancer les haltères en bas."],
   ['oiseau assis', 'seated rear delt fly', 'Seated Bent-Over Rear Delt Fly'],
   ALT_OIS, 'iso')
IMG('Oiseau assis penché (haltères)', voir="Assis au bout d'un banc plat, buste penché sur les cuisses, un haltère dans chaque main.",
    depart="Haltères pendants derrière les mollets, coudes un peu pliés.",
    arrivee="Bras ouverts sur les côtés à hauteur des épaules.", angle=A_OIS, muscles=M_OIS)

FC('Rowing deltoïdes arrière (poulie, corde)',
   "Face à la poulie, tu tires la corde vers le haut de la poitrine, coudes très ouverts. La poulie garde la tension sur l'arrière des épaules.",
   ["Règle la poulie à hauteur de poitrine, corde prise paumes vers le sol.",
    "Tire vers le haut de la poitrine, coudes à hauteur des épaules.",
    "Recule assez pour que les bras soient tendus au départ.",
    "Souffle en tirant, inspire au retour."],
   ["Baisser les coudes en tirant.",
    "Se pencher en arrière."],
   ['rear delt cable row', 'rowing corde deltoïdes', 'Rear Delt Cable Row'],
   ['Face pull (poulie, corde)', 'Rowing haut, coudes ouverts (machine)', 'Élévation en W (haltères)'], 'poly')
IMG('Rowing deltoïdes arrière (poulie, corde)', voir="Debout face à une poulie à hauteur de poitrine, corde en pronation.",
    depart="Bras tendus devant à hauteur de poitrine.",
    arrivee="Coudes ouverts à hauteur des épaules, mains devant le haut de la poitrine.", angle=A_OIS, muscles=M_OIS)

FC('Oiseau couché sur banc incliné (haltères)',
   "Couché ventre contre un banc incliné, tu ouvres les bras sur les côtés. La poitrine appuyée empêche toute triche avec le dos.",
   ["Règle le banc vers 30 à 45°.",
    "Laisse le menton dépasser du haut du dossier.",
    "Garde la poitrine collée au banc tout le long.",
    "Souffle en ouvrant, inspire en redescendant."],
   ["Décoller la poitrine du banc pour monter plus haut.",
    "Prendre trop lourd et plier les coudes."],
   ['oiseau banc incliné', 'incline rear delt fly', 'Chest-Supported Rear Delt Fly'],
   ALT_OIS, 'iso')
IMG('Oiseau couché sur banc incliné (haltères)', voir="Ventre contre un banc incliné à 30-45°, menton au-dessus du dossier, un haltère dans chaque main.",
    depart="Bras pendants sous les épaules.",
    arrivee="Bras ouverts sur les côtés à hauteur des épaules.", angle=A_OIS, muscles=M_OIS)

FC('Oiseau unilatéral (poulie)',
   "De côté à une poulie, tu ouvres un bras devant toi vers l'extérieur. Un bras à la fois, tu sens mieux l'arrière de chaque épaule.",
   ["Règle la poulie à hauteur d'épaule et tiens le câble avec la main opposée.",
    "Tiens-toi au montant de la poulie avec la main libre.",
    "Tire en arc, bras presque tendu, jusqu'à l'alignement du corps.",
    "Souffle en ouvrant, inspire en revenant."],
   ["Tourner le buste pour accompagner le bras.",
    "Laisser le bras redescendre en tirant."],
   ['oiseau un bras poulie', 'single arm reverse fly', 'Single-Arm Cable Rear Delt Fly'],
   ALT_OIS, 'iso', unilateral=True)
IMG('Oiseau unilatéral (poulie)', voir="Debout de côté à une poulie à hauteur d'épaule, câble tenu par la main droite, côté gauche vers la poulie.",
    depart="Bras droit tendu devant la poitrine, vers la poulie.",
    arrivee="Bras droit ouvert sur le côté, dans l'axe des épaules.", angle=A_OIS, muscles=M_OIS)

FC('Oiseau (sangles TRX)',
   "Penché en arrière, tu remontes ton corps en ouvrant les bras sur les côtés. Ton poids du corps fait la résistance.",
   ["Plus tes pieds sont proches du point d'ancrage, plus c'est dur.",
    "Garde le corps gainé, droit des talons à la tête.",
    "Bras presque tendus, ouvre-les en croix.",
    "Souffle en ouvrant, inspire en redescendant."],
   ["Plier les hanches pour remonter.",
    "Plier les coudes : ça devient un rowing."],
   ['oiseau TRX', 'TRX reverse fly', 'Suspension Rear Delt Fly'],
   ['Face pull (sangles TRX)', 'Y-T-W au sol ou sur banc', 'Rowing inversé (sangles TRX)'], 'iso')
IMG('Oiseau (sangles TRX)', voir="Face au point d'ancrage, une poignée TRX dans chaque main, corps droit penché en arrière.",
    depart="Bras tendus devant, corps incliné.",
    arrivee="Bras ouverts en croix, corps remonté presque vertical.", angle=A_OIS, muscles=M_OIS)

FC('Oiseau unilatéral (pec deck inversé)',
   "L'oiseau au pec deck inversé, un bras à la fois. Tu te concentres mieux sur l'épaule qui travaille.",
   ["Pose la main libre sur la poignée opposée pour rester stable.",
    "Arrête le bras dans l'alignement des épaules.",
    "Commence par le côté le plus faible.",
    "Souffle en ouvrant, inspire en revenant."],
   ["Tourner le buste en ouvrant.",
    "Aller trop loin en arrière."],
   ['oiseau machine un bras', 'single arm reverse pec deck', 'Single-Arm Reverse Pec Deck'],
   ALT_OIS, 'iso', unilateral=True)
IMG('Oiseau unilatéral (pec deck inversé)', voir="Assis face au dossier d'un pec deck, une seule poignée tenue par la main droite.",
    depart="Bras droit tendu devant, main gauche sur l'autre poignée.",
    arrivee="Bras droit ouvert dans l'alignement des épaules.", angle=A_OIS, muscles=M_OIS)

# ============================== MARCHE DU FERMIER (port de charges) ==============================
A_FERM = "De trois quarts avant, caméra à hauteur de taille."
M_FERM = "Avant-bras et trapèzes en rouge vif ; abdos, obliques, cuisses et fessiers en rouge clair."
ALT_FERM = ['Shrug (haltères)', 'Tenue de barre lourde (static hold)', 'Port de sac lesté (sandbag carry)']

FC('Marche du fermier (haltères)',
   "Tu marches avec un haltère lourd dans chaque main, bras le long du corps. Il renforce la prise, les trapèzes et le gainage.",
   ["Soulève les haltères comme un soulevé de terre, dos plat.",
    "Fais de petits pas rapides, regard droit devant.",
    "Épaules basses et en arrière, comme si tu les rangeais.",
    "Respire court et régulièrement, ventre gainé."],
   ["Laisser les épaules s'enrouler vers l'avant.",
    "Laisser les haltères cogner contre les jambes.",
    "Poser les charges en arrondissant le dos."],
   ['marche du fermier', "farmer's walk", 'farmer walk', 'farmer carry', "Dumbbell Farmer's Walk"],
   ALT_FERM, 'poly')
IMG('Marche du fermier (haltères)', voir="Debout en marche, un haltère lourd dans chaque main, bras tendus le long du corps.",
    depart="Debout immobile, haltères soulevés, épaules basses.",
    arrivee="En plein pas, une jambe devant l'autre, buste droit.", angle=A_FERM, muscles=M_FERM)

FC('Marche du fermier (poignées strongman)',
   "La marche du fermier avec des poignées strongman chargées de disques. Tu peux porter bien plus lourd qu'avec des haltères.",
   ["Place-toi bien entre les deux poignées avant de soulever.",
    "Prends les poignées au centre pour qu'elles restent à l'horizontale.",
    "Garde les poignées un peu écartées des jambes en marchant.",
    "Respire court et régulièrement, ventre gainé."],
   ["Attraper la poignée trop en avant : elle bascule.",
    "Faire de grands pas qui déséquilibrent."],
   ['farmer strongman', 'poignées fermier', "farmer's walk handles", "Farmer's Walk Handles"],
   ['Soulevé de terre (trap bar)', 'Tenue de barre lourde (static hold)', 'Marche du joug (yoke walk)'], 'poly')
IMG("Marche du fermier (poignées strongman)", voir="Debout entre deux poignées strongman chargées de disques, une dans chaque main.",
    depart="Debout immobile, poignées soulevées à l'horizontale.",
    arrivee="En plein pas, poignées toujours à l'horizontale.", angle=A_FERM, muscles=M_FERM)

FC('Marche du fermier (kettlebells)',
   "La marche du fermier avec une kettlebell dans chaque main. Les poignées épaisses et la cloche qui pend font travailler la prise.",
   ["Tiens les kettlebells par le centre de la poignée.",
    "Laisse la cloche contre l'extérieur de la cuisse, sans frotter.",
    "À la maison, fais des allers-retours sur une petite distance.",
    "Respire court et régulièrement, ventre gainé."],
   ["Laisser les kettlebells se balancer.",
    "Plier les coudes en marchant."],
   ['fermier kettlebell', 'kettlebell farmer carry', "Kettlebell Farmer's Walk"],
   ALT_FERM, 'poly')
IMG("Marche du fermier (kettlebells)", voir="Debout en marche, une kettlebell dans chaque main, bras tendus le long du corps.",
    depart="Debout immobile, kettlebells soulevées.",
    arrivee="En plein pas, buste droit, cloches immobiles.", angle=A_FERM, muscles=M_FERM)

FC('Marche valise (une seule charge)',
   "Tu marches avec une seule charge d'un côté. Le buste doit rester droit sans pencher : gros travail des obliques.",
   ["Garde les épaules à la même hauteur malgré la charge.",
    "Serre les abdos comme pour résister à une poussée sur le côté.",
    "Fais la même distance avec chaque main.",
    "Respire court et régulièrement, ventre gainé."],
   ["Pencher le buste vers la charge.",
    "Écarter le bras libre pour compenser."],
   ['marche valise', 'suitcase carry', 'Suitcase Carry'],
   ['Gainage latéral', 'Pallof press (poulie)', 'Port de sac lesté (sandbag carry)'], 'poly', unilateral=True)
IMG('Marche valise (une seule charge)', voir="Debout en marche, un seul haltère lourd dans la main droite, main gauche libre.",
    depart="Debout immobile, épaules à la même hauteur.",
    arrivee="En plein pas, buste toujours vertical, sans pencher à droite.", angle="De face, caméra à hauteur de taille.",
    muscles="Obliques et avant-bras en rouge vif ; abdos, cuisses et fessiers en rouge clair.")

FC('Marche du fermier (trap bar)',
   "La marche du fermier avec une trap bar, debout au centre de l'hexagone. La barre se charge lourd et reste plus stable que deux haltères.",
   ["Soulève comme un soulevé de terre à la trap bar, poitrine haute.",
    "Marche à petits pas : la barre peut cogner à l'avant ou à l'arrière.",
    "Commence par 20 à 30 m sur un terrain dégagé.",
    "Respire court et régulièrement, ventre gainé."],
   ["Laisser la barre basculer vers l'avant.",
    "Marcher trop vite au premier essai."],
   ['fermier trap bar', 'trap bar carry', "Trap Bar Farmer's Walk"],
   ['Soulevé de terre (trap bar)', 'Shrug (trap bar)', 'Tenue de barre lourde (static hold)'], 'poly')
IMG("Marche du fermier (trap bar)", voir="Debout au centre d'une trap bar chargée, mains sur les poignées latérales.",
    depart="Debout immobile, barre soulevée, bras tendus.",
    arrivee="En plein pas, barre à l'horizontale.", angle=A_FERM, muscles=M_FERM)

FC('Marche serveur (charge au-dessus de la tête)',
   "Tu marches avec une kettlebell tenue bras tendu au-dessus de la tête. Il renforce la stabilité de l'épaule et le gainage.",
   ["Verrouille le coude et garde le bras près de l'oreille.",
    "Serre les côtes vers le bas pour ne pas te cambrer.",
    "Commence très léger : c'est l'épaule qui décide.",
    "Respire calmement, sans bloquer l'air."],
   ["Laisser le bras partir vers l'avant.",
    "Se cambrer pour tenir la charge."],
   ['marche du serveur', 'waiter walk', 'overhead carry', 'Overhead Carry'],
   ['Turkish get-up (kettlebell)', 'Bottoms-up carry (kettlebell à l\'envers)', 'Développé épaules debout (haltères)'], 'poly', unilateral=True)
IMG('Marche serveur (charge au-dessus de la tête)', voir="Debout en marche, kettlebell tenue main droite, bras tendu au-dessus de la tête.",
    depart="Debout immobile, bras droit verrouillé près de l'oreille.",
    arrivee="En plein pas, bras toujours vertical, buste droit.", angle=A_FERM,
    muscles="Épaule, abdos et coiffe des rotateurs en rouge vif ; obliques, cuisses et fessiers en rouge clair.")

FC('Marche en rack (charges aux épaules)',
   "Tu marches avec deux kettlebells posées contre les épaules. Le poids devant toi demande un gros travail des abdos pour rester droit.",
   ["Les cloches reposent entre l'avant-bras et le haut du bras, poings sous le menton.",
    "Garde les coudes serrés près des côtes.",
    "Reste grand, sans te pencher en arrière.",
    "Respire court par le haut de la poitrine, ventre serré."],
   ["Se cambrer pour compenser le poids devant.",
    "Laisser les coudes s'écarter."],
   ['rack walk', 'front rack carry', 'Front Rack Carry'],
   ['Squat goblet (kettlebell)', 'Gainage (planche sur les avant-bras)', 'Port de sac Zercher (sandbag)'], 'poly')
IMG('Marche en rack (charges aux épaules)', voir="Debout en marche, deux kettlebells en position rack contre les épaules, coudes serrés.",
    depart="Debout immobile, poings sous le menton.",
    arrivee="En plein pas, buste droit, coudes toujours serrés.", angle=A_FERM,
    muscles="Abdos et cuisses en rouge vif ; obliques et fessiers en rouge clair.")

# ============================== CALISTHÉNIE DIVERS ==============================
A_CALI = "De profil, caméra à hauteur de hanches."

FC('Inchworm (chenille)',
   "Debout, tu poses les mains au sol et avances sur les mains jusqu'à la planche, puis reviens. Un bon échauffement pour les ischios, les épaules et le gainage.",
   ["Garde les jambes le plus tendues possible en posant les mains.",
    "Avance les mains à petits pas jusqu'à la position de pompe.",
    "Ramène les pieds vers les mains à petits pas.",
    "Respire calmement, sans bloquer l'air."],
   ["Laisser les hanches tomber en position de planche.",
    "Plier fortement les genoux dès le départ."],
   ['chenille', 'inchworm', 'walkout', 'Inchworm'],
   ['Plus grand étirement du monde', 'Gainage bras tendus', 'Chien tête en bas'], 'mobilite')
IMG('Inchworm (chenille)', voir="Au sol, jambes presque tendues, mains qui marchent vers l'avant.",
    depart="Debout penché, mains posées au sol devant les pieds.",
    arrivee="Position de planche bras tendus, corps droit.", angle=A_CALI,
    muscles="Abdos, épaules avant et ischios en rouge vif ; triceps et grand dorsal en rouge clair.")

FC("Marche de l'ours (bear crawl)",
   "À quatre pattes, genoux juste au-dessus du sol, tu avances main et pied opposés. Il travaille épaules, gainage et cuisses.",
   ["Garde les genoux à quelques centimètres du sol.",
    "Avance main droite et pied gauche ensemble, puis l'inverse.",
    "Garde le dos plat comme si un verre d'eau était posé dessus.",
    "Respire régulièrement à chaque pas."],
   ["Lever les fesses très haut.",
    "Faire de trop grands pas."],
   ['bear crawl', "marche de l'ours", 'Bear Crawl'],
   ['Gainage ours (bear hold)', 'Mountain climbers', 'Gainage bras tendus'], 'poly')
IMG("Marche de l'ours (bear crawl)", voir="À quatre pattes, mains sous les épaules, genoux décollés à quelques centimètres du sol.",
    depart="Les quatre appuis au sol, dos plat.",
    arrivee="Main droite et pied gauche avancés ensemble, dos toujours plat.", angle=A_CALI,
    muscles="Épaules avant, abdos et quadriceps en rouge vif ; triceps et grand dorsal en rouge clair.")

FC('Pompes scapulaires',
   "En position de pompe, bras tendus, tu ne bouges que les omoplates. Il renforce les muscles qui tiennent les omoplates en place.",
   ["Garde les coudes verrouillés tout le long.",
    "Laisse la poitrine descendre entre les omoplates, puis pousse le sol pour arrondir le haut du dos.",
    "Fais-les sur les genoux pour commencer.",
    "Souffle en poussant le sol, inspire en relâchant."],
   ["Plier les coudes.",
    "Laisser les hanches tomber."],
   ['pompe scapulaire', 'scap push-up', 'scapular push-up', 'Scapular Push-Up'],
   ['Glissements au mur (wall slides)', 'Gainage bras tendus', 'Y-T-W au sol ou sur banc'], 'iso')
IMG('Pompes scapulaires', voir="Position de pompe bras tendus, mains sous les épaules, corps droit.",
    depart="Omoplates rapprochées, poitrine un peu descendue entre les épaules.",
    arrivee="Omoplates écartées, haut du dos arrondi, bras toujours tendus.", angle=A_CALI,
    muscles="Trapèzes moyens et dentelé (sous l'aisselle) en rouge vif ; triceps et grand dorsal en rouge clair.")

FC('Marche du crabe (crab walk)',
   "Assis, mains et pieds au sol, fesses décollées, tu avances ventre vers le ciel. Il travaille triceps, épaules et fessiers.",
   ["Tourne les doigts vers tes pieds pour protéger les poignets.",
    "Garde les fesses hautes en serrant les fessiers.",
    "Avance main et pied opposés ensemble.",
    "Respire régulièrement à chaque pas."],
   ["Laisser les fesses traîner au sol.",
    "Hausser les épaules vers les oreilles."],
   ['crab walk', 'marche du crabe', 'Crab Walk'],
   ['Dips sur banc', 'Gainage dos au sol (reverse plank)', 'Pont fessier au sol'], 'poly')
IMG('Marche du crabe (crab walk)', voir="Ventre vers le ciel, mains derrière soi doigts vers les pieds, pieds à plat, fesses décollées.",
    depart="Les quatre appuis au sol, bassin haut.",
    arrivee="Main droite et pied gauche avancés, bassin toujours haut.", angle=A_CALI,
    muscles="Triceps et fessiers en rouge vif ; grand dorsal en rouge clair.")

FC('Tractions de corde (rope climb)',
   "Tu montes à une corde suspendue en t'aidant des bras et des jambes. Il travaille le dos, les bras et surtout la prise.",
   ["Coince la corde entre tes pieds pour te reposer sur les jambes.",
    "Tire avec les bras, remonte les genoux, puis rebloque les pieds.",
    "Redescends main après main, jamais en glissant.",
    "Souffle en tirant, inspire quand les pieds sont bloqués."],
   ["Grimper seulement avec les bras.",
    "Se laisser glisser : brûlures aux mains."],
   ['montée de corde', 'grimper à la corde', 'rope climb', 'Rope Climb'],
   ['Tractions (pronation)', 'Suspension à la barre (dead hang)', 'Rowing à la serviette (towel row)'], 'poly')
IMG('Tractions de corde (rope climb)', voir="Corde épaisse suspendue, mains l'une au-dessus de l'autre, corde bloquée entre les pieds.",
    depart="Bras tendus en haut, genoux remontés, pieds qui serrent la corde.",
    arrivee="Jambes tendues debout sur le blocage, mains montées plus haut.", angle=A_CALI,
    muscles="Grand dorsal, biceps et avant-bras en rouge vif ; triceps en rouge clair.")

FC('Shrugs aux barres parallèles (dips scapulaires)',
   "En appui bras tendus aux barres, tu laisses monter les épaules puis tu les pousses vers le bas. Il renforce le bas des trapèzes, base des dips.",
   ["Garde les bras parfaitement tendus du début à la fin.",
    "Pousse les barres vers le sol pour éloigner les épaules des oreilles.",
    "Laisse monter les épaules lentement, jusqu'à une position confortable.",
    "Souffle en poussant, inspire en relâchant."],
   ["Plier les coudes : seules les épaules bougent.",
    "Laisser tomber les épaules d'un coup."],
   ['dips scapulaires', 'shrug aux barres', 'scapular dips', 'Scapular Dips'],
   ['Tractions scapulaires', 'Dips assistés (machine)', 'Glissements au mur (wall slides)'], 'iso')
IMG('Shrugs aux barres parallèles (dips scapulaires)', voir="En appui sur des barres parallèles, bras tendus, corps droit.",
    depart="Épaules montées vers les oreilles, bras tendus.",
    arrivee="Épaules poussées vers le bas, cou dégagé, bras toujours tendus.", angle="De face, caméra à hauteur des barres.",
    muscles="Bas des trapèzes et pectoraux en rouge vif ; triceps et grand dorsal en rouge clair.")

FC('Support aux barres parallèles (tenue bras tendus)',
   "Tu tiens en appui bras tendus sur les barres parallèles. La base de tous les exercices aux barres et des dips.",
   ["Verrouille les coudes et pousse les barres vers le bas.",
    "Garde le corps droit, jambes serrées, pieds pointés.",
    "Vise 3 séries de 20 à 30 secondes avant de passer aux dips.",
    "Respire calmement pendant toute la tenue."],
   ["Laisser les épaules remonter vers les oreilles.",
    "Plier légèrement les coudes."],
   ['tenue aux barres', 'support hold', 'dip support', 'Parallel Bar Support Hold'],
   ['Gainage bras tendus', 'Dips assistés (machine)', 'L-sit (barres parallèles)'], 'tenue')
IMG('Support aux barres parallèles (tenue bras tendus)', voir="En appui sur des barres parallèles, bras verrouillés, jambes serrées, pieds pointés.",
    depart="Montée en appui, bras tendus.",
    arrivee="Tenue immobile, épaules basses, corps droit.", angle="De profil, caméra à hauteur des barres.",
    muscles="Triceps et épaules avant en rouge vif ; grand dorsal en rouge clair.")

FC('Montée de corde sans jambes',
   "La montée de corde avec les bras seulement, jambes en l'air. Elle demande beaucoup de force dans le dos, les bras et la prise.",
   ["Maîtrise d'abord la montée avec les jambes.",
    "Garde les jambes devant toi en L, ou serrées vers le bas.",
    "Tire une main après l'autre, sans grand élan.",
    "Souffle à chaque prise de main, sans bloquer l'air."],
   ["Lancer une main trop loin : la corde tourne.",
    "Redescendre en glissant."],
   ['corde sans jambes', 'legless rope climb', 'Legless Rope Climb'],
   ['Tractions lestées', 'Suspension à un bras', 'Tractions (pronation)'], 'poly')
IMG('Montée de corde sans jambes', voir="Corde épaisse suspendue, jambes tendues en L devant soi, sans toucher la corde.",
    depart="Suspendu à deux mains, bras tendus.",
    arrivee="Un bras plié en haut, l'autre main qui va chercher plus haut, jambes toujours en L.", angle=A_CALI,
    muscles="Grand dorsal, biceps et avant-bras en rouge vif ; triceps en rouge clair.")

FC('Support aux anneaux',
   "Tu tiens bras tendus au-dessus des anneaux. Les anneaux bougent sans arrêt : les épaules travaillent fort pour les stabiliser.",
   ["Serre les anneaux contre tes hanches.",
    "Tourne les paumes vers l'avant pour renforcer la position.",
    "Commence par des tenues de 10 secondes.",
    "Respire calmement pendant toute la tenue."],
   ["Laisser les anneaux s'écarter du corps.",
    "Plier les coudes."],
   ['support anneaux', 'ring support', 'Ring Support Hold'],
   ['L-sit aux anneaux', 'Gainage bras tendus', 'Dips assistés (machine)'], 'tenue')
IMG('Support aux anneaux', voir="En appui bras tendus sur deux anneaux, anneaux serrés contre les hanches.",
    depart="Montée en appui, anneaux qui tremblent.",
    arrivee="Tenue immobile, paumes tournées vers l'avant, corps droit.", angle="De face, caméra à hauteur des anneaux.",
    muscles="Triceps, épaules avant et pectoraux en rouge vif ; grand dorsal en rouge clair.")

FC('Suspension active (omoplates engagées)',
   "Suspendu à la barre bras tendus, tu tires les épaules vers le bas et tu tiens. Un bon travail pour la prise et la santé des épaules.",
   ["Éloigne les épaules des oreilles sans plier les coudes.",
    "Garde les jambes serrées et le corps gainé, sans te balancer.",
    "Commence par 3 tenues de 20 secondes.",
    "Respire calmement pendant toute la tenue."],
   ["Plier les coudes.",
    "Se laisser pendre épaules relâchées."],
   ['suspension active', 'active hang', 'Active Hang'],
   ['Suspension à la barre (dead hang)', 'Tractions scapulaires', 'Tirage bras tendus (poulie, barre)'], 'tenue')
IMG('Suspension active (omoplates engagées)', voir="Suspendu à une barre fixe en pronation, bras tendus, jambes serrées.",
    depart="Suspendu épaules relâchées vers les oreilles.",
    arrivee="Épaules tirées vers le bas, cou dégagé, tenue immobile.", angle="De dos, caméra à hauteur des épaules.",
    muscles="Grand dorsal et bas des trapèzes en rouge vif ; triceps en rouge clair.")

# ============================== ELLIPTIQUE ==============================
A_ELL = "De profil, caméra à hauteur de hanches."
M_ELL = "Quadriceps, fessiers et ischios en rouge vif ; mollets et épaules en rouge clair."

FC('Elliptique',
   "Une machine de cardio où les pieds glissent en ovale, sans choc pour les genoux. Les bras poussent et tirent les poignées pour faire travailler le haut du corps.",
   ["Commence 5 minutes doucement, puis monte la résistance.",
    "Pousse avec les talons pour mieux sentir les fessiers.",
    "En endurance, reste à une allure où tu peux encore parler.",
    "Respire régulièrement, par le nez si tu peux."],
   ["S'appuyer de tout son poids sur les poignées.",
    "Résistance trop faible : les jambes tournent dans le vide.",
    "Monter sur la pointe des pieds."],
   ['vélo elliptique', 'elliptical', 'cross trainer', 'Elliptical Trainer'],
   ["Vélo d'appartement", 'Rameur (endurance)', 'Marche inclinée sur tapis (12-3-30)'], 'cardio')
IMG('Elliptique', voir="Debout sur un vélo elliptique, pieds à plat sur les pédales, mains sur les poignées mobiles.",
    depart="Jambe droite en avant, bras gauche poussé devant.",
    arrivee="Jambe gauche en avant, bras droit poussé devant, buste droit.", angle=A_ELL, muscles=M_ELL)

FC('Elliptique fractionné',
   "L'elliptique en alternant des phases rapides et des phases de récupération. Plus court et plus intense qu'une séance d'endurance.",
   ["Échauffe-toi 5 minutes à allure facile.",
    "Essaie 30 secondes vite puis 90 secondes lent, 8 à 10 fois.",
    "Monte la résistance pendant les phases rapides plutôt que juste la vitesse.",
    "Respire fort pendant l'effort, puis calme ta respiration en récupération."],
   ["Partir trop vite dès la première phase.",
    "Supprimer la récupération : ce n'est plus du fractionné."],
   ['fractionné elliptique', 'HIIT elliptique', 'elliptical intervals', 'Elliptical Intervals'],
   ['Fractionné à vélo', 'Rameur fractionné', 'Fractionné sur tapis'], 'cardio')
IMG('Elliptique fractionné', voir="Sur un vélo elliptique, mains sur les poignées mobiles, buste un peu penché, effort intense.",
    depart="Phase de récupération, foulée lente et ample.",
    arrivee="Phase rapide, foulée vive, bras qui poussent fort.", angle=A_ELL, muscles=M_ELL)

# ============================== TIBIAL ==============================
A_TIB = "De profil, caméra à hauteur des genoux."
M_TIB = "Muscle devant le tibia (tibial antérieur) en rouge vif."

FC('Relevé de pointes contre le mur',
   "Dos au mur, talons écartés du mur, tu relèves les pointes de pied. Il renforce le muscle devant le tibia, utile contre les douleurs de tibia en course.",
   ["Plus tes talons sont loin du mur, plus c'est dur.",
    "Monte les pointes le plus haut possible et tiens une seconde.",
    "Fais des séries longues, de 15 à 25 répétitions.",
    "Souffle en relevant les pointes, inspire en redescendant."],
   ["Plier les genoux pour aider.",
    "Laisser retomber les pieds d'un coup."],
   ['relevé tibial', 'tib raise', 'tibialis raise', 'Wall Tibialis Raise'],
   ['Mollets au poids du corps', 'Cercles de chevilles', 'Corde à sauter'], 'iso')
IMG('Relevé de pointes contre le mur', voir="Debout dos au mur, fesses et dos appuyés, talons à 30 cm du mur, jambes tendues.",
    depart="Pieds à plat au sol.",
    arrivee="Pointes de pieds relevées au maximum, talons au sol.", angle=A_TIB, muscles=M_TIB)

FC('Relevé de pointes (machine / tib bar)',
   "Assis, pieds glissés sous un coussin ou une barre tibiale, tu relèves les pointes contre une charge. Tu peux charger et suivre tes progrès.",
   ["Assieds-toi au bord du banc, jambes pendantes, talons libres.",
    "Commence avec un disque léger : ce muscle fatigue vite.",
    "Descends les pointes loin pour bien étirer avant de remonter.",
    "Souffle en relevant les pointes, inspire en redescendant."],
   ["Lancer la charge avec les jambes.",
    "Prendre trop lourd et raccourcir le mouvement."],
   ['tib bar', 'machine tibial', 'relevé tibial lesté', 'Tib Bar Raise'],
   ['Mollets au poids du corps', 'Cercles de chevilles', 'Corde à sauter'], 'iso')
IMG('Relevé de pointes (machine / tib bar)', voir="Assis au bord d'un banc, barre tibiale chargée posée sur le dessus des pieds.",
    depart="Pointes de pieds baissées vers le sol, tibial étiré.",
    arrivee="Pointes relevées au maximum, barre remontée.", angle=A_TIB, muscles=M_TIB)

# ============================== BACK LEVER ==============================
A_BL = "De profil, caméra à hauteur de la barre."
M_BL = "Grand dorsal, pectoraux et biceps en rouge vif ; abdos et épaules avant en rouge clair."

FC('Skin the cat (retournement)',
   "Suspendu, tu passes les jambes entre les bras et bascules en arrière jusqu'à pendre tête en bas, puis reviens. Il étire fort les épaules et prépare au back lever.",
   ["Commence sur des anneaux bas, pieds proches du sol pour te rattraper.",
    "Garde les bras tendus pendant toute la rotation.",
    "Descends seulement jusqu'où tes épaules acceptent l'étirement.",
    "Souffle en remontant les jambes, inspire en descendant."],
   ["Plier les coudes pendant la rotation.",
    "Se laisser tomber en fin de rotation."],
   ['skin the cat', 'retournement', 'german hang', 'Skin the Cat'],
   ['Front lever groupé (tuck)', 'Relevé de jambes suspendu (barre)', 'Étirement des pectoraux (contre un mur)'], 'poly')
IMG('Skin the cat (retournement)', voir="Suspendu à deux anneaux, bras tendus, jambes repliées passant entre les bras.",
    depart="Suspendu tête en haut, genoux remontés vers la poitrine.",
    arrivee="Corps basculé en arrière, pieds vers le sol, épaules en extension complète.", angle=A_BL, muscles=M_BL)

FC('Back lever complet',
   "Suspendu à la barre, corps tendu à l'horizontale, face vers le sol. Une figure avancée qui demande des épaules, un dos et des biceps très solides.",
   ["Passe d'abord par le back lever groupé, puis jambes écartées.",
    "Serre les fessiers et pointe les pieds pour garder le corps droit.",
    "Garde les bras tendus, paumes vers l'arrière.",
    "Respire court et calme pendant la tenue."],
   ["Plier les coudes : le biceps est mis en danger.",
    "Laisser les hanches tomber ou se casser."],
   ['back lever', 'planche arrière', 'full back lever', 'Full Back Lever'],
   ['Front lever complet', 'Planche complète', 'Gainage creux (hollow hold)'], 'tenue')
IMG('Back lever complet', voir="Suspendu à une barre fixe, corps tendu à l'horizontale sous la barre, face vers le sol.",
    depart="Suspendu tête en bas après un retournement, bras tendus.",
    arrivee="Corps droit à l'horizontale, jambes serrées, pieds pointés.", angle=A_BL, muscles=M_BL)

FC('Back lever groupé (tuck)',
   "Le back lever avec les genoux ramenés vers la poitrine. Le corps plus court rend la tenue bien plus facile : c'est la première étape.",
   ["Pars du retournement et arrête-toi quand le dos est à l'horizontale.",
    "Genoux serrés contre la poitrine, dos un peu arrondi.",
    "Vise des tenues de 5 à 10 secondes.",
    "Respire court et calme pendant la tenue."],
   ["Bras pliés pendant la tenue.",
    "Dos trop bas, sous l'horizontale."],
   ['tuck back lever', 'back lever groupé', 'Tuck Back Lever'],
   ['Front lever groupé (tuck)', 'Planche groupée (tuck)', 'Gainage creux (hollow hold)'], 'tenue')
IMG('Back lever groupé (tuck)', voir="Suspendu à deux anneaux, bras tendus, dos à l'horizontale face vers le sol, genoux contre la poitrine.",
    depart="Suspendu tête en bas, jambes repliées.",
    arrivee="Dos à l'horizontale, genoux groupés, tenue immobile.", angle=A_BL, muscles=M_BL)

FC('Back lever jambes écartées',
   "Le back lever jambes tendues et écartées. Plus dur que la version groupée, plus facile que la version complète.",
   ["Écarte les jambes le plus possible : plus elles sont écartées, plus c'est facile.",
    "Garde les hanches alignées avec les épaules.",
    "Tends les jambes petit à petit depuis la position groupée.",
    "Respire court et calme pendant la tenue."],
   ["Plier les genoux en cours de tenue.",
    "Laisser les hanches piquer vers le sol."],
   ['straddle back lever', 'back lever écarté', 'Straddle Back Lever'],
   ['Front lever jambes écartées (straddle)', 'Planche jambes écartées (straddle)', 'Gainage creux (hollow hold)'], 'tenue')
IMG('Back lever jambes écartées', voir="Suspendu à deux anneaux, bras tendus, corps à l'horizontale face vers le sol, jambes tendues et écartées.",
    depart="Back lever groupé, genoux contre la poitrine.",
    arrivee="Jambes tendues et écartées, hanches dans l'axe des épaules.", angle="De trois quarts arrière, caméra à hauteur des anneaux.",
    muscles=M_BL)

# ============================== NATATION ==============================
A_NAGE = "De profil, caméra au ras de l'eau."
M_NAGE = "Grand dorsal, épaules et abdos en rouge vif ; cuisses, fessiers et triceps en rouge clair."
ALT_NAGE = ['Rameur (endurance)', 'SkiErg', "Vélo d'appartement"]

FC('Natation crawl',
   "La nage la plus rapide : bras alternés et battements de jambes, visage dans l'eau. Elle fait travailler tout le corps sans choc pour les articulations.",
   ["Souffle dans l'eau par le nez et la bouche, inspire en tournant la tête sur le côté.",
    "Garde une oreille dans l'eau en respirant : ne lève pas la tête.",
    "Allonge chaque mouvement de bras devant toi avant de tirer.",
    "Commence par des séries de 50 m avec 30 secondes de pause."],
   ["Lever la tête pour respirer : les jambes coulent.",
    "Bloquer la respiration sous l'eau.",
    "Battre des jambes depuis les genoux."],
   ['crawl', 'nage libre', 'freestyle', 'front crawl', 'Freestyle Swimming'],
   ALT_NAGE, 'cardio')
IMG('Natation crawl', voir="Nageur à plat ventre dans une piscine, visage dans l'eau, bonnet et lunettes.",
    depart="Bras droit allongé devant, bras gauche qui finit sa poussée le long de la cuisse.",
    arrivee="Bras gauche qui revient au-dessus de l'eau, tête tournée sur le côté pour inspirer.", angle=A_NAGE, muscles=M_NAGE)

FC('Aquagym',
   "Un cours en piscine où tu fais des mouvements de gym dans l'eau, en musique. L'eau porte ton poids et freine chaque geste : doux pour les articulations.",
   ["Plus tu bouges vite dans l'eau, plus elle résiste.",
    "Garde les épaules dans l'eau pendant les exercices de bras.",
    "Prends des chaussons d'aquagym pour ne pas glisser.",
    "Respire régulièrement, sans bloquer l'air pendant l'effort."],
   ["Rester sur place sans vraiment bouger les bras et les jambes.",
    "Oublier de boire : on transpire aussi dans l'eau."],
   ['aqua gym', 'aquafitness', 'aquabike', 'aqua aerobics', 'Aqua Aerobics'],
   ['Marche rapide (extérieur)', "Vélo d'appartement", 'Elliptique'], 'cardio')
IMG('Aquagym', voir="Debout dans l'eau jusqu'à la poitrine, petit bassin, haltères en mousse dans les mains.",
    depart="Bras écartés sous l'eau, jambes serrées.",
    arrivee="Bras ramenés devant la poitrine sous l'eau, un genou levé.", angle="De trois quarts avant, caméra au ras de l'eau.",
    muscles=M_NAGE)

FC('Natation brasse',
   "La nage où bras et jambes poussent tour à tour, comme une grenouille. Plus lente que le crawl, elle laisse respirer à chaque mouvement.",
   ["Tire avec les bras et inspire, puis pousse avec les jambes et glisse.",
    "Glisse une seconde bras tendus après chaque poussée.",
    "Remets la tête dans l'eau entre deux respirations et souffle pour soulager le cou.",
    "Ramène les talons vers les fesses, puis pousse l'eau avec l'intérieur des pieds."],
   ["Garder la tête hors de l'eau tout le temps : le cou souffre.",
    "Écarter les genoux trop largement."],
   ['brasse', 'nage grenouille', 'breaststroke', 'Breaststroke'],
   ALT_NAGE, 'cardio')
IMG('Natation brasse', voir="Nageur à plat ventre dans une piscine, bonnet et lunettes.",
    depart="Corps allongé en glisse, bras tendus devant, jambes serrées.",
    arrivee="Tête sortie pour inspirer, mains sous la poitrine, talons ramenés vers les fesses.", angle=A_NAGE,
    muscles="Grand dorsal, pectoraux et cuisses en rouge vif ; épaules, abdos et fessiers en rouge clair.")

FC('Natation dos crawlé',
   "Le crawl sur le dos : bras alternés et battements de jambes, visage hors de l'eau. Il ouvre la poitrine et soulage le cou.",
   ["Garde les oreilles dans l'eau et regarde le plafond.",
    "Fais tourner les épaules à chaque mouvement de bras.",
    "Compte tes mouvements de bras pour savoir quand arrive le mur.",
    "Respire à rythme régulier, par exemple une inspiration tous les deux bras."],
   ["Plier les hanches : le corps s'assoit dans l'eau.",
    "Battre des jambes en pédalant."],
   ['dos crawlé', 'dos', 'backstroke', 'Backstroke'],
   ALT_NAGE, 'cardio')
IMG('Natation dos crawlé', voir="Nageur sur le dos dans une piscine, visage hors de l'eau, oreilles dans l'eau.",
    depart="Bras droit tendu au-dessus de la tête qui entre dans l'eau, bras gauche le long du corps.",
    arrivee="Bras gauche qui sort de l'eau vers le haut, bras droit qui pousse vers la cuisse.", angle=A_NAGE, muscles=M_NAGE)

FC('Natation papillon',
   "La nage où les deux bras passent ensemble au-dessus de l'eau, avec une ondulation du corps. La plus exigeante en force et en technique.",
   ["L'ondulation part de la poitrine, pas des genoux.",
    "Fais deux battements de jambes par mouvement de bras.",
    "Commence par des longueurs courtes, de 15 à 25 m.",
    "Inspire en levant juste le menton quand les bras sortent, souffle sous l'eau."],
   ["Lever toute la tête et les épaules pour respirer.",
    "Plier fortement les genoux à chaque battement."],
   ['papillon', 'dauphin', 'butterfly', 'fly', 'Butterfly Stroke'],
   ['Rameur fractionné', 'SkiErg', 'Burpees'], 'cardio')
IMG('Natation papillon', voir="Nageur à plat ventre dans une piscine, bonnet et lunettes, jambes serrées.",
    depart="Bras tendus devant sous l'eau, corps en début d'ondulation.",
    arrivee="Les deux bras sortis ensemble au-dessus de l'eau, menton juste levé pour inspirer.", angle=A_NAGE,
    muscles="Grand dorsal, épaules, pectoraux et abdos en rouge vif ; cuisses, fessiers et triceps en rouge clair.")
