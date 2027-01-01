# « Modifier une séance terminée » (choix de Vuthy du 23/12/2026, façon 2 : un bouton « Modifier ») : src/modifseance.js.
# Lire une séance de l'historique, tout changer sur un brouillon, « Enregistrer » : records, badges des autres séances, courbes, « Précédent »,
# charge conseillée, volume, fatigue, calendrier, calories, type de jour, prochaine séance, import, export et synchro suivent.
# La séance en cours ne bouge jamais. Suppression confirmée, avec « Annuler » quelques secondes.
# Lancer : cd dev && python3 build.py --local && PORT=8841 python3 testmodifseance.py   (captures : SHOTS=<dossier>)
#          et l'app telle qu'en ligne (faux serveur, aucun vrai réseau) : python3 build.py --pwa && PWA=1 PORT=8841 python3 testmodifseance.py
import asyncio, json, os, re, socket, subprocess, sys, time

D = os.path.dirname(os.path.abspath(__file__)); PWA = bool(os.environ.get("PWA")); PAGE = "dist/index.html" if PWA else "index.local.html"
PORT = int(os.environ.get("PORT", "8841")); SHOTS = os.environ.get("SHOTS", ""); CHROME = os.environ.get("CHROME") or ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" if sys.platform == "darwin" else "C:/Program Files/Google/Chrome/Application/chrome.exe")
RES = {"ok": 0, "bad": []}; LOW, SEEN = [], []
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:3000]})" if info != "" and not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# contraste de chaque texte visible avec son vrai fond (4,5 ; 3 pour les grands titres), rien qui dépasse, zones à toucher d'au moins 44 px de haut
LOOK = r"""() => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (f, b, a) => [0, 1, 2].map(i => f[i] * a + b[i] * (1 - a));
  const lum = c => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const bgOf = e => { const st = []; for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c[3] > 0) { st.push(c); if (c[3] >= .99) break; } } let b = [255, 255, 255]; st.reverse().forEach(c => { b = over(c, b, c[3]); }); return b; };
  const roots = document.querySelector('#sheet .sheet') ? [document.querySelector('#sheet .sheet')] : [document.querySelector('#app'), ...document.querySelectorAll('.toast')], low = [], small = [], W = document.documentElement.clientWidth; let wide = '';
  roots.forEach(root => { const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { const t = n.textContent.trim(), e = n.parentElement; if (!t || !/[\p{L}\p{N}]/u.test(t) || e.closest('option,.banner,[data-act=pastOpen],[aria-hidden=true],:disabled,.svdel,.svnum')) continue;
      const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (!r.width || !r.height || (e.checkVisibility && !e.checkVisibility())) continue;
      const s = getComputedStyle(e), b = bgOf(e); let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity;
      const c = rgba(s.color), f = over(c, b, c[3] * o), l1 = lum(f), l2 = lum(b), k = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05), px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.6 && +s.fontWeight >= 700);
      if (k < (big ? 3 : 4.5)) low.push(`« ${t.slice(0, 40)} » ${k.toFixed(2)}`); if (r.right > W + 1 && s.textOverflow !== 'ellipsis') wide = t.slice(0, 40); }
    root.querySelectorAll('.mf button,.mftop button,.mfhdr button,.svpad button,.mfbtns button,.mfrow input').forEach(b => { const r = b.getBoundingClientRect(); if (r.height && r.height < 43.5 && !b.closest('.svdel,.banner') && !b.matches('.svcn,.svcv,.svdel,.mfname,.ghost.small')) small.push((b.getAttribute('aria-label') || b.textContent).slice(0, 30) + ' ' + Math.round(r.height)); }); });
  return { low, wide, small };
}"""
# faux serveur de synchro (version en ligne) : une table en mémoire dans la page, jamais de vrai réseau
FAKE = r"""(() => { const DB = window.__db = JSON.parse(sessionStorage.getItem('__db') || '{"t":1,"rows":{}}'); const save = () => sessionStorage.setItem('__db', JSON.stringify(DB)); window.__delay = 0; const f0 = window.fetch;
  window.__serverPut = (id, data) => { DB.rows[id] = { id, data, deleted: data == null, server_ts: new Date(1767225600000 + (++DB.t) * 1000).toISOString() }; save(); };
  window.fetch = async (u, o = {}) => { u = String(u); if (!u.startsWith('https://faux.test')) return u.startsWith('http') && !u.includes('127.0.0.1') ? new Response('{}', { status: 503 }) : f0(u, o);
    if ((o.method || 'GET') === 'POST') { const rows = JSON.parse(o.body); if (window.__delay) await new Promise(r => setTimeout(r, window.__delay)); rows.forEach(r => window.__serverPut(r.id, r.deleted ? null : r.data)); return new Response(null, { status: 204 }); }
    const since = decodeURIComponent((u.match(/server_ts=gt\.([^&]*)/) || [])[1] || '1970'); return new Response(JSON.stringify(Object.values(DB.rows).filter(r => r.server_ts > since).sort((a, b) => a.server_ts < b.server_ts ? -1 : 1)), { status: 200 }); }; })();"""
SEED = r"""() => {
  const at = (n, h, m) => { const t = new Date(); t.setDate(t.getDate() - n); t.setHours(h, m, 0, 0); return t.getTime(); };
  const st = (t, w, r, rir, o) => Object.assign({ w, r, rir: rir ?? null, wu: false, t: t + 6e5 }, o || {});
  const put = (n, name, ex, o) => { const t = at(n, 18, 5), id = 'w-' + t; Store.set(id, Object.assign({ name, start: t, end: t + 52 * 6e4, live: false, warm: {}, notes: '', ex: ex(t) }, o || {})); return id; };
  window.ID = {
    a: put(28, 'Bras', t => [{ id: 'bench_press', sets: [st(t, 75, 8, 2), st(t, 75, 8, 2)] }]),
    b: put(21, 'Pecs/Dos', t => [{ id: 'bench_press', sets: [st(t, 40, 12, null, { wu: true }), st(t, 80, 8, 2), st(t, 800, 8, 1), st(t, 80, 7, 1)] }, { id: 'row_neutral_close', sets: [st(t, 60, 10, 2), st(t, 60, 9, 1)], note: 'siège cran 4' }], { notes: 'Bonne séance' }),
    c: put(14, 'Bras', t => [{ id: 'bench_press', sets: [st(t, 85, 8, 1), st(t, 85, 7, 1)] }]),
    m: put(9, 'Mesures', t => [{ id: 'pull_up', sets: [st(t, 10, 8, 1)] }, { id: 'f_3_4_Sit-Up', sets: [st(t, 0, 20)] }, { id: 'f_90_90_Hamstring', sets: [st(t, 0, 0, null, { sec: 45 })] }, { id: DIST, sets: [st(t, 0, 0, null, { km: 5, sec: 1500 })] },
      { id: 'f_Band_Assisted_Pull-Up', sets: [st(t, 20, 8, 2)] }, { id: 'lat_raise_db', sets: [st(t, 12, 11, 1, { k: 'rp', rp: [6, 3, 2] })] }]),
    d: put(2, 'Pecs/Dos', t => [{ id: 'bench_press', sets: [st(t, 82.5, 8, 2), st(t, 82.5, 8, 1), st(t, 82.5, 7, 0)] }, { id: 'row_neutral_close', sets: [st(t, 62.5, 10, 2)] }], { carryOut: { row_neutral_close: 2 }, auto: at(2, 23, 0), autoEx: [{ id: 'bench_press', sets: [] }] })
  };
}"""

