# Chaque compte a ses données sur l'appareil (24/12/2026) : src/comptes.js et la synchro de src/platform_pwa.js.
# Deux personnes sur le même appareil ne voient jamais les données l'une de l'autre et rien ne part dans le mauvais compte ; rien n'est effacé.
# L'app telle qu'en ligne (build --pwa), pilotée par son vrai écran Profil, contre un FAUX serveur local (comptes, jetons, table docs, refus d'une
# ligne d'un autre compte comme la vraie règle). Tout le reste du réseau est coupé : jamais d'appel au vrai Supabase.
# L'ancienne version (OLD, par défaut 278fea7) est construite à part et servie sur /old/ : mêmes données locales, pour essayer la mise à jour.
# Lancer : cd dev && python3 build.py --pwa && PORT=8861 python3 testcomptes.py          (une partie : PART=1, 2 ou 3)
#          montrer le défaut d'avant : ANCIEN=1 PORT=8861 PART=1 python3 testcomptes.py   (l'ancienne version, des échecs attendus)
import asyncio, base64, json, os, shutil, socket, subprocess, sys, tempfile, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8861")); PART = os.environ.get("PART", ""); OLD = os.environ.get("OLD", "278fea7")
ANCIEN = bool(os.environ.get("ANCIEN")); BASE = f"http://127.0.0.1:{PORT}"; CHROME = os.environ.get("CHROME") or next(c for c in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe") if os.path.exists(c)); SHOTS = os.environ.get("SHOTS", "")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:500]})" if info != "" and not cond else ""), flush=True)
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# ---------- faux serveur ----------
class DB: # comptes d'essai, inventés
  users = {"a@exemple.test": "essai-a", "b@exemple.test": "essai-b"}; rows = {}; t = 0; refused = []; posts = []; delay = 0; outs = []; gros = 0; plein = 0; dead = set(); lock = threading.Lock(); down = False; n = 0
  @classmethod
  def reset(cls): cls.users = {"a@exemple.test": "essai-a", "b@exemple.test": "essai-b"}; cls.rows = {}; cls.refused = []; cls.posts = []; cls.delay = 0; cls.dead = set(); cls.down = False; cls.outs = []; cls.gros = 0; cls.plein = 0
  @classmethod
  def of(cls, who): return {k[1]: r for k, r in cls.rows.items() if k[0] == "id-" + who}
  @classmethod
  def put(cls, who, id, data):
    with cls.lock: cls.t += 1; cls.rows[("id-" + who, id)] = {"id": id, "data": data, "deleted": data is None, "server_ts": time.strftime("%Y-%m-%dT", time.gmtime(1767225600)) + f"{cls.t // 3600:02d}:{cls.t // 60 % 60:02d}:{cls.t % 60:02d}+00:00"}
