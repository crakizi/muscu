# Relève les textes restés en français quand l'app est en anglais (langues, 17/12).
# Ouvre chaque onglet avec les données d'exemple, touche chaque bouton (data-act) une fois, relève I18N.miss.
# Lancer depuis dev/ après build.py --local :  python3 tools/i18n_crawl.py [sortie.json]
import asyncio, json, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from i18n_page import CHROME, open_app
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(__import__("tempfile").gettempdir(), "i18n_miss.json"); LANG = os.environ.get("LANG_CODE", "en-US")
TABS = ["home", "nutrition", "today", "fridge", "workout", "progress", "explore", "coach", "profile", "progs", "rmuscu", "douleurs", "masalle", "amis", "profilnut", "sons", "notifs", "rappel", "unites", "histw", "modif", "budget", "diete", "recettes", "recette", "recup"] + ["rg:" + x for x in "main seance ecartes repos nutrition semaine sons notifs apparence langue compte aide faq news objectif infos entrainement".split()]  # rg: = une page des Réglages (reglages.js)
SKIP = {"tab", "spLogin", "spLogout", "logout", "resetAll", "importData", "exportData", "aiKey"}
ouvre = lambda t: "S.rgO='';S.rgMo=true;rgGo('" + t[3:] + "')" if t.startswith("rg:") else "S.tab=" + json.dumps(t) + ";render()"  # code qui ouvre l'écran t
async def main():
  miss = {}; where = {}; errs = []
  if True:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      sem = asyncio.Semaphore(int(os.environ.get("PAGES", "10"))); N = 3  # chaque onglet est coupé en 3 pages à part (leurs propres données), 10 en même temps
      async def one(t, part):
       async with sem:
         cx, pg = await open_app(b, LANG)
         pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
         pg.on("dialog", lambda d: asyncio.ensure_future(d.dismiss()))
         async def grab(label):
           m = await pg.evaluate("(()=>{const o={};I18N.miss.forEach((v,k)=>o[k]=v);I18N.miss.clear();return o})()")
           for k, v in m.items(): miss[k] = miss.get(k, 0) + v; where.setdefault(k, label)
         async def goto(t):
           await pg.evaluate(f"(()=>{{closeSheet&&closeSheet();{ouvre(t)};window.scrollTo(0,0)}})()"); await pg.wait_for_timeout(150)
         await goto(t); await grab(t)
         n = await pg.evaluate("document.querySelectorAll('#app [data-act]').length")
         for i in range(part, min(n, 120), N):
           act = await pg.evaluate(f"(()=>{{const e=document.querySelectorAll('#app [data-act]')[{i}];return e?e.dataset.act:''}})()")
           if not act or act in SKIP or act.startswith("del") or act.startswith("rm"): continue
           try:
             await pg.evaluate(f"(()=>{{const e=document.querySelectorAll('#app [data-act]')[{i}];if(e&&e.tagName!=='INPUT'&&e.tagName!=='SELECT')e.click()}})()"); await pg.wait_for_timeout(60)
             await grab(f"{t}>{act}")
             # un niveau de plus dans la feuille ouverte
             k = await pg.evaluate("document.querySelectorAll('#sheet [data-act]').length")
             for j in range(min(k, 25)):
               a2 = await pg.evaluate(f"(()=>{{const e=document.querySelectorAll('#sheet [data-act]')[{j}];return e?e.dataset.act:''}})()")
               if not a2 or a2 in SKIP or a2.startswith("close") or a2.startswith("del"): continue
               await pg.evaluate(f"(()=>{{const e=document.querySelectorAll('#sheet [data-act]')[{j}];if(e&&e.tagName!=='INPUT'&&e.tagName!=='SELECT')e.click()}})()"); await pg.wait_for_timeout(40)
               await grab(f"{t}>{act}>{a2}")
           except Exception as e: errs.append(f"{t}>{act}: {str(e)[:120]}")
           await goto(t)
         await cx.close()
      rs = await asyncio.gather(*[one(t, k) for t in TABS for k in range(N)], return_exceptions=True)
      for t, r in zip([t for t in TABS for _ in range(N)], rs):
        if r is not None: print("ÉCHEC", t, str(r)[:300]); errs.append(f"{t}: {str(r)[:200]}")
      await b.close()
  json.dump({"miss": dict(sorted(miss.items(), key=lambda x: -x[1])), "where": where, "errs": errs[:50]}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
  print(len(miss), "textes à traduire ;", len(errs), "erreurs →", OUT)
asyncio.run(main())
