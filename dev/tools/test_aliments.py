# Tests de la base d'aliments (Nutrition, lot L1) : règles de traduction et fichiers produits.
# Lancer : cd dev && python3 -I tools/test_aliments.py  (après python3 -I tools/aliments.py, qui fabrique dev/aliments/)
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import aliments as A  # noqa: E402

ok = 0
def check(cond, msg):
  global ok
  if not cond: raise AssertionError(msg)
  ok += 1

# --- accord des adjectifs français ---
for mot, genre, attendu in [('cuit', 'f', 'cuite'), ('cuit', 'mp', 'cuits'), ('cuit', 'fp', 'cuites'), ('frais', 'f', 'fraîche'),
                            ('sec', 'f', 'sèche'), ('industriel', 'f', 'industrielle'), ('léger', 'f', 'légère'),
                            ('crémeux', 'f', 'crémeuse'), ('frais', 'mp', 'frais'), ('blanc', 'fp', 'blanches')]:
  check(A.accorde(mot, genre) == attendu, f'accorde({mot}, {genre}) = {A.accorde(mot, genre)} au lieu de {attendu}')

# --- traduction des noms USDA ---
trad, ctx = A.charger_trad(os.path.join(HERE, 'aliments_trad_en.txt'))
def tr(en): return A.traduire_en(en, trad, ctx)
for en, nom, etat in [('Kale, raw', 'Chou kale, cru', 'cru'),
                      ('Fish, salmon, Atlantic, wild, raw', "Saumon de l'Atlantique, sauvage, cru", 'cru'),
                      ('Egg, whole, cooked, scrambled', 'Œuf, entier, cuit, brouillé', 'cuit'),
                      ('Lentils, sprouted, raw', 'Lentilles, germées, crues', 'cru')]:
  r = tr(en)
  check(r[0] == nom and r[1] == etat, f'{en} → {r} au lieu de ({nom}, {etat})')
check(tr('Babyfood, cereal, rice')[0] is None or 'bébé' in (tr('Babyfood, cereal, rice')[0] or '').lower(), 'aliment bébé écarté ou nommé')
check(tr('Zzzfood, unknown')[0] is None, 'un morceau inconnu ne doit jamais donner un nom inventé')

# --- cru / cuit sur les noms Ciqual ---
for nom, fam, etat in [('Poulet, filet sans peau cru', 'volaille', 'cru'), ('Riz blanc, cuit, sans sel ajouté', 'feculent', 'cuit'),
                       ('Lentille verte, sèche', 'legumineuse', 'cru'), ('Pois chiche, appertisé, égoutté', 'legumineuse', 'cuit'),
                       ('Croquette de pomme de terre, surgelée, à cuire', 'pdt', 'cru'), ('Yaourt, nature', 'laitier', '')]:
  check(A.etat_fr(nom, fam)[0] == etat, f'etat_fr({nom}) = {A.etat_fr(nom, fam)} au lieu de {etat}')

# --- contrôle des calories ---
v = {'kcal': 165, 'p': 31, 'c': 0, 'f': 3.6, 'fib': 0}
check(A.kcal_ecart(v, 'ciq') < 0.15, 'poulet : 4P+4G+9L cohérent')
check(A.kcal_ecart({'kcal': 400, 'p': 10, 'c': 10, 'f': 10, 'fib': 0}, 'ciq') > 0.15, 'écart de 230 kcal repéré')

