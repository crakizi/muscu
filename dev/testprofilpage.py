# Lot B du rangement (31/12) : le profil sur une page et « Mes progrès » (Force, Corps, Séances), un exercice, plus de détails.
# Cahier privé « rangement, profil, progrès et communauté », maquettes 4 à 8 et 13. Lancer depuis dev/ après `python3 build.py --local`.
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8897")); SH = f"{D}/shots/profilpage/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# onglet allumé quand on vient d'ailleurs : celui d'où l'on vient, sauf tant que la barre a encore un bouton Profil (avant le lot A)
ORIG = lambda t: f"NAV_TABS.some(x => x[0] === 'profile') ? 'profile' : '{t}'"
async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:200]}"
      async def A(x, wait=300): r = await J(f"(() => {{ {x}; return 1; }})()"); await pg.wait_for_timeout(wait); return r
      async def shot(n, full=True):
        for _ in range(3):
          try: await pg.screenshot(path=SH + n, full_page=full); return
          except Exception: await pg.wait_for_timeout(500)
      TXT = "document.getElementById('app').innerText"
      lit = "(document.querySelector('#nav button.on') || {}).dataset?.v"
      base = f"http://localhost:{PORT}/index.local.html"
      async def fresh(seed=True, extra=""):
        await pg.goto(base); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
        if seed: await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()")
        if extra: await pg.evaluate(extra)
        await pg.evaluate("try { setSndKeys({ voiceAsked: true }) } catch (e) {}"); await pg.reload(); await pg.wait_for_timeout(700)

      await fresh()
      # ---------- le profil, une seule page ----------
      await A("S.tab = 'workout'; render(); openProfil()")
      check("openProfil ouvre le profil", await J("S.tab") == "profile")
      check("plus de rangée Moi / Progrès / Communauté", await J("!document.querySelector('.pfseg')"))
      check("photo (Kettle), nom, Modifier", await J("!!document.querySelector('.ppav .pfk') && !!document.querySelector('.ppname') && !!document.querySelector('.ppedit')"))
      cells = await J("[...document.querySelectorAll('.ppcell span')].map(s => s.textContent.trim())")
      check("trois cases : rang, poids, objectif", cells == ["rang", "poids", "objectif"], cells)
      check("rang pas calculé : blason en ombre", await J("!!document.querySelector('.ppcell .rgb.shade, .ppcell .shade')"))
      check("bonne nouvelle de la semaine au-dessus des barres, carte foncée", await J("(() => { const n = document.querySelector('.pfnews'), w = document.querySelector('.ppweeks'); return !!n && !!w && !!(n.compareDocumentPosition(w) & 4) && n.classList.contains('ds-hero'); })()"))
      check("semaine en barres : 8 semaines, Temps choisi", await J("document.querySelectorAll('.ppwb').length") == 8 and await J("document.querySelector('.ppweeks .ppchips .on').textContent.trim()") == "Temps")
      big1 = await J("document.querySelector('.ppbig b').textContent"); await A("document.querySelector('[data-act=ppBar][data-v=seances]').click()")
      check("Séances dans les barres", "séance" in await J("document.querySelector('.ppbig b').textContent") and big1 != await J("document.querySelector('.ppbig b').textContent"))
      await A("document.querySelector('[data-act=ppBar][data-v=kilos]').click()"); check("Kilos dans les barres", "kg" in await J("document.querySelector('.ppbig b').textContent"))
      rows = await J("[...document.querySelectorAll('.pptab .pptr:not(.pptrh)')].map(r => r.innerText.replace(/\\s+/g, ' '))")
      check("Mes exercices : 3 lignes avant / aujourd'hui / écart", len(rows) == 3 and all("+" in r for r in rows), rows)
      await A("const s = document.querySelector('[data-ppper]'); s.value = '1m'; s.dispatchEvent(new Event('change', { bubbles: true }))")
      check("période de Mes exercices : 1 mois", "1 mois" in await J("document.querySelector('.ppper').textContent"))
      check("bouton « Tous mes progrès »", await J("!!document.querySelector('[data-act=ppProgres]')"))
      info = await J("[...document.querySelectorAll('.ppinfo span')].map(s => s.textContent.trim())")
      want = ["Âge", "Taille", "Entraînement", "Salle", "Régime", "Allergies", "Douleurs", "Bilans", "Check-ins"]
      check("Mes informations : toutes les cases", info == want, info)
      check("« Je m'en sers pour » et « Pro (essai) » gardés", "Je m'en sers pour" in await J(TXT) and "Pro (essai)" in await J(TXT))
      check("pas de ligne Réglages dans le profil", await J("![...document.querySelectorAll('#app h2, #app .ppinfo span')].some(e => e.textContent.trim() === 'Réglages')"))
      await shot("1-profil.png")
      # chaque case ouvre la même page qu'avant, et revient au profil
      async def opens(sel, cond, name, back="ACT.rglBack()"):
        await A("ACT.tab({ dataset: { v: 'home' } }); openProfil()"); await A(f"document.querySelector(`{sel}`).click()", 400)
        ok = await J(cond); await A(back, 300); check(name, ok and await J("S.tab") == "profile", await J("[S.tab, S.rgP]"))
      await opens(".ppedit", "S.tab === 'reglages' && S.rgP === 'infos'", "Modifier → Mes infos, ‹ revient au profil")
      await opens("[data-act=ppinfo], .ppinfo[data-o=age]", "S.tab === 'reglages' && S.rgP === 'infos' && S.rgO === 'age'", "Âge → Mes infos (âge ouvert)")
      await opens(".ppcell[data-v=objectif]", "S.tab === 'reglages' && S.rgP === 'objectif'", "Objectif → page Objectif")
      await opens(".ppinfo[data-v=entrainement]", "S.rgP === 'entrainement'", "Entraînement → Mon entraînement")
      await opens(".ppcell[data-act=quickWeight]", "!!S.sheet", "Poids → feuille Poids du jour", "closeSheet()")
      await opens(".ppinfo[data-act=blOpen]", "!!S.sheet", "Bilans → le bilan", "closeSheet()")
      await opens(".ppinfo[data-act=checkinHist]", "!!S.sheet", "Check-ins → l'historique", "closeSheet()")
      await opens(".ppinfo[data-act=msOpen]", "S.tab === 'masalle'", "Salle → Ma salle", "S.tab = 'profile'; render()")
      await opens(".ppinfo[data-v=douleurs]", "S.tab === 'douleurs'", "Douleurs → Mes douleurs", "S.tab = 'profile'; render()")
      await opens(".ppinfo[data-v=profilnut]", "S.tab === 'profilnut'", "Régime → Mon profil nutrition", "S.tab = 'profile'; render()")
      await opens(".ppcell[data-act=rgOpen]", "S.pfSub === 'rang'", "Rang → la page des rangs", "ACT.rgBack ? ACT.rgBack() : (S.pfSub = null, render())")
      # retour à l'onglet d'où l'on vient
      for o in ["home", "workout", "today"]:
        await A(f"ACT.tab({{ dataset: {{ v: '{o}' }} }}); openProfil()"); await A("document.querySelector('[data-act=ppBackProfil]').click()")
        check(f"‹ du profil revient à {o}", await J("S.tab") == o, await J("S.tab"))
      await A("ACT.tab({ dataset: { v: 'workout' } }); openProfil()"); check("le profil ouvert depuis Séance allume Séance (Profil tant qu'il est dans la barre)", await J(lit) == await J(ORIG("workout")), await J(lit))

      # ---------- Mes progrès : Force ----------
      await A("ACT.tab({ dataset: { v: 'workout' } }); openProgres()")
      tabs = await J("[...document.querySelectorAll('.pptabs button')].map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : ''))")
      check("Mes progrès : Force, Corps, Séances, Force ouvert", tabs == ["Force*", "Corps", "Séances"], tabs)
      check("une seule rangée d'onglets", await J("document.querySelectorAll('[role=tablist]').length") == 1)
      check("ouvert depuis Séance : Séance allumée (Profil tant qu'il est dans la barre)", await J(lit) == await J(ORIG("workout")), await J(lit))
      nEx = await J("Object.keys(ppData().ex).length"); nRow = await J("document.querySelectorAll('.ppxrow').length")
      check("une ligne par exercice fait", nEx > 10 and nRow == nEx, [nEx, nRow])
      first = await J("document.querySelector('.ppxrow').innerText.replace(/\\s+/g, ' ')")
      check("ligne : nom, charge, écart, petite courbe", "kg" in first and "+" in first and await J("!!document.querySelector('.ppxrow .ppspark path')"), first)
      check("ligne « Mes records » (carte foncée)", await J("document.querySelector('.pprec').classList.contains('ds-hero')"))
      await A("const i = document.querySelector('[data-input=ppQ]'); i.value = 'sqaut'; i.dispatchEvent(new Event('input', { bubbles: true }))")
      check("Chercher un exercice : une faute est tolérée (même recherche que l'ajout)", "Squat" in await J("(document.querySelector('#ppList .ppxrow') || {}).innerText || ''"))
      await A("const i = document.querySelector('[data-input=ppQ]'); i.value = 'zzzz'; i.dispatchEvent(new Event('input', { bubbles: true }))")
      check("rien trouvé : un message", "Aucun exercice trouvé" in await J("document.getElementById('ppList').innerText"))
      await A("S.ppQ = ''; document.activeElement.blur(); render()")
      await A("document.querySelector('[data-act=ppSort][data-v=faits]').click()")
      n0 = await J("(() => { const L = ppForceList(); return L.every((x, i) => !i || L[i - 1].ss.length >= x.ss.length); })()")
      check("Les plus faits : rangés par nombre de séances", n0)
      await A("document.querySelector('[data-act=ppSort][data-v=meilleurs]').click()")
      check("Mes meilleurs : le plus gros écart en premier", await J("(() => { const L = ppForceList().map(x => ppStat(x, '3m').d ?? -1e9); return L.every((d, i) => !i || L[i - 1] >= d); })()"))
      await shot("2-force.png")
      await A("document.querySelector('.pprec').click()"); check("Mes records → l'écran Records d'avant", await J("S.progSub") == "records" and "Records" in await J(TXT))
      await A("document.querySelector('.pgrow[data-act=pgEx]').click()"); check("un record touché → la page de l'exercice", await J("S.progSub") == "ex")
      await A("document.querySelector('[data-act=ppExBack]').click()"); check("‹ revient aux Records", await J("S.progSub") == "records")
      await A("document.querySelector('[data-act=pgBack]').click()"); check("‹ des Records revient à Force", await J("S.progSub") is None and await J("ppSec()") == "force")

      # ---------- un exercice, plus de détails ----------
      await A("ACT.ppSort({ dataset: { v: 'recents' } }); document.querySelector('.ppxrow').click()")
      check("un exercice : la dernière fois en premier", await J("document.querySelector('.pppage > .card').classList.contains('pplast') && document.querySelectorAll('.ppsets span').length") >= 1)
      check("un exercice : courbe et 1 mois / 3 mois / 1 an", await J("!!document.querySelector('.ppspark.big') && [...document.querySelectorAll('[data-act=ppExPer]')].map(b => b.textContent).join()") == "1 mois,3 mois,1 an")
      links = await J("[...document.querySelectorAll('.pplink b')].map(b => b.textContent)")
      check("un exercice : records, toutes les séances, plus de détails", links == ["Mes records", "Toutes les séances", "Plus de détails"], links)
      await shot("3-exercice.png")
      await A("document.querySelector('[data-act=ppExPer][data-v=\"1a\"]').click()"); check("période 1 an choisie", await J("document.querySelector('[data-act=ppExPer].on').dataset.v") == "1a")
      await A("document.querySelector('[data-act=ppSheet]').click()", 500); check("Toutes les séances → la feuille de l'exercice, Historique", await J("!!S.sheet && S.exTab === 'hist'")); await A("closeSheet()")
      await A("document.querySelector('[data-act=ppRecs]').click()"); check("Mes records de l'exercice", await J("S.progSub") == "exrec" and await J("document.querySelectorAll('.pgrecs .pgrow').length") > 0)
      await A("ACT.ppUp(); document.querySelector('[data-act=ppPlus]').click()")
      t = await J(TXT)
      check("plus de détails : maximum estimé, kilos, séries, reps, équilibre", all(k in t for k in ["Maximum estimé", "Kilos soulevés", "Séries par semaine", "Par nombre de reps", "Équilibre du corps"]), t[:200])
      check("un maximum estimé est toujours écrit « estimé »", "1RM" not in t and "Maximum" in t)
      await shot("4-details.png")
      await A("document.querySelector('[data-act=ppCourbe]').click()", 700); check("Maximum estimé › : la courbe d'avant (Chart.js)", await J("!!document.querySelector('#chE') && charts.length > 0"))
      await A("ACT.ppUp(); ACT.ppUp(); ACT.ppExBack()"); check("on remonte jusqu'à Force", await J("S.progSub") is None)
      await A("document.querySelector('[data-act=ppBackProg]').click()"); check("‹ de Mes progrès revient à Séance", await J("S.tab") == "workout")
      # depuis le profil
      await A("openProfil(); document.querySelector('.pptab .pptr:not(.pptrh)').click()"); check("une ligne de Mes exercices ouvre l'exercice", await J("S.tab") == "progress" and await J("S.progSub") == "ex")
      await A("ACT.ppExBack()"); check("‹ revient au profil", await J("S.tab") == "profile")
      await A("document.querySelector('[data-act=ppProgres]').click()"); await A("document.querySelector('[data-act=ppBackProg]').click()")
      check("Tous mes progrès, puis ‹ : le profil", await J("S.tab") == "profile")

      # ---------- Corps et Séances ----------
      await A("openProgres('corps')"); t = await J(TXT)
      check("Corps : bilan, poids, calories, muscles, photos", all(k in t for k in ["Bilan de la semaine", "Poids", "Calories (14 derniers jours)", "Muscles travaillés", "Photos de physique"]), t[:200])
      check("Corps : jours notés et d'affilée (chiffres du profil d'avant)", "jours notés" in t and "d'affilée" in t)
      check("Corps : courbes dessinées", await J("charts.length") >= 2)
      await A("document.querySelector('[data-act=pgSub][data-v=semaine]').click()"); check("séries par muscle : l'écran Détail d'avant", "Repère 10 à 20" in await J(TXT)); await A("ACT.pgBack()")
      await shot("5-corps.png")
      await A("openProgres('seances')"); t = await J(TXT)
      check("Séances : la semaine, noter une séance passée", "Cette semaine" in t and "Noter une séance passée" in t)
      check("Séances : le calendrier avec les records (cercle)", await J("document.querySelectorAll('.pfcal .pfc.rec').length") > 0)
      nW = await J("pgDone().length"); check("Séances : la liste entière et le total", await J("document.querySelectorAll('[data-act=openHist]').length") == nW and f"{nW} séances en tout" in t, nW)
      await A("[...document.querySelectorAll('.pfc.ses')].pop().click()"); check("un jour du calendrier s'ouvre dessous", await J("!!document.querySelector('.pfsel')"))
      await shot("6-seances.png")
      # anciens liens
      await A("ACT.tab({ dataset: { v: 'home' } }); ACT.tab({ dataset: { v: 'progress', sub: 'exos' } })")
      check("ancien lien Progrès › Exercices → Force", await J("ppSec()") == "force" and await J("!!document.querySelector('.pptabs')"))
      await A("document.querySelector('[data-act=ppBackProg]').click()"); check("… et ‹ revient à l'Accueil", await J("S.tab") == "home")
      await A("ACT.homeRecs && ACT.homeRecs()"); check("raccourci records de l'Accueil → Records", await J("S.progSub") == "records")
      await A("ACT.tab({ dataset: { v: 'home' } }); ACT.tab({ dataset: { v: 'progress', sub: 'corps' } })"); check("ancien lien Poids → Corps", await J("ppSec()") == "corps")
      check("aucun écran ne montre l'ancienne rangée Profil", await J("!document.querySelector('.pfseg') && !document.querySelector('.segtabs[role=tablist] [data-act=progTab]')"))

      # ---------- clair et sombre, 360 et 320 px, langues ----------
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); openProfil()"); await shot("7-profil-sombre.png")
      await A("openProgres('force')"); await shot("8-force-sombre.png"); await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); render()")
      for w in [360, 320]:
        await pg.set_viewport_size({"width": w, "height": 740})
        for lang in ["fr-FR", "de-DE", "pt-BR"]:
          await pg.evaluate(f"localStorage.setItem('muscu_lang', '{lang}')"); await pg.reload(); await pg.wait_for_timeout(900)
          bad = []
          for nm, js in [("profil", "openProfil()"), ("force", "openProgres('force')"), ("corps", "openProgres('corps')"), ("seances", "openProgres('seances')"), ("exercice", "openProgres('force'); document.querySelector('.ppxrow').click()"), ("details", "document.querySelector('[data-act=ppPlus]').click()")]:
            await A(js, 500)
            ov = await J("document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('#app .ppfit, #app .pptabs button, #app .ppchips button')].some(e => e.scrollWidth > e.clientWidth + 1)")
            if ov: bad.append(nm)
          check(f"{w} px, {lang} : rien ne dépasse ni n'est coupé", not bad, bad)
          if w == 320 and lang != "fr-FR": await A("openProfil()", 500); await shot(f"9-profil-{w}-{lang}.png")
      await pg.evaluate("localStorage.removeItem('muscu_lang')"); await pg.set_viewport_size({"width": 390, "height": 844}); await pg.reload(); await pg.wait_for_timeout(800)

      # ---------- trois modes ----------
      await A("Store.set('profile', Object.assign({}, Store.get('profile', {}), { appMode: 'nutri' })); openProfil()")
      t = await J(TXT)
      check("Nutrition seule : pas de Mes exercices ni de cases sport", "Mes exercices" not in t and "Entraînement" not in t and "Salle" not in t and "Douleurs" not in t)
      check("Nutrition seule : barres des jours notés", "noté" in await J("(document.querySelector('.ppbig b') || {}).textContent || ''"))
      await A("document.querySelector('[data-act=ppProgres]').click()")
      check("Nutrition seule : Mes progrès = Corps seulement", await J("!document.querySelector('.pptabs') && ppSec() === 'corps'") and "Muscles travaillés" not in await J(TXT))
      await A("Store.set('profile', Object.assign({}, Store.get('profile', {}), { appMode: 'muscu' })); openProfil()")
      t = await J(TXT); check("Muscu seule : pas de régime ni d'allergies", "Régime" not in t and "Allergies" not in t and "Mes exercices" in t)
      await A("openProgres('corps')"); check("Muscu seule : pas de « jours notés »", "jours notés" not in await J(TXT))
      await A("Store.set('profile', Object.assign({}, Store.get('profile', {}), { appMode: 'both' })); render()")

      # ---------- hors ligne ----------
      await ctx.set_offline(True)
      for js in ["openProfil()", "openProgres('force')", "document.querySelector('.ppxrow').click()", "document.querySelector('[data-act=ppPlus]').click()", "openProgres('seances')"]: await A(js, 400)
      check("hors ligne : tout s'ouvre", await J("S.tab") == "progress" and not errs, errs[:2])
      await ctx.set_offline(False)

      # ---------- sans aucune séance ----------
      await fresh(seed=False)
      await A("openProfil()"); t = await J(TXT)
      check("sans séance : pas de barres ni de Mes exercices", await J("!document.querySelector('.ppweeks') && !document.querySelector('.pptab')"))
      check("sans séance : profil propre (cases, Tous mes progrès, informations)", await J("!!document.querySelector('.ppcells') && !!document.querySelector('[data-act=ppProgres]') && !!document.querySelector('.ppinfos')"))
      await A("openProgres('force')"); check("sans séance : Force dit quand les exercices viendront", "première séance" in await J(TXT) and not await J("document.querySelector('.pprec')"))
      await A("openProgres('seances')"); check("sans séance : pas de calendrier vide", await J("!document.querySelector('.pfcal')") and "Aucune séance" in await J(TXT))
      await shot("10-vide-profil.png")

      # ---------- 300 exercices ----------
      await fresh(seed=False, extra="""(() => { const ids = Object.keys(EX).slice(0, 300), t0 = Date.now() - 400 * 864e5;
        for (let i = 0; i < 300; i++) { const start = t0 + i * 864e5 * 1.3, ex = [];
          for (let j = 0; j < 8; j++) { const id = ids[(i * 7 + j * 37) % ids.length]; ex.push({ id, sets: [1, 2, 3].map(k => ({ w: 20 + (i % 40) + k, r: 8 + (k % 3), rir: null, wu: false, t: start + k * 6e4 })) }); }
          Store.set('w-' + start, { live: false, name: 'Séance ' + i, start, end: start + 3600e3, ex, warm: {} }); } })()""")
      n = await J("Object.keys(ppData().ex).length")
      ms = await J("(() => { const t = performance.now(); openProgres('force'); return Math.round(performance.now() - t); })()")
      check("300 exercices : Force s'ouvre vite", n >= 250 and ms < 1500, [n, ms])
      check("300 exercices : les 40 premiers, puis « Voir plus »", await J("document.querySelectorAll('.ppxrow').length") == 40 and await J("!!document.querySelector('[data-act=ppMore]')"))
      ms2 = await J("(() => { const t = performance.now(); openProfil(); return Math.round(performance.now() - t); })()")
      ms3 = await J("(() => { const t = performance.now(); const i = document.createElement('input'); openProgres('force'); const q = document.querySelector('[data-input=ppQ]'); q.value = 'curl'; q.dispatchEvent(new Event('input', { bubbles: true })); return Math.round(performance.now() - t); })()")
      check("300 exercices : profil et recherche rapides", ms2 < 1500 and ms3 < 1500, [ms2, ms3])

      check("aucune erreur", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} FAIL"); [print(" -", x) for x in RES["bad"]]
asyncio.run(main())
