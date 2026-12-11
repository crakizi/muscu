# Charge des articulations (tools/catalogue/s10_articulations.py) : exemples du cahier 2026-12-09 § 4.2 et couverture du catalogue.
# Lancer depuis dev/ : python3 -I tools/test_articulations.py
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, 'catalogue'))
from s10_articulations import ART_FAM, art_of, parse
F = json.load(open(os.path.join(HERE, 'catalogue.json'), encoding='utf-8'))
by = {}
for f in F: by.setdefault((f['famille_id'], f['materiel']), []).append(f)
RES = {'ok': 0, 'bad': []}
def check(name, cond, info=''):
  print(('OK   ' if cond else 'FAIL ') + name + (f'  ({info})' if info != '' else ''))
  if cond: RES['ok'] += 1
  else: RES['bad'].append(name)
def first(fam, eq, pat=None):
  L = [f for f in by.get((fam, eq), []) if not pat or pat in f['nom'].lower()]; return L[0] if L else None
bench = next(f for f in F if f['id'] == 'developpe_couche_barre')
check('développé couché barre : épaule 3, coude 2, poignet 1', parse(art_of(bench)) == {'e': 3, 'c': 2, 'p': 1}, art_of(bench))
neutre = next((f for f in F if f['famille_id'] in ('dev_couche', 'dev_incline', 'floor_press') and f['materiel'] == 'halteres' and 'neutre' in f['nom'].lower()), first('dev_couche', 'halteres'))
check('haltères prise neutre : épaule 2', parse(art_of(neutre)).get('e') == 2, (neutre['nom'], art_of(neutre)))
mach = [f for f in F if f['famille_id'] in ('dev_couche', 'chest_press') and f['materiel'] in ('machine', 'machine_libre')]
check('machine guidée : épaule 1 à 2', mach and all(1 <= parse(art_of(f)).get('e', 0) <= 2 for f in mach), [(f['nom'], art_of(f)) for f in mach][:4])
dips = [f for f in F if f['famille_id'] == 'dips_pecs' and f['materiel'] in ('paralleles', 'lest')]
check('dips : épaule 3', dips and all(parse(art_of(f)).get('e') == 3 for f in dips), [(f['nom'], art_of(f)) for f in dips][:3])
sq = first('squat', 'barre')
check('squat barre : genou 3, bas du dos 2', parse(art_of(sq)).get('g') == 3 and parse(art_of(sq)).get('b') == 2, (sq['nom'], art_of(sq)))
goblet = first('squat', 'kettlebell') or first('squat', 'halteres')
check('squat goblet : bas du dos moins chargé que la barre', parse(art_of(goblet)).get('b', 0) < 2, (goblet['nom'], art_of(goblet)))
fams = {f['famille_id'] for f in F}
check('chaque famille du catalogue a sa charge', not (fams - set(ART_FAM)), sorted(fams - set(ART_FAM)))
check('pas de famille inconnue dans la table', not (set(ART_FAM) - fams), sorted(set(ART_FAM) - fams))
bad = [f['id'] for f in F if any(int(n) > 3 for n in art_of(f)[1::2])]
check('charges toujours entre 1 et 3', not bad, bad[:5])
muscu = [f for f in F if f['categorie'] == 'muscu' and f['famille_id'] not in ('dead_bug',)]
empty = [f['nom'] for f in muscu if not art_of(f)]
check('tout exercice de musculation charge au moins une articulation', not empty, empty[:5])
print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
sys.exit(1 if RES['bad'] else 0)
