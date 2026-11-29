# Calculateur de disques (décidé avec Vuthy le 29/11) : barre droite 20 kg, EZ, Smith ; charge notée = barre comprise ;
# barre dessinée sous le champ kg ; poids des barres réglés dans Profil → Séance (Smith sans valeur par défaut).
# Lancer depuis dev/ après build.py --local : python3 testdisques.py   (captures dans shots/disques/)
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8803")); SH = f"{D}/shots/disques/"; os.makedirs(SH, exist_ok=True)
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
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(600)
      # 1) type de barre de chaque exercice
      kinds = await J("['squat','bench_press','rdl','hip_thrust','lat_raise_cable','tri_push_uni'].map(barOf)")
      check("barre droite : squat, développé couché, SDT jambes tendues, hip thrust", kinds[:4] == ["barre"] * 4, kinds)
      check("poulie / machine : pas de barre", kinds[4:] == [None, None], kinds[4:])
      vs = await J("Object.keys(EX_DB).flatMap(r => exVariants(r).map(v => ({r, key: v.key, name: v.name, img: v.img || ''})))")
      vv = next(v for v in vs if v["name"] == "Barre en V")
      check("variante « Barre en V » (poulie) : pas de barre", await J(f"barOf(ensureVariant('{vv['r']}', '{vv['key']}'))") is None)
      ez = next(v for v in vs if "EZ" in v["name"])
      check("variante barre EZ créée → ez", await J(f"barOf(ensureVariant('{ez['r']}', '{ez['key']}'))") == "ez", ez["name"])
      sm = next(v for v in vs if v["name"] == "Smith incliné")
      sid = await J(f"ensureVariant('{sm['r']}', '{sm['key']}')")
      check("variante Smith créée → smith", await J(f"barOf('{sid}')") == "smith", sid)
      # 2) calcul des disques
      check("82,5 kg sur barre de 20 : 25 + 5 + 1,25 par côté", await J("platesFor(82.5, 20).out") == [25, 5, 1.25])
      check("21 kg : 0,5 kg impossible", await J("platesFor(21, 20).rest") == 0.5)
      check("pas de faux reste avec les disques de 1,25 (82,5 kg → reste 0)", await J("platesFor(82.5, 20).rest") == 0)
      check("10 kg < barre : rien", await J("platesFor(10, 20)") is None)
      check("poids par défaut : barre 20, EZ 10, Smith non réglée", await J("[barKg('barre'), barKg('ez'), barKg('smith')]") == [20, 10, None])
      # 3) carte de séance : barre dessinée
      await pg.evaluate("ACT.startW({dataset:{v:'Bras'}})"); await pg.wait_for_timeout(300)
      await pg.evaluate(f"updW(o => {{ o.ex.unshift({{id:'squat', sets:[]}}, {{id:'{sid}', sets:[]}}); }}); S.draft = {{0:{{w:82.5, r:8, rir:null, wu:false}}, 1:{{w:40, r:8, rir:null, wu:false}}}}; S.tab='workout'; render()")
      await pg.wait_for_timeout(300)
      c0 = pg.locator(".card:has(h3:text-is('Squat barre')), .card:has(h3:has-text('Squat'))").first
      txt0 = await c0.locator(".plates").inner_text() if await c0.locator(".plates").count() else ""
      check("squat à 82,5 kg : barre dessinée + « 25 + 5 + 1,25 »", await c0.locator(".plates svg").count() == 1 and "25 + 5 + 1,25" in txt0 and "barre 20 kg" in txt0, txt0)
      c1 = pg.locator(f".card:has([data-act=exInfo][data-v='{sid}'])").first
      t1 = await c1.locator(".plates").inner_text()
      check("Smith non réglée : « Règle le poids de la barre Smith »", "Règle le poids de la barre Smith" in t1, t1)
      await pg.screenshot(path=SH + "carte_squat.png")
      # 4) Profil → Séance : poids des barres
      await pg.evaluate("S.tab='profile'; render()"); await pg.wait_for_timeout(300)
      inp = pg.locator("input[data-act=barKg][data-v=smith]")
      check("Profil : champ poids de la barre Smith", await inp.count() == 1)
      await inp.fill("15"); await inp.dispatch_event("change"); await inp.evaluate("e => e.blur()"); await pg.wait_for_timeout(200)
      check("Smith réglée à 15 kg", await J("barKg('smith')") == 15)
      await pg.screenshot(path=SH + "profil.png")
      await pg.evaluate("S.tab='workout'; S.draft = {0:{w:82.5, r:8, rir:null, wu:false}, 1:{w:40, r:8, rir:null, wu:false}}; render()"); await pg.wait_for_timeout(300)
      t1 = await c1.locator(".plates").inner_text()
      check("Smith 15 kg, 40 kg : 10 + 2,5 par côté, barre Smith 15 kg", "10 + 2,5" in t1 and "barre Smith 15 kg" in t1, t1)
      await pg.evaluate("setBarKg('smith', 0); render()"); await pg.wait_for_timeout(200)
      t1 = await c1.locator(".plates").inner_text()
      check("Smith à 0 kg (juste les disques) : 40 kg → 20 par côté", t1.startswith("20") and "barre Smith 0 kg" in t1, t1)
      # 5) cas limites
      await pg.evaluate("S.draft[0].w = 20; render()"); await pg.wait_for_timeout(150)
      check("charge = barre : « Barre seule »", "Barre seule" in await c0.locator(".plates").inner_text())
      await pg.evaluate("S.draft[0].w = 15; render()"); await pg.wait_for_timeout(150)
      check("charge < barre : « Moins lourd que la barre »", "Moins lourd que la barre (20 kg)" in await c0.locator(".plates").inner_text())
      await pg.evaluate("S.draft[0].w = 21; render()"); await pg.wait_for_timeout(150)
      check("reste impossible signalé (21 kg : 1 kg de trop)", "+ 1 kg impossible" in await c0.locator(".plates").inner_text())
      await pg.evaluate("S.draft[0].w = ''; render()"); await pg.wait_for_timeout(150)
      check("charge vide : rien", await c0.locator(".plates").count() == 0)
      await pg.evaluate("document.documentElement.classList.add('dark'); S.draft[0].w = 102.5; render()"); await pg.wait_for_timeout(200)
      await pg.screenshot(path=SH + "carte_squat_sombre.png")
      check("aucune erreur JS", not errs, errs[:2])
      await b.close()
  finally:
    srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
asyncio.run(main())
