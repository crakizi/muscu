# Générateur des besoins en matériel de chaque exercice (« Ma salle », lot A, 11/12/2026).
# Cahier : docs/superpowers/specs/2026-12-11-ma-salle-design.md (§ 5 la liste, § 6 quel exercice est faisable).
# Sources : tools/salle_lignes.json (les 50 lignes), tools/catalogue.json (matériel précis de chaque fiche),
#           tools/fedb-exercises.json (matériel de la base libre), src/data.js + src/program.js (les 40 exercices de départ
#           et leurs variantes), tools/besoins_corrections.json (ce qui a été relu et fixé à la main),
#           tools/salle_connus.json (les objets connus hors de la liste, proposés par « Ajouter un matériel », cahier § 18).
# Produit : src/exbesoins.js (les lignes + les besoins de chaque exercice). Ne rien y modifier à la main.
# Lancer  : cd dev && python3 -I tools/besoins.py            (écrit le fichier)
#           cd dev && python3 -I tools/besoins.py --rapport  (en plus : le compte par ligne et les exercices pas devinés)
#
# Un besoin = une liste de groupes ; il faut au moins UNE ligne cochée dans CHAQUE groupe (« + » = et, « | » = ou).
#   « barre+rack »            : une barre ET un rack
#   « poulie_double|multi_poste » : l'une des deux poulies
# « ? » à la fin = l'exercice demande aussi quelque chose qui n'est pas dans la liste (une machine pas listée, un lest, une chaise…) :
#   il garde alors, en plus, son rangement par lieu d'aujourd'hui (cahier § 6).
import json, os, re, sys, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
DEV = os.path.dirname(HERE)
J = lambda f: json.load(open(os.path.join(HERE, f), encoding='utf-8'))


def norm(s):
  s = unicodedata.normalize('NFD', str(s or '').lower())
  s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
  return ' ' + re.sub(r'[^a-z0-9]+', ' ', s).strip() + ' '


BANC = ['banc', 'rack']                      # un banc : le banc réglable, ou celui du rack
POULIE = ['poulie_double', 'multi_poste']    # une poulie : la double réglable ou le multi-poste
FEDB_EQ = {'barbell': 'barre', 'dumbbell': 'halteres', 'cable': 'poulie', 'machine': 'machine', 'kettlebells': 'kettlebell',
           'bands': 'elastique', 'medicine ball': 'medecine_ball', 'exercise ball': 'ballon', 'foam roll': 'rouleau',
           'e-z curl bar': 'barre_ez', 'body only': 'corps', 'other': 'autre', None: 'aucun'}

