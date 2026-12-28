# Royaume-Uni et Allemagne (27/12/2026, langues, étape C) : lecture, tri et familles. Appelé par aliments.py.
#   - Royaume-Uni : Public Health England, « Composition of foods integrated dataset (CoFID) », 2021, Open Government Licence v3.0,
#     https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid
#   - Allemagne : Max Rubner-Institut, « Bundeslebensmittelschlüssel (BLS), Version 4.0 », 2025, CC BY 4.0, https://www.blsdb.de/download
# Les noms officiels (anglais, allemand) sont gardés : ce sont eux qu'on montre dans l'appli en anglais ou en allemand.
# Le nom français (la clé des données : frigo, allergies, journal) vient de aliments_noms_gb.tsv et aliments_noms_de.tsv.
import io, os, re, zipfile
import xml.etree.ElementTree as ET

NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'

def _col(ref):
  n = 0
  for ch in re.match(r'[A-Z]+', ref).group(0): n = n * 26 + ord(ch) - 64
  return n - 1

def feuille(z, nom, ss):
  """Lit une feuille ligne à ligne (la table allemande fait 14 Mo compressés : jamais toute en mémoire)."""
  rid = re.search(r'<sheet [^>]*name="%s"[^>]*r:id="([^"]+)"' % re.escape(nom), z.read('xl/workbook.xml').decode('utf-8')).group(1)
  rels = z.read('xl/_rels/workbook.xml.rels').decode('utf-8')
  cible = next(re.search(r'Target="([^"]+)"', r).group(1) for r in re.findall(r'<Relationship [^>]+>', rels) if f'Id="{rid}"' in r)
  with z.open('xl/' + cible.lstrip('/').removeprefix('xl/')) as fh:
    for _, r in ET.iterparse(fh):
      if r.tag != NS + 'row': continue
      o = {}
      for c in r.findall(NS + 'c'):
        v = c.find(NS + 'v')
        if v is not None: o[_col(c.get('r'))] = ss[int(v.text)] if c.get('t') == 's' else v.text
      yield o; r.clear()

def chaines(z):
  return [''.join(t.text or '' for t in si.iter(NS + 't')) for si in ET.fromstring(z.read('xl/sharedStrings.xml')).iter(NS + 'si')]

ZERO = {'tr', 'traces', '<lod', '<loq', '<lod or <loq'}
def num(s):
  """« Tr », « <LOD », « <LOQ » (sous le seuil de mesure) = 0 ; « N », « - » ou vide = inconnu ; « (0.5) » = estimé, gardé."""
  s = (s or '').strip().strip('()').strip()
  if s.lower() in ZERO: return 0.0
  try: x = float(s)
  except ValueError: return None
  return max(0.0, x)

# --- Royaume-Uni -----------------------------------------------------------------------------------------------------
GB_COLS = {
  '1.3 Proximates': {'p': 'PROT', 'c': 'CHO', 'f': 'FAT', 'kcal': 'KCALS', 'sugar': 'TOTSUG', 'alcool': 'ALCO', 'fib': 'AOACFIB', 'fib2': 'ENGFIB', 'satfat': 'SATFOD', 'satfat2': 'SATFODx6'},
  '1.4 Inorganics': {'sodium': 'NA', 'potassium': 'K', 'calcium': 'CA', 'magnesium': 'MG', 'iron': 'FE', 'zinc': 'ZN'},
  '1.5 Vitamins': {'vitA': 'RETEQU', 'vitD': 'VITD', 'vitE': 'VITE', 'vitB6': 'VITB6', 'vitB12': 'VITB12', 'folate': 'FOLT', 'vitC': 'VITC'},
}
# groupe CoFID (le plus précis d'abord) → famille de l'app
GB_FAM = {'AB': 'plat', 'AE': 'plat', 'AF': 'pain', 'AG': 'pain', 'AI': 'pdj', 'AK': 'biscuit', 'AM': 'biscuit', 'AN': 'biscuit', 'AO': 'biscuit',
          'AP': 'biscuit', 'AS': 'biscuit', 'AT': 'plat', 'A': 'feculent', 'BH': 'boisson', 'BL': 'fromage', 'BP': 'glace', 'BR': 'biscuit',
          'BTM': 'mg', 'BV': 'plat', 'B': 'laitier', 'CDH': 'biscuit', 'CD': 'plat', 'C': 'oeuf', 'DA': 'pdt', 'DB': 'legumineuse', 'DR': 'plat',
          'D': 'legume', 'FC': 'boisson', 'F': 'fruit', 'G': 'oleagineux', 'H': 'epice', 'JR': 'plat', 'J': 'poisson', 'MAA': 'charcuterie',
          'MC': 'volaille', 'MIG': 'plat', 'MI': 'charcuterie', 'MR': 'plat', 'M': 'viande', 'O': 'mg', 'P': 'boisson', 'Q': 'alcool',
          'SN': 'biscuit', 'S': 'sucre', 'WA': 'plat', 'W': 'sauce'}
