# Ajouts du 09/12 (maison, HIIT, mobilité, yoga, prévention) : exercices vus dans au moins 2 applis
# maison / HIIT / yoga (relevé sur leurs pages publiques) et absents du catalogue. Chaque ajout est rangé
# dans sa famille ; les postures de yoga ont leur propre famille. Importé dans build.py
# après s8_ajouts (fiches complètes dans s9_lot_9.py).
# Écarté car déjà présent : pince assise = « Étirement des ischios (assis ou debout) ».
from base import FAMILIES, F, V, PEC, PECS, PECH, DA, DL, DP, RC, BI, BRA, BRR, FA, TRI, TRL, TRM, LAT, TER, TU, TM, TL, ER, AB, OB, GM, GMED, Q, H, AD, CA


def fam(fid):
  return next(f for f in FAMILIES if f['id'] == fid)


def add(fid, *variants):
  fam(fid)['variants'].extend(variants)


# ───────────────────────── HIIT / CIRCUIT ─────────────────────────
add('hiit_divers',
  V('Sauts de grenouille en planche (pieds vers les mains)', 'Plank Frog Jumps', 'corps', mt='r', niv=2, prim=Q + GM + AB, sec=DA + CA,
    rx=r'plank frog|frogger|burpee frog',
    steps=['En planche bras tendus, mains sous les épaules.', 'Saute pour poser les pieds à l\'extérieur des mains, hanches basses.',
           'Relève un peu la poitrine, puis ressaute en arrière en planche.']),
)
add('fente',
  V('Fente arrière + montée de genou (poids du corps)', 'Reverse Lunge to Knee Drive', 'corps', mt='r', niv=1, cat='aerobic',
    prim=Q + GM, sec=AB + GMED + CA, rx=r'lunge.*(knee drive|high knee)|reverse lunge to knee',
    steps=['Debout, recule une jambe en fente, genou arrière près du sol.', 'Pousse sur le pied avant pour te relever.',
           'Monte le genou arrière devant toi jusqu\'à la hanche, sans poser le pied.', 'Enchaîne la fente suivante du même côté, puis change.']),
)

# ───────────────────────── À LA MAISON, POIDS DU CORPS (rubrique calisthénie) ─────────────────────────
add('fente',
  V('Fentes croisées au poids du corps (curtsy)', 'Bodyweight Curtsy Lunge', 'corps', mt='r', niv=1, cat='calisthenie',
    prim=GM + GMED + Q, sec=AD, rx=r'curtsy(?!.*(dumbbell|haltère))|fente croisée',
    steps=['Debout, pieds écartés de la largeur des hanches, mains sur les hanches.', 'Croise une jambe en arrière, en diagonale derrière l\'autre.',
           'Descends jusqu\'à ce que le genou arrière frôle le sol.', 'Remonte en poussant sur le pied avant, puis change de côté.']),
)
add('squat',
  V('Squat assis sur chaise (poids du corps, débutant)', 'Bodyweight Chair Squat', 'corps', mt='r', niv=1, cat='calisthenie', lieux='SM',
    prim=Q + GM, sec=AD + AB, rx=r'chair squat|squat (sur|assis sur) (une )?chaise|bodyweight box squat',
    steps=['Debout devant une chaise stable, pieds écartés de la largeur des épaules.', 'Recule les fesses et descends jusqu\'à t\'asseoir sur le bord.',
           'Remonte en poussant le sol, sans élan du buste.']),
  V('Squat sumo au poids du corps', 'Bodyweight Sumo Squat', 'corps', mt='r', niv=1, cat='calisthenie',
    prim=Q + GM + AD, sec=AB, rx=r'sumo squat(?!.*(dumbbell|kettlebell|barbell))|squat sumo(?! \()',
    steps=['Pieds très écartés, pointes tournées vers l\'extérieur.', 'Descends droit vers le bas, genoux dans l\'axe des pieds.',
           'Remonte en serrant les fessiers en haut.']),
  V('Squat pulsé au poids du corps (petits rebonds en bas)', 'Bodyweight Pulse Squat', 'corps', mt='r', niv=1, cat='calisthenie',
    prim=Q + GM, sec=AD + AB, rx=r'pulse squat(?!.*dumbbell)|squat puls',
    steps=['Descends en squat, cuisses presque parallèles au sol.', 'Remonte de quelques centimètres puis redescends, sans te relever.',
           'Enchaîne les petits rebonds, puis remonte complètement à la fin de la série.']),
)
add('planche_gainage',
  V('Gainage latéral avec descente de hanche (hip dips)', 'Side Plank Hip Dips', 'corps', mt='r', niv=1, cat='calisthenie',
    prim=OB, sec=AB + GMED, rx=r'side plank hip dip|hip dips',
    steps=['En gainage latéral sur l\'avant-bras, coude sous l\'épaule.', 'Laisse descendre la hanche vers le sol sans la poser.',
           'Remonte la hanche plus haut que la ligne du corps.', 'Fais toute la série, puis change de côté.']),
)
add('crunch',
  V('Crunch complet (genoux et buste se rejoignent)', 'Double Crunch', 'corps', mt='r', niv=1, cat='calisthenie',
    prim=AB, sec=OB, rx=r'double crunch|full.?body crunch|crunch complet',
    steps=['Allongé sur le dos, genoux pliés en l\'air, mains près des tempes.', 'Enroule le buste et ramène les genoux vers la poitrine en même temps.',
           'Rejoins-toi au milieu, puis redescends lentement sans poser les pieds.']),
)

