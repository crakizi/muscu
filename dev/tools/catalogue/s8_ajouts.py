# Ajouts du 09/12 (soir) : exercices relevés dans plusieurs applis (Jefit, Liftosaur, StrengthLog, Caliber,
# Lyfta, Hevy, Liftoff, Strong…) et absents du catalogue. Chaque ajout est rangé dans sa famille.
from base import FAMILIES, F, V, PEC, PECS, PECH, DA, DL, DP, RC, BI, BRA, BRR, FA, TRI, TRL, TRM, LAT, TER, TU, TM, TL, ER, AB, OB, GM, GMED, Q, H, AD, CA


def fam(fid):
  return next(f for f in FAMILIES if f['id'] == fid)


def add(fid, *variants):
  fam(fid)['variants'].extend(variants)


add('squat',
  V('Front squat (haltères)', 'Dumbbell Front Squat', 'halteres', prim=Q, sec=GM + AB, rx=r'front',
    steps=['Haltères posés sur l\'avant des épaules, coudes hauts.', 'Descends en gardant le buste droit.', 'Remonte en poussant le sol, coudes toujours hauts.']),
  V('Front squat (kettlebells)', 'Kettlebell Front Squat', 'kettlebell', prim=Q, sec=GM + AB, rx=r'front(?!.*(one|single).?arm)',
    steps=['Kettlebells en rack contre les épaules, coudes serrés.', 'Descends en gardant le buste droit.', 'Remonte en poussant le sol.']),
  V('Front squat unilatéral (kettlebell)', 'Single-Arm Kettlebell Front Squat', 'kettlebell', prim=Q, sec=GM + AB + OB,
    rx=r'(one|single).?arm.*front|front.*(one|single).?arm|squat avant à un bras',
    steps=['Une kettlebell en rack contre une épaule, l\'autre bras libre.', 'Descends en restant droit, sans pencher sur le côté.', 'Remonte, puis change de côté.']),
  V('Squat (trap bar)', 'Trap Bar Squat', 'trap_bar', rx=r'trap|hex(?!.*jump)',
    steps=['Debout dans la trap bar, mains sur les poignées hautes.', 'Descends en squat, buste droit, bras tendus.', 'Remonte en poussant le sol.']),
  V('Squat sauté (trap bar)', 'Trap Bar Jump Squat', 'trap_bar', cat='muscu', niv=3, rx=r'(trap|hex).*jump|jump.*(trap|hex)',
    steps=['Trap bar légère, poignées hautes.', 'Descends en quart de squat, puis saute.', 'Réceptionne-toi en douceur, genoux fléchis.']),
  V('Pistol squat lesté (kettlebell)', 'Kettlebell Pistol Squat', 'kettlebell', niv=3, cat='calisthenie', rx=r'pistol',
    steps=['Kettlebell tenue contre la poitrine, debout sur une jambe.', 'Descends le plus bas possible, l\'autre jambe tendue devant.', 'Remonte sans poser l\'autre pied.']),
  V('Squat cosaque (haltère)', 'Dumbbell Cossack Squat', 'halteres', niv=2, rx=r'cossack|cosaque',
    steps=['Pieds très écartés, haltère contre la poitrine.', 'Descends sur une jambe en gardant l\'autre tendue, pointe vers le haut.', 'Remonte et change de côté.']),
  V('Squat aérien unilatéral (kettlebell)', 'Single-Arm Overhead Squat', 'kettlebell', niv=3, sec=AB + OB + DA,
    rx=r'overhead squat.*(one|single)|(one|single).?arm overhead squat|overhead squat \((dumbbell|kettlebell)',
    steps=['Kettlebell bras tendu au-dessus de la tête.', 'Descends en squat en gardant le bras vertical.', 'Remonte sans plier le bras.']),
  V('Squat (sangles TRX)', 'Suspension Squat', 'trx', niv=1, rx=r'trx|suspension',
    steps=['Face à l\'ancrage, une poignée dans chaque main, bras tendus.', 'Descends en squat en reculant les hanches.', 'Remonte en t\'aidant un peu des bras.']),
)