# écartés : pesés avec os, peau ou noyau (valeurs faussées), saisons du lait, marques, bains d'huile en double, lait maternel
GB_ECARTE = re.compile(r"weighed|\bas purchased\b|\bhuman\b|infant|summer|winter|\bin (corn|rapeseed|blended|commercial|lard|dripping|olive|groundnut|safflower)\b"
                       r"|corn oil|blended oil|dripping,|complan|ovaltine|lucozade|build[- ]?up|mars bar|pringle|horlicks|milo\b|bovril|marmite|ribena|own brand|quarter pounder", re.I)

def famille_gb(code, nom):
  n = nom.lower()
  for k in (code[:3], code[:2], code[:1]):
    if k in GB_FAM: fam = GB_FAM[k]; break
  else: return 'autre'
  if code.startswith('J') and re.search(r'curry|pie|batter|breadcrumb|homemade|retail|takeaway', n): return 'plat'
  if code.startswith('M') and re.search(r'\bcurry|takeaway|chilli con', n): return 'plat'
  if code in ('DG', 'D') and re.search(r'homemade|curry', n): return 'plat'
  if code.startswith('S') and not code.startswith('SN'): return 'sucre'
  return fam

def lire_gb(path):
  z = zipfile.ZipFile(path); ss = chaines(z); fiches = {}
  for nom, cols in GB_COLS.items():
    idx = {}
    for i, r in enumerate(feuille(z, nom, ss)):
      if i == 1:
        for cle, code in cols.items(): idx[cle] = next(k for k, v in r.items() if v.strip() == code)
      if i < 3: continue
      code = (r.get(0) or '').strip()
      if not code: continue
      f = fiches.setdefault(code, {'id': 'cofid:' + code, 'src': 'cofid', 'v': {}})
      if 'en' not in f: f['en'] = re.sub(r'\s+', ' ', r.get(1, '')).replace('`', "'").strip(); f['grp'] = (r.get(3) or '').strip()
      for cle, k in idx.items(): f['v'][cle] = num(r.get(k))
  out = []
  for f in fiches.values():
    v = f['v']
    # fibres : méthode AOAC (celle des étiquettes) ; à défaut l'ancienne mesure britannique (un peu plus basse)
    f2, s2 = v.pop('fib2'), v.pop('satfat2')
    if v['fib'] is None: v['fib'] = f2
    if v['satfat'] is None: v['satfat'] = s2
    v['salt'] = None if v['sodium'] is None else v['sodium'] * 2.5 / 1000
    v['polyols'] = v['acides'] = None
    f['famille'] = famille_gb(f['grp'], f['en'])
    out.append(f)
  return out

def trier_gb(fiches):
  noms = {f['en'] for f in fiches}
  out, vus = [], set()
  for f in fiches:
    en = f['en']
    if GB_ECARTE.search(en) or None in (f['v'][k] for k in ('kcal', 'p', 'c', 'f')): continue
    if 'in salted water' in en and en.replace('in salted water', 'in unsalted water') in noms: continue
    if en.lower() in vus: continue
    vus.add(en.lower()); out.append(f)
  return out

GB_CRU = re.compile(r'\b(raw|uncooked)\b', re.I)
GB_CUIT = re.compile(r'\b(boiled|grilled|roasted|roast|baked|fried|stewed|poached|steamed|casseroled|braised|microwaved|cooked|barbecued|scrambled|re-heated|reheated)\b', re.I)
def etat_en(en, etats_ok):
  if not etats_ok: return ''
  cru, cuit = bool(GB_CRU.search(en)), bool(GB_CUIT.search(re.sub(r'uncooked', '', en, flags=re.I)))
  return 'cru' if cru and not cuit else 'cuit' if cuit and not cru else ''

