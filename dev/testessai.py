# Essai d'Amis avec une liste de comptes (31/12) : la page faite avec AMIS_ESSAI=1, contre un faux Supabase qui exécute le VRAI SQL
# (dev/schema.sql sur une base jetable, dev/tools/fakesupa.mjs). Rien ne part sur internet : tout appel à *.supabase.co est bloqué et compté.
# Comptes de test inventés. Vérifie : visiteur sans compte, compte hors liste, compte dans la liste, retiré de la liste après coup, hors ligne :
# « Bientôt » tant que le serveur n'a pas dit « ouvert », et aucun autre appel à Amis d'ici là.
# Lancer depuis dev/ : AMIS_ESSAI=1 python3 build.py --pwa && PGLITE=…/@electric-sql/pglite/dist/index.js python3 testessai.py
import asyncio, base64, json, os, re, subprocess, sys, time, urllib.request, urllib.error
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); WEB, FAKE = int(os.environ.get("WEB", 8784)), int(os.environ.get("FAKE", 8794)); SHOTS = os.environ.get("SHOTS")
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe"] if os.path.exists(c)), None)
U = {n: f"0000000{i + 1}-0000-4000-8000-00000000000{i + 1}" for i, n in enumerate(["dedans", "dehors", "retire", "ami"])}
R = {"ok": 0, "bad": 0}
def check(n, c, i=""): R["ok" if c else "bad"] += 1; print(("OK   " if c else "FAIL ") + n + ("" if c else f"  ({i})"), flush=True)
def http(path, body, user=None, ctype="application/json"):
  h = {"Content-Type": ctype}
  if user: h["Authorization"] = "Bearer " + U[user]
  req = urllib.request.Request(f"http://127.0.0.1:{FAKE}{path}", data=body.encode() if isinstance(body, str) else json.dumps(body).encode(), method="POST", headers=h)
  try:
    with urllib.request.urlopen(req) as r: raw = r.read(); return r.status, (json.loads(raw) if raw else None)
  except urllib.error.HTTPError as e: return e.code, None
