# Corrections de la relecture du 20/12 (5 chantiers pas publiés : sauvegarde, sons, types de série, livres, bande des jours).
# 1. iPhone, fiche › Historique : le pont garde le type de série (k) et les mini-séries (rp) → record et 1RM sans négatives ni « 6+3+2 » total
# 2. « Copier en texte » et le repli de « Sauvegarder » : jamais les clés secrètes (comme le fichier)
# 3. « C'est bon ? » : l'échauffement du jour ne compte pas comme « d'habitude »
# 4. « C'est bon ? » en myo-reps / rest-pause : la plus longue mini-série, pas le total
# 5. poids de départ d'un remplaçant : sans négatives ni partielles
# 6. carte de la Salle 3D : le son de la série coche bien ; charges en lb quand Profil › Unités est en lb (valeur pas retouchée jamais réécrite)
# 7. poids du corps tapé en lb puis retour en kg : affiché au dixième, donnée inchangée
# Lancer : cd dev && python3 build.py --local && python3 testrelecture1220.py   (PORT=…)
import asyncio, json, os, re, subprocess, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8861"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:400]})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
LB = 0.45359237

BR = open(os.path.join(D, "..", "mobile", "src", "data", "bridge.ts"), encoding="utf-8").read()
def bridge_fn(name):
  m = re.search(r"\n\s+" + name + r": function\(", BR); assert m, name
  i = BR.index("function(", m.start()); j = BR.index("{", i); depth = 0
  for x in range(j, len(BR)):
    if BR[x] == "{": depth += 1
    elif BR[x] == "}":
      depth -= 1
      if depth == 0: return BR[i:x + 1].replace("\\\\", "\\")

def source_checks():
  act = open(os.path.join(D, "src", "actions.js"), encoding="utf-8").read()
  bad = [l for l in act.splitlines() if "sndSetDone()" in l and "//" in l and l.index("//") < l.index("sndSetDone()")]
  check("6a. Salle 3D : sndSetDone() n'est plus caché derrière un commentaire //", not bad, bad[:1])
  idx = open(os.path.join(D, "..", "mobile", "src", "screens", "seance", "index.tsx"), encoding="utf-8").read()
  line = next((l for l in idx.splitlines() if "bigAsk(row.vals" in l), "")
  check("3. iPhone : « C'est bon ? » sans les séries d'échauffement du jour", "!s.wu" in line or "!x.wu" in line, line.strip()[:200])

