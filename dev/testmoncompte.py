# Mot de passe oublié et suppression du compte (24/12/2026) : src/moncompte.js, par les vrais écrans, contre le FAUX serveur local de testcomptes.py.
# Aucun appel au vrai Supabase, aucun e-mail envoyé, comptes d'essai inventés. Le script supprimer-compte.sql n'est PAS exécuté ici : le faux serveur
# imite sa réponse (fonction absente, présente, mot de passe trop ancien).
# Lancer : cd dev && python3 build.py --pwa && PORT=8864 python3 testmoncompte.py
import asyncio, json, os, socket, sys, threading, time
os.environ.setdefault("PORT", "8864")
import testcomptes as TC
from testcomptes import DB, H, BASE, PORT, CHROME, check, RES
from http.server import ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs
SHOTS = os.environ.get("SHOTS", "")
class M: mails = []; rpc = []; installed = False; fresh = set(); ko = False; confirme = False; refus = False
class H2(H):
  def body(self): return json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)) or b"null")
  def do_GET(self):
    if urlparse(self.path).path == "/auth/v1/user": w = self.who(); return self.out(200, {"id": "id-" + w, "email": w + "@exemple.test"}) if w and w + "@exemple.test" in DB.users else self.out(403, {"error_code": "bad_jwt"})
    return super().do_GET()
  def do_PUT(self):
    w = self.who(); b = self.body()
    if not w: return self.out(401, {"error_code": "bad_jwt"})
    k = w + "@exemple.test"
    if DB.users.get(k) == b["password"]: return self.out(422, {"error_code": "same_password"})
    DB.users[k] = b["password"]; self.out(200, {"id": "id-" + w})
  def do_POST(self):
    u = urlparse(self.path)
    if u.path == "/auth/v1/signup" and M.refus: self.body(); return self.out(422, {"msg": "Mot de passe trop court"})
    if u.path == "/auth/v1/signup" and M.confirme: b = self.body(); DB.users[b["email"]] = b["password"]; return self.out(200, {"id": "x"}) # e-mail à confirmer : pas de session
    if u.path == "/auth/v1/recover":
      b = self.body()
      if b["email"] not in DB.users: return self.out(400, {"error_code": "user_not_found"}) # pire cas : un serveur qui le dirait
      M.mails.append((b["email"], parse_qs(u.query).get("redirect_to", [""])[0])); return self.out(200, {})
    if u.path == "/rest/v1/rpc/supprimer_mon_compte":
      b = self.body(); w = self.who(); M.rpc.append((w, b["confirmer"]))
      if not M.installed: return self.out(404, {"code": "PGRST202"})
      if not w: return self.out(401, {})
      if not b["confirmer"]: return self.out(200, False)
      if M.ko or (self.headers.get("Authorization") or "")[7:] not in M.fresh: return self.out(403, {"message": "mot de passe à redonner"})
      DB.users.pop(w + "@exemple.test"); [DB.rows.pop(k) for k in list(DB.rows) if k[0] == "id-" + w]; return self.out(200, True)
    return super().do_POST()
  def out(self, code, o=None):
    if isinstance(o, dict) and "access_token" in o and "grant_type=password" in self.path: M.fresh.add(o["access_token"])
    super().out(code, o)

