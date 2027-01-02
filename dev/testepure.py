# Épurer Progrès › Corps et l'onglet Séance (05/12, demande de Vuthy transmise par la Coordination)
# 1. carte « Bilan de la semaine » : les explications grises (et « dernier : il y a … », « Touche un bilan pour le comparer ») passent dans un ⓘ replié ;
# 2. carte « Photos de physique » : même chose (« Restent uniquement sur cet appareil… », « Touche une photo… ») ;
# 3. le ⓘ est un seul composant partagé (infoBtnHTML / infoPanelHTML / infoHeadHTML, ui.js ; styles .infohead, .infobtn, .infopop, theme.css) ;
#    05/12 (soir, Vuthy : « une petite bulle … juste au-dessus », façon popover iOS) : un tap ouvre une bulle flottante accrochée au ⓘ (pointe vers lui),
#    au-dessus (ou en dessous s'il n'y a pas la place), qui ne pousse rien ; une seule ouverte ; fermée par 2e tap, tap ailleurs, Échap, défilement, changement d'écran ;
# 4. onglet Séance : la carte « Récupération des muscles » n'est plus affichée (son code reste : recoveryCardHTML, recipes.js).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testepure.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8846")); SH = f"{D}/shots/epure/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
class Err(str):  # erreur JS dans une vérification : jamais prise pour une réussite
  def __bool__(self): return False
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# 2 bilans (sans photo) et 2 photos de physique (images dessinées) pour voir les vignettes et la comparaison
SEED = """(async () => {
  saveBilan({ id: 'b1', date: addDays(todayKey(), -14), photos: {}, m: {}, weight: 80.4 });
  saveBilan({ id: 'b2', date: addDays(todayKey(), -7), photos: {}, m: {}, weight: 79.8 });
  const ph = async c => { const cv = document.createElement('canvas'); cv.width = 300; cv.height = 400; const x = cv.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 300, 400);
    x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.arc(150, 105, 42, 0, 7); x.fill(); x.fillRect(92, 165, 116, 210); return await new Promise(r => cv.toBlob(r, 'image/jpeg', .85)); };
  await phAdd(await ph('#8c7b6b'), 'face', addDays(todayKey(), -30)); await phAdd(await ph('#6b7b8c'), 'face', addDays(todayKey(), -2)); return 1; })()"""
# contraste entre la couleur du ⓘ et le fond de sa carte (WCAG : élément graphique ≥ 3:1)
# la bulle ouverte (clé k) : hors du flux (fixed), dans l'écran, largeur, au-dessus ou en dessous du ⓘ, pointe qui vise le ⓘ, ombre, coins, devant la barre d'onglets
POP = """(k => { const p = document.getElementById('info-' + k), b = document.querySelector('.infobtn[aria-controls="info-' + k + '"]'); if (!p || !b) return null;
  const s = getComputedStyle(p), a = getComputedStyle(p, '::after'), r = p.getBoundingClientRect(), rb = b.getBoundingClientRect(), W = document.documentElement.clientWidth, H = innerHeight;
  const ax = r.left + parseFloat(s.getPropertyValue('--ax'));
  return { ouverte: !p.hidden && r.height > 0, horsflux: s.position === 'fixed', ecran: r.left >= 0 && r.right <= W && r.top >= 0 && r.bottom <= H,
    largeur: Math.round(r.width), place: r.bottom <= rb.top + 4 ? 'dessus' : r.top >= rb.bottom - 4 ? 'dessous' : 'chevauche', ecart: Math.round(rb.top - r.bottom),
    pointe: a.content !== 'none' && ax >= rb.left && ax <= rb.right, ombre: s.boxShadow !== 'none', coins: parseFloat(s.borderTopLeftRadius) >= 10,
    devant: parseInt(s.zIndex) > 20, fond: !/rgba\\(.*,\\s*0\\)$/.test(s.backgroundColor) && s.backgroundColor !== 'transparent' }; })"""
BIEN = {"ouverte": True, "horsflux": True, "ecran": True, "pointe": True, "ombre": True, "coins": True, "devant": True, "fond": True}
def bien(x): return isinstance(x, dict) and all(x.get(k) == v for k, v in BIEN.items())
# hauteur de la carte et place de son 1er bouton : la bulle ne pousse rien
GEO = """(t => { const c = [...document.querySelectorAll('#app .card')].find(c => (c.querySelector('h2') || {}).textContent === t); const bt = c.querySelector('button:not(.infobtn)');
  return [Math.round(c.getBoundingClientRect().height), Math.round(bt.getBoundingClientRect().top + scrollY)]; })"""