async def main():
  source_checks()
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
      await pg.add_init_script("window.addEventListener('load', () => { try { if (!sndCfg().voiceAsked) setSndKeys({ voiceAsked: true }); } catch (e) {} })"); await pg.reload(); await pg.wait_for_timeout(300)
      await A("progActivate('cat:hb4')"); await pg.wait_for_timeout(200)
      EX = await J("program()['Haut A'].ex[0]")
      DAY = 86400000

      # 1. pont iPhone : exHist garde k et rp
      await A(f"Store.set('w-100', {{ name: 'Haut A', start: Date.now() - 3 * {DAY}, end: Date.now() - 3 * {DAY} + 3600000, ex: [{{ id: '{EX}', sets: [{{ w: 100, r: 11, k: 'rp', rp: [6, 3, 2], wu: false, t: Date.now() - 3 * {DAY} }}, {{ w: 130, r: 6, k: 'ng', wu: false, t: Date.now() - 3 * {DAY} + 60000 }}, {{ w: 80, r: 8, wu: false, t: Date.now() - 3 * {DAY} + 120000 }}] }}] }})")
      await A("window.__exAt0 = typeof exAt; if (typeof exAt === 'undefined') window.exAt = at => ({ id: at }); if (typeof bwNow === 'undefined') window.bwNow = () => 80; if (typeof histOf === 'undefined') window.histOf = () => []")
      await A(f"window.__exHist = {bridge_fn('exHist')}")
      H = await J(f"__exHist('{EX}')")
      sets = H["rows"][0]["sets"] if isinstance(H, dict) and H.get("rows") else []
      check("1. pont iPhone (fiche › Historique) : « 6+3+2 » garde ses mini-séries et son type", any(s.get("rp") == [6, 3, 2] and s.get("k") == "rp" for s in sets), sets)
      check("1. pont iPhone : la série négative garde son type (pas comptée dans le record)", any(s.get("k") == "ng" and s.get("w") == 130 for s in sets), sets)
      check("1. pont iPhone : une série normale reste sans type", any(s.get("w") == 80 and "k" not in s and "rp" not in s for s in sets), sets)
      await A("Store.del('w-100')")

      # 2. secrets jamais dans le texte copié
      await A("Store.set('settings', Object.assign({}, Store.get('settings', {}), { geminiKey: 'CLE-SECRETE-1', pollKey: 'CLE-SECRETE-2', spotify: { token: 'JETON-3' }, theme: 'auto' }))")
      await A("window.__clip = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__clip = t; return Promise.resolve(); } } })")
      await pg.evaluate("ACT.exportData()"); await pg.wait_for_timeout(100)
      clip = await J("window.__clip") or ""
      check("2. « Copier en texte » : aucune clé ni jeton", clip and not any(s in clip for s in ["CLE-SECRETE-1", "CLE-SECRETE-2", "JETON-3"]), clip[:160])
      check("2. « Copier en texte » : le reste des réglages est là, et se restaure", '"theme":"auto"' in clip and await J("!!DON.unpack(window.__clip)"))
      check("2. « Copier en texte » : les clés restent dans l'app", await J("[Store.get('settings').geminiKey, Store.get('settings').pollKey]") == ["CLE-SECRETE-1", "CLE-SECRETE-2"])
      await A("window.__clip = null; window.__df = donFile; donFile = () => false")
      await A("ACT.donSave()"); await pg.wait_for_timeout(100)
      clip2 = await J("window.__clip") or ""
      await A("donFile = window.__df")
      check("2. « Sauvegarder » sans fichier (vieille app iPhone) : texte copié sans clé ni jeton", clip2 and not any(s in clip2 for s in ["CLE-SECRETE-1", "CLE-SECRETE-2", "JETON-3"]) and '"theme":"auto"' in clip2, clip2[:160])

      # 3. échauffement du jour ignoré par « C'est bon ? »
      await A("document.activeElement && document.activeElement.blur(); ACT.startW({ dataset: { v: 'Haut A' } })")
      await A("updW(o => { o.ex[0].id = 'zz_neuf'; o.ex[0].sets = [{ w: 20, r: 10, wu: true, rir: null, t: Date.now() }]; })")
      P3 = await J("svPrior(liveWorkout(), liveWorkout().ex[0])")
      check("3. 1er exercice : 20 kg × 10 d'échauffement puis 60 kg × 8 → pas de « C'est bon ? »", await J("SVR.bigAsk({ w: 60, r: 8 }, 'wr', svPrior(liveWorkout(), liveWorkout().ex[0]))") is None, P3)
      await A("updW(o => { o.ex[0].sets.push({ w: 60, r: 8, wu: false, rir: null, t: Date.now() }); })")
      check("3. une vraie série du jour compte toujours (200 kg après 60 kg → « C'est bon ? »)", (await J("SVR.bigAsk({ w: 200, r: 8 }, 'wr', svPrior(liveWorkout(), liveWorkout().ex[0]))") or {}).get("h") == 60)
      await A("const w = liveWorkout(); if (w) Store.del(w._id)")

      # 4. myo-reps : la plus longue mini-série
      PM = "{ nR: 3, maxW: 60, maxR: 15, maxVol: 900, minAid: 60, maxSec: 0, maxKm: 0 }"
      check("4. myo-reps « 15+5+5+5+5 » après 15 reps d'habitude → pas de « C'est bon ? »", await J(f"SVR.bigAsk({{ w: 60, r: 35, rp: [15, 5, 5, 5, 5] }}, 'wr', {PM})") is None)
      check("4. « 40+5 » reste trop (plus longue mini-série 40 > 2 × 15)", (await J(f"SVR.bigAsk({{ w: 60, r: 45, rp: [40, 5] }}, 'wr', {PM})") or {}).get("v") == 40)
      check("4. série normale de 35 reps : toujours « C'est bon ? »", (await J(f"SVR.bigAsk({{ w: 60, r: 35 }}, 'wr', {PM})") or {}).get("f") == "r")

      # 5. poids de départ d'un remplaçant : sans négatives ni partielles
      await A(f"Store.set('w-200', {{ name: 'Haut A', start: Date.now() - 2 * {DAY}, end: Date.now() - 2 * {DAY} + 3600000, ex: [{{ id: '{EX}', sets: [{{ w: 140, r: 5, k: 'ng', wu: false, t: 1 }}, {{ w: 130, r: 6, k: 'pt', wu: false, t: 2 }}, {{ w: 100, r: 8, wu: false, t: 3 }}, {{ w: 90, r: 12, k: 'rp', rp: [6, 3, 3], wu: false, t: 4 }}] }}] }})")
      check("5. workTop : 100 kg (négative 140 et partielle 130 ignorées)", await J(f"workTop('{EX}')") == 100, await J(f"workTop('{EX}')"))
      await A("Store.del('w-200')")

      # 6. carte de la Salle 3D (exCard / ACT.logSet)
      await A("window.__snd = 0; window.__sd = sndSetDone; sndSetDone = () => { window.__snd++; }")
      await A("document.activeElement && document.activeElement.blur(); ACT.startW({ dataset: { v: 'Haut A' } }); S.draft = {}")
      await A("const f = document.createElement('div'); f.id = 'fx6'; f.innerHTML = '<input data-input=draft data-i=0 data-k=w value=60><input data-input=draft data-i=0 data-k=r value=8>'; document.body.appendChild(f)")
      await A("ACT.logSet({ dataset: { i: 0 } })")
      check("6a. Salle 3D : cocher une série joue le son / la vibration", await J("window.__snd") == 1, await J("window.__snd"))
      check("6. kg : la série est notée 60 kg comme avant", await J("liveWorkout().ex[0].sets.slice(-1)[0].w") == 60)
      await A("sndSetDone = window.__sd; document.getElementById('fx6').remove()")
      await A("setProfileKeys ? setProfileKeys({ uW: 'lb' }) : Store.set('profile', Object.assign({}, Store.get('profile', {}), { uW: 'lb' }))")
      await A(f"Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ uW: 'lb' }})); updW(o => {{ o.ex[0].sets = [{{ w: {100 * LB}, r: 8, wu: false, rir: null, t: Date.now() }}]; }}); S.draft = {{}}; S.draft[0] = {{ w: {100 * LB}, r: 8, rir: null, wu: false }}")
      card = await J("exCard(liveWorkout(), liveWorkout().ex[0], 0)")
      check("6b. lb : la série notée s'affiche 100 lb (pas 45,36 kg)", isinstance(card, str) and "100 lb" in card and "45.359" not in card, re.sub(r"\s+", " ", card)[:300] if isinstance(card, str) else card)
      check("6b. lb : la case de la charge montre 100 et dit lb", isinstance(card, str) and 'value="100" data-input="draft" data-i="0" data-k="w"' in card and ">lb<" in card)
      check("6b. lb : le bouton dit « 100 lb × 8 »", isinstance(card, str) and "100 lb × 8" in card)
      await A("document.body.insertAdjacentHTML('beforeend', '<div id=fx6b>' + exCard(liveWorkout(), liveWorkout().ex[0], 0) + '</div>')")
      await A("ACT.logSet({ dataset: { i: 0 } })")
      check("6b. lb : case pas retouchée → kg d'origine gardé exactement", await J("liveWorkout().ex[0].sets.slice(-1)[0].w") == 100 * LB, await J("liveWorkout().ex[0].sets.slice(-1)[0].w"))
      await A("document.getElementById('fx6b').remove(); S.draft = {}; S.draft[0] = { w: " + str(100 * LB) + ", r: 8, rir: null, wu: false }; document.body.insertAdjacentHTML('beforeend', '<div id=fx6c>' + exCard(liveWorkout(), liveWorkout().ex[0], 0) + '</div>')")
      await A("const i = document.querySelector('#fx6c input[data-k=w]'); i.value = '105'; i.dispatchEvent(new Event('input', { bubbles: true }))")
      await A("ACT.logSet({ dataset: { i: 0 } })")
      check("6b. lb : 105 tapé → 105 lb en kg précision pleine", abs((await J("liveWorkout().ex[0].sets.slice(-1)[0].w")) - 105 * LB) < 1e-9, await J("liveWorkout().ex[0].sets.slice(-1)[0].w"))
      await A("document.getElementById('fx6c').remove(); S.draft = {}; S.draft[0] = { w: " + str(100 * LB) + ", r: 8, rir: null, wu: false }; document.body.insertAdjacentHTML('beforeend', '<div id=fx6d>' + exCard(liveWorkout(), liveWorkout().ex[0], 0) + '</div>')")
      await A("const b = document.querySelector('#fx6d [data-act=dStep][data-k=w][data-v=\"5\"]'); ACT.dStep(b)")
      check("6b. lb : « + » ajoute 5 lb (100 → 105 lb)", abs((await J("S.draft[0].w")) - 105 * LB) < 1e-9, [await J("S.draft[0].w"), await J("(document.querySelector('#fx6d [data-act=dStep][data-k=w]:last-of-type') || {}).outerHTML")])
      await A("const x = document.getElementById('fx6d'); if (x) x.remove(); Store.set('profile', Object.assign({}, Store.get('profile', {}), { uW: 'kg' })); S.draft = {}; S.draft[0] = { w: 82.5, r: 8, rir: null, wu: false }; updW(o => { o.ex[0].sets = [{ w: 82.5, r: 8, wu: false, rir: null, t: Date.now() }]; })")
      card = await J("exCard(liveWorkout(), liveWorkout().ex[0], 0)")
      check("6b. kg : carte inchangée (82.5 kg, case 82.5, « 82.5 kg × 8 »)", isinstance(card, str) and "82.5 kg" in card and 'value="82.5"' in card and "82.5 kg × 8" in card)
      await A("const w = liveWorkout(); if (w) Store.del(w._id); S.draft = {}")

      # 7. poids du corps tapé en lb puis retour en kg
      W7 = 180 * LB
      await A(f"Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ uB: 'kg' }}))")
      check("7. kg : 180 lb (81,6466… kg) affiché 81.6 dans la case", await J(f"uBVal({W7})") == 81.6, await J(f"uBVal({W7})"))
      check("7. kg : texte « 81.6 kg »", await J(f"[uBk({W7}), uBn({W7})]") == ["81.6 kg", 81.6], await J(f"[uBk({W7}), uBn({W7})]"))
      check("7. kg : case pas retouchée → poids d'origine gardé ; tapé → valeur tapée", await J(f"[uBRead(81.6, {W7}), uBRead(82, {W7}), uBRead(80.2, null)]") == [W7, 82, 80.2])
      check("7. kg : un poids déjà au dixième ne change pas (80.2)", await J("[uBVal(80.2), uBk(80.2)]") == [80.2, "80.2 kg"])
      await A(f"Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ uB: 'lb' }}))")
      check("7. lb : inchangé (180 lb, case pas retouchée → kg d'origine)", await J(f"[uBVal({W7}), uBRead(180, {W7})]") == [180, W7])
      await A(f"Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ uB: 'kg' }}))")
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)")
  if RES["bad"]: print("Échecs :", RES["bad"])

asyncio.run(main())
