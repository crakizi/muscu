# Générateur du catalogue d'exercices (bloc « Exercices », livraison 1, décidé avec Vuthy le 29-30/11/2026).
# Source : free-exercise-db (domaine public, The Unlicense), version figée @f00c92c → tools/fedb-exercises.json.
# Produit : src/exlib.js (moteur web) et ../mobile/src/data/exlib.json (app iPhone : recherche + injection par le pont).
# Lancer : cd dev && python3 -I tools/exlib.py
import json, os, re, sys, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
DEV = os.path.dirname(HERE)

EQ = {'cable': 'poulie', 'dumbbell': 'halteres', 'machine': 'machine', 'barbell': 'barre', 'e-z curl bar': 'barre', 'body only': 'corps'}
KIND = {'strength': 'muscu', 'powerlifting': 'muscu', 'stretching': 'etirement', 'cardio': 'cardio', 'plyometrics': 'sauts',
        'olympic weightlifting': 'halterophilie', 'strongman': 'strongman'}
OBLIQUE = r'oblique|twist|side bend|windmill|wood ?chop|russian|bicycle|heel touch|saxon|landmine 180|side bridge|side plank|rotation'


def _n(e):
  return (e['name'] + ' ' + e['id']).lower().replace('_', ' ')


def _one(m, n):
  """Un muscle de free-exercise-db → muscles de l'app (MUSCLES de data.js), précisé d'après le nom de l'exercice."""
  if m == 'shoulders':
    if re.search(r'external rotation|internal rotation|rotator|cuban', n): return ['rot_cuff']
    if re.search(r'rear|reverse fl|face pull|bent.?over.*(raise|fly)|posterior|pull apart|back fly', n): return ['delt_post']
    if re.search(r'lateral|side raise|deltoid raise|upright.*row|lu raise|\by raise', n): return ['delt_lat']
    return ['delt_ant']
  if m == 'chest': return ['pec_up'] if re.search(r'incline|low.?to.?high|svend', n) else ['pec_mid']
  if m == 'biceps':
    if re.search(r'hammer|reverse|zottman|pronated', n): return ['brachialis', 'brachioradialis']
    return ['biceps_long', 'biceps_short']
  if m == 'triceps':
    return ['triceps_long'] if re.search(r'overhead|french|skull|lying|behind|tate|extension.*(incline|decline)|(incline|decline).*extension|jm press', n) else ['triceps_latmed']
  if m == 'abdominals': return ['obliques', 'abs'] if re.search(OBLIQUE, n) else ['abs']
  return {'lats': ['lats'], 'middle back': ['traps_mid'], 'lower back': ['erectors'], 'traps': ['traps_up'], 'neck': ['traps_up'],
          'glutes': ['glutes_max'], 'abductors': ['glutes_med'], 'adductors': ['adductors'], 'quadriceps': ['quads'],
          'hamstrings': ['hamstrings'], 'calves': ['calves'], 'forearms': ['forearm']}[m]


def _uniq(xs):
  out = []
  for x in xs:
    if x not in out: out.append(x)
  return out


OVR = None
def map_muscles(e):
  """→ (principaux, secondaires) en muscles de l'app ; corrections à la main dans tools/exlib_muscles.json."""
  global OVR
  if OVR is None:
    p = os.path.join(HERE, 'exlib_muscles.json'); OVR = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
  if e['id'] in OVR: o = OVR[e['id']]; return list(o['prim']), list(o.get('sec', []))
  n = _n(e)
  prim = _uniq([x for m in e['primaryMuscles'] for x in _one(m, n)])
  # soulevés de terre notés « lombaires » seuls dans la base : fessiers et ischios d'abord
  if prim == ['erectors'] and re.search(r'deadlift|rack pull|atlas|keg', n): prim = ['glutes_max', 'hamstrings', 'erectors']
  sec = [x for x in _uniq([x for m in e['secondaryMuscles'] for x in _one(m, n)]) if x not in prim]
  return prim, sec


def measure_type(e):
  """Ce qu'on note par série (utilisé à partir de la livraison 3) : wr = kg × reps, r = reps seules, lest = +kg, assist = −kg, time, dist."""
  n, eq, cat = _n(e), e.get('equipment'), e.get('category')
  if re.search(r'assist', n): return 'assist'
  if cat == 'cardio': return 'dist' if re.search(r'running|jogging|walking|trail|skating|bicycling|recumbent|rowing', n) else 'time'
  if cat == 'stretching' or e.get('force') == 'static' or eq == 'foam roll': return 'time'
  if eq in (None, 'body only') and re.search(r'pull-?ups?\b|pullups|chin-?ups?\b|\bdips?\b|muscle.?up', n): return 'lest'
  if eq in (None, 'body only', 'bands', 'exercise ball'): return 'r'
  if re.search(r'push-?ups?\b|pushups', n) and 'weighted' not in n: return 'r'
  if cat == 'plyometrics' and eq not in ('medicine ball', 'kettlebells', 'dumbbell', 'barbell'): return 'r'
  return 'wr'


