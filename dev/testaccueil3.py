# Nouvel accueil, lot 2 (cahier du 29/12, § 4 et § 5) : la série à cocher depuis l'Accueil (une seule séance partout), le repos
# et « Passer », toucher le poids (− et +, « Valider »), l'exercice fini et « Continuer », tout fait et « Terminer », la séance libre,
# les trois points, Kettle (une fois, sur la carte dont il parle ; le toucher ouvre le coach ; l'icône du coach part seulement alors),
# fermer et rouvrir, hors ligne, la même séance dans l'onglet Séance, 360 px, sombre, en portugais.
# Date figée : vendredi 4 déc. 2026, 12 h 00. Lancer depuis dev/ après `python3 build.py --local` : python3 testaccueil3.py
# Attente de page longue (WAIT, en ms, 1500 par défaut) : le PC peut être occupé par d'autres calculs.
import asyncio, json, os, re, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8854")); WAIT = int(os.environ.get("WAIT", "1500"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
SET_RE = r"^\d+(,\d+)? (kg|lb) × \d+$"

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
      async def home(extra=""): await A(f"closeSheet && closeSheet(); ACT.tab({{ dataset: {{ v: 'home' }} }}); S.homeSub = null; {extra} render(); window.scrollTo(0, 0)"); await st["pg"].wait_for_timeout(200)
      async def click(sel): await st["pg"].click(sel, timeout=15000); await st["pg"].wait_for_timeout(250)
      async def setMode(m): await A(f"Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ appMode: {json.dumps(m)} }}))")
      async def card(): return await J("(() => { const c = document.querySelector('#app .hs2'); return c ? c.dataset.st : null; })()")
      async def big(): return await J("(() => { const b = document.querySelector('#app .hs2 .hs2-big'); return b ? b.textContent : null; })()")
      async def logged(): return await J("(() => { const w = liveWorkout(); return w ? w.ex.reduce((n, e, i) => n + svRows(i).filter(r => r.logged && r.kind !== 'w').length, 0) : -1; })()")
      async def kettle(): return await J("[...document.querySelectorAll('#app .hk-k')].map(k => { const h = k.closest('.hk'); return h ? h.dataset.k + ':' + h.textContent.trim() : 'hello'; })")
      async def coachIcon(): return await J("!!document.querySelector('#app .hhead [data-v=coach]')")
      async def reload():
        await st["pg"].reload(); await st["pg"].wait_for_timeout(WAIT)
      async def fresh(first=False, locale="fr-FR", W=390):
        try: await asyncio.wait_for(st["b"].close(), 8)
        except Exception: pass
        st["b"] = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
        st["ctx"] = await st["b"].new_context(viewport={"width": W, "height": 844}, device_scale_factor=2, locale=locale)
        st["pg"] = await st["ctx"].new_page(); st["pg"].set_default_timeout(60000); st["pg"].on("pageerror", lambda e: errs.append(str(e)[:200]))
        await st["pg"].clock.set_fixed_time("2026-12-04T12:00:00")
        await st["pg"].goto(f"http://localhost:{PORT}/index.local.html", timeout=90000); await st["pg"].evaluate("localStorage.clear()"); await reload()
        if not first:
          await st["pg"].add_script_tag(path=f"{D}/demo_seed.js"); await st["pg"].evaluate("demoSeed()"); await reload()
      async def start(name="Bras"): await A(f"ACT.startW({{ dataset: {{ v: {json.dumps(name)} }} }})"); await home()

      # ---- Kettle annonce la même série que la séance, même après une hausse gagnée (31/12) ----
      for reps in (0, 20):
        await fresh(); await setMode("both")
        if reps: await A(f"workouts().forEach(w => {{ const o = clone(w); (o.ex || []).forEach(e => (e.sets || []).forEach(x => {{ if (!x.wu) x.r = {reps}; }})); Store.set(o._id, o); }})")
        k = await J("(homeKCands({ sea: { kind: 'next', start: 'Bras' }, mac: [], kcal: {} }, 'muscu').find(x => x.k === 'next') || { txt: ['', ''] }).txt[1]")
        await start(); v = await J("homeSetTxt(svRows(0).find(r => r.kind !== 'w').vals, 'wr')")
        check(f"Kettle et la séance proposent la même série ({reps or 'normal'})", bool(v) and k.startswith(v + ","), [k, v])

      # ---- la série à cocher (T8-22) ----
      await fresh(); await setMode("both"); await start()
      c = await J("(() => { const L = homeLive(liveWorkout()); return { name: L.name, set: homeSetTxt(L.row.vals, L.mt), n: L.n, N: L.N }; })()")
      check("en cours : une seule case, la série à faire", await card() == "set" and await J("document.querySelectorAll('#app .hs2 .hs2-ck').length") == 1, await card())
      check("la case : le nom de l'exercice en titre", await J("document.querySelector('#app .hs2 .hs2-t').textContent.trim()") == c["name"], c)
      b0 = await big(); check("la case : « 35 kg × 10 », la série prévue de l'onglet Séance", b0 == c["set"] and re.match(SET_RE, b0 or ""), [b0, c])
      check("la case : « série 1 sur N »", await J("/série \\d+ sur \\d+|échauffement/.test(document.querySelector('#app .hs2 .hs2-s').textContent)"))
      check("Kettle : « Je te suis. Série n ! » sur la carte de séance", any(k.startswith("live:Je te suis. Série") for k in await kettle()), await kettle())
      check("Kettle : une seule fois à l'écran", len(await kettle()) == 1, await kettle())
      check("Kettle là : plus d'icône du coach en haut", not await coachIcon())
      check("Kettle juste au-dessus de la carte dont il parle", await J("document.querySelector('#app .hk').nextElementSibling === document.querySelector('#app .hs2')"))
      await click("#app .hs2 .hs2-h"); check("toucher le nom : l'onglet Séance", await J("S.tab") == "workout")

      # ---- cocher : la série s'ajoute vraiment à la séance ----
      await home(); n0 = await logged(); await click("#app .hs2 .hs2-ck"); await A("closeSheet && closeSheet()")
      n1 = await logged(); check("✓ : la série est enregistrée dans la séance", n1 == n0 + 1, [n0, n1])
      check("✓ : la série enregistrée a la charge et les reps affichées", await J("(() => { const w = liveWorkout(), e = w.ex.find(e => e.sets.length); const x = e.sets[e.sets.length - 1]; return homeSetTxt(x, mtOf(e.id)); })()") == b0)
      await home(); check("après ✓ : « Repos m:ss » et « Passer » (T8-23)", await card() == "rest" and await J("!!document.querySelector('#app .hs2 [data-act=homeRestSkip]') && /^\\d+:\\d\\d$/.test(document.querySelector('#app .hs2-rt').textContent)"), await card())
      check("le repos : « ensuite : 35 kg × 10 »", await J("/ensuite : \\d/.test(document.querySelector('#app .hs2 .hs2-s').textContent)"))
      check("le repos : la barre de base du bas reste", await J("!!document.querySelector('#restBar')"))
      check("Kettle après la série : « 10 reps, propre ! »", any(re.match(r"^set:\d+ reps, propre !$", k) for k in await kettle()), await kettle())

      # ---- fermer et rouvrir l'app : rien de perdu ----
      await reload(); await home()
      check("rouvrir : la séance et la série cochée sont là", await logged() == n1, [await logged(), n1])
      check("rouvrir : la carte de séance reprend", await card() in ("rest", "set"), await card())
      await click("#app .hs2 [data-act=homeRestSkip]") if await card() == "rest" else None
      check("« Passer » : la série suivante", await card() == "set" and await J("!REST.end || REST.done || homeRestLeft() === 0"), await card())

      # ---- hors ligne ----
      await st["ctx"].set_offline(True); await home(); await click("#app .hs2 .hs2-ck"); await A("closeSheet && closeSheet()")
      check("hors ligne : ✓ enregistre la série", await logged() == n1 + 1, await logged())
      await st["ctx"].set_offline(False); await reload(); await home()
      check("hors ligne puis rouvrir : la série est gardée", await logged() == n1 + 1, await logged())

      # ---- la même séance dans l'onglet Séance ----
      await A("restStop && restStop()"); await home()
      cur = await J("(() => { const c = svCur(liveWorkout()); return [c.i, c.row]; })()")
      await A("ACT.tab({ dataset: { v: 'workout' } })"); await st["pg"].wait_for_timeout(300)
      check("onglet Séance : les séries cochées depuis l'Accueil y sont", await logged() == n1 + 1)
      await A(f"svLog({cur[0]}, {cur[1]}); closeSheet && closeSheet()"); n2 = await logged()
      await home(); await A("restStop && restStop()"); await home()
      check("cocher dans l'onglet Séance : l'Accueil le voit", n2 == n1 + 2 and await J(f"(() => {{ const c = svCur(liveWorkout()); return !c || c.i !== {cur[0]} || c.row !== {cur[1]}; }})()"), [n2, cur])

      # ---- toucher le poids : − et +, « Valider » (T8-24) ----
      await home(); await click("#app .hs2 .hs2-big")
      check("toucher le poids : − et + pour la charge et les reps", await card() == "edit" and await J("document.querySelectorAll('#app .hs2 .hs2-st').length") in (1, 2))
      r0 = await J("+document.querySelector('#app .hs2-st[data-f=r] b').textContent")
      await click("#app .hs2-st[data-f=r] [data-d='1']"); await click("#app .hs2-st[data-f=r] [data-d='1']"); await click("#app .hs2-st[data-f=r] [data-d='-1']")
      check("+ + − : une rep de plus", await J("+document.querySelector('#app .hs2-st[data-f=r] b').textContent") == r0 + 1)
      await click("#app .hs2 .hs2-val"); b1 = await big()
      check("« Valider » : la case montre la nouvelle valeur", await card() == "set" and b1 and b1.endswith(f"× {r0 + 1}"), b1)
      check("« Valider » : la valeur est aussi dans l'onglet Séance", await J("(() => { const L = homeLive(liveWorkout()); return +L.row.vals.r; })()") == r0 + 1)
      await click("#app .hs2 .hs2-big"); await click("#app .hs2-st[data-f=r] [data-d='-1']")
      for _ in range(40): await A("ACT.homeStep({ dataset: { f: 'r', d: '-1' } })")
      check("les reps ne descendent pas sous 1", await J("+document.querySelector('#app .hs2-st[data-f=r] b').textContent") == 1)
      await home("S.homeEd = null;")

      # ---- l'exercice fini, « Continuer » (T8-25) ----
      i0 = await J("svCur(liveWorkout()).i"); guard = 0
      while await J(f"(() => {{ const c = svCur(liveWorkout()); return !!c && c.i === {i0}; }})()") and guard < 15:
        await home(); await A("restStop && restStop()"); await home()
        if await card() != "set": break
        await click("#app .hs2 .hs2-ck"); await A("closeSheet && closeSheet()"); guard += 1
      await A("restStop && restStop()"); await home()
      check("exercice fini : « ✓ », l'exercice suivant et « Continuer »", await card() == "fin" and await J("/✓/.test(document.querySelector('#app .hs2 .hs2-t').textContent) && /ensuite/.test(document.querySelector('#app .hs2 .hs2-s').textContent) && !!document.querySelector('#app .hs2 [data-act=homeCont]')"), await card())
      await click("#app .hs2 [data-act=homeCont]")
      check("« Continuer » : la série de l'exercice suivant", await card() == "set" and await J(f"svCur(liveWorkout()).i") != i0, await card())

      # ---- tout fait, « Terminer » ----
      await A("const w = liveWorkout(); for (let k = 0; k < 80; k++) { const c = svCur(liveWorkout()); if (!c) break; svLog(c.i, c.row); closeSheet && closeSheet(); } restStop && restStop(); S.homeFin = null")
      await home(); check("tout fait : « Toutes les séries sont faites » et « Terminer »", await J("/Toutes les séries sont faites/.test(document.querySelector('#app .hs2').textContent) && !!document.querySelector('#app .hs2 [data-act=finishAsk]')"))
      await click("#app .hs2 [data-act=finishAsk]"); check("« Terminer » : la fin de séance s'ouvre sans erreur", not errs and await J("!!S.sheet || S.tab !== 'home'"), errs[:2])
      await A("closeSheet && closeSheet(); const w = liveWorkout(); if (w) Store.del(w._id); restStop && restStop()")

      # ---- la séance libre (T10-18) ----
      await start("Séance libre")
      check("séance libre encore vide : « Reprendre », pas « Terminer »", await card() == "live" and await J("/Reprendre/.test(document.querySelector('#app .hs2').textContent)"), await card())
      await A("const id = (program().Bras.ex || []).map(x => typeof x === 'string' ? x : x.id).find(id => mtOf(id) === 'wr'); updW(o => o.ex.push({ id, sets: [] }))"); await home()
      check("séance libre : la même case à cocher", await card() == "set" and await J("/Séance libre/.test(document.querySelector('#app .hs2 .hs2-s').textContent)"), await card())
      n0 = await logged(); await click("#app .hs2 .hs2-ck"); await A("closeSheet && closeSheet()")
      check("séance libre : ✓ enregistre", await logged() == n0 + 1)
      await A("const w = liveWorkout(); if (w) Store.del(w._id); restStop && restStop()")

      # ---- les trois points de la séance prévue ----
      await home("S.homeKDirty = true;"); stt = await card()
      if stt == "next":
        await click("#app .hs2 .hs2-dots"); check("⋯ : « Changer de séance »", await J("!!S.sheet && !!document.querySelector('.hsm-r')"))
        await click(".hsm-r"); check("« Changer de séance » : l'onglet Séance, le choix ouvert", await J("[S.tab, !!S.pChg]") == ["workout", True])
      else:  # aujourd'hui n'est pas un jour de séance dans les données d'exemple : la carte prévue rendue à part, puis le menu
        check("⋯ sur la carte prévue", "hs2-dots" in (await J("homeSeaHTML(Object.assign({}, homeSession(todayKey()), { kind: 'next', start: 'Bras', sub: '' }), null)") or ""))
        await A("ACT.homeSeaMenu()"); check("⋯ : « Changer de séance »", await J("!!S.sheet && !!document.querySelector('.hsm-r')"))
        await click(".hsm-r"); check("« Changer de séance » : l'onglet Séance, le choix ouvert", await J("[S.tab, !!S.pChg]") == ["workout", True])

      # ---- Kettle ouvre vraiment le coach, dans tous les modes et tous les états ----
      states = []; await A("S.homeKSet = null")  # horloge figée : une nouvelle séance peut reprendre le même numéro
      for m in ["both", "nutri", "muscu"]:
        await setMode(m); await home("S.homeKDirty = true;"); states.append((m, "repos", await kettle(), await coachIcon()))
        if m != "nutri":
          await start(); states.append((m, "série", await kettle(), await coachIcon()))
          await click("#app .hs2 .hs2-ck"); await A("closeSheet && closeSheet()"); await home(); states.append((m, "après ✓", await kettle(), await coachIcon()))
          await A("const w = liveWorkout(); if (w) Store.del(w._id); restStop && restStop(); S.homeKSet = null")
      for m, s, k, ic in states:
        check(f"{m}, {s} : Kettle une fois au plus ; l'icône du coach seulement sans lui", len(k) <= 1 and ic == (len(k) == 0), [k, ic])
        if m == "nutri": check(f"nutri, {s} : Kettle ne parle pas de séance", all(not x.startswith(("live", "set", "fait", "next")) for x in k), k)
      for m in ["both", "nutri", "muscu"]:
        await setMode(m); await home("S.homeKDirty = true;")
        if await J("!!document.querySelector('#app .hk-k')"):
          await click("#app .hk-k"); check(f"{m} : toucher Kettle ouvre le coach", await J("S.tab") == "coach" and not errs, [await J("S.tab"), errs[:2]])
        else:
          await click("#app .hhead [data-v=coach]"); check(f"{m} : sans Kettle, l'icône ouvre le coach", await J("S.tab") == "coach")
      await setMode("both"); await home("S.homeKDirty = true;")
      if await J("!!document.querySelector('#app .hk[data-k=prot] .hs2-go')"):
        await click("#app .hk[data-k=prot] .hs2-go"); check("« Idée de repas » : les recettes", await J("S.tab === 'recettes' || (S.tab === 'fridge' && S.kTab === 'recettes')"), await J("[S.tab, S.kTab, S.sheet ? 1 : 0]"))
      # le message ne change pas sous les yeux : seulement au retour sur l'Accueil ou après une action
      await home("S.homeKDirty = true;"); k1 = await kettle(); await A("S.homeK = 'prot'; render()"); await st["pg"].wait_for_timeout(200)
      check("le message reste le même pendant qu'on regarde", await kettle() == k1, [k1, await kettle()])
      # « c'est fait ! » (fin de séance) a déjà son Kettle : pas de deuxième, et l'icône du coach revient
      await A("const w = workouts().find(x => !x.live); const o = Store.get(w._id); const t = Date.now() - 3600e3; const n = Object.assign({}, o, { start: t, end: Date.now() - 600e3 }); delete n.fixSeen; Store.set('w-' + t, n)")
      await home("S.homeKDirty = true;")
      if await J("!!document.querySelector('#app .cfait')"):
        check("« c'est fait ! » : un seul Kettle à l'écran", await J("document.querySelectorAll('#app .cfk, #app .hk-img, #app .hhk').length") == 1 and await coachIcon(), await J("document.querySelectorAll('#app .cfk, #app .hk-img, #app .hhk').length"))
      else: check("la carte « c'est fait ! » s'affiche", False)
      # tout premier jour : Kettle de la carte « Bienvenue » ouvre aussi le coach
      await fresh(first=True); await home()
      check("premier jour : Kettle de « Bienvenue », pas d'icône du coach", await J("!!document.querySelector('#app .hhello .hk-k')") and not await coachIcon())
      await click("#app .hhello .hk-k"); check("premier jour : toucher Kettle ouvre le coach", await J("S.tab") == "coach")

      # ---- 360 px, sombre, portugais : rien ne dépasse, aucune erreur ----
      for W, dark, loc in [(360, False, "fr-FR"), (390, True, "fr-FR"), (360, False, "pt-BR")]:
        await fresh(W=W, locale=loc)
        if loc != "fr-FR": await A(f"localStorage.setItem('muscu_lang', '{loc}')"); await reload()
        if dark: await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme && applyTheme()")
        await start(); await A("I18N.miss && I18N.miss.clear()"); await home()
        over = await J(f"[...document.querySelectorAll('#app .hs2, #app .hs2 *, #app .hk, #app .hk *')].filter(e => {{ const r = e.getBoundingClientRect(); return r.right > {W} + 1 || r.left < -1; }}).map(e => e.className).slice(0, 4)")
        check(f"{W} px{' sombre' if dark else ''} {loc} : la case et Kettle tiennent dans l'écran", over == [], over)
        await click("#app .hs2 .hs2-big"); await click("#app .hs2 .hs2-val"); await click("#app .hs2 .hs2-ck"); await A("closeSheet && closeSheet()"); await home()
        if loc != "fr-FR":
          miss = await J("[...I18N.miss.keys()].filter(k => !/^🏆/.test(k) && /reps|Série|série|Repos|Passer|ensuite|Kettle|protéines|Valider|Toutes/.test(k))")
          check(f"{loc} : les textes de la case et de Kettle sont traduits", miss == [], miss)
        check(f"{W} px{' sombre' if dark else ''} {loc} : aucune erreur", not errs, errs[:2])
      await st["b"].close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} en échec"); [print("  -", x) for x in RES["bad"]]
  sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
