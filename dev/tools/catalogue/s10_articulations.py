# Charge des articulations de chaque fiche (09/12/2026, cahier 2026-12-09-remplacer-conseille-douleurs-design.md § 4.2).
# Sert au badge « conseillé » (jamais un exercice qui charge une zone douloureuse), à la ligne ⚠ de la séance, à « On évite /
# On privilégie » et à « Articulations sollicitées » de la fiche. De 0 (rien) à 3 (beaucoup), par zone :
#   n cou · e épaule · c coude · p poignet · h haut du dos · b bas du dos · a hanche · g genou · k cheville
# Calcul comme les étapes (s0_*) : une charge par famille, puis des règles de matériel et de nom, puis les exceptions (ART_ID).
# Ce n'est pas un avis médical : une estimation prudente pour trier, relue sur les cas limites ; « peut charger », jamais « dangereux ».
import re

ZONES = 'necphbagk'

# charge de la famille (matériel « de base » de la famille : la barre pour les développés, le poids du corps pour les pompes…)
ART_FAM = {
  # pectoraux
  'dev_couche': 'e3c2p1', 'floor_press': 'e2c2p1', 'dev_incline': 'e3c2p1', 'dev_decline': 'e2c2p1', 'chest_press': 'e1c1',
  'ecarte': 'e2c1', 'pompe': 'e1c1p2', 'dips_pecs': 'e3c2p1', 'pullover': 'e2c1', 'svend': 'e1c1p1',
  # dos
  'traction': 'e2c2p1', 'muscle_up': 'e3c3p2', 'tirage_vert': 'e1c1',  # épaule 1 : le tirage vertical charge peu l'épaule (Vuthy, 09/12) ; derrière la nuque : 3 (règle plus bas)
  'pulldown_bt': 'e1c1', 'rowing_barre': 'e1c1h1b2',
  'rowing_halteres': 'e1c1b1', 't_bar': 'e1c1h1b2', 'rowing_assis': 'e1c1b1', 'row_inverse': 'e1c1', 'souleve_terre': 'p1h1b3a2g2',
  'sdt_roumain': 'b2a2g1', 'good_morning': 'b3a2', 'hyperext': 'b2a1', 'shrug': 'n1e1p1h1',
  # épaules
  'rowing_menton': 'e3c1p2', 'dev_militaire': 'e3c2p1b1', 'pike_pushup': 'e3c1p2', 'elev_lat': 'e2', 'elev_front': 'e2',
  'oiseau': 'e1h1', 'face_pull': 'e1h1', 'rot_ext': 'e1',
  # bras
  'curl': 'c2p1', 'curl_incline': 'e1c2p1', 'curl_pupitre': 'c3p1', 'curl_marteau': 'c2p1', 'curl_concentration': 'c2p1',
  'curl_inverse': 'c2p2', 'barre_front': 'e1c3p1', 'ext_tete': 'e2c3', 'pushdown': 'c2p1', 'kickback': 'e1c1',
  'curl_poignet': 'c1p3', 'prise': 'e1c1p2', 'curl_divers': 'c2p1',
  # jambes
  'squat': 'b2a2g3k1', 'hack_squat': 'b1a1g3', 'presse': 'b1a2g2', 'fente': 'b1a2g2k1', 'fente_bulgare': 'a2g2k1',
  'step_up': 'a1g2k1', 'leg_ext': 'g2', 'leg_curl': 'g1', 'hip_thrust': 'b1a2g1', 'pont_fessier': 'b1a1',
  'kickback_fess': 'b1a1', 'abduction': 'a1', 'adduction': 'a1', 'mollet': 'b1k2', 'tibia': 'k1', 'glute_machine': 'b1a1',
  'squat_divers': 'b1a1g2',
  # abdos
  'crunch': 'n1b1', 'sit_up': 'n1b2a1', 'releve_jambes': 'e1p1b1a1', 'planche_gainage': 'e1p1b1', 'roue_abdo': 'e2p1b2',
  'rotation_tronc': 'b2', 'dead_bug': '', 'dragon_flag': 'n1e1b2', 'l_sit': 'e1c1p2', 'abdos_machines': 'b1',
  'mountain_climber': 'e1p2a1',
  # corps entier, kettlebell, strongman
  'swing': 'b2a2g1', 'turkish': 'e2p1b1a1g1', 'thruster': 'e2c1p1b2a1g2', 'clean_press': 'e2c1p2b2a1g1', 'slam': 'e1b1a1',
  'farmer': 'p2h1b1g1k1', 'sled': 'b1a1g2k1', 'strongman': 'e2b3a2g2', 'kettlebell_divers': 'p1b1a1',
  # calisthénie
  'front_lever': 'e2c1b1', 'back_lever': 'e3c2', 'planche_cali': 'e3c2p3', 'handstand': 'n1e2p3', 'human_flag': 'e3c2p2',
  'cali_divers': 'e1c1p1',
  # haltérophilie
  'arrache': 'e3c1p2b2a2g2', 'epaule': 'e1c2p3b2a2g2', 'jete': 'e3c2p2b1g2', 'halte_assist': 'e2p1b2g2',
  # cardio, aérobic, sports
  'course': 'b1a1g2k2', 'marche': 'g1k1', 'velo': 'g1', 'rameur': 'c1b2g1', 'elliptique': 'g1', 'escalier': 'g2k1',
  'ski_erg': 'e1c1b1', 'corde_sauter': 'g1k2', 'natation': 'n1e2', 'battle_rope': 'e2c1', 'boxe': 'e1p1',
  'sports_coll': 'a1g2k2', 'jumping_jack': 'e1g1k2', 'burpee': 'e1p2b1g2', 'genoux_hauts': 'a1g1k1', 'sauts': 'a1g3k2',
  'step_aero': 'g1k1', 'hiit_divers': 'p1g1k1',
  # cou, échauffement, étirements : rien de chargé
  'cou': 'n2', 'echauffement': '', 'etirement': '',
  # postures de yoga (catalogue du 09/12 soir) : appui sur les mains (chien tête en bas / en haut), jambes fléchies (guerriers, chaise) : un peu
  'yoga': 'e1p1g1',
}

