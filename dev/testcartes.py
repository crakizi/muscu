# Fin de séance « Bien joué ! » et cartes à partager (24/12/2026) : src/cartes.js (règles), src/cartedessin.js (outils et liste des modèles), src/finvue.js (écrans).
# Les mêmes cas (mobile/src/data/cartes.cases.json) sont joués ici et par mobile/src/data/cartes.test.ts ; le dessin du web et celui de l'iPhone
# sont comparés point par point ; le vrai pont de l'app iPhone (finData, finishLive, cardOpts) est joué dans la page.
# Lancer : cd dev && python3 build.py --local && PORT=8843 python3 testcartes.py   (captures : SHOTS=<dossier>)
import asyncio, base64, io, json, os, socket, subprocess, sys, time
from testmodifseance import CHROME, D, LOOK, pont
from testfinseance import LOOK as LOOKF # la page de fin a le look de la séance : son contrôle de contraste connaît ses fonds

PORT = int(os.environ.get("PORT", "8843")); SHOTS = os.environ.get("SHOTS", ""); MOB = os.path.join(D, "..", "mobile", "src", "data")
import pathlib; MOBP = pathlib.Path(MOB).resolve(); MOBU, MOBF = MOBP.as_uri(), MOBP.as_posix()  # Windows : les imports de Node veulent une adresse file://, la lecture un chemin à barres droites
RES = {"ok": 0, "bad": []}; LOW, SEEN = [], []
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:1500]})" if info != "" and not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
CASES = json.load(open(os.path.join(MOB, "cartes.cases.json"), encoding="utf-8"))
SMALL = "() => [...document.querySelectorAll('.finp button,.finbtns button,.ptp button:not(.ptdots button),#sheet .finseg button,#sheet input')].filter(b => { const r = b.getBoundingClientRect(); return r.height && r.height < 43.5; }).map(b => b.textContent.slice(0, 30) + ' ' + Math.round(b.getBoundingClientRect().height))"
SEED = r"""() => {
  const at = n => { const t = new Date(); t.setDate(t.getDate() - n); t.setHours(18, 5, 0, 0); return t.getTime(); };
  window.st = (t, w, r, o) => Object.assign({ w, r, rir: 2, wu: false, t: t + 6e5 }, o || {});
  const put = (n, name, ex, o) => { const t = at(n), id = 'w-' + t; Store.set(id, Object.assign({ name, start: t, end: t + 52 * 6e4, live: false, warm: {}, notes: '', ex: ex(t) }, o || {})); return id; };
  window.ID = {
    a: put(16, 'Haut du corps A', t => [{ id: 'bench_press', sets: [st(t, 80, 8), st(t, 80, 7)] }, { id: 'row_neutral_close', sets: [st(t, 60, 10)] }, { id: 'f_Band_Assisted_Pull-Up', sets: [st(t, 30, 8)] }]),
    imp: put(9, 'Séance importée', t => [{ id: 'bench_press', sets: [st(t, 70, 8)] }], { imp: 'test' }) };
  window.live = (ex, o) => { const s = Date.now() - 52 * 6e4, id = 'w-' + s; Store.set(id, Object.assign({ name: 'Haut du corps A', start: s, live: true, warm: {}, notes: '', ex: ex(s) }, o || {})); S.tab = 'workout'; S.sheet = null; render(); return id; };
  window.FULL = s => [{ id: 'bench_press', sets: [st(s, 40, 10, { wu: true }), st(s, 82.5, 8), st(s, 80, 7), st(s, 80, 7)] }, { id: 'row_neutral_close', sets: [st(s, 60, 12), st(s, 60, 10)] }, { id: 'f_Band_Assisted_Pull-Up', sets: [st(s, 20, 8)] }];
  setSndKeys({ voiceAsked: true });
}"""

