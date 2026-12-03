# Bloc 3, livraison D (03/12) : écran « Cette semaine » (Progrès › Exercices › Détail ›), écran 5 de la maquette corrigée.
# Réponse de Vuthy (03/12) : comme la maquette — grands groupes (Dos, Épaules…), seulement ceux travaillés, du plus au moins
# travaillé, le détail en petit gris dessous, les muscles à 0 sur une seule ligne grise ; zone 10 à 20 en pointillés.
# Le calcul attendu est refait ici en Python (règle écrite dans le plan), à partir des muscles de chaque exercice lus dans l'app.
# Lancer depuis dev/ après `python3 build.py --local` : python3 testsemaine.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8841")); SH = f"{D}/shots/progres/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# grands groupes (plan de la livraison D) : Dos et Épaules réunis, les autres comme avant ; ordre habituel pour les égalités
BIG = [("Pectoraux", ["Pectoraux"]), ("Dos", ["Dos – largeur", "Dos – épaisseur"]), ("Épaules", ["Épaules avant", "Épaules latérales", "Épaules arrière"]),
       ("Biceps", ["Biceps"]), ("Triceps", ["Triceps"]), ("Avant-bras", ["Avant-bras"]), ("Abdos", ["Abdos"]), ("Quadriceps", ["Quadriceps"]),
       ("Ischios", ["Ischios"]), ("Fessiers", ["Fessiers"]), ("Mollets", ["Mollets"]), ("Adducteurs", ["Adducteurs"]), ("Lombaires", ["Lombaires"]),
       ("Trapèzes", ["Trapèzes"]), ("Coiffe des rotateurs", ["Coiffe des rotateurs"])]
BIG_OF = {g: b for b, gs in BIG for g in gs}
SHORT = {"Dos – largeur": "largeur", "Dos – épaisseur": "épaisseur", "Épaules avant": "avant", "Épaules latérales": "latérales", "Épaules arrière": "arrière"}
import math
def num(v):
  v = math.floor(v * 10 + 0.5) / 10  # comme Math.round (round() de Python arrondit 2,5 à 2)
  return (str(int(v)) if v == int(v) else str(v).replace(".", ","))
# relecture du 03/12 : les parties de Dos / Épaules sont arrondies ensemble pour que le détail AFFICHÉ fasse le total affiché
# (au dixième : arrondi vers le bas, puis les dixièmes qui manquent aux plus grands restes, à égalité dans l'ordre habituel)
def split(total, vals):
  T = math.floor(total * 10 + 0.5); fl = [math.floor(v * 10 + 1e-9) for v in vals]; rest = T - sum(fl)
  for f, i in sorted([(v * 10 - fl[i], i) for i, v in enumerate(vals)], key=lambda x: (-x[0], x[1])):
    if rest > 0 and f > 1e-9: fl[i] += 1; rest -= 1
  return [x / 10 for x in fl]
def detail_txt(bname, big, sub):
  gs = dict(BIG)[bname]
  if len(gs) == 1: return ""
  # toutes les parties d'un grand groupe travaillé, même à 0 (relecture du 03/12 : « Épaules arrière » à 0 n'apparaissait nulle part)
  return " · ".join(f"{SHORT[g]} {num(v)}" for g, v in zip(gs, split(big[bname], [sub.get(g, 0) for g in gs])))
def series(v): return f"{num(v)} série{'s' if v >= 2 else ''}"

# séances de CETTE semaine (lundi + 0/1 jours) et de la semaine d'avant ; séries de travail seulement
SETUP = """(() => { Store.ids('w-').forEach(k => Store.del(k));
  const mon = weekKey(new Date()), T = (k, h) => { const d = parseKey(k); d.setHours(h, 0, 0, 0); return d.getTime(); };
  const W = (o, h, name, ex) => { const k = addDays(mon, o), s = T(k, h); Store.set('w-' + s, { name, start: s, end: s + 3600e3, live: false,
    ex: ex.map(([id, n]) => ({ id, sets: [...Array(n)].map(() => ({ w: 50, r: 10, rir: null, wu: false, t: s })) })) }); };
  W(-7, 9, 'Avant', [['bench_press', 3]]);
  W(0, 7, 'Haut', [['bench_press', 4], ['row_pron_wide', 4], ['lat_pulldown_pron', 4], ['lat_raise_db', 3], ['bayesian_curl', 3]]);
  W(0, 10, 'Bas', [['squat', 4], ['leg_ext', 3], ['seated_leg_curl', 2]]);
  render(); return true; })()"""
