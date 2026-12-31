# Même contrôle que testonglet.py, mais avec Amis (AMIS_TEST=1) : les deux écrans d'avant le premier ami.
# Sans compte : « Ajoute tes amis », « Créer mon compte ». Avec un compte, Amis pas activé : « Ajoute ton premier ami »,
# « Envoyer un lien », « Mon QR code », « J'ai un code ». Cinq onglets dans la barre, quatre onglets en haut, aucun bouton mort,
# aucun appel au serveur, trois modes, clair et sombre, 390 / 360 / 320 px. Rien sur la vraie base (aucune adresse de serveur).
# Aussi : sous l'âge (« Amis s'ouvre à N ans »), et Amis ouvert contre le faux serveur (dev/tools/fakesupa.mjs, vrai SQL sur une base jetable ;
# lancé seulement si PGLITE est donné ; tout appel à *.supabase.co est bloqué et compté).
# Les textes d'Amis ne sont pas encore traduits (Amis reste caché) : seul le français est contrôlé ici.
# Lancer depuis dev/ après AMIS_TEST=1 build.py --local et AMIS_TEST=1 AMIS_TEST_PWA=1 build.py --pwa : PGLITE=… PORT=9048 python3 testongletamis.py   (captures dans SHOTS si donné)
import asyncio, json, os, re, subprocess, sys, time, urllib.request
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "9048")); SHOTS = os.environ.get("SHOTS")
CHROME = os.environ.get("CHROME") or None
PRET = "(() => { try { return !!S && !!document.querySelector('#nav button'); } catch (e) { return false; } })()"
CTRL = """() => { const o = [], q = s => [...document.querySelectorAll(s)];
  if (document.documentElement.scrollWidth > innerWidth) o.push('la page déborde');
  q('.cmtab span, #nav button, .cmhello button').forEach(e => { const r = e.getBoundingClientRect(); if (e.scrollWidth > e.clientWidth + 1 || r.right > innerWidth + 1 || r.left < -1) o.push('coupé : ' + e.innerText); });
  const s = q('.cmtab span').map(e => e.getBoundingClientRect()); for (let i = 1; i < s.length; i++) if (s[i].left < s[i - 1].right + 1) o.push('onglets qui se touchent');
  q('#app .cmtab, #app .cmhello button').forEach(e => { if (e.getBoundingClientRect().height < 44) o.push('trop petit à toucher : ' + e.innerText); });
  return o; }"""
SANS = "window.__fa0 = window.__fa0 || frAvail; frAvail = () => false; frSetSave({ friendsOn: false }); S.tab = 'amis'; render(); 0"
AGE = "window.__fa0 = window.__fa0 || frAvail; frAvail = () => true; frSetSave({ friendsOn: false, frAge: { from: '2099-01-01', min: 16 } }); S.tab = 'amis'; render(); 0"
FAKE = int(os.environ.get("FAKE", "8793")); ME = "00000001-0000-4000-8000-000000000001"
def fk(path, body, ctype="application/json", user=None):
  h = {"Content-Type": ctype}
  if user: h["Authorization"] = "Bearer " + user
  r = urllib.request.Request(f"http://127.0.0.1:{FAKE}{path}", data=body.encode() if isinstance(body, str) else json.dumps(body).encode(), method="POST", headers=h)
  with urllib.request.urlopen(r) as x: return x.status
