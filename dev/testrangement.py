# Nouveau rangement, lot A (cahier privé du 31/12/2026) : barre du bas sans Profil (4 onglets, 5 avec Communauté quand Amis est
# ouvert, l'onglet de l'autre partie absent en Nutrition seule ou sport seul), en haut à droite de chaque onglet cloche (seulement
# s'il y a quelque chose à voir) · roue · photo, toujours dans cet ordre, zones de 44 px, grands titres « Journal · Cuisine » et
# « Séance · Progrès », le ‹ du profil, de Mes progrès et des Réglages revient à l'onglet d'où l'on vient, aucun lien vers l'ancien
# onglet Profil, les fonctions du pont de l'app iPhone (topInfo, go), 390 / 360 / 320 px, allemand, portugais, texte plus gros,
# sombre, hors ligne, aucune erreur. Une seule fenêtre de navigateur à la fois.
# Lancer depuis dev/ après `python3 build.py --local` : python3 testrangement.py (WAIT en ms : attente des pages, 1500 par défaut)
import asyncio, json, os, re, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8857")); WAIT = int(os.environ.get("WAIT", "1500"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# les deux fonctions du pont de l'app iPhone, lues dans mobile/src/data/bridge.ts (le pont les injecte dans la page web)
BR = open(os.path.join(D, "..", "mobile", "src", "data", "bridge.ts"), encoding="utf-8").read()
m = re.search(r"\n      topInfo: (function\(\)\{.*?\n)      go: (function\(w, sec\)\{.*?return true; \}),\n", BR, re.S)
BRIDGE = f"window.__raBr = {{ topInfo: {m.group(1).strip().rstrip(',')}, go: {m.group(2)} }}" if m else ""
TABS = ["home", "today", "fridge", "workout", "explore"]