NB = "document.querySelectorAll('#app .infopop:not([hidden])').length"
TXT = """(sel => { const p = document.querySelector(sel); if (!p) return 0; const t = p.querySelector('p') || p;
  const rgb = s => { const m = s.match(/[\\d.]+/g).map(Number).slice(0, 3); return s.startsWith('color(') ? m.map(v => v * 255) : m; };
  const L = c => { const [r, g, bb] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * bb; };
  const a = L(getComputedStyle(t).color), c = L(getComputedStyle(p).backgroundColor); return Math.round((Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05) * 100) / 100; })"""
CONTRAST = """(sel => { const b = document.querySelector(sel); if (!b) return 0; const card = b.closest('.card');
  const rgb = s => { const m = s.match(/[\\d.]+/g).map(Number).slice(0, 3); return s.startsWith('color(') ? m.map(v => v * 255) : m; }; /* color-mix → « color(srgb 0-1) » */
  const L = c => { const [r, g, bb] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * bb; };
  const a = L(getComputedStyle(b).color), c = L(getComputedStyle(card).backgroundColor); return Math.round((Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05) * 100) / 100; })"""

async def web_part():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return Err(f"ERREUR {str(e)[:220]}")
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def txt(sel="#app"): return await pg.inner_text(sel) if await pg.locator(sel).count() else ""
      async def shotv(n): await pg.evaluate("document.querySelectorAll('.toast').forEach(x => x.remove())"); await pg.screenshot(path=SH + n)  # écran seul, sans défiler (la bulle se fermerait)
      async def shot(n, full=True): await pg.evaluate("document.querySelectorAll('.toast').forEach(x => x.remove()); window.scrollTo(0, 0)"); await pg.screenshot(path=SH + n, full_page=full)
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(600)
      await pg.evaluate(SEED); await pg.wait_for_timeout(200)
      corps = "S.progSub = null; S.progTab = 'corps'; ACT.tab({ dataset: { v: 'progress' } }); render()"
      await A(corps); await pg.wait_for_timeout(500)
      card = lambda t: f"[...document.querySelectorAll('#app .card')].find(c => (c.querySelector('h2') || {{}}).textContent === {json.dumps(t)})"
      vis = lambda t, s: f"(() => {{ const c = {card(t)}; if (!c) return null; return c.innerText.includes({json.dumps(s)}); }})()"
      # ---------- composant partagé ----------
      check("composant ⓘ partagé : infoBtnHTML, infoPanelHTML, infoHeadHTML", await J("['infoBtnHTML', 'infoPanelHTML', 'infoHeadHTML'].map(f => typeof window[f])") == ["function"] * 3)
      # ---------- Bilan de la semaine ----------
      B = "Bilan de la semaine"
      check("Bilan : la carte est là", await J(f"!!{card(B)}"))
      check("Bilan : le texte gris « Une fois par semaine… » n'est plus visible", await J(vis(B, "Une fois par semaine")) is False)
      check("Bilan : « dernier : il y a … » n'est plus visible", await J(vis(B, "dernier :")) is False)
      check("Bilan : « Touche un bilan pour le comparer » n'est plus visible", await J(vis(B, "Touche un bilan")) is False)
      check("Bilan : visibles = titre + « Faire mon bilan » + vignettes", await J(vis(B, "Faire mon bilan")) is True and await J(f"{card(B)}.querySelectorAll('[data-act=blCmp]').length") == 2)
      bb = f"{card(B)}.querySelector('.infobtn')"
      check("Bilan : un ⓘ sur la ligne du titre, en haut à droite", await J(f"(() => {{ const c = {card(B)}, x = {bb}, h = c.querySelector('h2'); if (!x) return false; const r = x.getBoundingClientRect(), rc = c.getBoundingClientRect(), rh = h.getBoundingClientRect(); return rc.right - r.right < 24 && Math.abs((r.top + r.bottom) / 2 - (rh.top + rh.bottom) / 2) < 8; }})()"))
      check("Bilan : ⓘ replié par défaut (aria-expanded=false)", await J(f"({bb} || {{}}).getAttribute && {bb}.getAttribute('aria-expanded')") == "false")
      check("Bilan : ⓘ lié à son explication (aria-controls)", await J(f"(() => {{ const x = {bb}; const p = x && document.getElementById(x.getAttribute('aria-controls')); return !!p && {card(B)}.contains(p) && p.hidden; }})()"))
      check("Bilan : ⓘ nommé pour le lecteur d'écran", "Bilan de la semaine" in (await J(f"({bb} || {{ getAttribute: () => '' }}).getAttribute('aria-label')") or ""))
      check("Bilan : zone tactile du ⓘ ≥ 44 × 44 px", await J(f"(() => {{ const r = {bb}.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; }})()"))
      # ---------- la bulle (05/12 soir) : Bilan ----------
      nav = "document.getElementById('app').style"
      g0 = await J(GEO + f"({json.dumps(B)})")
      await A(f"{bb}.click()"); await pg.wait_for_timeout(250)
      check("Bilan : 1er tap → la bulle s'ouvre (aria-expanded=true)", await J(f"{bb}.getAttribute('aria-expanded')") == "true" and await J(vis(B, "Une fois par semaine, le même jour, le matin à jeun")) is True)
      check("Bilan : … avec « Touche un bilan pour le comparer » et le dernier bilan", await J(vis(B, "Touche un bilan pour le comparer")) is True and await J(vis(B, "Dernier bilan : il y a 1 semaine")) is True)
      pbil = await J(POP + "('bilan')")
      check("Bilan : bulle flottante (hors du flux, dans l'écran, pointe vers le ⓘ, ombre, coins arrondis, devant la barre d'onglets)", bien(pbil), pbil)
      check("Bilan : largeur entre 260 et 280 px", bien(pbil) and 260 <= pbil["largeur"] <= 280, (pbil or {}).get("largeur") if isinstance(pbil, dict) else pbil)
      check("Bilan : la bulle est juste au-dessus du ⓘ (la place ne manque pas en haut)", bien(pbil) and pbil["place"] == "dessus" and -6 <= pbil["ecart"] <= 12, pbil)
      g1 = await J(GEO + f"({json.dumps(B)})")
      check("Bilan : la bulle ne pousse rien (même hauteur de carte, « Faire mon bilan » ne bouge pas)", isinstance(g0, list) and g0 == g1, f"{g0} → {g1}")
      ta = await J(TXT + "('#info-bilan')")
      check("bulle lisible en clair (texte ≥ 4,5:1 sur le fond de la bulle)", isinstance(ta, (int, float)) and ta >= 4.5, ta)
      await A("render()"); await pg.wait_for_timeout(150)
      check("l'écran se redessine (changement d'onglet…) → la bulle se ferme proprement", await J(f"{bb}.getAttribute('aria-expanded')") == "false" and await J(NB) == 0)
      await A(f"{bb}.click()"); await pg.wait_for_timeout(100)
      check("… et se rouvre ensuite du 1er coup", await J(f"{bb}.getAttribute('aria-expanded')") == "true" and await J(NB) == 1)
      await A(f"{bb}.click()")
      check("Bilan : 2e tap → fermée", await J(f"{bb}.getAttribute('aria-expanded')") == "false" and await J(vis(B, "Une fois par semaine")) is False)
      # vrais taps (souris) : le tap sur le ⓘ n'est pas pris pour un « tap ailleurs »
      xyb = await J(f"(() => {{ const r = {bb}.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }})()")
      await pg.mouse.click(*xyb); await pg.wait_for_timeout(150); o1 = await J(NB)
      xyp = await J("(() => { const r = document.getElementById('info-bilan').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
      await pg.mouse.click(*xyp); await pg.wait_for_timeout(100); o2 = await J(NB)
      await pg.mouse.click(*xyb); await pg.wait_for_timeout(150); o3 = await J(NB)
      check("vrai tap sur le ⓘ : ouvre, un tap dans la bulle la laisse ouverte, un 2e tap sur le ⓘ la ferme", [o1, o2, o3] == [1, 1, 0], [o1, o2, o3])
      await A(f"{bb}.click()"); await pg.wait_for_timeout(100)
      xyt = await J(f"(() => {{ const r = {card(B)}.querySelector('h2').getBoundingClientRect(); return [r.left + 12, r.top + r.height / 2]; }})()")
      await pg.mouse.click(*xyt); await pg.wait_for_timeout(150)
      check("tap ailleurs → la bulle se ferme", await J(NB) == 0 and await J(f"{bb}.getAttribute('aria-expanded')") == "false")
      await A(f"document.activeElement && document.activeElement.blur(); {bb}.click()"); await pg.wait_for_timeout(100)
      await pg.keyboard.press("Escape"); await pg.wait_for_timeout(100)
      check("Échap → la bulle se ferme et le focus revient sur le ⓘ", await J(NB) == 0 and await J(f"document.activeElement === {bb}") is True)
      await A(f"{nav}.paddingBottom = '2000px'; {bb}.click()"); await pg.wait_for_timeout(100)
      await A("window.scrollBy(0, 40)"); await pg.wait_for_timeout(200)
      check("défilement → la bulle se ferme", await J(NB) == 0 and await J(f"{bb}.getAttribute('aria-expanded')") == "false")
      # ⓘ tout en haut de l'écran : pas la place au-dessus → la bulle passe en dessous
      await A(f"window.scrollTo(0, scrollY + {bb}.getBoundingClientRect().top - 4)"); await pg.wait_for_timeout(200)
      await A(f"{bb}.click()"); await pg.wait_for_timeout(250); pd = await J(POP + "('bilan')")
      check("pas la place en haut → la bulle s'ouvre juste en dessous du ⓘ, toujours dans l'écran", bien(pd) and pd["place"] == "dessous", pd)
      await A(f"{bb}.click(); window.scrollTo(0, 0); {nav}.paddingBottom = ''"); await pg.wait_for_timeout(200)
      pg.set_default_timeout(5000)
      if await pg.locator("#app .card .infobtn").count(): await pg.focus("#app .card .infobtn"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(100)
      check("clavier : Entrée sur le ⓘ ouvre la bulle", await J(f"{bb}.getAttribute('aria-expanded')") == "true" and await J(NB) == 1)
      await pg.keyboard.press("Space"); await pg.wait_for_timeout(100)
      check("clavier : Espace la referme, le focus reste sur le ⓘ", await J(f"{bb}.getAttribute('aria-expanded')") == "false" and await J("document.activeElement.classList.contains('infobtn')"))
      await pg.keyboard.press("Enter"); await pg.wait_for_timeout(100); await pg.keyboard.press("Tab"); await pg.wait_for_timeout(100)
      check("clavier : Tab vers le bouton suivant → la bulle se ferme", await J(NB) == 0)
      # aucun bilan : pas de « dernier bilan » ni « Touche un bilan » dans l'explication
      await A("Store.set('bilans', { items: [] }); render()"); await A(f"{bb}.click()")
      check("Bilan vide : l'explication ne parle pas de bilans à comparer", await J(vis(B, "Une fois par semaine")) is True and await J(vis(B, "Touche un bilan")) is False and await J(vis(B, "Dernier bilan")) is False)
      await A(f"{bb}.click()"); await pg.evaluate(SEED.replace("await phAdd(await ph('#8c7b6b'), 'face', addDays(todayKey(), -30)); await phAdd(await ph('#6b7b8c'), 'face', addDays(todayKey(), -2));", "")); await A("render()")
      # ---------- Photos de physique ----------
      P = "Photos de physique"
      check("Photos : la carte est là", await J(f"!!{card(P)}"))
      check("Photos : « Restent uniquement sur cet appareil… » n'est plus visible", await J(vis(P, "Restent uniquement")) is False)
      check("Photos : « Touche une photo… » n'est plus visible", await J(vis(P, "Touche une photo")) is False)
      check("Photos : visibles = vues + « Ajouter une photo » + vignettes", await J(vis(P, "Ajouter une photo")) is True and await J(f"{card(P)}.querySelectorAll('[data-act=phPick]').length") == 2)
      pb = f"{card(P)}.querySelector('.infobtn')"
      check("Photos : un ⓘ sur la ligne du titre, en haut à droite", await J(f"(() => {{ const c = {card(P)}, x = {pb}, h = c.querySelector('h2'); if (!x) return false; const r = x.getBoundingClientRect(), rc = c.getBoundingClientRect(), rh = h.getBoundingClientRect(); return rc.right - r.right < 24 && Math.abs((r.top + r.bottom) / 2 - (rh.top + rh.bottom) / 2) < 8; }})()"))
      check("Photos : ⓘ replié, lié, nommé", await J(f"(() => {{ const x = {pb}; if (!x) return false; const p = document.getElementById(x.getAttribute('aria-controls')); return x.getAttribute('aria-expanded') === 'false' && !!p && p.hidden && x.getAttribute('aria-label').includes('Photos de physique'); }})()"))
      # une seule bulle à la fois : Bilan ouverte, puis tap sur le ⓘ des Photos
      await A(f"{bb}.click()"); await pg.wait_for_timeout(100); await A(f"{pb}.click()"); await pg.wait_for_timeout(150)
      check("une seule bulle ouverte à la fois (ouvrir Photos ferme Bilan)", await J(NB) == 1 and await J(f"{bb}.getAttribute('aria-expanded')") == "false" and await J(f"{pb}.getAttribute('aria-expanded')") == "true")
      check("même composant : même taille et même place pour les 2 ⓘ", await J(f"(() => {{ const a = getComputedStyle({bb}), c = getComputedStyle({pb}); return ['font-size', 'width', 'height', 'margin-right', 'border-radius'].every(k => a[k] === c[k]); }})()") is True)
      check("ouvert : le ⓘ passe en couleur du texte (fermé : gris)", await J(f"getComputedStyle({pb}).color !== getComputedStyle({bb}).color") is True)
      await A(f"{pb}.click()")
      ca = await J(CONTRAST + f"('#app .infobtn')")
      check("ⓘ gris discret mais lisible en clair (contraste ≥ 3:1)", isinstance(ca, (int, float)) and ca >= 3, ca)
      # Photos à l'écran (on fait défiler jusqu'à la carte), puis tap sur son ⓘ
      async def vers_photos(): await A(f"window.scrollTo(0, scrollY + {card(P)}.getBoundingClientRect().top - 250)"); await pg.wait_for_timeout(250)
      await vers_photos(); g0 = await J(GEO + f"({json.dumps(P)})")
      await A(f"{pb}.click()"); await pg.wait_for_timeout(250)
      check("Photos : 1er tap → « Restent uniquement sur cet appareil (jamais envoyées ni synchronisées) » et l'astuce", await J(vis(P, "Restent uniquement sur cet appareil (jamais envoyées ni synchronisées)")) is True and await J(vis(P, "même lumière, même endroit")) is True)
      check("Photos : … et « Touche une photo pour choisir « avant » (orange) puis « après » (bleu) »", await J(vis(P, "Touche une photo pour choisir « avant » (orange) puis « après » (bleu)")) is True)
      pph = await J(POP + "('photos')")
      check("Photos : même bulle flottante, juste au-dessus de son ⓘ", bien(pph) and pph["place"] == "dessus" and 260 <= pph["largeur"] <= 280, pph)
      check("Photos : la bulle ne pousse rien", g0 == await J(GEO + f"({json.dumps(P)})"))
      await shotv("apres-corps-clair-ouvert-photos.png")
      await A(f"{pb}.click()")
      check("Photos : 2e tap → fermée", await J(vis(P, "Restent uniquement")) is False and await J(NB) == 0)
      check("même composant : même couleur quand les 2 sont fermés", await J(f"getComputedStyle({pb}).color === getComputedStyle({bb}).color") is True)
      await A("window.scrollTo(0, 0)"); await pg.wait_for_timeout(200); await A(f"{bb}.click()"); await pg.wait_for_timeout(250); await shotv("apres-corps-clair-ouvert.png"); await A(f"{bb}.click()")
      await shot("apres-corps-clair.png")
      # ---------- sombre ----------
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); render()"); await pg.wait_for_timeout(400)
      cs = await J(CONTRAST + f"('#app .infobtn')")
      check("ⓘ lisible en sombre (contraste ≥ 3:1)", isinstance(cs, (int, float)) and cs >= 3, cs)
      await A(f"{bb}.click()"); await pg.wait_for_timeout(250)
      ps = await J(POP + "('bilan')")
      check("sombre : même bulle flottante, au-dessus du ⓘ", bien(ps) and ps["place"] == "dessus", ps)
      ts = await J(TXT + "('#info-bilan')")
      check("bulle lisible en sombre (texte ≥ 4,5:1)", isinstance(ts, (int, float)) and ts >= 4.5, ts)
      check("sombre : la bulle se détache de la carte (fond ≠ carte)", await J(f"getComputedStyle(document.getElementById('info-bilan')).backgroundColor !== getComputedStyle({card(B)}).backgroundColor") is True)
      await shotv("apres-corps-sombre-ouvert.png"); await A(f"{bb}.click()")
      await shot("apres-corps-sombre.png")
      await vers_photos(); await A(f"{pb}.click()"); await pg.wait_for_timeout(250)
      check("sombre : bulle Photos dans l'écran", bien(await J(POP + "('photos')")))
      await shotv("apres-corps-sombre-ouvert-photos.png"); await A(f"{pb}.click(); window.scrollTo(0, 0)")
      # ---------- Séance : plus de carte « Récupération des muscles » ----------
      await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); ACT.tab({ dataset: { v: 'workout' } }); render()"); await pg.wait_for_timeout(400)
      t = await txt()
      check("Séance : pas de carte « Récupération des muscles »", "Récupération des muscles" not in t and await J("!document.querySelector('#app [data-act=bodyRecovery], #app [data-act=bodyAtlas]')"), t[:120])
      check("Séance : la prochaine séance est toujours là", "Commencer" in t)
      await shot("apres-seance-clair.png")
      # chemin de secours, sans programme actif : depuis l'écran de séance du 17/12 (pareil que l'iPhone, seancetab.js), c'est la liste des séances,
      # chacune avec « Commencer » (avant : la carte « Démarrer » de l'ancien écran, qui ne s'affiche plus nulle part) ; pas de carte non plus
      t2 = await J("(() => { const f = window.progInfo; window.progInfo = undefined; const h = viewWorkout(); window.progInfo = f; return h; })()")
      nses = await J("Object.keys(program()).length")
      check("Séance (chemin sans programme actif) : pas de carte Récupération, « Démarrer » reste", isinstance(t2, str) and "Récupération des muscles" not in t2 and t2.count('data-act="startW"') == nses and nses >= 1 and "Commencer" in t2, [nses, str(t2)[:80]])
      check("le code de la carte est gardé (recoveryCardHTML)", "Récupération des muscles" in (await J("typeof recoveryCardHTML === 'function' ? recoveryCardHTML() : ''") or ""))
      # nulle part ailleurs : tous les écrans de l'app (et les 3 onglets de Progrès) sans la carte ; personne n'appelle recoveryCardHTML (vérifié aussi dans le code)
      check("nulle part ailleurs : aucun écran n'affiche la carte", await J("(() => { const out = [], fs = {}; ['viewToday', 'viewTodayN', 'viewKitchen', 'viewCoach', 'viewProfile', 'viewExplore', 'viewAmis', 'viewProgs', 'viewRegMuscu'].forEach(n => { if (typeof window[n] === 'function') fs[n] = window[n]; }); ['corps', 'exos', 'seances'].forEach(k => { fs['viewProgress:' + k] = () => { S.progTab = k; return viewProgress(); }; }); Object.entries(fs).forEach(([n, f]) => { try { if (String(f()).includes('Récupération des muscles')) out.push(n); } catch (e) { out.push(n + ' : ' + e.message); } }); S.progTab = 'corps'; return out; })()") == [])
      src = "".join(open(os.path.join(D, "src", f)).read() for f in os.listdir(os.path.join(D, "src")) if f.endswith(".js"))
      check("dans le code : recoveryCardHTML n'est plus appelée (seulement définie)", src.count("recoveryCardHTML(") == 1, src.count("recoveryCardHTML("))
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); ACT.tab({ dataset: { v: 'workout' } }); render()"); await pg.wait_for_timeout(400); await shot("apres-seance-sombre.png")
      # ---------- petit écran ----------
      await pg.set_viewport_size({"width": 375, "height": 812}); await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); " + corps); await pg.wait_for_timeout(300)
      await A(f"{bb}.click()"); await pg.wait_for_timeout(250); p375 = await J(POP + "('bilan')")
      check("375 px : la bulle Bilan reste dans l'écran (au plus 375 − 16 px de large)", bien(p375) and p375["largeur"] <= 359, p375)
      check("375 px : la page ne déborde pas, bulle ouverte", await J("document.documentElement.scrollWidth <= innerWidth + 1"))
      await A(f"{bb}.click()"); await vers_photos(); await A(f"{pb}.click()"); await pg.wait_for_timeout(250); p375b = await J(POP + "('photos')")
      check("375 px : la bulle Photos reste dans l'écran", bien(p375b), p375b)
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

asyncio.run(web_part())
print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]
raise SystemExit(1 if RES["bad"] or not RES["ok"] else 0)
