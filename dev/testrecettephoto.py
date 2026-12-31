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
    check("aucune erreur de page", not errs, errs[:3])
    await b.close()
  print(f"{len(OK)} OK, {len(KO)} FAIL"); sys.exit(1 if KO else 0)
asyncio.run(main())