# ───────────────────────── MOBILITÉ / ÉTIREMENTS ─────────────────────────
add('echauffement',
  V('Cercles de poignets', 'Wrist Circles', 'corps', mt='r', niv=1, prim=FA, rx=r'wrist circle|cercles? de poignet|rotation.*poignet',
    steps=['Doigts croisés ou poings fermés, avant-bras devant toi.', 'Fais de grands cercles avec les poignets, lentement.',
           'Change de sens après 10 tours.']),
  V('Squat-to-stand (mains sous les pieds)', 'Squat to Stand', 'corps', mt='r', niv=1, prim=H + AD, sec=Q + ER,
    rx=r'squat.?to.?stand',
    steps=['Debout, penche-toi et attrape le dessous de tes orteils, genoux pliés.', 'Descends les fesses en squat, coudes à l\'intérieur des genoux.',
           'Lève la poitrine, puis tends les jambes en gardant les mains aux pieds.', 'Redescends en squat et répète.']),
)
add('etirement',
  V('Étirement de la grenouille (adducteurs, à quatre pattes)', 'Frog Stretch', 'corps', mt='time', niv=1, prim=AD, sec=GM,
    rx=r'frog (stretch|pose)|grenouille.*(étir|posture)|adductor rock',
    steps=['À quatre pattes, écarte les genoux le plus possible, chevilles dans l\'axe des genoux.', 'Descends sur les avant-bras.',
           'Recule doucement les fesses vers les talons jusqu\'à sentir l\'intérieur des cuisses.', 'Tiens en respirant, puis reviens lentement.']),
  V('Écart facial assis (straddle, adducteurs)', 'Seated Straddle Stretch', 'corps', mt='time', niv=1, prim=AD + H, sec=ER,
    rx=r'straddle (stretch|fold)|wide.?legged (forward )?fold|écart facial',
    steps=['Assis, jambes tendues écartées en V, pointes de pieds vers le plafond.', 'Grandis-toi, puis penche le buste vers l\'avant, dos long.',
           'Pose les mains devant toi et tiens en respirant.']),
)