def ex_db(prog):
  """Table EX_DB de src/program.js (nos exercices et leurs variantes) lue en JSON."""
  i = prog.index('const EX_DB = {') + len('const EX_DB = '); j = prog.index('\n};', i) + 2
  return json.loads(re.sub(r'(^|\n)(\s*)(\w+): \[', r'\1\2"\3": [', prog[i:j]))


def used_photos(prog, ids):
  """Photos free-exercise-db déjà utilisées par nos exercices ou leurs variantes : ces entrées sont des doublons."""
  out = set()
  for root, (eq, img, vs) in ex_db(prog).items():
    if img in ids: out.add(img)
    for v in vs:
      if v[4] in ids: out.add(v[4])
  return out


def slug_var(s):
  """Même règle que slugVar() de program.js (clé « v_<parent>_<slug> » d'une variante)."""
  s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
  return re.sub(r'^_|_$', '', re.sub(r'[^a-z0-9]+', '_', s))[:40]


def _eq_from_name(n):
  n = n.lower()
  if re.search(r'élastique|elastique|ballon|swiss', n): return 'autre'
  if re.search(r'smith|machine|presse|pec deck', n): return 'machine'
  if re.search(r'poulie|corde|câble|cable', n): return 'poulie'
  if re.search(r'barre|\bez\b', n): return 'barre'
  if re.search(r'haltère', n): return 'halteres'
  if re.search(r'traction|dips|pompe|poids du corps|lest|au sol|copenhagen|plank|planche|gainage', n): return 'corps'
  return None


def our_eq(db, prog):
  """Matériel de nos exercices (EX_DB) et de leurs variantes (clé varKey), pour les pastilles de la recherche :
  1) celui de la photo dans la base ; 2) sinon d'après le nom ; 3) sinon la colonne d'EX_DB (libre → haltères)."""
  data = open(os.path.join(DEV, 'src', 'data.js'), encoding='utf-8').read()
  names = dict(re.findall(r'ex\("(\w+)","([^"]+)"', data))
  col = {'poulie': 'poulie', 'machine': 'machine', 'libre': 'halteres'}
  def pick(img, name, c):
    if img in db and db[img].get('equipment') in EQ: return EQ[db[img]['equipment']]
    return _eq_from_name(name) or col.get(c, 'autre')
  out = {}
  for root, (c, img, vs) in ex_db(prog).items():
    out[root] = pick(img, names.get(root, root), c)
    for v in vs:
      k = v[3] or f'v_{root}_{slug_var(v[1])}'
      if k not in out: out[k] = pick(v[4], v[1], v[0])  # le nom de la variante seul (« Poulie basse à la cheville »), puis sa colonne
  # nos exercices sans fiche de variantes : d'après le nom
  for k, n in names.items():
    if k not in out: out[k] = _eq_from_name(n) or 'autre'
  return out


def build(db, prog):
  """→ (EX_LIB, EX_EN). EX_LIB : [id, nom FR, nom EN, prim, sec, matériel, genre, mesure, synonymes, consignes, photo 1/0]."""
  fr = json.load(open(os.path.join(HERE, 'exlib_fr.json'), encoding='utf-8'))
  cp = os.path.join(HERE, 'exlib_cues.json'); cues = json.load(open(cp, encoding='utf-8')) if os.path.exists(cp) else {}
  used = used_photos(prog, set(db))
  en = {}
  for root, (eq, img, vs) in ex_db(prog).items():
    if img in db: en.setdefault(root, []).append(db[img]['name'])
    for v in vs:
      if v[4] in db: en.setdefault(v[3] or f'v_{root}_{slug_var(v[1])}', []).append(db[v[4]]['name'])
  lib, missing = [], []
  for fid in sorted(db):
    if fid in used: continue
    e = db[fid]; t = fr.get(fid)
    if t is None: missing.append(fid); continue
    name, syn = (t, []) if isinstance(t, str) else (t[0], t[1])
    prim, sec = map_muscles(e)
    lib.append([fid, name, e['name'], prim, sec, EQ.get(e.get('equipment'), 'autre'), KIND[e['category']], measure_type(e), syn, cues.get(fid, []), 1 if e['images'] else 0])
  if missing: raise SystemExit(f'{len(missing)} noms français manquent dans exlib_fr.json, ex. {missing[:5]}')
  return lib, en