# développés et dips : le matériel change la charge de l'épaule (haltères, machines, poulie : trajet plus libre ou guidé)
PRESS = {'dev_couche', 'dev_incline', 'dev_decline', 'floor_press', 'dev_militaire', 'dips_pecs'}
PRESS_EQ = {'halteres': -1, 'kettlebell': -1, 'smith': -1, 'machine': -1, 'machine_libre': -1, 'poulie': -1, 'elastique': -2, 'landmine': -1}
# squats et soulevés : le bas du dos est moins chargé sans barre sur le dos
SQUAT = {'squat', 'squat_divers', 'souleve_terre', 'sdt_roumain', 'good_morning', 'fente', 'fente_bulgare'}
SQUAT_EQ = {'halteres': ('b', -1), 'kettlebell': ('b', -1), 'machine': ('b', -1), 'machine_libre': ('b', -1), 'smith': ('b', -1),
            'corps': ('b', -2), 'aucun': ('b', -2), 'elastique': ('b', -2), 'trap_bar': ('b', -1)}
# curls à la barre droite : poignet plus chargé (prise fixe)
CURL = {'curl', 'curl_pupitre', 'curl_inverse'}

# exceptions relues à la main (id de la fiche → charge complète)
ART_ID = {}


def parse(s):
  out = {}
  for z, n in re.findall(r'([a-z])([0-3])', s or ''):
    if z in ZONES and int(n) > 0: out[z] = int(n)
  return out


def fmt(d):
  return ''.join(f'{z}{d[z]}' for z in ZONES if d.get(z, 0) > 0)


def _add(d, z, k, lo=1):
  if d.get(z, 0) > 0: d[z] = max(lo, min(3, d[z] + k))


def art_of(f):
  """Charge d'une fiche du catalogue (dict de catalogue.json) → « e3c2p1 »."""
  if f['id'] in ART_ID: return ART_ID[f['id']]
  fam, eq, nom = f['famille_id'], f['materiel'], f['nom'].lower()
  d = parse(ART_FAM.get(fam, ''))
  if fam in PRESS and eq in PRESS_EQ: _add(d, 'e', PRESS_EQ[eq])
  if fam in PRESS and re.search(r'prise serr', nom): _add(d, 'c', 1); _add(d, 'p', 1)
  if fam in {'traction', 'dips_pecs'} and eq in {'assiste', 'elastique'}: _add(d, 'e', -1); _add(d, 'c', -1)
  if fam in SQUAT and eq in SQUAT_EQ: z, k = SQUAT_EQ[eq]; _add(d, z, k, lo=0); d = {z: n for z, n in d.items() if n > 0}
  if fam in CURL and eq == 'barre': _add(d, 'p', 1)
  if fam == 'tirage_vert' and re.search(r'nuque', nom): d['e'] = 3; d['n'] = 1
  if fam == 'mollet' and re.search(r'assis', nom): d.pop('b', None)
  return fmt(d)
