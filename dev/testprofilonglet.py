# Chantier Profil, lot 1 (29/12) : le Profil devient un onglet (barre Accueil · Nutrition · Séance · Explorer · Profil),
# en trois parties Moi / Progrès / Communauté. Cahier privé « cahier-profil-communaute » (maquettes tour3/m26, tour2/m1, m2, m5, m6).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testprofilonglet.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8896")); SH = f"{D}/shots/profilonglet/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:200]}"
      async def A(x, wait=250): r = await J(f"(() => {{ {x}; return 1; }})()"); await pg.wait_for_timeout(wait); return r
      async def click(sel, wait=300): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def shot(n): await pg.screenshot(path=SH + n)
      H2 = "[...document.querySelectorAll('#app .card > h2')].map(h => h.textContent.trim())"
      lit = "(document.querySelector('#nav button.on') || {}).dataset?.v"
      base = f"http://localhost:{PORT}/index.local.html"

      await pg.goto(base); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)
      await pg.add_init_script("window.addEventListener('load', () => { try { if (!sndCfg().voiceAsked) setSndKeys({ voiceAsked: true }); } catch (e) {} })")
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(700)

      # ---------- la barre du bas ----------
      nav = await J("[...document.querySelectorAll('#nav button')].map(b => b.dataset.v)")
      check("barre : Accueil, Nutrition, Séance, Explorer, Profil", nav == ["home", "nutrition", "workout", "explore", "profile"], nav)
      check("glisser d'un onglet à l'autre suit la barre", await J("SWIPE_TABS.join()") == "home,today,fridge,workout,explore,profile,progress,amis")

      # ---------- Moi ----------
      await click("#nav [data-v=profile]")
      check("Profil s'ouvre sur Moi", await J("S.tab") == "profile" and await J(lit) == "profile")
      seg = await J("[...document.querySelectorAll('.pfseg button')].map(b => b.textContent.trim() + (b.getAttribute('aria-selected') === 'true' ? '*' : ''))")
      check("trois parties, Moi choisi", seg == ["Moi*", "Progrès", "Communauté"], seg)
      check("carte Moi : Kettle et 7 jours de la semaine", await J("!!document.querySelector('.pfme .pfk') && document.querySelectorAll('.pfweek .pfd').length") == 7)
      check("aujourd'hui entouré dans la semaine", await J("document.querySelectorAll('.pfweek .pfd.today').length") == 1)
      news = await J("(document.querySelector('.pfnews') || {}).innerText || ''")
      check("bonne nouvelle de la semaine (données d'exemple)", "Cette semaine" in news and ("kg" in news or "séance" in news), news[:80])
      check("la bonne nouvelle est la carte foncée", await J("document.querySelector('.pfnews').classList.contains('ds-hero')"))
      check("aucun prénom inventé", await J("document.querySelector('.pfname').textContent.trim()") == "Ma semaine")
      h2 = await J(H2)
      li = await J("[...document.querySelectorAll('.rgpage .rgl b')].map(b => b.textContent.trim())")  # lot 3 : des lignes courtes, les réglages sont derrière la roue
      keep = ["Objectif", "Mon poids", "Mes infos", "Bilan de la semaine", "Check-ins", "Mon entraînement", "Ma salle", "Mes douleurs", "Mon profil nutrition", "Je m'en sers pour"]
      check("rien de perdu : les lignes du Profil sont toutes là", all(k in li for k in keep), [k for k in keep if k not in li])
      await click(".pfhd [data-act=rglOpen]")
      check("la roue du Profil ouvre Réglages, onglet Profil allumé", await J("S.tab") == "reglages" and await J(lit) == "profile")
      li = await J("[...document.querySelectorAll('.rgpage .rgl b')].map(b => b.textContent.trim())")
      check("rien de perdu : Séance, Nutrition et Apparence sont dans Réglages", all(k in li for k in ["Séance", "Nutrition", "Apparence"]), li)
      await click("[data-act=rglBack]"); check("‹ de Réglages revient au Profil", await J("S.tab") == "profile")
      for part in ["progress", "amis"]:
        await A(f"ACT.tab({{ dataset: {{ v: '{part}' }} }})"); await click(".pfhd [data-act=rglOpen]"); ok = await J("S.tab") == "reglages"
        await click("[data-act=rglBack]"); check(f"la roue s'ouvre aussi depuis {part}, et ‹ y revient", ok and await J("S.tab") == part, await J("S.tab"))
      await click("#nav [data-v=profile]")
      check("rien de perdu : l'en-tête du profil et ses 4 chiffres", await J("document.querySelectorAll('.profhead .pstats > div').length") == 4)
      await shot("1-moi.png")

      # ---------- le mois ----------
      await click(".pfweek")
      check("la semaine ouvre le mois", await J("S.pfSub") == "mois" and await J("document.querySelectorAll('.pfcal .pfc').length") >= 28)
      check("mois : jours de séance marqués", await J("document.querySelectorAll('.pfc.ses').length") > 0)
      check("mois : onglet Profil allumé", await J(lit) == "profile")
      await A("[...document.querySelectorAll('.pfc.ses')].pop().click()")
      sel = await J("(document.querySelector('.pfsel') || {}).innerText || ''")
      check("un jour touché montre ses séances et ses repas", "min" in sel, sel[:80])
      await shot("2-mois-jour.png")
      await A("document.querySelector('.pfsel [data-act=openHist]').click()", 400)
      check("la séance du jour s'ouvre", await J("S.tab") == "histw")
      await A("ACT.mfBack()", 400)
      check("‹ revient au mois", await J("S.tab") == "profile" and await J("S.pfSub") == "mois")
      await A("document.querySelector('[data-act=pfBack]').click()")
      check("‹ du mois revient à Moi", await J("S.pfSub") is None and await J("!!document.querySelector('.pfme')"))
      await A("ACT.pfMois(); ACT.tab({ dataset: { v: 'home' } }); S.tab = 'profile'; render()")
      check("le mois se referme quand on quitte Profil (même sans la barre)", await J("S.pfSub") is None)
      await A("ACT.pfMois(); document.querySelector('#nav [data-v=profile]').click()")
      check("la barre ramène toujours sur Moi", await J("S.pfSub") is None)
      await A("ACT.pfMois(); const c = document.querySelector('.pfc .pfdot'); c && c.closest('.pfc').click()")
      meals = await J("document.querySelector('.pfsel [data-act=pfMeals]') ? 1 : 0")
      if meals:
        await A("document.querySelector('.pfsel [data-act=pfMeals]').click()", 400)
        check("les repas du jour ouvrent le journal de ce jour", await J("S.tab") == "today")
      else: check("un jour avec repas existe dans les données d'exemple", False)

      # ---------- le jour touché : le bon chiffre de repas (29/12) ----------
      k0 = await J("addDays(todayKey(), -2)")
      mk = lambda E: f"Store.set('d-{k0}', {{ entries: {E}, acts: [] }}); S.tab = 'profile'; S.pfSub = 'mois'; S.pfMonth = monthOf(parseKey('{k0}').getTime()); S.pfDay = '{k0}'; render()"
      row = "(document.querySelector('.pfsel [data-act=pfMeals] .b') || {}).textContent"
      await A(mk("[{ name: 'Riz', kcal: 300, meal: 'Déjeuner' }, { name: 'Poulet', kcal: 200, meal: 'Déjeuner' }, { name: 'Pomme', kcal: 80, meal: 'Collation' }]"))
      check("repas indiqués : on compte les repas différents, pas les aliments", await J(row) == "2 repas", await J(row))
      await A(mk("[{ name: 'Riz', kcal: 300 }, { name: 'Poulet', kcal: 200 }, { name: 'Pomme', kcal: 80 }]"))
      check("sans repas indiqué : « 3 aliments notés », jamais « 3 repas »", await J(row) == "3 aliments notés", await J(row))
      await A(mk("[{ name: 'Riz', kcal: 300, meal: 'Déjeuner' }, { name: 'Pomme', kcal: 80 }]"))
      check("cas mélangé : « 2 aliments notés »", await J(row) == "2 aliments notés", await J(row))
      await A(mk("[{ name: 'Pomme', kcal: 80 }]"))
      check("un seul aliment : « 1 aliment noté »", await J(row) == "1 aliment noté", await J(row))
      check("le jour touché : carte claire, une icône devant chaque ligne", await J("!document.querySelector('.pfsel').classList.contains('ds-hero') && document.querySelectorAll('.pfsel .entry .pfi svg').length") == await J("document.querySelectorAll('.pfsel .entry').length"))
      check("flèches du mois : au moins 44 px", await J("Math.min(...[...document.querySelectorAll('[data-act=pfNav]')].map(b => Math.min(b.offsetWidth, b.offsetHeight)))") >= 44)
      check("couleur : le mois a celle de Progrès", await J("document.documentElement.dataset.u") == "progression")
      for t3 in ["profile", "progress", "amis"]:
        await A(f"S.pfSub = null; ACT.tab({{ dataset: {{ v: '{t3}' }} }})")
        if await J("document.documentElement.dataset.u") != "progression": check(f"couleur de Progrès sur {t3}", False)
      check("couleur : Moi, Progrès et Communauté ont celle de Progrès", True)
      await A("ACT.tab({ dataset: { v: 'masalle' } })")
      check("une page ouverte depuis Moi garde sa couleur (Ma salle : muscu)", await J("document.documentElement.dataset.u") == "muscu")
      await A("S.tab = 'profile'; S.pfSub = null; render()")
      check("plus de silhouette en double dans l'ancienne carte (chiffres et boutons gardés)", await J("!document.querySelector('.profhead .avatar') && document.querySelectorAll('.profhead .pstats > div').length") == 4)

      # ---------- Progrès ----------
      await A("document.querySelector('#nav [data-v=profile]').click()")
      await click(".pfseg [data-v=progress]")
      check("Progrès : dans Profil, onglet allumé", await J("S.tab") == "progress" and await J(lit) == "profile")
      check("Progrès : Corps, Exercices, Séances gardés", await J("[...document.querySelectorAll('.segtabs button')].map(b => b.textContent.trim()).join()") == "Corps,Exercices,Séances")
      check("Progrès : la partie choisie est Progrès", await J("document.querySelector('.pfseg [aria-selected=true]').dataset.v") == "progress")
      await shot("3-progres.png")
      await A("ACT.homeRecs()")
      check("sous-écran de Progrès (Records) : son ‹ retour, pas les trois parties", await J("!document.querySelector('.pfseg') && !!document.querySelector('[data-act=pgBack]')"))
      await A("document.querySelector('[data-act=pgBack]').click()")
      check("‹ revient à Progrès", await J("S.tab") == "progress" and await J("!!document.querySelector('.pfseg')"))

      # ---------- Communauté ----------
      await click(".pfseg [data-v=amis]")
      t = await J("document.querySelector('#app').innerText")
      check("Communauté éteinte : seulement « bientôt », avec Kettle (rien de promis qui ne marche pas)", await J("S.tab") == "amis" and "La communauté arrive bientôt" in t and "Ajoute un ami" not in t and "on le fera ensemble" not in t and await J("!!document.querySelector('.pfsoon .pfk')"))
      check("Communauté : pas de ‹ retour (c'est une partie du Profil)", await J("!document.querySelector('#app [data-act=amisBack]')"))
      check("Communauté : onglet Profil allumé", await J(lit) == "profile")
      await shot("4-communaute.png")

      # ---------- les liens d'ailleurs ----------
      await A("document.querySelector('#nav [data-v=home]').click()")
      await A("ACT.tab({ dataset: { v: 'progress', sub: 'corps' } })")
      check("Accueil › tuile Poids : Progrès › Corps", await J("S.tab") == "progress" and await J("S.progTab") == "corps" and await J(lit) == "profile")
      await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } })")
      check("Accueil › tuile Séances : Progrès › Séances", await J("S.progTab") == "seances")
      await A("ACT.tab({ dataset: { v: 'masalle' } })")
      if await J("S.tab") == "masalle":
        await A("document.querySelector('#app [data-act=tab][data-v=profile]').click()")
        check("‹ d'une page du Profil (Ma salle) revient à Moi", await J("S.tab") == "profile" and await J("!!document.querySelector('.pfme')"))
      for t2 in ["histw", "modif", "recup", "masalle", "douleurs", "sons", "unites", "profilnut"]:
        if await J(f"NAV_OF['{t2}']") != "profile": check(f"{t2} allume Profil", False)
      check("pages du Profil et de Progrès : Profil allumé", True)

      # ---------- « Mon app sert à » ----------
      setm = lambda m: f"Store.set('profile', Object.assign({{}}, profile(), {{ appMode: '{m}' }})); S.tab = 'profile'; render()"
      await A(setm("nutri"))
      h2 = await J("[...document.querySelectorAll('.rgpage .rgl b, .rgpage .rgh')].map(b => b.textContent.trim())"); tiles = await J("[...document.querySelectorAll('.pstats span')].map(s => s.textContent.trim())")
      check("nutrition seulement : aucune carte sport", "Mon entraînement" not in h2 and "Ma salle" not in h2 and "Sport" not in h2, h2)
      check("nutrition seulement : pas de chiffre de séances", "séances" not in tiles, tiles)
      check("nutrition seulement : cartes nutrition gardées", "Mon profil nutrition" in h2 and "Objectif" in h2)
      await shot("5-moi-nutrition.png")
      await A(setm("muscu"))
      h2 = await J("[...document.querySelectorAll('.rgpage .rgl b, .rgpage .rgh')].map(b => b.textContent.trim())"); tiles = await J("[...document.querySelectorAll('.pstats span')].map(s => s.textContent.trim())")
      check("sport seulement : aucune carte nutrition", "Nutrition" not in h2 and "Mon profil nutrition" not in h2, h2)
      check("sport seulement : pas de jours notés", "jours notés" not in tiles, tiles)
      check("sport seulement : cartes sport gardées", "Mon entraînement" in h2 and "Ma salle" in h2)
      await A(setm("both"))

      # ---------- lot 2 : les rangs, sans le calcul ----------
      await A("document.querySelector('#nav [data-v=profile]').click()")
      check("Moi : la ligne « Les rangs arrivent bientôt » et le blason en ombre", "Les rangs arrivent bientôt" in await J("document.querySelector('.pfme').innerText") and await J("!!document.querySelector('.pfme .rgbadge .rgb.shade')"))
      await A("document.querySelector('.rgline').click()", 400)
      t = await J("document.querySelector('#app').innerText")
      check("Mon rang : la page s'ouvre, onglet Profil allumé", await J("S.pfSub") == "rang" and await J(lit) == "profile" and "Mon rang" in t)
      check("Mon rang : blason dans un cercle en trois traits, trois étoiles", await J("document.querySelectorAll('.rgcirc .rgring path').length") == 3 and await J("document.querySelectorAll('.rghero .rgst').length") == 3)
      check("rien d'inventé : aucune étoile allumée, aucun trait rempli", await J("document.querySelectorAll('.rgst.on, .rgring path.on').length") == 0)
      check("« les rangs arrivent bientôt », jamais d'après le poids ni les calories", "Les rangs arrivent bientôt" in t and "Jamais d'après ton poids ni tes calories" in t)
      kinds = await J("[...document.querySelectorAll('.card .entry .b')].map(b => b.textContent)")
      check("un rang par sport, la muscu par exercice, la nutrition le sien (les deux)", kinds == ["Musculation", "Par exercice", "Nutrition"], kinds)
      check("aucun chiffre de rang inventé (pas de points ni de paliers)", not any(w in t for w in ["points", "pts", "palier", "XP"]))
      await A("document.querySelector('[data-act=rgAll]').click()", 400)
      check("Tous les rangs : sept blasons", await J("document.querySelectorAll('.rgstrip .rgcell').length") == 7 and await J("S.pfSub") == "rangs")
      check("Tous les rangs : le choisi en couleur, les autres en ombre, le dernier secret", await J("[...document.querySelectorAll('.rgstrip img')].map(i => i.className.replace('rgb','').trim()).join()") == ",shade,shade,shade,shade,shade,secret")
      check("Tous les rangs : la ligne « Toi » collée en bas", await J("getComputedStyle(document.querySelector('.rgme')).position") == "sticky")
      await A("document.querySelector('[data-act=rgSel][data-v=\"3\"]').click()", 900)
      check("toucher (ou glisser vers) un blason change la liste dessous", await J("S.rgSel") == 3 and await J("document.querySelector('.rgname').textContent") == "Or")
      await A("document.querySelector('.rgstrip').scrollTo({ left: document.querySelector('.rgstrip').children[5].offsetLeft - 125 })", 900)
      check("glisser la rangée choisit le blason du milieu", await J("S.rgSel") in (5, 6), await J("S.rgSel"))
      await A("ACT.rgSel({ dataset: { v: '6' } })", 900)
      check("le dernier rang reste secret (son nom n'apparaît pas)", await J("document.querySelector('.rgname').textContent") == "?" and "Légende" not in await J("document.querySelector('#app').innerText"))
      await shot("7-tous-les-rangs.png")
      await A("document.querySelector('[data-act=rgBack]').click()")
      check("‹ de Tous les rangs revient à Mon rang", await J("S.pfSub") == "rang")
      check("les images des rangs viennent d'un seul dossier", await J("[...new Set([...document.querySelectorAll('img.rgb')].map(i => i.getAttribute('src').replace(/rang-[a-z]+\\.webp(\\?v=\\d+)?$/, '')))].join()") == "rangs/")
      await A(setm("nutri")); await A("ACT.rgOpen()")
      kinds = await J("[...document.querySelectorAll('.card .entry .b')].map(b => b.textContent)")
      check("nutrition seule : seulement le rang nutrition", kinds == ["Nutrition"], kinds)
      await A(setm("muscu")); await A("ACT.rgOpen()")
      kinds = await J("[...document.querySelectorAll('.card .entry .b')].map(b => b.textContent)")
      check("sport seul : pas de rang nutrition", kinds == ["Musculation", "Par exercice"], kinds)
      await A(setm("both")); await A("ACT.rgOpen()")
      await shot("8-mon-rang.png")
      await A("document.querySelector('[data-act=rgHide]').click()", 400)
      check("Cacher les rangs : plus rien dans Moi", await J("S.pfSub") is None and await J("!document.querySelector('.pfme .rgline, .pfme .rgbadge')"))
      check("les revoir : Apparence › Rangs « Cachés »", await J("(rgGo('apparence'), rgFind('rangs').on)") is False)
      await A("document.querySelector('.rglrow[data-id=rangs] [data-act=rgSw]').click(); S.tab = 'profile'; render()")
      check("Rangs « Affichés » : la ligne revient", await J("!!document.querySelector('.pfme .rgline')"))

      # ---------- corrections après la vérification du 29/12 ----------
      # 1. un repas prévu à demain n'est jamais coché ni pointé
      await A(setm("nutri") + "; const k = addDays(todayKey(), 1); Store.set('d-' + k, { entries: [{ n: 'test', kcal: 300, t: Date.now() }], acts: [] }); window.__k = k")
      check("jour à venir avec un repas prévu : pas coché dans la semaine", await J("pfWeek(parseKey(window.__k)).find(d => d.k === window.__k).done") is False)
      await A("ACT.pfMois(); S.pfMonth = window.__k.slice(0, 7); render()")
      check("jour à venir avec un repas prévu : pas de point dans le mois", await J("[...document.querySelectorAll('.pfc')].some(c => (c.getAttribute('aria-label') || '').includes('repas') && c.tagName === 'SPAN')") is False and await J("pfDayInfo(window.__k).meals") == 0)
      await A("Store.del('d-' + window.__k); ACT.pfBack()")
      # 3. le mois remonte au premier repas noté, même sans séance (nutrition seule)
      await A("const d = new Date(); d.setMonth(d.getMonth() - 5); window.__old = dateKey(d); Store.set('d-' + window.__old, { entries: [{ n: 'test', kcal: 200, t: d.getTime() }], acts: [] })")
      check("nutrition seule : le mois remonte jusqu'au premier repas noté", await J("pfOldestMonth()") == await J("window.__old.slice(0, 7)"), await J("pfOldestMonth()"))
      await A(setm("muscu"))
      check("muscu seule : les repas ne comptent pas pour le mois le plus ancien", await J("pfOldestMonth() !== window.__old.slice(0, 7) || monthOf(Math.min(...workouts().filter(w => !w.live).map(w => w.start))) === window.__old.slice(0, 7)"))
      await A("Store.del('d-' + window.__old)")
      # 2. muscu seule : « Mon profil nutrition » s'ouvre depuis l'onglet Nutrition, et ‹ y ramène
      await A("ACT.tab({ dataset: { v: 'today' } })", 400)
      check("muscu seule : accès discret au profil nutrition en bas du Journal", await J("!!document.querySelector('#app .pfpnut')"))
      await A("document.querySelector('#app .pfpnut').scrollIntoView({ block: 'center' })", 300); await shot("10-muscu-acces-allergies.png")
      await A("document.querySelector('#app .pfpnut').click()", 400)
      check("l'accès ouvre « Mon profil nutrition » (allergies dedans)", await J("S.tab") == "profilnut" and "Allergies" in await J("document.querySelector('#app').innerText"))
      check("la barre allume Profil (mode Muscu : pas d'onglet Nutrition, nouvel accueil du 29/12)", await J(lit) == "profile")
      await A("window.scrollTo(0, 0)"); await shot("11-muscu-profil-nutrition.png")
      await A("document.querySelector('#app .amback').click()", 400)
      check("‹ ramène au Journal", await J("S.tab") == "today")
      await A("S.kTab = 'frigo'; ACT.tab({ dataset: { v: 'fridge' } })", 500)
      check("muscu seule : l'accès est aussi en bas de la Cuisine", await J("!!document.querySelector('#app .pfpnut')"))
      await A(setm("both") + "; ACT.tab({ dataset: { v: 'today' } })", 400)
      check("les deux : pas de bouton en plus dans le Journal (la carte reste dans Moi)", await J("!document.querySelector('#app .pfpnut')"))
      check("« Je m'en sers pour » ne dit plus « seulement l'Accueil »", "dans le Profil" in await J("profilLignesHTML()") and "seulement" not in await J("profilLignesHTML()"))
      await A(setm("both"))
      # 7. la séance en cours ne fait pas la bonne nouvelle
      await A("const w = workouts().filter(w => !w.live)[0]; const id = w.ex.find(e => mtOf(e.id) === 'wr').id; Store.set('w-live', { name: 'x', start: Date.now() - 60000, live: true, ex: [{ id, sets: [{ w: 300, r: 5 }] }] })")
      check("une série à 300 kg en cours (pas encore terminée) n'est pas la bonne nouvelle", await J("(pfGoodNews() || {}).w") != 300, await J("pfGoodNews()"))
      await A("Store.del('w-live'); render()")
      # 4. le geste retour dans les sous-pages de Moi revient en arrière
      await A("ACT.pfMois()"); await A("swipeGo(-1)", 500)
      check("geste retour dans le mois : revient à Moi (pas Explorer)", await J("S.tab") == "profile" and await J("S.pfSub") is None)
      await A("ACT.rgOpen()"); await A("ACT.rgAll()"); await A("swipeGo(-1)", 500)
      check("geste retour dans Tous les rangs : revient à Mon rang", await J("S.tab") == "profile" and await J("S.pfSub") == "rang")
      await A("swipeGo(-1)", 500)
      check("geste retour dans Mon rang : revient à Moi", await J("S.tab") == "profile" and await J("S.pfSub") is None)
      # 5. blasons avec un numéro de version
      check("blasons avec un numéro de version (mise à jour possible)", "?v=" in await J("rangImg('or')"))
      # 6. cacher les rangs n'écrit que ce réglage
      await A("window.__pk = Object.keys(Store.get('profile', {})).filter(k => k !== 'hideRanks').sort().join()"); await A("ACT.rgHide()")
      check("cacher les rangs n'enregistre que ce réglage", await J("Object.keys(Store.get('profile', {})).filter(k => k !== 'hideRanks').sort().join() === window.__pk"))
      await A("ACT.rgShow()")
      # 8. séance du mois › Partager › ‹ : le mois est gardé
      await A("ACT.pfMois(); S.tab = 'partage'; render(); S.tab = 'histw'; render(); S.tab = 'profile'; render()")
      check("séance du mois › Partager › retour : le mois est gardé", await J("S.pfSub") == "mois")
      await A("ACT.pfBack()")
      # 9. « 0 étoile sur 3 » traduit pour les lecteurs d'écran
      key = await J("i18nKey('0 étoile sur 3').key")
      dic = await pg.evaluate("Promise.all(['en','de','es','it'].map(l => fetch('i18n/' + l + '.json').then(r => r.json())))")
      check("« 0 étoile sur 3 » a sa traduction (en, de, es, it)", all(key in d for d in dic), key)
      # 10. pseudo très long : coupé, la carte ne déborde pas
      await A("window.__fr = window.frMe; window.frMe = () => ({ pseudo: 'W'.repeat(90) }); S.tab = 'profile'; render()")
      wide = "Math.round(Math.max(...[...document.querySelectorAll('.pfme, .pfme *')].map(e => e.getBoundingClientRect().right)))"
      check("pseudo très long : la carte ne déborde pas", await J(wide) <= 390 and await J("document.documentElement.scrollWidth") <= 390, [await J(wide), await J("document.documentElement.scrollWidth"), await J("document.querySelector('.pfname').textContent.length")])
      await A("window.frMe = window.__fr; render()")

      # ---------- sombre, sans données ----------
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); render()")
      await shot("6-moi-sombre.png")
      await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)
      await A("S.tab = 'profile'; render()")
      check("sans données : pas de bonne nouvelle inventée", await J("!document.querySelector('.pfnews')"))
      await A("ACT.pfMois()")
      check("sans données : le mois s'ouvre vide", await J("document.querySelectorAll('.pfc.ses').length") == 0)
      # ---------- les blasons sans réseau (29/12) : jamais d'image cassée, la forme simple avec le nom du rang ----------
      cx2 = await b.new_context(viewport={"width": 390, "height": 844}); p2 = await cx2.new_page(); e2 = []; p2.on("pageerror", lambda e: e2.append(str(e)))
      await p2.route("**/rangs/**", lambda r: r.abort())
      await p2.goto(base); await p2.evaluate("localStorage.setItem('muscu_lang', 'fr-FR')"); await p2.reload(); await p2.wait_for_timeout(500)
      await p2.evaluate("S.tab = 'profile'; render()"); await p2.wait_for_timeout(500)
      broken = "[...document.querySelectorAll('img.rgb')].filter(i => i.complete && !i.naturalWidth).length"
      check("sans réseau, Moi : pas d'image cassée, le petit écusson est là", await p2.evaluate(broken) == 0 and await p2.evaluate("!!document.querySelector('.rgbadge .rgfb')"))
      await p2.evaluate("ACT.rgOpen()"); await p2.wait_for_timeout(600)
      check("sans réseau, Mon rang : forme simple avec le nom du rang", await p2.evaluate(broken) == 0 and await p2.evaluate("(document.querySelector('.rgcirc .rgfb') || {}).textContent") == "Bois")
      await p2.evaluate("ACT.rgAll()"); await p2.wait_for_timeout(600)
      await p2.evaluate("document.querySelectorAll('.rgstrip img').forEach(i => i.loading = 'eager')"); await p2.wait_for_timeout(800)
      names = await p2.evaluate("[...document.querySelectorAll('.rgstrip .rgfb')].map(e => e.textContent)")
      check("sans réseau, Tous les rangs : sept écussons nommés, le dernier secret", names == ["Bois", "Bronze", "Argent", "Or", "Platine", "Diamant", "?"] and await p2.evaluate(broken) == 0, names)
      await p2.screenshot(path=SH + "9-rangs-sans-reseau.png")
      check("sans réseau : aucune erreur JavaScript", not e2, e2[:3]); await cx2.close()
      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} FAIL");
  if RES["bad"]: print("ÉCHECS :", RES["bad"]); raise SystemExit(1)

asyncio.run(main())
