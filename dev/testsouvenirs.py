# Les photos et le petit mot d'une séance (« Ta séance », puis la page de la séance), 31/12/2026 : gardés sur l'appareil, jamais la séance perdue.
# Lancer : cd dev && python3 build.py --local && PORT=8848 python3 testsouvenirs.py   (SHOTS=<dossier> pour les captures)
# Mise à jour et « Supprimer mon compte » (C2, C4) n'existent que dans l'app en ligne : python3 build.py --pwa && PWA=1 PORT=8848 python3 testsouvenirs.py
import asyncio, base64, io, json, os, socket, subprocess, sys, time
from testmodifseance import CHROME, D, PAGE, PWA
from testfinseance import SEED

PORT = int(os.environ.get("PORT", "8848")); SHOTS = os.environ.get("SHOTS"); RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:500]})" if not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

def photo(c, w=1200, h=1600, tourne=False): # une fausse photo de salle, avec un lieu caché (GPS) et une marque d'appareil
  from PIL import Image, ImageDraw
  im = Image.new("RGB", (w, h)); d = ImageDraw.Draw(im)
  for y in range(h): d.line([(0, y), (w, y)], fill=tuple(max(0, x - y // 14) for x in c))
  d.ellipse([w * .4, h * .2, w * .6, h * .36], fill=(230, 180, 150)); d.rounded_rectangle([w * .32, h * .37, w * .68, h * .85], w // 12, fill=(60, 80, 110))
  e = Image.Exif(); e[0x010F] = "Exif-test"; g = e.get_ifd(0x8825); g[1] = "N"; g[2] = (40.0, 26.0, 0.0); g[3] = "W"; g[4] = (3.0, 41.0, 0.0)
  if tourne: e[0x0112] = 6
  b = io.BytesIO(); im.save(b, "JPEG", quality=88, exif=e); return b.getvalue()
P = [photo(c) for c in ((214, 150, 90), (120, 170, 190), (170, 140, 200), (200, 200, 120), (90, 190, 130))]
F = lambda i: {"name": f"p{i}.jpg", "mimeType": "image/jpeg", "buffer": P[i]}
FULL = "mk([3,3,3,3,3,3], 52)"; PART = "mk([3,3,1,0,0,0], 44)"

async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", service_workers="block", device_scale_factor=2 if SHOTS else 1); pg = await ctx.new_page(); errs = []; pg.set_default_timeout(5000); pg.set_default_navigation_timeout(30000); pg.on("pageerror", lambda e: errs.append(str(e)))
      sent = []; pg.on("request", lambda r: sent.append(r.url) if not r.url.startswith(("data:", "blob:", f"http://127.0.0.1:{PORT}/")) else None)
      async def J(x):
        try: return json.loads(await pg.evaluate(f"(async () => JSON.stringify(await ({x})) ?? 'null')()"))
        except Exception as e: return f"ERREUR {str(e)[:300]}"
      async def A(x): await pg.evaluate(f"(() => {{ {x}; }})()")
      async def ready(): await pg.wait_for_function("typeof ACT === 'object' && document.readyState === 'complete'"); await pg.wait_for_timeout(200)
      async def relance(): # l'appli fermée puis rouverte sur la page de la séance L
        l = await J("L"); await pg.reload(); await ready(); await pg.evaluate("id => { window.L = id; }", l)
      async def fresh():
        if f":{PORT}/" not in pg.url: await pg.goto(f"http://127.0.0.1:{PORT}/{PAGE}"); await ready()
        await pg.evaluate("async () => { for (const [f, t] of [[svnTx, 0], [cpTx, 0]]) await f('readwrite', s => s.clear()); localStorage.clear(); sessionStorage.clear(); localStorage.setItem('muscu_lang', 'fr-FR'); }"); await pg.reload(); await ready(); await pg.evaluate(SEED); await pg.wait_for_timeout(80)
      async def fin(m=FULL): await A(f"window.L = {m}; ACT.fsGo()"); await pg.wait_for_timeout(750)
      async def menu(): # toucher la case : le menu du téléphone s'ouvre, comme pour de vrai
        async with pg.expect_file_chooser() as fc: await pg.locator(".snadd").first.click()
        return await fc.value
      async def donne(m, *L): await m.set_files([F(i) if isinstance(i, int) else i for i in L]); await pg.wait_for_timeout(900)
      async def add(*L): await donne(await menu(), *L)
      async def click(sel, wait=250): await pg.locator(sel).first.click(); await pg.wait_for_timeout(wait)
      async def app(): return " ".join((await pg.inner_text("#app")).split())
      async def toast(): return " | ".join(await pg.locator(".toast").all_inner_texts()).replace("\u00a0", " ")
      async def n(): return await pg.locator(".sn .snrow img").count()
      async def shot(k):
        if not SHOTS: return
        os.makedirs(SHOTS, exist_ok=True); await pg.mouse.move(1, 1)
        for d in ("clair", "sombre"): await A(f"localStorage.setItem('muscu_theme', '{d}'); applyTheme()"); await pg.wait_for_timeout(350); await pg.screenshot(path=os.path.join(SHOTS, f"{k}-{d}.png"))
        await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme()")
      SAUF = "(() => { const w = Store.get(L); return [w.live, w.ex.reduce((a, e) => a + e.sets.length, 0)]; })()"

      print("\n===== 1. ajouter jusqu'à trois photos =====")
      await fresh(); await fin(PART); docs = await J("JSON.stringify(Store.docs)"); await shot("01-ta-seance")
      a = await (await menu()).element.evaluate("e => [e.accept, e.multiple, e.hasAttribute('capture')]"); check("le menu normal du téléphone : des images, plusieurs, sans forcer l'appareil photo", a == ["image/*", True, False], a)
      await add(0); check("une photo : elle s'affiche, avec sa croix et une case pour la suivante", await n() == 1 and await pg.locator(".snrow [data-act=snDel]").count() == 1 and await pg.locator(".snrow .snadd").count() == 1)
      await add(1, 2); check("trois photos : plus de case « Ajouter »", await n() == 3 and await pg.locator(".snadd").count() == 0); await shot("02-trois-photos")
      check("on voit que la rangée continue (la photo suivante dépasse)", await J("(() => { const r = document.querySelector('.snrow'); return r.scrollWidth > r.clientWidth && document.documentElement.scrollWidth <= innerWidth; })()"))
      check("rien dans la séance, la synchro ni la sauvegarde", await J("JSON.stringify(Store.docs)") == docs and await J("typeof DON === 'object' && DON.pack ? JSON.stringify(DON.pack(Store.docs)).includes('image/jpeg') : false") is False)
      x = await J("svnLoad(L).then(r => r.ph.map(p => { const t = atob(p.src.split(',')[1]); return [t.includes('Exif'), t.includes('GPS'), p.src.length]; }))")
      check("le lieu et les infos cachées ne sont pas gardés", b"Exif" in P[0] and isinstance(x, list) and len(x) == 3 and not any(y[0] or y[1] for y in x), x)
      await click(".snrow figure:nth-child(2) [data-act=snDel]", 500); check("la croix retire la photo, avec « Annuler »", await n() == 2 and "Photo retirée" in await toast(), await toast()); k1 = await J("SVN.m[L].ph.map(p => p.src.length)")
      await click(".toast button", 500); k2 = await J("SVN.m[L].ph.map(p => p.src.length)"); check("« Annuler » la remet à la même place", await n() == 3 and [k2[0], k2[2]] == k1, [k1, k2])

      print("\n===== 2. trop de photos, fichier illisible, photo tournée =====")
      await fresh(); await fin(); await add(0, 1, 2, 3, 4); check("cinq photos choisies : trois gardées, un message le dit", await n() == 3 and "Trois photos au plus." in await toast(), await toast())
      await fresh(); await fin(); await add({"name": "x.jpg", "mimeType": "image/jpeg", "buffer": b"pas une image"}); check("fichier illisible : un message, rien de cassé", await n() == 0 and "pas pu être lue" in await toast() and await pg.locator(".snadd.big").count() == 1 and await pg.locator(".snadd.wait").count() == 0, await toast())
      await add({"name": "x.jpg", "mimeType": "image/jpeg", "buffer": b"non"}, 1); check("une illisible et une bonne : la bonne est gardée", await n() == 1)
      await fresh(); await fin(); await add({"name": "t.jpg", "mimeType": "image/jpeg", "buffer": photo((200, 120, 80), 1600, 1200, True)}); s = await J("(() => { const i = document.querySelector('.snrow img'); return [i.naturalWidth, i.naturalHeight]; })()"); check("photo prise téléphone debout : elle reste debout", s == [1200, 1600], s)
      await fresh(); await fin(); await add({"name": "g.jpg", "mimeType": "image/jpeg", "buffer": photo((200, 120, 80), 4000, 3000)}); s = await J("(() => { const i = document.querySelector('.snrow img'); return [i.naturalWidth, i.naturalHeight, i.src.length]; })()"); check("grande photo : copie réduite à 1600 points", isinstance(s, list) and s[:2] == [1600, 1200] and s[2] < 1.5e6, s)

      print("\n===== 3. le petit mot =====")
      MOT = "Super séance, <b>merci</b> Zoé 💪"
      await fresh(); await fin(); await pg.locator(".snmot textarea").click(); await pg.keyboard.type("Super"); await add(0); check("ajouter une photo pendant qu'on écrit : le mot reste", await pg.input_value(".snmot textarea") == "Super")
      await pg.fill(".snmot textarea", MOT); await click("[data-act=finNext]", 500); check("« Continuer » : la carte, sans photo ni mot dessus", await pg.locator(".fincard image:not([data-ill])").count() == 0 and "Super" not in await app()); await shot("03-carte")
      check("gardé avec la séance", (await J("svnLoad(L)"))["note"] == MOT, await J("svnLoad(L).then(r => r.note)"))
      await fresh(); await fin(); await pg.fill(".snmot textarea", "Vite"); await relance(); check("appli fermée tout de suite après avoir écrit : le mot est gardé", (await J("svnLoad(L)")).get("note") == "Vite", await J("svnLoad(L).then(r => r.note)"))
      await fresh(); await fin(); await pg.fill(".snmot textarea", "x" * 260); m = await pg.input_value(".snmot textarea"); await pg.locator(".snmot textarea").blur(); await pg.wait_for_timeout(300); check("200 lettres au plus, la case grandit", len((await J("svnLoad(L)"))["note"]) == 200 and await J("(() => { const t = document.querySelector('.snmot textarea'); return t.scrollHeight <= t.clientHeight + 2 && document.documentElement.scrollWidth <= innerWidth; })()"), len(m))

      print("\n===== 4. la page de la séance, plus tard =====")
      await fresh(); await fin(); await add(0, 1); await pg.fill(".snmot textarea", MOT); await click("[data-act=finNext]", 700); await click("[data-act=finEnd]", 300); await relance(); await A("ACT.openHist({ dataset: { v: L } })"); await pg.wait_for_timeout(500)
      check("après réouverture : les photos et le mot sont sur la page de la séance, sans bouton", await n() == 2 and MOT in await app() and await pg.locator(".sn button, .sn label").count() == 0, await app()); await shot("04-page-de-la-seance")
      check("le mot est écrit tel quel (aucun code lancé)", await pg.locator(".sndit b").count() == 0)
      await click("[data-act=mfMenu]"); check("⋯ : « Photos et petit mot »", await pg.locator("#sheet [data-act=snOpen]").inner_text() == "Photos et petit mot"); await shot("05-menu")
      await click("#sheet [data-act=snOpen]", 400); await add(2); await pg.fill(".snmot textarea", "Autre"); await shot("06-modifier"); await click("[data-act=snOk]", 400); check("on peut les changer après coup", await n() == 3 and "Autre" in await app() and await pg.locator(".sn textarea").count() == 0)
      check("la séance n'a pas bougé", await J(SAUF) == [False, 18])
      await A("window.V = workouts().find(w => w._id !== L)._id; ACT.openHist({ dataset: { v: V } })"); await pg.wait_for_timeout(400); check("une autre séance : ni ces photos, ni ce mot, aucun vide", await n() == 0 and await J("document.querySelector('.sn').getBoundingClientRect().height") == 0, await J("document.querySelector('.sn').getBoundingClientRect().height"))

      print("\n===== 5. « Annuler » la fin, puis finir plus tard =====")
      await fresh(); await fin(PART); await add(0); await pg.fill(".snmot textarea", "Presque"); await pg.wait_for_timeout(100); on = await J("fsUndoOn()"); await A("ACT.finUndo()"); await pg.wait_for_timeout(400); check("la séance reprend", on and await J("!!liveWorkout()"), on)
      await A("ACT.fsGo()"); await pg.wait_for_timeout(800); check("terminée de nouveau : la photo et le mot sont toujours là", await n() == 1 and await pg.input_value(".snmot textarea") == "Presque")

      print("\n===== 6. plus de place, pas de réseau, stockage refusé =====")
      await fresh(); await fin(); await add(0); await pg.evaluate("() => { const o = IDBObjectStore.prototype.put; window.RENDS = () => { IDBObjectStore.prototype.put = o; }; IDBObjectStore.prototype.put = function () { throw new DOMException('plein', 'QuotaExceededError'); }; }"); await add(1)
      check("téléphone plein : la photo en trop n'est pas gardée, un message le dit, la première reste", await n() == 1 and "plus de place" in await toast(), [await n(), await toast()]); await shot("07-plein")
      await pg.fill(".snmot textarea", "Essai"); await pg.locator(".snmot textarea").blur(); await pg.wait_for_timeout(400); check("téléphone plein : le mot est quand même gardé à part", "Ton mot" not in await toast() and await J("svnBr()[L]") == "Essai", await toast())
      check("téléphone plein : la séance est entière", await J(SAUF) == [False, 18]); await A("RENDS()"); await click("[data-act=finNext]", 400); check("et on peut continuer", await pg.locator(".fincard").count() == 1)
      await relance(); r = await J("svnLoad(L)"); await pg.wait_for_timeout(600); check("après réouverture : la séance, la première photo et le mot, rangé pour de bon", await J(SAUF) == [False, 18] and len(r["ph"]) == 1 and r["note"] == "Essai" and await J("svnTx('readonly', s => s.get(L)).then(r => r.note)") == "Essai" and await J("svnBr()") == {}, r["note"])
      await fresh(); await fin(); await add(0); await pg.evaluate("() => { IDBObjectStore.prototype.put = () => { throw new DOMException('plein', 'QuotaExceededError'); }; const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'muscu_snmot') throw new DOMException('plein', 'QuotaExceededError'); return s.call(this, k, v); }; }")
      await pg.fill(".snmot textarea", "Perdu"); await pg.locator(".snmot textarea").blur(); await pg.wait_for_timeout(400); check("plus aucune place : un message le dit, la séance est entière", "Ton mot" in await toast() and await J(SAUF) == [False, 18], await toast()); await pg.reload(); await ready()
      await fresh(); await pg.evaluate("Object.defineProperty(window, 'indexedDB', { value: { open() { throw new Error('refusé'); } }, configurable: true }); SVN.db = null"); await fin(); await add(0)
      check("stockage refusé (navigation privée) : un message, la séance est enregistrée, on continue", await J(SAUF) == [False, 18] and "plus de place" in await toast() and await pg.locator("[data-act=finNext]").count() == 1, await toast()); await click("[data-act=finNext]", 400); check("… jusqu'à la carte", await pg.locator(".fincard").count() == 1)
      await pg.reload(); await ready(); await fresh(); await ctx.set_offline(True); await fin(); await add(0); await pg.fill(".snmot textarea", "Sans réseau"); await pg.locator(".snmot textarea").blur(); await pg.wait_for_timeout(300); r = await J("svnLoad(L)"); await ctx.set_offline(False); check("sans réseau : photo et mot gardés", len(r["ph"]) == 1 and r["note"] == "Sans réseau", r["note"])

      await fresh(); await fin(); await add(0); await J("svnMotSave(L, 'a')"); await pg.evaluate("s => cpPut({ id: L, src: s })", "data:,x"); await A("Store.docs = {}; localStorage.removeItem('muscu_v1')"); await J("svnOublie([L])"); check("compte supprimé en effaçant l'appareil : photos et mot effacés aussi", await J("Promise.all([svnTx('readonly', s => s.count()), cpTx('readonly', s => s.count())])") == [0, 0])

      print("\n===== 7. l'ancienne photo de la carte =====")
      await fresh(); await fin(); await pg.evaluate("s => cpPut({ id: L, src: s, w: 60, h: 80, x: 0, y: 0, z: 1 })", "data:image/jpeg;base64," + base64.b64encode(P[3]).decode()); await relance(); await A("ACT.openHist({ dataset: { v: L } })"); await pg.wait_for_timeout(400)
      check("une photo déjà mise sur une carte n'est pas effacée : elle est avec sa séance", await n() == 1 and await J("cpTx('readonly', s => s.count())") == 1)
      await A("S.snEdit = L; render()"); await pg.wait_for_timeout(300); await click(".snrow [data-act=snDel]", 500); a0 = await n(); await click(".toast button", 500); check("la retirer se fait à la main, et « Annuler » la remet", a0 == 0 and await n() == 1 and await J("cpTx('readonly', s => s.count())") == 1, a0)

      print("\n===== 8. le pont de l'appli iPhone et Android =====")
      await fresh(); await fin(); r = await pg.evaluate("s => SVX.add(L, s)", "data:image/jpeg;base64," + base64.b64encode(P[0]).decode()); check("ajouter", r["say"] == "" and len(r["ph"]) == 1 and "Exif" not in base64.b64decode(r["ph"][0]["src"].split(",")[1]).decode("latin1"))
      r = await J("SVX.del(L, SVN.m[L].ph[0].k)"); r2 = await J("SVX.undo(L)"); check("retirer puis « Annuler »", len(r["ph"]) == 0 and len(r2["ph"]) == 1); check("le mot", await J("SVX.mot(L, 'Oui').then(() => SVX.get(L)).then(r => r.note)") == "Oui")

      print("\n===== 9. corrections de la relecture (31/12) =====")
      # C1 : la synchro redessine l'écran pendant que le menu photo est ouvert
      await fresh(); await fin(); m = await menu(); await A("render()"); await donne(m, 0); check("C1 : écran redessiné pendant que le menu est ouvert, la photo est gardée et affichée", await n() == 1 and len((await J("svnLoad(L)"))["ph"]) == 1, await n())
      await A("S.fin = null; S.snEdit = null; ACT.openHist({ dataset: { v: L } }); ACT.snOpen({ dataset: { v: L } })"); await pg.wait_for_timeout(300); m = await menu(); await A("render()"); await donne(m, 1); check("C1 : pareil depuis ⋯", await n() == 2, await n())
      m = await menu(); await A("ACT.snOk()"); await pg.wait_for_timeout(200); await donne(m, 2); check("C1 : page changée entre-temps, la photo va à la bonne séance", len((await J("svnLoad(L)"))["ph"]) == 3)
      # C2 : une mise à jour ne recharge pas la page pendant « Ta séance », la carte, « Partager » ou l'ajout de photos
      if PWA:
        vu = []
        async def neuve(rt): vu.append(1); await rt.fulfill(status=200, content_type="application/json", body='{"v":"zz-nouvelle"}')
        await pg.route("**/version.json*", neuve)
        async def maj(avant): # vrai = la page est restée
          l = await J("L"); await A("window.RESTE = 1; window._updReady = false" + ("; " + avant if avant else "")); await pg.wait_for_timeout(150); await A("checkUpdate()"); await pg.wait_for_timeout(1500); await ready(); await pg.evaluate("id => { window.L = id; if (!S.fin) S.fin = { id }; }", l); return await J("[window.RESTE === 1, !!window._updReady]")
        await fresh(); await A("window.LV = typeof BUILD_VERSION"); await fin(); r = [await maj("")]; await A("ACT.finNext()"); r.append(await maj("")); await A("ptOpen(L, 'histw')"); r.append(await maj("")); await A("S.fin = null; ACT.openHist({ dataset: { v: L } }); ACT.snOpen({ dataset: { v: L } })"); r.append(await maj(""))
        check("C2 : une nouvelle version attend (Ta séance, carte, Partager, photos depuis ⋯)", r == [[True, True]] * 4 and len(vu) >= 4, [r, len(vu)])
        await A("ACT.snOk()"); await pg.wait_for_timeout(200); l = await J("L"); r = await maj("ACT.tab({ dataset: { v: 'home' } })"); check("C2 : ailleurs, elle se fait toujours toute seule", r[0] is False, r)
        await fresh(); await A("ACT.tab({ dataset: { v: 'home' } }); window.RESTE = 1; checkUpdate()"); await pg.wait_for_timeout(250); await fin(); await pg.wait_for_timeout(900); check("C2 : « Terminer » touché juste avant le rechargement : la page reste", await J("window.RESTE === 1"))
        await pg.unroute("**/version.json*"); await pg.reload(); await ready()
      # C3 : ne dire « ta séance est bien là » que si c'est vrai
      await fresh(); await fin(); r = await J("(() => { const a = svnSay({ place: true }); Store.full = true; const b = svnSay({ place: true }); Store.full = false; return [a, b]; })()"); check("C3 : séance pas enregistrée, le message ne dit pas qu'elle est là", "bien là" in r[0] and "bien là" not in r[1] and "plus de place" in r[1], r)
      # C4 : « Supprimer mon compte » en effaçant l'appareil
      IMG = "data:image/jpeg;base64," + base64.b64encode(P[3]).decode()
      async def pose(*ids): await pg.evaluate("async ([L, s]) => { for (const id of L) { await svnEcrit(id, r => { r.note = 'x'; r.ph.push({ k: 'a', src: s }); }); await cpPut({ id, src: s, w: 60, h: 80, x: 0, y: 0, z: 1 }); } }", [list(ids), IMG])
      async def reste(): return await J("Promise.all([svnTx('readonly', s => s.getAllKeys()), cpTx('readonly', s => s.getAllKeys())]).then(L => L.map(x => x.sort()))")
      ESP = "window.ReactNativeWebView = { postMessage: m => { (window.MSG = window.MSG || []).push(JSON.parse(m)); } }; window.MUSCU_EXPO = true"
      if PWA:
        await fresh(); await fin(); l = await J("L"); await pose(l, "w-111", "w-222"); await A("localStorage.setItem('muscu_v1@autre', JSON.stringify({ 'w-222': { name: 'À quelqu’un d’autre', live: false, start: 1, end: 2, ex: [] } })); localStorage.setItem('muscu_meta@autre', JSON.stringify({ own: 'autre', upd: {}, dirty: {}, lastPull: null })); localStorage.setItem('muscu_snmot', JSON.stringify({ 'w-111': 'a', 'w-222': 'b' }))")
        await A(ESP); await J("MC.local(true)"); r = await reste(); check("C4 : photos et mots effacés, même ceux des séances déjà supprimées ; ceux d'un autre compte restent", r == [["w-222"], ["w-222"]] and await J("svnBr()") == {"w-222": "b"}, [r, await J("svnBr()")])
        m = await J("(window.MSG || []).filter(x => x.type.startsWith('couv'))"); check("C4 : l'app iPhone reçoit l'ordre d'effacer ses anciennes photos de carte, sauf celles d'un autre compte", any(x["type"] == "couvWipe" and x.get("keep") == ["w-222"] for x in m), m)
        await pg.reload(); await ready(); await fresh(); await fin(); l = await J("L"); await pose(l); await J("MC.local(false)"); check("C4 : « Garder mes données sur cet appareil » ne touche à rien", await reste() == [[l], [l]]); await pg.reload(); await ready()
      # C5 : séance supprimée, ses photos s'effacent quand « Annuler » n'est plus possible
      await fresh(); await fin(); l = await J("L"); await A("S.fin = null"); await A("Store.set('w-5', { name: 'Autre', live: false, start: 5, end: 6, warm: {}, notes: '', ex: [] })"); await pose(l, "w-5", "w-9"); await A("ACT.openHist({ dataset: { v: L } })"); await pg.wait_for_timeout(300)
      await A("mfDelete(L)"); await pg.wait_for_timeout(400); r = await reste(); await click(".toast button", 500); r2 = await reste(); await pg.wait_for_timeout(11500); T3 = [sorted([l, "w-5", "w-9"])] * 2
      check("C5 : supprimer puis « Annuler » rend tout, photos comprises, même après le délai", r == T3 and r2 == T3 and await reste() == T3 and await J("!!Store.get(L)"), [r, r2, await reste()])
      await A("mfDelete(L)"); await pg.wait_for_timeout(5500); r = await reste(); await pg.wait_for_timeout(6500); check("C5 : supprimée pour de bon : ses photos partent après le délai, pas avant ; les autres ne bougent pas", r == T3 and await reste() == [["w-5", "w-9"]] * 2, [r, await reste()])
      await fresh(); await fin(); l = await J("L"); await A("Store.set('w-5', { name: 'Autre', live: false, start: 5, end: 6, warm: {}, notes: '', ex: [] })"); await pose(l, "w-5"); await A("mfDelete(L)"); await pg.wait_for_timeout(200); await relance(); await pg.wait_for_timeout(11500); check("C5 : appli fermée juste après : effacées à l'ouverture suivante", await reste() == [["w-5"]] * 2, await reste())
      await fresh(); await fin(); l = await J("L"); await pose(l); await pg.evaluate("() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k.startsWith('muscu_v1')) throw new DOMException('plein', 'QuotaExceededError'); return s.call(this, k, v); }; }"); await A("mfDelete(L)"); await pg.wait_for_timeout(11500); r = await reste(); await relance(); await pg.wait_for_timeout(11500)
      check("C5 : suppression pas écrite (appareil plein) : la séance revient, avec ses photos", r == [[l]] * 2 and await reste() == [[l]] * 2 and await J("!!Store.get(L)"), [r, await reste()])
      await fresh(); await fin(); l = await J("L"); await pose(l); await A("localStorage.setItem('muscu_v1@autre', JSON.stringify({ [L]: { name: 'Même séance', live: false, start: 1, end: 2, ex: [] } })); localStorage.setItem('muscu_meta@autre', '{}'); mfDelete(L)"); await pg.wait_for_timeout(11500); check("C5 : la même séance existe dans un autre compte de l'appareil : photos gardées", await reste() == [[l]] * 2, await reste())
      await fresh(); await fin(); l = await J("L"); await pose(l); await A("ACT.finUndo(); ACT.fsDrop()"); await pg.wait_for_timeout(300); await A("ACT.fsBack()"); await pg.wait_for_timeout(11500); r = await reste(); await A("ACT.fsDrop()"); await pg.wait_for_timeout(11500); check("C5 : « Effacer » une séance en cours : pareil", r == [[l]] * 2 and await reste() == [[], []], [r, await reste()])
      # C6 : dire où restent les photos
      await fresh(); await fin(); t = await app(); check("C6 : « Ta séance » dit que photos et mot restent sur l'appareil, hors sauvegarde", "Photos et mot restent sur cet appareil, pas dans la sauvegarde." in t, t[:300])
      r = [await J("donButtonsHTML()"), io.open(os.path.join(D, "src", "reglages.js"), encoding="utf-8").read()]; check("C6 : « Sauvegarder » dit que ces photos n'y sont pas", all("photos et les mots de tes séances n’y sont pas" in x for x in r), r[0][-500:])
      # C7 : le mot de plusieurs lignes reste entier après un dessin complet
      await pg.fill(".snmot textarea", "Une ligne\nDeux lignes\nTrois lignes\nQuatre lignes"); await pg.locator(".snmot textarea").blur(); await pg.wait_for_timeout(500); await A("render()"); await pg.wait_for_timeout(150); H = "(() => { const m = document.querySelector('.snmot textarea'); return [m.clientHeight, m.scrollHeight]; })()"; r = await J(H); check("C7 : quatre lignes, écran redessiné : rien de coupé", isinstance(r, list) and r[0] >= r[1] and r[1] > 90, r)
      await relance(); await A("ACT.openHist({ dataset: { v: L } }); ACT.snOpen({ dataset: { v: L } })"); await pg.wait_for_timeout(500); r = await J(H); check("C7 : pareil depuis ⋯, à la réouverture", isinstance(r, list) and r[0] >= r[1] and r[1] > 90, r)
      # C8 : partager ce qu'on voit
      await fresh(); await A("crSetOpts({ tr: true })"); await fin(); await A("ACT.finNext()"); await pg.wait_for_timeout(700); await pg.evaluate("() => { window.IMG = null; Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true }); Object.defineProperty(navigator, 'share', { value: async d => { window.IMG = d.files[0]; }, configurable: true }); }"); await A("fsNew = -1e9; ACT.finShare()"); await pg.wait_for_function("window.IMG", timeout=9000)
      AL = "createImageBitmap(window.IMG).then(b => { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d'); x.drawImage(b, 0, 0); return x.getImageData(b.width / 2, b.height * .02, 1, 1).data[3]; })"
      r = await J(AL); check("C8 : carte montrée en couleur, image partagée en couleur", r == 255, r); r = await J("[crOpts().tr]"); check("C8 : le choix « Transparent » de « Partager » reste gardé", r == [True], r)
      await A("window.IMG = null; ptOpen(L, 'histw')"); await pg.wait_for_timeout(600); await A("ACT.ptShare()"); await pg.wait_for_function("window.IMG", timeout=9000); r = await J(AL); check("C8 : depuis « Partager », Transparent donne bien une image transparente", r == 0, r)
      # M4 : retirer une photo ne cache pas « Annuler » ; M7 : dans l'app, un mot impossible à garder se dit
      await fresh(); await fin(); await add(0); await click(".snrow [data-act=snDel]", 400); r = await J("(() => { const a = document.querySelector('.toast').getBoundingClientRect(), b = document.querySelector('.fundo'); if (!b) return 'plus de barre'; const c = b.getBoundingClientRect(); return [a.bottom <= c.top, a.top >= 0]; })()"); check("M4 : « Photo retirée » se met au-dessus de « Séance enregistrée, Annuler »", r == [True, True], r)
      await fresh(); await fin(); await pg.locator(".snmot textarea").focus(); await A("ACT.finNext()"); await pg.wait_for_timeout(300); a = await pg.locator(".fincard").count(); await fresh(); await fin(); await pg.locator(".snmot textarea").focus(); await A("ACT.finUndo()"); await pg.wait_for_timeout(300); check("M6 : en train d'écrire, Continuer et Annuler marchent tout de suite", a == 1 and await J("S.tab") == "workout" and await pg.locator(".finta").count() == 0, a); await fresh(); await fin()
      await pg.evaluate("() => { window.MUSCU_EXPO = true; IDBObjectStore.prototype.put = () => { throw new DOMException('plein', 'QuotaExceededError'); }; const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'muscu_snmot') throw new DOMException('plein', 'QuotaExceededError'); return s.call(this, k, v); }; }"); await A("svnMot(L, 'Perdu')"); await pg.wait_for_timeout(700); check("M7 : dans l'app aussi, un mot impossible à garder est dit", "Ton mot" in await toast(), await toast()); await pg.reload(); await ready()

      print("\n===== 9 ter. import annulé : les photos partent aussi (31/12) =====")
      IMP = "(() => { const w = clone(Store.get(L)); w.live = false; w.end = w.end || Date.now(); w.imp = 'lotx'; Store.set(L, w); const d = clone(recupDoc()) || {}; d.lots = [{ id: 'lotx', at: Date.now(), n: 1, src: 'x', ids: [L], cx: [] }]; Store.set('imports', d); })()"
      await fresh(); await fin(); await add(0); await pg.fill(".snmot textarea", "Importé"); await click("[data-act=finNext]", 700); await click("[data-act=finEnd]", 300); await A(IMP); await A("window.GARDE = recupUndoGo('lotx')")
      check("import annulé : la séance part, ses photos sont notées à effacer", await J("[GARDE, !!Store.get(L), L in svnSupGet()]") == [1, False, True], await J("[GARDE, !!Store.get(L), svnSupGet()]"))
      await A("const o = svnSupGet(); o[L] = Date.now() - 1; svnSupPut(o); svnPurge()"); await pg.wait_for_timeout(700); r = await J("svnLoad(L).then(r => [r.note || '', (r.ph || []).length, L in svnSupGet()])"); check("quelques secondes plus tard : plus de photo ni de mot sur l'appareil", r == ["", 0, False], r)

      print("\n===== 10. petits écrans et langues =====")
      for lg in ("fr-FR", "en-US", "es-ES", "de-DE", "it-IT", "pt-BR"):
        await fresh(); await A(f"localStorage.setItem('muscu_lang', '{lg}')"); await pg.reload(); await ready(); await pg.evaluate(SEED); await fin(PART); await add(0, 1); await pg.fill(".snmot textarea", "OK")
        for (w, h) in ((390, 844), (360, 740), (320, 568)):
          await pg.set_viewport_size({"width": w, "height": h}); await pg.wait_for_timeout(200)
          r = await J("(() => { const c = [...document.querySelectorAll('.finta h1, .finta .finsous, .finta .snadd span, .finta .frhead, .finbtns button')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent.trim()); const F = document.querySelector('.fundo'); if (F && F.scrollWidth > F.clientWidth) c.push('barre Annuler'); const p = [...document.querySelectorAll('.finta button, .finta label.snadd, .finbtns button, .fundo button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.width < 43.5 || r.height < 43.5); }).map(e => e.textContent.trim()); return { large: document.documentElement.scrollWidth > innerWidth, c, p }; })()")
          check(f"{lg}, {w} points : rien de coupé, boutons assez grands", r == {"large": False, "c": [], "p": []}, r)
          if w != 360: await shot(f"08-{lg}-{w}")
        t = await app()
        if lg != "fr-FR": check(f"{lg} : plus de français sur « Ta séance »", not any(x in t for x in ("Ta séance", "Tes records", "Continuer", "Ce qu'il restait", "Ajouter", "enregistrée")), t)
        await pg.set_viewport_size({"width": 390, "height": 844})
      check("aucun envoi vers l'extérieur", not sent, sent[:3]); check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)" + ("" if not RES["bad"] else " : " + " | ".join(RES["bad"])))
  sys.exit(1 if RES["bad"] else 0)

if __name__ == "__main__": asyncio.run(main())
