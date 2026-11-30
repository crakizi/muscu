# Visionneuse 3D de l'app iPhone (dist-viewer/viewer.html) : mannequin animé, muscles qui travaillent qui clignotent.
# Lancer depuis dev/ après `python3 build.py --viewer` : python3 testviewer.py   (captures dans shots/viewer/)
import asyncio, json, os, urllib.parse
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); SH = f"{D}/shots/viewer/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# extension triceps au-dessus de la tête : principal = chef long (portion précise), secondaire = latéral/médial
P = {"prim": ["triceps_long"], "sec": ["triceps_latmed"], "focus": ["triceps_long"], "pat": "overheadExt", "view": "back", "dark": False,
     "colors": {"prim": "#C8553D", "bg": "#EEEFF1", "accent": "#702D44"}}
async def run(b, dark):
  pg = await b.new_page(viewport={"width": 390, "height": 340}, device_scale_factor=2); errs, msgs = [], []
  pg.on("pageerror", lambda e: errs.append(str(e)))
  await pg.expose_function("rnPost", lambda m: msgs.append(json.loads(m)))
  await pg.add_init_script("window.ReactNativeWebView = { postMessage: m => window.rnPost(m) };")
  p = dict(P, dark=dark, colors=dict(P["colors"], bg="#262A31" if dark else "#EEEFF1", prim="#EE8A70" if dark else "#C8553D"))
  # page ouverte en fichier local, comme dans l'app iPhone (chargement du modèle par XHR)
  await pg.goto("file://" + D + "/dist-viewer/viewer.html?p=" + urllib.parse.quote(json.dumps(p)))
  for _ in range(40):
    if msgs: break
    await pg.wait_for_timeout(250)
  m = "sombre" if dark else "clair"
  check(f"[{m}] visionneuse prête (message « ready »)", any(x.get("type") == "ready" for x in msgs), msgs[:2])
  st = lambda: pg.evaluate("""(() => { const u = V3.scenes.body.grp.userData; const m = u.meshes.find(x => x.userData.part.g === 'quads');
    return { f: u.focus.map(x => x.material.emissiveIntensity)[0], s: u.workSec.map(x => x.material.emissiveIntensity)[0], nf: u.focus.length, ns: u.workSec.length,
      rest: m ? m.material.emissive.getHex() : -1, t: ANIM.pat ? 1 : 0 }; })()""")
  a = await st(); vals = [a["f"]]
  for _ in range(6): await pg.wait_for_timeout(250); vals.append((await st())["f"])
  c = await st()
  check(f"[{m}] le muscle principal (portion précise) clignote", a["nf"] > 0 and max(vals) - min(vals) > 0.05, [round(v, 2) for v in vals])
  check(f"[{m}] le secondaire clignote plus doucement", a["ns"] > 0 and max(a["s"], c["s"]) < max(a["f"], c["f"]), (a["s"], c["s"]))
  check(f"[{m}] un muscle qui ne travaille pas ne s'allume pas", a["rest"] == 0, a["rest"])
  check(f"[{m}] le mannequin joue le mouvement", a["t"] == 1)
  for k in range(4):
    await pg.screenshot(path=f"{SH}mannequin_{m}_{k}.png"); await pg.wait_for_timeout(800)
  v = await pg.evaluate("viewerShow(Object.assign({}, VIEW.p, { pat: 'mouvementInconnu' })), EX_ANIM.__v")
  check(f"[{m}] mouvement inconnu : mannequin immobile (jamais un faux curl)", v == "still", v)
  check(f"[{m}] aucune erreur JS", not errs, errs[:2])
  await pg.close()
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files", "--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    await run(b, False); await run(b, True); await b.close()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
asyncio.run(main())