# --- Allemagne -------------------------------------------------------------------------------------------------------
DE_COLS = {'kcal': 'ENERCC', 'p': 'PROT625', 'f': 'FAT', 'c': 'CHO', 'fib': 'FIBT', 'alcool': 'ALC', 'acides': 'OA', 'polyols': 'POLYL', 'sugar': 'SUGAR',
           'satfat': 'FASAT', 'salt': 'NACL', 'calcium': 'CA', 'iron': 'FE', 'magnesium': 'MG', 'potassium': 'K', 'zinc': 'ZN', 'vitA': 'VITA',
           'vitD': 'VITD', 'vitE': 'VITE', 'vitC': 'VITC', 'vitB6': 'VITB6', 'folate': 'FOL', 'vitB12': 'VITB12'}
MICRO_UG = {'vitA', 'vitD', 'folate', 'vitB12'}  # en µg chez nous ; les autres vitamines et minéraux en mg, le reste en g ou kcal
MG_CLES = {'calcium', 'iron', 'magnesium', 'potassium', 'zinc', 'vitE', 'vitC', 'vitB6'}
EN_G = {'g': 1.0, 'mg': 1e-3, 'µg': 1e-6, 'μg': 1e-6}

def lire_de(path):
  ext = zipfile.ZipFile(path)
  z = zipfile.ZipFile(io.BytesIO(ext.read('BLS_4_0_2025_DE/BLS_4_0_Daten_2025_DE.xlsx'))); ss = chaines(z)
  out, idx = [], {}
  for i, r in enumerate(feuille(z, 'BLS_4_0_Daten_2025_DE', ss)):
    if i == 0:
      tetes = {}
      for k, h in r.items():
        m = re.match(r'(\S+) .*\[(\S+?)/100 ?g\]\s*$', h.replace('\n', ' '))
        if m: tetes[m.group(1)] = (k, m.group(2))
      for cle, code in DE_COLS.items():
        if code not in tetes: raise SystemExit(f'Colonne BLS introuvable : {code} parmi {sorted(tetes)}')
        k, u = tetes[code]
        voulu = 'kcal' if cle == 'kcal' else 'µg' if cle in MICRO_UG else 'mg' if cle in MG_CLES else 'g'
        idx[cle] = (k, 1.0 if cle == 'kcal' else EN_G[u] / EN_G[voulu])  # l'unité écrite dans l'en-tête commande la conversion
      continue
    code = (r.get(0) or '').strip()
    if not code: continue
    v = {}
    for cle, (k, mult) in idx.items():
      x = num(r.get(k)); v[cle] = None if x is None else round(x * mult, 6)
    net = lambda s: re.sub(r'\s+', ' ', s or '').strip()
    out.append({'id': 'bls:' + code, 'src': 'bls', 'de': net(r.get(1)), 'en': net(r.get(2)), 'grp': code[0], 'v': v})
  for f in out: f['famille'] = famille_de(f['grp'], f['de'], f['id'][4:])
  return out

DE_FAM = {'B': 'pain', 'C': 'feculent', 'D': 'biscuit', 'E': 'feculent', 'F': 'fruit', 'G': 'legume', 'H': 'oleagineux', 'K': 'pdt', 'M': 'laitier',
          'N': 'boisson', 'P': 'alcool', 'Q': 'mg', 'R': 'sauce', 'S': 'sucre', 'T': 'poisson', 'U': 'viande', 'V': 'volaille', 'W': 'charcuterie',
          'X': 'plat', 'Y': 'plat'}
