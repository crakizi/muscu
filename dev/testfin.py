# Question de fin de séance (livraison 5 du bloc Exercices, option B choisie par Vuthy le 30/11).
# Partie module : dev/src/seanceend.js dans Node, mêmes cas que la copie iPhone (mobile/src/data/seance-end.cases.json).
# Partie moteur et partie écran : l'app web (Playwright), après build.py --local.
# Lancer depuis dev/ : python3 testfin.py [module] [moteur] [ecran]   (sans argument : module et moteur)
# « ecran » = l'ancienne fenêtre de fin, toutes les cases cochées : remplacée le 28/12 par « On s'arrête là ? » et « Ce qu'il restait » (testfinseance.py)
import asyncio, json, os, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__))
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
CASES = os.path.join(D, "..", "mobile", "src", "data", "seance-end.cases.json")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

def module_part():
  path = os.path.join(D, "src", "seanceend.js")
  if not os.path.exists(path): check("seanceend.js existe", False); return
  cases = json.load(open(CASES, encoding="utf-8"))
  js = open(path, encoding="utf-8").read() + "\nconst C = " + json.dumps(cases) + """;
console.log(JSON.stringify({ ch: C.changes.map(c => sessionChanges(C.tpl, c.ex)), dup: sessionChanges(C.tplDup.tpl, C.tplDup.ex),
  lines: changeLines(C.lines.changes, id => C.names[id] || id),
  sets: C.sets.map(c => (sessionChanges(C.tpl, c.ex, c.o) || { changes: [] }).changes),
  keep: C.keep.map(c => { const r = sessionChanges(C.tpl, c.ex); return applyChanges(C.tpl, r, keptOf(r, c.keys)); }),
  all: C.changes.concat(C.sets).every(c => { const r = sessionChanges(C.tpl, c.ex, c.o); return !r || (JSON.stringify(applyChanges(C.tpl, r, keptOf(r, true))) === JSON.stringify(r.next) && JSON.stringify(applyChanges(C.tpl, r, keptOf(r, []))) === JSON.stringify(C.tpl)); }) }));"""
  r = subprocess.run([NODE, "-"], input=js, capture_output=True, text=True, encoding="utf-8")
  if r.returncode: print(r.stderr[-800:]); check("seanceend.js se charge dans Node", False); return
  o = json.loads(r.stdout)
  for c, got in zip(cases["changes"], o["ch"]): check(c["why"], got == c["got"], got)
  check(cases["tplDup"]["why"], o["dup"] == cases["tplDup"]["got"], o["dup"])
  check("lignes : « ⇄ A → B », « + », « − », « Ordre changé », « 4 séries au lieu de 3 »", o["lines"] == cases["lines"]["got"], o["lines"])
  for c, got in zip(cases["sets"], o["sets"]): check("séries : " + c["why"], got == c["got"], got)
  for c, got in zip(cases["keep"], o["keep"]): check("une case par changement : " + c["why"], got == c["got"], got)
  check("tout coché = la séance du jour ; rien de coché = le programme d'avant (tous les cas)", o["all"])

PORT = int(os.environ.get("PORT", "8823")); SH = f"{D}/shots/fin/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
def START(n="Bras"): return f"(() => {{ Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}), {{ weight: 80, increment: 2.5 }})); ACT.startW({{ dataset: {{ v: '{n}' }} }}); return liveWorkout().ex.length; }})()"
def LOG(i, n=2): return f"updW(w => {{ for (let k = 0; k < {n}; k++) w.ex[{i}].sets.push({{ w: 10, r: 8, rir: 1, wu: false, t: Date.now() }}); }})"
def VAR(i): return f"exVariants(liveWorkout().ex[{i}].id).find(v => !v.current && v.key !== liveWorkout().ex[{i}].id).key"

async def web_parts(parts):
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x})"))
        except Exception as e: return f"ERREUR {str(e)[:160]}"
      async def fresh(n="Bras"):
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
        return await J(START(n))
      if "moteur" in parts: await engine_part(J, fresh)
      if "ecran" in parts and "screen_part" in globals(): await screen_part(J, pg, fresh)
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

