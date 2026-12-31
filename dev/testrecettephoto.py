# Créer sa recette avec sa photo (rangement du 31/12, maquettes 16 et 17 du 3e tour).
# Lancer depuis dev/ : python3 build.py --local && python3 testrecettephoto.py
# Vérifie : la grande case « Ajouter une photo », sa photo redessinée (jamais le fichier d'origine), gardée sur le téléphone,
# montrée à la place de la photo de base, déplacée si le nom change, et « Retirer ma photo » qui remet la photo de base.
import asyncio, base64, os, pathlib, sys, tempfile
from playwright.async_api import async_playwright
D = pathlib.Path(__file__).resolve().parent
OK, KO = [], []
def check(name, cond, info=""):
  (OK if cond else KO).append(name); print(("OK   " if cond else "FAIL ") + name + ("" if cond else f"  ({info})"))
# une petite photo (JPEG) ; un vrai plat si DISH_PHOTO est donné, pour les captures
JPG = base64.b64decode("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAAQABABAREA/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAA/AKp//9k=")
async def main():
  dish = os.environ.get("DISH_PHOTO"); src = dish if dish and os.path.exists(dish) else None
  if not src:
    src = os.path.join(tempfile.mkdtemp(), "plat.jpg"); open(src, "wb").write(JPG)
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
    pg = await b.new_page(viewport={"width": 390, "height": 844}); errs, net = [], []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("request", lambda r: net.append(r.url) if r.url.startswith("http") and "localhost" not in r.url and "127.0.0.1" not in r.url else None)
    await pg.goto((D / "index.local.html").as_uri()); await pg.wait_for_timeout(800)
    ev = pg.evaluate
    await ev("ACT.recNew()"); await pg.wait_for_timeout(200)
    check("nouvelle recette : la grande case « Ajouter une photo » en haut", await pg.locator(".sheet .recph-vide").count() == 1 and "Ajouter une photo" in await pg.locator(".sheet .recph").inner_text())
    await ev("S.rec.ings.push({ name: 'Pâtes', g: 250, per100: { kcal: 350, p: 12, c: 70, f: 1.5 } }); renderSheet()")
    await pg.fill("#recName", "Pâtes de mamie")
    await pg.set_input_files(".sheet input[data-recph]", src); await pg.wait_for_function("S.rec && S.rec._ph", timeout=5000)
    await pg.wait_for_timeout(200)
    check("la photo choisie s'affiche dans la case, le nom tapé est gardé", await pg.locator(".sheet .recph img").count() == 1 and await pg.input_value("#recName") == "Pâtes de mamie")
    check("redessinée sur le téléphone (JPEG, jamais le fichier d'origine)", await ev("S.rec._ph.blob.type === 'image/jpeg' && !(S.rec._ph.blob instanceof File)"))
    await pg.screenshot(path=str(D / "shots" / "recette-photo-1.png"))
    await ev("ACT.recSave()"); await pg.wait_for_timeout(600)
    k = await ev("dishKey('Pâtes de mamie')")
    it = await ev(f"diGet({k!r}).then(x => x && {{ src: x.src, type: x.blob.type }})")
    check("enregistrée sur le téléphone comme « ma photo »", it == {"src": "Moi", "type": "image/jpeg"}, it)
    rid = await ev("recipes().find(r => r.name === 'Pâtes de mamie').id")
    html = await ev(f"dishImg('Pâtes de mamie')")
    check("la liste des recettes montre sa photo (pas de photo fabriquée)", "<img" in html, html[:120])
    check("rien n'est parti sur internet", not net, net[:3])
    # changer le nom : la photo suit
    await ev(f"ACT.recEdit({{ dataset: {{ v: {rid!r} }} }})"); await pg.wait_for_timeout(300)
    check("modifier : sa photo est dans la case, avec « Retirer ma photo »", await pg.locator(".sheet .recph img").count() == 1 and await pg.locator(".sheet [data-act=recPhRm]").count() == 1)
    await pg.fill("#recName", "Pâtes de mamie au four"); await ev("ACT.recSave()"); await pg.wait_for_timeout(600)
    k2 = await ev("dishKey('Pâtes de mamie au four')")
    moved = await ev(f"Promise.all([diGet({k!r}), diGet({k2!r})]).then(([a, b]) => [!!a, b && b.src])")
    check("nom changé : la photo suit la recette", moved == [False, "Moi"], moved)
    # retirer : retour à la photo de base
    await ev(f"ACT.recEdit({{ dataset: {{ v: {rid!r} }} }})"); await pg.wait_for_timeout(300)
    await pg.click(".sheet [data-act=recPhRm]"); await pg.wait_for_timeout(200)
    check("« Retirer ma photo » : la case redevient vide", await pg.locator(".sheet .recph-vide").count() == 1)
    await ev("ACT.recSave()"); await pg.wait_for_timeout(600)
    gone = await ev(f"diGet({k2!r}).then(x => x ? x.src : null)")
    check("retirée du téléphone (la photo de base reprend sa place)", gone != "Moi", gone)
    check("dans la fiche du plat, « Ta photo » ne reste pas", await ev(f"DI.src[{k2!r}] !== 'Moi'"))
    # la photo de la personne ne se perd pas, et ne reste pas quand elle veut l'effacer (relecture de la Coordination, 31/12)
    put = lambda n: ev("n => fetch('data:image/gif;base64,R0lGODlhAQABAAAAACw=').then(r => r.blob()).then(async b => { const k = dishKey(n); await diPut({ key: k, blob: b, src: 'Moi', name: n, t: 1 }); DI.urls[k] = URL.createObjectURL(b); DI.src[k] = 'Moi'; DI.state[k] = 'ok'; return k; })", n)
    has = lambda k: ev("k => diGet(k).then(x => !!x)", k)
    a = await put("Plat raté"); await ev("k => diImgErr(k)", a); await pg.wait_for_timeout(300)
    check("une image qui s'affiche mal : ma photo n'est pas effacée du téléphone", await has(a))
    c = await put("Pâtes de mamie au four"); await ev(f"ACT.recEdit({{ dataset: {{ v: {rid!r} }} }})"); await pg.wait_for_timeout(200)
    await ev("ACT.recDel()"); await pg.wait_for_timeout(400)
    check("recette supprimée : sa photo part aussi", not await has(c))
    await ev("fetch('data:image/gif;base64,R0lGODlhAQABAAAAACw=').then(r => r.blob()).then(b => diPut({ key: 'image de base', blob: b, src: 'autre', name: 'x', t: 1 }))")
    await ev("typeof diMoiOublie === 'function' && diMoiOublie()"); await pg.wait_for_timeout(300)
    check("appareil effacé : mes photos partent, les images de base restent", not await has(a) and await has("image de base"))
    check("« Supprimer mon compte » avec « effacer cet appareil » appelle cet effacement", "diMoiOublie" in (D / "src" / "moncompte.js").read_text(encoding="utf-8"))
    # relecture séparée du 31/12 : jamais remplacée par une image fabriquée, jamais perdue avec un autre nom, revue après un redémarrage
    src_ = lambda k: ev("k => diGet(k).then(x => x ? x.src : null)", k)
    rec = lambda i, n: ev("([i, n]) => { const d = clone(Store.get('recipes', { items: [] })); d.items = (d.items || []).filter(x => x.id !== i).concat({ id: i, name: n, portions: 1, ings: [{ name: 'Riz', g: 100, per100: { kcal: 350, p: 7, c: 78, f: 1 } }] }); Store.set('recipes', d); }", [i, n])
    edit = lambda i: ev("i => ACT.recEdit({ dataset: { v: i } })", i)
    fab = "window.__g = 0; window.__vrai = window.__vrai || diPollinations; if (typeof ACCORD !== 'undefined') ACCORD.ok = () => true; diPollinations = async () => { window.__g++; await new Promise(r => setTimeout(r, %d)); return { blob: await (await fetch('data:image/gif;base64,R0lGODlhAQABAAAAACw=')).blob(), src: 'Pollinations' }; }; void 0"
    await ev(fab % 300); await rec("g1", "Riz un"); await put("Riz un"); await edit("g1"); await pg.wait_for_timeout(200)
    await pg.fill("#recName", "Riz deux"); await ev("ACT.recSave()"); await ev("dishImg('Riz deux')"); await pg.wait_for_timeout(1200)
    check("nom changé avec les images fabriquées allumées : ma photo reste", await src_("riz deux") == "Moi", await src_("riz deux"))
    await ev("dishImg('Riz trois')"); await pg.wait_for_timeout(120); await put("Riz trois"); await pg.wait_for_timeout(900)
    check("photo ajoutée pendant qu'une image se fabrique : ma photo reste", await src_("riz trois") == "Moi" and await ev("DI.src['riz trois']") == "Moi", await src_("riz trois"))
    await rec("j1", "Soupe"); await rec("j2", "Soupe"); await put("Soupe"); await edit("j1"); await pg.wait_for_timeout(200)
    await pg.fill("#recName", "Soupe verte"); await ev("ACT.recSave()"); await pg.wait_for_timeout(600)
    check("deux recettes du même nom : renommer l'une garde la photo de l'autre", await src_("soupe") == "Moi" and await src_("soupe verte") == "Moi")
    await rec("t1", "Tarte"); await rec("t2", "Tarte bleue"); await put("Tarte"); await ev("fetch('data:image/gif;base64,R0lGODlhAQABAAAAACw=').then(r => r.blob()).then(b => diPut({ key: 'tarte bleue', blob: b, src: 'Moi', name: 'autre', t: 7 }))")
    await edit("t1"); await pg.wait_for_timeout(200); await pg.fill("#recName", "Tarte bleue"); await ev("ACT.recSave()"); await pg.wait_for_timeout(600)
    check("renommer vers un nom qui a déjà sa photo : aucune des deux n'est perdue", await ev("diGet('tarte bleue').then(x => x && x.t)") == 7 and await src_("tarte") == "Moi")
    # mémoire pleine : l'écriture est annulée
    await rec("p1", "Purée"); await ev("window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...a) { const r = window.__put.apply(this, a); this.transaction.abort(); return r; }; void 0")
    await edit("p1"); await pg.wait_for_timeout(200); await pg.set_input_files(".sheet input[data-recph]", src); await pg.wait_for_function("S.rec && S.rec._ph", timeout=5000); await ev("ACT.recSave()"); await pg.wait_for_timeout(500)
    tx = await ev("[...document.querySelectorAll('.toast')].map(x => x.innerText).join(' | ')")
    check("mémoire pleine : on le dit, la recette reste", "pas pu être gardée" in tx and await ev("recipes().some(r => r.id === 'p1')"), tx)
    await ev("IDBObjectStore.prototype.put = window.__put; diPollinations = window.__vrai; void 0")
    n0 = await ev("(() => { S.rec = { name: 'Deux fois', portions: 1, ings: [{ name: 'Riz', g: 100, per100: { kcal: 350, p: 7, c: 78, f: 1 } }], q: '' }; openSheet(recipeEditSheet); ACT.recSave(); ACT.recSave(); return 1; })()"); await pg.wait_for_timeout(400)
    check("« Enregistrer » touché deux fois : une seule recette", await ev("recipes().filter(r => r.name === 'Deux fois').length") == 1)
    await rec("v1", "Vite"); await edit("v1"); await pg.wait_for_timeout(200); await ev("window.__sh = diShrink; diShrink = async f => { await new Promise(r => setTimeout(r, 500)); return window.__sh(f); }; void 0")
    await pg.set_input_files(".sheet input[data-recph]", src); await ev("ACT.recSave()"); await pg.wait_for_timeout(300)
    check("« Enregistrer » aussitôt après la photo : elle est gardée", await src_("vite") == "Moi"); await ev("diShrink = async f => { await new Promise(r => setTimeout(r, 300)); return f; }; void 0")
    await edit("v1"); await pg.wait_for_timeout(200); await pg.set_input_files(".sheet input[data-recph]", src); await ev("ACT.recSave()"); await pg.wait_for_timeout(300)
    tx = await ev("[...document.querySelectorAll('.toast')].map(x => x.innerText).join(' | ')"); check("photo illisible puis « Enregistrer » aussitôt : on le dit, l'ancienne reste", "pas pu être gardée" in tx and await src_("vite") == "Moi", tx)
    await ev("diShrink = window.__sh; void 0")
    await ev("window.__sfx = Store.sfx || ''; Store.sfx = '@autre'; void 0"); check("un autre compte du téléphone ne voit pas ma photo", await src_("soupe") != "Moi")
    await ev("diMoiOublie()"); await ev("Store.sfx = window.__sfx; void 0"); check("il efface ses données : la mienne reste", await src_("soupe") == "Moi")
    await ev("diMoiSuit(Store.sfx || '', '@neuf')"); check("notes ajoutées à un compte : la photo suit", await ev("diLit(diMoiKey('soupe', '@neuf')).then(x => !!x)"))
    await put("Soupe")
    await ev("closeSheet(); S.tab = 'recettes'; render()"); await edit("j2"); await pg.wait_for_timeout(200); await ev("ACT.recSave()"); await pg.wait_for_timeout(500)
    check("enregistrée depuis la page Recettes : on y reste", await ev("!S.sheet && S.tab === 'recettes'"))
    # après un redémarrage
    await pg.reload(); await pg.wait_for_timeout(1200); await edit("j2"); await pg.wait_for_timeout(500)
    check("après redémarrage, Modifier montre ma photo", await pg.locator(".sheet .recph img").count() == 1)
    await ev("closeSheet()"); check("après redémarrage, sans clé, la page Recettes montre ma photo", "<img" in await ev("fiImg({ name: 'Soupe', ings: [] }, 'mini')"))
    check("aucune erreur de page", not errs, errs[:3])
    await b.close()
  print(f"{len(OK)} OK, {len(KO)} FAIL"); sys.exit(1 if KO else 0)
asyncio.run(main())