# mots (sans accent, en minuscules) → matériel ; l'ordre compte : le premier trouvé donne le matériel principal
MOTS = [
  ('smith', r' smith '),
  ('trap_bar', r' trap bar | hex bar | barre hexagonale '),
  ('landmine', r' landmine | t bar | barre en t | coin de barre | meadows '),
  ('barre_ez', r' barre ez | ez bar | e z | ez curl '),
  ('kettlebell', r' kettlebells? '),
  ('trx', r' trx | suspended | aux sangles | sangles trx | suspension trainer '),
  ('anneaux', r' anneaux | rings? '),
  ('roue_abdo', r' roue abdominale | ab roller | ab wheel '),
  ('corde_sauter', r' corde a sauter | jump rope | rope jumping | skipping rope '),
  ('cordes_ondul', r' cordes? ondulatoires? | battle ropes? | battling ropes? '),
  ('corde_grimper', r' rope climb | corde a grimper | corde lisse | montee de corde | tractions de corde | corde suspendue | london bridges? '),
  ('traineau', r' traineau | sled | prowler '),
  ('sac_frappe', r' sac de frappe | punching bag | heavy bag '),
  ('medecine_ball', r' medecine ball | medicine ball | med ball | slam ball | wall ball | slams? '),
  ('ballon', r' swiss ball | ballon de gym | exercise ball | stability ball | physioball | sur ballon | ballon suisse '),
  ('rouleau', r' foam roll(er|ing)? | rouleau de massage | smr | automassage '),
  ('strongman', r' pneu | tire flip | atlas | yoke | joug | log | rondin | keg | fut | fermier | farmer s? | sandbag | sac leste | conan | circus | sledgehammer | coups de masse | axle | essieu | stones? | car deadlift | strongman | rickshaw | crucifix '),
  ('tapis', r' tapis de course | treadmill | tapis roulant '),
  ('velo', r' velo d appartement | velo stationnaire | bicycling stationary | stationary bike | spinning | recumbent | velo semi allonge | air bike | assault | echo bike | velo a air '),
  ('rameur', r' rameur | rowing stationary | aviron indoor '),
  ('elliptique', r' elliptique | elliptical '),
  ('escalier', r' stairmaster | step mill | stair climber | stepper | machine a escaliers | simulateur d escalier '),
]
MACHINES = [  # nom d'une machine → sa ligne (None = une machine qui n'est pas dans la liste)
  ('m_assiste', r' assiste(e|es|s)? | assisted | gravitron '),
  ('m_presse', r' presse a cuisses | presse | leg press '),
  ('m_hack', r' hack '),
  ('m_leg_ext', r' leg extensions? | extension des jambes '),
  ('m_leg_curl', r' leg curls? | curl ischios? | flexion des jambes '),
  ('m_adducteurs', r' adduct\w* | abduct\w* '),
  ('m_pupitre', r' pupitre | preacher | larry scott '),
  ('m_pec_fly', r' pec deck | pec fly | butterfly | ecarte\w* | oiseau | reverse (machine )?fl\w+ | rear delt\w* '),
  ('m_dev_incline', r' (developpe|press|chest)\w* .*incline | incline .*(press|chest) '),
  ('m_dev_epaules', r' developpe (aux |des )?epaules | shoulder (military )?press | military press | developpe militaire | overhead press '),
  (None, r' decline '),
  ('m_dev_couche', r' developpe couche | chest press | bench press | developpe pecs? | machine bench '),
]
SOL = r' au sol | floor | sol '
BANC_MOTS = r' couche | incline | decline | banc | bench | assis | assise | seated | lying | prone | spider | pull over | pullover | poitrine appuyee | chest supported | barre au front | skull\w* | jm press | hip thrust '


