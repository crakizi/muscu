# Rien de ce qu'un autre compte envoie ne peut abîmer l'app (24/12/2026) : src/friendsclean.js, la porte unique des réponses du serveur.
#  1) les vraies publications (séance, record, programme, recette, repas, diète) traversent le filtre sans rien perdre ;
#  2) CHAQUE valeur et chaque nom de clé d'une publication, d'un profil, d'un commentaire et d'une notification est remplacé par des pièges
#     (HTML, « __proto__ », nombres énormes ou négatifs, textes géants, caractères invisibles, mauvais types) : écrans ouverts, tout copié,
#     puis tous les écrans de l'app : aucun code ne part, aucune balise n'apparaît, rien d'inconnu ni d'irréaliste n'entre dans mes données.
# Faux serveur dans le test, aucun vrai réseau. Lancer : cd dev && AMIS_TEST=1 AMIS_TEST_PWA=1 python3 build.py --pwa && PORT=8875 python3 testamisfiltre.py   (DIST=<dossier> : autre version)
import asyncio, json, os, re, socket, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8875")); DIST = os.environ.get("DIST", D + "/dist"); CHROME = os.environ.get("CHROME") or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:900]})" if info != "" and not cond else ""), flush=True)
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
U = lambda n: f"{n:08x}-0000-4000-8000-{n:012x}"; ME, AMI = U(1), U(2); URL = "http://faux.test"
HTM = "7\"'></textarea></select><img class=pwned src=x onerror=\"window.__pw=(window.__pw||0)+1\">"
TRAPS = [HTM, "__proto__", 1e300, -5, "x" * 9000, "a\u200b\u202e\u2066b\U000e0041", [HTM], {"a": HTM}, None, True, "1e999"]
now = int(time.time() * 1000); iso = lambda h=0: time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime(time.time() - h * 3600))
FOOD = {"kcal": 130, "p": 3, "c": 28, "f": 0.3, "fib": 0.4, "sugar": 0, "satfat": 0, "salt": 0}
VRAI = {
  "workout": {"name": "Haut", "start": now - 9e6, "end": now - 5e6, "dur": 66, "sets": 7, "ex": [{"id": "bench_press", "name": "Développé couché", "eq": "barre", "mt": "wr", "n": 4, "best": {"w": 80, "r": 6}, "one": 95, "e1": 96.4}, {"id": "c_ami", "name": "Machine à lui", "eq": "machine", "mt": "r", "n": 3, "best": {"r": 12}}], "recs": [{"exId": "bench_press", "name": "Développé couché", "type": "charge", "mt": "wr", "w": 80, "r": 6, "prev": 77.5}], "muscles": ["Pectoraux"], "streak": 5, "loads": True, "vol": 5400},
  "record": {"exId": "bench_press", "name": "Développé couché", "eq": "barre", "mt": "wr", "type": "charge", "wid": "w-1", "date": now - 5e6, "w": 80, "r": 6, "e1rm": 96, "prev": 77.5},
  "program": {"name": "Son programme", "sessions": {"A": {"warmup": True, "ex": ["bench_press", "c_ami"], "sets": {"bench_press": 4}, "reps": {"bench_press": [6, 8]}, "rest": {"bench_press": 150}, "ss": {"bench_press": "A", "c_ami": "A"}, "plan": {"bench_press": [{"r": [6, 8], "t": "n"}, {"r": [10, 12], "t": "d"}]}}, "B": {"warmup": False, "ex": ["squat"]}}, "custom": {"c_ami": {"name": "Machine à lui", "cat": "Dos", "prim": ["lats"], "sec": [], "eq": "machine", "mt": "wr"}}},
  "recipe": {"name": "Riz au poulet", "portions": 2, "cookedG": 600, "ings": [{"name": "Riz", "brand": "", "g": 150, "per100": FOOD, "unit": None}]},
  "meal": {"meal": "Déjeuner", "items": [{"name": "Riz", "brand": "Marque", "g": 200, "per100": FOOD, "unit": 50}]},
  "diet": {"days": [{"day": "Lundi", "meals": [{"meal": "Dîner", "name": "Riz", "kcal": 500, "p": 30, "c": 60, "f": 10, "prep_min": 20, "photo_en": "rice bowl", "ingredients": [{"name": "riz", "g": 100}], "steps": "1. Cuire\n2. Servir"}]}], "shopping": [{"aisle": "Épicerie", "items": [{"name": "riz", "qty": "1 kg"}]}], "kcal": 500}}