def famille_de(l, nom, code):
  n = nom.lower()
  if l == 'C' and re.search(r'müsli|flakes|gepufft|pops|cerealien|cornflakes|riegel', n): return 'pdj'
  if l == 'E' and re.match(r'(hühner|enten|gänse|wachtel|puten)?ei(gelb|klar|weiß|er)?\b', n) and 'teigwaren' not in n: return 'oeuf'
  if l == 'F' and re.search(r'saft|nektar|smoothie', n): return 'boisson'
  if l == 'H' and re.search(r'drink|getränk', n): return 'boisson'
  if l == 'H' and code[1] in '78' or l == 'H' and re.search(r'soja|bohne|linse|erbse|lupine|tofu|tempeh', n): return 'legumineuse'
  if l == 'K' and not re.search(r'kartoffel|gnocchi|pommes|rösti|kloß|klöße|knödel|kroketten|püree|batate|maniok|topinambur|yam|taro', n): return 'legume'
  if l == 'M' and re.search(r'käse|gouda|emmentaler|mozzarella|brie|camembert|feta|parmesan|cheddar|halloumi|tilsiter|edamer|münster|roquefort|gorgonzola|ricotta|mascarpone', n): return 'fromage'
  if l == 'R' and re.search(r'pfeffer|gewürz|salz|kräuter|zimt|kümmel|hefe|gelatine', n): return 'epice'
  if l == 'S' and 'speiseeis' in n or l == 'S' and re.search(r'\beis\b|sorbet', n): return 'glace'
  if l == 'V' and re.match(r'(rind|schwein|kalb|schaf|lamm|hammel|ziege|reh|hirsch|wildschwein|hase|kaninchen|pferd|elch|ren)', n): return 'viande'
  return DE_FAM.get(l, 'autre')

DE_RARE = re.compile(r'\b(hirn|lunge|milz|bries|euter|pansen|hoden|schwarte|blut|herz|zunge|niere|magen|kutteln|kopf|schwanz|ohr|füße|brät|teig, roh|füllung für|'
                     r'für gebäck|creme für|zuckeraustauschstoff|biskuitboden|boden)\b|säuglings|muttermilch|frauenmilch|für diabetiker|teig .*roh$|sahnecreme für|elch|rentier|pferd|hammel|ziege\b', re.I)
CUISSONS_DE = [r' ?,? ?gebraten,? ohne Fett \(Ofen\)$', r',? ?geschmort ohne Fett$', r',? ?gedämpft$', r',? ?pochiert$']
def trier_de(fiches):
  """7 140 fiches : trop pour une recherche claire et un petit fichier. On garde les aliments courants ; on retire le surgelé et les
  cuissons presque identiques quand la fiche simple existe, les abats et animaux rares, et les plats au nom très long."""
  cle = lambda t: re.sub(r'[\s,]+', ' ', t).strip().lower()  # « Lachs, gegrillt » = « Lachs gegrillt »
  noms = {cle(f['de']) for f in fiches}; out, vus = [], set()
  nu = lambda t: re.sub(r',? ?tiefgefroren', '', t)
  for f in fiches:
    de = f['de']
    if None in (f['v'][k] for k in ('kcal', 'p', 'c', 'f')) or DE_RARE.search(de): continue
    if 'tiefgefroren' in de and any(cle(nu(de) + x) in noms for x in ('', ' roh', ' gekocht')): continue
    if f['grp'] in 'XY' and len(de) > 34: continue
    if f['famille'] == 'glace' and 'gemischt' in de and len(de) > 30: continue
    m = next((re.sub(p, '', de) for p in CUISSONS_DE if re.search(p, de)), None)
    if m and any(cle(m + ' ' + t) in noms for t in ('gekocht', 'gedünstet', 'gebraten ohne Fett (Pfanne)')): continue
    if cle(de) in vus: continue
    vus.add(cle(de)); out.append(f)
  return out

DE_CRU = re.compile(r'\b(roh|rohe[rs]?)\b', re.I)
DE_CUIT = re.compile(r'\b(gekocht|gebraten|gebacken|gegrillt|gedünstet|gedämpft|geschmort|pochiert|frittiert)\w*', re.I)
def etat_de(de, etats_ok):
  if not etats_ok: return ''
  cru, cuit = bool(DE_CRU.search(de)), bool(DE_CUIT.search(de))
  return 'cru' if cru and not cuit else 'cuit' if cuit and not cru else ''

# --- noms français ---------------------------------------------------------------------------------------------------
def noms_fr(path):
  out = {}
  if os.path.isfile(path):
    for l in open(path, encoding='utf-8'):
      c = l.rstrip('\n').split('\t')
      if len(c) == 2 and not l.startswith('#'): out[c[0]] = c[1]
  return out

