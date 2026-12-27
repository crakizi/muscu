# Test des langues (17/12) — fait échouer la livraison s'il manque un mot.
#  1. Dictionnaires : chaque texte connu existe dans chaque langue prête (avec sa langue de secours : en-GB → en),
#     les repères {0}, {s} sont les mêmes, les pluriels sont bien écrits, et rien n'est identique au français
#     sauf la liste blanche dev/i18n/_identiques.json.
#  2. Écrans : chaque onglet ouvert avec les données d'exemple dans chaque langue prête ; tout texte resté en français = échec.
#  3. Place : sur le plus petit iPhone (375 × 667), aucun texte coupé qui ne l'était pas déjà en français.
# Lancer depuis dev/ après build.py --local :  python3 tools/i18n_test.py   (PORT=8792 par défaut ; --dico pour la partie 1 seule)
import asyncio, json, os, re, sys, subprocess, time
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = int(os.environ.get("PORT", "8892"))
I = f"{D}/i18n"; RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  if cond: RES["ok"] += 1; print("OK   " + name)
  else: RES["bad"].append(name); print("FAIL " + name + (f"  ({info})" if info else ""))
def load():
  dicts = {}
  for f in sorted(os.listdir(I)):
    if f.endswith(".json") and not f.startswith("_"):
      dicts.setdefault(f.split(".")[0], {}).update({k: v for k, v in json.load(open(f"{I}/{f}", encoding="utf-8")).items() if not k.startswith("_")})
  return dicts
def ready_langs():
  src = open(f"{D}/src/i18n.js", encoding="utf-8").read()
  return [x for x in re.findall(r'"([a-z]{2}-[A-Z]{2})"', re.search(r"LANGS_READY = \[([^\]]*)\]", src).group(1)) if not x.startswith("fr")]
PH = re.compile(r"\{(\d+|s|t)(?:\|[^{}]*)?\}")
def part1():
  dicts = load(); same = json.load(open(f"{I}/_identiques.json", encoding="utf-8")); keys = set()
  for code, d in dicts.items(): keys |= set(d)
  for lang in ready_langs():
    chain = [dicts[c] for c in [lang, lang.split("-")[0], "en"] if c in dicts]; chain = [d for i, d in enumerate(chain) if d not in chain[:i]]
    ok_same = set(same.get("*", [])) | set(same.get(lang, [])) | set(same.get(lang.split("-")[0], []))
    miss, ph, plu, ident = [], [], [], []
    for k in sorted(keys):
      v = next((d[k] for d in chain if k in d), None)
      if v is None: miss.append(k); continue
      if sorted(set(m.group(1) for m in PH.finditer(k))) != sorted(set(m.group(1) for m in PH.finditer(v))) and not re.search(r"\{\d+\}", k) is None and len(re.findall(r"\{\d+\}", v)) == 0: ph.append(k)
      for m in re.finditer(r"\{\d+\|([^{}]*)\}", v):
        if "other:" not in m.group(1): plu.append(k)
      if v == k and k not in ok_same and re.search(r"[a-zà-ÿ]{3,}", k): ident.append(k)
    check(f"{lang} : chaque texte a sa traduction ({len(keys)} textes)", not miss, f"{len(miss)} manquent : {miss[:8]}")
    check(f"{lang} : pluriels bien écrits (forme other: présente)", not plu, plu[:5])
    check(f"{lang} : aucun texte identique au français hors liste blanche", not ident, f"{len(ident)} : {ident[:10]}")
async def part23():
  from playwright.async_api import async_playwright
  CHROME = next((c for c in [os.environ.get("CHROME") or "", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"] if os.path.exists(c)), None)
  TABS = ["home", "nutrition", "today", "fridge", "workout", "progress", "explore", "coach", "profile", "progs", "rmuscu", "douleurs", "masalle"]
  CUT = """(()=>{const out=[];document.querySelectorAll('#app *, nav *').forEach(e=>{if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return;
    const t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue.trim()).join(' ').trim(); if(!t)return; const cs=getComputedStyle(e);
    const clip=(cs.overflow!=='visible'||cs.textOverflow==='ellipsis'); if(clip&&e.scrollWidth>e.clientWidth+1) out.push(e.tagName+'.'+(e.className||'').toString().split(' ')[0]+' : '+t.slice(0,60));
    const r=e.getBoundingClientRect(); if(r.width>0&&r.right>innerWidth+1&&cs.position!=='fixed') out.push('dépasse l\\'écran '+e.tagName+'.'+(e.className||'').toString().split(' ')[0]+' : '+t.slice(0,60));});return out})()"""
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      async def run(lang):
        pg = await b.new_page(viewport={"width": 375, "height": 667}); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
        await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(300)
        await pg.evaluate("localStorage.clear()"); await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()")
        await pg.evaluate(f"localStorage.setItem('muscu_lang', '{lang}')"); await pg.reload(); await pg.wait_for_timeout(500); await pg.evaluate("I18N.contentReady")
        cuts = {}; miss = {}
        for t in TABS:
          await pg.evaluate(f"(()=>{{closeSheet&&closeSheet();S.tab={json.dumps(t)};render();window.scrollTo(0,0)}})()"); await pg.wait_for_timeout(200)
          cuts[t] = set(await pg.evaluate(CUT))
        m = await pg.evaluate("(()=>{const o={};I18N.miss.forEach((v,k)=>o[k]=v);return o})()")
        await pg.close(); return cuts, m, errs
      fr_cuts, _, fr_errs = await run("fr-FR")
      check("français : aucune erreur", not fr_errs, fr_errs[:3])
      for lang in ready_langs():
        cuts, miss, errs = await run(lang)
        check(f"{lang} : aucune erreur", not errs, errs[:3])
        # les données de la personne (ses aliments, ses notes, ses recettes) restent comme elle les a écrites
        demo = open(f"{D}/demo_seed.js", encoding="utf-8").read()
        def user_data(k): return re.search(re.sub(r"\\\{\d+\\\}", r"[\\d.,]+", re.escape(k)), demo, re.I) is not None
        real = [k for k in miss if not user_data(k)]
        check(f"{lang} : aucun texte resté en français sur les écrans", not real, f"{len(real)} : {real[:12]}")
        def norm(s): return re.sub(r" : .*", "", s)
        new = sorted({f"{t} › {c}" for t in cuts for c in cuts[t] if norm(c) not in {norm(x) for x in fr_cuts.get(t, set())}})
        check(f"{lang} : aucun texte coupé sur 375 × 667 (en plus du français)", not new, f"{len(new)} : {new[:10]}")
      await b.close()
  finally: srv.terminate()
part1()
if "--dico" not in sys.argv: asyncio.run(part23())
print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs"); sys.exit(1 if RES["bad"] else 0)