async def main():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      st = {"b": None, "ctx": None, "pg": None}; errs = []
      async def J(x):
        try: return json.loads(await st["pg"].evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:200]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def go(v): await A(f"closeSheet && closeSheet(); S.tab = '{v}'; S.homeSub = null; render(); window.scrollTo(0, 0)"); await st["pg"].wait_for_timeout(250)
      async def click(sel): await st["pg"].click(sel, timeout=15000); await st["pg"].wait_for_timeout(300)
      async def setMode(m): await A(f"Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ appMode: {json.dumps(m)} }})); render()")
      async def has(sel): return await J(f"!!document.querySelector({json.dumps(sel)})")
      async def reload(): await st["pg"].reload(); await st["pg"].wait_for_timeout(WAIT)
      bar = lambda: J("[...document.querySelectorAll('#nav [data-v]')].map(b => b.dataset.v)")
      lit = lambda: J("(b => b ? b.dataset.v : '')(document.querySelector('#nav [data-v].on, #nav [data-v][aria-current]'))")
      icons = lambda: J("[...document.querySelectorAll('#app .tpi-row > button')].map(b => b.dataset.act)")
      async def fresh(locale="fr-FR", W=390, seed=True):
        try: await asyncio.wait_for(st["b"].close(), 8)
        except Exception: pass
        st["b"] = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
        st["ctx"] = await st["b"].new_context(viewport={"width": W, "height": 844}, device_scale_factor=2, locale=locale)
        st["pg"] = await st["ctx"].new_page(); st["pg"].set_default_timeout(60000); st["pg"].on("pageerror", lambda e: errs.append(str(e)[:200]))
        await st["pg"].clock.set_fixed_time("2026-12-04T12:00:00")
        await st["pg"].goto(f"http://localhost:{PORT}/index.local.html", timeout=90000); await st["pg"].evaluate("localStorage.clear()"); await reload()
        if seed: await st["pg"].add_script_tag(path=f"{D}/demo_seed.js"); await st["pg"].evaluate("demoSeed()"); await reload()

      # ===================== la barre du bas =====================
      await fresh(); await setMode("both"); await go("home")
      check("barre : Accueil, Nutrition, Séance, Explorer (Amis fermé : pas de Communauté)", await bar() == ["home", "nutrition", "workout", "explore"], await bar())
      check("barre : plus de bouton Profil", not await has("#nav [data-v=profile]"))
      await A("window.frOn = () => true; window.frFriends = window.frFriends || (() => []); if (typeof FR === 'undefined') window.FR = { shares: {} }; render()")
      check("barre : Communauté entre Séance et Explorer quand Amis est ouvert", await bar() == ["home", "nutrition", "workout", "amis", "explore"], await bar())
      await A("window.frOn = () => false; render()")
      await setMode("nutri"); check("Nutrition seule : pas d'onglet Séance", await bar() == ["home", "nutrition", "explore"], await bar())
      await setMode("muscu"); check("sport seul : pas d'onglet Nutrition", await bar() == ["home", "workout", "explore"], await bar())
      await setMode("both")

      # ===================== en haut à droite de chaque onglet =====================
      await A("window.homeBellMore = () => []")
      pos = {}
      for v in TABS:
        await go(v)
        ic = await icons(); n = await J("homeBellItems().length")
        exp = (["homeBell"] if n else []) + ["rglOpen", "raProfil"]
        check(f"{v} : cloche (si quelque chose à voir) · roue · photo, dans cet ordre", ic == exp, [ic, n])
        sz = await J("[...document.querySelectorAll('#app .tpi-row > button')].map(b => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height); })")
        check(f"{v} : zones de toucher d'au moins 44 px", sz and min(sz) >= 44, sz)
        pos[v] = await J("(r => [Math.round(r.right), Math.round(r.top)])(document.querySelector('#app .tpi-me').getBoundingClientRect())")
      xs = sorted(set(x[0] for x in pos.values()))
      ys = [x[1] for x in pos.values()]
      check("la photo est au même endroit sur chaque onglet (même bord droit, hauteur à 8 px près)", len(xs) == 1 and max(ys) - min(ys) <= 8, pos)
      await go("home"); check("photo sans photo : le personnage", await has("#app .tpi-me img, #app .tpi-me .pfk"))
      await A("window.homeBellMore = () => [{ id: 'ra:1', ic: '🧪', t: 'Essai', s: 'essai', act: '' }]"); await go("workout")
      check("cloche là quand il y a quelque chose à voir, avant la roue", (await icons())[:2] == ["homeBell", "rglOpen"], await icons())
      await A("window.homeBellMore = () => []")

      # ===================== grands titres =====================
      await go("today")
      check("Journal : « Journal » gros avec un trait, « Cuisine » pâle", await J("[...document.querySelectorAll('#app .tth-b')].map(b => b.textContent + (b.classList.contains('on') ? '*' : ''))") == ["Journal*", "Cuisine"])
      await click("#app .tth-b:not(.on)"); check("toucher « Cuisine » ouvre la Cuisine", await J("S.tab") == "fridge")
      check("Cuisine : « Cuisine » gros", await J("document.querySelector('#app .tth-b.on').textContent") == "Cuisine")
      check("Nutrition : plus de rangée grise (les mots seulement)", await J("document.querySelectorAll('#app .nseg').length") == 1 and await has("#app .tth .nseg"))
      await go("workout")
      check("Séance : « Séance » gros, « Progrès » pâle", await J("[...document.querySelectorAll('#app .tth-b')].map(b => b.textContent + (b.classList.contains('on') ? '*' : ''))") == ["Séance*", "Progrès"])
      check("Séance : plus de titre « Séance » en double", await J("[...document.querySelectorAll('#app h1')].filter(h => h.textContent.trim() === 'Séance').length") == 0)
      await click("#app .tth-b:not(.on)")
      check("« Progrès » ouvre Mes progrès", await J("S.tab") == "progress")
      check("Mes progrès : l'onglet Séance reste allumé", await lit() == "workout", await lit())
      await click("#app [data-act=ppBackProg]"); check("‹ de Mes progrès : retour à la Séance", await J("S.tab") == "workout")
      await go("explore"); check("Explorer : un grand titre et les icônes", await has("#app .tth .tth-h") and await has("#app .tth .tpi-row"))

      # ===================== le ‹ revient d'où l'on vient =====================
      for v in ["home", "today", "workout", "explore"]:
        await go(v); await click("#app .tpi-row [data-act=raProfil]")
        ok = await J("S.tab") == "profile" and await lit() == {"today": "nutrition"}.get(v, v)
        await click("#app [data-act=ppBackProfil]")
        check(f"{v} › photo › ‹ : le profil, puis retour à {v}", ok and await J("S.tab") == v, await J("S.tab"))
        await go(v); await click("#app .tpi-row [data-act=rglOpen]")
        ok = await J("S.tab") == "reglages" and await lit() == {"today": "nutrition"}.get(v, v)
        await click("#app [data-act=rglBack]")
        check(f"{v} › roue › ‹ : les Réglages, puis retour à {v}", ok and await J("S.tab") == v, await J("S.tab"))

      # ===================== aucun lien vers l'ancien onglet Profil =====================
      seen = []
      for v in TABS + ["profile", "progress", "reglages"]:
        await go(v)
        seen += await J("[...document.querySelectorAll('#app [data-act=tab][data-v=profile]')].map(b => S.tab + ':' + (b.getAttribute('aria-label') || b.textContent.trim()).slice(0, 30))")
      for s in seen[:6]: print("     lien vers le profil :", s)
      await go("home"); await A("ACT.tab({ dataset: { v: 'profile' } })")
      check("un ancien lien vers « profile » ouvre la nouvelle page du profil (pas l'ancien onglet)", await has("#app [data-act=ppBackProfil]"))

      # ===================== le pont de l'app iPhone =====================
      check("pont : topInfo et go trouvés dans bridge.ts", bool(BRIDGE))
      if BRIDGE:
        await A(BRIDGE); await A("window.homeBellMore = () => []")
        n = await J("homeBellItems().length")
        check("pont : topInfo donne le nombre de la cloche", await J("__raBr.topInfo().bell") == n)
        for w, tab, back in [("profil", "profile", "ppBackProfil"), ("progres", "progress", "ppBackProg"), ("reglages", "reglages", "rglBack")]:
          for frm in ["workout", "today"]:
            await go(frm); await A(f"__raBr.go('{w}')"); await st["pg"].wait_for_timeout(250)
            at = await J("S.tab"); await click(f"#app [data-act={back}]")
            check(f"pont : go('{w}') depuis {frm} ouvre la page, son ‹ rouvre {frm}", at == tab and await J("S.tab") == frm, [at, await J("S.tab")])
        await go("workout"); await A("__raBr.go('progres', 'corps')"); await st["pg"].wait_for_timeout(250)
        check("pont : go('progres', 'corps') ouvre la partie Corps", await J("S.tab") == "progress" and await J("S.progTab") == "corps")
        await go("workout"); await A("__raBr.go('bell')"); await st["pg"].wait_for_timeout(250)
        check("pont : go('bell') : Accueil avec la liste « À voir »", await J("S.tab") == "home" and await has("#sheet .hbl"))
      check("aucune erreur (début)", not errs, errs[:2])

      # ===================== largeurs, langues, texte plus gros, sombre =====================
      for W, loc, dark, big in [(390, "fr-FR", False, False), (360, "de-DE", False, False), (320, "pt-BR", True, False), (320, "de-DE", False, True), (360, "pt-BR", False, False), (320, "fr-FR", True, True)]:
        errs.clear(); await fresh(W=W, locale=loc)
        if loc != "fr-FR": await A(f"localStorage.setItem('muscu_lang', '{loc}')"); await reload()
        if dark: await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme && applyTheme()")
        if big: await A("document.documentElement.style.fontSize = '130%'")
        await A("I18N.miss && I18N.miss.clear(); window.homeBellMore = () => [{ id: 'x', ic: '🧪', t: 'x', s: 'x', act: '' }]")
        tag = f"{W} px {loc}{' sombre' if dark else ''}{' texte gros' if big else ''}"
        bad = []
        for v in TABS:
          await go(v)
          bad += await J("[...document.querySelectorAll('#app .tth, #app .tth *, #nav, #nav *, #app .hhead, #app .hhead *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(e => S.tab + ':' + (e.className.baseVal ?? e.className)).slice(0, 3)")
          bad += await J("[...document.querySelectorAll('#app .tth-b')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => S.tab + ': mot coupé ' + b.textContent)")
          # la carte de la séance de l'Accueil (noms d'exercices plus longs depuis main 7b8f565)
          if v == "home": bad += await J("[...document.querySelectorAll('#app .hsea, #app .hsea *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => 'carte séance : ' + e.className).slice(0, 3)")
        check(f"{tag} : titres, icônes, barre et carte de la séance tiennent dans l'écran", bad == [], bad[:6])
        if loc != "fr-FR":
          miss = await J("[...I18N.miss.keys()].filter(k => /^(Réglages|Mon profil|Communauté|Progrès|Journal|Cuisine|Séance|Explorer|Accueil|Nutrition)$/.test(k))")
          check(f"{loc} : les textes du rangement sont traduits", miss == [], miss)
        check(f"{tag} : aucune erreur", not errs, errs[:2])

      # ===================== hors ligne =====================
      errs.clear(); await fresh(); await st["ctx"].set_offline(True)
      for v in TABS: await go(v)
      await click("#app .tpi-row [data-act=raProfil]"); ok = await J("S.tab") == "profile"
      check("hors ligne : les onglets et le profil s'ouvrent, sans erreur", ok and not errs, errs[:2])
      await st["ctx"].set_offline(False)
      await st["b"].close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} en échec"); [print("  -", x) for x in RES["bad"]]
  sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