AVEC = "window.__fa0 = window.__fa0 || frAvail; frAvail = () => true; frSetSave({ friendsOn: false }); S.tab = 'amis'; render(); 0"
R = {"ok": 0, "bad": 0}
def check(n, c, i=""): R["ok" if c else "bad"] += 1; print(("OK   " if c else "FAIL ") + n + ("" if c else f"  ({i})"), flush=True)
async def main():
  from playwright.async_api import async_playwright
  srv = subprocess.Popen([sys.executable, "-c", "import http.server,sys;h=http.server.SimpleHTTPRequestHandler;h.log_message=lambda *a:None;s=http.server.ThreadingHTTPServer;s.request_queue_size=64;s((\"127.0.0.1\",int(sys.argv[1])),h).serve_forever()", str(PORT)], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME); errs, reqs = [], []
      async def page(w=390, mode="both", dark=False):
        c = await b.new_context(viewport={"width": w, "height": 844}, device_scale_factor=2, locale="fr-FR", has_touch=True); pg = await c.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.on("request", lambda r: reqs.append(r.url))
        await pg.add_init_script("localStorage.setItem('muscu_lang', 'fr-FR')")
        await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html", timeout=90000); await pg.wait_for_function(PRET)
        await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_function(PRET); await pg.wait_for_timeout(1200)
        await pg.evaluate(f"(() => {{ closeSheet(); Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ appMode: '{mode}' }})); document.documentElement.classList.toggle('dark', {json.dumps(dark)}); S.tab = 'home'; render(); }})()")
        return c, pg
      NAV = "[...document.querySelectorAll('#nav button')].map(b => b.dataset.v)"
      T = lambda pg: pg.evaluate("document.querySelector('#app').innerText")
      c, pg = await page()
      check("avec Amis, Communauté.js est là et pas la page « Bientôt »", await pg.evaluate("typeof cmGateH === 'function' && typeof cbView === 'undefined'"))
      check("barre : cinq onglets dans l'ordre", await pg.evaluate(NAV) == ["home", "nutrition", "workout", "amis", "explore"], await pg.evaluate(NAV))
      check("sans serveur réglé : aucune session, donc pas de compte", await pg.evaluate("frAvail()") is False)
      # adresse des signalements : fictive (31/12), écrite à un seul endroit, montrée sous « Signaler » ; build.py refuse d'ouvrir Amis avec elle
      check("adresse des signalements : contact@example.com, montrée sous « Signaler »", await pg.evaluate("FR_CONTACT === 'contact@example.com' && (FR.people['00000000-0000-4000-8000-0000000000aa'] = { user_id: '00000000-0000-4000-8000-0000000000aa', name: 'Essai', status: 'friends' }, S.frMenuU = '00000000-0000-4000-8000-0000000000aa', frUserMenuSheet().includes('écris-nous à contact@example.com'))"))
      src = "".join(open(f"{D}/src/{f}", encoding="utf-8").read() for f in os.listdir(f"{D}/src") if f.endswith(".js"))
      check("adresse écrite à un seul endroit du code", src.count("contact@example.com") == 1 and src.count("const FR_CONTACT =") == 1)
      st = os.stat(f"{D}/index.local.html").st_mtime; r = subprocess.run([sys.executable, "-X", "utf8", "build.py", "--local"], cwd=D, env=dict(os.environ, AMIS_OPEN="1", AMIS_TEST=""), capture_output=True, text=True, encoding="utf-8")
      check("build.py refuse d'ouvrir Amis tant que l'adresse est fictive, sans rien réécrire", r.returncode != 0 and "encore fictive" in (r.stdout + r.stderr) and os.stat(f"{D}/index.local.html").st_mtime == st, (r.returncode, r.stdout[-200:], r.stderr[-200:]))
      reqs.clear(); await pg.click("#nav [data-v=amis]"); await pg.wait_for_timeout(400); t = await T(pg)
      check("toucher Communauté ouvre la page et allume l'onglet", await pg.evaluate("S.tab") == "amis" and await pg.evaluate("document.querySelector('#nav .on').dataset.v") == "amis")
      for nom, js, tit, btns in [("sans compte", SANS, "Ajoute tes amis", ["Créer mon compte"]),
                                 ("compte, Amis pas activé", AVEC, "Ajoute ton premier ami", ["Envoyer un lien", "Mon QR code", "J'ai un code"])]:
        await pg.evaluate(js); await pg.evaluate("S.cmT = 'amis'; render(); 0"); await pg.wait_for_timeout(300); t = await T(pg)
        bs = [x.strip() for x in await pg.locator(".cmhello button").all_inner_texts()]
        check(f"{nom} : « {tit} » et ses boutons", tit in t and bs == btns and "arrive bientôt" not in t and "Bientôt" not in t, [t[:200], bs])
        check(f"{nom} : en haut, la roue, la photo et Amis, Classement, Défis, Groupes", await pg.locator("#app .tth [data-act=rglOpen]").count() == 1 and await pg.locator("#app .tth [data-act=raProfil]").count() == 1
              and await pg.evaluate("[...document.querySelectorAll('.cmtab')].map(b => b.innerText.trim())") == ["Amis", "Classement", "Défis", "Groupes"])
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/onglet-amis-{'sans' if js == SANS else 'avec'}.png")
        for k, w in [("classement", "un point par séance"), ("defis", "Un objectif à deux"), ("groupes", "S'entraîner ensemble")]:
          await pg.click(f".cmtab[data-v={k}]"); await pg.wait_for_timeout(200); a = await T(pg)
          check(f"{nom}, {k} : une phrase qui dit à quoi ça sert, onglet allumé", w in a and await pg.get_attribute(f".cmtab[data-v={k}]", "aria-selected") == "true" and await pg.locator(".cmhello button").count() == 1, a[:200])
        await pg.click(".cmtab[data-v=amis]"); await pg.wait_for_timeout(200)
        acts = await pg.evaluate("[...document.querySelectorAll('#app button')].map(b => b.dataset.act).filter(a => a && typeof ACT[a] !== 'function')")
        check(f"{nom} : aucun bouton sans action", acts == [], acts)
      await pg.evaluate(SANS); await pg.click(".cmhello [data-act=cmAccount]"); await pg.wait_for_timeout(300)
      check("sans compte : « Créer mon compte » ouvre la page du compte", await pg.evaluate("[S.tab, S.rgP]") == ["reglages", "compte"], await pg.evaluate("[S.tab, S.rgP]"))
      check("rien d'un autre site n'est appelé", [u for u in reqs if not u.startswith(f"http://127.0.0.1:{PORT}/")] == [], reqs)
      await pg.evaluate("S.tab = 'amis'; S.cmT = 'amis'; render(); 0"); await pg.click("#app .tth [data-act=raProfil]"); await pg.wait_for_timeout(200); await pg.evaluate("raBack()"); await pg.wait_for_timeout(200)
      check("profil puis retour : on revient à Communauté", await pg.evaluate("S.tab") == "amis", await pg.evaluate("S.tab"))
      check("glisser : Communauté entre Séance et Explorer", await pg.evaluate("SWIPE_TABS.join()") == "home,today,fridge,workout,amis,explore", await pg.evaluate("SWIPE_TABS.join()"))
      await c.close()
      # sous l'âge : l'onglet reste là, la page le dit simplement, la date peut se corriger
      c, pg = await page(); await pg.evaluate(AGE); await pg.evaluate("S.cmT = 'amis'; render(); 0"); t = await T(pg)
      check("sous l'âge : « Amis s'ouvre à 16 ans. » et « Corriger ma date de naissance »", "Amis s'ouvre à 16 ans." in t and [x.strip() for x in await pg.locator(".cmhello button").all_inner_texts()] == ["Corriger ma date de naissance"], t[:200])
      check("sous l'âge : barre à cinq onglets, Communauté allumé, quatre onglets en haut", await pg.evaluate(NAV) == ["home", "nutrition", "workout", "amis", "explore"] and await pg.evaluate("document.querySelector('#nav .on').dataset.v") == "amis" and await pg.locator(".cmtab").count() == 4)
      acts = await pg.evaluate("[...document.querySelectorAll('#app button')].map(b => b.dataset.act).filter(a => a && typeof ACT[a] !== 'function')")
      check("sous l'âge : aucun bouton sans action", acts == [], acts)
      if SHOTS: await pg.screenshot(path=f"{SHOTS}/onglet-amis-age.png")
      await c.close()
      # Amis ouvert, contre le faux serveur
      pgl = os.environ.get("PGLITE")
      try: vj = json.load(open(f"{D}/dist/version.json", encoding="utf-8")).get("amis")
      except Exception: vj = None
      if not pgl: check("Amis ouvert : PGLITE manquant, partie non lancée", False, "donner PGLITE")
      elif vj != "test": check("Amis ouvert : il faut aussi dist/ fait avec AMIS_TEST=1 AMIS_TEST_PWA=1 build.py --pwa (les comptes n'existent pas dans la page locale)", False, vj)
      else:
        fs = subprocess.Popen(["node", "tools/fakesupa.mjs", str(FAKE)], cwd=D, env=dict(os.environ, PGLITE=pgl), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8")
        try:
          if "prêt" not in fs.stdout.readline(): check("faux serveur démarré", False)
          else:
            [fk("/__test/sql", q, "text/plain") for q in (f"insert into auth.users (id) values ('{ME}')", f"insert into fr_priv.ages (user_id) values ('{ME}')", f"insert into fr_priv.acces (user_id) values ('{ME}')")]  # une requête par appel
            fk("/rest/v1/rpc/fr_save_profile", {"p_pseudo": "testeur.un", "p_name": "Testeur", "p_city": ""}, user=ME)
            ctx = await b.new_context(bypass_csp=True, viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", service_workers="block"); BL = []
            async def block(route): BL.append(route.request.url); await route.abort()
            await ctx.route(re.compile(r"supabase\.(co|in)"), block)
            await ctx.add_init_script(f"""localStorage.setItem('muscu_lang', 'fr-FR'); if (!localStorage.getItem('muscu_cfg')) {{
              localStorage.setItem('muscu_cfg', JSON.stringify({{ url: 'http://127.0.0.1:{FAKE}', anon: 'anon' }}));
              localStorage.setItem('muscu_sess', JSON.stringify({{ access_token: '{ME}', refresh_token: '{ME}', expires_at: 4102444800000, user: {{ id: '{ME}', email: 'testeur@example.test' }} }})); }}""")
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            await pg.goto(f"http://127.0.0.1:{PORT}/dist/index.html", timeout=90000); await pg.wait_for_function(PRET)
            await pg.evaluate("closeSheet(); frSetSave({ friendsOn: true, frAge: { ok: true } }); S.tab = 'amis'; S.cmT = 'amis'; render(); 0")
            await pg.wait_for_function("document.querySelector('#app').innerText.includes('Invite ton premier ami')", timeout=20000); t = await T(pg)
            check("Amis ouvert : frOn, le profil vient du serveur, « Invite ton premier ami »", await pg.evaluate("frOn() && !!FR.me && FR.me.pseudo === 'testeur.un'") and "Invite ton premier ami" in t, t[:200])
            check("Amis ouvert : barre à cinq onglets, quatre onglets en haut", await pg.evaluate(NAV) == ["home", "nutrition", "workout", "amis", "explore"] and await pg.evaluate("[...document.querySelectorAll('.cmtab')].map(b => b.innerText.trim())") == ["Amis", "Classement", "Défis", "Groupes"])
            for k in ["classement", "defis", "groupes"]:
              await pg.click(f".cmtab[data-v={k}]"); await pg.wait_for_timeout(500)
              check(f"Amis ouvert, {k} : l'onglet s'allume, pas d'écran « sans compte »", await pg.get_attribute(f".cmtab[data-v={k}]", "aria-selected") == "true" and "Créer mon compte" not in await T(pg))
            acts = await pg.evaluate("[...document.querySelectorAll('#app button')].map(b => b.dataset.act).filter(a => a && typeof ACT[a] !== 'function')")
            check("Amis ouvert : aucun bouton sans action", acts == [], acts)
            check("Amis ouvert : aucun appel au vrai serveur", BL == [], BL)
            if SHOTS: await pg.click(".cmtab[data-v=amis]"); await pg.wait_for_timeout(300); await pg.screenshot(path=f"{SHOTS}/onglet-amis-ouvert.png")
            await ctx.close()
        finally: fs.terminate()
      for mode, bar, bad in [("nutri", ["home", "nutrition", "amis", "explore"], ["séance", "entraîn"]), ("muscu", ["home", "workout", "amis", "explore"], ["recette", "repas"])]:
        c, pg = await page(mode=mode); check(f"{mode} : seul l'onglet de l'autre partie manque", await pg.evaluate(NAV) == bar, await pg.evaluate(NAV)); tx = ""
        for js in (SANS, AVEC):
          for k in ["amis", "classement", "defis", "groupes"]:
            await pg.evaluate(js); await pg.evaluate(f"S.cmT = '{k}'; render(); 0"); tx += (await T(pg)).lower()
        check(f"{mode} : les deux écrans s'ouvrent", "ajoute tes amis" in tx and "ajoute ton premier ami" in tx, tx[:200])
        check(f"{mode} : aucun mot de l'autre partie", not [x for x in bad if x in tx], [x for x in bad if x in tx]); await c.close()
      for w in (390, 360, 320):
        c, pg = await page(w, dark=w == 360); out = []
        for js in (SANS, AVEC):
          for k in ["amis", "classement", "defis", "groupes"]:
            await pg.evaluate(js); await pg.evaluate(f"S.cmT = '{k}'; render(); 0"); await pg.wait_for_timeout(150); out += await pg.evaluate(CTRL)
        check(f"{w} px{' sombre' if w == 360 else ''} : rien de coupé, rien de trop petit", out == [], out)
        if SHOTS: await pg.evaluate(AVEC); await pg.evaluate("S.cmT = 'amis'; render(); 0"); await pg.screenshot(path=f"{SHOTS}/onglet-amis-{w}.png")
        await c.close()
      check("aucune erreur JavaScript", errs == [], errs); await b.close()
  finally: srv.terminate()
  print(f"\n{R['ok']} OK, {R['bad']} FAIL"); sys.exit(1 if R["bad"] else 0)
asyncio.run(main())
