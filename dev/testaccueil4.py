# Nouvel accueil, lot 3 (cahier du 29/12, § 5, § 7 et § 8) : la cloche (jamais ouverte toute seule, le chiffre part une fois vu, une
# ligne mène à sa page et disparaît, « Tout marquer comme vu », rien à voir), toucher un jour (passé, oublié, à venir, déplacer puis
# Annuler, jour déjà pris, toucher à côté, un repas ajouté va au bon jour, nom très long), les feuilles des stats (eau + 250 / + 500 /
# Annuler le dernier, gardée après rechargement et hors ligne, mettre une autre stat, Monter / Descendre, glisser), les modes, 360 px,
# sombre, portugais, aucune erreur.
# Date figée : vendredi 4 déc. 2026, 12 h 00. Lancer depuis dev/ après `python3 build.py --local` : python3 testaccueil4.py
# Attente de page longue (WAIT, en ms, 1500 par défaut) : le PC peut être occupé par d'autres calculs.
import asyncio, json, os, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8856")); WAIT = int(os.environ.get("WAIT", "1500"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
TODAY, MON, TUE, WED, THU, SAT, SUN = "2026-12-04", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-05", "2026-12-06"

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
      async def has(sel): return await J(f"!!document.querySelector({json.dumps(sel)})")
      async def txt(sel): return await J(f"(e => e ? e.textContent.replace(/[\\u202f\\u00a0]/g, ' ') : '')(document.querySelector({json.dumps(sel)}))")
      async def reload(): await st["pg"].reload(); await st["pg"].wait_for_timeout(WAIT)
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
      ents = lambda k: J(f"(day('{k}').entries || []).length")

      # ===================== § 5 la cloche =====================
      await fresh(first=True); await home()
      check("rien à voir : pas de cloche (elle n'ouvrirait rien)", not await has("#app .hbell") and await has("#app .hhead"))
      check("cloche : rien ne s'ouvre tout seul", await J("!S.sheet"))
      await fresh(); await setMode("both")
      await A("window.homeBellMore = () => [{ id: 't:1', ic: '🧪', t: 'Essai un', s: 'vers Progrès', act: 'data-act=\"tab\" data-v=\"progress\"' }, { id: 't:2', ic: '🧪', t: 'Essai deux', s: 'vers le profil', act: 'data-act=\"tab\" data-v=\"profile\"' }]")
      await home(); n0 = await J("homeBellItems().length")
      check("cloche : un chiffre rouge = ce qui n'a pas été vu", await txt("#app .hbell-n") == (str(n0) if n0 <= 9 else "9+") and n0 >= 2, [await txt("#app .hbell-n"), n0])
      check("cloche : lue « À voir : n »", await J("document.querySelector('#app .hbell').getAttribute('aria-label')") == f"À voir : {n0}")
      await reload(); await A("window.homeBellMore = () => [{ id: 't:1', ic: '🧪', t: 'Essai un', s: 'vers Progrès', act: 'data-act=\"tab\" data-v=\"progress\"' }, { id: 't:2', ic: '🧪', t: 'Essai deux', s: 'vers le profil', act: 'data-act=\"tab\" data-v=\"profile\"' }]"); await home()
      check("cloche : après rechargement, toujours fermée", await J("!S.sheet") and await has("#app .hbell-n"))
      await click("#app .hbell")
      check("cloche ouverte : une ligne par chose", await J("document.querySelectorAll('#sheet .hbl-r').length") == n0)
      check("cloche ouverte : le chiffre rouge est parti", not await has("#app .hbell-n"))
      await click("#sheet .hbl-r[data-id='t:1']")
      check("une ligne ouvre sa page", await J("[S.tab, !!S.sheet]") == ["progress", False], await J("[S.tab, !!S.sheet]"))
      check("… et disparaît de la cloche", await J("!homeBellItems().some(x => x.id === 't:1')"))
      await reload(); await A("window.homeBellMore = () => [{ id: 't:1', ic: '🧪', t: 'Essai un', s: '', act: '' }, { id: 't:2', ic: '🧪', t: 'Essai deux', s: '', act: '' }, { id: 't:3', ic: '🧪', t: 'Essai trois', s: '', act: '' }]"); await home()
      check("vue ou réglée : elle ne revient pas après rechargement ; une nouvelle chose rallume le chiffre", await J("[homeBellItems().some(x => x.id === 't:1'), homeBellNew()]") == [False, 1], await J("[homeBellItems().map(x => x.id), homeBellNew()]"))
      await click("#app .hbell"); await click("#sheet .hbl-all")
      check("« Tout marquer comme vu » : la cloche est vide et disparaît", await J("homeBellItems().length") == 0 and not await has("#app .hbell"), await J("homeBellItems().map(x => x.id)"))
      await A("closeSheet(); window.homeBellMore = undefined")
      # le frigo : ce qui est déjà vu ne prend pas la place du reste (on filtre, puis on coupe à 5)
      await A("""fgCfgSet({ ac: 1 }); window.__fu = fridgeUrgent; window.__n = 7;
        window.fridgeUrgent = () => [...Array(window.__n)].map((_, i) => ({ id: 'z' + i, name: 'Aliment ' + i, exp: addDays(todayKey(), 3) }));
        homeBellSave({ vu: {}, fait: {} })"""); await home()
      check("cloche : cinq aliments au plus", await J("homeBellItems('both').filter(x => /^fin:/.test(x.id)).length") == 5)
      await A("homeBellSave({ vu: {}, fait: Object.fromEntries(homeBellItems('both').map(x => [x.id, Date.now()])) })")
      left = await J("homeBellItems('both').filter(x => /^fin:/.test(x.id)).map(x => x.t)")
      check("cloche : les cinq premiers vus, les suivants arrivent", left == ["Aliment 5", "Aliment 6"], left)
      await A("homeBellSave({ vu: {}, fait: {} })"); await home(); await click("#app .hbell"); await click("#sheet .hbl-all")
      check("« Tout marquer comme vu » : aussi ceux qui n'étaient pas montrés, la cloche disparaît", not await has("#app .hbell"), await J("homeBellItems().map(x => x.t)"))
      await A("window.fridgeUrgent = () => [{ id: 'z0', name: 'Aliment 0', exp: todayKey() }]")
      await A("homeBellSave({ vu: { ['fin:z0:' + todayKey()]: Date.now() }, fait: { ['fin:z0:' + todayKey()]: Date.now() } })"); await home()
      check("cloche : un aliment vu à J-3 la rallume le jour J", await J("homeBellNew('both')") >= 1 and await has("#app .hbell-n"))
      bb = await J("(r => [r.width, r.height])(document.querySelector('#app .hbell').getBoundingClientRect())") if await has("#app .hbell") else None
      check("cloche : 44 px à toucher", bool(bb) and isinstance(bb, list) and min(bb) >= 44, bb)
      await A("window.fridgeUrgent = window.__fu; Store.set('homeBell', { vu: null, fait: 3 }); document.querySelector('#app').innerHTML = ''"); await home()
      check("cloche : données abîmées, l'Accueil s'affiche quand même", await has("#app .hwk2") and isinstance(await J("homeBellItems()"), list), await J("homeBellItems()"))
      await A("homeBellSave({ vu: {}, fait: {} })")
      # les modes : pas d'aliment à finir en Muscu seule, pas de séance manquée en Nutrition seule
      await A("window.homeMissed0 = homeMissed; window.homeMissed = () => ({ k: '2026-12-03', jour: 'jeudi' })")
      check("Les deux : la séance pas faite est dans la cloche", await J("homeBellItems('both').some(x => x.id === 'miss:2026-12-03')"))
      check("Nutrition seule : pas de séance manquée", await J("!homeBellItems('nutri').some(x => /^miss:/.test(x.id))"))
      check("Muscu seule : pas d'aliment à finir", await J("!homeBellItems('muscu').some(x => /^fin:/.test(x.id))"))
      await A("window.homeMissed = window.homeMissed0")

      # ===================== § 8 toucher un jour =====================
      await fresh(); await setMode("both"); await home()
      PW = await J(f"['{MON}', '{TUE}', '{WED}', '{THU}'].find(k => (homeIdx().by[k] || []).length)")
      check("données : un jour passé avec une séance", bool(PW), PW)
      await click(f".hday[data-v='{PW}']")
      check("jour passé : une bulle sous le jour, on reste sur l'Accueil", await has("#app .hdb") and await J("S.tab") == "home")
      check("jour passé : une ligne par séance", await J(f"document.querySelectorAll('.hdb [data-act=homeDayW]').length") == await J(f"homeIdx().by['{PW}'].length"))
      check("jour passé : « Ajouter un repas » et « Modifier la séance »", await J("[...document.querySelectorAll('.hdb .hdb-b button')].map(b => b.textContent)") == ["Ajouter un repas", "Modifier la séance"], await J("[...document.querySelectorAll('.hdb .hdb-b button')].map(b => b.textContent)"))
      y1 = await J("(() => { const s = document.querySelector('#app .hwk2').nextElementSibling; return s ? Math.round(s.getBoundingClientRect().top) : 0; })()"); await A("S.homeDayOpen = null; render()"); y0 = await J("(() => { const s = document.querySelector('#app .hwk2').nextElementSibling; return s ? Math.round(s.getBoundingClientRect().top) : 0; })()")
      check("rien ne bouge derrière la bulle", y1 == y0, [y0, y1])
      await click(f".hday[data-v='{PW}']"); await st["pg"].mouse.click(20, 820); await st["pg"].wait_for_timeout(250)
      check("toucher à côté ferme la bulle", not await has("#app .hdb"))
      await click(f".hday[data-v='{PW}']"); await click(".hdb [data-act=homeDayEdit]")
      check("« Modifier la séance » ouvre la page qui existe", await J("S.tab") == "modif", await J("S.tab"))
      await home(); await click(f".hday[data-v='{PW}']"); await click(".hdb [data-act=homeDayW]")
      check("la ligne de la séance ouvre la séance", await J("S.tab") == "histw", await J("S.tab"))
      # un repas ajouté à un autre jour va à ce jour-là (web ; l'iPhone passe par la même feuille)
      await home(); e0, t0 = await ents(PW), await ents(TODAY)
      await click(f".hday[data-v='{PW}']"); await click(".hdb [data-act=homeDayAdd]")
      check("« Ajouter un repas » : la feuille d'ajout, sur ce jour, sans quitter l'Accueil", await J("[S.tab, S.day, !!S.sheet]") == ["home", PW, True], await J("[S.tab, S.day, !!S.sheet]"))
      await st["pg"].fill("#q", "riz"); await st["pg"].wait_for_timeout(300); await click("#qres .entry"); await click("[data-act=selAdd]")
      check("le repas est noté sur ce jour-là, pas aujourd'hui", [await ents(PW), await ents(TODAY)] == [e0 + 1, t0], [e0, await ents(PW), t0, await ents(TODAY)])
      await click("#nav [data-v=nutrition]")
      check("après « Ajouter un repas » lundi, l'onglet Nutrition s'ouvre sur aujourd'hui", await J("[S.tab, S.day]") == ["today", TODAY], await J("[S.tab, S.day]"))
      await home(); await click(f".hday[data-v='{PW}']"); await click(".hdb [data-act=homeDayAdd]"); await A("closeSheet()"); await click("#nav [data-v=nutrition]")
      check("… pareil si on ferme la feuille sans rien ajouter", await J("[S.tab, S.day]") == ["today", TODAY], await J("[S.tab, S.day]"))
      await home(); await click(f".hday[data-v='{PW}']"); await click(".hdb [data-act=homeDayJ]")
      check("la ligne des repas ouvre toujours le Journal de ce jour-là", await J("[S.tab, S.day]") == ["today", PW], await J("[S.tab, S.day]"))
      await reload(); check("… et y reste après rechargement", await ents(PW) == e0 + 1)
      # un jour oublié : sans reproche
      await fresh(first=True); await home(); await click(f".hday[data-v='{TUE}']")
      b = await txt("#app .hdb")
      check("jour oublié : « Rien de noté ce jour-là »", "Rien de noté ce jour-là." in b, b)
      check("jour oublié : pas de reproche", not any(w in b.lower() for w in ["oubli", "manqu", "raté", "dommage"]), b)
      check("jour oublié : « Ajouter un repas » et « Ajouter une séance »", await J("[...document.querySelectorAll('.hdb .hdb-b button')].map(b => b.textContent)") == ["Ajouter un repas", "Ajouter une séance"])
      if await has(".hdb .hdb-j"):
        await click(".hdb .hdb-j"); check("jour vide : « Voir le Journal » ouvre ce jour-là", await J("[S.tab, S.day]") == ["today", TUE], await J("[S.tab, S.day]")); await home(); await click(f".hday[data-v='{TUE}']")
      else: check("jour vide : « Voir le Journal » ouvre ce jour-là", False)
      await click(".hdb [data-act=homeDayPast]")
      check("« Ajouter une séance » : « Noter une séance passée », sur ce jour", await J("[S.sheet === pastSheet, S.pastDay]") == [True, TUE], await J("[S.sheet === pastSheet, S.pastDay]"))
      # un jour à venir, déplacer, Annuler
      await fresh(); await setMode("both"); await A(f"homeDaySet('{SAT}', 'muscu'); homeDaySet('{SUN}', 'repos')"); await home()
      nm = await J("(homeNextSession() || {}).name")
      await click(f".hday[data-v='{SAT}']"); b = await txt("#app .hdb")
      check("jour à venir : la séance prévue", "prévue" in b, b)
      check("jour à venir : l'objectif du jour", "objectif de ce jour-là" in b, b)
      check("jour à venir : « Déplacer la séance » et « Prévoir un repas »", await J("[...document.querySelectorAll('.hdb .hdb-b button')].map(b => b.textContent)") == ["Déplacer la séance", "Prévoir un repas"])
      await click(".hdb [data-act=homeMove]")
      check("déplacer : « Touche le nouveau jour. », Déplacer grisé", "Touche le nouveau jour." in await txt("#app .hdb") and await J("document.querySelector('.hdb [data-act=homeMoveOk]').disabled"))
      check("déplacer : les jours passés ne se choisissent pas", await J(f"document.querySelector('.hdb-d[data-v=\"{THU}\"]').disabled && document.querySelector('.hdb-d[data-v=\"{SAT}\"]').disabled && !document.querySelector('.hdb-d[data-v=\"{SUN}\"]').disabled"))
      await click(f".hdb-d[data-v='{SUN}']"); await click(".hdb [data-act=homeMoveOk]")
      check("déplacée : samedi au repos, dimanche en séance", await J(f"[homeDayType('{SAT}'), homeDayType('{SUN}')]") == ["repos", "muscu"], await J(f"[homeDayType('{SAT}'), homeDayType('{SUN}')]"))
      tt = await txt(".htoast span")
      check("« … passe à dimanche » avec Annuler", tt.endswith("passe à dimanche") and (not nm or nm in tt or tt.startswith("La séance")) and await has(".htoast [data-act=homeUndo]"), tt)
      await click(".htoast [data-act=homeUndo]")
      check("Annuler : tout revient comme avant", await J(f"[homeDayType('{SAT}'), homeDayType('{SUN}')]") == ["muscu", "repos"])
      # le jour annoncé = celui où l'Accueil propose vraiment cette séance : on avance la date et on regarde
      await click(f".hday[data-v='{SAT}']"); await click(".hdb [data-act=homeMove]"); await click(f".hdb-d[data-v='{SUN}']"); await click(".hdb [data-act=homeMoveOk]")
      await st["pg"].clock.set_fixed_time("2026-12-05T12:00:00"); await home(); h1 = await J("(h => [h.kind, h.when, (h.next || {}).name])(homeSession(todayKey()))")
      await st["pg"].clock.set_fixed_time("2026-12-06T12:00:00"); await home(); h2 = await J("(h => [h.kind, h.name])(homeSession(todayKey()))")
      check("dans l'ordre : samedi l'Accueil dit repos, dimanche il propose cette séance", h1 == ["repos", "demain", nm] and h2 == ["next", nm], [nm, h1, h2])
      await st["pg"].clock.set_fixed_time("2026-12-04T12:00:00")
      # aucun jour libre : pas de « Déplacer »
      await A(f"homeDaySet('{SAT}', 'muscu'); homeDaySet('{SUN}', 'muscu')"); await home(); await click(f".hday[data-v='{SAT}']")
      check("aucun jour libre : pas de « Déplacer la séance »", await has("#app .hdb") and not await has(".hdb [data-act=homeMove]"))
      # mercredi : jeudi et vendredi en séance, samedi et dimanche libres
      await st["pg"].clock.set_fixed_time("2026-12-02T12:00:00")
      await A(f"['{THU}', '{TODAY}'].forEach(k => {{ Store.ids('w-').filter(id => dateKey(new Date(Store.get(id).start)) >= '{WED}').forEach(id => {{ const w = clone(Store.get(id)); w.start -= 14 * 864e5; if (w.end) w.end -= 14 * 864e5; Store.set(id, w); }}); }}); homeDaySet('{WED}', 'repos'); homeDaySet('{THU}', 'muscu'); homeDaySet('{TODAY}', 'muscu'); homeDaySet('{SAT}', 'repos'); homeDaySet('{SUN}', 'repos')")
      await home(); await click(f".hday[data-v='{THU}']")
      check("jeudi ne peut pas sauter par-dessus la séance de vendredi (l'ordre changerait) : pas de « Déplacer »", await has("#app .hdb") and not await has(".hdb [data-act=homeMove]"))
      await home(); await click(f".hday[data-v='{TODAY}']"); await click(".hdb [data-act=homeMove]"); await click(f".hdb-d[data-v='{THU}']")
      check("jour déjà pris : on le dit, Déplacer reste grisé", "Ce jour a déjà une séance : choisis-en un autre." in await txt("#app .hdb") and await J("document.querySelector('.hdb [data-act=homeMoveOk]').disabled"))
      await click(".hdb [data-act=homeMoveX]"); check("Annuler le déplacement : la bulle du jour revient", await has(".hdb [data-act=homeMove]"))
      # jours fixes : la séance du dimanche ne serait pas celle annoncée → pas de « Déplacer »
      await st["pg"].clock.set_fixed_time("2026-12-04T12:00:00")
      await A("(() => { const c = progCatSessions(progCat('fb2')); progCreate('Essai jours fixes', c, true); const d = clone(progDocR()); const n = Object.keys(c); d.progs[d.active].adv = Object.assign({}, d.progs[d.active].adv, { fixed: true, fdays: { [n[0]]: [5], [n[1]]: [0] } }); Store.set('program', d); })()")
      await A(f"['{THU}', '{TODAY}', '{SAT}', '{SUN}'].forEach(k => homeDaySet(k, null))"); await home(); await click(f".hday[data-v='{SAT}']")
      check("jours fixes : la séance du jour est là, mais pas « Déplacer »", "Full Body A" in await txt("#app .hdb") and not await has(".hdb [data-act=homeMove]"), await txt("#app .hdb"))
      # la ligne de la séance prévue ouvre son détail, visible
      if await has(".hdb .hdb-r[data-act]"):
        await click(".hdb .hdb-r[data-act]")
      det = await J("(e => e ? [e.querySelectorAll('.hs2-ex').length, e.getBoundingClientRect().height > 100] : null)(document.querySelector('#sheet .sheet'))")
      check("la ligne de la séance prévue ouvre son détail (ses exercices)", isinstance(det, list) and det == [5, True] and "Full Body A" in await txt("#sheet"), [det, await txt("#sheet")])
      await fresh(); await setMode("both"); await A(f"homeDaySet('{SAT}', 'muscu')"); await home(); await click(f".hday[data-v='{SAT}']")
      await click(".hdb [data-act=homeDayAdd]")
      check("« Prévoir un repas » : la feuille d'ajout sur ce jour", await J("[S.day, !!S.sheet]") == [SAT, True])
      await A("closeSheet()"); await click("#nav [data-v=nutrition]"); check("… puis Nutrition s'ouvre sur aujourd'hui", await J("[S.tab, S.day]") == ["today", TODAY], await J("[S.tab, S.day]"))
      # un repas déjà prévu se voit ; aujourd'hui dit la séance prévue, puis en cours ; Échap ; plusieurs séances
      await A(f"(() => {{ const d = clone(day('{SAT}')); d.entries = [{{ id: 'e1', meal: 'Déjeuner', name: 'Riz', g: 100, per100: {{ kcal: 350, p: 7, c: 78, f: 1 }}, n: {{ kcal: 350, p: 7, c: 78, f: 1 }} }}]; saveDay('{SAT}', d); }})()"); await home(); await click(f".hday[data-v='{SAT}']")
      check("jour à venir : le repas déjà prévu", "repas déjà prévu" in await txt("#app .hdb") and "350 kcal" in await txt("#app .hdb"), await txt("#app .hdb"))
      check("la bulle prend le focus", await J("!!document.activeElement.closest('.hdb')"))
      await st["pg"].keyboard.press("Escape"); await st["pg"].wait_for_timeout(150)
      check("Échap ferme la bulle, le focus revient au jour", not await has("#app .hdb") and await J("(document.activeElement.dataset || {}).v") == SAT)
      await A(f"Store.ids('w-').filter(id => dateKey(new Date(Store.get(id).start)) === '{TODAY}').forEach(id => {{ const w = clone(Store.get(id)); w.start -= 21 * 864e5; if (w.end) w.end -= 21 * 864e5; delete w.live; Store.set(id, w); }}); homeDaySet('{TODAY}', 'muscu')"); await home()
      nt = await J("(homeSession(todayKey()) || {}).name"); await click(f".hday[data-v='{TODAY}']")
      check("aujourd'hui : la séance prévue", bool(nt) and nt in await txt("#app .hdb") and "prévue" in await txt("#app .hdb"), [nt, await txt("#app .hdb")])
      await A("S.homeDayOpen = null; ACT.startW({ dataset: { v: homeSession(todayKey()).start } })"); await home(); await click(f".hday[data-v='{TODAY}']")
      check("aujourd'hui : la séance en cours", "Séance en cours" in await txt("#app .hdb"), await txt("#app .hdb"))
      await A("Store.ids('w-').filter(id => Store.get(id).live).forEach(id => { const w = clone(Store.get(id)); delete w.live; w.start -= 40 * 864e5; w.end = w.start + 36e5; Store.set(id, w); })")
      await A(f"(() => {{ const w = clone(Store.get(homeIdx().by['{PW}'][0])); w.name = 'Deuxième'; w.start += 6e4; w.end = w.start + 36e5; Store.set('w-essai2', w); }})()"); await home(); await click(f".hday[data-v='{PW}']")
      check("deux séances le même jour : deux lignes, pas de « Modifier » qui en choisirait une", await J("document.querySelectorAll('.hdb [data-act=homeDayW]').length") == 2 and not await has(".hdb [data-act=homeDayEdit]"))
      # Nutrition seule : ni séance, ni Modifier la séance
      await setMode("nutri"); await home(); await click(f".hday[data-v='{PW}']")
      check("Nutrition seule : la bulle sans séance", not await has(".hdb [data-act=homeDayW]") and not await has(".hdb [data-act=homeDayEdit]") and not await has(".hdb [data-act=homeDayPast]"))
      await setMode("both")
      # l'app iPhone : la ligne des repas d'un autre jour n'ouvre pas le Journal (il s'ouvrirait sur aujourd'hui)
      await A("window.ReactNativeWebView = { postMessage() {} }"); await home(); await click(f".hday[data-v='{PW}']")
      check("app iPhone : pas de lien vers le Journal d'un autre jour", await J("document.querySelectorAll('.hdb [data-act=homeDayJ]').length") == 0 and await has(".hdb [data-act=homeDayAdd]"))
      await A("delete window.ReactNativeWebView"); await home()
      # nom très long, 360 px
      await fresh(W=360); await setMode("both")
      await A(f"(() => {{ const id = homeIdx().by['{PW}'][0], w = clone(Store.get(id)); w.name = 'Haut du corps lourd, poussée et tirage, avec gainage et mobilité des épaules'; Store.set(id, w); }})()"); await home()
      await click(f".hday[data-v='{PW}']")
      over = await J("[...document.querySelectorAll('#app .hdb, #app .hdb *')].filter(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).map(e => e.className).slice(0, 4)")
      check("360 px, nom très long : la bulle tient dans l'écran", over == [], over)
      check("nom très long : il passe à la ligne", await J("(b => b && b.getBoundingClientRect().height > 30)(document.querySelector('.hdb [data-act=homeDayW] b'))"))

      # ===================== § 7 les stats =====================
      await fresh(); await setMode("both"); await home()
      check("stats : pas, calories brûlées, eau au départ", await J("[...document.querySelectorAll('#app .hst-c')].map(c => c.dataset.k)") == ["pas", "kcal", "eau"])
      for k in ["pas", "kcal", "eau"]:
        await click(f"#app .hst-c[data-k={k}]")
        check(f"toucher « {k} » ouvre sa feuille", await J(f"!!document.querySelector('#sheet .hsh[data-k={k}]')") and await has("#sheet [data-act=statsOpen]") and await has("#sheet [data-act=hstSwap]"))
        if k == "kcal": check("calories brûlées : « Elles ne s'ajoutent pas à ce que tu peux manger. »", "Elles ne s'ajoutent pas à ce que tu peux manger." in await txt("#sheet"))
        if k == "pas": check("pas : la moyenne de la semaine et la source", "Moyenne de la semaine" in await txt("#sheet"))
        await A("closeSheet()")
      await click("#app .hst-c[data-k=eau]"); await click("#sheet [data-act=hstEau][data-v='250']"); await click("#sheet [data-act=hstEau][data-v='500']")
      check("eau : + 250 puis + 500 = 0,75 L", await J(f"hstEau('{TODAY}')") == 750 and "0,75 L" in await txt("#sheet .hsh-v"), [await J(f"hstEau('{TODAY}')"), await txt("#sheet .hsh-v")])
      check("eau : la case de l'accueil dit pareil", "0,75 L" in await txt("#app .hst-c[data-k=eau]"), await txt("#app .hst-c[data-k=eau]"))
      await click("#sheet [data-act=hstEauUndo]")
      check("« Annuler le dernier » : 250 ml", await J(f"day('{TODAY}').eau") == [250])
      await reload(); check("eau : gardée après rechargement", await J(f"hstEau('{TODAY}')") == 250)
      await st["ctx"].set_offline(True); await home(); await click("#app .hst-c[data-k=eau]"); await click("#sheet [data-act=hstEau][data-v='250']")
      await st["ctx"].set_offline(False); await reload()
      check("eau : un verre ajouté hors ligne n'est pas perdu", await J(f"hstEau('{TODAY}')") == 500)
      # mettre une autre stat à la place
      await home(); await click("#app .hst-c[data-k=eau]"); await click("#sheet [data-act=hstSwap]")
      check("« Mettre une autre stat à la place » : les autres stats", await J("[...document.querySelectorAll('#sheet .hsh-pick')].map(b => b.dataset.v)") == ["sommeil", "poids", "seance"], await J("[...document.querySelectorAll('#sheet .hsh-pick')].map(b => b.dataset.v)"))
      await click("#sheet .hsh-pick[data-v=sommeil]")
      check("le sommeil prend la place de l'eau", await J("[...document.querySelectorAll('#app .hst-c')].map(c => c.dataset.k)") == ["pas", "kcal", "sommeil"] and await J("!S.sheet"))
      await reload(); await home(); check("… gardé après rechargement", await J("[...document.querySelectorAll('#app .hst-c')].map(c => c.dataset.k)") == ["pas", "kcal", "sommeil"])
      await click("#app .hst-c[data-k=sommeil]"); check("sommeil : « Noter mon sommeil »", await txt("#sheet [data-act=hstDaily]") in ("Noter mon sommeil", "Changer"))
      await click("#sheet [data-act=statsOpen]")
      check("« Toutes mes stats » : la page Stats du jour, feuille fermée", await J("[S.homeSub, !!S.sheet]") == ["stats", False])
      check("ranger : « Sur ton accueil » (3) et « Les autres »", await J("[...document.querySelectorAll('.hsr-t')].map(h => h.textContent)") == ["Sur ton accueil", "Les autres"] and await J("document.querySelectorAll('.hsr-l')[0].querySelectorAll('.hsr').length") == 3)
      order = lambda: J("[...document.querySelectorAll('.hsr')].map(r => r.dataset.k)")
      o0 = await order()
      check("ranger : l'ordre de l'accueil d'abord", o0[:3] == ["pas", "kcal", "sommeil"], o0)
      await click(f".hsr[data-k={o0[3]}] .hsr-h")
      check("toucher la poignée : « Monter » et « Descendre » (lecteurs d'écran)", await J("[...document.querySelectorAll('#sheet [data-act=hstMove]')].map(b => b.textContent)") == ["Monter", "Descendre"])
      await click("#sheet [data-act=hstMove][data-d='-1']")
      o1 = await order(); check("« Monter » : elle passe sur l'accueil", o1[2] == o0[3] and o1[3] == o0[2], o1)
      await A("ACT.tab({ dataset: { v: 'home' } }); S.homeSub = null; render()"); await st["pg"].wait_for_timeout(150)
      check("… et l'accueil la montre", await J("[...document.querySelectorAll('#app .hst-c')].map(c => c.dataset.k)") == o1[:3])
      await A("S.homeSub = 'stats'; S.statsPer = 'jour'; render(); window.scrollTo(0, 0)"); await st["pg"].wait_for_timeout(200)
      h = await J("(r => [r.left + r.width / 2, r.top + r.height / 2])(document.querySelector('.hsr:first-child .hsr-h').getBoundingClientRect())")
      await st["pg"].mouse.move(h[0], h[1]); await st["pg"].mouse.down(); await st["pg"].mouse.move(h[0], h[1] + 40, steps=4); await st["pg"].mouse.move(h[0], h[1] + 150, steps=6); await st["pg"].mouse.up(); await st["pg"].wait_for_timeout(300)
      o2 = await order(); check("glisser la poignée : la ligne change de place", o2 != o1 and o2[0] != o1[0] and sorted(o2) == sorted(o1), [o1, o2])
      check("glisser : pas de fenêtre « Monter » en plus", await J("!S.sheet"))
      # la ligne tenue reste visible hors de sa liste ; le geste bloque les autres affichages ; un deuxième doigt ne compte pas
      grab = "(r => [r.left + r.width / 2, r.top + r.height / 2])(document.querySelector('.hsr:first-child .hsr-h').getBoundingClientRect())"
      h = await J(grab); k0 = (await order())[0]; far = await J("(r => r.top + r.height / 2)(document.querySelectorAll('.hsr')[4].getBoundingClientRect())")
      await st["pg"].mouse.move(h[0], h[1]); await st["pg"].mouse.down(); await st["pg"].mouse.move(h[0], h[1] + 30, steps=3); await st["pg"].mouse.move(h[0], far, steps=6)
      seen = await J(f"(e => e && e.closest('.hsr') ? e.closest('.hsr').dataset.k : null)(document.elementFromPoint({h[0] - 120}, {far}))")
      check("glisser : la ligne tenue reste visible hors de sa liste", seen == k0, [k0, seen])
      check("glisser : S.dragging pendant le geste", await J("S.dragging === true"))
      tr0 = await J(f"document.querySelector('.hsr[data-k={k0}]').style.transform")
      await A("document.dispatchEvent(new PointerEvent('pointermove', { pointerId: 99, clientX: 10, clientY: 10, bubbles: true })); document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 99, clientX: 10, clientY: 10, bubbles: true }))")
      check("glisser : un deuxième doigt est ignoré", await J("S.dragging === true") and await J(f"document.querySelector('.hsr[data-k={k0}]').style.transform") == tr0 != "", tr0)
      await A("render()"); check("glisser : un affichage qui arrive pendant le geste attend", await J("document.querySelectorAll('.hsr.drag').length") == 1)
      await st["pg"].mouse.up(); await st["pg"].wait_for_timeout(300)
      check("lâché : S.dragging revient à false, la ligne a changé de place", await J("!S.dragging") and (await order())[0] != k0)
      o3 = await order(); h = await J(grab)
      await st["pg"].mouse.move(h[0], h[1]); await st["pg"].mouse.down(); await st["pg"].mouse.move(h[0], h[1] + 90, steps=5); d1 = await J("S.dragging === true")
      await A("document.querySelector('.hsr.drag .hsr-h').dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true }))"); await st["pg"].mouse.up(); await st["pg"].wait_for_timeout(300)
      check("geste annulé : S.dragging à false, rien ne change de place", d1 and await J("!S.dragging") and await order() == o3 and not await has(".hsr.drag"), [d1, await J("S.dragging"), await order()])
      # « Rangement d'origine »
      check("« Rangement d'origine » est là quand on a rangé", await has("[data-act=hstReset]"))
      await A("ACT.hstReset && ACT.hstReset()"); check("… et remet pas, calories, eau d'abord", (await order())[:3] == ["pas", "kcal", "eau"] and not await has("[data-act=hstReset]"), await order())
      # le poids : jamais inventé ; dans l'unité du corps
      await A("Store.set('homeStats', ['pas', 'poids', 'eau'])"); await A("window.__dw = {}; Store.ids('d-').forEach(id => { const d = clone(Store.get(id)); if (d.weight) { window.__dw[id] = d.weight; delete d.weight; Store.set(id, d); } })"); await home()
      check("poids sans pesée : « — », « pas de pesée », aucun chiffre inventé", await txt("#app .hst-c[data-k=poids]") == "⚖️—pas de pesée", await txt("#app .hst-c[data-k=poids]"))
      await click("#app .hst-c[data-k=poids]"); check("… sa feuille aussi", "70" not in await txt("#sheet .hsh-top") and "pas de pesée" in await txt("#sheet .hsh-top"), await txt("#sheet .hsh-top")); await A("closeSheet()")
      await A(f"(() => {{ const d = clone(day('{THU}')); d.weight = 80; saveDay('{THU}', d); const p = clone(Store.get('profile', {{}})); window.__pu = clone(p); p.uW = 'kg'; p.uB = 'lb'; Store.set('profile', p); }})()"); await home()
      check("poids : l'unité du corps (livres), pas celle des charges", "176,4 lb" in (await txt("#app .hst-c[data-k=poids]")).replace(".", ","), [await txt("#app .hst-c[data-k=poids]"), await J("uB()")])
      await A("Store.set('profile', window.__pu); Object.keys(window.__dw).forEach(id => { const d = clone(Store.get(id)); d.weight = window.__dw[id]; Store.set(id, d); })")
      # données abîmées
      for bad in ["'x'", "{ a: 1 }", "[null, 'pas', 'pas']"]:
        await A(f"Store.set('homeStats', {bad}); Store.set('homeStatsOrder', {bad}); (() => {{ const d = clone(day('{TODAY}')); d.eau = {bad}; saveDay('{TODAY}', d); }})(); document.querySelector('#app').innerHTML = ''"); await home()
        L = await J("[...document.querySelectorAll('#app .hst-c')].map(c => c.dataset.k)")
        check(f"stats et eau abîmées ({bad}) : trois cases différentes, l'Accueil s'affiche", isinstance(L, list) and len(set(L)) == 3 == len(L), L)
      await A(f"(() => {{ const d = clone(day('{TODAY}')); delete d.eau; saveDay('{TODAY}', d); }})(); Store.set('homeStatsOrder', [])")
      # la phrase de nutrition n'est pas là en Muscu seule
      await setMode("muscu"); await A("Store.set('homeStats', ['pas', 'kcal', 'eau'])"); await home(); await click("#app .hst-c[data-k=kcal]")
      check("Muscu seule : pas de phrase sur ce qu'on mange", "manger" not in await txt("#sheet"), await txt("#sheet")); await A("closeSheet()")
      # Nutrition seule : son rangement n'efface pas celui des deux
      await setMode("both"); await A("Store.set('homeStats', ['seance', 'pas', 'eau'])"); await setMode("nutri"); await home()
      await A("S.homeSub = 'stats'; S.statsPer = 'jour'; render(); ACT.hstMove({ dataset: { v: hstOrder()[0], d: '1' } })"); ln = await J("hstMine('nutri')"); await setMode("both")
      check("un rangement fait en Nutrition n'efface pas celui des deux", await J("hstMine('both')") == ["seance", "pas", "eau"], [ln, await J("hstMine('both')")])
      # Nutrition seule : jamais la séance
      await setMode("nutri"); await A("Store.set('homeStats', ['pas', 'seance', 'eau'])"); await home()
      check("Nutrition seule : pas de case séance", "seance" not in await J("[...document.querySelectorAll('#app .hst-c')].map(c => c.dataset.k)") and await J("document.querySelectorAll('#app .hst-c').length") == 3)
      check("Nutrition seule : la séance n'est pas proposée", await J("!hstOrder().includes('seance')"))
      await setMode("both")

      # ===================== 360 px, sombre, portugais : rien ne dépasse, aucune erreur =====================
      for W, dark, loc in [(360, False, "fr-FR"), (390, True, "fr-FR"), (360, False, "pt-BR")]:
        errs.clear(); await fresh(W=W, locale=loc)
        if loc != "fr-FR": await A(f"localStorage.setItem('muscu_lang', '{loc}')"); await reload()
        if dark: await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme && applyTheme()")
        await A("I18N.miss && I18N.miss.clear(); window.homeBellMore = () => [{ id: 'x', ic: '🧪', t: 'x', s: 'x', act: '' }]"); await home()
        tag = f"{W} px{' sombre' if dark else ''} {loc}"
        bad = []
        await click("#app .hbell"); bad += await J("[...document.querySelectorAll('#sheet .hbl, #sheet .hbl *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className).slice(0, 3)"); await A("closeSheet()")
        await click(f".hday[data-v='{THU}']"); bad += await J("[...document.querySelectorAll('#app .hdb, #app .hdb *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className).slice(0, 3)"); await A("S.homeDayOpen = null; render()")
        await click(f".hday[data-v='{SAT}']"); await A("S.homeDayOpen = null; render()")
        for k in ["pas", "kcal", "eau"]:
          await click(f"#app .hst-c[data-k={k}]"); bad += await J("[...document.querySelectorAll('#sheet .hsh, #sheet .hsh *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className).slice(0, 3)")
          if k == "eau": await click("#sheet [data-act=hstSwap]")
          await A("closeSheet()")
        await A("S.homeSub = 'stats'; S.statsPer = 'jour'; render()"); await st["pg"].wait_for_timeout(150)
        bad += await J("[...document.querySelectorAll('#app .hsr-sec, #app .hsr-sec *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className).slice(0, 3)")
        check(f"{tag} : la cloche, la bulle, les feuilles et le rangement tiennent dans l'écran", bad == [], bad)
        if loc != "fr-FR":
          miss = await J("[...I18N.miss.keys()].filter(k => /voir|noté|repas|séance|Déplacer|Prévoir|objectif|eau|Annuler|stat|sommeil|poids|accueil|autres|Monter|Descendre|Moyenne|verres|pas aujourd|cette nuit|manger|L$/.test(k))")
          check(f"{loc} : les textes du lot 3 sont traduits", miss == [], miss[:12])
        check(f"{tag} : aucune erreur", not errs, errs[:2])
      await st["b"].close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} en échec"); [print("  -", x) for x in RES["bad"]]
  sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