# ───────────────────────── YOGA : POSTURES ─────────────────────────
# Nouvelle famille (décision de Vuthy du 09/12, « tout dans Yoga ») : on y a déplacé les postures déjà au catalogue
# (enfant, chien tête en bas, cobra de s7 ; guerrier, chien tête en haut de s8), sans changer leur nom ni leur id d'app.
# Le guerrier est séparé en I et II (décision du 09/12) : le II garde l'id d'app de l'ancienne « Posture du guerrier (yoga) ».
# La salutation au soleil reste dans « Échauffement articulaire » (c'est un enchaînement, pas une posture).
F('yoga', 'Postures de yoga', 'Yoga Poses', 'mobilite', 'Corps entier', [], [],
  ['Entre dans la posture lentement, sans forcer.',
   'Respire calmement par le nez pendant toute la tenue.',
   'Tiens 5 respirations, puis change de côté si besoin.'],
  'Bloquer sa respiration ou forcer pour aller plus loin.',
  [V('Posture de l\'enfant', 'Child\'s Pose', 'corps', mt='time', niv=1, prim=ER + LAT, rx=r'child|enfant'),
   V('Chien tête en bas', 'Downward Dog', 'corps', mt='time', niv=1, prim=H + CA + LAT, rx=r'downward|chien tête'),
   V('Cobra', 'Cobra Stretch', 'corps', mt='time', niv=1, prim=AB, rx=r'cobra'),
   V('Posture du guerrier II (yoga)', 'Warrior II', 'corps', mt='time', prim=Q + GM, sec=AD + DA, id='posture_du_guerrier_yoga',
     rx=r'warrior(?! (1|i|3|iii)\b)|guerrier(?! (1|i|3|iii)\b)',
     steps=['Grande fente, pied arrière à plat et tourné vers l\'extérieur, hanches ouvertes sur le côté.',
            'Plie le genou avant au-dessus de la cheville.',
            'Tends les bras à l\'horizontale, buste de côté, regard au-dessus de la main avant.',
            'Tiens en respirant, puis change de côté.']),
   V('Posture du guerrier I (yoga)', 'Warrior I', 'corps', mt='time', prim=Q + GM, sec=AD + DA + ER,
     rx=r'warrior (1|i)\b|guerrier (1|i)\b|virabhadrasana (1|i)\b',
     steps=['Grande fente, pied arrière à plat, légèrement tourné vers l\'extérieur.',
            'Tourne les hanches et le buste face à l\'avant.',
            'Plie le genou avant au-dessus de la cheville et lève les bras au-dessus de la tête.',
            'Tiens en respirant, puis change de côté.']),
   V('Chien tête en haut (yoga)', 'Upward-Facing Dog', 'corps', mt='time', prim=AB + PEC, sec=ER + DA, rx=r'upward.?facing|tête en haut',
     steps=['Allongé sur le ventre, mains sous les épaules.', 'Pousse pour monter la poitrine et décoller les cuisses du sol.', 'Tiens en respirant, épaules basses.']),
   V('Posture de l\'arbre (yoga, équilibre)', 'Tree Pose', 'corps', prim=GMED + CA, sec=AB + AD, rx=r'tree pose|vrksasana|arbre',
     steps=['Debout, poids du corps sur un pied.', 'Pose la plante de l\'autre pied sur l\'intérieur du mollet ou de la cuisse, jamais sur le genou.',
            'Mains jointes devant la poitrine ou bras levés, regard fixé sur un point.']),
   V('Posture de la chaise (yoga)', 'Chair Pose', 'corps', prim=Q + GM, sec=DA + ER + AB, rx=r'chair pose|utkatasana|posture de la chaise',
     steps=['Debout, pieds joints ou écartés de la largeur des hanches.', 'Plie les genoux et recule les fesses comme pour t\'asseoir.',
            'Lève les bras dans le prolongement du buste et tiens.']),
   V('Posture du triangle (yoga)', 'Triangle Pose', 'corps', prim=H + OB + AD, sec=GMED, rx=r'triangle|trikonasana',
     steps=['Jambes tendues, très écartées, pied avant tourné vers l\'avant.', 'Bras à l\'horizontale, allonge le buste au-dessus de la jambe avant.',
            'Pose la main avant sur le tibia ou la cheville, l\'autre bras vers le plafond.']),
   V('Posture du guerrier III (yoga, équilibre)', 'Warrior III', 'corps', niv=2, prim=GM + H, sec=ER + AB + GMED,
     rx=r'warrior (3|iii)|guerrier (3|iii)|virabhadrasana (3|iii)',
     steps=['Debout sur une jambe, bascule le buste vers l\'avant.', 'Monte la jambe arrière tendue jusqu\'à l\'horizontale.',
            'Bras tendus devant ou le long du corps : tout le corps forme un T.']),
   V('Chandelle sur les épaules (yoga, posture inversée)', 'Shoulder Stand', 'corps', niv=2, prim=AB + ER, sec=TU + TRI,
     rx=r'shoulder ?stand|sarvangasana|chandelle',
     steps=['Allongé sur le dos, bras le long du corps.', 'Monte les jambes, puis les hanches, mains dans le bas du dos.',
            'Tends les jambes vers le plafond, poids sur les épaules et non sur la nuque.', 'Redescends vertèbre par vertèbre.']),
   V('Posture de la demi-lune (yoga, équilibre)', 'Half Moon Pose', 'corps', niv=2, prim=GMED + OB, sec=H + AB,
     rx=r'half moon|ardha chandrasana|demi.lune',
     steps=['Depuis le triangle, plie la jambe avant et pose la main un peu devant le pied.', 'Tends la jambe d\'appui et monte l\'autre jambe à l\'horizontale.',
            'Ouvre le buste sur le côté, bras du dessus vers le plafond.']),
   V('Flexion avant debout (yoga)', 'Standing Forward Fold', 'corps', prim=H + ER, sec=CA, rx=r'forward fold|uttanasana|flexion avant debout',
     steps=['Debout, pieds écartés de la largeur des hanches.', 'Penche le buste vers l\'avant en pliant au niveau des hanches.',
            'Laisse pendre la tête et les bras, genoux souples, et tiens.']),
   V('Posture de l\'aigle (yoga)', 'Eagle Pose', 'corps', niv=2, prim=GMED + Q + DP, sec=AD + TM, rx=r'eagle|garudasana|aigle',
     steps=['Debout, genoux pliés, croise une cuisse par-dessus l\'autre.', 'Croise les bras devant toi, coudes l\'un sur l\'autre, paumes qui se touchent.',
            'Descends un peu plus et lève les coudes à hauteur d\'épaules.']),
   V('Posture du croissant (yoga, fente bras levés)', 'Crescent Lunge', 'corps', prim=Q + GM, sec=AD + AB + DA,
     rx=r'crescent|low lunge|anjaneyasana|croissant',
     steps=['Grande fente, genou avant au-dessus de la cheville, talon arrière décollé.', 'Descends le bassin vers le sol, buste droit.',
            'Lève les bras au-dessus de la tête et tiens.', 'Version plus facile : pose le genou arrière au sol.']),
   V('Torsion assise (yoga)', 'Seated Spinal Twist', 'corps', prim=OB + ER, sec=GM, rx=r'seated (spinal )?twist|matsyendrasana|marichyasana|torsion assise',
     steps=['Assis, une jambe tendue, l\'autre pied posé à l\'extérieur du genou.', 'Grandis-toi en inspirant.',
            'Tourne le buste vers la jambe pliée, coude contre le genou, et tiens.']),
   V('Posture de l\'arc (yoga)', 'Bow Pose', 'corps', niv=2, prim=ER + GM, sec=Q + DA + PEC, rx=r'bow pose|dhanurasana|posture de l.arc',
     steps=['Allongé sur le ventre, plie les genoux.', 'Attrape tes chevilles avec les mains.',
            'Pousse les pieds vers l\'arrière pour décoller la poitrine et les cuisses, et tiens.'])],
  mt='time', niv=1, rx=r'pose|asana|posture|yoga|child|enfant|downward|chien tête|cobra|warrior|guerrier|upward.?facing|tree|arbre|chair|chaise|'
                     r'triangle|shoulder ?stand|chandelle|half moon|demi.lune|forward fold|flexion avant|eagle|aigle|crescent|low lunge|croissant|twist|torsion|bow')

