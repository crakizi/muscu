# Charge conseillée, option B (décidée avec Vuthy le 29/11) : même calcul (suggestion(), double progression), affiché en
# pastille courte « ▲ Objectif 12,5 kg × 6+ » + « ? » qui ouvre / referme la raison en une phrase (fermée par défaut).
# Lancer depuis dev/ après build.py --local : python3 testcharge.py
import asyncio, json, subprocess, os, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8810")); SH = f"{D}/shots/charge/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# 4 exercices, fourchette 6-8 : monte (10×8 partout), garde (+1 rep), en dessous (10×5), première fois
SETUP = """(() => { const now = Date.now(), day = 864e5, doc = JSON.parse(JSON.stringify(Store.get('program', {})));
  doc.ranges = Object.assign({}, doc.ranges, { lat_raise_cable: [6, 8], tri_oh_cable: [6, 8], hammer_rope: [6, 8], bayesian_curl: [6, 8] }); Store.set('program', doc);
  const S = l => l.map(([w, r], k) => ({ w, r, rir: 1, wu: false, t: k }));
  Store.set('w-' + (now - 3 * day), { live: false, name: 'Bras', start: now - 3 * day, end: now - 3 * day + 3600000, warm: {}, notes: '', ex: [
    { id: 'lat_raise_cable', sets: S([[10, 8], [10, 8], [10, 8]]) }, { id: 'tri_oh_cable', sets: S([[10, 8], [10, 7], [10, 6]]) }, { id: 'hammer_rope', sets: S([[10, 6], [10, 5]]) }] });
  Store.set('w-' + now, { live: true, name: 'Bras', start: now, warm: {}, notes: '', ex: ['lat_raise_cable', 'tri_oh_cable', 'hammer_rope', 'bayesian_curl'].map(id => ({ id, sets: [] })) });
})()"""
async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.evaluate(SETUP); await pg.evaluate("S.tab = 'workout'; S.draft = {}; render()"); await pg.wait_for_timeout(400)
      sg = await J("['lat_raise_cable', 'tri_oh_cable', 'hammer_rope', 'bayesian_curl'].map(id => suggestion(id, liveWorkout()._id))")
      # 1) le calcul ne change pas (mêmes phrases et mêmes charges qu'avant)
      check("calcul inchangé : monte", sg[0]["text"] == "Toutes tes séries à 10 kg ont atteint 8 reps → monte à 12.5 kg (ou le cran suivant) et vise 6+ reps." and sg[0]["w"] == 12.5 and sg[0]["up"], sg[0])
      check("calcul inchangé : +1 rep", sg[1]["text"] == "Garde 10 kg et essaie de faire +1 rep sur chaque série (objectif 8 reps partout)." and sg[1]["w"] == 10, sg[1])
      check("calcul inchangé : en dessous", sg[2]["text"] == "En dessous de 6 reps la dernière fois : garde 10 kg et vise 6-8 reps." and sg[2]["w"] == 10, sg[2])
      check("calcul inchangé : première fois", sg[3]["text"] == "Première fois : trouve une charge pour 6-8 reps à RIR 1-2." and sg[3]["w"] is None, sg[3])
      check("pré-remplissage inchangé (12,5 kg × 6 après « monte »)", await J("[S.draft[0].w, S.draft[0].r]") == [12.5, 6])
      # 2) textes de la pastille (les mêmes que mobile/src/data/sug.test.ts)
      pills = await J("['lat_raise_cable', 'tri_oh_cable', 'hammer_rope', 'bayesian_curl'].map(id => sugPill(suggestion(id, liveWorkout()._id)))")
      check("pastille : ▲ Objectif 12,5 kg × 6+", pills[0]["goal"] == "▲ Objectif 12,5 kg × 6+" and pills[0]["why"] == "Toutes tes séries à 10 kg ont atteint 8 reps : on monte d'un cran et on repart à 6.", pills[0])
      check("pastille : Objectif 10 kg × 8", pills[1]["goal"] == "Objectif 10 kg × 8" and pills[1]["why"] == "On garde 10 kg et on fait +1 rep par série, jusqu'à 8 reps partout.", pills[1])
      check("pastille : Objectif 10 kg × 6-8", pills[2]["goal"] == "Objectif 10 kg × 6-8" and pills[2]["why"] == "En dessous de 6 reps la dernière fois : on garde 10 kg et on vise 6 à 8 reps.", pills[2])
      check("pastille : Trouve une charge pour 6-8 reps", pills[3]["goal"] == "Trouve une charge pour 6-8 reps" and pills[3]["why"] == "Première fois : choisis une charge qui te laisse 1 à 2 reps en réserve (RIR 1-2).", pills[3])
      # 3) dans la carte : pastille sur une ligne, plus de phrase de 2 lignes, raison fermée par défaut
      c0 = pg.locator("#app .card:has(.sugpill)").first; pill = c0.locator(".sugpill"); why = c0.locator(".sugwhy")
      check("carte : la pastille remplace la phrase", await pill.inner_text() == "▲ Objectif 12,5 kg × 6+\n?" or (await pill.inner_text()).startswith("▲ Objectif 12,5 kg × 6+"), await pill.inner_text())
      check("carte : plus l'ancienne phrase", "ou le cran suivant" not in await pg.inner_text("#app"))
      box = await pill.bounding_box()
      check("pastille sur une seule ligne", box and box["height"] < 40, box)
      check("raison fermée par défaut", not await why.is_visible())
      await pg.screenshot(path=SH + "pastille_fermee.png")
      await pill.click(); await pg.wait_for_timeout(150)
      check("1er tap : la raison s'ouvre", await why.is_visible() and "on monte d'un cran" in await why.inner_text() and await pill.get_attribute("aria-expanded") == "true")
      await pg.evaluate("render()"); await pg.wait_for_timeout(200)
      check("reste ouverte si la page se redessine", await pg.locator("#app .card:has(.sugpill)").first.locator(".sugwhy").is_visible())
      await pg.screenshot(path=SH + "pastille_ouverte.png")
      await pg.evaluate("document.documentElement.classList.add('dark')"); await pg.wait_for_timeout(200); await pg.screenshot(path=SH + "pastille_ouverte_sombre.png"); await pg.evaluate("document.documentElement.classList.remove('dark')")
      await pg.locator("#app .card:has(.sugpill)").first.locator(".sugpill").click(); await pg.wait_for_timeout(150)
      check("2e tap : la raison se referme", not await pg.locator("#app .card:has(.sugpill)").first.locator(".sugwhy").is_visible())
      check("4 pastilles (une par exercice)", await pg.locator("#app .sugpill").count() == 4)
      check("aucune erreur JS", not errs, errs[:2])
      await b.close()
  finally:
    srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
asyncio.run(main())
