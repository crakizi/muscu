# L'échauffement et la semaine légère (lot 5 du cahier « la séance et les réglages », 31/12/2026) : src/echauf.js et src/legere.js.
# Chaque bouton des nouveaux écrans est touché pour de vrai ; aucune erreur JavaScript n'est acceptée.
# Lancer : cd dev && python3 build.py --local && PORT=8951 python3 testechauf.py   (captures : SHOTS=<dossier>, DARK=1, PWA=1)
import asyncio, json, os, re, socket, subprocess, sys, time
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
WIDE = "() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#sheet .pdm *, .wuline, .wuline *, .cfait, .cfait *, .svundo, .rgpage *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map(e => e.className || e.tagName).slice(0, 4); }"
SMALL = "() => [...document.querySelectorAll('#sheet .pdm button, .wuline button, .cfait button, .svundo button')].filter(b => { const r = b.getBoundingClientRect(); return r.height && (r.height < 43.5 || r.width < 35.5); }).map(b => (b.textContent || b.className).trim().slice(0, 20)).slice(0, 5)"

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

      async def has(sel, words): t = await txt(sel); return all(x in t for x in words)
      IN = lambda sel: J(f"[...document.querySelectorAll({json.dumps(sel)})].map(e => e.innerText.replace(/\\s+/g, ' ').trim())")
      prof = lambda o: A(f"setProfileKeys({json.dumps(o)}); render()")
      reset = "Store.del('deload'); Store.del('echauf'); setProfileKeys({ wuOff: null, wuDur: null, wuMix: null, wuManu: null, slWhen: null, slHow: null, slFrom: null, wuStats: null });"
      vol = "JSON.stringify([L().ex.map(e => [e.id, e.sets.length]), recordLog(workouts().filter(w => !w.live)).ev.length])"

      # ---- 1. l'échauffement : la ligne ----
      check("la ligne : Échauffement, 5 min, Voir", (await IN(".wuline"))[0].startswith("🔥 Échauffement 5 min Voir ›"), await IN(".wuline")); check("l'ancienne case n'est plus là", await pg.locator(".svwarm").count() == 0); await shot("01")
      await tap(".wuline .grow"); L0 = await J("wuL(L())"); check("la liste : au moins 3 mouvements, pour ces muscles", len(L0) >= 3 and await J("wuL(L()).every(id => wuIt(id).z.some(z => wuZones(L()).includes(z)))"), L0)
      check("faisables ici, une photo chacun", await J("wuL(L()).every(id => wuFree(id) && exImgOf(id))")); check("5 minutes, à 40 s près", abs(await J("wuSum(wuL(L()))") - 300) <= 45, await J("[wuSum(wuL(L())), wuL(L())]")); check("doses écrites", all(("reps" in x or " s" in x or " par " in x) for x in await IN(".wul .pdr")), await IN(".wul .pdr")); print(await IN(".wul .pdr")); await shot("02")
      # remplacer
      await tap(".wul .pdr"); C = await J("wuNear(L(), S.wuA, 4)"); check("à la place : 4 choix, pas déjà dans la liste", len(C) == 4 and not set(C) & set(L0), C); await shot("04"); await tap('.pdsec[data-act="wuOpen"]'); check("Garder : rien ne change", await J("wuL(L())") == L0 and await J("!L().wu"))
      await tap(".wul .pdr"); await tap('[data-act="wuTake"]'); L1 = await J("wuL(L())"); check("remplacé, à la même place", L1[0] == C[0] and L1[1:] == L0[1:], L1); check("remplacer ne vaut qu'aujourd'hui", not await J("Store.get('echauf')"))
      # changer un peu
      await tap('[data-act="wuMix"]'); L2 = await J("wuL(L())"); D2 = [k for k in range(len(L1)) if L1[k] != L2[k]]; check("Changer un peu : deux mouvements, marqués nouveau", len(D2) == 2 and await pg.locator(".wunew").count() == 2, (L1, L2)); await shot("03")
      check("Changer encore + Remettre comme avant", await txt('[data-act="wuMix"]') == "Changer encore" and await pg.locator('[data-act="wuBefore"]').count() == 1); await tap('[data-act="wuMix"]'); L3 = await J("wuL(L())"); check("encore : la liste change", L3 != L2 and len(set(L3)) == len(L3), L3); await tap('[data-act="wuBefore"]'); check("comme avant", await J("wuL(L())") == L1)
      # ajouter
      await tap(".wuadd"); check("Ajouter : rien de coché, bouton éteint", await pg.locator(".wutile.on").count() == 0 and await pg.locator("#wuAddB").is_disabled()); await shot("07a")
      for k in ["mob", "poulie", "cardio", "toi"]: await tap(f'[data-act="wuTab"][data-v="{k}"]'); check(f"onglet {k} : des mouvements", await pg.locator(".wutile").count() >= 3, await txt("#wuTiles"))
      await tap('[data-act="wuTab"][data-v="poulie"]'); check("les 8 mouvements à la poulie de l'ancienne case", await pg.locator(".wutile").count() == 8, await IN(".wutile")); await tap('[data-act="wuTab"][data-v="cardio"]')
      await pg.locator("#wuQ").fill("corde a sauter"); await pg.wait_for_timeout(150); check("recherche : la corde", "Corde à sauter" in " ".join(await IN(".wutile b")), await IN(".wutile b")); await tap('.wutile[data-v="f_Rope_Jumping"]'); check("choisi : ✓ et le nombre", await txt("#wuAddB") == "Ajouter 1 mouvement" and await pg.locator(".wutile.on").count() == 1); await shot("07")
      await tap("#wuAddB"); check("ajouté aujourd'hui et gardé", (await J("wuL(L())"))[-1] == "f_Rope_Jumping" and await J("Store.get('echauf').mine") == ["f_Rope_Jumping"]); check("ajouter ne touche pas la séance", await J("!L().ex.some(e => e.id === 'f_Rope_Jumping')"))
      await tap('.wul .pdr >> nth=-1'); check("mouvement ajouté : « Ne plus l'ajouter »", await pg.locator('[data-act="wuDrop"]').count() == 1); await tap('[data-act="wuDrop"]'); check("plus ajouté", await J("wuMine()") == [] and "f_Rope_Jumping" not in await J("wuL(L())")); await A("wuAdd(['f_Rope_Jumping']); go('Pecs / Dos')"); check("il revient à la séance d'après, dans les 5 min", "f_Rope_Jumping" in await J("wuL(L())") and await J("wuMin(wuL(L()))") <= 6, await J("[wuL(L()), wuSum(wuL(L()))]"))
      # le minuteur
      await A("svRestStart(90)"); v0 = await J(vol); await tap(".wuline .grow"); await tap('[data-act="wuGo"]', 300); check("Lancer : un seul chrono (le repos s'arrête)", await J("!REST.end && !!S.wuR")); n = await J("S.wuR.L.length"); check("le premier mouvement, le temps, le suivant", f"1 sur {n}" in await txt(".wurun") and "Ensuite" in await txt(".wunx"), await txt(".wurun")); await shot("05")
      check("le mouvement écrit est le bon", await txt(".wurun h2") == await J("wuName(S.wuR.L[0])")); t1 = await txt("#wuT"); await pg.wait_for_timeout(1300); check("le temps descend", await txt("#wuT") != t1, t1)
      await tap('[data-act="wuHold"]'); t1 = await txt("#wuT"); await pg.wait_for_timeout(1300); check("Pause : le temps s'arrête", await txt("#wuT") == t1 and await txt(".wurun .pdgo") == "Reprendre"); await tap('[data-act="wuHold"]'); check("Reprendre", await J("S.wuR.left") is None)
      await tap('[data-act="wuSkip"]'); check("Passer : le deuxième", f"2 sur {n}" in await txt(".wurun")); await tap('[data-act="wuStop"]'); check("fermé : en pause, la ligne dit Reprendre", "Reprendre" in await txt(".wuline") and await J("S.wuR.left != null")); await tap(".wuline .grow"); await tap('[data-act="wuGo"]'); check("on reprend au deuxième", f"2 sur {n}" in await txt(".wurun"))
      await A("S.wuR.end = Date.now() + 250"); await pg.wait_for_timeout(700); check("fini : il enchaîne tout seul", f"3 sur {n}" in await txt(".wurun"), await txt(".wurun"))
      await A("S.wuR.i = S.wuR.L.length - 1; renderSheet()"); check("dernier : Finir", await txt('[data-act="wuSkip"]') == "Finir" and "C'est le dernier" in await txt(".wunx")); await A("S.wuR.end = Date.now() + 200"); await pg.wait_for_timeout(700)
      check("ligne verte : Échauffement fait, N min", "Échauffement fait, " in await txt(".wuline.ok") and await J("!S.sheet && !S.wuR && L().warmDone"), await txt("#app")); await shot("06"); check("ni série, ni volume, ni record", await J(vol) == v0)
      await tap(".wuline.ok"); await tap('[data-act="wuRedo"]'); check("Pas encore fait", await J("!L().warmDone")); await tap('[data-act="wuDoneNow"]'); check("C'est déjà fait", await txt(".wuline.ok") == "✓ Échauffement fait" and await J("L().warmDone"))
      await prof({"wuManu": True}); await A("wuRedo(); render()"); await tap(".wuline .grow"); await tap('[data-act="wuGo"]'); await A("S.wuR.end = Date.now() + 200"); await pg.wait_for_timeout(700); check("sans enchaîner : il attend, bouton Suivant", await txt(".wurun .pdgo") == "Suivant" and "1 sur" in await txt(".wurun"), await txt(".wurun")); await tap(".wurun .pdgo"); check("Suivant", "2 sur" in await txt(".wurun")); await tap('[data-act="wuStop"]'); await prof({"wuManu": None})
      # caché aujourd'hui, le remettre
      await A("go('Pecs / Dos')"); await tap(".wuline .wux"); check("croix : caché pour aujourd'hui, deux choix", await pg.locator(".wuline").count() == 0 and "Caché pour aujourd'hui" in await txt(".svundo") and "Ne plus le montrer" in await txt(".svundo"), await txt(".svundo")); await shot("08"); await tap('.svundo [data-act="svUndo"]'); check("Annuler : la ligne revient", await pg.locator(".wuline").count() == 1)
      await tap(".wuline .wux"); await tap(".svtitle"); check("menu : Échauffement, Séance légère, et tout le reste", await has("#sheet", ["Échauffement", "Séance légère", "Mettre en pause", "Corriger la durée", "Changer la date", "Note de séance", "Calories", "Réglages de cette séance", "Salle 3D", "Abandonner"]), await txt("#sheet")); await shot("09"); await tap('[data-act="wuMenu"]'); check("retrouvé par le nom de la séance", "Ton échauffement" in await txt("#sheet") and await pg.locator(".wuline").count() == 1)
      await A("go('Pecs / Dos')"); check("la séance d'après : il revient", await pg.locator(".wuline").count() == 1); await tap(".wuline .wux"); await tap('[data-act="wuNever"]'); check("Ne plus le montrer : réglage coupé", await J("profile().wuOff") is True and await pg.locator(".wuline").count() == 0); await A("go('Pecs / Dos')"); check("plus montré ensuite", await pg.locator(".wuline").count() == 0); await tap(".svtitle"); await tap('[data-act="wuMenu"]'); check("mais toujours trouvable", await pg.locator(".wuline").count() == 1)
      # quand il ne se montre pas
      await A(reset + "const d = clone(Store.get('program')); d.templates['Pecs / Dos'].warmup = false; Store.set('program', d); go('Pecs / Dos')"); check("« Échauffement auto » coupé dans le programme : pas de ligne", await pg.locator(".wuline").count() == 0); await A("const d = clone(Store.get('program')); delete d.templates['Pecs / Dos'].warmup; Store.set('program', d); go('Séance libre')"); check("séance libre : pas de ligne", await pg.locator(".wuline").count() == 0)
      await A("go('Jambes')"); check("jambes : des mouvements de jambes", await J("wuL(L()).filter(id => wuIt(id).z.includes('jambes')).length >= 3"), await J("wuL(L())")); await A("go('Jambes', o => { o.lieu = 'dehors'; })"); check("dehors : faisable dehors", await J("wuL(L()).length >= 2 && wuL(L()).every(id => exFaisable(id, 'dehors'))"), await J("wuL(L())"))
      await A("updW(o => { o.wu = { L: ['zzz', 'f_Arm_Circles'], nw: 3 }; }); Store.set('echauf', { mine: 'x' }); render()"); check("données abîmées : lues sans erreur", await J("wuL(L())") == ["f_Arm_Circles"]); await A("Store.del('echauf')")
      for m in [3, 8, 10]: await prof({"wuDur": m}); await A("go('Pecs / Dos')"); check(f"durée {m} min tenue", abs(await J("wuMin(wuL(L()))") - m) <= 1, await J("[wuMin(wuL(L())), wuL(L())]"))
      await A(reset + "go('Pecs / Dos'); wuPut({ L: wuL(L()) }); wuDone(5); svLog(0, 0); restStop(); S.sv = null; ACT.finishW()"); w = await J("workouts()[0]"); check("séance finie : aucune marque, seulement « fait »", "wu" not in w and w.get("warmDone") is True, w); await A("Store.del(workouts()[0]._id); S.fin = null")

      # ---- 2. réglages ----
      await A("rgGo('seance')"); t = await txt("#app"); check("Séance : Échauffement et Semaine légère", "Échauffement" in t and "Semaine légère" in t and "Si je fatigue" in t, t); await tap('.rglrow[data-id="echauf"]'); check("la page Échauffement", await has("#app", ["Me le proposer", "Durée", "Changer les mouvements", "Le minuteur enchaîne tout seul", "MES MOUVEMENTS"]), await txt("#app")); await shot("10")
      for i, k, v in [("wuon", "wuOff", True), ("wumix", "wuMix", True), ("wuauto", "wuManu", True)]: await tap(f'[data-act="rgSw"][data-v="{i}"]'); check(f"interrupteur {i}", await J(f"profile().{k}") is v, await J(f"profile().{k}")); await tap(".rgundo button"); check(f"{i} : Annuler", not await J(f"profile().{k}"))
      await tap('.rglrow[data-id="wudur"]'); await tap('.rglsub button >> text="8 min"'); check("durée 8 min", await J("profile().wuDur") == 8); await prof({"wuDur": None})
      await tap('.wuaddr[data-act="wuAddOpen"]'); await tap('.wutile >> nth=1'); await tap("#wuAddB"); check("ajouté depuis les réglages", len(await J("wuMine()")) == 1 and await pg.locator(".wudel").count() == 1 and await J("!S.sheet")); await shot("10b"); await tap(".wudel"); check("retiré, avec Annuler", await J("wuMine()") == [] and "Annuler" in await txt(".rgundo")); await tap(".rgundo button"); check("Annuler : revenu", len(await J("wuMine()")) == 1); await A("Store.del('echauf')")
      await prof({"wuMix": True}); await A("window.A1 = wuPick({ name: 'Pecs / Dos', ex: PEC.map(id => ({ id })) }); const w0 = clone(workouts()[0]); delete w0._id; for (let k = 0; k < 3; k++) Store.set('w-9' + k, Object.assign({}, w0, { name: 'Pecs / Dos', start: 1e12 + k, end: 1e12 + k + 6e4 })); window.A2 = [1, 2, 3].map(k => { const v = Object.assign({}, w0, { name: 'Pecs / Dos', start: 2e12 + k, end: 2e12 + k + 6e4 }); Store.set('w-8' + k, v); return wuPick({ name: 'Pecs / Dos', ex: PEC.map(id => ({ id })) }).join(); }); [1, 2, 3].forEach(k => Store.del('w-8' + k)); [0, 1, 2].forEach(k => Store.del('w-9' + k))"); check("Changer les mouvements : pas toujours les mêmes", await J("new Set(A2.concat(A1.join())).size >= 3"), await J("[A1, A2]")); await prof({"wuMix": None})

      # ---- 3. semaine légère : la proposer ----
      await A(reset + "go('x', 0); S.tab = 'home'; render()"); check("rien proposé sans fatigue", await pg.locator(".sll,.slw,.sle").count() == 0)
      tired = "const ws = workouts(); FAT.sig = ws.length + '|' + (ws[0]?.end || 0) + '|' + todayKey() + '|' + (Store.get('bilans', {}).items || []).length; FAT.t = Date.now(); FAT.cache = Array.from({ length: 12 }, (_, i) => ({ week: 'x', n: 3, score: i > 7 ? 0.7 : 0.1, why: i > 7 ? ['5 jours avec des muscles « à reposer »'] : [] }));"
      await A(tired + "render()"); check("fatigué : la ligne verte sur l'accueil", await pg.locator(".sll").count() == 1 and await txt('.sll .cfgo') == "C'est parti", await txt("#app")); check("un seul Kettle", await pg.locator(".cfk").count() == 1); await shot("11")
      await tap(".sll .sli"); t = await txt("#sheet"); X = await J("slShow()"); check("le i : les vrais chiffres de la prochaine séance", f"{X['sets']} séries deviennent {X['light']}" in t and [X["sets"], X["light"]] == [18, 9] and "Ta séance de" in t and X["minL"] < X["min"], (t, X)); await shot("12"); await A("fold()")
      await A("S.tab = 'workout'; render()"); check("onglet Séance : la grande carte, trois mots", await has(".slb", ["On se repose un peu ?", "kilos", "séries", "court", "Semaine légère"]), await txt(".slb")); await shot("13"); await tap(".slb .cfx"); check("croix : pas maintenant", await pg.locator(".slb").count() == 0 and "une semaine" in await txt(".pdtoast")); await tap('.pdtoast [data-act="pdUndo"]'); check("Annuler : revient", await pg.locator(".slb").count() == 1)
      await prof({"slWhen": "never"}); check("Jamais : rien n'est proposé", await pg.locator(".slb").count() == 0); await prof({"slWhen": "date"}); check("À date fixe : pas la fatigue", await pg.locator(".slb").count() == 0); await A("setProfileKeys({ slFrom: addDays(todayKey(), -41) }); render()"); check("41 jours : pas encore", await pg.locator(".slb").count() == 0); await A("setProfileKeys({ slFrom: addDays(todayKey(), -42) }); render()"); check("6 semaines : proposée", await pg.locator(".slb").count() == 1); await prof({"slWhen": None, "slFrom": None})

      # ---- 4. pendant ----
      full = await J("[progSesMin('Jambes'), progSesMin('Pecs / Dos')]"); await A("S.tab = 'home'; render()"); await tap('.sll [data-act="deloadStart"]'); check("C'est parti : 7 jours, avec Annuler", await J("slNow()") and (await J("[slNow().day, slNow().days, slNow().left]")) == [1, 7, 7] and "Annuler" in await txt(".pdtoast")); check("la petite carte, 7 traits, un allumé", await pg.locator(".slw .slbars i").count() == 7 and await pg.locator(".slw .slbars .on").count() == 1 and "Jour 1 sur 7" in await txt(".slw"), await txt(".slw")); await shot("14")
      await tap('.pdtoast [data-act="pdUndo"]'); check("Annuler le départ : comme avant", await J("slNow()") is None and await pg.locator(".sll").count() == 1); await A("ACT.deloadStart()"); li = await J("[progSesMin('Jambes'), progSesMin('Pecs / Dos')]"); check("durée allégée", all(a < b for a, b in zip(li, full)), (li, full))
      await A("$$('.toast').forEach(x => x.remove())"); await tap(".slw"); check("la feuille : encore 7 jours", "Encore 7 jours" in await txt("#sheet") and "Tes séries reviennent" in await txt("#sheet"), await txt("#sheet")); await shot("17"); await tap('[data-act="slMore"]'); check("Ajouter 3 jours", await J("[slNow().days, slNow().left]") == [10, 10]); await tap('.pdtoast [data-act="pdUndo"]'); check("Annuler : 7 jours", await J("slNow().days") == 7); await tap(".slw"); await tap("#sheet .pdgo"); check("Continuer : ferme seulement", await J("!S.sheet && slNow().days") == 7)
      await A("go('Pecs / Dos')"); rows = "L().ex.map((e, i) => svRows(i).filter(r => r.kind !== 'w').length)"; kg = "L().ex.map((e, i) => svRows(i)[0].vals.w)"
      check("séance : moitié moins de séries, mêmes kilos", await J(rows) == [2, 1] * 3 and await J(kg) == [60] * 6, (await J(rows), await J(kg))); check("bandeau", "Garde 3 reps en réserve" in await txt(".slband")); await shot("15"); check("reps : le bas de la fourchette", await J("svRows(0)[0].vals.r === repRange(L().ex[0].id)[0]")); await tap(".slband .wux"); check("croix du bandeau", await pg.locator(".slband").count() == 0)
      await tap(".svtitle"); await tap('[data-act="slToday"]'); check("Séance normale, juste aujourd'hui", await J(rows) == [3] * 6 and await pg.locator(".slband").count() == 0 and await J("!!slNow()")); await tap('.svundo [data-act="svUndo"]'); check("Annuler : légère", await J(rows) == [2, 1] * 3)
      # kilos
      await prof({"slHow": "kg"}); await A("go('Pecs / Dos')"); check("par les kilos : 40 % en moins, mêmes séries", await J(rows) == [3] * 6 and all(34 <= x <= 38 for x in await J(kg)), (await J(rows), await J(kg))); await tap(".svtitle"); await A("fold()"); await A("S.tab = 'home'; go('x', 0); ACT.slInfo()"); check("le i, version kilos", "40 % de kilos en moins" in await txt("#sheet") and "Mêmes séries" in await txt("#sheet")); await shot("12b"); await A("fold()")
      # une séance légère finie ne tire rien vers le bas
      await A("go('Pecs / Dos'); L().ex.forEach((e, i) => { svLog(i, 0); }); restStop(); S.sv = null; ACT.finishW()"); w = await J("workouts()[0]"); check("séance finie : marquée légère", w.get("light") is True and "slX" not in w, w); check("elle a bien été faite plus léger", w["ex"][0]["sets"][0]["w"] < 40)
      await A("S.fin = null; ACT.deloadStop()"); check("Finir plus tôt : fini, pas de carte « terminée »", await J("slNow()") is None and await J("slEnd()") is None); s = await J("[suggestion('bench_press').w, svLastFull(workouts(), 'bench_press').sets[0].w, exerciseHistory('bench_press')[0].sets[0].w, progSesMin('Pecs / Dos')]"); check("on repart avec les kilos d'avant ; l'historique garde tout", s[0] >= 60 and s[1] == 60 and s[2] < 40 and s[3] == full[1], (s, full))
      await A("Store.del(workouts()[0]._id); const d = clone(Store.get('program')); delete d.templates['Pecs / Dos'].sets; Store.set('program', d);"); await prof({"slHow": None}); await A("ACT.deloadStart(); go('Pecs / Dos'); svLog(0, 0); svLog(0, 1); restStop(); S.sv = null; ACT.finishW(); S.fin = null; ACT.deloadStop()"); check("sans nombre écrit : 3 séries reviennent", await J("planSets(program()['Pecs / Dos'], 'bench_press')") == 3); await A("Store.del(workouts()[0]._id)")
      # juste aujourd'hui, hors semaine légère
      await A("go('Pecs / Dos')"); await tap(".svtitle"); await tap('[data-act="slToday"]'); check("Séance légère, juste aujourd'hui", await J(rows) == [2, 1] * 3 and "Séance légère" in await txt(".slband") and await J("slNow()") is None, await txt(".slband")); await shot("16"); await A("go('Pecs / Dos')"); check("la suivante est normale", await J(rows) == [3] * 6)
      await A("svLog(0, 0); restStop(); S.sv = null; ACT.slToday()"); check("exercice commencé : gardé tel quel ; les autres allégés", (await J(rows))[0] == 3 and (await J(rows))[1:] == [1, 2, 1, 2, 1], await J(rows))
      # la fin
      await A("go('x', 0); Store.set('deload', { until: addDays(todayKey(), -1), last: addDays(todayKey(), -7), hist: [] }); S.tab = 'home'; render()"); check("fini : Kettle dit qu'on repart, avec le poids", "Semaine légère terminée" in await txt(".sle") and "On repart à" in await txt(".sle") and " kg" in await txt(".sle"), await txt(".sle")); await shot("18"); await tap('.sle .cfgo'); check("C'est parti : onglet Séance, la carte ne revient pas", await J("S.tab") == "workout" and await J("slEnd()") is None)
      await A("Store.set('deload', { until: addDays(todayKey(), -1), last: addDays(todayKey(), -7) }); S.tab = 'home'; render()"); await tap(".sle .cfx"); check("croix : vu", await pg.locator(".sle").count() == 0); await A("Store.set('deload', { until: addDays(todayKey(), -9) })"); check("vieille fin : rien", await J("slEnd()") is None)
      # la semaine légère du programme
      await A("Store.del('deload'); window.PG0 = clone(Store.get('program')); const d = clone(PG0), k = d.active || 'mine'; d.progs = d.progs || {}; d.progs[k] = Object.assign({}, d.progs[k], { actAt: addDays(weekStartKey(todayKey()), -21), adv: { deload: true, every: 4 } }); Store.set('program', d); render()"); check("celle du programme : la même carte, du lundi au dimanche", await J("slNow().prog && slNow().days") == 7 and await J("isDeload()") is True); await A("ACT.deloadStop()"); check("finie plus tôt aussi", await J("slNow()") is None and await J("isDeload()") is False); await A("Store.set('program', PG0); Store.del('deload')")
      await A("ACT.deloadStop()"); check("finie plus tôt : le programme ne l'annonce plus", await J("progInfo().deload") is False and "Semaine légère" not in await J("svChooseHTML()"), await J("progInfo().deload"))
      # relecture du 31/12 : la séance suit le jour où elle a commencé
      await A("Store.set('program', PG0); Store.del('deload')"); LD = "window.LD = (u, s) => { Store.set('deload', { until: addDays(todayKey(), u), last: addDays(todayKey(), u - 6) }); go('Pecs / Dos'); updW(o => { o.start = Date.now() - s * 36e5; }); render(); }"
      await A(LD); await A("LD(-1, 24)"); check("commencée le dernier jour, minuit passé : toujours légère", await J("slNow()") is None and await J("isDeload()") and await J(rows) == [2, 1] * 3 and "Semaine légère" in await txt(".slband"), await J(rows))
      await A("svLog(0, 0); restStop(); S.sv = null; ACT.finishW()"); check("finie après minuit : marquée légère", await J("workouts()[0].light") is True); await A("S.fin = null; Store.del(workouts()[0]._id)")
      await A("LD(3, 30); const o = clone(liveWorkout()); o.slX = 1; o.touch = Date.now() - 29 * 36e5; o.ex[0].sets = [{ w: 60, r: 6, t: o.touch }]; Store.set(o._id, o); Store.loaded = true; Store.offline = false; window.AC = autoCloseCheck()"); w = await J("workouts()[0]"); check("fermée toute seule : marquée légère", await J("AC") is True and w.get("light") is True and "slX" not in w, w); await A("Store.del(workouts()[0]._id)")
      await A("LD(3, 30); const o = clone(liveWorkout()); o.light = false; o.touch = Date.now() - 29 * 36e5; o.ex[0].sets = [{ w: 60, r: 6, t: o.touch }]; Store.set(o._id, o); autoCloseCheck(); autoReopen(o._id); render()"); check("« Séance normale » gardé après une réouverture", await J("!!liveWorkout()") and await J("isDeload()") is False, await J("workouts()[0]"))
      await A("LD(6, 0); updW(o => { o.past = true; o.start = Date.now() - 4 * 864e5; }); render()"); check("séance d'avant la semaine légère, notée après : normale", await J("isDeload()") is False and await J(rows) == [3] * 6 and await pg.locator(".slband").count() == 0, await J(rows))
      await A("LD(6, 0); updW(o => { o.ex[1].from = o.ex[1].id; o.ex[1].id = 'f_Pushups'; o.ex[1].sets = []; delete o.ex[1].pend; })"); check("exercice remplacé : autant de séries que l'autre", (await J(rows))[1] == 1, await J(rows))
      B = "SVR.buildRows({ sets: [], pend: null, prev: [{ w: 0, r: 15 }, { w: 0, r: 9 }], planN: 2, sug: null, light: LT, rr: [8, 12], mt: 'r', step: 2.5 }).map(r => r.vals.r)"
      check("reps seules : 3 de moins en semaine légère, jamais plus", await J(B.replace("LT", "true")) == [12, 8] and await J(B.replace("LT", "false")) == [16, 10], await J(B.replace("LT", "true")))
      check("par les kilos : l'échauffement baisse aussi", await J("SVR.buildRows({ sets: [], pend: null, prev: [{ w: 40, r: 10, wu: true }, { w: 80, r: 8 }], planN: 1, sug: { w: 48, kind: 'light', kg: true }, light: true, rr: [6, 10], mt: 'wr', step: 2.5 })[0].vals.w") < 40)
      await A("go('x', 0); Store.set('program', window.PG0); { const d = clone(PG0), k = d.active || 'mine'; d.progs = d.progs || {}; d.progs[k] = Object.assign({}, d.progs[k], { actAt: addDays(weekStartKey(todayKey()), -21), adv: { deload: true, every: 4 } }); Store.set('program', d); } Store.set('deload', { until: addDays(todayKey(), 3), last: addDays(todayKey(), -3) }); ACT.deloadStop()"); check("la sienne et celle du programme : finies d'un seul coup", await J("slNow()") is None)
      check("programme fini plus tôt : ses jours déjà passés restent légers", await J("(() => { const D = Store.get('deload'), m = weekStartKey(todayKey()); Store.set('deload', { offW: m, offD: addDays(m, 1) }); const r = [0, 1, 2].map(n => slOnDay(addDays(m, n))); Store.set('deload', D); return r; })()") == [True, True, False])
      await A("Store.set('program', PG0); Store.del('deload'); render()")
      # réglages
      await A("rgGo('legere')"); await shot("19"); await tap('[data-act="slWhen"][data-v="date"]'); check("À date fixe : la prochaine date", await J("profile().slWhen") == "date" and "La prochaine :" in await txt("#app"), await txt("#app")); await tap(".rgundo button"); check("Annuler", await J("slWhen()") == "fat"); await tap('[data-act="slWhen"][data-v="never"]'); check("Jamais", await J("slWhen()") == "never"); await tap('.rgnu button >> text="Kilos"'); check("Kilos", await J("slHow()") == "kg"); await tap('.rgnu button >> text="Séries"'); check("Séries", await J("slHow()") == "sets")
      await tap('.wuaddr'); await tap('#sheet .pdgo'); check("Jamais : je la lance moi-même", await J("!!slNow()")); check("la page suit", "Encore 7 jours" in await txt("#app"), await txt("#app")); await tap(".wuaddr"); await tap('[data-act="deloadStop"]'); check("Finir plus tôt", await J("slNow()") is None)
      t = await J("[...document.querySelectorAll('body *')].length > 0 && Object.values(RG_PAGES).length"); check("« décharge » n'est plus écrit", "écharge" not in (await J("[deloadCardHTML(), slInfoSheet(), progEditHTML.toString(), svChooseHTML.toString(), moreSheet.toString()].join(' ')")))
      # ---- 5. petit écran, et la poignée de l'appli ----
      await pg.set_viewport_size({"width": 320, "height": 640}); await A(reset + tired + "go('Pecs / Dos')"); await shot("s01"); await A("ACT.wuOpen()"); await shot("s02"); await A("ACT.wuGo()"); await pg.wait_for_timeout(150); await shot("s05"); check("320 : Pause visible sans défiler", await J("document.querySelector('.wurun .pdgo').getBoundingClientRect().bottom <= innerHeight + 1"), await J("document.querySelector('.wurun .pdgo').getBoundingClientRect().bottom")); await A("ACT.wuStop(); ACT.wuAddOpen()"); await shot("s07"); await A("fold(); go('x', 0); S.tab = 'home'; render()"); await shot("s11"); await A("S.tab = 'workout'; render()"); await shot("s13"); await A("ACT.deloadStart(); S.tab = 'home'; render()"); await shot("s14")
      await pg.set_viewport_size({"width": 390, "height": 844}); await A(reset + "go('Pecs / Dos')")
      check("pont : ligne, liste, minuteur", await J("WUX.line(L()).min") == 5 and len(await J("WUX.list().L")) >= 3 and (await J("WUX.go()"))["i"] == 0 and (await J("WUX.hold(true)"))["paused"] and (await J("WUX.next()"))["i"] == 1); await A("while (WUX.next()) {}"); check("pont : fini", await J("WUX.line(L()).done") is True); check("pont : cacher, annuler, ajouter", await J("WUX.hide() && !WUX.line(L()) && WUX.undo() && !!WUX.line(L())") is True and len(await J("WUX.rows('cardio', '').L")) >= 3 and len(await J("WUX.near(wuL(L())[0])")) == 4)
      check("pont : séance légère, bandeau, annuler", (await J("SLX.today()"))["undo"] and await J("SLX.live(L()).band") == "Séance légère" and await J("SLX.undo()") is True and await J("SLX.live(L()).band") is None); await A("go('x', 0); FAT.sig = ''; FAT.cache = null"); check("pont : carte", await J("SLX.card()") is None and (await J("SLX.start()"))["undo"] and (await J("SLX.card()"))["now"]["days"] == 7 and (await J("SLX.stop()"))["undo"])
      # ---- 6. les langues : plus un mot de français sur ces écrans ----
      VU = "[...document.querySelectorAll('#sheet .pdm, .wuline, .cfait, .svundo, .rgpage, .slband')].map(e => [e.innerText].concat([...e.querySelectorAll('[aria-label]')].map(x => x.getAttribute('aria-label'))).join(' | ')).join(' | ')"
      FR = re.compile(r"\b(échauffement|semaine|séance|séries|kilos?|légère|léger|aujourd|mouvements?|moitié|jours?|poulie|élastique|bras|jambe|voir|passer|ensuite|garde|toutes?|une|les|des|externe|interne|pour|avec|sans|proposer|changer|ajouter)\b", re.I)
      for lg in ("en-US", "es-ES", "es-MX", "de-DE", "it-IT", "pt-BR"):
        await pg.evaluate(f"() => localStorage.setItem('muscu_lang', '{lg}')"); await pg.reload(); await pg.wait_for_timeout(1800); await pg.evaluate(SEED); await A(reset + "go('Pecs / Dos')"); await pg.wait_for_timeout(250); out = []
        await pg.set_viewport_size({"width": 320, "height": 640})
        STEPS = [("ligne", "0"), ("liste", "ACT.wuOpen()"), ("changer", "ACT.wuMix()"), ("place", "S.wuA = wuL(L())[0]; openSheet(wuAltSheet)"), ("ajouter", "ACT.wuAddOpen()"), ("poulie", "ACT.wuTab({ dataset: { v: 'poulie' } })"), ("choisi", "ACT.wuPickT({ dataset: { v: S.wuP.tab && wuAddRows('poulie', '')[0] } })"), ("mob", "ACT.wuTab({ dataset: { v: 'mob' } })"), ("minuteur", "ACT.wuGo()"), ("fermer", "ACT.wuStop(); ACT.wuHide()"), ("menu", "S.svUndo = null; ACT.wuMenu(); ACT.wuDoneNow()"),
          ("bandeau", "slToday(true); render()"), ("propose", "go('x', 0);" + tired + "S.tab = 'workout'; render(); scrollTo(0, 0)"), ("info", "ACT.slInfo()"), ("kilos", "setProfileKeys({ slHow: 'kg' }); render(); ACT.slInfo()"), ("accueil", "fold(); setProfileKeys({ slHow: null }); S.tab = 'home'; render()"), ("pendant", "slStart(); render()"), ("ouvre", "ACT.slOpen()"), ("regl", "fold(); rgGo('legere')"), ("reglkg", "slStop(); setProfileKeys({ slHow: 'kg', slWhen: 'date', slFrom: todayKey() }); render()"), ("regle", "rgGo('echauf')")]
        for (n, x) in STEPS:
          await A(x); await pg.wait_for_timeout(220); t = re.sub("Pecs / Dos|[Ss]éries" if lg == "pt-BR" else r"Pecs / Dos|\bKilos?\b" if lg[:2] in ("es", "de") else "Pecs / Dos", "", await J(VU) or ""); w = await pg.evaluate(WIDE)
          if isinstance(t, str) and (t.startswith("ERREUR") or FR.search(t)): out.append((n, [m.group(0) for m in FR.finditer(t)][:6], t[:260]))
          if w: out.append((n, "dépasse", w))
          if SHOTS and lg in ("de-DE", "en-US"): await pg.screenshot(path=os.path.join(SHOTS, f"L-{lg}-{n}.png"))
        check(f"{lg} : tout est traduit et rien ne dépasse à 320 points", not out, out[:6]); await pg.set_viewport_size({"width": 390, "height": 844})
      check("aucune erreur JavaScript", not errs, errs); await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} en échec"); [print("  -", x) for x in RES["bad"]]
  sys.exit(1 if RES["bad"] else 0)
if __name__ == "__main__": asyncio.run(main())
