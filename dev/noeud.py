# Faire jouer un bout de JavaScript par Node, pareil sur Mac et sur Windows (25/12/2026) : le code et les données passent par des fichiers
# (Windows refuse les commandes trop longues). Dans le code, process.argv[1], [2]… sont les textes donnés en plus, comme avec « node -e ».
import json, os, pathlib, subprocess, tempfile
uri = lambda chemin: pathlib.Path(chemin).resolve().as_uri()  # adresse d'un fichier ou d'un dossier, pour « import … from »
def noeud(js, *args):
  with tempfile.TemporaryDirectory() as d:
    a, f = os.path.join(d, "a.json"), os.path.join(d, "code.mjs"); open(a, "w", encoding="utf-8").write(json.dumps(args))
    open(f, "w", encoding="utf-8").write(f"import {{ readFileSync as __lire }} from 'node:fs'; process.argv = ['node', ...JSON.parse(__lire({json.dumps(a)}, 'utf8'))];\n" + js)
    return subprocess.run(["node", "--no-warnings", f], capture_output=True, text=True, encoding="utf-8")
