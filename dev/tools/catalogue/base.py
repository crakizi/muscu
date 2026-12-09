# Catalogue d'exercices de l'app (fiches sans image) — briques communes.
# Une FAMILLE = un mouvement de base (ex. « Développé couché ») avec ses consignes ;
# chaque VARIANTE = une fiche (matériel, angle, prise, position…), qui hérite de la famille.
import re, unicodedata

# Muscles de l'app (MUSCLES de dev/src/data.js)
PEC = ['pec_mid']; PECH = ['pec_up']; PECS = ['pec_mid', 'pec_up']
DA = ['delt_ant']; DL = ['delt_lat']; DP = ['delt_post']; RC = ['rot_cuff']
BI = ['biceps_long', 'biceps_short']; BRA = ['brachialis']; BRR = ['brachioradialis']; FA = ['forearm']
TRL = ['triceps_long']; TRM = ['triceps_latmed']; TRI = ['triceps_long', 'triceps_latmed']
LAT = ['lats']; TER = ['teres']; TU = ['traps_up']; TM = ['traps_mid']; TL = ['traps_low']; ER = ['erectors']
AB = ['abs']; OB = ['obliques']; GM = ['glutes_max']; GMED = ['glutes_med']; Q = ['quads']; H = ['hamstrings']
AD = ['adductors']; CA = ['calves']

# Matériel : code → (libellé, pastille de l'app, lieux par défaut)
EQ = {
  'barre': ('Barre', 'barre', 'S'), 'barre_ez': ('Barre EZ', 'barre', 'S'), 'trap_bar': ('Trap bar', 'barre', 'S'),
  'landmine': ('Landmine', 'barre', 'S'), 'safety_bar': ('Safety bar', 'barre', 'S'),
  'halteres': ('Haltères', 'halteres', 'SM'), 'kettlebell': ('Kettlebell', 'halteres', 'SM'),
  'disque': ('Disque', 'autre', 'SM'), 'medecine_ball': ('Médecine-ball', 'autre', 'SM'), 'slam_ball': ('Slam ball', 'autre', 'S'),
  'machine': ('Machine guidée', 'machine', 'S'), 'machine_libre': ('Machine à disques', 'machine', 'S'),
  'smith': ('Smith machine', 'machine', 'S'), 'poulie': ('Poulie', 'poulie', 'S'),
  'elastique': ('Élastique', 'autre', 'SMD'), 'corps': ('Poids du corps', 'corps', 'SMD'),
  'lest': ('Lest (ceinture, gilet)', 'corps', 'S'), 'assiste': ('Machine d\'assistance', 'machine', 'S'),
  'trx': ('Sangles (TRX)', 'corps', 'SMD'), 'anneaux': ('Anneaux', 'corps', 'SMD'), 'barre_traction': ('Barre de traction', 'corps', 'SMD'),
  'paralleles': ('Barres parallèles', 'corps', 'SD'), 'ballon': ('Swiss ball', 'autre', 'SM'), 'bosu': ('Bosu', 'autre', 'S'),
  'ab_wheel': ('Roue abdominale', 'autre', 'SM'), 'banc': ('Banc', 'corps', 'SM'), 'box': ('Box / step', 'autre', 'SM'),
  'corde_ondul': ('Corde ondulatoire', 'autre', 'S'), 'sled': ('Traîneau', 'autre', 'S'), 'corde_sauter': ('Corde à sauter', 'autre', 'SMD'),
  'tapis': ('Tapis de course', 'machine', 'S'), 'velo': ('Vélo', 'machine', 'SMD'), 'rameur': ('Rameur', 'machine', 'S'),
  'elliptique': ('Elliptique', 'machine', 'S'), 'stepper': ('Stepper / escalier', 'machine', 'S'), 'ski_erg': ('SkiErg', 'machine', 'S'),
  'air_bike': ('Vélo à air (Assault bike)', 'machine', 'S'), 'sac_frappe': ('Sac de frappe', 'autre', 'SM'),
  'aucun': ('Aucun', 'corps', 'SMD'), 'piscine': ('Piscine', 'autre', 'D'), 'yoke': ('Yoke / log / pierre', 'autre', 'S'),
  'step': ('Step', 'autre', 'SM'), 'chaise': ('Chaise', 'corps', 'M'), 'serviette': ('Serviette', 'corps', 'M'),
}

# Catégories du catalogue (demandées par Vuthy le 09/12) → « genre » de l'app
CAT = {'muscu': 'muscu', 'calisthenie': 'calisthenie', 'halterophilie': 'halterophilie', 'cardio': 'cardio',
       'aerobic': 'aerobic', 'strongman': 'strongman', 'mobilite': 'etirement'}

FAMILIES = []


def slug(s):
  s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
  return re.sub(r'^_|_$', '', re.sub(r'[^a-z0-9]+', '_', s))


def F(fid, nom, en, cat, groupe, prim, sec, steps, erreur, variants, mt='wr', niv=2, rx=None, lieux=None):
  """Ajoute une famille. variants : [(nom FR, nom EN, matériel, {options})]."""
  FAMILIES.append(dict(id=fid, nom=nom, en=en, cat=cat, groupe=groupe, prim=prim, sec=sec, steps=steps,
                       erreur=erreur, variants=variants, mt=mt, niv=niv, rx=rx, lieux=lieux))


def V(nom, en, eq, **o):
  return (nom, en, eq, o)


# Les 7 catégories validées par Vuthy le 09/12 (pensées pour les programmes) ; « À la maison » reste un filtre (lieux).
# Le champ « categorie » d'avant reste (sous-catégorie, sert au « genre » de l'app) ; « rubrique » = la catégorie affichée.
RUBRIQUES = {'muscu': 'Musculation', 'halterophilie': 'Haltérophilie', 'calisthenie': 'Calisthénie / poids du corps',
             'cardio': 'Cardio', 'hiit': 'HIIT / circuit', 'mobilite': 'Mobilité', 'sports': 'Sports'}
_HIIT_FAM = {'Burpees', 'Mountain climbers', 'Montées de genoux et talons-fesses', 'Sauts (pliométrie)', 'Exercices HIIT au poids du corps',
             'Jumping jacks', 'Boxe et sports de combat', 'Corde ondulatoire', 'Thruster', 'Lancers et slams', 'Épaulé-développé (corps entier)',
             'Calisthénie : mouvements de base', 'Fentes', 'Mollets', 'Gainage', 'Épreuves strongman'}


def rubrique(categorie, famille, nom=''):
  """catégorie fine (s1…s8) + famille → une des 7 rubriques"""
  if famille == 'Sports et activités' and categorie != 'mobilite' and nom not in ('Danse',): return 'sports'
  if categorie in ('muscu', 'strongman'):
    return 'hiit' if famille in ('Thruster', 'Lancers et slams') else 'muscu'
  if categorie in ('halterophilie', 'calisthenie', 'mobilite'): return categorie
  if categorie == 'cardio': return 'hiit' if famille in ('Boxe et sports de combat', 'Corde ondulatoire') else 'cardio'
  if categorie == 'aerobic': return 'hiit' if famille in _HIIT_FAM else 'cardio'
  return 'muscu'