add('dev_couche',
  V('Développé couché prise serrée (haltères)', 'Close-Grip Dumbbell Press', 'halteres', prim=PEC + TRI, sec=DA, rx=r'close|serr',
    steps=['Allongé, haltères collés l\'un contre l\'autre au-dessus de la poitrine.', 'Descends-les ensemble vers le bas des pectoraux, coudes près du corps.', 'Pousse en gardant les haltères serrés.']),
  V('Développé Larsen (barre)', 'Larsen Press', 'barre', niv=3, rx=r'larsen',
    steps=['Allongé, jambes tendues, pieds posés loin devant, sans pousser avec les jambes.', 'Descends la barre jusqu\'au bas des pectoraux.', 'Pousse en gardant le corps gainé.']),
  V('Spoto press (barre)', 'Spoto Press', 'barre', niv=3, rx=r'spoto',
    steps=['Descends la barre comme pour un développé couché.', 'Arrête-la 2 à 3 cm au-dessus de la poitrine et tiens une seconde.', 'Pousse jusqu\'aux bras tendus.']),
  V('Développé couché sur planche (board press)', 'Board Press', 'barre', niv=3, rx=r'board',
    steps=['Une planche ou un coussin posé sur la poitrine.', 'Descends la barre jusqu\'à la planche.', 'Pousse jusqu\'aux bras tendus.']),
)

add('dev_militaire',
  V('Développé landmine à genoux (un bras)', 'Half-Kneeling Landmine Press', 'landmine', rx=r'kneeling.*landmine|landmine.*kneeling|landmine à genoux',
    steps=['Un genou au sol, bout de la barre landmine à hauteur d\'épaule.', 'Pousse vers le haut et l\'avant, buste droit.', 'Redescends lentement, puis change de côté.']),
)

add('pullover',
  V('Pull-over (barre)', 'Barbell Pullover', 'barre', rx=r'barbell|barre(?! ez)|\(barre\)',
    steps=['Allongé, barre tenue bras presque tendus au-dessus de la poitrine.', 'Descends la barre derrière la tête, coudes fixes.', 'Ramène-la au-dessus de la poitrine.']),
)

add('good_morning',
  V('Good morning (haltère)', 'Dumbbell Good Morning', 'halteres', niv=1, rx=r'dumbbell|haltère',
    steps=['Haltère tenu contre la poitrine, genoux souples.', 'Penche le buste en reculant les hanches, dos plat.', 'Remonte en poussant les hanches vers l\'avant.']),
)

add('rowing_barre',
  V('Rowing penché (poulie)', 'Cable Bent-Over Row', 'poulie', rx=r'cable|poulie',
    steps=['Face à la poulie basse, buste penché, dos plat, barre en main.', 'Tire vers le nombril en serrant les omoplates.', 'Reviens lentement bras tendus.']),
  V('Rowing penché (élastique)', 'Band Bent-Over Row', 'elastique', niv=1, rx=r'band|élastique',
    steps=['Debout sur l\'élastique, buste penché, dos plat.', 'Tire les poignées vers les hanches en serrant les omoplates.', 'Redescends lentement.']),
  V('Rowing penché (trap bar)', 'Trap Bar Bent-Over Row', 'trap_bar', rx=r'trap|hex',
    steps=['Debout dans la trap bar, buste penché, dos plat.', 'Tire la barre vers les hanches, coudes près du corps.', 'Redescends lentement.']),
)

add('row_inverse',
  V('Rowing à la serviette (towel row)', 'Towel Row', 'serviette', niv=1, lieux='M', rx=r'towel|serviette',
    steps=['Passe une serviette autour d\'un poteau ou d\'une poignée solide, un bout dans chaque main.', 'Penche-toi en arrière bras tendus, corps gainé.', 'Tire la poitrine vers tes mains, puis redescends.']),
)

