# Charge conseillée, option B (décidée avec Vuthy le 29/11) : même calcul (suggestion(), double progression), affiché en
# pastille courte « ▲ Objectif 12,5 kg × 6+ » + « ? » qui ouvre / referme la raison en une phrase (fermée par défaut).
# Lancer depuis dev/ après build.py --local : python3 testcharge.py
import asyncio, json, subprocess, os, sys, time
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
    { id: 'lat_raise_cable', sets: S([[10, 8], [10, 8], [10, 8]]) }, { id: 'tri_oh_cable', sets: S([[10, 8], [10, 7], [10, 6]]) }, { id: 'hammer_rope', sets: S([[10, 6], [10, 5]]) },
    { id: 'cable_crunch', sets: S([[10, 12], [10, 12], [10, 12]]) }] });
  Store.set('w-' + now, { live: true, name: 'Bras', start: now, warm: {}, notes: '', ex: ['lat_raise_cable', 'tri_oh_cable', 'hammer_rope', 'bayesian_curl', 'cable_crunch'].map(id => ({ id, sets: [] })) });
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
      # écran de séance du 17/12 (pareil que l'iPhone, fb9e736) : les kg / reps proposés sont les chiffres gris de la 1re ligne à faire (avant : S.draft
      # de l'ancienne carte) ; la pastille « Objectif » et sa raison ne sont plus sur le bloc de l'exercice (inventaire du 17/12, V169) : elles restent sur
      # la carte de la Salle 3D (ancien écran gardé, gymExSheet), et l'inventaire les annonce dans la fiche de l'exercice (comme l'iPhone, fiche › Résumé)
      async def gris(i): return [await pg.inner_text(f"#app [data-act=svCell][data-i='{i}'][data-r='0'][data-f='{f}']") for f in ("w", "r")]
      g0 = await gris(0)
      check("pré-remplissage inchangé (12,5 kg × 6 après « monte »)", g0 == ["12,5", "6"] and await J("svRows(0)[0].typed.w") is False, g0)
      # 2) textes de la pastille (les mêmes que mobile/src/data/sug.test.ts)
      pills = await J("['lat_raise_cable', 'tri_oh_cable', 'hammer_rope', 'bayesian_curl'].map(id => sugPill(suggestion(id, liveWorkout()._id)))")
      check("pastille : ▲ Objectif 12,5 kg × 6+", pills[0]["goal"] == "▲ Objectif 12,5 kg × 6+" and pills[0]["why"] == "Toutes tes séries à 10 kg ont atteint 8 reps : on monte d'un cran et on repart à 6.", pills[0])
      check("pastille : Objectif 10 kg × 8", pills[1]["goal"] == "Objectif 10 kg × 8" and pills[1]["why"] == "On garde 10 kg et on fait +1 rep par série, jusqu'à 8 reps partout.", pills[1])
      check("pastille : Objectif 10 kg × 6-8", pills[2]["goal"] == "Objectif 10 kg × 6-8" and pills[2]["why"] == "En dessous de 6 reps la dernière fois : on garde 10 kg et on vise 6 à 8 reps.", pills[2])
      check("pastille : Trouve une charge pour 6-8 reps", pills[3]["goal"] == "Trouve une charge pour 6-8 reps" and pills[3]["why"] == "Première fois : choisis une charge qui te laisse 1 à 2 reps en réserve (RIR 1-2).", pills[3])
      # 3) onglet Séance : plus de phrase de 2 lignes ; la raison du conseil se lit dans la fiche de l'exercice (iPhone : fiche › Résumé, SugPill)
      check("carte : plus l'ancienne phrase", "ou le cran suivant" not in await pg.inner_text("#app"))
      await pg.evaluate("ACT.exInfo({dataset:{v: 'lat_raise_cable', i: '0'}})"); await pg.wait_for_timeout(400)
      fi = await J("(() => { const h = document.querySelector('.sheet'); if (!h) return ''; const t = [...h.querySelectorAll('button')].find(b => b.textContent.trim() === 'Exercice'); let s = h.innerText; if (t) { t.click(); s += h.innerText; } return s; })()")
      check("onglet Séance : la fiche de l'exercice donne la charge conseillée « ▲ Objectif 12,5 kg × 6+ » et sa raison (comme l'iPhone)", "Objectif 12,5 kg × 6+" in fi and await pg.locator(".sheet .sugpill").count() == 1, fi[:160])
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      # carte de la Salle 3D (choisir la machine → carte de l'exercice) : pastille sur une ligne, raison fermée par défaut (décision du 29/11)
      async def carte3d(id): await pg.evaluate(f"closeSheet(); openSheet(gymExSheet({json.dumps(id)}))"); await pg.wait_for_timeout(250)
      await carte3d("lat_raise_cable")
      c0 = pg.locator(".sheet .card:has(.sugpill)").first; pill = c0.locator(".sugpill"); why = c0.locator(".sugwhy")
      check("carte : la pastille remplace la phrase", await pill.inner_text() == "▲ Objectif 12,5 kg × 6+\n?" or (await pill.inner_text()).startswith("▲ Objectif 12,5 kg × 6+"), await pill.inner_text())
      check("carte de la Salle 3D : plus l'ancienne phrase", "ou le cran suivant" not in await pg.inner_text(".sheet"))
      box = await pill.bounding_box()
      check("pastille sur une seule ligne", box and box["height"] < 40, box)
      check("raison fermée par défaut", not await why.is_visible())
      await pg.screenshot(path=SH + "pastille_fermee.png")
      await pill.click(); await pg.wait_for_timeout(150)
      check("1er tap : la raison s'ouvre", await why.is_visible() and "on monte d'un cran" in await why.inner_text() and await pill.get_attribute("aria-expanded") == "true")
      await pg.evaluate("render(); renderSheet()"); await pg.wait_for_timeout(200)
      check("reste ouverte si la page se redessine", await pg.locator(".sheet .card:has(.sugpill)").first.locator(".sugwhy").is_visible())
      await pg.screenshot(path=SH + "pastille_ouverte.png")
      await pg.evaluate("document.documentElement.classList.add('dark')"); await pg.wait_for_timeout(200); await pg.screenshot(path=SH + "pastille_ouverte_sombre.png"); await pg.evaluate("document.documentElement.classList.remove('dark')")
      await pg.locator(".sheet .card:has(.sugpill)").first.locator(".sugpill").click(); await pg.wait_for_timeout(150)
      check("2e tap : la raison se referme", not await pg.locator(".sheet .card:has(.sugpill)").first.locator(".sugwhy").is_visible())
      n5 = 0
      for id in ["lat_raise_cable", "tri_oh_cable", "hammer_rope", "bayesian_curl", "cable_crunch"]:
        await carte3d(id); n5 += await pg.locator(".sheet .sugpill").count()
      check("5 pastilles (une par exercice)", n5 == 5, n5)
      # 4) la pastille suit les « Reps visées » de CHAQUE exercice (exemple de Vuthy : 8-12, dernière fois 10×12·12·12)
      await carte3d("cable_crunch")
      check("avant : fourchette 6-8 → « ▲ Objectif 12,5 kg × 6+ »", (await pg.locator(".sheet .sugpill").inner_text()).startswith("▲ Objectif 12,5 kg × 6+") and await gris(4) == ["12,5", "6"])
      await pg.evaluate("closeSheet(); ACT.exInfo({dataset:{v: 'cable_crunch', i: '4'}})"); await pg.wait_for_timeout(400)
      sel = pg.locator(".sheet select[data-act=range]")
      check("fiche en séance : « Reps visées » à côté de « Repos »", await sel.count() == 1 and await pg.locator(".sheet select[data-act=restBase]").count() == 1 and await sel.input_value() == "6-8")
      check("les 6 fourchettes proposées", await sel.locator("option").all_inner_texts() == ["6-8", "6-10", "8-10", "8-12", "10-15", "12-20"])
      await sel.select_option("8-12"); await pg.wait_for_timeout(250)
      check("8-12 gardée dans le programme synchronisé", await J("Store.get('program').ranges.cable_crunch") == [8, 12])
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(300)
      g4 = await gris(4)
      check("kg / reps pré-remplis suivent la nouvelle fourchette (12,5 × 8)", g4 == ["12,5", "8"], g4)
      check("onglet Séance : le bloc dit « 8 à 12 reps visées »", "8 à 12 reps visées" in await J("document.querySelectorAll('#app .svblk')[4].innerText"))
      await carte3d("cable_crunch")
      check("8-12, dernière fois 10×12·12·12 → « ▲ Objectif 12,5 kg × 8+ »", (await pg.locator(".sheet .sugpill").inner_text()).startswith("▲ Objectif 12,5 kg × 8+"), await pg.locator(".sheet .sugpill").inner_text())
      check("et la raison suit : « … ont atteint 12 reps … on repart à 8. »", await J("sugPill(suggestion('cable_crunch', liveWorkout()._id)).why") == "Toutes tes séries à 10 kg ont atteint 12 reps : on monte d'un cran et on repart à 8.")
      await pg.screenshot(path=SH + "fourchette_8_12.png")
      await carte3d("lat_raise_cable")
      check("les autres exercices gardent leur fourchette", (await pg.locator(".sheet .sugpill").inner_text()).startswith("▲ Objectif 12,5 kg × 6+") and await gris(0) == ["12,5", "6"])
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      # 5) hors séance (fiche ouverte depuis la Salle 3D, bouton 🎬) : Repos et Reps visées réglables aussi
      await pg.evaluate("Store.del(liveWorkout()._id); S.tab = 'workout'; render(); ACT.showMusc({dataset:{v: 'cable_crunch'}})"); await pg.wait_for_timeout(400)
      sel = pg.locator(".sheet select[data-act=range]")
      check("fiche hors séance : « Repos » et « Reps visées » présents", await sel.count() == 1 and await pg.locator(".sheet select[data-act=restBase]").count() == 1 and await sel.input_value() == "8-12")
      check("hors séance : pas de boutons de séance (Pas envie, Retirer)", await pg.locator(".sheet [data-act=exDrop]").count() == 0)
      await sel.select_option("10-15"); await pg.wait_for_timeout(250)
      check("hors séance : 10-15 gardée", await J("repRange('cable_crunch')") == [10, 15])
      await sel.scroll_into_view_if_needed(); await pg.wait_for_timeout(150); await pg.screenshot(path=SH + "fiche_hors_seance.png")
      check("aucune erreur JS", not errs, errs[:2])
      await b.close()
  finally:
    srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
asyncio.run(main())
sys.exit(1 if RES["bad"] else 0)  # code non nul en cas d'échec (pour les lancements en chaîne)
