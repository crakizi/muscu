# Lot 3 du 28/12 : la page Réglages (une seule liste : pages et recherche), le Profil court, le repos Court / Normal / Long,
# les ambiances de sons, « Changé : … · Annuler ». Rien ne disparaît : chaque ancien réglage doit se retrouver.
# Lancer depuis dev/ après `python3 build.py --local` : python3 testpagereglages.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8897")); SH = os.environ.get("SHOTS") or f"{D}/shots/pagereglages/"; SH = SH.rstrip("/") + "/"; os.makedirs(SH, exist_ok=True)
PAGE = "dist/index.html" if os.environ.get("PWA") else "index.local.html"
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if not cond and info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, bypass_csp=True); pg.set_default_timeout(20000); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:220]}"
      async def A(x):
        r = await J(f"(() => {{ {x}; return 1; }})()")
        if r != 1: check(f"code de l'app sans erreur : {x[:60]}", False, r)
        return r
      async def click(sel, wait=120):
        if '.rgundo' not in sel: await J("document.querySelectorAll('.rgundo').forEach(x => x.remove()) || 1")  # comme après ses 6 s
        try: await pg.click(sel, timeout=5000)
        except Exception: await pg.screenshot(path=SH + "echec.png"); print("BLOQUÉ", sel, await J("[S.tab, S.rgP, S.rgO, !!S.sheet]"), errs[-2:]); raise
        await pg.wait_for_timeout(wait)
      async def txt(sel="#app"): return await pg.inner_text(sel)
      async def go(page): await A(f"S.tab = 'profile'; S.rgB = []; rgGo('{page}')"); await pg.wait_for_timeout(100)
      row = lambda i: f".rglrow[data-id={i}]"
      async def shot(n):
        await A("document.querySelectorAll('.rgundo,.toast').forEach(x => x.remove()); window.scrollTo(0,0)")
        for m in ("clair", "sombre"):
          await A(f"document.documentElement.classList.toggle('dark', {str(m == 'sombre').lower()})"); await pg.wait_for_timeout(500); await pg.screenshot(path=f"{SH}{n}-{m}.png")
        await A("applyTheme()")
      await pg.goto(f"http://localhost:{PORT}/{PAGE}"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(700)
      p0 = await J("Store.get('profile')")

      # 1. le Profil court et la roue
      await A("ACT.tab({ dataset: { v: 'profile' } })"); t = await txt()
      check("Profil : tout est là, en cases (31/12)", all(x in t for x in ["objectif", "poids", "Mes informations", "Modifier", "Bilans", "Check-ins", "Entraînement", "Salle", "Douleurs", "Régime", "Allergies", "Je m'en sers pour"]), t[:600])
      check("Profil : les réglages n'y sont plus en vrac", not any(x in t for x in ["Poids des barres", "Kcal manuelles", "Apparence", "Semaine type"]))
      await shot("01-profil"); await A("ACT.tab({ dataset: { v: 'home' } })"); await click("[data-act=rglOpen]") # la roue : en haut de chaque onglet (rangement lot A, 31/12)
      t = await txt(); check("la roue ouvre Réglages : 4 groupes, 9 pages", all(x in t.lower() for x in ["ce que je fais", "l'appli", "moi", "besoin d'aide", "séance", "nutrition", "notifications", "sons et vibrations", "apparence", "langue et unités", "compte et données", "aide", "nouveautés"]), t)
      check("le choix actuel se lit à droite", "Normal" in await txt(row("notifs")) and "Clair" in await txt(row("apparence")) and "kg" in await txt(row("langue")))
      await shot("02-reglages")
      check("aucun emoji à la place des icônes", await J(r"!/\p{Extended_Pictographic}/u.test(document.querySelector('.rgpage').innerText.replace(/[←-⇿✓]/g, ''))"))
      # 29/12, relecture : Bilan ouvert depuis le Profil, Smith « Je ne sais pas », recherche au clavier, annuler l'unité sur un compte neuf
      await A("S.rgB = []; S.tab = 'profile'; render()"); await click(".ppinfo[data-act=blOpen]"); check("Profil › Bilans : le bilan de la semaine s'ouvre", "Bilan" in await txt("#sheet") and not errs, errs[:1]); await A("S.sheet = null; render()")
      sauve = await J("Store.get('profile')"); await A("const q = clone(Store.get('profile')); delete q.bars; Store.set('profile', q); S.rgB = []; rgGo('seance', 'barres')")
      check("Smith pas réglée : « À choisir »", await J("[barKg('smith'), document.querySelector('select[data-sel=smith]').value]") == [None, ""]); await pg.select_option("select[data-sel=smith]", "0"); check("Smith « Je ne sais pas » est enregistré", await J("barKg('smith')") == 0)
      await A("S.rgB = []; rgGo('main')"); await pg.fill("#rgQ", "disque"); await A("document.querySelector('#rgList .rglrow').click()"); check("un résultat s'ouvre même si le champ garde le clavier", await txt(".rghd h1") == "Séance", await txt(".rghd h1"))
      nc = await b.new_context(locale="en-US", viewport={"width": 390, "height": 844}, bypass_csp=True); n = await nc.new_page(); await n.goto(f"http://localhost:{PORT}/{PAGE}"); await n.wait_for_timeout(1500)
      u = await n.evaluate("() => { S.sheet = null; S.rgB = []; rgGo('langue'); const a = [uW(), uB()]; rgSave('kg', { uW: 'kg', uB: 'kg' }); const m = [uW(), uB()]; document.querySelector('.rgundo button').click(); return [a, m, [uW(), uB()]]; }"); await nc.close()
      check("compte neuf aux États-Unis : Annuler remet les livres", u == [["lb", "lb"], ["kg", "kg"], ["lb", "lb"]], u)
      await pg.evaluate("p => Store.set('profile', p)", sauve); await A("S.rgQ = ''; S.rgB = []; rgGo('main')")
      # 2. la recherche
      await pg.fill("#rgQ", "disque"); await pg.wait_for_timeout(150); t = await txt("#rgList")
      check("recherche « disque » : le réglage précis et où il est", "Plus petit disque" in t and "Séance › Barres et disques" in t, t); await shot("03-recherche")
      check("la recherche garde le clavier", await J("document.activeElement.id") == "rgQ")
      await pg.fill("#rgQ", "ECHAUFF"); await pg.wait_for_timeout(150); check("recherche sans accent ni majuscule", "Compter l'échauffement" in await txt("#rgList"))
      await pg.fill("#rgQ", "zzzz"); await pg.wait_for_timeout(150); check("rien trouvé : on le dit", "Aucun réglage" in await txt("#rgList"))
      await pg.fill("#rgQ", "plus petit"); await pg.wait_for_timeout(150); await click("#rgList .rglrow")
      check("toucher un résultat ouvre la page, la ligne dépliée", await J("[S.rgP, !!document.querySelector('[data-sel=plate]')]") == ["seance", True]); await click("[data-act=rglBack]")
      check("retour : la page Réglages", await J("[S.tab, S.rgP]") == ["reglages", "main"])
      # 3. Séance
      await go("seance"); t = await txt()
      check("Séance : tout ce qui marche", all(x in t for x in ["Repos", "Garder l'écran allumé", "Montrer ce qu'il restait", "Fermer si j'oublie", "Comparer avec", "Barres et disques", "Compter l'échauffement", "Exercices écartés", "Échauffement", "Semaine légère"]), t)
      check("Mode expert (lot 6) et Conseil de charge (lot 7) sont là, pas ce qui n'existe pas encore", "Mode expert" in t and "Conseil de charge" in t and not any(x in t for x in ["Tempo", "Pourcentage", "Points de force"]), t); await shot("04-seance")
      await click("[data-act=rgInfo][data-v=awake]"); check("le petit i explique, bouton Compris", "ne se verrouille pas" in await txt(".sheet") and "Compris" in await txt(".sheet")); await pg.screenshot(path=SH + "24-petit-i-clair.png"); await click(".sheet [data-act=closeSheet]")
      await click(row("awake") + " [role=switch]"); check("écran allumé : coupé, enregistré tout seul", await J("profile().keepAwake") is False)
      check("« Changé : … · Annuler »", "Changé" in await txt(".rgundo") and "Annuler" in await txt(".rgundo")); await pg.screenshot(path=SH + "25-annuler-clair.png")
      await click(".rgundo button"); check("Annuler : comme avant, sans trace", await J("Store.get('profile').keepAwake ?? null") == p0.get("keepAwake") and await pg.locator(".rgundo").count() == 0)
      await click(row("wustats") + " [role=switch]"); check("Compter l'échauffement", await J("profile().wuStats") is True); await click(row("reste") + " [role=switch]"); check("Montrer ce qu'il restait : coupé", await J("finResteOn()") is False)
      await A("S.fin = { J: {}, lines: [{ key: 'a', k: 'ch', t: 'x' }], on: {} }"); check("coupé : la ligne n'est plus sur le bilan", await J("typeof frHTML === 'function' ? frHTML() : fsRestHTML()") == ""); await A("S.fin = null; setProfileKeys({ finReste: true, wuStats: false }); render()")
      await click(row("oubli") + " .rgl"); await click("[data-act=rglPick][data-id=oubli][data-v='0']"); check("Fermer si j'oublie : jamais", await J("autoCloseH()") == 0)
      check("le choix se replie et se lit à droite", "Jamais" in await txt(row("oubli")) and await pg.locator("[data-act=rglPick][data-id=oubli]").count() == 0)
      await click(row("comparer") + " .rgl"); await click("[data-act=rglPick][data-id=comparer][data-v=routine]"); check("Comparer avec : même séance", await J("lastScope()") == "routine")
      await click(row("barres") + " .rgl"); await shot("05-barres")
      await pg.select_option("[data-sel=barre]", "15"); await pg.wait_for_timeout(120); check("barre droite 15 kg", await J("barKg('barre')") == 15)
      await pg.select_option("[data-sel=smith]", "0"); await pg.wait_for_timeout(120); check("Smith « Je ne sais pas »", await J("barKg('smith')") == 0 and "Je ne sais pas" in await txt(".rglsub"))
      await pg.select_option("[data-sel=ez]", "x"); await pg.wait_for_timeout(150); await pg.fill("[data-num=ez]", "11,3"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(200); check("un autre poids : on l'écrit", await J("barKg('ez')") == 11.3, await J("barKg('ez')"))
      await pg.select_option("[data-sel=plate]", "2.5"); await pg.wait_for_timeout(120); check("plus petit disque 2,5 : +5 kg à la barre", await J("incOf('squat')") == 5)
      await pg.select_option("[data-sel=inc]", "1"); await pg.wait_for_timeout(120); check("cran de charge 1 kg", await J("incOf('lat_raise_cable')") == 1)
      await A("banEx ? 0 : 0; const d = clone(Store.get('program', {})); d.banned = ['squat', 'dips']; Store.set('program', d); render()"); check("Exercices écartés : 2", "2" in await txt(row("ecartes")))
      await click(row("ecartes") + " .rgl"); await click("[data-act=rgUnban][data-v=squat]"); check("Remettre un exercice écarté", await J("[...banned()]") == ["dips"]); await click(".rgundo button"); check("… et l'annuler", await J("[...banned()].sort()") == ["dips", "squat"])
      # 4. Repos
      await go("repos"); check("Repos Normal au départ", await J("[restBaseOf('squat'), restBaseOf('lat_raise_cable'), restWu(), restCfg().prof]") == [150, 105, 60, "normal"]); await shot("06-repos")
      await click("[data-act=rglPick][data-id=reposprof][data-v=court]"); check("Court : 1:30 partout", await J("[restDefault('squat'), restDefault('lat_raise_cable')]") == [90, 90])
      await click("[data-act=rglPick][data-id=reposprof][data-v=long]"); check("Long : 3:00 gros, 2:00 petits", await J("[restDefault('squat'), restDefault('lat_raise_cable')]") == [180, 120])
      await A("setRest('squat', 240)"); check("un exercice garde le sien", await J("[restDefault('squat'), restDefault('bench_press')]") == [240, 180])
      await click(row("gros") + " .rgl"); await click("[data-act=rglPick][data-id=gros][data-v='210']"); check("une durée se change : « À ta façon », le reste ne bouge pas", await J("[restDefault('bench_press'), restDefault('lat_raise_cable'), restCfg().prof]") == [210, 120, "perso"])
      await click(row("monte") + " .rgl"); await click("[data-act=rglPick][data-id=monte][data-v='75']"); await A("restStart('squat', true)"); check("montée en charge : 1:15", await J("REST.total") == 75); await A("restStop()")
      await click("[data-act=rglPick][data-id=reposprof][data-v=normal]"); check("revenir à Normal efface les durées changées", await J("[restDefault('bench_press'), restWu()]") == [150, 60])
      await click(row("reposauto") + " [role=switch]"); await A("restStop(); restOnCheck('squat', false)"); check("« Il part quand je coche » coupé : rien ne part", await J("REST.end") == 0)
      await click(row("reposauto") + " [role=switch]"); await A("restOnCheck('squat', false)"); check("rallumé : il part", await J("REST.end") > 0); await A("restStop()")
      await click(row("sons") + " .rgl"); check("lien Sons et vibrations", await J("S.rgP") == "sons"); await click("[data-act=rglBack]"); check("retour à Repos", await J("S.rgP") == "repos")
      # 5. Sons
      await go("sons"); check("Simple au départ", await J("sndAmb()") == "simple"); await shot("10-sons")
      await click("[data-act=rgAmb][data-v=silencieux]"); check("Silencieux : seulement des vibrations", await J("(c => [c.alert, c.setSnd, c.recSnd, c.count, c.voice, c.restVib, c.setVib, c.recVib])(sndCfg())") == ["vibr", False, False, False, False, True, True, True])
      await click("[data-act=rgAmb][data-v=guide]"); check("Guidé : sonnerie, décompte et voix", await J("(c => [c.alert, c.recSnd, c.count, c.voice, c.voiceAsked])(sndCfg())") == ["son", True, True, True, True])
      await click("[data-act=rgAmb][data-v=simple]"); check("Simple", await J("(c => [c.alert, c.recSnd, c.count, c.voice])(sndCfg())") == ["son", True, False, False])
      check("5 sonneries", await pg.locator("[data-act=rgSon]").count() == 5); await click("[data-act=rgSon][data-v=gong]"); check("sonnerie gardée", await J("sndCfg().sound") == "gong")
      await A("const r = document.querySelector('#rgVol'); r.value = 2; r.dispatchEvent(new Event('change', { bubbles: true }))"); check("volume", await J("sndCfg().vol") == "fort")
      check("« Régler chaque moment » fermé", await pg.locator(".rgmom").count() == 0); await click("[data-act=rgMoment]"); check("deux ronds par moment, et en plus 5-4-3-2-1 et Voix", [await pg.locator(".rgmom .rgrd").count(), await pg.locator(".rgplus").count()] == [6, 2]); await shot("11-sons-moments")
      await click("[data-act=rgSnd][data-k=restVib]"); check("fin du repos sans vibration", await J("sndCfg().restVib") is False); await A("window._v = 0; navigator.vibrate = () => { _v++; return true; }; sndRestEnd()"); check("… et rien ne vibre", await J("_v") == 0); await A("setProfileKeys({ restVib: true })")
      await A("render()"); await click("[data-act=sndAllOff]"); check("tout couper", await J("sndCfg().off") is True); await click("[data-act=sndAllOn]"); check("remettre", await J("sndCfg().off") is False)
      # 6. Notifications
      await go("notifs"); await click("[data-act=ntFold]"); t = await txt()
      check("Notifications : 3 profils, la liste, « des messages gentils, espacés »", all(x in t for x in ["Discret", "Normal", "Coach", "Fin du repos", "Rappel de séance", "Relance après 1 semaine sans séance", "des messages gentils, espacés"]), t)
      check("plus de phrase sur la pub, nulle part", "Jamais de pub" not in t and await J("!document.documentElement.outerHTML.includes('Jamais de ' + 'pub ni')")); await shot("13-notifications")
      await click("[data-act=ntProf][data-v=coach]"); check("Coach", await J("notifCfg().prof") == "coach")
      # 7. Apparence, langue
      await go("apparence"); await click(row("theme") + " .rgl"); await shot("16-apparence"); await click("[data-act=rglPick][data-id=theme][data-v=sombre]"); check("Sombre tout de suite", await J("document.documentElement.classList.contains('dark')")); await click(".rgundo button"); check("Annuler rend le clair", await J("[themePref(), document.documentElement.classList.contains('dark')]") == ["clair", False])
      await click(row("inv3d") + " [role=switch]"); check("Inverser la rotation", await J("localStorage.getItem('muscu_inv3d')") == "1")
      await go("langue"); await shot("17-langue"); await click(row("uw") + " .rgl"); await click("[data-act=rglPick][data-id=uw][data-v=lb]"); check("charges en livres", await J("[uW(), uB()]") == ["lb", "kg"]); await go("seance"); await click(row("barres") + " .rgl"); check("livres : barre 45 lb, disque 2,5 lb", "45" in await txt(".rglsub") and "2,5 lb" in await txt(".rglsub"), await txt(".rglsub")); await A("setProfileKeys({ uW: 'kg' })")
      await go("langue"); await click(row("lang") + " .rgl"); check("la langue s'ouvre", await pg.locator(".sheet .langopt").count() >= 7); await A("closeSheet()")
      # 8. Nutrition : mêmes réglages, mêmes calculs
      await go("nutrition"); await shot("07-nutrition"); k0 = await J("targets().kcal"); await click(row("kcal") + " .rgl"); await click("[data-act=rglPick][data-id=kcal][data-v=moi]"); check("Je choisis : part du chiffre actuel", abs(await J("targets().kcal") - k0) <= 5)
      await pg.fill("[data-num=kcal]", "2400"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(200); check("2 400 kcal", await J("targets().kcal") == 2400); await click("[data-act=rglPick][data-id=kcal][data-v=auto]"); check("Auto : le calcul d'avant", await J("targets().kcal") == k0)
      await click(row("prot") + " .rgl"); await pg.fill("[data-num=prot]", "2,2"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(200); check("protéines 2,2 g par kilo", await J("profile().protPerKg") == 2.2)
      await click(row("lip") + " .rgl"); await pg.fill("[data-num=lip]", "50"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(200); check("un chiffre impossible n'est pas gardé", await J("profile().fatPerKg") == p0.get("fatPerKg", 0.9), await J("profile().fatPerKg"))
      await click(row("ecart") + " .rgl"); await click("[data-act=rglPick][data-id=ecart][data-v='15']"); check("écart 15 %", await J("nutCfg().pct") == 15); await click(row("cycle") + " [role=switch]"); check("manger plus les jours de sport : coupé", await J("nutCfg().on") is False and await pg.locator(row("ecart")).count() == 0); await click(row("cycle") + " [role=switch]")
      await click(row("pays") + " .rgl"); await click("[data-act=rglPick][data-id=pays] >> nth=1"); check("pays des aliments", await J("alCountry() === AL_PAYS[1][0]"))
      await go("semaine"); await shot("09-semaine"); await pg.select_option("[data-sel=wk0]", "repos"); await pg.wait_for_timeout(120); check("semaine type : lundi repos", await J("nutCfg().plan[0]") == "repos"); await pg.select_option("[data-sel=wk0]", ""); await pg.wait_for_timeout(120); check("tout sur Auto : plus de semaine écrite", await J("nutCfg().plan") is None)
      # 9. Compte, aide, nouveautés
      await go("compte"); t = await txt(); check("Compte : données", all(x in t for x in ["Sauvegarder", "Restaurer", "Tableau pour Excel", "Récupérer mon historique", "Santé"]), t); await shot("18-compte")
      check("les anciennes actions sont là", await J("['donSave','donRestore','donCsv','recupGo'].every(a => document.querySelector(`[data-act=${a}]`))"))
      if os.environ.get("PWA"): check("en ligne : connexion, clés des photos", await pg.locator("[data-act=login]").count() == 1 and await pg.locator(row("cles")).count() == 1)
      await go("aide"); t = await txt(); check("Aide", all(x in t for x in ["Questions fréquentes", "Installer sur l'iPhone", "Version"]), t); await shot("19-aide"); await click(row("faq") + " .rgl"); check("les questions s'ouvrent", await pg.locator(".rglrow").count() >= 5); await go("news"); check("Nouveautés", len(await txt()) > 200)
      # 10. Objectif, infos, entraînement
      await go("objectif"); await shot("20-objectif"); await click("[data-act=rgGoal][data-v=seche]"); check("Objectif : sèche", await J("profile().goal") == "seche"); await click(".rgundo button"); check("annulé", await J("Store.get('profile').goal ?? null") == p0.get("goal"))
      await go("infos"); await shot("21-infos"); await click(row("age") + " .rgl"); await pg.fill("[data-num=age]", "40"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(200); check("âge", await J("profile().age") == 40); await click(row("sexe") + " .rgl"); await click("[data-act=rglPick][data-id=sexe][data-v=f]"); check("sexe", await J("profile().sex") == "f"); await click(row("activite") + " .rgl"); await click("[data-act=rglPick][data-id=activite][data-v='1.7']"); check("activité", await J("+profile().activity") == 1.7)
      await go("entrainement"); await shot("22-entrainement"); await click(row("level") + " .rgl"); await click(".sheet [data-act=mspPick][data-v='2']"); check("niveau", await J("profile().level") == 2)
      # 11. les anciens chemins mènent au bon endroit
      for old, page in (("rmuscu", "seance"), ("sons", "sons"), ("notifs", "notifs"), ("unites", "langue")):
        await A(f"ACT.tab({{ dataset: {{ v: '{old}' }} }})"); check(f"ancien écran « {old} »", await J("[S.tab, S.rgP]") == ["reglages", page], await J("[S.tab, S.rgP]"))
      await A("ACT.tab({ dataset: { v: 'profile' } }); S.rgB = []; rgGo('notifs')"); await click("[data-act=ntFold]") if await pg.locator("[data-v=rappel]").count() == 0 else None; await click("[data-act=tab][data-v=rappel]"); await click("[data-act=tab][data-v=notifs]"); check("Rappel de séance › retour à Notifications", await J("S.rgP") == "notifs")
      await click("[data-act=rglBack]"); check("puis au Profil, sans tourner en rond", await J("S.tab") == "profile", await J("[S.tab, S.rgP, S.rgB]"))
      p1 = await J("Store.get('profile')"); check("aucun champ du profil perdu", all(k in p1 for k in p0), [k for k in p0 if k not in p1])
      # 12. bords : petit écran, grand texte allemand
      await pg.set_viewport_size({"width": 320, "height": 640})
      over = []
      for page in await J("Object.keys(RG_PAGES)"):
        await go(page)
        if await J("document.documentElement.scrollWidth > innerWidth + 1"): over.append(page)
      check("320 px : rien ne déborde", not over, over)
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]

asyncio.run(main())
