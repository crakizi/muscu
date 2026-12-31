# Nouvel accueil, lot 1 (cahier du 29/12) : ordre des blocs, carte nutrition, carte séance (prévue, repos, faite, en cours, aucun
# programme), raccourcis Rang · Amis · Courses, Stats du jour (crayon), « Pour toi », l'ami, les trois modes (rien de l'autre partie,
# ni carte ni onglet), le tout premier jour, chaque bouton touché sans erreur, 360 px, texte plus grand, sombre, hors ligne.
# Date figée : vendredi 4 déc. 2026, 12 h 00. Lancer depuis dev/ après `python3 build.py --local` : python3 testaccueil2.py
import asyncio, json, os, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8853")); SH = f"{D}/shots/accueil2/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

BLOCKS = "#app .hhello, #app .hweek, #app .hn2, #app .hs2, #app .cfait, #app .hsc, #app .hstat, #app .hff, #app .hpt, #app .hwk, #app .hrecs, #app .hrecs0"
ORDER = {
  "both": ["hweek", "hn2", "hs2", "hsc", "hstat", "hpt", "hwk", "hrecs"],
  "nutri": ["hweek", "hn2", "hsc", "hstat", "hpt", "hwk"],
  "muscu": ["hweek", "hs2", "hsc", "hstat", "hpt", "hwk", "hrecs"],
}