# --- fichiers produits ---
OUT = os.path.join(os.path.dirname(HERE), 'aliments')
pays = {}
for p in ('fr', 'us', 'gb', 'de'):
  path = os.path.join(OUT, p + '.json')
  check(os.path.isfile(path), f'{path} absent : lancer d\'abord tools/aliments.py')
  check(os.path.getsize(path) <= A.PLAFOND, f'{p}.json pèse {os.path.getsize(path)} octets, plafond {A.PLAFOND:.0f}')
  d = json.load(open(path, encoding='utf-8'))
  pays[p] = d
  champs = d['champs']
  check(champs[:len(A.CHAMPS)] == A.CHAMPS, f'{p} : champs inattendus {champs}')
  check(d['sources'] and all(s.get('licence') and s.get('licence_url') and s.get('citation') for s in d['sources'].values()),
        f'{p} : chaque source doit avoir sa citation et sa licence')
  vus = set()
  for a in d['aliments']:
    f = dict(zip(champs, a))
    check(len(a) == len(champs), f'{p} : ligne de mauvaise longueur {a[:2]}')
    check(re.match(r'^((ciq|usda):\d+|cofid:\d+-\d+|bls:[A-Z0-9]{7})$', f['id']), f'{p} : identifiant {f["id"]}')
    check(f['src'] in d['sources'], f'{p} : source {f["src"]} non décrite')
    check(f['famille'] in d['familles'], f'{p} : famille {f["famille"]} non décrite')
    check(f['etat'] in ('', 'cru', 'cuit'), f'{p} : état {f["etat"]}')
    check(all(isinstance(f[k], (int, float)) for k in ('kcal', 'p', 'c', 'f')), f'{p} : {f["nom"]} sans kcal ou macros')
    check(0 <= f['kcal'] <= 905 and all(0 <= f[k] <= (105 if p == 'gb' and k == 'c' else 100) for k in ('p', 'c', 'f'))  # table britannique : glucides en « équivalent glucose », un bonbon dépasse 100
          , f'{p} : valeurs impossibles pour {f["nom"]}')
    cle = (A.norm(f['nom']), f['etat'])
    check(cle not in vus, f'{p} : doublon {f["nom"]} ({f["etat"]})')
    vus.add(cle)
    check(p == 'fr' or not A.MARQUE.search(re.sub(r'\b(UHT|ACE|[IVX]+)\b', '', f['nom'])), f'{p} : nom en capitales (marque ?) {f["nom"]}')
check(len(pays['fr']['aliments']) > 3000, 'France : plus de 3 000 fiches attendues')
check(1000 <= len(pays['us']['aliments']) <= A.US_MAX, 'États-Unis : entre 1 000 et 1 500 fiches')
for p, col in (('us', 'en'), ('gb', 'en'), ('de', 'de'), ('de', 'en')):
  k = pays[p]['champs'].index(col)
  check(all(a[k] for a in pays[p]['aliments']), f'{p} : nom officiel « {col} » gardé')
check(len(pays['gb']['aliments']) > 2000, 'Royaume-Uni : plus de 2 000 fiches')
check(len(pays['de']['aliments']) > 4000, 'Allemagne : plus de 4 000 fiches')
for p in ('gb', 'de'): check(len({A.norm(a[1]) for a in pays[p]['aliments']}) == len(pays[p]['aliments']), f'{p} : un seul aliment par nom français')
# unités : valeurs connues de la source (une erreur de mg/µg se verrait tout de suite)
val = lambda p, i, c: next(a for a in pays[p]['aliments'] if a[0] == i)[pays[p]['champs'].index(c)]
check([val('de', 'bls:F503100', c) for c in ('kcal', 'potassium', 'vitB6', 'vitC', 'folate')] == [79, 334, 0.26, 11, 14], 'banane allemande : unités')
check([val('gb', 'cofid:14-318', c) for c in ('kcal', 'p', 'potassium', 'vitB6', 'folate')] == [81, 1.2, 330, 0.31, 14], 'banane britannique : unités')
check(A.EU.num('Tr') == 0 and A.EU.num('N') is None and A.EU.num('') is None and A.EU.num('<LOD') == 0, 'traces = 0, inconnu = vide')

es = json.load(open(os.path.join(OUT, 'es.json'), encoding='utf-8'))
check(es['mots'].get('pollo') == ['poulet'], 'es.json : pollo → poulet')
noms_fr = {A.norm(a[1]) for a in pays['fr']['aliments']}
check(sum(1 for a in pays['fr']['aliments'] if a[2]) > 300, 'plus de 300 fiches françaises avec leur nom espagnol')