add('rotation_tronc',
  V('Rotation du buste à la poulie (cable twist)', 'Cable Twist', 'poulie', rx=r'cable twist|torso rotation|rotation (du )?buste (à la )?poulie|twist \(cable\)',
    steps=['De profil à la poulie à hauteur de poitrine, poignée à deux mains, bras tendus.', 'Tourne le buste à l\'opposé de la poulie, hanches fixes.', 'Reviens lentement.']),
  V('Bûcheron (élastique)', 'Band Wood Chop', 'elastique', niv=1, rx=r'chop.*band|band.*chop|bûcheron.*élastique',
    steps=['Élastique accroché en hauteur ou en bas, tenu à deux mains.', 'Tire en diagonale vers la hanche ou l\'épaule opposée en tournant le buste.', 'Reviens lentement.']),
  V('Bûcheron (haltère)', 'Dumbbell Wood Chop', 'halteres', rx=r'(dumbbell|haltère).*chop|chop.*(dumbbell|haltère)',
    steps=['Haltère à deux mains au-dessus d\'une épaule.', 'Descends-le en diagonale vers le genou opposé.', 'Remonte en contrôle.']),
  V('Flexion latérale (kettlebell)', 'Kettlebell Side Bend', 'kettlebell', rx=r'side bend|flexion latérale|inclinaison latérale',
    steps=['Debout, kettlebell dans une main.', 'Penche-toi sur le côté de la kettlebell.', 'Remonte en contractant les obliques opposés.']),
  V('Flexion latérale (élastique)', 'Band Side Bend', 'elastique', niv=1, rx=r'side bend|flexion latérale',
    steps=['Debout sur l\'élastique, poignée dans une main.', 'Penche-toi à l\'opposé de l\'élastique.', 'Reviens lentement.']),
)

add('releve_jambes',
  V('Genoux aux coudes (suspendu)', 'Knees to Elbows', 'barre_traction', niv=3, rx=r'knees? to elbow|genoux aux coudes',
    steps=['Suspendu à la barre, bras tendus.', 'Monte les genoux jusqu\'à toucher les coudes.', 'Redescends en contrôle.']),
)

add('roue_abdo',
  V('Rollout aux anneaux', 'Ring Ab Rollout', 'anneaux', niv=3, rx=r'ring|anneau',
    steps=['À genoux, mains sur les anneaux bas, bras tendus.', 'Avance les bras devant toi en allongeant le corps.', 'Reviens en tirant avec les abdos.']),
)

add('mollet',
  V('Mollets assis (barre sur les genoux)', 'Barbell Seated Calf Raise', 'barre', rx=r'seated.*(barbell|barre)|(barbell|barre).*seated',
    steps=['Assis, avant des pieds sur une marche, barre posée sur les genoux avec un coussin.', 'Descends les talons au maximum.', 'Monte sur la pointe des pieds et tiens une seconde.']),
)

add('leg_curl',
  V('Leg curl nordique assisté (élastique)', 'Band-Assisted Nordic Curl', 'elastique', niv=2, prim=H, rx=r'nordic.*band|band.*nordic',
    steps=['À genoux, chevilles bloquées, élastique accroché devant toi passé sous la poitrine.', 'Penche-toi vers l\'avant lentement, corps droit.', 'Remonte en tirant avec les ischios, aidé par l\'élastique.']),
)

add('elev_lat',
  V('Élévation latérale unilatérale (haltère)', 'Single-Arm Dumbbell Lateral Raise', 'halteres', rx=r'(one|single).?arm|unilat',
    steps=['Debout, haltère dans une main, l\'autre sur un support.', 'Monte le bras sur le côté jusqu\'à hauteur d\'épaule.', 'Redescends lentement, puis change de bras.']),
  V('Élévation en Y (poulie)', 'Cable Y-Raise', 'poulie', prim=DL + TL, rx=r'\by.?raise|élévation en y',
    steps=['Entre deux poulies basses, câbles croisés devant toi.', 'Monte les bras en diagonale, en forme de Y.', 'Redescends lentement.']),
  V('Élévations 3 directions (haltères)', '3-Way Shoulder Raise', 'halteres', prim=DA + DL + DP, rx=r'[36].?way',
    steps=['Monte les haltères devant toi jusqu\'à hauteur d\'épaules.', 'Ouvre les bras sur les côtés, puis redescends.', 'Enchaîne avec une élévation buste penché vers l\'arrière.']),
)

add('rot_ext',
  V('Élévation en W (haltères)', 'Dumbbell W-Raise', 'halteres', prim=DP + TM + RC, rx=r'\bw.?raise|élévation en w',
    steps=['Buste penché ou allongé sur un banc incliné, haltères légers.', 'Monte les coudes pliés en forme de W en serrant le haut du dos.', 'Redescends lentement.']),
)

add('jete',
  V('Jeté debout (power jerk)', 'Power Jerk', 'barre', niv=3, rx=r'power jerk',
    steps=['Barre sur les épaules.', 'Petite flexion, poussée explosive, puis replonge légèrement sous la barre bras tendus.', 'Redresse-toi, barre au-dessus de la tête.']),
)

