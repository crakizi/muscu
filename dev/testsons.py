# Sons et vibrations, Notifications, voix du coach (Q62, décidé par Vuthy le 19/12) : dev/src/sons.js.
# Lancer depuis dev/ après `python3 build.py --local` : PORT=8817 python3 testsons.py
# Captures (390 × 844, clair et sombre) : SHOTS=/chemin/ python3 testsons.py (par défaut dev/shots/sons/)
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8817"))
SH = os.environ.get("SHOTS") or f"{D}/shots/sons/"; SH = SH.rstrip("/") + "/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# espions : sons joués, voix, vibrations, notifications du navigateur (aucun vrai son pendant le test)
SPY = """window.__snd = []; window.__say = []; window.__vib = []; window.__ntf = [];
sndPlay = (n) => { __snd.push(n); }; sndSay = (t) => { __say.push(t); };
navigator.vibrate = (p) => { __vib.push(p); return true; };
window.Notification = function (t, o) { __ntf.push([t, (o || {}).body]); this.close = () => {}; }; Notification.permission = 'granted'; Notification.requestPermission = () => Promise.resolve('granted');"""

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
        except Exception as e: return f"ERREUR {str(e)[:220]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def click(sel, wait=250): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def shot(name): await pg.screenshot(path=SH + name + ".png")
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()")
      # un ancien réglage déjà enregistré (vibration seule, son du record coupé) : il doit être gardé tel quel
      await A("setProfileKeys({ restAlert: 'vibr', recSnd: false })")
      await pg.reload(); await pg.wait_for_timeout(600); await A(SPY)
      p0 = await J("Store.get('profile')")

      # ---- valeurs de départ et réglages déjà enregistrés ----
      c = await J("sndCfg()")
      check("départ : décompte et voix éteints, son de série éteint, vibration de série et des boutons allumées, son Classique, volume Moyen",
            [c["count"], c["voice"], c["setSnd"], c["setVib"], c["btnVib"], c["sound"], c["vol"], c["off"]] == [False, False, False, True, True, "classique", "moyen", False], c)
      check("réglages déjà enregistrés gardés (vibration seule, son du record coupé)", [c["alert"], c["recSnd"], c["recVib"]] == ["vibr", False, True], c)
      n = await J("notifCfg()")
      check("notifications : Normal au départ (fin du repos + relance), rappel éteint, rien de coupé", [n["prof"], n["sel"], n["off"]] == ["normal", {"rest": True, "relance": True, "rappel": False}, False], n)

      # ---- Profil › Réglages ----
      await A("ACT.tab({ dataset: { v: 'profile' } })")
      t = await pg.inner_text("#app")
      check("Profil : case Réglages avec « Notifications » puis « Sons et vibrations » juste dessous", "Réglages" in t and 0 <= t.find("Notifications") < t.find("Sons et vibrations"), t[t.find("Réglages"):t.find("Réglages") + 80])
      check("Profil : Notifications affiche « Normal › »", "Normal ›" in t)
      await click("[data-act=sndGo][data-v=profile]")
      t = await pg.inner_text("#app")
      check("Sons et vibrations : catégories Séance, Nutrition et cuisine (bientôt), Général", all(x in t for x in ["SÉANCE · FIN DU REPOS", "QUAND JE COCHE UNE SÉRIE", "RECORD BATTU", "NUTRITION ET CUISINE", "BIENTÔT", "GÉNÉRAL", "Vibration des boutons"]), t[:400])
      check("Séance : fin du repos, son, volume, décompte 5-4-3-2-1, voix", all(x in t for x in ["Fin du repos", "Son", "Volume", "Décompte 5-4-3-2-1", "Voix"]))
      check("Nutrition et cuisine : titre seul, aucun réglage codé", await J("(() => { const h = [...document.querySelectorAll('.hsec')].find(x => /Nutrition/.test(x.textContent)); return h.nextElementSibling.classList.contains('hsec'); })()") is True)
      check("« Couper tous les sons et vibrations » tout en bas, petit et gris", await J("(() => { const b = document.querySelector('[data-act=sndAllOff]'); return !!b && b === document.querySelector('#app').lastElementChild && getComputedStyle(b).fontSize; })()") == "13px")
      check("aucune ligne « bips à 10 s et 5 s » (remplacés par le décompte)", "10 s" not in t)
      await shot("web_1_sons_clair")

      # ---- décompte 5-4-3-2-1 ----
      await click("[data-act=rmAlert][data-v=son]")
      await click("[data-act=sndTog][data-k=restCount]", 400)
      check("décompte allumé (et enregistré dans le profil)", await J("profile().restCount") is True)
      check("décompte : aperçu 5 4 3 2 1 ▶ dans la ligne", await pg.locator(".sndcd span").count() == 5)
      await pg.wait_for_timeout(5300)
      check("décompte allumé : on l'entend une fois tout de suite (5 bips puis le son de fin)", await J("__snd") == ["tick"] * 5 + ["classique"], await J("__snd"))
      await A("__snd.length = 0; __vib.length = 0")
      await A("restStart('squat'); REST.end = Date.now() + 5600; REST.total = 90; restTick()")
      await pg.wait_for_timeout(900)
      check("décompte : chiffre en grand dans la barre de repos", await J("(() => { const e = document.querySelector('#restBar .restcd'); return e ? [e.textContent, parseInt(getComputedStyle(e).fontSize)] : null; })()") == ["5", 44], await J("document.querySelector('#restBar b').outerHTML"))
      await pg.screenshot(path=SH + "web_3_decompte_clair.png", clip={"x": 0, "y": 600, "width": 390, "height": 244})
      await pg.wait_for_timeout(5600)
      s = await J("__snd")
      check("décompte : un bip par seconde (5), puis le son de fin différent", s == ["tick"] * 5 + ["classique"], s)
      check("décompte : une petite vibration à chaque bip, puis celle de la fin", await J("__vib") == [40] * 5 + [[200, 100, 200]], await J("__vib"))
      await A("restStop()")

      # ---- son choisi, voix ----
      await pg.select_option("select[data-input=sndSound]", "gong"); await pg.wait_for_timeout(200)
      check("son de fin : « Gong doux » choisi, écouté tout de suite", await J("[profile().restSound, __snd.slice(-1)[0]]") == ["gong", "gong"])
      await pg.select_option("select[data-input=sndVol]", "faible"); await pg.wait_for_timeout(200)
      check("volume : Faible (jamais au maximum, même Fort)", await J("[profile().restVol, sndVol(sndCfg()), sndVol({ vol: 'fort' }) < 1]") == ["faible", 0.35, True])
      await click("[data-act=sndTog][data-k=voice]", 400)
      check("voix allumée (et marquée comme déjà proposée)", await J("[profile().voice, profile().voiceAsked]") == [True, True])
      await A("__snd.length = 0; __say.length = 0; liveW0 = null")
      await A("restStart('squat'); REST.end = Date.now() + 2300; REST.total = 90; restTick()")
      await pg.wait_for_timeout(3400)
      sy = await J("__say")
      check("voix : elle compte le décompte (2, 1) puis annonce la fin", sy[:2] == ["2", "1"] and sy[-1].startswith("Repos fini"), sy)
      check("voix : pas de bip du décompte quand elle compte ; le son de fin reste", await J("__snd") == ["gong"], await J("__snd"))
      await A("restStop()")

      # ---- vibration seule : aucun son, aucune voix ----
      await click("[data-act=rmAlert][data-v=vibr]")
      await A("__snd.length = 0; __say.length = 0; __vib.length = 0; restStart('squat'); REST.end = Date.now() + 1200; REST.total = 90; restTick()")
      await pg.wait_for_timeout(2300)
      check("vibration seule : vibrations, aucun son ni voix", await J("[__snd.length, __say.length, __vib.length > 0]") == [0, 0, True])
      await A("restStop()"); await click("[data-act=rmAlert][data-v=son]")

      # ---- série cochée ----
      await A("__snd.length = 0; __vib.length = 0; sndSetDone()")
      check("série cochée : vibration seule au départ", await J("[__snd, __vib]") == [[], [30]])
      await click("[data-act=sndTog][data-k=setSnd]")
      await A("__snd.length = 0; __vib.length = 0; sndSetDone()")
      check("série cochée : son allumé → petit son + vibration", await J("[__snd, __vib]") == [["coche"], [30]])

      # ---- couper tous les sons et vibrations ----
      await click("[data-act=sndAllOff]")
      t = await pg.inner_text("#app")
      check("tout coupé : bandeau « coupés » + « Remettre », le reste grisé", "Tous les sons et vibrations sont coupés" in t and await pg.locator(".snddim").count() == 1)
      await A("__snd.length = 0; __say.length = 0; __vib.length = 0; sndSetDone(); restBeep(); sndCountTick(3)")
      check("tout coupé : plus aucun son, voix ni vibration", await J("[__snd.length, __say.length, __vib.length]") == [0, 0, 0])
      check("tout coupé : les réglages sont gardés en dessous (décompte, voix, gong)", await J("[profile().restCount, profile().voice, profile().restSound]") == [True, True, "gong"])
      await click("[data-act=sndAllOn]")
      check("« Remettre » : tout revient comme avant", await J("[sndCfg().off, sndCfg().count, sndCfg().voice]") == [False, True, True])

      # ---- Réglages muscu › « Sons de la séance › » ----
      await A("ACT.tab({ dataset: { v: 'rmuscu' } })")
      t = await pg.inner_text("#app")
      check("Réglages muscu : « Sons de la séance › », plus de lignes de son en double", "Sons de la séance ›" in t and "Son du record" not in t and "Vibr. seule" not in t)
      await click("[data-act=sndGo][data-v=rmuscu]")
      check("« Sons de la séance › » ouvre Sons et vibrations ; « ‹ » revient à Réglages muscu", await J("[S.tab, document.querySelector('.amback').dataset.v]") == ["sons", "rmuscu"])

      # ---- Notifications ----
      await A("ACT.tab({ dataset: { v: 'notifs' } })")
      t = await pg.inner_text("#app")
      check("Notifications : 3 profils, Normal coché", all(x in t for x in ["Discret", "Normal", "Coach"]) and await J("document.querySelector('.ntcard.on').dataset.v") == "normal")
      check("profils : les textes ne citent que ce qui marche", "seulement la fin du repos" in t and "relance après 1 semaine" in t and "rappels de séance" in t and "pesée" not in t and "records" not in t)
      check("« Personnaliser » replié au départ ; « Jamais de pub » ; lien Sons et vibrations", "Personnaliser chaque notification" in t and "Rappel de séance" not in t and "Jamais de pub ni de promo" in t and await pg.locator("[data-act=sndGo][data-v=notifs]").count() == 1)
      await shot("web_4_notifications_clair")
      await click("[data-act=ntProf][data-v=coach]")
      check("Coach : fin du repos, relance et rappels", await J("[profile().notifProfile, notifCfg().sel]") == ["coach", {"rest": True, "relance": True, "rappel": True}])
      await click("[data-act=ntFold]")
      t = await pg.inner_text("#app")
      check("Personnaliser : Pendant la séance, Rappels, Nutrition et cuisine (bientôt, sans réglage)", all(x in t for x in ["PENDANT LA SÉANCE", "Fin du repos", "RAPPELS", "Rappel de séance ›", "Relance après 1 semaine sans séance", "NUTRITION ET CUISINE"]) and await pg.locator("[data-act=ntTog]").count() == 3)
      await click("[data-act=ntTog][data-k=relance]")
      check("une ligne changée à la main → « Personnalisé »", await J("[profile().notifProfile, notifCfg().sel.relance, document.querySelectorAll('.ntcard.on').length]") == ["perso", False, 0])
      await click("[data-act=ntTog][data-k=relance]")
      check("revenue exactement sur Coach → Coach recoché", await J("profile().notifProfile") == "coach")
      await click("[data-act=ntProf][data-v=normal]"); await click("[data-act=ntFold]")
      # couper toutes les notifications : confirmation exacte
      await click("[data-act=ntAllOff]", 400)
      st = await pg.inner_text("#sheet")
      check("« Couper toutes les notifications » : confirmation exacte", "Tu ne recevras plus rien, même la fin du repos. Couper ?" in st and "Couper" in st and "Annuler" in st, st)
      await shot("web_5_couper_notifications_clair")
      await click("#sheet [data-act=closeSheet]")
      check("« Annuler » : rien n'est coupé", await J("notifCfg().off") is False)
      await click("[data-act=ntAllOff]", 400); await click("[data-act=ntCutYes]")
      check("« Couper » : toutes coupées, bandeau + « Remettre », profil gardé", await J("[notifCfg().off, notifOn('rest'), notifCfg().prof]") == [True, False, "normal"] and "Toutes les notifications sont coupées" in await pg.inner_text("#app"))
      # fin du repos, page cachée : notification du navigateur seulement si permis
      await A("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); __ntf.length = 0; restBeep()")
      check("coupées : pas de notification à la fin du repos", await J("__ntf.length") == 0)
      await click("[data-act=ntAllOn]")
      await A("__ntf.length = 0; restBeep()")
      check("Normal, page cachée : notification « Repos terminé »", await J("__ntf") == [["Repos terminé", "C'est reparti pour la série suivante 💪"]])
      await A("Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); __ntf.length = 0; restBeep()")
      check("page visible : pas de notification (le son suffit)", await J("__ntf.length") == 0)

      # ---- Rappel de séance ----
      await A("ACT.tab({ dataset: { v: 'rappel' } })")
      t = await pg.inner_text("#app")
      check("Rappel de séance : aperçu du message, 2 façons, 7 jours, « pas de rappel si déjà faite »", all(x in t for x in ["Le message", "Les jours de mon programme", "Je choisis", "Lundi", "Dimanche", "Pas de rappel si tu as déjà fait ta séance"]))
      await click("[data-act=rpMode][data-v=choix]"); await click("[data-act=rpDay][data-i='0']")
      await pg.select_option("select[data-input=rpH][data-i='0']", "07:30"); await pg.wait_for_timeout(200)
      check("Je choisis : lundi 07:30 enregistré", await J("[notifCfg().rappel.mode, notifCfg().rappel.days[0]]") == ["choix", {"on": True, "h": "07:30"}])
      d = await J("notifData()")
      check("notifData (pour l'iPhone) : réglages, jours du programme, dernière séance", sorted(d.keys()) == ["doneToday", "frigo", "last", "next", "off", "prog", "rappel", "sel", "today"] and len(d["prog"]) == 7 and d["last"] > 0, sorted(d.keys()))

      # ---- voix proposée une seule fois à la fin d'une séance ----
      await A("setProfileKeys({ voice: false, voiceAsked: false })")
      check("voix jamais proposée + une séance finie → à proposer", await J("voiceDue()") is True)
      await A("S.tab = 'workout'; render(); ACT.startW({ dataset: { v: Object.keys(program())[0] } })"); await pg.wait_for_timeout(300)
      await A("ACT.finishW()"); await pg.wait_for_timeout(3200)
      st = await pg.inner_text("#sheet")
      check("fin de séance : « Tu veux que l'appli te parle pendant le repos ? » Oui, essayer / Non merci", all(x in st for x in ["Tu veux que l'appli te parle pendant le repos ?", "Oui, essayer", "Non merci"]), st[:200])
      await shot("web_6_voix_clair")
      await click("[data-act=voxNo]")
      check("« Non merci » : voix éteinte, plus jamais proposée", await J("[profile().voice, profile().voiceAsked, voiceDue()]") == [False, True, False])
      await A("setProfileKeys({ voiceAsked: false }); openSheet(voiceSheet)"); await click("[data-act=voxYes]")
      check("« Oui, essayer » : voix allumée", await J("[profile().voice, profile().voiceAsked]") == [True, True])

      # ---- données : seulement des champs ajoutés ----
      p1 = await J("Store.get('profile')")
      check("profil : seulement des champs ajoutés, rien d'effacé", all(p1.get(k) == v for k, v in p0.items() if k not in ("restAlert",)), [k for k, v in p0.items() if p1.get(k) != v])

      # ---- captures en sombre ----
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); ACT.tab({ dataset: { v: 'profile' } })"); await A(SPY)
      await click("[data-act=sndGo][data-v=profile]"); await shot("web_1_sons_sombre")
      await A("restStart('squat'); REST.end = Date.now() + 4600; REST.total = 90; restTick()"); await pg.wait_for_timeout(500)
      await pg.screenshot(path=SH + "web_3_decompte_sombre.png", clip={"x": 0, "y": 600, "width": 390, "height": 244}); await A("restStop()")
      await A("ACT.tab({ dataset: { v: 'notifs' } })"); await shot("web_4_notifications_sombre")
      await click("[data-act=ntAllOff]", 400); await shot("web_5_couper_notifications_sombre"); await click("#sheet [data-act=closeSheet]")
      await A("openSheet(voiceSheet)"); await pg.wait_for_timeout(300); await shot("web_6_voix_sombre"); await A("closeSheet()")
      await A("ACT.tab({ dataset: { v: 'profile' } })"); await shot("web_0_profil_reglages_sombre")
      check("aucune erreur JS", not errs, errs[:3])
      try: await asyncio.wait_for(b.close(), 15) # Chrome ne finit pas toujours de se fermer (rapport de plantage) : sans effet sur le résultat
      except Exception: # Playwright attendrait encore Chrome en sortant : bilan, puis on quitte
        srv.terminate(); print("(Chrome ne s'est pas fermé tout seul : sans effet sur le résultat)")
        print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)", *[f"  - {x}" for x in RES["bad"]], sep="\n", flush=True); os._exit(1 if RES["bad"] else 0)
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]

asyncio.run(main())
