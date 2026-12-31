# Repère les fiches du catalogue déjà présentes dans l'app (nos exercices, leurs variantes, free-exercise-db).
import json, os, re, sys, unicodedata

STOP = {'the', 'with', 'on', 'a', 'to', 'of', 'and', 'in', 'medium', 'grip', 'standard', 'version', 'exercise', 'movement',
        'de', 'du', 'la', 'le', 'les', 'l', 'd', 'a', 'au', 'aux', 'avec', 'en', 'sur', 'des', 'et', 'un', 'une'}
SYN = {'alternating': 'alternate', 'dumbbells': 'dumbbell', 'db': 'dumbbell', 'barbells': 'barbell', 'curls': 'curl', 'raises': 'raise',
       'presses': 'press', 'pushups': 'pushup', 'pullups': 'pullup', 'chinups': 'chinup', 'flyes': 'fly', 'flys': 'fly', 'flies': 'fly',
       'rows': 'row', 'extensions': 'extension', 'lunges': 'lunge', 'squats': 'squat', 'crunches': 'crunch', 'kickbacks': 'kickback',
       'kettlebells': 'kettlebell', 'cables': 'cable', 'lever': 'machine', 'leverage': 'machine', 'bands': 'band', 'deadlifts': 'deadlift',
       'shrugs': 'shrug', 'dips': 'dip', 'situps': 'situp', 'thrusts': 'thrust', 'bridges': 'bridge', 'jacks': 'jack', 'burpees': 'burpee',
       'climbers': 'climber', 'twists': 'twist', 'presse': 'press', 'tricep': 'triceps', 'bicep': 'biceps', 'single': 'one', 'arm': '',
       'leg': '', 'seated': 'seated', 'pulldowns': 'pulldown', 'pull': 'pull', 'ups': 'up', 'smr': 'foam'}


def toks(s):
  s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
  s = s.replace('push-up', 'pushup').replace('push up', 'pushup').replace('pull-up', 'pullup').replace('pull up', 'pullup').replace('chin-up', 'chinup').replace('sit-up', 'situp')
  t = [SYN.get(x, x) for x in re.findall(r'[a-z0-9]+', s)]
  return frozenset(x for x in t if x and x not in STOP)


def slug_var(s):
  # même règle que slugVar() de program.js et exlib.slug_var (clé « v_<parent>_<slug> » d'une variante)
  s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
  return re.sub(r'^_|_$', '', re.sub(r'[^a-z0-9]+', '_', s))[:40]


def existing(repo):
  tools = os.path.join(repo, 'dev', 'tools'); src = os.path.join(repo, 'dev', 'src')
  db = {x['id']: x for x in json.load(open(os.path.join(tools, 'fedb-exercises.json')))}
  fr = json.load(open(os.path.join(tools, 'exlib_fr.json')))
  mob = json.load(open(os.path.join(repo, 'mobile', 'src', 'data', 'exlib.json')))
  out = []  # (id de l'app, nom FR, [noms EN])
  for r in mob['lib']:
    if not str(r[0]).startswith('cat_'): out.append(('f_' + r[0], r[1], [r[2]]))  # les fiches du catalogue elles-mêmes ne comptent pas
  data = open(os.path.join(src, 'data.js'), encoding='utf-8').read()
  for k, n in re.findall(r'ex\("(\w+)","([^"]+)"', data): out.append((k, n, mob['en'].get(k, [])))
  # variantes de nos exercices (noms FR dans program.js)
  prog = open(os.path.join(src, 'program.js'), encoding='utf-8').read()
  i = prog.index('const EX_DB = {') + len('const EX_DB = '); j = prog.index('\n};', i) + 2
  exdb = json.loads(re.sub(r'(^|\n)(\s*)(\w+): \[', r'\1\2"\3": [', prog[i:j]))
  for root, (c, img, vs) in exdb.items():
    for v in vs:
      out.append((v[3] or f'v_{root}_{slug_var(v[1])}', v[1], [db[v[4]]['name']] if v[4] in db else []))
  return out


EQW = {'barre', 'barbell', 'halteres', 'haltere', 'dumbbell', 'machine', 'smith', 'poulie', 'cable', 'basse', 'haute', 'elastique', 'band',
       'kettlebell', 'kettlebells', 'corps', 'poids', 'guidee', 'disques', 'ez', 'trap', 'bar', 'convergente', 'convergent', 'lever'}
EQW -= {'basse', 'haute'}


def fine_eq(name, code=None):
  n = name.lower()
  if code: return {'machine_libre': 'machine', 'barre_ez': 'barre', 'safety_bar': 'barre', 'landmine': 'barre', 'lest': 'corps',
                   'banc': 'corps', 'barre_traction': 'corps', 'paralleles': 'corps', 'aucun': 'corps', 'chaise': 'corps'}.get(code, code)
  for k, rx in [('smith', r'smith'), ('poulie', r'poulie|cable|câble|corde'), ('elastique', r'élastique|elastique|band'),
                ('kettlebell', r'kettlebell'), ('halteres', r'haltère|haltere|dumbbell'), ('trap_bar', r'trap|hex'),
                ('barre', r'barre|barbell'), ('machine', r'machine|presse|pec deck'), ('corps', r'poids du corps|bodyweight')]:
    if re.search(rx, n): return k
  return None


