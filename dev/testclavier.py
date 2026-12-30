# Clavier de la séance (29/12/2026) : → puis ✓ qui valide puis ↓ ; RIR éteint au départ ; stockage plein ; séance changée sur un autre appareil.
# Lancer : cd dev && python3 build.py --local && PORT=8848 python3 testclavier.py
import asyncio, json, os, socket, subprocess, sys, time
from testmodifseance import CHROME, D, PAGE
from testfinseance import SEED

PORT = int(os.environ.get("PORT", "8848")); RES = {"ok": 0, "bad": []}; SHOTS = os.environ.get("SHOTS", os.path.join(D, "shots", "clavier"))
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:500]})" if not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
GO = ".svpad [data-act=svNext]"

async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); os.makedirs(SHOTS, exist_ok=True)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      pg = await (await b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR")).new_page(); errs = []; pg.set_default_timeout(5000); pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
      async def A(x): await pg.evaluate(f"(() => {{ {x}; }})()")
      async def fresh(m="mk([0,0,0,0,0,0], 20)"):
        await (pg.evaluate("localStorage.clear()") if f":{PORT}/" in pg.url else pg.goto(f"http://127.0.0.1:{PORT}/{PAGE}")); await pg.reload(); await pg.wait_for_function("typeof ACT === 'object' && document.readyState === 'complete'"); await pg.evaluate(SEED); await A(f"window.L = {m}"); await pg.wait_for_timeout(150)
      async def go(attend=450): await pg.locator(GO).click(); await pg.wait_for_timeout(attend)
      async def tape(t):
        for c in t: await pg.locator(f".svpad [data-act=svKey][data-v='{c}']").click()
      touche = lambda: J(f"(x => x ? [{{ next: '→', ok: '✓', down: '↓' }}[x.dataset.k], x.getAttribute('aria-label')] : [])(document.querySelector('{GO}'))")
      F = "(S.sv.focus && [S.sv.focus.i, S.sv.focus.row, S.sv.focus.field])"; N = "Store.get(L).ex.map(e => e.sets.length)"
      ex = lambda e: f"(() => {{ const t = Date.now() - 12e5, B = program().Bras.ex; Store.set('w-' + t, {{ name: 'Bras', start: t, live: true, pendV: 2, warm: {{}}, notes: '', ex: {e} }}); S.sv = null; S.sheet = null; S.fin = null; S.draft = {{}}; S.tab = 'workout'; render(); return 'w-' + t; }})()"

      print("===== 1. →, ✓, ↓ =====")
      await fresh(); await A("svOpenCell(0, 0, 'w')"); check("case des kilos : →", await touche() == ["→", "Case suivante"], await touche()); V = await J("svRows(0)[0].vals"); W = str(int(V["w"])); await tape(W); await go()
      check("→ va aux reps, rien n'est noté", await J(F) == [0, 0, "r"] and (await J(N))[0] == 0, await J(F)); check("dernière case : ✓ « Valider la série »", await touche() == ["✓", "Valider la série"], await touche()); await pg.screenshot(path=f"{SHOTS}/1-valider.png")
      await tape("9"); await go(); s = await J("Store.get(L).ex[0].sets")
      check("✓ note la série, lance le repos, le clavier reste sur la ligne", len(s) == 1 and [s[0]["w"], s[0]["r"]] == [int(W), 9] and await J(F) == [0, 0, "r"] and await pg.locator("#restBar").count() == 1, [s, await J(F)])
      check("série notée : ↓ « Série suivante »", await touche() == ["↓", "Série suivante"], await touche()); await pg.screenshot(path=f"{SHOTS}/2-suivante.png")
      r = await J("(() => { const b = q => { const e = document.querySelector(q); return e ? e.getBoundingClientRect() : null; }, l = b('.svrw[data-i=\"0\"][data-r=\"0\"]'), t = b('.toast'), p = b('.svpad'), s = b('#restBar'); return [l.top >= 60 && l.bottom <= s.top, !t || t.bottom <= p.top]; })()"); check("la ligne validée reste visible au-dessus du repos ; aucun message sur les touches", r == [True, True], r)
      await tape("8"); await go(); check("corriger juste après : la série notée change ; ↓ va à la 1re case de la ligne suivante", await J("[Store.get(L).ex[0].sets.map(s => s.r), " + F + "]") == [[8], [0, 1, "w"]], await J(F))
      n = await J("svRows(0).length")
      for k in range(1, n):
        await go()
        if k == 1: await tape("9")
        await go(); await go()
      check("plus de ligne : ↓ ferme le clavier, toutes les séries sont notées une fois", await J("!S.sv.focus") and (await J(N))[0] == n, [await J(F), await J(N), n])

      print("\n===== 2. touchers rapides =====")
      await fresh(); await A("svOpenCell(0, 0, 'r')"); x = await pg.locator(GO).bounding_box(); cx, cy = x["x"] + 20, x["y"] + 20
      for _ in range(3): await pg.mouse.click(cx, cy)
      check("trois touchers rapides sur ✓ : une seule série, pas de ligne sautée", (await J(N))[0] == 1 and await J(F) == [0, 0, "r"], [await J(N), await J(F)])
      await pg.wait_for_timeout(450); await pg.mouse.click(cx, cy); await pg.mouse.click(cx, cy); check("deux touchers rapides sur ↓ : une seule ligne plus bas, rien de noté", (await J(N))[0] == 1 and (await J(F))[:2] == [0, 1], await J(F))
      await fresh(); await A("svOpenCell(0, 0, 'w')"); await pg.mouse.click(cx, cy); await pg.mouse.click(cx, cy); check("deux touchers rapides sur → : la série n'est pas notée", (await J(N))[0] == 0 and await J(F) == [0, 0, "r"], await J(F))

      print("\n===== 3. mêmes refus et questions que le ✓ de la ligne =====")
      await fresh(); await A("svOpenCell(0, 0, 'r')"); await tape("0"); await go(); check("0 rep : refusé comme le ✓ de la ligne, la case à remplir s'ouvre", (await J(N))[0] == 0 and await J(F) == [0, 0, "w"], [await J(N), await J(F)])
      await fresh(); await A("svOpenCell(0, 0, 'w')"); await tape("900"); await go(); await tape("9"); await go(); check("chiffre énorme : « C'est bon ? », rien de noté", await J("!!S.svBig") and (await J(N))[0] == 0)
      await pg.locator("[data-act=svBigOk]").click(); await pg.wait_for_timeout(300); check("« Oui, c'est bon » : notée, le clavier est toujours là", (await J(N))[0] == 1 and await J(F) == [0, 0, "r"], await J(F))
      await fresh(); await A("svOpenCell(0, 0, 'w')"); await tape(str(int((await J("svRows(0)[0].vals"))["w"]) + 2)); await go(); await tape("9"); await go(); check("record : annoncé comme avec le ✓ de la ligne", "record" in (await J("[...document.querySelectorAll('.toast')].map(x => x.textContent).join(' ')")).lower())

      print("\n===== 4. superset, 6+3+2, temps, distance, échauffement =====")
      await fresh(ex("[{ id: B[0], ss: 'a', sets: [], pend: [{ k: 'n', w: 20, r: 10 }, { k: 'n', w: 20, r: 10 }] }, { id: B[1], ss: 'a', sets: [], pend: [{ k: 'n', w: 20, r: 10 }, { k: 'n', w: 20, r: 10 }] }]")); suite = []
      await A("svOpenCell(0, 0, 'r')")
      for _ in range(4): await go(); await go(); suite.append(await J(F)); await go() if suite[-1] else None
      check("superset : tour par tour, l'autre exercice d'abord, puis fermé", suite == [[1, 0, "w"], [0, 1, "w"], [1, 1, "w"], None] and await J(N) == [2, 2], [suite, await J(N)])
      await fresh(ex("[{ id: B[0], sets: [], pend: [{ w: 20, r: 11, k: 'rp' }] }]")); await A("svOpenCell(0, 0, 'r')"); await tape("6+3+2"); await go(); s = await J("Store.get(L).ex[0].sets[0]"); check("6+3+2 : ✓ note les trois parties", bool(s) and s.get("rp") == [6, 3, 2] and s["r"] == 11, s)
      T, DI = await J("Object.keys(EX).find(i => mtOf(i) === 'time')"), await J("Object.keys(EX).find(i => mtOf(i) === 'dist')")
      await fresh(ex(f"[{{ id: '{T}', sets: [], pend: [{{ k: 'n', sec: 40 }}, {{ k: 'n', sec: 40 }}] }}]")); await A("svOpenCell(0, 0, 'sec')"); a = await touche(); await go(); check("temps : une seule case, ✓ tout de suite", a[0] == "✓" and (await J("Store.get(L).ex[0].sets.map(s => s.sec)")) == [40], a); await go(); check("temps : ↓ à la ligne suivante", await J(F) == [0, 1, "sec"])
      await fresh(ex(f"[{{ id: '{DI}', sets: [], pend: [{{ k: 'n', km: 5, sec: 1500 }}] }}]")); await A("svOpenCell(0, 0, 'km')"); a = await touche(); await go(); c = await touche(); await go(); check("distance : → puis ✓", [a[0], c[0]] == ["→", "✓"] and (await J(N))[0] == 1, [a, c, await J(N)])
      await fresh(ex("[{ id: B[0], sets: [], pend: [{ k: 'w', w: 10, r: 12 }, { k: 'n', w: 20, r: 10 }] }]")); await A("svOpenCell(0, 0, 'r')"); await go(); s = await J("Store.get(L).ex[0].sets"); await go(); check("échauffement : noté comme échauffement, puis ↓ à la série", len(s) == 1 and s[0]["wu"] and await J(F) == [0, 1, "w"], [s, await J(F)])

      print("\n===== 5. ordinateur et « Modifier » =====")
      await fresh(); await A("svOpenCell(0, 0, 'w')"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(450); await pg.keyboard.press("9"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(450); a = [(await J(N))[0], await J(F)]; await pg.keyboard.press("Enter"); await pg.wait_for_timeout(100); check("Entrée : suivante, valide, descend", a == [1, [0, 0, "r"]] and await J(F) == [0, 1, "w"], [a, await J(F)])
      await fresh("mk([2,2,0,0,0,0], 44)"); await A("ACT.finishW()"); await pg.wait_for_timeout(700); await A("S.fin = null; ACT.mfEdit ? ACT.mfEdit({ dataset: { v: L } }) : ACT.openHist({ dataset: { v: L } })"); await pg.wait_for_timeout(200)
      if not await J("svEdit() && !!S.mf.edit"): await A("const e = document.querySelector('[data-act=mfEdit],[data-act=mfGo]'); if (e) e.click()"); await pg.wait_for_timeout(200)
      await A("svOpenCell(0, 0, 'r')"); await pg.wait_for_timeout(100); check("« Modifier » : la touche reste → sur la dernière case", await J("svEdit()") and (await touche())[0] == "→"); await go(); check("« Modifier » : → passe à la ligne suivante", await J("[S.mf.sv.focus.row, S.mf.sv.focus.field]") == [1, "w"])

      print("\n===== 6. baisser le clavier =====")
      for (w, h) in ((390, 844), (320, 568)):
        await pg.set_viewport_size({"width": w, "height": h}); await fresh(); await A("svOpenCell(0, 0, 'w')"); await pg.wait_for_timeout(250); r = await J("(() => { const b = document.querySelector('.svpad [data-act=svPadClose]'), x = b.getBoundingClientRect(); return [b.getAttribute('aria-label'), !!b.querySelector('.svkbd'), x.top >= 0 && x.right <= innerWidth && x.width >= 44 && x.height >= 44]; })()")
        check(f"{w} points : dessin du clavier, visible, assez grand", r == ["Baisser le clavier", True, True], r); await pg.locator(".svpad [data-act=svPadClose]").click(); check(f"{w} points : il se ferme, rien n'est noté", await J("!S.sv.focus") and (await J(N))[0] == 0)
      await pg.set_viewport_size({"width": 390, "height": 844})

      print("\n===== 7. RIR éteint au départ =====")
      rir = lambda: pg.locator(".svpad .svrir").count()
      await fresh(); await A("svOpenCell(0, 0, 'r')"); check("nouvelle personne : pas de RIR", await rir() == 0)
      await fresh(); await A("progWrite(d => { d.progs[d.active].adv = { rir: true, warm: true }; }); updW(o => { o.rir = true; }); svOpenCell(0, 0, 'r')"); check("vieux programme et séance avec « rir: true » recopié : pas de RIR", await rir() == 0 and not await J("progAdv().rir"), await J("progAdv()"))
      await A("progWrite(d => { d.progs[d.active].adv.rirOn = true; }); svOpenCell(0, 0, 'r')"); check("allumé par la personne : il apparaît", await rir() == 1)
      await A("ACT.wToday({ dataset: { k: 'rir' } }); S.sheet = null; svOpenCell(0, 0, 'r')"); check("« Aujourd'hui » : éteint pour cette séance seulement", await rir() == 0 and await J("[liveWorkout().rirOn, progAdv().rir]") == [False, True])
      await fresh(); await A("S.tab = 'progs'; ACT.progEdit({ dataset: { v: progActiveId() } })"); await pg.wait_for_timeout(150); neuf = await J("!!S.pe && !('rirOn' in S.pe.adv)")
      await A("S.peAdvOpen = true; render()"); q = pg.locator("[data-act=peAdv][data-k=rirOn]"); vu = await q.count(); avant = await q.first.get_attribute("aria-checked") if vu else None
      if vu: await q.first.click(); await pg.locator("[data-act=peSave]").first.click(); await pg.wait_for_timeout(300)
      check("réglages avancés : éteint, la clé n'existe pas ; un toucher puis Enregistrer l'allume", [neuf, vu, avant, await J("progAdv().rir")] == [True, 1, "false", True], [neuf, vu, avant, await J("progAdv().rir")])
      await fresh(); await A("updW(o => { o.ex[0].sets.push({ w: 40, r: 9, rir: 2, wu: false, t: Date.now() }); }); ACT.finishW()"); check("un RIR déjà noté reste dans l'historique", await J("Store.get(L).ex[0].sets[0].rir") == 2)

      print("\n===== 8. stockage plein : jamais « Séance enregistrée » =====")
      PLEIN = "window._si = window._si || Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.PLEIN && String(v).length > 200) throw new DOMException('x', 'QuotaExceededError'); return _si.call(this, k, v); }"
      await fresh("mk([3,3,1,0,0,0], 44)"); await A(PLEIN + "; window.PLEIN = 1; ACT.fsGo()"); await pg.wait_for_timeout(700); t = await J("document.body.innerText"); check("le bilan dit « Pas encore enregistrée » et propose « Réessayer »", "Séance enregistrée" not in t and "Pas encore enregistrée" in t and await J("disk(L).live") is True, t[-300:]); await pg.screenshot(path=f"{SHOTS}/3-plein.png")
      await pg.locator("[data-act=fsRetry]").click(); await pg.wait_for_timeout(150); check("toujours plein : on le dit encore", "Pas encore enregistrée" in await J("document.body.innerText"))
      await A("window.PLEIN = 0"); await pg.locator("[data-act=fsRetry]").click(); await pg.wait_for_timeout(200); check("place retrouvée : la séance est vraiment sur l'appareil", await J("disk(L).live") is False and await pg.locator("[data-act=fsRetry]").count() == 0)
      await fresh("mk([3,3,1,0,0,0], 44)"); await pg.evaluate("window.MUSCU_EXPO = true"); await A(PLEIN + "; window.PLEIN = 1"); r = await J("FSX.go()"); check("appli : l'état dit « plein », puis « Réessayer » enregistre", r["full"] is True and await J("FSX.retry()") is False and await J("(window.PLEIN = 0, FSX.retry())") is True and await J("[FSX.state().full, disk(L).live]") == [False, False], r)

      print("\n===== 9. la séance finie a changé sur un autre appareil =====")
      AUTRE = "Store.docs[L] = Object.assign(clone(Store.docs[L]), { notes: 'écrite ailleurs' })"
      await fresh("mk([3,3,1,0,0,0], 44)"); await A("ACT.fsGo()"); await pg.wait_for_timeout(700); await pg.locator("[data-act=frOpen]").click(); await A(AUTRE); await pg.locator("[data-act=frTog]").first.click(); await pg.wait_for_timeout(200)
      check("cocher une case ne l'écrase pas, et on le dit", await J("[Store.get(L).notes, Store.get(L).live, (S.fin.lines || []).length]") == ["écrite ailleurs", False, 0] and "autre appareil" in await J("document.body.innerText"), await J("Store.get(L).notes"))
      await fresh("mk([3,3,1,0,0,0], 44)"); await A("ACT.fsGo()"); await pg.wait_for_timeout(700); await pg.locator("[data-act=frOpen]").click(); q = pg.locator("[data-act=frTog]")
      await A("const t = o => Array.isArray(o) ? o.map(t) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).reverse().map(k => [k, t(o[k])])) : o; Store.docs[L] = t(clone(Store.docs[L]))"); await q.first.click(); await q.last.click(); await q.last.click(); await pg.wait_for_timeout(150)
      check("même séance revenue de la synchro (clés dans un autre ordre) : les cases marchent, plusieurs fois", await J("[(S.fin.lines || []).length > 1, Object.keys(S.fin.on).length, !!S.fin.moved]") == [True, 1, False], await J("[S.fin.on, S.fin.moved]"))
      await fresh("mk([3,3,1,0,0,0], 44)"); await pg.evaluate("window.MUSCU_EXPO = true"); k = (await J("FSX.go()"))["lines"][0]["key"]; await A(AUTRE); r = await J(f"FSX.tog({json.dumps(k)})"); check("appli : même règle, l'état le dit", r["moved"] is True and r["lines"] == [] and await J("Store.get(L).notes") == "écrite ailleurs", r)
      check("aucune erreur JS", not errs, errs[:3]); await b.close()
  finally: srv.kill()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)"); [print("  -", x) for x in RES["bad"]]; sys.exit(1 if RES["bad"] else 0)
if __name__ == "__main__": asyncio.run(main())
