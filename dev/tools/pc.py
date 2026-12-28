# Lance un test écrit sur le Mac depuis le PC Windows (27/12), sans le modifier : python3 tools/pc.py testxxx.py
# Chrome pris dans la variable CHROME, navigateur en français (l'app suit la langue du navigateur), code trop long pour Node mis dans un fichier.
import os, runpy, subprocess, sys, tempfile
from playwright.async_api import Browser, BrowserType
CH = os.environ.get("CHROME")
_launch, _ctx, _page, _run = BrowserType.launch, Browser.new_context, Browser.new_page, subprocess.run
async def launch(self, **k):
  if CH and not (k.get("executable_path") and os.path.exists(k["executable_path"])): k["executable_path"] = CH
  return await _launch(self, **k)
# langue déjà choisie : l'écran « Choisis ta langue » du tout premier lancement (testé par i18n_test.py) couvrirait la page
LG = "try { if (!localStorage.getItem('muscu_lang')) localStorage.setItem('muscu_lang', 'fr-FR'); } catch (e) {}"
async def ctx(self, **k): k.setdefault("locale", "fr-FR"); c = await _ctx(self, **k); await c.add_init_script(LG); return c
async def page(self, **k): k.setdefault("locale", "fr-FR"); p = await _page(self, **k); await p.add_init_script(LG); return p
def run(a, *r, **k):
  if isinstance(a, (list, tuple)) and len(a) > 2 and "-e" in a and sum(map(len, a)) > 30000:
    i = list(a).index("-e"); f = tempfile.NamedTemporaryFile("w", suffix=".cjs", delete=False, encoding="utf-8"); f.write(a[i + 1]); f.close(); a = list(a[:i]) + [f.name] + list(a[i + 2:])
  if k.get("text") or k.get("universal_newlines"): k.setdefault("encoding", "utf-8")
  return _run(a, *r, **k)
BrowserType.launch, Browser.new_context, Browser.new_page, subprocess.run = launch, ctx, page, run
sys.argv = sys.argv[1:]; sys.path.insert(0, os.path.dirname(os.path.abspath(sys.argv[0]))); runpy.run_path(sys.argv[0], run_name="__main__")
