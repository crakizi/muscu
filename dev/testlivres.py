# Livres (lb) : décision Séance 10 de Vuthy (18/12/2026). Tout reste stocké en kg ; les livres ne sont qu'une façon d'afficher et de taper.
# 1. Règles : les mêmes cas envoyés à l'app iPhone (node lit mobile/src/data/unites.ts) et au web (UNI, Chrome), comparés à des attendus
#    écrits à la main ; aller-retour lb → kg → lb sans dérive sur 2 000 valeurs.
# 2. Écran web : compte existant = kg inchangé ; nouveau compte américain = lb déjà coché ; Profil › Unités ; séance en lb (cases, pavé
#    ± 5 lb, disques 45 lb, gris arrondis aux vrais disques, valeur tapée gardée exacte) ; poids du corps à part ; proposition en voyage une
#    seule fois (fuseau horaire) ; tableau pour Excel toujours en kg.
# Lancer : cd dev && python3 build.py --local && python3 testlivres.py   (PORT=… ; SHOTS=dossier pour les captures clair / sombre)
import asyncio, json, os, shutil, subprocess, sys, time

D = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(D, "..", "mobile", "src", "data"); PORT = int(os.environ.get("PORT", "8841"))
SHOTS = os.environ.get("SHOTS", "")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
NODE = shutil.which("node") or os.path.expanduser("~/.local/node/bin/node")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:400]})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

