# Séance ratée (04/12, demande de la Coordination pour l'Accueil « C revue », spec docs/superpowers/specs/2026-12-04-accueil-c-revue-design.md §7)
# 1. progs.js : « Passer » la prochaine séance (progSkipNext, progUnskip, progSkipInfo) ;
# 2. champ « Date » de la séance en cours : changer le jour ne supprime plus la séance et ne gonfle plus sa durée ;
# 3. Progrès › Séances : « ＋ Noter une séance passée » (choisir le jour et la séance → la séance s'ouvre à cette date).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testpasser.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8841")); SH = f"{D}/shots/passer/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

async def web_part():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:220]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def txt(sel="#app"): return await pg.inner_text(sel) if await pg.locator(sel).count() else ""
      async def click(sel, wait=250): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def shot(n): await pg.evaluate("document.querySelectorAll('.toast').forEach(x => x.remove())"); await pg.screenshot(path=SH + n)  # sans message d'une étape d'avant
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400); await pg.add_init_script("window.addEventListener('load', () => { try { if (!sndCfg().voiceAsked) setSndKeys({ voiceAsked: true }); } catch (e) {} })"); await pg.reload(); await pg.wait_for_timeout(300)  # la question de la voix (une seule fois, fin de séance) est hors sujet ici
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(600)
      has = await J("['progSkipNext', 'progUnskip', 'progSkipInfo'].map(f => typeof window[f])")
      check("les 3 fonctions du contrat existent (noms exacts)", has == ["function"] * 3, has)
      # une séance terminée du programme : la prochaine (ou une autre) avec une série, finie sans garder de changement
      async def do(n): await A(f"ACT.startW({{ dataset: {{ v: {json.dumps(n)} }} }}); updW(w => {{ w.ex[0].sets.push({{ w: 40, r: 8, rir: 2, wu: false, t: Date.now() }}); }}); finishLive(false)")
      keys0 = await J("Store.ids('').filter(k => !k.startsWith('w-')).sort()")
      hb = await J("progActivate('cat:hb4')"); await A("render()")
      names = await J("Object.keys(progCur())")
      check("programme Haut / Bas activé (4 séances dans l'ordre)", names == ["Haut A", "Bas A", "Haut B", "Bas B"], names)

      if has == ["function"] * 3:
        # ===== 1. « Passer » =====
        doc0 = await J("Store.get('program')")
        check("au départ : rien de passé, prochaine = Haut A", await J("progSkipInfo()") is None and await J("progNext().name") == "Haut A")
        check("lire ne rien écrit (pas de clé « skips » créée)", await J("Store.get('program')") == doc0)
        r = await J("progSkipNext()"); t0 = await J("Date.now()")
        check("Passer : renvoie { name: séance passée, next: nouvelle prochaine }", r == {"name": "Haut A", "next": "Bas A"}, r)
        check("Passer : progNext() donne la séance d'après", await J("progNext().name") == "Bas A")
        info = await J("progSkipInfo()")
        check("progSkipInfo() → { name, at } en millisecondes", isinstance(info, dict) and info.get("name") == "Haut A" and isinstance(info.get("at"), (int, float)) and abs(info["at"] - t0) < 5000, info)
        await A("ACT.tab({ dataset: { v: 'workout' } })")
        check("onglet Séance : la carte propose la séance d'après", await J("document.querySelector('.phero .pname') && document.querySelector('.phero .pname').textContent") == "Bas A")
        await shot("01-seance-apres-passer.png")
        check("Passer une 2e fois : la suivante encore", await J("progSkipNext()") == {"name": "Bas A", "next": "Haut B"} and await J("progNext().name") == "Haut B")
        check("Annuler : revient d'un cran (le dernier « Passer » seulement)", await J("progUnskip()") is True and await J("progNext().name") == "Bas A" and (await J("progSkipInfo()") or {}).get("name") == "Haut A")
        check("Annuler encore : plus rien de passé", await J("progUnskip()") is True and await J("progNext().name") == "Haut A" and await J("progSkipInfo()") is None)
        check("Annuler sans « Passer » en vigueur → false", await J("progUnskip()") is False)
        # une séance faite après le « Passer » reprend l'ordre normal (après la dernière faite)
        await J("progSkipNext()"); await do("Bas A")
        check("séance faite après « Passer » : plus de « Passer » en vigueur", await J("progSkipInfo()") is None and await J("progUnskip()") is False)
        check("séance faite après « Passer » : l'ordre reprend après la dernière faite", await J("progNext().name") == "Haut B")
        await J("progSkipNext()"); await do("Haut A")  # une autre séance que la prochaine (« Changer de séance »)
        check("autre séance faite après « Passer » : l'ordre reprend après elle", await J("progSkipInfo()") is None and await J("progNext().name") == "Bas A")
        # rien n'est écrit pendant une séance en cours
        await A("ACT.startW({ dataset: { v: 'Bas A' } })"); d1 = await J("Store.get('program')")
        check("séance en cours : Passer → null, rien d'écrit", await J("progSkipNext()") is None and await J("Store.get('program')") == d1)
        check("séance en cours : Annuler → false", await J("progUnskip()") is False)
        await A("Store.del(liveWorkout()._id); restStop()")
        # relecture : « Modifier le programme » d'un programme du catalogue (il devient « ma version », nouvel identifiant) garde le « Passer »
        r = await J("progSkipNext()")
        await A("progEditStart(progActiveId()); S.pe.sessions['Haut B'].ex = S.pe.sessions['Haut B'].ex.concat(['face_pull']); ACT.peSave()")
        hb = await J("progActiveId()")
        check("relecture : « Modifier » (ma version) garde le « Passer »", hb.startswith("p_") and (await J("progSkipInfo()") or {}).get("name") == r["name"] and await J("progNext().name") == r["next"], hb)
        # jours fixes : la séance dépend du jour de la semaine, rien à passer ; les activer efface les « Passer »
        await A("progEditStart(progActiveId()); S.pe.adv.fixed = true; S.pe.adv.fdays = { 'Haut A': [0], 'Bas A': [2] }; ACT.peSave()")
        check("jours fixes : Passer → null et aucun « Passer » en vigueur", await J("progSkipNext()") is None and await J("progSkipInfo()") is None)
        await A("progEditStart(progActiveId()); S.pe.adv.fixed = false; S.pe.adv.fdays = {}; ACT.peSave()")
        check("relecture : repasser « dans l'ordre » ne fait pas revenir un ancien « Passer »", await J("progSkipInfo()") is None and await J("progNext().name") == r["name"])
        # relecture : jamais d'écriture pendant la 1re synchro de ce lancement, en ligne (sinon la copie de cet appareil écraserait un
        # programme modifié sur un autre appareil). Relecture 2 (05/12) : hors ligne ou synchro en échec, on écrit (comme « Modifier ») ;
        # pendant une synchro suivante, on écrit et le programme repart à la fin de la synchro (« Annuler » juste après « Passer »)
        d2 = await J("Store.get('program')")
        check("relecture : compte en ligne, 1re synchro en cours → Passer = null, rien d'écrit", await J("(() => { const m = Store.mode, l = Store.lastSync; Store.mode = 'cloud'; Store.lastSync = null; Store.syncing = true; const x = progSkipNext(); Store.syncing = false; Store.mode = m; Store.lastSync = l; return x; })()") is None and await J("Store.get('program')") == d2)
        check("relecture : compte en ligne pas encore synchronisé → Passer = null", await J("(() => { const m = Store.mode, l = Store.lastSync; Store.mode = 'cloud'; Store.lastSync = null; const x = progSkipNext(); Store.mode = m; Store.lastSync = l; return x; })()") is None and await J("Store.get('program')") == d2)
        check("relecture : compte en ligne synchronisé → Passer marche", await J("(() => { const m = Store.mode, l = Store.lastSync; Store.mode = 'cloud'; Store.lastSync = Date.now(); const x = progSkipNext(); Store.mode = m; Store.lastSync = l; return x; })()") is not None)
        await J("progUnskip()")
        check("relecture 2 : compte sans réseau (salle en sous-sol) → Passer marche", isinstance(await J("(() => { const m = Store.mode, l = Store.lastSync; Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); Store.mode = 'cloud'; Store.lastSync = null; const x = progSkipNext(); delete navigator.onLine; Store.mode = m; Store.lastSync = l; return x; })()"), dict))
        check("relecture 2 : compte sans réseau → Annuler marche", await J("(() => { const m = Store.mode, l = Store.lastSync; Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); Store.mode = 'cloud'; Store.lastSync = null; const x = progUnskip(); delete navigator.onLine; Store.mode = m; Store.lastSync = l; return x; })()") is True)
        check("relecture 2 : synchro en échec au lancement → Passer marche", isinstance(await J("(() => { const m = Store.mode, l = Store.lastSync, e = Store.syncErr; Store.mode = 'cloud'; Store.lastSync = null; Store.syncErr = 'erreur réseau'; const x = progSkipNext(); Store.mode = m; Store.lastSync = l; Store.syncErr = e; return x; })()"), dict))
        await J("progUnskip()")
        check("relecture 2 : synchro suivante en cours → Passer marche", isinstance(await J("(() => { const m = Store.mode, l = Store.lastSync; Store.mode = 'cloud'; Store.lastSync = Date.now(); Store.syncing = true; const x = progSkipNext(); window._s0 = Store.set; window._re = 0; Store.set = function (id) { if (id === 'program') window._re++; return window._s0.apply(this, arguments); }; Store.syncing = false; Store.mode = m; Store.lastSync = l; return x; })()"), dict) and await J("window._re") == 0)
        await pg.wait_for_timeout(700)
        check("relecture 2 : … et le programme repart à la fin de la synchro (écrit une 2e fois)", await J("(() => { const n = window._re; Store.set = window._s0; return n; })()") == 1)
        check("relecture 2 : version claude.ai (pas de 1re synchro) avec un compte → Passer marche", isinstance(await J("(() => { const m = Store.mode; delete Store.lastSync; Store.mode = 'cloud'; const x = progSkipNext(); Store.mode = m; return x; })()"), dict))
        await J("progUnskip()")
        check("relecture 2 : « Annuler » pendant la synchro qui suit « Passer » → true", await J("(() => { const m = Store.mode, l = Store.lastSync; Store.mode = 'cloud'; Store.lastSync = Date.now(); Store.syncing = true; const x = progUnskip(); Store.syncing = false; Store.mode = m; Store.lastSync = l; return x; })()") is True and await J("progSkipInfo()") is None)
        while await J("progUnskip()"): pass
        # changer de programme efface les « Passer » (ils ne reviennent pas des semaines plus tard)
        await J("progSkipNext()"); await A("progActivate('mine')"); await A(f"progActivate({json.dumps(hb)})")
        check("changer de programme puis revenir : plus de « Passer »", await J("progSkipInfo()") is None and await J("progNext().name") == "Bas A")
        # programme d'une seule séance : rien à passer
        await A("progCreate('Une seule', { Solo: { ex: ['squat'] } }, true)")
        check("programme d'une seule séance : Passer → null", await J("progSkipNext()") is None)
        await A(f"progActivate({json.dumps(hb)})")
        # anciennes données ou données abîmées : rien ne casse
        await A("const d = clone(Store.get('program')); d.skips = 'abîmé'; Store.set('program', d)")
        check("données abîmées : progNext marche, rien de passé", await J("progNext().name") == "Bas A" and await J("progSkipInfo()") is None)
        check("données abîmées : Passer remplace proprement", await J("progSkipNext()") == {"name": "Bas A", "next": "Haut B"})
        while await J("progUnskip()"): pass
        keys1 = await J("Store.ids('').filter(k => !k.startsWith('w-')).sort()")
        check("aucune clé du Store créée, renommée ou supprimée (seul le document program change)", keys1 == keys0, sorted(set(keys1) ^ set(keys0)))

      # ===== 2. champ « Date » de la séance en cours (le mécanisme réutilisé par « Noter une séance passée ») =====
      k2 = await J("addDays(todayKey(), -2)")
      # écran de séance du 17/12 (pareil que l'iPhone) : la case « Date » est rangée dans le menu du titre « Nom ▾ › Changer la date »
      # (même mécanisme : sxMoveDay) ; le test passe par ce menu au lieu de l'ancienne case #wDate
      async def set_date(k):
        await pg.click("#app .svtitle"); await pg.wait_for_timeout(200)
        await pg.click("#sheet [data-act=svDate]"); await pg.wait_for_timeout(200)
        await pg.evaluate(f"document.getElementById('svDay').value = {json.dumps(k)}")
        await pg.click("#sheet [data-act=svDateOk]"); await pg.wait_for_timeout(300)
      await A("ACT.tab({ dataset: { v: 'workout' } }); ACT.startW({ dataset: { v: 'Haut B' } }); render()"); await pg.wait_for_timeout(200)
      await set_date(k2)
      check("Date changée avant la 1re série : la séance n'est pas supprimée", await J("!!liveWorkout()"))
      check("Date changée : le jour de la séance suit", await J("liveWorkout() && dateKey(new Date(liveWorkout().start))") == k2)
      check("Date changée : la durée ne saute pas de 2 jours", (await J("liveWorkout() ? wDurMs(liveWorkout()) : 1e12")) < 5 * 60000, await J("liveWorkout() && wDurMs(liveWorkout())"))
      check("Date changée : pas de fermeture automatique (5 h comptées depuis maintenant)", await J("autoCloseCheck()") is False and await J("!!liveWorkout()"))
      check("Date changée : pas de « Pause depuis… » proposée", await J("liveWorkout() && sxPauseAsk(liveWorkout(), Date.now(), 15)") is None)
      await A("updW(w => { w.ex[0].sets.push({ w: 40, r: 8, rir: 2, wu: false, t: Date.now() }); }); render()"); await pg.wait_for_timeout(150)
      await set_date(await J("addDays(todayKey(), -3)"))
      check("Date changée après une série : la séance reste en cours, la série reste", await J("!!liveWorkout() && liveWorkout().ex[0].sets.length === 1"))
      await set_date(await J("todayKey()"))
      check("Date remise à aujourd'hui : le jour revient, la durée reste petite", await J("dateKey(new Date(liveWorkout().start))") == await J("todayKey()") and (await J("wDurMs(liveWorkout())")) < 5 * 60000)
      await set_date(k2); await A("finishLive(false)")
      wd = await J(f"workouts().find(w => !w.live && dateKey(new Date(w.start)) === {json.dumps(k2)} && w.name === 'Haut B')")
      check("séance finie à une autre date : rangée ce jour-là, durée normale", isinstance(wd, dict) and (await J(f"sxDurMs(Store.get({json.dumps((wd or {}).get('_id'))}), Store.get({json.dumps((wd or {}).get('_id'))}).end)")) < 10 * 60000)
      check("relecture : sa fin est ce jour-là aussi (récupération des muscles, décharge)", isinstance(wd, dict) and await J(f"dateKey(new Date(Store.get({json.dumps((wd or {}).get('_id'))}).end))") == k2)

      # ===== 3. Progrès › Séances : « ＋ Noter une séance passée » =====
      await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } }); S.progCal = false; render()"); await pg.wait_for_timeout(200)
      check("Progrès › Séances (liste) : bouton « ＋ Noter une séance passée »", "＋ Noter une séance passée" in await txt())
      await shot("02-seances-liste.png")
      await A("S.progCal = true; render()"); await pg.wait_for_timeout(150)
      check("Progrès › Séances (calendrier) : le bouton aussi", "＋ Noter une séance passée" in await txt())
      await A("S.progCal = false; render()"); await pg.wait_for_timeout(150)
      await click("[data-act=pastOpen]")
      sh = await txt("#sheet"); yk = await J("addDays(todayKey(), -1)"); tk = await J("todayKey()")
      check("la fenêtre s'ouvre : titre, jour, séances", "Noter une séance passée" in sh and all(n in sh for n in names), sh[:200])
      check("le jour proposé = hier, jamais après aujourd'hui", await J("document.getElementById('pastDay').value") == yk and await J("document.getElementById('pastDay').max") == tk)
      nx = await J("progNext().name")
      check("la prochaine séance du programme est signalée", await J(f"(() => {{ const b = [...document.querySelectorAll('#sheet [data-act=pastGo]')].find(x => x.dataset.v === {json.dumps(nx)}); return !!b && /prochaine/.test(b.textContent); }})()"))
      check("2 ou 3 actions au plus en plus des séances (jour + Annuler)", await J("document.querySelectorAll('#sheet button:not([data-act=pastGo])').length") <= 2)
      await shot("03-noter-fenetre.png")
      k3 = await J("addDays(todayKey(), -3)")
      await pg.evaluate(f"(() => {{ const el = document.getElementById('pastDay'); el.value = {json.dumps(k3)}; el.dispatchEvent(new Event('change', {{ bubbles: true }})); }})()")
      await A("render(); renderSheet()"); await pg.wait_for_timeout(150)
      check("relecture : le jour choisi tient quand l'écran se redessine", await J("document.getElementById('pastDay').value") == k3)
      est = await J("progSesMin('Bas B')")
      await click("#sheet [data-act=pastGo][data-v='Bas B']", 400)
      lw = await J("liveWorkout()")
      check("la séance s'ouvre dans l'onglet Séance, fenêtre fermée", await J("S.tab") == "workout" and await J("!!S.sheet") is False and isinstance(lw, dict) and lw.get("name") == "Bas B")
      # à l'écran : la pastille « 📅 jour ▾ » (seulement si ce n'est pas aujourd'hui) et la case du menu « Changer la date » disent ce jour-là
      pill = await J("(document.querySelector('#app .svpills [data-act=svDate]') || {}).textContent || ''")
      await pg.click("#app .svtitle"); await pg.wait_for_timeout(200); await pg.click("#sheet [data-act=svDate]"); await pg.wait_for_timeout(200)
      dv = await J("document.getElementById('svDay') && document.getElementById('svDay').value"); await A("closeSheet()")
      check("la séance est à la date choisie", await J("dateKey(new Date(liveWorkout().start))") == k3 and dv == k3 and await J(f"fmtDay({json.dumps(k3)})") in pill, [dv, pill])
      dur = await J("wDurMs(liveWorkout())")
      check("sa durée part de la durée habituelle de cette séance (corrigeable)", isinstance(est, (int, float)) and est > 0 and abs(dur - est * 60000) < 2 * 60000, f"{dur} ms pour ~{est} min")
      check("le minuteur de l'app iPhone lit la même durée (start + pauses + cut)", await J("(() => { const w = liveWorkout(); return Math.abs((Date.now() - (w.start + (w.cut || 0))) - wDurMs(w)) < 2000; })()"))
      check("pas de fermeture automatique ni de « Pause depuis… »", await J("autoCloseCheck()") is False and await J("sxPauseAsk(liveWorkout(), Date.now(), 15)") is None)
      await shot("04-seance-passee.png")
      await A("updW(w => { w.ex[0].sets.push({ w: 100, r: 8, rir: 2, wu: false, t: Date.now() }); }); finishLive(false)")
      w3 = await J(f"workouts().find(w => !w.live && w.name === 'Bas B' && dateKey(new Date(w.start)) === {json.dumps(k3)})")
      check("séance passée finie : rangée à son jour, durée habituelle", isinstance(w3, dict) and abs(await J(f"sxDurMs(Store.get({json.dumps((w3 or {}).get('_id'))}), Store.get({json.dumps((w3 or {}).get('_id'))}).end)") - est * 60000) < 3 * 60000)
      check("relecture : sa fin est ce jour-là (pas « maintenant » : récupération des muscles juste)", isinstance(w3, dict) and await J(f"dateKey(new Date(Store.get({json.dumps((w3 or {}).get('_id'))}).end))") == k3)
      await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } }); S.pfMonth = monthOf(parseKey(addDays(todayKey(), -3)).getTime()); render()"); await pg.wait_for_timeout(150)
      check("le calendrier de Progrès colore ce jour-là", await J(f"!!document.querySelector('.pfc.ses[data-act=pfDay][data-v=\"{k3}\"]')"))  # lot B (31/12) : le calendrier du mois de Mes progrès › Séances
      await A("S.progCal = false; render()")
      # aujourd'hui = une séance normale
      await click("[data-act=pastOpen]"); await pg.evaluate(f"document.getElementById('pastDay').value = {json.dumps(tk)}")
      estA = await J("progSesMin('Haut A')")
      await click("#sheet [data-act=pastGo][data-v='Haut A']", 400)
      check("jour = aujourd'hui : rangée aujourd'hui, durée habituelle (séance oubliée ce matin)", await J("liveWorkout() && dateKey(new Date(liveWorkout().start)) === todayKey()") and abs(await J("wDurMs(liveWorkout())") - estA * 60000) < 2 * 60000, estA)
      # une séance déjà en cours : on ne l'écrase pas
      n_w = await J("Store.ids('w-').length")
      await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } })"); await click("[data-act=pastOpen]")
      check("séance déjà en cours : la fenêtre le dit, sans bouton de séance", "Termine d'abord" in await txt("#sheet") and await J("document.querySelectorAll('#sheet [data-act=pastGo]').length") == 0)
      await A("ACT.pastGo({ dataset: { v: 'Bas A' } })")
      check("séance déjà en cours : aucune séance en plus", await J("Store.ids('w-').length") == n_w and await J("liveWorkout().name") == "Haut A")
      await A("closeSheet(); Store.del(liveWorkout()._id); restStop()")
      # un jour dans le futur est refusé
      n_w = await J("Store.ids('w-').length")
      await click("[data-act=pastOpen]"); await pg.evaluate("document.getElementById('pastDay').value = addDays(todayKey(), 2)")
      await click("#sheet [data-act=pastGo][data-v='Haut A']")
      check("un jour à venir est refusé (aucune séance créée)", await J("Store.ids('w-').length") == n_w and await J("!!liveWorkout()") is False)
      await A("closeSheet()")
      # relecture : les séries à rattraper (« Les garder pour la prochaine fois ») ne sont pas prises par une séance notée dans le passé
      lastA = await J("workouts().find(w => !w.live && w.name === 'Haut A')._id"); exA = await J("program()['Haut A'].ex[0]")
      await A(f"const o = clone(Store.get({json.dumps(lastA)})); o.carryOut = {{ {json.dumps(exA)}: 1 }}; Store.set({json.dumps(lastA)}, o)")
      await A("pastGo('Haut A', addDays(todayKey(), -5))")
      check("relecture : séance notée dans le passé : pas de séries à rattraper prises", await J("liveWorkout() && liveWorkout().extra") is None)
      await A("Store.del(liveWorkout()._id); restStop(); ACT.startW({ dataset: { v: 'Haut A' } })")
      check("relecture : la vraie séance suivante les garde", await J(f"liveWorkout() && liveWorkout().extra && liveWorkout().extra[{json.dumps(exA)}]") == 1)
      await A(f"Store.del(liveWorkout()._id); restStop(); const o = clone(Store.get({json.dumps(lastA)})); delete o.carryOut; Store.set({json.dumps(lastA)}, o)")
      # relecture : une séance passée fermée toute seule (5 h sans rien) finit elle aussi ce jour-là
      await A("pastGo('Bas A', addDays(todayKey(), -4))"); wid = await J("liveWorkout()._id"); estB = await J("progSesMin('Bas A')")
      # 6 h sans rien : écrit directement (updW remet « touch » à maintenant) ; la fermeture se fait dès l'écriture (Store.on) ou à l'appel
      await A(f"const h = 6 * 36e5, o = clone(Store.get({json.dumps('__WID__')})); o.touch -= h; o.askOff -= h; o.cut -= h; o.ex[0].sets.push({{ w: 50, r: 8, rir: 2, wu: false, t: Date.now() - h }}); Store.set(o._id || {json.dumps('__WID__')}, o); autoCloseCheck()".replace('__WID__', wid))
      check("relecture : séance passée oubliée : fermée toute seule", await J(f"Store.get({json.dumps(wid)}).live") is False and await J(f"!!Store.get({json.dumps(wid)}).auto"))
      check("relecture : fermée toute seule : fin ce jour-là, durée habituelle", await J(f"dateKey(new Date(Store.get({json.dumps(wid)}).end))") == await J("addDays(todayKey(), -4)") and abs(await J(f"sxDurMs(Store.get({json.dumps(wid)}), Store.get({json.dumps(wid)}).end)") - estB * 60000) < 3 * 60000)
      await A(f"autoSeen({json.dumps(wid)})")
      # « Passer » puis une séance plus ANCIENNE que la dernière notée après coup : le « Passer » tient (l'ordre suit la dernière par date)
      r = await J("progSkipNext()")
      await A("pastGo(progCur()[Object.keys(progCur())[0]] && Object.keys(progCur()).find(n => n !== " + json.dumps((r or {}).get("name")) + "), addDays(todayKey(), -8))")
      await A("updW(w => { w.ex[0].sets.push({ w: 30, r: 10, rir: 2, wu: false, t: Date.now() }); }); finishLive(false)")
      check("relecture : séance plus ancienne notée après « Passer » : le « Passer » tient", (await J("progSkipInfo()") or {}).get("name") == (r or {}).get("name") and await J("progNext().name") == (r or {}).get("next"), r)
      # « Passer » puis la séance ratée elle-même notée après coup (hier) : l'ordre suit la dernière séance faite (par date)
      while await J("progUnskip()"): pass
      k5 = await J("addDays(todayKey(), -1)")
      await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } })"); await click("[data-act=pastOpen]"); await pg.evaluate(f"document.getElementById('pastDay').value = {json.dumps(k5)}")
      await click("#sheet [data-act=pastGo][data-v='Haut B']", 400); await A("updW(w => { w.ex[0].sets.push({ w: 30, r: 10, rir: 2, wu: false, t: Date.now() }); }); finishLive(false)")
      lastNow = await J("workouts().find(w => !w.live && Object.keys(progCur()).includes(w.name)).name")
      check("séance notée dans le passé : l'ordre suit la dernière séance faite (par date)", await J("progNext().name") == await J(f"prNext(Object.keys(progCur()), {json.dumps(lastNow)})"), lastNow)
      check("relecture : une date sur 2 chiffres (an 0050) est refusée", await J("(() => { const n = Store.ids('w-').length; pastGo('Haut A', '0050-06-01'); return Store.ids('w-').length === n && !liveWorkout(); })()") is True)
      # relecture 2 (05/12) : le message « Séance enregistrée · ≈ N kcal » donne les kcal de la séance qu'on termine, pas de la plus récente
      await A("pastGo('Bas A', addDays(todayKey(), -3))"); wid3 = await J("liveWorkout()._id")
      await A("updW(o => { o.ex[0].sets = [0, 1, 2, 3, 4].map(() => ({ w: 140, r: 8, rir: 2, wu: false, t: Date.now() })); }); finishLive(false)")
      tt = await J("(document.querySelector('.toast') || {}).textContent || ''")
      k3 = await J(f"Math.round(workoutKcal(Store.get({json.dumps(wid3)})))"); kr = await J("Math.round(workoutKcal(workouts().find(x => !x.live && x.end)))")
      check("relecture 2 : « Séance enregistrée » donne les kcal de la séance notée, pas de la plus récente", f"≈ {k3} kcal" in tt and k3 != kr, (tt, k3, kr))
      # sans aucune séance : le bouton est là aussi
      await A("Store.ids('w-').forEach(k => Store.del(k)); ACT.tab({ dataset: { v: 'progress', sub: 'seances' } })"); await pg.wait_for_timeout(150)
      check("aucune séance enregistrée : le bouton est là", "＋ Noter une séance passée" in await txt())
      # sombre et petit écran
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); render()"); await click("[data-act=pastOpen]"); await shot("05-noter-fenetre-sombre.png"); await A("closeSheet()")
      await pg.set_viewport_size({"width": 375, "height": 812}); await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); render()"); await click("[data-act=pastOpen]")
      check("375 px : la fenêtre ne déborde pas", await J("document.querySelector('#sheet').scrollWidth <= document.querySelector('#sheet').clientWidth + 1"))
      await shot("06-noter-fenetre-375.png"); await A("closeSheet()")
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

asyncio.run(web_part())
print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]