async def main():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
      pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
      await pg.clock.set_fixed_time("2026-12-04T12:00:00")
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:200]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def home(extra=""): await A(f"closeSheet && closeSheet(); S.tab = 'home'; S.homeSub = null; {extra} render(); window.scrollTo(0, 0)"); await pg.wait_for_timeout(150)
      async def setMode(m): await A(f"Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ appMode: {json.dumps(m)} }}))")
      async def order(): return await J(f"[...document.querySelectorAll('{BLOCKS}')].map(e => ['hn2','hs2'].find(c => e.classList.contains(c)) || e.classList[0])")
      async def nav(): return await J("[...document.querySelectorAll('#nav button')].map(b => b.dataset.v)")
      async def click(sel): await pg.click(sel); await pg.wait_for_timeout(200)
      async def tab(): return await J("[S.tab, S.homeSub || null, S.sheet ? 1 : 0]")
      async def seed(first=False):  # une page neuve à chaque fois (une fiche d'exercice ouverte peut bloquer le rechargement)
        nonlocal pg, ctx, b
        try: await asyncio.wait_for(b.close(), 8)
        except Exception: pass
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); await pg.clock.set_fixed_time("2026-12-04T12:00:00")
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(600)
        if not first:
          await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(800)
      await seed()

      # ---- § 2 : l'ordre, ce qui est retiré (§ 1) ----
      await home()
      o = await order(); check("Les deux : ordre du cahier", o == ORDER["both"], o)
      check("plus de légende de la semaine, plus de « AUJ. »", await J("!document.querySelector('#app .hleg') && !/AUJ\\./.test(document.querySelector('#app .hweek').textContent)"))
      check("« Explorer l'app » et Communauté retirées", await J("!document.querySelector('#app .hexp, #app .hexx, #app .hcom, #app .hcom0') && !/Explorer l.app/.test(document.querySelector('#app').textContent)"))
      check("en haut : plus d'icône Profil ; le coach : l'icône ou Kettle (lot 2), jamais les deux", await J("[!document.querySelector('#app .hhead [data-v=profile]'), !!document.querySelector('#app .hhead [data-v=coach]') !== !!document.querySelector('#app .hk-k')]") == [True, True])
      check("la semaine : 7 jours, aujourd'hui marqué", await J("[document.querySelectorAll('#app .hw2 [data-act=homeDay]').length, document.querySelectorAll('#app .hw2 [aria-current]').length]") == [7, 1])

      # ---- § 3 : la carte nutrition ----
      c = await J("(() => { const n = document.querySelector('#app .hn2'); return { ic: n.querySelectorAll('.hn2-ic button').length, pro: /PRO/.test(n.textContent), bars: n.querySelectorAll('.hn2-m').length, nums: /\\d/.test([...n.querySelectorAll('.hn2-m')].map(x => x.textContent).join('')), arcs: n.querySelectorAll('.hn2-arc').length, big: (n.querySelector('.hcal-sub') || {}).textContent }; })()")
      check("nutrition : 3 icônes (ajouter, scanner, photo), sans PRO", c["ic"] == 3 and not c["pro"], c)
      check("nutrition : 3 barres P G L sans chiffres", c["bars"] == 3 and not c["nums"], c)
      # les initiales suivent la langue : en portugais G = gorduras (lipides), donc P, C, G
      L = await J("(() => { const f = I18N.lang, c = I18N.chain; try { I18N.lang = 'pt-BR'; I18N.chain = [{ 'P {0} g · G {1} g · L {2} g': 'P {0} g · C {1} g · G {2} g' }]; return homeMacLetters(); } finally { I18N.lang = f; I18N.chain = c; } })()")
      check("nutrition : lettres des macros dans la langue", L == ["P", "C", "G"], L)
      check("nutrition : l'anneau en parts de couleur", c["arcs"] >= 1, c["arcs"])
      check("nutrition : « kcal restantes » en grand", c["big"] in ("kcal restantes", "kcal en plus"), c["big"])
      await click("#app .hn2-macs")
      check("toucher les barres : le détail s'ouvre", await J("[!!document.querySelector('#app #hn2-det'), document.querySelector('#app .hn2-macs').getAttribute('aria-expanded'), S.tab]") == [True, "true", "home"])
      await click("#app .hn2-macs"); check("retoucher : le détail se replie", await J("!document.querySelector('#app #hn2-det')"))
      await click("#app .hn2 .hcal-big"); check("toucher la carte : le journal Nutrition", (await tab())[0] == "today", await tab())
      await home(); await click("#app .hn2-add"); check("＋ : la feuille d'ajout", await J("!!S.sheet && S.tab === 'home'"))
      await home(); await click("#app .hn2 [data-act=homePhoto]"); check("photo : l'ajout sur l'onglet Photo", await J("!!S.sheet && S.add && S.add.tab === 'photo'"))
      await home(); await click("#app .hn2 [data-act=scanHub]"); check("scanner : s'ouvre sans erreur", not errs, errs[:2])

      # ---- § 4 : la carte séance ----
      st = await J("document.querySelector('#app .hs2').dataset.st"); check("séance : un état connu", st in ("next", "repos", "miss", "fait", "live", "vide"), st)
      # prévue : forcer un jour de séance sans rien de fait aujourd'hui
      await home("S.homeSeaOpen = null;")
      nm = await J("(() => { const s = homeSession(todayKey()); return [s.kind, s.start || (s.next && s.next.name) || '']; })()")
      fold = await J("!!document.querySelector('#app .hs2 .hs2-fold')")
      if fold:
        await click("#app .hs2 .hs2-fold")
        check("la flèche : la liste des exercices", await J("[document.querySelectorAll('#app #hs2-list .hs2-ex').length > 0, document.querySelector('#app .hs2-fold').getAttribute('aria-expanded')]") == [True, "true"], nm)
        check("la liste : « 3 × 12 », les répétitions de la dernière fois", await J("[...document.querySelectorAll('#app #hs2-list .hs2-n')].some(e => /^\\d+ × \\d+$/.test(e.textContent))"), nm)
        await click("#app .hs2 .hs2-fold"); check("la flèche : se replie", await J("!document.querySelector('#app #hs2-list')"))
      else: check("la flèche de la séance existe", False, nm)
      if st == "repos":
        await click("#app .hs2 [data-v=progs]"); check("repos : « Bouger » ouvre les programmes hors muscu", (await tab())[0] == "progs", await tab())
      elif st == "next":
        await click("#app .hs2 [data-start]"); check("prévue : « Commencer » lance la séance", await J("!!liveWorkout()"))
        await A("const w = liveWorkout(); if (w) Store.del(w._id)")
      # en cours
      await home(); await A("ACT.startW({ dataset: { v: Object.keys(program())[0] } })"); await home()
      check("en cours : la série à cocher (lot 2)", await J("[document.querySelector('#app .hs2').dataset.st, !!document.querySelector('#app .hs2 .hs2-ck')]") == ["set", True])
      await A("const w = liveWorkout(); if (w) Store.del(w._id)")
      # faite (fiche déjà vue) : Partager, Corriger ; tant que « c'est fait ! » est là : pas de doublon
      await A("const w = workouts().find(x => !x.live); const o = Store.get(w._id); const t = Date.now() - 3600e3; Store.set('w-' + t, Object.assign({}, o, { start: t, end: Date.now() - 600e3, fixSeen: true }))")
      await home(); f = await J("(() => { const c = document.querySelector('#app .hs2'); return c ? [c.dataset.st, !!c.querySelector('[data-act=mfShare]'), !!c.querySelector('.hs2-ok'), !!c.querySelector('[data-act=cfFix]')] : null; })()")
      check("faite : ✓, « Partager », « Corriger »", f == ["fait", True, True, True], f)
      await click("#app .hs2 [data-act=homeOpenW]"); check("faite : la fiche de la séance s'ouvre", not errs and (await J("!!S.sheet || S.tab !== 'home'")), errs[:2])
      await A("Store.ids('').filter(k => /^w-/.test(k) && (Store.get(k) || {}).fixSeen).forEach(k => { const o = Store.get(k); delete o.fixSeen; Store.set(k, o); })")
      await home(); check("juste finie : la carte « c'est fait ! » seule, pas de doublon", await J("[!!document.querySelector('#app .cfait'), !document.querySelector('#app .hs2[data-st=fait]')]") == [True, True])
      await seed()

      # ---- § 2 : raccourcis ----
      await home(); sc = await J("[...document.querySelectorAll('#app .hsc .hsc-c')].map(b => b.dataset.act + (b.dataset.sub ? ':' + b.dataset.sub : ''))")
      check("raccourcis : Rang et Courses ; Amis absent tant que la partie Amis est éteinte", sc == ["rgOpen", "tab:courses"] or sc == ["rgOpen", "amisOpen", "tab:courses"], sc)
      check("Rang : blason en ombre, sans nom de rang ni étoile", await J("(() => { const r = document.querySelector('#app .hsc-rang'); return !!r.querySelector('.shade') && r.textContent.trim() === 'Rang' && !/★/.test(r.innerHTML); })()"))
      await click("#app .hsc-rang"); check("Rang : la page des rangs", not errs and (await tab())[0] != "home", [await tab(), errs[:2]])
      await home(); await click("#app .hsc [data-sub=courses]"); check("Courses : la liste de courses", await J("[S.tab, S.fridgeSub || S.fgSub || S.czTab || '']") != None and (await tab())[0] == "fridge", await tab())
      await home(); await A("Store.set('profile', Object.assign({}, profile(), { hideRanks: true }))")
      if await J("typeof rangsHidden === 'function' && rangsHidden()"):
        await home(); check("rangs cachés : pas de raccourci Rang", await J("!document.querySelector('#app .hsc-rang')"))
      await A("const p = profile(); delete p.hideRanks; Store.set('profile', Object.assign({}, p))")

      # ---- § 7 : Stats du jour ----
      await home(); await click("#app .hst-pen"); check("le crayon : Stats du jour", (await tab())[1] == "stats", await tab())
      await home(); await click("#app .hstat [data-act=statsOpen]:not(.hst-pen)"); check("« Voir plus » : Stats du jour", (await tab())[1] == "stats", await tab())
      check("la phrase des calories brûlées reste", await J("/ne s.ajoutent pas/.test(document.querySelector('#app').textContent)"))

      # ---- « Pour toi » ----
      await home(); pt = await J("[...document.querySelectorAll('#app .hptc')].map(b => b.dataset.u)")
      check("Pour toi : 1 à 6 cartes, recettes, programmes, diètes", 0 < len(pt) <= 6, pt)
      await click("#app .hptc"); check("Pour toi : une carte s'ouvre sans erreur", not errs, errs[:2])

      # ---- § 9 : les trois modes ----
      for m in ["nutri", "muscu", "both"]:
        await setMode(m); await home(); o = await order(); n = await nav()
        check(f"mode {m} : ordre", o == ORDER[m], o)
        check(f"mode {m} : onglets", ("workout" not in n) if m == "nutri" else ("nutrition" not in n and "today" not in n) if m == "muscu" else ("workout" in n), n)
        check(f"mode {m} : Explorer pour tous, Profil par la photo en haut (rangement lot A, 31/12)", "explore" in n and "profile" not in n, n)
        if m == "muscu": check("muscu : pas de Courses", await J("!document.querySelector('#app .hsc [data-sub=courses]')"))

      # ---- chaque bouton et chaque ligne de l'accueil, touchés pour de vrai ----
      for m in ["both", "nutri", "muscu"]:
        await setMode(m); await home(); n = await J("document.querySelectorAll('#app [data-act]').length"); bad = []
        for i in range(n):
          await home(); el = await J(f"(() => {{ const e = document.querySelectorAll('#app [data-act]')[{i}]; if (!e) return null; e.scrollIntoView({{ block: 'center' }}); return e.dataset.act; }})()")
          if not el: continue
          if os.environ.get("DBG"): print("   ", m, i, el, flush=True)
          e0 = len(errs)
          try: await pg.locator("#app [data-act]").nth(i).click(timeout=1500, force=True)
          except Exception as ex: bad.append(f"{el}: {str(ex)[:60]}")
          await pg.wait_for_timeout(120)
          if len(errs) > e0: bad.append(f"{el}: {errs[-1]}")
          await A("$$('.toast').forEach(x => x.remove()); const w = liveWorkout(); if (w) Store.del(w._id)")
        check(f"mode {m} : les {n} boutons touchés, sans erreur", not bad, bad[:4])
        await seed()

      # ---- tout premier jour ----
      await seed(first=True); await home()
      check("1er jour : « Bienvenue » et « Découvre un programme »", await J("[!!document.querySelector('#app .hhello'), document.querySelector('#app .hs2').dataset.st]") == [True, "vide"])
      await click("#app .hhello [data-act=openAdd]"); check("1er jour : « Ajouter » ouvre l'ajout", await J("!!S.sheet"))
      await home(); await click("#app .hhello [data-act=homeHello]"); check("1er jour : « Plus tard » la cache", await J("!document.querySelector('#app .hhello')"))
      await home(); await click("#app .hs2[data-st=vide] .hs2-go"); check("« Voir » : Explorer", (await tab())[0] == "explore", await tab())
      await pg.screenshot(path=f"{SH}premier-jour.png")

      # ---- petit écran, gros texte, sombre, hors ligne ----
      await seed(); await pg.set_viewport_size({"width": 360, "height": 780})
      await A("const p = program(); const k = Object.keys(p)[0]; Store.set('program', Object.assign({}, p))")
      for lab, css in [("360 px", ""), ("texte plus grand", "document.documentElement.style.fontSize = '125%';")]:
        await home(css); ov = await J("(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1 && !e.closest('.hpt'); }).slice(0, 4).map(e => e.className || e.tagName); })()")
        check(f"{lab} : rien ne dépasse", not ov, ov)
        await pg.screenshot(path=f"{SH}{lab.replace(' ', '-')}.png", full_page=True)
      await A("document.documentElement.style.fontSize = ''")
      await A("document.documentElement.dataset.theme = 'dark'; Store.set('profile', Object.assign({}, profile(), { theme: 'dark' }))"); await home()
      check("sombre : sans erreur", not errs, errs[:2]); await pg.screenshot(path=f"{SH}sombre.png", full_page=True)
      await ctx.set_offline(True); await home(); await click("#app .hn2-macs")
      check("hors ligne : l'accueil s'affiche et répond", await J("!!document.querySelector('#app .hn2') && !!document.querySelector('#app #hn2-det')"))
      await ctx.set_offline(False)
      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} en échec"); [print("  -", x) for x in RES["bad"]]
  sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
