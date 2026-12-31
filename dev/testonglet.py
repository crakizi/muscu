# L'onglet Communauté se voit toujours, même avant l'ouverture d'Amis (demande de Vuthy, 31/12) : cinq onglets dans la barre,
# page « Bientôt, ajoute tes amis », une phrase par onglet, aucun bouton mort, aucun appel au serveur d'Amis, trois modes,
# clair et sombre, 390 / 360 / 320 px, toutes les langues, retour et glissement d'un onglet à l'autre.
# Lancer depuis dev/ après build.py --local : PORT=9047 python3 testonglet.py   (captures dans SHOTS si donné)
import asyncio, json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "9047")); SHOTS = os.environ.get("SHOTS")
CHROME = os.environ.get("CHROME") or None
PRET = "(() => { try { return !!S && !!document.querySelector('#nav button'); } catch (e) { return false; } })()"
LANGS = ["fr-FR", "en-US", "en-GB", "es-ES", "es-MX", "de-DE", "it-IT", "pt-BR"]
CTRL = """lang => { const o = [], q = s => [...document.querySelectorAll(s)];
  if (document.documentElement.scrollWidth > innerWidth) o.push('la page déborde');
  q('.cmtab span, #nav button').forEach(e => { const r = e.getBoundingClientRect(); if (e.scrollWidth > e.clientWidth || r.right > innerWidth + 1 || r.left < -1) o.push('coupé : ' + e.innerText); });
  const s = q('.cmtab span').map(e => e.getBoundingClientRect()); for (let i = 1; i < s.length; i++) if (s[i].left < s[i - 1].right + 1) o.push('onglets qui se touchent');
  q('#app .cmtab, #app .cbr').forEach(e => { if (e.getBoundingClientRect().height < 44) o.push('trop petit à toucher'); });
  if (lang !== 'fr-FR' && /Bientôt|ensemble|semaine|Défis|Groupes|Communauté/.test(document.body.innerText)) o.push('texte français');
  return o; }"""
