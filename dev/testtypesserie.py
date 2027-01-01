# Types de série (décision Séance 8 du 18/12/2026) : la rangée des types sort du pavé ; le type se choisit en touchant le numéro de la
# série (feuille : chaque type en entier + une phrase, techniques avancées en bas) ; rest-pause et myo-reps s'écrivent « 6+3+2 ».
# 1. Règles : les mêmes cas envoyés à l'app iPhone (node lit mobile/src/data/seance-rows.ts et pad.ts) et au web (SVR, Chrome),
#    comparés à des attendus écrits à la main (pas recopiés de la règle).
# 2. Écran web : pavé sans rangée, feuille au toucher du numéro, saisie « 6+3+2 », données gardées, volume et records.
# Lancer : cd dev && python3 build.py --local && python3 testtypesserie.py   (PORT=… ; SHOTS=dossier pour les captures clair / sombre)
import asyncio, json, os, shutil, subprocess, sys, time

D = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(D, "..", "mobile", "src", "data"); PORT = int(os.environ.get("PORT", "8832"))
SHOTS = os.environ.get("SHOTS", "")
CHROME = (os.environ.get("CHROME") or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
NODE = shutil.which("node") or os.path.expanduser("~/.local/node/bin/node")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:400]})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

BASE = dict(sets=[], pend=None, prev=None, planK=None, planN=3, sug=None, rr=[8, 12], mt="wr", step=2.5, eq="barre", sib=None, bw=80, start=None, bar=20)
X = lambda **k: {**BASE, **k}
# [nom, expression évaluée avec R = les règles, attendu écrit à la main]
CASES = [
  ["noms des 4 types", "R.TYPES.map(x => x[2])", ["Normale", "Échauffement", "Drop set", "À l'échec"]],
  ["noms des 7 techniques avancées", "R.TECH.map(x => x[2])", ["Rest-pause", "Myo-reps", "Pause", "Tempo", "Partielles", "AMRAP", "Négatives"]],
  ["lettres des techniques", "R.TECH.map(x => x[1])", ["RP", "M", "P", "T", "½", "A", "N"]],
  ["ancien drop set / échec / normale / échauffement gardés", "[{k:'d'},{k:'f'},{},{wu:true}].map(R.kindOf)", ["d", "f", "n", "w"]],
  ["type inconnu = normale ; échauffement passe avant le type", "[{k:'zz'},{wu:true,k:'rp'},{k:'ng'}].map(R.kindOf)", ["n", "w", "ng"]],
  ["« 6+3+2 » = 11 reps", "R.parseReps('6+3+2')", {"r": 11, "rp": [6, 3, 2]}],
  ["« 8 » = 8 reps sans mini-séries", "R.parseReps('8')", {"r": 8, "rp": None}],
  ["pavé : 6 + 3 + 2", "['6','+','3','+','2'].reduce((s,k) => R.padKey(s,k,'rp'), {text:'8',fresh:true}).text", "6+3+2"],
  ["pavé : « + » sur la case grise garde son nombre", "['+','3'].reduce((s,k) => R.padKey(s,k,'rp'), {text:'8',fresh:true}).text", "8+3"],
  ["pavé : pas deux « + » de suite", "['+','+','3'].reduce((s,k) => R.padKey(s,k,'rp'), {text:'6',fresh:false}).text", "6+3"],
  ["pavé des reps normales : pas de « + »", "R.padKey({text:'8',fresh:false},'+','r').text", "8"],
  ["case « rp » : total", "R.cellVal('rp','12+4+4')", 20],
  ["tableau : 1, RP, 3", f"R.buildRows({json.dumps(X(sets=[{'w': 80, 'r': 8, 'wu': False}, {'w': 80, 'r': 11, 'wu': False, 'k': 'rp', 'rp': [6, 3, 2]}], pend=[{'k': 'n'}]))}).map(r => r.label)", ["1", "RP", "3"]],
  ["tableau : mini-séries dans la ligne", f"R.buildRows({json.dumps(X(sets=[{'w': 80, 'r': 11, 'wu': False, 'k': 'rp', 'rp': [6, 3, 2]}]))})[0].vals", {"w": 80, "r": 11, "sec": None, "km": None, "rp": [6, 3, 2]}],
  ["nom dans le pavé", f"R.kindName(R.buildRows({json.dumps(X(sets=[{'w': 80, 'r': 8, 'wu': False}], pend=[{'k': 'my'}]))})[1])", "série 2 · Myo-reps"],
  ["nom lu à voix haute", f"R.kindSay(R.buildRows({json.dumps(X(pend=[{'k': 'pt'}]))})[0])", "Série 1 en Partielles"],
  ["gris : les mini-séries de la dernière fois", f"R.buildRows({json.dumps(X(prev=[{'w': 80, 'r': 11, 'wu': False, 'k': 'rp', 'rp': [6, 3, 2]}], pend=[{'k': 'rp'}]))})[0].vals.rp", [6, 3, 2]],
  ["taper « 6+3+2 » dans une ligne rest-pause", f"R.typeReps(R.buildRows({json.dumps(X(pend=[{'k': 'rp', 'w': 80}]))}), 0, R.parseReps('6+3+2'))", [{"k": "rp", "w": 80, "r": 11, "rp": [6, 3, 2]}]],
  ["taper « 6+3+2 » dans une ligne normale : seulement le total", f"R.typeReps(R.buildRows({json.dumps(X(pend=[{'k': 'n', 'w': 80}]))}), 0, R.parseReps('6+3+2'))", [{"k": "n", "w": 80, "r": 11}]],
  ["✓ : la série notée", f"R.afterLog(R.buildRows({json.dumps(X(pend=[{'k': 'rp', 'w': 80, 'r': 11, 'rp': [6, 3, 2]}]))}), 0).set", {"w": 80, "r": 11, "wu": False, "k": "rp", "rp": [6, 3, 2]}],
  ["passer en normale efface les mini-séries", f"R.setKindPending(R.buildRows({json.dumps(X(pend=[{'k': 'rp', 'w': 80, 'r': 11, 'rp': [6, 3, 2]}]))}), 0, 'n')", [{"k": "n", "w": 80, "r": 11}]],
  ["série notée → à l'échec", "R.kindPatch({w:80,r:11,wu:false,k:'rp',rp:[6,3,2],rir:1}, 'f')", {"w": 80, "r": 11, "wu": False, "k": "f", "rir": 1}],
  ["série notée → échauffement", "R.kindPatch({w:80,r:8,wu:false,k:'d',rir:1}, 'w')", {"w": 80, "r": 8, "wu": True, "rir": None}],
]
BODY = "const out = CASES.map(c => { try { return eval(c[1]); } catch (e) { return 'ERREUR ' + e.message; } });"
DATA = f"const CASES = {json.dumps(CASES)};"

