# Fabrication de la base d'aliments (Nutrition, lot L1, 18/12/2026 — décision Nutrition/Cuisine n°1 du 18/12 : France + États-Unis).
# Sources officielles gratuites, téléchargées le 18/12/2026 dans .private/donnees/aliments-brut/ (jamais dans le dépôt) :
#   - France : Anses, Table de composition nutritionnelle des aliments Ciqual 2025 (Licence Ouverte 2.0 / Etalab),
#     https://ciqual.anses.fr/ (page « Téléchargement »), https://doi.org/10.57745/RDMHWY
#   - États-Unis : USDA FoodData Central, Foundation Foods (octobre 2026) et SR Legacy (avril 2018), domaine public (CC0 1.0),
#     https://fdc.nal.usda.gov/download-datasets/
#   - Royaume-Uni (CoFID 2021) et Allemagne (BLS 4.0) depuis le 27/12/2026 : aliments_europe.py.
# Produit : dev/aliments/fr.json, dev/aliments/us.json, dev/aliments/gb.json, dev/aliments/de.json, dev/aliments/es.json (mots espagnols pour la recherche),
#           dev/tools/aliments_corresp.json (les 86 aliments de data.js → nouvelle fiche), dev/tools/aliments_a_verifier.json.
# Lancer : cd dev && python3 -I tools/aliments.py --brut <dossier aliments-brut>
#   (par défaut : <dépôt>/.private/donnees/aliments-brut). Les fichiers bruts sont des données non sûres : ils sont lus
#   par leur chemin, jamais exécutés, et leur empreinte SHA-256 est vérifiée avant la lecture.
import argparse, csv, hashlib, io, json, os, re, sys, unicodedata, zipfile
import xml.etree.ElementTree as ET
from concurrent.futures import ProcessPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import aliments_europe as EU  # noqa: E402
DEV = os.path.dirname(HERE)
REPO = os.path.dirname(DEV)
OUT = os.path.join(DEV, 'aliments')
PLAFOND = 1.5 * 1024 * 1024  # plafond de poids par pays (plan L1)