SEC = {"workout": "sport", "record": "sport", "program": "sport", "recipe": "food", "meal": "food", "diet": "food"}
def post(i, kind, payload, **k): return dict({"id": U(1000 + i), "owner": AMI, "pseudo": "ami_test", "name": "Ami", "kind": kind, "section": SEC[kind], "ref": "r", "title": "Titre", "summary": "Résumé", "payload": payload, "photo": None, "created_at": iso(i % 40), "updated_at": iso(), "reactions": {"🔥": 2}, "my_reaction": None, "comments": 1}, **k)
def paths(o, p=()):
  if isinstance(o, dict):
    for k, v in o.items(): yield from paths(v, p + (k,)); yield p + (("clé", k),)
  elif isinstance(o, list):
    for i, v in enumerate(o): yield from paths(v, p + (i,))
  yield p
def at(o, p):
  for k in p: o = o[k]
  return o
def put(o, p, t):
  o = json.loads(json.dumps(o))
  if not p: return t
  x = o
  for k in p[:-1]: x = x[k]
  if isinstance(p[-1], tuple): v = x.pop(p[-1][1]); x[t if isinstance(t, str) else "z"] = v
  else: x[p[-1]] = t
  return o
AMI_P = {"user_id": AMI, "pseudo": "ami_test", "name": "Ami", "city": "Lyon", "status": "friends", "mutual": 1, "last_active": iso(60), "since": iso(900)}