LB = 0.45359237
# [nom, expression évaluée avec R = les règles, attendu écrit à la main]
CASES = [
  ["100 lb → 45,359237 kg (précision pleine)", "R.toKg(100, 'lb')", 45.359237],
  ["45,359237 kg → 100 lb", "R.show(45.359237, 'lb')", 100],
  ["kg : rien ne change", "[R.show(87.5, 'kg'), R.toKg(87.5, 'kg'), R.txt(87.5, 'kg')]", [87.5, 87.5, "87,5 kg"]],
  ["80 kg (noté en kg) → 176,4 lb", "R.txt(80, 'lb')", "176,4 lb"],
  ["102,25 lb tapé → relu 102,25 lb", "R.show(R.toKg(102.25, 'lb'), 'lb')", 102.25],
  ["aller-retour sans dérive : 0,5 à 1 000 lb (pas de 0,5)", "(() => { const bad = []; for (let k = 1; k <= 2000; k++) { const x = k / 2; if (R.show(R.toKg(x, 'lb'), 'lb') !== x) bad.push(x); } return bad; })()", []],
  ["aller-retour sans dérive : 100 valeurs au centième", "(() => { const bad = []; for (let k = 0; k < 100; k++) { const x = Math.round((12.34 + k * 7.77) * 100) / 100; if (R.show(R.toKg(x, 'lb'), 'lb') !== x) bad.push(x); } return bad; })()", []],
  ["une valeur arrondie au centième de kg (45,36) reste 100 lb", "R.show(45.36, 'lb')", 100],
  ["vrais disques : 80 kg → 175 lb", "R.show(R.snap(80, 'lb'), 'lb')", 175],
  ["vrais disques : 20 kg → 45 lb ; 22,5 kg → 50 lb", "[R.show(R.snap(20, 'lb'), 'lb'), R.show(R.snap(22.5, 'lb'), 'lb')]", [45, 50]],
  ["une charge tapée en lb (102,5) est gardée telle quelle", "R.snap(R.toKg(102.5, 'lb'), 'lb') === R.toKg(102.5, 'lb')", True],
  ["très léger : 1 kg → 2,5 lb (jamais 0)", "R.show(R.snap(1, 'lb'), 'lb')", 2.5],
  ["en kg, pas d'arrondi aux disques en lb", "R.snap(80, 'kg')", 80],
  ["− / + en lb : 100 → 105 → 100", "[R.show(R.stepBy(R.toKg(100, 'lb'), 'lb', 5, 1), 'lb'), R.show(R.stepBy(R.toKg(100, 'lb'), 'lb', 5, -1), 'lb')]", [105, 95]],
  ["+ 5 lb vingt fois depuis 100 lb = 200 lb pile", "(() => { let v = R.toKg(100, 'lb'); for (let k = 0; k < 20; k++) v = R.stepBy(v, 'lb', 5, 1); return R.show(v, 'lb'); })()", 200],
  ["− / + en kg : exactement comme avant", "[R.stepBy(80, 'kg', 2.5, 1), R.stepBy(80, 'kg', 2.5, -1), R.stepBy(1, 'kg', 2.5, -1)]", [82.5, 77.5, 0]],
  ["disques : 225 lb sur la barre de 45 = 45 + 45 par côté", "R.plates(225, 45)", {"per": 90, "out": [45, 45], "rest": 0}],
  ["disques : 100 lb = 25 + 2,5 par côté", "R.plates(100, 45).out", [25, 2.5]],
  ["disques : 185 lb = 45 + 25 par côté", "R.plates(185, 45).out", [45, 25]],
  ["disques : 47 lb = rien, 1 lb à compléter", "R.plates(47, 45)", {"per": 1, "out": [], "rest": 1}],
  ["disques : plus léger que la barre", "R.plates(40, 45)", None],
  ["volume : 1 000 kg = 2 205 lb ; en kg 1 000", "[R.vol(1000, 'lb'), R.vol(1000, 'kg')]", [2205, 1000]],
  ["poids du corps : 80 kg → 176,4 lb ; 180 lb tapé → relu 180 lb", "[R.bShow(80, 'lb'), R.bTxt(R.toKg(180, 'lb'), 'lb'), R.bTxt(80, 'kg')]", [176.4, "180 lb", "80 kg"]],
  ["pays du téléphone : France, Espagne, Royaume-Uni = kg ; États-Unis = lb", "[['fr-FR'], ['es-ES'], ['en-GB'], ['en-US'], ['en_US'], ['es-US']].map(l => R.country(l))", ["kg", "kg", "kg", "lb", "lb", "lb"]],
  ["pays : langue sans pays puis pays", "[R.country(['en', 'en-US']), R.country(['en']), R.country(['es-419']), R.country([])]", ["lb", "kg", "kg", "kg"]],
  ["fuseau : New York, Hawaï, Indiana = lb ; Paris, Madrid, Mexico = kg", "['America/New_York', 'Pacific/Honolulu', 'America/Indiana/Indianapolis', 'Europe/Paris', 'Europe/Madrid', 'America/Mexico_City', ''].map(R.zone)", ["lb", "lb", "lb", "kg", "kg", "kg", "kg"]],
  ["voyage : kg aux États-Unis → « Passer en lb ? »", "R.trip('kg', 'lb', null)", {"ask": "lb", "back": False, "save": {"asked": "lb"}}],
  ["voyage : déjà demandé → plus rien", "R.trip('kg', 'lb', { asked: 'lb' })", None],
  ["voyage : passé en lb, toujours là-bas → rien", "R.trip('lb', 'lb', { asked: 'lb', home: 'kg' })", None],
  ["voyage : rentré → « Revenir en kg ? »", "R.trip('lb', 'kg', { asked: 'lb', home: 'kg' })", {"ask": "kg", "back": True, "save": {}}],
  ["voyage : rentré sans avoir changé → on oublie (le prochain voyage redemande)", "R.trip('kg', 'kg', { asked: 'lb' })", {"ask": None, "back": False, "save": {}}],
  ["chez soi, rien d'enregistré → rien", "[R.trip('kg', 'kg', null), R.trip('kg', 'kg', {})]", [None, None]],
  ["Américain en Europe → « Passer en kg ? »", "R.trip('lb', 'kg', null)", {"ask": "kg", "back": False, "save": {"asked": "kg"}}],
]
BODY = "const out = CASES.map(c => { try { return eval(c[1]); } catch (e) { return 'ERREUR ' + e.message; } });"
DATA = f"const CASES = {json.dumps(CASES)};"

def node_side():
  src = "import * as R from './unites.ts';\n" + DATA + "\n" + BODY + "\nconsole.log(JSON.stringify(out));"
  f = os.path.join(M, "_livres.tmp.mjs"); open(f, "w", encoding="utf-8").write(src)
  try: r = subprocess.run([NODE, "--experimental-strip-types", "--no-warnings", f], capture_output=True, text=True, cwd=M)
  finally: os.remove(f)
  if r.returncode: print(r.stderr[-1200:]); return None
  return json.loads(r.stdout.strip().splitlines()[-1])

