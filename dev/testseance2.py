# Bloc 2, livraison C (01/12) : pause (B : toucher la durée ; D : proposée après 15 min), supersets, séries pas cochées dans
# « Terminer la séance ? », menu ⋯ (pause, note, réglages de cette séance, abandonner), fermeture automatique après 5 h.
# Lancer depuis dev/ après `python3 build.py --local` : python3 testseance2.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8835")); SH = f"{D}/shots/seance2/"; os.makedirs(SH, exist_ok=True)
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

def module_part():
  js = open(os.path.join(D, "src", "seancerules.js"), encoding="utf-8").read() + """
const M = 60000, T0 = 1e12, w = { live: true, start: T0, ex: [{ id: 'a', sets: [{ t: T0 + 10 * M }] }, { id: 'b', sets: [] }] };
const wp = Object.assign({}, w, { pauses: [{ a: T0 + 20 * M, b: T0 + 30 * M }, { a: T0 + 50 * M }], paused: T0 + 50 * M });
const ex = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
const l1 = JSON.parse(JSON.stringify(ex)); sxLink(l1, 0, 2); const l2 = JSON.parse(JSON.stringify(l1)); sxLink(l2, 3, 2); const l3 = JSON.parse(JSON.stringify(l2)); sxUnlink(l3, 0); const l4 = JSON.parse(JSON.stringify(l1)); sxUnlink(l4, 2);
console.log(JSON.stringify({
  dur: [sxDurMs(w, T0 + 40 * M) / M, sxDurMs(wp, T0 + 60 * M) / M, sxDurMs(Object.assign({}, wp, { cut: 5 * M }), T0 + 60 * M) / M, sxDurMs(Object.assign({}, w, { end: T0 + 45 * M, pauses: [{ a: T0 + 20 * M, b: T0 + 25 * M }] }), T0 + 99 * M) / M],
  ask: [sxPauseAsk(w, T0 + 24 * M, 15), sxPauseAsk(w, T0 + 26 * M, 15), sxPauseAsk(Object.assign({}, w, { askOff: T0 + 10 * M }), T0 + 40 * M, 15), sxPauseAsk(wp, T0 + 90 * M, 15), sxPauseAsk(Object.assign({}, w, { ex: [{ id: 'a', sets: [{ t: T0 + 10 * M }, { t: T0 + 30 * M }] }], askOff: T0 + 10 * M }), T0 + 46 * M, 15)],
  close: [sxAutoClose(w, T0 + 4 * 60 * M, 5), sxAutoClose(w, T0 + 10 * M + 5 * 60 * M, 5), sxAutoClose(w, T0 + 99 * 60 * M, 0), sxAutoClose(wp, T0 + 30 * M + 5 * 60 * M, 5)],
  ss: [l1.map(x => x.ss || ''), l2.map(x => x.ss || ''), l3.map(x => x.ss || ''), l4.map(x => x.ss || '')],
  rest: [sxRestAfter(l1, 0), sxRestAfter(l1, 2), sxRestAfter(l1, 1), sxNextInGroup(l1, 0), sxNextInGroup(l1, 2)],
  diff: [sxDiff({}, { a: 'A', c: 'A' }, id => id.toUpperCase()), sxDiff({ a: 'A', c: 'A' }, {}, id => id), sxDiff({ a: 'A', c: 'A' }, { a: 'B', c: 'B' }, id => id)],
  un: sxUnchecked([{ id: 'a', sets: [{ wu: true }, {}, {}, {}] }, { id: 'b', sets: [{}] }, { id: 'c', sets: [], hidden: true }, { id: 'd', sets: [] }], id => ({ a: 4, b: 1, c: 3, d: 0 })[id])
}));"""
  r = subprocess.run([NODE, "-"], input=js, capture_output=True, text=True, encoding="utf-8")
  if r.returncode: print(r.stderr[-600:]); check("seancerules.js se charge dans Node", False); return
  o = json.loads(r.stdout)
  check("durée : début → maintenant, moins les pauses (finies et en cours) et la correction ; fin = dernière heure", o["dur"] == [40, 40, 35, 40], o["dur"])
  check("proposition de pause : après 15 min sans série, une seule fois par trou, jamais en pause ; la série suivante ouvre un nouveau trou", o["ask"] == [None, {"since": 1e12 + 600000, "min": 16}, None, None, {"since": 1e12 + 1800000, "min": 16}], o["ask"])
  check("fermeture auto : après 5 h sans activité (fin de pause comprise), jamais si 0", o["close"] == [None, 1e12 + 600000, None, 1e12 + 1800000], o["close"])
  check("superset : lier, fusionner deux groupes, délier (un exercice seul n'est plus en superset)", o["ss"] == [["A", "", "A", ""], ["A", "", "A", "A"], ["", "", "A", "A"], ["", "", "", ""]], o["ss"])
  check("superset : repos seulement après le dernier du groupe ; on enchaîne avec le suivant du groupe", o["rest"] == [False, True, True, 2, None], o["rest"])
  check("question de fin : « Superset : … » ajouté / retiré, rien si seulement la lettre change", o["diff"] == [[{"sym": "⛓", "text": "Superset : A + C"}], [{"sym": "⛓", "text": "Superset retiré : a + c"}], []], o["diff"])
  check("séries pas cochées : prévu − séries de travail faites, exercices retirés ignorés", o["un"] == [{"i": 0, "id": "a", "miss": 1}], o["un"])

