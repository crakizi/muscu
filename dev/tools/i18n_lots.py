# Range des lots de traductions dans dev/i18n : python3 tools/i18n_lots.py <langue> <variante|-> <lignes.json> <dossier> [--ecrire]
#   lignes.json : [[id, source, texte français avec repères ⟦i:expression⟧], …] (tools/i18n_extract.cjs)
#   dossier/lot*.<langue>.tsv : id ⇥ genres ⇥ traduction ⇥ variante (en-GB, es-MX…) ; genres : n nombre, s texte, p pluriel français, v vide.
# Une ligne à trous peut donner plusieurs clés (pluriel français avec ou sans « s », morceau facultatif présent ou absent).
import glob, itertools, json, re, sys
LANG, VAR, ROWS, DIR = sys.argv[1:5]; WRITE = "--ecrire" in sys.argv
MO = r"(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|janv\.|févr\.|avr\.|juil\.|sept\.|oct\.|nov\.|déc\.)"
WD = r"(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|lun\.|mar\.|mer\.|jeu\.|ven\.|sam\.|dim\.)"
# même découpage que i18nKey (src/i18n.js) ; \uE000 + i = nombre mis par le code
TOK = re.compile(rf"{WD} \d{{1,2}}(?:er)?(?: {MO}(?: \d{{4}})?)?(?![\d:,])|\d{{1,2}}(?:er)? {MO}(?: \d{{4}})?|{MO} \d{{4}}|[\uE000-\uE0FF]|\d{{1,3}}(?:[  ]\d{{3}})+(?:,\d+)?|\d+(?:[.,]\d+)?", re.I)
HOLE = re.compile(r"⟦(\d+)(?::([^⟧]*))?⟧")
val = lambda s: re.sub(r"[  ]", "", s).replace(",", ".")
sq = lambda s: re.sub(r"\s+", " ", s).strip()

def variants(expr, kind):  # textes possibles d'un repère p, présence possible d'un repère s
  if kind == "p": return ["", *dict.fromkeys(x for x in re.findall(r"['\"`]([a-zà-ÿ]{1,4})['\"`]", expr or "") if x)][:3] if expr else ["", "s"]
  if kind == "v": return [""]
  if kind == "s": return ["S"] + ([""] if re.search(r":\s*(?:''|\"\"|``)|\|\|\s*(?:''|\"\")", expr or "") else [])
  return ["N"]

def lit(x, lits):  # nombre écrit en clair : même place que dans le français (le 2e « 100 » reste le 2e)
  l = lits.get(x.replace(",", "")); return x if not l else "{%d}" % (l.pop(0) if len(l) > 1 else l[0])

def keys(fr, kinds, tr):
  holes = HOLE.findall(fr); out = []
  for combo in itertools.product(*[variants(e, k) for (_, e), k in zip(holes, kinds)]):
    names, wild, nums, it = {}, iter("stuwxyz"), {}, iter(range(99))
    def put(m, st={"i": 0}):
      i = next(it); k, c = kinds[i], combo[i]
      if k == "n": return chr(0xE000 + i)
      if k == "s" and c: names[i] = next(wild); return "\uF000" + names[i]
      return "" if k in "sv" else c
    f = sq(HOLE.sub(put, fr)); lits = {}; toks = []
    if re.search("\uF000.\uF000", f): continue  # deux textes collés : impossible à séparer
    if any(k in "ns" and (k == "n" or names.get(i)) for i, k in enumerate(kinds)):
      def tok(m):
        n = len(toks); toks.append(m[0])
        if "\uE000" <= m[0] <= "\uE0FF": nums[ord(m[0]) - 0xE000] = n
        elif re.fullmatch(r"[\d.,  ]+", m[0]): lits.setdefault(val(m[0]), []).append(n)
        return "{%d}" % n
      key = re.sub("\uF000(.)", r"{\1}", TOK.sub(tok, f))
    else: key = f
    static = re.sub(r"\{\w+\}", "", key)
    if not re.search(r"[A-Za-zÀ-ÿŒœ]", static): continue
    bad = []
    def back(m):
      i, pl = int(m[1]), m[2]
      if i in nums: return "\uE100%d%s\uE101" % (nums[i], pl or "")
      if i in names: bad.extend([i] if pl else []); return "\uE100%s\uE101" % names[i]
      return ""
    t = re.sub(r"⟦(\d+)(\|[^⟧]*)?⟧", back, tr)
    lits = {k: list(v) for k, v in lits.items()}
    if lits: t = re.sub(r"(\uE100[^\uE101]*\uE101)|(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)", lambda m: m[1] or lit(m[2], lits), t)
    t = re.sub(r" +([.,;)])", r"\1", sq(t.replace("\uE100", "{").replace("\uE101", "}")))
    out.append((key, t, static, bad))
  return out

rows = {r[0]: r for r in json.load(open(ROWS, encoding="utf-8"))}
load = lambda n: json.load(open(f"i18n/{n}.json", encoding="utf-8"))
D = load(LANG); CT = load(LANG + ".contenu"); V = load(VAR) if VAR != "-" else {}
new, newv, clash, court, plur, n = {}, {}, [], [], [], 0
for f in sorted(glob.glob(f"{DIR}/lot*.{LANG}.tsv")):
  for l in open(f, encoding="utf-8").read().rstrip("\n").split("\n"):
    c = (l.split("\t") + [""] * 4)[:4]; id_, kinds = int(c[0]), [x.strip() for x in c[1].split(",") if x.strip()]
    if c[2] == "SKIP": continue
    n += 1; fr = rows[id_][2]; holes = HOLE.findall(fr)
    if len(holes) != len(kinds): plur.append((id_, "genres")); continue
    for tr, dst, old in ((c[2], new, D), (c[3], newv, V)):
      if not tr.strip(): continue
      for key, t, static, bad in keys(fr, kinds, tr):
        if bad: plur.append((id_, fr[:80]))
        if "{s}" in key and key not in ("(et {s})", "{0} g de {s}", "par {s}") and len(re.findall(r"[A-Za-zÀ-ÿ]", static)) < 4: court.append((id_, key, t)); continue
        prev = old.get(key, CT.get(key) if dst is new else None) or dst.get(key)
        if prev is not None:
          if prev != t and dst is new: clash.append((id_, rows[id_][1], key, prev, t))
          continue
        dst[key] = t
same = [k for k, v in new.items() if k == v]
print(f"{n} lignes, {len(new)} clés nouvelles ({len(same)} identiques), {len(newv)} pour {VAR}, {len(clash)} déjà traduites autrement, {len(court)} trop courtes, {len(plur)} à revoir")
json.dump(dict(clash=clash, court=court, plur=plur, same=same), open(f"{DIR}/a-revoir.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
if WRITE:
  D.update(new); V.update(newv)
  dump = lambda n, d: open(f"i18n/{n}.json", "w", encoding="utf-8", newline="\n").write(json.dumps(d, ensure_ascii=False, indent=0) + "\n")
  dump(LANG, D)
  if VAR != "-": dump(VAR, V)