add('barre_front',
  V('Extension triceps au poids du corps (sur barre)', 'Bodyweight Triceps Extension', 'barre_traction', cat='calisthenie', niv=2,
    rx=r'bodyweight.*(triceps|tricep) extension|(triceps|tricep) bodyweight|extension des triceps au poids du corps',
    steps=['Mains sur une barre basse, corps gainé et penché vers l\'avant.', 'Plie les coudes pour amener le front sous la barre.', 'Tends les bras pour revenir.']),
  V('Extension triceps (sangles TRX)', 'Suspension Triceps Extension', 'trx', niv=2, rx=r'trx|suspension',
    steps=['Dos à l\'ancrage, poignées en main, bras tendus devant, corps penché.', 'Plie les coudes pour amener les mains vers le front.', 'Tends les bras pour revenir, coudes fixes.']),
)

add('curl',
  V('Curl au poids du corps (sous une barre)', 'Bodyweight Curl', 'barre_traction', cat='calisthenie', niv=2, rx=r'bodyweight curl|curl au poids du corps',
    steps=['Sous une barre basse, mains en supination, corps droit et penché en arrière.', 'Tire en pliant les coudes pour amener le front vers la barre.', 'Redescends lentement.']),
)

add('fente',
  V('Fente arrière (sangles TRX)', 'Suspension Reverse Lunge', 'trx', niv=1, rx=r'trx|suspension',
    steps=['Face à l\'ancrage, poignées en main.', 'Recule une jambe et descends le genou près du sol.', 'Remonte en t\'aidant un peu des bras.']),
)

add('planche_gainage',
  V('Pike aux sangles TRX', 'Suspension Pike', 'trx', niv=3, rx=r'pike.*(trx|suspension)|(trx|suspension).*pike',
    steps=['Pieds dans les sangles, en position de pompe bras tendus.', 'Monte les fesses vers le plafond, jambes tendues.', 'Redescends en contrôle en position de pompe.']),
  V('Gainage avec passage de kettlebell', 'Kettlebell Plank Pull-Through', 'kettlebell', niv=2, rx=r'plank pull',
    steps=['Position de pompe bras tendus, kettlebell à côté de toi.', 'Avec la main opposée, fais passer la kettlebell sous ton corps.', 'Alterne sans bouger les hanches.']),
  V('Posture du bateau (boat pose)', 'Boat Pose', 'corps', mt='time', niv=1, rx=r'boat|bateau',
    steps=['Assis, penche-toi en arrière, dos droit.', 'Lève les jambes pour former un V, bras tendus devant.', 'Tiens en respirant.']),
)

add('crunch',
  V('Toucher des orteils (toe touches)', 'Toe Touches', 'corps', niv=1, rx=r'toe touch(?!.*stretch)|toucher (des )?orteils',
    steps=['Allongé, jambes tendues vers le plafond.', 'Monte les mains vers les pieds en décollant les épaules.', 'Redescends lentement.']),
)

add('dead_bug',
  V('Le cent (Pilates)', 'The Hundred', 'corps', niv=2, mt='time', rx=r'hundred',
    steps=['Allongé, jambes levées, épaules décollées, bras tendus le long du corps.', 'Bats des bras de haut en bas, petits mouvements rapides.', 'Inspire sur 5 battements, expire sur 5, jusqu\'à 100.']),
)

add('slam',
  V('Lancer de médecine-ball au-dessus de la tête', 'Medicine Ball Overhead Throw', 'medecine_ball', rx=r'overhead throw',
    steps=['Ballon tenu à deux mains au-dessus de la tête.', 'Lance-le devant toi ou contre un mur en fléchissant le buste.', 'Rattrape-le et enchaîne.']),
)

