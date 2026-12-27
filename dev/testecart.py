# Lisser un écart (Nutrition, nuit du 19/12, décision de Vuthy : Q53 B · Q54 +300 kcal · Q55) — dev/src/ecart.js.
# Résultats attendus écrits à la main (jamais la formule de l'app recopiée) : objectif de base fixé à 2 400 kcal à la main,
# homme de 80 kg, 2 g de protéines et 0,9 g de lipides par kg → P 160 g, L 72 g, G 278 g.
#  - seuil : +299 rien, +300 carte ; +850 → 3 jours × −283 ; +1 000 → 3 jours × −300 (900) ; +1 200 → 4 × −300 ; +1 500 → 4 × −300 (1 200)
#  - plancher (1 500 homme / 1 200 femme) ; protéines intactes ; prise de masse ; journée vide ; « Non merci » ; « Arrêter »
#  - bilan du lundi sur l'objectif de base ; pont de l'iPhone = mêmes chiffres et mêmes mots ; n'importe quel jour et n'importe quelle heure.
# Lancer depuis dev/ après build.py --local : PORT=8783 python3 testecart.py   (SH=dossier : captures web clair et sombre)
import asyncio, json, subprocess, os, time, re, socket, datetime
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8783"))
SH = os.environ.get("SH", ""); CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
sp = lambda s: re.sub(r"[\u202f\u00a0]", " ", s) if isinstance(s, str) else s  # espaces des milliers (fr-FR)

BR = open(os.path.join(D, "..", "mobile", "src", "data", "bridge.ts"), encoding="utf-8").read()
def bridge_fn(name):
  m = re.search(r"\n\s+" + name + r": function\(", BR); assert m, name
  i = BR.index("function(", m.start()); j = BR.index("{", i); depth = 0
  for x in range(j, len(BR)):
    if BR[x] == "{": depth += 1
    elif BR[x] == "}":
      depth -= 1
      if depth == 0: return BR[i:x + 1].replace("\\\\", "\\")
NAT = "window.__nat = {" + ",".join(f"{n}: {bridge_fn(n)}" for n in ["day", "ecAnswer", "ecStop"]) + "};"

# profil de test (aucune donnée personnelle) : objectif de base 2 400 kcal à la main, pas d'écart selon le type de jour
SETP = """window.setP = o => { Store.set('profile', Object.assign({ sex: 'm', age: 30, height: 175, weight: 80, activity: 1.55, goal: 'maintien',
  protPerKg: 2, fatPerKg: 0.9, manualKcal: 2400, cycleOn: false, pv: 2 }, o || {})); };
window.hier = (kc, extra) => { const y = addDays(todayKey(), -1); Store.set('d-' + y, Object.assign({ entries: kc == null ? [] : [quickEntry('Soirée', kc, 0, 0, 0, 'Dîner')], acts: [] }, extra || {})); };
window.raz = () => { for (let i = -3; i <= 5; i++) Store.del ? Store.del('d-' + addDays(todayKey(), i)) : Store.set('d-' + addDays(todayKey(), i), { entries: [], acts: [] }); };"""

