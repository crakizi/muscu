# « Ma salle » : fabrique les images de la liste du matériel (cahier docs/superpowers/specs/2026-12-11-ma-salle-design.md § 9).
# Une image par ligne de tools/salle_lignes.json, rendue une fois depuis nos modèles 3D (tools/salle_images.html : les machines de
# src/scene3d.js sans autocollant, et les objets de tools/salle_objets.js). Écrit :
#   mobile/assets/salle/<id>.webp   les petits fichiers (144 px, fond transparent), les mêmes pour le site et l'iPhone
#   dev/src/salleimg.js             les mêmes images, rangées dans l'app (window.SALLE_IMG) : visibles sans réseau, sans moteur 3D
# Lancer depuis dev/ : python3 tools/salle_images.py [--planche=<fichier.png>] [--seulement=id1,id2]
import asyncio, base64, json, os, subprocess, sys, time
from playwright.async_api import async_playwright
DEV = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RACINE = os.path.dirname(DEV); PORT = 8893; PX = 144
ARG = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--") and "=" in a)
LIGNES = [l["id"] for l in json.load(open(os.path.join(DEV, "tools", "salle_lignes.json"), encoding="utf-8"))["lignes"]]

async def main():
  ids = [i for i in LIGNES if i in ARG["seulement"].split(",")] if ARG.get("seulement") else LIGNES
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=RACINE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    pw = await async_playwright().start()
    b = await pw.chromium.launch(executable_path="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args=["--headless=new"])
    pg = await b.new_page(viewport={"width": 1200, "height": 900}, device_scale_factor=2); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/dev/tools/salle_images.html"); await pg.wait_for_timeout(400)
    res = await pg.evaluate("([ids, px]) => sallePlanche(ids, px)", [ids, PX])
    if ARG.get("planche"): await pg.wait_for_timeout(300); await pg.screenshot(path=ARG["planche"], full_page=True)
    if errs: print("ERREURS JS :", errs[:3])
    out = os.path.join(RACINE, "mobile", "assets", "salle"); os.makedirs(out, exist_ok=True); tot = 0
    for i, u in res:
      assert u.startswith("data:image/webp;base64,"), (i, u[:40]); raw = base64.b64decode(u.split(",", 1)[1]); tot += len(raw)
      open(os.path.join(out, i + ".webp"), "wb").write(raw)
    if not ARG.get("seulement"):
      js = ("// « Ma salle » : les images de la liste du matériel (cahier docs/superpowers/specs/2026-12-11-ma-salle-design.md § 9).\n"
            "// GÉNÉRÉ par dev/tools/salle_images.py : ne pas modifier à la main. Rendus fixes de nos modèles 3D (144 px, fond transparent),\n"
            "// les mêmes fichiers que mobile/assets/salle/<id>.webp. Rangés ici pour que la liste s'affiche sans réseau et sans moteur 3D.\n"
            "window.SALLE_IMG = " + json.dumps(dict(res), ensure_ascii=False, separators=(",", ":")) + ";\n")
      open(os.path.join(DEV, "src", "salleimg.js"), "w", encoding="utf-8").write(js)
    print(f"{len(res)} images, {tot // 1024} Ko en tout, la plus lourde {max(len(u) for _, u in res) * 3 // 4 // 1024 + 1} Ko", flush=True)
    # fermeture : sans attendre le processus auxiliaire de Chrome, qui traîne parfois plusieurs minutes
    try: await asyncio.wait_for(b.close(), 8)
    except Exception: pass
  finally: srv.terminate()
  os._exit(0)
asyncio.run(main())