async def engine_part(J, fresh):
  await fresh()
  check("séance sans changement : pas de question", await J("liveChanges()") is None)
  tpl = await J("program()['Bras'].ex.slice()")
  # variante après des séries : l'ancien est terminé, le nouveau dessous garde d'où il vient
  await J(LOG(1)); old1 = await J("liveWorkout().ex[1].id"); k1 = await J(VAR(1))
  await J(f"takeVar(1, '{k1}', false)")
  e2 = await J("liveWorkout().ex[2]")
  check("variante après des séries : « from » = l'ancien exercice", e2.get("from") == old1, e2)
  check("relecture : l'ancien exercice est marqué remplacé (swapped)", await J("liveWorkout().ex[1].swapped") is True)
  # variante sans série : prend la place et garde d'où elle vient
  old4 = await J("liveWorkout().ex[4].id"); k4 = await J(VAR(4))
  await J(f"takeVar(4, '{k4}', false)")
  check("variante sans série : « from » à la même place", await J("liveWorkout().ex[4].from") == old4)
  # « Pas envie » → « Juste le retirer » avec des séries : terminé et marqué retiré
  await J(LOG(3, 1)); await J("dropEx(3, false)")
  check("« Juste le retirer » avec séries : terminé et « dropped »", await J("[liveWorkout().ex[3].done, liveWorkout().ex[3].dropped]") == [True, True])
  ch = await J("liveChanges()")
  kinds = [c["k"] for c in ch.get("changes", [])] if isinstance(ch, dict) else ch
  check("changements vus : 2 variantes et 1 retrait", isinstance(ch, dict) and sorted(kinds) == ["rm", "swap", "swap"], ch)
  check("lignes prêtes pour la fenêtre (« ⇄ », « − »)", isinstance(ch, dict) and [l["sym"] for l in ch.get("lines", [])].count("⇄") == 2 and any(l["sym"] == "−" for l in ch["lines"]), ch.get("lines") if isinstance(ch, dict) else ch)
  nxt = ch["next"] if isinstance(ch, dict) else None
  wid = await J("liveWorkout()._id")
  await J("finishLive(true)")
  check("« Terminer et garder » : le modèle prend la nouvelle liste", await J("program()['Bras'].ex") == nxt, await J("program()['Bras'].ex"))
  check("« Terminer et garder » : la séance est enregistrée", await J(f"Store.get('{wid}').live") is False)
  # « juste aujourd'hui » : le modèle ne bouge pas
  await fresh(); tpl2 = await J("program()['Bras'].ex.slice()")
  await J("addExToLive('f_Plank')"); await J(LOG(0, 1))
  check("ajout : « + » dans les changements", [c["k"] for c in (await J("liveChanges()") or {}).get("changes", [])] == ["add"])
  await J("finishLive(false)")
  check("« Terminer, juste aujourd'hui » : le modèle ne change pas", await J("program()['Bras'].ex") == tpl2)
  check("« Terminer, juste aujourd'hui » : plus de séance en cours", await J("!!liveWorkout()") is False)
  # relecture : « Pas envie » puis retour à l'exercice d'origine (proposé en premier) : il reste dans le programme
  await fresh(); orig = await J("liveWorkout().ex[4].id")
  alt = await J("refuseAlts(4).find(id => id !== liveWorkout().ex[4].id)")
  await J(f"takeAlt(4, '{alt}', false)"); await J(LOG(4, 1)); await J(f"takeAlt(4, '{orig}', false)")
  check("relecture : retour à l'exercice d'origine → pas de question", await J("liveChanges()") is None, await J("liveChanges()"))
  tpl3 = await J("program()['Bras'].ex.slice()"); await J("finishLive(true)")
  check("relecture : retour à l'origine puis « garder » : programme inchangé", await J("program()['Bras'].ex") == tpl3)
  # relecture : un exercice perso supprimé pendant la séance ne revient pas dans le programme
  await fresh(); cid = (await J("saveCustomEx({ name: 'Mon exo test', prim: ['abs'], eq: 'corps' })")).get("id")
  await J(f"addExToLive('{cid}')"); await J(LOG(6, 1)); await J(f"deleteCustomEx('{cid}')")
  ch = await J("liveChanges()")
  check("relecture : exercice perso supprimé : pas de « + » ni dans la nouvelle liste", ch is None or cid not in ch.get("next", []), ch)
  await J("finishLive(true)")
  check("relecture : exercice perso supprimé : pas remis dans le programme", cid not in await J("program()['Bras'].ex"))
  # Séance libre : jamais de question
  await fresh("Séance libre"); await J("addExToLive('f_Plank')")
  check("Séance libre : pas de question", await J("liveChanges()") is None)
  # ===== une case par changement (décision du 06/12, codée le 17/12) =====
  HB = "progAddCat('hb4'); progActivate('cat_hb4')"; FULL = "updW(w => w.ex.forEach(e => { const n = planSets(program()[w.name], e.id); for (let k = 0; k < n; k++) e.sets.push({ w: 40, r: 8, rir: 2, wu: false, t: Date.now() }); }))"
  async def hb(): await fresh(); await J("(Store.del(liveWorkout()._id), " + HB.replace('; ', ', ') + ", ACT.startW({ dataset: { v: 'Haut A' } }), 0)"); await J(FULL + " || 0")
  async def keys(): return [l["key"] for l in ((await J("liveChanges()")) or {}).get("lines", [])]
  await hb(); ids = await J("liveWorkout().ex.map(e => e.id)"); t0 = await J("program()['Haut A']")
  check("programme du catalogue, séries faites = prévues : pas de question", await J("liveChanges()") is None, await J("liveChanges()"))
  await J(LOG(0, 1)); ch = await J("liveChanges()")
  check("une série en plus : « … : 4 séries au lieu de 3 »", [l["text"] for l in ch["lines"]] == [f"{await J(f'getEx({json.dumps(ids[0])}).name')} : 4 séries au lieu de 3"], ch["lines"])
  await J("addExToLive('f_Plank')"); await J(LOG(len(ids), 1)); await J("updW(o => { o.ex.splice(5, 1); })"); await J("takeAlt(1, 'f_Pushups', false)")
  K = await keys(); check("4 changements, 4 clés différentes", len(set(K)) == 4 and len(K) == 4, K)
  swap = next(k for k in K if k.startswith("swap:"))
  await J(f"finishLive({json.dumps([swap, 'sets:' + ids[0]])})"); t1 = await J("program()['Haut A']")
  check("remplacement et séries gardés ; ajout et retrait pas gardés", t1["ex"] == [swap.split(":")[2] if i == swap.split(":")[1] else i for i in ids] and t1["sets"][ids[0]] == 4, [t1["ex"], t1["sets"]])
  check("les séries prévues du remplacé suivent le remplaçant", t1["sets"].get(swap.split(":")[2]) == t0["sets"][swap.split(":")[1]], t1["sets"])
  a = await J("(d => [d.active, d.progs[d.active].name, d.progs[d.active].src])(Store.get('program'))")
  check("programme du catalogue : devient « ma version »", a[0] != "cat_hb4" and a[1].endswith("(ma version)") and a[2] == "perso", a)
  await hb(); doc0 = await J("JSON.stringify(Store.get('program'))"); await J(LOG(0, 1)); await J("addExToLive('f_Plank')"); await J("finishLive([])")
  check("aucune case cochée : le programme n'est pas touché (ni « ma version »)", await J("JSON.stringify(Store.get('program'))") == doc0 and await J("!!liveWorkout()") is False)
  await hb(); await J(LOG(0, 1)); await J("todaySet && todaySet('light', true)") if await J("typeof todaySet") == "function" else await J("updW(o => { o.light = true; })")
  check("semaine de décharge : les séries ne comptent pas comme un changement", await keys() == [], await keys())
  await hb(); await J("updW(o => { o.ex[0].sets.pop(); o.ex[1].sets = []; })")
  check("séries pas faites : jamais « 2 au lieu de 3 » (elles sont dans « pas cochées »)", await keys() == [] and (await J("uncheckedInfo().n")) >= 3, await keys())
  await J("finishLive([], 'keep')"); await J("ACT.startW({ dataset: { v: 'Haut A' } })"); await J(FULL + " || 0"); await J("updW(o => { const x = o.extra || {}; o.ex.forEach(e => { for (let k = 0; k < (x[e.id] || 0); k++) e.sets.push({ w: 40, r: 8, rir: 2, wu: false, t: Date.now() }); }); })")
  check("séries à rattraper faites la fois suivante : pas un changement", (await J("Object.keys(liveWorkout().extra || {}).length")) >= 2 and await keys() == [], [await J("liveWorkout().extra"), await keys()])
  # supersets : une case à part, et un remplaçant dans un superset n'est pas un superset « changé »
  await hb(); await J("ssLinkLive(2, 3)"); await J("addExToLive('f_Plank')"); K = await keys()
  check("superset + ajout : deux cases", len(K) == 2 and any(k.startswith("ss+") for k in K), K)
  await J(f"finishLive({json.dumps([k for k in K if k.startswith('ss+')])})"); t1 = await J("program()['Haut A']")
  check("superset gardé, ajout pas gardé", t1["ex"] == ids and sorted((t1.get("ss") or {}).keys()) == sorted(ids[2:4]), [t1["ex"], t1.get("ss")])
  await J("ACT.startW({ dataset: { v: 'Haut A' } })"); await J("takeAlt(2, 'f_Pushups', false)"); K = await keys()
  check("remplacer dans un superset : une seule case (le remplacement)", len(K) == 1 and K[0].startswith("swap:"), K)
  await J(f"finishLive({json.dumps(K)})"); t1 = await J("program()['Haut A']"); b = t1["ex"][2]
  check("… gardé : le remplaçant prend sa place dans le superset", b != ids[2] and sorted(t1["ss"].keys()) == sorted([b, ids[3]]), t1.get("ss"))
  await J("ACT.startW({ dataset: { v: 'Haut A' } })"); await J("ssUnlinkLive(2)"); await J("takeAlt(2, " + json.dumps(ids[2]) + ", false)"); K = await keys()
  check("superset retiré et remplacement : deux cases", len(K) == 2 and any(k.startswith("ss-") for k in K), K)
  await J("finishLive(" + json.dumps([k for k in K if k.startswith("ss-")]) + ")"); t1 = await J("program()['Haut A']")
  check("… superset retiré gardé, remplacement pas gardé", t1["ex"][2] == b and not (t1.get("ss") or {}), [t1["ex"], t1.get("ss")])
  # ===== relecture neuve du 17/12 =====
  # plan série par série : aller jusqu'au nombre fait (avant : une seule série ajoutée ou retirée)
  def PLAN(n): return f"(() => {{ const d = clone(Store.get('program', {{}})); d.templates = d.templates || {{}}; const t = clone(program()['Bras']); t.plan = {{ [t.ex[0]]: Array.from({{ length: {n} }}, () => ({{ r: [8, 12], t: 'n' }})) }}; t.sets = {{}}; t.ex.forEach(x => {{ t.sets[x] = {n}; }}); d.templates['Bras'] = t; Store.set('program', d); ACT.startW({{ dataset: {{ v: 'Bras' }} }}); return 0; }})()"
  async def plan(n): await fresh(); await J("(Store.del(liveWorkout()._id), 0)"); await J(PLAN(n)); return await J("program()['Bras']")
  LEN = "(t => [t.plan[t.ex[0]].length, t.sets[t.ex[0]]])(program()['Bras'])"
  await plan(3); await J(LOG(0, 5)); await J("finishLive(finKeys())"); check("plan série par série : 5 faites au lieu de 3 → 5 écrites", await J(LEN) == [5, 5], await J(LEN))
  await plan(5); await J(LOG(0, 3)); await J("updW(o => { o.pendV = 2; o.ex[0].pend = []; })"); await J("(window._sp = sxPlanOf, sxPlanOf = w => { const f = _sp(w); return id => { const e = w.ex.find(x => x.id === id && x.pend); return e ? e.sets.length + e.pend.length : f(id); }; }, 0)")
  K = await keys(); await J("finishLive(finKeys())"); check("plan série par série : 2 retirées exprès sur 5 → 3 écrites", len(K) == 1 and await J(LEN) == [3, 3], [K, await J(LEN)])
  await plan(5); await J(LOG(0, 3)); await J("updW(o => { o.ex[0].pend = []; })"); await J("(window._sp = sxPlanOf, sxPlanOf = w => { const f = _sp(w); return id => { const e = w.ex.find(x => x.id === id && x.pend); return e ? e.sets.length + e.pend.length : f(id); }; }, 0)")
  check("app iPhone plus ancienne (pas de marqueur), « Les retirer » : pas un changement du programme", await keys() == [], await keys())
  # « Ne plus me le proposer » : jamais un exercice écarté remis, le remplaçant garde sa place
  t = await plan(3); old = t["ex"][0]; await J(LOG(0, 2)); await J("hideLive(0)"); rep = (await J("program()['Bras'].ex"))[0]
  await J("addExToLive('f_Plank')"); await J("updW(o => { o.ex[o.ex.length - 1].sets.push({ w: 0, r: 0, sec: 40, wu: false, t: 1 }); })"); K = await keys()
  await J(f"finishLive({json.dumps([k for k in K if not k.startswith('rm:')])})"); ex = await J("program()['Bras'].ex")
  check("écarté, ligne « − » décochée : le remplaçant reste à sa place, l'écarté ne revient pas", "rm:" + old in K and old not in ex and ex[0] == rep and "f_Plank" in ex and len(ex) == len(t["ex"]) + 1, [old, rep, ex])
  # superset gardé avec un exercice ajouté mais décoché
  t = await plan(3); await J("addExToLive('f_Plank')"); await J("ssLinkLive(1, liveWorkout().ex.length - 1)"); K = await keys()
  await J(f"finishLive({json.dumps([k for k in K if k.startswith('ss+')])})"); t1 = await J("program()['Bras']")
  check("superset avec un ajout décoché : rien qui ne soit pas dans la séance", any(k.startswith("add:") for k in K) and t1["ex"] == t["ex"] and not (t1.get("ss") or {}), [t1["ex"], t1.get("ss")])
  # « Les marquer faites » : les valeurs de la ligne (chrono arrêté, kg / reps tapés), pas le brouillon du web
  await plan(3); await J(LOG(0, 1)); await J("updW(o => { o.ex[0].pend = [{ k: 'n', w: 22.5, r: 11, rir: 1 }, { k: 'n' }]; })"); U = [x for x in await J("uncheckedInfo().items") if x["i"] == 0][0]
  await J("finishLive(false, 'done')"); S1 = await J("workouts()[0].ex[0].sets.map(s => [s.w, s.r, s.rir])")
  check("« Les marquer faites » : kg et reps tapés dans la ligne sont notés", S1[1] == [22.5, 11, 1] and len(S1) == 3 and "22,5" in U["txt"].replace(".", ","), [U["txt"], S1])
  await plan(3); await J("addExToLive('f_Plank')"); await J("updW(o => { const e = o.ex[o.ex.length - 1]; e.sets.push({ w: 0, r: 0, sec: 30, wu: false, t: 1 }); e.pend = [{ k: 'n', sec: 41 }]; })")
  n = await J("sxUnchecked([{ id: 'f_Plank', sets: [1] }], () => 2).length"); await J("(window._sp = sxPlanOf, sxPlanOf = w => { const f = _sp(w); return id => id === 'f_Plank' ? 2 : f(id); }, 0)")
  await J("finishLive(false, 'done')"); S1 = await J("workouts()[0].ex.find(e => e.id === 'f_Plank').sets.map(s => s.sec)"); check("« Les marquer faites » : le temps du chrono arrêté est noté", S1 == [30, 41], S1)
  # course : « Enregistrer » sans rien changer garde les secondes
  await fresh(); await J("addExToLive('f_Running_Treadmill')"); await J("updW(o => { o.ex[o.ex.length - 1].sets.push({ w: 0, r: 0, km: 2.35, sec: 765, wu: false, rir: null, t: 1 }); })"); n = await J("liveWorkout().ex.length - 1")
  # onglet Séance pareil que l'iPhone (17/12) : on ouvre la case km de la ligne notée, puis on ferme le pavé sans rien taper
  await J("(S.tab = 'workout', render(), ACT.svCell({ dataset: { i: " + str(n) + ", r: 0, f: 'km' } }), ACT.svPadClose(), 0)"); z = await J(f"liveWorkout().ex[{n}].sets[0]")
  check("course de 12:45 corrigée sans rien toucher : toujours 12:45", z["sec"] == 765 and z["km"] == 2.35, z)
  # sélecteur « Remplacer » et « Utiliser » : gardent aussi d'où vient l'exercice
  await fresh(); o0 = await J("liveWorkout().ex[0].id")
  await J("ACT.pickEx({ dataset: { v: 'f_Plank', mode: 'swap', i: '0' } })")
  check("sélecteur « remplacer » : « from »", await J("liveWorkout().ex[0].from") == o0)
  o1 = await J("liveWorkout().ex[1].id")
  await J("ACT.useVar({ dataset: { i: '1', v: 'f_Plank' } })")
  check("« Utiliser » une variante : « from »", await J("liveWorkout().ex[1].from") == o1)