# le vrai pont de l'app iPhone (INJECT de mobile/src/data/bridge.ts), fabriqué par Node avec ses vrais morceaux : joué dans la page web
def pont():
  import pathlib
  P = pathlib.Path(D, "..", "mobile", "src", "data").resolve(); src = open(P / "bridge.ts", encoding="utf-8").read()
  M, F = P.as_uri(), P.as_posix()   # Windows : les imports veulent une adresse file://, et le script passe par l'entrée (ligne de commande trop longue)
  i = src.index("export const INJECT = `") + len("export const INJECT = "); j = src.index("})(); true;`;", i) + len("})(); true;`")
  js = f"""import {{ readFileSync as R }} from 'node:fs';
import {{ carteInject }} from '{M}/carte-inject.ts'; import {{ widgetsInject }} from '{M}/widgets-inject.ts'; import {{ editInject }} from '{M}/edit-inject.ts'; import {{ endInject }} from '{M}/end-inject.ts'; import {{ exlibInject }} from '{M}/exlib-inject.ts'; import {{ exfichesInject }} from '{M}/exfiches-inject.ts';
import {{ INSTR_JS }} from '{M}/instr-inject.ts'; import {{ recordPriorJs }} from '{M}/record-inject.ts'; import {{ bestsJs }} from '{M}/records-live.ts'; import {{ nomsJs }} from '{M}/noms-inject.ts';
const EXLIB = JSON.parse(R('{F}/exlib.json', 'utf8')), EXFICHES = JSON.parse(R('{F}/exfiches.json', 'utf8'));
process.stdout.write({src[i:j]});"""
  r = subprocess.run(["node", "--input-type=module", "-"], input=js, capture_output=True, text=True, encoding="utf-8"); assert r.returncode == 0, r.stderr[-800:]
  return r.stdout

