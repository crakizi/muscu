# Essai d'Amis avec une liste de comptes (31/12) : la page faite avec AMIS_ESSAI=1, contre un faux Supabase qui exécute le VRAI SQL
# (dev/schema.sql sur une base jetable, dev/tools/fakesupa.mjs). Rien ne part sur internet : tout appel à *.supabase.co est bloqué et compté.
# Comptes de test inventés. Vérifie : visiteur sans compte, compte hors liste, compte dans la liste, retiré de la liste après coup, hors ligne :
# « Bientôt » tant que le serveur n'a pas dit « ouvert », et aucun autre appel à Amis d'ici là.
# Lancer depuis dev/ : AMIS_ESSAI=1 python3 build.py --pwa && PGLITE=…/@electric-sql/pglite/dist/index.js python3 testessai.py
import asyncio, json, os, re, subprocess, sys, time, urllib.request, urllib.error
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
    sql("insert into auth.users (id) values " + ",".join(f"('{u}')" for u in U.values()) + "; insert into fr_priv.ages (user_id) select id from auth.users;")
    sql(f"insert into fr_priv.acces (user_id) values ('{U['dedans']}'), ('{U['retire']}'), ('{U['ami']}')")  # « dehors » n'est pas dans la liste
    for n in ["dedans", "retire", "ami"]: http("/rest/v1/rpc/fr_save_profile", {"p_pseudo": n + ".essai", "p_name": n.capitalize(), "p_city": ""}, n)
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      async def page(who, on=True, offline=False):
        ctx = await b.new_context(bypass_csp=True, viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", service_workers="block"); calls, blocked = [], []
        async def block(route): blocked.append(route.request.url); await route.abort()
        await ctx.route(re.compile(r"supabase\.(co|in)"), block)
        init = "localStorage.setItem('muscu_lang', 'fr-FR');"
        if who: init += f"""if (!localStorage.getItem('muscu_cfg')) {{ localStorage.setItem('muscu_cfg', JSON.stringify({{ url: 'http://127.0.0.1:{FAKE}', anon: 'anon' }}));
          localStorage.setItem('muscu_sess', JSON.stringify({{ access_token: '{U[who]}', refresh_token: '{U[who]}', expires_at: 4102444800000, user: {{ id: '{U[who]}', email: '{who}@example.test' }} }}));
          localStorage.setItem('settings', JSON.stringify({{ friendsOn: {json.dumps(on)}, frAge: {{ ok: true }} }})); }}"""
        await ctx.add_init_script(init)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(f"{who} : {str(e)[:200]}"))
        pg.on("request", lambda r: calls.append(r.url.split(f"127.0.0.1:{FAKE}")[1]) if f"127.0.0.1:{FAKE}" in r.url else None)
        if offline: await ctx.set_offline(True)
        await pg.goto(f"http://127.0.0.1:{WEB}/index.html", timeout=90000); await pg.wait_for_function(PRET); await pg.wait_for_timeout(1500)
        await pg.evaluate("(() => { try { closeSheet(); } catch (e) {} S.tab = 'amis'; S.cmT = 'amis'; render(); })()"); await pg.wait_for_timeout(1500)
        return ctx, pg, calls, blocked
      T = lambda pg: pg.inner_text("#app")
      NAV = "[...document.querySelectorAll('#nav button')].map(b => b.dataset.v)"
      amis = lambda c: [x for x in c if not x.startswith("/rest/v1/rpc/fr_acces_state")]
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
      check("hors liste : une seule question au serveur (« ouvert ? »), rien d'autre", len(calls) >= 1 and amis(calls) == [] and bl == [], calls + bl)
      await pg.evaluate("S.cmT = 'groupes'; render(); 0"); await pg.wait_for_timeout(300); n0 = len(calls)
      for k in ["classement", "defis", "amis"]: await pg.click(f".cmtab[data-v={k}]"); await pg.wait_for_timeout(200)
      check("hors liste : passer d'un onglet à l'autre ne redemande rien (10 minutes)", len(calls) == n0 and "Bientôt" in await T(pg), calls[n0:])
      st, _ = http("/rest/v1/rpc/fr_me", {}, "dehors"); st2, _ = http("/rest/v1/rpc/fr_feed", {}, "dehors")
      check("hors liste : appeler le serveur directement est refusé", st >= 400 and st2 >= 400, (st, st2))
      await ctx.close()
      # 3. dans la liste, Amis pas encore activé : l'écran « Ajoute ton premier ami » ; activé : Amis
      ctx, pg, calls, bl = await page("dedans", on=False); t = await T(pg)
      check("dans la liste, pas activé : « Ajoute ton premier ami »", "Ajoute ton premier ami" in t and "Bientôt" not in t and await pg.evaluate("FR_ACC.ok === true"), t[:200])
      await ctx.close()
      ctx, pg, calls, bl = await page("dedans"); await pg.wait_for_function("document.querySelector('#app').innerText.includes('Invite ton premier ami')", timeout=20000); t = await T(pg)
      check("dans la liste, activé : Amis s'ouvre (profil du serveur, « Invite ton premier ami »)", "Invite ton premier ami" in t and await pg.evaluate("frOn() && !!FR.me && FR.me.pseudo === 'dedans.essai'"), t[:200])
      check("dans la liste : la question vient d'abord, puis Amis parle au serveur", calls and calls[0].startswith("/rest/v1/rpc/fr_acces_state") and len(amis(calls)) > 0 and bl == [], calls[:4])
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
      await ctx.set_offline(False); await pg.evaluate("window.dispatchEvent(new Event('online')); 0"); await pg.wait_for_function("FR_ACC.ok === true", timeout=20000); await pg.evaluate("render(); 0"); await pg.wait_for_timeout(800)
      check("internet revient : la question est posée, Amis s'ouvre", "Bientôt" not in await T(pg))
      await ctx.close()
      check("aucune erreur JavaScript", errs == [], errs); await b.close()
  finally: fs.terminate(); web.terminate()
  print(f"\n{R['ok']} OK, {R['bad']} FAIL"); sys.exit(1 if R["bad"] else 0)
asyncio.run(main())