class H(SimpleHTTPRequestHandler):
  def log_message(self, *a): pass
  def translate_path(self, path):
    p = urlparse(path).path
    return os.path.join(OLDDIST if p.startswith("/old/") else os.path.join(D, "dist"), (p[5:] if p.startswith("/old/") else p.lstrip("/")) or "index.html")
  def out(self, code, o=None):
    b = b"" if o is None else json.dumps(o).encode(); self.send_response(code); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
  def who(self):
    t = (self.headers.get("Authorization") or "").replace("Bearer ", ""); return None if t in DB.dead or not t.startswith("tok.") else t.split(".")[1]
  def do_GET(self):
    u = urlparse(self.path)
    if not u.path.startswith("/rest/"): return super().do_GET()
    if DB.down: return self.out(503, {"message": "panne"})
    if DB.delay: time.sleep(DB.delay)
    w = self.who()
    if not w: return self.out(401, {"message": "JWT expired"})
    since = parse_qs(u.query).get("server_ts", ["gt.1970"])[0][3:].replace(" ", "+"); rs = sorted((r for r in DB.of(w).values() if r["server_ts"] > since), key=lambda r: r["server_ts"]); self.out(200, rs[:500])
  def do_POST(self):
    u = urlparse(self.path); body = json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)) or b"null")
    if DB.down: return self.out(503, {"message": "panne"})
    def tok(w): DB.n += 1; return {"access_token": f"tok.{w}.{DB.n}", "refresh_token": f"ref.{w}.{DB.n}", "expires_in": 3600, "user": {"id": "id-" + w, "email": w + "@exemple.test"}}
    if u.path == "/auth/v1/signup": DB.users[body["email"]] = body["password"]; return self.out(200, tok(body["email"].split("@")[0]))
    if u.path == "/auth/v1/token":
      if "refresh" in u.query:
        if body["refresh_token"] in DB.dead: return self.out(400, {"error_description": "Invalid Refresh Token"})
        if DB.delay: time.sleep(DB.delay)
        return self.out(200, tok(body["refresh_token"].split(".")[1]))
      return self.out(200, tok(body["email"].split("@")[0])) if DB.users.get(body["email"]) == body["password"] else self.out(400, {"error_description": "Invalid login credentials"})
    if u.path == "/auth/v1/logout": # comme le vrai : sans « scope », tout est fermé
      w = self.who(); k = parse_qs(u.query).get("scope", ["global"])[0]
      if not w: return self.out(401, {"message": "JWT expired"})
      DB.outs.append((w, k)); DB.dead.add(self.headers["Authorization"][7:].replace("tok.", "ref.")); DB.fini = getattr(DB, "fini", set()) | ({w} if k == "global" else set())
      return self.out(204)
    if u.path == "/rest/v1/docs":
      if DB.delay: time.sleep(DB.delay)
      w = self.who()
      if not w: return self.out(401, {"message": "JWT expired"})
      if any(r.get("user_id", "id-" + w) != "id-" + w for r in body): DB.refused.append((w, [r["id"] for r in body])); return self.out(403, {"message": "row-level security"})
      # limites de dev/migrations : tout le paquet est refusé, comme la vraie base
      if DB.gros and any(len(json.dumps(r["data"])) > DB.gros for r in body): return self.out(413, {"code": "PT413", "message": "document trop gros"})
      if DB.plein and len(DB.of(w)) + sum(1 for r in body if (("id-" + w, r["id"]) not in DB.rows)) > DB.plein: return self.out(413, {"code": "PT413", "message": "compte plein"})
      DB.posts.append((w, [r["id"] for r in body])); [DB.put(w, r["id"], None if r["deleted"] else r["data"]) for r in body]; return self.out(201)
    self.out(404, {})

def build_old():
  t = tempfile.mkdtemp(prefix="testcomptes-"); z = os.path.join(t, "dev.zip"); subprocess.run(["git", "-C", os.path.join(D, ".."), "archive", "--format=zip", "-o", z, OLD, "dev"], check=True); shutil.unpack_archive(z, t)
  shutil.copytree(os.path.join(D, "vendor"), os.path.join(t, "dev", "vendor"), dirs_exist_ok=True); r = subprocess.run([sys.executable, "build.py", "--pwa"], cwd=os.path.join(t, "dev"), capture_output=True, text=True); assert r.returncode == 0, r.stderr[-600:]
  return os.path.join(t, "dev", "dist")

