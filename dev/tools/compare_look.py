# Le look de la séance à côté de ses maquettes (corrections du 28/12) : une image par maquette, maquette à gauche, écran codé à droite.
#   python3 -X utf8 tools/compare_look.py <dossier des maquettes> <dossier de sortie> [360]      (depuis dev/, après build.py --local)
# Les maquettes sont privées : elles ne sont jamais dans le dépôt, on donne leur dossier en argument. Sortie hors du dépôt aussi.
# Mêmes données que les maquettes (séance « Pecs / Dos », développé couché barre avec sa photo), sans le bandeau « Mode aperçu »,
# police Inter chargée par le navigateur (celle des maquettes ; sans réseau : la police du système, c'est dit dans la sortie).
# Avec « 360 » : seulement l'onglet, la série et le repos, à 360 px de large, sans maquette à côté.
import os, sys, subprocess, time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); MQ = sys.argv[1]; OUT = sys.argv[2]; W = 360 if len(sys.argv) > 3 and sys.argv[3] == "360" else 390
PORT = int(os.environ.get("PORT", "8794")); CHROME = os.environ.get("CHROME", "C:/Program Files/Google/Chrome/Application/chrome.exe"); os.makedirs(OUT, exist_ok=True)
THUMBS = os.path.join(D, "..", "exthumbs")
INTER = "@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=block');:root{--font:Inter,system-ui,sans-serif!important}body,button,input{font-family:Inter,system-ui,sans-serif!important}#app .banner{display:none!important}"
EX = ["bench_press", "lat_pulldown_pron", "row_neutral_close", "preacher_curl"]
# prépare la séance : ids, séries déjà faites par exercice, puis réglages (superset, 3e exercice…)
MK = """(ids, done) => {
  const PREV = { bench_press: [80, 8], lat_pulldown_pron: [60, 11], row_neutral_close: [55, 11], preacher_curl: [30, 10], dips: [0, 10] }, CUR = { bench_press: [82.5, 6], lat_pulldown_pron: [60, 12], dips: [0, 10] };
  const P = clone(Store.get('program', {})); P.templates = Object.assign({}, P.templates, { 'Pecs / Dos': { warmup: false, ex: ids } });
  P.ranges = Object.assign({}, P.ranges, { bench_press: [6, 8], lat_pulldown_pron: [8, 12], row_neutral_close: [8, 12], preacher_curl: [8, 12] });
  P.rest = Object.assign({}, P.rest, { bench_press: 150, lat_pulldown_pron: 120, row_neutral_close: 120, preacher_curl: 120, dips: 120 }); Store.set('program', P);
  Store.ids().filter(k => /^w-/.test(k)).forEach(k => { const w = Store.get(k); if (w && (w.live || w.name === 'Pecs / Dos')) Store.del(k); });
  [[14, 2.5, -3], [7, 0, 0]].forEach(([d, dw, dr]) => { const t0 = Date.now() - d * 864e5; Store.set('w-' + t0, { _id: 'w-' + t0, live: false, name: 'Pecs / Dos', start: t0, end: t0 + 36e5, warm: {}, notes: '',
    ex: ids.map(id => ({ id, sets: [1, 2, 3].map(k => ({ w: PREV[id][0] + (PREV[id][0] ? dw * 2 : 0), r: PREV[id][1] + dr, rir: null, wu: false, t: t0 + k * 1e5 })) })) }); });
  ACT.tab({ dataset: { v: 'workout' } }); ACT.startW({ dataset: { v: 'Pecs / Dos' } }); if (S.sheet) closeSheet();
  updW(o => { o.start = Date.now() - 571000; o.ex.forEach(e => { for (let k = 0; k < (done[e.id] || 0); k++) e.sets.push({ w: CUR[e.id][0], r: CUR[e.id][1], rir: null, wu: false, t: Date.now() - 60000 }); }); });
  liveWorkout().ex.forEach((e, i) => { let g = 0; while (svRows(i).filter(r => r.kind !== 'w').length < 3 && g++ < 4) svAddRow(i); });   // toujours 3 séries par exercice, comme les maquettes
  restStop(); render(); window.scrollTo(0, 0);
}"""
def font(n):
  try: return ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", n)
  except Exception: return ImageFont.load_default()