add('etirement',
  V('Étirement du canapé (couch stretch)', 'Couch Stretch', 'corps', mt='time', prim=Q, sec=GM, rx=r'couch|canapé',
    steps=['Un genou au sol contre un mur, tibia remonté le long du mur.', 'Pose l\'autre pied devant et redresse le buste.', 'Tiens 30 secondes à 2 minutes, puis change.']),
  V('Étirement des biceps (contre un mur)', 'Biceps Stretch', 'corps', mt='time', prim=BI, sec=PEC + DA, rx=r'biceps? stretch|étirement des biceps',
    steps=['Paume contre un mur, bras tendu à hauteur d\'épaule.', 'Tourne doucement le corps à l\'opposé.', 'Tiens 20 à 40 secondes, puis change de bras.']),
  V('Posture du guerrier (yoga)', 'Warrior Pose', 'corps', mt='time', prim=Q + GM, sec=AD + DA, rx=r'warrior|guerrier',
    steps=['Grande fente, pied arrière à plat et tourné vers l\'extérieur.', 'Plie le genou avant au-dessus de la cheville, bras levés.', 'Tiens en respirant, puis change de côté.']),
  V('Chien tête en haut (yoga)', 'Upward-Facing Dog', 'corps', mt='time', prim=AB + PEC, sec=ER + DA, rx=r'upward.?facing|tête en haut',
    steps=['Allongé sur le ventre, mains sous les épaules.', 'Pousse pour monter la poitrine et décoller les cuisses du sol.', 'Tiens en respirant, épaules basses.']),
)

add('echauffement',
  V('Salutation au soleil', 'Sun Salutation', 'corps', mt='time', prim=H + ER, sec=CA + LAT + DA, rx=r'sun salut|salut(ation)? au soleil',
    steps=['Debout, monte les bras, puis penche-toi pour poser les mains au sol.', 'Recule en planche, descends, puis monte en cobra et en chien tête en bas.', 'Reviens debout et enchaîne en respirant.']),
)

add('sports_coll',
  V('Snowboard', 'Snowboarding', 'aucun', mt='time', lieux='D', rx=r'snowboard',
    steps=['Échauffe-toi 5 à 10 minutes avant de commencer.', 'Hydrate-toi régulièrement.', 'Note la durée de l\'activité pour la compter dans ta semaine.']),
)


# Mots des applis à reconnaître pour ces ajouts (comptage « présent dans X applis », privé)
for fid, extra in [('dev_couche', r'larsen|spoto|board press'), ('row_inverse', r'towel row|rowing à la serviette'),
                   ('elev_lat', r'[36].?way|élévation en y|\by.?raise'), ('rot_ext', r'\bw.?raise|élévation en w'),
                   ('curl', r'bodyweight curl|curl au poids du corps'), ('barre_front', r'(triceps|tricep) (bodyweight )?extension.*(bodyweight|trx|suspension)|bodyweight.*(triceps|tricep) extension|(trx|suspension).*(triceps|tricep)|extension des triceps (au poids du corps|trx)'),
                   ('releve_jambes', r'knees? to elbow|genoux aux coudes'), ('planche_gainage', r'pike.*(trx|suspension)|(trx|suspension).*pike|plank pull|boat pose|bateau'),
                   ('dead_bug', r'hundred'), ('slam', r'overhead throw'), ('sports_coll', r'snowboard'), ('echauffement', r'sun salut|salut(ation)? au soleil'),
                   ('crunch', r'toe touch(?!.*stretch)|toucher (des )?orteils'), ('etirement', r'couch|canapé|warrior|guerrier|upward.?facing')]:
  fam(fid)['rx'] = (fam(fid)['rx'] or '') + '|' + extra


