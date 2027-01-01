# « Modifier la séance en cours » (livraison 4 du bloc Exercices, 30/11).
# Partie module : dev/src/seanceedit.js dans Node, mêmes cas que l'app iPhone (mobile/src/data/seance-edit.cases.json).
# Partie moteur et partie écran : l'app web (Playwright), après build.py --local.
# Lancer depuis dev/ : python3 testmodifier.py [module] [moteur] [ecran]   (sans argument : tout)
import asyncio, json, os, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__))
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

def module_part():
  path = os.path.join(D, "src", "seanceedit.js")
  if not os.path.exists(path): check("seanceedit.js existe", False); return
  cases = json.load(open(os.path.join(D, "..", "mobile", "src", "data", "seance-edit.cases.json"), encoding="utf-8"))
  js = open(path, encoding="utf-8").read() + "\nconst C = " + json.dumps(cases) + """;
console.log(JSON.stringify({ visible: C.visible.map(c => visibleIdx(c.ex)), order: C.order.map(c => orderAfterMove(c.ex, c.from, c.to)),
  remove: C.remove.map(c => removeInfo(c.e)), text: C.text.map(c => removeText(c.name, c.n)) }));"""
  r = subprocess.run([NODE, "-"], input=js, capture_output=True, text=True, encoding="utf-8")
  if r.returncode: print(r.stderr[-800:]); check("seanceedit.js se charge dans Node", False); return
  o = json.loads(r.stdout)
  for c, got in zip(cases["visible"], o["visible"]): check(c["why"], got == c["got"], got)
  for c, got in zip(cases["order"], o["order"]): check(c["why"], got == c["got"], got)
  for c, got in zip(cases["remove"], o["remove"]): check(c["why"], got == c["got"], got)
  for c, got in zip(cases["text"], o["text"]): check(f"texte de confirmation ({c['n']} série)", got == {"title": c["title"], "msg": c["msg"]}, got)

PORT = int(os.environ.get("PORT", "8821")); SH = f"{D}/shots/modifier/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
# séance « Bras » commencée ; deux séries sur un exercice (helper de test, comme un « Valider »)
START = "(() => { Store.set('profile', Object.assign({}, Store.get('profile', {}), { weight: 80, increment: 2.5 })); ACT.startW({ dataset: { v: 'Bras' } }); return liveWorkout().ex.length; })()"
def LOG(i, n=2): return f"updW(w => {{ for (let k = 0; k < {n}; k++) w.ex[{i}].sets.push({{ w: 10, r: 8, rir: 1, wu: false, t: Date.now() }}); }})"

async def web_parts(parts):
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR"); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
        except Exception as e: return f"ERREUR {str(e)[:160]}"
      async def fresh():
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
        return await J(START)
      if "moteur" in parts: await engine_part(J, fresh)
      if "ecran" in parts and "screen_part" in globals(): await screen_part(J, pg, fresh, errs)
      if "moteur" in parts: await review_engine(J, fresh)
      if "ecran" in parts: await review_screen(J, pg, fresh)
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

