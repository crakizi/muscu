# Recherche d'exercices du web (dev/src/exsearch.js) : mêmes cas que l'app iPhone (mobile/src/data/exsearch.cases.json).
# Lancer depuis dev/ : python3 testexsearch.py   (exécute exsearch.js dans Node, avec MUSCLES de data.js)
import json, os, re, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
data = open(os.path.join(D, "src", "data.js"), encoding="utf-8").read()
muscles = data[data.index("const MUSCLES"):data.index("const VOLUME_GROUPS")]
code = muscles + "\n" + open(os.path.join(D, "src", "exsearch.js"), encoding="utf-8").read()
cases = json.load(open(os.path.join(D, "..", "mobile", "src", "data", "exsearch.cases.json"), encoding="utf-8"))
js = code + "\nconst C = " + json.dumps(cases) + """;
const out = { norm: [exNorm('Élévation latérale – poulie (cuff)'), exNorm("Leg curl assis à l'élastique")],
  cases: C.cases.map(c => exSearch(C.items, c.f, C.stats).map(x => x.id)), suggest: C.suggest.map(c => (exSuggest(c.withExtra ? C.items.concat(C.suggestExtra) : C.items, c.name, C.stats) || {}).id || null), noStats: C.noStats.map(c => exSearch(C.items, c.f, {}).map(x => x.id)), filters: C.filters.cases.map(c => exSearch(C.filters.items, c.f, {}).map(x => x.id)),
  ordre: C.ordre.cases.map(c => exSearch(C.ordre.items, c.f, c.stats).map(x => x.id)),
  az: C.az.cases.map(c => exSearch(C.az.items, c.f, {}).map(x => x.id)), azSec: exAzSections(exSearch(C.az.items, { q: '', eq: null, mus: null, tab: 'all', sort: 'az' }, {})).map(x => [x.letter, x.data.map(y => y.id)]),
  azLet: ['Écarté', 'élévation', 'Œil', '21s', '  burpees', '(test)'].map(exAzLetter),
  cats: EX_CATS.map(c => c[1]), lieux: EX_LIEUX.map(c => c[1]), eqs: EX_EQ_PILLS.map(c => c[1]),
  groups: EX_GROUPS.map(g => g.label), mollets: EX_PARTS['Mollets'], arriere: EX_PARTS['Épaules arrière'] };
console.log(JSON.stringify(out));"""
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
r = subprocess.run([NODE, "-"], input=js, capture_output=True, text=True, encoding="utf-8")  # par l'entrée : la commande serait trop longue pour Windows
if r.returncode: print(r.stderr[-800:]); sys.exit(1)
o = json.loads(r.stdout)
check("texte normalisé", o["norm"] == ["elevation laterale poulie cuff", "leg curl assis a l elastique"], o["norm"])
for c, got in zip(cases["cases"], o["cases"]): check(c["why"], got == c["ids"], got)
for c, got in zip(cases["suggest"], o["suggest"]): check(c["why"], got == c["id"], got)
for c, got in zip(cases["noStats"], o["noStats"]): check(c["why"], got == c["ids"], got)
for c, got in zip(cases["filters"]["cases"], o["filters"]): check(c["why"], got == c["ids"], got)
for c, got in zip(cases["ordre"]["cases"], o["ordre"]): check("ordre : " + c["why"], got == c["ids"], got)
for c, got in zip(cases["az"]["cases"], o["az"]): check(c["why"], got == c["ids"], got)
check("A → Z : titres de lettres (une section par lettre, « # » pour les chiffres)", o["azSec"] == cases["az"]["sections"] and o["azLet"] == ["E", "E", "O", "#", "B", "#"], (o["azSec"], o["azLet"]))
check("feuille Filtres : 8 catégories, 4 lieux, 8 matériels", o["cats"] == ["Tout", "Musculation", "Poids du corps", "Cardio", "HIIT / circuit", "Mobilité", "Haltérophilie", "Sports"] and o["lieux"] == ["Partout", "Salle", "🏠 Maison", "Sans matériel"] and o["eqs"] == ["Barre", "Haltères", "Kettlebell", "Poulie", "Machine", "Élastique", "Poids du corps", "Autre"], (o["cats"], o["lieux"], o["eqs"]))
check("7 groupes de la feuille Muscle", o["groups"] == ["Pecs", "Dos", "Épaules", "Biceps", "Triceps", "Jambes", "Abdos"], o["groups"])
check("parties précises", o["mollets"] == ["calves"] and o["arriere"] == ["delt_post"], (o["mollets"], o["arriere"]))
print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
sys.exit(1 if RES["bad"] else 0)