async def main():
  global OLDDIST
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  OLDDIST = build_old(); srv = ThreadingHTTPServer(("127.0.0.1", PORT), H); srv.daemon_threads = True; srv.handle_error = lambda *a: None; threading.Thread(target=srv.serve_forever, daemon=True).start()
  from playwright.async_api import async_playwright
  outside, errs = [], []
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    async def device(sw="block"): # un appareil neuf : stockage vide, tout le réseau coupé sauf le faux serveur
      DB.reset(); ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", service_workers=sw)
      async def route(r):
        if r.request.url.startswith(BASE): return await r.continue_()
        outside.append(r.request.url); await r.abort()
      await ctx.route(lambda u: u.startswith("http"), route)
      await ctx.add_init_script(f"localStorage.setItem('muscu_cfg', JSON.stringify({{ url: '{BASE}', anon: 'faux' }})); localStorage.setItem('muscu_onb_hide', '1'); localStorage.setItem('muscu_lang', 'fr-FR');")
      return ctx
    class T: # un onglet
      def __init__(s, pg): s.pg = pg
      async def J(s, x):
        for _ in range(3):
          try: return json.loads(await s.pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
          except Exception as e:
            if "navigation" not in str(e) and "destroyed" not in str(e): return f"ERREUR {str(e)[:260]}"
            await s.pg.wait_for_timeout(400)
      async def do(s, x): return await s.J(f"(() => {{ {x}; return 1; }})()")
      async def wait(s, ms=300): await s.pg.wait_for_timeout(ms)
      async def until(s, x, ms=15000): # attend une vraie condition (jamais un temps fixe : le Mac peut être chargé)
        end = time.time() + ms / 1000
        while time.time() < end:
          try:
            if await s.pg.evaluate(f"(() => {{ try {{ return document.readyState === 'complete' && typeof ACT === 'object' && !Store.leaving && !Store.syncing && !!({x}); }} catch (e) {{ return false; }} }})()"): await s.wait(250); return True
          except Exception: pass
          await s.wait(80)
        print(f"  (attente dépassée : {x})"); return False
      async def ready(s): await s.until("Store.meta && (!Sync.sess() || !navigator.onLine || Store.lastSync || Store.syncErr)")
      async def go(s, path="/"): await s.pg.goto(BASE + path); await s.ready()
      async def reload(s): await s.pg.reload(); await s.ready()
      async def txt(s): return await s.pg.inner_text("body")
      async def profil(s): await s.do("if (S.sheet) closeSheet(); typeof rgGo === 'function' ? rgGo('compte') : ACT.tab({ dataset: { v: 'profile' } })"); await s.wait(200)
      async def login(s, who, act="login", pw=None):
        await s.profil(); await s.pg.fill("#auEmail", who + "@exemple.test"); await s.pg.fill("#auPass", pw or "essai-" + who); await s.pg.click(f"[data-act={act}]"); await (s.pg.click("[data-act=acYes]") if act == "signup" and not ANCIEN else s.wait(0)); await s.until(f"Sync.sess() && Sync.sess().user.id === 'id-{who}' && (Store.lastSync || Store.syncErr)")
      async def logout(s): await s.profil(); await s.pg.click("[data-act=logout]"); await s.wait(150); await s.until("!Sync.sess()")
      async def note(s, who, meal=True): # une journée, une séance avec douleur, un réglage : tout porte le nom de la personne
        await s.do(f"""const t = Date.now() - 864e5 - Math.floor(Math.random() * 1e6); Store.set('w-' + t, {{ name: 'Seance de {who}', start: t, end: t + 36e5, ex: [{{ id: 'bench_press', sets: [{{ w: 60, r: 8, t }}] }}], notes: 'douleur de {who}' }});
          Store.set('d-' + todayKey(), {{ entries: [makeEntry({{ name: 'Repas de {who}', per100: {{ kcal: 100, p: 10, c: 10, f: 1 }} }}, 100, 'Dîner')], acts: [] }});
          Store.set('settings', Object.assign({{}}, Store.get('settings', {{}}), {{ geminiKey: 'cle-de-{who}' }})); Store.set('pains', {{ ok: 1, list: [{{ id: 'p{who}', zone: 'epaule', note: 'mal de {who}' }}] }})""")
      async def sync(s):
        try: await s.pg.evaluate("Sync.run(true)")
        except Exception: pass # la page s'est rouverte pendant l'échange (l'autre onglet a changé de personne)
        await s.wait(150); await s.ready()
      async def has(s, who): return f"de {who}" in json.dumps(await s.J("Store.docs"), ensure_ascii=False) or f"de-{who}" in json.dumps(await s.J("Store.docs"))
      async def phone(s): return json.dumps(await s.J("Object.assign({}, localStorage)"), ensure_ascii=False) # tout ce que garde l'appareil
      async def dirty(s): return await s.J("Object.keys(Store.meta.dirty).length")
    async def tab(ctx, path="/"):
      pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:300])); t = T(pg); await t.go(path); return t
    srv_has = lambda who, x: f"de {x}" in json.dumps(DB.of(who), ensure_ascii=False) or f"de-{x}" in json.dumps(DB.of(who))
    async def shot(t, n):
      if SHOTS: os.makedirs(SHOTS, exist_ok=True); await t.pg.screenshot(path=os.path.join(SHOTS, n + ".png"))
    P0 = "/old/" if ANCIEN else "/"

    if PART in ("", "1"):
      print("\n===== 1. A se déconnecte, B se connecte sur le même appareil =====")
      ctx = await device(); t = await tab(ctx, P0); await t.login("a"); await t.note("a"); await t.sync(); check("les données de A sont dans le compte de A", srv_has("a", "a")); avant = json.dumps(DB.of("a"), sort_keys=True)
      await t.logout(); check("déconnecté : rien de A à l'écran", not await t.has("a"))
      await t.do("ACT.tab({ dataset: { v: 'home' } })"); check("l'Accueil et Progrès n'affichent rien de A", "de a" not in await t.txt())
      await t.login("b"); check("B ne voit rien de A", not await t.has("a")); check("RIEN de A dans le compte en ligne de B", not srv_has("b", "a"), DB.of("b")); check("B n'a pas reçu les réglages de A (clé IA)", await t.J("(Store.get('settings', {}) || {}).geminiKey ?? null") is None)
      await t.note("b"); await t.sync(); check("ce que note B part dans le compte de B", srv_has("b", "b") and not srv_has("b", "a")); check("le compte de A n'a pas bougé", json.dumps(DB.of("a"), sort_keys=True) == avant)
      x = await t.phone(); check("rien n'est effacé : les données de A sont toujours gardées sur l'appareil", "Seance de a" in x and "Seance de b" in x)
      await t.logout(); await t.login("a"); check("A se reconnecte : tout est là, rien de B", await t.has("a") and not await t.has("b") and not srv_has("a", "b"))
      check("A après rechargement : toujours A", (await t.reload() or 1) and await t.has("a") and not await t.has("b")); check("aucune ligne refusée par le serveur", not DB.refused, DB.refused); await ctx.close()

      print("\n===== 2. sans compte, puis première connexion (comme aujourd'hui) =====")
      ctx = await device(); t = await tab(ctx, P0); await t.note("a"); await t.login("a"); check("les données notées sans compte vont dans le compte", srv_has("a", "a") and await t.has("a")); check("plus rien à envoyer", await t.dirty() == 0)
      check("aucune question posée", await t.J("!S.sheet")); await ctx.close()

      print("\n===== 3. création d'un compte sur un appareil où A s'est connecté =====")
      ctx = await device(); t = await tab(ctx, P0); await t.login("a"); await t.note("a"); await t.sync(); await t.logout(); await t.login("c", "signup"); check("le nouveau compte est vide", not await t.has("a") and not srv_has("c", "a"), DB.of("c")); await ctx.close()

      print("\n===== 4. hors ligne, modifications pas envoyées au moment de se déconnecter =====")
      ctx = await device(); t = await tab(ctx, P0); await t.login("a"); await t.sync(); DB.down = True; await t.note("a"); await t.sync(); check("en attente (serveur en panne)", await t.dirty() >= 3 and not srv_has("a", "a"))
      if not ANCIEN: await t.do("window.__t = []; const f = toast; toast = m => { __t.push(m); f(m); }")
      await t.logout(); check("déconnexion possible quand même, rien de A à l'écran", not await t.has("a") and await t.J("Sync.sess() === null"))
      check("message : ce qui n'est pas envoyé est gardé et partira", await t.until("document.body.innerText.includes('reconnect')", 6000), (await t.txt())[-300:])
      DB.down = False; await t.login("b"); check("B se connecte : rien de A n'est envoyé", not srv_has("b", "a")); await t.logout(); await t.login("a")
      check("A se reconnecte : ses modifications en attente partent chez lui", srv_has("a", "a") and await t.has("a") and await t.dirty() == 0); await ctx.close()

      print("\n===== 5. deux onglets =====")
      ctx = await device(); t = await tab(ctx, P0); await t.login("a"); await t.note("a"); await t.sync(); u = await tab(ctx, P0); check("le 2e onglet montre A", await u.has("a"))
      await ctx.set_offline(True); await t.do("Store.set('d-2031-01-01', { entries: [], acts: [], weight: 71 })"); await u.wait(200); await u.do("Store.set('d-2031-01-02', { entries: [], acts: [], weight: 72 })"); await t.wait(200)
      ls = await t.J("JSON.parse(localStorage.getItem(Object.keys(localStorage).filter(k => k.startsWith('muscu_v1')).find(k => localStorage.getItem(k).includes('Seance de a'))))"); check("chaque onglet garde ce que l'autre a noté hors ligne", isinstance(ls, dict) and "d-2031-01-01" in ls and "d-2031-01-02" in ls); await ctx.set_offline(False); await t.sync(); await u.sync()
      await t.logout(); await t.login("b"); await u.wait(300); await u.ready(); check("l'autre onglet suit : plus rien de A", not await u.has("a")); await u.note("b"); await u.sync(); await t.sync(); check("rien de A chez B, même depuis l'autre onglet", not srv_has("b", "a") and srv_has("b", "b") and not srv_has("a", "b"), DB.posts[-3:]); await ctx.close()
      # onglet endormi : la session a changé sans qu'il ait reçu le message du navigateur
      ctx = await device(); t = await tab(ctx, P0); await t.login("a"); await t.note("a"); await t.sync(); await t.do("Store.set('d-2031-01-03', { entries: [{ id: 'x', name: 'Repas de a', g: 1, n: { kcal: 1 } }], acts: [] })")
      await t.pg.evaluate("(async () => { localStorage.setItem('muscu_sess', JSON.stringify({ access_token: 'tok.b.900', refresh_token: 'ref.b.900', expires_at: Date.now() + 9e6, user: { id: 'id-b', email: 'b@exemple.test' } })); try { Store.meta.lastPull = null; Store.meta.firstSync = true; } catch (e) {} await Sync.run(true); })()"); await t.wait(300); await t.ready()
      check("onglet endormi : la session d'un autre n'envoie rien de A", not srv_has("b", "a") and not DB.refused, (DB.refused, list(DB.of("b")))); check("il se met à jour tout seul : l'espace de B", not await t.has("a")); await ctx.close()

    if PART in ("", "2") and not ANCIEN:
      OWN = "ACC.slots().map(x => x.meta.own || null)"
      print("\n===== 6. notes sans compte sur un appareil qui a déjà servi à un compte =====")
      ctx = await device(); t = await tab(ctx); await t.login("a"); await t.sync(); await t.logout(); await t.note("z"); await t.wait(300)
      await t.login("b"); check("B : on demande avant d'ajouter ces notes", "sans compte" in await t.txt() and await t.J("!!S.sheet")); check("rien n'est parti en attendant", not srv_has("b", "z")); await shot(t, "1-question")
      await t.pg.click("[data-act=accNo]"); await t.sync(); check("« Non » : rien n'est envoyé ni montré", not srv_has("b", "z") and not await t.has("z")); await t.reload(); check("la question ne revient pas", await t.J("!S.sheet")); await t.profil(); check("elles restent accessibles dans Profil", "Notes sans compte" in await t.txt()); await t.do("$('[data-act=accAsk]').scrollIntoView({ block: 'center' })"); await shot(t, "2-profil")
      await t.note("b"); await t.sync(); await t.logout(); check("déconnecté : les notes sans compte sont toujours là", await t.has("z")); await t.login("a"); check("A : on lui demande aussi", await t.J("!!S.sheet")); await t.do("Store.set('d-' + todayKey(), { entries: [{ id: 'aa', name: 'Repas de a', g: 100, n: { kcal: 100, p: 1, c: 1, f: 1 }, per100: { kcal: 100 }, t: Date.now(), meal: 'Dîner' }], acts: [] })")
      await t.pg.click("[data-act=accYes]"); await t.wait(400); await t.sync(); d = [e["name"] for e in (DB.of("a").get("d-" + await t.J("todayKey()")) or {"data": {"entries": []}})["data"]["entries"]]
      check("« Oui » : ajoutées au compte, sans remplacer le repas déjà noté le même jour", srv_has("a", "z") and sorted(d) == ["Repas de a", "Repas de z"], d); await t.logout(); check("ensuite l'espace sans compte est vide", not await t.has("z")); check("et rien n'est effacé de l'appareil", "Seance de z" in await t.phone())
      await t.login("a"); check("pas de 2e question", await t.J("!S.sheet")); await ctx.close()

      print("\n===== 6 bis. choix d'exercices à l'import : compte et notes sans compte réunis (ACC.fill) =====")
      # le compte a noté le choix de l'appli, l'appareil celui de la personne ; puis l'inverse : la personne gagne toujours, aussi après l'aller-retour par le serveur
      for cas, compte, appareil in (("la personne a choisi sur l'appareil", "auto", "perso"), ("la personne a choisi dans le compte", "perso", "auto")):
        ctx = await device(); t = await tab(ctx)
        imp = lambda q: "Store.set('imports', { map: { 'lunge barbell': %s }, moi: %s, lots: [] })" % (("IMP.tableId('lunge')", "{}") if q == "auto" else ("'leg_press'", "{ 'lunge barbell': 'leg_press' }"))
        await t.login("a"); await t.do(imp(compte)); await t.sync(); await t.logout(); await t.note("z"); await t.do(imp(appareil)); await t.wait(200)
        await t.login("a"); ask = await t.J("!!S.sheet"); await t.pg.click("[data-act=accYes]"); await t.wait(400); await t.sync()
        d = (DB.of("a").get("imports") or {}).get("data") or {}; m = await t.J("recupMatch('Lunge (Barbell)')")
        check(f"{cas} : son choix gagne", ask and m == {"id": "leg_press", "sure": True}, (ask, m)); check("… et il est bien dans le compte, sur le serveur", d.get("moi") == {"lunge barbell": "leg_press"}, d)
        await t.reload(); await t.sync(); check("… encore là après rechargement", await t.J("recupMatch('Lunge (Barbell)').id") == "leg_press"); await ctx.close()

      print("\n===== 7. appareil installé avec l'ancienne version, compte connecté =====")
      ctx = await device(); t = await tab(ctx, "/old/"); await t.login("a"); await t.note("a"); await t.sync(); DB.down = True; await t.do("Store.set('d-2031-01-05', { entries: [], acts: [], weight: 75 })"); await t.wait(100); docs = await t.J("Store.docs"); DB.down = False; octets = await t.J("Object.entries(localStorage).reduce((a, [k, v]) => a + v.length, 0)")
      await ctx.set_offline(True); await ctx.set_offline(False); await t.go("/"); now = await t.J("Store.docs"); check("mise à jour : exactement les mêmes données", now == docs, [k for k in set(now) | set(docs) if now.get(k) != docs.get(k)]); check("sans se reconnecter, et ce qui attendait est parti", await t.J("!!Sync.sess()") and "d-2031-01-05" in DB.of("a") and await t.dirty() == 0)
      check("rien n'est recopié (pas de place en plus sur l'appareil)", abs(await t.J("Object.entries(localStorage).reduce((a, [k, v]) => a + v.length, 0)") - octets) < 1500); check("ces données appartiennent à A", await t.J(OWN) == ["id-a"], await t.J(OWN))
      await t.logout(); await t.login("b"); check("puis B : rien de A", not await t.has("a") and not srv_has("b", "a")); await t.logout(); await t.login("a"); check("puis A : tout revient", await t.J("Store.docs") == docs); await ctx.close()

      print("\n===== 8. ancienne version, déjà déconnecté : propriétaire inconnu =====")
      async def inconnu():
        ctx = await device(); t = await tab(ctx, "/old/"); await t.login("a"); await t.note("a"); await t.sync(); await t.pg.evaluate("ACT.logout()"); await t.wait(200); await t.do("Store.set('d-2031-01-06', { entries: [], acts: [], weight: 76 })"); await t.go("/"); return ctx, t
      ctx, t = await inconnu(); check("après la mise à jour, les données sont toujours affichées", await t.has("a")); await t.login("b"); check("B se connecte : rien n'est envoyé ni affiché", not await t.has("a") and not srv_has("b", "a") and "d-2031-01-06" not in DB.of("b")); check("pas de question automatique (ce ne sont sans doute pas ses données)", await t.J("!S.sheet")); await t.profil(); check("Profil le dit", "Notes sans compte" in await t.txt())
      await t.logout(); await t.login("a"); await t.sync(); check("A se connecte : reconnu tout seul, sa modification en attente part chez lui", await t.has("a") and "d-2031-01-06" in DB.of("a") and await t.J("!S.sheet"), list(DB.of("a"))); await t.profil(); check("et plus rien n'est mis de côté", "Notes sans compte" not in await t.txt()); await ctx.close()
      ctx, t = await inconnu(); await t.login("c", "signup"); await t.profil(); await t.pg.click("[data-act=accAsk]"); await t.wait(200); check("nouveau compte : on peut les reprendre à la main, avec un avertissement", "d'une autre personne" in await t.txt(), (await t.txt())[-400:]); await shot(t, "3-inconnu"); await t.pg.click("[data-act=accYes]"); await t.wait(300); await t.sync(); check("reprises en entier", srv_has("c", "a") and "d-2031-01-06" in DB.of("c")); await ctx.close()

      print("\n===== 9. ancienne version, jamais connecté =====")
      ctx = await device(); t = await tab(ctx, "/old/"); await t.note("a"); await t.go("/"); check("toujours là", await t.has("a")); await t.login("a"); check("première connexion : dans le compte, sans question", srv_has("a", "a") and await t.J("!S.sheet")); await ctx.close()

      print("\n===== 10. session expirée =====")
      ctx = await device(); t = await tab(ctx); await t.login("a"); await t.note("a"); await t.sync(); s = await t.J("Sync.sess()"); DB.dead |= {s["refresh_token"], s["access_token"]}; await t.do("const s = Sync.sess(); s.expires_at = 0; localStorage.setItem('muscu_sess', JSON.stringify(s))"); await t.do("Store.set('d-2031-01-07', { entries: [], acts: [], weight: 77 })"); await t.sync()
      check("la personne garde ses données à l'écran", await t.has("a") and await t.J("Sync.sess() === null")); await t.reload(); check("même après un rechargement", await t.has("a")); await t.profil(); check("Profil dit avec quel compte se reconnecter", "a@exemple.test" in await t.txt()); await t.do("$('#auEmail').scrollIntoView({ block: 'center' })"); await shot(t, "4-expiree")
      await t.login("b"); check("B se connecte à la place : rien de A", not await t.has("a") and not srv_has("b", "a")); await t.logout(); await t.login("a"); check("A se reconnecte : rien de perdu, l'attente part", await t.has("a") and "d-2031-01-07" in DB.of("a")); await ctx.close()

      print("\n===== 11. déconnexion pendant un envoi, pendant un renouvellement =====")
      ctx = await device(); t = await tab(ctx); await t.login("a"); await t.sync(); DB.delay = 1.2; await t.note("a"); await t.do("Sync.run(true); LS.set(ACC.CUR, { s: ACC.anon().s }); Sync.setSess(null)"); DB.delay = 0; await t.wait(200)
      await t.reload(); await t.login("b"); await t.sync(); check("rien de A chez B", not srv_has("b", "a") and not await t.has("a")); await t.logout(); await t.login("a"); check("A retrouve tout", await t.has("a") and srv_has("a", "a")); s = await t.J("Sync.sess()")
      DB.delay = 1; await t.do("const s = Sync.sess(); s.expires_at = 0; localStorage.setItem('muscu_sess', JSON.stringify(s)); Sync.run(true)"); await t.wait(200); await t.do("Sync.setSess(null)"); await t.wait(1600); DB.delay = 0; check("un renouvellement en route ne reconnecte pas tout seul", await t.J("Sync.sess() === null")); await ctx.close()

      print("\n===== 12. photos de physique (gardées sur l'appareil) =====")
      ctx = await device(); t = await tab(ctx); PH = "(async () => JSON.stringify((await phLoad()).map(x => x.view)))()"; add = lambda v: t.pg.evaluate(f"phAdd(new Blob(['x'], {{ type: 'image/jpeg' }}), '{v}').then(() => 1)")
      await add("face"); await t.login("a"); check("photo prise sans compte puis 1re connexion : gardée", await t.pg.evaluate(PH) == '["face"]'); await t.logout(); check("déconnecté : la photo de A ne se voit plus", await t.pg.evaluate(PH) == "[]"); await t.login("b"); await add("dos"); check("B ne voit que la sienne", await t.pg.evaluate(PH) == '["dos"]'); await t.logout(); await t.login("a"); check("A retrouve la sienne", await t.pg.evaluate(PH) == '["face"]'); await ctx.close()

      print("\n===== 13. sans internet : l'app se rouvre (service worker), ou un message =====")
      ctx = await device("allow"); t = await tab(ctx); await t.wait(1500); await t.login("a"); await t.note("a"); await t.sync(); await t.reload(); await ctx.set_offline(True); await t.do("Store.set('d-2031-01-08', { entries: [], acts: [], weight: 78 })"); await t.logout()
      check("déconnecté hors ligne : l'app est là, vide", await t.J("typeof Store === 'object' && !!document.querySelector('#nav button')") and not await t.has("a")); await ctx.set_offline(False); await t.login("a"); check("de retour : tout est là et part", await t.has("a") and "d-2031-01-08" in DB.of("a")); await ctx.close()
      ctx = await device(); t = await tab(ctx); await t.login("a"); await t.note("a"); await t.sync(); await ctx.set_offline(True); await t.profil(); await t.pg.click("[data-act=logout]"); await t.wait(900); x = await t.txt(); check("sans service worker : un message, rien de A", "internet" in x and "de a" not in x and not await t.has("a"), x[:200]); await ctx.set_offline(False); await t.wait(1500); check("au retour d'internet, l'app se rouvre toute seule", await t.J("typeof Store === 'object' && !!document.querySelector('#nav button')")); await ctx.close()

      print("\n===== 14. séance en cours et stockage plein =====")
      ctx = await device(); t = await tab(ctx); await t.login("a"); await t.do("const n = Date.now(); Store.set('w-' + n, { name: 'Seance de a', start: n, live: true, ex: [{ id: 'bench_press', sets: [{ w: 60, r: 8, t: n }] }], warm: {} })"); await t.logout(); check("séance en cours de A : pas chez les autres", await t.J("!liveWorkout()")); await t.login("a"); check("A la retrouve en cours", await t.J("!!liveWorkout()"))
      await t.do("localStorage.setItem('bourre', 'x'.repeat(5200000 - Object.entries(localStorage).reduce((a, [k, v]) => a + k.length + v.length, 0) - 300))"); await t.do("Store.set('d-2031-01-09', { entries: [], acts: [], notes: 'y'.repeat(4000), weight: 79 })"); m = await t.J("JSON.parse(localStorage.getItem(Store.keys[1])).dirty"); dd = await t.J("JSON.parse(localStorage.getItem(Store.keys[0]))"); check("stockage plein : le suivi de synchro ne prend jamais d'avance sur les données", ("d-2031-01-09" in m) == ("d-2031-01-09" in dd), m); await t.sync(); check("et la donnée part quand même en ligne", "d-2031-01-09" in DB.of("a")); await ctx.close()

    if PART in ("", "3") and not ANCIEN: # 24/12 : limites de la base, déconnexion côté serveur
      print("\n===== 13. note trop lourde ou compte plein : le reste passe, rien n'est perdu =====")
      ctx = await device(); t = await tab(ctx); await t.login("a"); await t.sync(); DB.gros = 5000
      await t.do("Store.set('d-2031-02-01', { entries: [], acts: [], notes: 'y'.repeat(9000) }); Store.set('d-2031-02-02', { entries: [], acts: [], weight: 71 }); Store.set('d-2031-02-03', { entries: [], acts: [], weight: 72 })"); await t.sync()
      check("les autres notes sont envoyées", "d-2031-02-02" in DB.of("a") and "d-2031-02-03" in DB.of("a") and "d-2031-02-01" not in DB.of("a"), list(DB.of("a")))
      check("la note trop lourde reste sur l'appareil, encore à envoyer", await t.J("Object.keys(Store.meta.dirty)") == ["d-2031-02-01"] and await t.J("Store.get('d-2031-02-01').notes.length") == 9000, await t.J("Store.meta.dirty"))
      await t.do("ACT.tab({ dataset: { v: 'home' } })"); check("la personne le sait, en clair", "Une note trop lourde n'a pas pu être envoyée. Elle reste sur cet appareil." in await t.txt() and not await t.J("Store.syncErr"), await t.J("Store.banner()"))
      await t.do("Store.set('d-2031-02-01', { entries: [], acts: [], notes: 'court' })"); await t.sync(); check("raccourcie : elle part et le message s'en va", "d-2031-02-01" in DB.of("a") and await t.J("Store.banner()") == "" and await t.dirty() == 0)
      DB.gros = 0; DB.plein = len(DB.of("a")); DB.posts = []
      await t.do("for (let i = 1; i < 30; i++) Store.set('d-2032-01-' + String(i).padStart(2, '0'), { entries: [], acts: [], weight: 70 + i }); Store.set('d-2031-02-03', { entries: [], acts: [], weight: 99 })"); await t.sync()
      check("compte plein : rien n'est perdu, le message le dit", await t.dirty() >= 29 and "Ton espace en ligne est plein" in await t.J("Store.banner()"), [await t.dirty(), await t.J("Store.banner()")])
      DB.plein = 0; await t.sync(); check("place retrouvée : tout part", await t.dirty() == 0 and len([k for k in DB.of("a") if k.startswith("d-2032")]) == 29 and await t.J("Store.banner()") == "")

      print("\n===== 14. se déconnecter ferme aussi la connexion sur le serveur =====")
      ref = await t.J("Sync.sess().refresh_token"); await t.logout(); check("cet appareil seulement", DB.outs == [("a", "local")] and ref in DB.dead, DB.outs)
      await t.login("a"); await t.profil(); await t.pg.click("[data-act=logoutAll]"); await t.wait(200); check("« partout » : une question d'abord", "Tes données ne sont pas effacées" in await t.txt() and await t.J("!!Sync.sess()")); await shot(t, "deconnexion-partout")
      await t.pg.click("[data-act=logoutAllOk]"); await t.wait(150); await t.until("!Sync.sess()"); check("« partout » : tous les appareils", ("a", "global") in DB.outs, DB.outs); check("et rien de A à l'écran", not await t.has("a"))
      await t.login("a"); n = len(DB.outs); DB.outs = []; await t.wait(1200); await ctx.set_offline(True); await t.do("Sync.logoutAll()"); await t.wait(400); check("« partout » sans internet : dit que ça n'a pas marché, reste connecté", await t.J("!!Sync.sess()") and "restent connectés" in await t.txt())
      await t.profil(); await t.do("ACT.logout()"); await t.wait(1500); check("« Se déconnecter » marche toujours sans internet", await t.J("Sync.sess() === null") and not DB.outs); await ctx.close()

    check("aucun appel au vrai serveur", not [u for u in outside if "supabase" in u], outside[:3])
    if not ANCIEN: check("aucune erreur JavaScript", not errs, errs[:4])
    await b.close()
  srv.shutdown()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} KO"); [print("  KO :", x) for x in RES["bad"]]
  sys.exit(1 if RES["bad"] else 0)
if __name__ == "__main__": asyncio.run(main()) # testmoncompte.py reprend ce faux serveur
