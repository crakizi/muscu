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
      await opens(".ppinfo[data-act=msOpen]", "S.tab === 'masalle'", "Salle → Ma salle", "document.querySelector('#app .amback').click()")
      await opens(".ppinfo[data-v=douleurs]", "S.tab === 'douleurs'", "Douleurs → Mes douleurs", "document.querySelector('#app .amback').click()")
      await opens(".ppinfo[data-v=profilnut]", "S.tab === 'profilnut'", "Régime → Mon profil nutrition", "document.querySelector('#app .amback').click()")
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
      check("une seule rangée Force / Corps / Séances, sous « Séance · Progrès » (image 13, rangement lot A)", await J("document.querySelectorAll('.pptabs[role=tablist]').length") == 1 and await J("document.querySelectorAll('#app [role=tablist]').length") == 2)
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
      check("Mes meilleurs : le plus gros écart (en pourcentage) en premier", await J("(() => { const L = ppForceList().map(x => ppStat(x, '3m').pct ?? -1e9); return L.every((d, i) => !i || L[i - 1] >= d); })()"))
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
      await A("document.querySelector('#app .tth-b:not(.on)').click()"); check("« Séance » en haut de Mes progrès revient à Séance (image 13)", await J("S.tab") == "workout")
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
      await A("if (![...document.querySelectorAll('.pfc.ses')].length) { S.pfMonth = monthOf(workouts().filter(w => !w.live)[0].start); render(); }") # le 1er du mois, le mois en cours est vide (01/01/2027)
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

      # ---------- corrections du 31/12 (relecture du lot B) ----------
      # données inventées : W(jours, [[exercice, séries]…]) ; types de mesure par des exercices perso (temps, reps, distance, assisté)
      SEED = """const HJ = 864e5, NOW = Date.now(); let NW = 0;
        const W = (j, ex, o) => { const start = NOW - j * HJ - 7200e3 + (NW++) * 1e3; Store.set('w-' + start, Object.assign({ live: false, name: 'Essai', start, end: start + 3600e3, ex: ex.map(([id, sets]) => ({ id, sets })), warm: {} }, o)); return 'w-' + start; };
        const cx = (id, name, mt, prim) => { const d = clone(Store.get('program', {})); d.customEx = Object.assign({}, d.customEx, { [id]: { id, name, cat: 'Autre', prim, sec: [], focus: prim, mt } }); Store.set('program', d); };
        cx('c_gaine', 'Gainage essai', 'time', ['abs']); cx('c_pompe', 'Pompes essai', 'r', ['pec_mid']); cx('c_marche', 'Marche essai', 'dist', ['quads']); cx('c_aide', 'Tractions aidées essai', 'assist', ['lats']);
        cx('c_dostrap', 'Dos et trapèzes essai', 'wr', ['lats', 'traps_mid', 'traps_up']); cx('c_coiffe', 'Coiffe essai', 'wr', ['rot_cuff']);"""
      async def tap(sel, wait=350): return await A(f"document.querySelector(`{sel}`).click()", wait)
      async def donnees(js, seed=False): await fresh(seed=seed, extra="(() => { " + SEED + js + " })()")
      async def exo(id_): await A(f"openProgres('force'); document.querySelector('.ppxrow[data-v={id_}]').click()")
      norm = lambda e: f"(({e}) || {{ innerText: '' }}).innerText.replace(/\\s+/g, ' ').trim()"
      ligne = lambda i: norm(f"document.querySelector('.ppxrow[data-v={i}]')")

      # 1. le ‹ ne tourne pas en rond (vrais boutons)
      await fresh()
      for nm, sel in [("Douleurs", ".ppinfo[data-v=douleurs]"), ("Ma salle", ".ppinfo[data-act=msOpen]"), ("Profil nutrition", ".ppinfo[data-v=profilnut]")]:
        for o in ["home", "workout"]:
          await tap(f"#nav button[data-v={o}]"); await A("openProfil()"); await tap(sel); sub = await J("S.tab"); await tap("#app .amback"); p1 = await J("S.tab"); await tap("[data-act=ppBackProfil]")
          check(f"1. {o}, Profil, {nm}, ‹, ‹ : retour à {o}", sub != "profile" and p1 == "profile" and await J("S.tab") == o, [sub, p1, await J("S.tab")])
      await tap("#nav button[data-v=home]"); await A("openProfil()"); await A("ACT.recupGo({ dataset: { v: 'profile' } })"); await tap("[data-act=recupBack]"); p1 = await J("S.tab"); await tap("[data-act=ppBackProfil]")
      check("1. Récupérer l'historique, ‹, ‹ : retour à l'Accueil", p1 == "profile" and await J("S.tab") == "home", [p1, await J("S.tab")])
      await tap("#nav button[data-v=workout]"); await A("openProgres('seances')"); await tap("[data-act=openHist]"); h = await J("S.tab"); await tap("#app [data-act=mfBack]"); g = await J("S.tab"); await tap("#app .tth-b:not(.on)")
      check("1. Séance, Mes progrès, une séance, ‹, ‹ : retour à Séance", h == "histw" and g == "progress" and await J("S.tab") == "workout", [h, g, await J("S.tab")])
      await tap("#nav button[data-v=home]"); await A("openProfil()"); await tap("[data-act=ppProgres]"); await tap(".ppxrow"); await tap("[data-act=ppExBack]"); await tap("[data-act=ppBackProg]"); p1 = await J("S.tab"); await tap("[data-act=ppBackProfil]")
      check("1. Accueil, Profil, Mes progrès, un exercice, et trois ‹ : l'Accueil", p1 == "profile" and await J("S.tab") == "home", [p1, await J("S.tab")])
      await donnees("const m = new Date(); m.setHours(0, 0, 1, 0); [0, 1].forEach(i => { const st = m.getTime() + i * 1e3; Store.set('w-' + st, { live: false, name: 'Double ' + i, start: st, end: st + 1e3, ex: [{ id: 'bench_press', sets: [{ w: 60, r: 8 }] }], warm: {} }); });")
      await tap("#nav button[data-v=home]"); await A("ACT.homeDay({ dataset: { v: todayKey() } })"); n2 = await J("document.querySelectorAll('.hdb [data-act=homeDayW]').length"); await A("document.querySelector('.hdb [data-act=homeDayW]').click()"); t1 = await J("S.tab"); await tap("#app [data-act=mfBack]")  # accueil lot 3 : une bulle, une ligne par séance
      check("1. Accueil, jour à deux séances : deux lignes, la séance, ‹ : l'Accueil", n2 == 2 and t1 == "histw" and await J("S.tab") == "home", [n2, t1, await J("S.tab")])

      # 2. la roue des Réglages
      await A("openProfil()"); check("2. plus de roue dans le profil (image 4) : elle est en haut de chaque onglet (rangement lot A)", await J("!document.querySelector('.pphd .rggear')"))
      await tap("#nav button[data-v=home]"); await tap("#app .tpi-row [data-act=rglOpen]"); r1 = await J("S.tab"); await tap("#app [data-act=rglBack]"); check("2. la roue ouvre Réglages, ‹ revient à l'onglet", r1 == "reglages" and await J("S.tab") == "home", [r1, await J("S.tab")])
      await A("window.topIconsHTML = () => ''; render()"); check("2. avec les icônes du haut : une seule roue, pas de deuxième", await J("!document.querySelector('.pphd .rggear')")); await A("delete window.topIconsHTML; render()")

      # 3. la semaine et le calendrier des repas notés
      REPAS = "[0, 1, 2, 9].forEach(j => { const k = addDays(todayKey(), -j); Store.set('d-' + k, { entries: [{ id: 'e' + j, name: 'Riz', kcal: 300, p: 5, c: 60, f: 1, g: 200, meal: 'dejeuner' }] }); });"
      for m, nm in [("nutri", "Nutrition seule"), ("both", "Les deux, sans séance")]:
        await donnees(REPAS + f"Store.set('profile', {{ appMode: '{m}', pv: 2 }});"); await A("openProgres('corps')")
        nd = await J("[0, 1, 2].filter(j => addDays(todayKey(), -j) >= weekKey(new Date())).length")
        check(f"3. {nm} : semaine L à D des repas notés dans Corps", await J("document.querySelectorAll('.ppsem .pfd').length") == 7 and await J("document.querySelectorAll('.ppsem .pfd.on').length") == nd and "séance" not in await J(norm("document.querySelector('.ppsem')")), await J(norm("document.querySelector('.ppsem')")))
        check(f"3. {nm} : calendrier des repas notés dans Corps", await J("document.querySelectorAll('.pfcal .pfdot').length") >= 1)
        await A("document.querySelector(`.pfcal [data-v='${todayKey()}']`).click()"); check(f"3. {nm} : un jour touché s'ouvre", await J("!!document.querySelector('.pfsel [data-act=pfMeals]')"))
      await fresh(); await A("openProgres('corps')"); check("3. avec des séances : le calendrier reste dans Séances", await J("!document.querySelector('.pfcal')"))
      await fresh(seed=False); await A("openProgres('corps')"); check("3. rien de noté : pas de calendrier vide", await J("!document.querySelector('.pfcal') && !document.querySelector('.ppsem')"))

      # 4. glisser pour revenir : la page se remet en place
      await fresh(); await A("openProgres('force')"); await tap(".ppxrow"); await A("document.querySelector('#app').style.transform = 'translateX(120px)'; swipeGo(-1)", 600)
      check("4. glisser depuis un exercice : revenu, page en place", await J("S.progSub") is None and await J("document.querySelector('#app').style.transform") == "", await J("document.querySelector('#app').style.transform"))
      for sub in ["mois", "rang"]:
        await A(f"openProfil(); S.pfSub = '{sub}'; render(); document.querySelector('#app').style.transform = 'translateX(120px)'; swipeGo(-1)", 600)
        check(f"4. glisser depuis « {sub} » : revenu, page en place", await J("S.pfSub") is None and await J("document.querySelector('#app').style.transform") == "", await J("document.querySelector('#app').style.transform"))

      # 5, 8, 10, 14, 17 : charges, temps, reps, distance, lesté, assisté
      await donnees("""W(40, [['bench_press', [{ w: 100, r: 5 }]], ['preacher_curl', [{ w: 10, r: 10 }]], ['c_gaine', [{ w: 0, r: 0, sec: 30 }]], ['c_pompe', [{ w: 0, r: 10 }]], ['c_marche', [{ w: 0, r: 0, km: 2, sec: 900 }]], ['pull_up', [{ w: 5, r: 6 }]], ['c_aide', [{ w: 30, r: 6 }]]]);
        W(20, [['bench_press', [{ w: 120, r: 5 }]]]);
        W(2, [['bench_press', [{ w: 110, r: 5 }]], ['preacher_curl', [{ w: 13, r: 10 }]], ['c_gaine', [{ w: 0, r: 0, sec: 75 }]], ['c_pompe', [{ w: 0, r: 14 }]], ['c_marche', [{ w: 0, r: 0, km: 2.5, sec: 900 }]], ['pull_up', [{ w: 10, r: 6 }]], ['c_aide', [{ w: 20, r: 6 }]]]);""")
      await A("openProgres('force')"); await tap("[data-act=ppSort][data-v=meilleurs]")
      ordre = await J("[...document.querySelectorAll('.ppxrow')].map(r => r.dataset.v)")
      check("5. Mes meilleurs : rangés en pourcentage (temps +150 %, reps +40 %, curl +30 %, distance +25 %, développé +20 %)", [o for o in ordre if o not in ("pull_up", "c_aide")] == ["c_gaine", "c_pompe", "preacher_curl", "c_marche", "bench_press"], ordre)
      for i, u in [("c_gaine", "+45 s"), ("c_pompe", "+4 reps"), ("c_marche", "+0,5 km"), ("preacher_curl", "+3 kg"), ("bench_press", "+20 kg")]:
        check(f"5. l'écart avec son unité : {u}", u in await J(ligne(i)), await J(ligne(i)))
      await exo("bench_press"); big = await J(norm("document.querySelector('.ppcurve .ppbig')"))
      check("8. un exercice : 120 kg (meilleur de la période) et +20 kg (120 moins 100)", big == "120 kg +20 kg", big)
      await A("openProfil()"); tr = await J("[...document.querySelector('.pptr[data-v=bench_press]').children].slice(1).map(c => c.textContent.trim())"); check("8. le tableau reste juste : 100, 110, +10", tr == ["100", "110", "+10"], tr)
      await A("setProfileKeys({ uW: 'lb' }); openProfil()"); tr = await J("[...document.querySelector('.pptr[data-v=bench_press]').children].slice(1).map(c => +c.textContent.trim().replace(',', '.'))")
      check("8. en livres aussi, l'écart est la différence des deux nombres affichés", isinstance(tr, list) and abs(tr[1] - tr[0] - tr[2]) < 0.001, tr); await A("setProfileKeys({ uW: 'kg' })")
      for i in ["pull_up", "c_aide"]:
        await A("openProgres('force')"); l = await J(ligne(i)); check(f"10. {i} : « Force estimée » dans la liste", "Force estimée" in l and "kg" in l, l)
        await exo(i); l = await J(norm("document.querySelector('.ppcurve')")); check(f"10. {i} : « Force estimée » au-dessus de la courbe", "Force estimée" in l, l)
      await exo("bench_press"); check("10. un exercice à charge n'est pas dit « estimé »", "estimée" not in await J(norm("document.querySelector('.ppcurve')")))

      # 6. négatives, partielles, rest-pause : comme dans les records
      await donnees("""W(30, [['bench_press', [{ w: 80, r: 6 }]]]); W(3, [['bench_press', [{ w: 85, r: 5 }, { w: 140, r: 3, k: 'ng' }, { w: 130, r: 4, k: 'pt' }, { w: 70, r: 11, rp: [6, 3, 2], k: 'rp' }]], ['c_pompe', [{ w: 0, r: 11, rp: [6, 3, 2], k: 'rp' }]]]);""")
      await exo("bench_press"); big = await J(norm("document.querySelector('.ppcurve .ppbig')")); last = await J("[...document.querySelectorAll('.ppsets span')].map(s => s.textContent.trim() + (s.classList.contains('on') ? '*' : ''))")
      check("6. négatives et partielles : pas dans la charge ni l'écart", big == "85 kg +5 kg", big)
      check("6. « 6+3+2 » s'affiche ainsi, la vraie meilleure série est allumée", last == ["85 × 5*", "140 × 3", "130 × 4", "70 × 6+3+2"], last)
      await tap("[data-act=ppPlus]"); reps = await J("[...document.querySelectorAll('.pprep')].map(r => r.innerText.replace(/\\s+/g, ' ').trim())")
      check("6 et 7. Par nombre de reps : la règle de l'historique (5 reps : 85, 6 reps : 80)", reps == ["5 reps 85 kg", "6 reps 80 kg"], reps)
      await A("openProgres('force')"); l = await J(ligne("c_pompe")); check("6. reps : la plus longue mini-série (6), pas 11", "6 reps" in l and "11" not in l, l)

      # 7. la meilleure charge pour N reps ou plus
      await donnees("W(9, [['bench_press', [{ w: 100, r: 8 }, { w: 90, r: 5 }, { w: 60, r: 12 }]]]);"); await exo("bench_press"); await tap("[data-act=ppPlus]"); reps = await J("[...document.querySelectorAll('.pprep')].map(r => r.innerText.replace(/\\s+/g, ' ').trim())")
      check("7. N reps ou plus : 5 reps = 100 kg (fait à 8)", reps == ["5 reps 100 kg", "8 reps 100 kg", "12 reps 60 kg"], reps)

      # 9. le radar : une série compte une fois par zone, la coiffe dans Épaules
      await donnees("const s = [1, 2, 3].map(() => ({ w: 50, r: 8 })); W(3, [['c_dostrap', s]]); W(2, [['c_coiffe', s]]);"); await exo("c_dostrap"); await tap("[data-act=ppPlus]")
      rad = await J("document.querySelector('.ppradar svg').getAttribute('aria-label')"); check("9. radar : Dos 3 (pas 6), Épaules 3 (coiffe), Abdos 0", rad == "Pecs 0, Dos 3, Épaules 3, Bras 0, Jambes 0, Abdos 0", rad)

      # 12 à 17, 21
      await fresh(); await A("openProgres('force')")
      await pg.focus("[data-input=ppQ]"); await tap("[data-act=ppSort][data-v=faits]"); check("12. clavier ouvert, « Les plus faits » : la liste se range", await J("document.querySelector('[data-act=ppSort][data-v=faits]').classList.contains('on')"))
      await pg.focus("[data-input=ppQ]"); await pg.keyboard.type("squat"); await tap("#ppList .ppxrow"); check("12. clavier ouvert, toucher un exercice : il s'ouvre", await J("!!document.querySelector('.pplast')"))
      await donnees("""W(400, [['preacher_curl', [{ w: 10, r: 10 }]]]); W(30, [['bench_press', [{ w: 80, r: 6 }]]]);
        W(5, [['bench_press', [1, 2, 3, 4, 5, 6, 7, 8].map(() => ({ w: 0, r: 12 }))]]); W(0, [['squat', [1, 2, 3].map(() => ({ w: 200, r: 20 }))]]); Store.set('profile', { appMode: 'both', pv: 2, height: 180 });""")
      await A("openProgres('force')"); l = await J(ligne("bench_press")); check("14. dernière séance sans charge : pas « 0 kg », pas de baisse", "80 kg" in l and "−" not in l, l)
      await exo("bench_press"); check("15. huit séries : toutes montrées", await J("document.querySelectorAll('.ppsets span').length") == 8)
      d0 = await J("(() => { const s = ppData().ex.bench_press.ss.pop(); PP_C = null; return JOURS[new Date(s.date).getDay()] + ' ' + hcDay(s.date, Date.now()); })()"); t = await J(norm("document.querySelector('.pplast .xs')")); check("13. la dernière fois : avec le mois", t == f"La dernière fois, {d0}", t)
      await exo("preacher_curl"); t = await J(norm("document.querySelector('.pplast .xs')")); an = await J("String(new Date(Date.now() - 400 * 864e5).getFullYear())"); check("13. une autre année : l'année aussi", an in t, t)
      await A("openProfil()"); await tap("[data-act=ppBar][data-v=kilos]"); t = await J("document.querySelector('.ppbig b').textContent"); check("17. grands nombres avec espace", t == await J("hcBig(12000) + ' kg'"), t)
      check("21. « À compléter » sur la case Régime (il manque l'âge, le sexe, le poids)", "À compléter" in await J(norm("document.querySelector('.ppinfo[data-v=profilnut]')")))
      await A("setProfileKeys({ sex: 'f', age: 30, height: 165, weight: 60 }); openProfil()"); check("21. profil rempli : plus d'alerte", "À compléter" not in await J(TXT))
      await pg.evaluate("localStorage.setItem('muscu_lang', 'de-DE')"); await pg.reload(); await pg.wait_for_timeout(900); await exo("squat"); await tap("[data-act=ppPlus]"); t = await J(TXT); check("16. « Séries par semaine » traduit", "Séries par semaine" not in t and "Sätze pro Woche" in t, t[:300]); await pg.evaluate("localStorage.removeItem('muscu_lang')")

      check("aucune erreur", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} FAIL"); [print(" -", x) for x in RES["bad"]]
  raise SystemExit(1 if RES["bad"] or not RES["ok"] else 0)
asyncio.run(main())