EX_IDS = ["bench_press", "row_pron_wide", "lat_pulldown_pron", "lat_raise_db", "bayesian_curl", "squat", "leg_ext", "seated_leg_curl"]
CUR = [("bench_press", 4), ("row_pron_wide", 4), ("lat_pulldown_pron", 4), ("lat_raise_db", 3), ("bayesian_curl", 3), ("squat", 4), ("leg_ext", 3), ("seated_leg_curl", 2)]

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      for dark, width in ((False, 390), (True, 390), (False, 375)):
        ctx = await b.new_context(viewport={"width": width, "height": 844}, device_scale_factor=2, color_scheme="dark" if dark else "light")
        pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        async def J(x):
          try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
          except Exception as e: return f"ERREUR {str(e)[:200]}"
        async def detail(): await pg.evaluate("S.tab = 'progress'; S.progTab = 'exos'; S.progSub = 'semaine'; render(); window.scrollTo(0, 0)"); await pg.wait_for_timeout(500)
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)
        if dark: await pg.evaluate("document.documentElement.classList.add('dark')")
        sfx = " (sombre)" if dark else f" ({width} px)" if width != 390 else ""
        if not dark and width == 390:
          # ===== semaine vide =====
          await detail(); t = await pg.inner_text("#app")
          check("semaine vide : « Pas encore de série cette semaine », pas de ligne", "Pas encore de série cette semaine" in t and await pg.locator("#app .pgvrow").count() == 0 and "NaN" not in t, t[:300])
        await J(SETUP)
        # ===== calcul attendu (Python), à partir des muscles de chaque exercice =====
        mus = await J("Object.fromEntries(Object.entries(MUSCLES).map(([k, v]) => [k, v[1]]))")
        exs = await J("Object.fromEntries(" + json.dumps(EX_IDS) + ".map(id => { const x = getEx(id); return [id, { prim: x.prim, sec: x.sec, skip: noMuscleLoad(x) }]; }))")
        big = {bname: 0 for bname, _ in BIG}; sub = {}
        for id, n in CUR:
          x = exs[id]
          if x["skip"]: continue
          pb = {BIG_OF[mus[m]] for m in x["prim"] if m in mus}
          sb = {BIG_OF[mus[m]] for m in x["sec"] if m in mus} - pb
          for g in pb: big[g] += n
          for g in sb: big[g] += n * 0.5
          # détail (relu le 03/12) : la part de l'exercice dans un grand groupe va à ses parties de même niveau, à parts égales,
          # pour que le détail fasse toujours exactement le total (« Dos 8 : largeur 4 · épaisseur 4 », pas « largeur 6 · épaisseur 6 »)
          pd = {mus[m] for m in x["prim"] if m in mus}; sd = {mus[m] for m in x["sec"] if m in mus} - pd
          for g in pb:
            parts = [gg for gg in pd if BIG_OF[gg] == g]
            for gg in parts: sub[gg] = sub.get(gg, 0) + n / len(parts)
          for g in sb:
            parts = [gg for gg in sd if BIG_OF[gg] == g]
            for gg in parts: sub[gg] = sub.get(gg, 0) + n * 0.5 / len(parts)
        if not dark and width == 390:
          got = await J("typeof pgBigVol === 'function' ? pgBigVol(pgDone().filter(w => dateKey(new Date(w.start)) >= weekKey(new Date()))) : null")
          check("pgBigVol : séries par grand groupe = calcul indépendant (Dos et Épaules réunis, une série compte 1 ou ½, jamais 1,5)", isinstance(got, dict) and got.get("big") == big, [got and got.get("big"), big])
          check("pgBigVol : détail des parties = calcul indépendant", isinstance(got, dict) and all(abs((got.get("part") or {}).get(g, 0) - v) < 1e-9 for g, v in sub.items()) and all(abs(v - sub.get(g, 0)) < 1e-9 for g, v in (got.get("part") or {}).items()), [got and got.get("part"), sub])
          sums = {bname: round(sum(sub.get(gg, 0) for gg in gs), 6) for bname, gs in BIG if len(gs) > 1}
          check("le détail de Dos et d'Épaules fait exactement le total", all(abs(sums[g] - big[g]) < 1e-9 for g in sums), [sums, {g: big[g] for g in sums}])
          one = await J("typeof pgBigVol === 'function' ? pgBigVol([{ ex: [{ id: 'row_pron_wide', sets: [{ w: 60, r: 10 }, { w: 60, r: 10 }, { w: 60, r: 10 }, { w: 60, r: 10 }] }] }]).big.Dos : null")
          check("rowing seul, 4 séries : 4 séries de Dos (pas 6, même s'il touche largeur et épaisseur)", one == 4, one)
          wk = await J("(() => { const w = pgWeekSummary(); return { big: w.big, level: w.level, vol: w.vol }; })()")
          check("pgWeekSummary : big = pgBigVol de la semaine", isinstance(wk, dict) and wk.get("big") == big, wk if not isinstance(wk, dict) else wk.get("big"))
          if isinstance(wk, dict) and wk.get("vol"):
            # relecture du 03/12 : le corps lit les mêmes chiffres que la liste (part de chaque muscle), plus volumeOf
            exp_level = {g: ("hi" if big[BIG_OF[g]] >= 10 else "mid") if sub.get(g, 0) > 0 else "lo" for g in wk["vol"]}
            check("corps : un muscle qui a une part dans la liste prend la couleur de son grand groupe (beaucoup dès 10), sinon « rien »", wk.get("level") == exp_level,
                  {g: [wk["level"].get(g), exp_level[g]] for g in exp_level if wk["level"].get(g) != exp_level[g]})
        # ===== écran =====
        await detail(); t = await pg.inner_text("#app")
        rows = await J("[...document.querySelectorAll('#app .pgvrow')].map(r => [r.querySelector('.pgvn')?.textContent.trim(), r.querySelector('.pgvv')?.textContent.trim(), r.querySelector('.pgvsub')?.textContent.trim() || '', r.querySelectorAll('.pgz').length])")
        order = [bname for bname, _ in BIG]
        exp_rows = sorted([bname for bname in order if big[bname] > 0], key=lambda g: (-big[g], order.index(g)))
        exp = [[g, series(big[g]), detail_txt(g, big, sub), 2] for g in exp_rows]
        check("lignes : grands groupes travaillés, du plus au moins travaillé, « N séries », détail gris sous Dos / Épaules, 2 traits pointillés" + sfx, rows == exp, [rows, exp])
        zero = [bname for bname in order if big[bname] == 0]
        zt = await J("document.querySelector('#app .pgvzero')?.textContent.trim() || ''")
        check("ligne grise : « Pas travaillés cette semaine : » + les grands groupes à 0, dans l'ordre habituel" + sfx, zt == "Pas travaillés cette semaine : " + ", ".join(zero) + ".", [zt, zero])
        check("repère : « Repère 10 à 20 séries par muscle (pointillés) »" + sfx, "Repère 10 à 20 séries par muscle (pointillés)" in t and "½ série" in t, t[-300:])
        check("plus d'ancien tableau de 18 groupes" + sfx, await pg.locator("#app table.vol").count() == 0)
        geo = await J("(() => { const r = document.querySelector('#app .pgvrow .pgvbar'); if (!r) return null; const R = r.getBoundingClientRect(), z = [...r.querySelectorAll('.pgz')].map(e => { const b = e.getBoundingClientRect(); return (b.left + b.width / 2 - R.left) / R.width; });"
                      " const f = r.querySelector('i').getBoundingClientRect().width / R.width; return { z, f }; })()")
        M = max(22, max(big.values()))
        check("traits à 10 et 20 séries sur une barre de 0 à " + str(M) + ", remplissage = séries" + sfx, isinstance(geo, dict) and abs(geo["z"][0] - 10 / M) < 0.02 and abs(geo["z"][1] - 20 / M) < 0.02 and abs(geo["f"] - big[exp_rows[0]] / M) < 0.02, geo)
        lab = await J("document.querySelector('#app .pgvrow .pgvbar')?.getAttribute('aria-label') || ''")
        check("barre lue : « N séries, repère 10 à 20 »" + sfx, lab.startswith(series(big[exp_rows[0]])) and "10 à 20" in lab, lab)
        check("sous-titre gardé : séances · séries" + sfx, "2 séances · " in t and "Cette semaine" in t, t[:200])
        check("aucun NaN / undefined" + sfx, "NaN" not in t and "undefined" not in t)
        ow = await J("document.documentElement.scrollWidth <= window.innerWidth")
        check("pas de défilement de côté" + sfx, ow is True, ow)
        await pg.screenshot(path=SH + ("d2-semaine-sombre.png" if dark else "d3-semaine-375.png" if width == 375 else "d1-semaine.png"), full_page=True)
        check("aucune erreur JavaScript" + sfx, not errs, errs[:2])
        if not dark and width == 390:
          # ===== relecture du 03/12 : 12 tirages verticaux + 10 développés épaules + 3 soulevés de terre =====
          await J("""(() => { Store.ids('w-').forEach(k => Store.del(k)); const mon = weekKey(new Date()), d = parseKey(mon); d.setHours(8, 0, 0, 0); const s = d.getTime();
            const ex = [['lat_pulldown_pron', 12], ['shoulder_press', 10], ['f_Barbell_Deadlift', 3]].map(([id, n]) => ({ id, sets: [...Array(n)].map(() => ({ w: 50, r: 10, rir: null, wu: false, t: s })) }));
            Store.set('w-' + s, { name: 'Test', start: s, end: s + 3600e3, live: false, ex }); render(); return true; })()""")
          await detail()
          r2 = await J("[...document.querySelectorAll('#app .pgvrow')].map(r => [r.querySelector('.pgvn').textContent.trim(), r.querySelector('.pgvv').textContent.trim(), r.querySelector('.pgvsub')?.textContent.trim() || ''])")
          d2 = {r[0]: r for r in r2} if isinstance(r2, list) else {}
          check("Dos : le détail AFFICHÉ fait le total affiché (soulevé de terre : 0,75 + 0,75 → pas « 0,8 · 0,8 »)", d2.get("Dos") == ["Dos", "13,5 séries", "largeur 12,8 · épaisseur 0,7"], r2)
          check("Épaules : la partie à 0 est écrite (« latérales 0 »), rien n'est perdu", d2.get("Épaules") == ["Épaules", "16 séries", "avant 10 · latérales 0 · arrière 6"], r2)
          lv = await J("pgWeekSummary().level")
          check("corps = la liste : latérales à 0 dans la liste → « rien » ; arrière 6 et épaisseur 0,75 → couleur du grand groupe", isinstance(lv, dict) and lv.get("Épaules latérales") == "lo" and lv.get("Épaules arrière") == "hi" and lv.get("Épaules avant") == "hi" and lv.get("Dos – épaisseur") == "hi" and lv.get("Dos – largeur") == "hi", lv)
          # ===== semaine de cardio seulement : pas « Pas encore de série » sous « 1 séance · 3 séries » =====
          await J("""(() => { Store.ids('w-').forEach(k => Store.del(k)); const mon = weekKey(new Date()), d = parseKey(mon); d.setHours(8, 0, 0, 0); const s = d.getTime();
            Store.set('w-' + s, { name: 'Footing', start: s, end: s + 3600e3, live: false, ex: [{ id: 'f_Jogging_Treadmill', sets: [1, 2, 3].map(() => ({ km: 3, sec: 1200, wu: false, t: s })) }] }); render(); return true; })()""")
          await detail(); t3 = await pg.inner_text("#app")
          check("semaine de cardio seulement : « 1 séance · 3 séries » et « Pas encore de série de musculation… (le cardio et les étirements ne comptent pas ici) »",
                "1 séance · 3 séries" in t3 and "Pas encore de série de musculation cette semaine" in t3 and "cardio" in t3 and "Pas encore de série cette semaine." not in t3 and await pg.locator("#app .pgvrow").count() == 0, t3[:400])
          check("aucune erreur JavaScript (cas de la relecture)", not errs, errs[:2])
        await ctx.close()
      await b.close()
  finally:
    srv.terminate()
  print(f"{RES['ok']} OK, {len(RES['bad'])} échec(s)", RES["bad"])
  raise SystemExit(1 if RES["bad"] else 0)

asyncio.run(main())