def base(tokens):
  return frozenset(t for t in tokens if t not in EQW)


def ptoks(name):
  # « poulie basse / haute » = du matériel ; « barre basse » (squat) = une variante
  return toks(re.sub(r'(poulie|cable|câble) (basse|haute)', r'\1', name.lower()))


def find_dups(fiches, repo):
  ex = existing(repo)
  idx_en, idx_fr = {}, {}
  # à nom égal, nos exercices d'abord, puis leurs variantes, puis free-exercise-db
  for k, n, ens in sorted(ex, key=lambda e: 2 if e[0].startswith('f_') else 1 if e[0].startswith('v_') else 0):
    idx_fr.setdefault(toks(n), k)
    for e in ens: idx_en.setdefault(toks(e), k)
  # 2e passe : même mouvement (mots hors matériel) et même matériel, pour nos exercices et leurs variantes
  # (« Fente bulgare » haltères = « Fente bulgare (haltères) » ; variante « Au Smith » de la fente bulgare = « … (Smith machine) »)
  tools = os.path.join(repo, 'dev', 'tools'); mob = json.load(open(os.path.join(repo, 'mobile', 'src', 'data', 'exlib.json')))
  eqm = mob.get('eq', {}); idx_b = {}
  names = {k: n for k, n, _ in ex}
  for k, n, _ in ex:
    if k.startswith('f_'): continue
    full = n
    if k.startswith('v_'):
      root = k[2:].split('_')[0]
      par = next((names[r] for r in names if not r.startswith(('v_', 'f_')) and k.startswith('v_' + r + '_')), '')
      full = par + ' ' + n
    e = fine_eq(full) or {'halteres': 'halteres', 'barre': 'barre', 'poulie': 'poulie', 'machine': 'machine', 'corps': 'corps'}.get(eqm.get(k))
    b = base(ptoks(full))
    if b and e: idx_b.setdefault((b, e), k)
  dup = {}
  for f in fiches:
    k = idx_en.get(toks(f['nom_en'])) or idx_fr.get(toks(f['nom'])) or idx_b.get((base(ptoks(f['nom'])), fine_eq(f['nom'], f['materiel'])))
    if k: dup[f['id']] = k
  # nos exercices de départ passent en premier : la fiche qui leur correspond va sur NOTRE exercice
  ours = {k for k, _, _ in ex if not k.startswith(('f_', 'v_'))}
  for fid, k in NOS_EXERCICES.items():
    if k in ours and any(f['id'] == fid for f in fiches): dup[fid] = k
  for fid in PAS_LES_MEMES: dup.pop(fid, None)
  return dup, len(ex)


# Fiches du catalogue = un de nos 40 exercices de départ (même mouvement, même matériel ; vérifié un par un le 09/12 :
# nom, matériel et photo de free-exercise-db de EX_DB). Les règles de noms ci-dessus ne les trouvaient pas (pluriels,
# précisions « – poulie basse (cuff) »…) ou les rangeaient sur l'exercice free-exercise-db du même nom anglais :
# notre exercice restait alors sans fiche ni rang de popularité (il passait après son doublon dans « Populaires »).
NOS_EXERCICES = {
  'elevations_laterales_unilaterales_poulie_basse': 'lat_raise_cable',
  'elevations_laterales_halteres': 'lat_raise_db',
  'developpe_epaules_machine_guidee': 'shoulder_press',  # photo Machine_Shoulder_Military_Press, matériel machine
  'face_pull_poulie_corde': 'face_pull',
  'extension_au_dessus_de_la_tete_poulie_corde': 'tri_oh_cable',  # photo Cable_Rope_Overhead_Triceps_Extension
  'extension_poulie_haute_unilaterale': 'tri_push_uni',
  'extension_poulie_haute_corde': 'tri_push_rope',
  'curl_derriere_le_corps_poulie_bayesian': 'bayesian_curl',
  'developpe_incline_machine_guidee': 'incline_press_machine',
  'ecarte_pec_deck_machine': 'pec_fly_machine',
  'tirage_horizontal_prise_serree_neutre_poulie_basse_triangle': 'row_neutral_close',
  'tirage_horizontal_prise_large_pronation_poulie_basse': 'row_pron_wide',
  'presse_a_cuisses_a_45_machine': 'leg_press',
  'fentes_avant_halteres': 'lunges',  # photo Dumbbell_Lunges
  'adduction_assise_machine': 'adductor_machine',
  'abduction_assise_machine': 'abductor_machine',
}


# Même nom anglais, mais pas le même exercice (31/12) : « Air Bike » de free-exercise-db est un crunch au sol, pas le vélo à hélice.
PAS_LES_MEMES = ('velo_a_air_assault_echo_bike',)


if __name__ == '__main__':
  F = json.load(open(sys.argv[1])); repo = sys.argv[2]
  dup, n = find_dups(F, repo)
  print(n, 'exercices déjà dans l\'app ;', len(dup), 'fiches du catalogue en double ;', len(F) - len(dup), 'nouvelles')
  for fid, k in list(dup.items())[:80]: print(' ', fid, '→', k)