async def main():
  up = socket.socket().connect_ex(("127.0.0.1", PORT)) == 0
  srv = None if up else subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
  if srv: time.sleep(0.8)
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
      async def boot():
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear(); localStorage.setItem('muscu_onb_hide','1')"); await pg.reload()
        await pg.wait_for_timeout(500); await A(NAT); await A(SETP)
      await boot()
      T = await J("todayKey()"); Y = await J("addDays(todayKey(), -1)")
      D1, D2, D3 = [await J(f"addDays(todayKey(), {i})") for i in (1, 2, 3)]

      # 0. base
      await A("raz(); setP(); hier(null)")
      base = await J(f"dayTargets('{T}')")
      check("base : 2 400 kcal, P 160, G 278, L 72 (profil de test)", base["kcal"] == 2400 and base["p"] == 160 and base["c"] == 278 and base["f"] == 72, base)
      check("base : pas de carte sans écart (journée d'hier vide)", await J("ecOffer()") is None)

      # 1. seuil 299 / 300
      await A("hier(2699)"); check("seuil : +299 kcal → rien", await J("ecOffer()") is None)
      await A("hier(2700)"); O = await J("ecOffer()")
      check("seuil : +300 kcal → carte, 3 jours × −100", isinstance(O, dict) and O["ex"] == 300 and O["cuts"] == [100, 100, 100], O)

      # 2. +850 → 3 × 283
      await A("hier(3250)"); O = await J("ecOffer()")
      check("+850 : 3 jours × −283 (850 / 3 arrondi)", O["ex"] == 850 and O["n"] == 3 and O["cuts"] == [283, 283, 283] and O["from"] == Y and O["start"] == T, O)
      X = await J("ecOfferTxt(ecOffer())")
      check("+850 : textes de la carte", X["title"] == "Hier : +850 kcal" and sp(X["body"]) == "Tu veux les répartir sur les 3 prochains jours ? −283 kcal par jour, tes protéines ne bougent pas." and X["ok"] == "Répartir" and X["no"] == "Non merci", X)
      check("+850 : avant « Répartir », l'objectif ne bouge pas", await J(f"dayTargets('{T}').kcal") == 2400)
      check("+850 : rien n'est écrit tant qu'on ne répond pas", await J("Store.get('profile').ecart ?? null") is None)
      check("+850 : « Répartir »", await J("ecAnswer('ok')") is True)
      t0 = await J(f"dayTargets('{T}')")
      check("plan : aujourd'hui 2 117 kcal (2 400 − 283)", t0["kcal"] == 2117 and t0["ecBase"] == 2400 and t0["ecDay"] == 1 and t0["ecOf"] == 3, t0)
      check("plan : protéines intactes (160 g)", t0["p"] == 160, t0["p"])
      check("plan : glucides 278 → 233 g, lipides 72 → 60 g (en proportion de leurs kcal)", t0["c"] == 233 and t0["g"] == 233 and t0["f"] == 60 and t0["l"] == 60, (t0["c"], t0["f"]))
      ks = await J(f"[{','.join(repr(k) for k in (Y, T, D1, D2, D3))}].map(k => dayTargets(k).kcal)")
      check("plan : hier 2 400, 3 jours à 2 117, puis 2 400", ks == [2400, 2117, 2117, 2117, 2400], ks)
      check("plan : protéines intactes les 3 jours", await J(f"[{','.join(repr(k) for k in (T, D1, D2))}].map(k => dayTargets(k).p)") == [160, 160, 160])
      check("plan : tDay (Accueil, dépense) suit l'objectif du jour", await J(f"tDay('{T}').kcal") == 2117)
      check("plan : la carte n'est plus proposée (une seule fois)", await J("ecOffer()") is None)
      PT = await J(f"ecPlanTxt('{T}')")
      check("plan : « Écart lissé · jour 1 sur 3 · Encore 566 kcal »", PT["title"] == "Écart lissé · jour 1 sur 3" and PT["body"] == "Encore 566 kcal à répartir. Jamais plus de 300 kcal en moins par jour." and PT["stop"] == "Arrêter", PT)
      check("plan : ligne sous l'anneau", sp(await J(f"ecState('{T}').line")) == "Objectif 2 117 au lieu de 2 400")
      ec = await J("Store.get('profile').ecart")
      check("données : rangées dans le profil (réglages nutrition, synchronisés)", ec["plan"] == {"from": Y, "start": T, "cuts": [283, 283, 283], "ex": 850} and ec["seen"] == {Y: "ok"}, ec)
      check("données : le reste du profil est gardé", await J("[Store.get('profile').manualKcal, Store.get('profile').goal, Store.get('profile').pv]") == [2400, "maintien", 2])
      # le plan ne bouge plus tout seul : manger encore plus hier ne change pas les baisses
      await A("hier(4000)")
      check("plan : ne bouge plus tout seul (hier modifié après coup)", await J(f"dayTargets('{T}').kcal") == 2117 and await J("Store.get('profile').ecart.plan.cuts") == [283, 283, 283])

      # 3. bilan du lundi : objectif de base
      check("bilan du lundi : targets() reste à 2 400 pendant le plan", await J("targets().kcal") == 2400)
      check("bilan du lundi : weekReview compare à 2 400", await J("weekReview().T.kcal") == 2400)
      wr = await J("weekReviewData()")
      check("bilan du lundi : la carte montre l'objectif de base", wr is None or wr["kcal"] == 2400, wr)

      # 4. jours 2 et 3 (plan commencé hier / avant-hier), Arrêter
      await A(f"Store.set('profile', Object.assign(clone(Store.get('profile')), {{ ecart: {{ plan: {{ from: addDays('{T}', -2), start: '{Y}', cuts: [283, 283, 283], ex: 850 }}, seen: {{}} }} }}))")
      PT = await J(f"ecPlanTxt('{T}')")
      check("jour 2 sur 3 : encore 283 kcal", PT["title"] == "Écart lissé · jour 2 sur 3" and PT["body"].startswith("Encore 283 kcal"), PT)
      await A(f"Store.set('profile', Object.assign(clone(Store.get('profile')), {{ ecart: {{ plan: {{ from: addDays('{T}', -3), start: addDays('{T}', -2), cuts: [283, 283, 283], ex: 850 }}, seen: {{}} }} }}))")
      PT = await J(f"ecPlanTxt('{T}')")
      check("jour 3 sur 3 : dernier jour", PT["title"] == "Écart lissé · jour 3 sur 3" and PT["left"] == 0 and PT["body"].startswith("Dernier jour"), PT)
      check("jour 3 sur 3 : demain, objectif habituel", await J(f"dayTargets('{D1}').kcal") == 2400 and await J(f"ecPlanTxt('{D1}')") is None)
      await A(f"Store.set('profile', Object.assign(clone(Store.get('profile')), {{ ecart: {{ plan: {{ from: addDays('{T}', -2), start: '{Y}', cuts: [283, 283, 283], ex: 850 }}, seen: {{}} }} }}))")
      check("Arrêter", await J("ecStop()") is True)
      check("Arrêter : objectif normal dès aujourd'hui et les jours suivants", await J(f"[dayTargets('{T}').kcal, dayTargets('{D1}').kcal]") == [2400, 2400])
      check("Arrêter : hier garde son objectif lissé (le passé ne change pas)", await J(f"dayTargets('{Y}').kcal") == 2117)
      check("Arrêter : plus de carte « Écart lissé »", await J(f"ecPlanTxt('{T}')") is None and await J(f"ecState('{T}').line") == "")
      check("Arrêter : sans plan en cours = rien", await J("ecStop()") is False)

      # 4 bis. relecture du 19/12 : juste après « Arrêter », pas de nouvelle carte pour hier (jour du plan)
      await A(f"setP(); Store.set('profile', Object.assign(clone(Store.get('profile')), {{ ecart: {{ plan: {{ from: addDays('{T}', -2), start: '{Y}', cuts: [283, 283, 283], ex: 850 }}, seen: {{ [addDays('{T}', -2)]: 'ok' }} }} }})); hier(3250)")
      check("plan en cours, hier (jour 1 du plan) à +850 : pas de carte", await J("ecOffer()") is None)
      check("Arrêter (plan commencé hier)", await J("ecStop()") is True)
      check("après « Arrêter » : pas de nouvelle carte pour hier, jour du plan", await J("ecOffer()") is None, await J("ecOffer()"))
      check("après « Arrêter » : les jours du plan jusqu'à aujourd'hui sont marqués vus", (await J("Store.get('profile').ecart.seen")).get(Y) is not None, await J("Store.get('profile').ecart.seen"))
      await A(f"setP(); Store.set('profile', Object.assign(clone(Store.get('profile')), {{ ecart: {{ plan: {{ from: addDays('{T}', -4), start: addDays('{T}', -3), cuts: [283, 283, 283], ex: 850 }}, seen: {{}} }} }})); hier(3250)")
      check("plan fini hier (dernier jour du plan à +850) : pas de carte", await J("ecOffer()") is None)
      await A(f"setP(); Store.set('profile', Object.assign(clone(Store.get('profile')), {{ ecart: {{ plan: {{ from: addDays('{T}', -11), start: addDays('{T}', -10), cuts: [283, 283, 283], ex: 850 }}, seen: {{}} }} }})); hier(3250)")
      check("plan fini il y a une semaine : l'écart d'hier est proposé normalement", isinstance(await J("ecOffer()"), dict))
      # relecture du 19/12 : l'objectif passe en prise de masse pendant un plan → le plan ne baisse plus l'objectif
      await A(f"setP(); Store.set('profile', Object.assign(clone(Store.get('profile')), {{ goal: 'masse', ecart: {{ plan: {{ from: '{Y}', start: '{T}', cuts: [283, 283, 283], ex: 850 }}, seen: {{ '{Y}': 'ok' }} }} }}))")
      tm = await J(f"dayTargets('{T}')"); bm = await J(f"dayTargetsBase('{T}')")
      check("prise de masse pendant un plan : objectif du jour = objectif de base (aucune baisse)", tm["kcal"] == bm["kcal"] and not tm.get("ecBase"), (tm.get("kcal"), bm.get("kcal"), tm.get("ecBase")))
      check("prise de masse pendant un plan : pas de carte « Écart lissé »", await J(f"ecPlanTxt('{T}')") is None and await J(f"ecState('{T}').line") == "")
      await A("setP()")

      # 5. 1 000 / 1 200 / 1 500
      await A("setP(); hier(3400)"); O = await J("ecOffer()")
      check("+1 000 : 3 jours (pas plus de 1 000), au plus −300 → 900", O["n"] == 3 and O["cuts"] == [300, 300, 300] and O["used"] == 900, O)
      check("+1 000 : texte « en répartir 900 »", sp(await J("ecOfferTxt(ecOffer()).body")) == "Tu veux en répartir 900 sur les 3 prochains jours ? −300 kcal par jour, tes protéines ne bougent pas.")
      await A("hier(3600)"); O = await J("ecOffer()")
      check("+1 200 : 4 jours × −300", O["n"] == 4 and O["cuts"] == [300, 300, 300, 300] and O["used"] == 1200, O)
      check("+1 200 : texte (tout rentre)", sp(await J("ecOfferTxt(ecOffer()).body")) == "Tu veux les répartir sur les 4 prochains jours ? −300 kcal par jour, tes protéines ne bougent pas.")
      await A("hier(3900)"); O = await J("ecOffer()")
      check("+1 500 : plafond −300 par jour, 4 jours → 1 200 (le reste laissé de côté)", O["n"] == 4 and O["cuts"] == [300] * 4 and O["used"] == 1200, O)
      await J("ecAnswer('ok')")
      check("+1 500 : 4 jours à 2 100, le 5e à 2 400", await J(f"[0,1,2,3,4].map(i => dayTargets(addDays('{T}', i)).kcal)") == [2100, 2100, 2100, 2100, 2400])
      check("+1 500 : jamais plus de −300 un jour", await J(f"Math.max(...[0,1,2,3].map(i => 2400 - dayTargets(addDays('{T}', i)).kcal))") == 300)

      # 6. plancher (repère minimum 1 500 homme / 1 200 femme)
      await A("setP({ manualKcal: 1700 }); hier(2550)"); O = await J("ecOffer()")
      check("plancher homme : objectif 1 700, +850 → −200 par jour (jamais sous 1 500)", O["cuts"] == [200, 200, 200] and O["used"] == 600, O)
      check("plancher homme : texte « en répartir 600 … −200 »", sp(await J("ecOfferTxt(ecOffer()).body")) == "Tu veux en répartir 600 sur les 3 prochains jours ? −200 kcal par jour, tes protéines ne bougent pas.")
      await J("ecAnswer('ok')")
      check("plancher homme : aujourd'hui 1 500", await J(f"dayTargets('{T}').kcal") == 1500)
      await A("setP({ sex: 'f', manualKcal: 1350 }); hier(2200)"); O = await J("ecOffer()")
      check("plancher femme : objectif 1 350, +850 → −150 par jour (jamais sous 1 200)", O["cuts"] == [150, 150, 150], O)
      await A("setP({ manualKcal: 1500 }); hier(2350)")
      check("plancher : déjà au repère minimum → rien à proposer", await J("ecOffer()") is None)
      # repère vérifié encore le jour même (le profil a changé après « Répartir »)
      await A(f"setP(); Store.set('profile', Object.assign(clone(Store.get('profile')), {{ manualKcal: 1600, ecart: {{ plan: {{ from: '{Y}', start: '{T}', cuts: [300, 300, 300], ex: 900 }}, seen: {{ '{Y}': 'ok' }} }} }}))")
      check("plancher : objectif baissé ensuite à 1 600 → aujourd'hui 1 500, pas 1 300", await J(f"dayTargets('{T}').kcal") == 1500)

      # 7. objectif
      await A("setP({ goal: 'masse' }); hier(3250)")
      check("prise de masse : rien n'est proposé", await J("ecOffer()") is None)
      for g in ("seche", "recomp", "maintien"):
        await A(f"setP({{ goal: '{g}' }}); hier(3250)")
        check(f"objectif « {g} » : proposé", isinstance(await J("ecOffer()"), dict))

      # 8. journée vide, mal notée
      await A("setP(); hier(null)"); check("hier vide (rien noté) : rien", await J("ecOffer()") is None)
      await A("hier(3250, { incomplete: true })"); check("hier marqué « journée mal notée » : rien", await J("ecOffer()") is None)
      await A(f"Store.set('d-{T}', {{ entries: [quickEntry('Brunch', 3500, 0, 0, 0, '')], acts: [] }}); hier(2400)")
      check("aujourd'hui (journée pas finie) très au-dessus : rien avant demain", await J("ecOffer()") is None)
      await A(f"Store.set('d-{T}', {{ entries: [], acts: [] }})")

      # 9. Non merci
      await A("setP(); hier(3250)")
      check("Non merci", await J("ecAnswer('no')") is True)
      check("Non merci : plus jamais proposé pour cet écart", await J("ecOffer()") is None and await J("Store.get('profile').ecart.seen") == {Y: "no"})
      check("Non merci : objectif normal, pas de plan", await J(f"dayTargets('{T}').kcal") == 2400 and await J("Store.get('profile').ecart.plan ?? null") is None)
      await A("hier(3600)")
      check("Non merci : même si hier change après coup", await J("ecOffer()") is None)
      check("Non merci : réponse à une carte absente = rien", await J("ecAnswer('ok')") is False)

      # 10. pont de l'iPhone : mêmes chiffres, mêmes mots
      await A("setP(); hier(3250)")
      nd = await J(f"__nat.day('{T}')")
      check("pont : carte « Hier : +850 kcal » (mêmes mots que le web)", nd["ec"]["offer"] == await J("ecOfferTxt(ecOffer())") and nd["ec"]["plan"] is None and nd["targets"]["kcal"] == 2400, nd.get("ec"))
      check("pont : pas de carte sur un autre jour que aujourd'hui", (await J(f"__nat.day('{Y}')"))["ec"]["offer"] is None)
      check("pont : « Répartir »", await J("__nat.ecAnswer('ok')") is True)
      nd = await J(f"__nat.day('{T}')")
      check("pont : objectif du jour 2 117, P 160, G 233, L 60 (comme le web)", nd["targets"] == {"kcal": 2117, "p": 160, "c": 233, "f": 60}, nd["targets"])
      check("pont : carte du plan et ligne (comme le web)", nd["ec"]["offer"] is None and nd["ec"]["plan"]["title"] == "Écart lissé · jour 1 sur 3" and sp(nd["ec"]["line"]) == "Objectif 2 117 au lieu de 2 400", nd["ec"])
      check("pont : demain 2 117 aussi", (await J(f"__nat.day('{D1}')"))["targets"]["kcal"] == 2117)
      check("pont : « Arrêter »", await J("__nat.ecStop()") is True and (await J(f"__nat.day('{T}')"))["targets"]["kcal"] == 2400)
      await A("setP(); hier(3250)")
      check("pont : « Non merci » (toute autre valeur = non)", await J("__nat.ecAnswer('nimporte')") is True and await J("Store.get('profile').ecart.seen") == {Y: "no"} and await J("Store.get('profile').ecart.plan ?? null") is None)

      # 11. écran du web : carte, Répartir, ligne, carte du plan, Arrêter ; jamais de rouge ni de mot qui juge
      await A("setP(); hier(3250); S.day = todayKey(); S.tab = 'today'; closeSheet(); render()"); await pg.wait_for_timeout(200)
      txt = await pg.inner_text("#app")
      check("web : carte en haut du journal", await pg.locator(".ecoffer").count() == 1 and "Hier : +850 kcal" in sp(txt))
      bad = [w for w in ("Pas grave", "dépassé", "trop mangé", "excès") if w.lower() in txt.lower()]
      check("web : aucun mot qui juge", not bad, bad)
      col = await J("[getComputedStyle($('.ecoffer')).backgroundColor, getComputedStyle($('.ecoffer')).borderColor, getComputedStyle($('.ecoffer b')).color]")
      def reddish(c):
        m = re.findall(r"[\d.]+", c); r, g, bl = (float(x) for x in m[:3]); return r > 180 and g < 110 and bl < 110
      check("web : aucune couleur rouge sur la carte", not any(reddish(c) for c in col), col)
      await pg.click("[data-act=ecOk]"); await pg.wait_for_timeout(200)
      txt = sp(await pg.inner_text("#app"))
      check("web : après « Répartir », plus de carte, ligne sous l'anneau, carte du plan", await pg.locator(".ecoffer").count() == 0 and "Objectif 2 117 au lieu de 2 400" in txt and "Écart lissé · jour 1 sur 3" in txt and "Encore 566 kcal" in txt)
      check("web : l'anneau compte sur 2 117", "/ 2117 kcal" in txt.replace(" ", " "), re.findall(r"\d+ / \d+ kcal", txt))
      await A("render()"); await pg.reload(); await pg.wait_for_timeout(500); await A(NAT); await A(SETP)
      await A("S.day = todayKey(); S.tab = 'today'; render()"); await pg.wait_for_timeout(150)
      check("web : après rechargement, le plan est toujours là (hors ligne)", await pg.locator(".ecplan").count() == 1)
      check("web : « Arrêter » a une étiquette claire (lecteur d'écran)", await J("$('[data-act=ecStop]').getAttribute('aria-label')") == "Arrêter le lissage de l'écart")
      await pg.click("[data-act=ecStop]"); await pg.wait_for_timeout(200)
      txt = sp(await pg.inner_text("#app"))
      check("web : « Arrêter » → objectif 2 400, plus de carte ni de ligne", await pg.locator(".ecplan").count() == 0 and "au lieu de" not in txt and "/ 2400 kcal" in txt)
      await A("hier(3250); render()")
      check("web : écart d'hier déjà réparti puis arrêté : pas de nouvelle carte", await pg.locator(".ecoffer").count() == 0)
      await A("setP(); hier(3250); render()"); await pg.click("[data-act=ecNo]"); await pg.wait_for_timeout(150)
      check("web : « Non merci » ferme la carte, objectif inchangé", await pg.locator(".ecoffer").count() == 0 and await pg.locator(".ecplan").count() == 0 and "/ 2400 kcal" in sp(await pg.inner_text("#app")))
      await A(f"S.day = '{Y}'; render()"); await pg.wait_for_timeout(100)
      check("web : la carte n'est jamais sur un autre jour", await pg.locator(".ecoffer").count() == 0)

      if SH:
        os.makedirs(SH, exist_ok=True)
        for mode in ["clair", "sombre"]:
          await pg.evaluate(f"document.documentElement.classList.toggle('dark', {'true' if mode == 'sombre' else 'false'})")
          await A(f"setP(); hier(3250); Store.set('d-{T}', {{ entries: [quickEntry('Café au lait', 120, 6, 10, 6, 'Petit-déj')], acts: [] }}); S.day = todayKey(); S.tab = 'today'; closeSheet(); render(); $$('.toast').forEach(t => t.remove())")
          await pg.wait_for_timeout(200); await pg.screenshot(path=f"{SH}/web-{mode}-1-carte-du-matin.png")
          await pg.click("[data-act=ecOk]"); await pg.wait_for_timeout(100); await A("$$('.toast').forEach(t => t.remove())")
          await pg.screenshot(path=f"{SH}/web-{mode}-2-jour-1-sur-3.png")
        await pg.evaluate("document.documentElement.classList.remove('dark')")

      # 12. n'importe quel jour de la semaine, n'importe quelle heure (horloge fixée), avec l'écart selon le type de jour activé
      base0 = datetime.datetime(2027, 3, 1, 8, 5)  # un lundi
      for i in range(9):
        when = base0 + datetime.timedelta(days=i, hours=(0 if i < 7 else (-7 if i == 7 else 15)), minutes=(0 if i < 7 else 25))
        await pg.clock.set_fixed_time(when)
        await boot()
        await A("raz(); setP({ cycleOn: true, cyclePct: 10, manualKcal: 2400 })")
        Tk = await J("todayKey()"); Yk = await J("addDays(todayKey(), -1)")
        by = await J(f"dayTargetsBase('{Yk}').kcal")
        await A(f"hier({by} + 850)")
        O = await J("ecOffer()")
        ok1 = isinstance(O, dict) and O["ex"] == 850 and O["cuts"] == [283, 283, 283]
        b0 = await J(f"[0,1,2,3].map(i => dayTargetsBase(addDays('{Tk}', i)))")
        await J("ecAnswer('ok')")
        a0 = await J(f"[0,1,2,3].map(i => dayTargets(addDays('{Tk}', i)))")
        ok2 = [b0[j]["kcal"] - a0[j]["kcal"] for j in range(4)] == [283, 283, 283, 0] and all(b0[j]["p"] == a0[j]["p"] for j in range(4))
        ok3 = await J("targets().kcal") == 2400 and await J("weekReview().T.kcal") == 2400
        check(f"{when.strftime('%A %H:%M')} ({Tk}) : écart d'hier par rapport à son objectif du jour, −283 × 3, protéines intactes, bilan sur la base", ok1 and ok2 and ok3, (O and O.get("cuts"), [x["kcal"] for x in b0], [x["kcal"] for x in a0]))

      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally:
    if srv: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)")
  for x in RES["bad"]: print("  -", x)
  raise SystemExit(1 if RES["bad"] else 0)

asyncio.run(main())
