# Compléments (Nutrition, nuit du 19/12, décision de Vuthy : Q56 A · Q57 B modifié · rappel créatine) — dev/src/complements.js.
# Résultats attendus écrits à la main (jamais la formule de l'app recopiée). Whey de l'app : 380 kcal et 78 g de protéines pour 100 g
#  → 1 dose de 30 g = 114 kcal, 23,4 g ; ½ dose (15 g) = 57 kcal, 11,7 g ; ×2 (60 g) = 228 kcal, 46,8 g.
#  - rien de visible sans « Pro (essai) » ; Pro sans suivi = rien dans le journal ; « Tout pris ✓ » coche tout ;
#  - décocher la whey retire ses protéines et ses kcal ; ½ et ×2 ; créatine et vitamine D : 0 kcal, aussi les jours sans séance ;
#  - carte de fin de séance seulement après une séance terminée aujourd'hui et si la créatine n'est pas cochée ; « Oui » coche la case du
#    journal ; « Plus tard » ; rappel éteint ; « Copier hier » et les favoris ne copient pas la whey cochée ; pont de l'iPhone.
# Lancer depuis dev/ après build.py --local : PORT=8786 python3 testcomplements.py   (SH=dossier : captures web clair et sombre)
import asyncio, json, subprocess, os, time, re, socket
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8786"))
SH = os.environ.get("SH", ""); CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
near = lambda a, b: isinstance(a, (int, float)) and abs(a - b) < 0.05

BR = open(os.path.join(D, "..", "mobile", "src", "data", "bridge.ts"), encoding="utf-8").read()
def bridge_fn(name):
  m = re.search(r"\n\s+" + name + r": function\(", BR); assert m, name
  i = BR.index("function(", m.start()); j = BR.index("{", i); depth = 0
  for x in range(j, len(BR)):
    if BR[x] == "{": depth += 1
    elif BR[x] == "}":
      depth -= 1
      if depth == 0: return BR[i:x + 1].replace("\\\\", "\\")
NAT = "window.__nat = {" + ",".join(f"{n}: {bridge_fn(n)}" for n in ["day", "suTick", "suAll", "suState", "suSave", "suCreat", "copyInfo", "copyGo", "favSave"]) + "};"

