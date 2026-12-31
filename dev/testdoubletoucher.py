# Fin de séance : un double toucher sur « Terminer » ne touche jamais un bouton du bilan (« Annuler », « Partager »…), 29/12/2026.
# Aussi : une heure choisie trop tôt pour une séance oubliée, et les messages du bilan (partage, image) bien montrés.
# Lancer : cd dev && python3 build.py --local && PORT=8847 python3 testdoubletoucher.py
import asyncio, json, os, socket, subprocess, sys, time
from testmodifseance import CHROME, D, PAGE
from testfinseance import SEED

PORT = int(os.environ.get("PORT", "8847")); RES = {"ok": 0, "bad": []}
PORT_S = f":{PORT}/"
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:500]})" if not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
TAILLES = ((390, 844), (375, 667), (360, 800), (412, 915), (430, 932), (320, 568))
FINS = {  # la séance, ce qui ouvre la fenêtre, le bouton touché deux fois
  "« Tout est fait », Terminer": ("mk([3,3,3,3,3,3], 44)", "0", ".sdone [data-act=svFinish]"),
  "« Terminer » en haut, tout est fait": ("mk([3,3,3,3,3,3], 44)", "0", "#app [data-act=svFinish]"),
  "« On s'arrête là ? », Terminer": ("mk([3,3,1,0,0,0], 44)", "ACT.finishAsk()", "#sheet [data-act=fsGo]"),
  "« Déjà fini ? », Terminer quand même": ("mk([1,0,0,0,0,0], 2)", "ACT.finishAsk()", "#sheet [data-act=fsGo]"),
  "« Séance oubliée ? », Terminer": ("mk([3,3,1,0,0,0], 300, {}, 200)", "openSheet(foSheet)", "#sheet [data-act=foEnd]")}

