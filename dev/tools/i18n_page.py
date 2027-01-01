# Aide des contrôles de langues : sert les fichiers de dev/ directement au navigateur, sans serveur (plusieurs pages à la fois sans refus).
import mimetypes, os
from urllib.parse import urlparse, unquote
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BASE = "http://muscu.test"
CHROME = next((c for c in [os.environ.get("CHROME") or "", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"] if c and os.path.exists(c)), None)
_MEM = {}
async def serve(ctx):
  async def h(route):
    u = urlparse(route.request.url)
    if u.netloc != "muscu.test": return await route.abort()  # aucun appel vers Internet pendant un contrôle
    p = os.path.normpath(os.path.join(D, unquote(u.path).lstrip("/")))
    if not p.startswith(D) or not os.path.isfile(p): return await route.fulfill(status=404, body="")
    if p not in _MEM: _MEM[p] = open(p, "rb").read()
    await route.fulfill(status=200, body=_MEM[p], content_type=(mimetypes.guess_type(p)[0] or "application/octet-stream") + ("; charset=utf-8" if p.endswith((".html", ".json", ".js")) else ""))
  await ctx.route("**/*", h)
async def open_app(b, lang, w=390, h=844, demo=True, dark=False, page="index.local.html", compte=None, **kw):  # compte : le faux serveur d'Amis (tools/amis_exemple.js) ; page="dist/index.html" : la version publiable (python3 build.py --pwa d'abord)
  if page != "index.local.html": kw.setdefault("bypass_csp", True)  # seulement pour poser les données d'exemple
  cx = await b.new_context(viewport={"width": w, "height": h}, service_workers="block", color_scheme="dark" if dark else "light", **kw); await serve(cx); pg = await cx.new_page()
  if compte: await cx.add_init_script(compte)
  await pg.goto(BASE + "/" + page); await pg.wait_for_function("typeof demoOk==='undefined' && typeof render==='function'")
  await pg.evaluate("localStorage.clear()")
  if demo: await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await pg.evaluate("demoSeed()")
  if compte: await pg.evaluate("__amisCompte()")
  if lang: await pg.evaluate("l => localStorage.setItem('muscu_lang', l)", lang)
  await pg.reload(); await pg.evaluate("I18N.contentReady"); await pg.wait_for_timeout(300); await pg.evaluate("I18N.miss.clear(), render()"); await pg.wait_for_timeout(100); return cx, pg