# profil de test (aucune donnée personnelle)
SETP = """window.setP = o => { Store.set('profile', Object.assign({ sex: 'm', age: 30, height: 175, weight: 80, activity: 1.55, goal: 'maintien',
  protPerKg: 2, fatPerKg: 0.9, manualKcal: 2400, cycleOn: false, pv: 2 }, o || {})); };
window.raz = () => { for (let i = -3; i <= 3; i++) Store.set('d-' + addDays(todayKey(), i), { entries: [], acts: [] }); Store.ids('w-').forEach(k => Store.del ? Store.del(k) : Store.set(k, {})); };
window.seance = () => Store.set('w-test1', { name: 'Push', start: Date.now() - 3600e3, end: Date.now() - 60e3, live: false, ex: [] });
window.go = (t, k) => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); S.day = k || todayKey(); S.tab = t; closeSheet(); render(); $$('.toast').forEach(x => x.remove()); };"""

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
      async def n(sel): return await pg.locator(sel).count()
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear(); localStorage.setItem('muscu_onb_hide','1')"); await pg.reload()
      await pg.wait_for_timeout(500); await A(NAT); await A(SETP)
      T = await J("todayKey()"); Y = await J("addDays(todayKey(), -1)"); D1 = await J("addDays(todayKey(), 1)")

      # 1. sans « Pro (essai) » : rien nulle part, même avec une liste et une séance faite aujourd'hui
      await A("raz(); setP({ supp: { on: true, list: [{ id: 'creat', kind: 'creat', name: 'Créatine', dose: 5, remind: true }] } }); seance()")
      check("sans Pro : Pro (essai) éteint au départ", await J("proOn()") is False)
      await A("go('today')"); await pg.wait_for_timeout(100)
      check("sans Pro : aucune ligne de compléments dans le journal", await n(".sucard, .suline") == 0)
      await A("go('profilnut')"); await pg.wait_for_timeout(100)
      check("sans Pro : pas de réglage Compléments dans Profil nutrition", await n(".sucfg") == 0)
      await A("go('workout')"); await pg.wait_for_timeout(100)
      check("sans Pro : pas de carte créatine sur la page Séance", await n(".sucreat") == 0)
      check("sans Pro : le pont ne donne rien (journal, carte)", await J(f"__nat.day('{T}').su") is None and await J("suCreatAsk()") is None)
      await A("go('profile')"); await pg.wait_for_timeout(100)
      check("Profil : « Pro (essai) » tout en bas, décoché", await n(".prorow input[data-act=proTog]:not(:checked)") == 1
            and await J("document.querySelector('#app').lastElementChild.classList.contains('prorow')"))

      # 2. Pro allumé, suivi éteint : réglage visible, rien dans le journal
      await A("setP()"); await pg.check(".prorow input[data-act=proTog]"); await pg.wait_for_timeout(100)
      check("Pro (essai) allumé par la case du Profil", await J("proOn()") is True)
      await A("go('profilnut')"); await pg.wait_for_timeout(100)
      check("Pro : carte « Compléments PRO » dans Profil nutrition", await n(".sucfg .supro") == 1 and "Compléments" in await pg.locator(".sucfg h2").inner_text())
      check("Pro : « Suivre mes compléments » éteint au départ", await n(".sucfg input[data-act=suOnTog]:not(:checked)") == 1)
      await A("go('today')"); await pg.wait_for_timeout(100)
      check("Pro sans suivi : rien dans le journal", await n(".sucard, .suline") == 0)

      # 3. suivi allumé, liste réglée à l'écran (exemples prêts)
      await A("go('profilnut')"); await pg.check(".sucfg input[data-act=suOnTog]"); await pg.wait_for_timeout(100)
      check("suivi allumé, liste vide au départ", await J("suCfg()") == {"on": True, "list": []})
      await A("go('today')"); await pg.wait_for_timeout(100)
      check("suivi allumé mais liste vide : rien dans le journal", await n(".sucard, .suline") == 0)
      await A("go('profilnut')")
      for kind in ["creat", "whey", "vitd"]:
        await pg.click("[data-act=suAddOpen]"); await pg.click(f"[data-act=suAddGo][data-v={kind}]"); await pg.wait_for_timeout(80)
      L = await J("suCfg().list")
      check("liste : Créatine 5 g (rappel allumé), Whey 30 g, Vitamine D", [(x["name"], x.get("dose"), x.get("remind")) for x in L] == [("Créatine", 5, True), ("Whey", 30, None), ("Vitamine D", None, None)], L)
      subs = await pg.locator(".suprow .xs").all_inner_texts()
      check("liste : textes « 5 g · chaque jour · rappel après la séance », « 30 g · 23 g de protéines comptées »",
            subs[:2] == ["5 g · chaque jour · rappel après la séance", "30 g · 23 g de protéines comptées"], subs)
      await pg.click("[data-act=suAddOpen]")
      check("exemples restants : Oméga-3, Magnésium, Multivitamine (+ Autre)", await pg.locator("[data-act=suAddGo]").all_inner_texts() == ["＋ Oméga-3", "＋ Magnésium", "＋ Multivitamine"] and await n("#suOther") == 1)
      check("aucun conseil de dose écrit à l'écran", "aucun conseil de dose" in (await pg.locator(".sucfg").inner_text()))

      # 4. journal : une ligne, un seul bouton « Tout pris ✓ » (jour sans séance : la séance est supprimée)
      await A("raz()"); await A("go('today')"); await pg.wait_for_timeout(100)
      k0 = await J(f"dayTotals('{T}')")
      check("journal : ligne « 💊 Mes compléments » + noms + un seul bouton « Tout pris ✓ »", await n(".sucard [data-act=suAll]") == 1 and "Mes compléments" in await pg.locator(".sucard .suhead").inner_text()
            and "Créatine, whey, vitamine D" in await pg.locator(".sucard .suhead").inner_text())
      check("journal : détail replié au départ", await n(".sucard .suit") == 0)
      await pg.click(".sucard [data-act=suAll]"); await pg.wait_for_timeout(100)
      d = await J(f"day('{T}')"); k1 = await J(f"dayTotals('{T}')")
      we = [e for e in d["entries"] if e.get("suppOf") == "whey"]
      check("Tout pris : créatine et vitamine D cochées (jour sans séance)", d.get("supp") == {"creat": 1, "vitd": 1}, d.get("supp"))
      check("Tout pris : la whey est une vraie entrée de 30 g", len(we) == 1 and we[0]["g"] == 30 and we[0]["name"] == "Whey", we)
      check("Tout pris : +114 kcal et +23,4 g de protéines dans la journée", near(k1["kcal"] - k0["kcal"], 114) and near(k1["p"] - k0["p"], 23.4), (k0["kcal"], k1["kcal"], k1["p"]))
      check("Tout pris : la ligne devient petite « 💊 Compléments ✓ »", await n(".suline.sudone") == 1 and await n(".sucard") == 0 and "Compléments ✓" in await pg.locator(".suline").inner_text())

      # 5. détail : chaque case modifiable ; décocher la whey retire ses protéines
      await pg.click(".suline"); await pg.wait_for_timeout(100)
      check("détail ouvert : 3 cases cochées", await n(".sucard .suck[aria-checked=true]") == 3)
      await pg.click(".suck[data-v=whey]"); await pg.wait_for_timeout(100)
      k2 = await J(f"dayTotals('{T}')"); d = await J(f"day('{T}')")
      check("décocher la whey : entrée effacée, kcal et protéines revenus", not any(e.get("suppOf") for e in d["entries"]) and near(k2["kcal"], k0["kcal"]) and near(k2["p"], k0["p"]), k2)
      check("après décochage : « 2 sur 3 » et le bouton « Tout pris ✓ » revient", "2 sur 3" in await pg.locator(".sucard .suhead").inner_text() and await n(".sucard [data-act=suAll]") == 1)
      await pg.click("[data-act=suMult][data-m='0.5']"); await pg.wait_for_timeout(80)
      e = await J(f"day('{T}').entries.find(e => e.suppOf === 'whey')")
      check("½ dose : 15 g, 57 kcal, 11,7 g de protéines", e and e["g"] == 15 and near(e["n"]["kcal"], 57) and near(e["n"]["p"], 11.7), e and e["n"])
      await pg.click("[data-act=suMult][data-m='2']"); await pg.wait_for_timeout(80)
      e = await J(f"day('{T}').entries.filter(e => e.suppOf === 'whey')")
      check("×2 : 60 g, 228 kcal, 46,8 g (une seule entrée)", len(e) == 1 and e[0]["g"] == 60 and near(e[0]["n"]["kcal"], 228) and near(e[0]["n"]["p"], 46.8), e)
      check("×2 : bouton « ×2 » allumé, sous-texte « 60 g · +47 g prot. »", await n("[data-act=suMult][data-m='2'].on") == 1 and "60 g · +47 g prot." in await pg.locator(".suck[data-v=whey]").inner_text())
      await pg.click(".suck[data-v=creat]"); await pg.wait_for_timeout(80)
      check("décocher la créatine seule : les autres restent", await J(f"day('{T}').supp") == {"vitd": 1} and await n(".suck[data-v=whey][aria-checked=true]") == 1)
      check("la créatine compte 0 kcal", near((await J(f"dayTotals('{T}')"))["kcal"], k0["kcal"] + 228))

      # 6. hier oui, demain non ; dose de la whey réglable une fois pour toutes
      check("hier : la ligne existe (oubli à cocher)", isinstance(await J(f"suDay('{Y}')"), dict))
      check("demain : pas de ligne", await J(f"suDay('{D1}')") is None and await J(f"suTick('{D1}', 'creat', true)") is False)
      await A("suSave({ id: 'whey', dose: '25' })"); await A(f"suTick('{Y}', 'whey', true, 1)")
      check("dose réglée à 25 g : 1 dose = 25 g (95 kcal)", near(await J(f"day('{Y}').entries.find(e => e.suppOf === 'whey').n.kcal"), 95))
      await A("suSave({ id: 'whey', dose: 30 })")

      # 7. carte de fin de séance (page Séance)
      await A(f"raz(); go('workout')"); await pg.wait_for_timeout(100)
      check("pas de séance aujourd'hui : pas de carte créatine", await n(".sucreat") == 0)
      await A("seance(); go('workout')"); await pg.wait_for_timeout(100)
      check("séance terminée aujourd'hui, créatine pas cochée : carte « 💊 Créatine prise aujourd'hui ? »", await n(".sucreat") == 1 and "Créatine prise aujourd'hui ?" in await pg.locator(".sucreat").inner_text())
      check("carte : deux boutons « Oui ✓ » et « Plus tard »", await pg.locator(".sucreat button").all_inner_texts() == ["Oui ✓", "Plus tard"])
      await pg.click("[data-act=suCreatOk]"); await pg.wait_for_timeout(100)
      check("« Oui ✓ » coche la même case que le journal, la carte part", await J(f"day('{T}').supp") == {"creat": 1} and await n(".sucreat") == 0)
      await A("S.suOpen = null; go('today')"); await pg.click(".sucard .suhead"); await pg.wait_for_timeout(80)
      check("journal : la créatine y est cochée", await n(".suck[data-v=creat][aria-checked=true]") == 1 and await n(".suck[data-v=whey][aria-checked=false]") == 1)
      await pg.click(".suck[data-v=creat]"); await pg.wait_for_timeout(80)
      await A("go('workout')"); await pg.wait_for_timeout(80)
      check("créatine décochée dans le journal : la carte revient", await n(".sucreat") == 1)
      await pg.click("[data-act=suCreatLater]"); await pg.wait_for_timeout(80)
      check("« Plus tard » : la carte part pour aujourd'hui, rien n'est coché", await n(".sucreat") == 0 and not (await J(f"day('{T}').supp")).get("creat"))
      await A(f"Store.set('d-{T}', {{ entries: [], acts: [] }}); suSave({{ id: 'creat', remind: false }}); go('workout')")
      check("« Me le rappeler après la séance » éteint : pas de carte", await n(".sucreat") == 0 and await J("suCreatAsk()") is None)
      await A("suSave({ id: 'creat', remind: true }); suSetCfg(C => { C.on = false; }); go('workout')")
      check("suivi éteint : pas de carte", await n(".sucreat") == 0)
      await A("suSetCfg(C => { C.on = true; }); proSet(false); go('workout')")
      check("Pro éteint : pas de carte", await n(".sucreat") == 0)
      await A("proSet(true)")
      await A("Store.set('w-test1', { name: 'Push', start: Date.now() - 86400e3 - 3600e3, end: Date.now() - 86400e3, live: false, ex: [] }); go('workout')")
      check("séance hier seulement : pas de carte aujourd'hui", await n(".sucreat") == 0)

      # 8. copier un jour, favoris, récents : sans la whey cochée
      await A(f"raz(); Store.set('d-{Y}', {{ entries: [quickEntry('Pâtes', 400, 14, 75, 3, 'Déjeuner')], acts: [] }}); suTick('{Y}', 'whey', true, 1); suTick('{Y}', 'creat', true)")
      await A("go('today'); ACT.copyYesterday()"); await pg.wait_for_timeout(80)
      dT = await J(f"day('{T}')")
      check("« Copier hier » : les pâtes, ni la whey ni la créatine", [e["name"] for e in dT["entries"]] == ["Pâtes"] and not dT.get("supp"), [e["name"] for e in dT["entries"]])
      ci = await J(f"__nat.copyInfo('{Y}', '{T}')")
      check("iPhone, copier un jour : la whey n'est pas dans la liste", [x["name"] for x in ci["entries"]] == ["Pâtes"], ci["entries"])
      await J(f"__nat.copyGo('{Y}', '{D1}', [0, 1])")
      check("iPhone, copier : même avec son numéro, la whey n'est pas copiée", [e["name"] for e in (await J(f"day('{D1}')"))["entries"]] == ["Pâtes"])
      await J(f"__nat.favSave('{Y}', 'Test', null)")
      check("favori : sans la whey cochée", [e["name"] for e in (await J("Store.get('favs').items[0].entries"))] == ["Pâtes"])
      check("la whey cochée n'entre pas dans « Récents »", not any(f["name"] == "Whey" for f in await J("recentFoods()")))

      # 9. pont de l'iPhone : mêmes données que le web
      await A(f"raz(); Store.set('d-{T}', {{ entries: [], acts: [] }})")
      su = await J(f"__nat.day('{T}').su")
      check("iPhone : le journal reçoit la ligne (mêmes textes)", su and su["title"] == "Mes compléments" and su["allBtn"] == "Tout pris ✓" and su["doneTitle"] == "Compléments ✓" and su["n"] == 3, su)
      await J(f"__nat.suTick('{T}', 'whey', true, 2)")
      check("iPhone : cocher la whey ×2 = 60 g, 228 kcal", near(await J(f"dayTotals('{T}').kcal"), 228))
      await J(f"__nat.suAll('{T}')")
      su = await J(f"__nat.day('{T}').su")
      check("iPhone : « Tout pris » garde la whey ×2 et coche le reste", su["all"] and [x["done"] for x in su["items"]] == [True, True, True] and near(await J(f"dayTotals('{T}').kcal"), 228))
      await J(f"__nat.suTick('{T}', 'whey', false)")
      check("iPhone : décocher la whey la retire", near(await J(f"dayTotals('{T}').kcal"), 0) and not (await J(f"__nat.day('{T}').su"))["all"])
      st = await J("__nat.suState()")
      check("iPhone : réglages (pro, suivi, liste, exemples restants)", st["pro"] and st["on"] and [x["name"] for x in st["list"]] == ["Créatine", "Whey", "Vitamine D"] and [x["kind"] for x in st["ex"]] == ["omega3", "magn", "multi"], st)
      await J("__nat.suSave({ add: 'autre', name: 'Zinc' })")
      check("iPhone : « Autre » ajoute un complément à son nom (case du jour)", (await J("suCfg().list"))[-1]["name"] == "Zinc" and (await J("suCfg().list"))[-1]["kind"] == "autre")
      zid = (await J("suCfg().list"))[-1]["id"]
      await J(f"__nat.suSave({{ del: '{zid}' }})")
      check("iPhone : retirer un complément", len(await J("suCfg().list")) == 3)
      await A(f"Store.set('d-{T}', {{ entries: [], acts: [] }}); seance()")
      vmC = await J("window.__mb && __mb.vm ? __mb.vm().creat : suCreatAsk()")
      check("iPhone : la page Séance reçoit la carte créatine", vmC and vmC["title"] == "💊 Créatine prise aujourd'hui ?", vmC)
      await J("__nat.suCreat('ok')")
      check("iPhone : « Oui ✓ » coche la case du journal", await J(f"day('{T}').supp") == {"creat": 1} and await J("suCreatAsk()") is None)
      await J(f"__nat.suSave({{ on: false }})")
      check("iPhone : suivi éteint = rien dans le journal", await J(f"__nat.day('{T}').su") is None)
      await J("__nat.suSave({ on: true })")

      # 9 bis. noms en majuscules gardés (relecture du 19/12) : « BCAA » ne devient pas « bCAA » ; les autres en minuscule après le 1er
      await J("__nat.suSave({ add: 'autre', name: 'BCAA' })"); await J("__nat.suSave({ add: 'autre', name: 'Zinc' })")
      nm = await J(f"suDay('{T}').names")
      check("noms : « Créatine, whey, vitamine D, BCAA, zinc » (sigle gardé en majuscules)", nm == "Créatine, whey, vitamine D, BCAA, zinc", nm)
      for it in (await J("suCfg().list"))[3:]: await J(f"__nat.suSave({{ del: '{it['id']}' }})")
      check("noms : retour à 3 compléments", len(await J("suCfg().list")) == 3)

      # 10. captures
      if SH:
        os.makedirs(SH, exist_ok=True)
        await A(f"raz(); Store.set('d-{T}', {{ entries: [quickEntry('Flocons d\\'avoine', 225, 8, 36, 4, 'Petit-déj')], acts: [] }}); S.suOpen = null")
        for mode in ["clair", "sombre"]:
          await pg.evaluate(f"document.documentElement.classList.toggle('dark', {'true' if mode == 'sombre' else 'false'})")
          await A(f"Store.set('d-{T}', {{ entries: [quickEntry('Flocons d\\'avoine', 225, 8, 36, 4, 'Petit-déj')], acts: [] }}); S.suOpen = null; go('today')"); await pg.wait_for_timeout(150)
          await pg.evaluate("document.querySelector('.sucard').scrollIntoView({block:'center'})"); await pg.screenshot(path=f"{SH}/web-{mode}-1-journal-ligne.png")
          await pg.click(".sucard .suhead"); await pg.wait_for_timeout(80); await pg.click(".suck[data-v=creat]"); await pg.wait_for_timeout(80)
          await pg.evaluate("document.querySelector('.sucard').scrollIntoView({block:'center'})"); await pg.screenshot(path=f"{SH}/web-{mode}-2-journal-detail.png")
          await pg.click(".sucard [data-act=suAll]"); await pg.wait_for_timeout(80); await A("$$('.toast').forEach(x => x.remove())")
          await pg.evaluate("document.querySelector('.suline').scrollIntoView({block:'center'})"); await pg.screenshot(path=f"{SH}/web-{mode}-3-journal-tout-pris.png")
          await A("S.suEdit = 'creat'; go('profilnut')"); await pg.wait_for_timeout(100)
          await pg.evaluate("document.querySelector('.sucfg').scrollIntoView({block:'start'})"); await pg.screenshot(path=f"{SH}/web-{mode}-4-profil-complements.png")
          await A(f"Store.set('d-{T}', {{ entries: [], acts: [] }}); seance(); go('workout')"); await pg.wait_for_timeout(150)
          await pg.screenshot(path=f"{SH}/web-{mode}-5-seance-carte-creatine.png")
          await A("go('profile')"); await pg.wait_for_timeout(100)
          await pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); await pg.wait_for_timeout(80); await pg.screenshot(path=f"{SH}/web-{mode}-6-profil-pro-essai.png")
        await pg.evaluate("document.documentElement.classList.remove('dark')")

      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally:
    if srv: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)")
  for x in RES["bad"]: print("  -", x)

asyncio.run(main())