def node_side():
  src = "import * as A from './seance-rows.ts'; import * as B from './pad.ts';\nconst R = { ...A, ...B };\n" + DATA + "\n" + BODY + "\nconsole.log(JSON.stringify(out));"
  f = os.path.join(M, "_types.tmp.mjs"); open(f, "w", encoding="utf-8").write(src)
  try: r = subprocess.run([NODE, "--experimental-strip-types", "--no-warnings", f], capture_output=True, text=True, cwd=M)
  finally: os.remove(f)
  if r.returncode: print(r.stderr[-1200:]); return None
  return json.loads(r.stdout.strip().splitlines()[-1])

def rules(o, side):
  if not o: check(f"{side} : les règles se chargent", False); return
  for c, got in zip(CASES, o): check(f"{side} · {c[0]}", got == c[2], got)

async def web_side():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR"); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:220]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def click(sel, wait=250): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def theme(dark):
        await pg.emulate_media(color_scheme="dark" if dark else "light"); await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); typeof applyTheme === 'function' && applyTheme()"); await pg.wait_for_timeout(250)
      async def shot(n, both=True):
        if not SHOTS: return
        for dark in ([False, True] if both else [False]):
          await theme(dark); await pg.screenshot(path=os.path.join(SHOTS, n + ("-sombre" if dark else "-clair") + ".png"))
        await theme(False)
      await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(500)
      rules(json.loads(await pg.evaluate("(() => { const R = SVR; " + DATA + BODY + " return JSON.stringify(out); })()")), "web")
      await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(700)
      await A("ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(200)
      await A("ACT.startW({ dataset: { v: 'Jambes' } })"); await pg.wait_for_timeout(400)
      check("séance Jambes commencée (squat en premier)", await J("liveWorkout().ex[0].id") == "squat", await J("liveWorkout() && liveWorkout().ex.map(e => e.id)"))
      async def sheet_txt(): return (await pg.inner_text("#sheet .sheet")) if await pg.locator("#sheet .sheet").count() else ""
      async def row(i): return await J(f"svRows({i}).findIndex(x => !x.logged && x.kind !== 'w')")
      async def keys(ks):
        for c in ks: await pg.click(f".svpad [data-act=svKey][data-v='{c}']")
        await pg.wait_for_timeout(120)

      # 1. le pavé : plus de rangée des types
      k = await row(0); await click(f"[data-act=svCell][data-i='0'][data-r='{k}'][data-f=w]", 200)
      check("le pavé s'ouvre", await pg.locator(".svpad").count() == 1)
      check("le pavé n'a plus la rangée des types", await pg.locator(".svpad .svkinds, .svpad [data-act=svKind]").count() == 0)
      padt = await pg.inner_text(".svpad")
      check("le pavé ne montre plus « Normale / Drop set / Échec »", not any(w in padt for w in ["Normale", "Drop set", "Échec"]), padt)
      await shot("t1-pave-sans-rangee")
      await A("svClose()"); await pg.wait_for_timeout(150)

      # 2. toucher le numéro : la feuille
      await click(f"[data-act=svNum][data-i='0'][data-r='{k}']", 300)
      t = await J("document.querySelector('#sheet .sheet') ? document.querySelector('#sheet .sheet').textContent : ''") or ""
      check("toucher le numéro ouvre la feuille « Type de série »", "Type de série" in t, t[:200])
      check("11 types dans la feuille", await pg.locator("#sheet .svtype").count() == 11, await pg.locator("#sheet .svtype").count())
      names = await J("[...document.querySelectorAll('#sheet .svtype b')].map(x => x.textContent)")
      check("chaque type écrit en entier, techniques avancées en bas", names == ["Normale", "Échauffement", "Drop set", "À l'échec", "Rest-pause", "Myo-reps", "Pause", "Tempo", "Partielles", "AMRAP", "Négatives"], names)
      check("titre « Techniques avancées » avant les techniques", "Techniques avancées" in t and t.index("Techniques avancées") > t.index("À l'échec") and t.index("Techniques avancées") < t.index("Rest-pause"))
      whys = await J("[...document.querySelectorAll('#sheet .svtype .xs')].map(x => x.textContent)")
      check("une phrase d'explication sous chaque type", len(whys) == 11 and all(len(w) > 20 for w in whys), whys[:3])
      check("« Retirer la série » en bas de la feuille", "Retirer la série" in t and t.index("Retirer la série") > t.index("Négatives"))
      check("le type actuel est coché (Normale)", await J("document.querySelector('#sheet .svtype.on b').textContent") == "Normale")
      check("pas de rouge pour les techniques (gris neutre)", await J("getComputedStyle(document.querySelector('#sheet .svtype[data-v=rp] .svnum')).color") == await J("getComputedStyle(document.body).color"),
            [await J("getComputedStyle(document.querySelector('#sheet .svtype[data-v=rp] .svnum')).color"), await J("getComputedStyle(document.body).color")])
      await shot("t2-feuille-types")
      await pg.evaluate("document.querySelector('#sheet .sheet') && (document.querySelector('#sheet .sheet').scrollTop = 9999)"); await pg.wait_for_timeout(150)
      await shot("t3-feuille-techniques-en-bas")

      # 3. rest-pause : le pavé s'ouvre sur les reps avec « + »
      prior = await J("svPrior(liveWorkout(), liveWorkout().ex[0])")
      maxR = int(prior["maxR"]) if prior else 10; part = max(2, maxR - 1)
      await click("#sheet .svtype[data-v=rp]", 350)
      check("rest-pause choisi : la ligne s'appelle RP", await J(f"svRows(0)[{k}].label") == "RP" and await J(f"svRows(0)[{k}].kind") == "rp")
      check("le pavé s'ouvre tout seul sur les reps", await J("svSt().focus") == {"i": 0, "row": k, "field": "r"}, await J("svSt().focus"))
      check("la touche « + » remplace la virgule", await pg.locator(".svpad [data-act=svKey][data-v='+']").count() == 1 and await pg.locator(".svpad [data-act=svKey][data-v=',']").count() == 0)
      check("le pavé dit « série 1 · Rest-pause »", "Rest-pause" in await pg.inner_text(".svpad"), await pg.inner_text(".svpad"))
      await keys([*str(part), "+", *str(part), "+", "2"])
      typed = f"{part}+{part}+2"
      check(f"le pavé affiche « {typed} »", typed in await pg.inner_text(f".svrw[data-i='0'][data-r='{k}']"), await pg.inner_text(f".svrw[data-i='0'][data-r='{k}']"))
      await shot("t4-saisie-6-3-2")
      # charge légère (pas de record de charge) : 20 kg
      await A("svClose()"); await click(f"[data-act=svCell][data-i='0'][data-r='{k}'][data-f=w]", 150); await keys(["2", "0"]); await A("svClose()"); await pg.wait_for_timeout(150)
      n0 = await J("liveWorkout().ex[0].sets.length")
      await click(f"[data-act=svOk][data-i='0'][data-r='{k}']", 450)
      if "C'est bon ?" in await sheet_txt(): await click("#sheet [data-act=svBigOk]", 400)
      s = await J("liveWorkout().ex[0].sets.slice(-1)[0]")
      check(f"✓ : série notée r = total, rp = mini-séries, k = rp", await J("liveWorkout().ex[0].sets.length") == n0 + 1 and s.get("k") == "rp" and s.get("rp") == [part, part, 2] and s.get("r") == 2 * part + 2 and s.get("w") == 20, s)
      li = await J(f"svRows(0).findIndex(r => r.logged && r.idx === {n0})")
      check(f"la ligne notée affiche « {typed} »", typed in await pg.inner_text(f".svrw[data-i='0'][data-r='{li}']"), await pg.inner_text(f".svrw[data-i='0'][data-r='{li}']"))
      tot = await J("SVR.liveTotals(liveWorkout().ex.map(e => ({ sets: e.sets, mt: mtOf(e.id) })))")
      vol_sans = await J(f"SVR.liveTotals(liveWorkout().ex.map((e, i) => ({{ sets: i === 0 ? e.sets.slice(0, -1) : e.sets, mt: mtOf(e.id) }})))")
      check("volume : la série compte le total des reps (20 kg × total)", tot["vol"] - vol_sans["vol"] == 20 * (2 * part + 2), [tot, vol_sans])
      rec = await J(f"svRecs(liveWorkout(), 0, 'wr')[{n0}]")
      check(f"pas de record de reps pour « {typed} » (une seule série = {part} ≤ {maxR})", rec != "reps", rec)
      check("1RM estimé : la plus longue mini-série", abs(await J("e1rm(liveWorkout().ex[0].sets.slice(-1)[0])") - 20 * (1 + part / 30)) < 0.01, await J("e1rm(liveWorkout().ex[0].sets.slice(-1)[0])"))
      check("affichage de l'historique : « 20 kg × … »", await J("fmtSet(liveWorkout().ex[0].sets.slice(-1)[0], 'wr')") == f"20 kg × {typed}", await J("fmtSet(liveWorkout().ex[0].sets.slice(-1)[0], 'wr')"))
      await pg.evaluate(f"document.querySelector(\".svrw[data-i='0'][data-r='{li}']\").scrollIntoView({{block:'center'}})"); await pg.wait_for_timeout(150)
      await shot("t5-serie-6-3-2-notee")

      # 4. série notée : changer de type par la feuille
      await click(f"[data-act=svNum][data-i='0'][data-r='{li}']", 300)
      check("feuille sur la série notée : Rest-pause coché", await J("document.querySelector('#sheet .svtype.on b').textContent") == "Rest-pause")
      await click("#sheet .svtype[data-v=f]", 300)
      s = await J(f"liveWorkout().ex[0].sets[{n0}]")
      check("→ à l'échec : k = f, mini-séries retirées, total gardé", s.get("k") == "f" and "rp" not in s and s.get("r") == 2 * part + 2, s)
      await click(f"[data-act=svNum][data-i='0'][data-r='{li}']", 300); await click("#sheet .svtype[data-v=w]", 300)
      s = await J(f"liveWorkout().ex[0].sets[{n0}]")
      check("→ échauffement : wu, plus de type", s.get("wu") is True and "k" not in s, s)
      tot2 = await J("SVR.liveTotals(liveWorkout().ex.map(e => ({ sets: e.sets, mt: mtOf(e.id) })))")
      check("l'échauffement sort du volume", tot2["vol"] == vol_sans["vol"], [tot2, vol_sans])
      await click(f"[data-act=svNum][data-i='0'][data-r='{await J('svRows(0).findIndex(r => r.logged && r.idx === ' + str(n0) + ')')}']", 300); await click("#sheet .svtype[data-v=d]", 300)

      # 5. après rechargement, les types restent
      await pg.reload(); await pg.wait_for_timeout(700); await A("ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(300)
      check("après rechargement : la série reste un drop set (D)", await J(f"svRows(0).find(r => r.logged && r.idx === {n0}).label") == "D")

      # 6. record : « Voir le record » dans la feuille
      k = await row(0); heavy = int((prior["maxW"] if prior else 100) + 5)
      await click(f"[data-act=svCell][data-i='0'][data-r='{k}'][data-f=w]", 150); await keys(list(str(heavy))); await A("svClose()")
      await click(f"[data-act=svCell][data-i='0'][data-r='{k}'][data-f=r]", 150); await keys(["3"]); await A("svClose()")
      n1 = await J("liveWorkout().ex[0].sets.length"); await click(f"[data-act=svOk][data-i='0'][data-r='{k}']", 450)
      if "C'est bon ?" in await sheet_txt(): await click("#sheet [data-act=svBigOk]", 400)
      await A("if (S.sheet) closeSheet()")
      ri = await J(f"svRows(0).findIndex(r => r.logged && r.idx === {n1})")
      check("série lourde : 🏆 à la place du numéro", "🏆" in await pg.inner_text(f".svrw[data-i='0'][data-r='{ri}'] .svcn"))
      await A("restStop()")  # (28/12) la barre de repos en grand peut couvrir la ligne du bas : on la ferme avant de toucher le numéro
      await click(f"[data-act=svNum][data-i='0'][data-r='{ri}']", 300)
      check("la feuille propose « Voir le record »", "Voir le record" in await sheet_txt(), (await sheet_txt())[:160])
      await click("#sheet [data-act=svTypeRec]", 300)
      check("« Voir le record » ouvre la bulle du record", await pg.locator(".svbub").count() == 1)
      await A("svSt().bubble = null; render()")

      # 7. « Retirer la série » depuis la feuille, avec « Annuler »
      k = await row(0); before = await J("svRows(0).length")
      await click(f"[data-act=svNum][data-i='0'][data-r='{k}']", 300); await click("#sheet [data-act=svTypeDel]", 300)
      check("« Retirer la série » : la ligne part", await J("svRows(0).length") == before - 1)
      check("bandeau « … retirée · Annuler »", "Annuler" in (await J("document.getElementById('svUndo') && document.getElementById('svUndo').innerText") or ""))
      await click("#svUndo [data-act=svUndo]", 300)
      check("« Annuler » : la ligne revient", await J("svRows(0).length") == before)

      # 8. clavier de l'ordinateur : « + »
      k = await row(1); await click(f"[data-act=svNum][data-i='1'][data-r='{k}']", 300); await click("#sheet .svtype[data-v=my]", 350)
      for c in "12+4+4": await pg.keyboard.press(c)
      await pg.wait_for_timeout(150)
      check("clavier : « 12+4+4 » tapé avec la touche +", "12+4+4" in await pg.inner_text(f".svrw[data-i='1'][data-r='{k}']"), await pg.inner_text(f".svrw[data-i='1'][data-r='{k}']"))
      await A("svClose()"); await pg.wait_for_timeout(150)
      check("ligne à faire : r = 20, rp = [12, 4, 4] gardés", await J(f"(liveWorkout().ex[1].pend || []).find(p => p.k === 'my')") and (await J(f"(liveWorkout().ex[1].pend || []).find(p => p.k === 'my')")).get("rp") == [12, 4, 4], await J("liveWorkout().ex[1].pend"))
      check("tableau pour Excel : type « Myo-reps (12+4+4) » lisible", "Myo-reps (12+4+4)" in await J("(() => { const s = { w: 50, r: 20, k: 'my', rp: [12, 4, 4] }; return typeof SVR !== 'undefined' ? `${SVR.typeOf(s.k)[2]} (${s.rp.join('+')})` : ''; })()"))
      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

def main():
  rules(node_side(), "iPhone")
  asyncio.run(web_side())
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)")
  for x in RES["bad"]: print("  -", x)
  sys.exit(1 if RES["bad"] else 0)

main()