async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", accept_downloads=True); pg = await ctx.new_page(); errs = []; pg.set_default_timeout(4000); pg.on("pageerror", lambda e: errs.append(str(e)))
      await pg.add_init_script("window.SHARED = 0; navigator.canShare = d => !window.NOSHARE && !!(d && d.files); navigator.share = async () => { SHARED++; if (window.REFUS) throw new DOMException('x', 'NotAllowedError'); };")
      async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
      async def A(x): await pg.evaluate(f"(() => {{ {x}; }})()")
      async def fresh():
        await (pg.evaluate("localStorage.clear()") if PORT_S in pg.url else pg.goto(f"http://127.0.0.1:{PORT}/{PAGE}")); await pg.reload(); await pg.wait_for_function("typeof ACT === 'object' && document.readyState === 'complete'"); await pg.evaluate(SEED); await A("window.SHARED = 0")
      async def deux(sel, ecart): # deux vrais touchers au même endroit
        x = await pg.locator(sel).first.bounding_box(); cx, cy = x["x"] + x["width"] / 2, x["y"] + x["height"] / 2
        await pg.mouse.click(cx, cy); await pg.wait_for_timeout(ecart); await pg.mouse.click(cx, cy); await pg.wait_for_timeout(250)

      print("===== 1. deux touchers rapides sur « Terminer » : le bilan reste, « Annuler » aussi =====")
      for (w, h) in TAILLES:
        await pg.set_viewport_size({"width": w, "height": h})
        for nom, (m, ouvre, sel) in FINS.items():
          await fresh(); await A("window.L = " + m); await A(ouvre); await pg.wait_for_timeout(350); await deux(sel, 120)
          r = await J("[S.tab, !!liveWorkout(), fsUndoOn(), SHARED, disk(L).live]"); check(f"{w} × {h}, {nom}", r == ["fin", False, True, 0, False], r)
      await pg.set_viewport_size({"width": 390, "height": 844})
      for e in (0, 300, 450):
        await fresh(); await A("window.L = mk([3,3,3,3,3,3], 44)"); await pg.wait_for_timeout(300); await deux(".sdone [data-act=svFinish]", e); r = await J("[S.tab, !!liveWorkout(), fsUndoOn()]"); check(f"{e} ms entre les deux touchers", r == ["fin", False, True], r)

      print("\n===== 2. ouvrir la fenêtre par un double toucher n'y choisit rien =====")
      for (w, h) in TAILLES:
        await pg.set_viewport_size({"width": w, "height": h})
        for nom, m in (("Déjà fini ?", "mk([1,0,0,0,0,0], 2)"), ("On s'arrête là ?", "mk([3,3,1,0,0,0], 44)")):
          for k in ("svFinish", "finishAsk"):
            await fresh(); await A("window.L = " + m); await pg.wait_for_timeout(200); q = f"#app [data-act={k}]"
            if not await pg.locator(q).count(): continue
            await pg.locator(q).first.scroll_into_view_if_needed(); await deux(q, 120); r = await J("[S.tab, !!liveWorkout(), disk(L) && disk(L).live]"); check(f"{w} × {h}, « {nom} » par {k} : la séance continue", r == ["workout", True, True], r)
      await pg.set_viewport_size({"width": 390, "height": 844})

      print("\n===== 3. les boutons répondent ensuite, et les 10 secondes sont entières =====")
      await fresh(); await A("window.L = mk([3,3,3,3,3,3], 44)"); await pg.locator(".sdone [data-act=svFinish]").click(); left = await J("S.fin.undo - Date.now()"); check("« Annuler » garde ses 10 secondes, la séance est déjà enregistrée", 9300 < left <= 10000 and not await J("disk(L).live"), left)
      await pg.wait_for_timeout(700); await pg.locator("[data-act=finUndo]").click(); await pg.wait_for_timeout(200); check("après un instant, « Annuler » marche", await J("!!liveWorkout() && S.tab === 'workout'"))
      await pg.locator(".sdone [data-act=svFinish]").click(); await pg.wait_for_timeout(700); await pg.locator("[data-act=finNext]").dblclick(); await pg.wait_for_timeout(700); check("« Continuer » touché deux fois : la carte, on ne sort pas", await J("[S.tab, S.fin && S.fin.step]") == ["fin", "carte"]); await pg.locator("[data-act=finEnd]").click(); await pg.wait_for_timeout(200); check("« Terminé » aussi", await J("S.tab") == "home")

      await fresh(); await A("setSndKeys({ voiceAsked: false, voice: false }); window.L = mk([3,3,3,3,3,3], 44)"); await pg.locator(".sdone [data-act=svFinish]").click(); await pg.wait_for_timeout(700); await pg.locator("[data-act=finUndo]").click(); await pg.wait_for_timeout(2400)
      check("« Annuler » : la question sur la voix ne s'ouvre pas en pleine séance", await J("[!!S.sheet, S.tab, !!liveWorkout()]") == [False, "workout", True], await J("[!!S.sheet, S.tab]"))

      print("\n===== 4. « Séance oubliée ? », une heure avant la dernière série =====")
      HM = "(t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); })"
      await pg.clock.install(time="2026-12-15T20:00:00")
      for nom, m, choix, veut in (("30 minutes trop tôt", "mk([3,3,1,0,0,0], 260, {}, 210)", "foLast(liveWorkout()) - 30 * 6e4", "LAST"), ("2 minutes trop tôt", "mk([3,3,1,0,0,0], 260, {}, 210)", "foLast(liveWorkout()) - 2 * 6e4", "LAST"), ("20 minutes après", "mk([3,3,1,0,0,0], 260, {}, 210)", "foLast(liveWorkout()) + 20 * 6e4", "LAST + 20 * 6e4")):
        await fresh(); await A("window.L = " + m + "; window.LAST = foLast(liveWorkout()); openSheet(foSheet)"); await pg.locator("#sheet [data-act=foTime]").click(); await pg.locator("#foAt").fill(await J(f"{HM}({choix})")); await pg.locator("#sheet [data-act=foSet]").click(); await pg.clock.run_for(300)
        r = await J(f"[Math.round((Store.get(L).end - ({veut})) / 6e4), Math.round((Store.get(L).end - Store.get(L).start) / 6e4)]"); check(f"{nom} : la fin est la bonne", abs(r[0]) <= 1, r)
      await pg.clock.set_system_time("2026-12-16T04:00:00"); await fresh(); await A("window.L = mk([3,3,1,0,0,0], 300, {}, 250); window.LAST = foLast(liveWorkout()); openSheet(foSheet)"); await pg.locator("#sheet [data-act=foTime]").click(); await pg.locator("#foAt").fill("00:10"); await pg.locator("#sheet [data-act=foSet]").click(); await pg.clock.run_for(300)
      r = await J("[new Date(LAST).getHours(), new Date(Store.get(L).end).getDate(), new Date(Store.get(L).end).getHours(), new Date(Store.get(L).end).getMinutes()]"); check("dernière série à 23 h 50, fin choisie à 0 h 10 : le lendemain, comme avant", r == [23, 16, 0, 10], r)
      await ctx.close(); ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", accept_downloads=True); pg = await ctx.new_page(); pg.set_default_timeout(4000); pg.on("pageerror", lambda e: errs.append(str(e)))
      await pg.add_init_script("window.SHARED = 0; navigator.canShare = d => !window.NOSHARE && !!(d && d.files); navigator.share = async () => { SHARED++; if (window.REFUS) throw new DOMException('x', 'NotAllowedError'); };")

      print("\n===== 5. sur le bilan, un message qui répond à un toucher se voit =====")
      T = "[...document.querySelectorAll('.toast')].map(x => x.innerText).join(' | ')"
      await fresh(); await A("window.L = mk([3,3,1,0,0,0], 44)"); await A("ACT.fsGo()"); await pg.wait_for_timeout(900); check("à l'arrivée : aucun message par-dessus la carte", await J(T) == "", await J(T))
      await pg.locator(".frest [data-act=frOpen]").click(); await pg.locator(".frest [role=checkbox]").first.click(); await pg.wait_for_timeout(300); check("cocher « Ce qu'il restait » : aucun message non plus", await J(T) == "", await J(T))
      await A("window.REFUS = true; ACT.finNext()"); await pg.wait_for_timeout(700); await pg.locator("[data-act=finShare]").click(); await pg.wait_for_timeout(900); check("partage refusé : « Touche encore « Partager » »", "Touche encore" in await J(T), await J(T))
      await A("window.REFUS = false"); n = await J("SHARED"); await pg.locator("[data-act=finShare]").click(); await pg.wait_for_timeout(600); check("le message ne bloque pas « Partager »", await J("SHARED") == n + 1)
      await fresh(); await A("window.NOSHARE = true; window.L = mk([3,3,1,0,0,0], 44)"); await A("ACT.fsGo(); ACT.finNext()"); await pg.wait_for_timeout(900); await pg.locator("[data-act=finShare]").click(); await pg.wait_for_timeout(1200); check("ordinateur : « Image enregistrée dans tes téléchargements »", "Image enregistrée" in await J(T), await J(T))
      check("aucune erreur JavaScript", not errs, errs); await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); sys.exit(1 if RES["bad"] else 0)
if __name__ == "__main__": asyncio.run(main())
