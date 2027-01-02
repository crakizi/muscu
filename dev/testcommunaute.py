# Test de bout en bout de Profil › Communauté (lot 3) : l'app (PWA compilée AVEC Amis : AMIS_TEST=1) contre un faux Supabase qui exécute
# le VRAI SQL (dev/schema.sql, partie AMIS et communauté, sur un Postgres jetable : dev/tools/fakesupa.mjs). Rien ne part sur internet :
# toute requête vers *.supabase.co est bloquée et comptée. Comptes de test inventés, aucune donnée réelle.
# Lancer depuis dev/ : AMIS_TEST=1 AMIS_TEST_PWA=1 python3 build.py --pwa && PGLITE=…/@electric-sql/pglite/dist/index.js python3 testcommunaute.py
# Vérifie : chaque bouton des nouveaux écrans touché pour de vrai, aucune erreur JS, un compte ne voit jamais les données d'un autre sans accord.
# Captures (taille iPhone, 390 × 844, clair et sombre) : dev/shots/communaute/ (pas dans git)
import asyncio, base64, json, os, re, subprocess, sys, time, urllib.request, urllib.error
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); WEB, FAKE = int(os.environ.get("WEB", 8783)), int(os.environ.get("FAKE", 8792)); SH = f"{D}/shots/communaute/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe"] if os.path.exists(c)), None)
RES = {"ok": [], "bad": []}; SEC = [""]
def check(name, cond, info=""):
  (RES["ok"] if cond else RES["bad"]).append(f"[{SEC[0]}] {name}")
  print(("OK   " if cond else "FAIL ") + f"[{SEC[0]}] {name}" + (f"  ({info})" if info != "" else ""), flush=True)
U = {n: f"0000000{i + 1}-0000-4000-8000-00000000000{i + 1}" for i, n in enumerate(["alex", "lucas", "ines", "karim", "zoe", "malik", "tom", "sam", "lea"])}
ME = U["alex"]
def http(method, path, body=None, user=None, ctype="application/json"):
  data = body if isinstance(body, (bytes, type(None))) else (body.encode() if isinstance(body, str) else json.dumps(body).encode())
  h = {"Content-Type": ctype}
  if user: h["Authorization"] = "Bearer " + U.get(user, user)
  req = urllib.request.Request(f"http://127.0.0.1:{FAKE}{path}", data=data, method=method, headers=h)
  try:
    with urllib.request.urlopen(req) as r:
      raw = r.read(); return r.status, (json.loads(raw) if raw and r.headers.get("Content-Type", "").startswith("application/json") else raw)
  except urllib.error.HTTPError as e:
    raw = e.read(); return e.code, (json.loads(raw) if raw else None)
def sql(q): return http("POST", "/__test/sql", q, ctype="text/plain")[1]
def rpc(user, fn, args=None):
  if fn == "fr_day_set": args = {"p_days": [dict({"min": 60 * (d.get("seances") or 0)}, **d) for d in args["p_days"]]}  # l'app envoie aussi les minutes (règle des 10 minutes)
  return http("POST", f"/rest/v1/rpc/{fn}", args or {}, user)
def iso(hours_ago=0): return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() - hours_ago * 3600))
def today(off=0): return time.strftime("%Y-%m-%d", time.localtime(time.time() + off * 86400))
def monday(): t = time.localtime(); return today(-t.tm_wday)
def ok(r): return 200 <= r[0] < 300
def asq(user, q): return http("POST", "/__test/as", {"sub": U.get(user) if user else None, "q": q})[1]  # une table lue directement, avec les droits de ce compte
def shut(r): return bool(r.get("err")) or r.get("rows") == []

