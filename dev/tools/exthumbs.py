# Vignettes des exercices (bloc « Exercices », livraison 1, choix de Vuthy le 30/11 : vignettes dans l'app, visibles sans réseau).
# Télécharge la photo de départ (0.jpg) de chaque exercice free-exercise-db (version figée @f00c92c, domaine public),
# la réduit à 192 px de large (JPEG qualité 70) dans mobile/assets/exthumbs/<id>.jpg et écrit la carte mobile/src/data/exthumbs.ts.
# Le build web (build.py --pwa) copie le même dossier dans dist/exthumbs/.
# Lancer : cd dev && python3 -I tools/exthumbs.py <dossier de téléchargement vide ou déjà rempli>
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MOB = os.path.join(HERE, '..', '..', 'mobile')
URL = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@f00c92c/exercises/{}/0.jpg'
W = 192


def fetch(cache, fid):
  p = os.path.join(cache, fid + '.jpg')
  if not os.path.exists(p):
    # curl (certificats du système) ; échec → exception, rien d'écrit
    subprocess.run(['curl', '-sfL', '--retry', '4', '--retry-all-errors', '--max-time', '30', '-o', p + '.part', URL.format(fid)], check=True); os.replace(p + '.part', p)
  return p


def main():
  cache = sys.argv[1]; os.makedirs(cache, exist_ok=True)
  ids = sorted(x['id'] for x in json.load(open(os.path.join(HERE, 'fedb-exercises.json'), encoding='utf-8')) if x['images'])
  with ThreadPoolExecutor(4) as ex: paths = list(ex.map(lambda i: fetch(cache, i), ids))
  out = os.path.join(MOB, 'assets', 'exthumbs'); os.makedirs(out, exist_ok=True)
  for fid, p in zip(ids, paths):
    im = Image.open(p).convert('RGB'); h = round(im.height * W / im.width)
    im.resize((W, h), Image.LANCZOS).save(os.path.join(out, fid + '.jpg'), 'JPEG', quality=70, optimize=True, progressive=True)
  lines = ['// GÉNÉRÉ par dev/tools/exthumbs.py : vignettes 192 px des exercices free-exercise-db (domaine public), dans l\'app.',
           'export const THUMBS: Record<string, number> = {']
  lines += [f"  {json.dumps(fid)}: require('../../assets/exthumbs/{fid}.jpg')," for fid in ids]
  lines += ['};', '']
  open(os.path.join(MOB, 'src', 'data', 'exthumbs.ts'), 'w', encoding='utf-8').write('\n'.join(lines))
  size = sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out))
  print(f'exthumbs : {len(ids)} vignettes, {size / 1e6:.1f} Mo')


if __name__ == '__main__':
  main()