co = json.load(open(os.path.join(HERE, 'aliments_corresp.json'), encoding='utf-8'))
check(co['total'] == 86 and len(co['aliments']) == 86, 'les 86 aliments de data.js sont tous listés')
ids_fr = {a[0] for a in pays['fr']['aliments']}
for l in co['aliments']:
  check(l['nouveau'] is None or l['nouveau'] in ids_fr, f'{l["ancien"]} → {l["nouveau"]} absent de fr.json')
check(sorted(l['ancien'] for l in co['aliments'] if l['nouveau'] is None) == ['b41', 'b42', 'b43'],
      'seuls queso fresco, whey et créatine restent sans fiche')

# --- lot L2 : l'app (dev/src/aliments.js) suit les fichiers ---
js = open(os.path.join(HERE, '..', 'src', 'aliments.js'), encoding='utf-8').read()
ver = dict(re.findall(r'(\w\w): "([^"]+)"', re.search(r'const AL_VERSION = \{([^}]+)\}', js).group(1)))
for code in ('fr', 'us', 'gb', 'de'):
  check(pays[code]['fabrique'] == ver[code], f'{code}.json fabriqué le {pays[code]["fabrique"]} mais AL_VERSION = {ver[code]} (changer AL_VERSION pour que les appareils rechargent)')
anc = dict(x.split(':') for x in re.search(r'const AL_ANCIENS = "([^"]+)"', js).group(1).split(','))
attendu = {l['ancien'][1:]: l['nouveau'].split(':')[1] for l in co['aliments'] if l['nouveau']}
check(anc == attendu, 'AL_ANCIENS (aliments.js) = aliments_corresp.json')
for code in ('gb', 'de'): check(f"Sélection de {len(pays[code]['aliments']):,} aliments".replace(',', ' ') in js, f'{code} : nombre d\'aliments écrit dans AL_SOURCES')
bp = open(os.path.join(HERE, '..', 'build.py'), encoding='utf-8').read()
check("'aliments.js'" in bp and "shutil.copy('aliments/'+f, d+'/aliments/'+f)" in bp, 'build.py : aliments.js dans la page, dev/aliments/ copié dans la version publiée')
check(all(f"'{x}.json'" in bp for x in ('fr', 'us', 'gb', 'de')), 'build.py : les 4 pays copiés')

# Numéros fixes (27/12) : un aliment déjà en ligne garde son numéro, et son nom ne change pas sans être noté dans AL_RENOMMES (aliments.js)
import subprocess
ren = json.loads(re.search(r'const AL_RENOMMES = (\{.*?\});', js, re.S).group(1))
for code in ('fr', 'us', 'gb', 'de'):
  g = subprocess.run(['git', 'show', f'origin/main:dev/aliments/{code}.json'], cwd=HERE, capture_output=True)
  if g.returncode: print(f'{code}.json : pas encore en ligne, rien à comparer'); continue
  now = {a[0]: a[1] for a in pays[code]['aliments']}
  for a in json.loads(g.stdout.decode('utf-8'))['aliments']:
    check(a[0] in now, f'{code} : « {a[1]} » ({a[0]}) est en ligne et a disparu')
    if a[0] in now: check(now[a[0]] == a[1] or ren.get(a[1]) == a[0], f'{code} : « {a[1]} » renommé « {now[a[0]]} » sans être noté dans AL_RENOMMES')
tous = {a[0]: a[1] for p in pays.values() for a in p['aliments']}; check(len(tous) == sum(len(p['aliments']) for p in pays.values()), 'un numéro = un seul aliment, tous pays confondus')
dics = [json.load(open(os.path.join(HERE, '..', 'i18n', f), encoding='utf-8')) for f in os.listdir(os.path.join(HERE, '..', 'i18n')) if f.endswith('.contenu.json')]
for old, i in ren.items(): check(i in tous and all(old in d for d in dics if tous[i] in d), f'AL_RENOMMES : « {old} » (fiche absente, ou ancien nom sans traduction)')

print(f'test_aliments : {ok} vérifications OK')