def devine(nom, en, mat, typ=None, genre=None):
  """→ (groupes, hors_liste, devine) pour un exercice ; mat = matériel du catalogue ou de la base libre ; typ = libre / machine / poulie (variante)."""
  T = norm(nom) + norm(en)
  h = lambda rx: re.search(rx, T) is not None
  G, st = [], {'inc': False, 'ok': True}
  def add(*g):
    g = list(g)
    if g and g not in G: G.append(g)
  def hors(): st['inc'] = True
  def inconnu(): st['inc'] = True; st['ok'] = False
  mots = [k for k, rx in MOTS if h(rx)]
  sol = h(SOL)
  banc = h(BANC_MOTS) and not sol
  # --- machines et poulies ---
  def machine():
    if 'smith' in mots:
      add('smith')
      if banc: add(*BANC)
      return
    if 'landmine' in mots: hors(); return                   # T-bar sur machine (poitrine appuyée) : pas dans la liste
    for k in ('tapis', 'velo', 'rameur', 'elliptique', 'escalier'):
      if k in mots: add(k); return
    iso = h(r' disques | convergent\w* | iso | leverage | hammer ')
    if h(r' tirage vertical | lat pull ?downs? | pull ?downs? '): add(*(['m_tirage_iso'] if iso else ['m_tirage_vertical', 'm_tirage_iso'])); return
    if h(r' rowing | rows? | tirage horizontal '): add(*(['m_rowing_iso'] if iso else ['m_tirage_horizontal', 'm_rowing_iso'])); return
    for k, rx in MACHINES:
      if h(rx):
        if k: add(k)
        else: hors()
        return
    st['machine'] = True; inconnu()                       # une machine qui n'est pas dans la liste (une variante prend le besoin de son exercice)
  def poulie():
    if h(r' tirage vertical | lat pull ?downs? | pull ?downs? ') and not h(r' bras tendus? | straight arm | triceps | push ?downs? | a genoux | kneeling '): add('m_tirage_vertical', 'multi_poste')
    elif h(r' tirage horizontal | rowing assis | seated (cable )?rows? | low row | tirage assis ') and not h(r' a genoux | kneeling | debout | standing '): add('m_tirage_horizontal', 'multi_poste')
    else: add(*POULIE)
    if h(r' pupitre | preacher '): add('m_pupitre')
    elif h(r' banc | bench | couche | incline | decline ') and not sol: add(*BANC)
  # --- matériel principal ---
  libre = mat in ('barre', 'halteres', 'barre_ez', 'kettlebell', 'disque', 'trap_bar', 'landmine', 'safety_bar', 'libre', 'smith')
  if mat in ('machine', 'machine_libre', 'assiste') or typ == 'machine':
    if mat == 'assiste': add('m_assiste')
    else: machine()
  elif mat == 'poulie' or typ == 'poulie': poulie()
  elif libre:
    first = next((k for k in ('smith', 'trap_bar', 'landmine', 'barre_ez', 'kettlebell') if k in mots), None)
    if mat == 'safety_bar': add('rack'); hors()
    elif mat in ('smith', 'trap_bar', 'landmine', 'barre_ez', 'kettlebell'): add(mat)
    elif first: add(first)
    elif mat == 'disque': add('disques')
    elif mat == 'halteres': add('halteres')
    elif mat == 'barre': add('barre')
    else:  # variante « poids libre » : le matériel est dans le nom, sinon on ne sait pas
      if h(r' halteres? | dumbbells? '): add('halteres')
      elif h(r' barre '): add('barre')
      elif h(r' disques? | plate '): add('disques')
      elif h(r' elastiques? | bands? '): add('elastiques')
      elif h(r' poids du corps | au poids de corps | sans materiel '): pass
      else: st['ok'] = False; st['libre'] = True
    prim = G[0][0] if G else None
    if h(r' pupitre | preacher | larry scott '): add('m_pupitre')
    elif prim in ('barre', 'smith') and h(r' (developpe|bench press|press)\w* .*(couche|incline|decline) | (couche|incline|decline) .*(developpe|press) | bench press | developpe couche ') and not sol:
      add(*(['rack'] if prim == 'barre' else BANC))        # développé à la barre : il faut des supports
    elif banc or (prim == 'halteres' and h(r' ecarte\w* | fl(y|ye|yes|ies) ') and not sol and not h(r' debout | standing | penche | bent ')): add(*BANC)
    if prim == 'barre' and h(r' squat\w* | good morning | fentes? | lunges? | split squat | rack pull | pin press | taquets? ') and not h(r' hack | jefferson | zercher depuis le sol ') and genre != 'halterophilie' and ['rack'] not in G:
      if BANC in G: G.remove(BANC)
      add('rack')
    if prim == 'halteres' and 'ballon' in mots: add('ballon')
  else:
    # poids du corps, accessoires, « autre », rien d'indiqué : le nom décide
    direct = {'elastique': 'elastiques', 'medecine_ball': 'medecine_ball', 'slam_ball': 'medecine_ball', 'ballon': 'ballon', 'rouleau': 'rouleau',
              'trx': 'trx', 'anneaux': 'anneaux', 'barre_traction': 'barre_traction', 'paralleles': 'barres_dips', 'yoke': 'strongman',
              'velo': 'velo', 'air_bike': 'velo', 'tapis': 'tapis', 'rameur': 'rameur', 'elliptique': 'elliptique', 'stepper': 'escalier',
              'corde_sauter': 'corde_sauter', 'corde_ondul': 'cordes_ondul', 'sled': 'traineau', 'ab_wheel': 'roue_abdo', 'sac_frappe': 'sac_frappe'}
    if mat in direct: add(direct[mat])
    elif mat in ('chaise', 'serviette', 'step', 'ski_erg', 'piscine'): hors()
    if mat == 'box':
      if h(r' saut | jump | box '): add('box')
    elif mat == 'banc':
      if h(r' banc a 45 | banc a 90 | lombaire\w* | hyperextension '): add('banc_lombaires')
      elif h(r' decline | incline | dragon flag | sur banc ') and not h(r' pompes | dips | montee '): add(*BANC)
    elif mat not in direct:
      for k in mots:
        if k in ('smith', 'trap_bar', 'landmine', 'barre_ez', 'kettlebell') and mat in ('corps', 'aucun'): continue
        if k in ('tapis', 'velo', 'rameur', 'elliptique', 'escalier') and genre != 'cardio': continue   # « crunch vélo » n'est pas un vélo
        add(k)
      if mat in ('autre', 'aucun'):
        if h(r' barbell | barre ') and not G: add('barre')
        if h(r' dumbbells? | halteres? '): add('halteres')
        if h(r' plate | plates | disques? ') and not G: add('disques')
        if h(r' bands? | elastiques? '): add('elastiques')
        if h(r' box | caisse ') and h(r' jump\w* | saut\w* | squat | step '): add('box')
        if h(r' bench | banc ') and not h(r' dips? | pompes | push ups? '): add(*BANC)
    # barre de traction, barres de dips, banc : dans le nom
    if mat in ('corps', 'aucun', 'autre', 'lest', 'elastique', 'box') and not any(k in mots for k in ('anneaux', 'trx', 'corde_grimper')):
      if h(r' tractions? | pull ups? | pullups? | chin ups? | chinups? | muscle ups? | suspendu\w* | hanging | hangs? | suspension a une main | barre fixe | front lever | back lever | toes to bar | skin the cat ') and not h(r' inverse\w* | inverted | australien\w* | table | corde | rope | face pull | traction du | traction de la | band pull apart '):
        add('barre_traction')
      if (h(r' dips? ') and not h(r' banc | bench | chaise | chair | machine | anneaux | rings? | sol | floor | hip dips? ')) or h(r' barres paralleles | parallel bars? '): add('barres_dips')
    if mat in ('corps', 'aucun') and h(r' decline | crunch incline | sit up incline | dragon flag | roman chair ') and not h(r' pompes | push ups? | dips | pike ') and not G: add(*BANC)
  # --- en plus du matériel principal ---
  if 'ballon' in mots and mat not in ('ballon', 'halteres') and ['ballon'] not in G: add('ballon')
  if h(r' chaines? | chains? '): add('chaines')
  if h(r' elastiques? | bands? | banded ') and ['elastiques'] not in G and mat not in ('corps', 'aucun'): add('elastiques')
  if h(r' box squat | sur box | sur caisse | box jump\w* ') and ['box'] not in G: add('box')
  if h(r' bosu | wrist roller | rouleau a poignets | gripper | pince a main | balance board | planche d equilibre ') or (h(r' harnais | harness ') and 'traineau' not in mots): hors()
  if genre == 'strongman' and not G: add('strongman')
  if mat == 'autre' and not G and not st['inc'] and genre not in ('etirement', 'sauts', 'cardio'): inconnu()   # « autre » sans indice : pas deviné
  if st.get('libre') and G: st['ok'] = True
  return G, st['inc'], st['ok'], bool(st.get('machine'))