def sql(q): return http("/__test/sql", q, ctype="text/plain")
PRET = "(() => { try { return !!S && !!document.querySelector('#nav button'); } catch (e) { return false; } })()"
async def main():
  pgl = os.environ.get("PGLITE", "")
  if not pgl: print("PGLITE manquant"); sys.exit(1)
  fs = subprocess.Popen(["node", "tools/fakesupa.mjs", str(FAKE)], cwd=D, env=dict(os.environ, PGLITE=pgl), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8")
  if "prêt" not in fs.stdout.readline(): print("faux Supabase pas démarré"); sys.exit(1)
  web = subprocess.Popen([os.environ.get("PY", sys.executable), "-m", "http.server", str(WEB)], cwd=f"{D}/dist", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  errs = []
  try:
    sql("insert into auth.users (id) values " + ",".join(f"('{u}')" for u in U.values())); sql("insert into fr_priv.ages (user_id) select id from auth.users")  # une requête par appel
    sql(f"insert into fr_priv.acces (user_id) values ('{U['dedans']}'), ('{U['retire']}'), ('{U['ami']}')")  # « dehors » n'est pas dans la liste
    for n in ["dedans", "retire", "ami"]: http("/rest/v1/rpc/fr_save_profile", {"p_pseudo": n + ".essai", "p_name": n.capitalize(), "p_city": ""}, n)
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      SEANCE = "#seance=" + base64.urlsafe_b64encode(json.dumps({"v": 1, "w": {"name": "Jambes", "dur": 40, "loads": False, "ex": [{"id": "bench_press", "name": "Développé couché", "n": 3, "best": {"r": 8}}]}}).encode()).decode().rstrip("=")
      LIENS = {"ami": "#ami=ABCDEF", "groupe": "#groupe=ABCDEF", "seance": SEANCE}
      async def page(who, on=True, offline=False, hash="", lent=0, panne=0):
        ctx = await b.new_context(bypass_csp=True, viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", service_workers="block"); calls, blocked = [], []
        async def block(route): blocked.append(route.request.url); await route.abort()
        await ctx.route(re.compile(r"supabase\.(co|in)"), block)
        init = "localStorage.setItem('muscu_lang', 'fr-FR');"
        if who: init += f"""if (!localStorage.getItem('muscu_cfg')) {{ localStorage.setItem('muscu_cfg', JSON.stringify({{ url: 'http://127.0.0.1:{FAKE}', anon: 'anon' }}));
          localStorage.setItem('muscu_sess', JSON.stringify({{ access_token: '{U[who]}', refresh_token: '{U[who]}', expires_at: 4102444800000, user: {{ id: '{U[who]}', email: '{who}@example.test' }} }}));}}"""
        init += "window.__toasts = []; new MutationObserver(() => document.querySelectorAll('.toast').forEach(t => { if (!t.__vu) { t.__vu = 1; window.__toasts.push(t.textContent); } })).observe(document, { childList: true, subtree: true });"
        await ctx.add_init_script(init)
        if lent or panne:  # la réponse « ouvert ? » arrive tard (lent, en ms), ou le serveur est en panne les « panne » premières fois
          n = {"k": 0}
          async def acc(route):
            n["k"] += 1
            if n["k"] <= panne: await route.fulfill(status=503, body="{}", content_type="application/json"); return
            await asyncio.sleep(lent / 1000); await route.continue_()
          await ctx.route(re.compile(r"/rest/v1/rpc/fr_acces_state"), acc)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(f"{who} : {str(e)[:200]}"))
        pg.on("request", lambda r: calls.append(r.url.split(f"127.0.0.1:{FAKE}")[1]) if f"127.0.0.1:{FAKE}" in r.url else None)
        if offline:  # hors ligne : le téléphone dit « pas de réseau », et rien n'arrive au serveur (la page, elle, est déjà là, comme une app installée)
          await ctx.add_init_script("window.__on = false; Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => !!window.__on });")
          async def cut(route): calls.append("BLOQUÉ " + route.request.url); await route.abort()
          await ctx.route(re.compile(rf"127\.0\.0\.1:{FAKE}"), cut)
        await pg.goto(f"http://127.0.0.1:{WEB}/index.html{hash}", timeout=90000); await pg.wait_for_function(PRET); await pg.wait_for_timeout(1500)
        if not hash: await pg.evaluate(f"(() => {{ try {{ closeSheet(); }} catch (e) {{}} if ({json.dumps(bool(who))}) frSetSave({{ friendsOn: {json.dumps(on)}, frAge: {{ ok: true }} }}); S.tab = 'amis'; S.cmT = 'amis'; render(); }})()"); await pg.wait_for_timeout(1500)
        return ctx, pg, calls, blocked
      T = lambda pg: pg.inner_text("#app")
      NAV = "[...document.querySelectorAll('#nav button')].map(b => b.dataset.v)"
      amis = lambda c: [x for x in c if re.search(r"/rpc/fr_|/rest/v1/fr_|fr-photos", x) and not x.startswith("/rest/v1/rpc/fr_acces_state")]  # la synchro des données (docs) n'est pas Amis
      # 1. visiteur sans compte
      ctx, pg, calls, bl = await page(None); t = await T(pg)
      check("sans compte : « Bientôt, ajoute tes amis », l'onglet Communauté dans la barre", "Bientôt, ajoute tes amis" in t and await pg.evaluate(NAV) == ["home", "nutrition", "workout", "amis", "explore"], t[:200])
      check("sans compte : aucun appel au serveur", calls == [] and bl == [], calls + bl)
      check("sans compte : Amis fermé dans toute l'appli", await pg.evaluate("FR_ACC.ok !== true && !frAvail() && !amisOn()"))
      if SHOTS: await pg.screenshot(path=f"{SHOTS}/essai-sans-compte.png")
      await ctx.close()
      # 2. compte hors liste
      ctx, pg, calls, bl = await page("dehors"); t = await T(pg)
      check("hors liste : « Bientôt », jamais un écran d'Amis", "Bientôt, ajoute tes amis" in t and "Invite ton premier ami" not in t and "Ajoute ton premier ami" not in t, t[:200])
      check("hors liste : une seule question au serveur (« ouvert ? »), rien d'autre", len([x for x in calls if "fr_acces_state" in x]) >= 1 and amis(calls) == [] and bl == [], calls + bl)
      await pg.evaluate("S.cmT = 'groupes'; render(); 0"); await pg.wait_for_timeout(300); n0 = len(calls)
      for k in ["classement", "defis", "amis"]: await pg.click(f".cmtab[data-v={k}]"); await pg.wait_for_timeout(200)
      check("hors liste : passer d'un onglet à l'autre ne redemande rien (10 minutes)", len(calls) == n0 and "Bientôt" in await T(pg), calls[n0:])
      st, _ = http("/rest/v1/rpc/fr_me", {}, "dehors"); st2, _ = http("/rest/v1/rpc/fr_feed", {}, "dehors")
      check("hors liste : appeler le serveur directement est refusé", st >= 400 and st2 >= 400, (st, st2))
      await ctx.close()
      # 3. dans la liste, Amis pas encore activé : l'écran « Ajoute ton premier ami » ; activé : Amis
      ctx, pg, calls, bl = await page("dedans", on=False); t = await T(pg)
      check("dans la liste, pas activé : « Ajoute ton premier ami »", "Ajoute ton premier ami" in t and "Bientôt" not in t and await pg.evaluate("FR_ACC.ok === true"), [t[:300], await pg.evaluate("JSON.stringify([FR_ACC, frSet()])"), calls])
      await ctx.close()
      ctx, pg, calls, bl = await page("dedans"); await pg.wait_for_function("document.querySelector('#app').innerText.includes('Invite ton premier ami')", timeout=20000); t = await T(pg)
      check("dans la liste, activé : Amis s'ouvre (profil du serveur, « Invite ton premier ami »)", "Invite ton premier ami" in t and await pg.evaluate("frOn() && !!FR.me && FR.me.pseudo === 'dedans.essai'"), t[:200])
      fa = [x for x in calls if "fr_acces_state" in x or x in amis(calls)]
      check("dans la liste : la question vient d'abord, puis Amis parle au serveur", fa and fa[0].startswith("/rest/v1/rpc/fr_acces_state") and len(amis(calls)) > 0 and bl == [], calls[:4])
      if SHOTS: await pg.screenshot(path=f"{SHOTS}/essai-dans-la-liste.png")
      await ctx.close()
      # 4. retiré de la liste après coup : la première porte refusée referme Amis
      ctx, pg, calls, bl = await page("retire"); await pg.wait_for_function("FR_ACC.ok === true", timeout=20000)
      sql(f"delete from fr_priv.acces where user_id = '{U['retire']}'")
      await pg.evaluate("(async () => { try { await frCall('fr_me', {}); } catch (e) {} })()"); await pg.wait_for_timeout(600); t = await T(pg)
      check("retiré après coup : Amis se referme, « Bientôt »", await pg.evaluate("FR_ACC.ok === false && !frAvail()") and "Bientôt, ajoute tes amis" in t, t[:200])
      n0 = len(calls); await pg.wait_for_timeout(1500); await pg.evaluate("render(); 0"); await pg.wait_for_timeout(500)
      check("retiré : plus aucun appel à Amis ensuite", amis(calls[n0:]) == [], calls[n0:])
      await ctx.close()
      # 5. hors ligne, même dans la liste : « Bientôt », aucun appel
      ctx, pg, calls, bl = await page("dedans", offline=True); t = await T(pg)
      check("hors ligne (dans la liste) : « Bientôt », aucun appel", "Bientôt, ajoute tes amis" in t and calls == [], [t[:120], calls])
      await ctx.unroute(re.compile(rf"127\.0\.0\.1:{FAKE}")); await pg.evaluate("window.__on = true; window.dispatchEvent(new Event('online')); 0"); await pg.wait_for_function("FR_ACC.ok === true", timeout=20000); await pg.evaluate("render(); 0"); await pg.wait_for_timeout(800)
      check("internet revient : la question est posée, Amis s'ouvre", "Bientôt" not in await T(pg))
      await ctx.close()
      # I1 : sans compte ou hors liste, un lien d'ami, de groupe ou de séance ne fait rien (comme la page en ligne normale)
      for who in (None, "dehors"):
        for k, h in LIENS.items():
          ctx, pg, calls, bl = await page(who, hash=h); await pg.wait_for_timeout(1500)
          st = await pg.evaluate("JSON.stringify([S.tab, !!S.sheet, window.__toasts])")
          check(f"{who or 'sans compte'} : le lien {k} ne fait rien (pas de feuille, pas de message, pas d'écran d'Amis)", json.loads(st)[1:] == [False, []] and json.loads(st)[0] != "friends" and amis(calls) == [], [st, amis(calls)])
          await ctx.close()
      # I2 : dans la liste, la réponse arrive après le lien : la demande attend, sans message, puis se fait
      for k, h in LIENS.items():
        ctx, pg, calls, bl = await page("dedans", hash=h, lent=1800); await pg.wait_for_function("FR_ACC.ok === true", timeout=20000); await pg.wait_for_timeout(900)
        st = json.loads(await pg.evaluate("JSON.stringify({ tab: S.tab, frV: S.frV, cmT: S.cmT, join: S.cmJoin, sheet: !!S.sheet, lnk: !!S.cmLnk, toasts: window.__toasts, frOn: frOn() })"))
        ok = {"ami": st["tab"] == "friends" and st["frV"] == "add", "groupe": st["tab"] == "amis" and st["cmT"] == "groupes" and st["join"] == "ABCDEF", "seance": st["sheet"] and st["lnk"]}[k]
        check(f"dans la liste, réponse lente : le lien {k} attend la réponse sans rien dire, puis s'ouvre", ok and not [x for x in st["toasts"] if "Active Amis" in x], st)
        if SHOTS and k == "seance": await pg.screenshot(path=f"{SHOTS}/essai-lien-seance.png")
        await ctx.close()
      # M2 : serveur en panne à la première question : elle est reposée bientôt (pas 10 minutes plus tard)
      ctx, pg, calls, bl = await page("dedans", panne=1); t0 = time.time()
      try: await pg.wait_for_function("FR_ACC.ok === true", timeout=70000)
      except Exception: pass
      check("serveur en panne : la question est reposée au bout de 30 à 60 secondes, puis Amis s'ouvre", await pg.evaluate("FR_ACC.ok === true") and 25 < time.time() - t0 < 70, round(time.time() - t0))
      await ctx.close()
      # I4 et M3 : un message avec un bouton reste quand une feuille s'ouvre ; retiré de la liste : pastilles, « de … » et feuille ouverte disparaissent
      ctx, pg, calls, bl = await page("dehors")
      await pg.evaluate("(() => { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = 'Supprimé <button>Annuler</button>'; document.body.appendChild(t); openSheet(() => '<p>x</p>'); })()")
      check("hors liste : ouvrir une feuille garde le message « Annuler »", await pg.locator(".toast button").count() == 1); await ctx.close()
      sql(f"insert into fr_priv.acces (user_id) values ('{U['retire']}') on conflict do nothing")
      ctx, pg, calls, bl = await page("retire"); await pg.wait_for_function("FR_ACC.ok === true", timeout=20000)
      await pg.evaluate("(() => { cmMineSet(CM_BADGE, { workout: 2 }); const a = cmCopiedAll(); a['x'] = { t: Date.now(), kind: 'workout', name: 'Pecs', from: 'Lucas' }; cmMineSet(CM_CP, a); const p = program(); if (!p.Pecs) { p.Pecs = []; Store.set('program', p); } S.tab = 'home'; render(); openSheet(frQRSheet); })()"); await pg.wait_for_timeout(300)
      avant = json.loads(await pg.evaluate("JSON.stringify([document.querySelectorAll('#nav .cmbadge').length, typeof svChooseHTML === 'function' && svChooseHTML().includes(', de Lucas'), !!S.sheet])"))
      sql(f"delete from fr_priv.acces where user_id = '{U['retire']}'")
      await pg.evaluate("(async () => { try { await frCall('fr_me', {}); } catch (e) {} })()"); await pg.wait_for_timeout(700)
      apres = json.loads(await pg.evaluate("JSON.stringify([document.querySelectorAll('#nav .cmbadge').length, typeof svChooseHTML === 'function' && svChooseHTML().includes(', de Lucas'), !!S.sheet])"))
      check("retiré : la pastille, « de Lucas » et la feuille ouverte disparaissent", avant[0] == 1 and avant[2] and apres == [0, False, False], [avant, apres])
      await ctx.close()
      # M4 : quelqu'un qui n'a jamais eu Amis supprime son compte alors que le stockage des photos est en panne : la suppression est quand même demandée
      ctx, pg, calls, bl = await page("dehors"); asked = []
      async def tok(route): await route.fulfill(status=200, content_type="application/json", body=json.dumps({"access_token": U["dehors"], "user": {"id": U["dehors"], "email": "dehors@example.test"}}))
      async def panne_ph(route): await route.fulfill(status=503, content_type="application/json", body="{}")
      async def suppr(route): asked.append(1); await route.fulfill(status=500, content_type="application/json", body="{}")
      await pg.route(re.compile(r"/auth/v1/token\?grant_type=password"), tok); await pg.route(re.compile(r"/storage/v1/object/list/fr-photos"), panne_ph); await pg.route(re.compile(r"/rpc/supprimer_mon_compte"), suppr)
      await pg.evaluate("(async () => { S.mc = { pw: 'x' }; Store.meta.own = '%s'; await ACT.mcDelOk(); })()" % U["dehors"]); await pg.wait_for_timeout(500)
      check("suppression du compte, stockage des photos en panne : elle est quand même demandée au serveur", asked == [1], [asked, await pg.evaluate("S.mc && S.mc.err")])
      await ctx.close()
      # R4 : une publication avec photo, le compte retiré de la liste entre-temps : le stockage refuse la photo sans dire « fermé » ;
      # l'app demande alors au serveur, apprend que c'est fermé, et la publication reste en attente (pas « Pas envoyée » pour de bon)
      ctx, pg, calls, bl = await page("ami")
      await pg.wait_for_function("!!FR.me", timeout=15000)
      async def ph403(route):
        if route.request.method == "POST": await route.fulfill(status=400, content_type="application/json", body=json.dumps({"statusCode": "403", "error": "Unauthorized", "message": "new row violates row-level security policy"}))
        else: await route.continue_()
      await pg.route(re.compile(r"/storage/v1/object/fr-photos/"), ph403)
      sql(f"delete from fr_priv.acces where user_id = '{U['ami']}'")
      PID = "aaaaaaaa-0000-4000-8000-0000000000e4"
      etat = await pg.evaluate("""(async () => { const id = '%s'; FR.ph['L:' + id] = 'data:image/jpeg;base64,/9j/4AAQ';
        Store.set('fp-' + id, { id, kind: 'recipe', section: 'food', ref: 'r', title: 'Essai', summary: '', payload: { name: 'Essai', portions: 1, ings: [] }, vis: 'friends', created: Date.now() - 1e4, upd: Date.now() - 5e3, photo: { path: frMeId() + '/' + id + '.jpg', local: true } });
        FR._kick = false; await frFlush(); const p = Store.get('fp-' + id); return [frPostState(p), p.fail || '', frPending().some(x => x.id === id)]; })()""" % PID)
      check("publication avec photo, compte retiré entre-temps : elle reste en attente, sans « Pas envoyée »", etat == ["wait", "", True], etat)
      await ctx.close()
      # M1 : la page « Bientôt » de l'essai est la même que celle en ligne (textes, styles, geste des onglets)
      nd = os.environ.get("NORMAL_DIST")
      if not nd: check("page « Bientôt » identique : NORMAL_DIST manquant (dist de la page normale)", False)
      else:
        w2 = subprocess.Popen([os.environ.get("PY", sys.executable), "-m", "http.server", str(WEB + 1)], cwd=nd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
        SIG = """(async () => { const o = []; for (const k of ['amis', 'classement', 'defis', 'groupes']) { S.tab = 'amis'; S.cmT = k; render(); await new Promise(r => setTimeout(r, 120));
          const q = s => [...document.querySelectorAll('#app ' + s)].map(e => { const c = getComputedStyle(e); return [s, e.innerText, c.display, c.padding, c.margin, c.fontSize, c.fontWeight, c.color, c.backgroundColor, c.borderRadius, c.minHeight, c.flex, c.gap, c.width, c.height].join('|'); });
          o.push(...['.cmtabs', '.cmtab', '.cmtab span', '.cmtab svg', '.cmpage', '.cmhello', '.cmht', '.cmhello .sm', '.cmhello .pfk', '.cbl', '.cbr', '.cbr b', '.cbr small', '.cbr svg'].flatMap(q)); }
          S.cmT = 'amis'; render(); window.scrollTo(0, 400); document.querySelector('.cmtab[data-v=defis]').click(); await new Promise(r => setTimeout(r, 120));
          o.push('geste|' + scrollY + '|' + (document.activeElement && document.activeElement.id)); return JSON.stringify(o); })()"""
        try:
          sigs = []
          for port in (WEB, WEB + 1):
            c2 = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", service_workers="block"); p2 = await c2.new_page()
            await p2.goto(f"http://127.0.0.1:{port}/index.html", timeout=90000); await p2.wait_for_function(PRET); await p2.wait_for_timeout(1500); await p2.evaluate("closeSheet(); 0")
            sigs.append(json.loads(await p2.evaluate(SIG))); await c2.close()
          diff = [(a, b2) for a, b2 in zip(*sigs) if a != b2] + ([("longueur", len(sigs[0]), len(sigs[1]))] if len(sigs[0]) != len(sigs[1]) else [])
          check("page « Bientôt » de l'essai identique à celle en ligne (textes, styles, onglet gardé au clavier, retour en haut)", not diff and sigs[0][-1] == "geste|0|cmt-defis", diff[:4] or sigs[0][-1])
          # R5 : page normale (essai refermé), le serveur dit qu'il reste des photos d'Amis : l'app les efface puis redemande la suppression
          c3 = await b.new_context(bypass_csp=True, viewport={"width": 390, "height": 844}, locale="fr-FR", service_workers="block")
          await c3.add_init_script(f"""localStorage.setItem('muscu_lang', 'fr-FR'); if (!localStorage.getItem('muscu_cfg')) {{ localStorage.setItem('muscu_cfg', JSON.stringify({{ url: 'http://127.0.0.1:{FAKE}', anon: 'anon' }}));
            localStorage.setItem('muscu_sess', JSON.stringify({{ access_token: '{U["dehors"]}', refresh_token: '{U["dehors"]}', expires_at: 4102444800000, user: {{ id: '{U["dehors"]}', email: 'dehors@example.test' }} }}));}}""")
          p3 = await c3.new_page(); seq = []; left = {"n": 1}
          async def tok3(route): await route.fulfill(status=200, content_type="application/json", body=json.dumps({"access_token": U["dehors"], "user": {"id": U["dehors"], "email": "dehors@example.test"}}))
          async def lst3(route): seq.append("liste"); await route.fulfill(status=200, content_type="application/json", body=json.dumps([{"name": "p.jpg"}] if left["n"] else []))
          async def del3(route):
            if route.request.method == "DELETE": seq.append("efface"); left["n"] = 0; await route.fulfill(status=200, content_type="application/json", body="[]")
            else: await route.continue_()
          async def sup3(route):
            seq.append("supprimer")
            if left["n"]: await route.fulfill(status=400, content_type="application/json", body=json.dumps({"code": "55000", "message": "photos à effacer d'abord"}))
            else: await route.fulfill(status=200, content_type="application/json", body="true")
          await p3.route(re.compile(r"/auth/v1/token\?grant_type=password"), tok3); await p3.route(re.compile(r"/storage/v1/object/list/fr-photos"), lst3)
          await p3.route(re.compile(r"/storage/v1/object/fr-photos$"), del3); await p3.route(re.compile(r"/rpc/supprimer_mon_compte"), sup3)
          await p3.goto(f"http://127.0.0.1:{WEB + 1}/index.html", timeout=90000); await p3.wait_for_function(PRET); await p3.wait_for_timeout(800)
          await p3.evaluate("(async () => { try { closeSheet(); } catch (e) {} S.mc = { pw: 'x' }; Store.meta.own = '%s'; ACC.restart = () => { window.__fini = 1; }; await ACT.mcDelOk(); })()" % U["dehors"]); await p3.wait_for_timeout(500)
          check("page normale, photos d'Amis restées sur le serveur : effacées, puis le compte est supprimé", seq == ["supprimer", "liste", "efface", "liste", "supprimer"] and await p3.evaluate("window.__fini === 1"), [seq, await p3.evaluate("S.mc && S.mc.err")])
          await c3.close()
        finally: w2.terminate()
      check("aucune erreur JavaScript", errs == [], errs); await b.close()
  finally: fs.terminate(); web.terminate()
  print(f"\n{R['ok']} OK, {R['bad']} FAIL"); sys.exit(1 if R["bad"] else 0)
asyncio.run(main())