async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  TC.OLDDIST = ""; srv = ThreadingHTTPServer(("127.0.0.1", PORT), H2); srv.daemon_threads = True; srv.handle_error = lambda *a: None; threading.Thread(target=srv.serve_forever, daemon=True).start()
  from playwright.async_api import async_playwright
  outside, errs = [], []
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    async def device(scheme="light"):
      DB.reset(); M.mails.clear(); M.rpc.clear(); M.fresh.clear(); M.installed = M.ko = False
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", service_workers="block", color_scheme=scheme, accept_downloads=True)
      async def route(r):
        if r.request.url.startswith(BASE): return await r.continue_()
        outside.append(r.request.url); await r.abort()
      await ctx.route(lambda u: u.startswith("http"), route)
      await ctx.add_init_script(f"if (location.protocol === 'http:') localStorage.setItem('muscu_cfg', JSON.stringify({{ url: '{BASE}', anon: 'faux' }})); if (location.protocol === 'http:') {{ localStorage.setItem('muscu_lang', 'fr-FR'); localStorage.setItem('muscu_onb_hide', '1'); localStorage.setItem('muscu_theme', '{'sombre' if scheme == 'dark' else 'clair'}'); }}")
      pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); return pg
    async def J(pg, x): return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
    async def until(pg, x, ms=15000):
      end = time.time() + ms / 1000
      while time.time() < end:
        try:
          if await pg.evaluate(f"(() => {{ try {{ return document.readyState === 'complete' && typeof ACT === 'object' && !Store.leaving && !Store.syncing && !!({x}); }} catch (e) {{ return false; }} }})()"): await pg.wait_for_timeout(250); return True
        except Exception: pass
        await pg.wait_for_timeout(80)
      print(f"  (attente dépassée : {x})"); return False
    async def profil(pg): await pg.evaluate("(() => { if (S.sheet) closeSheet(); rgGo('compte'); })()"); await pg.wait_for_timeout(200)
    async def login(pg, who, pw=None): await profil(pg); await pg.fill("#auEmail", who + "@exemple.test"); await pg.fill("#auPass", pw or "essai-" + who); await pg.click("[data-act=login]"); return await until(pg, f"Sync.sess() && Sync.sess().user.id === 'id-{who}' && Store.lastSync", 6000)
    async def note(pg, who): await pg.evaluate(f"(() => {{ Store.set('d-2031-01-05', {{ entries: [], acts: [], notes: 'jour de {who}', weight: 80 }}); }})()"); await pg.evaluate("Sync.run(true)"); await until(pg, "!Object.keys(Store.meta.dirty).length")
    sheet = lambda pg: pg.inner_text("#sheet")
    async def shot(pg, n):
      if SHOTS: await pg.wait_for_timeout(350); await pg.screenshot(path=os.path.join(SHOTS, n + ".png"))

    print("\n===== 1. mot de passe oublié : demander le lien ====="); pg = await device(); await pg.goto(BASE + "/"); await until(pg, "Store.meta"); await profil(pg); await pg.fill("#auEmail", "a@exemple.test"); await shot(pg, "1-profil"); await pg.click("[data-act=mcForgot]")
    check("l'adresse déjà tapée est reprise", await pg.input_value("#mcMail") == "a@exemple.test"); await shot(pg, "2-demande"); await pg.click("[data-act=mcSend]"); await pg.wait_for_selector("text=Regarde tes e-mails"); x1 = await sheet(pg); await shot(pg, "3-envoye")
    check("un e-mail demandé, retour vers la page de l'app", M.mails == [("a@exemple.test", BASE + "/")], M.mails)
    await profil(pg); await pg.click("[data-act=mcForgot]"); await pg.fill("#mcMail", "personne@exemple.test"); await pg.click("[data-act=mcSend]"); await pg.wait_for_selector("text=Regarde tes e-mails"); check("adresse sans compte : exactement le même message", await sheet(pg) == x1 and len(M.mails) == 1)
    await profil(pg); await pg.click("[data-act=mcForgot]"); await pg.fill("#mcMail", "pas une adresse"); await pg.click("[data-act=mcSend]"); check("adresse mal écrite : dit, rien d'envoyé", "Écris ton adresse" in await sheet(pg) and len(M.mails) == 1)

    print("\n===== 2. le lien de l'e-mail : choisir le nouveau mot de passe =====")
    gx = await b.new_context(viewport={"width": 1200, "height": 950}, locale="fr-FR", service_workers="block"); await gx.add_init_script(f"localStorage.setItem('muscu_cfg', JSON.stringify({{ url: '{BASE}', anon: 'faux' }})); localStorage.setItem('muscu_onb_hide', '1')")
    gp = await gx.new_page(); await gp.goto(BASE + "/#access_token=tok.a.900&refresh_token=ref.a.900&expires_in=3600&type=recovery"); await gp.wait_for_timeout(1500); cadre = [f for f in gp.frames if "inphone" in f.url]
    check("grand écran : le lien s'ouvre dans le téléphone affiché, pas dans la page autour", bool(cadre) and await cadre[0].evaluate("!!document.querySelector('#mcPw')") and await gp.evaluate("!MC.rec && !S.sheet && !location.hash")); await gx.close()
    await pg.goto("about:blank"); await pg.goto(BASE + "/#access_token=tok.a.900&refresh_token=ref.a.900&expires_in=3600&token_type=bearer&type=recovery"); await pg.wait_for_selector("#mcPw"); check("les jetons ne restent pas dans l'adresse", "access_token" not in pg.url and "access_token" not in await pg.evaluate("location.href"), pg.url); check("le compte concerné est écrit", "a@exemple.test" in await sheet(pg)); await shot(pg, "4-nouveau")
    await pg.fill("#mcPw", "court"); await pg.click("[data-act=mcSave]"); check("trop court : dit, rien ne change", "8 caractères" in await sheet(pg) and DB.users["a@exemple.test"] == "essai-a")
    DB.users["a@exemple.test"] = "ancien-essai"; await pg.fill("#mcPw", "ancien-essai"); await pg.click("[data-act=mcSave]"); await pg.wait_for_selector("text=ancien mot de passe"); check("l'ancien mot de passe : dit", True)
    await pg.fill("#mcPw", "nouvel-essai"); await pg.click("[data-act=mcShow]"); check("« Afficher » garde ce qui est tapé", await pg.input_value("#mcPw") == "nouvel-essai" and await pg.get_attribute("#mcPw", "type") == "text"); await pg.click("[data-act=mcSave]"); ok = await until(pg, "Sync.sess() && Sync.sess().user.id === 'id-a' && Store.lastSync")
    check("mot de passe changé, connecté", ok and DB.users["a@exemple.test"] == "nouvel-essai"); check("le mot de passe n'est gardé nulle part", "nouvel-essai" not in await J(pg, "JSON.stringify(localStorage) + JSON.stringify(sessionStorage) + JSON.stringify(S)")); await note(pg, "a")
    await pg.goto("about:blank"); await pg.goto(BASE + "/#error=access_denied&error_code=otp_expired&error_description=x"); await pg.wait_for_selector("#mcMail"); check("lien expiré : expliqué, on peut en redemander un", "ne marche plus" in await sheet(pg) and "error" not in pg.url)
    await pg.goto("about:blank"); await pg.goto(BASE + "/#access_token=tok.b.901&refresh_token=ref.b.901&expires_in=3600&type=recovery"); await pg.wait_for_selector("#mcPw"); await pg.fill("#mcPw", "nouvel-essai-b"); await pg.click("[data-act=mcSave]"); await until(pg, "Sync.sess() && Sync.sess().user.id === 'id-b' && Store.lastSync")
    check("lien d'un autre compte que celui connecté : chacun garde ses données", await J(pg, "Object.keys(Store.docs).filter(k => k.startsWith('d-'))") == [] and not [k for k in DB.rows if k[0] == "id-b" and k[1].startswith("d-")])

    print("\n===== 3. supprimer mon compte, fonction pas encore installée ====="); pg = await device(); await pg.goto(BASE + "/"); await until(pg, "Store.meta"); await login(pg, "a"); await note(pg, "a"); avant = await J(pg, "Store.docs"); await profil(pg); await pg.locator("[data-act=mcDel]").scroll_into_view_if_needed(); await shot(pg, "5-profil-connecte")
    await pg.click("[data-act=mcDel]"); x = await sheet(pg); check("ce qui part est écrit, sauvegarde proposée, garder les données est coché", "1 jour du journal" in x and "Sauvegarder mes données d'abord" in x and await pg.is_checked("[data-mc=keep]"), x); await shot(pg, "6-supprimer")
    async with pg.expect_download() as d: await pg.click("#sheet [data-act=donSave]")
    check("la sauvegarde se télécharge", (await d.value).suggested_filename.endswith(".json")); 
    if not await pg.locator("[data-act=mcDelNext]").count(): await profil(pg); await pg.click("[data-act=mcDel]")
    await pg.click("[data-act=mcDelNext]"); await pg.wait_for_selector("text=Pas encore disponible"); await shot(pg, "7-pas-encore"); check("pas encore disponible : rien n'est effacé, toujours connecté", await J(pg, "Store.docs") == avant and await J(pg, "!!Sync.sess()") and "a@exemple.test" in DB.users and all(not c for _, c in M.rpc), M.rpc)

    print("\n===== 4. supprimer, en gardant les données de l'appareil ====="); M.installed = True; M.rpc.clear(); await profil(pg); await pg.click("[data-act=mcDel]"); await pg.click("[data-act=mcDelNext]"); await pg.wait_for_selector("#mcPw"); await shot(pg, "8-confirmer")
    await pg.click("[data-act=mcDelOk]"); check("sans mot de passe : rien ne part", "Écris ton mot de passe" in await sheet(pg) and not [c for c in M.rpc if c[1]]); await pg.fill("#mcPw", "faux"); await pg.click("[data-act=mcDelOk]"); await pg.wait_for_selector("text=pas le bon mot de passe"); check("mauvais mot de passe : rien ne part", not [c for c in M.rpc if c[1]] and "a@exemple.test" in DB.users)
    M.ko = True; await pg.fill("#mcPw", "essai-a"); await pg.click("[data-act=mcDelOk]"); await pg.wait_for_selector("text=Rien n'a été effacé"); check("refus du serveur : dit, tout est là", await J(pg, "Store.docs") == avant and await J(pg, "!!Sync.sess()")); M.ko = False
    await pg.fill("#mcPw", "essai-a"); await pg.click("[data-act=mcDelOk]"); await until(pg, "!Sync.sess() && !S.sheet"); check("compte et données en ligne effacés", "a@exemple.test" not in DB.users and not [k for k in DB.rows if k[0] == "id-a"]); check("les données de l'appareil restent, déconnecté", await J(pg, "Store.docs") == avant and not await J(pg, "Store.meta.own || null")); await shot(pg, "9-apres")
    DB.users["c@exemple.test"] = "essai-c"; await login(pg, "c"); await until(pg, "!Object.keys(Store.meta.dirty).length"); check("un nouveau compte reprend ces données", ("id-c", "d-2031-01-05") in DB.rows)

    pg = await device(); M.installed = True; await pg.goto(BASE + "/"); await until(pg, "Store.meta"); await login(pg, "b"); await pg.evaluate("Sync.logout()"); await until(pg, "!Sync.sess()"); await login(pg, "a"); await note(pg, "a"); await profil(pg); await pg.click("[data-act=mcDel]"); await pg.click("[data-act=mcDelNext]"); await pg.wait_for_selector("#mcPw"); await pg.fill("#mcPw", "essai-a"); await pg.click("[data-act=mcDelOk]"); await until(pg, "!Sync.sess() && !S.sheet"); check("appareil à plusieurs comptes : les données gardées sont celles du compte supprimé", "jour de a" in await J(pg, "JSON.stringify(Store.docs)"))
    DB.users["c@exemple.test"] = "essai-c"; await login(pg, "c"); await pg.wait_for_selector("text=Ajouter ces notes à ton compte ?"); check("un autre compte ne les reçoit pas sans dire oui", ("id-c", "d-2031-01-05") not in DB.rows); await pg.click("[data-act=accYes]"); await until(pg, "!Object.keys(Store.meta.dirty).length && Store.docs['d-2031-01-05']"); await pg.evaluate("Sync.run(true)"); check("après « oui », elles y vont", ("id-c", "d-2031-01-05") in DB.rows)

    print("\n===== 5. supprimer, en effaçant aussi l'appareil ====="); pg = await device("dark"); M.installed = True; await pg.goto(BASE + "/"); await until(pg, "Store.meta"); await login(pg, "b"); await note(pg, "b"); await pg.evaluate("Sync.logout()"); await until(pg, "!Sync.sess()"); await login(pg, "a"); await note(pg, "a"); await pg.evaluate("phAdd(new Blob(['x'], { type: 'image/jpeg' }), 'face').then(() => 1)")
    await profil(pg); await pg.click("[data-act=mcDel]"); await pg.uncheck("[data-mc=keep]"); await shot(pg, "10-sombre"); await pg.click("[data-act=mcDelNext]"); await pg.wait_for_selector("#mcPw"); check("l'écran dit que l'appareil est effacé aussi", "Celles de cet appareil aussi" in await sheet(pg)); await pg.fill("#mcPw", "essai-a"); await pg.click("[data-act=mcDelOk]"); await until(pg, "!Sync.sess() && !S.sheet")
    check("plus rien de ce compte sur l'appareil", "jour de a" not in await J(pg, "JSON.stringify(localStorage)")); check("ses photos aussi", await pg.evaluate("phDB().then(d => new Promise(r => { const q = d.transaction('p').objectStore('p').getAll(); q.onsuccess = () => r(q.result.length); }))") == 0); check("l'autre compte de l'appareil n'a rien perdu", "jour de b" in await J(pg, "JSON.stringify(localStorage)") and ("id-b", "d-2031-01-05") in DB.rows)
    await login(pg, "b"); check("il se reconnecte et retrouve tout", await J(pg, "(Store.docs['d-2031-01-05'] || {}).notes") == "jour de b")
    print("\n===== 6. l'accord, une seule fois, à l'inscription =====")
    google = lambda: len([u for u in outside if "googleapis" in u or "pollinations" in u])
    async def neuf(scheme="light"): pg = await device(scheme); M.confirme = M.refus = False; await pg.goto(BASE + "/"); await until(pg, "Store.meta"); return pg
    async def inscrit(pg, who): await profil(pg); await pg.fill("#auEmail", who + "@exemple.test"); await pg.fill("#auPass", "essai-" + who); await pg.click("[data-act=signup]"); await pg.wait_for_selector("[data-act=acYes]")
    async def analyse(pg): # demande une analyse et un visuel de plat ; renvoie [message, départs vers l'extérieur]
      n = google(); await pg.evaluate("Store.set('settings', Object.assign({}, Store.get('settings', {}), { geminiKey: 'fausse', pollKey: 'sk_fausse' }))")
      m = await pg.evaluate("aiText('essai').then(() => '', e => aiErr(e))"); d = await pg.evaluate("(() => { DI.meta.riz = { name: 'Riz' }; return diGenerate('riz', true).then(() => '', e => e.code || String(e)); })()")
      return m, d, google() - n
    pg = await neuf(); m, d, n = await analyse(pg); check("sans compte : rien ne change", n >= 2 and d != "noaccord", (m, d, n))
    await profil(pg); await pg.click("[data-act=signup]"); check("champs vides : pas de demande", not await J(pg, "!!S.sheet"))
    await inscrit(pg, "e"); x = await sheet(pg); await shot(pg, "11-accord"); check("la demande : claire, sans nom de service ni le mot IA, deux réponses", "service extérieur" in x and "J'accepte" in x and "Non merci" in x and not any(w in x for w in ("Google", "Gemini", " IA")), x); check("rien n'est créé avant la réponse", "e@exemple.test" not in DB.users)
    await pg.click("[data-act=acYes]"); await until(pg, "Sync.sess() && Store.get('accord', null) && !Object.keys(Store.meta.dirty).length"); check("oui : compte créé, réponse datée et enregistrée en ligne", DB.rows.get(("id-e", "accord"), {}).get("data", {}).get("on") is True and DB.rows[("id-e", "accord")]["data"]["at"] > 0); m, d, n = await analyse(pg); check("oui : l'analyse part, sans autre question", n >= 2 and not await J(pg, "!!S.sheet"), (m, d, n))
    await profil(pg); await pg.locator("[data-act=acOff]").scroll_into_view_if_needed(); await shot(pg, "12-profil-accord"); await pg.click("[data-act=acOff]"); m, d, n = await analyse(pg); check("coupée dans Profil : plus rien ne part, et c'est dit", n == 0 and "coupée" in m and d == "noaccord", (m, d, n)); await pg.evaluate("Sync.run(true)"); check("la coupure est en ligne", DB.rows[("id-e", "accord")]["data"]["on"] is False)
    await pg.evaluate("Sync.logout()"); await until(pg, "!Sync.sess()"); await login(pg, "e"); check("elle reste coupée après reconnexion", not await J(pg, "ACCORD.ok()")); await profil(pg); await pg.click("[data-act=acAsk]"); await pg.click("[data-act=acYes]"); check("réactivée dans Profil", await J(pg, "ACCORD.ok()"))
    check("une sauvegarde ne rapporte jamais un accord", await J(pg, "Object.keys(DON.unpack(JSON.stringify({ profile: { age: 30 }, accord: { on: true } })).docs)") == ["profile"])
    M.installed = True; await profil(pg); await pg.click("[data-act=mcDel]"); await pg.click("[data-act=mcDelNext]"); await pg.wait_for_selector("#mcPw"); await pg.fill("#mcPw", "essai-e"); await pg.click("[data-act=mcDelOk]"); await until(pg, "!Sync.sess() && !S.sheet"); DB.users["c@exemple.test"] = "essai-c"; await login(pg, "c"); check("compte supprimé : son accord ne passe pas au suivant", not await J(pg, "ACCORD.ok()") and ("id-c", "accord") not in DB.rows)
    pg = await neuf("dark"); await inscrit(pg, "f"); await shot(pg, "13-accord-sombre"); await pg.click("[data-act=acNo]"); await until(pg, "Sync.sess() && Store.get('accord', null)"); m, d, n = await analyse(pg); check("non : le compte existe, rien ne part", "f@exemple.test" in DB.users and n == 0 and "coupée" in m, (m, d, n))
    pg = await neuf(); await login(pg, "a"); await pg.evaluate("Sync.logout()"); await until(pg, "!Sync.sess()"); await inscrit(pg, "g"); await pg.click("[data-act=acYes]"); await until(pg, "Sync.sess() && Sync.sess().user.id === 'id-g' && Store.get('accord', null)"); await pg.evaluate("Sync.run(true)"); check("2e compte de l'appareil : la réponse va dans le sien seulement", ("id-g", "accord") in DB.rows and ("id-a", "accord") not in DB.rows)
    pg = await neuf(); M.confirme = True; await inscrit(pg, "h"); await pg.click("[data-act=acYes]"); await until(pg, "!S.sheet"); M.confirme = False; await login(pg, "a"); check("e-mail à confirmer : un autre compte ne prend pas la réponse", not await J(pg, "ACCORD.ok()")); await pg.evaluate("Sync.logout()"); await until(pg, "!Sync.sess()"); await login(pg, "h"); check("puis elle s'applique à la première connexion", await J(pg, "ACCORD.ok()"))
    pg = await neuf(); M.refus = True; await inscrit(pg, "i"); await pg.click("[data-act=acYes]"); await until(pg, "!S.sheet"); check("inscription refusée : aucune réponse gardée, l'e-mail reste écrit", not await J(pg, "LS.get('muscu_accord', null)") and await pg.input_value("#auEmail") == "i@exemple.test")
    check("aucun appel au vrai serveur", not [u for u in outside if "supabase" in u], outside[:3]); check("aucune erreur JavaScript", not errs, errs[:4]); await b.close()
  srv.shutdown(); print(f"\n{RES['ok']} OK, {len(RES['bad'])} KO"); [print("  KO :", x) for x in RES["bad"]]; sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
