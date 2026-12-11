# Refus d'exercice 🚫 (décidé avec Vuthy le 29/11) : remplaçants de la salle, même règle que les variantes pour les séries
# déjà faites, « Juste le retirer » ne supprime plus de séries, exercices écartés remis depuis Profil → Séance.
# Lancer depuis dev/ après build.py --local : python3 testrefus.py
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8807")); SH = f"{D}/shots/refus/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
      W = lambda: J("liveWorkout().ex.map(e => [e.id, (e.sets || []).length, !!e.done])")
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(600)
      await pg.evaluate("ACT.startW({dataset:{v:'Pecs/Dos'}})"); await pg.wait_for_timeout(300)
      ids = [e[0] for e in await W()]
      alts = await J("refuseAlts(0)")
      check("jusqu'à 4 remplaçants, aucun déjà dans la séance", 1 <= len(alts) <= 4 and not set(alts) & set(ids), alts)
      # 1) sans série : le remplaçant prend la place
      r = await J(f"takeAlt(0, '{alts[0]}', false)"); w = await W()
      check("sans série : le remplaçant prend la place", w[0][0] == alts[0] and len(w) == len(ids) and not r["added"], w[0])
      # 2) avec séries : elles restent sur l'ancien (terminé), le remplaçant s'ajoute dessous
      await pg.evaluate("updW(o => { o.ex[0].sets.push({w:40,r:8,rir:null,wu:false,t:1},{w:40,r:7,rir:null,wu:false,t:2}); })")
      a2 = await J("refuseAlts(0)"); r = await J(f"takeAlt(0, '{a2[0]}', false)"); w = await W()
      check("avec 2 séries : l'ancien garde ses 2 séries et passe terminé", w[0] == [alts[0], 2, True], w[0])
      check("le remplaçant s'ajoute juste dessous, vide", w[1] == [a2[0], 0, False] and r["added"] and len(w) == len(ids) + 1, w[1])
      # 3) « Juste le retirer » : sans série → quitte la séance ; avec séries → terminé, séries gardées
      n0 = len(w); last = w[-1][0]
      r = await J(f"dropEx({n0 - 1}, false)"); w = await W()
      check("retirer sans série : l'exercice quitte la séance", len(w) == n0 - 1 and last not in [e[0] for e in w] and not r["kept"])
      await pg.evaluate("updW(o => { o.ex[1].sets.push({w:30,r:10,rir:null,wu:false,t:3}); })")
      r = await J("dropEx(1, false)"); w = await W()
      check("retirer avec 1 série : passe terminé, la série reste", w[1][1] == 1 and w[1][2] and r["kept"] and len(w) == n0 - 1, w[1])
      # 4) écarter pour toujours, puis remettre
      k = 2; old = w[k][0]; a3 = await J(f"refuseAlts({k})")
      await J(f"takeAlt({k}, '{a3[0]}', true)")
      check("« Ne plus jamais » : exercice écarté", old in await J("[...banned()]"))
      check("et retiré des programmes", all(old not in t["ex"] for t in (await J("Object.values(program())"))))
      check("un exercice écarté n'est plus proposé", old not in await J(f"replacementsFor('{a3[0]}')"))
      # 5) web : confirmation avec séries, puis Profil → Exercices écartés → Remettre
      await pg.evaluate("updW(o => { o.ex[3].sets.push({w:20,r:12,rir:null,wu:false,t:4}); }); S.tab = 'workout'; render(); ACT.refuse({dataset:{i:'3'}})"); await pg.wait_for_timeout(300)
      await pg.screenshot(path=SH + "feuille_refus.png")
      nm = await J("getEx(liveWorkout().ex[3].id).name")
      await pg.locator(".sheet [data-act=refusePick]").first.click(); await pg.wait_for_timeout(250)
      txt = await pg.locator(".sheet").inner_text()
      check("web, avec une série : « Ta série de … reste notée. On continue avec … ? »", f"Ta série de {nm} reste notée." in txt and "On continue avec" in txt, txt[:80])
      await pg.locator(".sheet [data-act=varGo]").click(); await pg.wait_for_timeout(250); w = await W()
      check("web : après « Continuer », la série reste sur l'ancien", w[3][1] == 1 and w[3][2] and w[4][1] == 0, w[3:5])
      await pg.evaluate("S.tab = 'profile'; render()"); await pg.wait_for_timeout(300)
      card = pg.locator(".card:has(h2:text-is('Séance'))")
      check("Profil → Séance : « Exercices masqués » avec le nom (renommé le 09/12, C7)", "Exercices masqués" in await card.inner_text() and (await J(f"getEx('{old}').name")) in await card.inner_text())
      await pg.screenshot(path=SH + "profil_ecartes.png")
      await card.locator(f"[data-act=unban][data-v='{old}']").click(); await pg.wait_for_timeout(300)
      check("« Remettre » : l'exercice n'est plus écarté", old not in await J("[...banned()]"))
      check("la liste disparaît quand il n'y en a plus", "Exercices masqués" not in await pg.locator(".card:has(h2:text-is('Séance'))").inner_text())
      check("aucune erreur JS", not errs, errs[:2])
      await b.close()
  finally:
    srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
asyncio.run(main())