async def engine_part(J, fresh):
  n = await fresh()
  check("séance « Bras » commencée avec au moins 4 exercices", isinstance(n, int) and n >= 4, n)
  ids = await J("liveWorkout().ex.map(e => e.id)")
  await J("(S.draft = { 1: { w: 5, r: 5 } }, 0)")
  ok = await J(f"setLiveOrder([1, 0, {', '.join(str(k) for k in range(2, n))}])")
  check("ordre : permutation appliquée", ok is True and await J("liveWorkout().ex.map(e => e.id)") == [ids[1], ids[0]] + ids[2:], ok)
  check("ordre : brouillons kg / reps remis à zéro", await J("Object.keys(S.draft).length") == 0)
  before = await J("liveWorkout().ex.map(e => e.id)")
  bad = await J(f"[setLiveOrder([0, 0, {', '.join(str(k) for k in range(2, n))}]), setLiveOrder([0, 1]), setLiveOrder('x')]")
  check("ordre : une fausse permutation est refusée", bad == [False, False, False] and await J("liveWorkout().ex.map(e => e.id)") == before, bad)
  # retrait sans série : il quitte la séance
  gone = before[n - 1]
  r = await J(f"removeExLive({n - 1})")
  check("retrait sans série : il quitte la séance", r == {"kind": "drop"} and await J("liveWorkout().ex.map(e => e.id)") == before[:-1], r)
  # retrait avec 2 séries : caché, séries gardées
  await J(LOG(1)); hid = before[1]
  r = await J("removeExLive(1)")
  e1 = await J("liveWorkout().ex[1]")
  check("retrait avec 2 séries : caché, séries gardées", r == {"kind": "hide"} and e1.get("hidden") is True and len(e1.get("sets", [])) == 2, e1)
  # terminé : refusé
  await J("updW(w => { w.ex[0].done = true; })")
  check("retrait d'un exercice terminé : refusé", await J("removeExLive(0)") is None and await J("liveWorkout().ex.length") == n - 1)
  check("retrait d'une place qui n'existe pas : refusé", await J("removeExLive(99)") is None)
  # chrono : arrêté si on retire son exercice ; jamais sur un caché
  await J(LOG(2, 1)); c2 = before[2]
  await J(f"(S.chrono = {{ i: 2, exId: '{c2}', wid: liveWorkout()._id, t0: Date.now() - 5000, goal: 0 }}, 0)")
  await J("removeExLive(2)")
  check("chrono de l'exercice retiré : arrêté, rien noté", await J("S.chrono") is None and await J("liveWorkout().ex[2].sets.length") == 1)
  await J(f"(S.chrono = {{ i: 2, exId: '{c2}', wid: liveWorkout()._id, t0: Date.now(), goal: 0 }}, 0)")
  check("chrono : un exercice caché n'est jamais visé", await J("chronoIdx(liveWorkout())") == -1)
  await J("(S.chrono = null, 0)")
  # ré-ajouter un exercice retiré avec des séries : la même entrée revient à la fin, pas de doublon
  k = await J(f"addExToLive('{hid}')")
  ex = await J("liveWorkout().ex")
  back = ex[-1] if isinstance(ex, list) else {}
  check("ré-ajout d'un exercice caché : même entrée, à la fin, séries gardées", k == len(ex) - 1 and back.get("id") == hid and not back.get("hidden") and len(back.get("sets", [])) == 2, back)
  check("ré-ajout : pas de doublon", [e["id"] for e in ex].count(hid) == 1, [e["id"] for e in ex])
  # fin de séance : les cachés avec séries sont enregistrés, sans « hidden »
  wid = await J("liveWorkout()._id")
  await J("ACT.finishW()")
  saved = await J(f"Store.get('{wid}')")
  sx = {e["id"]: e for e in saved.get("ex", [])} if isinstance(saved, dict) else {}
  check("fin : l'exercice caché est enregistré avec sa série", c2 in sx and len(sx[c2]["sets"]) == 1, list(sx))
  check("fin : plus aucun « hidden » dans la séance enregistrée", all("hidden" not in e for e in saved.get("ex", [])), saved.get("ex") if isinstance(saved, dict) else saved)
  check("fin : l'exercice sans série retiré n'y est pas", gone not in sx)

# écran de séance du 17/12 (pareil que l'iPhone, seancetab.js) : un bloc .svblk par exercice (nom dans .svname ; exercice fini replié sur une ligne :
# « ✓ Nom ») au lieu des cartes .card / h3 ; « Modifier » (à côté du titre) est devenu « Réorganiser » dans le menu ⋯ de chaque exercice (inventaire V168 / V171)
CARDS = "[...document.querySelectorAll('#app .svblk')].map(c => (c.querySelector('.svname') || c.querySelector('b')).textContent.replace(/^✓\\s*/, '').trim())"
async def open_edit(pg):
  await pg.locator("#app .svdots").first.click(); await pg.wait_for_timeout(200)
  await pg.click("#sheet [data-act=pdMore]"); await pg.wait_for_timeout(200)  # lot 4 : dans « Ordre, repos, superset »
  await pg.click("#sheet [data-act=editW]")
NAMES = "liveWorkout().ex.filter(e => !e.hidden).map(e => getEx(e.id).name)"