def rules(o, side):
  if not o: check(f"{side} : les règles se chargent", False); return
  for c, got in zip(CASES, o): check(f"{side} · {c[0]}", got == c[2], got)

WEB_ONLY = os.environ.get("RULES_ONLY") != "1"

async def web_side():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", timezone_id="Europe/Paris")
      pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(500)
      rules(json.loads(await pg.evaluate("(() => { const R = UNI; " + DATA + BODY + " return JSON.stringify(out); })()")), "web")
      if WEB_ONLY: await screens(b, pg, errs); await travel(b, errs)
      check("aucune erreur JavaScript", not errs, errs[:3])
      try: await asyncio.wait_for(b.close(), 15) # Chrome ne finit pas toujours de se fermer (rapport de plantage) : sans effet sur le résultat
      except Exception: # Playwright attendrait encore Chrome en sortant : bilan, puis on quitte
        srv.terminate(); print("(Chrome ne s'est pas fermé tout seul : sans effet sur le résultat)")
        print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)", *[f"  - {x}" for x in RES["bad"]], sep="\n", flush=True); os._exit(1 if RES["bad"] else 0)
  finally:
    srv.terminate()

def helpers(pg):
  async def J(x):
    try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
    except Exception as e: return f"ERREUR {str(e)[:220]}"
  async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
  async def click(sel, wait=250): await pg.click(sel); await pg.wait_for_timeout(wait)
  async def theme(dark):
    await pg.emulate_media(color_scheme="dark" if dark else "light"); await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); typeof applyTheme === 'function' && applyTheme()"); await pg.wait_for_timeout(250)
  async def shot(n):
    if not SHOTS: return
    os.makedirs(SHOTS, exist_ok=True)
    for dark in [False, True]:
      await theme(dark); await pg.screenshot(path=os.path.join(SHOTS, n + ("-sombre" if dark else "-clair") + ".png"))
    await theme(False)
  async def sheet_txt(): return (await pg.inner_text("#sheet .sheet")) if await pg.locator("#sheet .sheet").count() else ""
  return J, A, click, shot, sheet_txt

NO_VOX = "localStorage.setItem('muscu_voiceAsked', '1')"

