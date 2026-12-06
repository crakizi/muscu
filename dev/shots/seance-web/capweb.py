# Captures web de la séance (avant / après) : python3 capweb.py avant|apres
import asyncio, json, os, subprocess, sys, time
D = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # dossier dev/; PORT = int(os.environ.get("PORT", "8871"))
MODE = sys.argv[1]; SH = f"{D}/shots/seance-web/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(700)
      async def shot(n, full=False):
        await pg.evaluate("document.querySelectorAll('.toast').forEach(x => x.remove())")
        await pg.screenshot(path=SH + f"{MODE}-{n}.png", full_page=full)
      for dark in (False, True):
        sfx = "sombre" if dark else "clair"
        await pg.evaluate(f"document.documentElement.classList.toggle('dark', {str(dark).lower()})")
        await pg.evaluate("(() => { const w = liveWorkout(); if (w) Store.del(w._id); restStop(); S.sheet = null; ACT.tab({ dataset: { v: 'workout' } }); })()"); await pg.wait_for_timeout(500)
        await pg.evaluate("window.scrollTo(0, 0)"); await shot(f"onglet-seance-{sfx}")
        # séance en cours : la prochaine séance, 2 séries notées sur le 1er exercice
        await pg.evaluate("(() => { const b = document.querySelector('[data-act=startW]'); ACT.startW({ dataset: { v: b.dataset.v } }); })()"); await pg.wait_for_timeout(500)
        await pg.evaluate("(() => { const w = liveWorkout(), h = exerciseHistory(w.ex[0].id, w._id)[0], s = h ? h.sets.filter(x => !x.wu) : [{ w: 60, r: 8 }, { w: 60, r: 8 }]; updW(o => { o.start = Date.now() - 23 * 60000; o.ex[0].sets.push({ w: s[0].w, r: s[0].r, rir: null, wu: false, t: Date.now() - 600000 }, { w: s[1] ? s[1].w : s[0].w, r: (s[1] || s[0]).r + 1, rir: null, wu: false, t: Date.now() - 300000 }); }); restStop(); })()"); await pg.wait_for_timeout(500)
        await pg.evaluate("window.scrollTo(0, 0)"); await shot(f"seance-en-cours-{sfx}")
        await shot(f"seance-en-cours-page-{sfx}", True)
        if MODE == "apres":
          await pg.evaluate("window.scrollTo(0, 0)")
          c = pg.locator("[data-act=hvCell]").nth(4)
          if await c.count(): await c.click(); await pg.wait_for_timeout(300); await shot(f"pave-{sfx}"); await pg.evaluate("ACT.hvPadClose && ACT.hvPadClose()"); await pg.wait_for_timeout(200)
          m = pg.locator("[data-act=hvExMenu]").first
          if await m.count(): await m.click(); await pg.wait_for_timeout(300); await shot(f"menu-exercice-{sfx}"); await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
          t = pg.locator("[data-act=hvTitleMenu]").first
          if await t.count(): await t.click(); await pg.wait_for_timeout(300); await shot(f"menu-seance-{sfx}"); await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      print("erreurs JS :", errs or "aucune")
      await b.close()
  finally: srv.terminate()
asyncio.run(main())