# Ajouts relevés sur Fitbod (exercices les plus enregistrés par ses utilisateurs)
add('rowing_assis',
  V('Rowing unilatéral debout à la poulie (shotgun row)', 'Shotgun Row', 'poulie', rx=r'shotgun',
    steps=['Debout face à la poulie basse, poignée dans une main, bras tendu.', 'Tire la poignée vers la hanche en tournant légèrement le buste.', 'Reviens lentement, puis change de bras.']),
)
add('pont_fessier',
  V('Pont fessier sur Swiss ball', 'Stability Ball Hip Bridge', 'ballon', rx=r'(stability|swiss|exercise) ball.*(bridge|hip thrust|hip raise)|ballon',
    steps=['Allongé sur le dos, talons posés sur le ballon.', 'Monte les hanches en serrant les fessiers.', 'Redescends sans laisser rouler le ballon.']),
)
add('planche_gainage',
  V('Vacuum abdominal', 'Stomach Vacuum', 'corps', mt='time', niv=1, rx=r'vacuum',
    steps=['Debout ou à quatre pattes, vide tout l\'air de tes poumons.', 'Rentre le ventre au maximum, nombril vers la colonne.', 'Tiens 10 à 20 secondes en respirant doucement, puis relâche.']),
  V('Pike sur Swiss ball', 'Stability Ball Pike', 'ballon', niv=3, rx=r'pike.*(ball|swiss)|(ball|swiss).*pike',
    steps=['Position de pompe, tibias sur le ballon.', 'Monte les fesses vers le plafond en faisant rouler le ballon vers les pieds.', 'Redescends en contrôle.']),
  V('Genoux à la poitrine sur Swiss ball', 'Stability Ball Knee Tuck', 'ballon', niv=2, rx=r'(ball|swiss).*(pull.?in|tuck)|knee tuck',
    steps=['Position de pompe, tibias sur le ballon.', 'Ramène les genoux vers la poitrine en faisant rouler le ballon.', 'Tends les jambes pour revenir, hanches stables.']),
)
add('sdt_roumain',
  V('Soulevé de terre roumain (landmine)', 'Landmine Romanian Deadlift', 'landmine', rx=r'landmine',
    steps=['Debout face au bout de la barre landmine, tenu à deux mains.', 'Recule les hanches, dos plat, barre près des jambes.', 'Remonte en poussant les hanches vers l\'avant.']),
)
add('dev_couche',
  V('Développé Larsen (haltères)', 'Dumbbell Larsen Press', 'halteres', niv=3, rx=r'lars[eo]n',
    steps=['Allongé, jambes tendues, pieds posés loin devant, sans pousser avec les jambes.', 'Descends les haltères sur les côtés de la poitrine.', 'Pousse en gardant le corps gainé.']),
)
add('pompe',
  V('Pompes sur médecine-ball', 'Medicine Ball Push-Up', 'medecine_ball', niv=2, rx=r'medicine ball|médecine',
    steps=['Une main sur le ballon, l\'autre au sol, corps gainé.', 'Descends la poitrine près du sol.', 'Pousse pour remonter, puis change de main.']),
)


def vrx(nom, extra):
  for f in FAMILIES:
    for i, v in enumerate(f['variants']):
      if v[0] == nom:
        o = dict(v[3]); o['rx'] = (o.get('rx') or '') + '|' + extra; f['variants'][i] = (v[0], v[1], v[2], o); return
  raise KeyError(nom)


# Noms des applis mal reconnus jusque-là (comptage privé seulement)
for fid, extra in [('releve_jambes', r'leg pull.?in|pull.?in'), ('kickback', r'(dumbbell|cable|tricep|triceps|band).*kick.?back'),
                   ('elev_lat', r'shoulder raise|deltoid raise'), ('planche_gainage', r'side bridge|side plank|vacuum|(ball|swiss).*(pike|tuck|pull.?in)'),
                   ('rowing_assis', r'iso.?(lateral )?row|shotgun'), ('kickback_fess', r'hip extension'),
                   ('ext_tete', r'seated tricep(s)? press|tricep(s)? extension \((dumbbell|barbell|ez)|(single arm |standing )?dumbbell tricep(s)? extension|ez.?bar (overhead )?tricep(s)? extension'),
                   ('curl', r"^ 21'?s $"), ('pont_fessier', r'(stability|swiss|exercise) ball.*(bridge|hip)'), ('sdt_roumain', r'landmine.*(rdl|romanian)')]:
  fam(fid)['rx'] = (fam(fid)['rx'] or '') + '|' + extra
vrx('Relevé de jambes au sol', r'^ (flat |vertical |lying )?leg raises? $|leg pull.?in')
vrx('Gainage latéral', r'side bridge')
vrx('Gainage avec passage de kettlebell', r'plank.*pull.?through')
vrx('Développé Larsen (barre)', r'larson')


# Ajouts relevés dans les programmes Boostcamp
add('curl_pupitre',
  V('Curl pupitre (barre droite)', 'Barbell Preacher Curl', 'barre', niv=1, rx=r'barbell|\(barre\)|barre droite',
    steps=['Aisselles calées en haut du pupitre, barre droite en supination.', 'Monte la barre en gardant les bras collés au pupitre.', 'Redescends lentement presque jusqu\'aux bras tendus.']),
)
add('ext_tete',
  V('Extension au-dessus de la tête (barre)', 'Barbell Overhead Triceps Extension', 'barre', rx=r'barbell|\(barre\)',
    steps=['Assis ou debout, barre au-dessus de la tête, prise serrée.', 'Descends la barre derrière la tête en pliant seulement les coudes.', 'Tends les bras, coudes vers l\'avant.']),
)
add('leg_ext',
  V('Extension terminale du genou (élastique)', 'Terminal Knee Extension', 'elastique', niv=1, mt='r', rx=r'terminal knee|\btke\b',
    steps=['Élastique accroché devant toi, passé derrière le genou.', 'Genou légèrement plié, tends-le complètement contre l\'élastique.', 'Relâche lentement.']),
)