async def drag(pg, frm, to):
  hs = await pg.query_selector_all(".sheet .edith"); rows = await pg.query_selector_all(".sheet .editrow")
  h = await hs[frm].bounding_box(); t = await rows[to].bounding_box()
  x, y = h["x"] + h["width"] / 2, h["y"] + h["height"] / 2; ty = t["y"] + t["height"] * (0.3 if to < frm else 0.7)
  await pg.mouse.move(x, y); await pg.mouse.down()
  for k in range(1, 11): await pg.mouse.move(x, y + (ty - y) * k / 10); await pg.wait_for_timeout(20)
  await pg.mouse.up(); await pg.wait_for_timeout(250)

async def screen_part(J, pg, fresh, errs):
  await fresh(); await J("(S.tab = 'workout', render(), 0)"); await pg.wait_for_timeout(200)
  nvis = await J("liveWorkout().ex.filter(e => !e.hidden).length")
  check("« Modifier » (devenu « Réorganiser ») dans le menu ⋯ de chaque exercice en séance", await pg.locator("#app .svdots").count() == nvis and nvis >= 4 and await J("(ACT.svExMenu({ dataset: { i: '0' } }), ACT.pdMore({ dataset: { i: '0' } }), [...document.querySelectorAll('#sheet [data-act=editW]')].map(b => b.textContent.trim()))") == ["Réorganiser"], nvis)
  await J("(closeSheet(), 0)")
  check("les cartes n'ont aucun bouton en plus", await J("document.querySelectorAll('#app .svblk [data-act^=edit], #app .svblk .edith').length") == 0 and await J("document.querySelectorAll('#app .svblk').length") == nvis)
  await J("updW(w => { w.ex[0].sets.push({ w: 10, r: 8, rir: 1, wu: false, t: Date.now() }); w.ex[0].done = true; })")
  ids = await J("liveWorkout().ex.map(e => e.id)")
  await J("(closeSheet(), 0)"); await open_edit(pg); await pg.wait_for_timeout(250)  # « Choisis ta langue » revient après localStorage.clear() et couvrait le bouton
  rows = await pg.locator(".sheet .editrow").count()
  check("la liste montre tous les exercices", rows == len(ids), rows)
  check("terminé : ✓ sans « − »", await pg.locator(".sheet .editrow").nth(0).locator(".editrm").count() == 0 and "✓" in (await pg.locator(".sheet .editrow").nth(0).inner_text()))
  check("les autres ont « − » et ≡", await pg.locator(".sheet .editrow").nth(1).locator(".editrm").count() == 1 and await pg.locator(".sheet .edith").count() == len(ids))
  check("note sous la liste", "Glisse ≡ pour changer l'ordre" in (await pg.inner_text(".sheet")))
  await pg.screenshot(path=SH + "liste.png")
  await drag(pg, 3, 1)
  got = await J("liveWorkout().ex.map(e => e.id)")
  check("glisser la 4e ligne en 2e : nouvel ordre", got == [ids[0], ids[3], ids[1], ids[2]] + ids[4:], got)
  check("la liste suit le nouvel ordre", (await pg.locator(".sheet .editrow").nth(1).inner_text()).find(await J(f"getEx('{ids[3]}').name")) >= 0)
  await drag(pg, 1, 1)
  check("lâchée à sa place : rien ne bouge", await J("liveWorkout().ex.map(e => e.id)") == got)
  await pg.click(".sheet [data-act=closeSheet]"); await pg.wait_for_timeout(200)
  check("« OK » ferme la liste", await J("S.sheet") is None)
  check("les cartes suivent le nouvel ordre", await J(CARDS) == await J(NAMES), await J(CARDS))
  # « − » avec 2 séries : confirmation, puis carte cachée, séries gardées
  await J(LOG(2)); name2 = await J("getEx(liveWorkout().ex[2].id).name")
  await open_edit(pg); await pg.wait_for_timeout(200)
  await pg.locator(".sheet .editrow").nth(2).locator(".editrm").click(); await pg.wait_for_timeout(200)
  txt = await pg.inner_text(".sheet")
  check("confirmation : « Retirer … ? Tes 2 séries faites restent notées. »", f"Retirer {name2} ?" in txt and "Tes 2 séries faites restent notées." in txt, txt[:120])
  await pg.screenshot(path=SH + "confirmation.png")
  await pg.click(".sheet [data-act=editRmNo]"); await pg.wait_for_timeout(200)
  check("« Annuler » : rien n'est retiré, retour à la liste", await pg.locator(".sheet .editrow").count() == len(ids) and await J("!!liveWorkout().ex[2].hidden") is False)
  await pg.locator(".sheet .editrow").nth(2).locator(".editrm").click(); await pg.wait_for_timeout(150)
  await pg.click(".sheet [data-act=editRmOk]"); await pg.wait_for_timeout(250)
  check("« Retirer » avec séries : caché, séries gardées", await J("[liveWorkout().ex[2].hidden, liveWorkout().ex[2].sets.length]") == [True, 2])
  check("la liste n'a plus cette ligne", await pg.locator(".sheet .editrow").count() == len(ids) - 1)
  # « − » sans série : il quitte la séance
  last = await J("liveWorkout().ex.length - 1")
  await pg.locator(".sheet .editrow").last.locator(".editrm").click(); await pg.wait_for_timeout(150)
  t2 = await pg.inner_text(".sheet")
  check("confirmation sans série : pas de message sur les séries", "restent notées" not in t2 and "reste notée" not in t2 and "Retirer " in t2)
  await pg.click(".sheet [data-act=editRmOk]"); await pg.wait_for_timeout(250)
  check("« Retirer » sans série : il quitte la séance", await J("liveWorkout().ex.length") == last)
  await J("(localStorage.setItem('muscu_theme', 'sombre'), applyTheme(), render(), 0)"); await pg.wait_for_timeout(250)
  check("mode sombre actif pour la capture", await J("isDark()") is True)
  await pg.wait_for_timeout(2600); await pg.screenshot(path=SH + "liste_sombre.png")
  await J("(localStorage.setItem('muscu_theme', 'clair'), applyTheme(), render(), 0)")
  await pg.click(".sheet [data-act=closeSheet]"); await pg.wait_for_timeout(200)
  check("la carte retirée n'est plus dans la séance", await J(CARDS) == await J(NAMES) and name2 not in await J(CARDS), await J(CARDS))
  await pg.screenshot(path=SH + "seance_apres.png", full_page=True)
  # « + Ajouter un exercice » de la liste
  await open_edit(pg); await pg.wait_for_timeout(200)
  await pg.click(".sheet [data-act=editAdd]"); await pg.wait_for_timeout(300)
  check("« + » ouvre « Ajouter un exercice »", "Ajouter un exercice" in (await pg.inner_text(".sheet")))
  await J("(closeSheet(), 0)")
  # fiche : « Retirer » passe par la même confirmation ; « ↑ Monter » saute les cachés
  k = await J("liveWorkout().ex.findIndex((e, i) => i > 0 && !e.hidden && !e.done)")
  await J(LOG(k, 1)); await J(f"ACT.exDrop({{ dataset: {{ i: '{k}' }} }})"); await pg.wait_for_timeout(200)
  check("fiche « Retirer » : même confirmation", "Ta série faite reste notée." in (await pg.inner_text(".sheet")))
  await pg.click(".sheet [data-act=editRmNo]"); await pg.wait_for_timeout(150)
  check("fiche « Annuler » : rien n'est retiré, fiche fermée", await J(f"!!liveWorkout().ex[{k}] && !liveWorkout().ex[{k}].hidden") and await J("S.sheet") is None)
  ex = await J("liveWorkout().ex.map(e => [e.id, !!e.hidden])")
  hi = next((i for i, (_, h) in enumerate(ex) if h), None); up = (hi + 1) if hi is not None and hi + 1 < len(ex) and not ex[hi + 1][1] else None
  if up is not None:
    await J(f"ACT.exUp({{ dataset: {{ i: '{up}' }} }})")
    after = await J("liveWorkout().ex.map(e => e.id)")
    check("« ↑ Monter » saute l'exercice caché", after[up - 2] == ex[up][0] and after[up] == ex[up - 2][0], after)
  else: check("« ↑ Monter » : séance de test avec un caché suivi d'un visible", False, ex)
  # fin : l'exercice retiré avec séries est enregistré
  wid = await J("liveWorkout()._id"); await J("ACT.finishW()")
  saved = await J(f"Store.get('{wid}').ex.map(e => [getEx(e.id).name, e.sets.length, 'hidden' in e])")
  check("fin : l'exercice retiré est enregistré avec ses 2 séries", [name2, 2, False] in saved, saved)
  await J("(S.tab = 'workout', render(), 0)")
  check("« Modifier » (devenu « Réorganiser ») n'est plus là hors séance", await pg.locator("#app [data-act=editW]").count() == 0 and await pg.locator("#app .svdots").count() == 0 and await J("!liveWorkout()"))