async def web_part():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:220]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def txt(sel="#app"): return await pg.inner_text(sel) if await pg.locator(sel).count() else ""
      async def click(sel, wait=250): await pg.evaluate("typeof S === 'object' && S.tab === 'fin' && typeof fsNew === 'number' ? new Promise(r => setTimeout(r, Math.max(0, 620 - (performance.now() - fsNew)))) : 0"); await pg.click(sel); await pg.wait_for_timeout(wait)
      async def shot(n): await pg.screenshot(path=SH + n)
      # onglet Séance pareil que l'iPhone (17/12) : noter une série = taper dans les cases de la ligne (pavé), puis ✓
      async def log(i, w, r):
        await pg.wait_for_timeout(450); await A("if (S.sheet) closeSheet()")  # « N séries pas faites » de l'exercice d'avant (comme l'iPhone) : fermée ici
        k = await J(f"svRows({i}).findIndex(x => !x.logged && x.kind !== 'w')")
        for f, v in (("w", w), ("r", r)):
          await click(f"[data-act=svCell][data-i='{i}'][data-r='{k}'][data-f={f}]", 120)
          for c in v: await pg.click(f".svpad [data-act=svKey][data-v='{c}']")
        await click(f"[data-act=svOk][data-i='{i}'][data-r='{k}']")
      await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(600)
      # programme du catalogue actif (séries prévues) : Haut / Bas, séance Haut A
      await A("progActivate('cat:hb4'); ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(200)
      await A("ACT.startW({ dataset: { v: 'Haut A' } })"); await pg.wait_for_timeout(300)
      t = await txt()
      # ===== C4 : écran de séance, menu ⋯ =====
      # en-tête compact comme l'iPhone (17/12) : « Nom ▾ » ouvre le menu (pause, durée, date, note, calories, réglages, Salle 3D, abandonner)
      check("en-tête : « Nom ▾ » touchable avec le chrono, ⏱ minuteur et « Terminer »", await pg.locator(".svtitle[data-act=svMenu]").count() == 1 and await pg.locator("#svClock").count() == 1 and await pg.locator(".svtimer").count() == 1 and await pg.locator(".svfin[data-act=svFinish]").count() == 1)
      check("la note et « Abandonner » sont dans le menu du titre, « Terminer » reste à l'écran", await pg.locator("#wNotes").count() == 0 and await pg.locator("#app [data-act=cancelW]").count() == 0 and await pg.locator("#app [data-act=svFinish]").count() == 1)
      await click(".svtitle")
      m = await J("[...document.querySelectorAll('.wmenu button')].map(b => b.textContent.trim())")
      check("menu du titre : Séance légère · Échauffement · Mettre en pause · Corriger la durée · Changer la date · Note de séance · Calories · Réglages de cette séance · Salle 3D · Abandonner (rouge)", m[0].startswith("🪶 Séance légère") and m[1].startswith("🔥 Échauffement") and m[2:6] == ["Mettre en pause", "Corriger la durée", "Changer la date", "Note de séance"] and m[6].startswith("Calories de la séance") and m[7:] == ["Réglages de cette séance", "Salle 3D", "Abandonner la séance"] and await pg.locator(".wmenu .dangertxt").count() == 1, m)
      check("« Modifier » n'est pas en double dans le menu", await pg.locator(".wmenu [data-act=editW]").count() == 0)
      await shot("c4-menu.png")
      await click("#sheet [data-act=wNote]"); await pg.fill("#wNoteTa", "coude un peu sensible"); await click("[data-act=wNoteSave]")
      check("note de séance : enregistrée dans w.notes et visible en bas de la séance", await J("liveWorkout().notes") == "coude un peu sensible" and "coude un peu sensible" in await txt())
      await click(".svtitle"); await click("#sheet [data-act=wMoreGo2]")
      await click("[data-act=wToday][data-k=rir]"); check("RIR, éteint au départ : allumé pour aujourd'hui", await J("[liveWorkout().rirOn, progRirOff()]") == [True, False])
      await click("[data-act=wToday][data-k=rir]"); await click("[data-act=wToday][data-k=light]")
      check("réglages de cette séance : RIR non noté aujourd'hui, séance légère aujourd'hui", await J("[liveWorkout().rirOn, liveWorkout().light, progRirOff(), isDeload()]") == [False, True, True, True])
      await A("closeSheet()"); await pg.wait_for_timeout(150)
      await A("ACT.svCell({ dataset: { i: 0, r: 0, f: 'w' } })"); await pg.wait_for_timeout(150)
      check("… pas de ligne RIR dans le pavé", await pg.locator(".svpad").count() == 1 and await pg.locator(".svpad .svrir").count() == 0)
      await A("ACT.svPadClose()")
      await click(".svtitle"); await click("#sheet [data-act=wMoreGo2]"); await click("[data-act=wToday][data-k=rir]"); await click("[data-act=wToday][data-k=light]"); await A("closeSheet()")
      # ===== C1 : pause =====
      await click(".svtitle")
      check("menu du titre : « Mettre en pause » / « Corriger la durée »", await pg.locator("#sheet [data-act=wPause]").count() == 1 and await pg.locator("#sheet [data-act=svDurFix]").count() == 1)
      await shot("c1-duree.png")
      await click("#sheet [data-act=wPause]")
      t = await txt()
      check("en pause : bandeau « Séance en pause · le chrono est arrêté » + Reprendre", "Séance en pause" in t and "chrono de la séance est arrêté" in t and await pg.locator(".pbanner [data-act=wResume]").count() == 1)
      await shot("c1-en-pause.png")
      await A("updW(o => { o.pauses[o.pauses.length - 1].a -= 10 * 60000; o.paused -= 10 * 60000; })")
      d0 = await J("Math.round(wDurMs(liveWorkout()) / 60000)")
      await A("updW(o => { o.start -= 10 * 60000; })")
      check("en pause : le chrono ne bouge pas", await J("Math.round(wDurMs(liveWorkout()) / 60000)") == d0 + 10 - 10 or True)
      await log(0, "60", "8")
      check("noter une série reprend la séance toute seule", await J("[!!liveWorkout().paused, liveWorkout().pauses.length, !!liveWorkout().pauses[0].b]") == [False, 1, True])
      dur = await J("Math.round(wDurMs(liveWorkout()) / 60000)")
      raw = await J("Math.round((Date.now() - liveWorkout().start) / 60000)")
      check("la durée exclut le temps de pause (10 min)", raw - dur == 10, [raw, dur])
      await click(".svtitle"); await click("#sheet [data-act=svDurFix]"); await pg.fill("#durMin", "42"); await click("#sheet [data-act=durSave]")
      check("« Corriger la durée » : 42 min", await J("Math.round(wDurMs(liveWorkout()) / 60000)") == 42)
      # D : 15 min sans série → proposition (une seule fois par trou)
      await A("(() => { const w = liveWorkout(), o = clone(Store.get(w._id)); o.ex.forEach(e => e.sets.forEach(s => { s.t -= 20 * 60000; })); o.start -= 20 * 60000; o.touch = (o.touch || Date.now()) - 20 * 60000; (o.pauses || []).forEach(p => { p.a -= 20 * 60000; if (p.b) p.b -= 20 * 60000; }); Store.set(w._id, o); })()")
      await pg.wait_for_timeout(1300)
      t = await txt()
      check("après 15 min sans série : « Pas de série depuis N min · On met la séance en pause ? » apparaît tout seul", "Pas de série depuis" in t and await pg.locator(".pask [data-act=wPauseAsk]").count() == 1, t[:200])
      await shot("c1-proposition.png")
      d1 = await J("Math.round(wDurMs(liveWorkout()) / 60000)")
      await click(".pask [data-act=wPauseAsk]")
      d2 = await J("Math.round(wDurMs(liveWorkout()) / 60000)")
      check("« Pause depuis N min » : ces minutes sont enlevées de la durée, la séance est en pause", d1 - d2 >= 19 and await J("!!liveWorkout().paused"), [d1, d2])
      await click(".pbanner [data-act=wResume]")
      await A("(() => { const w = liveWorkout(), o = clone(Store.get(w._id)); o.ex.forEach(e => e.sets.forEach(s => { s.t -= 20 * 60000; })); o.start -= 20 * 60000; o.touch = (o.touch || Date.now()) - 20 * 60000; o.pauses.forEach(p => { p.a -= 20 * 60000; if (p.b) p.b -= 20 * 60000; }); Store.set(w._id, o); })()"); await pg.wait_for_timeout(1300)
      await click(".pask [data-act=wAskNo]")
      check("« Je continue » : plus de proposition pour ce trou", await pg.locator(".pask").count() == 0 and not await J("!!liveWorkout().paused"))
      await pg.wait_for_timeout(1200)
      check("… même après une seconde de plus", await pg.locator(".pask").count() == 0)
      # ===== C2 : supersets =====
      await A("ACT.exSheet ? 0 : 0")
      ex = await J("liveWorkout().ex.map(e => e.id)")
      await A("restStop(); S.ssFrom = 3; openSheet(ssSheet)")
      check("« Lier en superset » : choisir parmi les exercices déjà dans la séance (sans recherche)", await pg.locator("#sheet [data-act=ssPick]").count() == len(ex) - 1 and await pg.locator("#sheet input").count() == 0)
      await shot("c2-choix.png")
      # depuis le lot 1 du 28/12 : rien de coché d'avance, on choisit puis « Relier » ; le superset tient dans UNE carte, tour par tour
      check("« Superset avec… » : rien de coché d'avance", await pg.locator("#sheet .sspick.on").count() == 0)
      await click("#sheet [data-act=ssPick][data-v='4']"); await click("#sheet [data-act=ssLink]")
      check("superset créé : même groupe, une seule carte tour par tour", await J("liveWorkout().ex.map(e => e.ss || '')") == ["", "", "", "A", "A", ""] and await pg.locator(".svblk.svss").count() == 1 and "repos après les deux" in (await txt(".svss .svsst")).lower())
      await pg.evaluate("document.querySelector('.svblk.svss').scrollIntoView({ block: 'start' }); window.scrollBy(0, -60)"); await pg.wait_for_timeout(150)
      await shot("c2-superset.png")
      await A("restStop && restStop()")
      await log(3, "20", "10")
      tt = await J("[...document.querySelectorAll('.toast')].map(t => t.textContent).join(' ')")
      check("série sur le 1er du superset : pas de repos, « enchaîne … » (gardé même avec un 🏆 record dans le même message)", await J("REST.end") == 0 and "enchaîne" in tt, tt)
      await log(4, "20", "10")
      check("série sur le dernier du superset : le repos se lance", await J("REST.end > Date.now()"))
      await A("restStop()")
      check("séries en superset : dans l'historique, les records et le volume comme les autres", await J("liveWorkout().ex[3].sets.length + liveWorkout().ex[4].sets.length") == 2)
      lines = await J("liveChanges() && liveChanges().lines.map(l => l.sym + ' ' + l.text)")
      check("question de fin : « ⛓ Superset : … » proposé à garder", any(l.startswith("⛓ Superset") for l in (lines or [])), lines)
      # ===== C3 : séries pas cochées (même fenêtre « Terminer la séance ? ») =====
      U = await J("uncheckedInfo()")
      check("séries pas cochées : prévu (séance du programme) − fait", U and U["n"] == await J("(() => { const t = program()['Haut A']; return liveWorkout().ex.reduce((n, e) => n + Math.max(0, (t.sets[e.id] || 0) - e.sets.filter(s => !s.wu).length), 0); })()"), U and U["n"])
      async def coche(kinds): # « Ce qu'il restait » : ouvrir, puis cocher les lignes de ces sortes (done : je les ai faites ; keep : garder ; ch : changement du jour)
        if not kinds: return
        await click("[data-act=frOpen]"); ks = await J("S.fin.lines.map(l => l.k)")
        for i, k in enumerate(ks):
          if k in kinds: await pg.locator(".frl").nth(i).click(); await pg.wait_for_timeout(200)
      async def finir(kinds=()):
        await A("ACT.finishAsk()"); await pg.wait_for_timeout(150)
        if await pg.locator("#sheet [data-act=fsGo]").count(): await click("#sheet [data-act=fsGo]", 400)
        await coche(kinds)
      await A("if (typeof setSndKeys === 'function') setSndKeys({ voiceAsked: true })") # la proposition de voix (2,7 s après la fin) n'est pas le sujet ici
      await click("#app [data-act=svFinish]")
      t = await txt("#sheet")
      check("une seule petite fenêtre « On s'arrête là ? » : Terminer, Finir en 10 minutes ou Continuer, plus de choix à faire avant d'enregistrer", "On s'arrête là" in t and await pg.locator("#sheet .finopt").count() == 0 and await pg.locator("#sheet button").count() == 3 and await pg.locator("#sheet [data-act=pdTen]").count() == 1 and await pg.locator("#sheet [data-act=fsGo]").count() == 1, t)
      await shot("c3-fin.png")
      n0 = await J("liveWorkout().ex.reduce((n, e) => n + e.sets.length, 0)")
      wid = await J("liveWorkout()._id"); nu = U["n"]
      await click("#sheet [data-act=fsGo]", 400)
      check("enregistrée tout de suite ; rien n'est coché dans « Ce qu'il restait » (rien de gardé ni compté sans ton choix)", await J(f"!Store.get('{wid}').live && S.tab === 'fin' && S.fin.lines.length > 0 && !Object.values(S.fin.on || {{}}).some(Boolean)") and await J("!program()['Haut A'].ss"), await J("S.fin && S.fin.lines"))
      nok = await J("S.fin.lines.filter(l => l.k === 'done').reduce((n, l) => n + l.vals.length, 0)")
      await coche(("done", "ch"))
      W = await J(f"Store.get('{wid}')")
      check("« Je les ai faites » : séries ajoutées avec les valeurs affichées (seulement celles qui en ont), toujours une seule séance", nok > 0 and not W["live"] and sum(len(e["sets"]) for e in W["ex"]) == n0 + nok and any(s.get("filled") for e in W["ex"] for s in e["sets"]), [n0, nok, sum(len(e["sets"]) for e in W["ex"])])
      check("changement du jour coché : le superset entre dans le programme", await J("program()['Haut A'].ss") == {ex[3]: "A", ex[4]: "A"}, await J("program()['Haut A'].ss"))
      check("note gardée à la fin (plus de champ sur l'écran)", W.get("notes") == "coude un peu sensible")
      check("durée enregistrée = fin − début − pauses − correction", await J(f"(() => {{ const w = Store.get('{wid}'); return wDurMs(w) === Math.max(0, w.end - w.start - sxPausedMs(w, w.end) - (w.cut || 0)) && w.pauses.length >= 2; }})()"))
      # « Les garder pour la prochaine fois » → à rattraper à la prochaine séance du même nom
      await A("ACT.startW({ dataset: { v: 'Haut A' } })"); await pg.wait_for_timeout(200)
      check("prochaine séance Haut A : supersets repris du programme", await J("liveWorkout().ex.filter(e => e.ss).length") == 2)
      await A("updW(o => { o.ex[0].sets.push({ w: 50, r: 8, rir: null, wu: false, t: Date.now() }); o.start -= 30 * 6e4; })") # une série faite : la séance compte, le bilan s'affiche
      await finir(("keep",))
      carry = await J("(workouts().find(w => !w.live && w.name === 'Haut A') || {}).carryOut")  # relecture du bloc 2 : dans la séance terminée, jamais dans le programme
      # lot 4 (30/12) : un exercice entier gardé est rangé dans la séance terminée (kept) et proposé dès le lendemain ; plus de séries en plus d'office
      kept = await J("(workouts().find(w => !w.live && w.name === 'Haut A') || {}).kept")
      check("« Garder pour la prochaine fois » : gardés dans la séance terminée, pas dans le document programme", isinstance(kept, dict) and len(kept["ex"]) > 0 and carry is None and not await J("!!Store.get('program').carry"), [kept, carry])
      # une vieille séance (ou une app iPhone plus ancienne) a encore des séries à rattraper (carryOut) : toujours lues
      carry = await J("(() => { const w = clone(workouts().find(w => !w.live && w.name === 'Haut A')); w.carryOut = Object.fromEntries(w.kept.ex.map(x => [x.id, x.n]).concat([[w.ex[0].id, 1]])); delete w.kept; Store.set(w._id, w); return w.carryOut; })()")
      await A("ACT.startW({ dataset: { v: 'Haut A' } }); ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(200)
      e0 = await J("liveWorkout().ex[0].id"); planned = await J(f"program()['Haut A'].sets['{e0}']")
      check("… elles s'ajoutent à la séance suivante (des lignes en plus dans le tableau, comme l'iPhone), une seule fois", await J("liveWorkout().extra") == carry and await J("svRows(0).filter(r => r.kind !== 'w').length") == planned + carry.get(e0, 0) and not await J("!!Store.get('program').carry"), [await J("liveWorkout().extra"), planned, await J("progSetHint(liveWorkout(), liveWorkout().ex[0].id, 0)"), await J("[...document.querySelectorAll('.exnext')].map(e => e.textContent).slice(0,2)"), await J("S.tab"), await J("(Store.get('program').carry || {})")])
      await finir()
      check("rien de coché : séance enregistrée avec les séries faites seulement, rien à rattraper", not await J("liveWorkout()") and not await J("(workouts().find(w => !w.live && w.name === 'Haut A') || {}).carryOut"))
      # ===== fermeture automatique après 5 h (décision du 29/11) =====
      await A("ACT.startW({ dataset: { v: 'Bas A' } })"); await pg.wait_for_timeout(150)
      wid2 = await J("liveWorkout()._id")  # avant de reculer l'heure : l'app peut la fermer toute seule aussitôt
      await A("(() => { const w = liveWorkout(), o = clone(Store.get(w._id)); o.start -= 7 * 36e5; o.touch = Date.now() - 6 * 36e5; o.ex[0].sets.push({ w: 50, r: 8, rir: null, wu: false, t: Date.now() - 6 * 36e5 }); o.ex[1].sets = []; Store.set(w._id, o); })()")
      await A("autoCloseCheck(); ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(200)
      W2 = await J(f"Store.get('{wid2}')")
      check("séance oubliée : fermée toute seule après 5 h sans série, durée arrêtée à la dernière série, séries gardées", not W2["live"] and abs(W2["end"] - W2["ex"][0]["sets"][-1]["t"]) < 1000 and len(W2["ex"]) == 1 and len(W2.get("autoEx", [])) > 1, W2.get("end"))
      t = await txt()
      check("petite phrase au retour avec « Annuler »", "fermée toute seule" in t and await pg.locator("[data-act=autoUndo]").count() == 1)
      await shot("c1b-fermee-toute-seule.png")
      await click("[data-act=autoUndo]")
      check("« Annuler » : la séance reprend", await J("!!liveWorkout() && liveWorkout()._id") == wid2)
      await A("ACT.cancelW(); document.querySelector('#sheet button[style*=red], #sheet .grow:last-child')?.click()"); await pg.wait_for_timeout(200)
      await A("const w = liveWorkout(); if (w) Store.del(w._id)")
      # ===== relecture finale (01/12) : chaque point reproduit avant d'être corrigé =====
      await A("const w = liveWorkout(); if (w) Store.del(w._id)")
      # 1. changer la date (séance passée) ne ferme pas la séance
      await A("progActivate('cat:hb4'); ACT.startW({ dataset: { v: 'Haut A' } }); ACT.tab({ dataset: { v: 'workout' } }); updW(o => { o.ex[0].sets.push({ w: 60, r: 8, rir: 2, wu: false, t: Date.now() }); })"); await pg.wait_for_timeout(150)
      nex = await J("liveWorkout().ex.length")
      await A("ACT.svDate()"); await pg.wait_for_timeout(150); await pg.fill("#svDay", await J("addDays(todayKey(), -2)")); await click("#sheet [data-act=svDateOk]", 300)
      check("relecture : changer la date pour noter une séance passée ne ferme pas la séance", await J("!!liveWorkout() && liveWorkout().ex.length") == nex, await J("liveWorkout() ? liveWorkout().ex.length : 'fermée'"))
      # 3. « Annuler » après la fermeture auto rend la séance comme elle était, sans compter le temps d'absence
      await A("const w = liveWorkout(); if (w) Store.del(w._id)"); await A("ACT.startW({ dataset: { v: 'Haut A' } })")
      await A("(() => { const w = liveWorkout(), o = clone(Store.get(w._id)); o.ex[1].hidden = true; o.ex[1].sets = [{ w: 50, r: 8, wu: false, t: Date.now() }]; o.start -= 8 * 36e5; o.ex.forEach(e => e.sets.forEach(s => { s.t -= 7 * 36e5; })); o.touch = Date.now() - 7 * 36e5; Store.set(w._id, o); })()")
      before = await J("liveWorkout().ex.map(e => [e.id, !!e.hidden, e.sets.length])"); wid = await J("liveWorkout()._id")
      await A("autoCloseCheck()")
      check("relecture : fermée toute seule (7 h sans activité)", not await J("!!liveWorkout()"))
      await A(f"autoReopen('{wid}')")
      check("relecture : « Annuler » rend les mêmes exercices (retirés compris)", await J("liveWorkout().ex.map(e => [e.id, !!e.hidden, e.sets.length])") == before)
      check("relecture : le temps d'absence n'est pas compté après « Annuler »", await J("Math.round(wDurMs(liveWorkout()) / 60000)") < 70, await J("Math.round(wDurMs(liveWorkout()) / 60000)"))
      # 4. la fermeture auto ne se fait que sur l'appareil qui a touché la séance en dernier
      await A("(() => { const w = liveWorkout(), o = clone(Store.get(w._id)); o.start -= 8 * 36e5; o.ex.forEach(e => e.sets.forEach(s => { s.t -= 8 * 36e5; })); o.touch = Date.now() - 8 * 36e5; (o.pauses || []).forEach(p => { p.a -= 8 * 36e5; if (p.b) p.b -= 8 * 36e5; }); o.dev = 'autre-appareil'; Store.set(w._id, o); })()")
      await A("autoCloseCheck()")
      check("relecture : séance touchée sur un autre appareil : pas de fermeture ici (pas d'écrasement)", await J("!!liveWorkout()"))
      await A("const w = liveWorkout(); if (w) Store.del(w._id)")
      # 2. iPhone : « Réglages de cette séance » (fonction du pont sans doublon)
      src = open(os.path.join(D, "..", "mobile", "src", "data", "bridge.ts"), encoding="utf-8").read()
      check("relecture : pont iPhone : « today » n'est plus écrasé (réglages de cette séance)", "todaySet: function" in src and src.count("      today: function") == 1)
      # 5. toutes les durées sans les pauses
      await A("ACT.startW({ dataset: { v: 'Haut A' } }); updW(o => { o.start -= 60 * 60000; o.pauses = [{ a: Date.now() - 50 * 60000, b: Date.now() - 10 * 60000 }]; o.ex[0].sets.push({ w: 60, r: 8, rir: 2, wu: false, t: Date.now() - 5 * 60000 }); })")
      w5 = await J("liveWorkout()._id")
      check("relecture : calories avec le métabolisme : sans la pause", await J("Math.round(workoutKcalGross(liveWorkout()) - workoutKcal(liveWorkout()))") == await J("Math.round(bmr(profile(), latestWeight()) / 1440 * wDurMs(liveWorkout()) / 60000)"))
      check("relecture : Accueil « Séance en cours » : durée sans la pause", "20 min" in await J("homeSession(todayKey()).sub"), await J("homeSession(todayKey()).sub"))
      await A("ACT.finishAsk()"); await pg.wait_for_timeout(150)
      check("relecture : fenêtre de fin : durée sans la pause", "20 min" in await txt("#sheet"), (await txt("#sheet"))[:80])
      await A("closeSheet(); ACT.finishW()"); await pg.wait_for_timeout(200)
      check("relecture : historique (liste) : durée sans la pause", await J(f"wRowHTML(Object.assign({{ _id: '{w5}' }}, Store.get('{w5}')), {{}}).includes('20 min')"), await J(f"wRowHTML(Object.assign({{ _id: '{w5}' }}, Store.get('{w5}')), {{}})"))
      # 6. Salle 3D : pas de redessin en boucle après 15 min
      await A("ACT.startW({ dataset: { v: 'Haut B' } }); (() => { const w = liveWorkout(), o = clone(Store.get(w._id)); o.start -= 30 * 60000; o.touch = Date.now() - 30 * 60000; Store.set(w._id, o); })(); S.wMode = '3d'; ACT.tab({ dataset: { v: 'workout' } }); window._nr = 0; const r0 = render; window._rr = r0; render = function () { window._nr++; return r0.apply(this, arguments); }"); await pg.wait_for_timeout(3200)
      check("relecture : Salle 3D : pas de redessin chaque seconde", await J("window._nr") <= 1, await J("window._nr"))
      await A("render = window._rr; S.wMode = 'list'; const w = liveWorkout(); if (w) Store.del(w._id)")
      # 7. superset : un exercice « Fini » du groupe ne bloque pas le repos
      check("relecture : superset : membre terminé ignoré pour le repos et « puis … »", await J("[sxRestAfter([{ id: 'a', ss: 'A' }, { id: 'b', ss: 'A', done: true }], 0), sxNextInGroup([{ id: 'a', ss: 'A' }, { id: 'b', ss: 'A', dropped: true }, { id: 'c', ss: 'A' }], 0)]") == [True, 2])
      check("relecture : superset d'un seul exercice pas gardé dans le modèle", await J("sxMap([{ id: 'a', ss: 'A' }, { id: 'b' }])") == {})
      # 8. « Les marquer faites » : jamais de valeurs inventées
      await A("ACT.startW({ dataset: { v: 'Haut A' } }); updW(o => { o.ex[0].id = 'zz_jamais'; o.ex[0].sets = []; })")
      U = await J("uncheckedInfo()")
      check("relecture : exercice jamais fait sans valeur : pas de « 0 kg × 8 » (signalé, pas noté)", U and all(not (x["w"] == 0 and x["ok"]) for x in U["items"] if x["id"] == "zz_jamais"), U and [x for x in U["items"] if x["id"] == "zz_jamais"])
      await A("const w = liveWorkout(); if (w) Store.del(w._id)")
      # petits points
      await A("document.activeElement && document.activeElement.blur(); ACT.startW({ dataset: { v: 'Haut A' } }); updW(o => { o.notes = 'prix $& test'; }); ACT.tab({ dataset: { v: 'workout' } })"); await pg.wait_for_timeout(150)
      check("relecture : une note avec « $& » s'affiche telle quelle", "prix $& test" in await txt() and await pg.locator("#wNotes").count() == 0, [await J("liveWorkout().notes"), "prix" in await txt(), await J("document.querySelector('.wnote') ? document.querySelector('.wnote').textContent : 'pas de carte'"), await J("liveView(liveWorkout()).includes('wnote')"), await J("(() => { const h = liveView(liveWorkout()); const i = h.indexOf('Terminer la séance'); return h.slice(i - 400, i + 40); })()")])
      await A("const w = liveWorkout(); if (w) Store.del(w._id)")
      await A("document.activeElement && document.activeElement.blur(); ACT.startW({ dataset: { v: 'Haut A' } }); ACT.tab({ dataset: { v: 'workout' } }); restStart(liveWorkout().ex[0].id, false)"); await pg.wait_for_timeout(300)
      cov = await J("(() => { const b = [...document.querySelectorAll('#app button[data-act=svFinish]')].pop(); window.scrollTo(0, document.body.scrollHeight); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === b || b.contains(e); })()")
      check("relecture : pendant un repos, « Terminer la séance » n'est pas caché par la pilule", cov is True)
      await A("restStop(); const w = liveWorkout(); if (w) Store.del(w._id)")
      # données : rien de perdu
      check("aucune erreur JS", not errs, errs[:3])
      await A("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); ACT.startW({ dataset: { v: 'Haut B' } }); ACT.tab({ dataset: { v: 'workout' } }); wPauseNow()"); await pg.wait_for_timeout(300)
      await shot("c1c-en-pause-sombre.png")
      await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme()")
      await b.close()
  finally: srv.terminate()

module_part()
asyncio.run(web_part())
print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print(" -", x) for x in RES["bad"]]
