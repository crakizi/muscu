# Tests du générateur du catalogue (free-exercise-db → exercices de l'app).
# Lancer : cd dev && python3 -I tools/test_exlib.py
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import exlib  # noqa: E402

DB = {x['id']: x for x in json.load(open(os.path.join(HERE, 'fedb-exercises.json')))}
ok = 0
def check(cond, msg):
  global ok
  if not cond: raise AssertionError(msg)
  ok += 1

# --- muscles : règles d'après le nom anglais ---
prim = lambda i: exlib.map_muscles(DB[i])[0]
check(prim('Side_Lateral_Raise') == ['delt_lat'], f"élévation latérale → delt_lat, pas {prim('Side_Lateral_Raise')}")
check('delt_post' in prim('Face_Pull'), f"face pull → delt_post ({prim('Face_Pull')})")
check(prim('Incline_Dumbbell_Press')[0] == 'pec_up', f"développé incliné → pec_up ({prim('Incline_Dumbbell_Press')})")
check(prim('Hammer_Curls') == ['brachialis', 'brachioradialis'], f"curl marteau ({prim('Hammer_Curls')})")
check('triceps_long' in prim('Lying_Triceps_Press'), f"barre au front → triceps_long ({prim('Lying_Triceps_Press')})")
check('obliques' in prim('Russian_Twist') + exlib.map_muscles(DB['Russian_Twist'])[1], 'russian twist → obliques')

# --- type de mesure suggéré ---
mt = lambda i: exlib.measure_type(DB[i])
for i, want in [('Plank', 'time'), ('Pullups', 'lest'), ('Band_Assisted_Pull-Up', 'assist'), ('Pushups', 'r'), ('Barbell_Curl', 'wr')]:
  check(mt(i) == want, f'{i} : {mt(i)} au lieu de {want}')

# --- doublons : photos déjà utilisées par nos exercices / variantes ---
prog = open(os.path.join(HERE, '..', 'src', 'program.js'), encoding='utf-8').read()
used = exlib.used_photos(prog, set(DB))
check(len(used) == 108, f'108 photos déjà utilisées, trouvé {len(used)}')

# --- données générées ---
lib, en = exlib.build(DB, prog)
check(len(lib) == 876 - len(used) == 768, f'768 exercices ajoutés, trouvé {len(lib)}')
check(not any(r[0] in used for r in lib), 'un doublon a été ajouté')
data = open(os.path.join(HERE, '..', 'src', 'data.js'), encoding='utf-8').read()
muscles = set(re.findall(r'(\w+):\[', data[data.index('const MUSCLES'):data.index('const VOLUME_GROUPS')]))
SAME = set(json.load(open(os.path.join(HERE, 'exlib_fr.json')))['__memes_noms__'])
for r in lib:
  fid, fr, enn, p, s, eq, kind, m = r[:8]
  check(fr and fr.strip() == fr, f'{fid} : nom français vide')
  check(fr.lower() != enn.lower() or fid in SAME, f'{fid} : nom pas traduit ({fr})')
  check(p and all(x in muscles for x in p + s), f'{fid} : muscle inconnu {p} {s}')
  check(eq in ('poulie', 'halteres', 'machine', 'barre', 'corps', 'autre'), f'{fid} : matériel {eq}')
  check(kind in ('muscu', 'etirement', 'cardio', 'sauts', 'halterophilie', 'strongman'), f'{fid} : genre {kind}')
  check(m in ('wr', 'r', 'lest', 'assist', 'time', 'dist'), f'{fid} : mesure {m}')
# noms anglais des doublons rangés sur notre exercice (photo principale) ou sur la variante
check('Side Lateral Raise' in en.get('lat_raise_db', []), f"lat_raise_db ← « Side Lateral Raise » ({en.get('lat_raise_db')})")
check('Hammer Curls' in en.get('v_hammer_rope_curl_marteau_halteres', []), f"variante curl marteau haltères ({[k for k in en if 'hammer' in k]})")
check(len({r[1] for r in lib}) > 740, 'trop de noms français identiques')
# --- consignes « Bien le faire » (livraison 1b) : 2 ou 3 phrases courtes en français par exercice ---
EN_WORDS = re.compile(r"\b(the|your|and|with|you|keep|slowly|repeat|then|while)\b", re.I)
for r in lib:
  cues = r[9]
  check(2 <= len(cues) <= 3, f'{r[0]} : {len(cues)} consignes au lieu de 2-3')
  for c in cues:
    check(isinstance(c, str) and 8 <= len(c) <= 110, f'{r[0]} : consigne de {len(c)} caractères ({c[:40]})')
    check(not EN_WORDS.search(c), f'{r[0]} : consigne en anglais ? ({c})')