def sig(G, inc, idx):
  return '+'.join('|'.join(str(idx[k]) for k in g) for g in G) + ('?' if inc else '')


def lire(code, idx):
  """« barre+rack|banc? » (corrections, en clair) → (groupes, hors_liste)."""
  inc = code.endswith('?'); code = code.rstrip('?')
  G = [g.split('|') for g in code.split('+')] if code else []
  for g in G:
    for k in g:
      if k not in idx: raise SystemExit(f'correction : ligne inconnue « {k} » dans « {code} »')
  return G, inc


def base_et_variantes():
  d = open(os.path.join(DEV, 'src', 'data.js'), encoding='utf-8').read()
  noms = dict(re.findall(r'^ex\("(\w+)","([^"]+)"', d, re.M))
  s = open(os.path.join(DEV, 'src', 'program.js'), encoding='utf-8').read()
  a = s.index('const EX_DB = {'); b = s.index('\n};', a)
  blk = re.sub(r'^(\s*)(\w+): \[', r'\1"\2": [', s[a + len('const EX_DB = '): b + 2], flags=re.M)
  db = json.loads(re.sub(r'//[^\n"]*$', '', blk, flags=re.M))
  slug = lambda t: re.sub(r'^_|_$', '', re.sub(r'[^a-z0-9]+', '_', norm(t).strip()))[:40]
  return noms, db, slug