# Catalogue de fiches (09/12/2026) : tools/catalogue.json, généré par tools/catalogue/build.py.
# Fiches nouvelles → lignes EX_LIB « cat_<id> » sans photo (place réservée à l'image) ; fiches déjà présentes dans l'app
# → seulement leurs étiquettes (famille, niveau, lieux, catégorie) dans EX_CAT, sans rien changer d'autre.
CAT_KIND = {'muscu': 'muscu', 'calisthenie': 'muscu', 'halterophilie': 'halterophilie', 'strongman': 'strongman',
            'cardio': 'cardio', 'aerobic': 'cardio', 'mobilite': 'etirement'}


def catalogue():
  p = os.path.join(HERE, 'catalogue.json')
  if not os.path.exists(p): return [], {}
  rows, meta = [], {}
  for f in json.load(open(p, encoding='utf-8')):
    tags = [f['famille'], f['niveau'], f['lieux'], f['categorie']]
    if f.get('doublon_de'): meta.setdefault(f['doublon_de'], tags); continue
    m = f['muscles']
    rows.append(['cat_' + f['id'], f['nom'], f['nom_en'], m['principaux'], m['secondaires'], f['pastille'], CAT_KIND[f['categorie']],
                 f['mesure'], [f['famille']], f['consignes'] + ['À éviter : ' + f['erreur'][0].lower() + f['erreur'][1:]], 0] + tags)
  return rows, meta


NIVPOP = {'essentiel': 0, 'courant': 1, 'specialise': 2}


def fiches():
  """Fiches complètes du catalogue (09/12), par id d'exercice de l'app : f_cat_<id> pour les nouvelles, l'id existant pour les
  fiches déjà dans l'app. Ligne : [description, astuces, erreurs, synonymes, alternatives (ids), variantes (ids), type,
  unilatéral 1/0, rang de popularité, niveau 0 essentiel / 1 courant / 2 spécialisé, rubrique (une des 7 catégories),
  nom de la fiche du catalogue (affiché pour les alternatives), charge des articulations (« e3c2p1 », 0 à 3 ; douleurs.js)]."""
  p = os.path.join(HERE, 'catalogue.json')
  if not os.path.exists(p): return {}
  F = json.load(open(p, encoding='utf-8'))
  app = {f['id']: (f.get('doublon_de') or 'f_cat_' + f['id']) for f in F}
  out = {}
  for f in F:
    k = app[f['id']]
    if k in out: continue  # deux fiches sur le même exercice déjà présent : la plus populaire garde la place
    out[k] = [f['description'], f['astuces'], f['erreurs'], f['synonymes'], [app[a] for a in f['alternatives']],
              [app[v] for v in f['variantes'] if app[v] != k], f['type'], 1 if f['unilateral'] else 0, f['popularite'],
              NIVPOP[f['niveau_pop']], f['rubrique'], f['nom'], f.get('articulations', '')]
  return out


FICHE_LOADER = r'''
// fiches complètes (description, astuces, erreurs, synonymes, alternatives, variantes, popularité, catégorie) :
// ajoutées dans EX[id].fiche, jamais à la place de ce qui existe ; les synonymes complètent la recherche
window.exFicheLoad = function () {
  var F = window.EX_FICHE || {}; Object.keys(F).forEach(function (k) { var x = EX[k], a = F[k]; if (!x || x.fiche) return;
    x.fiche = { desc: a[0], tips: a[1], errs: a[2], syn: a[3], alts: a[4], vars: a[5], type: a[6], uni: !!a[7], nom: a[11] || '' };
    x.pop = a[8]; x.popNiv = a[9]; x.rub = a[10];
    var s = x.syn || []; a[3].forEach(function (w) { if (s.indexOf(w) < 0) s = s.concat([w]); }); x.syn = s; });
};
// fiche d'un exercice, y compris d'une variante pas encore créée (clé « v_… » : elle n'existe dans EX qu'une fois choisie)
window.exFicheOf = function (id) { var x = EX[id], a = (window.EX_FICHE || {})[id];
  if (x && x.fiche) return x.fiche; if (!a) return null;
  return { desc: a[0], tips: a[1], errs: a[2], syn: a[3], alts: a[4], vars: a[5], type: a[6], uni: !!a[7], pop: a[8], popNiv: a[9], rub: a[10], nom: a[11] || '' }; };
if (typeof EX === "object") exFicheLoad();
'''


