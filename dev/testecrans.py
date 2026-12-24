# Défauts d'écrans (contrôle du 24/12/2026), hors nutrition : une vérification par défaut, écrite pour échouer sur la version d'avant.
# Lancer : cd dev && python3 build.py --local && python3 testecrans.py
#   PORT=…  autre port (refusé s'il est déjà pris) ; DOSSIER=…  dossier qui contient index.local.html (pour essayer une ancienne version) ;
#   CAPTURES=…  dossier où ranger les captures (sans : aucune capture).
import asyncio, os, socket, subprocess, sys, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); W = os.environ.get("DOSSIER", D); PORT = int(os.environ.get("PORT", "8970")); CAP = os.environ.get("CAPTURES")
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
OK, BAD = [], []
def check(name, cond, info=""):
  (OK if cond else BAD).append(name); print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""), flush=True)

# zone vraiment sensible d'un bouton : on part du centre et on s'éloigne point par point, tant que le toucher arrive bien à lui
ZONE = r"""sel => { const e = typeof sel === "string" ? document.querySelector(sel) : sel; if (!e) return null; e.scrollIntoView({ block: "center" });
  const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = (a, b) => { const t = document.elementFromPoint(a, b); return !!t && (t === e || e.contains(t)); };
  const go = (dx, dy) => { let n = 0; while (n < 200 && hit(x + dx * (n + 1), y + dy * (n + 1))) n++; return n; };
  return { w: go(-1, 0) + go(1, 0) + 1, h: go(0, -1) + go(0, 1) + 1, vw: Math.round(r.width), vh: Math.round(r.height) }; }"""
# contraste réel d'un texte : fonds empilés du haut de la page jusqu'à lui, peints dans un petit canvas
CONTRAST = r"""sel => { const e = document.querySelector(sel); if (!e) return null; const c = document.createElement("canvas"); c.width = c.height = 1; const g = c.getContext("2d", { willReadFrequently: true });
  const L = []; for (let x = e; x; x = x.parentElement) L.unshift(getComputedStyle(x).backgroundColor); g.fillStyle = "#fff"; g.fillRect(0, 0, 1, 1); L.forEach(b => { g.fillStyle = b; g.fillRect(0, 0, 1, 1); });
  const px = () => [...g.getImageData(0, 0, 1, 1).data].slice(0, 3), bg = px(); g.fillStyle = getComputedStyle(e).color; g.fillRect(0, 0, 1, 1); const fg = px();
  const lum = p => { const v = p.map(a => { a /= 255; return a <= .03928 ? a / 12.92 : ((a + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, a = lum(fg), b = lum(bg);
  return Math.round((Math.max(a, b) + .05) / (Math.min(a, b) + .05) * 100) / 100; }"""
RECTS = r"""() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; };
  const t = r(".toast"), hit = (a, b) => !!a && !!b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
  const covers = s => [...document.querySelectorAll(s)].filter(e => { const b = e.getBoundingClientRect(); return b.width && hit(t, { x: b.left, y: b.top, r: b.right, b: b.bottom }); }).map(e => e.textContent.trim().slice(0, 30));
  return { t, bar: hit(t, r(".restbar")), pad: hit(t, r(".svpad")), sheet: covers("#sheet .sheet button"), txt: (document.querySelector(".toast") || {}).textContent || "" }; }"""

