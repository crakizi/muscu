# Journal complet en natif sur iPhone (lot L5 Nutrition, 18/12) : les fonctions du pont (mobile/src/data/bridge.ts) lancées
# dans l'app web, pour vérifier qu'elles donnent les mêmes données et les mêmes calculs que les écrans du web :
# type de jour (Auto, manuel), copier un jour (+ frigo), favoris (ajouter, enregistrer, supprimer), ajout rapide (4/4/9), poids.
# Lancer depuis dev/ après build.py --local : python3 testjournalnatif.py
import asyncio, json, subprocess, os, time, re
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8979"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# fonctions du pont, recopiées depuis bridge.ts (accolades équilibrées)
BR = open(os.path.join(D, "..", "mobile", "src", "data", "bridge.ts"), encoding="utf-8").read()
def bridge_fn(name):
  m = re.search(r"\n\s+" + name + r": function\(", BR); assert m, name
  i = BR.index("function(", m.start()); j = BR.index("{", i); depth = 0
  for x in range(j, len(BR)):
    if BR[x] == "{": depth += 1
    elif BR[x] == "}":
      depth -= 1
      if depth == 0: return BR[i:x + 1].replace("\\\\", "\\")
NAMES = ["day", "dayTypes", "dtSet", "copyInfo", "copyGo", "favs", "favAdd", "favDel", "favSave", "quick", "weight", "setWeight"]
NAT = "window.__nat = {" + ",".join(f"{n}: {bridge_fn(n)}" for n in NAMES) + "};"

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
  time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR")
      pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
        except Exception as e: return f"ERREUR {str(e)[:200]}"
      async def A(x): await pg.evaluate(f"(() => {{ {x}; }})()")
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await A(NAT)
      T = await J("todayKey()"); Y = await J("addDays(todayKey(), -1)")
      check("pont chargé (12 fonctions)", await J("Object.keys(__nat).length") == 12)

      # 1. type du jour
      await A(f"Store.set('d-{T}', {{ entries: [], acts: [] }})")
      dt = await J(f"__nat.dayTypes('{T}')")
      web = await J(f"dayTypeInfo('{T}')")
      check("type : « Auto » = ce que le web déduit, rien de choisi", isinstance(dt, dict) and dt["cur"] == "" and dt["auto"]["v"] == web["type"] and [o["v"] for o in dt["opts"]] == ["muscu", "sport", "cardio", "repos"], dt)
      await J(f"__nat.dtSet('{T}', 'repos')")
      check("type : choisir « Repos » = même champ que la pastille du web", await J(f"[day('{T}').dayType, dayTypeInfo('{T}').src, __nat.day('{T}').type.label]") == ["repos", "manuel", "Repos"])
      kr = await J(f"dayTargets('{T}').kcal"); await J(f"__nat.dtSet('{T}', 'muscu')"); km = await J(f"dayTargets('{T}').kcal")
      check("type : les objectifs suivent (muscu > repos quand l'écart est activé)", (km > kr) == bool(await J("nutCfg().on && nutCfg().pct")), (kr, km))
      await J(f"__nat.dtSet('{T}', '')")
      check("type : « Auto » efface le choix", await J(f"day('{T}').dayType === undefined && dayTypeInfo('{T}').src !== 'manuel'"))
      check("type : valeur inconnue = Auto", await J(f"(__nat.dtSet('{T}', 'nimporte'), day('{T}').dayType === undefined)"))

      # 2. copier un jour (+ frigo)
      await A(f"Store.set('fridge', {{ items: [{{ id: 'r', name: 'Riz blanc (cuit)', qty: 1000, unit: 'g', zone: 'frigo' }}] }})")
      await A(f"Store.set('d-{Y}', {{ entries: [makeEntry(FOODS_BASE[18], 200, 'Déjeuner'), makeEntry(FOODS_BASE[49], 120, ''), quickEntry('Kebab', 650, 0, 0, 0, 'Dîner')], acts: [] }})")
      ci = await J(f"__nat.copyInfo('{Y}', '{T}')")
      check("copier : la liste d'hier (noms, grammes, kcal, ajout rapide)", isinstance(ci, dict) and [e["name"] for e in ci["entries"]] == ["Riz blanc (cuit)", "Banane", "Kebab"] and ci["entries"][2]["quick"] is True and round(ci["entries"][0]["kcal"]) == 260, ci)
      dd = await J(f"__nat.day('{T}')")
      check("journal : « Même chose qu'hier » connaît la veille (3 aliments, kcal)", dd["prev"]["n"] == 3 and round(dd["prev"]["kcal"]) == round(await J(f"dayTotals('{Y}').kcal")) and dd["l5"] is True, dd.get("prev"))
      r = await J(f"__nat.copyGo('{Y}', '{T}', [0, 2])")
      es = await J(f"day('{T}').entries")
      check("copier : seulement les lignes cochées, nouveaux id, valeurs gardées", r == {"n": 2, "fridge": 1} and [e["name"] for e in es] == ["Riz blanc (cuit)", "Kebab"] and es[0]["id"] != await J(f"day('{Y}').entries[0].id") and es[0]["n"] == await J(f"day('{Y}').entries[0].n"), (r, [e["name"] for e in es]))
      check("copier : 200 g de riz retirés du frigo (comme « Copier hier » du web)", await J("pantryList()[0].qty") == 800)
      check("copier : hier n'a pas bougé", await J(f"day('{Y}').entries.length") == 3)
      check("copier : rien de coché = rien", await J(f"__nat.copyGo('{Y}', '{T}', [])") == {"n": 0, "fridge": 0} and await J(f"day('{T}').entries.length") == 2)

      # 2 bis. bande des jours (19/12) : mêmes jours et mêmes repères (✓ • ○) que la bande du web (weekStripHTML)
      wk = (await J(f"__nat.day('{T}')")).get("wk")
      web = await J(f"(() => {{ const el = document.createElement('div'); el.innerHTML = weekStripHTML('{T}'); return [...el.querySelectorAll('.wd')].map(b => [b.dataset.v, b.querySelector('i').textContent]); }})()")
      def mk(d): return "" if not d["n"] else ("○" if d["k"] > T else ("✓" if wk["tk"] and abs(d["kcal"] - wk["tk"]) <= wk["tk"] * 0.1 else "•"))
      check("bande des jours : les 7 jours du lundi au dimanche, comme le web", isinstance(wk, dict) and [d["k"] for d in wk["days"]] == [w[0] for w in web] and len(web) == 7, (wk, web))
      check("bande des jours : mêmes repères que le web (jours notés, jours vides)", isinstance(wk, dict) and [mk(d) for d in wk["days"]] == [w[1] for w in web] and any(w[1] for w in web), (wk and [mk(d) for d in wk["days"]], web))

      # 3. favoris
      check("favoris : enregistrer la journée", await J(f"__nat.favSave('{T}', '  Midi  ', null)") is True)
      fv = await J("__nat.favs()")
      check("favoris : liste (nom, nombre, kcal = mêmes calculs)", len(fv) == 1 and fv[0]["name"] == "Midi" and fv[0]["n"] == 2 and round(fv[0]["kcal"]) == round(await J(f"dayTotals('{T}').kcal")), fv)
      # comparé tel qu'il est enregistré (JSON) : un champ vide, comme « fid » sans numéro officiel, n'y est pas
      check("favoris : même format que le web (favSave)", await J("Object.keys(JSON.parse(JSON.stringify(Store.get('favs').items[0].entries[0]))).sort()") == sorted(["name", "brand", "g", "per100", "micro100", "unit"]))
      check("favoris : un repas seulement", (await J(f"(__nat.favSave('{T}', '', 'Dîner'), Store.get('favs').items[0])"))["name"] == "Favori" and await J("Store.get('favs').items[0].entries.map(e => e.name)") == ["Kebab"])
      check("favoris : jour vide = rien enregistré", await J(f"__nat.favSave('{addDays_js()}', 'x', null)") is False)
      n0 = await J(f"day('{T}').entries.length"); fid = fv[0]["id"]
      r = await J(f"__nat.favAdd('{T}', '{fid}', 'Déjeuner')")
      es = await J(f"day('{T}').entries.slice({n0})")
      check("favoris : ajouter = toutes ses lignes au repas choisi, frigo", r == {"n": 2, "fridge": 1} and [e["meal"] for e in es] == ["Déjeuner", "Déjeuner"] and await J("pantryList()[0].qty") == 600, (r, es and [e["name"] for e in es]))
      check("favoris : supprimer", await J(f"(__nat.favDel('{fid}'), __nat.favs().map(f => f.id))") == [await J("Store.get('favs').items[0].id")])
      check("favoris : id inconnu = rien", await J(f"__nat.favAdd('{T}', 'nope', '')") is None)

      # 4. ajout rapide
      r = await J(f"__nat.quick('{T}', 'Bocadillo', 0, '30', '60', '20', '')")
      e = await J(f"day('{T}').entries.slice(-1)[0]")
      check("ajout rapide : macros seules → 540 kcal (4/4/9), noté « ajout rapide »", r == {"name": "Bocadillo", "kcal": 540} and round(e["n"]["kcal"]) == 540 and e["src"] == "rapide" and e["quick"] is True, (r, e and e.get("src")))
      r = await J(f"__nat.quick('{T}', '', 700, 0, 0, 0, 'Dîner')")
      check("ajout rapide : kcal seules, nom par défaut", r == {"name": "Ajout rapide", "kcal": 700} and await J(f"day('{T}').entries.slice(-1)[0].meal") == "Dîner")
      check("ajout rapide : rien = refusé", await J(f"__nat.quick('{T}', 'x', 0, 0, 0, 0, '')") is None)

      # 5. poids
      check("poids : enregistrer 80,26 → 80,3 kg (même champ que le web)", await J(f"(__nat.setWeight('{T}', 80.26), day('{T}').weight)") == 80.3)
      w = await J(f"__nat.weight('{T}')")
      check("poids : tendance = celle du web (weightTrendAt)", w["w"] == 80.3 and w["trend"] == await J(f"weightTrendAt('{T}').trend"), w)
      check("poids : hors limites refusé, rien ne change", await J(f"__nat.setWeight('{T}', 8)") is False and await J(f"day('{T}').weight") == 80.3)
      check("poids : jamais un jour à venir", await J(f"__nat.setWeight(addDays(todayKey(), 1), 80)") is False)
      check("poids : vide = efface la pesée", await J(f"(__nat.setWeight('{T}', 0), day('{T}').weight)") is None)
      check("poids : le journal du jour garde ses aliments", await J(f"day('{T}').entries.length") == n0 + 4)
      check("aucune erreur de page", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)" + (f" : {RES['bad']}" if RES["bad"] else ""))
  raise SystemExit(1 if RES["bad"] else 0)

def addDays_js(): return "' + addDays(todayKey(), 5) + '"
asyncio.run(main())
