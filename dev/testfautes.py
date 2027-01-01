# Décision 7 de la Séance (18/12) : faute de frappe.
# 1) « C'est bon ? » seulement si le chiffre est énorme par rapport à d'habitude pour cet exercice (ou impossible la 1re fois) ;
# 2) « Annuler » pendant 5 s après le retrait d'un exercice de la séance et après « Les retirer » (séries pas faites).
# Les règles du web (dev/src/seancerows.js, SVR.bigAsk / bigMsg) et de l'iPhone (mobile/src/data/seance-rows.ts) donnent
# les mêmes réponses, comparées à des attendus écrits à la main.
# Lancer : cd dev && python3 build.py --local && PORT=8821 python3 testfautes.py   (captures : SHOTS=<dossier>)
import asyncio, json, os, shutil, subprocess, sys, time

D = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(D, "..", "mobile", "src", "data"); PORT = int(os.environ.get("PORT", "8821"))
SHOTS = os.environ.get("SHOTS", "")
CHROME = (os.environ.get("CHROME") or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
NODE = shutil.which("node") or os.path.expanduser("~/.local/node/bin/node")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:400]})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

def P(nR=0, maxW=0, maxR=0, maxSec=0, maxKm=0): return {"nR": nR, "maxW": maxW, "maxR": maxR, "maxVol": 0, "minAid": None, "maxSec": maxSec, "maxKm": maxKm}
H = P(nR=12, maxW=80, maxR=10)
# [nom, valeurs, mesure, maxima d'avant (None = 1re fois), attendu écrit à la main]
CASES = [
  ["charge habituelle", {"w": 80, "r": 8}, "wr", H, None],
  ["800 au lieu de 80", {"w": 800, "r": 8}, "wr", H, {"f": "w", "v": 800, "h": 80}],
  ["95 kg pour 60 d'habitude (plus de 1,5 fois et 10 kg de plus)", {"w": 95, "r": 8}, "wr", P(nR=5, maxW=60, maxR=10), {"f": "w", "v": 95, "h": 60}],
  ["85 kg pour 60 : pas énorme", {"w": 85, "r": 8}, "wr", P(nR=5, maxW=60, maxR=10), None],
  ["16 kg pour 10 : moins de 10 kg d'écart", {"w": 16, "r": 10}, "wr", P(nR=5, maxW=10, maxR=12), None],
  ["80 reps pour 12 d'habitude", {"w": 60, "r": 80}, "wr", P(nR=5, maxW=60, maxR=12), {"f": "r", "v": 80, "h": 12}],
  ["20 reps pour 12 : pas énorme", {"w": 60, "r": 20}, "wr", P(nR=5, maxW=60, maxR=12), None],
  ["1re fois : 600 kg", {"w": 600, "r": 5}, "wr", None, {"f": "w", "v": 600, "h": None}],
  ["1re fois : 450 kg passe", {"w": 450, "r": 5}, "wr", None, None],
  ["1re fois : 150 reps", {"w": 20, "r": 150}, "wr", None, {"f": "r", "v": 150, "h": None}],
  ["poids du corps : 300 reps pour 20", {"w": 0, "r": 300}, "r", P(nR=5, maxR=20), {"f": "r", "v": 300, "h": 20}],
  ["durée : 10 min pour 1 min d'habitude", {"sec": 600}, "time", P(maxSec=60), {"f": "sec", "v": 600, "h": 60}],
  ["durée : 1 min 30 pour 1 min passe", {"sec": 90}, "time", P(maxSec=60), None],
  ["durée 1re fois : plus d'une heure", {"sec": 4000}, "time", None, {"f": "sec", "v": 4000, "h": None}],
  ["distance : 50 km pour 5 d'habitude", {"km": 50, "sec": 3000}, "dist", P(maxKm=5, maxSec=1800), {"f": "km", "v": 50, "h": 5}],
  ["lesté : 1re charge ajoutée de 25 kg passe", {"w": 25, "r": 8}, "lest", P(nR=5, maxW=0, maxR=12), None],
  ["séries sans reps avant : 600 kg demandé", {"w": 600, "r": 5}, "wr", P(maxSec=30), {"f": "w", "v": 600, "h": None}],
]
MSGS = [
  [{"f": "w", "v": 800, "h": 80}, "800 kg : beaucoup plus que d'habitude (au plus 80 kg)."],
  [{"f": "w", "v": 600, "h": None}, "600 kg : c'est énorme pour une première fois."],
  [{"f": "w", "v": 102.5, "h": 60}, "102,5 kg : beaucoup plus que d'habitude (au plus 60 kg)."],
  [{"f": "r", "v": 80, "h": 12}, "80 reps : beaucoup plus que d'habitude (au plus 12 reps)."],
  [{"f": "sec", "v": 600, "h": 60}, "10:00 : beaucoup plus que d'habitude (au plus 1:00)."],
  [{"f": "km", "v": 50, "h": 5}, "50 km : beaucoup plus que d'habitude (au plus 5 km)."],
]
BODY = "const out = { ask: CASES.map(c => R.bigAsk(c[1], c[2], c[3])), msg: MSGS.map(m => R.bigMsg(m[0])) };"
DATA = f"const CASES = {json.dumps(CASES)}, MSGS = {json.dumps(MSGS)};"

