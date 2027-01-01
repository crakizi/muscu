# Pendant la séance (lot 4 du cahier « la séance et les réglages », 30/12/2026) : src/pendant.js.
# Chaque bouton et chaque ligne des nouveaux écrans est touché pour de vrai ; aucune erreur JavaScript n'est acceptée.
# Lancer : cd dev && python3 build.py --local && PORT=8950 python3 testpendant.py   (captures : SHOTS=<dossier>, DARK=1 : en sombre ; PWA=1 : version installable)
import asyncio, json, os, socket, subprocess, sys, time
from testmodifseance import CHROME, D
PWA = bool(os.environ.get("PWA")); PAGE = "dist/index.html" if PWA else "index.local.html"
PORT = int(os.environ.get("PORT", "8950")); SHOTS = os.environ.get("SHOTS", ""); DARK = bool(os.environ.get("DARK"))
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:700]})" if info != "" and not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
SEED = r"""() => {
  const doc = clone(Store.get('program', {}));
  doc.templates = { 'Pecs / Dos': { ex: ['bench_press', 'lat_pulldown_pron', 'incline_press_machine', 'row_neutral_close', 'incline_db_curl', 'lat_raise_db'].filter(id => EX[id]), sets: {} }, 'Jambes': { ex: ['squat', 'leg_press', 'lying_leg_curl', 'leg_ext', 'calf_standing', 'hip_thrust'].filter(id => EX[id]), sets: {} } };
  Object.values(doc.templates).forEach(t => t.ex.forEach(id => { t.sets[id] = 3; })); doc.only = true; delete doc.progs; delete doc.active; Store.set('program', doc);
  workouts().forEach(w => Store.del(w._id)); Store.del('carnet');
  window.PEC = doc.templates['Pecs / Dos'].ex; window.JAM = doc.templates['Jambes'].ex;
  const one = (n, ids, d, min, w, r) => { const s = Date.now() - d * 864e5; Store.set('w-' + s, { name: n, start: s, end: s + min * 6e4, live: false, warm: {}, notes: '', ex: ids.map(id => ({ id, sets: [1, 2, 3].map(k => ({ w, r, rir: 2, wu: false, t: s + k * 6e4 })) })) }); };
  one('Jambes', JAM, 9, 50, 100, 8); one('Pecs / Dos', PEC, 8, 55, 60, 8); one('Jambes', JAM, 5, 50, 100, 8);
  window.go = (n, o) => { workouts().filter(w => w.live).forEach(w => Store.del(w._id)); S.sheet = null; renderSheet(); S.sv = null; S.svUndo = null; restStop(); if (o === 0) { render(); return; } ACT.startW({ dataset: { v: n } }); S.tab = 'workout'; if (o) updW(o); render(); scrollTo(0, 0); };
  window.L = () => liveWorkout(); window.ids = () => L().ex.map(e => e.id); window.prog = () => program()['Pecs / Dos'].ex; window.nset = () => L().ex.reduce((t, e) => t + e.sets.length, 0);
  window.fold = n => { S.sheet = null; renderSheet(); $$('.toast').forEach(x => x.remove()); };
  if (typeof setSndKeys === 'function') setSndKeys({ voiceAsked: true });
}"""
WIDE = "() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#sheet .pdm *, .pdnext, .pdputs, .pdten, .pdtag, .pdlt, .pdsep, .pdwait, .pdk')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map(e => e.className || e.tagName).slice(0, 4); }"
SMALL = "() => [...document.querySelectorAll('#sheet .pdm button, .pdputs button, .pdwait button, .pdk button')].filter(b => { const r = b.getBoundingClientRect(); return r.height && (r.height < 43.5 || r.width < 35.5); }).map(b => (b.textContent || b.className).trim().slice(0, 20)).slice(0, 5)"

