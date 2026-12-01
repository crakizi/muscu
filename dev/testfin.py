# Question de fin de séance (livraison 5 du bloc Exercices, option B choisie par Vuthy le 30/11).
# Partie module : dev/src/seanceend.js dans Node, mêmes cas que la copie iPhone (mobile/src/data/seance-end.cases.json).
# Partie moteur et partie écran : l'app web (Playwright), après build.py --local.
# Lancer depuis dev/ : python3 testfin.py [module] [moteur] [ecran]   (sans argument : tout)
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
  lines: changeLines(C.lines.changes, id => C.names[id] || id) }));"""
  r = subprocess.run([NODE, "-e", js], capture_output=True, text=True)
  if r.returncode: print(r.stderr[-800:]); check("seanceend.js se charge dans Node", False); return
  o = json.loads(r.stdout)
  for c, got in zip(cases["changes"], o["ch"]): check(c["why"], got == c["got"], got)
  check(cases["tplDup"]["why"], o["dup"] == cases["tplDup"]["got"], o["dup"])
  check("lignes : « ⇄ A → B », « + », « − », « Ordre changé »", o["lines"] == cases["lines"]["got"], o["lines"])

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
  await pg.click("#app [data-act=finishAsk] >> nth=-1"); await pg.wait_for_timeout(300)
  check("sans changement ni série pas cochée : fin immédiate, pas de fenêtre", await J("!!liveWorkout()") is False and await J("S.sheet") is None and await J("workouts().length") == nb)
  # avec des changements : une seule fenêtre (maquette B)
  await fresh(); await tab(); await J("addExToLive('f_Plank')"); await J(LOG(0, 2)); k1 = await J(VAR(1)); await J(f"takeVar(1, '{k1}', false)")
  tpl = await J("program()['Bras'].ex.slice()")
  await pg.click("#app [data-act=finishAsk] >> nth=-1"); await pg.wait_for_timeout(300)
  txt = await pg.inner_text(".sheet") if await pg.locator(".sheet").count() else ""
  check("fenêtre : « Terminer la séance ? » et « Changé aujourd'hui »", "Terminer la séance ?" in txt and "changé aujourd'hui" in txt.lower(), txt[:160])
  check("fenêtre : la ligne « + Gainage… » et la variante « … → … »", "+" in txt and await J("getEx('f_Plank').name") in txt and "→" in txt, txt[:300])
  check("fenêtre : « Les garder pour tes prochaines séances Bras ? »", "Les garder pour tes prochaines séances Bras ?" in txt)
  check("fenêtre : les deux boutons et « Continuer la séance »", "Terminer et garder" in txt and "Terminer, juste aujourd'hui" in txt and "Continuer la séance" in txt)
  await pg.screenshot(path=SH + "fenetre.png")
  await J("(localStorage.setItem('muscu_theme', 'sombre'), applyTheme(), render(), 0)"); await pg.wait_for_timeout(2600)
  check("mode sombre actif pour la capture", await J("isDark()") is True)
  await pg.screenshot(path=SH + "fenetre_sombre.png")
  await J("(localStorage.setItem('muscu_theme', 'clair'), applyTheme(), render(), 0)")
  await pg.click(".sheet >> text=Continuer la séance"); await pg.wait_for_timeout(200)
  check("« Continuer la séance » : fenêtre fermée, séance toujours en cours", await J("S.sheet") is None and await J("!!liveWorkout()") is True)
  await pg.click("#app [data-act=finishAsk] >> nth=-1"); await pg.wait_for_timeout(250)
  nb = await J("workouts().length")
  await pg.dblclick(".sheet [data-act=finishKeep]"); await pg.wait_for_timeout(300)
  newtpl = await J("program()['Bras'].ex")
  check("« Terminer et garder » : le modèle a l'exercice ajouté et la variante", "f_Plank" in newtpl and newtpl != tpl, newtpl)
  check("double toucher : une seule séance enregistrée", await J("workouts().length") == nb and await J("!!liveWorkout()") is False)
  # « Terminer, juste aujourd'hui » : modèle inchangé
  await fresh(); await tab(); tpl = await J("program()['Bras'].ex.slice()")
  await J("addExToLive('f_Plank')"); await J(LOG(0, 1))
  await pg.click("#app [data-act=finishAsk] >> nth=-1"); await pg.wait_for_timeout(250)
  await pg.click(".sheet [data-act=finishOnly]"); await pg.wait_for_timeout(300)
  check("« Terminer, juste aujourd'hui » : modèle inchangé, séance enregistrée", await J("program()['Bras'].ex") == tpl and await J("!!liveWorkout()") is False)
  # la fiche n'a plus la case « Garder pour mes prochaines séances »
  await fresh(); await tab()
  await J("(openSheet(exMuscleSheet(liveWorkout().ex[0].id, 0)), 0)"); await pg.wait_for_timeout(300)
  st = await pg.inner_text(".sheet")
  check("fiche : plus de case « Garder pour mes prochaines séances »", await pg.locator(".sheet [data-act=varKeep]").count() == 0 and "Garder pour mes prochaines séances" not in st)
  check("fiche : dit que la question viendra à la fin", "À la fin de la séance" in st, st[-200:])
  await J("(closeSheet(), 0)")

if __name__ == "__main__":
  parts = sys.argv[1:] or ["module", "moteur", "ecran"]
  if "module" in parts: module_part()
  if ("moteur" in parts or "ecran" in parts) and "web_parts" in globals(): asyncio.run(web_parts(parts))
  print(f"{RES['ok']} OK, {len(RES['bad'])} échecs", RES["bad"][:6])
  sys.exit(1 if RES["bad"] else 0)
