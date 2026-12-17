# Relève les textes restés en français quand l'app est en anglais (langues, 17/12).
# Ouvre chaque onglet avec les données d'exemple, touche chaque bouton (data-act) une fois, relève I18N.miss.
# Lancer depuis dev/ après build.py --local :  python3 tools/i18n_crawl.py [sortie.json]   (port : PORT, 8791 par défaut)
import asyncio, json, os, sys, subprocess, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = int(os.environ.get("PORT", "8791"))
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/i18n_miss.json"; LANG = os.environ.get("LANG_CODE", "en-US")
CHROME = next((c for c in ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
TABS = ["home", "nutrition", "today", "fridge", "workout", "progress", "explore", "coach", "profile", "progs", "rmuscu", "douleurs", "masalle"]
SKIP = {"tab", "spLogin", "spLogout", "logout", "resetAll", "importData", "exportData", "aiKey"}
async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT)], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  miss = {}; where = {}; errs = []
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      pg = await b.new_page(viewport={"width": 390, "height": 844})
      pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
      pg.on("dialog", lambda d: asyncio.ensure_future(d.dismiss()))
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.wait_for_timeout(400)
      await pg.evaluate("localStorage.clear()")
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()")
      await pg.evaluate(f"localStorage.setItem('muscu_lang', '{LANG}')"); await pg.reload(); await pg.wait_for_timeout(600); await pg.evaluate("I18N.contentReady")
      async def grab(label):
        m = await pg.evaluate("(()=>{const o={};I18N.miss.forEach((v,k)=>o[k]=v);I18N.miss.clear();return o})()")
        for k, v in m.items(): miss[k] = miss.get(k, 0) + v; where.setdefault(k, label)
      async def goto(t):
        await pg.evaluate(f"(()=>{{closeSheet&&closeSheet();S.tab={json.dumps(t)};render();window.scrollTo(0,0)}})()"); await pg.wait_for_timeout(150)
      for t in TABS:
        await goto(t); await grab(t)
        n = await pg.evaluate("document.querySelectorAll('#app [data-act]').length")
        for i in range(min(n, 120)):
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
      await b.close()
  finally: srv.terminate()
  json.dump({"miss": dict(sorted(miss.items(), key=lambda x: -x[1])), "where": where, "errs": errs[:50]}, open(OUT, "w"), ensure_ascii=False, indent=1)
  print(len(miss), "textes à traduire ;", len(errs), "erreurs →", OUT)
asyncio.run(main())
