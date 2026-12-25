# Le frigo (25/12) : écrans, gestes, dates, placard, courses à ranger, restes, activation, liens avec le journal et les courses.
# Marche à n'importe quelle date et heure (dates relatives ; l'heure n'est figée que là où le texte en dépend).
# Lancer depuis dev/ après build.py --local : python3 testfrigo.py   (PORT=8803 par défaut ; SHOTS=1 refait les captures)
import asyncio, json, subprocess, os, sys, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8803"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}; ONLY = [x for x in os.environ.get("ONLY", "").split(",") if x]
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" and not cond else ""), flush=True)
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# repères de conservation de remplacement : le test ne dépend pas des vraies durées (conservation.js a son propre test)
CS = """window.csProp = (n, o) => { o = o || {}; const c = o.cat || guessCat(n), z = o.zone || 'frigo';
  let d = z === 'congel' ? (c === 'viande' ? 120 : 240) : z === 'placard' ? (c === 'fruit' ? 5 : 365) : ({ viande: 2, poisson: 2, legume: 5, laitier: 20, oeufs: 28, fruit: 7 })[c] ?? null;
  if (/plat cuisin/i.test(n)) d = 3; if (o.opened && d != null) d = Math.min(d, 3);
  return { days: d, kind: csKind(n, c, z), src: 'test', approx: true }; };
window.csKind = (n, c, z) => z === 'congel' || z === 'placard' ? 'ddm' : 'dlc';
window.csStaple = (n, c) => ['feculent', 'sauce'].includes(c || guessCat(n)) || /huile|thon/.test(n);
window.csZone = (n, c) => { c = c || guessCat(n); return c === 'surgele' ? 'congel' : csStaple(n, c) || /banane/i.test(n) ? 'placard' : 'frigo'; };
window.csWords = p => ({ US: { dlc: 'use by', ddm: 'best by' }, ES: { dlc: 'consumir antes de', ddm: 'consumir preferentemente antes de' } })[p] || { dlc: "à consommer jusqu'au", ddm: 'de préférence avant' }; 0"""
SECTIONS = []
def section(f): SECTIONS.append(f); return f
class T:  # une page de l'app et ses raccourcis
  def __init__(s, pg, errs): s.pg = pg; s.errs = errs
  async def J(s, x):
    try: return json.loads(await s.pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
    except Exception as e: return f"ERREUR {str(e)[:200]}"
  async def A(s, x, ms=120): await s.pg.evaluate(f"(() => {{ {x}; }})()"); await s.pg.wait_for_timeout(ms)
  async def txt(s, sel="#app"): return (await s.pg.inner_text(sel)).replace("\u202f", " ").replace("\u00a0", " ") if await s.pg.locator(sel).count() else ""
  async def click(s, sel, ms=180): await s.pg.click(sel, timeout=4000); await s.pg.wait_for_timeout(ms)
  async def n(s, sel): return await s.pg.locator(sel).count()
  async def reset(s, items=None, docs=None, on=True, go=True):  # données neuves, onglet Frigo ouvert
    await s.pg.evaluate("localStorage.clear()"); await s.pg.reload(); await s.pg.wait_for_timeout(350); await s.pg.evaluate(CS)
    d = dict(docs or {})
    if items is not None: d["fridge"] = {"items": items}
    if on and "fridgecfg" not in d: d["fridgecfg"] = {"on": True, "look": True, "tour": True, "hint": 9}
    await s.pg.evaluate("d => { const R = v => typeof v === 'string' && /^@-?\\d+$/.test(v) ? addDays(todayKey(), +v.slice(1)) : Array.isArray(v) ? v.map(R) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [/^@-?\\d+$/.test(k) ? R(k) : k, R(x)])) : v; Object.entries(d).forEach(([k, v]) => Store.set(k, R(v))); }", d)
    if go: await s.go()
  async def go(s, sub="frigo"): await s.A(f"closeSheet(); ACT.tab({{ dataset: {{ v: 'fridge', sub: '{sub}' }} }})", 250)
  async def swipe(s, sel, dx, steps=8, dy=0, up=True):  # doigt (pointer events tactiles) sur une ligne
    b = await s.pg.locator(sel).first.bounding_box(); x, y = b["x"] + b["width"] / 2 + (-dx / 3), b["y"] + b["height"] / 2
    await s.pg.mouse.move(x, y); await s.pg.mouse.down()
    for i in range(1, steps + 1): await s.pg.mouse.move(x + dx * i / steps, y + dy * i / steps)
    if up: await s.pg.mouse.up(); await s.pg.wait_for_timeout(420)
  async def item(s, name): return await s.J(f"(fridgeDoc().items || []).find(i => i.name === {json.dumps(name, ensure_ascii=False)}) || null")
P = lambda k, p, c, f: {"kcal": k, "p": p, "c": c, "f": f, "fib": 0, "sugar": 0, "satfat": 0, "salt": 0}
BASE = [
  {"id": "ep", "name": "épinards frais", "qty": 200, "unit": "g", "zone": "frigo", "cat": "legume", "exp": "@0", "per100": P(23, 3, 1, 0)},
  {"id": "po", "name": "blanc de poulet", "qty": 600, "unit": "g", "zone": "frigo", "cat": "viande", "exp": "@1", "per100": P(110, 23, 0, 2)},
  {"id": "ya", "name": "yaourt grec", "qty": 3, "unit": "pc", "gPerPc": 125, "zone": "frigo", "cat": "laitier", "exp": "@2", "per100": P(95, 9, 4, 5)},
  {"id": "oe", "name": "œufs", "qty": 10, "unit": "pc", "gPerPc": 60, "zone": "frigo", "cat": "oeufs", "exp": "@12", "per100": P(140, 12, 1, 10)},
  {"id": "em", "name": "emmental râpé", "qty": 200, "unit": "g", "zone": "frigo", "cat": "fromage"},
  {"id": "ri", "name": "riz basmati", "qty": 1500, "unit": "g", "zone": "placard", "cat": "feculent"},
  {"id": "ba", "name": "bananes", "qty": 4, "unit": "pc", "gPerPc": 120, "zone": "placard", "cat": "fruit", "exp": "@4"},
  {"id": "ha", "name": "haricots verts surgelés", "qty": 1000, "unit": "g", "zone": "congel", "cat": "surgele", "exp": "@120"}]
R1 = {"items": [{"id": "r1", "name": "Poulet riz épinards", "portions": 2, "ings": [{"name": "blanc de poulet", "g": 300, "per100": P(110, 23, 0, 2)}, {"name": "riz basmati", "g": 150, "per100": P(350, 8, 78, 1)}, {"name": "épinards frais", "g": 150, "per100": P(23, 3, 1, 0)}]}]}

@section
async def ecran_frigo(t):
  await t.reset(BASE, {"recipes": R1}); x = await t.txt()
  check("écran 1 : titre, 3 onglets avec le nombre de produits", "Mon frigo" in x and [" ".join(a.split()) for a in await t.pg.locator(".fgseg button").all_inner_texts()] == ["Frigo 5", "Congélo 1", "Placard 2"], await t.pg.locator(".fgseg button").all_inner_texts())
  s = await t.txt(".czsoon"); check("« À finir vite » : 3 produits de 3 jours ou moins, le plus pressé d'abord", "À finir vite" in s and s.index("pinards") < s.index("lanc de poulet") < s.index("aourt grec") and "ufs" not in s, s)
  pills = await t.J("[...document.querySelectorAll('.czsoon .fgpill')].map(e => [e.textContent.trim(), e.className.replace('fgpill', '').trim()])")
  check("pastilles : rouge aujourd'hui, orange demain, jaune 2 j", pills == [["aujourd'hui", "red"], ["demain", "org"], ["2 j", "yel"]], pills)
  r = await t.txt(".fgrest"); check("« Le reste » trié par date, sans date en dernier avec une pastille grise", r.index("ufs") < r.index("mmental") and "sans date" in r and await t.n(".fgrest .fgpill.gry") == 1, r)
  check("vert après 3 jours", await t.J("document.querySelector('.fgrest .fgpill').className") == "fgpill grn")
  check("plus de bouton « Manger » ni de 3D sur l'écran", "Manger" not in x and await t.n("#scene3d") == 0)
  check("un seul gros bouton « Ajouter »", await t.n("#app button.fgadd") == 1 and "Ajouter" in await t.txt(".fgadd"))
  b = await t.txt(".czsoon [data-act=fgRecipe]"); check("« Une recette avec ces N · X kcal » : la recette qui les utilise", "Une recette avec ces 2" in b and "445 kcal" in b, b)
  await t.click(".fgseg [data-v=placard]"); x = await t.txt(); check("onglet Placard : riz et bananes, pas les œufs", "iz basmati" in x and "ananes" in x and "ufs" not in x)
  await t.click("[data-act=fgFind]"); await t.pg.fill("#fgq", "hari"); await t.pg.wait_for_timeout(120)
  x = await t.txt("#fgres"); check("chercher : trouve dans tous les endroits", "aricots verts" in x and "bananes" not in x and "Congélo" in x, x)
  await t.pg.fill("#fgq", "zzz"); check("chercher sans résultat : on le dit et on propose d'ajouter", "zzz" in await t.txt("#fgres") and await t.n("#fgres [data-act=fridgeAddOpen]") == 1)
  await t.A("document.activeElement.blur(); ACT.fgFind()"); await t.click("[data-act=fg3d]", 500)
  check("« Voir en 3D » : la scène ne se charge qu'à l'ouverture, avec retour", await t.n("#scene3d canvas") == 1 and await t.n(".fgback") == 1)
  await t.click(".fgback"); check("retour : plus de 3D", await t.n("#scene3d") == 0 and "Mon frigo" in await t.txt())
  small = await t.J("[...document.querySelectorAll('.fgv button, .fgv [data-act]')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible').map(e => [e.textContent.trim().slice(0, 20), Math.round(e.getBoundingClientRect().height)]).filter(e => e[1] < 44)")
  check("cibles tactiles de 44 px ou plus", small == [], small)

@section
async def rappel_gestes(t):
  await t.reset(BASE, {"fridgecfg": {"on": True, "look": True, "tour": True}}, go=False); seen = []
  for i in range(5): await t.go(); seen.append("congeler" in await t.txt(".fghint")); await t.go("courses")
  check("ligne des gestes : les 3 premières fois seulement", seen == [True, True, True, False, False], seen)

@section
async def glisser(t):
  await t.reset(BASE); row = ".fgrow[data-fgid=po]"
  await t.swipe(row + " .fgfront", -120); check("glisser ← : ligne ouverte, Mangé et Jeté visibles", await t.J(f"document.querySelector('{row}').className") == "fgrow openl" and (await t.item("blanc de poulet"))["qty"] == 600, await t.J(f"document.querySelector('{row}').className"))
  await t.A("render()"); check("l'écran se redessine : la ligne reste ouverte", await t.n(row + ".openl") == 1)
  await t.click(row + " [data-act=fgTrash]"); L = await t.J("fgLogItems()[0]")
  check("🗑 Jeté : retiré, jamais au journal, noté « jeté »", await t.item("blanc de poulet") is None and await t.J("(day(todayKey()).entries || []).length") == 0 and L["act"] == "jete" and L["g"] == 600, L)
  check("barre : pas de « Noter au journal » pour un produit jeté", await t.n("#fgbar [data-act=fgNote]") == 0 and await t.n("#fgbar [data-act=fgUndo]") == 1)
  await t.click("#fgbar [data-act=fgUndo]"); p = await t.item("blanc de poulet"); check("Annuler : produit revenu tel quel, historique aussi", p and p["qty"] == 600 and p["id"] == "po" and await t.J("fgLogItems().length") == 0, p)
  await t.swipe(row + " .fgfront", -30); check("petit geste relâché : la ligne revient, rien ne change", await t.J(f"document.querySelector('{row}').className") == "fgrow" and (await t.item("blanc de poulet"))["qty"] == 600)
  await t.swipe(row + " .fgfront", -300, 12); check("glisser jusqu'au bout = tout mangé, en un geste", await t.item("blanc de poulet") is None and (await t.J("fgLogItems()[0]"))["act"] == "mange" and "oulet" in await t.txt("#fgbar") and "600 g" in await t.txt("#fgbar"), await t.txt("#fgbar"))
  await t.click("#fgbar [data-act=fgUndo]"); check("Annuler après « tout mangé »", (await t.item("blanc de poulet"))["qty"] == 600)
  await t.swipe(row + " .fgfront", 8, 6, 120); check("glisser vers le bas : la page défile, la ligne ne bouge pas", await t.J(f"document.querySelector('{row}').className") == "fgrow" and await t.J(f"getComputedStyle(document.querySelector('{row} .fgfront')).touchAction") == "pan-y")
  await t.swipe(row + " .fgfront", 130); p = await t.item("blanc de poulet")
  opened = await t.n(row + ".openr"); check("glisser → : « Congeler »", opened == 1 or (p and p["zone"] == "congel"))
  # pendant le geste, une synchro ne redessine pas l'écran
  await t.reset(BASE); await t.swipe(row + " .fgfront", -90, up=False); await t.pg.evaluate("(() => { document.querySelector('.fgrow[data-fgid=po]').dataset.t = 1; Store.emit(); })()"); await t.pg.wait_for_timeout(120)
  check("synchro pendant le geste : la ligne tenue ne disparaît pas", await t.J("document.querySelector('.fgrow[data-fgid=po]').dataset.t") == "1")
  await t.pg.mouse.up(); await t.pg.wait_for_timeout(350); check("… et l'écran est à jour après", await t.J("!!S.dragging") is False and await t.n(row) == 1)

@section
async def combien(t):
  await t.reset(BASE); await t.click(".fgrow[data-fgid=ep] .fgfront"); x = await t.txt()
  check("toucher = page entière avec retour", await t.n(".fgback") == 1 and await t.J("!!S.sheet") is False and "pinards frais" in x and "aujourd'hui" in x and "200 g" in x)
  chips = [c.strip() for c in await t.pg.locator(".fghow .fgchip").all_inner_texts()]; check("Combien : Tout · ½ · portion · Autre…", chips[0] == "Tout · 200 g" and chips[1] == "½ · 100 g" and chips[-1] == "Autre…", chips)
  await t.click(".fghow .fgchip >> nth=1"); check("« Il restera 100 g, avec la même date. »", "Il restera 100 g, avec la même date." in await t.txt())
  eat = await t.txt("[data-act=fgEat]"); check("bouton « Mangé · noter au <repas du moment> »", "Mangé" in eat and "noter" in eat, eat)
  await t.click("[data-act=fgEat]"); e = await t.J("day(todayKey()).entries"); p = await t.item("épinards frais")
  check("noté au journal une fois, 100 g, et retiré du frigo une fois", len(e) == 1 and e[0]["g"] == 100 and round(e[0]["n"]["kcal"]) == 23 and p["qty"] == 100 and p["exp"] == await t.J("todayKey()"), (e, p))
  check("la ligne montre ce qui reste", "100 g (il en restait 200 g)" in await t.txt(".fgrow[data-fgid=ep]"), await t.txt(".fgrow[data-fgid=ep]"))
  check("déjà au journal : la barre ne repropose pas « Noter au journal »", await t.n("#fgbar [data-act=fgNote]") == 0 and await t.n("#fgbar [data-act=fgUndo]") == 1)
  await t.click("#fgbar [data-act=fgUndo]"); check("Annuler : produit, journal et historique comme avant", (await t.item("épinards frais"))["qty"] == 200 and await t.J("(day(todayKey()).entries || []).length") == 0 and await t.J("fgLogItems().length") == 0)
  await t.click(".fgrow[data-fgid=ya] .fgfront"); await t.click(".fghow .fgchip:has-text('Autre')"); await t.pg.fill("#fgHow", "2"); await t.pg.wait_for_timeout(80)
  check("Autre… : à la pièce, le reste se met à jour en tapant", "Il restera 1 pot" in await t.txt(), await t.txt())
  await t.A("document.activeElement.blur()"); await t.click("[data-act=fgThrow]"); check("Jeté depuis la page : 2 pots de moins, rien au journal", (await t.item("yaourt grec"))["qty"] == 1 and await t.J("(day(todayKey()).entries || []).length") == 0)
  await t.reset(BASE); await t.swipe(".fgrow[data-fgid=ep] .fgfront", -300, 12); check("après un geste : « Noter au journal » et « Annuler »", await t.n("#fgbar [data-act=fgNote]") == 1 and await t.n("#fgbar [data-act=fgUndo]") == 1)
  await t.click("#fgbar [data-act=fgNote]"); e = await t.J("day(todayKey()).entries"); check("« Noter au journal » : une ligne de 200 g, le frigo n'est pas touché une 2e fois", len(e) == 1 and e[0]["g"] == 200 and await t.item("épinards frais") is None and await t.J("fgLogItems()[0].jrnl") is True, e)
  await t.pg.wait_for_timeout(5600); check("la barre part toute seule après 5 s", await t.n("#fgbar") == 0)

@section
async def modifier(t):
  await t.reset(BASE); await t.click(".fgrow[data-fgid=oe] .fgfront"); await t.click("[data-act=fgOpened]"); p = await t.item("œufs")
  check("Ouvert aujourd'hui : la date se raccourcit toute seule, proposée", p["opened"] == await t.J("todayKey()") and p["exp"] == await t.J("addDays(todayKey(), 3)") and p["expAuto"] is True, p)
  await t.reset([dict(BASE[1], id="x")]); await t.click(".fgrow[data-fgid=x] .fgfront"); await t.click("[data-act=fgOpened]"); check("Ouvert : jamais une date plus lointaine qu'avant", (await t.item("blanc de poulet"))["exp"] == await t.J("addDays(todayKey(), 1)"))
  await t.reset(BASE); await t.click(".fgrow[data-fgid=po] .fgfront"); await t.click("[data-act=fgEdit]"); await t.pg.fill("#fiQ", "450"); await t.pg.fill("#fiE", "2031-05-04"); await t.pg.select_option("#fiZ", "congel"); await t.click("[data-act=fridgeSave]"); p = await t.item("blanc de poulet")
  check("Modifier : quantité, date, endroit", p["qty"] == 450 and p["exp"] == "2031-05-04" and p["zone"] == "congel" and not p.get("expAuto") and p["id"] == "po", p)
  await t.A("ACT.fridgeEdit({ dataset: { v: 'po' } })"); await t.click("[data-act=fgEdit]"); await t.click("[data-act=fridgeDel]"); check("Supprimer sans le compter comme jeté, avec Annuler", await t.item("blanc de poulet") is None and await t.J("fgLogItems().filter(l => l.act === 'jete').length") == 0 and await t.n("#fgbar [data-act=fgUndo]") == 1)

@section
async def ajouter(t):
  await t.reset(BASE); await t.click(".fgadd"); x = await t.txt()
  check("Ajouter : page entière, chercher, 2 icônes seulement", "Ajouter au frigo" in x and await t.n(".fgback") == 1 and [a.strip() for a in await t.pg.locator(".fgways .fgway b").all_inner_texts()] == ["Chercher", "Code-barres"], x[:200])
  check("sans recherche : « Souvent dans ton frigo » toujours là", "Souvent dans ton frigo" in x and await t.n("#fgoft [data-act=fgPlus]") >= 5)
  q0 = (await t.item("œufs"))["qty"]; await t.click("[data-act=fgPlus][data-n='œufs']"); p = await t.item("œufs"); check("＋ : ajouté en 1 toucher avec la quantité habituelle", p["qty"] == q0 + 10 and await t.n("#fgbar [data-act=fgUndo]") == 1 and "Ajouter au frigo" in await t.txt(), p)
  await t.click("#fgbar [data-act=fgUndo]"); check("Annuler l'ajout", (await t.item("œufs"))["qty"] == q0)
  await t.pg.fill("input[data-input=fq]", "brocoli"); await t.pg.wait_for_timeout(150); x = await t.txt("#fres"); check("recherche dans la base d'aliments", "rocoli" in x and await t.n("#fgoft") == 0 or not await t.pg.locator("#fgoft").is_visible(), x[:120])
  await t.pg.evaluate("document.activeElement.blur()"); await t.click("#fres [data-act=fridgePick] >> nth=1"); x = await t.txt()
  exp = await t.J("(() => { const d = parseKey(addDays(todayKey(), 5)); return JOURS_LONG[d.getDay()] + ' ' + d.getDate(); })()")
  check("fiche : combien, où (deviné), date proposée avec sa source", "COMBIEN" in x.upper() and await t.n(".fgwhere [data-v=frigo].on") == 1 and f"≈ 5 jours · {exp}" in x and "Proposé d'après les repères officiels de conservation" in x, x)
  await t.click(".fgwhen .fgchip:has-text('1 sem.')"); check("raccourci 1 sem.", await t.J("S.fg.n.exp") == await t.J("addDays(todayKey(), 7)") and "repères officiels" not in await t.txt())
  await t.click(".fgwhere [data-v=congel]"); check("changer d'endroit recalcule la date proposée et le bouton", await t.J("S.fg.n.exp") == await t.J("addDays(todayKey(), 240)") and "Ajouter au congélo" in await t.txt(".fggo"), await t.J("S.fg.n"))
  await t.click(".fgwhere [data-v=frigo]"); await t.click(".fggo"); p = await t.J("fridgeItems().slice(-1)[0]"); check("ajouté : 3 touchers, date proposée gardée avec « ≈ »", "rocoli" in p["name"] and p["exp"] == await t.J("addDays(todayKey(), 5)") and p["expAuto"] is True and p["zone"] == "frigo" and p["qty"] > 0, p)
  await t.go(); check("la pastille dit « ≈ »", "≈ 5 j" in await t.txt(".fgrest"), await t.txt(".fgrest"))
  await t.click(".fgadd"); await t.pg.fill("input[data-input=fq]", "huile de tournesol"); await t.A("document.activeElement.blur()"); await t.click("#fres [data-act=fridgePick][data-i='-1']"); x = await t.txt()
  check("placard : pas de grammes, 3 mois · 1 an, « De préférence avant » déjà choisi", "Ajouter au placard" in x and "3 mois" in x and "1 an" in x and await t.n(".fgkind [data-v=ddm].on") == 1 and "Déjà choisi pour toi" in x and "COMBIEN" not in x.upper(), x)
  await t.click(".fggo"); p = await t.J("fridgeItems().slice(-1)[0]"); check("huile rangée : « plein », quantité toujours > 0", p["lvl"] == "plein" and p["qty"] > 0 and p["zone"] == "placard", p)
  await t.pg.evaluate("window.csProp = undefined"); await t.A("ACT.fridgeAddOpen()"); await t.pg.fill("input[data-input=fq]", "truc maison"); await t.A("document.activeElement.blur()"); await t.click("#fres [data-act=fridgePick][data-i='-1']"); x = await t.txt()
  check("sans repère officiel : aucune date inventée", "repères officiels" not in x and "Pas de date" in x, x); await t.click(".fggo"); check("… et le produit s'ajoute sans date", not (await t.item("truc maison")).get("exp"))

@section
async def ranger(t):
  shop = {"items": [{"id": "s1", "name": "blanc de poulet", "qty": 600, "unit": "g", "aisle": "viande", "done": False}, {"id": "s2", "name": "riz basmati", "qty": 1000, "unit": "g", "aisle": "epicerie", "done": False}, {"id": "s3", "name": "brocoli", "qty": 1, "unit": "pc", "aisle": "fl", "done": False},
    {"id": "old", "name": "lait", "qty": 1000, "unit": "g", "aisle": "cremerie", "done": True}], "log": []}
  await t.reset([], {"shoplist": shop, "prices": {"items": {"blanc de poulet": {"name": "blanc de poulet", "price": 10, "per": "kg"}}}}); await t.go("courses")
  check("ancien article coché (déjà rangé avant) : pas « à ranger »", await t.J("fgToStore().length") == 0)
  for i in ["s1", "s2", "s3"]: await t.A(f"document.querySelector('input[data-act=czShopChk][data-v={i}]').click()")
  check("cocher au magasin ne range plus article par article", await t.J("fridgeItems().length") == 0 and await t.J("fgToStore().length") == 3)
  check("budget : 6 € comptés une fois", await t.J("weekSpent()") == 6)
  await t.go(); x = await t.txt(".fgtorow"); check("ligne foncée en haut du frigo", "3 produits de tes courses à ranger" in x, x)
  await t.click(".fgtorow"); x = await t.txt(); check("page « Ranger mes courses »", "3 produits cochés au magasin" in x and "Tout ranger · 3" in x and "≈ 2 j" in x and "plein" in x and "Placard" in x, x)
  await t.click(".fgline[data-v=s3]"); await t.click(".fgwhere [data-v=congel]"); await t.click(".fggo"); check("toucher une ligne = la changer", "Congélo" in await t.txt(".fgline[data-v=s3]") and "Ranger mes courses" in await t.txt())
  await t.click(".fggo"); L = await t.J("fridgeItems().map(i => [i.name, i.zone, i.lvl || null, !!i.expAuto])")
  check("Tout ranger : 1 toucher, endroits et dates proposés", sorted(L) == sorted([["blanc de poulet", "frigo", None, True], ["riz basmati", "placard", "plein", True], ["brocoli", "congel", None, True]]), L)
  check("rangé une seule fois, la ligne disparaît, budget inchangé", await t.J("fgToStore().length") == 0 and await t.n(".fgtorow") == 0 and await t.J("weekSpent()") == 6)
  await t.click("#fgbar [data-act=fgUndo]"); check("Annuler : frigo vide et 3 produits de nouveau à ranger", await t.J("fridgeItems().length") == 0 and await t.J("fgToStore().length") == 3)

@section
async def vide(t):
  await t.reset([]); x = await t.txt()
  check("frigo vide : un mot, un bouton, pas de ticket", "Ton frigo est vide" in x and "Pas besoin de tout ranger d'un coup" in x and "Ajouter ce que je vois" in x and "ticket" not in x.lower(), x)
  await t.click("[data-act=fridgeAddOpen]"); check("→ Ajouter, avec des aliments courants à toucher", await t.n("#fgoft [data-act=fgPlus]") >= 5)

@section
async def donnees(t):
  old = [{"id": "a", "name": "Riz blanc (cuit)", "qty": 1500, "unit": "g", "zone": "placard"}, {"id": "b", "name": "lentilles", "qty": 500, "unit": "g", "zone": "placard", "cat": "feculent"}, {"id": "c", "name": "bananes", "qty": 4, "unit": "pc", "zone": "placard", "cat": "fruit"}, {"id": "d", "name": "blanc de poulet", "qty": 500, "added": 1}]
  await t.reset(old, on=False); x = await t.txt(); check("ancien frigo : considéré comme activé, mot affiché une fois", "Ton frigo a changé de look" in x and "Rien n'a été effacé" in x and "Activer mon frigo" not in x, x)
  check("sans date et sans endroit : rangé au frigo, pastille grise", "sans date" in await t.txt(".fgrest") and await t.n(".fgpill.red") == 0)
  await t.click(".fgseg [data-v=placard]"); x = await t.txt(); check("placard d'avant → « Entamé », avec l'ancienne quantité", "avant : 1,5 kg" in x and await t.n(".fglvl button.on[data-l=entame]") == 2 and "4 pièces" in x, x)
  check("rien n'est réécrit ni renommé", await t.J("fridgeDoc().items") == old, await t.J("fridgeDoc().items"))
  await t.go("courses"); await t.go(); check("le mot ne revient pas", "changé de look" not in await t.txt())
  await t.pg.context.set_offline(True)
  await t.swipe(".fgrow[data-fgid=d] .fgfront", -300, 12); await t.pg.context.set_offline(False); await t.pg.reload(); await t.pg.wait_for_timeout(500)
  check("hors ligne puis rechargement : rien de perdu", await t.J("fridgeItems().map(i => i.id)") == ["a", "b", "c"] and await t.J("fgLogItems()[0].act") == "mange")
  k = await t.J("Object.keys(DON.pack(Store.docs).docs || DON.pack(Store.docs))")
  check("sauvegarde : historique et réglages du frigo dedans", "fridgelog" in json.dumps(k) and "fridgecfg" in json.dumps(k), k)

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris"); pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)[:300])); t = T(pg, errs)
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.wait_for_timeout(600)
      for f in SECTIONS:
        if ONLY and f.__name__ not in ONLY: continue
        print(f"--- {f.__name__}", flush=True); n = len(errs)
        try: await f(t)
        except Exception as e: check(f"{f.__name__} : va jusqu'au bout", False, str(e)[:500])
        try: await ctx.set_offline(False)
        except Exception: pass
        check(f"{f.__name__} : aucune erreur de page", len(errs) == n, errs[n:n + 3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s) {RES['bad'] if RES['bad'] else ''}"); sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