async def screen_part(J, pg, fresh):
  async def tab(): await J("(S.tab = 'workout', render(), 0)"); await pg.wait_for_timeout(200)
  # sans changement : « Terminer la séance » finit tout de suite, comme avant (bloc 2 : toutes les séries prévues faites,
  # sinon la fenêtre propose les séries pas cochées — prévues = réglées, sinon celles de la dernière fois, sinon 3)
  await fresh(); await tab(); await J("updW(w => w.ex.forEach(e => { const n = planSets(program()[w.name], e.id); for (let k = 0; k < n; k++) e.sets.push({ w: 10, r: 8, rir: 1, wu: false, t: Date.now() }); }))"); nb = await J("workouts().length")
  await pg.click("#app [data-act=svFinish]"); await pg.wait_for_timeout(300)
  check("sans changement ni série pas cochée : fin immédiate, pas de fenêtre", await J("!!liveWorkout()") is False and await J("S.sheet") is None and await J("workouts().length") == nb)
  # avec des changements : une seule fenêtre (maquette B)
  await fresh(); await tab(); await J("addExToLive('f_Plank')"); await J(LOG(0, 2)); k1 = await J(VAR(1)); await J(f"takeVar(1, '{k1}', false)")
  tpl = await J("program()['Bras'].ex.slice()")
  await pg.click("#app [data-act=svFinish]"); await pg.wait_for_timeout(300)
  txt = await pg.inner_text(".sheet") if await pg.locator(".sheet").count() else ""
  check("fenêtre : « Terminer la séance ? » et « À garder pour les prochaines fois ? »", "Terminer la séance ?" in txt and "à garder pour les prochaines fois" in txt.lower(), txt[:160])
  check("fenêtre : la ligne « + Gainage… » et la variante « … → … »", "+" in txt and await J("getEx('f_Plank').name") in txt and "→" in txt, txt[:300])
  box = ".sheet [data-act=finTog]"; on = lambda: pg.eval_on_selector_all(box, "L => L.map(e => e.getAttribute('aria-checked'))")
  check("fenêtre : une case par changement, toutes cochées au départ", await on() == ["true", "true"], await on())
  check("fenêtre : « Décoché : juste pour aujourd'hui », « Terminer » et « Continuer la séance », c'est tout", "juste pour aujourd'hui" in txt and await pg.locator(".sheet [data-act=finishKeep]").inner_text() == "Terminer" and "Continuer la séance" in txt and await pg.locator(".sheet [data-act=finishOnly]").count() == 0)
  check("fenêtre : cases faciles à toucher (44 px)", min(await pg.eval_on_selector_all(box, "L => L.map(e => e.getBoundingClientRect().height)")) >= 44)
  await pg.screenshot(path=SH + "fenetre.png")
  await J("(localStorage.setItem('muscu_theme', 'sombre'), applyTheme(), render(), 0)"); await pg.wait_for_timeout(2600)
  check("mode sombre actif pour la capture", await J("isDark()") is True)
  await pg.screenshot(path=SH + "fenetre_sombre.png")
  await J("(localStorage.setItem('muscu_theme', 'clair'), applyTheme(), render(), 0)")
  await pg.click(".sheet >> text=Continuer la séance"); await pg.wait_for_timeout(200)
  check("« Continuer la séance » : fenêtre fermée, séance toujours en cours", await J("S.sheet") is None and await J("!!liveWorkout()") is True)
  await pg.click("#app [data-act=svFinish]"); await pg.wait_for_timeout(250)
  nb = await J("workouts().length")
  await pg.dblclick(".sheet [data-act=finishKeep]"); await pg.wait_for_timeout(300)
  newtpl = await J("program()['Bras'].ex")
  check("tout coché puis « Terminer » : le modèle a l'exercice ajouté et la variante", "f_Plank" in newtpl and newtpl != tpl, newtpl)
  check("double toucher : une seule séance enregistrée", await J("workouts().length") == nb and await J("!!liveWorkout()") is False)
  # « Terminer, juste aujourd'hui » : modèle inchangé
  await fresh(); await tab(); tpl = await J("program()['Bras'].ex.slice()")
  await J("addExToLive('f_Plank')"); await J(LOG(0, 1))
  await pg.click("#app [data-act=svFinish]"); await pg.wait_for_timeout(250)
  await pg.click(".sheet [data-act=finTog]"); await pg.wait_for_timeout(150); await pg.screenshot(path=SH + "fenetre_decochee.png")
  check("une case se décoche", await pg.get_attribute(".sheet [data-act=finTog]", "aria-checked") == "false")
  await pg.click(".sheet [data-act=finishKeep]"); await pg.wait_for_timeout(300)
  check("tout décoché puis « Terminer » : modèle inchangé, séance enregistrée", await J("program()['Bras'].ex") == tpl and await J("!!liveWorkout()") is False)
  # la fiche n'a plus la case « Garder pour mes prochaines séances »
  await fresh(); await tab()
  await J("(openSheet(exMuscleSheet(liveWorkout().ex[0].id, 0)), 0)"); await pg.wait_for_timeout(300)
  st = await pg.inner_text(".sheet")
  check("fiche : plus de case « Garder pour mes prochaines séances »", await pg.locator(".sheet [data-act=varKeep]").count() == 0 and "Garder pour mes prochaines séances" not in st)
  check("fiche : dit que la question viendra à la fin", "À la fin de la séance" in st, st[-200:])
  await J("(closeSheet(), 0)")

if __name__ == "__main__":
  parts = sys.argv[1:] or ["module", "moteur"]
  if "module" in parts: module_part()
  if ("moteur" in parts or "ecran" in parts) and "web_parts" in globals(): asyncio.run(web_parts(parts))
  print(f"{RES['ok']} OK, {len(RES['bad'])} échecs", RES["bad"][:6])
  sys.exit(1 if RES["bad"] else 0)
