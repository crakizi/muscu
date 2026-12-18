# Scanner, produit inconnu : « Saisir l'étiquette » à la main (lot L0 Nutrition, 18/12), et objectif de fibres unique (30 g).
# 1) règles de labelCheck (mêmes que mobile/src/data/label.ts) ; 2) feuille Ajouter › Scanner, étape « produit inconnu » :
#    erreur affichée et saisie gardée, puis enregistrement → « Mes aliments » (clé bc + code), retrouvé au prochain scan ;
# 3) fibres : 30 g dans targets(), le Journal et « Mes besoins ».
# Lancer depuis dev/ après build.py --local : python3 testetiquette.py   (captures dans shots/etiquette/)
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8816")); SH = os.environ.get("SH", f"{D}/shots/etiquette/"); os.makedirs(SH, exist_ok=True)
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
      b = await p.chromium.launch(executable_path=CHROME)
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
        except Exception as e: return f"ERREUR {str(e)[:120]}"
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)

      # 1) règles
      ok = "{name:'Yaourt grec',kcal:'97',p:'9',c:'3,6',f:'5'}"
      r = await J(f"labelCheck({ok})")
      check("étiquette complète : valeurs pour 100 g, virgule lue", r.get("ok") and r["per100"] == {"kcal": 97, "p": 9, "c": 3.6, "f": 5, "fib": 0, "sugar": 0, "satfat": 0, "salt": 0}, r)
      check("nom manquant refusé", (await J(f"labelCheck(Object.assign({ok},{{name:' '}}))"))["field"] == "name")
      check("valeur manquante refusée (0 accepté)", (await J(f"labelCheck(Object.assign({ok},{{f:''}}))"))["field"] == "f" and (await J(f"labelCheck(Object.assign({ok},{{f:'0'}}))"))["ok"])
      check("chiffres impossibles refusés", (await J(f"labelCheck(Object.assign({ok},{{kcal:'1200'}}))"))["field"] == "kcal" and (await J(f"labelCheck(Object.assign({ok},{{p:'50',c:'40',f:'20'}}))"))["field"] == "p" and (await J(f"labelCheck(Object.assign({ok},{{sugar:'10'}}))"))["field"] == "sugar")

      # 2) feuille « produit inconnu »
      await pg.evaluate("resetAdd(''); S.add.tab = 'scan'; S.add.scan = { step: 'label', barcode: '3017620422003' }; openSheet(addSheet)"); await pg.wait_for_timeout(300)
      check("produit inconnu : formulaire nom + 4 valeurs", await pg.locator("#lab_name").count() == 1 and all([await pg.locator(f"#lab_{k}").count() == 1 for k in ["kcal", "p", "c", "f"]]))
      check("produit inconnu : fibres, sucres, sel repliés", not await pg.locator("#lab_fib").is_visible())
      check("produit inconnu : photo de l'étiquette (IA) toujours proposée", await pg.locator("input[data-file=prodphotos]").count() == 1)
      await pg.screenshot(path=SH + "web-produit-inconnu.png")
      await pg.fill("#lab_name", "Pâte à tartiner test"); await pg.fill("#lab_kcal", "539"); await pg.fill("#lab_p", "6,3"); await pg.fill("#lab_c", "57,5")
      await pg.click("button[data-act=labelSave]"); await pg.wait_for_timeout(200)
      check("lipides oubliés : message clair, rien enregistré", "lipides" in (await pg.inner_text(".banner.err")) and await J("!!myFoods()['bc3017620422003']") is False)
      check("saisie gardée après l'erreur", await pg.input_value("#lab_name") == "Pâte à tartiner test" and await pg.input_value("#lab_c") == "57,5")
      await pg.screenshot(path=SH + "web-erreur.png")
      await pg.fill("#lab_f", "30,9"); await pg.click("details:has(#lab_fib) summary"); await pg.fill("#lab_sugar", "56,3"); await pg.fill("#lab_salt", "0,107")
      await pg.click("button[data-act=labelSave]"); await pg.wait_for_timeout(300)
      f = await J("myFoods()['bc3017620422003']")
      check("enregistré dans « Mes aliments » avec le code", isinstance(f, dict) and f.get("barcode") == "3017620422003" and f.get("src") == "perso" and f["per100"]["kcal"] == 539 and f["per100"]["sugar"] == 56.3, f)
      check("ensuite : choix de la quantité", await J("!!S.add.sel && S.add.scan === null") is True)
      await pg.screenshot(path=SH + "web-quantite.png")
      await pg.evaluate("S.sheet = null; renderSheet && renderSheet()")
      s = await J("searchFoods('tartiner').map(x => x.name)")
      check("retrouvé par la recherche", "Pâte à tartiner test" in s, s)
      await pg.evaluate("resetAdd(''); S.add.tab = 'scan'; openSheet(addSheet); handleBarcode('3017620422003')"); await pg.wait_for_timeout(300)
      check("prochain scan : reconnu tout de suite", (await J("S.add.sel && S.add.sel.name")) == "Pâte à tartiner test")
      await pg.evaluate("S.sheet = null; renderSheet && renderSheet()")

      # 3) fibres : un seul objectif
      check("targets().fib = 30", await J("targets().fib") == 30)
      await pg.evaluate("S.tab = 'fridge'; S.kTab = 'plan'; S.czFold = { besoins: true }; render()"); await pg.wait_for_timeout(400)
      card = pg.locator(".card", has_text="Tes besoins du jour").first
      txt = await card.inner_text()
      check("Mes besoins : Fibres / 30 g", "/ 30 g" in txt.split("Fibres", 1)[1].split("Eau")[0] if "Fibres" in txt else False, txt.split("Fibres", 1)[-1][:60])
      await card.scroll_into_view_if_needed(); await card.screenshot(path=SH + "web-mes-besoins-30g.png")
      check("aucune erreur JS", not errs, errs)
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs" + (f" : {RES['bad']}" if RES["bad"] else ""))
asyncio.run(main())