async def main():
  with socket.socket() as s:
    if s.connect_ex(("127.0.0.1", PORT)) == 0: print(f"port {PORT} déjà pris : PORT=… pour en choisir un autre"); sys.exit(2)
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=W, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--disable-extensions"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, has_touch=True); pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def rt(r):  # aucun vrai réseau
        u = r.request.url
        await (r.continue_() if "127.0.0.1:" in u or u.startswith(("data:", "blob:")) else r.abort())
      await ctx.route("**/*", rt)
      ev, w = pg.evaluate, pg.wait_for_timeout
      async def shot(n):
        if CAP: os.makedirs(CAP, exist_ok=True); await w(250); await pg.screenshot(path=f"{CAP}/{n}.png")
      async def act(a, **k): await ev("([a, k]) => ACT[a]({ dataset: k })", [a, k]); await w(200)
      async def seed():
        await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await w(400); await ev("localStorage.clear()"); await pg.reload(); await w(400)
        await pg.add_script_tag(path=f"{D}/demo_seed.js"); await ev("demoSeed()"); await pg.reload(); await w(600)
      await seed()

      # ---------- n° 4 : « Annuler » de « Modifier le programme » ----------
      async def edit(): await act("tab", v="progs"); await ev("ACT.progOpen({ dataset: { v: progActiveId() } })"); await w(150); await pg.click("[data-act=progEdit]"); await w(200)
      n0 = await ev("Object.keys(progCur()).length")
      await edit(); await pg.click("[data-act=peCancel]"); await w(200)
      check("4. Annuler sans changement : on sort tout de suite", await ev("!S.pe && !S.sheet"))
      await edit(); await pg.click(".pdrow .editrm"); await w(150); await pg.click("[data-act=peRmSOk]"); await w(150); await pg.click("[data-act=peCancel]"); await w(250)
      check("4. Annuler avec un changement : question avant de perdre", await ev("!!S.pe && !!S.sheet && /Quitter sans enregistrer/.test(document.querySelector('#sheet').textContent)")); await shot("04-annuler-programme")
      if await ev("!!S.sheet"):
        await pg.click("#sheet [data-act=closeSheet]"); await w(200)
        check("4. « Continuer à modifier » garde le brouillon", await ev("!!S.pe && !S.sheet") and await pg.locator(".pdrow").count() == n0 - 1)
        await pg.click("[data-act=peCancel]"); await w(200); await pg.click("#sheet [data-act=peQuit]"); await w(200)
        check("4. « Quitter sans enregistrer » : programme inchangé", await ev("!S.pe && !S.sheet") and await ev("Object.keys(progCur()).length") == n0)
      else: await ev("S.pe = null; S.pv = { v: 'list' }; render()")
      await edit(); await pg.fill("#peName", "Autre nom"); await pg.click("[data-act=peCancel]"); await w(250)
      check("4. un nom tapé compte comme un changement", await ev("!!S.pe && !!S.sheet"))
      await ev("closeSheet(); S.pe = null; S.pv = { v: 'list' }; render()")
      await act("progNew"); await pg.click("[data-act=progBlank]"); await w(250); nP = await ev("Object.keys(progRecords()).length"); await pg.click("[data-act=peCancel]"); await w(250)
      check("4. programme vide tout neuf, rien touché : annulé sans question", await ev("!S.pe && !S.sheet") and await ev("Object.keys(progRecords()).length") == nP - 1)

      # ---------- n° 19 : petites zones de « Modifier le programme » ----------
      await edit(); await shot("19-modifier-programme")
      for sel, nom in [(".pdrow .editrm", "« − » rouge"), (".pstep button:first-child", "−"), (".pstep button:last-child", "+"), (".padv summary", "« Réglages avancés »")]:
        z = await ev(ZONE, sel); check(f"19. {nom} : zone d'au moins 44 points", z and z["h"] >= 43 and z["w"] >= 43, z)
      await ev("S.pe = null; S.pv = { v: 'list' }; render()")

      # ---------- n° 5 : Profil › Mes infos ----------
      prof = lambda k: ev(f"profile()['{k}']")
      await act("tab", v="profile"); await pg.fill("#p_height", "181"); await pg.click("nav button[data-v=progress]"); await w(400); await act("tab", v="profile")
      check("5. taille gardée en changeant d'écran", await prof("height") == 181 and await pg.input_value("#p_height") == "181", await prof("height"))
      g0 = await prof("goal"); other = await ev("Object.keys(GOALS).find(k => k !== profile().goal)")
      await pg.fill("#p_height", "183"); await pg.locator(f"[data-act=setGoal][data-v={other}]").click(delay=120); await w(700)
      check("5. taille gardée en touchant un objectif (et l'objectif change)", await prof("height") == 183 and await prof("goal") == other, [await prof("height"), g0, await prof("goal")])
      await act("tab", v="profile"); await pg.fill("#p_age", "31"); await pg.click("#p_height"); await w(150)
      check("5. petit « Enregistré » en quittant la case", "Enregistré" in " ".join(await pg.locator(".toast").all_inner_texts())); await shot("05-mes-infos")
      foc = await ev("document.activeElement && document.activeElement.id"); await w(700)
      check("5. la case suivante garde le clavier", foc == "p_height" and await ev("document.activeElement.id") == "p_height" and await prof("age") == 31, foc)
      await pg.fill("#p_height", ""); await pg.click("h1"); await w(700)
      check("5. case vidée : l'ancienne valeur reste", await prof("height") == 183 and await pg.input_value("#p_height") == "183", await prof("height"))
      await pg.fill("#p_manualKcal", "2400"); await pg.click("h1"); await w(700); k1 = await prof("manualKcal"); await pg.fill("#p_manualKcal", ""); await pg.click("h1"); await w(700)
      check("5. kcal manuelles : notées, puis vidées = auto", k1 == 2400 and await prof("manualKcal") is None, [k1, await prof("manualKcal")])
      await pg.fill("#p_height", "177"); await pg.click("[data-act=saveProfile]"); await w(700)
      check("5. le bouton « Enregistrer » marche toujours", await prof("height") == 177)

      # ---------- n° 14 : position gardée au retour ----------
      for nom, go, back, pre in [
        ("Tous mes exercices", "ACT.pgSub({ dataset: { v: 'exos' } })", "[data-act=pgBack]", "S.progSub = null; S.progTab = 'exos'; ACT.tab({ dataset: { v: 'progress' } })"),
        ("Stats du jour", "ACT.statsOpen()", "[data-act=statsBack]", "S.homeSub = null; ACT.tab({ dataset: { v: 'home' } })")]:
        await ev(pre); await w(400); await ev("window.scrollTo(0, 316)"); await w(100); y0 = await ev("window.scrollY"); await ev(go); await w(300); top = await ev("window.scrollY"); await pg.click(back); await w(400); y1 = await ev("window.scrollY")
        check(f"14. {nom} : retour à la même place", y0 > 100 and top == 0 and abs(y1 - y0) <= 2, [y0, top, y1])
      await pg.set_viewport_size({"width": 390, "height": 520})  # écran bas : la page Explorer défile
      await ev("S.pv = { v: 'list' }; S.pvFrom = null; ACT.tab({ dataset: { v: 'explore' } })"); await w(400); await ev("window.scrollTo(0, 250)"); await w(100); y0 = await ev("window.scrollY")
      await ev("ACT.progOpen({ dataset: { v: 'cat:' + PROG_CAT[0].id } })"); await w(250); await pg.click("[data-act=progBack]"); await w(400); y1 = await ev("window.scrollY")
      check("14. fiche d'un programme ouverte depuis Explorer : retour à la même place", y0 > 100 and abs(y1 - y0) <= 2 and await ev("S.tab") == "explore", [y0, y1])
      await pg.set_viewport_size({"width": 390, "height": 844})
      await ev("S.progSub = null; S.progTab = 'exos'; ACT.tab({ dataset: { v: 'progress' } })"); await ev("window.scrollTo(0, 316); ACT.pgSub({ dataset: { v: 'exos' } })"); await w(200); await pg.click("nav button[data-v=home]"); await w(300); await ev("ACT.homeRecs()"); await w(300); await pg.click("[data-act=pgBack]"); await w(300)
      check("14. sous-écran ouvert depuis l'Accueil : pas de vieille position", await ev("window.scrollY") == 0, await ev("window.scrollY"))

      # ---------- n° 17 : Progrès › Corps ----------
      await ev("S.progSub = null; S.progTab = 'corps'; ACT.tab({ dataset: { v: 'progress' } })"); await w(600)
      col = await ev("(() => { const f = e => e && getComputedStyle(e).backgroundColor; return [f(document.querySelector('[data-act=blOpen]')), f(document.querySelector('[data-file=physique]')?.closest('label'))]; })()")
      check("17. un seul bouton plein : « Ajouter une photo » est en second plan", col[0] and col[1] and col[0] != col[1], col)
      await ev("document.querySelector('[data-file=physique]')?.closest('.card').scrollIntoView({ block: 'end' })"); await shot("17-corps")

      # ---------- séance en cours : n° 9, 13, 16, 20 ----------
      await seed(); await ev("ACT.startW({ dataset: { v: Object.keys(program())[0] } }); ACT.tab({ dataset: { v: 'workout' } }); svPend(0, SVR.setKindPending(svRows(0), 0, 'w')); render()"); await w(500)
      check("20. séance en cours : la page ne glisse pas sur le côté", await ev("document.documentElement.scrollWidth") == 390, await ev("document.documentElement.scrollWidth"))
      h = await ev("(() => { const r = document.querySelector('.svhdr').getBoundingClientRect(); return [r.left, r.right]; })()"); check("20. l'en-tête va d'un bord à l'autre", h == [0, 390], h); await shot("09-seance")
      for sel, nom in [(".svrow .svco", "✓"), (".svrow .svcv[data-f=w]", "kg"), (".svrow .svcv[data-f=r]", "reps"), (".svrow .svcn", "numéro de série"), (".svrest", "repos")]:
        z = await ev(ZONE, sel); check(f"9. {nom} : zone d'au moins 44 points", z and z["h"] >= 43 and z["w"] >= 43, z)
      z = await ev("""() => { const R = [...document.querySelectorAll('.svrow')].slice(0, 2).map(r => r.querySelector('.svco')); R[0].scrollIntoView({ block: 'center' }); const a = R[0].closest('.svrow').getBoundingClientRect(), x = R[0].getBoundingClientRect().left + 20;
        const at = y => document.elementFromPoint(x, y)?.closest('.svco'); return [at(a.bottom - 2) === R[0], at(a.bottom + 2) === R[1]]; }""")
      check("9. entre deux lignes : chaque ✓ garde sa ligne", z == [True, True], z)
      for d, nom in [(False, "clair"), (True, "sombre")]:
        await ev(f"document.documentElement.classList.toggle('dark', {str(d).lower()})"); await w(300)
        c = await ev(CONTRAST, ".svnum.k-w"); check(f"16. « W » lisible, thème {nom}", c and c >= 4.5, c)
        await ev("document.querySelector('.svrow').classList.add('ok')"); c = await ev(CONTRAST, ".svnum.k-w"); check(f"16. « W » lisible sur une ligne verte (validée), thème {nom}", c and c >= 4.5, c); await ev("document.querySelector('.svrow').classList.remove('ok')")
        c = await ev(CONTRAST, ".svbox:not(.typed)"); check(f"16. valeurs proposées lisibles, thème {nom}", c and c >= 4.5, c)
        t = await ev("(() => { const p = document.querySelector('.svbox:not(.typed)'), d = document.createElement('span'); d.className = 'svbox typed'; p.parentElement.appendChild(d); const r = getComputedStyle(d).color !== getComputedStyle(p).color; d.remove(); return r; })()")
        check(f"16. la valeur proposée reste plus pâle qu'une valeur tapée, thème {nom}", t); await shot(f"16-{nom}")
      await ev("document.documentElement.classList.remove('dark')")
      REC = "toast('🏆 Nouveau record : volume max (série) !')"
      await ev("restStart(liveWorkout().ex[0].id, false)"); await w(200); await ev("window.scrollTo(0, 0)"); await ev(REC); await w(200); r = await ev(RECTS); check("13. message de record : pas sur la barre de repos", r["t"] and not r["bar"], r); await shot("13-repos")
      await pg.click(".svrow .svcv[data-f=w]"); await w(400); await ev(REC); await w(200); r = await ev(RECTS); check("13. pavé ouvert : ni sur la barre de repos, ni sur les touches", r["t"] and not r["bar"] and not r["pad"], r); await shot("13-pave")
      await act("svPadClose"); await ev("restStop()"); await pg.click(".svrow .svcv[data-f=w]"); await w(400); await ev(REC); await w(200); r = await ev(RECTS); check("13. pavé ouvert sans repos : pas sur les touches", r["t"] and not r["pad"], r)
      await act("svPadClose"); await pg.click(".svrow .svco"); await w(400)
      for rest in (True, False):
        await ev("restStart(liveWorkout().ex[0].id, false)" if rest else "restStop()"); await act("finishAsk"); await w(200); await ev(REC); await w(200); r = await ev(RECTS)
        check(f"13. « Terminer la séance ? » {'avec' if rest else 'sans'} repos : aucun choix caché", r["t"] and not r["sheet"] and not r["bar"], r)
        if rest: await shot("13-terminer")
        await ev("closeSheet()")
      check("13. le message ne prend jamais un toucher destiné à ce qu'il y a dessous", await ev("getComputedStyle(document.querySelector('.toast')).pointerEvents") == "none")
      await ev("restStop(); homeUndoToast('essai')"); check("13. un message avec « Annuler » se touche toujours", await ev("getComputedStyle(document.querySelector('.htoast')).pointerEvents") != "none"); await ev("document.querySelectorAll('.toast').forEach(x => x.remove())")
      # « Modifier la séance » (séance terminée)
      await seed(); await ev("mfOpen(workouts().filter(x => !x.live).slice(-1)[0]._id)"); await w(500)
      check("20. « Modifier la séance » : la page ne glisse pas sur le côté", await ev("S.tab") == "modif" and await ev("document.documentElement.scrollWidth") == 390, [await ev("S.tab"), await ev("document.documentElement.scrollWidth")]); await shot("20-modifier-seance")
      z = await ev(ZONE, ".svrow .svcv"); check("9. « Modifier la séance » : cases d'au moins 44 points", z and z["h"] >= 43 and z["w"] >= 43, z)
      # Progrès › Corps sans aucune pesée : pas de graphique vide gradué de 0 à 1 (vu sur l'iPhone le 24/12) ; dès la première pesée, la courbe
      await ev("localStorage.clear()"); await pg.reload(); await w(500); await ev("S.tab = 'progress'; S.progTab = 'corps'; render()"); await w(300)
      check("poids jamais noté : une phrase, pas de graphique vide", await ev("!document.querySelector('#chW') && document.body.innerText.includes('Ta courbe de poids')")); await shot("poids-vide")
      await ev("Store.set('d-' + todayKey(), Object.assign({}, day(todayKey()), { weight: 70 })); render()"); await w(300)
      check("première pesée : la courbe apparaît", await ev("!!document.querySelector('#chW') && !document.body.innerText.includes('Ta courbe de poids')"))
      check("aucune erreur de page", not errs, errs[:3])
      try: await asyncio.wait_for(b.close(), 15)
      except Exception: pass
  finally: srv.terminate()
  print(f"\n{len(OK)}/{len(OK) + len(BAD)} vérifications réussies"); [print("  FAIL", x) for x in BAD]
  sys.exit(1 if BAD else 0)
asyncio.run(main())
