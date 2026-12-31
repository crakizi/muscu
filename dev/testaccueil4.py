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
      check("cloche : là dès le premier jour, sans chiffre", await has("#app .hbell") and not await has("#app .hbell-n"))
      check("cloche : rien ne s'ouvre tout seul", await J("!S.sheet"))
      await click("#app .hbell")
      check("cloche vide : « Rien à voir pour l'instant. »", await txt("#sheet .hbl-0") == "Rien à voir pour l'instant.", await txt("#sheet"))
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
      check("« Tout marquer comme vu » : la cloche est vide", await J("homeBellItems().length") == 0 and not await has("#app .hbell-n"))
      await click("#app .hbell"); check("… et le dit", await txt("#sheet .hbl-0") == "Rien à voir pour l'instant.")
      await A("closeSheet(); window.homeBellMore = undefined")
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
      await reload(); check("… et y reste après rechargement", await ents(PW) == e0 + 1)
      # un jour oublié : sans reproche
      await fresh(first=True); await home(); await click(f".hday[data-v='{TUE}']")
      b = await txt("#app .hdb")
      check("jour oublié : « Rien de noté ce jour-là »", "Rien de noté ce jour-là." in b, b)
      check("jour oublié : pas de reproche", not any(w in b.lower() for w in ["oubli", "manqu", "raté", "dommage"]), b)
      check("jour oublié : « Ajouter un repas » et « Ajouter une séance »", await J("[...document.querySelectorAll('.hdb .hdb-b button')].map(b => b.textContent)") == ["Ajouter un repas", "Ajouter une séance"])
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
      await A(f"homeDaySet('{SUN}', 'muscu')"); await home(); await click(f".hday[data-v='{SAT}']"); await click(".hdb [data-act=homeMove]"); await click(f".hdb-d[data-v='{SUN}']")
      check("jour déjà pris : on le dit, Déplacer reste grisé", "Ce jour a déjà une séance : choisis-en un autre." in await txt("#app .hdb") and await J("document.querySelector('.hdb [data-act=homeMoveOk]').disabled"))
      await click(".hdb [data-act=homeMoveX]"); check("Annuler le déplacement : la bulle du jour revient", await has(".hdb [data-act=homeMove]"))
      await click(".hdb [data-act=homeDayAdd]")
      check("« Prévoir un repas » : la feuille d'ajout sur ce jour", await J("[S.day, !!S.sheet]") == [SAT, True])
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
      check("eau : + 250 puis + 500 = 0,75 L", await J(f"hstEau('{TODAY}')") == 750 and "0,8 L" in await txt("#sheet .hsh-v"), [await J(f"hstEau('{TODAY}')"), await txt("#sheet .hsh-v")])
      check("eau : la case de l'accueil dit pareil", "0,8 L" in await txt("#app .hst-c[data-k=eau]"), await txt("#app .hst-c[data-k=eau]"))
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