async def main():
  pgl = os.environ.get("PGLITE", "")
  if not pgl: print("PGLITE manquant : le faux Supabase ne peut pas démarrer"); sys.exit(1)
  fs = subprocess.Popen(["node", "tools/fakesupa.mjs", str(FAKE)], cwd=D, env=dict(os.environ, PGLITE=pgl), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8")
  if "prêt" not in fs.stdout.readline(): print("faux Supabase pas démarré"); sys.exit(1)
  py = os.environ.get("PY", "python3")
  web = subprocess.Popen([py, "-m", "http.server", str(WEB)], cwd=f"{D}/dist", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  BLOCKED, errs = [], []
  try:
    # ---------- les autres comptes (inventés) ----------
    sql("insert into auth.users (id) values " + ",".join(f"('{u}')" for u in U.values()))
    sql(f"insert into fr_priv.ages (user_id) select id from auth.users where id <> '{ME}' on conflict do nothing")  # les autres ont l'âge pour Amis ; moi, je le donne à l'activation
    sql("insert into fr_priv.acces (user_id) select id from auth.users on conflict do nothing")  # tous dans la liste d'accès de l'essai (testée dans testamis_sql.mjs et testessai.py)
    for n, ps, nm in [("lucas", "lucas", "Lucas"), ("ines", "ines.fit", "Inès"), ("karim", "karim92", "Karim"), ("zoe", "zoe_run", "Zoé"), ("malik", "malik", "Malik"), ("tom", "tom.b", "Tom"), ("sam", "sam.x", "Sam"), ("lea", "lea.x", "Léa")]:
      rpc(n, "fr_save_profile", {"p_pseudo": ps, "p_name": nm, "p_city": "Lyon"}); rpc(n, "fr_set_prefs", {"p_prefs": {"board": True}})  # ils participent au classement
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      ctx = await b.new_context(bypass_csp=True, viewport={"width": 390, "height": 844}, device_scale_factor=2, service_workers="block", **({"timezone_id": os.environ["TZ"]} if os.environ.get("TZ") else {}))  # TZ donné : Chrome suit le même fuseau que Python
      await ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=f"http://127.0.0.1:{WEB}")
      async def block(route): BLOCKED.append(route.request.url); await route.abort()
      await ctx.route(re.compile(r"supabase\.(co|in)"), block)
      # séances d'essai placées au moins à 1 h 10 (la plus longue dure 66 min) : entre minuit et 1 h 10, elles restent le jour même
      await ctx.add_init_script("window.__tnow = () => Math.max(Date.now(), new Date().setHours(1, 10, 0, 0));")
      await ctx.add_init_script(f"""if (!localStorage.getItem('muscu_cfg')) {{
        localStorage.setItem('muscu_cfg', JSON.stringify({{ url: 'http://127.0.0.1:{FAKE}', anon: 'anon' }}));
        localStorage.setItem('muscu_sess', JSON.stringify({{ access_token: '{ME}', refresh_token: '{ME}', expires_at: 4102444800000, user: {{ id: '{ME}', email: 'alex@example.test' }} }})); }}
        try {{ Object.defineProperty(navigator, 'share', {{ configurable: true, value: async d => {{ window.__shared = d; }} }}); }} catch (e) {{}}
        window.__acts = new Set(); document.addEventListener('click', e => {{ const a = e.target.closest && e.target.closest('[data-act]'); if (a) window.__acts.add(a.dataset.act + (a.dataset.v && /^(cmTab|tab)$/.test(a.dataset.act) ? ':' + a.dataset.v : '')); }}, true);""")
      pg = await ctx.new_page()
      pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
      pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text and "ERR_INTERNET_DISCONNECTED" not in m.text else None)
      async def ev(e): return json.loads(await pg.evaluate(f"JSON.stringify({e})"))
      SEEN = set()
      async def seen():  # boutons des nouveaux écrans à toucher (inventaire, comparé à la fin à ceux touchés)
        for a in await ev("[...document.querySelectorAll('#app .cmtabs [data-act], #app .cmpage [data-act], #app .cmvs [data-act], #app .cmcmpc [data-act], #app .cmacts [data-act], #app .cmhello [data-act], #app .fr-head [data-act], #app .pfseg [data-act], #app .cmgpage [data-act], #sheet [data-act]')].filter(e => !e.disabled).map(e => e.dataset.act + (/^(cmTab|tab)$/.test(e.dataset.act) ? ':' + e.dataset.v : ''))"):
          SEEN.add(a)
      async def shot(n, full=False):
        await seen(); await pg.wait_for_timeout(250)
        if full: await pg.evaluate("""(()=>{ const s = document.createElement('style'); s.id = 'shotcss'; s.textContent = 'nav.tabs{position:static!important}.toast{display:none!important}'; document.head.appendChild(s); })()""")
        for i in range(3):  # Chrome refuse parfois une capture (mémoire du PC) : on réessaie
          try: await pg.screenshot(path=SH + n, full_page=full); break
          except Exception as e: await pg.wait_for_timeout(800)
        if full: await pg.evaluate("document.getElementById('shotcss')?.remove()")
      async def flush():
        await pg.evaluate("""(async()=>{ const w = ms => new Promise(r => setTimeout(r, ms)); for (let i = 0; i < 60; i++) { if (!FR.busy) { await frFlush();
          if (!frLS.get(FR_OUT, []).length && !frPending().length) return; } await w(150); } })()""")
      async def fresh():  # attend la réponse du serveur (PC chargé : un délai fixe ne suffit pas toujours)
        await pg.evaluate("""(async()=>{ cmStale(); FR.cm.board = null; FR.cm.defis = null; FR.cm.cmp = {}; render(); const w = ms => new Promise(r => setTimeout(r, ms)); await w(150);
          for (let i = 0; i < 40 && Object.values(FR.cm.busy).some(Boolean); i++) await w(100); render(); })()"""); await pg.wait_for_timeout(300)
      async def click(sel, n=0): await seen(); await pg.locator(sel).nth(n).click(); await pg.wait_for_timeout(300)
      async def toast(): return " ".join(await pg.locator(".toast").all_inner_texts())
      async def app(): return await pg.inner_text("#app")
      await pg.goto(f"http://127.0.0.1:{WEB}/index.html"); await pg.wait_for_timeout(600)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()")
      await pg.reload(); await pg.wait_for_timeout(900)
      # une séance terminée aujourd'hui (Moi seul par défaut : jamais publiée) et des repas notés aujourd'hui
      await pg.evaluate("""(()=>{ const t = __tnow(); Store.set('w-cmtest', { name: 'Pecs', start: t - 660e3, end: t - 30e3, ex: [{ id: 'bench_press', sets: [{ w: 80, r: 8, done: true }] }] });
        const k = todayKey(), d = day(k); d.entries = (d.entries || []).concat([{ name: 'Riz', g: 100, kcal: 130 }]); Store.set('d-' + k, d); })()""")

      # ===================== premier jour : rien d'activé =====================
      SEC[0] = "Premier jour"
      await pg.evaluate("ACT.tab({dataset:{v:'amis'}})"); await pg.wait_for_timeout(400)
      # sans compte (image 3 du 31/12) : les quatre onglets, « Ajoute tes amis », « Créer mon compte », jamais « arrive bientôt »
      await pg.evaluate("window.__fa0 = frAvail; frAvail = () => false; render(); 0"); await pg.wait_for_timeout(300); txt = await app()
      check("sans compte : les quatre onglets en haut", await ev("[...document.querySelectorAll('.cmtab')].map(b => b.innerText.trim())") == ["Amis", "Classement", "Défis", "Groupes"])
      check("sans compte : « Ajoute tes amis », « Il te faut un compte, pour qu'ils te retrouvent. », « Créer mon compte »", "Ajoute tes amis" in txt and "Il te faut un compte, pour qu'ils te retrouvent." in txt and await pg.locator(".cmhello .cmbig[data-act=cmAccount]").inner_text() == "Créer mon compte" and "arrive bientôt" not in txt, txt[:300].replace("\n", " "))
      await shot("00c-sans-compte.png")
      await click(".cmtab[data-v=defis]"); t2 = await app()
      check("sans compte : Défis dit à quoi ça sert, en une phrase, et « Créer mon compte »", "Un objectif à deux ou à plusieurs" in t2 and await pg.locator(".cmhello [data-act=cmAccount]").count() == 1)
      await click(".cmhello [data-act=cmAccount]")
      check("« Créer mon compte » → Réglages › Compte et données", await ev("S.tab") == "reglages" and await ev("S.rgP") == "compte")
      await pg.evaluate("frAvail = window.__fa0; S.cmT = 'amis'; ACT.tab({dataset:{v:'amis'}}); 0"); await pg.wait_for_timeout(400)
      # compte, Amis pas activé (image 2) : « Ajoute ton premier ami », « Envoyer un lien », « Mon QR code », « J'ai un code »
      txt = await app()
      check("Amis pas activé : les quatre onglets restent visibles", await pg.locator(".cmtab").count() == 4)
      check("Amis pas activé : « Ajoute ton premier ami », « Envoyer un lien », « Mon QR code », « J'ai un code »", "Ajoute ton premier ami" in txt and "Il verra seulement ce que tu choisis" in txt and [x.strip() for x in await pg.locator(".cmhello button").all_inner_texts()] == ["Envoyer un lien", "Mon QR code", "J'ai un code"] and "arrive bientôt" not in txt, txt[:300].replace("\n", " "))
      await click(".cmtab[data-v=classement]")
      check("Amis pas activé : Classement dit à quoi ça sert, sans bouton qui ne marche pas", "Ta semaine face à tes amis" in await app() and await pg.locator(".cmhello button").count() == 1)
      await click(".cmhello [data-act=cmTab][data-v=amis]")
      check("rien n'est activé tant qu'on n'a rien touché", await pg.evaluate("frOn()") is False and sql(f"select count(*)::int n from public.fr_days where user_id = '{ME}'") == [{"n": 0}])
      await shot("01-premier-jour.png")
      await pg.evaluate("window.__shared = null; 0")
      # l'âge (O6, 31/12) : date de naissance demandée à l'activation, âge montré avec « Corriger » ; 15 ans → Amis fermé, tout le reste marche
      await click("[data-act=cmStartGo][data-v=link]"); await pg.wait_for_selector("#sheet #cmBirth", timeout=8000)
      check("âge : « Envoyer un lien » → d'abord la date de naissance (Amis s'ouvre à 16 ans, elle n'est pas gardée)", "Amis s'ouvre à 16 ans" in await pg.inner_text("#sheet") and "pas gardée" in await pg.inner_text("#sheet") and await pg.locator("#sheet [data-act=cmAgeOk]").count() == 0)
      b15 = await ev("(()=>{ const d = new Date(); d.setFullYear(d.getFullYear() - 15); return dateKey(d); })()"); b25 = await ev("(()=>{ const d = new Date(); d.setFullYear(d.getFullYear() - 25); d.setDate(d.getDate() - 3); return dateKey(d); })()")
      await pg.fill("#cmBirth", b25); await pg.dispatch_event("#cmBirth", "change"); await pg.wait_for_timeout(200)
      check("âge : l'âge calculé est montré avant de valider (« Tu as 25 ans »), avec « Corriger »", "Tu as 25 ans" in await pg.inner_text("#sheet") and await pg.locator("#sheet [data-act=cmAgeFix]").count() == 1)
      await shot("00d-age.png")
      await click("#sheet [data-act=cmAgeFix]"); check("âge : « Corriger » vide la date", await pg.input_value("#cmBirth") == "" and "Tu as" not in await pg.inner_text("#sheet"))
      await pg.fill("#cmBirth", b15); await pg.dispatch_event("#cmBirth", "change"); await pg.wait_for_timeout(200); await click("#sheet [data-act=cmAgeOk]"); await pg.wait_for_timeout(500)
      t15 = await app()
      check("âge : 15 ans → « Amis s'ouvre à 16 ans. », les quatre onglets restent, Amis pas activé", "Amis s'ouvre à 16 ans." in t15 and await pg.locator(".cmtab").count() == 4 and await pg.evaluate("frOn()") is False and await ev("window.__shared") is None, t15[:300].replace("\n", " "))
      check("âge : gardé dans l'app : seulement « pas encore » (ni jour d'ouverture, ni date de naissance)", await ev("JSON.stringify(frSet().frAge)") == '{"no":true,"min":16}' and await ev(f"!Object.keys(localStorage).some(k => (localStorage.getItem(k) || '').includes('{b15}'))"), await ev("frSet().frAge"))
      check("âge : sur le serveur : fermé, et le jour d'ouverture seulement, arrondi au 1er du mois après l'anniversaire", sql(f"select extract(day from ok_from)::int d, ok_from > ('{b15}'::date + interval '16 years') x from fr_priv.ages where user_id = '{ME}'") == [{"d": 1, "x": True}])
      await shot("00e-age-15.png")
      await click(".cmtab[data-v=groupes]"); check("âge : Groupes dit aussi « Amis s'ouvre à 16 ans. »", "Amis s'ouvre à 16 ans." in await app()); await click(".cmtab[data-v=amis]")
      sql(f"update fr_priv.ages set ok_from = current_date where user_id = '{ME}'"); await pg.evaluate("S.cmAgeRe = 0; render(); 0")
      try: await pg.wait_for_function("(frSet().frAge || {}).ok === true", timeout=8000)
      except Exception: pass
      check("âge : le jour venu, l'app redemande au serveur et Amis s'ouvre tout seul", await ev("JSON.stringify(frSet().frAge)") == '{"ok":true}', await ev("JSON.stringify(frSet().frAge)"))
      sql(f"update fr_priv.ages set ok_from = (date_trunc('month', greatest(current_date, '{today()}'::date)) + interval '1 month')::date where user_id = '{ME}'"); await pg.evaluate("frSetSave({ frAge: { no: true, min: 16 } }); S.cmAgeRe = 0; render(); 0"); await pg.wait_for_timeout(800)
      check("âge : avant le jour venu, la réponse reste « pas encore »", await ev("JSON.stringify(frSet().frAge)") == '{"no":true,"min":16}')
      # il s'était trompé : 25 ans en vrai
      await click("[data-act=cmAgeAsk]"); await pg.wait_for_selector("#sheet #cmBirth", timeout=4000)
      await pg.fill("#cmBirth", b25); await pg.dispatch_event("#cmBirth", "change"); await pg.wait_for_timeout(200); await click("#sheet [data-act=cmAgeOk]")
      await pg.wait_for_selector("#frPs", timeout=8000)
      check("âge : corrigée (25 ans) → Amis s'ouvre, on passe à « Crée ton profil »", await ev("JSON.stringify(frSet().frAge)") == '{"ok":true}' and sql(f"select ok_from from fr_priv.ages where user_id = '{ME}'") == [{"ok_from": None}])
      check("« Envoyer un lien » → d'abord « Crée ton profil Amis » (rien de partagé avant)", "Crée ton profil Amis" in await app() and await ev("window.__shared") is None)
      await click("[data-act=frHome]"); check("‹ depuis « Crée ton profil » → retour à la Communauté", await pg.evaluate("S.tab") == "amis")
      await click("[data-act=cmSetup], [data-act=cmStart]"); await pg.wait_for_selector("#frPs", timeout=8000)
      # identifiant déjà pris (maquette 20 du 3e tour) : « Déjà pris » et jusqu'à 3 identifiants libres à toucher
      await pg.fill("#frName", "Alex"); await pg.fill("#frPs", "lucas")
      try: await pg.wait_for_selector("#frPsChk .fr-psidea", timeout=6000)
      except Exception: pass
      ids = [x.strip().rstrip("›").strip() for x in await pg.locator("#frPsChk .fr-psidea").all_inner_texts()]
      check("identifiant pris : « Déjà pris », puis « Libres en ce moment » avec 3 identifiants du même début", "Déjà pris" in await pg.inner_text("#frPsChk") and len(ids) == 3 and all(x.startswith("@lucas") for x in ids), ids)
      await shot("00b-identifiant-pris.png")
      await click("#frPsChk .fr-psidea")
      check("toucher une proposition : elle va dans la case, « est libre »", ids and await pg.input_value("#frPs") == ids[0][1:] and "est libre" in await pg.inner_text("#frPsChk"), (await pg.input_value("#frPs"), await pg.inner_text("#frPsChk")))
      await pg.evaluate("render()"); await pg.wait_for_timeout(200)
      check("le prénom déjà tapé reste quand l'écran se redessine", await pg.input_value("#frName") == "Alex")
      await pg.fill("#frPs", "alex.fit"); await pg.wait_for_timeout(700)
      await click("[data-act=frSaveProfile]"); await pg.wait_for_function("FR.me && FR.me.pseudo === 'alex.fit' && S.tab === 'amis'", timeout=8000); await pg.wait_for_timeout(500)
      txt = await app()
      check("profil créé → retour à la Communauté, onglet Amis ouvert", await pg.evaluate("S.tab") == "amis" and await pg.locator(".cmtab.on").inner_text() == "Amis")
      check("… puis le lien touché au départ part tout seul, avec mon code", "#ami=" in ((await ev("window.__shared")) or {}).get("text", ""), await ev("window.__shared"))
      # le serveur ne connaît pas (plus) mon âge : chaque porte refuse ; l'app demande la date, puis tout repart
      sql(f"delete from fr_priv.ages where user_id = '{ME}'"); await pg.evaluate("frQueue('fr_set_prefs', { p_prefs: { board: false } }, 'test:garde'); 0")
      await pg.evaluate("(async()=>{ FR._kick = false; await frFlush(); render(); })()"); await pg.wait_for_timeout(600)
      check("âge refusé par le serveur : la file d'attente est gardée pour plus tard, sans message d'erreur", await ev("frQueued('test:garde') && !FR.err"), await ev("[frQueued('test:garde'), FR.err]"))
      check("âge : le serveur refuse (âge inconnu) → « Ta date de naissance », « Donner ma date », onglets visibles", "Donner ma date" in await app() and await pg.locator(".cmtab").count() == 4, (await app())[:200].replace("\n", " "))
      await click("[data-act=cmAgeAsk]"); await pg.wait_for_selector("#sheet #cmBirth", timeout=4000)
      await pg.fill("#cmBirth", b25); await pg.dispatch_event("#cmBirth", "change"); await pg.wait_for_timeout(200); await click("#sheet [data-act=cmAgeOk]")
      try: await pg.wait_for_function("FR.me && FR.me.pseudo === 'alex.fit' && !FR.ageNo && document.querySelector('.cmenter')", timeout=8000)
      except Exception: pass
      check("âge : date redonnée → Amis repart, rien de perdu (mon profil est là)", await ev("!!(FR.me && FR.me.pseudo === 'alex.fit') && !FR.ageNo") and "Donner ma date" not in await app())
      check("4 petits onglets, nom écrit sous chaque dessin", await ev("[...document.querySelectorAll('.cmtab')].map(b => b.querySelector('svg') ? b.innerText.trim() : '')") == ["Amis", "Classement", "Défis", "Groupes"])
      tb = await ev("(()=>{ const t = document.querySelector('.cmtab.on').getBoundingClientRect(), pgp = document.querySelector('.cmpage').getBoundingClientRect(); return [Math.round(t.bottom), Math.round(pgp.top)]; })()")
      check("l'onglet ouvert touche la page (chemise de bureau)", abs(tb[0] - tb[1]) <= 1, tb)
      await pg.locator(".cmenter summary").click(); await pg.wait_for_timeout(200)
      check("« J'ai un code » replié au départ, puis ouvert", await pg.evaluate("document.querySelector('.cmenter').open") is True)
      code = await pg.locator(".cmcode").inner_text()
      check("code à 6 lettres (sans I ni O), le même que sur le serveur", re.fullmatch(r"[A-HJ-NP-Z]{6}", code) is not None and sql(f"select code from public.fr_profiles where user_id = '{ME}'") == [{"code": code}], code)
      await shot("02-sans-amis.png", full=True)
      check("« Envoyer un lien » une seule fois", await pg.locator("#app [data-act=frInvite]").count() == 1)
      await click(".cmenter button.sec.small[data-act=cmCopy]")
      check("Copier → le code est dans le presse-papiers", await pg.evaluate("navigator.clipboard.readText()") == code and "Code copié" in await toast())
      await click(".cmcode[data-act=cmCopy]"); check("toucher le code le copie aussi", await pg.evaluate("navigator.clipboard.readText()") == code)
      await click(".cmhello [data-act=frInvite]")
      sh = await ev("window.__shared || null")
      check("Envoyer un lien : le texte contient le code et le lien #ami=", bool(sh) and code in sh["text"] and f"#ami={code}" in sh["text"], sh)
      await click(".cmhello [data-act=frQRShow]"); await pg.wait_for_selector("#sheet .sheet", timeout=4000)
      check("Mon QR code : une feuille avec le QR", await pg.locator("#sheet svg, #sheet canvas, #sheet img").count() >= 1); await shot("03-qr.png"); await pg.evaluate("closeSheet()")
      await click("[data-act=cmNewCode]"); check("Changer de code demande une confirmation", "Confirmer" in await pg.locator("[data-act=cmNewCode]").inner_text())
      await click("[data-act=cmNewCode]"); await pg.wait_for_timeout(400)
      code2 = await pg.locator(".cmcode").inner_text()
      check("nouveau code : différent, enregistré sur le serveur", code2 != code and sql(f"select code from public.fr_profiles where user_id = '{ME}'") == [{"code": code2}], code2)
      st, r = rpc("lucas", "fr_add", {"p_code": code})
      check("l'ancien code ne marche plus", ok((st, r)) and (r or {}).get("status") == "none", r)

      # ===================== ajouter, demandes =====================
      SEC[0] = "Ajouter"
      check("« J'ai un code » reste ouvert après « Changer de code »", await pg.evaluate("document.querySelector('.cmenter').open") is True)
      await pg.fill("#frCode", "zzzzzz"); await click("[data-act=frAdd]")
      check("mauvais code → « Code introuvable »", "Code introuvable" in await toast())
      lc = sql(f"select code from public.fr_profiles where user_id = '{U['lucas']}'")[0]["code"]
      await pg.locator(".cmenter").evaluate("e => e.open = true"); await pg.fill("#frCode", " " + lc.lower()[:3] + " " + lc.lower()[3:]); await click("[data-act=frAdd]")
      check("code de Lucas en minuscules avec un espace → demande envoyée", "Demande envoyée" in await toast() and sql(f"select status from public.fr_links where requester = '{ME}' and target = '{U['lucas']}'") == [{"status": "pending"}])
      rpc("lucas", "fr_answer", {"p_from": ME, "p_ok": True})
      rpc("ines", "fr_request", {"p_user": ME}); rpc("karim", "fr_request", {"p_user": ME}); await flush(); await pg.evaluate("render()"); await pg.wait_for_timeout(300)
      txt = await app()
      check("demandes reçues dans l'onglet Amis : Inès et Karim, Accepter / Refuser", "DEMANDES" in txt.upper() and "Inès" in txt and "Karim" in txt and await pg.locator(".cmpage [data-act=frAnswer]").count() == 4, txt[:400].replace("\n", " "))
      await shot("04-demandes.png", full=True)
      # la cloche de l'Accueil : une ligne par demande d'ami (seulement Amis ouvert), elle ouvre la Communauté
      await click("[data-act=tab][data-v=home]"); await click(".hbell")
      bt = await pg.inner_text("#sheet")
      check("cloche : « Inès veut t'ajouter en ami », « Karim … »", "Inès" in bt and "Karim" in bt and "veut t'ajouter en ami" in bt, bt[:200].replace("\n", " | "))
      check("une feuille qui s'ouvre fait partir le message noir (il cachait ses boutons)", await pg.locator(".toast").count() == 0)
      await shot("04b-cloche-demandes.png")
      await click(f"#sheet [data-act=homeBellGo][data-id='freq:{U['ines']}']")
      check("… toucher la ligne ouvre l'onglet Communauté, avec les demandes", await pg.evaluate("S.tab") == "amis" and await pg.locator(".cmpage [data-act=frAnswer]").count() == 4)
      check("sans Amis ouvert, la cloche n'a aucune demande", await pg.evaluate("(()=>{ const o = window.amisOn; window.amisOn = () => false; const r = homeBellMore(); window.amisOn = o; return r.length; })()") == 0)
      await click(f"[data-act=frAnswer][data-v='{U['ines']}'][data-ok='1']")
      await click(f"[data-act=frAnswer][data-v='{U['karim']}'][data-ok='']"); await flush()
      check("Inès acceptée, Karim refusé (lien supprimé)", sql(f"select status from public.fr_links where requester = '{U['ines']}' and target = '{ME}'") == [{"status": "accepted"}]
            and sql(f"select count(*)::int n from public.fr_links where requester = '{U['karim']}' and target = '{ME}' and status = 'accepted'") == [{"n": 0}])
      kn = sql(f"select kind from public.fr_notifs where user_id = '{U['karim']}'")
      check("le refus n'est jamais annoncé à Karim (aucune notification)", kn == [], kn)

      # ===================== Amis : la semaine de chacun en images, 👏 =====================
      SEC[0] = "Amis"
      LW, IR = "b1000000-0000-4000-8000-000000000001", "b1000000-0000-4000-8000-000000000002"
      dish = os.environ.get("DISH_PHOTO")  # une vraie photo de plat pour les captures (facultatif ; sinon un petit carré gris)
      png = open(dish, "rb").read() if dish and os.path.exists(dish) else base64.b64decode("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAAQABABAREA/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAA/AJ//2Q==")
      for n in ["", "-2", "-3"]: http("POST", f"/storage/v1/object/fr-photos/{U['ines']}/{IR}{n}.jpg", png, "ines", ctype="image/jpeg")  # trois photos au plus (lot D)
      wp = {"name": "Jambes", "start": int((time.time() - 7200) * 1000), "end": int((time.time() - 3600) * 1000), "dur": 60, "sets": 14, "vol": 9000, "loads": True, "streak": 2,
            "ex": [{"id": "squat", "name": "Squat", "eq": "barre", "mt": "wr", "n": 4, "best": {"w": 120, "r": 5}, "e1": 140}], "recs": [], "muscles": ["Quadriceps", "Fessiers"]}
      rpc("lucas", "fr_publish", {"p": {"id": LW, "section": "sport", "kind": "workout", "ref": "w-l1", "title": "Jambes", "summary": "1 h", "payload": wp, "photo": None, "created_at": iso(1)}})
      rpc("ines", "fr_publish", {"p": {"id": IR, "section": "food", "kind": "recipe", "ref": "r1", "title": "Bowl poulet", "summary": "2 parts",
          "payload": {"name": "Bowl poulet", "portions": 2, "ings": [{"name": "Blanc de poulet", "g": 300, "per100": {"kcal": 110, "p": 23, "c": 0, "f": 1.5}}]}, "photo": f"{U['ines']}/{IR}.jpg", "photos": [f"{U['ines']}/{IR}{n}.jpg" for n in ["", "-2", "-3"]], "created_at": iso(2)}})
      await flush(); await pg.evaluate("render()"); await pg.wait_for_timeout(900); await pg.evaluate("render()"); await pg.wait_for_timeout(300)
      # lot D (rangement du 31/12, maquettes 12, 17, 18) : l'onglet Amis est le fil, une grande carte par publication
      posts = await ev("[...document.querySelectorAll('.cmpost')].map(c => ({ t: c.querySelector('.cmpt').innerText, mus: c.querySelectorAll('.cmpmus ellipse.prim, .cmpmus path.prim').length, img: c.querySelectorAll('.cmpm img').length, cp: c.querySelectorAll('[data-act=frCopy]').length, clap: c.querySelectorAll('.cmclapn').length }))")
      check("le fil : 2 publications, la plus récente d'abord (Jambes, Bowl poulet)", [x["t"] for x in posts] == ["Jambes", "Bowl poulet"], posts)
      check("séance de Lucas sans photo : ses muscles (quadriceps, fessiers) en grand", posts and posts[0]["mus"] >= 2, posts[:1])
      check("recette d'Inès : la grande photo du plat", len(posts) > 1 and posts[1]["img"] == 1, posts[1:])
      check("chaque carte : un seul « Copier » et 👏 (pas d'« Ajuster » : le Pro n'existe pas)", all(x["cp"] == 1 and x["clap"] == 1 for x in posts) and "Ajuster" not in await app(), posts)
      await shot("05-amis.png", full=True)
      await click(".cmpost:has-text('Jambes') [data-act=frReact]"); await flush()
      check("👏 → réaction enregistrée sur la séance de Lucas", sql(f"select emoji from public.fr_reactions where share_id = '{LW}' and user_id = '{ME}'") == [{"emoji": "👏"}])
      check("👏 allumé, avec le nombre", await pg.locator(".cmpost:has-text('Jambes') .cmclapn.on").count() == 1 and "1" in await pg.locator(".cmpost:has-text('Jambes') .cmclapn").inner_text())
      await click(".cmpost:has-text('Jambes') [data-act=frReact]"); await flush()
      check("👏 à nouveau → réaction retirée", sql(f"select count(*)::int n from public.fr_reactions where share_id = '{LW}' and user_id = '{ME}'") == [{"n": 0}])
      # Copier : un appui, on reste où on est, « ✓ Copiée », pastille sur Séance, la séance attend sous « Prochaine séance »
      nt0 = await ev("Object.keys(program()).length")
      await click(".cmpost:has-text('Jambes') [data-act=frCopy]")
      check("Copier : on reste dans la Communauté", await ev("S.tab") == "amis")
      check("Copier : « ✓ Copiée » à la place du bouton", await pg.locator(".cmpost:has-text('Jambes') .cmcp.on").inner_text() == "✓ Copiée")
      check("Copier : la séance est dans mes séances", await ev("Object.keys(program()).length") == nt0 + 1)
      check("Copier : une pastille « 1 » sur l'onglet Séance", await ev("(document.querySelector('#nav [data-v=workout] .cmbadge') || {}).textContent || ''") == "1")
      await shot("05b-copiee.png")
      await pg.evaluate("ACT.tab({dataset:{v:'workout'}})"); await pg.wait_for_timeout(400)
      nx = await ev("(document.querySelector('#app .cmnext') || {}).innerText || ''")
      check("onglet Séance : « Jambes, de Lucas · Copiée à l'instant »", "Jambes, de Lucas" in nx and "Copiée" in nx, nx)
      check("la pastille s'efface quand on ouvre Séance", await ev("!document.querySelector('#nav [data-v=workout] .cmbadge')"))
      await shot("05c-seance-copiee.png")
      await pg.evaluate("ACT.tab({dataset:{v:'amis'}})"); await pg.wait_for_timeout(400)
      check("toujours « ✓ Copiée » en revenant (pas de seconde copie)", await pg.locator(".cmpost:has-text('Jambes') .cmcp.on").count() == 1)
      # la publication ouverte : le détail, puis Copier en bas (recette)
      n13 = await pg.locator(".cmpost:has-text('Bowl poulet') .cmphn").inner_text() if await pg.locator(".cmpost:has-text('Bowl poulet') .cmphn").count() else ""
      await click(".cmpost:has-text('Bowl poulet') .cmpm")
      try: await pg.wait_for_function("document.querySelectorAll('.cmpopen .cmphs img').length === 3", timeout=5000)
      except Exception: pass
      check("trois photos : « 1/3 » sur la carte, les trois dans la publication ouverte", n13 == "1/3" and await pg.locator(".cmpopen .cmphs img").count() == 3, (n13, await pg.locator(".cmpopen img").count()))
      st3 = [http("GET", f"/storage/v1/object/authenticated/fr-photos/{U['ines']}/{IR}-3.jpg", None, u, ctype="image/jpeg")[0] for u in ["alex", "zoe"]]
      check("la 3e photo d'Inès : lisible par Alex (ami), pas par Zoé", st3[0] == 200 and st3[1] != 200, st3)
      check("toucher la photo → la publication ouverte, Copier en bas (« Dans mes recettes »)", "Blanc de poulet" in await app() and "Dans mes recettes" in await pg.locator(".cmpbtm").inner_text())
      await shot("05d-recette-ouverte.png")
      await click(".cmpbtm [data-act=frCopy]"); tcp = await toast()
      check("point 1 (à valider) : à la copie, une phrase dit qu'Inès le saura quand ce sera cuisiné", "le saura quand tu l'auras cuisinée" in tcp, tcp)
      check("Copier la recette : « ✓ Copiée », pastille sur Nutrition", await pg.locator(".cmpbtm .cmcp.on").count() == 1 and await ev("(document.querySelector('#nav [data-v=nutrition] .cmbadge') || {}).textContent || ''") == "1")
      await click("[data-act=cmPostX]"); check("‹ → retour au fil", await pg.locator(".cmpost").count() == 2)
      await click(".cmpost:has-text('Bowl poulet') [data-act=frMenu]"); check("⋯ → Signaler (sécurité avant toute ouverture)", "Signaler" in await pg.inner_text("#sheet")); await pg.evaluate("closeSheet()")
      # ===================== idées 22 à 25 (3e tour) =====================
      SEC[0] = "Idées 22-25"
      # 25 : Lucas et Inès savent qu'on les a copiés (Jambes et Bowl poulet, juste au-dessus)
      await flush()
      check("25 : copier ne prévient personne (seulement quand c'est fait)", sql(f"select count(*)::int n from public.fr_notifs where actor = '{ME}' and kind in ('did', 'cooked')") == [{"n": 0}])
      await pg.evaluate(f"(()=>{{ const all = cmCopiedAll(); all['{LW}'].t -= 7200e3; all['{IR}'].t -= 7200e3; cmMineSet(CM_CP, all); }})()")  # copiées il y a 2 h
      cpn = await ev(f"cmCopied('{LW}').name")
      await pg.evaluate(f"""(()=>{{ const t = __tnow(); Store.set('w-jambes', {{ name: {json.dumps(cpn)}, start: t - 3960e3, end: t - 60e3, ex: [{{ id: 'squat', sets: [{{ w: 100, r: 5, done: true }}, {{ w: 90, r: 8, done: true }}] }}] }});
        const rid = cmCopied('{IR}').rid, k = todayKey(), d = day(k); d.entries = (d.entries || []).concat([{{ name: 'Bowl poulet', g: 300, kcal: 330, recipeId: rid }}]); Store.set('d-' + k, d); }})()""")
      spy = await ev("""(()=>{ const q = frQueue, rv = frRecVis, all0 = JSON.stringify(cmCopiedAll()), v0 = frSet().frVis, out = {};
        const run = () => { const n = []; frQueue = (fn, a) => { if (fn === 'fr_copied') n.push(a.p_what); }; cmMineSet(CM_CP, JSON.parse(all0)); cmCopyCheck(); frQueue = q; return n.sort().join(','); };
        frSetSave({ frVis: 'me' }); out.defMe = run(); frSetSave({ frVis: v0 || 'friends' }); frRecVis = () => 'me'; out.wMe = run(); frRecVis = rv; out.ok = run();
        cmMineSet(CM_CP, JSON.parse(all0)); frSetSave({ frVis: v0 }); return out; })()""")
      check("point 1 (à valider) : visibilité par défaut « Moi seul » : personne n'est prévenu", spy["defMe"] == "", spy)
      check("point 1 (à valider) : séance faite en « Moi seul » : Lucas pas prévenu (la recette, oui)", spy["wMe"] == "cooked" and spy["ok"] == "cooked,did", spy)
      await pg.evaluate("frRefresh()"); await pg.wait_for_timeout(300); await flush()
      check("25 : séance faite → Lucas : « a fait ta séance »", sql(f"select count(*)::int n from public.fr_notifs where user_id = '{U['lucas']}' and actor = '{ME}' and kind = 'did'") == [{"n": 1}])
      check("25 : recette notée → Inès : « a cuisiné ta recette »", sql(f"select count(*)::int n from public.fr_notifs where user_id = '{U['ines']}' and actor = '{ME}' and kind = 'cooked'") == [{"n": 1}])
      await pg.evaluate("frRefresh()"); await pg.wait_for_timeout(300); await flush()
      check("25 : une seule fois (pas de nouvelle notification au rafraîchissement suivant)", sql(f"select count(*)::int n from public.fr_notifs where actor = '{ME}' and kind in ('did', 'cooked')") == [{"n": 2}])
      g3 = await ev("frInboxGroup([{ kind: 'did', share_id: 'a', actor: 'l', name: 'Léa' }, { kind: 'did', share_id: 'a', actor: 't', name: 'Tom' }, { kind: 'did', share_id: 'a', actor: 's', name: 'Sam' }, { kind: 'reaction', share_id: 'a' }, { kind: 'cooked', share_id: 'b' }])")
      g1 = await ev("frInboxGroup([{ kind: 'did', share_id: 'a', actor: 'l', name: 'Léa' }, { kind: 'did', share_id: 'a', actor: 'l', name: 'Léa' }])")
      check("point 5 : le même ami deux fois = « Léa a fait ta séance », pas « 2 amis »", len(g1) == 1 and g1[0].get("nb") == 1, g1)
      check("25 : trois amis pour la même séance = une ligne « 3 amis ont fait ta séance »", len(g3) == 3 and g3[0].get("nb") == 3 and g3[0]["kind"] == "did", g3)
      await pg.evaluate("""(()=>{ FR._inb = FR.inbox; FR.inbox = [{ id: 'n1', kind: 'did', actor: 'a1', name: 'Léa', share_id: 'x', title: 'Jambes', read: true, created_at: new Date().toISOString() }, { id: 'n2', kind: 'did', actor: 'a2', name: 'Tom', share_id: 'x', title: 'Jambes', read: true, created_at: new Date().toISOString() },
        { id: 'n3', kind: 'did', actor: 'a3', name: 'Sam', share_id: 'x', title: 'Jambes', read: true, created_at: new Date().toISOString() }, { id: 'n4', kind: 'cooked', actor: null, name: 'Léa', share_id: 'y', title: 'Pâtes de mamie', read: true, created_at: new Date().toISOString() },
        { id: 'n5', kind: 'g_say', actor: null, name: 'Tom', group_id: 'c0000000-0000-4000-8000-0000000000aa', group_name: 'Midi', read: true, created_at: new Date().toISOString() }]; S.tab = 'friends'; S.frV = 'inbox'; render(); })()""")
      await pg.wait_for_timeout(300); t = await app()
      check("25 : les notifications : « 3 amis ont fait ta séance · « Jambes » », « Léa a cuisiné ta recette »", "3 amis ont fait ta séance" in t and "Léa a cuisiné ta recette" in t and "Pâtes de mamie" in t, t[:300].replace("\n", " | "))
      await shot("06d-on-ta-copie.png")
      check("groupe (à valider) : la notification dit le nom du groupe et ouvre ce groupe", "Tom a écrit au groupe · « Midi »" in t and await pg.locator("[data-act=cmGroupGo][data-v='c0000000-0000-4000-8000-0000000000aa']").count() == 1, t[:400].replace("\n", " | "))
      await click("[data-act=cmGroupGo]"); check("… toucher → Communauté › Groupes (ce groupe s'il existe encore)", await ev("S.tab") == "amis" and await ev("S.cmT") == "groupes")
      await pg.evaluate("S.cmG = null; S.tab = 'friends'; S.frV = 'set'; render()"); await pg.wait_for_timeout(300)
      check("groupe (à valider) : Réglages Amis : un interrupteur « Groupes »", await pg.locator("[data-act=frPref][data-k=n_group]").count() == 1)
      check("groupe (à valider) : une phrase sans auteur s'écrit « Ancien membre », sans lien", await ev("cmGName({ members: [] }, null)") == "Ancien membre" and "data-act" not in await ev("cmGAv({ members: [] }, null, 'sm')"))
      await pg.evaluate("S.frV = 'inbox'; render()"); await pg.wait_for_timeout(200)
      await pg.evaluate("FR.inbox = FR._inb; S.frV = ''; ACT.tab({dataset:{v:'amis'}})"); await pg.wait_for_timeout(300)
      # 24 : la même séance côte à côte (Jambes copiée puis faite)
      await pg.evaluate(f"ACT.cmPost({{ dataset: {{ v: '{LW}' }} }})"); await pg.wait_for_timeout(300)
      await click(".cmsidebtn"); await pg.wait_for_selector("#sheet .cmside", timeout=4000)
      t = await pg.inner_text("#sheet")
      check("24 : « La même séance » : Toi 1 h 05 · Lucas 1 h 00, Squat 100 kg × 5 face à 120 kg × 5", "La même séance" in t and "Toi" in t and "Lucas" in t and "1 h 05" in t and "1 h 00" in t and "100 kg × 5" in t and "120 kg × 5" in t, t.replace("\n", " | "))
      await shot("06e-meme-seance.png")
      await pg.evaluate("frSetSave({ frLoads: false }); renderSheet()"); await pg.wait_for_timeout(200)
      check("point 10 : « Montrer mes charges » coupé : je vois quand même mes charges à moi", "100 kg × 5" in await pg.inner_text("#sheet"), await pg.inner_text("#sheet"))
      await pg.evaluate("frSetSave({ frLoads: true }); renderSheet()")
      st = await ev("""(()=>{ const u0 = uW, o = { demi: cmSetTxt({ w: 62.5, r: 8 }, true, 'wr'), sans: cmSetTxt({ w: 62.5, r: 8 }, false, 'wr'), aide: cmSetTxt({ w: 20, r: 8 }, true, 'assist'), kg: cmSetTxt({ w: 20, r: 8 }, true, 'wr') };
        uW = () => 'lb'; o.lb = cmSetTxt({ w: 100, r: 5 }, true, 'wr'); uW = u0; return o; })()""")
      check("point 3 : 62,5 kg reste 62,5 ; sans charges : les reps", "62,5" in st["demi"] and "63" not in st["demi"] and st["sans"] == "8 reps", st)
      check("point 3 : en livres, les livres ; un exercice assisté ne s'écrit pas comme une charge", "lb" in st["lb"] and "kg" not in st["lb"] and st["aide"] != st["kg"], st)
      await click("#sheet .cmbig[data-act=frReact]"); await flush()
      check("24 : « Dire bravo à Lucas » → 👏 sur sa séance", sql(f"select emoji from public.fr_reactions where share_id = '{LW}' and user_id = '{ME}'") == [{"emoji": "👏"}] and "Bravo envoyé" in await pg.inner_text("#sheet"))
      await pg.evaluate("closeSheet()"); await click("[data-act=cmPostX]")
      check("24 : pas de « côte à côte » sur une séance jamais copiée", await pg.evaluate("(()=>{ const s = FR.feed.find(x => x.kind === 'recipe'); return !cmPostPageH(s.id).includes('cmsidebtn'); })()"))
      # 23 : « Cuisiné par tes amis » dans Explorer (la recette d'Inès), elle ouvre la publication
      await pg.evaluate("ACT.tab({dataset:{v:'explore'}})"); await pg.wait_for_timeout(400)
      xr = await ev("(document.querySelector('.cmxfr') || {}).textContent || ''")
      check("23 : Explorer : « Cuisiné par tes amis » avec Bowl poulet et Inès", "Cuisiné par tes amis" in xr and "Bowl poulet" in xr and "Inès" in xr, xr)
      check("23 : la rangée est avant les programmes", await pg.evaluate("(()=>{ const a = document.querySelector('.cmxfr'), h = [...document.querySelectorAll('.xrow h3')].find(x => x.textContent === 'Programmes'); return !!a && !!h && !!(a.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING); })()"))
      await shot("06f-cuisine-par-tes-amis.png", full=True)
      await pg.fill("#xq", "poulet"); await pg.wait_for_timeout(300)
      check("23 : pendant une recherche, pas de rangée en plus", await pg.locator(".cmxfr").count() == 0); await pg.fill("#xq", ""); await pg.evaluate("S.xq = ''; render()"); await pg.wait_for_timeout(200)
      await pg.evaluate("document.activeElement && document.activeElement.blur(); render()"); await pg.wait_for_timeout(200)  # la recherche n'a plus la main : l'écran peut se redessiner
      lab = await ev("(()=>{ const n = document.querySelector('.cmxfr .cmphn'), b = n && n.closest('.cmxph'); if (!n || !b) return null; const a = n.getBoundingClientRect(), c = b.getBoundingClientRect(); return { n: n.textContent, inside: a.left >= c.left - 1 && a.right <= c.right + 1 && a.top >= c.top - 1 && a.bottom <= c.bottom + 1 }; })()")
      check("planche : l'étiquette « 1/3 » reste dans la photo de sa carte", lab and lab["n"] == "1/3" and lab["inside"], lab)
      await pg.evaluate("pnSave({ avoidTxt: 'poulet' }); render()"); await pg.wait_for_timeout(250)
      check("point 2 (à valider) : une recette que je ne mange pas n'est jamais proposée", await pg.locator(".cmxfr").count() == 0)
      await pg.evaluate("pnSave({ avoidTxt: '' }); FR.feed.filter(x => x.kind === 'recipe').forEach(x => { x._c = x.cut; x.cut = true; }); render()"); await pg.wait_for_timeout(250)
      check("point 2 : contenu pas encore lu → « Allergènes à vérifier »", "Allergènes à vérifier" in await ev("(document.querySelector('.cmxfr') || {}).textContent || ''"))
      lc = await ev("""(()=>{ let n = 0; const f0 = frLoadShares; frLoadShares = async () => { n++; }; ACT.cmPostFrom({ dataset: { v: FR.feed.find(x => x.kind === 'recipe').id } }); frLoadShares = f0; return n; })()""")
      check("point 7 : recette gardée sans son contenu → elle est lue à l'ouverture", lc == 1, lc)
      await pg.evaluate("FR.feed.filter(x => x.kind === 'recipe').forEach(x => { x.cut = x._c; delete x._c; }); ACT.tab({dataset:{v:'explore'}})"); await pg.wait_for_timeout(300)
      await pg.evaluate("(()=>{ const p = profile(); p.appMode = 'muscu'; Store.set('profile', p); render(); })()"); await pg.wait_for_timeout(250)
      check("point 2 (à valider) : mode « muscu seule » : pas de rangée de recettes d'amis", await pg.locator(".cmxfr").count() == 0)
      await pg.evaluate("(()=>{ const p = profile(); p.appMode = 'both'; Store.set('profile', p); render(); })()"); await pg.wait_for_timeout(250)
      fp = await ev("""(()=>{ window.scrollTo(0, 200); const y = window.scrollY, s = FR.feed.find(x => x.kind === 'recipe'), t0 = s.title; s.title = 'Bowl poulet maison'; frPaint(); const t = document.querySelector('.cmxfr').textContent, y2 = window.scrollY; s.title = t0; frPaint(); return { re: t.includes('Bowl poulet maison'), y, y2 }; })()""")
      check("point 8 : Explorer redessiné quand le fil change, sans perdre le défilement", fp["re"] and fp["y"] == fp["y2"], fp)
      await pg.evaluate("window.scrollTo(0, 0)")
      await click(".cmxfr .cmxcard")
      check("23 : toucher la carte → la publication ouverte, dans la Communauté", await ev("S.tab") == "amis" and "Blanc de poulet" in await app())
      await click("[data-act=cmPostX]")
      # 22 : ma séance en un lien (« ＋ Inviter un ami », puis « Envoyer ma séance »)
      await pg.evaluate("window.__shared = null"); await click("[data-act=cmInv]")
      check("22 : « Envoyer ma séance » et « Envoyer juste mon code »", await pg.locator(".cminv [data-act=cmLnkSend]").count() == 1 and "Envoyer juste mon code" in await pg.inner_text(".cminv"))
      await shot("06g-seance-en-lien.png")
      await click(".cminv [data-act=cmLnkSend]"); await pg.wait_for_selector("#sheet .cmlnkw", timeout=4000)
      ts = await pg.inner_text("#sheet"); nm = await ev("cmLnkName(cmLastW().name)")
      check("point 4 (à valider) : la feuille dit quelle séance part (nom, date) et propose « Montrer mes charges », non coché", nm in ts and await ev("fmtDay(dateKey(new Date(cmLastW().end)))") in ts and "Montrer mes charges" in ts and await ev("!document.querySelector('#sheet [data-act=cmLnkKg]').checked"), ts.replace("\n", " | "))
      await shot("06g2-envoyer-ma-seance.png")
      dec0 = await ev("cmB64d(cmLnkOf(cmLastW(), false).link.split('#seance=')[1])"); dec1 = await ev("cmB64d(cmLnkOf(cmLastW(), true).link.split('#seance=')[1])")
      check("choix 1 (à valider) : de base, le lien n'a aucune charge, seulement les répétitions", dec0["w"]["loads"] is False and all("w" not in (e.get("best") or {}) for e in dec0["w"]["ex"]) and any((e.get("best") or {}).get("r") for e in dec0["w"]["ex"]), dec0)
      check("choix 1 : case cochée → les charges partent", dec1["w"]["loads"] is True and any((e.get("best") or {}).get("w") for e in dec1["w"]["ex"]), dec1)
      off = await ev("(()=>{ frSetSave({ frLoads: false }); S.cmLnkKg = true; renderSheet(); const o = { sw: !!document.querySelector('#sheet [data-act=cmLnkKg]'), txt: document.querySelector('#sheet').innerText, d: cmB64d(cmLnkOf(cmLastW(), true).link.split('#seance=')[1]) }; frSetSave({ frLoads: true }); S.cmLnkKg = false; renderSheet(); return o; })()")
      check("choix 1 : « Montrer mes charges » coupé dans les réglages → pas de case, et jamais de charges", not off["sw"] and "ne partent pas" in off["txt"] and off["d"]["w"]["loads"] is False and all("w" not in (e.get("best") or {}) for e in off["d"]["w"]["ex"]), off)
      await click("#sheet [data-act=cmLnkKg]")
      check("choix 1 : toucher la case la coche", await ev("S.cmLnkKg === true && document.querySelector('#sheet [data-act=cmLnkKg]').checked"))
      await click("#sheet [data-act=cmLnkKg]")
      solo = await ev("(()=>{ const rv = frRecVis; frRecVis = () => 'me'; renderSheet(); const t = document.querySelector('#sheet').innerText; frRecVis = rv; renderSheet(); return t; })()")
      check("point 4 (à valider) : séance en « Moi seul » → on le dit, bouton « Envoyer quand même »", "Moi seul" in solo and "Envoyer quand même" in solo, solo)
      check("point 4 : « Jambes (Lucas) » part sous le nom « Jambes » ; « Jambes (lourd) » garde son nom", await ev("cmLnkName('Jambes (Lucas)')") == "Jambes" and await ev("cmLnkName('Jambes (Lucas 2)')") == "Jambes" and await ev("cmLnkName('Jambes (lourd)')") == "Jambes (lourd)")
      await click("#sheet [data-act=cmLnkGo]"); sh = await ev("window.__shared || null")
      lk = re.search(r"https?://\S+#seance=[A-Za-z0-9_-]+", (sh or {}).get("text", "")); lk = lk.group(0) if lk else ""
      dec = await ev(f"cmB64d({json.dumps(lk.split('#seance=')[-1])})") if lk else None
      check("22 : le lien porte la séance (après #) et mon code, rien d'autre de moi", bool(dec) and dec["w"]["ex"] and dec.get("c") == code2 and ME not in json.dumps(dec) and "alex" not in json.dumps(dec).lower() and "@" not in json.dumps(dec), dec)
      await pg.evaluate(f"location.hash = {json.dumps('#seance=' + lk.split('#seance=')[-1])}"); await pg.wait_for_selector("#sheet .cmings", timeout=5000)
      t = await pg.inner_text("#sheet")
      check("22 : ouvrir le lien → la séance, « Copier dans mes séances », « Ajouter cet ami »", dec and dec["w"]["name"] in t and "Copier dans mes séances" in t and "Ajouter cet ami" in t and "#seance" not in await ev("location.href"), t.replace("\n", " | "))
      await shot("06h-lien-ouvert.png")
      check("planche : le nom de l'exercice est celui de l'app (pas un nom technique), même chez un ami qui ne l'a pas", await ev("cmExN({ id: 'bench_press', name: 'bench_press' })") == await ev("EX.bench_press.name") and await ev("cmExN({ id: 'exo-inconnu', name: 'Mon exercice' })") == "Mon exercice")
      await pg.evaluate("window.__fa = frApply0; frApply0 = () => 'Plus de place pour copier'; 0"); await click("#sheet [data-act=cmLnkCopy]")
      check("point 6 : copie refusée → pas de « ✓ Copiée », le bouton reste", "Copier dans mes séances" in await pg.inner_text("#sheet") and "Copiée dans tes" not in await pg.inner_text("#sheet"))
      fc = await ev("""(()=>{ const s = FR.feed.find(x => (x.kind === 'workout' || x.kind === 'recipe') && !x.mine && !x.cut); if (!s) return 'aucune'; const all = cmCopiedAll(), keep = all[s.id]; delete all[s.id]; cmMineSet(CM_CP, all);
          ACT.frCopy({ dataset: { v: s.id } }); const r = !!cmCopied(s.id); const a2 = cmCopiedAll(); if (keep) a2[s.id] = keep; else delete a2[s.id]; cmMineSet(CM_CP, a2); return r; })()""")
      check("point 6 : même chose au bouton Copier du fil (pas de « ✓ Copiée », rien à prévenir)", fc is False, fc)
      await pg.evaluate("frApply0 = window.__fa; 0")
      nt1 = await ev("Object.keys(program()).length"); await click("#sheet [data-act=cmLnkCopy]")
      check("22 : Copier → dans mes séances, « ✓ Copiée »", await ev("Object.keys(program()).length") == nt1 + 1 and "Copiée" in await pg.inner_text("#sheet"))
      await click("#sheet [data-act=cmLnkAdd]")
      check("22 : « Ajouter cet ami » → Ajouter des amis, code prêt", await ev("S.frPrefill") == code2 and await ev("S.frV") == "add")
      await pg.evaluate("S.frPrefill = ''; S.frV = ''; ACT.tab({dataset:{v:'amis'}})"); await pg.wait_for_timeout(300)
      bad = await pg.evaluate("cmB64e({ v: 1, w: { name: '<img src=x onerror=window.__x=1>', ex: [{ id: 'bench', name: '<b>gras</b>', n: 1, best: { w: 1, r: 1 } }] } })")
      await pg.evaluate(f"location.hash = '#seance={bad}'"); await pg.wait_for_selector("#sheet .cmings", timeout=5000); await pg.wait_for_timeout(300)
      check("22 : un lien piégé s'affiche comme du texte, sans rien lancer", await ev("!window.__x && !document.querySelector('#sheet img[src=x], #sheet .cmings b b')") and "<img" in await pg.inner_text("#sheet"))
      await pg.evaluate("closeSheet(); location.hash = '#seance=AAAAAAAAAAAAAAAAAAAA'"); await pg.wait_for_timeout(900)
      check("22 : un lien abîmé → « Ce lien de séance est abîmé », rien d'ouvert", "abîmé" in await toast() and await pg.locator("#sheet .cmings").count() == 0)
      c8 = await pg.evaluate("cmB64e({ v: 1, c: 'AB12CD34', w: { name: 'Huit', ex: [{ id: 'squat', name: 'Squat', n: 1, best: { r: 5 } }] } })")
      await pg.evaluate(f"location.hash = '#seance={c8}'"); await pg.wait_for_selector("#sheet .cmings", timeout=5000)
      check("point 9 : un code d'ami à 8 caractères est gardé (« Ajouter cet ami »)", await ev("S.cmLnk.code") == "AB12CD34" and "Ajouter cet ami" in await pg.inner_text("#sheet"))
      await pg.evaluate("closeSheet()")
      await pg.evaluate("""(()=>{ const t = __tnow(), ex = []; for (let i = 0; i < 60; i++) ex.push({ id: 'exercice-maison-au-nom-tres-long-numero-' + i + '-'.repeat(60), sets: [{ w: 10, r: 10, done: true }] }); Store.set('w-longue', { name: 'Longue', start: t - 600e3, end: t - 5e3, ex }); S.cmLnkKg = false; openSheet(cmLnkSendSheet); })()""")
      await pg.wait_for_timeout(300); tl = await pg.inner_text("#sheet")
      check("point 12 : séance trop longue → la feuille dit combien d'exercices ne partent pas", "Longue" in tl and "derniers exercices ne partent pas" in tl, tl.replace("\n", " | "))
      await pg.evaluate("closeSheet(); Store.del('w-longue')")
      # mode sombre, 320 et 360 px : la feuille d'envoi, la séance reçue et la rangée d'Explorer tiennent dans l'écran
      for w in (320, 360):
        await pg.set_viewport_size({"width": w, "height": 740}); await pg.evaluate("document.documentElement.classList.add('dark'); S.cmLnkKg = false; openSheet(cmLnkSendSheet)"); await pg.wait_for_timeout(300)
        o1 = await ev("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#sheet *')].every(e => e.getBoundingClientRect().right <= innerWidth + 1)")
        await shot(f"06k-envoyer-{w}-sombre.png"); await pg.evaluate("closeSheet()")
        await pg.evaluate(f"location.hash = '#seance={c8}'"); await pg.wait_for_selector("#sheet .cmings", timeout=5000)
        o2 = await ev("[...document.querySelectorAll('#sheet *')].every(e => e.getBoundingClientRect().right <= innerWidth + 1)"); await shot(f"06l-recue-{w}-sombre.png"); await pg.evaluate("closeSheet(); ACT.tab({dataset:{v:'explore'}})"); await pg.wait_for_timeout(400)
        o3 = await ev("document.documentElement.scrollWidth <= innerWidth && !!document.querySelector('.cmxfr')"); await shot(f"06m-explorer-{w}-sombre.png")
        check(f"{w} px, mode sombre : rien ne dépasse (feuille d'envoi, séance reçue, Explorer)", o1 and o2 and o3, (o1, o2, o3))
      await pg.evaluate("document.documentElement.classList.remove('dark'); ACT.tab({dataset:{v:'amis'}})"); await pg.set_viewport_size({"width": 390, "height": 844}); await pg.wait_for_timeout(300)
      # on remet le compte comme avant ce bloc (la suite compte les séances du jour, les 👏 et les repas)
      await pg.evaluate(f"""(()=>{{ Store.del('w-jambes'); const k = todayKey(), d = day(k), rid = cmCopied('{IR}').rid; d.entries = (d.entries || []).filter(e => !(e.recipeId === rid && e.name === 'Bowl poulet')); Store.set('d-' + k, d);
        const s = frFind('{LW}'); if (s && s.my_reaction === '👏') ACT.frReact({{ dataset: {{ v: '{LW}', e: '👏' }} }}); S.cmInv = false; render(); }})()""")
      await flush(); await pg.evaluate("frRefresh()"); await pg.wait_for_timeout(300); await flush(); SEC[0] = "Amis"

      # O5 : signaler puis bloquer un ami d'ami qui commente (le commentaire disparaît tout de suite, une copie reste au serveur)
      rpc("sam", "fr_request", {"p_user": U["lucas"]}); rpc("lucas", "fr_answer", {"p_from": U["sam"], "p_ok": True})
      jid = await ev(f"(FR.feed.find(s => s.owner === '{U['lucas']}' && s.title === 'Jambes') || {{}}).id")
      C5 = "c5000000-0000-4000-8000-000000000005"
      rpc("sam", "fr_comment", {"p_id": C5, "p_share": jid, "p_parent": None, "p_body": "commentaire déplacé"})
      await pg.evaluate(f"ACT.frComments({{ dataset: {{ v: '{jid}' }} }})")
      await pg.wait_for_function("(document.querySelector('#sheet') || {}).innerText && document.querySelector('#sheet').innerText.includes('commentaire déplacé')", timeout=10000)
      await click(f"#sheet [data-act=frModOpen][data-k='c{C5}']"); await click("#sheet [data-act=frModRep]"); await click("#sheet [data-act=frModRep]")
      t = await pg.inner_text("#sheet")
      check("commentaire d'un ami d'ami : Signaler → caché tout de suite, « Bloquer aussi Sam ? »", "Bloquer aussi Sam" in t and "commentaire déplacé" not in t, t[:500].replace("\n", " | "))
      await shot("06c-signaler-commentaire.png"); await flush()
      check("… le signalement porte bien le commentaire (et son auteur)", sql(f"select count(*)::int n from public.fr_reports where reporter = '{ME}' and comment_id = '{C5}' and target_user = '{U['sam']}'") == [{"n": 1}])
      await click("#sheet [data-act=frModBl]"); await click("#sheet [data-act=frModBl]"); await flush()
      check("… puis Bloquer Sam (pas un ami) : bloqué au serveur", sql(f"select count(*)::int n from public.fr_blocks where blocker = '{ME}' and blocked = '{U['sam']}'") == [{"n": 1}])
      await pg.evaluate("closeSheet()")
      # O5 : bloquer une demande reçue
      rpc("lea", "fr_request", {"p_user": ME}); await flush(); await pg.evaluate("render()"); await pg.wait_for_timeout(300)
      await click(f"[data-act=frModOpen][data-k='q{U['lea']}']")
      check("demande reçue : ⋯ → Signaler et Bloquer", await pg.locator(f"[data-act=frModBl][data-u='{U['lea']}']").count() == 1 and await pg.locator(f"[data-act=frModRep][data-u='{U['lea']}']").count() == 1)
      await click(f"[data-act=frModBl][data-u='{U['lea']}']"); await click(f"[data-act=frModBl][data-u='{U['lea']}']"); await flush()
      check("… Bloquer : la demande disparaît, Léa est bloquée", sql(f"select count(*)::int n from public.fr_links where requester = '{U['lea']}'") == [{"n": 0}] and sql(f"select count(*)::int n from public.fr_blocks where blocker = '{ME}' and blocked = '{U['lea']}'") == [{"n": 1}] and "Léa" not in await app())
      # la semaine de chacun en images (lot 3) : gardée sur la page de l'ami
      await click(".cmpost:has-text('Jambes') [data-act=cmUser]")
      check("page de Lucas : sa semaine en images, sa séance avec ses muscles", await pg.locator(".cmtw").count() == 1 and await pg.locator(".cmtw ellipse.prim, .cmtw path.prim").count() >= 2)
      check("lettre du jour dans le coin", len(await pg.locator(".cmtw i").first.inner_text()) == 1)
      await click(".cmtw[data-act=frComments]"); check("toucher une case → la publication et ses commentaires", await pg.locator("#sheet .sheet").count() == 1); await pg.evaluate("closeSheet()")
      await click("[data-act=cmUserBack]")
      await click("[data-act=cmFeed]"); check("Toutes leurs publications › → le fil complet (Jambes, Bowl poulet)", "Jambes" in await app() and "Bowl poulet" in await app())
      await click(".fr-head [data-act=frGo][data-v=add]"); check("👤＋ du fil → « Ajouter des amis »", "Ajouter des amis" in await app())
      await pg.evaluate("ACT.tab({dataset:{v:'amis'}})"); await pg.wait_for_timeout(300)
      await click("[data-act=cmFeedX]"); check("‹ → retour au fil des amis", await pg.locator(".cmpost").count() == 2)
      await click("[data-act=cmInv]"); check("＋ Inviter un ami → la carte du code", await pg.locator(".cminv .cmcode").count() == 1)

      # ===================== mes jours (pour le classement et les défis) =====================
      SEC[0] = "Mes jours"
      # O3 : rien ne part avant le choix « Participer au classement et aux défis » (éteint au départ)
      await pg.evaluate("cmSyncDays()"); await flush(); await pg.wait_for_timeout(600)
      check("choix éteint au départ : aucun jour envoyé", sql(f"select count(*)::int n from public.fr_days where user_id = '{ME}'") == [{"n": 0}])
      await click("[data-act=cmTab][data-v=classement]")
      check("Classement sans le choix : la carte « Participer au classement et aux défis », avec ce que les amis verront", await pg.locator(".cmjoin").count() == 1 and "même « Moi seul »" in await pg.inner_text(".cmjoin"))
      await shot("06a-participer.png")
      await click("[data-act=cmJoin]"); await flush()
      check("« Participer » : le choix arrive au serveur", sql(f"select prefs->>'board' b from public.fr_profiles where user_id = '{ME}'") == [{"b": "true"}])
      await click("[data-act=cmTab][data-v=amis]")
      await pg.evaluate("cmSyncDays()"); await pg.wait_for_timeout(600)
      loc = {d["day"]: d for d in await ev("cmDays()")}
      srv = {r["day"]: r for r in sql(f"select to_char(day, 'YYYY-MM-DD') as day, seances, noted from public.fr_days where user_id = '{ME}'")}
      same = all(srv.get(k, {"seances": 0, "noted": False})["seances"] == v["seances"] and srv.get(k, {"noted": False})["noted"] == v["noted"] for k, v in loc.items())
      check("14 derniers jours envoyés, identiques à l'appareil (séance Moi seul comptée)", same and srv.get(today(), {}).get("seances", 0) >= 1 and srv.get(today(), {}).get("noted") is True, {k: (v["seances"], v["noted"]) for k, v in loc.items() if v["seances"] or v["noted"]})
      cols = sql("select column_name from information_schema.columns where table_schema = 'public' and table_name = 'fr_days' order by 1")
      check("ce qui part : jour, nombre de séances, repas notés oui/non (pas de nom, pas de calories)", [c["column_name"] for c in cols] == ["day", "noted", "seances", "updated_at", "user_id"], cols)
      await pg.evaluate("Store.del('w-cmtest')")
      await pg.evaluate("cmSyncDays()"); await pg.wait_for_timeout(600)
      n0 = (srv.get(today(), {}).get("seances", 0)); n1 = (sql(f"select seances from public.fr_days where user_id = '{ME}' and day = '{today()}'") or [{"seances": 0}])[0]["seances"]
      check("séance supprimée → le jour est renvoyé avec une séance de moins", n1 == n0 - 1, (n0, n1))
      await pg.evaluate("""(()=>{ const t = __tnow(); Store.set('w-cmtest', { name: 'Pecs', start: t - 660e3, end: t - 30e3, ex: [{ id: 'bench', sets: [{ w: 80, r: 8, done: true }] }] }); })()""")
      await pg.evaluate("cmSyncDays()"); await pg.wait_for_timeout(600)
      # lot D : une séance compte à partir de 10 minutes (avant : 15) ; une séance de 5 minutes ne compte pas
      nA = await ev("cmDays().find(d => d.day === todayKey()).seances")
      await pg.evaluate("""(()=>{ const t = __tnow(); Store.set('w-cmshort', { name: 'Court', start: t - 300e3, end: t - 20e3, ex: [{ id: 'bench', sets: [{ w: 60, r: 8, done: true }] }] }); })()""")
      nB = await ev("cmDays().find(d => d.day === todayKey()).seances")
      await pg.evaluate("Store.del('w-cmshort')")
      check("séance de 5 minutes : ne compte pas ; séance de 10 min 30 : compte", nB == nA and nA >= 1, (nA, nB))

      # ===================== classement =====================
      SEC[0] = "Classement"
      mon = monday()
      for n in ["malik", "tom"]: rpc(n, "fr_request", {"p_user": ME}); rpc("alex", "fr_answer", {"p_from": U[n], "p_ok": True})
      rpc("malik", "fr_day_set", {"p_days": [{"day": today(), "seances": 2, "noted": False}]}); rpc("tom", "fr_day_set", {"p_days": [{"day": today(), "seances": 0, "noted": False}]})
      await flush()
      rpc("lucas", "fr_day_set", {"p_days": [{"day": mon, "seances": 2, "noted": True}, {"day": today(), "seances": 1, "noted": True}] if mon != today() else [{"day": mon, "seances": 3, "noted": True}]})
      rpc("ines", "fr_day_set", {"p_days": [{"day": today(), "seances": 0, "noted": True}]})
      rpc("zoe", "fr_day_set", {"p_days": [{"day": today(), "seances": 9, "noted": True}]})
      await click("[data-act=cmTab][data-v=classement]"); await fresh(); await pg.wait_for_selector(".cmpod", timeout=6000)
      who = ",".join(f"'{U[n]}'" for n in ["alex", "lucas", "ines", "malik", "tom"])
      B = {r["name"]: r for r in sql(f"select p.name, coalesce(sum(d.seances),0)::int s, count(*) filter (where d.noted)::int j from public.fr_profiles p left join public.fr_days d on d.user_id = p.user_id and d.day between '{mon}' and '{mon}'::date + 6 where p.user_id in ({who}) group by p.name")}
      nm = lambda n: "Toi" if n == "Alex" else n
      allpts = "[...document.querySelectorAll('.cmpc')].map(c => [c.querySelector('.cmpn').innerText, +c.querySelector('.cmstep span').innerText.split(' ')[0]]).concat([...document.querySelectorAll('.cmranks .cmrow')].map(r => [r.querySelector('.grow').innerText, +r.lastElementChild.innerText.split(' ')[0]]))"
      pod = await ev("[...document.querySelectorAll('.cmpc')].map(c => ({ n: c.querySelector('.cmpn').innerText, p: +c.querySelector('.cmstep b').innerText }))")
      got = dict(await ev(allpts)); exp = {nm(k): v["s"] + v["j"] for k, v in B.items()}
      check("podium puis liste : moi et mes 4 amis, points = séances + jours notés", got == exp, (got, exp))
      check("la liste sous le podium (4e et 5e)", await pg.locator(".cmranks .cmrow").count() == 2)
      check("podium dans l'ordre 2 · 1 · 3", [c["p"] for c in pod][1] == 1)
      check("Zoé (pas amie) n'est pas dans le classement", "Zoé" not in await app())
      check("« Toi » ressort", await pg.locator(".cmpc.me").count() == 1)
      check("carte du podium foncée (couleur du thème)", await pg.locator(".cmpod.ds-hero").count() == 1 or await pg.evaluate("!(typeof DS !== 'undefined' && DS.on)"))
      await shot("06-classement.png", full=True)
      await pg.evaluate("(()=>{ const p = profile(); p.appMode = 'muscu'; Store.set('profile', p); render(); })()"); await pg.wait_for_timeout(300)
      got2 = dict(await ev(allpts))
      check("Muscu seule : points = séances seulement", got2 == {nm(k): v["s"] for k, v in B.items()}, got2)
      await pg.evaluate("(()=>{ const p = profile(); p.appMode = 'nutri'; Store.set('profile', p); render(); })()"); await pg.wait_for_timeout(300)
      check("Nutrition seule : la règle dit « jours où tu notes tes repas »", "1 point par jour où tu notes tes repas" in await app())
      await pg.evaluate("(()=>{ const p = profile(); p.appMode = 'both'; Store.set('profile', p); render(); })()")

      # ===================== défis =====================
      SEC[0] = "Défis"
      await click("[data-act=cmTab][data-v=defis]"); await fresh()
      check("sans défi : « Un défi à deux » et « Lancer un défi »", "Un défi à deux" in await app() and await pg.locator("[data-act=cmDefiNew]").count() == 1)
      await click("[data-act=cmDefiNew]"); await pg.wait_for_selector("#sheet .sheet", timeout=4000)
      check("feuille : envoyer grisé tant qu'aucun ami n'est choisi", await pg.locator("#sheet [data-act=cmDefiSend]").is_disabled())
      await click(f"#sheet [data-act=cmDSet][data-k=to][data-v='{U['lucas']}']")
      await click("#sheet [data-act=cmDSet][data-k=kind][data-v=jours]"); check("Repas notés : objectifs en jours", "jours notés" in await pg.inner_text("#sheet"))
      await click("#sheet [data-act=cmDSet][data-k=kind][data-v=seances]")
      await click("#sheet [data-act=cmDSet][data-k=target][data-v='8']"); await shot("07-lancer-defi.png")
      await click("#sheet [data-act=cmDefiSend]"); await pg.wait_for_timeout(500)
      row = sql(f"select kind, target, days, status from public.fr_defis where a = '{ME}' and b = '{U['lucas']}'")
      check("défi envoyé : 8 séances en 7 jours, en attente", row == [{"kind": "seances", "target": 8, "days": 7, "status": "pending"}], row)
      check("Lucas reçoit une notification « defi »", sql(f"select count(*)::int n from public.fr_notifs where user_id = '{U['lucas']}' and kind = 'defi'") == [{"n": 1}])
      await fresh(); check("ligne « En attente de sa réponse »", "En attente de sa réponse" in await app())
      did = sql(f"select id from public.fr_defis where a = '{ME}'")[0]["id"]
      rpc("lucas", "fr_defi_answer", {"p_id": did, "p_ok": True}); await fresh()
      txt = await app()
      check("Lucas a dit oui → le défi en grand : « Toi et Lucas », deux Kettles, barre à deux couleurs", "Toi et Lucas" in txt and await pg.locator(".cmdefi .cmkets .pfk").count() == 2 and await pg.locator(".cmbar .a").count() == 1 and await pg.locator(".cmbar .b").count() == 1, txt[:300].replace("\n", " "))
      check("jours restants écrits (« encore 7 jours », 6 autour de minuit : le serveur compte en heure UTC)", re.search(r"encore [67] jours", txt) is not None, txt[:300].replace("\n", " "))
      bar = await ev("[...document.querySelectorAll('.cmbarl span')].map(s => s.innerText)")
      mi = sql(f"select coalesce(sum(seances),0)::int n from public.fr_days where user_id = '{ME}' and day >= (select starts from public.fr_defis where id = '{did}')")[0]["n"]
      hi = sql(f"select coalesce(sum(seances),0)::int n from public.fr_days where user_id = '{U['lucas']}' and day >= (select starts from public.fr_defis where id = '{did}')")[0]["n"]
      check("avancée de chacun (depuis le oui)", bar[0].endswith(str(mi)) and bar[1].endswith(str(hi)) and bar[2] == f"{mi + hi} / 8", (bar, mi, hi))
      await shot("08-defi.png", full=True)
      await click("[data-act=cmCheer]"); t = await toast(); await flush()
      check("Encourager Lucas (entraîné aujourd'hui) → un 👏 sur sa séance", "👏 envoyé à Lucas" in t and sql(f"select emoji from public.fr_reactions where share_id = '{LW}' and user_id = '{ME}'") == [{"emoji": "👏"}], t)
      await click("[data-act=cmCheer]"); check("Encourager encore → « déjà encouragé aujourd'hui »", "déjà encouragé" in await toast())
      did2 = rpc("ines", "fr_defi_new", {"p_to": ME, "p_kind": "jours", "p_target": 5, "p_days": 7})[1]
      did3 = rpc("ines", "fr_defi_new", {"p_to": ME, "p_kind": "seances", "p_target": 4, "p_days": 7})[1]
      await fresh(); txt = await app()
      check("défis reçus d'Inès dans la liste, avec Accepter / Refuser", txt.count("Inès te lance un défi") == 2 and await pg.locator("[data-act=cmDefiOk]").count() == 4)
      await shot("09-defis-liste.png", full=True)
      await click(f"[data-act=cmDefiOk][data-v='{did2}'][data-ok='1']")
      check("accepter → actif sur le serveur, Inès prévenue", sql(f"select status from public.fr_defis where id = '{did2}'") == [{"status": "active"}] and sql(f"select count(*)::int n from public.fr_notifs where user_id = '{U['ines']}' and kind = 'defi_ok'") == [{"n": 1}])
      await click(f"[data-act=cmDefiOk][data-v='{did3}'][data-ok='']")
      vi = [d for d in rpc("ines", "fr_defis")[1] if d["id"] == did3]
      check("refuser : chez Inès il reste « en attente » (le refus n'est jamais annoncé)", vi and vi[0]["status"] == "pending", vi)
      await fresh(); check("refusé : disparu chez moi", did3 not in await pg.evaluate("JSON.stringify(FR.cm.defis)"))
      await click(f"[data-act=cmDefiStop][data-v='{did}']"); check("Arrêter demande une confirmation", "Confirmer" in await app())
      await click(f"[data-act=cmDefiStop][data-v='{did}']")
      check("arrêté sur le serveur", sql(f"select status from public.fr_defis where id = '{did}'") == [{"status": "cancelled"}])
      await fresh()
      # défi « En attente » que j'annule moi-même
      rpc("alex", "fr_defi_new", {"p_to": U["ines"], "p_kind": "seances", "p_target": 6, "p_days": 7}); await fresh()
      pend = sql(f"select id from public.fr_defis where a = '{ME}' and status = 'pending'")[0]["id"]
      await click(f"[data-act=cmDefiStop][data-v='{pend}']"); await click(f"[data-act=cmDefiStop][data-v='{pend}']")
      check("Annuler un défi en attente", sql(f"select status from public.fr_defis where id = '{pend}'") == [{"status": "cancelled"}])
      await pg.evaluate("(()=>{ const p = profile(); p.appMode = 'muscu'; Store.set('profile', p); render(); })()"); await pg.wait_for_timeout(300)
      check("Muscu seule : le défi « jours notés » d'Inès n'est pas montré", "jours notés" not in await app())
      await click("[data-act=cmDefiNew]"); check("Muscu seule : pas de choix « Repas notés » dans la feuille", await pg.locator("#sheet [data-k=kind]").count() == 0 and "séances" in await pg.inner_text("#sheet"))
      await pg.evaluate("closeSheet()"); await pg.evaluate("(()=>{ const p = profile(); p.appMode = 'both'; Store.set('profile', p); render(); })()")

      # ===================== groupes =====================
      SEC[0] = "Groupes"
      # lot E du rangement (31/12) : les groupes, contre le vrai SQL
      async def gre():  # relire le serveur, attendre la réponse, redessiner
        await pg.evaluate("""(async()=>{ FR.cm.t = {}; render(); const w = ms => new Promise(r => setTimeout(r, ms)); await w(100);
          for (let i = 0; i < 40 && Object.values(FR.cm.busy).some(Boolean); i++) await w(100); render(); })()"""); await pg.wait_for_timeout(250)
      await click("[data-act=cmTab][data-v=groupes]"); await pg.wait_for_timeout(600); await pg.evaluate("render()")
      check("Groupes vide : un grand bouton « Créer un groupe »", "Un groupe pour avancer ensemble" in await app() and await pg.locator(".cmhello [data-act=cmGNew]").count() == 1); await shot("10-groupes.png")
      gq = rpc("lucas", "fr_group_new", {"p_name": "Course du dimanche", "p_color": 3, "p_friends": [ME]})
      await gre(); check("invitation reçue : « Lucas t'invite dans Course du dimanche »", "t'invite dans Course du dimanche" in await app(), gq)
      await click("[data-act=cmGAnswer][data-ok='']"); await gre()
      check("refuser : l'invitation disparaît, Lucas n'en sait rien", "Course du dimanche" not in await app() and sql(f"select count(*)::int n from public.fr_gmembers where user_id = '{ME}'") == [{"n": 0}])
      # créer : un nom, une couleur, des amis cochés
      await click(".cmhello [data-act=cmGNew]"); await pg.fill("#cmGName", "La salle du mardi")
      await click("#sheet [data-act=cmGNSet][data-k=color]", 2)
      for nm in ["Lucas", "Malik", "Tom"]: await click(f"#sheet .cmgf:has-text('{nm}')")
      check("feuille : « Créer avec 3 amis », le nom reste après un choix", "Créer avec 3 amis" in await pg.inner_text("#sheet") and await pg.input_value("#cmGName") == "La salle du mardi"); await shot("16-groupe-nouveau.png")
      await click("#sheet [data-act=cmGCreate]"); await pg.wait_for_timeout(600)
      G = (sql(f"select id from public.fr_groups where name = 'La salle du mardi'") or [{}])[0].get("id")
      check("groupe créé, 3 amis invités, page ouverte", G and sql(f"select count(*)::int n from public.fr_gmembers where group_id = '{G}' and role = 'invited'") == [{"n": 3}] and await pg.evaluate("S.cmG") == G)
      check("Lucas prévenu de l'invitation", any(n["kind"] == "g_inv" for n in rpc("lucas", "fr_inbox", {"p_limit": 50})[1]))
      for n in ["lucas", "malik", "tom"]: rpc(n, "fr_group_answer", {"p_group": G, "p_ok": True})
      await gre(); check("groupe vide : « Vous êtes 4. On fait quoi ? », Se retrouver et Lancer un défi", "Vous êtes 4. On fait quoi ?" in await app() and await pg.locator(".cmgact").count() == 2); await shot("17-groupe-vide.png")
      # se retrouver
      await click(".cmgact[data-act=cmGMeetNew]"); await click("#sheet [data-act=cmGMSet][data-k=day]", 2)
      await pg.fill("#cmGSes", "Jambes"); await pg.fill("#cmGPlace", "Salle du centre"); await pg.check("#cmGWeekly")
      check("feuille Se retrouver : « Proposer aux 3 autres », pas de GPS", "Proposer aux 3 autres" in await pg.inner_text("#sheet") and "Pas de position GPS" in await pg.inner_text("#sheet")); await shot("18-groupe-retrouver.png")
      await click("#sheet [data-act=cmGMeetSend]"); await pg.wait_for_timeout(600)
      M = (sql(f"select id, day::text d, weekly from public.fr_gmeets where group_id = '{G}'") or [{}])[0]
      check("rendez-vous enregistré (jour choisi, chaque semaine)", M.get("d") == today(2) and M.get("weekly") is True, M)
      rpc("lucas", "fr_group_rsvp", {"p_meet": M["id"], "p_answer": "yes"}); rpc("tom", "fr_group_rsvp", {"p_meet": M["id"], "p_answer": "maybe"}); await gre()
      check("carte du rendez-vous : « 2 viennent · 1 peut-être »", "2 viennent" in await app() and "1 peut-être" in await app(), await app())
      await click("[data-act=cmGRsvp][data-v=maybe]"); await click("[data-act=cmGRsvp][data-v=yes]"); await pg.wait_for_timeout(300)
      check("Je viens / Peut-être / Non : ma réponse arrive au serveur", sql(f"select answer from public.fr_grsvp where meet_id = '{M['id']}' and user_id = '{ME}'") == [{"answer": "yes"}])
      await click("[data-act=cmGMeetAll]"); check("Qui vient ? : chacun et sa réponse", "peut-être" in await app() and "pas encore répondu" in await app()); await shot("19-groupe-rdv.png")
      await click("[data-act=cmGMeetAll]")
      # lancer un défi
      await click(".cmgmore [data-act=cmGDefiNew]"); check("cinq défis prêts (sans « plus gros progrès » pour l'instant) et « Créer le mien »", await pg.locator("#sheet .cmgact").count() == 4 and "Créer le mien" in await pg.inner_text("#sheet")); await shot("20-groupe-defis.png")
      await click("#sheet .cmgact[data-v=ensemble]"); check("12 séances proposées à 4", await pg.inner_text("#sheet .cmgtgr b") == "12")
      await click("#sheet [data-act=cmGDSet][data-k=target]", 1); await click("#sheet [data-act=cmGDSet][data-k=target]", 0)
      await click("#sheet [data-act=cmGDSet][data-k=days]", 1); check("2 semaines : le but double", await pg.inner_text("#sheet .cmgtgr b") == "24")
      await click("#sheet [data-act=cmGDSet][data-k=days]", 0); await click("#sheet [data-act=cmGDSet][data-k=kind]", 1); await click("#sheet [data-act=cmGDSet][data-k=kind]", 0)
      await click("#sheet [data-act=cmGDSet][data-k=starts]", 1); await click("#sheet [data-act=cmGDSet][data-k=starts]", 0); await shot("21-groupe-defi-reglages.png")
      await click("#sheet [data-act=cmGDefiSend]"); await pg.wait_for_timeout(600)
      DF = (sql(f"select id, kind, target, days from public.fr_gdefis where group_id = '{G}'") or [{}])[0]
      check("défi proposé : 12 séances ensemble, 1 semaine", DF.get("kind") == "ensemble" and DF.get("target") == 12 and DF.get("days") == 7, DF)
      rpc("lucas", "fr_group_defi_in", {"p_defi": DF["id"], "p_ok": True}); rpc("lucas", "fr_day_set", {"p_days": [{"day": today(), "seances": 2, "noted": False}]}); await gre()
      check("le défi : « 1 sur 12 » (une séance par jour au plus), Malik et Tom pas comptés", "sur 12" in await app() and await pg.locator(".cmgbar").count() == 2, await app()); await shot("22-groupe-defi.png")
      await click("[data-act=cmGDefiMenu]"); check("⋯ du défi : ce qui compte (10 minutes)", "au moins 10 minutes" in await app())
      await click("[data-act=cmGDefiIn][data-ok='']"); await pg.wait_for_timeout(300)
      check("sortir du défi : on reste dans le groupe, « Finalement, je suis partant » possible", "Finalement, je suis partant" in await app() and sql(f"select ok from public.fr_gdefi_in where defi_id = '{DF['id']}' and user_id = '{ME}'") == [{"ok": False}])
      await click(".cmgask [data-act=cmGDefiIn][data-ok='1']"); await click("[data-act=cmGDefiMenu]"); await click("[data-act=cmGDefiStop]"); check("arrêter demande une confirmation", "Confirmer" in await app())
      await click("[data-act=cmGDefiStop]"); await pg.wait_for_timeout(400)
      check("responsable : arrêter le défi pour tout le monde", sql(f"select status from public.fr_gdefis where id = '{DF['id']}'") == [{"status": "stopped"}])
      D2 = rpc("alex", "fr_group_defi_new", {"p_group": G, "p_kind": "ensemble", "p_target": 12, "p_days": 7, "p_starts": today()})[1]
      sql(f"update public.fr_gdefis set starts = current_date - 7 where id = '{D2}'"); await gre()
      check("défi manqué : « tout près », on propose plus facile sans punir", "tout près" in await app() and "Essayer avec 10" in await app()); await shot("23-groupe-defi-fini.png")
      await click("[data-act=cmGDefiAgain]"); check("« Essayer avec 10 » ouvre le défi prêt à 10", await pg.inner_text("#sheet .cmgtgr b") == "10"); await pg.evaluate("closeSheet()")
      # phrases toutes prêtes
      await click("[data-act=cmGSay][data-v='1']"); await pg.wait_for_timeout(300)
      check("une phrase en un toucher (« J'arrive »), le groupe est prévenu", sql(f"select k from public.fr_gsays where group_id = '{G}'") == [{"k": 1}] and any(n["kind"] == "g_say" for n in rpc("lucas", "fr_inbox", {"p_limit": 50})[1]))
      # les trois points
      await click("[data-act=cmGSub][data-v=menu]"); mt = await app(); check("⋯ : membres, notifications, ce que le groupe voit, inviter, nom et couleur, signaler, quitter, supprimer",
        all(t in mt for t in ["Membres", "Notifications", "Ce que le groupe voit de moi", "Inviter quelqu'un", "Nom et couleur", "Signaler le groupe", "Quitter le groupe", "Supprimer le groupe"])); await shot("24-groupe-menu.png")
      await click("[data-act=cmGSub][data-v=voit]"); check("ce que le groupe voit : jamais poids, calories, photos", "Ton poids, tes mensurations, tes photos" in await app()); await click("[data-act=cmGSub]")
      await click("[data-act=cmGSub][data-v=notif]"); await click("[data-act=cmGMute][data-v=soir]")
      try: await pg.wait_for_function("document.getElementById('app').innerText.includes('Coupées')", timeout=5000)
      except Exception: pass
      check("couper ce soir (le groupe ne le sait pas)", "Coupées" in await app() and sql(f"select mute_until is not null m from public.fr_gmembers where group_id = '{G}' and user_id = '{ME}'") == [{"m": True}]); await shot("25-groupe-notif.png")
      for v in ["on", "sem", "on", "tjs", "on"]: await click(f"[data-act=cmGMute][data-v={v}]"); await pg.wait_for_timeout(250)
      check("remettre les notifications", sql(f"select mute_until from public.fr_gmembers where group_id = '{G}' and user_id = '{ME}'") == [{"mute_until": None}])
      await click("[data-act=cmGSub]"); await click("[data-act=cmGSub][data-v=edit]"); await click("[data-act=cmGECol]", 4); await pg.fill("#cmGEName", "Les lève-tôt"); await click("[data-act=cmGESave]"); await pg.wait_for_timeout(300)
      check("nom et couleur", sql(f"select name, color from public.fr_groups where id = '{G}'") == [{"name": "Les lève-tôt", "color": 4}])
      # inviter : QR, lien de 7 jours, code
      await click("[data-act=cmGInvite]"); await pg.wait_for_timeout(500); code = (await pg.inner_text("#sheet .cmgcode")).strip()
      check("inviter : QR code, code de 6 lettres, « Le lien marche 7 jours »", await pg.locator("#sheet .fr-qrbox svg").count() == 1 and re.fullmatch(r"[A-HJ-NP-Z]{6}", code) and "marche 7 jours" in await pg.inner_text("#sheet"), code); await shot("26-groupe-inviter.png")
      await click("#sheet [data-act=cmGSend]"); sh = await ev("window.__shared || null"); check("Envoyer un lien : …#groupe=CODE", sh and f"#groupe={code}" in sh.get("text", ""), sh)
      await click("#sheet [data-act=cmGNewCode]"); await click("#sheet [data-act=cmGNewCode]"); await pg.wait_for_timeout(400); code2 = (await pg.inner_text("#sheet .cmgcode")).strip()
      check("changer le lien : l'ancien ne marche plus", code2 != code and rpc("zoe", "fr_group_peek", {"p_code": code})[1] in (None, b""), (code, code2, rpc("zoe", "fr_group_peek", {"p_code": code})))
      await click("#sheet .chip:has-text('Inès')"); await pg.wait_for_timeout(300); await pg.evaluate("closeSheet()")
      check("Zoé (pas amie) entre avec le code", ok(rpc("zoe", "fr_group_join", {"p_code": code2})))
      # membres
      await click("[data-act=cmGSub][data-v=members]"); await gre()
      check("membres : Inès en attente, Zoé dedans", "en attente" in (await app()).lower() and "Zoé" in await app(), (await app())[:300] + str(sql(f"select user_id, role from public.fr_gmembers where group_id = '{G}'"))); await shot("27-groupe-membres.png")
      await click(".cmgpage [data-act=cmGInvite]"); await pg.evaluate("closeSheet()")
      await click(".cmrow:has-text('Inès') [data-act=cmGKick]"); await pg.wait_for_timeout(300)
      check("annuler une invitation", sql(f"select count(*)::int n from public.fr_gmembers where group_id = '{G}' and user_id = '{U['ines']}'") == [{"n": 0}])
      await click(".cmgbtn[data-act=cmGMember]:has-text('Tom')"); await click("#sheet [data-act=cmGAdmin]"); await click("#sheet [data-act=cmGAdmin]"); await pg.wait_for_timeout(300)
      check("en faire un responsable", sql(f"select role from public.fr_gmembers where group_id = '{G}' and user_id = '{U['tom']}'") == [{"role": "admin"}])
      await click(".cmgbtn[data-act=cmGMember]:has-text('Malik')"); await click("#sheet [data-act=cmGKick]"); check("retirer demande une confirmation", "Confirmer" in await pg.inner_text("#sheet"))
      await click("#sheet [data-act=cmGKick]"); await pg.wait_for_timeout(300)
      check("retirer du groupe (ses jours restent)", sql(f"select count(*)::int n from public.fr_gmembers where group_id = '{G}' and user_id = '{U['malik']}'") == [{"n": 0}])
      await click(".cmgbtn[data-act=cmGMember]:has-text('Zoé')"); await shot("28-groupe-membre.png"); await click("#sheet [data-act=cmGBlock]"); await click("#sheet [data-act=cmGBlock]"); await flush()
      check("signaler et bloquer un membre", sql(f"select count(*)::int n from public.fr_blocks where blocker = '{ME}' and blocked = '{U['zoe']}'") == [{"n": 1}] and sql(f"select count(*)::int n from public.fr_reports where target_user = '{U['zoe']}'") == [{"n": 1}])
      await click(".cmgbtn[data-act=cmGMember]:has-text('Lucas')"); await click("#sheet [data-act=cmGUser]"); check("voir la page d'un ami depuis le groupe", "Lucas" in await app() and await pg.evaluate("S.cmU") == U["lucas"])
      await click("[data-act=cmUserBack]"); check("retour : le groupe", await pg.evaluate("S.cmG") == G)
      await click("[data-act=cmGSub]"); await click("[data-act=cmGReport]"); await click("[data-act=cmGReport]"); await flush()
      check("signaler le groupe", sql(f"select count(*)::int n from public.fr_reports where reason = 'groupe {G}'") == [{"n": 1}])
      # 320 et 360 px : rien ne dépasse
      for w in [320, 360]:
        await pg.set_viewport_size({"width": w, "height": 740}); await click("[data-act=cmGSub]"); await pg.wait_for_timeout(300)
        check(f"{w} px : rien ne dépasse sur la page du groupe", await ev("document.documentElement.scrollWidth") <= w, await ev("document.documentElement.scrollWidth")); await shot(f"29-groupe-{w}.png", full=True)
        await click("[data-act=cmGSub][data-v=menu]")
      await pg.set_viewport_size({"width": 390, "height": 844})
      await pg.evaluate("document.documentElement.classList.add('dark')"); await click("[data-act=cmGSub]"); await shot("30-groupe-sombre.png", full=True); await pg.evaluate("document.documentElement.classList.remove('dark')")
      await click("[data-act=cmGSub][data-v=menu]")
      # supprimer
      await click("[data-act=cmGDel]"); check("supprimer : ce qui est perdu, personne ne perd ses séances", "Personne ne perd ses séances" in await pg.inner_text("#sheet")); await shot("31-groupe-supprimer.png")
      days0 = sql("select count(*)::int n from public.fr_days")[0]["n"]
      await click("#sheet [data-act=closeSheet]"); check("« Garder le groupe » ferme sans rien supprimer", await pg.locator("#sheet [data-act=cmGDelGo]").count() == 0 and sql(f"select count(*)::int n from public.fr_groups where id = '{G}'") == [{"n": 1}])
      await click("[data-act=cmGDel]"); await click("#sheet [data-act=cmGDelGo]"); await pg.wait_for_timeout(500)
      check("supprimé pour tout le monde, aucune séance effacée", sql(f"select count(*)::int n from public.fr_groups where id = '{G}'") == [{"n": 0}] and sql("select count(*)::int n from public.fr_days")[0]["n"] == days0 and await pg.evaluate("S.cmG") is None)
      # rejoindre avec un code ; quitter
      GB = rpc("tom", "fr_group_new", {"p_name": "Le bureau", "p_color": 1, "p_friends": []})[1]; cb = rpc("tom", "fr_group_code", {"p_group": GB})[1]["code"]
      await click("#app details.cmenter summary"); await pg.fill("#cmGCode", cb.lower()); await click("[data-act=cmGCodeGo]"); await pg.wait_for_timeout(700); await pg.evaluate("render()")
      check("avant d'entrer : qui invite, ce qu'ils verront et ne verront jamais", "Tom t'invite dans" in await app() and "Ton poids, tes calories, tes photos" in await app()); await shot("32-groupe-rejoindre.png")
      await click("[data-act=cmGJoinX]"); await click("#app details.cmenter summary"); await pg.fill("#cmGCode", cb); await click("[data-act=cmGCodeGo]"); await pg.wait_for_timeout(700); await pg.evaluate("render()")
      await click("[data-act=cmGJoin]"); await pg.wait_for_timeout(500)
      check("rejoindre : la page du groupe s'ouvre", await pg.evaluate("S.cmG") == GB and sql(f"select role from public.fr_gmembers where group_id = '{GB}' and user_id = '{ME}'") == [{"role": "member"}])
      await click("[data-act=cmGSub][data-v=menu]"); await click("[data-act=cmGLeave]"); check("quitter : « Seul Tom le saura »", "Seul Tom le saura" in await pg.inner_text("#sheet")); await shot("33-groupe-quitter.png")
      await click("#sheet [data-act=cmGLeaveGo]"); await pg.wait_for_timeout(500)
      check("quitté : plus dans le groupe", sql(f"select count(*)::int n from public.fr_gmembers where group_id = '{GB}' and user_id = '{ME}'") == [{"n": 0}])
      GS = rpc("alex", "fr_group_new", {"p_name": "Solo", "p_color": 0, "p_friends": [U["lucas"]]})[1]; rpc("lucas", "fr_group_answer", {"p_group": GS, "p_ok": True}); await gre()
      await click(f"[data-act=cmGOpen][data-v='{GS}']"); await click("[data-act=cmGSub][data-v=menu]"); await click("[data-act=cmGLeave]"); await click("#sheet [data-act=cmGNextAsk]")
      check("dernier responsable : « Qui prend la suite ? »", "Qui prend la suite ?" in await pg.inner_text("#sheet")); await click("#sheet [data-act=cmGNextSet]"); await shot("34-groupe-suite.png")
      await click("#sheet [data-act=cmGLeaveGo]"); await pg.wait_for_timeout(500)
      check("Lucas prend la suite", sql(f"select role from public.fr_gmembers where group_id = '{GS}' and user_id = '{U['lucas']}'") == [{"role": "admin"}])
      check("Inès (pas membre) ne lit rien du groupe", not ok(rpc("ines", "fr_group_get", {"p_group": GS})) and shut(asq("ines", "select * from public.fr_groups")))
      check("visiteur : groupes refusés", not ok(http("POST", "/rest/v1/rpc/fr_groups_mine", {})))
      await pg.evaluate("(()=>{ const p = profile(); p.appMode = 'nutri'; Store.set('profile', p); render(); })()")
      GN = rpc("alex", "fr_group_new", {"p_name": "Repas", "p_color": 1, "p_friends": []})[1]; await gre(); await click(f"[data-act=cmGOpen][data-v='{GN}']"); await click(".cmgact[data-act=cmGDefiNew]")
      check("Nutrition seule : seul « Noter ses repas » est proposé", [x.strip() for x in await pg.locator("#sheet .cmgact b").all_inner_texts()] == ["Noter ses repas 5 jours"])
      await pg.evaluate("closeSheet()"); await pg.evaluate("(()=>{ const p = profile(); p.appMode = 'both'; Store.set('profile', p); render(); })()"); await click("[data-act=cmGBack]")
      check("‹ : retour à la liste des groupes", await pg.evaluate("S.cmG") is None and "Repas" in await app()); await shot("35-groupes-liste.png")
      await click(f"[data-act=cmGOpen][data-v='{GN}']"); await click("[data-act=cmGBack]")

      # ===================== « On a mangé pareil » (lot D, maquettes 13 à 15 du 3e tour) =====================
      SEC[0] = "Mangé pareil"
      await pg.evaluate("""(()=>{ S.day = todayKey(); updDay(d => { d.entries = d.entries.map(e => e.n ? e : makeEntry({ name: e.name, per100: { kcal: 130, p: 2.7, c: 28, f: 0.3, fib: 0, sugar: 0, satfat: 0, salt: 0 } }, e.g, '')); d.entries.forEach(e => { if (e.name === 'Riz') e.t = 0; }); }); /* le « Riz » d'essai du début, sans valeurs */
        updDay(d => d.entries.push(Object.assign(makeEntry({ name: 'Curry de pois chiches', per100: { kcal: 148, p: 6.2, c: 19, f: 4.8, fib: 0, sugar: 0, satfat: 0, salt: 0 } }, 350, 'Dîner'), { id: 'mpcurry' })));
        ACT.tab({ dataset: { v: 'today' } }); })()"""); await pg.wait_for_timeout(500)
      check("13 : juste après avoir noté le plat, « Quelqu'un a mangé pareil ? » sous le plat, avec des amis à toucher",
        await pg.locator("#app .mpcard").count() == 1 and await pg.locator("#app .mpcard .mpav").count() >= 3, await pg.locator("#app .mpcard").count())
      check("13 : pas de bouton « Envoyer » tant que personne n'est choisi", await pg.locator("#app .mpcard [data-act=mpSendCard]").count() == 0)
      await pg.locator("#app .mpcard .mpav:has-text('Lucas')").click(); await pg.wait_for_timeout(300)
      check("13 : Lucas coché → « Envoyer à Lucas »", "Envoyer à Lucas" in await pg.locator("#app .mpcard").inner_text())
      await shot("36-mange-pareil-carte.png")
      await click("#app [data-act=mpSendCard]"); await flush()
      row = sql(f"select to_u, g::int g, meal, dish->>'name' n, status from public.fr_meals where from_u = '{ME}'")
      check("13 : envoyé : Lucas reçoit le curry, 350 g, au dîner (en attente de son oui)", row == [{"to_u": U["lucas"], "g": 350, "meal": 3, "n": "Curry de pois chiches", "status": "wait"}], row)
      check("13 : la carte disparaît après l'envoi", await pg.locator("#app .mpcard").count() == 0, await ev("(() => { const r = mpRecent(S.day); return [r && r.name, frFriends().map(frName)]; })()"))
      # 15 puis 14 : depuis le plat dans le journal, « À table ! » avec la quantité de chacun
      await pg.evaluate("ACT.editEntry({ dataset: { v: 'mpcurry' } })"); await pg.wait_for_timeout(300)
      check("15 : dans la fiche du plat, « Quelqu'un a mangé pareil »", await pg.locator("#sheet [data-act=mpOpen]").count() == 1)
      await click("#sheet [data-act=mpOpen]")
      check("14 : « À table ! » et « Qui mange avec toi ? »", "À table !" in await pg.inner_text("#sheet") and "Qui mange avec toi ?" in await pg.inner_text("#sheet"))
      await pg.locator("#sheet .mpav:has-text('Inès')").click(); await pg.wait_for_timeout(200)
      await pg.locator("#sheet .mpav:has-text('Malik')").click(); await pg.wait_for_timeout(200)
      await pg.fill(f"#sheet [data-mpg='{U['ines']}']", "300"); await pg.fill(f"#sheet [data-mpg='{U['malik']}']", "420")
      sh = await pg.inner_text("#sheet")
      check("14 : Toi, Inès, Malik avec leur quantité ; « Noter pour nous trois » ; « … n'auront plus qu'à dire oui »", "Noter pour nous trois" in sh and "plus qu'à dire oui" in sh and await pg.input_value("#mpMe") == "350", sh[-200:])
      await shot("37-a-table.png")
      await click("#sheet [data-act=mpTableGo]"); await flush()
      rows = sql(f"select to_u, g::int g from public.fr_meals where from_u = '{ME}' and to_u <> '{U['lucas']}' order by g")
      check("14 : Inès 300 g et Malik 420 g reçoivent l'invitation", rows == [{"to_u": U["ines"], "g": 300}, {"to_u": U["malik"], "g": 420}], rows)
      # côté de celui qui reçoit : Lucas invite Alex
      rpc("lucas", "fr_meal_send", {"p_id": "d1000000-0000-4000-8000-000000000001", "p_day": today(), "p_meal": 1, "p_dish": {"name": "Bowl poulet", "per100": {"kcal": 160, "p": 14, "c": 15, "f": 4}}, "p_to": [{"u": ME, "g": 380}]})
      n0 = await ev("(day(todayKey()).entries || []).length")
      await pg.evaluate("mpLoad(true)"); await pg.wait_for_timeout(800); await pg.evaluate("render()"); await pg.wait_for_timeout(300)
      check("invitation reçue : « Lucas a noté un repas avec toi » en haut du journal", "Lucas" in await pg.locator("#app .mpinvc").inner_text() if await pg.locator("#app .mpinvc").count() else False)
      await click("#app .mpinvc"); await pg.wait_for_timeout(400)
      check("l'invitation : le plat, le moment, la quantité ; rien sans mon oui", "Bowl poulet" in await pg.inner_text("#sheet") and "380 g" in await pg.inner_text("#sheet") and await ev("(day(todayKey()).entries || []).length") == n0)
      await shot("38-invitation-repas.png")
      await click("#sheet [data-act=mpYes]"); await flush()
      e = await ev("(day(todayKey()).entries || []).find(x => x.name === 'Bowl poulet')")
      check("« Ajouter à mon journal » : 380 g au déjeuner, 608 kcal", e and e["g"] == 380 and e["meal"] == "Déjeuner" and round(e["n"]["kcal"]) == 608, e)
      check("la réponse arrive au serveur (oui)", sql("select status from public.fr_meals where to_u = '" + ME + "'") == [{"status": "yes"}])
      rpc("ines", "fr_meal_send", {"p_id": "d1000000-0000-4000-8000-000000000002", "p_day": today(), "p_meal": 3, "p_dish": {"name": "Pizza", "per100": {"kcal": 260, "p": 11, "c": 32, "f": 9}}, "p_to": [{"u": ME, "g": 250}]})
      await pg.evaluate("mpLoad(true)"); await pg.wait_for_timeout(800)
      await click("#sheet [data-act=mpNo]"); await flush()
      check("« Non merci » : rien dans mon journal, réponse « non » au serveur", await ev("!(day(todayKey()).entries || []).some(x => x.name === 'Pizza')")
        and sql("select status from public.fr_meals where from_u = '" + U["ines"] + "'") == [{"status": "no"}])
      await pg.evaluate("closeSheet(); ACT.tab({ dataset: { v: 'amis' } })"); await pg.wait_for_timeout(400)

      # ===================== page d'un ami =====================
      SEC[0] = "Page d'un ami"
      await click("[data-act=cmTab][data-v=amis]"); await click(".cmfr:has-text('Lucas') [data-act=cmUser]"); await pg.wait_for_timeout(800); await pg.evaluate("render()"); await pg.wait_for_timeout(300)
      txt = await app()
      check("deux blasons face à face, « Toi » et « Lucas »", await pg.locator(".cmvs .rgb").count() == 2 and "Toi" in txt and "Lucas" in txt and await pg.locator(".cmvs .rgb.shade").count() == 2)
      cmp = await ev("[...document.querySelectorAll('.cmcmp:not(.cmcmph)')].map(r => [...r.children].map(c => c.innerText))")
      ses = next((r for r in cmp if r[0] == "Séances ce mois-ci"), None)
      ms = sql(f"select coalesce(sum(seances),0)::int n from public.fr_days where user_id = '{ME}' and day >= '{today()[:8]}01'")[0]["n"]
      hs = sql(f"select coalesce(sum(seances),0)::int n from public.fr_days where user_id = '{U['lucas']}' and day >= '{today()[:8]}01'")[0]["n"]
      check("comparaison : séances ce mois-ci, mes chiffres et les siens", ses == ["Séances ce mois-ci", str(ms), str(hs)], (ses, ms, hs))
      check("comparaison : jours notés ce mois-ci", any(r[0] == "Jours notés ce mois-ci" for r in cmp))
      check("rien de Zoé, d'Inès ou de Karim sur la page de Lucas", not any(n in txt for n in ["Zoé", "Inès", "Karim"]))
      await shot("11-page-ami.png", full=True)
      await click(".cmacts [data-act=cmDefiNew]"); check("Le défier → feuille avec Lucas déjà choisi", await pg.locator(f"#sheet .chip.on[data-v='{U['lucas']}']").count() == 1); await pg.evaluate("closeSheet()")
      nb0 = sql(f"select count(*)::int n from public.fr_reactions where share_id = '{LW}' and user_id = '{ME}'")[0]["n"]
      await click(".cmclapbig"); await flush(); check("👏 Bravo sur la page de Lucas (allume ou éteint)", sql(f"select count(*)::int n from public.fr_reactions where share_id = '{LW}' and user_id = '{ME}'") == [{"n": 1 - nb0}])
      await click("[data-act=frUserMenu]"); await pg.wait_for_selector("#sheet .sheet", timeout=4000)
      t = await pg.inner_text("#sheet"); check("menu ⋯ : Retirer, Bloquer, Signaler", "Retirer de mes amis" in t and "Bloquer" in t and "Signaler" in t); await shot("12-menu-ami.png")
      await click("#sheet [data-act=frReport]"); await click("#sheet [data-act=frReport]"); await flush()
      check("Signaler → enregistré sur le serveur", sql(f"select count(*)::int n from public.fr_reports where reporter = '{ME}' and target_user = '{U['lucas']}'") == [{"n": 1}])
      await pg.evaluate("closeSheet()")
      await click("[data-act=frUser]"); check("Ses publications › → sa page de publications", await pg.evaluate("S.tab") == "friends" and "Jambes" in await app())
      await pg.evaluate("ACT.tab({dataset:{v:'amis'}})"); await pg.wait_for_timeout(300)
      if await pg.locator("[data-act=cmUserBack]").count(): await click("[data-act=cmUserBack]")
      check("‹ retour → la liste des amis", await pg.locator(".cmfr").count() == 4)
      # bloquer Inès depuis sa page : elle disparaît partout, le serveur ne lui montre plus rien
      await click(".cmfr:has-text('Inès') [data-act=cmUser]"); await click("[data-act=frUserMenu]"); await click("#sheet [data-act=frBlock]"); await click("#sheet [data-act=frBlock]"); await flush()
      await pg.wait_for_timeout(300); await pg.evaluate("render()")
      check("Bloquer → retour à la liste, Inès n'y est plus", await pg.locator(".cmfr").count() == 3 and "Inès" not in await app())
      ib = [r["name"] for r in rpc("ines", "fr_board", {"p_monday": mon})[1]]
      check("Inès ne voit plus Alex dans son classement", "Alex" not in ib, ib)
      check("Inès ne voit plus nos défis", not [d for d in rpc("ines", "fr_defis")[1] if d["other"] == ME])

      # ===================== un compte ne voit jamais les données d'un autre =====================
      SEC[0] = "Isolement"
      zb = rpc("zoe", "fr_board", {"p_monday": mon}); check("Zoé (pas amie) : son classement n'a qu'elle", ok(zb) and [r["name"] for r in zb[1]] == ["Zoé"], zb)
      check("Zoé ne peut pas comparer avec Alex", not ok(rpc("zoe", "fr_compare", {"p_user": ME, "p_from": today(-5)})))
      check("Zoé ne peut pas lancer de défi à Alex", not ok(rpc("zoe", "fr_defi_new", {"p_to": ME, "p_kind": "seances", "p_target": 4, "p_days": 7})))
      check("Zoé ne lit pas les jours d'Alex (table)", shut(asq("zoe", f"select * from public.fr_days where user_id = '{ME}'")))
      check("même Lucas (ami) ne lit pas les jours d'Alex un par un", shut(asq("lucas", f"select * from public.fr_days where user_id = '{ME}'")))
      check("Alex lit bien ses propres jours", len(asq("alex", "select * from public.fr_days").get("rows", [])) >= 1)
      check("Lucas ne lit pas la table des défis directement", shut(asq("lucas", "select * from public.fr_defis")))
      check("Zoé ne peut pas écrire un défi directement", shut(asq("zoe", f"insert into public.fr_defis (a, b, kind, target) values ('{U['zoe']}', '{ME}', 'seances', 4) returning id")))
      check("visiteur : aucune ligne de fr_days", shut(asq(None, "select * from public.fr_days")))
      check("visiteur sans compte : classement refusé", not ok(http("POST", "/rest/v1/rpc/fr_board", {"p_monday": mon})))
      check("visiteur sans compte : défis refusés", not ok(http("POST", "/rest/v1/rpc/fr_defis", {})))
      lb = [r["name"] for r in rpc("lucas", "fr_board", {"p_monday": mon})[1]]
      check("Lucas voit Alex (ami) mais pas Inès ni Zoé (pas ses amies)", "Alex" in lb and "Zoé" not in lb and "Inès" not in lb, lb)

      # ===================== en sombre =====================
      SEC[0] = "Sombre"
      await pg.evaluate("document.documentElement.classList.add('dark')")
      for k, n in [("amis", "13-sombre-amis.png"), ("classement", "14-sombre-classement.png"), ("defis", "15-sombre-defis.png")]:
        await click(f"[data-act=cmTab][data-v={k}]"); await pg.wait_for_timeout(500); await shot(n, full=True)
      bg = await ev("getComputedStyle(document.querySelector('.cmpage')).backgroundColor")
      check("en sombre, la page n'est pas blanche", bg not in ("rgb(255, 255, 255)",), bg)
      await pg.evaluate("document.documentElement.classList.remove('dark')")
      await click("[data-act=tab][data-v=home]"); await click("#nav [data-act=tab][data-v=amis]")
      check("barre du bas (lot A) : l'onglet Communauté, là quand Amis est ouvert", await pg.evaluate("S.tab") == "amis" and await pg.locator("#nav [data-act=tab][data-v=amis]").count() == 1)

      # ===================== retirer un ami =====================
      SEC[0] = "Retirer"
      await click("[data-act=tab][data-v=amis]"); await click("[data-act=cmTab][data-v=amis]"); await click(".cmfr:has-text('Lucas') [data-act=cmUser]")
      await click("[data-act=frUserMenu]"); await click("#sheet [data-act=frUnfriend]"); check("Retirer demande une confirmation", "Confirmer" in await pg.inner_text("#sheet"))
      await click("#sheet [data-act=frUnfriend]"); await flush(); await pg.evaluate("render()"); await pg.wait_for_timeout(300)
      check("retiré → Lucas n'est plus dans la liste", "Lucas" not in await app() and await pg.locator(".cmfr").count() == 2)
      check("Lucas ne voit plus Alex dans son classement", "Alex" not in [r["name"] for r in rpc("lucas", "fr_board", {"p_monday": mon})[1]])
      await pg.evaluate("openProfil()"); await pg.wait_for_timeout(300)

      # ===================== tous les boutons touchés, aucune erreur =====================
      SEC[0] = "Fin"
      clicked = set(await ev("[...window.__acts]"))
      miss = sorted(a for a in SEEN - clicked if a not in ("closeSheetBg", "delEntry", "entryToFood", "saveEntry", "frShare", "frCReact", "frEmoIns", "frModNo", "frPick", "frReply", "frSend", "homeBellAll"))  # (les 4 derniers : la fiche d'un plat du journal, testée ailleurs)
      check("chaque bouton des nouveaux écrans a été touché", not miss, miss)
      check("aucune erreur JS", not errs, errs[:5])
      check("rien n'est parti vers un vrai serveur", not BLOCKED, BLOCKED[:3])
      await b.close()
  finally:
    fs.terminate(); web.terminate()
  print(f"\n{len(RES['ok'])} OK, {len(RES['bad'])} FAIL"); [print("  FAIL", x) for x in RES["bad"]]
  sys.exit(1 if RES["bad"] or not RES["ok"] else 0)
asyncio.run(main())
