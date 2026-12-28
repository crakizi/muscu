# Look de la séance (28/12) : dev/src/look-seance.json est la LISTE UNIQUE des couleurs. Ce script la recopie dans l'app iPhone.
# Lancer depuis dev/ après chaque changement de la liste :  python3 tools/look_sync.py   (--check : échoue si l'iPhone n'est pas à jour)
import json, os, sys
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = json.load(open(f"{D}/src/look-seance.json", encoding="utf-8"))
out = json.dumps({k: v for k, v in src.items() if not k.startswith("_")}, ensure_ascii=False, indent=1, sort_keys=True) + "\n"
assert set(src["sombre"]) == set(src["clair"]), "les deux modes doivent avoir les mêmes noms"
p = os.path.join(D, "..", "mobile", "src", "data", "look-seance.json")
if "--check" in sys.argv:
  ok = os.path.exists(p) and open(p, encoding="utf-8", newline="").read() == out
  print("à jour" if ok else "PAS à jour : look-seance.json"); sys.exit(0 if ok else 1)
open(p, "w", encoding="utf-8", newline="\n").write(out); print("app iPhone mise à jour :", len(src["sombre"]), "couleurs par mode")
