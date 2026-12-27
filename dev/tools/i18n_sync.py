# Langues (18/12) : recopie le noyau de dev/src/i18n.js et les dictionnaires dans l'app iPhone, pour que les deux apps
# traduisent exactement pareil. Lancer depuis dev/ après chaque changement de i18n.js ou de dev/i18n/*.json :
#   python3 tools/i18n_sync.py        (--check : échoue si l'app iPhone n'est pas à jour, sans rien écrire)
import json, os, re, sys
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); M = os.path.join(D, "..", "mobile", "src", "data")
src = open(f"{D}/src/i18n.js", encoding="utf-8").read()
core = src[src.index("// ----- noyau"):src.index("// ----- fin du noyau -----")]
names = re.findall(r"^(?:function|const) ([A-Za-z0-9_]+)", core, re.M)
out = ("// @ts-nocheck\n// GÉNÉRÉ par dev/tools/i18n_sync.py depuis dev/src/i18n.js : ne pas modifier ici.\n"
       "const localStorage = { getItem: (k) => (globalThis.__i18nStore || {})[k] || null };\n"
       "const navigator = { get languages() { return globalThis.__i18nLangs || []; } };\n"
       "const I18N_DICTS = globalThis.I18N_DICTS || (globalThis.I18N_DICTS = {});\n"
       + core + "\nexport { " + ", ".join(names) + ", I18N_DICTS };\n")
dicts = {}
for f in sorted(os.listdir(f"{D}/i18n")):
  if f.endswith(".json") and not f.startswith("_") and ".contenu." not in f:
    dicts.setdefault(f.split(".")[0], {}).update({k: v for k, v in json.load(open(f"{D}/i18n/{f}", encoding="utf-8")).items() if not k.startswith("_")})
dj = json.dumps(dicts, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
targets = {f"{M}/i18n-core.ts": out, f"{M}/i18n-dicts.json": dj}
if "--check" in sys.argv:
  bad = [p for p, t in targets.items() if not os.path.exists(p) or open(p, encoding="utf-8", newline="").read() != t]
  print("à jour" if not bad else "PAS à jour : " + ", ".join(os.path.basename(b) for b in bad)); sys.exit(1 if bad else 0)
for p, t in targets.items(): open(p, "w", encoding="utf-8", newline="\n").write(t)
print("app iPhone mise à jour :", len(names), "fonctions,", sum(len(d) for d in dicts.values()), "textes")