# relecture finale (30/11) : correction de série ouverte, Salle 3D, glisser pendant un rafraîchissement
async def review_engine(J, fresh):
  n = await fresh(); await J(LOG(1, 1)); await J(LOG(3, 1))
  ED = "(S.editSet = { i: 1, j: 0, d: { w: 12, r: 10, rir: 1 } }, 0)"
  await J(ED); await J(f"setLiveOrder([0, 3, 2, 1, {', '.join(str(k) for k in range(4, n))}])")
  check("correction ouverte fermée après un déplacement (sinon elle écrase la série d'un autre exercice)", await J("S.editSet") is None)
  await J(ED); await J("ACT.exUp({ dataset: { i: '2' } })")
  check("correction ouverte fermée après « ↑ Monter »", await J("S.editSet") is None)
  await J(LOG(4, 2)); x = await J("liveWorkout().ex[4].id")
  await J(ED); await J("removeExLive(4)")
  check("correction ouverte fermée après un retrait", await J("S.editSet") is None)
  # Salle 3D : choisir la machine d'un exercice retiré le fait revenir (même entrée, séries gardées), pas une série invisible
  await J(f"ACT.gymPickEx({{ dataset: {{ v: '{x}' }} }})")
  ex = await J(f"liveWorkout().ex.filter(e => e.id === '{x}').map(e => [!!e.hidden, e.sets.length])")
  check("Salle 3D : l'exercice retiré revient visible, avec ses séries, sans doublon", ex == [[False, 2]], ex)
  html = await J(f"gymExSheet('{x}')()")
  check("Salle 3D : sa fiche s'ouvre sur la bonne carte", isinstance(html, str) and len(html) > 50 and await J(f"getEx('{x}').name") in html)
  await J(f"(updW(w => {{ w.ex.find(e => e.id === '{x}').hidden = true; }}), 0)")
  check("Salle 3D : un exercice caché n'a pas de carte", await J(f"gymExSheet('{x}')()") == "")
  await J("(closeSheet(), 0)")