def photo(): # une fausse photo de salle (dégradé et silhouette), avec un lieu caché ; PHOTO=<fichier> pour les captures
  from PIL import Image, ImageDraw
  if os.environ.get("PHOTO"): im = Image.open(os.environ["PHOTO"]).convert("RGB")
  else:
    im = Image.new("RGB", (1600, 1200)); d = ImageDraw.Draw(im)
    for y in range(1200): d.line([(0, y), (1600, y)], fill=(200 - y // 12, 120 - y // 20, 70))
    d.ellipse([720, 260, 880, 440], fill=(230, 180, 150)); d.rounded_rectangle([640, 440, 960, 1000], 80, fill=(60, 110, 170))
  e = Image.Exif(); e[0x010F] = "Exif-test"; b = io.BytesIO(); im.save(b, "JPEG", quality=88, exif=e); return b.getvalue()
PHOTO = photo()

async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", accept_downloads=True)
      pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
      # partage du téléphone simulé : on garde le fichier reçu. NOSHARE : navigateur d'ordinateur sans partage de fichiers
      await pg.add_init_script("window.SHARED = []; navigator.canShare = d => !window.NOSHARE && !!(d && d.files); navigator.share = async d => { SHARED.push({ n: d.files[0].name, t: d.files[0].type, s: d.files[0].size, keys: Object.keys(d) }); window.LASTF = d.files[0]; };")
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:260]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def click(sel, wait=200): await pg.evaluate("typeof S === 'object' && S.tab === 'fin' && typeof fsNew === 'number' ? new Promise(r => setTimeout(r, Math.max(0, 620 - (performance.now() - fsNew)))) : 0"); await pg.locator(sel).first.click(); await pg.wait_for_timeout(wait)
      async def app(): return (await pg.inner_text("#app")).replace("\u202f", " ").replace("\u00a0", " ")
      async def sheet(): return (await pg.inner_text("#sheet .sheet")).replace("\u00a0", " ") if await pg.locator("#sheet .sheet").count() else ""
      async def toast(): return " | ".join(await pg.locator(".toast").all_inner_texts()).replace("\u00a0", " ")
      nw = lambda: J("workouts().length")
      async def shot(n):
        await pg.mouse.move(1, 1)
        for dark in (False, True):
          await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); applyTheme(); render()"); await pg.wait_for_timeout(300)
          await pg.evaluate("Promise.race([Promise.allSettled(document.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished)), new Promise(r => setTimeout(r, 3000))]).then(() => 1)") # le fond change en fondu : mesurer après
          r = await pg.evaluate(LOOKF if await J("S.tab") == "fin" else LOOK); sm = await pg.evaluate(SMALL); tag = f"{n} ({'sombre' if dark else 'clair'})"; SEEN.append(tag)
          low = [x for x in dict.fromkeys(r["low"])]
          if low: LOW.append((tag, low))
          if r["wide"] and "partage" not in n: LOW.append((tag, "dépasse : " + r["wide"])) # le carrousel dépasse exprès
          if sm: LOW.append((tag, "petit : " + ", ".join(sm)))
          if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=os.path.join(SHOTS, n + ("-sombre" if dark else "-clair") + ".png"))
        await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); render()"); await pg.wait_for_timeout(80)
      async def fresh():
        await pg.evaluate("localStorage.clear(); sessionStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500); await pg.evaluate(SEED); await pg.wait_for_timeout(80)
      await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(500); await fresh()

      print("\n===== 1. règles (mêmes cas que l'iPhone) =====")
      bad = await pg.evaluate("""C => C.map(c => { const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), out = [];
        if (c.cards) { const L = crCards(c.d, c.o || {}); if (L.length !== c.cards.length) out.push('nombre ' + L.map(x => x.k)); else L.forEach((x, i) => Object.keys(c.cards[i]).forEach(k => { if (!eq(x[k], c.cards[i][k])) out.push(k + ' : ' + JSON.stringify(x[k]) + ' au lieu de ' + JSON.stringify(c.cards[i][k])); })); }
        if (c.fin) { const f = crFin(c.d), F = Object.assign({}, f, f.hero || {}, { figs: f.figs.map(x => x.v + ' ' + x.u), recs: f.recs.length, order: f.recs.map(r => r.name + ':' + r.kind + ':' + r.medal) }); Object.keys(c.fin).forEach(k => { if (!eq(F[k], c.fin[k])) out.push(k + ' : ' + JSON.stringify(F[k]) + ' au lieu de ' + JSON.stringify(c.fin[k])); }); }
        return out.length ? c.why + ' → ' + out.join(' ; ') : null; }).filter(Boolean)""", CASES)
      check(f"{len(CASES)} cas de règles", not bad, bad)
      js = f"""import {{ readFileSync as R }} from 'node:fs'; import {{ crCards }} from '{MOBU}/cartes.ts'; import {{ LIBRES as MODELES }} from '{MOBU}/carte-modeles.ts';
const C = JSON.parse(R('{MOBF}/cartes.cases.json', 'utf8')), O = [{{}}, {{ sq: true }}, {{ tr: true, who: 'Zoé' }}];
process.stdout.write(JSON.stringify(C.flatMap(c => crCards(c.d, c.o || {{}}).flatMap(k => MODELES.flatMap(m => O.map(o => m.draw(k, o)).concat(m.hero ? [m.hero(k)] : []))))));"""
      r = subprocess.run(["node", "--input-type=module", "-"], input=js, capture_output=True, text=True, encoding="utf-8"); assert r.returncode == 0, r.stderr[-600:]
      ios = json.loads(r.stdout); web = await pg.evaluate("C => { const O = [{}, { sq: true }, { tr: true, who: 'Zoé' }]; return JSON.parse(JSON.stringify(C.flatMap(c => crCards(c.d, c.o || {}).flatMap(k => cdLibres().flatMap(m => O.map(o => m.draw(k, o)).concat(m.hero ? [m.hero(k)] : [])))))); }", CASES)
      check(f"dessin identique sur le web et sur l'iPhone ({len(ios)} dessins)", len(ios) > 60 and ios == web, next((i for i, (x, y) in enumerate(zip(ios, web)) if x != y), "nombre"))

      print("\n===== 2. kg soulevés d'une séance (mfNums) =====")
      v = await J("mfNums({ start: 1, end: 36e5, ex: [{ id: 'f_Band_Assisted_Pull-Up', sets: [st(1, 20, 8)] }, { id: 'bench_press', sets: [st(1, 40, 10, { wu: true }), st(1, 80, 10)] }] })")
      check("l'aide d'un exercice assisté n'est pas du poids soulevé : 800, pas 960", v["vol"] == 800 and v["sets"] == 2, v)
      check("sans exercice assisté, le total ne change pas", await J("mfNums({ start: 1, end: 36e5, ex: [{ id: 'bench_press', sets: [st(1, 80, 10), st(1, 80, 9)] }] }).vol") == 1520)

      print("\n===== 3. finir une séance avec records =====")
      n0 = await nw(); await A("window.L = live(FULL)"); await A("ACT.finishW()"); await pg.wait_for_timeout(200); t = await app()
      check("« Bien joué ! » : la carte avec la séance, le record, le temps, les séries et les kilos", all(x in t for x in ["Bien joué !", "Séance n° 3", "Développé couché", "82,5 kilos", "+2,5 kg", "52 minutes", "6 séries", "kg soulevés"]), t)
      check("les autres records sont annoncés", "2 autres records" in t, t); check("la carte est montrée tout de suite : « Partager » et « Terminé », plus de pochette à ouvrir", "Ouvrir" not in t and "Terminé" in t and "Partager" in t and await pg.locator(".finbtns button").count() == 2, t); check("jamais « 0 record »", "0 record" not in t and "0 autre" not in t)
      check("une seule séance de plus, terminée", await nw() == n0 + 1 and await J("!Store.get(L).live && Store.get(L).end > 0"))
      check("kg soulevés = le même total que dans l'historique (aide non comptée)", await J("crFin(crData(L)).figs.find(f => /soulev/.test(f.u)).v.replace(/\\D/g, '') === String(Math.round(mfNums(Store.get(L)).vol))"), t)
      check("la barre d'onglets est cachée, pas de message par-dessus", not await pg.locator("nav.tabs").is_visible() and "enregistrée" not in await toast(), await toast())
      await shot("01-fin-carte"); W0 = await J("ckGet(L)"); check("la carte est rangée à part, déjà ouverte ; la séance ne contient rien de nouveau", W0 and W0["k"] == "couv" and W0.get("o", 0) > 0 and "card" not in json.dumps(await J("Store.get(L)")), W0)
      check("la carte est la couverture", await J("document.querySelector('.fincard').textContent.includes('Séance n° ')") and "82,5 kilos" in (await pg.locator(".fincard").text_content()), await pg.locator(".fincard").text_content()); check("une seule carte dessinée", await pg.locator(".fincard > svg").count() == 1 and "Partager" in await app() and (await J("ckGet(L)")).get("o", 0) > 0); await shot("01b-fin-carte"); keep = await J("JSON.stringify(Store.get(L))")
      await click("[data-act=finRecs]"); s = await sheet()
      check("« Voir » : tous les records, avant, date et après", all(x in s for x in ["Développé couché", "80 kg × 8", "82,5 kg × 8", "60 kg × 12", "+2 reps", "aide 20 kg × 8", "tous les temps"]) and s.count("🥇") == 3, s)
      await shot("02-voir"); await A("closeSheet()")
      await pg.wait_for_timeout(900); await click("[data-act=finShare]", 900); q = await J("SHARED")
      check("« Partager » ouvre tout de suite le partage du téléphone, sans page entre les deux", await J("S.tab") == "fin" and len(q) == 1, [await J("S.tab"), q])
      check("« Partager » : un fichier PNG, rien d'autre (ni texte ni lien)", len(q) == 1 and q[0]["t"] == "image/png" and q[0]["keys"] == ["files"] and q[0]["n"] == "muscu-couv.png", q)
      await click("[data-act=finEnd]", 300); check("« Terminé » : retour à l'accueil, qui dit la séance faite (rien de perdu)", await J("S.tab") == "home" and await nw() == n0 + 1, await J("S.tab"))
      check("ces écrans n'ont rien changé à la séance", await J("JSON.stringify(Store.get(L))") == keep and await nw() == n0 + 1)
      check("les onglets sont revenus", await pg.locator("nav.tabs").is_visible())

      print("\n===== 4. jamais perdue, jamais enregistrée deux fois =====")
      await fresh(); n0 = await nw(); await A("window.L = live(FULL)"); await A("ACT.finishW(); ACT.finishW(); ACT.finishW()"); check("« Terminer » touché 3 fois : une seule séance", await nw() == n0 + 1 and await J("S.tab") == "fin", await J("S.tab"))
      await pg.reload(); await pg.wait_for_timeout(500); check("app fermée pendant « Bien joué ! » : la séance est là, terminée, une fois", await nw() == n0 + 1 and await J("workouts().filter(w => w.live).length") == 0)
      await pg.evaluate(SEED); await A("window.L = live(FULL); ACT.finishW(); Store.del(L); render()"); check("séance supprimée depuis un autre appareil : retour à l'onglet Séance, sans erreur", await J("S.tab") == "workout" and not errs, errs)

      print("\n===== 5. autres séances =====")
      await fresh(); await A("window.L = live(s => [{ id: 'bench_press', sets: [st(s, 60, 8)] }], { start: Date.now() - 9e4 })"); await A("ACT.finishW()"); await pg.wait_for_timeout(150); t = await app()
      check("très courte, sans record : la séance en grand, pas de durée ridicule", "Bien joué !" in t and "record" not in t.lower() and "1 série" in " ".join(t.split()).lower() , t); await shot("03-fin-courte"); await click("[data-act=finEnd]")
      await fresh(); await A("window.L = live(s => [{ id: 'bench_press', sets: [] }])"); n0 = await nw(); await A("ACT.finishW()"); await pg.wait_for_timeout(150); t = await app()
      check("vide : pas de félicitation ni de carte, aucun « 0 »", await J("S.tab") != "fin" or ("Aucune série" in t and "Partager" not in t and " 0 " not in t), t); await shot("04-fin-vide")
      if await J("S.tab") == "fin": await click("[data-act=finEnd]")
      await fresh(); await A("window.L = live(FULL, { past: true, start: Date.now() - 3 * 864e5, end: Date.now() - 3 * 864e5 + 36e5 }); ACT.finishW()"); await pg.wait_for_timeout(150)
      check("séance passée notée après coup : pas d'écran imposé, le message comme avant", await J("S.tab") != "fin" and "enregistrée" in (await toast()).lower(), [await J("S.tab"), await toast()])
      for k, nom in (("a", "ancienne"), ("imp", "importée")):
        await A(f"document.querySelectorAll('.toast').forEach(e => e.remove()); closeSheet(); ACT.tab({{ dataset: {{ v: 'progress', sub: 'seances' }} }}); ACT.openHist({{ dataset: {{ v: ID.{k} }} }})"); await pg.wait_for_timeout(120)
        await click("[data-act=mfMenu]"); await click("[data-act=mfShare]"); check(f"séance {nom} : ⋯ → Partager ouvre sa couverture", await J("S.tab") == "partage" and await J("ptCards().map(c => c.k)") == ["couv"] and await J(f"ckGet(ID.{k}) === undefined"), await sheet())
        await click("[data-act=ptBack]"); check(f"séance {nom} : retour sur sa page", await J(f"S.tab === 'histw' && S.hw.id === ID.{k}"))
      await click("[data-act=mfMenu]"); check("⋯ : « Partager » puis « Supprimer la séance »", "Partager" in await sheet() and "Supprimer la séance" in await sheet()); await shot("05-menu"); await A("closeSheet()")
      check("séance vide : pas de « Partager » dans ⋯", await J("(() => { const id = 'w-5'; Store.set(id, { name: 'x', start: 5, end: 36e5, ex: [] }); const r = mfCanShare(id); Store.del ? Store.del(id) : 0; return r; })()") is False)
      await A("window.L = live(FULL); ACT.finishW()"); await A("ACT.finEnd()"); await A("const w = clone(Store.get(L)); w.ex[0].sets[1].w = 90; Store.set(L, w)")
      check("après « Modifier », la carte suit la séance corrigée", await J("crCards(crData(L), {})[0].big") == "90" and await J("crHist(crData(L), { k: 'ko', t: 'a' }, {}).big") == "90" and "90 kilos" in await J("crGagne(crData(L), ckGet(L), {}).name"), await J("crCards(crData(L), {})[0]"))

      print("\n===== 6. partager =====")
      await fresh(); await A("window.L = live(FULL); ACT.finishW(); Store.set('card-' + L, { k: 'avis', t: 'a', at: 1, o: 2 }); ptOpen(L, 'workout')"); await pg.wait_for_timeout(400); await shot("22-partage-couverture-seule")
      check("séance rangée avec un ancien type de carte (avis) : couverture partout, document inchangé", await J("ptCards().map(c => c.k)") == ["couv"] and await J("ckGet(L)") == {"k": "avis", "t": "a", "at": 1, "o": 2})
      await click("[data-k=tr]", 400); await shot("08-partage-transparent"); await click("[data-act=ptFmt]"); await shot("09-format-et-infos")
      check("charges montrées, nom caché par défaut", await pg.locator("#sheet .ptog.on").count() == 1 and await pg.locator("#ptWho").count() == 0)
      await click("#sheet [data-k=sq]"); await click("#sheet [data-k=hide]"); await click("#sheet [data-k=show]"); await pg.fill("#ptWho", "Zoé"); await pg.locator("#ptWho").blur(); await pg.wait_for_timeout(200); await shot("10-format-nom"); await A("closeSheet()")
      x = await J("[...document.querySelectorAll('.ptit svg')].map(s => s.textContent)"); check("charges cachées : ni charge ni total soulevé (seul l'écart « +2,5 kg de mieux » reste) ; nom écrit", x and len(x) == 1 and all("82,5" not in y and "80 kg" not in y and "soulev" not in y and "Zoé" in y for y in x), x); await shot("11-partage-carre")
      await pg.wait_for_timeout(400); await A("SHARED.length = 0"); await click("[data-act=ptShare]", 700); q = await J("SHARED"); check("carré transparent partagé", len(q) == 1, q)
      px = await pg.evaluate("async () => { const m = await createImageBitmap(LASTF), c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const g = c.getContext('2d'); g.drawImage(m, 0, 0); return [m.width, m.height, g.getImageData(5, 5, 1, 1).data[3], g.getImageData(540, 1075, 1, 1).data[3]]; }")
      check("image 1080 × 1080, fond vraiment transparent", px == [1080, 1080, 0, 0], px)
      await pg.reload(); await pg.wait_for_timeout(500); check("choix gardés pour la prochaine fois", await J("profile().card") == {"sq": True, "tr": True, "bw": False, "hide": True, "show": True, "who": "Zoé", "m": "", "np": False}, await J("profile().card"))
      await pg.evaluate("window.NOSHARE = true"); await A("ptOpen(workouts().filter(w => !w.live).sort((a, b) => b.start - a.start)[0]._id, 'workout')"); check("ordinateur sans partage de fichiers : « Enregistrer l'image »", "Enregistrer l’image" in await app())
      async with pg.expect_download() as dl: await pg.click("[data-act=ptShare]")
      check("… et l'image se télécharge", (await dl.value).suggested_filename.startswith("muscu-"), "")
      priv = await J("(() => { const d = JSON.stringify(crData(workouts().filter(w => !w.live)[0]._id)); return ['gym', 'kcal', 'bw', 'poids', 'notes'].filter(k => d.includes('\"' + k)); })()"); check("ni salle, ni calories, ni poids du corps, ni notes dans les données des cartes", priv == [], priv)
      await fresh(); await A("setProfileKeys({ uW: 'lb' }); window.L = live(FULL); ACT.finishW()"); t = await app()
      if await J("uW()") == "lb": check("en livres : lb partout, aucun kg", "lb" in t and "kg" not in t, t)
      else: check("réglage des livres trouvé", False, await J("profile()"))

      print("\n===== 6 bis. cartes mises de côté : elles marchent encore si on rallume le réglage =====")
      await pg.evaluate("window.NOSHARE = false"); await fresh(); await A("ctMisDeCote.montrer = true; window.L = live(FULL); ACT.finishW(); ptOpen(L, 'workout'); S.pt.i = 1; render()"); check("réglage rallumé : couverture puis carte gagnée, avec les points", await pg.locator(".ptit").count() == 2 and await pg.locator(".ptdots button").count() == 2 and await pg.locator(".cvo:visible").count() == 0); check("un seul modèle : pas de choix à l'écran", await pg.locator(".ptmod").count() == 0)
      # un 2e modèle d'essai (dégradé, rotation, opacité) : une seule ligne dans la liste suffit
      await A("CD_MODELES.push({ id: 'essai', name: 'Essai', draw: (c, o) => ({ w: 1080, h: o.sq ? 1080 : 1920, bg: o.tr ? null : { g: [0, 0, 1080, 0], c: [[0, '#FF0000'], [1, '#0000FF']] }, items: [{ t: 'c', x: 540, y: 300, r: 200, fill: '#FFFFFF', o: 0.5 }, { t: 't', x: 540, y: 900, fs: 200, fw: 900, fill: '#FFFFFF', s: c.big, rot: [-10, 540, 900] }] }) }); render()")
      check("deux modèles : le choix apparaît", await pg.locator(".ptmod button").count() == 2); await click(".ptmod [data-m=essai]", 500); check("le modèle choisi est dessiné et gardé", await J("crOpts().m") == "essai" and "rotate(-10" in await pg.inner_html(".ptit:nth-child(2)"))
      await A("SHARED.length = 0"); await click("[data-act=ptShare]", 700)
      px = await pg.evaluate("async () => { const m = await createImageBitmap(LASTF), c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const g = c.getContext('2d'); g.drawImage(m, 0, 0); return [m.width, m.height, ...g.getImageData(3, 1500, 1, 1).data.slice(0, 3), ...g.getImageData(1076, 1500, 1, 1).data.slice(0, 3)]; }")
      check("son image sort en 1080 × 1920 avec le dégradé", px[:2] == [1080, 1920] and px[2] > 245 and px[4] < 10 and px[7] > 245 and px[5] < 10, px)
      check("rien sous le bouton « Partager » avec le choix du modèle", await J("(() => { const a = document.querySelector('.ptfmt').getBoundingClientRect(), b = document.querySelector('.finbtns button').getBoundingClientRect(); return b.top - a.bottom; })()") >= 0)
      await A("CD_MODELES.push({ id: 'x', name: 'X', for: ckGet(L).k, draw: () => ({ w: 1080, h: 1080, bg: null, items: [{ t: 't', x: 1, y: 1, fs: 9, fw: 400, fill: '#FFFFFF', s: 'RESERVE' }] }) }); render()"); check("modèle réservé à un style : pris tout seul pour cette carte, absent du choix", "RESERVE" in await pg.inner_html(".ptit:nth-child(2)") and await pg.locator(".ptmod button").count() == 2)
      await A("CD_MODELES.splice(2); render()"); check("modèle retiré plus tard : retour au premier, sans erreur", await pg.locator(".ptit svg").count() == 2 and await pg.locator(".ptmod").count() == 0)

      print("\n===== 6 bis 2. la photo de la couverture =====")
      await fresh(); sent = []; pg.on("request", lambda r: sent.append(r.url) if not r.url.startswith(("data:", "blob:", f"http://127.0.0.1:{PORT}/")) else None)
      await A("window.L = live(FULL); ACT.finishW(); ACT.finEnd(); ptOpen(L, 'workout')"); check("sans photo : fond uni, et « Ajouter ma photo »", "Ajouter ma photo" in await app() and await pg.locator(".ptit image:not([data-ill])").count() == 0)
      docs = await J("JSON.stringify(Store.docs)"); await pg.set_input_files("[data-couv]", files=[{"name": "p.jpg", "mimeType": "image/jpeg", "buffer": PHOTO}]); await pg.wait_for_timeout(900)
      check("la photo choisie remplit la couverture", await pg.locator(".ptit:first-child image:not([data-ill])").count() == 1 and await pg.locator(".ptit:nth-child(2) image:not([data-ill])").count() == 0 and "Ma photo" in await app()); await shot("16-couverture-photo")
      check("la photo n'est ni dans la synchro, ni dans la sauvegarde", await J("JSON.stringify(Store.docs)") == docs and "image/jpeg" not in docs and await J("DON.pack ? JSON.stringify(DON.pack(Store.docs)).includes('image/jpeg') : null") is not True)
      check("infos cachées de la photo (lieu) perdues", b"Exif" in PHOTO and "Exif" not in await J("atob(CP.m[L].src.split(',')[1]).slice(0, 4000).replace(/[^ -~]/g, '')"), await J("CP.m[L].src.length"))
      PIX = "async () => { const m = await createImageBitmap(LASTF), c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const g = c.getContext('2d'); g.drawImage(m, 0, 0); return [m.width, m.height, ...g.getImageData(540, 700, 1, 1).data]; }"
      await pg.wait_for_timeout(500); await A("SHARED.length = 0"); await click("[data-act=ptShare]", 900); a = await pg.evaluate(PIX); check("image partagée : 1080 × 1920, la photo est dedans, en couleur", a[:2] == [1080, 1920] and a[5] == 255 and max(a[2:5]) - min(a[2:5]) > (5 if os.environ.get("PHOTO") else 25), a)
      await click("[data-k=bw]", 900); await click("[data-act=ptShare]", 900); a = await pg.evaluate(PIX); check("« Noir et blanc » : l'image partagée est grise", max(a[2:5]) - min(a[2:5]) < 6 and a[2] > 15, a); await shot("17-couverture-nb")
      await A("S.fin = { id: L, msg: '' }; ckWin(L); ckOpen(L); S.tab = 'fin'; render()"); check("« Bien joué ! » montre la couverture avec la photo", await pg.locator(".fincard image:not([data-ill])").count() == 1); await shot("19-fin-couverture-photo")
      await A("S.fin = null; ACT.tab({ dataset: { v: 'progress', sub: 'seances' } }); CP.m = {}; ACT.album()"); await pg.wait_for_timeout(500); check("« Mes cartes » montre la couverture avec la photo", await pg.locator(".ckit image").count() == 1); await shot("21-collection-photo"); await A("Store.del('card-' + L); ptOpen(L, 'workout')"); await pg.wait_for_timeout(200)
      await click("[data-act=cpOpen]", 300); await shot("18-ma-photo"); x0 = await J("CP.m[L]"); r = await pg.locator("#cpBox").bounding_box(); cx, cy = r["x"] + r["width"] / 2, r["y"] + r["height"] / 2
      await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(cx + 30, cy, steps=4); await pg.mouse.up(); await pg.wait_for_timeout(200); x1 = await J("CP.m[L]"); check("glisser déplace la photo", x1["x"] < x0["x"] and x1["y"] == x0["y"], [x0["x"], x1["x"]])
      await pg.evaluate("() => { const z = document.getElementById('cpZ'); z.value = 2; z.dispatchEvent(new Event('input', { bubbles: true })); z.dispatchEvent(new Event('change', { bubbles: true })); }"); await click("[data-act=cpOk]"); check("zoomer change la photo", (await J("CP.m[L].z")) == 2)
      L2 = await J("L"); x2 = await J("CP.m[L]"); await pg.reload(); await pg.wait_for_timeout(500); await pg.evaluate("id => { window.L = id; ptOpen(id, 'workout'); }", L2); await pg.wait_for_timeout(700); x = await J("CP.m[L]"); check("photo et cadrage gardés après rechargement", x and x == x2 and await pg.locator(".ptit image:not([data-ill])").count() == 1)
      await click("[data-k=tr]", 300); check("transparent : le texte seul, sans la photo", await pg.locator(".ptit image:not([data-ill])").count() == 0); await click("[data-act=cpOpen]"); check("rouvrir « Ma photo » la remet", await pg.locator(".ptit image:not([data-ill])").count() == 1); await click("[data-act=cpDel]", 400)
      check("« Retirer » : la photo est effacée de l'appareil", await pg.locator(".ptit image:not([data-ill])").count() == 0 and "Ajouter ma photo" in await app() and await pg.evaluate("cpTx('readonly', s => s.count())") == 0)
      await pg.set_input_files("[data-couv]", files=[{"name": "x.jpg", "mimeType": "image/jpeg", "buffer": b"pas une image"}]); await pg.wait_for_timeout(400); check("fichier illisible : un message, rien de cassé", "pas pu être lue" in await toast() and "Ajouter ma photo" in await app()); check("aucun envoi vers l'extérieur avec la photo", not sent, sent[:3])
      x = await pg.evaluate("D => D.map(d => JSON.stringify(cdCard(crCouv(d, {}), { sq: true, who: 'Zoé' })))", [c["d"] for c in CASES if any(e["sets"] for e in c["d"]["ex"])])
      js = f"""import {{ readFileSync as R }} from 'node:fs'; import {{ crCouv }} from '{MOBU}/carte-couverture.ts'; import {{ cdCard }} from '{MOBU}/carte-modeles.ts'; process.stdout.write(JSON.stringify(JSON.parse(R('{MOBF}/cartes.cases.json')).filter(c => c.d.ex.some(e => e.sets.length)).map(c => JSON.stringify(cdCard(crCouv(c.d, {{}}), {{ sq: true, who: 'Zoé' }})))));"""
      r = subprocess.run(["node", "--input-type=module", "-"], input=js, capture_output=True, text=True, encoding="utf-8"); check(f"couverture : même dessin web et iPhone ({len(x)} séances)", r.returncode == 0 and json.loads(r.stdout) == x, r.stderr[-300:])

      print("\n===== 6 ter. collection =====")
      await fresh(); check("aucune carte gagnée : pas de ligne « Mes cartes »", await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } })") == 1 and "Mes cartes" not in await app())
      before = await J("Store.docs"); await A("window.L = live(FULL); ACT.finishW(); ACT.finEnd()"); c1 = await J("ckGet(L)"); after = await J("Store.docs")
      check("aucune donnée d'avant n'est changée", all(after.get(k) == v for k, v in before.items() if k not in ("profile",)) and set(after) - set(before) == {await J("L"), "card-" + await J("L")}, set(after) - set(before))
      check("partir sans partager : la carte reste, déjà ouverte", c1 and c1.get("o", 0) > 0); await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } })"); check("Progrès › Séances : « Mes cartes »", "Mes cartes" in await app()); await click("[data-act=album]"); check("la collection montre la carte, sans pochette à ouvrir", "À ouvrir" not in await app()); await shot("14-collection")
      await click("[data-act=ckTap]", 300); check("un toucher l'ouvre et montre la carte", await J("S.tab") == "partage" and await J("ptCards()[S.pt.i].k") == c1["k"] and await J("!!ckGet(L).o")); await click("[data-act=ptBack]"); check("‹ Retour : la collection, carte ouverte", await pg.locator(".ckit > svg").count() == 1)
      txt = await J("JSON.stringify(crGagne(crData(L), ckGet(L), {}))"); await pg.reload(); await pg.wait_for_timeout(500); await pg.evaluate("Store.docs && 1"); L1 = await J("ckList()[0].id")
      check("après rechargement : la même carte, mot pour mot", await J(f"JSON.stringify(crGagne(crData('{L1}'), ckGet('{L1}'), {{}}))") == txt)
      await pg.evaluate("id => { window.L = id; window.OLD = clone(Store.get(id)); Store.del(id); render(); }", L1); check("séance supprimée : sa carte n'est plus montrée, son document reste", await J("ckList().length") == 0 and await J("!!ckGet(L)")); await A("Store.set(L, OLD); render()"); check("suppression annulée : la carte revient, la même", await J("JSON.stringify(crGagne(crData(L), ckGet(L), {}))") == txt)
      await A("Store.set('card-' + L, { k: 'ko', t: 'a', at: 1, o: 2 }); const w = clone(OLD); w.ex = w.ex.slice(0, 1).map(e => Object.assign({}, e, { sets: e.sets.map(s => Object.assign({}, s, { w: 5, r: 3 })) })); Store.set(L, w)"); check("séance corrigée, record disparu : plus de K.O., une autre carte vraie", await J("crHist(crData(L), ckGet(L), {}).k") in ("tour", "monstre", "une")); await A("Store.set(L, OLD)"); check("… et le K.O. revient si on remet la séance", await J("crHist(crData(L), ckGet(L), {}).k") == "ko")
      await pg.evaluate(SEED); await A("ctMisDeCote.montrer = true; window.L2 = L; for (let i = 0; i < 30; i++) { const s = Date.now() - (60 - i) * 864e5, id = 'w-' + s; Store.set(id, { name: 'S' + i, start: s, end: s + 36e5, live: false, ex: [{ id: 'bench_press', sets: [st(s, 50, 8)] }] }); ckWin(id); ckOpen(id); } ctMisDeCote.montrer = false")
      ks = await J("ckList().map(x => x.c.k)"); D0 = await J("JSON.stringify(ckList().map(x => x.c))"); check("30 séances de suite (réglage rallumé) : jamais deux fois le même style à la suite", all(a != b for a, b in zip(ks[:30], ks[1:30])) and len(set(ks)) >= 3, ks); t0 = time.time(); await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } }); ACT.album()"); await pg.wait_for_timeout(100); check("31 cartes : 12 montrées, puis « Voir les autres »", await pg.locator(".ckit").count() == 12 and "Voir les 19 autres" in await app(), [await pg.locator(".ckit").count(), time.time() - t0]); await shot("20-collection-couvertures")
      T = await J("[...document.querySelectorAll('.ckit > svg')].map(e => e.textContent)"); check("anciens types de cartes : tous montrés en couverture, documents inchangés", len(T) == 11 + (0 if await pg.locator(".ckbag").count() else 1) and all("Séance n° " in x for x in T) and await J("JSON.stringify(ckList().map(x => x.c))") == D0, T[:2])
      r = await J("""(() => { ctMisDeCote.montrer = false; const bad = [], seen = new Set(), OLD_K = ['tour', 'ko', 'une', 'avis', 'monstre'], X = ['bench_press', 'row_neutral_close', 'f_Band_Assisted_Pull-Up'], MOTS = /hippopotame|éléphant|girafe|vache|valise|On recherche|K\\.O\\.|monstre|La Fonte|Récompense|litre/i; let n = 0;
        for (let i = 0; i < 240; i++) { const s = new Date(2024, 0, 1, 18).getTime() + i * 2 * 864e5, id = 'w-' + s, ex = X.slice(0, 1 + i % 3).map((x, k) => ({ id: x, sets: Array.from({ length: 1 + (i + k) % 4 }, (_, q) => st(s, i % 11 ? 20 + (i * 7 + k * 5) % 60 : 0, 5 + (i + q) % 8)) }));
          Store.set(id, { name: 'E' + i, start: s, end: s + (20 + i % 100) * 6e4, live: false, ex }); if (i % 2) Store.set('card-' + id, { k: OLD_K[i % 5], t: 'a1', p: 'a', at: 1, o: 1 }); else { ckWin(id); ckOpen(id); }
          S.pt = { id, i: 0 }; const L = ptCards(), c = crGagne(crData(id), ckGet(id), {}), h = ckPic(id) + L.map(k => cdSvg(crDraw(k, crOpts(), id))).join(''); n++; seen.add(c.name); if (L.length !== 1 || L[0].k !== 'couv' || c.k !== 'couv' || (i % 2 === 0 && ckGet(id).k !== 'couv') || MOTS.test(h) || h.includes('<circle')) bad.push([i, L.map(x => x.k), c.name]); }
        return { n, bad, titres: seen.size }; })()"""); check(f"240 séances d'exemple : jamais une carte mise de côté ({isinstance(r, dict) and r.get('titres')} titres différents)", isinstance(r, dict) and r["n"] == 240 and not r["bad"] and r["titres"] > 15, r)
      r = await J("DON.pack ? JSON.stringify(DON.pack(Store.docs)).includes('card-') : 'pas de DON.pack'"); check("la sauvegarde de l'app contient les cartes", r is True, r)
      check("web = iPhone : fichiers cartetirage.js et cartecouverture.js à jour", subprocess.run(["node", os.path.join(D, "gen_cartetirage.mjs"), "--check"], capture_output=True).returncode == 0)

      print("\n===== 7. petit écran 375 × 667 =====")
      await pg.set_viewport_size({"width": 375, "height": 667}); await fresh(); await A("window.L = live(FULL); ACT.finishW()"); await pg.wait_for_timeout(200); await shot("12-fin-375")
      await A("ptOpen(L, 'workout')"); await pg.wait_for_timeout(300); await shot("13-partage-375"); ov = await J("(() => { const a = document.querySelector('.ptfmt').getBoundingClientRect(), b = document.querySelector('.finbtns button').getBoundingClientRect(); return Math.round(b.top - a.bottom); })()"); check("rien sous le bouton « Partager »", ov >= 0, ov)
      await pg.set_viewport_size({"width": 390, "height": 844})

      print("\n===== 8. pont de l'app iPhone =====")
      await fresh(); await A("window.ReactNativeWebView = { postMessage: m => { (window.MSG = window.MSG || []).push(m); } }; window.MUSCU_EXPO = true"); await pg.evaluate(pont()); await pg.wait_for_timeout(100)
      async def call(fn, *a):
        return await pg.evaluate("async ([f, a]) => { window.MSG = []; window.__mb.call('t', f, a); for (let i = 0; i < 40; i++) { const m = MSG.map(x => JSON.parse(x)).find(x => x.id === 't'); if (m) return m.error ? 'ERREUR ' + m.error : m.value; await new Promise(r => setTimeout(r, 50)); } return 'pas de réponse'; }", [fn, list(a)])
      await A("window.L = live(FULL)"); r = await call("finishLive", False, None);
      check("finishLive rend l'identifiant de la séance enregistrée", isinstance(r, dict) and r.get("ok") and r.get("id") == await J("L") and r.get("past") is False, r)
      check("dans l'app iPhone, l'écran web ne s'ouvre pas", await J("S.tab") != "fin")
      d = await call("finData", await J("L")); w = await J("(() => { const d = crData(L); d.ex.forEach(e => { e.sets = e.sets.map(s => { const o = { w: s.w, r: s.r }; ['sec', 'km', 'k', 'rp'].forEach(k => { if (s[k]) o[k] = s[k]; }); return o; }); }); return d; })()")
      if isinstance(d, dict): o = d.pop("opts", None); won = d.pop("won", 0); prev = d.pop("prev", 0); now = d.pop("now", 0); w.pop("now"); dd = [(a['id'], k, a[k], b[k]) for a, b in zip(d['ex'], w['ex']) for k in a if a[k] != b.get(k)] + [(k, d.get(k), w.get(k)) for k in set(d) | set(w) if k != 'ex' and d.get(k) != w.get(k)]; check("finData = les mêmes données que sur le web", not dd and len(d['ex']) == len(w['ex']) and won is None and prev == [], [dd[:3], won, prev]); check("choix des cartes rendus", o == {"sq": False, "tr": False, "bw": False, "hide": False, "show": False, "who": "", "m": "", "np": False}, o)
      else: check("finData", False, d)
      a = await call("cardWin", await J("L"), {"k": "une", "t": "a1", "p": "a"}); b2 = await call("cardWin", await J("L"), {"k": "tour"}); check("cardWin : range la carte une seule fois ; la même que voit le web", a["k"] == "une" and b2 == a and await J("ckGet(L).t") == "a1", [a, b2])
      c = await call("cardOpen", await J("L")); check("cardOpen : ouverte, et finData la rend", c.get("o", 0) > 0 and (await call("finData", await J("L")))["won"] == c, c); check("cardWin : jamais pour une séance inconnue", await call("cardWin", "w-1", {"k": "une"}) is None)
      im = await pg.evaluate("() => { const c = document.createElement('canvas'); c.width = 40; c.height = 60; c.getContext('2d').fillRect(0, 0, 40, 60); return c.toDataURL('image/jpeg'); }"); await call("cardPhoto", await J("L"), {"src": im, "w": 40, "h": 60, "x": 0.5, "y": 0.5, "z": 1}); await pg.wait_for_timeout(300); await call("cardPhoto", await J("L"), {"x": 0.2, "y": 0.5, "z": 2}); await pg.wait_for_timeout(200); a = await J("CP.m[L]"); await call("cardPhoto", await J("L"), None); await pg.wait_for_timeout(200)
      check("cardPhoto : photo choisie dans l'app iPhone → « Mes cartes », cadrage suivi, puis retirée", a["w"] == 40 and a["z"] == 2 and a["x"] == 0.2 and a["nb"].startswith("data:image/jpeg") and await J("CP.m[L]") is None, a and {k: a[k] for k in "whxyz"})
      await call("cardOpts", {"tr": True}); await call("cardOpts", {"who": "Zoé"}); check("cardOpts garde les choix dans le profil, un par un", await J("crOpts()") == {"sq": False, "tr": True, "bw": False, "hide": False, "show": False, "who": "Zoé", "m": "", "np": False}, await J("profile().card"))
      check("finData : séance inconnue ou en cours → rien", await call("finData", "w-1") is None)
      check("app iPhone sans les cartes : « Partager » caché dans l'historique ; avec : l'app l'ouvre", await J("mfCanShare(L)") is False and await J("(() => { window.MUSCU_CARDS = true; const r = mfCanShare(L); window.MSG = []; ACT.mfShare({ dataset: { v: L } }); return r && MSG.some(m => m.includes('\"cards\"') && m.includes(L)) && S.tab !== 'partage'; })()"), await J("window.MSG"))

      print("\n===== 9. couleurs, tailles, erreurs =====")
      check(f"textes assez contrastés, rien ne dépasse, zones de 44 px ({len(SEEN)} écrans)", not LOW, LOW); check("aucune erreur JavaScript", not errs, errs[:3])
      if SHOTS:
        await pg.evaluate("window.ReactNativeWebView = undefined; window.MUSCU_EXPO = false")
        # images exportées, comme elles partent au partage
        for n, o, ph in (("image-couverture-photo", "{}", 1), ("image-couverture-nb", "{ bw: true }", 1), ("image-couverture-sans-photo", "{}", 0), ("image-couverture-sans-photo-carree", "{ sq: true }", 0), ("image-couverture-photo-carree", "{ sq: true }", 1)):
          x = await pg.evaluate(f"async b64 => {{ const o = {o}; if ({ph}) {{ const p = await cpLire(await (await fetch('data:image/jpeg;base64,' + b64)).blob()); o.photo = Object.assign(p, {{ src: o.bw ? p.nb : p.src }}); }} const b = await cdPng(cdCard(crCouv(crData(L), {{}}), o)); return await new Promise(r => {{ const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(b); }}); }}", base64.b64encode(PHOTO).decode()); open(os.path.join(SHOTS, n + ".png"), "wb").write(base64.b64decode(x))
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} vérifications OK, {len(RES['bad'])} en échec" + (" : " + " ; ".join(RES["bad"]) if RES["bad"] else "")); sys.exit(1 if RES["bad"] else 0)

if __name__ == "__main__": asyncio.run(main())