async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  R = {}
  async def faux(route):
    u = route.request.url; H = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*"}
    if route.request.method == "OPTIONS": return await route.fulfill(status=204, headers=H)
    m = re.search(r"/rpc/(\w+)", u); v = R.get(m[1]) if m else []
    await route.fulfill(status=200, headers=H, content_type="application/json", body=json.dumps(v))
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]); ctx = await b.new_context(viewport={"width": 390, "height": 844}, service_workers="block", bypass_csp=True)
      await ctx.route(lambda u: u.startswith("http") and "127.0.0.1" not in u, lambda r: r.abort()); await ctx.route(URL + "/**", faux)
      await ctx.add_init_script(f"if (!localStorage.getItem('muscu_cfg')) {{ localStorage.setItem('muscu_cfg', JSON.stringify({{ url: '{URL}', anon: 'a' }})); localStorage.setItem('muscu_onb_hide', '1'); localStorage.setItem('muscu_sess', JSON.stringify({{ access_token: 't', refresh_token: 't', expires_at: 4102444800000, user: {{ id: '{ME}', email: 'moi@example.test' }} }})); }}")
      pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
      async def sync(feed, thread=None, friends=None, inbox=None):
        R.clear(); R.update({"fr_me": {"user_id": ME, "pseudo": "moi_test", "name": "Moi", "city": None, "code": "ABCD1234", "prefs": {"nudge": True}}, "fr_friends": friends or [AMI_P], "fr_feed": feed, "fr_inbox": inbox or [], "fr_thread": thread or [], "fr_suggest": friends or [], "fr_search": friends or [], "fr_blocked": friends or []})
        await pg.evaluate("async () => { FR.own = {}; for (let i = 0; i < 100 && FR.busy; i++) await new Promise(r => setTimeout(r, 30)); await frFlush(); }")
      await pg.goto(f"http://127.0.0.1:{PORT}/index.html"); await pg.wait_for_function("typeof FR === 'object' && typeof ACT === 'object'"); await pg.wait_for_timeout(700)
      await pg.evaluate("frSetSave({ friendsOn: true, frSince: Date.now() })")

      print("\n===== 1. les vraies publications ne perdent rien ====="); await sync([post(i, k, v) for i, (k, v) in enumerate(VRAI.items())])
      got = {x["kind"]: x["payload"] for x in await J("FR.feed")}
      ATT = json.loads(json.dumps(VRAI))  # attendu : tel quel, sauf le texte d'image d'une diète (jamais gardé : relecture sécurité, M13)
      for d in ATT["diet"]["days"]:
        for m in d["meals"]: m.pop("photo_en", None)
      for k, v in ATT.items(): check(f"{k} : reçu tel quel" + (" (sans le texte d'image)" if k == "diet" else ""), got.get(k) == v, {"reçu": got.get(k), "envoyé": v})
      await pg.evaluate("S.tab = 'amis'; S.cmFeed = true; render()"); check("les 6 publications s'affichent", await J("document.querySelectorAll('#app .fr-post').length") >= 5, await J("document.querySelectorAll('#app .fr-post').length"))
      for k in ("program", "recipe", "diet", "workout"): await pg.evaluate("k => frApply(FR.feed.find(x => x.kind === k))", k)
      t = await J("Object.values(Store.get('program').progs || {}).find(p => /Son programme/.test(p.name))"); check("programme copié : séances, séries, superset, plan gardés", t and t["sessions"]["A"]["sets"] == {"bench_press": 4} and t["sessions"]["A"]["ss"]["c_ami"] == "A" and len(t["sessions"]["A"]["plan"]["bench_press"]) == 2, t)

      print("\n===== 2. tout piégé ====="); P = []
      for k, v in VRAI.items():
        Q = list(paths(v)); val = lambda q: isinstance(q[-1], (str, int)) and not isinstance(at(v, q), (dict, list)) if q else False
        F = [q for q in Q if val(q)]
        for t in TRAPS: # chaque valeur, par paquets de 1 sur 5 (le reste de la publication est valable, donc gardé et affiché)
          for r in range(5):
            o = v
            for q in F[r::5]: o = put(o, q, t)
            P.append(post(len(P), k, o, photo=HTM if len(P) % 7 == 0 else None))
        for q in Q: # chaque nom de clé, chaque liste et chaque objet, un par un
          if not val(q):
            for t in (HTM, "__proto__", None, [HTM]): P.append(post(len(P), k, put(v, q, t)))
      base = post(0, "record", VRAI["record"]); hors = [dict(put(base, (k,), t), id=U(500000 + i * 100 + j)) if k != "id" else put(base, (k,), t) for i, k in enumerate(base) if k != "payload" for j, t in enumerate(TRAPS)]
      P += hors; fr = [AMI_P] + [put(AMI_P, (k,), t) for k in AMI_P for t in TRAPS]
      com = {"id": U(7), "parent_id": None, "user_id": AMI, "pseudo": "ami_test", "name": "Ami", "body": "Bravo", "created_at": iso(), "mine": False, "can_delete": False, "reactions": {"🔥": 1}, "my_reaction": None}
      th = [com] + [put(com, (k,), t) for k in com for t in TRAPS]; nt = {"id": U(8), "kind": "reaction", "actor": AMI, "pseudo": "ami_test", "name": "Ami", "share_id": U(1000), "title": "T", "comment_id": None, "emoji": "🔥", "read": False, "created_at": iso()}
      inb = [nt] + [put(nt, (k,), t) for k in nt for t in TRAPS]
      await pg.evaluate("window.__d0 = JSON.stringify(Store.docs)"); docs = []; copies = 0; vus = 0; PW = "document.querySelectorAll('.pwned').length + (window.__pw || 0)"; mal = 0; SAN = r"""(() => { const bad = []; const seen = (o, p) => { if (typeof o === 'string') { if (/[\u200b\u202a-\u202e\u2066-\u2069]|[\u{e0000}-\u{e007f}]/u.test(o)) bad.push(p + ' invisible'); if (o.length > 3000) bad.push(p + ' trop long ' + o.length); }
          else if (typeof o === 'number') { if (!isFinite(o) || o < 0 || o > 1e13) bad.push(p + ' ' + o); } else if (o && typeof o === 'object') { if (Object.getPrototypeOf(o) !== Object.prototype && !Array.isArray(o)) bad.push(p + ' prototype'); Object.keys(o).forEach(k => { if (k === '__proto__' || k === 'z' && !/(sessions|custom|customEx)$/.test(p) /* là, la clé est un nom choisi */ || k.length > 200 || /</.test(k) && !/sessions|templates/.test(p)) bad.push(p + ' clé ' + k.slice(0, 40)); seen(o[k], p + '.' + k.slice(0, 20)); }); } }; seen(%s, ''); return [...new Set(bad)].slice(0, 12); })()"""
      sales = []
      for i in range(0, len(P), 100):
        L = P[i:i + 100]; await sync(L, th[:60] if i % 200 else th[60:], fr, inb[(i // 100 % 2) * 60:][:100])
        vus += await J("FR.feed.length"); sales += await pg.evaluate("() => " + SAN % "[FR.feed, FR.list, FR.inbox, FR.me]")
        await pg.evaluate("""async () => { S.sheet = null; S.frF = 'all'; for (const [t, v] of [['amis', ''], ['home', ''], ['friends', ''], ['friends', 'inbox'], ['friends', 'req'], ['friends', 'list'], ['friends', 'add'], ['friends', 'set'], ['progress', '']]) { S.tab = t; S.frV = v; try { render(); } catch (e) { (window.__e = window.__e || []).push(t + '/' + v + ' ' + e.message); } }
          for (const u of (FR.list || []).slice(0, 4)) for (const x of ['user', 'vs']) { S.tab = 'friends'; S.frU = u.user_id; S.frV = x; try { render(); } catch (e) { (window.__e = window.__e || []).push(x + ' ' + e.message); } }
          if (FR.feed[0]) { try { ACT.frComments({ dataset: { v: FR.feed[0].id } }); await frLoadThread(FR.feed[0].id); renderSheet(); } catch (e) { (window.__e = window.__e || []).push('fil ' + e.message); } S.sheet = null; try { renderSheet(); } catch (e) {} } }""")
        copies += await pg.evaluate("""() => { let n = 0; FR.feed.forEach(s => { try { if (s.kind !== 'record') { frApply(s); n++; } } catch (e) { (window.__e = window.__e || []).push('copie ' + s.kind + ' ' + e.message); } }); return n; }""")
        docs += await pg.evaluate("() => " + SAN % "Store.docs"); mal = await J(PW)
        if mal: break
        if i + 100 < len(P): await pg.evaluate("() => { const d = JSON.parse(__d0); Object.keys(Store.docs).forEach(k => delete Store.docs[k]); Object.assign(Store.docs, d); }") # les copies ne s'accumulent pas d'un lot à l'autre
      check(f"{len(P)} publications piégées, {vus} gardées, {copies} copies : aucun code exécuté, aucune balise", mal == 0, mal)
      check("aucune copie ni aucun écran ne casse", not await J("window.__e || []"), await J("[...new Set(window.__e || [])].slice(0, 12)")); check("aucune erreur dans la page", not errs, errs[:4])
      check("en mémoire : rien d'inconnu, d'invisible, de géant ni d'irréaliste", not sales, sales[:12])
      check("dans mes données : pareil", not docs, docs[:12]); check("les objets de l'app ne sont pas modifiés (prototype)", await J("Object.keys(Object.prototype).length === 0 && ({}).a === undefined"))
      check("identifiants des publications et des personnes : tous valables", await J("FR.feed.concat(FR.list).every(x => /^[0-9a-f-]{36}$/.test(x.id || x.user_id))"))
      await pg.evaluate("() => { for (const t of ['home', 'today', 'workout', 'progress', 'coach', 'fridge', 'profile']) { S.tab = t; try { render(); } catch (e) { (window.__e2 = window.__e2 || []).push(t + ' ' + e.message); } } }"); await pg.wait_for_timeout(400)
      check("puis tous les onglets de l'app : ni code, ni erreur", await J(PW) == 0 and not await J("window.__e2 || []"), await J("window.__e2 || []"))
      await pg.evaluate("frCacheSave()"); await pg.reload(); await pg.wait_for_timeout(700); check("après rechargement (mémoire hors ligne) : pareil", await J(PW) == 0 and not errs, errs[:3])

      print("\n===== 3. la porte ====="); src = open(os.path.join(D, "src", "friends.js"), encoding="utf-8").read()
      check("toute réponse du serveur passe par frClean", src.count(".json()") == 2 and "frClean(fn, await r.json()" in src, src.count(".json()"))
      check("fonction inconnue : rien ne passe", await J("typeof frClean === 'function' && [frClean('fr_autre', { a: 1 }), frClean('fr_autre', 'x'), frClean('fr_pseudo_free', true)]") == [None, None, True])
      print("\n===== 4. relecture du 24/12 : diète coupée, photos, comptes, sauvegarde piégée =====")
      await pg.evaluate("S.sheet = null; S.frConfirm = null; Store.set('mealplan', { days: [{ day: 'Lundi', meals: [{ name: 'Le mien', kcal: 500 }] }] })"); await sync([post(1, "diet", VRAI["diet"])])
      await pg.evaluate("() => { const s = FR.feed[0]; s.payload = {}; s.cut = true; }"); h = await pg.evaluate("frCardH(FR.feed[0])"); check("diète gardée hors ligne sans son contenu : pas de bouton « Copier »", 'data-act="frCopy"' not in h)
      await pg.evaluate("() => { S.frConfirm = 'copy' + FR.feed[0].id; ACT.frCopy({ dataset: { v: FR.feed[0].id } }); }"); check("et ma diète n'est jamais remplacée par du vide", await J("Store.get('mealplan').days[0].meals[0].name") == "Le mien", await J("Store.get('mealplan')"))
      await sync([dict(post(2, "diet", VRAI["diet"]), cut=True)]); check("un autre compte ne peut pas envoyer de publication « coupée »", await J("FR.feed.every(x => !x.cut && x.payload.days)"))
      for n, ch in (("remonte les dossiers", f"{AMI}/../../../auth/v1/user"), ("autre dossier", "x/y.jpg"), ("adresse", "https://pirate.test/a.jpg")):
        check(f"photo, chemin qui {n} : aucune demande", await pg.evaluate("async c => { let n = 0; const f = window.fetch; window.fetch = (...a) => { n++; return f(...a); }; try { await frStorage('GET', c); } catch (e) {} window.fetch = f; return n; }", ch) == 0)
      check("photo d'un autre : ni effacée ni remplacée", await pg.evaluate("async c => { let n = 0; const f = window.fetch; window.fetch = (...a) => { n++; return f(...a); }; for (const m of ['DELETE', 'POST']) try { await frStorage(m, c, m === 'POST' ? new Blob(['x']) : undefined); } catch (e) {} window.fetch = f; return n; }", f"{AMI}/{U(1000)}.jpg") == 0)
      r = await pg.evaluate("""async c => { const f = window.fetch, out = []; for (const b of [new Blob(['<script>1</script>'], { type: 'text/html' }), new Blob([new Uint8Array(3e6)], { type: 'image/jpeg' })]) { delete FR.ph[c]; window.fetch = async () => new Response(b, { status: 200, headers: { 'Content-Type': b.type } }); frPhotoURL(c); await new Promise(r => setTimeout(r, 120)); out.push(FR.ph[c]); } window.fetch = f; return out; }""", f"{AMI}/{U(1000)}.jpg"); check("photo reçue : seulement une image, 2 Mo au plus", r == [2, 2], r)
      await pg.evaluate("localStorage.setItem('muscu_fr_out', JSON.stringify([{ i: 'a', fn: 'fr_accept', args: { p_from: 'x' }, u: 'autre-compte' }]))"); n = await pg.evaluate("async () => { let n = 0; const f = frCall; frCall = async (fn, a) => { if (fn === 'fr_accept') n++; return f(fn, a); }; try { await frSendOut(); } catch (e) {} frCall = f; return n; }"); check("action en attente d'un autre compte : pas envoyée avec le mien, gardée pour lui", n == 0 and len(await J("JSON.parse(localStorage.getItem('muscu_fr_out'))")) == 1, n)
      await pg.evaluate("localStorage.removeItem('muscu_fr_out'); FR.me = { user_id: frMeId(), prefs: {} }; frQueue('fr_essai', {}, null)"); check("mes actions en attente portent mon compte", await J("JSON.parse(localStorage.getItem('muscu_fr_out'))[0].u === frMeId()")); await pg.evaluate("localStorage.removeItem('muscu_fr_out')")
      await pg.evaluate("a => { Store.set(FR_FP + 'x', { id: '../../x', kind: 'workout', upd: 5, vis: 'friends', payload: {} }); Store.set(FR_FP + a, { id: a, kind: 'workout', upd: 5, vis: 'friends', created: 1e300, title: 'T', payload: { ex: 'x', recs: 3, muscles: [null] } }); }", U(77))
      check("publication piégée venue d'une sauvegarde : pas envoyée si elle est inutilisable", await J("frPending().map(p => p.id)") == [U(77)], await J("frPending().map(p => p.id)"))
      check("et l'écran, l'image à partager tiennent bon", await pg.evaluate("async a => { try { frMineItem(frPost(a)); const b = await frStoryPNG(a); return !!b; } catch (e) { return e.message; } }", U(77)) is True, await pg.evaluate("async a => { try { frMineItem(frPost(a)); await frStoryPNG(a); return 1; } catch (e) { return e.message; } }", U(77)))
      check("pseudo qui n'est pas du texte : vide", await J("frClean('fr_friends', [{ user_id: '" + AMI + "', pseudo: ['abc'] }])[0].pseudo") == "")
      # « On a mangé pareil » : une invitation reçue ne garde que le plat, ses 4 valeurs pour 100 g bornées, la quantité, le jour, le moment
      mi = await J("frClean('fr_meal_inbox', [{ id: '" + U(91) + "', from: '" + AMI + "', day: '2026-12-31', meal: 3, g: 350, dish: { name: '<b>Curry</b>', per100: { kcal: 148, p: 6, c: 19, f: 5, salt: 99 }, x: 1 }, piege: 1 },"
        + " { id: '" + U(92) + "', from: '" + AMI + "', day: '2026-12-31', meal: 3, g: 350, dish: { name: 'Trop', per100: { kcal: 5000, p: 6, c: 19, f: 5 } } },"
        + " { id: '" + U(93) + "', from: 'pas-un-id', day: '2026-12-31', meal: 3, g: 350, dish: { name: 'X', per100: { kcal: 1, p: 1, c: 1, f: 1 } } },"
        + " { id: '" + U(94) + "', from: '" + AMI + "', day: 'demain', meal: 9, g: 99999, dish: { name: 'X', per100: { kcal: 1, p: 1, c: 1, f: 1 } } }])")
      check("invitation repas : seuls les champs prévus passent ; valeurs folles, mauvais id, mauvais jour : refusées", len(mi) == 1 and set(mi[0]) == {"id", "from", "day", "meal", "g", "dish", "created_at"}
        and mi[0]["dish"] == {"name": "<b>Curry</b>", "per100": {"kcal": 148, "p": 6, "c": 19, "f": 5}}, mi)
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} KO"); [print("  KO :", x) for x in RES["bad"]]; sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