R = {"ok": 0, "bad": 0}
def check(n, c, i=""): R["ok" if c else "bad"] += 1; print(("OK   " if c else "FAIL ") + n + ("" if c else f"  ({i})"), flush=True)
async def main():
  from playwright.async_api import async_playwright
  srv = subprocess.Popen([sys.executable, "-c", "import http.server,sys;h=http.server.SimpleHTTPRequestHandler;h.log_message=lambda *a:None;s=http.server.ThreadingHTTPServer;s.request_queue_size=64;s((\"127.0.0.1\",int(sys.argv[1])),h).serve_forever()", str(PORT)], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME); errs, reqs = [], []
      async def page(w=390, lang="fr-FR", mode="both", dark=False):
        c = await b.new_context(viewport={"width": w, "height": 844}, device_scale_factor=2, locale=lang, has_touch=True); pg = await c.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.on("request", lambda r: reqs.append(r.url))
        await pg.add_init_script(f"localStorage.setItem('muscu_lang', '{lang}')")
        await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html", timeout=90000); await pg.wait_for_function(PRET)
        await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_function(PRET); await pg.wait_for_timeout(1200)
        await pg.evaluate(f"(() => {{ closeSheet(); Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ appMode: '{mode}' }})); document.documentElement.classList.toggle('dark', {json.dumps(dark)}); S.tab = 'home'; render(); }})()")
        return c, pg
      NAV = "[...document.querySelectorAll('#nav button')].map(b => b.dataset.v)"
      c, pg = await page()
      check("barre : cinq onglets dans l'ordre", await pg.evaluate(NAV) == ["home", "nutrition", "workout", "amis", "explore"], await pg.evaluate(NAV))
      reqs.clear(); await pg.click("#nav [data-v=amis]"); await pg.wait_for_timeout(300)
      T = lambda: pg.evaluate("document.querySelector('#app').innerText")
      t = await T()
      check("toucher Communauté ouvre la page et allume l'onglet", await pg.evaluate("S.tab") == "amis" and await pg.evaluate("document.querySelector('#nav .on').dataset.v") == "amis")
      check("la page dit « Bientôt, ajoute tes amis », avec Kettle", "Bientôt, ajoute tes amis" in t and "Vos séances et vos recettes, au même endroit." in t and await pg.locator(".cmhello .pfk").count() == 1, t)
      check("en haut : la roue et la photo", await pg.locator("#app .tth [data-act=rglOpen]").count() == 1 and await pg.locator("#app .tth [data-act=raProfil]").count() == 1)
      tabs = await pg.evaluate("[...document.querySelectorAll('.cmtab')].map(b => b.innerText.trim())")
      check("en haut : Amis, Classement, Défis, Groupes", tabs == ["Amis", "Classement", "Défis", "Groupes"], tabs)
      if SHOTS: await pg.screenshot(path=f"{SHOTS}/onglet-amis.png")
      for k, w in [("classement", "Bientôt, le classement"), ("defis", "Bientôt, les défis"), ("groupes", "Bientôt, les groupes")]:
        await pg.click("[role=tablist] [data-v=amis]"); await pg.click(f".cbr[data-v={k}]"); a = await T()
        await pg.click("[role=tablist] [data-v=amis]"); await pg.click(f".cmtab[data-v={k}]"); z = await T()
        n = await pg.evaluate("document.querySelectorAll('.cmhello .sm').length === 1 && document.querySelector('.cmhello .sm').innerText.length > 30")
        check(f"{k} : la ligne et l'onglet ouvrent la même explication", w in a and a == z and n and await pg.get_attribute(f".cmtab[data-v={k}]", "aria-selected") == "true", a)
      acts = await pg.evaluate("[...document.querySelectorAll('#app button')].map(b => b.dataset.act).filter(a => typeof ACT[a] !== 'function')")
      check("aucun bouton sans action", acts == [], acts)
      check("rien d'Amis ni d'un autre site n'est appelé", [u for u in reqs if not u.startswith(f"http://127.0.0.1:{PORT}/")] == [], reqs)
      await pg.click("#app .tth [data-act=raProfil]"); await pg.wait_for_timeout(200); await pg.evaluate("raBack()"); await pg.wait_for_timeout(200)
      check("profil puis retour : on revient à Communauté", await pg.evaluate("S.tab") == "amis", await pg.evaluate("S.tab"))
      await pg.click("#app .tth [data-act=rglOpen]"); await pg.wait_for_timeout(200); await pg.evaluate("ACT.rglBack()"); await pg.wait_for_timeout(200)
      check("réglages puis retour : on revient à Communauté", await pg.evaluate("S.tab") == "amis", await pg.evaluate("S.tab"))
      check("glisser : Communauté entre Séance et Explorer", await pg.evaluate("SWIPE_TABS.join()") == "home,today,fridge,workout,amis,explore", await pg.evaluate("SWIPE_TABS.join()"))
      await pg.evaluate("S.cmT = 'inconnu'; render()"); check("onglet inconnu : Amis", await pg.get_attribute(".cmtab[data-v=amis]", "aria-selected") == "true")
      await c.close()
      for mode, bar, bad in [("nutri", ["home", "nutrition", "amis", "explore"], ["séance", "entraîn"]), ("muscu", ["home", "workout", "amis", "explore"], ["recette", "repas"])]:
        c, pg = await page(mode=mode); check(f"{mode} : seul l'onglet de l'autre partie manque", await pg.evaluate(NAV) == bar, await pg.evaluate(NAV)); tx = ""
        for k in ["amis", "classement", "defis", "groupes"]: tx += (await pg.evaluate(f"(() => {{ S.tab = 'amis'; S.cmT = '{k}'; render(); return document.querySelector('#app').innerText; }})()")).lower()
        check(f"{mode} : aucun mot de l'autre partie", not [x for x in bad if x in tx], tx); await c.close()
      sem = asyncio.Semaphore(3)
      async def one(lang, w):
        async with sem:
          c, pg = await page(w, lang, dark=w == 360); out = []; sz = 0
          for k in ["amis", "classement", "defis", "groupes"]:
            await pg.evaluate(f"(() => {{ S.tab = 'amis'; S.cmT = '{k}'; render(); }})()"); await pg.wait_for_timeout(350) # la traduction suit le dessin
            out += await pg.evaluate(CTRL, lang)
          sz = await pg.evaluate("parseFloat(getComputedStyle(document.querySelector('#nav button')).fontSize)")
          check(f"{lang}, {w} px : rien de coupé, tout est traduit", out == [], out); check(f"{lang}, {w} px : noms de la barre lisibles (au moins 8,5 px)", sz >= 8.5, sz)
          # séance en cours : « Séance • » ne passe pas sur deux lignes, la barre garde sa hauteur (italien, 320 px)
          h0 = await pg.evaluate("document.getElementById('nav').offsetHeight"); await pg.evaluate("(() => { const i = 'w-' + Date.now(); Store.set(i, { live: true, name: 'Bras', start: Date.now(), ex: [] }); document.getElementById('nav').innerHTML = navHTML(); raFit(); })()"); await pg.wait_for_timeout(350); await pg.evaluate("raFit()")
          lv = await pg.evaluate("[document.getElementById('nav').offsetHeight, document.querySelector('#nav [data-v=workout]').innerText.includes('•'), [...document.querySelectorAll('#nav button')].filter(b => b.scrollWidth > b.clientWidth).length]")
          check(f"{lang}, {w} px : pendant une séance, la barre garde sa hauteur et rien n'est coupé", h0 - 3 <= lv[0] <= h0 and lv[1:] == [True, 0], [h0, lv])
          if SHOTS: await pg.evaluate("S.cmT = 'amis'; render()"); await pg.wait_for_timeout(350); await pg.screenshot(path=f"{SHOTS}/onglet-{lang}-{w}.png")
          await c.close()
      await asyncio.gather(*[one(l, w) for l in LANGS for w in ([390, 360, 320] if l in ("fr-FR", "de-DE", "it-IT") else [320])])
      check("aucune erreur JavaScript", errs == [], errs); await b.close()
  finally: srv.terminate()
  print(f"\n{R['ok']} OK, {R['bad']} FAIL"); sys.exit(1 if R["bad"] else 0)
asyncio.run(main())