LOADER = r'''
// ajoute le catalogue dans EX (sans jamais remplacer un exercice déjà présent) ; rerender : relancer l'affichage (pont de l'iPhone)
window.exLibLoad = function (rerender) {
  var G = { delt_ant: "Épaules", delt_lat: "Épaules", delt_post: "Épaules", rot_cuff: "Épaules", pec_up: "Pectoraux", pec_mid: "Pectoraux",
    biceps_long: "Biceps", biceps_short: "Biceps", brachialis: "Biceps", brachioradialis: "Biceps", forearm: "Avant-bras",
    triceps_long: "Triceps", triceps_latmed: "Triceps", lats: "Dos", teres: "Dos", traps_up: "Dos", traps_mid: "Dos", traps_low: "Dos", erectors: "Dos",
    abs: "Abdos", obliques: "Abdos" };
  EX_LIB.forEach(function (a) { var id = "f_" + a[0]; if (EX[id]) return;
    EX[id] = { id: id, name: a[1], en: a[2], cat: a[6] === "etirement" ? "Étirements" : a[6] === "cardio" ? "Cardio" : (G[a[3][0]] || "Jambes"),
      prim: a[3], sec: a[4], focus: a[3].slice(0, 1), note: "", img: a[10] ? a[0] : null, eq: a[5], kind: a[6], mt: a[7], syn: a[8] || [], cues: a[9] || [], lib: true };
    if (a.length > 11) { EX[id].fam = a[11]; EX[id].niv = a[12]; EX[id].lieux = a[13]; EX[id].cat2 = a[14]; } });
  // étiquettes du catalogue sur les exercices déjà présents (famille, niveau, lieux, catégorie) : ajoutées, jamais remplacées
  var C = window.EX_CAT || {}; Object.keys(C).forEach(function (k) { var x = EX[k], t = C[k]; if (!x || x.fam) return;
    x.fam = t[0]; x.niv = t[1]; x.lieux = t[2]; x.cat2 = t[3]; });
  if (rerender && typeof render === "function") try { render(); } catch (e) {}
};
exLibLoad();
'''


def main():
  db = {x['id']: x for x in json.load(open(os.path.join(HERE, 'fedb-exercises.json'), encoding='utf-8'))}
  prog = open(os.path.join(DEV, 'src', 'program.js'), encoding='utf-8').read()
  lib, en = build(db, prog); eqm = our_eq(db, prog)
  crow, cmeta = catalogue(); lib += crow
  js = ('// Catalogue d\'exercices free-exercise-db (domaine public, github.com/yuhonas/free-exercise-db @f00c92c).\n'
        '// GÉNÉRÉ par dev/tools/exlib.py : ne pas modifier à la main (noms FR : tools/exlib_fr.json, muscles : tools/exlib_muscles.json, consignes : tools/exlib_cues.json).\n'
        '// Ligne : [id de la base, nom FR, nom EN, muscles principaux, secondaires, matériel, genre, mesure, synonymes, consignes, photo 1/0'
        ' (+ pour les fiches du catalogue « cat_… » : famille, niveau 1-3, lieux, catégorie)]\n'
        'window.EX_LIB = ' + json.dumps(lib, ensure_ascii=False, separators=(',', ':')) + ';\n'
        '// noms anglais des doublons, rangés sur notre exercice ou notre variante (pour la recherche)\n'
        'window.EX_EN = ' + json.dumps(en, ensure_ascii=False, separators=(',', ':')) + ';\n'
        '// matériel de nos exercices et de leurs variantes (pastilles de la recherche)\n'
        'window.EX_EQ = ' + json.dumps(eqm, ensure_ascii=False, separators=(',', ':')) + ';\n'
        '// catalogue de fiches (tools/catalogue.json) : étiquettes [famille, niveau 1-3, lieux, catégorie] des exercices déjà présents\n'
        'window.EX_CAT = ' + json.dumps(cmeta, ensure_ascii=False, separators=(',', ':')) + ';' + LOADER)
  open(os.path.join(DEV, 'src', 'exlib.js'), 'w', encoding='utf-8').write(js)
  fi = fiches()
  open(os.path.join(DEV, 'src', 'exfiches.js'), 'w', encoding='utf-8').write(
    '// Fiches complètes du catalogue d\'exercices (09/12/2026). GÉNÉRÉ par dev/tools/exlib.py depuis tools/catalogue.json : ne pas modifier.\n'
    '// Ligne : [description, astuces, erreurs, synonymes, alternatives, variantes, type, unilatéral, rang de popularité, niveau, catégorie, nom du catalogue, articulations]\n'
    'window.EX_FICHE = ' + json.dumps(fi, ensure_ascii=False, separators=(',', ':')) + ';' + FICHE_LOADER)
  json.dump(fi, open(os.path.join(DEV, '..', 'mobile', 'src', 'data', 'exfiches.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
  mob = os.path.join(DEV, '..', 'mobile', 'src', 'data', 'exlib.json')
  json.dump({'lib': lib, 'en': en, 'eq': eqm, 'cat': cmeta}, open(mob, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
  print(f'exlib : {len(lib)} exercices (dont {len(crow)} fiches du catalogue sans image), {len(js) // 1024} Ko')


if __name__ == '__main__':
  main()
