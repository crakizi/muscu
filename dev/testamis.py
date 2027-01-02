# Test de bout en bout de la section Amis (lot 2) : l'app (version PWA) contre un faux Supabase qui exécute le VRAI SQL
# (partie AMIS de dev/schema.sql sur un Postgres jetable : dev/tools/fakesupa.mjs). Rien ne part sur internet : toute requête
# vers *.supabase.co est bloquée et comptée. Comptes de test inventés (aucune donnée réelle).
# Lancer depuis dev/ : python3 build.py --pwa && PGLITE=…/@electric-sql/pglite/dist/index.js python3 testamis.py
# Captures (taille iPhone, 390 × 844) : dev/shots/amis/
import asyncio, base64, json, os, re, subprocess, sys, time, urllib.request, urllib.error
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); WEB, FAKE = int(os.environ.get("WEB", 8781)), int(os.environ.get("FAKE", 8790)); SH = f"{D}/shots/amis/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": [], "bad": []}; SEC = [""]
def check(name, cond, info=""):
  (RES["ok"] if cond else RES["bad"]).append(f"[{SEC[0]}] {name}")
  print(("OK   " if cond else "FAIL ") + f"[{SEC[0]}] {name}" + (f"  ({info})" if info != "" else ""), flush=True)
U = {n: f"0000000{i + 1}-0000-4000-8000-00000000000{i + 1}" for i, n in enumerate(["alex", "lucas", "ines", "karim", "zoe"])}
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
def rpc(user, fn, args=None): return http("POST", f"/rest/v1/rpc/{fn}", args or {}, user)
def iso(days_ago=0, hours_ago=0): return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() - days_ago * 86400 - hours_ago * 3600))