for fid, extra in [('rowing_halteres', r'row.*\((dumbbell|kettlebell)|chest.?supported row|single.?arm row(?!.*(cable|machine))|one.?arm row(?!.*(cable|machine))'),
                   ('rowing_assis', r'chest.?supported row.*machine|row.*\((cable|machine)\)'), ('cou', r'neck curl|neck work'),
                   ('planche_gainage', r'arch hold'), ('row_inverse', r'between chairs|bodyweight row'),
                   ('etirement', r'downward.?dog|down dog|up dog'), ('curl', r'bayesian|bayésien'), ('ecarte', r'chest fly')]:
  fam(fid)['rx'] = (fam(fid)['rx'] or '') + '|' + extra
vrx('Leg curl couché (machine)', r'^ (leg|hamstring) curls? $|^ (leg|hamstring) curl \(machine\) $')
vrx('Rowing poitrine appuyée sur banc incliné (haltères)', r'chest.?supported row( \(dumbbell\))? $')
vrx('Rowing assis (machine guidée, poitrine appuyée)', r'chest.?supported row \(machine')
vrx('Rowing penché deux bras (haltères)', r'bent.?over row \(dumbbell')
vrx('Écarté à la poulie vis-à-vis (poulies à mi-hauteur)', r'chest fly \(cable\)|standing (cable )?chest fly|crossover fly')
vrx('Russian twist lesté (disque ou médecine-ball)', r'russian twist \((dumbbell|kettlebell|weighted|plate)')
vrx('Oiseau couché sur banc incliné (haltères)', r'prone')
vrx('Flexion du cou couché (lestée)', r'neck curl')
vrx('Relevé de jambes suspendu lesté', r'hanging leg raise \(dumbbell')
vrx('Rowing inversé sous une table', r'between chairs|^ bodyweight row $')
vrx('Arch hold (superman tenu)', r'arch hold')


# Autres ajouts présents dans 4 applis (Lyfta, Jefit, Fitbod, Boostcamp, Liftosaur, StrengthLog)
add('elev_front',
  V('Iron cross (haltères)', 'Dumbbell Iron Cross', 'halteres', prim=DA + DL, niv=2, rx=r'iron cross(?! stretch)',
    steps=['Debout, haltères légers devant les cuisses.', 'Monte les bras devant toi à hauteur d\'épaules, puis ouvre-les sur les côtés.', 'Redescends lentement par les côtés.']),
)
add('jete',
  V('Jeté (kettlebell, un bras)', 'Single-Arm Kettlebell Jerk', 'kettlebell', niv=3, rx=r'(kettlebell|one.?arm|single.?arm).*jerk|jerk.*kettlebell',
    steps=['Kettlebell en rack contre l\'épaule.', 'Petite flexion, poussée explosive, puis replonge sous la kettlebell bras tendu.', 'Redresse-toi, bras verrouillé au-dessus de la tête.']),
)
add('good_morning',
  V('Good morning (machine)', 'Machine Good Morning', 'machine', niv=1, rx=r'machine|lever',
    steps=['Assis dans la machine, coussin calé sur le haut du dos.', 'Penche le buste vers l\'avant, dos plat.', 'Remonte en contractant le bas du dos et les fessiers.']),
  V('Good morning (kettlebell)', 'Kettlebell Good Morning', 'kettlebell', niv=1, rx=r'kettlebell',
    steps=['Kettlebell tenue contre la poitrine, genoux souples.', 'Penche le buste en reculant les hanches, dos plat.', 'Remonte en poussant les hanches vers l\'avant.']),
)
fam('slam')['rx'] += r'|chest pass'
fam('etirement')['rx'] += r'|piriformis|figure.?(4|four)|pigeon'
fam('pont_fessier')['rx'] += r'|single.?leg (glute )?bridge|^ bridge $'
vrx('Natation crawl', r'^ swim $')
vrx('Étirement des fessiers (figure 4 / pigeon)', r'piriformis|figure four')