def main():
  conf = J('salle_lignes.json'); L = conf['lignes']; idx = {l['id']: i for i, l in enumerate(L)}
  if len(L) != 50 or sum(1 for l in L if not l.get('rare')) != 46: raise SystemExit('la liste doit avoir 46 lignes + 4 rares')
  cat = J('catalogue.json'); fedb = J('fedb-exercises.json')
  p = os.path.join(HERE, 'besoins_corrections.json'); corr = {k: v for k, v in (json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}).items() if not k.startswith('_')}
  noms, db, slug = base_et_variantes()
  out, info = {}, {}   # id → (groupes, hors liste) ; id → { nom, mat, src, ok }
  def pose(i, nom, en, mat, src, typ=None, herite=None, genre=None):
    G, inc, ok, mach = devine(nom, en, mat, typ, genre)
    if herite is not None and not ok: G, inc, ok = herite[0], herite[1], True
    elif mach: ok = True                                     # machine pas listée : « hors liste », on le sait
    out[i] = (G, inc); info[i] = {'nom': nom, 'mat': mat or typ or '', 'src': src, 'ok': ok}
  # 1. le catalogue livré (src/exlib.js) : base libre (f_<id>) et fiches nouvelles (f_cat_<id>) ; le matériel d'une fiche est plus précis
  lib = json.loads(re.search(r'window\.EX_LIB = (\[.*?\]);\n', open(os.path.join(DEV, 'src', 'exlib.js'), encoding='utf-8').read(), re.S).group(1))
  fe = {e['id']: e for e in fedb}; fc = {f['id']: f for f in cat}; dup = {}
  for f in cat:
    if f.get('doublon_de'): dup.setdefault(f['doublon_de'], f)
  for a in lib:
    i = 'f_' + a[0]
    if a[0].startswith('cat_'): f = fc[a[0][4:]]; pose(i, f['nom'], f.get('nom_en') or '', f['materiel'], 'fiche', genre=a[6])
    elif i in dup: f = dup[i]; pose(i, a[1] + ' ' + f['nom'], a[2], f['materiel'], 'fiche', genre=a[6])
    else: pose(i, a[1], a[2], FEDB_EQ[fe[a[0]].get('equipment')], 'base', genre=a[6])
    info[i]['nom'] = a[1]
  for k, f in dup.items():
    if k in noms or k.startswith('v_'): info['cat:' + k] = {'mat': f['materiel'], 'nom': f['nom']}
  # 3. les 40 exercices de départ et leurs variantes
  for r, row in db.items():
    c = info.get('cat:' + r)
    pose(r, noms.get(r, r), '', (c or {}).get('mat') or {'libre': 'libre'}.get(row[0], row[0]), 'depart', typ=row[0])
  for r, row in db.items():
    for v in row[2]:
      k = v[3] or f'v_{r}_{slug(v[1])}'
      if k in out and k in db: continue
      c = info.get('cat:' + k)
      meme = v[0] == row[0]
      pose(k, v[1], (c or {}).get('nom', ''), (c or {}).get('mat') or ('libre' if v[0] == 'libre' else None), 'variante', typ=v[0], herite=out[r] if meme else None)
      info[k]['de'] = noms.get(r, r)
  # 4. corrections relues
  for k, code in corr.items():
    if k not in out: raise SystemExit(f'correction : exercice inconnu « {k} »')
    out[k] = lire(code, idx); info[k]['ok'] = True; info[k]['corr'] = True
  for k in [k for k in info if k.startswith('cat:')]: del info[k]
  # écriture
  sigs, ex = [''], {}
  for i in out:
    s = sig(*out[i], idx)
    if s not in sigs: sigs.append(s)
    ex[i] = sigs.index(s)
  # 5. les objets connus hors de la liste (cahier § 18 : « Ajouter un matériel » les propose d'abord) : chaque exercice doit exister,
  #    être « hors de la liste », et n'attendre qu'un seul objet
  connus = J('salle_connus.json')['connus']; vu = {}
  for c in connus:
    if not re.fullmatch(r'k_[a-z0-9_]+', c['id']) or c['id'] in idx or c['onglet'] not in [o[0] for o in conf['onglets']]: raise SystemExit(f"objet connu mal écrit : {c['id']}")
    for i in c['ex']:
      if i not in out or not out[i][1]: raise SystemExit(f"objet connu {c['id']} : « {i} » n'est pas un exercice hors de la liste")
      if i in vu: raise SystemExit(f"« {i} » est relié à deux objets connus ({vu[i]}, {c['id']})")
      vu[i] = c['id']
  print(f"objets connus : {len(connus)} · exercices reliés : {len(vu)} sur {sum(1 for i in out if out[i][1])} hors de la liste")
  js = ('// « Ma salle » : les lignes de matériel et les besoins de chaque exercice (cahier docs/superpowers/specs/2026-12-11-ma-salle-design.md).\n'
        '// GÉNÉRÉ par dev/tools/besoins.py : ne pas modifier à la main (lignes : tools/salle_lignes.json, corrections : tools/besoins_corrections.json).\n'
        '// sig : « 1+8|9? » = la ligne n° 1 ET (la 8 OU la 9) ; « ? » = demande aussi quelque chose qui n\'est pas dans la liste. ex : exercice → n° de sig.\n'
        'window.SALLE_DATA = ' + json.dumps({'onglets': conf['onglets'], 'lignes': L, 'sig': sigs, 'ex': ex, 'connus': connus}, ensure_ascii=False, separators=(',', ':')) + ';\n')
  open(os.path.join(DEV, 'src', 'exbesoins.js'), 'w', encoding='utf-8').write(js)
  print(f'besoins : {len(ex)} exercices, {len(sigs)} combinaisons, {len(js) // 1024} Ko')
  if any(a.startswith('--rapport') for a in sys.argv):
    rap = {'lignes': [], 'pas_devine': [], 'hors_liste': [], 'sans_besoin': 0, 'total': len(ex)}
    for l in L:
      ids = [i for i, (G, _) in out.items() if any(l['id'] in g for g in G)]
      rap['lignes'].append({'id': l['id'], 'nom': l['nom'], 'n': len(ids), 'seul': sum(1 for i in ids if any(g == [l['id']] for g in out[i][0])), 'ex': [info[i]['nom'] or i for i in ids]})
    for i, (G, inc) in out.items():
      row = {'id': i, 'nom': info[i]['nom'] or i, 'mat': info[i]['mat'], 'src': info[i]['src'], 'besoin': sig(G, inc, {l['id']: l['id'] for l in L}), 'de': info[i].get('de', '')}
      if not info[i]['ok']: rap['pas_devine'].append(row)
      elif inc: rap['hors_liste'].append(row)
      if not G and not inc: rap['sans_besoin'] += 1
    rap['tout'] = [{'id': i, 'nom': info[i]['nom'] or i, 'mat': info[i]['mat'], 'src': info[i]['src'], 'besoin': sig(G, inc, {l['id']: l['id'] for l in L}), 'de': info[i].get('de', ''), 'corr': bool(info[i].get('corr'))} for i, (G, inc) in out.items()]
    dst = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--rapport=')), os.path.join(HERE, 'besoins_rapport.json'))
    json.dump(rap, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for r in rap['lignes']: print(f"  {r['nom']:28} {r['n']:4}")
    print(f"  sans besoin : {rap['sans_besoin']} · hors liste : {len(rap['hors_liste'])} · pas deviné : {len(rap['pas_devine'])}")


if __name__ == '__main__':
  main()