async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", bypass_csp=True, color_scheme="dark" if DARK else "light")
      pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:260]}"
      async def A(x):
        r = await J(f"(() => {{ {x}; return 1; }})()")
        if r != 1: check(f"code sans erreur : {x[:60]}", False, r)
      async def tap(sel, wait=180):
        n = len(errs)
        try: await pg.locator(sel).first.click(); await pg.wait_for_timeout(wait)
        except Exception as e: check(f"toucher {sel}", False, str(e)[:160]); return
        if len(errs) > n: check(f"sans erreur après {sel}", False, errs[n:])
      async def txt(sel):
        l = pg.locator(sel); return (await l.first.inner_text()).replace("\u00a0", " ").replace("\u202f", " ") if await l.count() else ""
      async def shot(n):
        w, s = await pg.evaluate(WIDE), await pg.evaluate(SMALL); check(f"{n} : rien ne dépasse, tout se touche", not w and not s, (w, s))
        if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=os.path.join(SHOTS, n + ".png"), timeout=30000)
      async def th(r):
        f = os.path.join(D, "..", r.request.url.split("/", 3)[-1].split("?")[0]); await (r.fulfill(path=f) if os.path.exists(f) else r.abort())
      await pg.route("**/exthumbs/**", th)
      await pg.goto(f"http://127.0.0.1:{PORT}/{PAGE}", timeout=90000); await pg.wait_for_timeout(1500); pg.set_default_timeout(2500)
      await pg.evaluate("() => { localStorage.setItem('muscu_lang', 'fr'); }")
      if DARK: await pg.evaluate("() => document.documentElement.classList.add('dark')")
      await pg.evaluate(SEED); await A("go('Pecs / Dos')"); print(await J("[PEC, JAM]"))

      # ---- 1. « C'est pris ? » : faire plus tard, Annuler ----
      await tap('.svdots[data-i="0"]'); t = await txt("#sheet .pdm")
      check("menu : C'est pris ? en haut, puis 4 lignes", all(x in t for x in ["C'est pris ?", "Faire plus tard", "Prendre des haltères", "Autre exercice", "Note et réglage", "Ordre, repos, superset", "Retirer de la séance"]), t)
      await shot("01"); a = await J("ids()"); await tap('[data-act="pdLater"]'); z = await J("ids()")
      check("faire plus tard : descend d'un cran", z[:2] == [a[1], a[0]] and z[2:] == a[2:], z); check("étiquette « Reporté, c'est le suivant »", "Reporté, c'est le suivant" in await txt(".pdlt"), await txt("#app")); await shot("02")
      await tap('.svundo [data-act="svUndo"]'); check("Annuler : l'ordre d'avant, sans marque", await J("ids()") == a and not await J("L().ex.some(e => e.later)"))
      await tap(f'.svdots[data-i="{len(a) - 1}"]'); check("dernier exercice : pas de « Faire plus tard »", await pg.locator('[data-act="pdLater"]').count() == 0)
      # chaque ligne de « Ordre, repos, superset »
      await A("fold()")
      for act in ["editW", "svRestAsk", "ssAsk", "svBarAsk", "hideAsk"]:
        await tap('.svdots[data-i="0"]'); await tap('[data-act="pdMore"]'); await tap(f'#sheet [data-act="{act}"]'); check(f"Ordre… › {act} : s'ouvre", await J("!!S.sheet || !!document.querySelector('.wedits,[data-act=weDone],.we')")); await A("fold(); S.tab = 'workout'; if (S.we) S.we = null; render()")
      await tap('.svdots[data-i="0"]'); await tap('#sheet [data-act="svRmEx"]'); check("Retirer : demande d'abord", "Retirer" in await txt("#sheet")); await A("fold()")

      # ---- 2. pendant le repos : les trois points, Annuler sans arrêter le repos ----
      await A("go('Pecs / Dos')"); await tap('.svrw[data-i="0"][data-r="0"] .svco', 400); check("repos : Ensuite + ⋯", "Ensuite" in await txt("#restBar") and await pg.locator('#restBar [data-r="m"]').count() == 1, await txt("#restBar"))
      await A("S.sv.focus = null; render()"); await shot("04"); end = await J("REST.end"); await tap('#restBar [data-r="m"]'); check("⋯ de la barre : « C'est pris ? »", "Faire plus tard" in await txt("#sheet .pdm")); await shot("04b")
      nx = await J("REST.nx"); await tap('#sheet [data-act="pdLater"]'); t = await txt("#restBar"); check("barre : « passe après » et Annuler, le repos continue", "passe après" in t and "Annuler" in t and await J("REST.end") == end, t); await shot("05")
      await tap('#restBar [data-r="u"]'); check("Annuler n'arrête pas le repos", await J("REST.end") == end and await J("ids()") == a and await J("REST.nx") == nx and await J("nset()") == 1)
      # noter une série depuis : Annuler garde la série
      await tap('#restBar [data-r="m"]'); await tap('#sheet [data-act="pdLater"]'); await A("updW(o => o.ex[0].sets.push({ w: 50, r: 8, wu: false, t: Date.now() }))"); await A("ACT.pdBarUndo()"); check("Annuler garde les séries notées entre-temps", await J("nset()") == 2 and await J("ids()") == a)
      await A("restStop()")

      # ---- 3. haltères, autre exercice, « Juste aujourd'hui » ----
      await A("go('Pecs / Dos')"); await tap('.svdots[data-i="0"]'); check("app iPhone : le nom de l'exercice, jamais son code", "v_" not in await J("PDX.menu(0).db.name") and "haltères" in (await J("PDX.menu(0).db.name")).lower(), await J("PDX.menu(0).db")); check("haltères : la charge de départ est dite", "par main" in await txt('[data-act="pdDb"]'), await txt('[data-act="pdDb"]')); await tap('[data-act="pdDb"]')
      db = await J("L().ex[0]"); check("haltères à la place, charge de départ prête", db["id"] != "bench_press" and db.get("from") == "bench_press" and await J("eqKeyOf(L().ex[0].id)") == "halteres" and await J("svRows(0)[0].vals.w > 0"), db)
      check("étiquette dorée", "Juste aujourd'hui" in await txt(".pdtag")); await shot("06"); await tap('.svundo [data-act="svUndo"]'); check("Annuler : la barre revient", (await J("ids()"))[0] == "bench_press" and await pg.locator(".pdtag").count() == 0)
      await tap('.svdots[data-i="0"]'); await tap('[data-act="pdOther"]'); n = await pg.locator(".pdr").count(); check("autre exercice : quatre idées", n == 4, n); await shot("03")
      await tap('[data-act="pdFind"]'); check("chercher un autre exercice : la fenêtre complète", await pg.locator(".rp").count() == 1); await A("fold()")
      await tap('.svdots[data-i="0"]'); await tap('[data-act="pdOther"]'); await tap('.pdr [data-act="pdTake"]'); check("Prendre : remplacé", (await J("ids()"))[0] != "bench_press"); await A("ACT.svUndo()")
      await tap('.svdots[data-i="0"]'); await tap('[data-act="pdOther"]'); await tap('.pdback'); check("retour : rien n'a changé", await J("!S.sheet") and (await J("ids()"))[0] == "bench_press")
      p0 = await J("prog()"); await tap('.svdots[data-i="0"]'); await tap('[data-act="pdDb"]'); did = (await J("ids()"))[0]; await A("S.svUndo = null; render()"); await tap(".pdtag"); t = await txt("#sheet .pdm"); check("bulle : deux photos, Aujourd'hui / Toujours, Remettre la barre", all(x in t for x in ["Barre", "Haltères", "Aujourd'hui", "Toujours", "Remettre la barre"]), t); await shot("07")
      await tap('#sheet .pdseg .on'); check("Aujourd'hui : le programme ne change pas", await J("prog()") == p0 and await J("!S.sheet"))
      await tap(".pdtag"); await tap('[data-act="pdBack"]'); check("Remettre la barre", (await J("ids()"))[0] == "bench_press" and await pg.locator(".pdtag").count() == 0)
      await tap('.svdots[data-i="0"]'); await tap('[data-act="pdDb"]'); await A("S.svUndo = null; render()"); await tap(".pdtag"); await tap('[data-act="pdAlways"]')
      check("Toujours : l'étiquette disparaît, le programme suit", await pg.locator(".pdtag").count() == 0 and (await J("prog()"))[0] == did and await J("planSets(program()['Pecs / Dos'], L().ex[0].id)") == 3); await shot("08")
      await tap('.svrw[data-i="0"][data-r="0"] .svco', 300); await A("restStop(); S.sv.focus = null; render()"); check("Toujours : rien n'est demandé à la fin", await J("fsLines(L(), uncheckedInfo(), liveChanges()).filter(l => l.k === 'ch')") == [], await J("fsLines(L(), uncheckedInfo(), liveChanges()).filter(l => l.k === 'ch')"))
      await A("go('Pecs / Dos')"); await A("const d = clone(Store.get('program')); d.templates['Pecs / Dos'].ex[0] = 'bench_press'; tplCarry(d.templates['Pecs / Dos'], '%s', 'bench_press'); Store.set('program', d); go('Pecs / Dos')" % did)
      await A("const r = pdTake(0, pdDb(0).id); window.UND = pdAlways(0); UND.undo(); render()"); check("Toujours puis Annuler : programme d'avant, étiquette revenue", await J("prog()") == p0 and await pg.locator(".pdtag").count() == 1, await J("prog()"))
      # avec des séries déjà notées
      await A("go('Pecs / Dos', o => { o.ex[0].sets = [{ w: 60, r: 8, wu: false, t: Date.now() }]; })"); await tap('.svdots[data-i="0"]'); await tap('[data-act="pdDb"]'); check("série déjà notée : la question d'avant", "reste notée" in await txt("#sheet")); await tap('[data-act="varGo"]')
      check("la série reste, le remplaçant est dessous", await J("L().ex[0].sets.length") == 1 and await J("L().ex[1].from") == "bench_press" and await J("nset()") == 1); await A("S.svUndo = null; render()"); await tap(".pdtag"); await tap('[data-act="pdBack"]'); check("remettre : sa série est toujours là", (await J("ids()"))[:2] == a[:2] and await J("L().ex[0].sets.length") == 1 and not await J("!!L().ex[0].swapped"))

      # ---- 4. le carnet ----
      await A("go('Pecs / Dos')"); check("carnet vide : pas de point", await pg.locator(".pdbook i").count() == 0 and await pg.locator(".pdbook").count() == len(a)); await tap('.pdbook[data-i="1"]'); check("carnet vide : la page du réglage", await pg.locator(".pdpage .pdset").count() >= 4)
      for k, n in [(0, 4), (1, 2)]:
        for _ in range(n): await tap(f'[data-act="pdStep"][data-k="{k}"][data-v="1"]', 40)
      await tap('[data-act="pdStep"][data-k="0"][data-v="1"]', 40); await tap('[data-act="pdStep"][data-k="0"][data-v="-1"]', 40)
      await pg.locator("#pdNote").fill("prise neutre"); await tap('[data-act="pdGrip"][data-v="larges"]'); check("la note tapée reste", await pg.locator("#pdNote").input_value() == "prise neutre"); await shot("11")
      await tap('[data-act="pdAdd"]'); await tap('[data-act="pdAddN"][data-v="Hauteur"]'); await tap('[data-act="pdAdd"]'); await pg.locator("#pdOwn").fill("Sangle"); await tap('.pdown [data-act="pdAddN"]'); check("+ Ajouter un réglage : proposé et à soi", "Hauteur" in await txt(".pdpage") and "Sangle" in await txt(".pdpage"))
      await tap('[data-act="pdStep"][data-k="4"][data-v="-1"]'); await tap('[data-act="pdStep"][data-k="4"][data-v="-1"]'); await tap('[data-act="pdSave"]')
      c = await J("pdBook(1)"); check("enregistré, vides pas gardés", {x["n"]: x["v"] for x in c["sets"]} == {"Siège": "4", "Dossier": "2", "Poignées": "larges", "Hauteur": "1"} and c["note"] == "prise neutre", c); check("point jaune", await pg.locator(".pdbook i").count() == 1); await A("scrollTo(0, 280)"); await shot("09")
      await tap('.pdbook[data-i="1"]'); t = await txt("#sheet .pdm"); check("carnet ouvert : réglages et note", all(x in t for x in ["Mon carnet", "Siège", "4", "larges", "prise neutre", "Modifier"]), t); await shot("10"); await tap('#sheet [data-act="pdBookPage"]'); await tap(".pdback")
      await A("lieuJourSet('maison'); render()"); check("réglage par lieu : pas à la maison", await J("pdSets(L().ex[1].id)") == []); await A("lieuJourSet('salle'); go('Pecs / Dos')"); check("la séance d'après : le réglage est là", len(await J("pdSets(L().ex[1].id)")) == 4)

      # ---- 5. « La prochaine fois », puis la petite flèche ----
      hi = await J("repRange('bench_press')[1]"); await A(f"go('Pecs / Dos', o => {{ o.ex[0].sets = [1, 2, 3].map(k => ({{ w: 60, r: {hi}, wu: false, t: Date.now() - 1e6 + k }})); o.ex[0].pend = []; o.pendV = 2; }})")
      t = await txt(".pdnext"); check("dit quand c'est gagné", "La prochaine fois" in t and "aux trois séries" in t and "62,5 kg" in t, t); await shot("12"); check("pas gagné : rien", await J(f"(() => {{ const w = clone(L()); w.ex[0].sets[2].r = {hi - 1}; return pdNext(w, 0); }})()") is None)
      check("série encore à faire : rien", await J("(() => { const w = clone(L()); return pdNext(w, 0, svRows(1)); })()") is None)
      await A("const w = L(); updW(o => { o.live = false; o.end = Date.now(); }); go('Pecs / Dos')"); check("la fois d'après : 62,5 dans les cases avec la flèche", await J("svRows(0)[0].vals.w") == 62.5 and await pg.locator('.svrw[data-i="0"] .svup').count() == 3); await shot("13")
      await A("workouts().filter(w => !w.live && Date.now() - w.start < 864e5).forEach(w => Store.del(w._id))")

      # ---- 6. le repos en grand ----
      await A("go('Pecs / Dos')"); r0 = await J("pdRestPerm('bench_press')"); await tap('.svrest[data-i="0"]'); check("grand chiffre", await J("svRestTxt(pdRestPerm('bench_press'))") in await txt(".pdrest")); await shot("14")
      await tap('.pdrest button:last-child'); check("+15 s : pour toujours", await J("pdRestPerm('bench_press')") == r0 + 15, [r0, await J("[pdRestPerm('bench_press'), S.pdR, L().rests, L().ex[0].id]"), await txt("#sheet")]); await tap('.pdrest button:first-child'); await tap('.pdfive [data-v="60"]'); check("durée toute prête", await J("restDefault('bench_press')") == 60)
      await tap('[data-act="pdRestDay"]'); check("juste aujourd'hui : l'habituel revient, 1:00 aujourd'hui", await J("pdRestPerm('bench_press')") == r0 and await J("restDefault('bench_press')") == 60); await tap('.pdfive [data-v="90"]'); check("changer en « juste aujourd'hui » ne touche pas l'habituel", await J("pdRestPerm('bench_press')") == r0 and await J("restDefault('bench_press')") == 90)
      for v in [120, 150, 180]: await tap(f'.pdfive [data-v="{v}"]', 40)
      await tap('[data-act="pdRestDay"]'); check("éteint : la durée devient l'habituelle", await J("pdRestPerm('bench_press')") == 180 and await J("!L().rests")); await A(f"setRest('bench_press', {r0}); fold()")

      # ---- 7. finir en 10 minutes ----
      await A("go('Pecs / Dos', o => { o.start -= 40 * 6e4; o.ex[0].sets = [1, 2, 3].map(k => ({ w: 60, r: 8, wu: false, t: Date.now() - 9e5 + k })); })"); before = await J("[ids(), nset()]"); await tap('[data-act="svFinish"]'); t = await txt("#sheet"); check("On s'arrête là ? : trois choix", all(x in t for x in ["Terminer", "Finir en 10 minutes", "Continuer la séance"]), t); await shot("17a")
      await tap('[data-act="pdTen"]'); check("un seul exercice, repos plus court", await pg.locator(".svblk:not(.svfold)").count() <= 2 and await J("pdPuts(L()).length") == len(a) - 2 and await J("restDefault(L().ten.id) < pdRestPerm(L().ten.id)"), await J("[pdPuts(L()).length, [...document.querySelectorAll('.svblk')].map(b => b.className + ':' + b.innerText.slice(0, 40)), L().ex.map(e => [e.id, !!e.put, e.sets.length])]")); check("le temps qui reste", "Fin dans" in await txt(".pdten") and ("9:5" in await txt(".pdten") or "10:00" in await txt(".pdten")), await txt(".pdten")); check("reportés avec Remettre", "reportés" in await txt(".pdputs") and "Remettre" in await txt(".pdputs")); await shot("17")
      await tap('[data-act="pdTenOff"]'); check("Annuler : toute la séance revient", await J("[ids(), nset()]") == before and await J("!L().ten && !L().rests && !pdPuts(L()).length")); await A("pdTen(); render()"); await tap('[data-act="pdPutBack"]'); check("Remettre : pareil", await J("[ids(), nset()]") == before and await J("!pdPuts(L()).length"))
      await A("pdTen(); const w = L(), i = w.ex.findIndex(e => e.id === w.ten.id); updW(o => { const e = o.ex[i], n = 3; for (let k = 0; k < n; k++) e.sets.push({ w: 60, r: 8, wu: false, t: Date.now() + k }); e.pend = []; o.pendV = 2; }); render()"); check("tout coché : « Tout est fait »", await J("!!fsAllDone(L())")); await tap('[data-act="svFinish"]', 500)
      check("fini : pas de fenêtre en plus, tout est gardé", await J("S.tab") == "fin" and await J("Store.get(S.fin.id).ex.reduce((t, e) => t + e.sets.length, 0)") == 6 and await J("!Store.get(S.fin.id).ten && !Store.get(S.fin.id).ex.some(e => e.put || e.cut)"), await J("S.tab"))
      L4 = await J("S.fin.lines"); check("Ce qu'il restait : les reportés, aucune case cochée", len([x for x in L4 if x["k"] == "keep"]) == len(a) - 2 and not [x for x in L4 if x["k"] == "ch"] and await J("Object.keys(S.fin.on).length") == 0, L4); check("rien gardé sans demande", await J("pdKept()") is None)

      # ---- 8. exercices gardés : le soir, le lendemain, dans la séance, oubliés ----
      await pg.wait_for_timeout(700); await tap('[data-act="frOpen"]', 500); await shot("17c"); [await tap(f'.frl >> nth={k}', 250) for k in range(3)]; K = await J("pdKept()"); check("trois cases cochées : trois gardés", K and K["n"] == 3 and K["eve"], K); fid = await J("S.fin.id"); await A("S.fin = null; S.tab = 'home'; S.sheet = null; render(); scrollTo(0, 0)"); t = await txt("#app"); check("le soir : écrit dans la carte", "3 exercices gardés pour plus tard" in t); await A("document.querySelector('.pdeve').scrollIntoView({ block: 'nearest' })"); await A("scrollBy(0, 160)"); await shot("18"); await tap(".pdeve"); check("…et ça s'ouvre", "Tu les fais quand ?" in await txt("#sheet")); await A("fold()")
      await A(f"const w = clone(Store.get('{fid}')), d = 864e5; w.start -= d; w.end -= d; const D = clone(day(todayKey())); D.dayType = 'muscu'; Store.set('d-' + todayKey(), D); w.ex.forEach(e => e.sets.forEach(s => {{ s.t -= d; }})); Store.set('{fid}', w); render()"); check("le lendemain : le personnage", "On finit Pecs / Dos ?" in await txt(".pdk"), await txt("#app")); await A("document.querySelector('.pdk').scrollIntoView({ block: 'nearest' })"); await shot("19")
      await tap('.pdk [data-act="pdWhenAsk"]'); t = await txt("#sheet"); check("Tu les fais quand ?", all(x in t for x in ["Aujourd'hui, après Jambes", "Un autre jour", "Laisser tomber"]), t); await shot("20")
      n0 = await J("homeNextSession().ex"); await tap('#sheet [data-v="today"][data-act="pdWhen"]'); check("ajoutés à la fin", "Ajoutés à la fin de Jambes" in await txt(".pdtoast") and await J("homeNextSession().ex") == n0 + 3); await shot("21"); await tap('.pdtoast [data-act="pdUndo"]'); check("Annuler", await J("homeNextSession().ex") == n0 and await pg.locator(".pdk").count() == 1)
      await tap('.pdk [data-act="pdWhenAsk"]'); await tap('#sheet [data-v="later"][data-act="pdWhen"]'); check("Un autre jour : une ligne discrète", "t'attendent" in await txt(".pdwait")); await shot("20b"); await tap(".pdsee"); await tap('#sheet [data-v="today"][data-act="pdWhen"]'); await A("go('Jambes')")
      check("dans la séance : à la fin, avec leur titre", "Restés de Pecs / Dos" in await txt(".pdsep") and await J("L().ex.slice(-3).every(e => e.kept)") and await J("svRows(L().ex.length - 1).length") == 3, await txt(".pdsep")); await A("document.querySelector('.pdsep').scrollIntoView({ block: 'nearest' })"); await A("scrollBy(0, 300)"); await shot("22")
      check("pas proposés au programme à la fin", not [x for x in await J("fsLines(L(), uncheckedInfo(), liveChanges())") if x["k"] == "ch"], await J("fsLines(L(), uncheckedInfo(), liveChanges()).filter(l => l.k === 'ch')")); check("pris : plus rappelés", await J("pdKeptW()") is None); await A("Store.del(L()._id)"); check("séance effacée : ils reviennent", await J("!!pdKeptW()"))
      await A("pdKeptSet(pdKeptW()._id, { day: null, later: null, done: null }); S.tab = 'home'; render()"); await tap(".pdk .cfx"); check("croix : oubliés", "on n'en parle plus" in await txt(".pdtoast") and await pg.locator(".pdk,.pdwait").count() == 0); await shot("23"); await tap('.pdtoast [data-act="pdUndo"]'); check("Annuler l'oubli", await pg.locator(".pdk").count() == 1)
      await tap('.pdk [data-act="pdWhenAsk"]'); await tap('#sheet [data-v="no"][data-act="pdWhen"]'); check("Laisser tomber", await J("pdKept()") is None)

      # ---- 9. moins de temps ----
      await A("fold(); S.tab = 'home'; render()"); check("accueil : la durée se touche", "min" in await txt(".pddur"), await txt("#app")); await A("document.querySelector('.pddur').scrollIntoView({ block: 'nearest' })"); await tap(".pddur"); check("30, 45, tout", await pg.locator(".pdtimes button").count() == 3, await txt("#sheet")); [await tap(f'.pdtimes >> button >> nth={k}', 60) for k in (1, 2, 0)]; await shot("15")
      await tap('[data-act="pdTimeGo"]'); T = await J("S.pdT.L"); check("30 min : tient dans le temps, le premier entier", await J("pdMin(S.pdT.P, S.pdT.L)") <= 30 and T[0]["n"] == 3 and T[0]["top"], T); await shot("16"); off = len([x for x in T if not x["n"]])
      await tap('.pdcut >> nth=1 >> button >> nth=1'); await tap('.pdcut >> nth=1 >> button >> nth=0'); await tap('.pdcut >> nth=1 >> .pdrm'); check("× : reporté", len([x for x in await J("S.pdT.L") if not x["n"]]) == off + 1); await tap('[data-act="pdCutMore"]'); await tap('[data-act="pdCutAdd"]'); check("+ Remettre un exercice", len([x for x in await J("S.pdT.L") if not x["n"]]) == off)
      T = await J("S.pdT.L"); await tap('[data-act="pdCutGo"]', 400); check("C'est bon : la séance part avec ce qui est gardé", await J("L().ex.map((e, i) => e.put ? 0 : svRows(i).filter(r => r.kind !== 'w').length)") == [x["n"] for x in T], [await J("L().ex.map((e, i) => e.put ? 0 : svRows(i).length)"), T]); check("les reportés sont dits", "Remettre" in await txt(".pdputs")); await shot("16b")
      await tap('.svrw[data-i="0"][data-r="0"] .svco', 300); await A("restStop(); S.sv.focus = null; render()"); check("moins de temps : le programme n'est pas proposé à changer", not [x for x in await J("fsLines(L(), uncheckedInfo(), liveChanges())") if x["k"] == "ch"], await J("fsLines(L(), uncheckedInfo(), liveChanges()).filter(l => l.k === 'ch')")); await tap('[data-act="pdPutBack"]'); check("Remettre : tout revient", await J("pdPuts(L()).length") == 0)
      await A("go('x', 0); S.tab = 'workout'; render()"); await tap(".pddur"); await tap('[data-act="pdTimeGo"]', 400); check("tout : la séance entière", await J("!!L() && !L().ex.some(e => e.put || e.cut)")); await A("go('x', 0)")
      # superset : un membre reporté libère l'autre, Remettre le rend
      await A("go('Pecs / Dos', o => { o.ex[1].ss = 'A'; o.ex[2].ss = 'A'; }); updW(o => pdPut(o, o.ex[2])); render()"); check("superset : l'autre n'attend plus", await J("!L().ex[1].ss && !L().ex[2].ss")); await A("pdRemettre()"); check("superset rendu", await J("L().ex[1].ss === 'A' && L().ex[2].ss === 'A'")); await A("render()"); await tap('.svss .svdots'); await tap('#sheet [data-act="svExMenu"]'); await tap('#sheet [data-act="pdLater"]'); check("superset entier plus tard", await J("L().ex[2].ss === 'A' && L().ex[3].ss === 'A'"), await J("L().ex"))
      # glisser l'exercice vers la gauche
      await A("go('Pecs / Dos')"); await pg.wait_for_timeout(300); check("séance affichée", await pg.locator(".svexh").count() >= 5, (await J("[S.tab, S.sv, L().ex.length]"), (await txt("#app"))[:300])); bx = await pg.locator(".svexh").first.bounding_box() or {"x": 0, "y": 0}; await pg.mouse.move(bx["x"] + 250, bx["y"] + 20); await pg.mouse.down(); [await pg.mouse.move(bx["x"] + 250 - k * 20, bx["y"] + 20) for k in range(1, 8)]; await pg.mouse.up(); await pg.wait_for_timeout(350); check("glisser : faire plus tard", (await J("ids()"))[:2] == [a[1], a[0]] and await J("!S.sheet"))
      # vieilles données : une séance d'avant ce lot, sans aucune marque ; un carnet abîmé
      await A("Store.set('carnet', { lieux: { salle: { bench_press: 'x' } } }); go('Pecs / Dos')"); check("données abîmées lues sans erreur", await pg.locator(".svblk").count() == len(a))
      check("aucune erreur JavaScript", not errs, errs); await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} en échec"); [print("  -", x) for x in RES["bad"]]
  sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
