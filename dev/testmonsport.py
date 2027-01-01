# « Mon entraînement » : une seule question du coach (autres sports), la carte du Profil, et ce que le coach reçoit. PORT=8957 python3 testmonsport.py
import asyncio, json, os, socket, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8957")); CHROME = (os.environ.get("CHROME") or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"); SHOT = os.environ.get("SHOT")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:500]})" if not cond else ""), flush=True)
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]); ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", device_scale_factor=2)
      await ctx.route(lambda u: u.startswith("http") and "127.0.0.1" not in u, lambda r: r.abort()); pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
      async def tab(t): await pg.evaluate(f"ACT.tab({{ dataset: {{ v: '{t}' }} }})"); await pg.wait_for_timeout(250)
      async def neuf(prof=None):
        await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(700)
        await pg.evaluate("p => Store.set('profile', p)", dict({"pv": 2, "sex": "f", "age": 30, "height": 165, "weight": 60, "goal": "maintien"}, **(prof or {})))
      async def shot(n):
        if SHOT: await pg.wait_for_timeout(350); await pg.screenshot(path=f"{SHOT}/{n}.png")
      asked = "document.querySelectorAll('[data-act=mspPass]').length"
      print("\n===== 1. la question, une seule fois ====="); await neuf(); await tab("coach")
      check("première ouverture : la question, sans le reste du coach", await J(asked) == 1 and await pg.locator("#chatIn").count() == 0)
      check("« Voir mes conseils » attend une réponse", await pg.locator("[data-act=mspOk]").is_disabled()); await shot("1-question")
      sz = await J("[...document.querySelectorAll('.mspq button')].map(b => b.getBoundingClientRect()).filter(r => r.height < 44 || r.right > innerWidth).length"); check("boutons assez grands, rien ne dépasse", sz == 0, sz)
      await pg.click(".mspq [data-v=Course]"); await pg.click(".mspq [data-act=mspAdd]"); await pg.fill("#mspIn", "  escalade <b>"); await pg.press("#mspIn", "Enter")
      check("sport ajouté à la main, sans code exécuté", await J("S.msp.sp") == ["Course", "Escalade <b>"] and await pg.locator(".mspq .chip b").count() == 0, await J("S.msp.sp")); await shot("2-reponse")
      await pg.click("[data-act=mspOk]"); check("réponse gardée, le coach s'ouvre", await J("profile().trSports") == ["Course", "Escalade <b>"] and await pg.locator("#chatIn").count() == 1)
      await pg.reload(); await pg.wait_for_timeout(600); await tab("coach"); check("plus jamais demandé", await J(asked) == 0); check("le coach le reçoit", "Autres sports : Course, Escalade <b>." in await J("iaCtx('coach')"))
      print("\n===== 2. passer, aucun ====="); await neuf(); await tab("coach"); await pg.click("[data-act=mspPass]"); await tab("home"); await tab("coach")
      check("« Passer » : le coach s'ouvre, plus de question, rien d'inventé", await J(asked) == 0 and "Autres sports" not in await J("iaCtx('coach')"))
      await neuf(); await tab("coach"); await pg.click(".mspq [data-v=Foot]"); await pg.click(".mspq [data-v=Aucun]"); check("« Aucun » enlève les sports choisis", await J("[S.msp.sp, S.msp.none]") == [[], True])
      await pg.click("[data-act=mspOk]"); check("« Aucun » : le coach le sait", await J("profile().trSports") == [] and "Autres sports : aucun." in await J("iaCtx('coach')"))
      print("\n===== 3. pas de question inutile ====="); await neuf({"appMode": "nutri"}); await tab("coach"); check("app pour la nutrition seule : pas demandé", await J(asked) == 0)
      await neuf(); await pg.evaluate("saveDay(addDays(todayKey(), -2), { entries: [], acts: [{ type: 'Vélo', min: 30, kcal: 200 }] })"); await tab("coach"); check("sport déjà noté dans le journal : pas demandé", await J(asked) == 0)
      await neuf({"trSports": "natation"}); await tab("coach"); check("ancien texte libre : lu, pas redemandé", await J(asked) == 0 and "Autres sports : natation." in await J("iaCtx('coach')"))
      print("\n===== 4. Profil ====="); await neuf({"trAsked": True}); await pg.evaluate("rgGo('entrainement')"); L = await J("[...document.querySelectorAll('[data-act=mspOpen] .rgv')].map(x => x.innerText.replace('›', '').trim())")
      check("tout vide : « À choisir », jamais le programme montré d'office", L == ["À choisir"] * 3, L)
      await pg.click("[data-act=mspOpen][data-v=level]"); await shot("3-niveau"); await pg.click(".mspopt[data-v='1']"); check("niveau enregistré, et suivi par les exercices conseillés", await J("[profile().level, userLevel()]") == [1, 1])
      await pg.click("[data-act=mspOpen][data-v=split]"); await shot("4-seances"); await pg.click(".mspopt[data-v='Haut / bas']"); await pg.click("[data-act=mspOpen][data-v=sports]"); await pg.click("#sheet [data-v=Yoga]"); await pg.click("#sheet [data-act=mspOk]")
      L = await J("[...document.querySelectorAll('[data-act=mspOpen] .rgv')].map(x => x.innerText.replace('›', '').trim())"); check("la carte montre les 3 réponses", L == ["Débutant", "Haut / bas", "Yoga"] and await J("!S.sheet"), L)
      x = await J("iaCtx('coach')"); check("le coach reçoit les 3", all(t in x for t in ["débutant (moins de 6 mois", "séances : Haut / bas.", "Autres sports : Yoga."]), x); check("la cuisine ne les reçoit pas", "Yoga" not in await J("iaCtx('cuisine')"))
      await pg.evaluate("document.querySelector('.rgcard').scrollIntoView({ block: 'center' })"); await shot("5-profil")
      await pg.click("[data-act=mspOpen][data-v=level]"); await pg.click("#sheet .mspopt[data-v='']"); check("« Je ne sais pas » : plus de niveau envoyé", await J("profile().level") is None and "Niveau" not in await J("iaCtx('coach')"))
      await pg.evaluate("Store.set('program', { active: 'x1', progs: { x1: { name: 'Force 3 jours', src: 'perso', sessions: {}, adv: {} } }, only: true, templates: { 'Jour A': { ex: [] }, 'Jour B': { ex: [] } } })"); await pg.click("[data-act=mspOpen][data-v=split]"); await pg.click("#sheet .mspopt[data-v='']")
      L = await J("document.querySelectorAll('[data-act=mspOpen] .rgv')[1].innerText"); check("programme choisi : ses séances viennent toutes seules", "Force 3 jours" in L and "Programme choisi : Force 3 jours (Jour A, Jour B)." in await J("iaCtx('coach')"), L)
      await neuf({"level": "constructor", "trSports": [{"a": 1}, "x" * 500], "trSplit": ["y"]}); await tab("profile"); x = await J("iaCtx('coach')"); check("profil abîmé : rien ne casse, longueur limitée", "Niveau" not in x and "x" * 31 not in x and "function" not in x, x[:400])
      print("\n===== 5. sombre et petit écran ====="); await neuf(); await pg.evaluate("ACT.setTheme({ dataset: { v: 'sombre' } })"); await tab("coach"); await shot("6-question-sombre")
      await pg.set_viewport_size({"width": 320, "height": 568}); await tab("coach"); check("petit écran : rien ne dépasse", await J("document.documentElement.scrollWidth <= innerWidth")); check("aucune erreur", not errs, errs)
      print(f"\n{RES['ok']} OK, {len(RES['bad'])} KO", RES["bad"] or "", flush=True)
      try: await asyncio.wait_for(b.close(), 10) # Chrome tarde parfois à se fermer
      except asyncio.TimeoutError: print("(navigateur fermé de force)", flush=True); srv.terminate(); os._exit(1 if RES["bad"] else 0)
  finally: srv.terminate()
  sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