def node_side():
  src = "import * as R from './seance-rows.ts';\n" + DATA + "\n" + BODY + "\nconsole.log(JSON.stringify(out));"
  f = os.path.join(M, "_fautes.tmp.mjs"); open(f, "w", encoding="utf-8").write(src)
  try: r = subprocess.run([NODE, "--experimental-strip-types", "--no-warnings", f], capture_output=True, text=True, cwd=M)
  finally: os.remove(f)
  if r.returncode: print(r.stderr[-1200:]); return None
  return json.loads(r.stdout.strip().splitlines()[-1])

def rules(o, side):
  if not o: check(f"{side} : les règles se chargent", False); return
  for c, got in zip(CASES, o["ask"]): check(f"{side} · {c[0]}", got == c[4], got)
  for m, got in zip(MSGS, o["msg"]): check(f"{side} · message « {m[1]} »", got == m[1], got)

async def web_side():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR"); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:220]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def click(sel, wait=250): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def shot(n, dark=False):
        if not SHOTS: return
        await pg.emulate_media(color_scheme="dark" if dark else "light"); await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); typeof applyTheme === 'function' && applyTheme()"); await pg.wait_for_timeout(250)
        await pg.screenshot(path=os.path.join(SHOTS, n + ("-sombre" if dark else "-clair") + ".png"))
      await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(500)
      rules(json.loads(await pg.evaluate("(() => { const R = SVR; " + DATA + BODY + " return JSON.stringify(out); })()")), "web")
      await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(700)
      await A("ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(200)
      await A("ACT.startW({ dataset: { v: 'Jambes' } })"); await pg.wait_for_timeout(400)
      check("séance Jambes commencée (squat en premier)", await J("liveWorkout().ex[0].id") == "squat", await J("liveWorkout() && liveWorkout().ex.map(e => e.id)"))
      async def typ(i, k, f, v):
        await click(f"[data-act=svCell][data-i='{i}'][data-r='{k}'][data-f={f}]", 120)
        for c in v: await pg.click(f".svpad [data-act=svKey][data-v='{c}']")
      async def row(i): return await J(f"svRows({i}).findIndex(x => !x.logged && x.kind !== 'w')")
      async def nsets(i): return await J(f"liveWorkout().ex[{i}].sets.length")
      sheet = "#sheet"
      async def sheet_txt(): return (await pg.inner_text("#sheet .sheet")) if await pg.locator("#sheet .sheet").count() else ""

      # ===== 1. « C'est bon ? » =====
      k = await row(0); n0 = await nsets(0)
      await typ(0, k, "w", "1000"); await typ(0, k, "r", "8"); await click(f"[data-act=svOk][data-i='0'][data-r='{k}']", 400)
      t = await sheet_txt()
      check("squat 1000 kg : la question « C'est bon ? » s'ouvre", "C'est bon ?" in t and "1000 kg" in t and "au plus" in t, t)
      check("tant qu'on n'a pas répondu, la série n'est pas notée", await nsets(0) == n0)
      await shot("f1-cest-bon")
      if SHOTS: await shot("f1-cest-bon", dark=True); await A("localStorage.setItem('muscu_theme', 'clair'); typeof applyTheme === 'function' && applyTheme()"); await pg.emulate_media(color_scheme="light")
      btns = await J("[...document.querySelectorAll('#sheet button')].map(b => b.textContent.trim())")
      check("deux boutons : « Corriger » puis « Oui, c'est bon »", btns[:2] == ["Corriger", "Oui, c'est bon"], btns)
      await click("#sheet [data-act=svBigFix]", 300)
      check("« Corriger » : rien de noté, le pavé s'ouvre sur la charge de la ligne", await nsets(0) == n0 and await J("svSt().focus") == {"i": 0, "row": k, "field": "w"}, await J("svSt().focus"))
      await A("svClose()")
      await click(f"[data-act=svOk][data-i='0'][data-r='{k}']", 400)
      check("✓ à nouveau : la question revient", "C'est bon ?" in await sheet_txt())
      await click("#sheet [data-act=svBigOk]", 400)
      check("« Oui, c'est bon » : la série 1000 × 8 est notée", await nsets(0) == n0 + 1 and await J("liveWorkout().ex[0].sets.slice(-1)[0].w") == 1000, await J("liveWorkout().ex[0].sets.slice(-1)[0]"))
      await A("if (S.sheet) closeSheet()")
      k = await row(0); await typ(0, k, "w", "1000"); await typ(0, k, "r", "8"); await click(f"[data-act=svOk][data-i='0'][data-r='{k}']", 400)
      check("1000 kg une 2e fois dans la même séance : plus de question (c'est devenu l'habitude du jour)", await nsets(0) == n0 + 2 and "C'est bon ?" not in await sheet_txt())
      await A("if (S.sheet) closeSheet()")
      k = await row(1); n1 = await nsets(1)
      await typ(1, k, "w", "180"); await typ(1, k, "r", "8"); await click(f"[data-act=svOk][data-i='1'][data-r='{k}']", 400)
      check("presse 180 × 8 (charge habituelle) : notée sans question", await nsets(1) == n1 + 1 and "C'est bon ?" not in await sheet_txt())
      await A("if (S.sheet) closeSheet()")

      # ===== 2. « Annuler » après « Les retirer » =====
      pend1 = await J("liveWorkout().ex[1].pend"); skip1 = await J("liveWorkout().ex[1].skip || 0")
      k = await row(2); await typ(2, k, "w", "90"); await typ(2, k, "r", "8"); await click(f"[data-act=svOk][data-i='2'][data-r='{k}']", 900)
      t = await sheet_txt()
      check("en passant au soulevé de terre roumain : « N séries pas faites » de la presse", "pas faite" in t, t)
      await click("#sheet [data-act=svMissRm]", 300)
      check("« Les retirer » : séries à faire retirées", await J("(liveWorkout().ex[1].pend || []).length") == 0)
      u = await J("document.getElementById('svUndo') && document.getElementById('svUndo').innerText")
      check("« Les retirer » : bandeau avec « Annuler »", bool(u) and "Annuler" in u and "retirée" in u, u)
      await shot("f2-les-retirer-annuler")
      await click("#svUndo [data-act=svUndo]", 300)
      check("« Annuler » : les séries à faire reviennent, le compte des séries écartées aussi", await J("liveWorkout().ex[1].pend") == pend1 and await J("liveWorkout().ex[1].skip || 0") == skip1, [await J("liveWorkout().ex[1].pend"), pend1])

      # ===== 3. « Annuler » après le retrait d'un exercice =====
      ids = await J("liveWorkout().ex.map(e => e.id)")
      await A("svExMenuOpen(3)"); await pg.wait_for_timeout(200); await click("#sheet [data-act=svRmEx]", 200); await click("#sheet [data-act=svRmExOk]", 300)
      check("exercice sans série retiré : il n'est plus dans la séance", await J("liveWorkout().ex.map(e => e.id)") == ids[:3] + ids[4:])
      u = await J("document.getElementById('svUndo') && document.getElementById('svUndo').innerText")
      check("retrait d'un exercice : bandeau « … retiré » avec « Annuler »", bool(u) and "retiré" in u and "Annuler" in u, u)
      await shot("f3-exercice-annuler")
      if SHOTS: await shot("f3-exercice-annuler", dark=True); await A("localStorage.setItem('muscu_theme', 'clair'); typeof applyTheme === 'function' && applyTheme()"); await pg.emulate_media(color_scheme="light")
      await click("#svUndo [data-act=svUndo]", 300)
      check("« Annuler » : l'exercice revient à sa place", await J("liveWorkout().ex.map(e => e.id)") == ids)
      sets0 = await J("liveWorkout().ex[0].sets")
      await A("svExMenuOpen(0)"); await pg.wait_for_timeout(200); await click("#sheet [data-act=svRmEx]", 200); await click("#sheet [data-act=svRmExOk]", 300)
      check("exercice avec séries retiré : caché, ses séries gardées", await J("liveWorkout().ex[0].hidden") is True and await J("liveWorkout().ex[0].sets") == sets0)
      await click("#svUndo [data-act=svUndo]", 300)
      check("« Annuler » : l'exercice avec séries revient tel quel", not await J("liveWorkout().ex[0].hidden") and await J("liveWorkout().ex[0].sets") == sets0)
      await A("svExMenuOpen(3)"); await pg.wait_for_timeout(200); await click("#sheet [data-act=svRmEx]", 200); await click("#sheet [data-act=svRmExOk]", 300)
      await pg.wait_for_timeout(5300)
      check("le bandeau « Annuler » part après 5 s", await pg.locator("#svUndo").count() == 0)
      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

def main():
  rules(node_side(), "iPhone")
  asyncio.run(web_side())
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)")
  for x in RES["bad"]: print("  -", x)
  sys.exit(1 if RES["bad"] else 0)

main()