def paire(nom, maq, cap):
  a = Image.open(maq).convert("RGB"); b = Image.open(cap).convert("RGB"); b = b.resize((a.width, round(b.height * a.width / b.width)), Image.LANCZOS)
  P = Image.new("RGB", (a.width * 2 + 48, max(a.height, b.height) + 64), (245, 240, 242)); d = ImageDraw.Draw(P)
  d.text((16, 16), "Maquette", fill=(40, 20, 28), font=font(24)); d.text((a.width + 32, 16), "Écran codé (web)", fill=(40, 20, 28), font=font(24))
  P.paste(a, (16, 56)); P.paste(b, (a.width + 32, 56)); P.save(os.path.join(OUT, nom + ".png"))
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
  time.sleep(1.5)
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME); errs = []
    def page(mode):
      pg = b.new_page(viewport={"width": W, "height": 844}, device_scale_factor=2, locale="fr-FR"); pg.set_default_timeout(60000); pg.on("pageerror", lambda e: errs.append(str(e)))
      # les photos des exercices sont à la racine du dépôt (exthumbs/) : servies ici pour les voir comme en ligne
      pg.route("**/exthumbs/**", lambda r: r.fulfill(path=os.path.join(THUMBS, r.request.url.split("/exthumbs/")[1])) if os.path.exists(os.path.join(THUMBS, r.request.url.split("/exthumbs/")[1])) else r.abort())
      pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); pg.wait_for_timeout(800)
      pg.evaluate("document.querySelector('.langgo') && document.querySelector('.langgo').click()"); pg.wait_for_timeout(500)
      pg.add_script_tag(path=f"{D}/demo_seed.js"); pg.evaluate("demoSeed()"); pg.evaluate(f"localStorage.setItem('muscu_theme', '{mode}')"); pg.reload(); pg.wait_for_timeout(900)
      pg.add_style_tag(content=INTER); pg.wait_for_timeout(1500)
      print(mode, "police Inter chargée :", pg.evaluate("document.fonts.check('700 16px Inter')"))
      return pg
    pages = {}
    def scene(nom, mode, js, maq=None, attente=500):
      pg = pages.get(mode) or pages.setdefault(mode, page(mode))
      for etape in js.split(" ;PUIS; "): pg.evaluate(etape); pg.wait_for_timeout(attente)
      pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(250)
      cap = os.path.join(OUT, f"_ecran_{nom}_{W}.png"); pg.screenshot(path=cap)
      if maq and W == 390: paire(nom, os.path.join(MQ, maq), cap)
    mk = lambda ids, done: f"({MK})({ids!r}, {done!r})".replace("'", '"')
    ONGLET = "(() => { const w = liveWorkout(); if (w) Store.del(w._id); restStop(); ACT.tab({ dataset: { v: 'workout' } }); window.scrollTo(0, 0); })()"
    SERIE = mk(EX, {"bench_press": 2})
    CLAV = SERIE + " ;PUIS; document.querySelector('[data-act=svCell][data-i=\"0\"][data-r=\"2\"][data-f=w]').click()"
    REPOS = SERIE + "; restStart('bench_press', false); REST.end = Date.now() + 74900; REST.total = 150; restTick && restTick()"
    SS = lambda n, extra="": mk(EX, {"bench_press": n, "lat_pulldown_pron": n}) + "; ssLinkLive(0, 1); " + extra + "render(); window.scrollTo(0, 0)"
    SS3 = mk(["bench_press", "lat_pulldown_pron", "dips", "row_neutral_close"], {"bench_press": 2, "lat_pulldown_pron": 1, "dips": 1}) + "; ssLinkLive(0, 1); ssLinkLive(1, 2); render(); window.scrollTo(0, 0)"
    for mode, liste in (("sombre", [
        ("01-onglet-seance", ONGLET), ("02-serie-en-cours", SERIE), ("03-clavier", CLAV), ("04-barre-de-repos", REPOS),
        ("05-superset-tours-finis", SS(2)), ("06-superset-repos", SS(2, "restStart('lat_pulldown_pron', false); REST.end = Date.now() + 48900; REST.total = 120; ")),
        ("07-superset-trois-exercices", SS3),
        ("08-superset-une-serie-de-plus", mk(EX, {"bench_press": 3, "lat_pulldown_pron": 3}) + "; ssLinkLive(0, 1); svAddRow(0); render(); window.scrollTo(0, 0)"),
        ("09-superset-creer", mk(EX, {}) + "; updW(o => { o.start = Date.now() - 125000; }); ACT.ssAsk({ dataset: { i: '0' } }) ;PUIS; ACT.ssPick(document.querySelector('#sheet [data-act=ssPick]'))")]),
      ("clair", [("10-clair-seance-et-repos", REPOS), ("11-clair-superset", SS(2)), ("12-clair-clavier", CLAV)])):
      if W == 360: liste = [x for x in liste if x[0][:2] in ("01", "02", "04", "10")]
      for nom, js in liste:
        try: scene(nom, mode, js, nom + ".jpg")
        except Exception as e: print("ÉCHEC", nom, str(e)[:300])
    print("erreurs JS :", errs[:5]); b.close()
finally:
  srv.terminate()