async def screens(b, pg, errs):
  J, A, click, shot, sheet_txt = helpers(pg)
  # ---- 1. compte existant : kg, rien n'est écrit, rien ne change ----
  await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
  await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(700)
  await A(NO_VOX)
  # un compte d'avant les livres : profil sans uW / uB (la graine de démo crée un compte neuf, qui les reçoit)
  await A("const p = clone(Store.get('profile')); delete p.uW; delete p.uB; delete p.uTrip; Store.set('profile', p)"); await pg.reload(); await pg.wait_for_timeout(600)
  await A("setProfileKeys({ goal: Store.get('profile').goal })")
  p0 = await J("Store.get('profile', null)")
  check("compte existant : rien d'ajouté au profil", "uW" not in p0 and "uB" not in p0 and "uTrip" not in p0, sorted(p0.keys()))
  check("compte existant : charges et poids en kg", await J("[uW(), uB()]") == ["kg", "kg"])
  ws0 = await J("Object.keys(Store.docs).filter(k => k.startsWith('w-')).sort().map(k => JSON.stringify(Store.docs[k])).join('|')")
  days0 = await J("Object.keys(Store.docs).filter(k => k.startsWith('d-')).sort().map(k => Store.docs[k].weight || 0)")
  await A("ACT.tab({ dataset: { v: 'profile' } })"); await pg.wait_for_timeout(250)
  prof = await pg.inner_text("#app")
  check("Profil : ligne « ⚖️ Unités … kg › »", "Unités" in prof and "kg ›" in prof, prof[prof.find("Unités") - 20: prof.find("Unités") + 40] if "Unités" in prof else prof[:200])
  # ---- 2. Profil › Unités ----
  await click("[data-act=uGo][data-v=profile]", 300)
  t = await pg.inner_text("#app")
  check("Profil › Unités : charges et poids du corps réglés à part", all(w in t for w in ["Unités", "Charges", "Poids du corps", "Tout reste enregistré en kg"]), t[:300])
  await click("[data-act=uSet][data-k=uW][data-v=lb]", 300)
  check("charges en lb, poids du corps toujours en kg", await J("[uW(), uB(), Store.get('profile').uW, Store.get('profile').uB ?? null]") == ["lb", "kg", "lb", None])
  t = await pg.inner_text("#app")
  check("Unités en lb : disques 45, 35, 25, 10, 5 et 2,5 lb · barre 45 lb", "45, 35, 25, 10, 5 et 2,5 lb" in t and "barre 45 lb" in t, t[-200:])
  await shot("1-profil-unites")
  # ---- 3. séance en lb (Paris : la proposition symétrique « Passer en kg ? » arrive une fois) ----
  await A("ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(200)
  await A("ACT.startW({ dataset: { v: 'Jambes' } })"); await pg.wait_for_timeout(800)
  st = await sheet_txt()
  check("charges en lb en Europe : « Passer en kg ? » au début de la séance", "Passer en kg ?" in st, st)
  if "Passer en kg" in st: await click("#sheet [data-act=uTripNo]", 300)
  check("« Non merci » : on reste en lb, plus jamais reposé ici", await J("[uW(), Store.get('profile').uTrip, uTripAsk()]") == ["lb", {"asked": "kg"}, None])
  check("séance Jambes commencée (squat en premier)", await J("liveWorkout().ex[0].id") == "squat")
  heads = await J("[...document.querySelectorAll('span.svcv')].slice(0, 2).map(e => e.innerText).join(' ')")
  check("colonne « LB » au lieu de « KG »", "LB" in heads and "KG" not in heads, heads)
  k = await J("svRows(0).findIndex(x => !x.logged && x.kind !== 'w')")
  g = await J(f"svRows(0)[{k}].vals.w")
  check("charge proposée arrondie aux vrais disques (multiple de 5 lb)", g and abs(g / LB / 5 - round(g / LB / 5)) < 1e-6, g and g / LB)
  await click(f"[data-act=svCell][data-i='0'][data-r='{k}'][data-f=w]", 200)
  for c in "225": await pg.click(f".svpad [data-act=svKey][data-v='{c}']")
  await pg.wait_for_timeout(150)
  pad = await pg.inner_text(".svpad")
  check("pavé : « LB », disques « Par côté : 45 + 45 »", "LB" in pad and "Par côté : 45 + 45" in pad, pad.replace("\n", " ")[:200])
  check("pavé : ± 5 lb", await pg.locator(".svpad [data-act=svStep][data-v='1']").count() == 1 and "5" in (await pg.get_attribute(".svpad [data-act=svStep][data-v='1']", "aria-label") or ""), await pg.get_attribute(".svpad [data-act=svStep][data-v='1']", "aria-label"))
  await shot("3-disques-en-lb")
  await click(".svpad [data-act=svStep][data-v='1']", 150)
  check("+ : 225 → 230 lb", (await pg.inner_text(f"[data-act=svCell][data-i='0'][data-r='{k}'][data-f=w]")).strip() == "230", await pg.inner_text(f"[data-act=svCell][data-i='0'][data-r='{k}'][data-f=w]"))
  await A("svClose()"); await pg.wait_for_timeout(150)
  w1 = await J(f"svRows(0)[{k}].vals.w")
  check("230 lb tapé = gardé en kg exact (230 × 0,45359237)", w1 is not None and abs(w1 - 230 * LB) < 1e-9, w1)
  cell = await pg.inner_text(f"[data-act=svCell][data-i='0'][data-r='{k}'][data-f=w]")
  check("la case relue affiche 230 (pas 229,9)", cell.strip() == "230", cell)
  await click(f"[data-act=svCell][data-i='0'][data-r='{k}'][data-f=r]", 150); await pg.click(".svpad [data-act=svKey][data-v='5']"); await A("svClose()"); await pg.wait_for_timeout(150)
  n1 = await J("liveWorkout().ex[0].sets.length")
  await click(f"[data-act=svOk][data-i='0'][data-r='{k}']", 450)
  if "C'est bon ?" in await sheet_txt(): await click("#sheet [data-act=svBigOk]", 400)
  s1 = await J(f"liveWorkout().ex[0].sets[{n1}]")
  check("✓ : série notée en kg exact (230 lb × 5)", s1 and abs(s1["w"] - 230 * LB) < 1e-9 and s1["r"] == 5, s1)
  import re as _re
  vt = _re.sub(r"\s", "", await pg.inner_text(".svstats"))
  check("volume de la séance : 230 × 5 = 1 150 lb (sans double arrondi)", "1150lb" in vt, vt)
  await shot("2-seance-en-lb")
  # retour en kg : même donnée, affichage 104,3 kg ; puis lb : de nouveau 230
  await A("setProfileKeys({ uW: 'kg', uTrip: {} }); render()"); await pg.wait_for_timeout(250)
  s2 = await J(f"liveWorkout().ex[0].sets[{n1}].w")
  done = await pg.inner_text("#app")
  check("retour en kg : la série n'a pas bougé (même kg)", s2 == s1["w"], s2)
  check("retour en kg : colonne KG", "KG" in await J("[...document.querySelectorAll('span.svcv')].slice(0, 2).map(e => e.innerText).join(' ')"))
  await A("setProfileKeys({ uW: 'lb', uTrip: { asked: 'kg' } }); render()"); await pg.wait_for_timeout(250)
  check("de nouveau en lb : la série relue vaut 230 lb", await J(f"uWNum(liveWorkout().ex[0].sets[{n1}].w)") in ("230", 230), await J(f"uWNum(liveWorkout().ex[0].sets[{n1}].w)"))
  # ---- 4. poids du corps à part ----
  await A("ACT.tab({ dataset: { v: 'profile' } })"); await click("[data-act=uGo][data-v=profile]", 250); await click("[data-act=uSet][data-k=uB][data-v=lb]", 250)
  await A("ACT.quickWeight()"); await pg.wait_for_timeout(250)
  ph = await pg.get_attribute("#qW", "placeholder")
  check("pesée en lb : exemple en livres", ph and "176" in ph, ph)
  await pg.fill("#qW", "180"); await click("#sheet [data-act=quickWeightGo]", 300)
  wd = await J("day(todayKey()).weight")
  check("pesée 180 lb = gardée en kg exact", wd and abs(wd - 180 * LB) < 1e-9, wd)
  await A("ACT.quickWeight()"); await pg.wait_for_timeout(250)
  check("pesée relue : 180 (pas 179,9)", await pg.input_value("#qW") == "180", await pg.input_value("#qW"))
  await click("#sheet [data-act=quickWeightGo]", 300)
  check("pesée enregistrée sans retouche : même kg, aucune dérive", await J("day(todayKey()).weight") == wd)
  await A("setProfileKeys({ uB: 'kg' }); render()"); await pg.wait_for_timeout(150)
  days1 = await J("Object.keys(Store.docs).filter(k => k.startsWith('d-')).sort().map(k => Store.docs[k].weight || 0)")
  check("les anciennes pesées n'ont pas changé", days1[:-1] == days0[:len(days1) - 1] or days1[:len(days0)] == days0[:len(days1)], (days0[-3:], days1[-3:]))
  ws1 = await J("Object.keys(Store.docs).filter(k => k.startsWith('w-') && !Store.docs[k].live).sort().map(k => JSON.stringify(Store.docs[k])).join('|')")
  check("les anciennes séances n'ont pas changé (octet pour octet)", ws1 in ws0 or ws0.startswith(ws1) or all(x in ws0 for x in ws1.split("|")), len(ws1))
  # ---- 5. tableau pour Excel : toujours en kg ----
  csv = await J("DON.csvSeances(Object.assign({}, Store.docs, { 'w-test': Object.assign({}, liveWorkout(), { live: false, id: 'w-test' }) }), id => getEx(id).name, id => 'wr')")
  check("tableau pour Excel : colonne Unité « kg », 230 lb écrit 104,33", "Unité" in csv and "104,33" in csv and ";lb;" not in csv and ",lb," not in csv, [l for l in csv.splitlines() if "104" in l][:1])

async def travel(b, errs):
  # ---- 6. voyage : compte en kg à Paris → New York (« Passer en lb ? ») → retour (« Revenir en kg ? »), une fois chacun ----
  async def ctx_page(locale, tz):
    c = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale=locale, timezone_id=tz)
    p = await c.new_page(); p.on("pageerror", lambda e: errs.append(str(e)))
    await p.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await p.wait_for_timeout(500); return c, p
  c1, p1 = await ctx_page("fr-FR", "Europe/Paris"); J, A, click, shot, sheet_txt = helpers(p1)
  await p1.evaluate("localStorage.clear()"); await p1.reload(); await p1.wait_for_timeout(300)
  await p1.add_script_tag(path=os.path.join(D, "demo_seed.js")); await p1.evaluate("demoSeed()"); await p1.reload(); await p1.wait_for_timeout(600); await A(NO_VOX)
  check("à Paris, compte en kg : aucune proposition", await J("uTripAsk()") is None)
  ls = await p1.evaluate("JSON.stringify(Object.assign({}, localStorage))"); await c1.close()
  c2, p2 = await ctx_page("fr-FR", "America/New_York"); J, A, click, shot, sheet_txt = helpers(p2)
  await p2.evaluate(f"(() => {{ localStorage.clear(); const o = {ls}; for (const k in o) localStorage.setItem(k, o[k]); }})()"); await p2.reload(); await p2.wait_for_timeout(600)
  await A("ACT.tab({ dataset: { v: 'workout' } })"); await A("ACT.startW({ dataset: { v: 'Jambes' } })"); await p2.wait_for_timeout(800)
  st = await sheet_txt()
  check("à New York : « Passer en lb ? » au début de la séance", "Passer en lb ?" in st, st)
  await shot("4-proposition-voyage")
  if "Passer en lb" in st: await click("#sheet [data-act=uTripYes]", 300)
  check("« Oui, en lb » : charges en lb, maison = kg", await J("[uW(), Store.get('profile').uTrip]") == ["lb", {"asked": "lb", "home": "kg"}])
  check("à New York : plus de proposition ensuite", await J("uTripAsk()") is None)
  ls = await p2.evaluate("JSON.stringify(Object.assign({}, localStorage))"); await c2.close()
  c3, p3 = await ctx_page("fr-FR", "Europe/Paris"); J, A, click, shot, sheet_txt = helpers(p3)
  await p3.evaluate(f"(() => {{ localStorage.clear(); const o = {ls}; for (const k in o) localStorage.setItem(k, o[k]); }})()"); await p3.reload(); await p3.wait_for_timeout(600)
  await A("liveWorkout() && ACT.cancelWok()"); await p3.wait_for_timeout(200)
  await A("ACT.tab({ dataset: { v: 'workout' } })"); await A("ACT.startW({ dataset: { v: 'Jambes' } })"); await p3.wait_for_timeout(800)
  st = await sheet_txt()
  check("de retour à Paris : « Revenir en kg ? »", "Revenir en kg ?" in st, st)
  if "Revenir en kg" in st: await click("#sheet [data-act=uTripYes]", 300)
  check("« Oui, en kg » : charges en kg, plus rien en attente", await J("[uW(), Store.get('profile').uTrip, uTripAsk()]") == ["kg", {}, None])
  await c3.close()
  # ---- 7. nouveau compte : unité selon le pays du téléphone ----
  for loc, tz, exp in [("en-US", "America/Chicago", "lb"), ("fr-FR", "Europe/Paris", "kg"), ("en-GB", "Europe/London", "kg")]:
    c, p = await ctx_page(loc, tz); J, A, click, shot, sheet_txt = helpers(p)
    await p.evaluate("localStorage.clear()"); await p.reload(); await p.wait_for_timeout(400)
    check(f"nouveau compte {loc} : {exp} déjà coché", await J("[uW(), uB()]") == [exp, exp], await J("[uW(), uB()]"))
    await A("setProfileKeys({ sex: 'h' })")
    check(f"nouveau compte {loc} : {exp} gardé au premier enregistrement du profil", await J("[Store.get('profile').uW, Store.get('profile').uB]") == [exp, exp])
    await c.close()

def main():
  rules(node_side(), "iPhone")
  asyncio.run(web_side())
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} FAIL")
  for x in RES["bad"]: print("  FAIL", x)
  sys.exit(1 if RES["bad"] else 0)

if __name__ == "__main__":
  main()