# ───────────────────────── PRÉVENTION DES BLESSURES ─────────────────────────
add('echauffement',
  V('Anges inversés à plat ventre (épaules)', 'Prone Reverse Snow Angels', 'corps', mt='r', niv=1, prim=TL + TM + DP, sec=RC + ER,
    rx=r'reverse snow angel|floor angel|anges? invers',
    steps=['Allongé sur le ventre, front près du sol, bras le long du corps paumes vers le sol.', 'Décolle un peu les bras du sol.',
           'Fais-les glisser en arc de cercle jusqu\'au-dessus de la tête, sans toucher le sol.', 'Reviens lentement le long du corps.']),
  V('Genou au mur (mobilité de cheville)', 'Knee-to-Wall Ankle Mobilization', 'corps', mt='r', niv=1, prim=CA,
    rx=r'knee.?to.?wall|ankle mobili|genou au mur',
    steps=['Face à un mur, un pied devant, à quelques centimètres du mur.', 'Avance le genou pour toucher le mur, talon bien posé au sol.',
           'Reviens, puis éloigne un peu le pied à chaque série.']),
  V('Équilibre sur une jambe (cheville et genou)', 'Single-Leg Balance', 'corps', mt='time', niv=1, prim=CA + GMED, sec=AB + Q,
    rx=r'single.?leg (stance|balance)|équilibre sur une jambe|unipodal',
    steps=['Debout sur un pied, genou légèrement fléchi.', 'Garde le bassin à l\'horizontale et le regard devant toi.',
           'Tiens 30 secondes, puis change de jambe.', 'Plus dur : ferme les yeux ou tiens-toi sur un coussin.']),
)