async def review_screen(J, pg, fresh):
  await fresh(); await J("(S.tab = 'workout', render(), 0)")
  ids = await J("liveWorkout().ex.map(e => e.id)")
  await J("(closeSheet(), 0)"); await open_edit(pg); await pg.wait_for_timeout(250)  # « Choisis ta langue » revient après localStorage.clear() et couvrait le bouton
  hs = await pg.query_selector_all(".sheet .edith"); rows = await pg.query_selector_all(".sheet .editrow")
  h = await hs[3].bounding_box(); t = await rows[1].bounding_box()
  x, y = h["x"] + h["width"] / 2, h["y"] + h["height"] / 2; ty = t["y"] + t["height"] * 0.3
  await pg.mouse.move(x, y); await pg.mouse.down()
  for k in range(1, 6): await pg.mouse.move(x, y + (ty - y) * k / 10); await pg.wait_for_timeout(20)
  await J("(Store.set('rafraichi', Date.now()), 0)")  # comme la synchro qui arrive pendant le geste : l'écran est redessiné
  for k in range(6, 11): await pg.mouse.move(x, y + (ty - y) * k / 10); await pg.wait_for_timeout(20)
  await pg.mouse.up(); await pg.wait_for_timeout(250)
  got = await J("liveWorkout().ex.map(e => e.id)")
  check("glisser pendant un rafraîchissement de l'écran : le nouvel ordre est bien gardé", got == [ids[0], ids[3], ids[1], ids[2]] + ids[4:], got)
  await J("(closeSheet(), 0)")

if __name__ == "__main__":
  parts = sys.argv[1:] or ["module", "moteur", "ecran"]
  if "module" in parts: module_part()
  if "moteur" in parts or "ecran" in parts: asyncio.run(web_parts(parts))
  print(f"{RES['ok']} OK, {len(RES['bad'])} échecs", RES["bad"][:6])
  sys.exit(1 if RES["bad"] else 0)