# --- les fichiers bruts : adresse, date de téléchargement, empreinte -------------------------------------------------
SOURCES = {
  'ciqual': {
    'fichier': 'ciqual/Table_Ciqual_2025_FR_2025_11_03.xlsx',
    'url': 'https://ciqual.anses.fr/assets/cms-files/aa2f9d380409ae5a/Table_Ciqual_2025_FR_2025_11_03.xlsx',
    'telecharge': '2026-12-18', 'octets': 1544342,
    'sha256': 'd2082938522d909119fbdc8772c028017163650dd81e31d13fdb8a8bd702f32e'},
  'usda_ff': {
    'fichier': 'usda-foundation/FoodData_Central_foundation_food_json_2026-10-29.zip',
    'url': 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_foundation_food_json_2026-10-29.zip',
    'telecharge': '2026-12-18', 'octets': 696866,
    'sha256': 'dd414cc9f1a132626bad354ef6655972c78b44aff14f16114dc899708663c579'},
  'usda_sr': {
    'fichier': 'usda-sr-legacy/FoodData_Central_sr_legacy_food_csv_2018-04.zip',
    'url': 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip',
    'telecharge': '2026-12-18', 'octets': 6074592,
    'sha256': 'b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0'},
  'cofid': {
    'fichier': 'cofid/cofid-2021.xlsx',
    'url': 'https://assets.publishing.service.gov.uk/media/60538b91e90e07527df82ae4/McCance_Widdowsons_Composition_of_Foods_Integrated_Dataset_2021..xlsx',
    'telecharge': '2026-12-27', 'octets': 4629542,
    'sha256': '436e9445ef2adb2a75f3d7edd51302de3adad25385f9795fc94ba58bd030e97d'},
  'bls': {
    'fichier': 'bls/BLS_4_0_2025_DE.zip',
    'url': 'https://www.blsdb.de/download',
    'telecharge': '2026-12-27', 'octets': 14263306,
    'sha256': '12b7a6ba62807ec9b301eb276f897dc85f99b2292311618dec3749a12d984c91'},
}
# date écrite dans chaque fichier ; la changer (et AL_VERSION dans aliments.js) quand son contenu change : les appareils le rechargent
FABRIQUE = {'fr': '2026-12-18', 'us': '2026-12-27', 'gb': '2026-12-27', 'de': '2026-12-27'}
# Ce qui est écrit dans chaque fichier de pays (affiché dans Profil › « Sources des données » au lot L2).
CITATIONS = {
  'ciq': {'nom': 'Table Ciqual 2025 (Anses)', 'citation': 'Anses. 2025. Table de composition nutritionnelle des aliments Ciqual',
          'url': 'https://doi.org/10.57745/RDMHWY', 'licence': 'Licence Ouverte 2.0 (Etalab)',
          'licence_url': 'https://www.data.gouv.fr/pages/legal/licences/etalab-2.0', 'mise_a_jour': '2025-11-03'},
  'usda-ff': {'nom': 'USDA FoodData Central, Foundation Foods', 'citation': 'U.S. Department of Agriculture, Agricultural Research Service. FoodData Central',
              'url': 'https://fdc.nal.usda.gov/', 'licence': 'Domaine public (CC0 1.0)',
              'licence_url': 'https://creativecommons.org/publicdomain/zero/1.0/', 'mise_a_jour': '2026-10-29'},
  'usda-sr': {'nom': 'USDA FoodData Central, SR Legacy', 'citation': 'U.S. Department of Agriculture, Agricultural Research Service. FoodData Central',
              'url': 'https://fdc.nal.usda.gov/', 'licence': 'Domaine public (CC0 1.0)',
              'licence_url': 'https://creativecommons.org/publicdomain/zero/1.0/', 'mise_a_jour': '2018-04'},
  'cofid': {'nom': 'Composition of foods integrated dataset (CoFID) 2021', 'citation': "Public Health England. 2021. McCance and Widdowson's Composition of foods integrated dataset. "
            'Contains public sector information licensed under the Open Government Licence v3.0.',
            'url': 'https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid', 'licence': 'Open Government Licence v3.0',
            'licence_url': 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/', 'mise_a_jour': '2021-03-19'},
  'bls': {'nom': 'Bundeslebensmittelschlüssel (BLS) 4.0', 'citation': 'Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0, Deutsche Nährstoffdatenbank. Karlsruhe. '
          'DOI 10.25826/Data20251217-134202-0. Sélection, valeurs arrondies.',
          'url': 'https://www.blsdb.de/', 'licence': 'CC BY 4.0', 'licence_url': 'https://creativecommons.org/licenses/by/4.0/', 'mise_a_jour': '2025-12-17'},
}

# Clés reprises de l'app (NUTR_KEYS de core.js, repères de nutrition.js) : rien de neuf à brancher au lot L2.
MACROS = ['kcal', 'p', 'c', 'f', 'fib', 'sugar', 'satfat', 'salt']
MICROS = ['calcium', 'iron', 'magnesium', 'potassium', 'zinc', 'vitA', 'vitD', 'vitE', 'vitC', 'vitB6', 'folate', 'vitB12']
CHAMPS = ['id', 'nom', 'es', 'etat', 'famille', 'src'] + MACROS + MICROS

FAMILLES = {
  'viande': 'Viandes', 'volaille': 'Volailles', 'charcuterie': 'Charcuteries', 'poisson': 'Poissons et fruits de mer',
  'oeuf': 'Œufs', 'laitier': 'Laits, yaourts et crèmes', 'fromage': 'Fromages', 'feculent': 'Pâtes, riz, céréales et farines',
  'pain': 'Pains', 'pdt': 'Pommes de terre et tubercules', 'legumineuse': 'Légumineuses', 'legume': 'Légumes',
  'fruit': 'Fruits', 'oleagineux': 'Fruits à coque et graines', 'mg': 'Matières grasses', 'boisson': 'Boissons',
  'alcool': 'Boissons alcoolisées', 'sucre': 'Sucres, chocolat et confiseries', 'biscuit': 'Biscuits, gâteaux et viennoiseries',
  'pdj': 'Céréales du petit-déjeuner et barres', 'glace': 'Glaces et sorbets', 'plat': 'Plats, soupes et sandwichs',
  'sauce': 'Sauces et condiments', 'epice': 'Épices, herbes et sel', 'bebe': 'Aliments pour bébés', 'autre': 'Autres',
}
# Familles où « cru » ou « cuit » a un sens (ailleurs : rien d'écrit, par ex. jambon cru = un produit, pas un état).
FAM_ETAT = {'viande', 'volaille', 'poisson', 'oeuf', 'feculent', 'legumineuse', 'legume', 'pdt', 'fruit'}

def sans_accents(s):
  return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn')

def norm(s):
  return re.sub(r'\s+', ' ', sans_accents(s).lower()).strip()

def rnd(x):
  """Arrondi lisible et léger : 3 chiffres utiles, 2 décimales au plus."""
  if x is None: return None
  a = abs(x)
  v = round(x) if a >= 100 else round(x, 1) if a >= 10 else round(x, 2) if a >= 0.01 else (0 if a < 0.005 else round(x, 3))
  return int(v) if float(v).is_integer() else v

# --- vérification des fichiers bruts ---------------------------------------------------------------------------------
def sha256(path):
  h = hashlib.sha256()
  with open(path, 'rb') as f:
    for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
  return h.hexdigest()

def chemin_source(brut, cle):
  p = os.path.join(brut, SOURCES[cle]['fichier'])
  if not os.path.isfile(p): sys.exit(f'Fichier brut absent : {p}')
  if sha256(p) != SOURCES[cle]['sha256']: sys.exit(f'Empreinte différente pour {p} : fichier changé, on ne le lit pas.')
  return p

# --- lecture d'un classeur .xlsx sans module externe -----------------------------------------------------------------
NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'

def _col(ref):
  n = 0
  for ch in re.match(r'[A-Z]+', ref).group(0): n = n * 26 + ord(ch) - 64
  return n - 1

def lire_xlsx(path):
  z = zipfile.ZipFile(path)
  ss = []
  if 'xl/sharedStrings.xml' in z.namelist():
    for si in ET.fromstring(z.read('xl/sharedStrings.xml')).iter(NS + 'si'):
      ss.append(''.join(t.text or '' for t in si.iter(NS + 't')))
  feuille = sorted(n for n in z.namelist() if re.match(r'xl/worksheets/sheet\d+\.xml$', n))[0]
  rows = []
  for r in ET.fromstring(z.read(feuille)).iter(NS + 'row'):
    row = {}
    for c in r.findall(NS + 'c'):
      t, v = c.get('t'), c.find(NS + 'v')
      if t == 'inlineStr': val = ''.join(x.text or '' for x in c.iter(NS + 't'))
      elif v is None: continue
      elif t == 's': val = ss[int(v.text)]
      else: val = v.text
      row[_col(c.get('r'))] = val
    if row: rows.append([row.get(i, '') for i in range(max(row) + 1)])
  return rows

# --- France : Ciqual 2025 --------------------------------------------------------------------------------------------
# Colonne voulue → début de l'en-tête Ciqual (en-têtes sur plusieurs lignes, comparés sans accents ni retours).
CIQ_COLS = {
  'code': 'alim_code', 'nom': 'alim_nom_fr', 'ssgrp': 'alim_ssgrp_code',
  'kcal': 'energie, reglement ue n° 1169 2011 (kcal', 'p': 'proteines, n x 6.25', 'c': 'glucides', 'f': 'lipides',
  'sugar': 'sucres', 'fib': 'fibres alimentaires', 'polyols': 'polyols totaux', 'alcool': 'alcool',
  'acides': 'acides organiques', 'satfat': 'ag satures', 'salt': 'sel chlorure de sodium',
  'calcium': 'calcium', 'iron': 'fer (', 'magnesium': 'magnesium', 'potassium': 'potassium', 'zinc': 'zinc',
  'vitA': 'activite vitaminique a', 'vitD': 'vitamine d (', 'vitE': 'alpha-tocopherol', 'vitC': 'vitamine c',
  'vitB6': 'vitamine b6', 'folate': 'vitamine b9 ou folates totaux, equivalents', 'folate2': 'vitamine b9 ou folates totaux (',
  'vitB12': 'vitamine b12',
}

def num_ciq(s):
  """Valeur Ciqual : « - » = inconnu ; « traces » et « < x » (sous le seuil de mesure) = 0 (choix à valider)."""
  s = (s or '').strip()
  if s in ('', '-'): return None
  if s.lower() == 'traces' or s.startswith('<'): return 0.0
  try: return float(s.replace(',', '.'))
  except ValueError: return None

CIQ_FAM = {
  '0101': 'plat', '0102': 'plat', '0103': 'plat', '0104': 'plat', '0105': 'plat', '0106': 'plat',
  '0201': 'legume', '0202': 'pdt', '0203': 'legumineuse', '0204': 'fruit', '0205': 'oleagineux',
  '0301': 'feculent', '0302': 'pain', '0303': 'biscuit', '0304': 'feculent', '0305': 'feculent',
  '0401': 'viande', '0402': 'viande', '0403': 'charcuterie', '0404': 'charcuterie', '0405': 'poisson', '0406': 'poisson',
  '0407': 'poisson', '0408': 'poisson', '0409': 'poisson', '0410': 'oeuf',
  '0501': 'laitier', '0502': 'laitier', '0503': 'fromage', '0504': 'laitier',
  '0601': 'boisson', '0602': 'boisson', '0603': 'alcool',
  '0701': 'sucre', '0702': 'sucre', '0703': 'sucre', '0704': 'sucre', '0705': 'biscuit', '0706': 'biscuit',
  '0707': 'pdj', '0708': 'pdj', '0709': 'biscuit',
  '0801': 'glace', '0802': 'glace', '0803': 'glace',
  '0901': 'mg', '0902': 'mg', '0903': 'mg', '0904': 'mg', '0905': 'mg',
  '1001': 'sauce', '1002': 'sauce', '1003': 'sauce', '1004': 'epice', '1005': 'epice', '1006': 'epice', '1007': 'legume',
  '1008': 'autre', '1009': 'autre', '1010': 'autre',
  '1101': 'bebe', '1102': 'bebe', '1103': 'bebe', '1104': 'bebe',
}
VOLAILLES = r'^(poulet|dinde|canard|pintade|caille|oie|poule|coquelet|chapon|autruche|pigeon|magret|aiguillette de canard)\b'

def famille_ciq(ssgrp, grp, nom):
  fam = CIQ_FAM.get(ssgrp) or {'08': 'glace'}.get(grp) or 'autre'
  if fam == 'viande' and re.search(VOLAILLES, norm(nom)): fam = 'volaille'
  return fam

MOTS_CRU = r'\b(cru|crue|crus|crues)\b'
MOTS_CUIT = (r'\b(cuit|cuite|cuits|cuites|grille|grillee|grilles|grillees|roti|rotie|rotis|roties|bouilli|bouillie|bouillis|'
             r'bouillies|frit|frite|frits|frites|poele|poelee|poeles|poelees|braise|braisee|braises|braisees|vapeur|saute|sautee|'
             r'sautes|sautees|mijote|mijotee|mijotes|mijotees|au four|micro-ondes?|a l\'etouffee|en friteuse)\b')
MOTS_DOUTE = r'\b(precuit|precuite|precuits|precuites|prefrit|prefrite|prefrits|prefrites|blanchi|blanchie|blanchis|blanchies|a cuire|a rechauffer|a finir de cuire|rehydrate|rehydratee|rehydrates|rehydratees|pour cuisson)\b'

# Cas douteux relus à la main le 18/12 (restent dans la liste « à vérifier » avec l'état choisi).
ETAT_MANUEL = {
  'ciq:4027': 'cuit',     # pommes de terre préfrites… cuites : le nom dit « cuite »
  'ciq:9081': 'cuit',     # blé précuit, cuit
  'ciq:6550': 'cru', 'ciq:28300': 'cru', 'ciq:28480': 'cru',  # « rôti » = le morceau de viande, vendu cru
  'ciq:13623': '',        # abricot sec réhydraté : un fruit sec, pas un état de cuisson
  'usda:173928': 'cuit',  # « Apples, raw, without skin, cooked, boiled » : pommes cuites à l'eau
  'usda:169764': 'cru',   # frites surgelées à cuire : pesées avant cuisson
}
A_CUIRE = r"\b(a cuire|a finir de cuire|pour cuisson)\b"

def etat_fr(nom, fam):
  """→ (état, doute) : état = 'cru', 'cuit' ou '' ; doute = raison s'il faut relire à la main.
  Règle (à valider) : un produit « à cuire » est marqué CRU, car on le pèse avant de le cuire."""
  if fam not in FAM_ETAT: return '', None
  n = norm(nom)
  cru = bool(re.search(MOTS_CRU, n))
  cuit = bool(re.search(MOTS_CUIT, n))
  if fam in ('legumineuse', 'feculent') and re.search(r'\b(sec|seche|secs|seches)\b', n) and not cuit: cru = True
  if fam in ('legume', 'legumineuse', 'feculent', 'pdt') and re.search(r'\bappertis', n) and not cru: cuit = True
  doute = re.search(MOTS_DOUTE, n)
  if re.search(A_CUIRE, n): return 'cru', f'« {re.search(A_CUIRE, n).group(0)} » dans le nom : marqué cru (pesé avant cuisson)'
  if cru and cuit: return '', 'nom avec « cru » et « cuit »'
  if doute: return ('cuit' if cuit else 'cru' if cru else ''), f'« {doute.group(0)} » dans le nom'
  return ('cru' if cru else 'cuit' if cuit else ''), None

def lire_ciqual(path):
  rows = lire_xlsx(path)
  entetes = [norm(h.replace('\n', ' ')) for h in rows[0]]
  idx = {}
  for cle, debut in CIQ_COLS.items():
    trouve = [i for i, h in enumerate(entetes) if h.startswith(debut)]
    if not trouve: sys.exit(f'Colonne Ciqual introuvable : {debut}')
    idx[cle] = trouve[0]
  out = []
  for r in rows[1:]:
    g = lambda k: r[idx[k]] if idx[k] < len(r) else ''
    code, nom = g('code').strip(), re.sub(r'\s+', ' ', g('nom')).strip()
    if not code or not nom: continue
    v = {k: num_ciq(g(k)) for k in MACROS + MICROS + ['polyols', 'alcool', 'acides', 'folate2']}
    if v['folate'] is None: v['folate'] = v['folate2']
    out.append({'id': 'ciq:' + code, 'nom': nom, 'src': 'ciq', 'grp': r[0], 'ssgrp': g('ssgrp'), 'v': v})
  return out

# --- États-Unis : FoodData Central -----------------------------------------------------------------------------------
USDA_NUT = {  # clé de l'app → numéros de nutriments FoodData Central, du préféré au secours
  'kcal': [1008, 2048, 2047], 'p': [1003], 'c': [1005, 1050], 'f': [1004, 1085], 'fib': [1079], 'sugar': [2000, 1063],
  'satfat': [1258], 'sodium': [1093], 'alcool': [1018], 'calcium': [1087], 'iron': [1089], 'magnesium': [1090],
  'potassium': [1092], 'zinc': [1095], 'vitA': [1106], 'vitD': [1114], 'vitE': [1109], 'vitC': [1162], 'vitB6': [1175],
  'folate': [1190, 1177], 'vitB12': [1178],
}
USDA_CAT = {'1': 'laitier', '2': 'epice', '4': 'mg', '5': 'volaille', '6': 'sauce', '7': 'charcuterie', '9': 'fruit',
            '10': 'viande', '11': 'legume', '12': 'oleagineux', '13': 'viande', '14': 'boisson', '15': 'poisson',
            '16': 'legumineuse', '17': 'viande', '18': 'biscuit', '19': 'sucre', '20': 'feculent', '23': 'biscuit'}
USDA_CAT_NOM = {'Dairy and Egg Products': '1', 'Spices and Herbs': '2', 'Fats and Oils': '4', 'Poultry Products': '5',
                'Soups, Sauces, and Gravies': '6', 'Sausages and Luncheon Meats': '7', 'Fruits and Fruit Juices': '9',
                'Pork Products': '10', 'Vegetables and Vegetable Products': '11', 'Nut and Seed Products': '12',
                'Beef Products': '13', 'Beverages': '14', 'Finfish and Shellfish Products': '15',
                'Legumes and Legume Products': '16', 'Lamb, Veal, and Game Products': '17', 'Baked Products': '18',
                'Sweets': '19', 'Cereal Grains and Pasta': '20', 'Snacks': '23', 'Alcoholic Beverages': '14'}
# Catégories gardées (les autres : aliments pour bébés, céréales de marque, restauration rapide, plats, aliments
# amérindiens, restaurants, produits de marque) ; noms écartés avant traduction (marques en capitales, morceaux rares).
USDA_ECARTE = re.compile(r'imported|australian|new zealand|alaska|native|babyfood|infant|\bchoice\b|\bselect\b|\bprime\b|'
                         r'trimmed to 1/[48]|with salt\b|variety meats|prepared-from-recipe|usda commodity|school lunch|'
                         r'restaurant|fast food|\bdry mix\b|hawaii|puerto ric|navajo|hopi|apache|shoshone|inupiat|yupik|'
                         r'eskimo|ojibwe|cheyenne', re.I)
MARQUE = re.compile(r"\b[A-Z][A-Z'&\.]{2,}\b")

def _premier(vals, ids):
  for i in ids:
    if vals.get(i) is not None: return vals[i]
  return None

def _usda_valeurs(vals):
  v = {k: _premier(vals, ids) for k, ids in USDA_NUT.items()}
  # glucides calculés « par différence » : l'USDA écrit parfois un petit nombre négatif (−0,06 à −0,7 g) pour les
  # viandes et poissons ; on met 0, comme les tables imprimées.
  for k, x in v.items():
    if x is not None and x < 0: v[k] = 0.0
  v['salt'] = None if v['sodium'] is None else v['sodium'] * 2.5 / 1000
  v['polyols'] = v['acides'] = None
  return v

def lire_usda(sr_zip, ff_zip):
  out = {}
  # SR Legacy (CSV)
  z = zipfile.ZipFile(sr_zip)
  base = [n for n in z.namelist() if n.endswith('/food.csv')][0].rsplit('/', 1)[0] + '/'
  lit = lambda n: csv.DictReader(io.TextIOWrapper(z.open(base + n), encoding='utf-8'))
  ndb = {r['fdc_id']: r['NDB_number'] for r in lit('sr_legacy_food.csv')}
  foods = {r['fdc_id']: r for r in lit('food.csv')}
  vals = {}
  voulus = {i for ids in USDA_NUT.values() for i in ids}
  for r in lit('food_nutrient.csv'):
    n = int(r['nutrient_id'])
    if n in voulus and r['amount'] != '':
      vals.setdefault(r['fdc_id'], {})[n] = float(r['amount'])
  for fid, f in foods.items():
    out['sr' + ndb.get(fid, fid)] = {'id': 'usda:' + fid, 'en': f['description'].strip(), 'src': 'usda-sr',
                                    'cat': f['food_category_id'], 'v': _usda_valeurs(vals.get(fid, {})), 'ndb': ndb.get(fid)}
  # Foundation Foods (JSON) : analyses récentes, remplacent la fiche SR Legacy du même aliment (même numéro NDB).
  z = zipfile.ZipFile(ff_zip)
  data = json.load(z.open([n for n in z.namelist() if n.endswith('.json')][0]))['FoundationFoods']
  for f in data:
    vals = {}
    for x in f.get('foodNutrients', []):
      if x.get('amount') is not None: vals[x['nutrient']['id']] = float(x['amount'])
    cat = USDA_CAT_NOM.get(f['foodCategory']['description'])
    if cat is None: continue
    cle = 'sr' + str(f.get('ndbNumber')) if f.get('ndbNumber') else 'ff' + str(f['fdcId'])
    out[cle] = {'id': 'usda:' + str(f['fdcId']), 'en': f['description'].strip(), 'src': 'usda-ff', 'cat': cat,
                'v': _usda_valeurs(vals), 'ndb': f.get('ndbNumber')}
  return list(out.values())

# --- traduction des noms USDA (anglais → français) -------------------------------------------------------------------
def charger_trad(path):
  trad, ctx = {}, {}
  for ligne in open(path, encoding='utf-8'):
    ligne = ligne.rstrip('\n')
    if not ligne.strip() or ligne.lstrip().startswith('#'): continue
    cle, _, val = ligne.partition(' = ')
    cle, val = cle.strip().lower(), val.strip()
    if not val: raise ValueError(f'Ligne sans traduction : {ligne}')
    if '+' in cle and not cle.startswith('('):
      tete, morceau = cle.split('+', 1)
      ctx[(tete, morceau)] = val
    else:
      if cle in trad and trad[cle] != val: raise ValueError(f'Traduction en double : {cle}')
      trad[cle] = val
  return trad, ctx

def morceaux(desc):
  out, prof, cur = [], 0, ''
  for ch in desc:
    if ch == '(': prof += 1
    if ch == ')': prof = max(0, prof - 1)
    if ch == ',' and prof == 0: out.append(cur); cur = ''
    else: cur += ch
  out.append(cur)
  return [re.sub(r'\s+', ' ', m.strip().lower()) for m in out if m.strip()]

ADJ_IRR = {'frais': ('fraîche', 'frais', 'fraîches'), 'sec': ('sèche', 'secs', 'sèches'), 'entier': ('entière', 'entiers', 'entières'),
           'blanc': ('blanche', 'blancs', 'blanches'), 'doux': ('douce', 'doux', 'douces'), 'gros': ('grosse', 'gros', 'grosses'),
           'grec': ('grecque', 'grecs', 'grecques'), 'gazeux': ('gazeuse', 'gazeux', 'gazeuses'), 'moelleux': ('moelleuse', 'moelleux', 'moelleuses'),
           'crémeux': ('crémeuse', 'crémeux', 'crémeuses'), 'violet': ('violette', 'violets', 'violettes'),
           'italien': ('italienne', 'italiens', 'italiennes'), 'européen': ('européenne', 'européens', 'européennes'),
           'végétal': ('végétale', 'végétaux', 'végétales'), 'mûr': ('mûre', 'mûrs', 'mûres'), 'frit': ('frite', 'frits', 'frites'),
           'précuit': ('précuite', 'précuits', 'précuites'), 'non enrichi': ('non enrichie', 'non enrichis', 'non enrichies'),
           'non dilué': ('non diluée', 'non dilués', 'non diluées'), 'léger': ('légère', 'légers', 'légères'), 'extra-maigre': ('extra-maigre', 'extra-maigres', 'extra-maigres')}

def accorde(mot, genre):
  if genre == 'm': return mot
  if mot in ADJ_IRR:
    f, mp, fp = ADJ_IRR[mot]
    return {'f': f, 'mp': mp, 'fp': fp}[genre]
  if mot.endswith('el'): base_f = mot + 'le'
  elif mot.endswith(('en', 'on')): base_f = mot + 'ne'
  elif mot.endswith('er'): base_f = mot[:-2] + 'ère'
  elif mot.endswith('eux'): base_f = mot[:-1] + 'se'
  elif mot.endswith('if'): base_f = mot[:-1] + 've'
  else: base_f = mot if mot.endswith('e') else mot + 'e'
  if genre == 'f': return base_f
  if genre == 'mp': return mot if mot.endswith(('s', 'x')) else mot + 's'
  return base_f + 's'

def _accorde_texte(txt, genre):
  # « ~cuit à l'eau » → seul le mot marqué s'accorde ; « non enrichi » et autres groupes connus d'abord.
  for grp in ('non enrichi', 'non dilué'):
    txt = txt.replace('~' + grp, accorde(grp, genre))
  return re.sub(r'~([\wâàçéèêëîïôûùü\-]+)', lambda m: accorde(m.group(1), genre), txt)

def _nom_genre(val):
  if '|' in val:
    nom, g = val.rsplit('|', 1)
    return nom, g
  return val, None

CUISSONS = {'rôti', 'cuit à l\'eau', 'braisé', 'grillé', 'cuit au four', 'mijoté', 'frit', 'poêlé', 'sauté', 'cuit à la vapeur',
            'cuit au micro-ondes', 'réchauffé', 'réchauffé au four', 'grillé à sec', 'grillé à l\'huile', 'pané et frit', 'poêlé en miettes'}
EN_CRU = {'dry', 'raw', 'uncooked', 'unprepared', 'unbaked'}
EN_CUIT = {'cooked', 'fully cooked', 'roasted', 'boiled', 'boiled and steamed', 'braised', 'broiled', 'grilled', 'baked',
           'stewed', 'simmered', 'fried', 'french fried', 'pan-fried', 'pan-broiled', 'pan-broil', 'pan-browned',
           'pan-broiled crumbles', 'sauteed', 'stir-fried', 'steamed', 'microwaved', 'heated', 'heated in oven',
           'oven-heated', 'cooked in skin', 'cooked without skin', 'breaded and fried'}

def traduire_en(desc, trad, ctx):
  """Nom USDA → (nom français, état, None) ; ou (None, None, raison) si un morceau n'est pas traduit ou écarte l'aliment."""
  ms = morceaux(desc)
  if not ms: return None, None, 'nom vide'
  tete_en = ms[0]
  # tête : premier morceau qui donne un nom (les morceaux « - » en tête sont sautés : « Nuts, almonds » → « Amandes »)
  i, tete, genre = 0, None, 'm'
  while i < len(ms):
    val = trad.get(ms[i])
    if val is None: return None, None, f'non traduit : « {ms[i]} »'
    if val == '!': return None, None, f'écarté : « {ms[i]} »'
    i += 1
    if val == '-': continue
    tete_txt = val.split(' ; ')[0]
    tete, g = _nom_genre(tete_txt.lstrip('~'))
    if tete_txt.startswith('~'): tete = accorde(tete, 'm')
    genre = g or 'm'
    break
  if tete is None: return None, None, 'aucun mot traduit'
  parts, vu_cru, vu_cuit = [], False, False
  for m in ms[i:]:
    if m in EN_CRU: vu_cru = True
    if m in EN_CUIT: vu_cuit = True
    val = ctx.get((tete_en, m))
    if val is None: val = trad.get(m)
    if val is None: return None, None, f'non traduit : « {m} »'
    if val == '!': return None, None, f'écarté : « {m} »'
    if val == '-': continue
    if val.startswith('>'):  # le morceau change la tête (« Peppers, hot chili » → « Piments forts »)
      tete, g = _nom_genre(val[1:]); genre = g or 'm'; continue
    txt = val.split(' ; ')[-1]
    nom, g = _nom_genre(txt)
    if g: nom = nom[0].lower() + nom[1:]  # un nom en cours de route (« Tarte, potiron ») : on accorde toujours avec la tête
    parts.append(_accorde_texte(nom, genre))
  # « cuit, rôti » → « rôti » : la cuisson précise suffit
  propre = []
  for k, p in enumerate(parts):
    if p.split()[0] in [accorde('cuit', g) for g in ('m', 'f', 'mp', 'fp')] and p in [accorde('cuit', g) for g in ('m', 'f', 'mp', 'fp')]:
      suivant = parts[k + 1] if k + 1 < len(parts) else ''
      if any(suivant.startswith(accorde(c.split()[0], g)) for c in CUISSONS for g in ('m', 'f', 'mp', 'fp')): continue
    if propre and propre[-1] == p: continue
    if norm(p) in norm(tete): continue  # « Graisse végétale, végétale »
    propre.append(p)
  nom = tete[0].upper() + tete[1:]
  if propre and re.match(r"(de |d'|du |des |à |au |aux |en )", propre[0]):  # « Pain, de seigle » → « Pain de seigle »
    nom += ' ' + propre.pop(0)
  nom = ', '.join([nom] + propre)
  # cru et cuit à la fois (« frites, surgelées, à cuire ») : rien d'écrit, à relire
  etat = '' if vu_cru and vu_cuit else 'cru' if vu_cru else 'cuit' if vu_cuit else ''
  return nom, etat, ('cru et cuit dans le nom anglais' if vu_cru and vu_cuit else None)

# --- contrôles -------------------------------------------------------------------------------------------------------
def kcal_attendu(v):
  """4 P + 4 G + 9 L (+ 7 × alcool)."""
  if None in (v['p'], v['c'], v['f']): return None
  return 4 * v['p'] + 4 * v['c'] + 9 * v['f'] + 7 * (v.get('alcool') or 0)

def kcal_ecart(v, src):
  """Écart entre les kcal de la source et 4P+4G+9L, en tenant compte des fibres comme les sources :
  Ciqual compte les fibres à part (2 kcal/g, plus polyols 2,4 et acides organiques 3) ; l'USDA met les fibres dans
  les glucides (comptées 4 au lieu de 2). Signalé si l'écart dépasse 15 % ET 8 kcal (les légumes très peu caloriques
  dépassent vite 15 % pour 3 kcal)."""
  att = kcal_attendu(v)
  if att is None or v['kcal'] is None: return None
  fib = v['fib'] or 0
  if src == 'cofid': att -= 0.25 * v['c']  # table britannique : glucides comptés en « équivalent glucose », 3,75 kcal/g, fibres non comptées
  else: att += (2 * fib + 2.4 * (v.get('polyols') or 0) + 3 * (v.get('acides') or 0)) if src == 'ciq' else (2 * fib - 1.6 * (v.get('polyols') or 0) + 3 * (v.get('acides') or 0)) if src == 'bls' else -2 * fib  # BLS : polyols déjà dans les glucides
  if abs(att - v['kcal']) <= 8: return 0
  return abs(att - v['kcal']) / max(v['kcal'], 1)

# --- sortie ----------------------------------------------------------------------------------------------------------
def ligne(f):
  return [f['id'], f['nom'], f.get('es'), f['etat'], f['famille'], f['src']] + [rnd(f['v'][k]) for k in MACROS + MICROS]

def ecrire(pays, fiches):
  plus = {'us': ['en', 'portion'], 'gb': ['en', 'portion'], 'de': ['en', 'de', 'portion']}.get(pays, [])
  srcs = sorted({f['src'] for f in fiches})
  doc = {'format': 1, 'pays': pays, 'fabrique': FABRIQUE[pays],
         'sources': {s: CITATIONS[s] for s in srcs},
         'champs': CHAMPS + plus,
         'unites': {'kcal': 'kcal/100 g', 'p': 'g/100 g', 'c': 'g/100 g', 'f': 'g/100 g', 'fib': 'g/100 g', 'sugar': 'g/100 g',
                    'satfat': 'g/100 g', 'salt': 'g/100 g', **{k: ('µg' if k in ('vitA', 'vitD', 'folate', 'vitB12') else 'mg') + '/100 g' for k in MICROS}},
         'note': 'Valeurs pour 100 g de partie comestible. null = valeur inconnue dans la source (jamais 0 inventé) ; '
                 '« traces » et « < x » de la source sont comptés 0. etat : cru, cuit ou vide (sans objet ou inconnu).',
         'familles': {k: FAMILLES[k] for k in sorted({f['famille'] for f in fiches})},
         'aliments': [ligne(f) + [f.get(k) for k in plus] for f in fiches]}
  txt = json.dumps(doc, ensure_ascii=False, separators=(',', ':'))
  # une ligne par aliment : lisible dans un diff, à peine plus lourd
  txt = txt.replace('"aliments":[[', '"aliments":[\n[').replace('],[', '],\n[')
  path = os.path.join(OUT, pays + '.json')
  with open(path, 'w', encoding='utf-8', newline='\n') as fh: fh.write(txt + '\n')
  return path, len(txt.encode('utf-8')) + 1

# --- noms espagnols (Espagne) ----------------------------------------------------------------------------------------
def charger_es():
  tetes, morc, mots, sec = {}, {}, {}, None
  for ligne in open(os.path.join(HERE, 'aliments_trad_es.txt'), encoding='utf-8'):
    ligne = ligne.strip()
    if not ligne or ligne.startswith('#'): continue
    if ligne.startswith('['): sec = ligne; continue
    gauche, _, droite = ligne.partition(' = ')
    if not droite: raise ValueError(f'Ligne sans traduction : {ligne}')
    if sec == '[tetes]': tetes[norm(gauche)] = droite.strip()
    elif sec == '[morceaux]': morc[norm(gauche)] = droite.strip()
    elif sec == '[mots]':
      for es in gauche.split('/'): mots.setdefault(norm(es), set()).add(norm(droite))
  return tetes, morc, mots

def accorde_es(mot, genre):
  if genre in ('f', 'fp') and mot.endswith('o'): mot = mot[:-1] + 'a'
  if genre in ('mp', 'fp'): mot = mot + ('s' if mot[-1] in 'aeiouáéó' else 'es')
  return mot

def ajouter_es(fiches):
  tetes, mots, _ = charger_es()
  for f in fiches:
    ms = morceaux(f['nom'])
    for k in range(len(ms), 0, -1):  # la tête peut contenir des virgules (« Poivron, vert, jaune ou rouge »)
      cle = norm(', '.join(ms[:k]))
      if cle in tetes: break
    else:
      continue
    es, genre = tetes[cle].rsplit('|', 1)
    parts = []
    for m in ms[k:]:
      t = mots.get(norm(m))
      if t is None: break
      if t != '-': parts.append(re.sub(r'~(\w+)', lambda x: accorde_es(x.group(1), genre), t))
    else:
      f['es'] = ', '.join([es] + parts)

def ecrire_mots_es(out):
  """es.json : mot espagnol → mot français, pour la recherche (Espagne : valeurs françaises, mots espagnols compris)."""
  tetes, _, mots = charger_es()
  for fr, val in tetes.items():
    mots.setdefault(norm(val.rsplit('|', 1)[0]), set()).add(fr)
  doc = {'format': 1, 'langue': 'es', 'note': 'Mot espagnol (Espagne) → mot(s) français cherchés dans fr.json.',
         'mots': {k: sorted(v) for k, v in sorted(mots.items())}}
  path = os.path.join(out, 'es.json')
  txt = json.dumps(doc, ensure_ascii=False, separators=(',', ':')).replace('],"', '],\n"')
  with open(path, 'w', encoding='utf-8', newline='\n') as fh: fh.write(txt + '\n')
  return path, len(txt.encode('utf-8')) + 1

# --- les 86 aliments de data.js (FOODS_BASE) → fiche Ciqual ----------------------------------------------------------
# Choisis à la main le 18/12 (nom et valeurs comparés). « proche » : pas le même produit, le plus ressemblant ;
# null : rien de juste dans Ciqual, l'ancien aliment reste tel quel au lot L2.
CORRESP = {
  'b0': ('36018', ''), 'b1': ('36017', ''), 'b2': ('36004', ''), 'b3': ('36306', ''), 'b4': ('6250', ''), 'b5': ('6254', ''),
  'b6': ('6200', 'même aliment ; Ciqual donne 128 kcal cuit pour 229 cru : valeur officielle gardée, à relire'), 'b7': ('28203', ''), 'b8': ('28900', ''), 'b9': ('28845', ''), 'b10': ('30315', ''), 'b11': ('26039', ''),
  'b12': ('26180', ''), 'b13': ('26036', ''), 'b14': ('26034', ''), 'b15': ('22000', ''), 'b16': ('22001', ''), 'b17': ('9100', ''),
  'b18': ('9104', ''), 'b19': ('9125', ''), 'b20': ('9810', ''), 'b21': ('9811', ''), 'b22': ('4003', ''), 'b23': ('4102', ''),
  'b24': ('4032', 'proche : frites cuites en friteuse'), 'b25': ('32140', ''), 'b26': ('7001', ''), 'b27': ('7110', ''),
  'b28': ('7200', ''), 'b29': ('7815', ''), 'b30': ('20360', ''), 'b31': ('20507', ''), 'b32': ('20503', ''), 'b33': ('9341', ''),
  'b34': ('19033', ''), 'b35': ('19016', ''), 'b36': ('19593', ''),
  'b37': ('19724', 'proche : « spécialité laitière riche en protéines », pas de skyr dans Ciqual'),
  'b38': ('19644', ''), 'b39': ('19590', ''), 'b40': ('12115', ''),
  'b41': (None, 'aucun : pas de queso fresco de Burgos dans Ciqual'), 'b42': (None, 'aucun : pas de whey dans Ciqual'),
  'b43': (None, 'aucun : pas de créatine dans Ciqual'),
  'b44': ('16400', ''), 'b45': ('17270', ''), 'b46': ('15202', ''), 'b47': ('15000', ''), 'b48': ('15005', ''), 'b49': ('13005', ''),
  'b50': ('13039', ''), 'b51': ('13034', ''), 'b52': ('13014', ''), 'b53': ('13021', ''), 'b54': ('13028', ''), 'b55': ('13004', ''),
  'b56': ('20351', ''), 'b57': ('20059', 'état à préciser : ancien aliment sans « cru » ni « cuit », valeurs proches du cru'),
  'b58': ('20061', 'état à préciser : ancien aliment sans « cru » ni « cuit », valeurs proches du cru'),
  'b59': ('20385', ''), 'b60': ('20019', ''), 'b61': ('20009', ''),
  'b62': ('20020', 'état à préciser : ancien aliment sans « cru » ni « cuit », valeurs proches du cru'),
  'b63': ('20041', ''), 'b64': ('20034', ''), 'b65': ('25604', ''), 'b66': ('20056', ''), 'b67': ('25018', ''), 'b68': ('25967', ''),
  'b69': ('25903', 'proche : soupe aux légumes variés préemballée'),
  'b70': ('20262', 'proche : poêlée de légumes surgelée, crue'),
  'b71': ('11207', 'proche : sauce tomate aux petits légumes'), 'b72': ('25621', ''), 'b73': ('25404', ''),
  'b74': ('25413', ''), 'b75': ('25428', 'proche : sandwich grec ou kebab, pita'), 'b76': ('22510', ''), 'b77': ('7603', ''),
  'b78': ('31074', ''), 'b79': ('18018', 'proche : cola sucré (sans marque)'), 'b80': ('5001', ''), 'b81': ('2070', ''),
  'b82': ('31008', ''), 'b83': ('30999', ''), 'b84': ('32005', ''),
  'b85': ('24015', 'proche : biscuit sec petit beurre, pas de « galletas María » dans Ciqual'),
}
DATA_JS = os.path.join(DEV, 'src', 'data.js')

def foods_base():
  """Lit FOODS_BASE dans data.js sans le modifier : [(id, nom, kcal, p, c, f)]."""
  src = open(DATA_JS, encoding='utf-8').read()
  bloc = re.search(r'const FOODS_BASE = \[(.*?)\]\.map', src, re.S).group(1)
  out = []
  for i, m in enumerate(re.finditer(r'\["((?:[^"\\]|\\.)*)",([^\]]*)\]', bloc)):
    nums = [float(x) for x in m.group(2).split(',')]
    out.append(('b' + str(i), m.group(1), *nums[:4]))
  return out

def correspondance(fiches, path):
  par_id = {f['id']: f for f in fiches}
  lignes, trouves = [], 0
  for bid, nom, kcal, p, c, f in foods_base():
    code, note = CORRESP.get(bid, (None, 'non traité'))
    fiche = par_id.get('ciq:' + code) if code else None
    if code and not fiche: raise SystemExit(f'{bid} {nom} : fiche ciq:{code} absente de fr.json')
    if fiche: trouves += 1
    lignes.append({'ancien': bid, 'nom': nom, 'avant': {'kcal': kcal, 'p': p, 'c': c, 'f': f},
                   'nouveau': fiche['id'] if fiche else None, 'nom_nouveau': fiche['nom'] if fiche else None,
                   'etat': fiche['etat'] if fiche else None,
                   'apres': {k: rnd(fiche['v'][k]) for k in ('kcal', 'p', 'c', 'f')} if fiche else None,
                   'note': note or ('même aliment' if fiche else '')})
  doc = {'fabrique': '2026-12-18', 'note': 'Les 86 aliments de FOODS_BASE (dev/src/data.js) et leur fiche Ciqual. '
         'Sert au lot L2 ; le journal garde toujours ses valeurs (rien n\'est recalculé).',
         'total': len(lignes), 'avec_fiche': trouves, 'sans_fiche': len(lignes) - trouves, 'aliments': lignes}
  with open(path, 'w', encoding='utf-8', newline='\n') as fh:
    json.dump(doc, fh, ensure_ascii=False, indent=1); fh.write('\n')
  return {'total': len(lignes), 'avec_fiche': trouves, 'proches': sum(1 for l in lignes if l['note'].startswith('proche')),
          'sans_fiche': len(lignes) - trouves}

# --- États-Unis : sélection des aliments courants (choix « à valider » : environ 1 500, noms en français) ------------
USDA_GARDE = set(USDA_CAT)
US_MAX = 1500
TETES_PDT = ('Pommes de terre', 'Patate douce', 'Patates douces', 'Taro')
TETES_PAIN = ('Pain', 'Petits pains', 'Bagels', 'Muffins anglais', 'Tortillas', 'Pain azyme', 'Brioches')
TETES_FEC = ('Riz', 'Pâtes', 'Spaghettis', 'Nouilles', 'Farine', 'Semoule', 'Boulgour', 'Quinoa', 'Couscous', 'Flocons d\'avoine',
             'Orge', 'Millet', 'Sarrasin', 'Sorgho', 'Épeautre', 'Avoine', 'Blé', 'Son ', 'Tapioca', 'Seigle')

def famille_us(cat, nom, en):
  fam = USDA_CAT[cat]
  if cat == '1':
    if nom.startswith('Fromage'): fam = 'fromage'
    elif nom.startswith(('Œuf', 'Blanc d\'œuf', 'Jaune d\'œuf')): fam = 'oeuf'
    elif nom.startswith(('Beurre', 'Crème aigre')) and 'MG' not in nom: fam = 'mg' if nom.startswith('Beurre') else fam
    elif nom.startswith(('Glace', 'Yaourt glacé')): fam = 'glace'
  elif cat == '11' and nom.startswith(TETES_PDT): fam = 'pdt'
  elif cat == '14' and re.search(r'alcoholic|beer|wine|distilled', en, re.I): fam = 'alcool'
  elif cat in ('18', '20') and nom.startswith(TETES_PAIN): fam = 'pain'
  elif cat == '20': fam = 'feculent'
  elif cat == '19' and nom.startswith('Glace'): fam = 'glace'
  elif cat == '16' and nom.startswith(('Boisson au soja',)): fam = 'boisson'
  elif cat == '9' and nom.startswith(('Jus', 'Nectar')): fam = 'boisson'
  elif nom.startswith('Ketchup'): fam = 'sauce'
  return fam

def fabriquer_us(brut, a_verifier, stats=None):
  trad, ctx = charger_trad(os.path.join(HERE, 'aliments_trad_en.txt'))
  items = lire_usda(chemin_source(brut, 'usda_sr'), chemin_source(brut, 'usda_ff'))
  stats = stats if stats is not None else {}
  garde = []
  for it in items:
    en = it['en']
    if it['cat'] not in USDA_GARDE: stats['catégorie écartée'] = stats.get('catégorie écartée', 0) + 1; continue
    if USDA_ECARTE.search(en) or MARQUE.search(en): stats['nom écarté (marque, morceau rare)'] = stats.get('nom écarté (marque, morceau rare)', 0) + 1; continue
    nom, etat, raison = traduire_en(en, trad, ctx)
    if nom is None:
      cle = 'non traduit' if raison.startswith('non traduit') else 'écarté par la traduction'
      stats[cle] = stats.get(cle, 0) + 1
      stats.setdefault('_manque', {}).setdefault(raison, 0)
      stats['_manque'][raison] += 1
      continue
    v = it['v']
    if None in (v['kcal'], v['p'], v['c'], v['f']): stats['valeur manquante'] = stats.get('valeur manquante', 0) + 1; continue
    fam = famille_us(it['cat'], nom, en)
    garde.append({'id': it['id'], 'nom': nom, 'en': en, 'etat': etat if fam in FAM_ETAT else '', 'famille': fam,
                  'src': it['src'], 'v': v, 'doute': raison if fam in FAM_ETAT else None})
  # Foundation Foods d'abord (analyses récentes), puis l'ordre de SR Legacy ; un seul aliment par nom + état.
  garde.sort(key=lambda f: (f['src'] != 'usda-ff', f['nom'].count(','), len(f['nom'])))
  vus, fiches = set(), []
  for f in garde:
    cle = (norm(f['nom']), f['etat'])
    if cle in vus: stats['même nom français (gardé le premier)'] = stats.get('même nom français (gardé le premier)', 0) + 1; continue
    vus.add(cle); fiches.append(f)
  if len(fiches) > US_MAX:
    stats['au-delà du plafond de sélection'] = len(fiches) - US_MAX
    fiches = fiches[:US_MAX]
  fiches.sort(key=lambda f: (f['famille'], norm(f['nom'])))
  for f in fiches:
    if f['id'] in ETAT_MANUEL: f['etat'] = ETAT_MANUEL[f['id']]
    if f.pop('doute', None):
      a_verifier.append({'id': f['id'], 'nom': f['nom'], 'raison': 'cru ou cuit à relire : « raw/unprepared » et une cuisson dans le nom anglais'
                         + (' ; relu à la main' if f['id'] in ETAT_MANUEL else ''), 'etat_choisi': f['etat']})
  return fiches

# --- Royaume-Uni et Allemagne ----------------------------------------------------------------------------------------
def fabriquer_eu(pays, brut):
  lire, trier, cle, src = {'gb': (EU.lire_gb, EU.trier_gb, 'en', 'cofid'), 'de': (EU.lire_de, EU.trier_de, 'de', 'bls')}[pays]
  noms = EU.noms_fr(os.path.join(HERE, f'aliments_noms_{pays}.tsv'))
  fiches, vus, sans, doubles = [], {}, [], []
  for f in trier(lire(chemin_source(brut, src))):
    nom = noms.get(f['id'])
    if not nom: sans.append(f['id']); continue
    f['nom'] = nom
    f['etat'] = (EU.etat_en if pays == 'gb' else EU.etat_de)(f[cle], f['famille'] in FAM_ETAT)
    k = norm(nom)  # le nom français est la clé du journal et des traductions : un seul aliment par nom
    if k in vus: doubles.append((nom, f[cle], vus[k])); continue
    vus[k] = f[cle]; fiches.append(f)
  fiches.sort(key=lambda f: (f['famille'], norm(f['nom'])))
  return fiches, sans, doubles

# --- programme principal ---------------------------------------------------------------------------------------------
def fabriquer_fr(brut, a_verifier):
  fiches = []
  for a in lire_ciqual(chemin_source(brut, 'ciqual')):
    v = a['v']
    if None in (v['kcal'], v['p'], v['c'], v['f']):
      a_verifier.append({'id': a['id'], 'nom': a['nom'], 'raison': 'valeur manquante (kcal, protéines, glucides ou lipides) : pas dans la base'})
      continue
    fam = famille_ciq(a['ssgrp'], a['grp'], a['nom'])
    etat, doute = etat_fr(a['nom'], fam)
    if a['id'] in ETAT_MANUEL: etat, doute = ETAT_MANUEL[a['id']], (doute or '') + ' ; relu à la main'
    if doute: a_verifier.append({'id': a['id'], 'nom': a['nom'], 'raison': 'cru ou cuit à relire : ' + doute, 'etat_choisi': etat})
    fiches.append({'id': a['id'], 'nom': a['nom'], 'etat': etat, 'famille': fam, 'src': 'ciq', 'v': v})
  return fiches

def main():
  ap = argparse.ArgumentParser()
  ap.add_argument('--brut', default=os.path.join(REPO, '.private', 'donnees', 'aliments-brut'))
  args = ap.parse_args()
  os.makedirs(OUT, exist_ok=True)
  a_verifier = []
  pool = ProcessPoolExecutor(2)  # gros classeurs lus en même temps que les autres
  eu_p = pool.map(fabriquer_eu, ('gb', 'de'), (args.brut, args.brut))
  fr = fabriquer_fr(args.brut, a_verifier)
  ajouter_es(fr)
  us = fabriquer_us(args.brut, a_verifier)
  rapport, eu = {}, {}
  for pays, (fiches, sans, doubles) in zip(('gb', 'de'), eu_p):
    eu[pays] = fiches
    rapport[pays + ' écartés'] = {'sans nom français': len(sans), 'même nom français': len(doubles)}
  for f in us: f['portion'] = EU.portion('us', f['en'])
  for pays in eu:
    for f in eu[pays]: f['portion'] = EU.portion(pays, f['en'])
  for pays, fiches in (('fr', fr), ('us', us), *eu.items()):
    vus = {}
    for f in fiches:
      cle = (norm(f['nom']), f['etat'])
      if cle in vus: raise SystemExit(f'Doublon nom + état ({pays}) : {f["nom"]}')
      vus[cle] = f['id']
      e = kcal_ecart(f['v'], f['src'])
      if e is not None and e > 0.15:
        a_verifier.append({'id': f['id'], 'nom': f['nom'], 'raison': f'calories à revoir : {rnd(f["v"]["kcal"])} kcal écrites, '
                           f'{rnd(kcal_attendu(f["v"]))} par 4P+4G+9L sans les fibres (écart > 15 % une fois les fibres comptées) ; gardé tel quel (valeur officielle)'})
    path, poids = ecrire(pays, fiches)
    if poids > PLAFOND: raise SystemExit(f'{path} pèse {poids} octets : plafond de 1,5 Mo dépassé')
    rapport[pays] = {'fiches': len(fiches), 'octets': poids}
  es_path, es_poids = ecrire_mots_es(OUT)
  rapport['es'] = {'octets': es_poids, 'fiches_avec_nom_es': sum(1 for f in fr if f.get('es'))}
  corresp = correspondance(fr, os.path.join(HERE, 'aliments_corresp.json'))
  rapport['corresp'] = corresp
  with open(os.path.join(HERE, 'aliments_a_verifier.json'), 'w', encoding='utf-8', newline='\n') as fh:
    json.dump({'fabrique': '2026-12-18', 'nombre': len(a_verifier), 'aliments': a_verifier}, fh, ensure_ascii=False, indent=1)
    fh.write('\n')
  rapport['a_verifier'] = len(a_verifier)
  print(json.dumps(rapport, ensure_ascii=False, indent=1))

if __name__ == '__main__':
  main()