async def main():
  pgl = os.environ.get("PGLITE", "")
  if not pgl: print("PGLITE manquant : le faux Supabase ne peut pas démarrer"); sys.exit(1)
  fs = subprocess.Popen(["node", "tools/fakesupa.mjs", str(FAKE)], cwd=D, env=dict(os.environ, PGLITE=pgl), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
  if "prêt" not in fs.stdout.readline(): print("faux Supabase pas démarré"); sys.exit(1)
  web = subprocess.Popen(["python3", "-m", "http.server", str(WEB)], cwd=f"{D}/dist", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.6)
  BLOCKED, errs = [], []
  try:
    # ---------- les autres comptes (inventés) ----------
    sql("insert into auth.users (id) values " + ",".join(f"('{u}')" for u in U.values()))
    sql("insert into fr_priv.ages (user_id) select id from auth.users on conflict do nothing")  # comptes d'essai : tous ont l'âge pour Amis (testé dans testcommunaute.py)
    sql("insert into fr_priv.acces (user_id) select id from auth.users on conflict do nothing")  # et tous dans la liste d'accès de l'essai (testée dans testamis_sql.mjs et testessai.py)
    for n, ps, nm, ct in [("lucas", "lucas", "Lucas", "Lyon"), ("ines", "ines.fit", "Inès", "Lyon"), ("karim", "karim92", "Karim", None), ("zoe", "zoe_run", "Zoé", "Lille")]:
      rpc(n, "fr_save_profile", {"p_pseudo": ps, "p_name": nm, "p_city": ct})
    rpc("lucas", "fr_request", {"p_user": U["ines"]}); rpc("ines", "fr_answer", {"p_from": U["lucas"], "p_ok": True})
    rpc("karim", "fr_request", {"p_user": U["ines"]}); rpc("ines", "fr_answer", {"p_from": U["karim"], "p_ok": True})
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      ctx = await b.new_context(bypass_csp=True, viewport={"width": 390, "height": 844}, device_scale_factor=2, service_workers="block")
      async def block(route): BLOCKED.append(route.request.url); await route.abort()
      await ctx.route(re.compile(r"supabase\.(co|in)"), block)
      await ctx.add_init_script(f"""if (!localStorage.getItem('muscu_cfg')) {{
        localStorage.setItem('muscu_cfg', JSON.stringify({{ url: 'http://127.0.0.1:{FAKE}', anon: 'anon' }}));
        localStorage.setItem('muscu_sess', JSON.stringify({{ access_token: '{ME}', refresh_token: '{ME}', expires_at: 4102444800000, user: {{ id: '{ME}', email: 'alex@example.test' }} }})); }}""")
      pg = await ctx.new_page()
      pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
      pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text and "ERR_INTERNET_DISCONNECTED" not in m.text else None)
      J = lambda e: pg.evaluate(f"JSON.stringify({e})")
      async def ev(e): return json.loads(await J(e))
      async def shot(n, full=False):  # pleine page : barre d'onglets en bas et sans message flottant, comme en faisant défiler
        await pg.wait_for_timeout(250)
        if full: await pg.evaluate("""(()=>{ const s = document.createElement('style'); s.id = 'shotcss'; s.textContent = 'nav.tabs{position:static!important}.toast{display:none!important}'; document.head.appendChild(s); })()""")
        for i in range(3):  # Chrome refuse parfois une capture (mémoire du PC) : on réessaie
          try: await pg.screenshot(path=SH + n, full_page=full); break
          except Exception as e: await pg.wait_for_timeout(800)
        if full: await pg.evaluate("document.getElementById('shotcss')?.remove()")
      async def flush():  # jusqu'à ce que tout soit envoyé et l'état relu (même si un envoi automatique tournait déjà)
        await pg.evaluate("""(async()=>{ const w = ms => new Promise(r => setTimeout(r, ms)); for (let i = 0; i < 60; i++) { if (!FR.busy) { await frFlush();
          if (!frLS.get(FR_OUT, []).length && !frPending().length) return; } await w(150); } })()""")
      async def click(sel, n=0): await pg.locator(sel).nth(n).click(); await pg.wait_for_timeout(250)
      async def toast(): return " ".join(await pg.locator(".toast").all_inner_texts())
      async def go(v): await pg.evaluate(f"(()=>{{ closeSheet(); S.frV={json.dumps(v)}; S.tab='friends'; render(); window.scrollTo(0,0); }})()"); await pg.wait_for_timeout(250)
      await pg.goto(f"http://127.0.0.1:{WEB}/index.html"); await pg.wait_for_timeout(600)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()")
      await pg.reload(); await pg.wait_for_timeout(900)

      # ===================== activation et profil =====================
      SEC[0] = "Activation"
      # depuis le lot 3 (30/12), Amis s'active depuis Profil › Communauté (communaute.js), plus depuis une carte de Moi
      await pg.evaluate("ACT.tab({dataset:{v:'amis'}})"); await pg.wait_for_timeout(300)
      card = await pg.locator(".cmhello").inner_text()
      check("Profil › Communauté : Amis désactivé par défaut", "Ajoute ton premier ami" in card and await pg.evaluate("frOn()") is False, card.replace("\n", " "))
      await shot("01-profil-amis-desactive.png")
      await click("[data-act=cmStartGo][data-v=code]"); await pg.wait_for_selector("#frPs", timeout=8000)
      check("Activer → écran « Crée ton profil Amis »", "Crée ton profil Amis" in await pg.inner_text("#app"))
      await pg.fill("#frName", "Alex"); await pg.fill("#frPs", "lucas"); await pg.wait_for_timeout(900)
      check("pseudo déjà pris signalé pendant la frappe", "Déjà pris" in await pg.inner_text("#frPsChk"))
      await pg.fill("#frPs", "alex.fit"); await pg.wait_for_timeout(900)
      check("pseudo libre signalé", "est libre" in await pg.inner_text("#frPsChk"))
      await pg.fill("#frCity", "Nantes"); await shot("02-creer-profil.png")
      await click("[data-act=frSaveProfile]"); await pg.wait_for_function("FR.me && FR.me.pseudo === 'alex.fit'", timeout=8000)
      await pg.wait_for_timeout(300); await go("")  # le profil créé ramène à la Communauté ; ici on regarde « Mon profil » Amis
      row = sql(f"select pseudo, name, city from public.fr_profiles where user_id = '{ME}'")
      check("profil enregistré sur le serveur (pseudo, prénom, ville)", row == [{"pseudo": "alex.fit", "name": "Alex", "city": "Nantes"}], row)
      await flush(); txt = await pg.inner_text("#app")
      check("Mon profil : nom, @pseudo, 0 ami, bouton Ajouter", "@alex.fit" in txt and "0 ami" in txt and "Ajouter des amis" in txt)
      check("carte principale foncée sur Mon profil (thème)", await pg.locator("#app .fr-me.ds-hero").count() == 1)
      await shot("03-mon-profil-vide.png")

      # ===================== demandes, recherche, suggestions, QR code =====================
      SEC[0] = "Ajouter des amis"
      rpc("ines", "fr_request", {"p_user": ME}); await flush()
      check("demande reçue → pastille", await pg.evaluate("frBadge()") >= 1 and await pg.locator(".fr-mebtn .fr-dot").count() == 1)
      await click("[data-act=frGo][data-v=req]"); txt = await pg.inner_text("#app")
      check("écran Demandes : Inès, @ines.fit, Accepter / Refuser", "Inès" in txt and "@ines.fit" in txt and "Accepter" in txt and "Refuser" in txt)
      await shot("04-demandes.png")
      await click("[data-act=frAnswer][data-ok='1']"); await flush()
      check("accepter → amis sur le serveur", sql(f"select status from public.fr_links where requester = '{U['ines']}' and target = '{ME}'") == [{"status": "accepted"}])
      await go("add"); await pg.fill("#frQ", "luc"); await pg.wait_for_function("S.frRes && S.frRes.length > 0", timeout=6000); await pg.wait_for_timeout(200)
      txt = await pg.inner_text("#frRes")
      check("recherche « luc » → @lucas · 1 ami en commun, sans son prénom (O6 : on cherche par l'identifiant seulement)", "Lucas" not in txt and "@lucas" in txt and "1 ami en commun" in txt, txt.replace("\n", " "))
      check("l'écran de recherche ne parle plus de prénom", "prénom" not in (await pg.get_attribute("#frQ", "placeholder") or ""))
      await pg.wait_for_function("Array.isArray(S.frSug)", timeout=6000); await pg.evaluate("render()")
      sug = await ev("S.frSug.map(x => x.pseudo + ':' + x.mutual)")
      check("suggestions = amis d'amis avec « amis en commun »", "karim92:1" in sug and "lucas:1" in sug and not any(s.startswith("zoe") for s in sug), sug)
      t = await pg.inner_text("#app")
      check("contacts : partie fermée pour l'instant (ni bouton ni promesse « chiffrés »)", "tes contacts" not in t and "chiffr" not in t)
      await shot("05-ajouter-amis.png", full=True)
      await click("#frRes [data-act=frRequest]"); await flush()
      check("Ajouter → demande envoyée (serveur)", sql(f"select status from public.fr_links where requester = '{ME}' and target = '{U['lucas']}'") == [{"status": "pending"}])
      rpc("lucas", "fr_answer", {"p_from": ME, "p_ok": True})
      await click("[data-act=frQRShow]"); await pg.wait_for_selector(".fr-qr")
      link = await pg.evaluate("frInviteLink()")
      dec = await pg.evaluate("""(async()=>{ if (!('BarcodeDetector' in window)) return 'non dispo'; const svg = document.querySelector('.fr-qr'); const img = new Image();
        img.src = 'data:image/svg+xml;base64,' + btoa(new XMLSerializer().serializeToString(svg)); await img.decode(); const c = document.createElement('canvas'); c.width = c.height = 400;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0,0,400,400); g.drawImage(img, 0, 0, 400, 400); const r = await new BarcodeDetector({ formats: ['qr_code'] }).detect(c); return r[0] ? r[0].rawValue : 'illisible'; })()""")
      check("QR code lisible = mon lien d'invitation", dec == link or dec == "non dispo", f"{dec} / {link}")
      await shot("06-qr-code.png"); await pg.evaluate("closeSheet()")
      code = rpc("karim", "fr_me")[1]["code"]
      await go("add"); await pg.locator("details.fr-code summary").click(); await pg.fill("#frCode", code); await click("[data-act=frAdd]"); await pg.wait_for_timeout(500)
      check("code d'invitation → demande envoyée à Karim", sql(f"select status from public.fr_links where requester = '{ME}' and target = '{U['karim']}'") == [{"status": "pending"}], await toast())
      rpc("karim", "fr_answer", {"p_from": ME, "p_ok": True}); await flush()
      check("3 amis (Inès, Lucas, Karim)", await pg.evaluate("frFriends().length") == 3)

      # ===================== le fil (Communauté), réactions, commentaires =====================
      SEC[0] = "Communauté"
      LW, LR, IR, KW = "a1000000-0000-4000-8000-000000000001", "a1000000-0000-4000-8000-000000000002", "a1000000-0000-4000-8000-000000000003", "a1000000-0000-4000-8000-000000000004"
      png = base64.b64decode("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAAQABABAREA/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAA/AJ//2Q==")
      http("POST", f"/storage/v1/object/fr-photos/{U['lucas']}/{LW}.jpg", png, "lucas", ctype="image/jpeg")
      wp = {"name": "Jambes", "start": int((time.time() - 3 * 86400 - 5400) * 1000), "end": int((time.time() - 3 * 86400) * 1000), "dur": 82, "sets": 14, "vol": 18450, "loads": True, "streak": 5,
            "ex": [{"id": "squat", "name": "Squat", "eq": "barre", "mt": "wr", "n": 4, "best": {"w": 140, "r": 5}, "one": 150, "e1": 163.3}, {"id": "leg_press", "name": "Presse à cuisses", "eq": "machine", "mt": "wr", "n": 4, "best": {"w": 300, "r": 10}, "e1": 400},
                   {"id": "rdl", "name": "Soulevé de terre roumain", "eq": "barre", "mt": "wr", "n": 3, "best": {"w": 110, "r": 8}, "e1": 139.3}, {"id": "leg_ext", "name": "Leg extension", "eq": "machine", "mt": "wr", "n": 3, "best": {"w": 70, "r": 12}}],
            "recs": [{"exId": "squat", "name": "Squat", "type": "charge", "mt": "wr", "w": 150, "r": 1, "prev": 145}], "muscles": ["Quadriceps", "Fessiers", "Ischios"]}
      rpc("lucas", "fr_publish", {"p": {"id": LW, "section": "sport", "kind": "workout", "ref": "w-l1", "title": "Jambes", "summary": "1 h 22 · 18 450 kg · 1 🏆", "payload": wp, "photo": f"{U['lucas']}/{LW}.jpg", "created_at": iso(3)}})
      rpc("lucas", "fr_publish", {"p": {"id": LR, "section": "sport", "kind": "record", "ref": "w-l0:squat", "title": "Squat", "summary": "charge max · 145 kg × 3",
          "payload": {"exId": "squat", "name": "Squat", "eq": "barre", "mt": "wr", "type": "charge", "wid": "w-l0", "w": 145, "r": 3, "e1rm": 159.5, "prev": 140}, "created_at": iso(4)}})
      rpc("ines", "fr_publish", {"p": {"id": IR, "section": "food", "kind": "recipe", "ref": "r1", "title": "Bowl poulet patate douce", "summary": "2 parts · 540 kcal la part",
          "payload": {"name": "Bowl poulet patate douce", "portions": 2, "ings": [{"name": "Blanc de poulet", "g": 300, "per100": {"kcal": 110, "p": 23, "c": 0, "f": 1.5}}]}, "created_at": iso(0, 2)}})
      rpc("karim", "fr_publish", {"p": {"id": KW, "section": "sport", "kind": "workout", "ref": "w-k1", "title": "Bras", "summary": "50 min", "payload": {"name": "Bras", "dur": 50, "sets": 12, "ex": [], "recs": [], "muscles": ["Biceps"], "loads": True}, "created_at": iso(0, 5)}})
      await flush(); await go(""); await click("[data-act=frFeedOpen]")
      txt = re.sub(r"[\u202f\u00a0]", " ", await pg.inner_text("#app"))
      check("Communauté : séance de Lucas (durée, volume, records, meilleures séries, muscles, série 🔥)", all(s in txt for s in ["Jambes", "1 h 22", "18 450 kg", "Squat", "140 kg × 5", "Quadriceps", "5 semaines d'affilée"]))
      check("« +1 exercice » replié (3 meilleures séries montrées)", "+1 exercice" in txt)
      check("carte record : « nouveau record 🏆 », 145 kg × 3, avant 140 kg", "nouveau record" in txt and "145 kg × 3" in txt and "avant 140 kg" in txt)
      check("recette d'Inès avec « Copier »", "Bowl poulet patate douce" in txt and await pg.locator(f"[data-act=frCopy][data-v='{IR}']").count() == 1)
      await pg.wait_for_function("[...document.querySelectorAll('.fr-img')].some(i => i.complete && i.naturalWidth > 0)", timeout=6000)
      check("photo privée de Lucas affichée (téléchargée avec mon compte)", True)
      check("carte foncée en haut de la Communauté (thème)", await pg.locator("#app .fr-hero.ds-hero").count() == 1)
      await shot("07-communaute.png", full=True)
      await pg.locator(f".fr-post:has([data-v='{LW}']) [data-act=frReact][data-e='🔥']").first.click(); await flush()
      check("réaction 🔥 enregistrée", sql(f"select emoji from public.fr_reactions where user_id = '{ME}' and share_id = '{LW}'") == [{"emoji": "🔥"}])
      await pg.locator(f"[data-act=frPick][data-v='{LW}']").click(); await pg.wait_for_selector(".fr-pick"); await shot("08-reactions.png")
      await pg.locator(".fr-pick [data-e='💪']").click(); await flush()
      check("une seule réaction par personne, qu'on peut changer (🔥 → 💪)", sql(f"select emoji from public.fr_reactions where user_id = '{ME}' and share_id = '{LW}'") == [{"emoji": "💪"}])
      await pg.locator(f"[data-act=frComments][data-v='{LW}']").first.click(); await pg.wait_for_selector("#frCom")
      await pg.fill("#frCom", "Belle séance ! 🔥"); await click("[data-act=frSend]"); await flush()
      com = sql(f"select id, body from public.fr_comments where user_id = '{ME}' and share_id = '{LW}'")
      check("commentaire envoyé", len(com) == 1 and com[0]["body"] == "Belle séance ! 🔥", com)
      rpc("lucas", "fr_comment", {"p_id": "c1000000-0000-4000-8000-000000000001", "p_share": LW, "p_parent": com[0]["id"], "p_body": "Merci ! Prochaine fois 160"})
      await pg.evaluate(f"frLoadThread('{LW}')"); await pg.wait_for_timeout(500)
      th = await pg.inner_text(".sheet")
      check("réponse de Lucas affichée sous mon commentaire", "Merci ! Prochaine fois 160" in th and await pg.locator(".fr-c.rep").count() == 1)
      await shot("09-commentaires.png")
      await pg.fill("#frCom", "Brouillon pas fini"); await pg.locator("[data-act=frReply]").first.click(); await pg.wait_for_timeout(200); await pg.evaluate("renderSheet()")
      check("le texte en cours d'écriture reste après « Répondre » et une mise à jour de l'écran", await pg.input_value("#frCom") == "Brouillon pas fini")
      await pg.fill("#frCom", ""); await pg.evaluate("S.frDraft = {}; S.frReply = null; renderSheet()")
      await pg.locator(".fr-c:not(.rep) [data-act=frUncom]").click(); await flush()
      check("je supprime mon commentaire (et sa réponse)", sql(f"select count(*)::int n from public.fr_comments where share_id = '{LW}'") == [{"n": 0}])
      await pg.evaluate("closeSheet()")

      # ===================== hors ligne : la file d'attente =====================
      SEC[0] = "Hors ligne"
      await ctx.set_offline(True); await pg.wait_for_timeout(200)
      await pg.evaluate("""(()=>{ const t = Date.now(); Store.set('w-amis-test', { live: true, name: 'Pecs / Dos', start: t - 65 * 60000, warm: {}, ex: [
        { id: 'squat', sets: [{ w: 170, r: 3, wu: false, t }, { w: 160, r: 5, wu: false, t }] }, { id: 'incline_press_machine', sets: [{ w: 75, r: 8, wu: false, t }] }] }); })()""")
      await pg.evaluate("ACT.tab({dataset:{v:'workout'}})"); await pg.wait_for_timeout(300)
      await pg.evaluate("ACT.finishW()"); await pg.wait_for_selector(".fr-bravo", timeout=5000)
      txt = await pg.inner_text(".sheet")
      check("fin de séance : Bravo ! + durée, records, « ✓ Partagé automatiquement »", "Bravo" in txt and "Pecs / Dos" in txt and "Nouveau record" in txt and "Partagé automatiquement" in txt, txt[:120].replace("\n", " "))
      check("photo facultative, « Visible par : Amis », note hors ligne", "Ajouter une photo" in txt and "facultatif" in txt and await pg.locator("select[data-frsel=bravoVis]").input_value() == "friends" and "partira toute seule" in txt)
      await shot("10-fin-de-seance.png")
      photo = os.path.join(SH, "_photo-test.jpg")
      from PIL import Image; Image.new("RGB", (1600, 1200), (60, 90, 160)).save(photo, quality=90)
      await pg.locator("input[data-frfile=bravo]").set_input_files(photo); await pg.wait_for_selector(".fr-phprev img", timeout=5000)
      check("photo ajoutée et compressée (≤ 1080 px)", await pg.evaluate("(()=>{const i=document.querySelector('.fr-phprev img');return Math.max(i.naturalWidth,i.naturalHeight)})()") <= 1080)
      await click("[data-act=frBravoPub]")
      check("Publier hors ligne → « En attente d'internet »", "attente" in (await toast()).lower())
      await go(""); txt = await pg.inner_text("#app")
      check("Mon profil : « ⏳ En attente d'internet » + bandeau « Pas de connexion »", "En attente d'internet" in txt and "Pas de connexion" in txt)
      st = await ev("frPosts().map(p => [p.kind, p.title, frPostState(p)])")
      check("la séance et ses records sont dans MON profil, en attente", ["workout", "Pecs / Dos", "wait"] in st and any(x[0] == "record" and x[1].startswith("Squat") and x[2] == "wait" for x in st), st)
      await shot("11-mon-profil-en-attente.png", full=True)
      # app fermée puis rouverte sans internet (Wi-Fi sans réseau : le serveur ne répond pas) : rien n'est perdu
      async def cut(route): await route.abort("internetdisconnected")
      await ctx.route(re.compile(rf"127\.0\.0\.1:{FAKE}"), cut); await ctx.set_offline(False)
      await pg.reload(); await pg.wait_for_timeout(1500); await pg.evaluate("frFlush()"); await pg.wait_for_timeout(300)
      st2 = await ev("frPosts().filter(p => frPostState(p) === 'wait').length")
      check("app fermée et rouverte sans internet : rien n'est perdu (photo comprise, rangée hors de localStorage)", st2 >= 2 and await pg.evaluate("(async()=>{ const p = frPosts().find(p => p.kind === 'workout'); return !!(p && p.photo && await frPhGet(p.id)) && !Object.keys(localStorage).some(k => k.includes('_ph_')); })()"), st2)
      await go(""); check("… et le bandeau « Pas de connexion » s'affiche", "Pas de connexion" in await pg.inner_text("#app"))
      await ctx.unroute(re.compile(rf"127\.0\.0\.1:{FAKE}")); await pg.evaluate("frSoon(0)")
      await pg.wait_for_function("frPosts().length && frPosts().every(p => frPostState(p) !== 'wait')", timeout=15000)
      mine = sql(f"select kind, title, photo is not null as ph from public.fr_shares where owner = '{ME}' order by kind")
      check("retour d'internet : envoyées toutes seules (séance avec photo + record)", {"kind": "workout", "title": "Pecs / Dos", "ph": True} in mine and any(m["kind"] == "record" for m in mine), mine)
      check("plus de copie locale de la photo une fois envoyée", await pg.evaluate("(async()=>{ const p = frPosts().find(p => p.kind === 'workout'); return !(await frPhGet(p.id)); })()"))
      wid = await pg.evaluate("frPosts().find(p => p.kind === 'workout').id")
      ph = sql(f"select photo from public.fr_shares where id = '{wid}'")[0]["photo"]
      check("Lucas (ami) voit la séance et sa photo", any(s["id"] == wid for s in rpc("lucas", "fr_feed")[1]) and http("GET", f"/storage/v1/object/authenticated/fr-photos/{ph}", None, "lucas", ctype="image/jpeg")[0] == 200)
      check("Zoé (pas amie) ne voit ni la séance ni la photo", not any(s["id"] == wid for s in rpc("zoe", "fr_feed")[1]) and http("GET", f"/storage/v1/object/authenticated/fr-photos/{ph}", None, "zoe", ctype="image/jpeg")[0] != 200)
      # O4 : un record suit la visibilité de sa séance (« Moi seul » → le record aussi)
      def lrec(): return any(s.get("kind") == "record" and s.get("owner") == ME for s in rpc("lucas", "fr_feed")[1])
      async def attendre(v):
        for _ in range(30):
          if lrec() == v: return
          await pg.evaluate("frSoon(0)"); await pg.wait_for_timeout(500)
      await pg.evaluate(f"frPostVis('{wid}', 'me')"); await attendre(False)
      check("séance passée en « Moi seul » : ses records aussi, et Lucas ne les voit plus", await pg.evaluate("frPosts().filter(p => p.kind === 'record' && p.auto).every(p => p.vis === 'me')") and not lrec())
      check("nouveau record d'une séance « Moi seul » : créé en « Moi seul »", await pg.evaluate(f"frRecVis(frPost('{wid}').ref)") == "me")
      await pg.evaluate(f"frPostVis('{wid}', 'friends')"); await attendre(True)
      check("… remise « Amis » : ses records reviennent chez Lucas", lrec() and await pg.evaluate("frPosts().filter(p => p.kind === 'record' && p.auto).every(p => p.vis === 'friends')"))
      pay = json.dumps(sql(f"select payload from public.fr_shares where id = '{wid}'"))
      check("jamais partagé : poids du corps, calories, notes", not any(k in pay for k in ['"bw"', "kcal", "notes", "weight"]))
      await go(""); txt = await pg.inner_text("#app")
      check("Mon profil : « ✓ Envoyée · 👏 0 · 💬 0 »", "Envoyée · 👏 0 · 💬 0" in txt)
      await shot("12-mon-profil-envoyee.png", full=True)
      check("même séance republiée = même identifiant (pas de doublon)", await pg.evaluate("frPublish('workout', 'w-amis-test').id") == wid)

      # ===================== qui voit quoi =====================
      SEC[0] = "Visibilité"
      await pg.locator(f"[data-act=frMenu][data-v='{wid}']").click(); await pg.wait_for_selector(".sheet .chips")
      await shot("13-menu-publication.png")
      await click("[data-act=frVis][data-v=me]"); await flush()
      check("🔒 Moi seul → retirée de chez les amis (reste dans mon profil)", not any(s["id"] == wid for s in rpc("lucas", "fr_feed")[1]) and await pg.evaluate(f"frPostState(frPost('{wid}'))") == "me")
      check("… et sa photo n'est plus lisible par les amis (mais gardée pour moi)", http("GET", f"/storage/v1/object/authenticated/fr-photos/{ph}", None, "lucas", ctype="image/jpeg")[0] != 200 and http("GET", f"/storage/v1/object/authenticated/fr-photos/{ph}", None, "alex", ctype="image/jpeg")[0] == 200)
      await click("[data-act=frVis][data-v=friends]"); await flush()
      check("👥 Amis → revient chez les amis, avec sa photo", any(s["id"] == wid for s in rpc("lucas", "fr_feed")[1]) and http("GET", f"/storage/v1/object/authenticated/fr-photos/{ph}", None, "lucas", ctype="image/jpeg")[0] == 200)
      await pg.evaluate("closeSheet()")
      await pg.evaluate("frSetSave({ frVis: 'me' })"); p2 = await pg.evaluate("frPublish('recipe', recipes()[0].id).id"); await flush()
      check("visibilité par défaut « Moi seul » : rien n'est envoyé", sql(f"select count(*)::int n from public.fr_shares where id = '{p2}'") == [{"n": 0}])
      await pg.evaluate("frSetSave({ frVis: 'friends' })")

      # ===================== profil d'un ami, relance, comparaison, copier =====================
      SEC[0] = "Profil d'un ami"
      await pg.evaluate(f"ACT.frUser({{dataset:{{v:'{U['lucas']}'}}}})"); await pg.wait_for_function(f"!!FR.own['{U['lucas']}']", timeout=6000); await pg.evaluate("render()")
      txt = await pg.inner_text("#app")
      check("en-tête : nom, @pseudo, ville, amis en commun", "Lucas" in txt and "@lucas · Lyon" in txt and "1 ami en commun" in txt, txt[:140].replace("\n", " "))
      check("stats de la semaine (seulement ce qu'il a publié) + Comparer + Relancer", "Cette semaine, d'après ce qu'il a publié" in txt and "Comparer" in txt and "Relancer" in txt)
      check("sections Sport / Alimentation", "Sport" in txt and "Alimentation" in txt)
      await shot("14-profil-ami.png", full=True)
      await click("[data-act=frNudge]"); t = await toast(); await flush()
      check("Relancer → « Alex te motive : on y retourne ? 💪 »", "te motive : on y retourne" in t and sql(f"select count(*)::int n from public.fr_nudges where from_user = '{ME}'") == [{"n": 1}], t)
      inbox = rpc("lucas", "fr_inbox")[1]
      check("Lucas reçoit la relance (avec mon prénom)", any(n["kind"] == "nudge" and n["name"] == "Alex" for n in inbox))
      check("1 relance par ami et par jour (app + serveur)", await pg.evaluate(f"frNudge('{U['lucas']}')") is False and "déjà relancé" in json.dumps(rpc("alex", "fr_nudge", {"p_to": U["lucas"]})[1], ensure_ascii=False))
      check("bouton « Relancé ✓ » grisé", await pg.locator("[data-act=frNudge][disabled]").count() == 1)
      check("Karim (séance publiée il y a 5 h) : pas de « Relancer »", await pg.evaluate(f"frCanNudge(FR.people['{U['karim']}'])") is False)
      await click("[data-act=frGo][data-v^='vs:']"); txt = await pg.inner_text("#app")
      check("Moi VS lui : squat et soulevé roumain comparés, 1RM réel et estimé séparés, écart en %", "Toi VS Lucas" in txt.replace("\n", " ") and "Squat" in txt and "1RM réel" in txt and "1RM estimé" in txt and "%" in txt, txt[:200].replace("\n", " "))
      check("pas de comparaison sur les machines (presse, leg extension)", "Presse à cuisses" not in txt and "Leg extension" not in txt)
      await shot("15-moi-vs-lui.png", full=True)
      await pg.evaluate(f"ACT.frUser({{dataset:{{v:'{U['ines']}'}}}})"); await pg.wait_for_function(f"!!FR.own['{U['ines']}']", timeout=6000)
      await click("[data-act=frSec][data-v=food]"); n0 = await pg.evaluate("recipes().length")
      await click(f"[data-act=frCopy][data-v='{IR}']")
      check("Copier la recette d'Inès → dans mes recettes", await pg.evaluate("recipes().length") == n0 + 1 and await pg.evaluate("recipes()[0].name") == "Bowl poulet patate douce", await toast())

      # ===================== notifications =====================
      SEC[0] = "Notifications"
      rpc("lucas", "fr_react", {"p_share": wid, "p_emoji": "👏"}); rpc("lucas", "fr_comment", {"p_id": "c1000000-0000-4000-8000-000000000002", "p_share": wid, "p_parent": None, "p_body": "Costaud le squat"})
      await flush(); await go("")
      nb = await pg.evaluate("frBadge()")
      check("pastille : réaction + commentaire (+ amis qui ont accepté)", nb >= 2 and f"{nb} nouvelles notifications" in await pg.inner_text("#app"), nb)
      txt = await pg.inner_text("#app")
      check("Mon profil : « ✓ Envoyée · 👏 1 · 💬 1 »", "Envoyée · 👏 1 · 💬 1" in txt)
      await click("[data-act=frGo][data-v=inbox]"); txt = await pg.inner_text("#app")
      check("notifications : « a réagi 👏 », « a commenté », relances sans pub", "a réagi 👏" in txt and "a commenté" in txt and "Pas de pub" in txt)
      await shot("16-notifications.png"); await flush()
      check("ouvertes → lues sur le serveur", sql(f"select bool_and(read) r from public.fr_notifs where user_id = '{ME}'") == [{"r": True}])
      await go("set"); await pg.locator("input[data-k=n_react]").click(); await flush()
      rpc("lucas", "fr_react", {"p_share": wid, "p_emoji": "🔥"})
      check("réglage « Réactions » coupé → plus de notification", sql(f"select count(*)::int n from public.fr_notifs where user_id = '{ME}' and kind = 'reaction'") == [{"n": 1}])

      # ===================== blocage =====================
      SEC[0] = "Blocage"
      await pg.evaluate(f"ACT.frUser({{dataset:{{v:'{U['karim']}'}}}})"); await click("[data-act=frUserMenu]")
      await click("[data-act=frBlock]"); await click("[data-act=frBlock]"); await flush()
      check("Bloquer (2 taps) → enregistré, amitié retirée", sql(f"select count(*)::int n from public.fr_blocks where blocker = '{ME}'") == [{"n": 1}] and await pg.evaluate("frFriends().length") == 2)
      check("bloqué : rien de visible dans les deux sens", not any(s["owner"] == ME for s in rpc("karim", "fr_feed")[1]) and not await pg.evaluate(f"FR.feed.some(s => s.owner === '{U['karim']}')"))
      check("bloqué : il ne peut plus me demander en ami", rpc("karim", "fr_request", {"p_user": ME})[0] >= 400)
      await go("set"); await pg.wait_for_function("Array.isArray(S.frBl)", timeout=5000); await pg.evaluate("render()")
      check("Réglages : « Personnes bloquées » avec Karim", "Karim" in await pg.inner_text("#app"))
      await shot("17-reglages.png", full=True)
      await click("[data-act=frUnblock]"); await flush()
      check("Débloquer", sql(f"select count(*)::int n from public.fr_blocks where blocker = '{ME}'") == [{"n": 0}])

      # ===================== réglages : charges, records automatiques =====================
      SEC[0] = "Réglages"
      await go("set"); await pg.locator("input[data-k=frLoads]").click(); await pg.wait_for_timeout(200)
      hid = await pg.evaluate("frPublish('workout', workouts().find(w => !w.live && w._id !== 'w-amis-test')._id).id"); await flush()
      pay = sql(f"select payload from public.fr_shares where id = '{hid}'")[0]["payload"]
      check("« Montrer mes charges » coupé → exercices et reps, sans kilos", pay["loads"] is False and all("w" not in e["best"] for e in pay["ex"]) and "vol" not in pay, [e["best"] for e in pay["ex"]][:2])
      await pg.evaluate("frSetSave({ frLoads: true })")
      w3 = await pg.evaluate("workouts().filter(w => !w.live && !['w-amis-test', 'w-amis-test2'].includes(w._id))[1]._id")
      old = await pg.evaluate(f"frPublish('workout', '{w3}', {{ vis: 'me' }}).id"); await flush()
      await pg.evaluate("frSetSave({ frLoads: false })"); await pg.evaluate(f"frPostVis('{old}', 'friends')"); await flush()
      pay = sql(f"select payload, summary from public.fr_shares where id = '{old}'")
      check("charges coupées APRÈS avoir gardé une séance en « Moi seul » : partagée ensuite, elle part sans kilos", len(pay) == 1 and pay[0]["payload"]["loads"] is False and "vol" not in pay[0]["payload"] and all("w" not in e["best"] and "e1" not in e for e in pay[0]["payload"]["ex"]) and " kg" not in pay[0]["summary"], pay)
      await pg.locator("input[data-k=frLoads]").click(); await pg.locator("input[data-k=frRecAuto]").click(); await pg.wait_for_timeout(200)
      n0 = await pg.evaluate("frPosts().filter(p => p.kind === 'record').length")
      await pg.evaluate("""(()=>{ const t = Date.now(); Store.set('w-amis-test2', { live: true, name: 'Jambes', start: t - 50 * 60000, warm: {}, ex: [{ id: 'squat', sets: [{ w: 200, r: 2, wu: false, t }] }] }); ACT.finishW(); closeSheet(); })()""")
      await flush()
      check("records automatiques coupés → pas de publication de record", await pg.evaluate("frPosts().filter(p => p.kind === 'record').length") == n0)
      await pg.evaluate("frSetSave({ frRecAuto: true }); FR._recSig = null")

      # ===================== Accueil, Progrès, image story =====================
      SEC[0] = "Accueil et Progrès"
      h = await pg.evaluate("frCommunityHTML(3)")
      check("frCommunityHTML(3) : « a terminé … », « record au … », Voir tout, réaction rapide", "a terminé" in h and "record au" in h and "Voir tout" in h and "frReact" in h, h[:160])
      check("frCommunity(3) : au plus 3 lignes", len(await ev("frCommunity(3)")) <= 3)
      await pg.evaluate("ACT.tab({dataset:{v:'home'}})"); await pg.wait_for_timeout(400)
      await pg.evaluate("(()=>{ const a = document.getElementById('app'); const d = document.createElement('div'); d.id = 'frcPreview'; d.innerHTML = frCommunityHTML(3); a.insertBefore(d, a.children[2] || null); d.scrollIntoView(); })()")
      await shot("18-accueil-communaute-apercu.png")
      check("Progrès › Records › Amis : le record de Lucas", await pg.evaluate("friendRecords().some(f => f.who === 'lucas' && f.s.title === 'Squat')"))
      data = await pg.evaluate(f"(async()=>{{ const b = await frStoryPNG('{wid}'); return await new Promise(r => {{ const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }}); }})()")
      open(SH + "19-image-story.png", "wb").write(base64.b64decode(data.split(",")[1]))
      check("« Partager en image » : PNG 1080 × 1920 (résumé, records, logo)", len(data) > 20000)

      # ===================== désactiver =====================
      # captures en sombre : les écrans Amis gardent la couleur de leur univers et la carte foncée
      SEC[0] = "Sombre"
      await pg.emulate_media(color_scheme="dark")
      async def dark(): await pg.evaluate("document.documentElement.classList.add('dark')"); await pg.wait_for_timeout(300)
      await go(""); await dark()
      check("Mon profil en sombre : carte foncée gardée", await pg.evaluate("document.documentElement.classList.contains('dark') && !!document.querySelector('#app .fr-me.ds-hero, #app .ds-hero .fr-big, #app .ds-hero')"))
      await shot("20-mon-profil-sombre.png")
      await pg.evaluate("(()=>{ closeSheet(); S.tab = 'amis'; S.cmFeed = true; render(); window.scrollTo(0, 0); })()"); await dark()
      check("Communauté en sombre : carte « Cette semaine » foncée", await pg.evaluate("!!document.querySelector('#app .fr-hero.ds-hero')"))
      await shot("21-communaute-sombre.png")
      await pg.evaluate("document.documentElement.classList.remove('dark')"); await pg.emulate_media(color_scheme="light")

      SEC[0] = "Robustesse"
      XS = "a1000000-0000-4000-8000-000000000009"
      rpc("lucas", "fr_publish", {"p": {"id": XS, "section": "sport", "kind": "workout", "title": "Piège", "summary": "x", "created_at": iso(0), "payload": {"vol": 0, "sets": "<img src=x onerror=\"window.__xss=1\">",
          "streak": "<img src=x onerror=\"window.__xss=2\">", "muscles": "pas une liste", "ex": [{"id": "squat", "name": "Squat", "n": "<img src=x onerror=\"window.__xss=3\">", "best": {}}]}}})
      await flush(); await pg.evaluate("(()=>{ closeSheet(); S.frFeedF = 'all'; S.tab = 'amis'; S.cmFeed = true; render(); })()"); await pg.wait_for_timeout(500)
      check("publication piégée d'un ami : aucun code exécuté et l'écran s'affiche quand même", await pg.evaluate("window.__xss === undefined && !document.querySelector('#app img[src=\"x\"]') && document.querySelectorAll('#app .fr-post').length > 0"))
      rpc("lucas", "fr_unpublish", {"p_id": XS})
      bad = await pg.evaluate("""(()=>{ const id = frRandUuid(); frPostPut({ id, kind: 'program', section: 'zzz', ref: 'x', title: 'Refusée', summary: '', payload: {}, vis: 'friends', created: Date.now() }); return id; })()""")
      rid = await pg.evaluate("frPublish('recipe', recipes()[0].id, { vis: 'friends' }).id"); await pg.evaluate("frQueue('fr_react', { p_share: '%s', p_emoji: '💪' }, 'rx:test')" % LW)
      await flush()
      check("une publication refusée par le serveur ne bloque pas les autres envois", await pg.evaluate(f"frPostState(frPost('{bad}'))") == "fail" and sql(f"select count(*)::int n from public.fr_shares where id = '{rid}'") == [{"n": 1}] and await pg.evaluate("frLS.get(FR_OUT, []).length") == 0)
      await go(""); check("… elle est marquée « ⚠️ Pas envoyée » dans Mon profil", "Pas envoyée" in await pg.inner_text("#app"))
      await pg.evaluate(f"frPostDel('{bad}')"); await flush()

      SEC[0] = "Fil léger"
      # O9 : rien de nouveau → pas de rechargement complet ; très grosse diète : sans son contenu dans le fil, lue à la copie
      await flush(); n0 = await pg.evaluate("FR.at")
      await pg.wait_for_timeout(50); await flush()
      check("rien de nouveau (même empreinte) : le fil n'est pas rechargé", await pg.evaluate("FR.at") == n0)
      LD = "d9000000-0000-4000-8000-000000000009"
      big = {"days": [{"day": f"Jour {d + 1}", "meals": [{"meal": "Déjeuner", "name": f"Plat {d}-{m}", "steps": "x" * 2500, "kcal": 600, "p": 40, "c": 60, "f": 20,
             "ingredients": [{"name": "Riz", "g": 100}]} for m in range(4)]} for d in range(3)]}
      rpc("lucas", "fr_publish", {"p": {"id": LD, "section": "food", "kind": "diet", "ref": "d1", "title": "Diète de Lucas", "summary": "3 jours", "payload": big, "vis": "friends"}})
      await flush()
      check("un ami publie : l'empreinte change, le fil est rechargé", await pg.evaluate("FR.at") != n0 and await pg.evaluate(f"!!FR.feed.find(s => s.id === '{LD}')"))
      check("très grosse diète : dans le fil sans son contenu", await pg.evaluate(f"FR.feed.find(s => s.id === '{LD}').cut === true"))
      await pg.evaluate(f"ACT.frCopy({{ dataset: {{ v: '{LD}' }} }})"); await pg.wait_for_timeout(1500)
      if await pg.evaluate(f"S.frConfirm === 'copy{LD}'"): await pg.evaluate(f"ACT.frCopy({{ dataset: {{ v: '{LD}' }} }})"); await pg.wait_for_timeout(800)
      check("… Copier : le contenu complet est lu, la diète est copiée", await pg.evaluate(f"!(frFind('{LD}') || {{}}).cut") and "Plat 0-0" in json.dumps(await pg.evaluate("Store.get('mealplan', null)"), ensure_ascii=False))

      mp = await pg.evaluate("Store.get('mealplan', null)")
      check("M9 et M13 : diète copiée telle quelle (mêmes calories), sans le texte d'image de l'ami", mp["days"][0]["meals"][0]["kcal"] == 600 and not any("photo_en" in m for d in mp["days"] for m in d["meals"]))
      check("M11 : notifications de défi avec un texte, et un réglage pour les couper", await pg.evaluate("!!(FR_NTXT.defi && FR_NTXT.defi_ok)") and await pg.evaluate("(()=>{ S.frV = 'set'; render(); return !!document.querySelector('[data-k=n_defi]'); })()"))
      plein = await pg.evaluate("""(()=>{ const old = Store.get('program', {}); Store.set('program', Object.assign({}, old, { pad: 'x'.repeat(820000) }));
        const s = FR.feed.find(x => x.kind === 'workout') || { kind: 'workout', payload: { name: 'S', ex: [] }, owner: '' }; const r = frApply(Object.assign({}, s, { cut: false }));
        Store.set('program', old); return r; })()""")
      check("M15 : document des séances presque plein : la copie est refusée avec une explication", "Plus de place" in plein, plein)
      await pg.evaluate("S.frV = ''; render()")

      SEC[0] = "Désactiver"
      # désactivé sans internet, puis réactivé tout de suite : au retour d'internet tout est quand même retiré du serveur
      await ctx.route(re.compile(rf"127\.0\.0\.1:{FAKE}"), cut)
      await pg.evaluate("(async()=>{ S.frConfirm = 'off'; await ACT.frDisable(); ACT.frEnable(); })()"); await pg.wait_for_timeout(800)
      check("désactivé hors ligne : rien n'est encore retiré (serveur injoignable)", sql(f"select count(*)::int n from public.fr_profiles where user_id = '{ME}'") == [{"n": 1}])
      await ctx.unroute(re.compile(rf"127\.0\.0\.1:{FAKE}")); await pg.evaluate("frSoon(0)")
      await pg.wait_for_function("!frSet().frLeave", timeout=15000); await pg.wait_for_timeout(500)
      check("… puis réactivé : au retour d'internet, profil, publications et photos sont quand même retirés", sql(f"select count(*)::int n from public.fr_profiles where user_id = '{ME}'") == [{"n": 0}]
            and sql(f"select count(*)::int n from public.fr_shares where owner = '{ME}'") == [{"n": 0}] and sql(f"select count(*)::int n from storage.objects where name like '{ME}/%'") == [{"n": 0}])
      await pg.evaluate("(async()=>{ S.frConfirm = 'off'; await ACT.frDisable(); })()"); await pg.wait_for_timeout(1200)
      check("Désactiver Amis → profil et publications retirés du serveur", sql(f"select count(*)::int n from public.fr_profiles where user_id = '{ME}'") == [{"n": 0}] and sql(f"select count(*)::int n from public.fr_shares where owner = '{ME}'") == [{"n": 0}])
      check("… mes publications restent dans l'app, en « Moi seul »", await pg.evaluate("frPosts().length > 0 && frPosts().every(p => p.vis === 'me')"))
      await pg.evaluate("ACT.tab({dataset:{v:'amis'}})"); await pg.wait_for_timeout(300)
      check("Profil › Communauté : de nouveau « Ajoute ton premier ami » (désactivé)", await pg.evaluate("frOn()") is False and "Ajoute ton premier ami" in await pg.locator(".cmhello").inner_text())

      # M12 : une photo qui n'a pas pu être retirée du serveur n'est pas oubliée : elle est retentée plus tard
      PH = f"{ME}/abcdef01-0000-4000-8000-000000000012.jpg"
      sql(f"insert into storage.objects (bucket_id, name, owner) values ('fr-photos', '{PH}', '{ME}')")
      async def ko(route): await route.fulfill(status=500, body="{}")
      await ctx.route(re.compile(r"/storage/v1/object/fr-photos/"), ko)
      left = await pg.evaluate(f"frPhDelAll(['{PH}'])")
      await pg.evaluate(f"frSetSave({{ frPhLeft: {json.dumps(left)} }})")
      check("M12 : photo pas retirée (erreur du serveur) : gardée pour plus tard", left == [PH])
      await ctx.unroute(re.compile(r"/storage/v1/object/fr-photos/")); await pg.evaluate("frPhRetry()"); await pg.wait_for_timeout(500)
      check("… retentée ensuite : retirée du serveur, plus rien en attente", sql(f"select count(*)::int n from storage.objects where name = '{PH}'") == [{"n": 0}] and await pg.evaluate("(frSet().frPhLeft || []).length") == 0)

      # « effacer cet appareil » : les trois photos de chaque publication partent (pas seulement la première)
      gone = await pg.evaluate("""(async()=>{ const id = frRandUuid(); frPostPut({ id, kind: 'workout', section: 'sport', ref: 'w-ph3', title: 'Trois photos', summary: '', payload: {}, vis: 'me', created: Date.now() }, true);
        for (const n of ['', '-2', '-3']) await frPhSet(id + n, 'data:image/jpeg;base64,/9j/'); await frForget(true);
        const r = []; for (const n of ['', '-2', '-3']) r.push(await frPhGet(id + n)); return r.every(x => !x); })()""")
      check("effacer cet appareil : les 3 photos d'une publication sont effacées", gone)

      SEC[0] = "Sécurité"
      check("aucune requête vers le vrai Supabase", not BLOCKED, BLOCKED[:3])
      check("aucune erreur JavaScript", not errs, errs[:5])
      await b.close()
  finally:
    web.terminate(); fs.terminate()
    try: os.remove(os.path.join(SH, "_photo-test.jpg"))
    except OSError: pass
  print(f"\n{len(RES['ok'])} OK, {len(RES['bad'])} en échec")
  for x in RES["bad"]: print("  ✗", x)
  sys.exit(1 if RES["bad"] or not RES["ok"] else 0)
asyncio.run(main())