# --- portion habituelle proposée à la saisie (grammes ; ordre de grandeur du pays, à valider : œuf, tranche, verre, pinte…) -----------
# (nom anglais officiel, [GB, DE, US]) : première règle qui convient ; None = 100 g comme avant.
PORTIONS = [(re.compile(r, re.I), g) for r, g in [
  (r'^(eggs?, chicken, whole|chicken egg (raw|boiled|poached|baked|fried)|egg, whole)(?!.*(dried|powder|frozen))', (50, 55, 50)),
  (r'^(eggs?, chicken, white|chicken egg white|egg, white)(?!.*(dried|powder|frozen))', (33, 35, 33)), (r'^(eggs?, chicken, yolk|chicken egg yolk|egg, yolk)(?!.*(dried|powder|frozen))', (17, 19, 17)),
  (r'^crumpets?\b', (45, None, None)), (r'^bagels?\b', (85, 85, 100)), (r'^croissants?\b', (50, 60, 57)), (r'^(bread rolls?|rolls?)\b', (50, 50, 45)),
  (r'^(wheat|rye|wholemeal|mixed|spelt|white|multigrain|rye-wheat|wheat-rye)[\w -]* roll\b', (None, 50, None)), (r'^pretzel (salted|\(visible)', (None, 85, None)),
  (r'^bread, (white|brown|wholemeal|wheatgerm|granary|malted|rye|wheat|whole|multi)', (38, None, 28)), (r'^(rye|wheat|wholemeal|spelt|mixed)[\w -]*bread\b(?!.*(roll|crumb|soup|dumpling|pudding))', (None, 50, None)), (r'^white bread/|toast bread', (None, 30, None)),
  (r'^tortilla, ', (60, 60, 45)),
  (r'^bananas?(, flesh only|, raw| raw|, ripe|$)', (100, 120, 118)), (r'^apples?(, eating, raw|,? raw| peeled, raw)(?!.*cooked)', (130, 150, 180)), (r'^oranges?(, flesh only|,? raw)', (120, 150, 140)), (r'^avocados?\b(?!.*(dip|oil))', (75, 80, 70)),
  (r'^milk, (1%|skimmed|semi|whole, (past|UHT)|reduced fat, fluid|whole, 3|nonfat, fluid|lowfat, fluid)|^(whole milk|milk low-fat), (fresh|[13])', (200, 200, 245)),
  (r'^(orange|apple|grape|pineapple|multivitamin) juice(?!.*(undiluted|concentrate, un|spritzer))', (150, 200, 248)), (r'^cola\b|carbonated beverage, cola', (330, 330, 355)),
  (r'^yogh?urt\b(?!.*(powder|cake|torte|sauce|dressing|coated))', (125, 150, 170)), (r'crispbread', (10, 10, 10)), (r'^(butter|fat spread|margarine)\b(?!.*(milk|käse|cheese|head|oil|lettuce|biscuit|torte|cake|cream|cookie|puff))', (10, 10, 14)), (r'^oil,|\boil$', (11, 10, 14)),
  (r'^honey$|^jam\b|^peanut butter\b', (15, 20, 21)), (r'^cheese, (cheddar|hard|gouda|edam|red|double|swiss|monterey|provolone|mozz)|^(gouda|emmental|edam|tilsit|butterkäse)', (30, 30, 28)),
  (r'^(lager|beer, bitter|stout)', (568, None, None)), (r'^(pilsner beer|wheat beer|beer)( alcohol-free)?$', (None, 500, None)), (r'beverage, beer', (None, None, 355)),
  (r'^(wine, (red|white|rose)|(red|white|rosé) wine (dry|medium|sweet))', (175, 200, 148)), (r'beverage, wine', (None, None, 148)), (r'^(coffee|tea),? .*infusion', (200, 200, None)),
  (r'^(sausages, pork|bratwurst)', (57, 120, 75)), (r'^bacon rashers', (25, None, None)), (r'^biscuits, digestive', (15, None, None)), (r'^(breakfast cereal|muesli)', (40, 60, None)),
  (r'^(rice|pasta)\b.*(boiled|cooked)', (180, 180, 158)), (r'^potatoes\b.*(boiled|baked)|^potato (peeled|unpeeled).*boiled', (175, 200, 150)),
]]
def portion(pays, en):
  k = {'gb': 0, 'de': 1, 'us': 2}[pays]
  return next((g[k] for r, g in PORTIONS if r.search(en)), None)
