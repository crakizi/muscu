# Contrôle des fiches complètes (§ 7) et des briefs image (§ 8). Lancer : cd dev && python3 -I tools/catalogue/check_fiches.py [lot]
# Sans argument : tout le catalogue ; avec « s9_lot_3 » : seulement les fiches des familles de ce lot.
import json, os, re, sys, collections
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import s9_fiches_completes as S
F = json.load(open(os.path.join(HERE, '..', 'catalogue.json')))
NOMS = {f['nom']: f for f in F}
EN = re.compile(r"\b(the|your|and|with|you|keep|slowly|repeat|then|while|push|pull|grip|squeeze|hold|press|tip)\b", re.I)
PH = lambda t: [x for x in re.split(r'(?<=[.!?;])\s+', t) if x]
err = []
only = None
if len(sys.argv) > 1:
  fams = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None
  only = set(sys.argv[1].split(','))
cible = [f for f in F if not only or f['famille_id'] in only]
for f in cible:
  n = f['nom']; c = S.FICHES.get(n); b = S.BRIEFS.get(n)
  if not c: err.append(f'{n} : fiche complète manquante'); continue
  if not b: err.append(f'{n} : brief image manquant')
  if not (1 <= len(PH(c['description'])) <= 2): err.append(f'{n} : description = 1 ou 2 phrases')
  if not (2 <= len(c['astuces']) <= 4): err.append(f'{n} : {len(c["astuces"])} astuces (2 à 4)')
  if not (2 <= len(c['erreurs']) <= 3): err.append(f'{n} : {len(c["erreurs"])} erreurs (2 ou 3)')
  if not any(re.search(r'souffle|inspir|expire|respir', a, re.I) for a in c['astuces']): err.append(f'{n} : pas d\'astuce de respiration')
  for t in [c['description']] + c['astuces'] + c['erreurs'] + (list(b.values()) if b else []):
    for p in PH(t):
      if len(p) > 130: err.append(f'{n} : phrase de {len(p)} caractères : {p[:50]}…')
  for t in c['astuces'] + c['erreurs']:
    if EN.search(t): err.append(f'{n} : mot anglais ? « {t[:60]} »')
  for a in c['alternatives']:
    if a not in NOMS: err.append(f'{n} : alternative inconnue « {a} »')
    elif NOMS[a]['famille_id'] == f['famille_id']: err.append(f'{n} : alternative de la même famille « {a} » (c\'est une variante)')
  if not (2 <= len(c['alternatives']) <= 4): err.append(f'{n} : {len(c["alternatives"])} alternatives (2 à 4)')
  if c['type'] not in ('poly', 'iso', 'cardio', 'tenue', 'mobilite'): err.append(f'{n} : type {c["type"]}')
  if not c['synonymes']: err.append(f'{n} : pas de synonyme')
for k in list(S.FICHES) + list(S.BRIEFS):
  if k not in NOMS: err.append(f'nom inconnu dans les fiches : « {k} »')
# astuces propres à la variante : pas deux fiches d'une même famille avec la même astuce (hors respiration)
by = collections.defaultdict(list)
for f in cible:
  for a in (S.FICHES.get(f['nom']) or {}).get('astuces', []):
    if not re.search(r'souffle|inspir|expire|respir', a, re.I): by[(f['famille_id'], a)].append(f['nom'])
for (fam, a), l in by.items():
  if len(l) > 1: err.append(f'astuce identique dans {len(l)} fiches de {fam} : « {a[:60]} » ({", ".join(l[:3])})')
print(f'{len(cible)} fiches contrôlées, {sum(1 for f in cible if f["nom"] in S.FICHES)} complètes, {len(err)} problème(s)')
for e in err[:80]: print(' -', e)
sys.exit(1 if err else 0)
