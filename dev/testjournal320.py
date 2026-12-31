# Journal (onglet Aujourd'hui) à 320 px : la rangée des trois anneaux Protéines · Glucides · Lipides (.mrings) et le grand anneau
# des kcal tiennent dans l'écran, dans les 8 langues, en clair et en sombre, et avec le texte plus gros (130 %). Aucun anneau coupé,
# aucune page qui défile de côté. Une seule fenêtre de navigateur à la fois.
# Lancer depuis dev/ après `python3 build.py --local` : python3 testjournal320.py (WAIT en ms : attente des pages, 1500 par défaut)
import asyncio, json, os, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8858")); WAIT = int(os.environ.get("WAIT", "1500"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

CASES = [(320, l, False, False) for l in ["fr-FR", "en-US", "en-GB", "es-ES", "es-MX", "de-DE", "it-IT", "pt-BR"]] + [(320, "de-DE", True, True), (320, "pt-BR", False, True), (360, "de-DE", False, False), (390, "fr-FR", False, False)]

async def main():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      for W, loc, dark, big in CASES:
        errs = []
        ctx = await b.new_context(viewport={"width": W, "height": 844}, device_scale_factor=2, locale=loc)
        pg = await ctx.new_page(); pg.set_default_timeout(60000); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await pg.clock.set_fixed_time("2026-12-04T12:00:00")
        async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        await pg.goto(f"http://localhost:{PORT}/index.local.html", timeout=90000); await pg.evaluate("localStorage.clear()")
        if loc != "fr-FR": await pg.evaluate(f"localStorage.setItem('muscu_lang', '{loc}')")
        if dark: await pg.evaluate("localStorage.setItem('muscu_theme', 'sombre')")
        await pg.reload(); await pg.wait_for_timeout(WAIT)
        await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(WAIT)
        if big: await pg.evaluate("document.documentElement.style.fontSize = '130%'")
        await pg.evaluate("closeSheet && closeSheet(); S.tab = 'today'; render(); window.scrollTo(0, 0)"); await pg.wait_for_timeout(400)
        tag = f"{W} px {loc}{' sombre' if dark else ''}{' texte gros' if big else ''}"
        n = await J("document.querySelectorAll('#app .mrings .mring').length")
        check(f"{tag} : les trois anneaux sont là", n == 3, n)
        out = await J("[...document.querySelectorAll('#app .mrings, #app .mring, #app .mring .ring, #app .mrings ~ *, #app .ring')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + .5 || r.left < -.5); }).map(e => e.className + ' ' + Math.round(e.getBoundingClientRect().right))")
        check(f"{tag} : aucun anneau ne dépasse de l'écran", not out, out[:4])
        card = await J("(c => c ? [Math.round(c.getBoundingClientRect().right), Math.round(c.querySelector('.mrings').getBoundingClientRect().right)] : null)(document.querySelector('#app .mrings').closest('.card'))")
        check(f"{tag} : la rangée reste dans sa carte", card and card[1] <= card[0], card)
        over = await J("[...document.querySelectorAll('#app .mring')].filter(m => m.scrollWidth > m.clientWidth + 1).map(m => m.textContent.trim().slice(0, 30))")
        check(f"{tag} : aucun texte ne déborde sous un anneau", not over, over)
        lab = await J("[...document.querySelectorAll('#app .mring > .xs:not(.mut)')].map(e => e.textContent.trim())")
        check(f"{tag} : les noms des macros sont écrits", len(lab) == 3 and all(lab), lab)
        hs = await J("document.documentElement.scrollWidth <= innerWidth")
        check(f"{tag} : la page ne défile pas de côté", hs, await J("document.documentElement.scrollWidth"))
        check(f"{tag} : aucune erreur", not errs, errs[:2])
        side = await J("(r => { const k = r.querySelector(':scope > .ring').getBoundingClientRect(), g = r.querySelector(':scope > .grow').getBoundingClientRect(); return g.left >= k.right - 1; })(document.querySelector('#app .rmain'))")
        if W >= 360: check(f"{tag} : petits anneaux à côté du grand, comme avant", side)
        else: check(f"{tag} : petits anneaux sous le grand (écran étroit)", not side)
        if loc == "de-DE" and not big: await pg.screenshot(path=f"{D}/shots/journal{W}-de.png", clip={"x": 0, "y": 0, "width": W, "height": 760})
        await ctx.close()
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} FAIL"); sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