# --- exercices sans photo dans la base (3) : drapeau 0, jamais d'image cassée ---
nophoto = [r[0] for r in lib if len(r) < 11 or r[10] != 1]
check(sorted(nophoto) == sorted(i for i in DB if not DB[i]['images'] and i not in used), f'sans photo : {nophoto[:5]}')
check(len(nophoto) == 3 and all(r[10] == 0 for r in lib if r[0] in nophoto), f'3 exercices sans photo attendus ({nophoto})')
# --- matériel de nos exercices et de leurs variantes (livraison 2 : pastilles Poulie / Haltères / Machine / Barre / Poids du corps) ---
eqm = exlib.our_eq(DB, prog)
for k, want in [('lat_raise_cable', 'poulie'), ('lat_raise_db', 'halteres'), ('bench_press', 'barre'), ('pull_up', 'corps'), ('leg_press', 'machine'), ('v_lat_raise_db_assis', 'halteres')]:
  check(eqm.get(k) == want, f'matériel de {k} : {eqm.get(k)} au lieu de {want}')
check(all(v in ('poulie', 'halteres', 'machine', 'barre', 'corps', 'autre') for v in eqm.values()), 'matériel inconnu dans EX_EQ')
check(len(eqm) > 150, f'{len(eqm)} entrées seulement dans EX_EQ')
for k, want in [('v_leg_ext_poulie_basse_a_la_cheville', 'poulie'), ('v_adductor_machine_poulie_basse_a_la_cheville', 'poulie'), ('v_abductor_machine_poulie_basse_debout', 'poulie'),
                ('v_adductor_machine_copenhagen_plank', 'corps'), ('v_abductor_machine_elastique_aux_genoux', 'autre'), ('v_squat_goblet_squat', 'halteres'), ('v_cable_crunch_crunch_leste_au_sol', 'corps')]:
  check(eqm.get(k) == want, f'matériel de {k} : {eqm.get(k)} au lieu de {want}')
for k in [k for k in eqm if 'leg_curl_sur_ballon' in k]: check(eqm[k] != 'machine', f'{k} : machine')
check(exlib.map_muscles(DB['Bent_Over_Low-Pulley_Side_Lateral'])[0] == ['delt_post'], 'oiseau poulie basse → arrière d\'épaule')

# --- catalogue de fiches sans image (09/12/2026, tools/catalogue.json) ---
crow, cmeta = exlib.catalogue()
cat = json.load(open(os.path.join(HERE, 'catalogue.json'), encoding='utf-8'))
check(len(cat) >= 900, f'{len(cat)} fiches seulement dans le catalogue')
check(len(crow) + sum(1 for f in cat if f['doublon_de']) == len(cat), 'fiches perdues entre catalogue.json et EX_LIB')
check(len(crow) >= 650, f'{len(crow)} fiches nouvelles seulement')
check(len({f['id'] for f in cat}) == len(cat), 'identifiants en double dans le catalogue')
check(len({f['nom'].lower() for f in cat}) == len(cat), 'noms en double dans le catalogue')
CATS = {'muscu', 'calisthenie', 'halterophilie', 'strongman', 'cardio', 'aerobic', 'mobilite'}
check({f['categorie'] for f in cat} == CATS, f"catégories : {sorted({f['categorie'] for f in cat})}")
check(all(f['image'] is None for f in cat), 'une fiche a déjà une image (elles doivent toutes être vides pour l\'instant)')
fedb_ids = {r[0] for r in lib}
for r in crow:
  fid, fr, enn, p, s, eq, kind, m, syn, cues, ph, fam, niv, lieux, c2 = r
  check(fid.startswith('cat_') and fid not in fedb_ids, f'{fid} : identifiant')
  check(fr and fr.strip() == fr and enn, f'{fid} : nom vide')
  check(p and all(x in muscles for x in p + s), f'{fid} : muscle inconnu {p} {s}')
  check(eq in ('poulie', 'halteres', 'machine', 'barre', 'corps', 'autre'), f'{fid} : matériel {eq}')
  check(kind in ('muscu', 'etirement', 'cardio', 'sauts', 'halterophilie', 'strongman'), f'{fid} : genre {kind}')
  check(m in ('wr', 'r', 'lest', 'assist', 'time', 'dist'), f'{fid} : mesure {m}')
  check(ph == 0, f'{fid} : photo attendue vide')
  check(4 <= len(cues) <= 5 and cues[-1].startswith('À éviter : '), f'{fid} : consignes {len(cues)}')
  for c in cues: check(8 <= len(c) <= 130 and not EN_WORDS.search(c), f'{fid} : consigne ({c[:40]})')
  check(niv in (1, 2, 3) and lieux and set(lieux) <= {'salle', 'maison', 'dehors'} and c2 in CATS and fam, f'{fid} : étiquettes')
# tout le matériel demandé par Vuthy est représenté
EQS = {f['materiel'] for f in cat}
for e in ('barre', 'barre_ez', 'trap_bar', 'halteres', 'kettlebell', 'machine', 'machine_libre', 'smith', 'poulie', 'elastique', 'corps', 'trx', 'anneaux', 'landmine'):
  check(e in EQS, f'matériel absent du catalogue : {e}')
# les étiquettes des doublons pointent vers des exercices qui existent
known = {'f_' + r[0] for r in lib} | set(re.findall(r'ex\("(\w+)"', data)) | set(en) | set(eqm)
check(all(k in known for k in cmeta), f'étiquette sur un exercice inconnu : {[k for k in cmeta if k not in known][:3]}')
print(f'test_exlib : {ok} vérifications OK')
