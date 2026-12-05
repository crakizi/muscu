# Épurer Progrès › Corps et l'onglet Séance (05/12, demande de Vuthy transmise par la Coordination)
# 1. carte « Bilan de la semaine » : les explications grises (et « dernier : il y a … », « Touche un bilan pour le comparer ») passent dans un ⓘ replié ;
# 2. carte « Photos de physique » : même chose (« Restent uniquement sur cet appareil… », « Touche une photo… ») ;
# 3. le ⓘ est un seul composant partagé (infoBtnHTML / infoPanelHTML / infoHeadHTML, ui.js ; styles .infohead, .infobtn, .infopanel, theme.css) ;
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
# le ⓘ ouvert est une case : fond propre (différent de la carte), coins arrondis, marge intérieure ; texte comparé au fond de la case
CASE = """(sel => { const p = document.querySelector(sel); if (!p) return null; const c = p.closest('.card'), s = getComputedStyle(p), sc = getComputedStyle(c);
  const clear = v => /rgba\\(.*,\\s*0\\)$/.test(v) || v === 'transparent';
  return { fond: !clear(s.backgroundColor) && s.backgroundColor !== sc.backgroundColor, coins: parseFloat(s.borderTopLeftRadius) >= 8, marge: parseFloat(s.paddingLeft) >= 8 && parseFloat(s.paddingTop) >= 6, visible: !p.hidden && p.offsetHeight > 0 }; })"""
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
      await A(f"{bb}.click()")
      check("Bilan : 1er tap → l'explication s'ouvre sous le titre (aria-expanded=true)", await J(f"{bb}.getAttribute('aria-expanded')") == "true" and await J(vis(B, "Une fois par semaine, le même jour, le matin à jeun")) is True)
      check("Bilan : … avec « Touche un bilan pour le comparer » et le dernier bilan", await J(vis(B, "Touche un bilan pour le comparer")) is True and await J(vis(B, "Dernier bilan : il y a 1 semaine")) is True)
      check("Bilan : l'explication est sous le titre (avant le bouton)", await J(f"(() => {{ const c = {card(B)}, p = c.querySelector('.infopanel'), bt = c.querySelector('[data-act=blOpen]'); return p.getBoundingClientRect().bottom <= bt.getBoundingClientRect().top; }})()"))
      await A("render()"); await pg.wait_for_timeout(150)
      check("Bilan : reste ouvert si l'écran se redessine", await J(f"{bb}.getAttribute('aria-expanded')") == "true" and await J(vis(B, "Une fois par semaine")) is True)
      await A(f"{bb}.click()")
      check("Bilan : 2e tap → replié", await J(f"{bb}.getAttribute('aria-expanded')") == "false" and await J(vis(B, "Une fois par semaine")) is False)
      pg.set_default_timeout(5000)
      if await pg.locator("#app .card .infobtn").count(): await pg.focus("#app .card .infobtn"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(100)
      check("clavier : Entrée sur le ⓘ l'ouvre", await J(f"{bb}.getAttribute('aria-expanded')") == "true")
      await pg.keyboard.press("Space"); await pg.wait_for_timeout(100)
      check("clavier : Espace le referme, le focus reste sur le ⓘ", await J(f"{bb}.getAttribute('aria-expanded')") == "false" and await J("document.activeElement.classList.contains('infobtn')"))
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
      await A(f"{pb}.click()")
      check("Photos : 1er tap → « Restent uniquement sur cet appareil (jamais envoyées ni synchronisées) » et l'astuce", await J(vis(P, "Restent uniquement sur cet appareil (jamais envoyées ni synchronisées)")) is True and await J(vis(P, "même lumière, même endroit")) is True)
      check("Photos : … et « Touche une photo pour choisir « avant » (orange) puis « après » (bleu) »", await J(vis(P, "Touche une photo pour choisir « avant » (orange) puis « après » (bleu)")) is True)
      check("les 2 ⓘ sont indépendants (Bilan reste replié)", await J(f"{bb}.getAttribute('aria-expanded')") == "false")
      check("même composant : même taille et même place pour les 2 ⓘ", await J(f"(() => {{ const a = getComputedStyle({bb}), c = getComputedStyle({pb}); return ['font-size', 'width', 'height', 'margin-right', 'border-radius'].every(k => a[k] === c[k]); }})()") is True)
      check("ouvert : le ⓘ passe en couleur du texte (fermé : gris)", await J(f"getComputedStyle({pb}).color !== getComputedStyle({bb}).color") is True)
      ca = await J(CONTRAST + f"('#app .infobtn')")
      check("ⓘ gris discret mais lisible en clair (contraste ≥ 3:1)", isinstance(ca, (int, float)) and ca >= 3, ca)
      # 05/12 (soir, Vuthy : « dans une petite fiche en mode case ») : l'explication ouverte est une case encadrée
      await A(f"S.info = {{ bilan: true, photos: true }}; render()")
      cb, cp = await J(CASE + "('#info-bilan')"), await J(CASE + "('#info-photos')")
      check("clair : explication ouverte = une case (fond teinté ≠ carte, coins arrondis, marge intérieure)", cb == {"fond": True, "coins": True, "marge": True, "visible": True}, cb)
      check("clair : même case pour les Photos (même composant)", cp == cb, cp)
      ta = await J(TXT + "('#info-bilan')")
      check("explication lisible dans sa case en clair (texte ≥ 4,5:1)", isinstance(ta, (int, float)) and ta >= 4.5, ta)
      await shot("apres-corps-clair-ouvert.png")
      await A("S.info = { photos: true }; render()")  # retour à l'état d'avant : Photos ouvert, Bilan fermé
      await A(f"{pb}.click()")
      check("Photos : 2e tap → replié", await J(vis(P, "Restent uniquement")) is False)
      check("même composant : même couleur quand les 2 sont fermés", await J(f"getComputedStyle({pb}).color === getComputedStyle({bb}).color") is True)
      await shot("apres-corps-clair.png")
      # ---------- sombre ----------
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); render()"); await pg.wait_for_timeout(400)
      cs = await J(CONTRAST + f"('#app .infobtn')")
      check("ⓘ lisible en sombre (contraste ≥ 3:1)", isinstance(cs, (int, float)) and cs >= 3, cs)
      await A(f"S.info = {{ bilan: true }}; render()")
      cs2 = await J(CASE + "('#info-bilan')")
      check("sombre : explication ouverte = une case", cs2 == {"fond": True, "coins": True, "marge": True, "visible": True}, cs2)
      ts = await J(TXT + "('#info-bilan')")
      check("explication lisible dans sa case en sombre (texte ≥ 4,5:1)", isinstance(ts, (int, float)) and ts >= 4.5, ts)
      await A(f"S.info = {{}}; render()")
      await shot("apres-corps-sombre.png")
      await A(f"{bb}.click(); {pb}.click()"); await shot("apres-corps-sombre-ouvert.png"); await A(f"{bb}.click(); {pb}.click()")
      # ---------- Séance : plus de carte « Récupération des muscles » ----------
      await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); ACT.tab({ dataset: { v: 'workout' } }); render()"); await pg.wait_for_timeout(400)
      t = await txt()
      check("Séance : pas de carte « Récupération des muscles »", "Récupération des muscles" not in t and await J("!document.querySelector('#app [data-act=bodyRecovery], #app [data-act=bodyAtlas]')"), t[:120])
      check("Séance : la prochaine séance est toujours là", "Commencer" in t)
      await shot("apres-seance-clair.png")
      # chemin de secours (sans progs.js) : pas de carte non plus
      t2 = await J("(() => { const f = window.progSeanceHTML; window.progSeanceHTML = undefined; const h = viewWorkout(); window.progSeanceHTML = f; return h; })()")
      check("Séance (chemin sans programme actif) : pas de carte Récupération, « Démarrer » reste", isinstance(t2, str) and "Récupération des muscles" not in t2 and "Démarrer" in t2, str(t2)[:80])
      check("le code de la carte est gardé (recoveryCardHTML)", "Récupération des muscles" in (await J("typeof recoveryCardHTML === 'function' ? recoveryCardHTML() : ''") or ""))
      # nulle part ailleurs : tous les écrans de l'app (et les 3 onglets de Progrès) sans la carte ; personne n'appelle recoveryCardHTML (vérifié aussi dans le code)
      check("nulle part ailleurs : aucun écran n'affiche la carte", await J("(() => { const out = [], fs = {}; ['viewToday', 'viewTodayN', 'viewKitchen', 'viewCoach', 'viewProfile', 'viewExplore', 'viewAmis', 'viewProgs', 'viewRegMuscu'].forEach(n => { if (typeof window[n] === 'function') fs[n] = window[n]; }); ['corps', 'exos', 'seances'].forEach(k => { fs['viewProgress:' + k] = () => { S.progTab = k; return viewProgress(); }; }); Object.entries(fs).forEach(([n, f]) => { try { if (String(f()).includes('Récupération des muscles')) out.push(n); } catch (e) { out.push(n + ' : ' + e.message); } }); S.progTab = 'corps'; return out; })()") == [])
      src = "".join(open(os.path.join(D, "src", f)).read() for f in os.listdir(os.path.join(D, "src")) if f.endswith(".js"))
      check("dans le code : recoveryCardHTML n'est plus appelée (seulement définie)", src.count("recoveryCardHTML(") == 1, src.count("recoveryCardHTML("))
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); ACT.tab({ dataset: { v: 'workout' } }); render()"); await pg.wait_for_timeout(400); await shot("apres-seance-sombre.png")
      # ---------- petit écran ----------
      await pg.set_viewport_size({"width": 375, "height": 812}); await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); " + corps); await pg.wait_for_timeout(300)
      await A(f"{bb}.click()")
      check("375 px : la page ne déborde pas, ⓘ ouvert", await J("document.documentElement.scrollWidth <= innerWidth + 1"))
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

asyncio.run(web_part())
print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]