async def main():
  with socket.socket() as k: # port déjà pris par une autre session : on testerait une autre copie de l'app sans le voir (arrivé le 23/12)
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", has_touch=False)
      pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
      if PWA: await pg.add_init_script(FAKE)
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:260]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def click(sel, wait=180): await pg.locator(sel).first.click(); await pg.wait_for_timeout(wait)
      async def app(): return await pg.inner_text("#app")
      async def sheet(): return (await pg.inner_text("#sheet .sheet")) if await pg.locator("#sheet .sheet").count() else ""
      async def toast(): return " | ".join(await pg.locator(".toast").all_inner_texts()).replace("\u00a0", " ")
      async def keys(s):
        for k in s: await click(f".svpad [data-act=svKey][data-v='{k}']", 30)
      async def cell(i, r, f, v=None):
        await click(f".svrw[data-i='{i}'][data-r='{r}'] [data-f='{f}']", 350)
        if v is not None: await keys(v)
      async def opn(k): await A(f"closeSheet(); ACT.tab({{ dataset: {{ v: 'progress', sub: 'seances' }} }}); ACT.openHist({{ dataset: {{ v: ID.{k} }} }})"); await pg.wait_for_timeout(120)
      async def edit(k): await opn(k); await click("[data-act=mfEdit]")
      async def save(): await click("[data-act=mfSave]", 250)
      async def shot(n, sel=""): # textes trop pâles déjà là avant ce lot : « ＋ Noter une séance passée » (Progrès, sombre), mis à part
        await pg.mouse.move(1, 1)
        if n[:2] not in ("05", "25"): await pg.evaluate("document.querySelectorAll('.toast').forEach(e => e.remove())") # message d'une étape d'avant (le test va plus vite qu'une personne)
        if sel: await pg.evaluate("s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }", sel)
        if SHOTS: os.makedirs(SHOTS, exist_ok=True)
        for dark in (False, True):
          await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); applyTheme(); render()"); await pg.wait_for_timeout(260)
          r = await pg.evaluate(LOOK); tag = f"{n} ({'sombre' if dark else 'clair'})"; SEEN.append(tag)
          if r["low"]: LOW.append((tag, list(dict.fromkeys(r["low"]))))
          if r["wide"]: LOW.append((tag, "dépasse : " + r["wide"]))
          if r["small"]: LOW.append((tag, "petit : " + ", ".join(r["small"][:4])))
          if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, n + ("-sombre" if dark else "-clair") + ".png"))
        await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); render()"); await pg.wait_for_timeout(80)
      doc = lambda k: J(f"Store.get(ID.{k})")
      async def fresh():
        await pg.evaluate("localStorage.clear(); sessionStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)
        await pg.evaluate("window.DIST = Object.keys(EX).find(k => mtOf(k) === 'dist')"); await pg.evaluate(SEED); await pg.wait_for_timeout(100)

      await pg.goto(f"http://127.0.0.1:{PORT}/{PAGE}"); await pg.wait_for_timeout(500)
      await pg.add_init_script("window.addEventListener('load', () => { try { if (!sndCfg().voiceAsked) setSndKeys({ voiceAsked: true }); } catch (e) {} })")
      await fresh()

      print("\n===== 1. lire =====")
      await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } })"); await pg.wait_for_timeout(150)
      await pg.locator("#app .entry[data-act=openHist]").nth(3).click(); await pg.wait_for_timeout(200); t = await app()
      check("un tap ouvre la séance en page, avec « Modifier », ⋯ et le retour", all(x in t for x in ["‹ Historique", "Modifier", "⋯", "Pecs/Dos", "18 h 05", "52 min"]), t[:300])
      check("les 3 chiffres : séries, kg soulevés, kcal", "séries" in t and "kg soulevés" in t and "kcal" in t)
      check("tableau SÉRIE, KG, RÉPS, RIR ; notes de l'exercice et de la séance", all(x in t for x in ["SÉRIE", "KG", "RÉPS", "RIR", "siège cran 4", "Bonne séance"]))
      check("en lecture : aucune case à taper, pas de chrono ni de repos", await pg.locator(".svpad, .svbox, .svok, #restBar, .svrest").count() == 0)
      lit = await pg.locator("nav .on").all_inner_texts(); check("un seul onglet allumé, présent dans la barre (31/12 : plus d'onglet Profil)", len(lit) == 1 and lit[0].strip() in ("Accueil", "Séance"), lit)
      await shot("01-lire")
      await click("[data-act=mfMenu]"); check("⋯ : « Supprimer la séance »", "Supprimer la séance" in await sheet()); await shot("02-menu"); await A("closeSheet()")
      await click("[data-act=mfBack]"); check("‹ Historique ramène à la liste", await pg.locator("#app .entry[data-act=openHist]").count() == 5)
      await A("S.progCal = true; S.calMonth = monthOf(Store.get(ID.d).start); render(); ACT.calDay({ dataset: { v: dateKey(new Date(Store.get(ID.d).start)) } })"); check("le calendrier ouvre la même page", await J("S.tab === 'histw' && S.hw.id === ID.d"))
      await A("S.progCal = false; ACT.tab({ dataset: { v: 'home' } }); ACT.homeDay({ dataset: { v: dateKey(new Date(Store.get(ID.d).start)) } }); ACT.homeDayW({ dataset: { v: ID.d } })"); check("l'Accueil aussi (la ligne de la bulle du jour, accueil lot 3), et le retour dit « Accueil »", "‹ Accueil" in await app())
      await click("[data-act=mfBack]"); check("retour à l'Accueil", await J("S.tab") == "home")

      print("\n===== 2. toucher une série, corriger 800 en 80 =====")
      A0 = await J("({ rec: workoutRecords()[ID.c], hv: recordLog(pgDone()).best.bench_press.hv.w, info: exHistInfo('bench_press').best.w, vol: volumeOf(workouts().filter(w => w._id === ID.b)), kcal: r0(workoutKcal(Store.get(ID.b))), sum: recentRecords(5).map(r => r.exId + r.set.w) })")
      await opn("b"); await pg.locator(".mfread[data-i='0'][data-r='2'] .svcv[data-f=w]").click(); await pg.wait_for_timeout(400)
      check("toucher une série ouvre la modification sur sa case", await J("S.tab === 'modif' && S.mf.sv.focus.i === 0 && S.mf.sv.focus.row === 2 && S.mf.sv.focus.field === 'w'"))
      check("« Enregistrer » gris tant que rien n'a changé", await pg.locator("[data-act=mfSave]").is_disabled())
      check("pas de barre d'onglets, de chrono, de repos ni de ✓", not await pg.locator("nav.tabs").is_visible() and await pg.locator(".svok, .svrest, #svClock, .svtimer").count() == 0)
      await shot("03-modifier-pave", ".svrw[data-i='0'][data-r='2']")
      b0 = await doc("b"); await keys("80")
      check("« Enregistrer » s'allume dès qu'on tape", await pg.locator("[data-act=mfSave]").is_enabled()); await click(".svpad [data-act=svPadClose]")
      check("rien n'est écrit avant « Enregistrer »", await doc("b") == b0 and await J("S.mf.w.ex[0].sets[2].w") == 80)
      await shot("04-modifier"); await save(); t = await toast(); b1 = await doc("b")
      check("enregistré : la série vaut 80, le reste n'a pas bougé", b1["ex"][0]["sets"][2]["w"] == 80 and b1["ex"][0]["sets"][1] == b0["ex"][0]["sets"][1] and b1["ex"][1] == b0["ex"][1] and b1["start"] == b0["start"] and b1["end"] == b0["end"], b1)
      check("aucun champ de travail dans la séance (pend, odd, _id)", not re.search(r'"(pend|pendV|odd|_id|skip)"', json.dumps(b1)), b1)
      check("message : « Séance corrigée » et le record qui bouge", re.search(r"Séance corrigée\. Ton record « .+ » passe de 800 à 85 kg", t) is not None, t); await shot("05-enregistre")
      A1 = await J("({ rec: workoutRecords()[ID.c], hv: recordLog(pgDone()).best.bench_press.hv.w, info: exHistInfo('bench_press').best.w, vol: volumeOf(workouts().filter(w => w._id === ID.b)), kcal: r0(workoutKcal(Store.get(ID.b))), sum: recentRecords(5).map(r => r.exId + r.set.w) })")
      check("record de charge : 800 → 85", A0["hv"] == 800 and A1["hv"] == 85, (A0["hv"], A1["hv"]))
      check("1RM et courbe de l'exercice recalculés", A0["info"] == 800 and A1["info"] == 85)
      check("badge « N records » d'une AUTRE séance recalculé (la 3e redevient un record)", A0["rec"] == 0 and A1["rec"] >= 1, (A0["rec"], A1["rec"]))
      check("records récents recalculés", A0["sum"] != A1["sum"] and "85" in " ".join(A1["sum"]), A1["sum"])
      check("volume par muscle recalculé ou inchangé selon les séries", A0["vol"] == A1["vol"], (A0["vol"], A1["vol"]))
      check("volume soulevé affiché corrigé", "9" not in (await pg.inner_text(".mfnums"))[0:1] and "800" not in await app())

      print("\n===== 3. « Précédent », charge conseillée, fatigue, séries à rattraper =====")
      S0 = await J("({ sug: suggestion('bench_press').w, prev: svLastFull(workouts(), 'bench_press').sets.map(s => s.w), fat: muscleFatigue(), wk: weeklyVolume(7), vol: pgDone().length, carry: carryFor({ name: 'Pecs/Dos', _id: 'x' }) })")
      F0 = await J("fatigueWeeks().reduce((n, w) => n + w.sets, 0)"); await edit("d")
      for r in range(3): await cell(0, r, "w", "90"); await click(".svpad [data-act=svPadClose]", 60)
      await click("[data-mfex='1'] [data-act=mfAddRow]", 400); check("« + Ajouter une série » recopie la dernière et ouvre sa case", await J("S.mf.w.ex[1].sets.length === 2 && S.mf.w.ex[1].sets[1].w === 62.5 && S.mf.w.ex[1].sets[1].r === 10 && S.mf.sv.focus.row === 1"))
      await save(); d1 = await doc("d")
      S1 = await J("({ sug: suggestion('bench_press').w, prev: svLastFull(workouts(), 'bench_press').sets.map(s => s.w), fat: muscleFatigue(), wk: weeklyVolume(7), carry: carryFor({ name: 'Pecs/Dos', _id: 'x' }) })")
      check("« Dernière fois / Précédent » suit la correction", S0["prev"] == [82.5] * 3 and S1["prev"] == [90] * 3, S1["prev"])
      check("charge conseillée recalculée", S1["sug"] > S0["sug"] and S1["sug"] >= 90, (S0["sug"], S1["sug"]))
      check("récupération des muscles et séries de la semaine : la série ajoutée compte", S0["fat"] != S1["fat"] and S0["wk"] != S1["wk"])
      check("séries à rattraper : 2 − la série ajoutée = 1", S0["carry"] == {"row_neutral_close": 2} and S1["carry"] == {"row_neutral_close": 1}, (S0["carry"], S1["carry"]))
      check("séance fermée toute seule : « Annuler » ne peut plus remettre l'ancienne version", "autoEx" not in d1 and d1.get("autoSeen") is True and await J("!autoClosedW()"))
      F1 = await J("fatigueWeeks().reduce((n, w) => n + w.sets, 0)"); check("fatigue de la semaine : la série ajoutée compte tout de suite (calcul gardé 60 s refait)", F1 > F0, (F0, F1))

      print("\n===== 4. jour, heure, durée =====")
      K = "k => k"; k0 = await J("dateKey(new Date(Store.get(ID.a).start))"); k1 = await J(f"addDays('{k0}', 1)"); a0 = await doc("a")
      N0 = await J(f"[dayTypeInfo('{k0}'), dayTypeInfo('{k1}'), actBurn('{k0}').seance, actBurn('{k1}').seance, homeIdx().by['{k0}'] || null]")
      await edit("a"); await click("[data-act=mfWhen]"); await shot("06-date-duree")
      await pg.fill("#mfDay", k1); await pg.fill("#mfTime", "07:30"); await pg.fill("#mfH", "1"); await pg.fill("#mfM", "15"); await A("Store.emit()"); await pg.wait_for_timeout(120)
      check("un rafraîchissement (synchro) ne perd pas ce qu'on tape", await pg.input_value("#mfDay") == k1 and await pg.input_value("#mfM") == "15")
      await click("[data-act=mfWhenOk]"); check("la ligne montre la nouvelle date et la durée", "7 h 30 · 1 h 15" in await app(), (await app())[:200]); await save(); a1 = await doc("a")
      check("début, fin et heure des séries suivent", await J(f"dateKey(new Date(Store.get(ID.a).start)) === '{k1}'") and a1["end"] - a1["start"] == 75 * 60000 and a1["ex"][0]["sets"][0]["t"] - a0["ex"][0]["sets"][0]["t"] == a1["start"] - a0["start"])
      N1 = await J(f"[dayTypeInfo('{k0}'), dayTypeInfo('{k1}'), actBurn('{k0}').seance, actBurn('{k1}').seance, homeIdx().by['{k1}'] || null]")
      check("type de jour (nutrition) : l'ancien jour n'est plus « muscu faite », le nouveau l'est", N0[0]["src"] == "fait" and N1[0]["src"] != "fait" and N1[1] == {"type": "muscu", "src": "fait"}, (N0, N1))
      check("calories de la séance : passées d'un jour à l'autre", N0[2] > 0 and N0[3] == 0 and N1[2] == 0 and N1[3] == N0[2], (N0, N1))
      check("calendrier et semaine de l'Accueil : le bon jour", N1[4] is not None)
      check("durée habituelle de la séance recalculée", await J("progSesMin('Bras')") in (60, 65), await J("progSesMin('Bras')"))
      check("un jour déplacé garde l'identifiant de la séance (pas de doublon)", await J("pgDone().length") == 5)
      await edit("a"); await click("[data-act=mfWhen]"); tm = await J("addDays(todayKey(), 1)")
      await pg.evaluate("v => { const e = document.getElementById('mfDay'); e.max = ''; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }", tm); await click("[data-act=mfWhenOk]")
      check("jamais dans le futur : message clair, la feuille reste", "dans le futur" in await sheet()); await shot("07-date-futur")
      await pg.fill("#mfDay", k1); await pg.fill("#mfH", "0"); await pg.fill("#mfM", "0"); await click("[data-act=mfWhenOk]"); check("durée vide : « Indique une durée »", "Indique une durée" in await sheet())
      await pg.fill("#mfH", "30"); await click("[data-act=mfWhenOk]"); check("durée de 30 h refusée", "moins de 24 heures" in await sheet()); await A("closeSheet()")
      check("rien n'a changé : « Annuler » sort sans question", await pg.locator("[data-act=mfSave]").is_disabled()); await click("[data-act=mfCancel]"); check("retour à la lecture", await J("S.tab") == "histw" and not await sheet())

      print("\n===== 5. nom et note, prochaine séance du programme =====")
      n0 = await J("progNext().name"); await edit("d"); await click("[data-act=mfNote]"); await shot("08-nom-note")
      await pg.fill("#mfNm", "  "); await click("[data-act=mfNoteOk]"); check("nom vide refusé, avec un message", "Donne un nom" in await sheet())
      await pg.fill("#mfNm", "Grosse séance"); await pg.fill("#mfNt", "Note corrigée"); await click("[data-act=mfNoteOk]"); await save(); t = await toast(); d2 = await doc("d")
      check("nom et note enregistrés", d2["name"] == "Grosse séance" and d2["notes"] == "Note corrigée")
      check("nom libre : la prochaine séance du programme ne change pas, et le message n'en parle pas", d2.get("ses") == "Pecs/Dos" and await J("progNext().name") == n0 and "prochaine" not in t, (d2.get("ses"), t))
      check("ses séries à rattraper et sa durée habituelle restent liées à la séance du programme", await J("carryFor({ name: 'Pecs/Dos', _id: 'x' })") == {"row_neutral_close": 1} and await J("workouts().filter(w => wSes(w) === 'Pecs/Dos').length") == 2)
      await edit("d"); await click("[data-act=mfNote]"); await pg.fill("#mfNm", "Bras"); await click("[data-act=mfNoteOk]"); await save(); t = await toast(); n1 = await J("progNext().name")
      check("vraie séance du programme : la prochaine change, et la phrase le dit", n1 != n0 and f"Ta prochaine séance devient « {n1} »" in t, (n0, n1, t))
      await edit("d"); await click("[data-act=mfNote]"); await pg.fill("#mfNm", "Pecs/Dos"); await click("[data-act=mfNoteOk]"); await save(); check("nom remis : prochaine séance comme avant", await J("progNext().name") == n0 and "ses" not in await doc("d"))

      print("\n===== 6. types de série, RIR, séries à retirer, notes d'exercice =====")
      await edit("c"); await click(".svrw[data-i='0'][data-r='0'] [data-f=rir]", 250); check("la case RIR ouvre 0 à 4+", await pg.locator(".mfrir button").count() == 5 and await pg.locator(".svkey[data-act=svKey]").count() == 0); await shot("09-rir")
      await pg.keyboard.press("7"); await click(".mfrir [data-v='3']")
      coul = []
      for th in ("clair", "sombre"): # le bouton choisi garde sa couleur d'effort (31/12 : fond transparent, il avait l'air effacé)
        await A(f"localStorage.setItem('muscu_theme', '{th}'); applyTheme(); render()"); await pg.wait_for_timeout(260)
        coul.append(await J("getComputedStyle(document.querySelector('.mfrir button.on')).backgroundColor"))
      await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); render()"); await pg.wait_for_timeout(80)
      check("RIR choisi : vert de l'effort, en clair et en sombre", coul == ["rgb(46, 125, 79)", "rgb(76, 203, 126)"], coul); await click(".mfok"); check("RIR changé", await J("S.mf.w.ex[0].sets[0].rir") == 3)
      await click(".svrw[data-i='0'][data-r='1'] [data-act=svNum]"); check("le numéro ouvre « Type de série »", "Type de série" in await sheet() and "Retirer la série" in await sheet() and "record" not in (await sheet()).split("Techniques")[0].replace("records", "")); await shot("10-type-serie")
      await click("[data-act=svType][data-v=rp]"); await cell(0, 1, "r", "6"); await click(".svpad [data-act=svKey][data-v='+']", 40); await keys("3"); await click(".svpad [data-act=svPadClose]"); s = await J("S.mf.w.ex[0].sets[1]")
      check("rest-pause « 6+3 » : 9 reps, mini-séries gardées", s["k"] == "rp" and s["r"] == 9 and s["rp"] == [6, 3], s)
      await click(".svrw[data-i='0'][data-r='0'] [data-act=svNum]"); await click("[data-act=svTypeDel]"); check("série retirée, avec « Annuler »", await J("S.mf.w.ex[0].sets.length") == 1 and await pg.locator("#svUndo").is_visible()); await shot("11-serie-retiree")
      await click("#svUndo [data-act=svUndo]"); check("« Annuler » la remet à sa place", await J("S.mf.w.ex[0].sets.length === 2 && S.mf.w.ex[0].sets[0].rir === 3"))
      await click("[data-act=mfExMenu]"); await shot("12-menu-exercice"); await click("[data-act=svExNote]"); check("note de l'exercice : vide au départ (pas celle d'une autre séance)", await pg.input_value("#svExNoteIn") == ""); await pg.fill("#svExNoteIn", "prise serrée"); await click("[data-act=svExNoteOk]"); await save(); c1 = await doc("c")
      check("note d'exercice enregistrée", c1["ex"][0].get("note") == "prise serrée" and c1["ex"][0]["sets"][1]["rp"] == [6, 3], c1["ex"])
      check("elle revient comme dernière note de l'exercice", await J("lastNote('bench_press', 'x')") == "prise serrée")

      print("\n===== 7. exercices : ajouter, remplacer, déplacer, superset, retirer =====")
      await edit("b"); await click("[data-act=mfAddEx]", 300); check("l'écran « Ajouter un exercice » de la séance", "Ajouter un exercice" in await sheet() and "Créer +" in await sheet())
      await A("ACT.pickEx({ dataset: { v: 'squat', mode: 'add' } })"); await pg.wait_for_timeout(350); check("ajouté avec une série vide, pavé ouvert", await J("S.mf.w.ex.length === 3 && S.mf.w.ex[2].id === 'squat' && S.mf.sv.focus.i === 2"))
      await save(); check("série pas remplie : on demande", "n'est pas remplie" in await sheet(), await sheet()); await shot("13-serie-vide"); await click("[data-act=mfFill]", 350); await keys("100"); await click(".svpad [data-act=svNext]", 350); await keys("5"); await click(".svpad [data-act=svPadClose]")
      check("remplie au pavé, case suivante comprise", await J("S.mf.w.ex[2].sets[0].w === 100 && S.mf.w.ex[2].sets[0].r === 5"))
      await click("[data-act=mfAddEx]", 250); await A("ACT.pickEx({ dataset: { v: 'squat', mode: 'add' } })"); await pg.wait_for_timeout(150); check("déjà dans la séance : pas de doublon", await J("S.mf.w.ex.length") == 3 and "déjà dans la séance" in await toast())
      await click("[data-act=mfExMenu][data-i='1']"); await click("[data-act=mfSwap]", 250); check("remplacer : le titre dit quoi", "Remplacer «" in await sheet()); await shot("14-remplacer"); await A("ACT.pickEx({ dataset: { v: 'row_pron_wide', mode: 'add' } })"); await pg.wait_for_timeout(200)
      check("même mesure : les séries passent au nouvel exercice", await J("S.mf.w.ex[1].id === 'row_pron_wide' && S.mf.w.ex[1].sets.length === 2 && S.mf.w.ex[1].sets[0].w === 60"))
      await click("[data-act=mfExMenu][data-i='1']"); await click("[data-act=mfSwap]", 250); await A("ACT.pickEx({ dataset: { v: 'f_90_90_Hamstring', mode: 'add' } })"); await pg.wait_for_timeout(200)
      check("autre mesure : prévenu avant", "ne se note pas pareil" in await sheet() and await J("S.mf.w.ex[1].id") == "row_pron_wide", await sheet()); await shot("15-autre-mesure"); await click("#sheet [data-act=closeSheet]")
      await click("[data-act=mfExMenu][data-i='0']"); await click("[data-act=mfSSAsk]"); await click("[data-act=mfSSOk]"); check("superset", await J("S.mf.w.ex[0].ss && S.mf.w.ex[0].ss === S.mf.w.ex[1].ss"))
      await click("[data-act=mfExMenu][data-i='0']"); await click("[data-act=mfMoveAsk]"); await shot("16-deplacer"); h = await pg.locator(".edith").nth(2).bounding_box(); g = await pg.locator(".editrow").nth(0).bounding_box()
      await pg.mouse.move(h["x"] + 5, h["y"] + 5); await pg.mouse.down(); await pg.mouse.move(h["x"] + 5, g["y"] + 40, steps=6); await pg.mouse.move(h["x"] + 5, g["y"] + 2, steps=4); await pg.mouse.up(); await pg.wait_for_timeout(200)
      check("glisser ≡ change l'ordre", await J("S.mf.w.ex.map(e => e.id)[0]") == "squat", await J("S.mf.w.ex.map(e => e.id)")); await click("#sheet .mfarr[data-i='0'][data-v='1']"); check("↓ aussi (clavier, lecture d'écran)", await J("S.mf.w.ex.map(e => e.id)[1]") == "squat"); await A("closeSheet()")
      i = await J("S.mf.w.ex.findIndex(e => e.id === 'row_pron_wide')"); await click(f"[data-act=mfExMenu][data-i='{i}']"); await click("[data-act=mfRmEx]"); check("retirer : confirmé, avec le nombre de séries", "Ses 2 séries seront effacées" in await sheet(), await sheet()); await shot("17-retirer-exercice"); await click("[data-act=mfRmExOk]")
      check("retiré, et le superset d'un seul exercice disparaît", await J("S.mf.w.ex.length === 2 && !S.mf.w.ex.some(e => e.ss)")); await click("#svUndo [data-act=svUndo]"); check("« Annuler » remet l'exercice et le superset", await J("S.mf.w.ex.length === 3 && S.mf.w.ex.filter(e => e.ss).length === 2"))
      await click(f"[data-act=mfExMenu][data-i='{i}']"); await click("[data-act=mfRmEx]"); await click("[data-act=mfRmExOk]"); await save(); b2 = await doc("b")
      check("enregistré : les séries de l'exercice retiré sont vraiment parties", [e["id"] for e in b2["ex"]] == await J("['bench_press', 'squat']") and await J("exerciseHistory('row_pron_wide').length + exerciseHistory('row_neutral_close').filter(h => h.wid === ID.b).length") == 0, b2["ex"])
      check("les anciens records de l'exercice remplacé suivent", await J("exHistInfo('squat').best.w") == 100)
      await edit("b"); await click("[data-act=mfAddEx]", 250); await A("ACT.exNewOpen()"); check("« Créer + » ne vise pas la séance en cours", await J("S.cx && S.cx.add === false")); await A("Object.assign(S.cx, { name: 'Mon exo test', noLike: true, prim: { key: 'g:x', label: 'Pectoraux', muscles: ['pec_mid'] } }); renderSheet(); ACT.cxSave()"); await pg.wait_for_timeout(300)
      nx = await J("S.mf.w.ex.length"); check("l'exercice créé arrive dans la séance corrigée", nx == 3, (nx, await sheet())); await A("closeSheet()"); await click("[data-act=mfCancel]"); await click("[data-act=mfQuit]")

      print("\n===== 8. tous les types de mesure, livres =====")
      await edit("m"); t = await app(); check("lesté, reps, durée, distance, assisté, rest-pause affichés", all(x in t for x in ["+KG", "SEC", "KM", "TEMPS", "AIDE", "25:00", "6+3+2"]), t); await shot("18-mesures", "[data-mfex='3']")
      await cell(2, 0, "sec", "60"); await click(".svpad [data-act=svPadClose]"); await cell(3, 0, "km", "6"); await click(".svpad [data-act=svNext]", 300); await keys("3000"); await click(".svpad [data-act=svPadClose]"); await cell(0, 0, "w", "12"); await cell(4, 0, "w", "15"); await cell(1, 0, "r", "25"); await save(); m1 = await doc("m"); S_ = [e["sets"][0] for e in m1["ex"]]
      check("chaque mesure s'enregistre au bon endroit", S_[2]["sec"] == 60 and S_[3]["km"] == 6 and S_[3]["sec"] == 1800 and S_[0]["w"] == 12 and S_[4]["w"] == 15 and S_[1]["r"] == 25 and S_[5]["rp"] == [6, 3, 2], S_)
      check("plusieurs records changent : une seule phrase", len(re.findall("Ton record", await toast())) == 1 and "autres records changent" in await toast(), await toast())
      await A("Store.set('profile', Object.assign({}, Store.get('profile', {}), { uW: 'lb', unitW: 'lb' }))"); lb = await J("svLb()")
      if not lb: await A("typeof ACT.uSet === 'function' && ACT.uSet({ dataset: { k: 'w', v: 'lb' } })"); lb = await J("svLb()")
      check("réglage en livres actif pour le test", lb is True, await J("Object.keys(ACT).filter(k => /^u[A-Z]/.test(k))"))
      await edit("a"); t = await app(); check("en livres : colonne LB et valeurs converties", "LB" in t and "165" in t, t[:300]); await cell(0, 0, "w", "176,4"); await click(".svpad [data-act=svPadClose]"); await save(); w = (await doc("a"))["ex"][0]["sets"][0]["w"]; check("gardé en kg (176,4 lb = 80 kg)", abs(w - 80.01) < 0.05, w)
      check("lecture : « lb soulevées »", "lb soulevées" in await app()); await A("const p = clone(Store.get('profile', {})); delete p.uW; delete p.unitW; Store.set('profile', p)"); await A("typeof ACT.uSet === 'function' && svLb() && ACT.uSet({ dataset: { k: 'w', v: 'kg' } })"); check("retour en kg", await J("svLb()") is False)

      print("\n===== 9. chiffre bizarre, quitter, brouillon =====")
      await edit("d"); await cell(0, 0, "w", "900"); await save(); check("« C'est bon ? » avant d'enregistrer", "C'est bon ?" in await sheet() and "900 kg" in await sheet() and await J("S.tab") == "modif", await sheet()); await shot("19-cest-bon")
      await click("[data-act=svBigFix]", 350); check("« Corriger » rouvre la case", await J("S.mf.sv.focus.i === 0 && S.mf.sv.focus.row === 0 && S.mf.sv.focus.field === 'w'")); await A("ACT.svPadClose()"); await click("[data-act=mfSave]"); check("la question revient tant qu'on n'a pas répondu", "C'est bon ?" in await sheet()); await click("[data-act=svBigFix]", 300); await keys("92,5"); await click(".svpad [data-act=svPadClose]")
      check("valeur normale : pas de question", not await sheet()); await click("[data-act=mfCancel]"); check("quitter avec des changements : demandé", "Quitter sans enregistrer ?" in await sheet()); await shot("20-quitter"); await click("#sheet [data-act=closeSheet]"); check("« Continuer à modifier »", await J("S.tab") == "modif")
      raw = await J("[localStorage.getItem('muscu_modif') !== null, Object.keys(Store.docs).some(k => /modif/.test(k)), DON.pack(Store.docs, 0)]"); check("brouillon sur l'appareil seulement (ni synchro ni sauvegarde)", raw[0] and not raw[1] and "92.5" not in json.dumps(raw[2]))
      ids = await J("ID"); await pg.reload(); await pg.wait_for_timeout(600); await pg.evaluate("i => { window.ID = i; }", ids); d3 = await doc("d"); check("app fermée au milieu : la séance n'a pas changé", d3["ex"][0]["sets"][0]["w"] == 90)
      await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } })"); await pg.wait_for_timeout(200); check("l'historique rappelle la modification pas finie", "Modification pas finie" in await app()); await shot("21-historique-brouillon"); await opn("d")
      check("« Tu avais commencé à modifier cette séance » : Reprendre, Oublier", re.search(r"Tu avais commencé à modifier cette séance\s+Oublier\s+Reprendre", await app()) is not None); await shot("22-brouillon")
      await click(".mfwait [data-act=mfForget]"); check("« Oublier », avec « Annuler »", "Tu avais commencé" not in await app() and "oubliée" in await toast()); await click(".toast [data-act=mfUndo]"); check("brouillon remis", "Tu avais commencé" in await app())
      await click(".mfwait [data-act=mfEdit]"); check("« Reprendre » : les changements sont là", await J("S.mf.w.ex[0].sets[0].w") == 92.5 and await pg.locator("[data-act=mfSave]").is_enabled()); await click("[data-act=mfCancel]"); await click("[data-act=mfQuit]"); check("« Quitter sans enregistrer » : rien d'écrit, plus de brouillon", await doc("d") == d3 and "Tu avais commencé" not in await app())

      print("\n===== 10. séance en cours intacte pendant une correction =====")
      await A("ACT.startW({ dataset: { v: 'Pecs/Dos' } })"); await pg.wait_for_timeout(200); await A("if (S.sheet) closeSheet(); const i = 0; const rows = svRows(i); S.sv = null; svSt(); updW(o => { o.ex[0].pend = [{ k: 'n', w: 50, r: 8 }, { k: 'n', w: 50, r: 8 }]; o.pendV = 2; }); svLog(0, 0)"); await pg.wait_for_timeout(200)
      L0 = await J("(() => { const w = liveWorkout(); return { w, rest: REST.end, id: w._id }; })()"); check("séance en cours avec une série notée et un repos lancé", len(L0["w"]["ex"][0]["sets"]) == 1 and L0["rest"] > 0, L0["w"]["ex"][0])
      await edit("c"); await cell(0, 0, "w", "86"); await click(".svpad [data-act=svPadClose]"); await click("[data-mfex='0'] [data-act=mfAddRow]", 300); await shot("23-pendant-une-seance"); await click(".svpad [data-act=svPadClose]"); await click("[data-act=mfExMenu]"); await click("[data-act=svExNote]"); await pg.fill("#svExNoteIn", "test"); await click("[data-act=svExNoteOk]")
      await click("[data-act=mfAddEx]", 250); await A("ACT.pickEx({ dataset: { v: 'dips', mode: 'add' } })"); await pg.wait_for_timeout(200); await keys("5"); await click(".svpad [data-act=svNext]", 250); await keys("8"); await click(".svpad [data-act=svPadClose]"); await save()
      L1 = await J("(() => { const w = liveWorkout(); return { w, rest: REST.end, id: w._id }; })()"); check("après « Enregistrer » : la séance en cours, ses séries et son repos n'ont pas bougé", L0 == L1, (L0, L1)); check("et la vieille séance est corrigée", [len(e["sets"]) for e in (await doc("c"))["ex"]] == [3, 1])
      await A("S.chrono = { i: 0, exId: liveWorkout().ex[0].id, wid: liveWorkout()._id, t0: Date.now() - 9000, goal: 0, buzzed: false, idx: 0 }"); await edit("c"); await A("render()"); await pg.wait_for_timeout(400)
      check("le chrono de la séance en cours continue pendant la correction", await J("!!S.chrono && !!document.getElementById('chronoBar')")); await A("svChFini()"); await pg.wait_for_timeout(200); await A("if (S.sheet) closeSheet()"); check("« Fini » du chrono note dans la séance en cours, pas dans la vieille", await J("S.tab === 'modif' && S.mf.w.ex[0].sets.length === 3"), await J("S.mf.w.ex[0].sets.length")); await A("ACT.mfQuit()")
      await A("ACT.cancelWok()"); await pg.wait_for_timeout(150)

      print("\n===== 11. supprimer =====")
      n = await J("pgDone().length"); d4 = await doc("d"); await opn("d"); await click("[data-act=mfMenu]"); await click("[data-act=delW]"); check("confirmation avant de supprimer", "Supprimer cette séance ?" in await sheet() and "records" in await sheet() and await doc("d") is not None); await shot("24-supprimer"); await click("#sheet [data-act=closeSheet]"); check("« Annuler » : rien n'est supprimé", await doc("d") == d4)
      await click("[data-act=mfMenu]"); await click("[data-act=delW]"); await click("[data-act=mfDelOk]", 250); check("supprimée, retour à l'historique, « Annuler » proposé", await J("pgDone().length") == n - 1 and await J("S.tab") == "progress" and await pg.locator(".toast [data-act=mfUndo]").is_visible(), await toast()); await shot("25-supprimee")
      check("ses records et « Précédent » sont partis avec elle", await J("svLastFull(workouts(), 'bench_press').date === Store.get(ID.c).start")); await click(".toast [data-act=mfUndo]"); check("« Annuler » la remet telle quelle", await doc("d") == d4 and await J("pgDone().length") == n)
      await edit("a"); await click("[data-act=mfExMenu]"); await click("[data-act=mfRmEx]"); await click("[data-act=mfRmExOk]"); await save(); check("vidée de toutes ses séries : on propose de la supprimer", "n'a plus aucune série" in await sheet()); await shot("26-seance-vide"); await click("#sheet [data-act=closeSheet]"); check("« Continuer à modifier » : rien d'écrit", await doc("a") is not None and await J("S.tab") == "modif"); await A("ACT.mfQuit()")

      print("\n===== 12. import, export, autre appareil =====")
      await A("const t = Store.get(ID.a).start - 40 * 864e5; ID.i = 'w-' + t; ID.j = 'w-' + (t + 864e5); Store.set(ID.i, { name: 'Séance importée', start: t, end: t, ex: [{ id: 'bench_press', sets: [{ w: 60, r: 10, wu: false, rir: null, t }] }], warm: {}, notes: '', imp: 'imp-t' }); Store.set(ID.j, { name: 'Autre importée', start: t + 864e5, end: t + 864e5, ex: [{ id: 'squat', sets: [{ w: 60, r: 10, wu: false, rir: null, t }] }], warm: {}, notes: '', imp: 'imp-t' }); Store.set('imports', { map: {}, lots: [{ id: 'imp-t', at: Date.now(), n: 2, src: 'x', ids: [ID.i, ID.j], cx: [] }] })")
      i0 = await doc("i"); await edit("i"); check("importée sans durée : « durée inconnue »", "durée inconnue" in await app()); await click("[data-act=mfWhen]"); check("« Ajouter une durée »", "Ajouter une durée" in await sheet()); await shot("27-duree-inconnue"); await click("[data-act=mfDurAdd]"); await pg.fill("#mfM", "45"); await pg.fill("#mfDay", await J("addDays(dateKey(new Date(Store.get(ID.i).start)), 3)")); await click("[data-act=mfWhenOk]"); await save(); i1 = await doc("i")
      check("date d'origine gardée, durée ajoutée", i1["start0"] == i0["start"] and i1["end"] - i1["start"] == 45 * 60000 and i1["start"] != i0["start"], i1)
      check("réimporter le même fichier : reconnue, pas de doublon", await J(f"(() => {{ const f = recupPlan.toString(); const starts = workouts().filter(w => !w.live && w.start).flatMap(w => (w.start0 ? [w.start, w.start0] : [w.start])); return f.includes('start0') && IMP.dups([{{ start: {i0['start']} }}], starts).length; }})()") == 1)
      await A("ACT.recupUndo({ dataset: { v: 'imp-t' } })"); t = await sheet(); check("annuler l'import : dit que la séance corrigée reste", "La séance que tu as corrigée reste" in t and "La séance importée" in t, t); await shot("28-annuler-import"); await click("[data-act=recupUndoOk]", 250); check("la corrigée est gardée, l'autre retirée", await doc("i") is not None and await doc("j") is None)
      csv = await J("DON.csvSeances(Store.docs, id => getEx(id).name, mtOf)"); check("export Excel : les valeurs corrigées", "86" in csv and ";800;" not in csv and "Grosse séance" not in csv)
      await edit("c"); await cell(0, 0, "r", "9"); await click(".svpad [data-act=svPadClose]"); await A("const o = clone(Store.get(ID.c)); o.notes = 'autre appareil'; Store.set(ID.c, o)"); await save(); check("séance changée ailleurs pendant la correction : on demande", "a changé ailleurs" in await sheet(), await sheet()); await shot("29-change-ailleurs"); await click("[data-act=mfSure]", 250); c2 = await doc("c"); check("« Ma correction » gagne si on la choisit", c2["ex"][0]["sets"][0]["r"] == 9 and c2["notes"] == "")
      await edit("c"); await cell(0, 0, "r", "8"); await click(".svpad [data-act=svPadClose]"); await A("Store.del(ID.c)"); await save(); check("séance supprimée ailleurs : on demande", "supprimée ailleurs" in await sheet()); await click("[data-act=mfOther]"); check("« La laisser supprimée »", await doc("c") is None)
      check("notifications et compléments : lisent la dernière séance", await J("notifData().last === Store.get(ID.d).end"))
      check("aucun texte de l'écran ne parle d'« IA »", not re.search(r"\bIA\b", re.sub(r"//.*", "", open(os.path.join(D, "src", "modifseance.js"), encoding="utf-8").read())))

      print("\n===== 12 bis. app iPhone : la même page, avec le vrai pont =====")
      await fresh(); await A("Store.set('profile', Object.assign({}, Store.get('profile', {}), { lastScope: 'routine' })); ACT.startW({ dataset: { v: 'Pecs/Dos' } }); if (S.sheet) closeSheet(); if (!liveWorkout().ex.some(e => e.id === 'bench_press')) addExToLive('bench_press'); window.MUSCU_EXPO = true; window.__msgs = []; window.ReactNativeWebView = { postMessage: m => window.__msgs.push(JSON.parse(m)) }")
      await pg.evaluate(pont()); await pg.wait_for_timeout(300); LV = "(() => { const e = window.__mb.vm().live.ex.find(x => x.id === 'bench_press'); return JSON.stringify([e, e.sug && e.sug.w]); })()"
      v0 = await J(LV); check("séance native : « Dernière fois » lit la dernière séance de la même routine (82,5)", "82.5" in v0, v0)
      await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } })"); await pg.wait_for_timeout(250); await A("window.__msgs = []"); await pg.locator("#app .entry[data-act=openHist]").first.click(); await pg.wait_for_timeout(300)
      check("une séance de l'historique s'ouvre dans la page web, avec « Modifier »", "Modifier" in await app() and await J("S.tab") == "histw"); m = await J("window.__msgs.filter(x => x.type === 'tab').map(x => x.v)"); check("l'app iPhone garde la page web affichée (jamais l'écran Séance natif)", all(x not in ("workout", "today") for x in m), m)
      await A("window.__msgs = []"); await click("[data-act=mfEdit]", 350); m = await J("window.__msgs.filter(x => x.type === 'pill' || x.type === 'tab').map(x => [x.type, x.off, x.v])"); check("« Modifier » : la pastille de la séance en cours s'efface, après le changement de page", m and m[-1][:2] == ["pill", True], m)
      for r in range(3): await cell(0, r, "w", "95"); await click(".svpad [data-act=svPadClose]", 60)
      await click("[data-act=mfNote]"); await pg.fill("#mfNm", "Séance libre"); await click("[data-act=mfNoteOk]"); await A("window.__msgs = []"); await save(); await pg.wait_for_timeout(200); m = await J("window.__msgs.filter(x => x.type === 'pill' || x.type === 'tab').map(x => [x.type, x.off, x.v])")
      check("après « Enregistrer » : la pastille revient", any(x[0] == "pill" and x[1] is False for x in m) and not any(x[0] == "pill" and x[1] for x in m), m)
      v1 = await J(LV); check("séance native : « Dernière fois » et charge conseillée suivent la correction, même renommée", "95" in v1 and "82.5" not in v1, v1)
      check("la séance en cours est toujours là, sans changement", await J("!!liveWorkout() && liveWorkout().name === 'Pecs/Dos'"))
      await pg.reload(); await pg.wait_for_timeout(400)

      if PWA:
        print("\n===== 13. synchro (version en ligne, faux serveur) =====")
        await fresh(); await A("localStorage.setItem('muscu_cfg', JSON.stringify({ url: 'https://faux.test', anon: 'x' })); Sync.setSess({ access_token: 'x', refresh_token: 'x', expires_at: Date.now() + 9e6, user: { id: 'u', email: 'test@exemple.fr' } })"); await pg.evaluate("Sync.run(true)"); await pg.wait_for_timeout(200)
        check("les séances sont sur le serveur", await J("window.__db.rows[ID.b].data.ex[0].sets[2].w") == 800 and await J("Object.keys(Store.meta.dirty).length") == 0)
        await edit("b"); await cell(0, 2, "w", "80"); await click(".svpad [data-act=svPadClose]"); await save(); await pg.evaluate("Sync.run(true)"); await pg.wait_for_timeout(200)
        check("la correction part sur le serveur", await J("window.__db.rows[ID.b].data.ex[0].sets[2].w") == 80)
        await A("window.__delay = 700; const o = clone(Store.get(ID.b)); o.notes = 'envoi'; Store.set(ID.b, o); window.__run = Sync.run(true)"); await pg.wait_for_timeout(200); await A("const o = clone(Store.get(ID.b)); o.notes = 'pendant'; Store.set(ID.b, o)"); await pg.evaluate("window.__run"); await A("window.__delay = 0")
        check("corrigée PENDANT un envoi : elle reste à envoyer", await J("!!Store.meta.dirty[ID.b]")); await pg.evaluate("Sync.run(true)"); check("et n'est pas écrasée par l'ancienne version", await J("Store.get(ID.b).notes === 'pendant' && window.__db.rows[ID.b].data.notes === 'pendant'"), await J("[Store.get(ID.b).notes, window.__db.rows[ID.b].data.notes]"))
        await ctx.set_offline(True); await edit("c"); await cell(0, 0, "w", "88"); await click(".svpad [data-act=svPadClose]"); await save(); await pg.wait_for_timeout(100); check("hors ligne : enregistré sur l'appareil, à envoyer", (await doc("c"))["ex"][0]["sets"][0]["w"] == 88 and await J("!!Store.meta.dirty[ID.c]")); await A("window.__serverPut(ID.a, Object.assign(clone(Store.get(ID.a)), { notes: 'de l autre appareil' }))"); await ctx.set_offline(False); await pg.evaluate("Sync.run(true)"); await pg.wait_for_timeout(200)
        check("de retour en ligne : envoyé, et le changement de l'autre appareil arrive", await J("window.__db.rows[ID.c].data.ex[0].sets[0].w === 88 && Store.get(ID.a).notes === 'de l autre appareil'"))
        await opn("d"); await click("[data-act=mfMenu]"); await click("[data-act=delW]"); await click("[data-act=mfDelOk]", 200); await pg.evaluate("Sync.run(true)"); gone = await J("window.__db.rows[ID.d].deleted"); await click(".toast [data-act=mfUndo]"); await pg.evaluate("Sync.run(true)"); check("supprimée puis remise : le serveur suit", gone is True and await J("window.__db.rows[ID.d].deleted === false && !!Store.get(ID.d)"))
        check("le brouillon ne part jamais sur le serveur", await J("!Object.keys(window.__db.rows).some(k => /modif/.test(k))"))

      check(f"contraste, débordement et zones à toucher ({len(SEEN)} vues claires et sombres)", not LOW, LOW)
      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} KO"); [print("  KO :", x) for x in RES["bad"]]
  sys.exit(1 if RES["bad"] else 0)
if __name__ == "__main__": asyncio.run(main()) # LOOK et pont() servent aussi à testcartes.py
