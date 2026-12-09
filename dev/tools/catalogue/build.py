# Catalogue de fiches d'exercices (09/12/2026, demande de Vuthy) : muscu en priorité, + calisthénie, haltérophilie,
# cardio, aérobic, strongman, mobilité ; toutes les variantes de matériel (barre, haltères, machines, poulie, Smith,
# élastique, kettlebell, poids du corps…). Fiches SANS image : le champ « image » reste vide (place réservée).
# Source : familles écrites à la main dans s1…s7 (consignes en français). Lancer : cd dev && python3 -I tools/catalogue/build.py
# Produit : tools/catalogue.json, lu par tools/exlib.py.
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from base import FAMILIES, EQ, slug, rubrique
import s1_pecs_dos, s2_epaules_bras, s3_jambes, s4_abdos_corps, s5_cali_halte, s6_cardio_aerobic, s7_mobilite_divers, s8_ajouts, s8b_maison_hiit  # noqa
from dedup import find_dups
from s10_articulations import art_of  # charge des articulations (09/12, cahier Remplacer / douleurs § 4.2)
from s0_etapes_materiel import STEPS_EQ
from s0b_etapes_variantes import STEPS_ID
from s0c_etapes_fiches import STEPS_NOM, ERR_NOM
from s9_fiches_completes import FICHES, BRIEFS

LIEU = {'S': 'salle', 'M': 'maison', 'D': 'dehors'}


def build():
  fiches, seen = [], {}
  for fam in FAMILIES:
    for nom, en, eq, o in fam['variants']:
      fid = o.get('id') or slug(nom); seen[fid] = seen.get(fid, 0) + 1  # id= : garde l'id d'app d'une fiche renommée
      if seen[fid] > 1: fid += f'_{seen[fid]}'
      prim = o.get('prim', fam['prim']); sec = [m for m in o.get('sec', fam['sec']) if m not in prim]
      lieux = o.get('lieux') or fam['lieux'] or EQ[eq][2]
      cat = o.get('cat', fam['cat'])
      fiches.append(dict(id=fid, nom=nom, nom_en=en, categorie=cat, rubrique=rubrique(cat, fam['nom'], nom), groupe=fam['groupe'],
                         famille=fam['nom'], famille_id=fam['id'], materiel=eq, materiel_libelle=EQ[eq][0], pastille=EQ[eq][1],
                         muscles=dict(principaux=prim, secondaires=sec), mesure=o.get('mt', fam['mt']), niveau=o.get('niv', fam['niv']),
                         lieux=[LIEU[c] for c in lieux], consignes=o.get('steps') or STEPS_ID.get(fid) or STEPS_NOM.get(nom) or STEPS_EQ.get((fam['id'], eq)) or fam['steps'], erreur=ERR_NOM.get(nom, fam['erreur']), image=None))
  # fiches complètes (§ 7), brief image (§ 8), popularité (§ 3), variantes (même famille, par popularité) et alternatives (ids)
  pop = json.load(open(os.path.join(HERE, 'popularite.json'), encoding='utf-8'))
  by_nom = {f['nom']: f for f in fiches}
  for f in fiches:
    c = FICHES[f['nom']]; p = pop.get(f['id'], {'rang': 9999, 'niveau': 'specialise'})
    f.update(description=c['description'], astuces=c['astuces'], erreurs=c['erreurs'], synonymes=c['synonymes'], type=c['type'],
             unilateral=c['unilateral'], alternatives=[by_nom[a]['id'] for a in c['alternatives']], brief_image=BRIEFS.get(f['nom']),
             popularite=p['rang'], niveau_pop=p['niveau'])
  for f in fiches:
    f['variantes'] = [g['id'] for g in sorted((g for g in fiches if g['famille_id'] == f['famille_id'] and g['id'] != f['id']),
                                                key=lambda g: g['popularite'])]
  for f in fiches: f['articulations'] = art_of(f)  # « e3c2p1 » : épaule 3, coude 2, poignet 1 (0 à 3 ; s10_articulations.py)
  return fiches


def main():
  F = build()
  repo = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
  dup, _ = find_dups(F, repo)
  for f in F: f['doublon_de'] = dup.get(f['id'])
  out = os.path.join(os.path.dirname(HERE), 'catalogue.json')
  json.dump(F, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
  print(f'catalogue : {len(F)} fiches ({len(FAMILIES)} familles), dont {len(dup)} déjà dans l\'app → {len(F) - len(dup)} nouvelles')


if __name__ == '__main__':
  main()
