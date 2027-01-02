# « Récupérer mon historique » (décision de Vuthy du 23/12/2026) : importer ses séances d'une autre appli (fichier CSV d'export) ou d'un tableau.
# Profil › Mes données › « Récupérer mon historique » : assistant en 3 étapes (option A), fichier reconnu tout seul = étape 1 sautée (B),
# carte « Retrouve tes records d'avant » sur l'historique vide (C). L'import AJOUTE sans écraser, tout en kg, étiquette « importée »,
# « Annuler cet import » pendant 30 jours. Le « Tableau pour Excel » de l'app se relit à l'identique (aller-retour).
# Fichiers d'exemple : dev/exemples-import/ (écrits d'après les colonnes documentées). Mêmes fichiers dans mobile/src/data/import-histo.test.ts.
# Écran 1 simplifié (Vuthy, 23/12) : un gros bouton pour tous les fichiers, « Je n'ai pas encore mon fichier » → feuille des applis, captures en PRO.
# L'app devine toujours d'abord ; « Quelque chose ne va pas ? Corriger » : colonnes, unité, ordre de la date (Vuthy, 23/12).
# Lancer : cd dev && python3 build.py --local && PORT=8823 python3 testimport.py   (captures : SHOTS=<dossier>)
#          et l'app telle qu'en ligne (stockage avec synchro) : python3 build.py --pwa && PWA=1 PORT=8823 python3 testimport.py
import asyncio, csv, io, json, os, re, subprocess, sys, tempfile, time

D = os.path.dirname(os.path.abspath(__file__)); PAGE = "dist/index.html" if os.environ.get("PWA") else "index.local.html"; PORT = int(os.environ.get("PORT", "8823")); SHOTS = os.environ.get("SHOTS", "")
EXD = os.path.join(D, "exemples-import"); CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP = tempfile.mkdtemp(prefix="testimport-"); LB = 0.45359237
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:400] if not cond else str(info)[:80]!r})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# mesure faite dans la page : fond réel = empilement des couleurs de fond des parents ; texte mesuré avec son opacité
LOOK = r"""() => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (f, b, a) => [0, 1, 2].map(i => f[i] * a + b[i] * (1 - a));
  const lum = c => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const bgOf = e => { const st = []; for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c[3] > 0) { st.push(c); if (c[3] >= .99) break; } } let b = [255, 255, 255]; st.reverse().forEach(c => { b = over(c, b, c[3]); }); return b; };
  const root = document.querySelector('#sheet .sheet') || document.querySelector('#app'), low = [], W = document.documentElement.clientWidth; let wide = '';
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) { const t = n.textContent.trim(), e = n.parentElement; if (!t || !/[\p{L}\p{N}]/u.test(t) || e.closest('option,.banner,[aria-hidden=true],:disabled')) continue;
    if (!document.querySelector('#sheet .sheet') && !document.querySelector('.imp') && !e.closest('.imphero,.imptag,[data-act^=recup],p:has([data-act^=recup])')) continue; // Progrès et Profil : seulement ce que l'import y ajoute
    const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (!r.width || !r.height || (e.checkVisibility && !e.checkVisibility())) continue;
    const s = getComputedStyle(e), b = bgOf(e); let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity;
    const c = rgba(s.color), f = over(c, b, c[3] * o), l1 = lum(f), l2 = lum(b), k = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05), px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.6 && +s.fontWeight >= 700);
    if (k < (big ? 3 : 4.5)) low.push(`« ${t.slice(0, 40)} » ${k.toFixed(2)}`);
    if (r.right > W + 1 && !e.closest('.chips,.segtabs')) wide = t.slice(0, 40); }
  const heroes = [...document.querySelectorAll('.imp .ds-hero,.imp .imphero,.imp .card')].filter(e => { const b = lum(bgOf(e)); return !document.documentElement.classList.contains('dark') && b < .1; }).length;
  return { low, wide, heroes };
}"""
GROS = [("Bench Press (Barbell)", 80), ("Squat (Barbell)", 110), ("Deadlift (Barbell)", 140), ("Lat Pulldown (Cable)", 65), ("Leg Press", 180), ("Overhead Press (Barbell)", 50), ("Bicep Curl (Dumbbell)", 14),
        ("Triceps Pushdown (Cable)", 30), ("Seated Row (Cable)", 60), ("Leg Extension (Machine)", 60), ("Lying Leg Curl (Machine)", 45), ("Lateral Raise (Dumbbell)", 10), ("Incline Bench Press (Dumbbell)", 30), ("Hip Thrust (Barbell)", 120),
        ("Romanian Deadlift (Barbell)", 90), ("Face Pull (Cable)", 25), ("Hammer Curl (Dumbbell)", 16), ("Bent Over Row (Barbell)", 70), ("Standing Calf Raise (Machine)", 80), ("Chest Fly (Machine)", 50)]
# temps de chaque écran (le plus lent de 3), en ms
RENDUS = """(() => { const m = (v, sub) => { let x = 0; for (let i = 0; i < 3; i++) { const t = performance.now(); ACT.tab({ dataset: Object.assign({ v }, sub ? { sub } : {}) }); x = Math.max(x, performance.now() - t); } return Math.round(x); };
  return { accueil: m('home'), seance: m('workout'), historique: m('progress', 'seances'), exercices: m('progress', 'exos'), corps: m('progress', 'corps'), profil: m('profile') }; })()"""
# noms du 6e lot : la même réponse dans toutes les langues de l'app
# 7e lot (01/01/2027) : « sans disques », la marque « Hammer Strength », « Plate Loaded » sans parenthèses
VOULU7 = {"Chest Press machine sans disques": "chest_press,false",
  "Chest Press (machine, sans disques)": "chest_press,false",
  "Développé couché machine sans disques": "f_Machine_Bench_Press,false",
  "Brustpresse Maschine ohne Scheiben": "chest_press,false",
  "Chest press (macchina senza dischi)": "chest_press,false",
  "Press de pecho máquina sin discos": "chest_press,false",
  "Supino máquina sem discos": "chest_press,false",
  "Chest Press Machine without plates": "chest_press,false",
  "Développé épaules machine sans disques": "shoulder_press,false",
  "Chest Press Plate Loaded": "f_cat_developpe_couche_machine_a_disques,true",
  "Chest Press (Plate Loaded)": "f_cat_developpe_couche_machine_a_disques,true",
  "Chest Press machine à disques": "f_cat_developpe_couche_machine_a_disques,false",
  "Rowing Machine Plate Loaded": "f_cat_rowing_assis_convergent_machine_a_disques,false",
  "Rowing Plate Loaded Machine": "f_cat_rowing_assis_convergent_machine_a_disques,false",
  "Plate Loaded Rowing Machine": "f_cat_rowing_assis_convergent_machine_a_disques,false",
  "Plate-Loaded Rowing Machine": "f_cat_rowing_assis_convergent_machine_a_disques,false",
  "Rowing machine plate-loaded": "f_cat_rowing_assis_convergent_machine_a_disques,false",
  "Rowing Machine (plate loaded)": "f_cat_rowing_assis_convergent_machine_a_disques,false",
  "Rower Plate Loaded": "f_cat_rowing_assis_convergent_machine_a_disques,false",
  "Hammer Strength Rowing Machine": "f_cat_rowing_assis_convergent_machine_a_disques,false",
  "Rowing machine sans disques": "v_row_neutral_close_machine_appui_poitrine,false",
  "Rowing Machine": "f_Rowing_Stationary,true",
  "Hammer Strength": "chest_press,false",
  "Hammer Strength Bench": "f_cat_developpe_couche_machine_a_disques,true",
  "Hammer Strength Row": "f_cat_rowing_assis_convergent_machine_a_disques,false",
  "Hammer Row": "f_cat_rowing_assis_convergent_machine_a_disques,false",
  "Hammer Strength Chest Press": "f_cat_developpe_couche_machine_a_disques,false",
  "Hammer Strength Leg Press": "leg_press,false",
  "Leg Press Plate Loaded": "leg_press,true",
  "Plate Loaded Leg Press": "leg_press,true",
  "Hack Squat Plate Loaded": "hack_squat,true",
  "Hammer": "v_hammer_rope_curl_marteau_halteres,false",
  "Hammer Curl": "v_hammer_rope_curl_marteau_halteres,true"}
NOMS7 = "Object.fromEntries(" + json.dumps(list(VOULU7)) + ".map(x => { const r = recupMatchNeuf(x); return [x, [r.id, r.sure].join()]; }))"
VOULU6 = {"Incline Press": "db_incline_press,false", "Incline Press (Smith Machine)": "v_incline_press_machine_smith_incline,true", "Incline Press (Cable)": "v_incline_press_machine_developpe_incline_poulie,true", "Incline Press (Dumbbell)": "db_incline_press,true",
  "Incline Press (Barbell)": "v_incline_press_machine_barre_inclinee,true", "Incline Bench Press - Smith Machine": "v_incline_press_machine_smith_incline,true", "Curl (Leg)": "seated_leg_curl,false", "Barre fixe": "pull_up,false", "Développé militaire Smith machine": "f_cat_developpe_epaules_smith_machine,true",
  "Hamstring Curl (Barbell)": "seated_leg_curl,false", "Tríceps coice barra guiada": "v_tri_push_uni_kickback_haltere,false",
  "Incline Press (Plate Loaded)": "f_cat_developpe_incline_machine_a_disques,true", "Incline Press Plate Loaded": "f_cat_developpe_incline_machine_a_disques,true", "Chest Press (Plate Loaded)": "f_cat_developpe_couche_machine_a_disques,true", "Bench Press (Plate Loaded)": "f_cat_developpe_couche_machine_a_disques,true",
  "Overhead Press (Plate Loaded)": "f_cat_developpe_epaules_convergent_machine_a_disques,true", "Seated Row (Plate Loaded)": "f_cat_rowing_assis_convergent_machine_a_disques,true", "Incline Press (Machine)": "incline_press_machine,true",
  "Front Raises": "f_Front_Dumbbell_Raise,false", "Ham Curl": "seated_leg_curl,false", "Prone leg curl": "lying_leg_curl,false", "Bent Over Row BB": "v_row_neutral_close_rowing_barre_penche,true", "Barras (dominadas)": "pull_up,false"}
NOMS6 = "Object.fromEntries(" + json.dumps(list(VOULU6)) + ".map(x => { const r = recupMatchNeuf(x); return [x, [r.id, r.sure].join()]; }))"
# un nom sur 7 de tous ceux que l'import connaît, et les mouvements courants avec chaque matériel
ECHANT = r"""(() => { const S0 = new Set([...Object.values(IMP.TABLE).flat(), ...IMP.MOUV.flatMap(([l]) => l.split('|'))].filter((x, i) => i % 7 === 0));
  ['Bench Press', 'Incline Press', 'Chest Press', 'Fly', 'Squat', 'Lunge', 'Leg Press', 'Leg Curl', 'Row', 'Shrug', 'Shoulder Press', 'Curl', 'Triceps Extension'].forEach(b => ['Barbell', 'Dumbbell', 'Smith Machine', 'Cable', 'Machine'].forEach(w => S0.add(`${b} (${w})`)));
  return Object.fromEntries([...S0].map(n => { const m = recupMatchNeuf(n); return [n, [m.id, m.sure]]; })); })()"""
LOW, SEEN, PROCS = [], [], []
def ex(f): return open(os.path.join(EXD, f), encoding="utf-8").read()

async def main():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  PROCS.append(srv)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", accept_downloads=True, bypass_csp=True)
      pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:220]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def click(sel, wait=300): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def app_txt(): return (await pg.inner_text("#app")).replace("\u200c", "")  # signe invisible autour des noms du fichier
      async def sheet_txt(): return (await pg.inner_text("#sheet .sheet")).replace("\u200c", "") if await pg.locator("#sheet .sheet").count() else ""
      async def look(n, dark):
        # rien d'illisible : contraste de chaque texte visible avec son vrai fond (WCAG AA : 4,5 ; 3 pour les grands titres), rien qui dépasse,
        # au plus une carte foncée par écran
        # mesuré une fois les animations finies (une feuille qui s'ouvre est à moitié transparente) ; celles qui tournent sans fin ne comptent pas
        try: await pg.wait_for_function("!document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().endTime < 1e6)", timeout=3000)
        except Exception: LOW.append((n, "animation jamais finie"))
        r = await pg.evaluate(LOOK)
        tag = f"{n} ({'sombre' if dark else 'clair'})"
        if r["low"]: LOW.append((tag, list(dict.fromkeys(r["low"]))))
        if r["wide"]: LOW.append((tag, "dépasse : " + r["wide"]))
        if r["heroes"] > 1: LOW.append((tag, f"{r['heroes']} cartes foncées"))
        SEEN.append(tag)
      async def shot(n, sel=""):
        await pg.mouse.move(1, 1)
        try: await pg.wait_for_function("!document.querySelector('.toast')", timeout=5000)
        except Exception: check(f"{n} : le message passager est parti avant la capture", False)
        if sel: await pg.evaluate("s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }", sel)
        if SHOTS: os.makedirs(SHOTS, exist_ok=True)
        for dark in (False, True):
          await pg.emulate_media(color_scheme="dark" if dark else "light"); await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); applyTheme(); if (!S.sheet) render()"); await pg.wait_for_timeout(250)
          await look(n, dark)
          if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, n + ("-sombre" if dark else "-clair") + ".png"))
        await pg.emulate_media(color_scheme="light"); await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); if (!S.sheet) render()")
      async def upload(path, wait=600):
        await pg.locator("input[data-recup=file]").last.set_input_files(path); await pg.wait_for_timeout(wait)
      async def go_recup():
        await A("if (S.sheet) closeSheet(); S.imp = null; rgGo('compte')"); await pg.wait_for_timeout(250)
        await pg.locator("[data-act=recupGo]").first.scroll_into_view_if_needed(); await click("[data-act=recupGo]")
      WS = "Object.keys(Store.docs).filter(k => k.startsWith('w-') && Store.docs[k]).sort()"
      no_one = lambda t: not re.search(r"\b[Ll]es 1\b|\b1 (séances|exercices|valeurs|records|lignes|reconnus)\b", t)  # « Les 1 séance… »
      no_ia = lambda t: not re.search(r"\bIA\b", t)

      await pg.goto(f"http://127.0.0.1:{PORT}/{PAGE}"); await pg.wait_for_timeout(500)
      await pg.evaluate("localStorage.clear()")
      await pg.add_init_script("window.addEventListener('load', () => { try { if (!sndCfg().voiceAsked) setSndKeys({ voiceAsked: true }); } catch (e) {} })")
      await pg.reload(); await pg.wait_for_timeout(500)

      # ===== 1. porte d'entrée : l'historique vide =====
      await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } })"); await pg.wait_for_timeout(300)
      t = await app_txt()
      check("historique vide : carte « Retrouve tes records d'avant »", "Retrouve tes records d'avant" in t and "Récupérer mon historique" in t, t[:300])
      await shot("i0-historique-vide")
      await click("[data-act=recupGo]")
      check("la carte ouvre l'assistant (étape 1)", await J("S.tab") == "recup" and "Récupère tes anciennes séances" in await app_txt())
      await click("[data-act=recupBack]")
      check("« ‹ » ramène à l'historique", await J("[S.tab, S.progTab]") == ["progress", "seances"])
      # l'étape « Tu viens d'une autre appli ? » (prête pour le questionnaire du début)
      h = await J("recupEtapeHTML()")
      check("étape « Tu viens d'une autre appli ? » : 4 réponses", "Tu viens d'une autre appli ?" in h and h.count('data-act="recupEtape"') == 4, h[:200])
      await A("ACT.recupEtape({ dataset: { v: 'b' } })"); await pg.wait_for_timeout(250)
      check("« Oui, … » ouvre l'assistant avec le mode d'emploi de cette appli déplié", await J("[S.tab, S.imp.open]") == ["recup", "b"] and await pg.locator("#sheet .imphow ol li").count() == 3)

      # ===== 2. données d'exemple, puis les règles des lecteurs dans la page =====
      await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(700)
      orig = await J("Object.fromEntries(Object.keys(Store.docs).filter(k => Store.docs[k] != null).sort().map(k => [k, Store.docs[k]]))")
      w0 = await J(WS)
      exp = {"series-nom-exercice-virgule.csv": "csvSeriesNomExercice", "series-nom-exercice-pointvirgule.csv": "csvSeriesNomExercice", "series-titre-debut.csv": "csvSeriesTitreDebut",
             "series-titre-debut-lbs.csv": "csvSeriesTitreDebut", "series-fait-prevu.csv": "csvSeriesFaitPrevu", "tableau-libre.csv": "tableau"}
      got = {f: await J(f"IMP.read({json.dumps(ex(f))}).reader") for f in exp}
      check("lecteurs : chaque fichier d'exemple est reconnu par ses colonnes", got == exp, got)
      n = await J(f"IMP.read({json.dumps(ex('series-nom-exercice-pointvirgule.csv').replace(';', ','))}).reader")
      check("lecteur tolérant : même fichier avec « , » au lieu de « ; »", n == "csvSeriesNomExercice", n)
      sh = await J(f"(() => {{ const t = {json.dumps(ex('series-titre-debut.csv'))}.split('\\n'); const h = t[0].split(','); const idx = h.map((_, i) => i).reverse(); return IMP.group(IMP.read(t.map(l => {{ const c = IMP.parseCSV(l)[0] || []; return idx.map(i => c[i] == null ? '' : '\"' + c[i] + '\"').join(','); }}).join('\\n')).sets).length; }})()")
      check("lecteur tolérant : colonnes dans un autre ordre", sh == 2, sh)
      tbl = await J("IMP.read('Fecha;Ejercicio;Series;Reps;Peso\\n03/10/2023;Sentadilla;3;8;100').cols")
      check("« Un tableau » : colonnes devinées aussi en espagnol", tbl == {"date": 0, "exercice": 1, "nbs": 2, "reps": 3, "charge": 4}, tbl)
      us = await J("[IMP.date('12/25/2023 6:30 PM', IMP.dayFirstOf(['12/25/2023'])), IMP.date('25/12/2023', true), IMP.date('15 déc. 2024 18:30')].map(x => { const d = new Date(x.t); return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours()]; })")
      check("dates : mm/jj américain, jj/mm, mois en lettres (français)", us == [[2023, 12, 25, 18], [2023, 12, 25, 0], [2024, 12, 15, 18]], us)
      check("durées : « 44m », « 1h 5m », « 1:02:03 »", await J("[IMP.dur('44m'), IMP.dur('1h 5m'), IMP.dur('1:02:03')]") == [2640, 3900, 3723])

      # ===== 3. Profil › Mes données → étape 1 =====
      await A("rgGo('compte')"); await pg.wait_for_timeout(250)
      t = await J("document.querySelector('.rgpage').innerText")
      check("Profil › Mes données : « Récupérer mon historique » à côté de Sauvegarder / Restaurer / Tableau pour Excel", all(x in t for x in ["Sauvegarder", "Restaurer", "Tableau pour Excel", "Récupérer mon historique"]), t)
      await go_recup()
      t = await app_txt()
      check("étape 1 : un seul gros bouton « Choisir mon fichier » et 2 lignes (pas encore de fichier ; captures, PRO)", "Choisir mon fichier" in t and await pg.locator("#app [data-act=recupPick]").count() == 1
        and await J("[...document.querySelectorAll('#app .improw')].map(b => b.dataset.act)") == ["recupApps", "recupPro"] and "Je n'ai pas encore mon fichier" in t and "Captures, PDF, notes, carnet" in t and "PRO" in t, t[:400])
      check("étape 1 : plus de badge « Gratuit » ni de liste d'applis sur l'écran", "gratuit" not in t.lower() and await pg.locator("#app .impsrcrow").count() == 0)
      check("étape 1 : jamais le mot « IA »", no_ia(t), t)
      check("étape 1 : la barre du bas allume Séance (l'historique est dans Séance › Progrès depuis le rangement du 31/12), pas Accueil", await J("[...document.querySelectorAll('#nav button.on')].map(b => b.dataset.v)") == ["workout"])
      await pg.locator("[data-act=recupPick]").focus()
      async with pg.expect_file_chooser() as fc: await pg.keyboard.press("Enter")
      check("« Choisir mon fichier » s'ouvre aussi au clavier", bool(await fc.value))
      await pg.evaluate("document.activeElement.blur()")
      await shot("i1-etape1")
      await click("[data-act=recupApps]")
      t = await sheet_txt()
      check("« Je n'ai pas encore mon fichier » : la feuille des applis (2 applis, une autre, un tableau)", "D'où viennent tes séances ?" in t and await pg.locator("#sheet .impsrcrow").count() == 4 and "Une autre appli" in t and "Un tableau" in t and no_ia(t) and "gratuit" not in t.lower(), t)
      # la ligne sous la souris ne devient plus blanche (éclaircissement commun des boutons)
      await pg.locator(".impsrcrow").nth(2).hover(); await pg.wait_for_timeout(250)
      hv = await J("[...document.querySelectorAll('.impsrcrow')].map(e => getComputedStyle(e).filter)")
      check("feuille des applis : la ligne sous la souris garde sa couleur (pas d'éclaircissement)", hv == ["none"] * 4, hv)
      await pg.mouse.move(1, 1); await pg.wait_for_timeout(250)
      check("feuille des applis : les 4 lignes ont la même couleur sans souris", await J("new Set([...document.querySelectorAll('.impsrcrow')].map(e => getComputedStyle(e).backgroundColor)).size") == 1)
      await shot("i1c-feuille-applis")
      trois = []
      for k in "abct":
        await click(f"#sheet [data-act=recupSrc][data-v={k}]", 150); trois.append(await pg.locator("#sheet .imphow ol li").count())
      check("chaque ligne montre ses 3 étapes, une seule dépliée à la fois", trois == [3, 3, 3, 3], trois)
      await click("#sheet [data-act=recupSrc][data-v=a]")
      check("les étapes d'une appli + « Choisir le fichier »", "Choisir le fichier" in await pg.inner_text("#sheet .imphow"))
      await shot("i1b-mode-emploi")
      await click("#sheet [data-act=closeSheet]")
      await click("[data-act=recupPro]")
      t = await app_txt()
      check("captures (Pro) : écran « Bientôt », rien de promis, pas le mot « IA »", "Bientôt" in t and "pas encore prête" in t and no_ia(t) and "à tout moment" not in t, t[:300])
      check("« Bientôt » : note claire, pas une carte foncée", await pg.locator(".imp .ds-hero").count() == 0)
      await shot("i1d-bientot")
      await click("[data-act=recupHome]")

      # ===== 4. fichier reconnu → étape 2 directe (aperçu sans écriture) =====
      p1 = os.path.join(EXD, "series-nom-exercice-virgule.csv")
      await upload(p1)
      t = await app_txt()
      check("fichier reconnu tout seul : l'étape 1 est sautée (« Voici ce qu'on a trouvé »)", await J("S.imp.step") == 2 and "Fichier reconnu" in t and "Voici ce qu'on a trouvé" in t, t[:200])
      check("aperçu : 3 séances, période (mars 2021), exercices / reconnus / à vérifier", "3 séances" in t and "mars 2021" in t and "reconnus" in t and "à vérifier" in t, t[:400])
      check("aperçu : unité lue avec un exemple concret et « C'était en lb ? »", "Poids lus en kg" in t and "C'était en lb ?" in t and "× " in t, t)
      check("aperçu : la valeur bizarre (squat 800 kg) est montrée, pas corrigée", "1 valeur bizarre" in t and "800" in t and "On ne corrige rien" in t, t)
      check("aperçu : pas de parenthèses en trop autour de la valeur bizarre", "Squat (Barbell), 800 kg le 06/03/2021." in t and "))" not in t, t)
      check("aperçu : au singulier pour une seule valeur (« L'ajouter telle quelle », « La laisser de côté »)", "L'ajouter telle quelle" in t and "La laisser de côté" in t and no_one(t), t)
      check("aperçu : une seule carte foncée (le nombre de séances), les notes sont claires", await pg.locator(".imp .imphero").count() == 1 and await pg.locator(".imp .ds-hero").count() == 0)
      check("aperçu : « Rien n'est encore ajouté » et rien n'est écrit", "Rien n'est encore ajouté" in t and await J(WS) == w0 and await J("Store.docs.imports || null") is None)
      check("aperçu : pas le mot « IA »", no_ia(t))
      check("aperçu : la ligne discrète « Quelque chose ne va pas ? Corriger », même pour un fichier reconnu", "Quelque chose ne va pas ? Corriger" in t and "Fichier reconnu" in t)
      await shot("i2-apercu")
      await click("[data-act=recupFlip]")
      t = await app_txt()
      check("« C'était en lb ? » : poids relus en lb, avec la conversion en kg", "Poids lus en lb" in t and "C'était en kg ?" in t and re.search(r"= [\d,]+ kg\.", t), t)
      await shot("i2b-en-lb")
      v = await J("S.imp.plan.add[0].ex[0].sets[1].w")
      check("en lb : 80 lb gardés en kg pleine précision (36,28738960 kg)", abs(v - 80 * LB) < 1e-12, v)
      await click("[data-act=recupFlip]")
      await click("[data-act=recupWeird][data-v='1']")
      check("valeurs bizarres : « Les laisser de côté » choisi", await J("S.imp.weirdSkip") is True)

      # ===== 5. étape 3 : exercices à vérifier, « Créer le mien » =====
      await click("[data-act=recupNext]")
      t = await app_txt()
      m = await J("S.imp.map")
      check("étape 3 : seulement les exercices à vérifier, « nom d'origine → le nôtre »", "à vérifier" in t and "Mon exo spécial" in t and "Bench Press (Barbell)" not in t.split("Voir les")[0], t[:500])
      check("noms courants reconnus (développé couché, squat, tirage vertical, tractions, gainage)",
        all(m[k]["sure"] and m[k]["id"] == v for k, v in {"Bench Press (Barbell)": "bench_press", "Squat (Barbell)": "squat", "Lat Pulldown (Cable)": "lat_pulldown_pron", "Pull Up": "pull_up", "Plank": "f_Plank", "Leg Press": "leg_press"}.items()), m)
      check("« Mon exo spécial » : pas de proposition → « Créer le mien »", m["Mon exo spécial"]["id"] is None and "Créer le mien" in t, m["Mon exo spécial"])
      await shot("i3-exercices")
      # la ligne redemandée, sur le plus petit écran : rien ne dépasse
      await pg.evaluate("""() => { const k = S.imp.map; window.__m = k['Running']; k['Running'] = { id: 'tri_push_uni', sure: false, avant: true, neuf: 'f_cat_extension_poulie_haute_barre_droite' }; render(); }""")
      vp = pg.viewport_size; await pg.set_viewport_size({"width": 320, "height": 568}); await pg.wait_for_timeout(200); await pg.evaluate("document.querySelector('.impavant').scrollIntoView({ block: 'center' })"); await shot("i3-redemandee")
      check("ligne redemandée : rien ne dépasse à 320 points", await J("[...document.querySelectorAll('.impex, .impavant')].every(e => e.getBoundingClientRect().right <= innerWidth && e.scrollWidth <= e.clientWidth + 1)"))
      await pg.set_viewport_size(vp); await pg.evaluate("() => { S.imp.map['Running'] = window.__m; render(); }"); await pg.wait_for_timeout(150)
      i = await J("S.imp.plan.names.indexOf('Mon exo spécial')")
      await click("[data-act=recupAdd]", 400)
      check("« Ajouter » sans choix pour un exercice inconnu : on demande d'abord (rien d'inventé)", "Mon exo spécial" in await sheet_txt() and "Il manque celui-là" in await sheet_txt() and await J(WS) == w0, await sheet_txt())
      check("… dit dans la feuille, sans message passager par-dessus ses boutons", await pg.locator(".toast").count() == 0)
      await shot("i3b-changer")
      await pg.fill("#impq", "tirage"); await pg.wait_for_timeout(250)
      check("la recherche de la feuille cherche dans tout le catalogue", "Tirage" in await pg.inner_text("#impres"))
      await click("#sheet [data-act=recupExNew]")
      check("« Créer « Mon exo spécial » » : choix du muscle", "Créer « Mon exo spécial »" in await sheet_txt() and "Jambes" in await sheet_txt())
      await click("#sheet [data-act=recupCreate][data-v=jambes]")
      check("la ligne devient « ＋ Créer le mien »", await J("S.imp.map['Mon exo spécial'].create") == {"grp": "jambes"} and "✓ Créer le mien" in await app_txt() and "Jambes" in await app_txt())
      # changer une ligne reconnue : Running → choisi à la main
      j = await J("S.imp.plan.names.indexOf('Running')")
      await A(f"ACT.recupEx({{ dataset: {{ v: '{j}' }} }})"); await pg.wait_for_timeout(300)
      await pg.fill("#impq", "course tapis"); await pg.wait_for_timeout(250)
      rid = await J("document.querySelector('#impres [data-act=recupExPick]').dataset.v")
      await click("#impres [data-act=recupExPick]")
      # le matériel écrit dans le fichier et celui de l'exercice choisi (01/01/2027) : « Lunge (Barbell) » partait, sûr, dans les fentes aux haltères
      o = await J(r"""(() => { const Q = { Barbell: 'barre', Dumbbell: 'halteres', Machine: 'machine', Cable: 'poulie', 'Smith Machine': 'smith', Kettlebell: 'kettlebell', Band: 'elastique', 'EZ Bar': 'ez', Bodyweight: 'corps' };
        const noms = [...new Set(Object.values(IMP.TABLE).flat())], bad = []; let n = 0, sur = 0;
        noms.filter(x => !recupMat(x)).forEach(x => Object.entries(Q).forEach(([q, e]) => { const k = `${x} (${q})`, m = recupMatch(k); n++; if (!m.sure) return; sur++; if (!recupMemeMat(m.id, e)) bad.push(k + ' → ' + m.id); }));
        noms.forEach(x => { const e = recupMat(x), m = recupMatch(x); if (e && m.sure && !recupMemeMat(m.id, e)) bad.push(x + ' → ' + m.id); });
        const m = x => { const r = recupMatch(x); return [r.id, r.sure]; };
        return { n, sur, bad, l: m('Lunge (Barbell)'), ez: m('Close-Grip EZ-Bar Bench Press'), dc: m('Bench Press (Barbell)'), lourd: m('Bench Press (Heavy)'), lat: m('Lateral Raise (Machine)'), aide: m('Squat (Assisted)'), marche: m('Walking Lunge (Dumbbell)') }; })()""")
      voulu = {"lat pulldown (Machine) → lat_pulldown_pron", "lat pulldown machine → lat_pulldown_pron", "pull up assisted machine → v_pull_up_tractions_assistees", "pull up assisted (Machine) → v_pull_up_tractions_assistees"}  # la même machine chez nous
      check("matériel : aucun exercice « certain » qui contredit le fichier", o["n"] > 1500 and o["sur"] > 200 and set(o["bad"]) <= voulu, sorted(set(o["bad"]) - voulu) or (o["n"], o["sur"]))
      check("… « Lunge (Barbell) » = fentes à la barre ; barre EZ, machine et haltères au bon endroit", o["l"] == ["f_Barbell_Lunge", True] and o["ez"][0] == "f_Close-Grip_EZ-Bar_Press" and o["dc"] == ["bench_press", True] and o["lourd"] == ["bench_press", True] and o["lat"] == ["v_lat_raise_cable_machine_elevations_laterales", True] and not o["aide"][1] and o["marche"] == ["f_cat_fentes_marchees_halteres", True], o)
      # le matériel écrit est respecté (01/01/2027, 5e lot) : devant, derrière ou entre parenthèses, en plusieurs langues, et sur tous les noms du catalogue
      o = await J(r"""(() => { const M = { barre: ['Barbell', 'Barre', 'Barra', 'Langhantel'], halteres: ['Dumbbell', 'Haltères', 'Mancuernas', 'Kurzhantel'], smith: ['Smith', 'Smith Machine', 'Multipower', 'Barre guidée'], poulie: ['Cable', 'Poulie', 'Polea', 'Kabelzug'], machine: ['Machine', 'Máquina', 'Plate Loaded'], kettlebell: ['Kettlebell'], elastique: ['Band', 'Élastique'], ez: ['EZ Bar'], trap: ['Trap Bar'] };
        const B = ['Bench Press', 'Incline Press', 'Incline Bench Press', 'Decline Bench Press', 'Chest Press', 'Fly', 'Squat', 'Split Squat', 'Lunge', 'Leg Press', 'Calf Raise', 'Deadlift', 'Hip Thrust', 'Glute Kickback', 'Leg Extension', 'Leg Curl', 'Row', 'One Arm Row', 'Shrug', 'Lat Pulldown', 'Shoulder Press', 'Overhead Press', 'Military Press', 'Lateral Raise', 'Reverse Fly', 'Curl', 'Hammer Curl', 'Preacher Curl', 'Spider Curl', 'Triceps Extension', 'Skull Crusher', 'Skullcrusher', 'Triceps Pushdown', 'Crunch', 'Développé couché', 'Développé incliné', 'Élévation latérale', 'Press de banca', 'Sentadilla', 'Remo', 'Zancadas', 'Bankdrücken', 'Rudern', 'Seitheben'];
        const I = recupItems(), noms = new Set(), nous = new Set(I.items.flatMap(x => [x.name, ...(x.en || []), ...(x.syn || []), ...(x.anc || [])]).map(IMP.norm)), base = id => IMP.norm(recupExName(id).replace(/\([^)]*\)/g, ' ')), prim = id => (I.byId[id] || {}).prim || [], par = {}; I.items.forEach(x => (par[base(x.id)] = par[base(x.id)] || []).push(x));
        B.forEach(b => Object.values(M).flat().forEach(w => [`${b} (${w})`, `${w} ${b}`, `${b} ${w}`].forEach(n => noms.add(n)))); nous.forEach(n => noms.add(n)); Object.values(IMP.TABLE).flat().forEach(n => noms.add(n)); IMP.MOUV.forEach(([l]) => l.split('|').forEach(n => noms.add(n)));
        const faux = [], rate = [], muscle = []; let sur = 0;
        noms.forEach(n => { const e = recupMatDit(n), m = recupMatchNeuf(n); if (!e || e === 'corps' || !m.id) return; if (m.sure) { sur++; if (!recupMemeMat(m.id, e) && !(nous.has(IMP.norm(n)) && I.idx[IMP.norm(n)] === m.id) && !/lat machine|(pernas|piernas|joelhos|rodillas) barra$|^banda correr$/.test(n)) faux.push(n + ' → ' + m.id); return; }
          if (recupMemeMat(m.id, e) || recupAides(IMP.norm(n)).length) return; const f = (par[base(m.id)] || []).find(x => recupMemeMat(x.id, e) && !recupAideDe(x.id).length && prim(x.id).some(p => prim(m.id).includes(p)) && !/mollets/.test(x.name)); if (f) rate.push(n + ' → ' + m.id + ', pas ' + f.id); });
        I.items.filter((x, i) => i % 4 === 0).forEach(x => Object.keys(M).forEach(e => { const f = recupFrere('', x.id, e); if (f && !(prim(x.id).some(p => prim(f).includes(p)) && base(x.id) === base(f))) muscle.push(x.name + ' → ' + recupExName(f)); }));
        const m = x => { const r = recupMatchNeuf(x); return [r.id, r.sure].join(); };
        return { n: noms.size, sur, faux, rate, muscle, m: Object.fromEntries(['Preacher Curl (Barbell)', 'Skullcrusher (Barbell)', 'Preacher Curl (EZ Bar)', 'Máquina Overhead Press', 'Machine Overhead Press', 'Overhead Press (Machine)', 'Incline Press (Smith)', 'Incline Press (Smith Machine)', 'Shrug (Plate Loaded)', 'Leverage Shrug', 'Push Press (Smith)', 'Cable Military Press', 'Chest Press (Dumbbell)', 'Squat (Barre guidée)', 'Leg Curl (EZ Bar)', 'Lat machine (presa stretta)', 'Step Up (Bodyweight)'].map(x => [x, m(x)])) }; })()""")
      check(f"matériel : sur {o['n']} noms, aucun nom certain n'a un autre matériel que celui écrit (sauf nos propres noms)", o["n"] > 9000 and o["sur"] > 1500 and not o["faux"], o["faux"][:20] or (o["n"], o["sur"]))  # des noms entiers où ce mot n'est pas le matériel : « lat machine » (le tirage vertical en italien), suspendu à la barre, tapis de course
      check("… à vérifier : quand le même exercice existe avec ce matériel, c'est lui qu'on propose", not o["rate"], o["rate"][:20])
      check("… sans jamais changer de mouvement ni de muscle principal", not o["muscle"], o["muscle"][:20])
      voulu = {"Preacher Curl (Barbell)": "f_cat_curl_pupitre_barre_droite,false", "Skullcrusher (Barbell)": "f_cat_barre_au_front_barre_droite,false", "Preacher Curl (EZ Bar)": "preacher_curl,true", "Máquina Overhead Press": "shoulder_press,false", "Machine Overhead Press": "shoulder_press,false",
        "Overhead Press (Machine)": "shoulder_press,true", "Incline Press (Smith)": "v_incline_press_machine_smith_incline,true", "Incline Press (Smith Machine)": "v_incline_press_machine_smith_incline,true", "Shrug (Plate Loaded)": "shrug,false", "Leverage Shrug": "shrug,false", "Push Press (Smith)": None, "Cable Military Press": "f_Cable_Shoulder_Press,false",
        "Chest Press (Dumbbell)": "v_bench_press_halteres,false", "Squat (Barre guidée)": None, "Leg Curl (EZ Bar)": None, "Lat machine (presa stretta)": None, "Step Up (Bodyweight)": None}
      check("… barre droite proposée à vérifier, développé épaules à la machine, incliné à la Smith machine, pas de machine à mollets pour un shrug", all(o["m"][k] == v for k, v in voulu.items() if v) and o["m"]["Squat (Barre guidée)"].endswith("true") and o["m"]["Step Up (Bodyweight)"].endswith("true") and "push_press" in o["m"]["Push Press (Smith)"].lower() and "curl_pupitre" not in o["m"]["Leg Curl (EZ Bar)"] and "preacher" not in o["m"]["Leg Curl (EZ Bar)"] and "press" not in o["m"]["Lat machine (presa stretta)"], o["m"])
      # un bras ou deux (01/01/2027) : « Triceps Pushdown » partait, sûr, dans l'extension à un bras
      o = await J(r"""(() => { const bad = []; let n = 0;
        const noms = [...new Set([...Object.values(IMP.TABLE).flat(), ...recupItems().items.flatMap(x => x.en || [])])];
        noms.forEach(x => { const m = recupMatchNeuf(x), k = IMP.norm(x); n++; if (!m.sure || RECUP_COTE_DIT.test(k)) return; const t = IMP.norm(recupExName(m.id) + ' ' + exNomCalc(recupItems().byId[m.id] || getEx(m.id)));
          if (RECUP_COTE.test(t) !== RECUP_COTE.test(k) && !RECUP_COTE_SEUL.test(t)) bad.push(x + ' → ' + m.id); });
        const m = x => { const r = recupMatchNeuf(x); return [r.id, r.sure]; };
        return { n, bad, tp: ['Triceps Pushdown', 'Tricep Pushdown', 'Triceps Pushdown (Cable)', 'Triceps Pushdown (Cable - Straight Bar)'].map(m), un: m('Single Arm Triceps Pushdown (Cable)'), fly: m('Rear Delt Reverse Fly (Machine)'), lat: m('Lateral Raise (Cable)'), v: m('Triceps Pushdown (Cable - V Bar)'), row: m('Dumbbell Row') }; })()""")
      check("un bras ou deux : aucun exercice « certain » qui contredit le fichier", o["n"] > 1000 and not o["bad"], o["bad"] or o["n"])
      check("… « Triceps Pushdown » = poulie haute à deux mains ; « Single Arm » = un bras ; oiseau à la machine = deux bras ; élévation à la poulie = à vérifier", all(x == ["f_cat_extension_poulie_haute_barre_droite", True] for x in o["tp"]) and o["un"] == ["tri_push_uni", True] and o["fly"] == ["f_cat_oiseau_pec_deck_inverse", True] and o["lat"] == ["lat_raise_cable", False] and o["row"] == ["db_row", True] and o["v"] == ["v_tri_push_rope_barre_en_v", True], o)
      # mots entre parenthèses (01/01/2027, relecture) : inconnu = à vérifier ; assisté et lesté compris dans les langues de l'appli ; un nom piégé ne casse rien
      o = await J(r"""(() => { const m = x => { const r = recupMatchNeuf(x); return [r.id, r.sure]; }, sur = l => l.filter(x => m(x)[1]);
        return { inconnus: sur(['Bench Press (Floor)', 'Bench Press (Landmine)', 'Bench Press (Rings)', 'Bench Press (Right Arm)', 'Squat (SSB)', 'Squat (Medicine Ball)', 'Squat (Bulgarian)', 'Squat (Split)', 'Push Up (Knees)', 'Pompes (Genoux)', 'Triceps Dip (Bench)', 'Lat Pulldown (Underhand)', 'Lat Pulldown (Neutral Grip)', 'Lat Pulldown (Behind Neck)', 'Rowing (Machine)', 'Bench Press (Motinconnu)']),
          aide: ['Dips (Assisted)', 'Fondos (Asistidos)', 'Dips (Unterstützt)', 'Dips (Assistiti)'].map(x => m(x).join()), lest: ['Dips (Weighted)', 'Fondos (Lastrados)', 'Dips (Gewichtet)', 'Dips (Zavorrati)'].map(x => m(x).join()), dominadas: m('Dominadas (Asistidas)').join() === m('Pull Up (Assisted)').join(),
          faute: m('Bench Press (Dumbell)'), rameur: m('Rowing Machine')[1], couche: m('Leg curl allongé'), piege: ['constructor', 'constructor (Barbell)', '__proto__', 'toString (Cable)'].map(x => m(x)[1]) }; })()""")
      check("parenthèses : un mot inconnu n'est jamais « certain »", o["inconnus"] == [], o["inconnus"])
      check("… assisté et lesté reconnus en espagnol, allemand et italien", len(set(o["aide"])) == 1 and len(set(o["lest"])) == 1 and o["aide"][0].endswith("true") and o["lest"][0].endswith("true") and o["aide"] != o["lest"] and o["dominadas"], o)
      check("… « Dumbell », le rameur, « Leg curl allongé » ; « constructor » ne casse rien", o["faute"] == ["v_bench_press_halteres", True] and o["rameur"] and o["couche"] == ["lying_leg_curl", True] and o["piege"] == [False] * 4, o)
      # assisté ou lesté avec un matériel (01/01/2027, 2e relecture) : tous les mouvements × aide ou lest × matériel. Certain seulement si tout concorde ; à vérifier : jamais le contraire
      o = await J(r"""(() => { const M = ['Pull Up', 'Chin Up', 'Dips', 'Push Up', 'Crunch', 'Squat', 'Muscle Up', 'Sit Up', 'Plank', 'Back Extension', 'Hanging Leg Raise', 'Lunge', 'Tractions', 'Dominadas', 'Fondos', 'Pistol Squat', 'Russian Twist', 'Nordic Curl'];
        const A = { assisted: ['Assisted', 'Assistées', 'Asistidas'], weighted: ['Weighted', 'Lestées', 'con lastre'], '': ['Non-Assisted', 'Unassisted', 'sans lest', 'sin lastre', 'con peso corporal'] }, E = { '': '', elastique: 'Band', machine: 'Machine', poulie: 'Cable', halteres: 'Dumbbell', barre: 'Barbell', kettlebell: 'Kettlebell', smith: 'Smith Machine', corps: 'Bodyweight' };
        const bad = [], contre = []; let n = 0, sur = 0; const CHARGE = ['poulie', 'halteres', 'barre', 'kettlebell', 'smith'];
        M.forEach(m => Object.keys(A).forEach(a => A[a].forEach(aw => Object.keys(E).forEach(e => [`${aw} ${E[e]}`, `${E[e]} ${aw}`].forEach(q => { const k = `${m} (${q.trim()})`, r = recupMatchNeuf(k); n++; if (!r.id) return; const d = recupAideDe(r.id), mt = aw === 'con peso corporal' ? !e : true;
          if (r.sure) { sur++; if ((e && mt && !recupMemeMat(r.id, e)) || (a ? !(d.includes(a) || (a === 'weighted' && CHARGE.includes(e))) : d.length) || (a === 'weighted' && d.includes('assisted'))) bad.push(k + ' → ' + r.id); }
          else if (e && (a === 'weighted' ? d.includes('assisted') : !a && d.includes('weighted'))) contre.push(k + ' ?> ' + r.id); })))));
        const m = x => { const r = recupMatchNeuf(x); return [r.id, r.sure]; };
        return { n, sur, bad, contre, el: ['Pull Up (Band Assisted)', 'Tractions (assistées élastique)', 'Dominadas (asistidas con banda)'].map(m), dips: m('Dips (Band Assisted)'), cr: m('Crunch (Weighted Cable)'), crm: m('Crunch (Weighted Machine)'), dm: m('Dips (Weighted Machine)'), pb: m('Push Up (Weighted Band)'),
          simple: ['Dominadas (con peso corporal)', 'Tractions (sans lest)', 'Tractions (non assistées)', 'Pull Up (Non-Assisted)', 'Pull Up (Unassisted)'].map(m) }; })()""")
      check("assisté ou lesté × matériel : « certain » seulement si tout concorde", o["n"] > 3000 and o["sur"] > 300 and not o["bad"], o["bad"] or (o["n"], o["sur"]))
      check("… et jamais « assisté » proposé pour du lesté, ni « lesté » pour une version simple", not o["contre"], o["contre"])
      check("… « Band Assisted » = élastique, pas la machine ; crunch lesté à la poulie = poulie ; lesté à la machine ou à l'élastique = à vérifier", all(x == ["f_Band_Assisted_Pull-Up", True] for x in o["el"]) and o["dips"] == ["f_cat_dips_avec_elastique", True] and o["cr"] == ["cable_crunch", True] and not o["crm"][1] and not o["dm"][1] and not o["pb"][1], o)
      check("… « con peso corporal », « sans lest », « non assistées » : la version simple", all(x == ["pull_up", True] for x in o["simple"]), o["simple"])
      # matériel en deux lettres (02/01/2027) : « DB Row » et « BB Row » n'étaient pas certains, « DB OHP » proposait la barre
      o = await J(r"""(() => { const V = { 'DB Curl': 'f_Dumbbell_Bicep_Curl', 'Curl (DB)': 'f_Dumbbell_Bicep_Curl', 'DB Bicep Curl': 'f_Dumbbell_Bicep_Curl', 'db bench': 'v_bench_press_halteres', 'DB OHP': 'v_shoulder_press_halteres_assis', 'DB Chest Fly': 'v_pec_fly_machine_ecarte_halteres_couche',
          'DB Row': 'db_row', 'DB RDL': 'v_rdl_halteres', 'BB Row': 'v_row_neutral_close_rowing_barre_penche', 'BB OHP': 'v_shoulder_press_barre_debout_militaire', 'BB Bicep Curl': 'f_Barbell_Curl', 'BB Front Squat': 'v_squat_front_squat', 'KB Goblet Squat': 'f_cat_squat_goblet_kettlebell', 'EZ Curl': 'f_EZ-Bar_Curl', 'EZ Bar Curl': 'f_EZ-Bar_Curl' };
        const faux = Object.entries(V).filter(([n, id]) => { const r = recupMatchNeuf(n); return r.id !== id || !r.sure; }).map(([n]) => [n, recupMatchNeuf(n)]), E = { DB: ['Dumbbell', 'halteres'], BB: ['Barbell', 'barre'], KB: ['Kettlebell', 'kettlebell'], EZ: ['EZ Bar', 'ez'] }, pire = [], autre = [];
        const M = ['Curl', 'Hammer Curl', 'Bench Press', 'Incline Bench Press', 'Row', 'Shoulder Press', 'Lateral Raise', 'Fly', 'Shrug', 'Lunge', 'Front Squat', 'Floor Press', 'Wrist Curl', 'Good Morning', 'Upright Row', 'Reverse Curl', 'Calf Raise', 'Snatch', 'Clean', 'Arnold Press', 'Preacher Curl', 'Skullcrusher'];
        for (const a in E) for (const x of M) { const c = recupMatchNeuf(`${a} ${x}`), d = recupMatchNeuf(`${E[a][0]} ${x}`); if (d.sure && recupMemeMat(d.id, E[a][1]) && (!c.sure || c.id !== d.id)) pire.push([a, x, c.id, d.id]); if (c.sure && !recupMemeMat(c.id, E[a][1])) autre.push([a, x, c.id]); }
        return { faux, pire, autre, seul: ['DB', 'BB', 'KB'].map(x => recupMatchNeuf(x).sure), smith: recupMatchNeuf('DB Bench (Smith)').sure }; })()""")
      check("matériel en deux lettres (DB, BB, KB, EZ) : lu comme le mot entier, jamais certain avec un autre matériel", not o["faux"] and not o["pire"] and not o["autre"] and not any(o["seul"]) and not o["smith"], o)
      # une proposition pas certaine ne change jamais de mouvement pour trouver le bon matériel (relecture du 02/01/2027)
      o = await J(r"""(() => { const V = { 'DB Standing OHP': 'f_Standing_Dumbbell_Press', 'EZ OHP': 'f_Standing_Military_Press', 'DB Bench Row': 'f_Straight_Bar_Bench_Mid_Rows', 'Bench DB Row': 'f_Straight_Bar_Bench_Mid_Rows', 'BB Chest Fly': 'pec_fly_machine', 'DB Push Up Row': 'f_Pushups', 'DB Warm Up': null, 'KB Warm Up': null, 'bb leg press': 'leg_press', 'db sit up': 'f_Sit-Up',
          'DB Split Squat': 'bulgarian', 'Split Squat (DB)': 'bulgarian', 'Dumbbell Split Squat': 'bulgarian', 'Split Squat (Dumbbell)': 'bulgarian' };
        const m = x => { const r = recupMatchNeuf(x); return [x, r.id, r.sure]; };
        return { faux: Object.keys(V).map(m).filter(r => r[1] !== V[r[0]] || r[2]), bulgare: ['Bulgarian Split Squat', 'DB Bulgarian Split Squat', 'Bulgarian Split Squat (Dumbbell)'].map(m).filter(r => r[1] !== 'bulgarian' || !r[2]) }; })()""")
      check("… pas certain : jamais un autre mouvement pour trouver le bon matériel ; rien reste rien ; « split squat » à vérifier, « bulgarian » certain", not o["faux"] and not o["bulgare"], o)
      o = await J(r"""(() => { const m = x => { const r = recupMatchNeuf(x); return [r.id, r.sure]; }; return { rame: ['Rowing (Machine)', 'Remo (Máquina)'].map(m), rameur: ['Rowing Machine', 'Rameur'].map(m), nuque: m('Extension nuque'),
        courants: ['Shoulder Press (Machine Plates)', 'Rowing haltère (un bras)', 'Squat (High Bar)', 'Leg Press (45 degrees)', 'Triceps Pushdown (Bar)'].filter(x => !m(x)[1]), russe: [recupCle('Жим лёжа'), recupCle('Присед'), recupCle('Développé Couché')] }; })()""")
      check("« Rowing (Machine) », « Remo (Máquina) » : un tirage à vérifier, pas le rameur", o["rame"] == [["v_row_neutral_close_machine_appui_poitrine", False]] * 2 and all(x == ["f_Rowing_Stationary", True] for x in o["rameur"]), o)
      check("noms courants certains ; « extension nuque » = les triceps, à vérifier", o["courants"] == [] and o["nuque"] == ["v_tri_oh_cable_haltere_a_deux_mains", False], o)
      check("un nom dans un autre alphabet a sa propre case", len(set(o["russe"])) == 3 and o["russe"][2] == "developpe couche", o["russe"])
      # (01/01/2027, suite) « sans poids » = au poids du corps ; lesté d'un mouvement à la barre = à vérifier ; noms espagnols, allemands, italiens et brésiliens ; émojis
      o = await J(r"""(() => { const m = x => { const r = recupMatchNeuf(x); return [r.id, r.sure]; }, tous = (l, id) => l.filter(x => m(x)[0] !== id || !m(x)[1]), I = recupItems(), r = {};
        r.corps = tous(['Squat (sans lest)', 'Squat (non lesté)', 'Squat (Not Weighted)', 'Squat (Unweighted)', 'Sentadilla (sin peso)', 'Squat (ohne Gewicht)', 'Squat (senza peso)', 'Squat (sem peso)', 'Agachamento (sem peso)'], 'f_Bodyweight_Squat')
          .concat(tous(['Fentes (sans lest)', 'Lunge (Unweighted)'], 'f_cat_fentes_au_poids_du_corps'), tous(['Hip thrust (sans lest)'], 'f_cat_hip_thrust_au_poids_du_corps'), tous(['Tractions (sans lest)', 'Dominadas (sin peso)'], 'pull_up'), tous(['Dips (sans lest)'], 'dips'), tous(['Pompes (sans lest)'], 'f_Pushups'), tous(['Crunch (sans lest)'], 'f_Crunches'));
        r.autres = ['Romanian Deadlift (Unweighted)', 'Bench Press (sans lest)', 'Squat (con peso)', 'Squat (Weighted)'].filter(x => m(x)[1]); r.simple = m('Squat (Unassisted)'); r.smith = m('Rowing (Smith Machine)');
        r.rame = ['Rowing (Maschine)', 'Row (Machine)', 'Machine Row', 'Rudern (Maschine)', 'Remada (Máquina)'].filter(x => m(x).join() !== 'v_row_neutral_close_machine_appui_poitrine,false'); r.rowing = m('Rowing')[1];
        r.nuque = ['Extension nuque (corde)', 'Extension nuque (élastique)'].map(m); r.emoji = [recupCle('💪'), recupCle('🏋️'), recupCle('Squat 💪')];
        r.noms = Object.entries({ 'Remo (Barra)': 'v_row_neutral_close_rowing_barre_penche', 'Barra fixa': 'pull_up', 'Alzate laterali': 'lat_raise_db', 'Levantamento terra': 'f_Barbell_Deadlift', 'Press de banca con mancuernas': 'v_bench_press_halteres', 'Bankdrücken (Langhantel)': 'bench_press', 'Trazioni (zavorrate)': 'v_pull_up_lestees', 'Supino reto com halteres': 'v_bench_press_halteres', 'Panca piana (Manubri)': 'v_bench_press_halteres', 'Curl biceps (Barre)': 'f_Barbell_Curl', 'Fentes bulgares': 'bulgarian' }).filter(([n, id]) => m(n).join() !== id + ',true');
        r.doute = ['Afundo', 'Terra', 'Graviton', 'Remo', 'Curl femoral', 'Press de pecho', 'Press pecho', 'Stiff com barra', 'Stiff (Barra)', 'Stiff com halteres', 'Elevação de quadril', 'Escalador', 'Bauchpresse', 'Remo seco', 'Agachamento livre', 'Tríceps testa com barra', 'Curl predicador (Barra)', 'Lento avanti', 'Bankdrücken (pausiert)', 'Seitheben (einarmig)'].filter(x => m(x)[1] || !m(x)[0]);
        r.stiff = ['Stiff com barra', 'Stiff com halteres', 'Press de pecho en máquina'].map(x => m(x).join());
        r.absents = IMP.MOUV.flatMap(([, o]) => Object.values(o)).map(x => x.replace(/^[?!]/, '')).filter(x => !recupExists(x));
        r.conflits = IMP.MOUV.flatMap(([ns, o]) => ns.split('|').filter(n => { const t = IMP.tableId(n, true), w = (o[''] || '').replace('?', ''); return t && w && w[0] !== '!' && !exJumeaux(t).includes(w); }));
        r.norme = IMP.MOUV.flatMap(([ns]) => ns.split('|')).filter((x, i, l) => x !== IMP.norm(x) || l.indexOf(x) !== i); return r; })()""")
      check("« sans lest », « sin peso », « unweighted »… : l'exercice au poids du corps ; tractions, dips, pompes et crunch certains", o["corps"] == [] and o["simple"] == ["squat", True], o)
      check("… pas de version au poids du corps, ou squat « con peso » (barre ou ceinture ?) : à vérifier", o["autres"] == [], o["autres"])
      check("« Rowing (Smith Machine) » reste certain", o["smith"] == ["f_Smith_Machine_Bent_Over_Row", True], o["smith"])
      check("« Row (Machine) », « Rowing (Maschine) » : le tirage, à vérifier ; « Rowing » seul : à vérifier ; nuque à la corde ou à l'élastique : triceps, à vérifier", o["rame"] == [] and o["rowing"] is False and o["nuque"] == [["tri_oh_cable", False], ["f_cat_extension_au_dessus_de_la_tete_elastique", False]], o)
      check("noms faits d'émojis : chacun sa case", len(set(o["emoji"])) == 3 and all(o["emoji"]) and o["emoji"][2] == "squat", o["emoji"])
      check("noms courants en espagnol, allemand, italien et portugais : reconnus avec leur matériel", o["noms"] == [], o["noms"])
      check("… ceux qui peuvent vouloir dire deux choses : proposés, à vérifier", o["doute"] == [], o["doute"])
      check("… « Stiff com barra » propose le soulevé de terre jambes tendues ; « Press de pecho en máquina » est certain", o["stiff"] == ["f_Stiff-Legged_Barbell_Deadlift,false", "f_cat_souleve_de_terre_jambes_tendues_halteres,false", "chest_press,true"], o["stiff"])
      check("… la liste n'a ni exercice absent, ni contradiction avec la table", o["absents"] == [] and o["conflits"] == [] and o["norme"] == [], (o["absents"], o["conflits"], o["norme"]))
      # (01/01/2027, 4e lot) espagnol du Mexique, matériel des noms étrangers, noms de la table ou du catalogue qui veulent dire autre chose, matériel tout seul
      o = await J(r"""(() => { const m = x => { const r = recupMatchNeuf(x); return [r.id, r.sure].join(); }, faux = (o, s) => Object.entries(o).filter(([n, id]) => m(n) !== id + ',' + s).map(([n]) => [n, m(n)]);
        return { mx: faux({ 'Desplantes con mancuernas': 'lunges', 'Desplante búlgaro': 'bulgarian', 'Pantorrilla sentado': 'calf_seated', 'Pantorrillas de pie': 'calf_standing', 'Laterales con mancuernas': 'lat_raise_db', 'Mariposa en máquina': 'pec_fly_machine', 'Cristos con mancuernas': 'v_pec_fly_machine_ecarte_halteres_couche', 'Jalón al frente': 'lat_pulldown_pron', 'Jalón trasnuca': 'f_cat_tirage_vertical_derriere_la_nuque_poulie', 'Caminadora': 'f_Running_Treadmill', 'Lagartijas inclinadas': 'f_Incline_Push-Up', 'Martillo con cuerda': 'hammer_rope' }, true),
          mxv: faux({ 'Desplantes': 'lunges', 'Pantorrillas': 'calf_standing', 'Laterales': 'lat_raise_db', 'Mariposa': 'pec_fly_machine', 'Cristos': 'v_pec_fly_machine_ecarte_halteres_couche', 'Escaladora': 'f_cat_machine_a_escaliers_stairmaster', 'Press de pierna': 'leg_press' }, false),
          mat: faux({ 'Agachamento livre com halteres': 'f_Dumbbell_Squat', 'Agachamento livre no smith': 'v_squat_smith', 'Elevação de quadril máquina': 'v_hip_thrust_machine_hip_thrust', 'Press de pecho en smith': 'v_bench_press_smith', 'Squat multipower': 'v_squat_smith', 'Press inclinado en máquina Smith': 'v_incline_press_machine_smith_incline', 'Aufrechtes Rudern mit SZ-Stange': 'f_cat_rowing_menton_barre_ez', 'Rosca direta barra W': 'f_EZ-Bar_Curl', 'Flexiones (Rodillas)': 'f_cat_pompes_sur_les_genoux', 'Leg Press (Horizontal)': 'f_cat_presse_a_cuisses_horizontale_machine_guidee', 'Crucifixo no cabo': 'v_pec_fly_machine_poulies_vis_a_vis' }, true),
          ligne: faux({ 'Fly': 'v_pec_fly_machine_ecarte_halteres_couche', 'Fly (Heavy)': 'v_pec_fly_machine_ecarte_halteres_couche', 'Remo máquina': 'v_row_neutral_close_machine_appui_poitrine', 'Lat Pulldown (Machine)': 'v_lat_pulldown_pron_tirage_convergent', 'Kickback triceps': 'v_tri_push_uni_kickback_haltere', 'Mollets': 'calf_standing', 'French Press': 'f_cat_extension_au_dessus_de_la_tete_barre_ez', 'French press EZ': 'f_cat_extension_au_dessus_de_la_tete_barre_ez', 'French press barre': 'f_cat_extension_au_dessus_de_la_tete_barre', 'French Press (Cable)': 'tri_oh_cable', 'Press francés con mancuernas': 'f_cat_extension_couche_halteres', 'Dos': 'f_cat_natation_dos_crawle', 'Étirements': 'f_cat_etirement_des_pectoraux_contre_un_mur', 'Leg curl': 'seated_leg_curl', 'Leg Curl (Machine)': 'seated_leg_curl', 'Rematore': 'v_row_neutral_close_rowing_barre_penche', 'Trap bar': 'f_Trap_Bar_Deadlift', 'Hex bar': 'f_Trap_Bar_Deadlift', 'Barre hexagonale': 'f_Trap_Bar_Deadlift' }, false),
          dit: faux({ 'Fly (Dumbbell)': 'v_pec_fly_machine_ecarte_halteres_couche', 'Mollets (Machine)': 'calf_standing', 'Lat Pulldown (Cable)': 'lat_pulldown_pron', 'Lat machine': 'lat_pulldown_pron', 'Squat': 'squat', 'Remada unilateral com halter': 'db_row', 'Rematore con bilanciere': 'v_row_neutral_close_rowing_barre_penche', 'Smith Squat': 'v_squat_smith', 'Pont fessier': 'f_Butt_Lift_Bridge', 'Lying Leg Curl (Machine)': 'lying_leg_curl', 'Seated Leg Curl (Machine)': 'seated_leg_curl' }, true),
          seuls: ['Halteres', 'Haltères', 'Barra', 'Bilanciere', 'Manubri', 'Polia', 'Kettlebell', 'Smith Machine'].filter(x => m(x) !== ',false') }; })()""")
      check("espagnol du Mexique : noms courants reconnus ; ceux à double sens proposés, à vérifier", o["mx"] == [] and o["mxv"] == [], (o["mx"], o["mxv"]))
      check("noms étrangers avec leur matériel : le bon exercice, certain", o["mat"] == [], o["mat"])
      check("« Fly », « Remo máquina », « Mollets », « French Press »… : le bon exercice proposé, à vérifier ; avec un matériel clair, certains", o["ligne"] == [] and o["dit"] == [], (o["ligne"], o["dit"]))
      check("un matériel tout seul (« Haltères », « Barra ») : aucune proposition", o["seuls"] == [], o["seuls"])
      # choix gardés d'un import d'avant, sans la note « choisi par la personne » : certains seulement si la règle d'aujourd'hui dit pareil ; sinon à vérifier, l'ancien choix proposé
      o = await J(r"""(() => { const d0 = Store.docs.imports, essai = (n, id, moi) => { Store.docs.imports = Object.assign({}, d0, { map: { [IMP.norm(n)]: id } }, moi ? { moi: { [IMP.norm(n)]: 1 } } : {}); const r = recupMatch(n); return [r.id, r.sure]; };
        const r = { appli: essai('Lunge (Barbell)', IMP.tableId('lunge')), id: IMP.tableId('lunge'), tp: essai('Triceps Pushdown (Cable)', 'tri_push_uni'), fly: essai('Reverse Fly (Machine)', 'rear_delt_fly'), perso: essai('Lunge (Barbell)', 'leg_press'), moi: essai('Lunge (Barbell)', IMP.tableId('lunge'), true), juste: essai('Bench Press (Barbell)', 'bench_press'), multi: essai('Squat multipower', 'squat') }, moi2 = { [IMP.norm('Lunge (Barbell)')]: 'leg_press' }; Store.docs.imports = Object.assign({}, d0, { map: moi2, moi: moi2 }); const c = recupMatch('Lunge (Barbell)'); r.choix = [c.id, c.sure];
        const cu = Object.assign({}, Store.docs.customEx), sien = saveCustomEx({ name: 'Zzz à moi', like: 'squat' }).id; S.impItems = null; r.sien = essai('Zzz à moi', sien); const fly = saveCustomEx({ name: 'Fly', like: 'pec_fly_machine' }).id; S.impItems = null; const fy = recupMatchNeuf('Fly'); r.flyMoi = fy.id === fly && fy.sure; delete customEx()[fly]; S.impItems = null; r.sienId = sien; if (d0) Store.docs.imports = d0; Store.docs.imports = Object.assign({}, d0, { map: { '': 'dips' }, moi: {} }); const em = recupMatch('💪'); r.emoji = [em.id, em.sure]; customEx()[sien] && delete customEx()[sien]; S.impItems = null;
        if (d0) Store.docs.imports = d0; else delete Store.docs.imports; return r; })()""")
      check("choix gardés : le « reconnu » contredit repasse à vérifier, avec l'ancien choix proposé", o["appli"] == [o["id"], False] and o["tp"] == ["tri_push_uni", False] and o["fly"] == ["rear_delt_fly", False], o)
      check("… un choix noté comme tel, un exercice créé par la personne et un « reconnu » toujours juste restent sûrs ; sans note, redemandé, l'ancien exercice gardé ; l'ancien « moi = 1 » ne prouve rien", o["choix"] == ["leg_press", True] and o["sien"] == [o["sienId"], True] and o["perso"] == ["leg_press", False] and o["multi"] == ["squat", False] and o["moi"] == [o["id"], False] and o["juste"] == ["bench_press", True], o)
      check("… un nom fait d'émojis, choisi avant la case par nom : l'ancien exercice proposé, à vérifier", o["emoji"] == ["dips", False], o["emoji"])
      check("… « Fly » créé par la personne : le sien, certain", o["flyMoi"] is True, o["flyMoi"])
      # un nom à double sens, gardé sur un mauvais exercice : le bon est montré ; déjà le bon : rien de plus
      o = await J(r"""(() => { const d0 = Store.docs.imports, e = (n, id) => { Store.docs.imports = { map: { [IMP.norm(n)]: id } }; const r = recupMatch(n); return [r.id, r.sure, r.neuf]; };
        const r = { fly: e('Fly', 'f_cat_natation_papillon'), mollets: e('Mollets', 'v_calf_standing_presse_a_cuisses'), remo: e('Remo máquina', 'f_Rowing_Stationary'), pareil: e('Mollets', 'calf_standing'), vague: e('Squat (Motinconnu)', 'leg_press') }; if (d0) Store.docs.imports = d0; else delete Store.docs.imports; return r; })()""")
      check("nom à double sens gardé sur un mauvais exercice : « Plutôt : … ? » montre le bon", o == {"fly": ["f_cat_natation_papillon", False, "v_pec_fly_machine_ecarte_halteres_couche"], "mollets": ["v_calf_standing_presse_a_cuisses", False, "calf_standing"], "remo": ["f_Rowing_Stationary", False, "v_row_neutral_close_machine_appui_poitrine"], "pareil": ["calf_standing", False, None], "vague": ["leg_press", False, None]}, o)
      # document « imports » abîmé : lire, ajouter et annuler marchent, et rien n'est effacé
      o = await J(r"""(() => { const d0 = Store.docs.imports, imp0 = S.imp, sh0 = S.sheet, cles = new Set(Object.keys(Store.docs)), r = [], lot = { id: 'imp-vieux', at: 1, n: 0, ids: [] };
        const D = ['abc', 3, [1], null, { lots: 'abc' }, { lots: 5 }, { lots: {} }, { lots: [null, lot, 'x'] }, { map: 'abc', moi: 4, nt: [1] }, { lots: [Object.assign({}, lot, { cx: 'abc' })], map: { fly: { a: 1 }, squat: 5 } }];
        D.forEach(d => { let e = ''; const avant = JSON.stringify(d); try { Store.docs.imports = clone(d); S.impItems = null; S.imp = null; recupText('Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps\n"2019-01-03 18:00:00","S",1h,"Squat (Barbell)",1,50,8', 'a.csv');
            const L = recupCommit(), N = Store.docs.imports, tout = JSON.stringify(N), vieux = d && typeof d === 'object' && !Array.isArray(d) ? d : null;
            if (L.n !== 1) e = 'ajout ' + L.n; if (!Array.isArray(N.lots) || N.lots.some(l => !l || typeof l !== 'object')) e = 'lots';
            const perdu = vieux ? Object.keys(vieux).some(k => !(k === 'map' && typeof vieux.map === 'object') && !(Array.isArray(vieux[k]) && vieux[k].every(l => l && typeof l === 'object')) && JSON.stringify(vieux[k]) !== '{}' && !tout.includes(JSON.stringify(vieux[k]))) : d != null && !tout.includes(avant); if (perdu) e = 'effacé ' + tout;
            if (recupUndoGo(L.id) !== 1) e = 'annuler'; recupUndoGo('imp-vieux'); recupStep1HTML(); } catch (x) { e = 'plante : ' + x.message; } if (e) r.push([avant, e]); });
        Object.keys(Store.docs).forEach(k => { if (!cles.has(k)) delete Store.docs[k]; }); if (d0) Store.docs.imports = d0; else delete Store.docs.imports; S.imp = imp0; S.sheet = sh0; S.impItems = null; render(); return r; })()""")
      check("choix gardés abîmés (texte, nombre, liste vide de sens, case vide) : ajouter et annuler marchent, rien n'est effacé", o == [], o)
      # « map » abîmé puis un import annulé : les choix de la personne (moi) et les notes (nt) restent ; un exercice créé par l'import annulé part, lui seul
      o = await J(r"""(() => { const d0 = clone(Store.docs), imp0 = S.imp, sh0 = S.sheet, r = {}, csv = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps\n"2019-01-03 18:00:00","S",1h,"Squat (Barbell)",1,50,8\n"2019-01-03 18:00:00","S",1h,"Zorglub",1,50,8';
        const fais = abime => { Store.docs.imports = { lots: [], map: { afundo: 'lunges', dos: 'squat' }, moi: { afundo: 'lunges' }, nt: { dos: 1 } }; S.impItems = null; S.imp = null; recupText(csv, 'a.csv'); S.imp.map.Zorglub = { id: null, sure: true, create: { grp: 'dos' } }; const L = recupCommit(), N = clone(Store.docs.imports), cree = N.map.zorglub;
          if (abime) { N.map = abime; Store.docs.imports = N; } const moi0 = Object.keys(N.moi).sort(), n = recupUndoGo(L.id), F = Store.docs.imports; return { n, moi0, moi: F.moi, nt: F.nt, map: F.map, cree, retire: !!(customEx()[cree] || {}).deleted || !customEx()[cree] }; };
        r.sain = fais(null); r.texte = fais('abc'); r.liste = fais([1]);
        Object.keys(Store.docs).forEach(k => delete Store.docs[k]); Object.assign(Store.docs, d0); S.imp = imp0; S.sheet = sh0; S.impItems = null; render(); return r; })()""")
      check("import annulé alors que la liste des choix est abîmée : les choix de la personne restent, seul l'exercice créé part", isinstance(o, dict) and all(x["n"] == 1 and x["retire"] and x["cree"] and "zorglub" in x["moi0"] and x["moi"] == {"afundo": "lunges"} and x["nt"].get("dos") == 1 for x in o.values()) and o["sain"]["map"].get("afundo") == "lunges" and "zorglub" not in o["sain"]["map"], o)
      # 6e lot (01/01/2027) : noms à double sens, matériel sans parenthèses, « Plutôt » aussi pour une proposition trouvée par le matériel
      o = await J(NOMS7); check("« sans disques », « Hammer Strength », « Leg Press Plate Loaded » : le bon exercice, certain ou non", o == VOULU7, {k: v for k, v in o.items() if v != VOULU7.get(k)} if isinstance(o, dict) else o)
      o = await J("Object.fromEntries(['Back Extension Plate Loaded', 'Squat Machine Plate Loaded', 'Bike Plate Loaded'].map(n => [n, recupMatchNeuf(n).sure]))"); check("« Plate Loaded » sur une machine qui n'est pas la nôtre à l'identique : à vérifier", o == {"Back Extension Plate Loaded": False, "Squat Machine Plate Loaded": False, "Bike Plate Loaded": False}, o)
      # un exercice créé par la personne passe avant toute lecture du nom ; des séries en kilos et en reps ne vont jamais d'office sur un cardio
      o = await J(r"""(() => { const d0 = clone(Store.docs), imp0 = S.imp, sh0 = S.sheet, tab0 = S.tab, r = {};
        r.sien = ['Chest Press sans disques', 'Rameur sans disques', 'Brustpresse ohne Scheiben', 'Farmer walk no plates', 'Hammer Strength Row', 'Rowing Machine Plate Loaded'].filter(n => { const x = saveCustomEx({ name: n, prim: [EX_GROUPS[0].muscles[0]] }); S.impItems = null; const m = recupMatchNeuf(n); return !(m.sure && m.id === x.id); });
        Object.keys(Store.docs).forEach(k => delete Store.docs[k]); Object.assign(Store.docs, clone(d0)); S.impItems = null;
        const lis = (nom, w, reps, moi) => { Store.docs.imports = moi ? { map: { [recupCle(nom)]: moi }, moi: { [recupCle(nom)]: moi } } : {}; S.impItems = null; S.imp = null; recupText('Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps\n' + [1, 2, 3].map(k => `"2019-01-03 18:00:00","S",1h,"${nom}",${k},${w},${reps}`).join('\n'), 'a.csv'); const m = S.imp.map[nom]; return [m.id, m.sure]; };
        const cardio = (nom, km, sec) => { Store.docs.imports = {}; S.impItems = null; S.imp = null; recupText('Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds\n' + [3, 5, 8].map(d => `"2019-01-0${d} 18:00:00","Cardio",1h,"${nom}",1,8,1,${km},${sec}`).join('\n'), 'a.csv'); return S.imp.map[nom]; };
        r.rameurs = ['Rowing Machine', 'Rower', 'Rameur', 'Rudergerät', 'Remo ergómetro'].flatMap(n => [[5, 1500], [0, 1500], [5, 0]].map(([k, s]) => { const m = cardio(n, k, s); return m.sure && mtOf(m.id) === 'dist' ? null : [n, k, s, m.id, m.sure]; })).filter(Boolean);
        r.sansRien = [cardio('Rowing Machine', 0, 0)].map(m => [m.id, m.sure])[0];
        // colonne corrigée après coup : la ligne jamais touchée est relue, celle choisie par la personne reste
        lis('Rowing Machine', 0, 8); const c1 = S.imp.map['Rowing Machine'].sure; S.imp.R.sets.forEach(s => { s.w = 63; }); recupPlan(); const c2 = S.imp.map['Rowing Machine']; S.imp.map['Rowing Machine'] = { id: 'f_Rowing_Stationary', sure: true }; recupPlan(); r.corrige = [c1, c2.sure, S.imp.map['Rowing Machine'].id, S.imp.map['Rowing Machine'].sure];
        r.kilos = lis('Rowing Machine', 63, 8); r.disques = lis('Rowing Machine Plate Loaded', 63, 8); r.choisi = lis('Rowing Machine', 63, 8, 'f_Rowing_Stationary'); r.tapis = lis('Treadmill', 20, 10); r.squat = lis('Squat (Barbell)', 63, 8);
        Object.keys(Store.docs).forEach(k => delete Store.docs[k]); Object.assign(Store.docs, d0); S.imp = imp0; S.sheet = sh0; S.tab = tab0; S.impItems = null; render(); return r; })()""")
      check("exercice créé (« Chest Press sans disques »…) : toujours le sien", isinstance(o, dict) and o["sien"] == [], o)
      check("séries en kilos et en reps : jamais certaines sur un cardio, sauf choix de la personne", isinstance(o, dict) and o["kilos"] == ["v_row_neutral_close_machine_appui_poitrine", False] and o["disques"] == ["f_cat_rowing_assis_convergent_machine_a_disques", False] and o["choisi"] == ["f_Rowing_Stationary", True] and o["tapis"][1] is False and o["squat"] == ["squat", True], o)
      check("vrai rameur (distance ou temps, le niveau dans la colonne des kilos) : reconnu comme cardio", isinstance(o, dict) and o["rameurs"] == [] and o["sansRien"][1] is False, o)
      check("colonne des kilos corrigée : la ligne est relue, le choix de la personne reste", isinstance(o, dict) and o["corrige"] == [True, False, "f_Rowing_Stationary", True], o)
      # « Lecture du fichier… » : dessiné avant que la lecture commence, sur le web comme par le pont de l'app iPhone ; un plantage ne laisse pas l'écran dessus
      o = await pg.evaluate(r"""(async () => { const d0 = clone(Store.docs), imp0 = S.imp, tab0 = S.tab, r = {}, t0 = recupText, csv = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps\n"2019-01-03 18:00:00","S",1h,"Squat (Barbell)",1,50,8', dors = ms => new Promise(f => setTimeout(f, ms));
        let vu = null, n = 0; recupText = function () { n++; vu = (document.querySelector('.implit') || {}).innerText || null; return t0.apply(this, arguments); };
        try { S.imp = null; recupReadFile(new File([csv], 'a.csv')); await dors(900); r.web = [vu, n, S.imp.step, !document.querySelector('.implit')]; vu = null; n = 0;
          recupLire(() => csv, 'a.csv'); r.avant = [!!document.querySelector('.implit'), n]; await dors(900); r.app = [!!vu, n, S.imp.step]; recupText = () => { throw new Error('essai'); }; const e0 = console.error; console.error = () => {}; recupLire(() => csv, 'a.csv'); await dors(900); console.error = e0; r.rate = [S.imp.step, !document.querySelector('.implit')]; }
        finally { recupText = t0; Object.keys(Store.docs).forEach(k => delete Store.docs[k]); Object.assign(Store.docs, d0); S.imp = imp0; S.tab = tab0; render(); } return r; })()""")
      check("« Lecture du fichier… » à l'écran avant la lecture, une seule lecture, puis le résultat", isinstance(o, dict) and "Lecture du fichier…" in (o["web"][0] or "") and o["web"][1:] == [1, 2, True] and o["avant"] == [True, 0] and o["app"] == [True, 1, 2] and o["rate"] == [1, True], o)
      o = await J(NOMS6)
      check("incliné, « Curl (Leg) », « Barre fixe », « Développé militaire Smith machine », « Hamstring Curl (Barbell) », « Tríceps coice barra guiada » : le bon exercice", o == VOULU6, {k: v for k, v in o.items() if v != VOULU6.get(k)} if isinstance(o, dict) else o)
      o = await J(r"""(() => { const d0 = Store.docs.imports, e = (n, id) => { Store.docs.imports = { map: { [IMP.norm(n)]: id } }; const r = recupMatch(n); return [r.id, r.sure, r.neuf]; };
        const r = { trap: e('Trap bar', 'squat'), frere: e('Shrug (Plate Loaded)', 'leg_press'), kick: e('Glute Kickback (Smith)', 'leg_press'), incl: ['Smith Machine', 'Barbell', 'Cable', 'Band', 'Plate Loaded'].map(m => !!e(`Incline Press (${m})`, 'leg_press')[2]) }; if (d0) Store.docs.imports = d0; else delete Store.docs.imports; return r; })()""")
      check("« Plutôt : … ? » aussi pour « Trap bar » tout seul et quand l'exercice est trouvé par son matériel", isinstance(o, dict) and o["trap"] == ["squat", False, "f_Trap_Bar_Deadlift"] and o["frere"] == ["leg_press", False, "shrug"] and o["kick"] == ["leg_press", False, "f_Glute_Kickback"] and o["incl"] == [True] * 5, o)
      o = await J(r"""(() => { const mal = []; IMP.MOUV.forEach(([l, m]) => m.machine && l.split('|').forEach(n => { const r = recupMatchNeuf(n + ' (Plate Loaded)'); if (r.id && RECUP_A_DISQUES[r.id]) mal.push(n); })); return { mal, absents: Object.entries(RECUP_A_DISQUES).flat().filter(x => !recupExists(x)) }; })()""")
      check("« Plate Loaded » : la version à disques dès que nous l'avons, jamais la machine guidée", o == {"mal": [], "absents": []}, o)
      # un nom très long, d'un seul mot : reste dans l'écran (étape 3, choix, « Créer »)
      o = await J(r"""(() => { const I = S.imp, sh = S.sheet, st = I.step, n0 = I.plan.names[0], long = 'Donaudampfschifffahrt'.repeat(4), ex0 = I.exCreate, at0 = I.exAt, r = {}, large = () => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#app .imp *, .implong *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('.impavant')).map(e => e.className || e.tagName).slice(0, 5); };
        I.plan.names[0] = long; I.map[long] = { id: 'squat', sure: false }; const cu = saveCustomEx({ name: long, like: 'squat' }).id; S.impItems = null; I.step = 3; S.sheet = null; render(); r.etape3 = large(); I.map[long] = { id: cu, sure: false }; render(); r.sien = large(); I.map[long] = { id: 'squat', sure: false };
        I.exAt = 0; I.exCreate = false; openSheet(recupExSheet); r.feuille = large(); r.ouverte = !!document.querySelector('.implong'); I.exCreate = true; openSheet(recupExSheet); r.creer = large();
        I.plan.names[0] = n0; delete I.map[long]; delete customEx()[cu]; S.impItems = null; I.exCreate = ex0; I.exAt = at0; I.step = st; S.sheet = sh; render(); return r; })()""")
      check("un nom très long d'un seul mot reste dans l'écran (liste, choix, « Créer »)", o["ouverte"] and not (o["etape3"] or o["sien"] or o["feuille"] or o["creer"]), o)
      # deux appareils réunis : le choix de la personne passe avant celui noté par l'appli ; la ligne redemandée dit pourquoi
      o = await J(r"""(() => { const d0 = Store.docs.imports, n = IMP.norm('Lunge (Barbell)');
        Store.docs.imports = Object.assign({}, d0, { map: { [n]: IMP.tableId('lunge') }, moi: { [n]: 'leg_press' } }); const deux = recupMatch('Lunge (Barbell)');
        Store.docs.imports = Object.assign({}, d0, { map: { [n]: IMP.tableId('lunge') }, moi: {} }); const k = S.imp.map, m0 = k.Running, at0 = S.imp.exAt; k.Running = recupMatch('Lunge (Barbell)'); S.imp.exAt = S.imp.plan.names.indexOf('Running'); const q0 = S.imp.q; S.imp.q = '';
        const ligne = recupExRow('Running', 0), d = document.createElement('div'); d.innerHTML = recupResHTML(); const haut = [...d.querySelectorAll('button')].slice(0, 2).map(b => b.dataset.v), ids = [...d.querySelectorAll('button')].map(b => b.dataset.v);
        k.Running = m0; S.imp.exAt = at0; S.imp.q = q0; if (d0) Store.docs.imports = d0; else delete Store.docs.imports;
        return { deux: [deux.id, deux.sure], ligne, haut, uniq: new Set(ids).size === ids.length, lunge: IMP.tableId('lunge') }; })()""")
      check("deux appareils : le choix de la personne gagne", o["deux"] == ["leg_press", True], o["deux"])
      check("ligne redemandée : « Comme la dernière fois. Plutôt : … ? », les deux en haut de la liste", ">Comme la dernière fois<" in o["ligne"] and "Plutôt : Fente (barre) ?" in o["ligne"] and o["haut"] == ["f_Barbell_Lunge", o["lunge"]] and o["uniq"], o)
      check("toucher = changer : « Running » → l'exercice choisi", await J("S.imp.map['Running']") == {"id": rid, "sure": True}, rid)
      before_lp = await J("Math.max(0, ...exerciseHistory('leg_press', null, null, true).flatMap(h => h.sets.map(e1rm)))")
      await click("[data-act=recupAdd]", 600)
      if errs: print("ERREURS JS :", errs[:3])

      # ===== 6. ajouté : résultat, étiquette, records =====
      t = await app_txt()
      check("résultat : « 3 séances ajoutées », records retrouvés, courbes, « Annuler cet import (possible 30 jours) »", "3 séances ajoutées" in t and "retrouvé" in t and "Voir mes courbes" in t and "Annuler cet import (possible 30 jours)" in t, t)
      check("résultat : pas le mot « IA »", no_ia(t))
      check("résultat : les 2 lignes prennent toute la largeur, texte à gauche", await J("[...document.querySelectorAll('.impdone .prow-in')].map(e => [Math.round(e.parentElement.clientWidth - e.offsetWidth), getComputedStyle(e).textAlign])") == [[0, "left"], [0, "left"]])
      check("résultat : la barre du bas allume Séance (rangement du 31/12)", await J("[...document.querySelectorAll('#nav button.on')].map(b => b.dataset.v)") == ["workout"])
      await shot("i4-resultat")
      lot = await J("S.imp.done.id")
      new = await J(f"Object.keys(Store.docs).filter(k => Store.docs[k] && Store.docs[k].imp === '{lot}').map(k => Store.docs[k])")
      check("3 séances écrites, chacune marquée « importée » (imp = le lot)", len(new) == 3, len(new))
      now_docs = await J("Object.fromEntries(Object.keys(Store.docs).filter(k => k.startsWith('w-') && Store.docs[k]).map(k => [k, Store.docs[k]]))")
      check("rien d'écrasé : toutes les séances d'avant sont là, identiques", all(now_docs.get(k) == orig[k] for k in w0), [k for k in w0 if now_docs.get(k) != orig[k]][:3])
      if await J("!!Store.meta"):
        check("en ligne (stockage avec synchro) : les séances et le lot sont marqués à envoyer au compte", await J(f"Object.keys(Store.docs).filter(k => Store.docs[k] && Store.docs[k].imp === '{lot}').every(k => Store.meta.dirty[k] && Store.meta.upd[k]) && !!Store.meta.dirty.imports"))
        check("en ligne : écrit sur l'appareil (relu tel quel)", await J(f"Object.values(JSON.parse(localStorage.muscu_v1)).filter(w => w && w.imp === '{lot}').length") == 3)
      legs = [w for w in new if w["name"] == "Legs"][0]
      sq = [e for e in legs["ex"] if e["id"] == "squat"][0]
      check("valeur bizarre laissée de côté : pas de squat à 800 kg", [s["w"] for s in sq["sets"]] == [100], sq)
      check("l'import retient les choix de la personne, à part des « reconnus »", await J("[Store.docs.imports.moi[IMP.norm('Running')] === Store.docs.imports.map[IMP.norm('Running')], Object.keys(Store.docs.imports.moi).every(k => Store.docs.imports.map[k]), Object.keys(Store.docs.imports.moi).length < Object.keys(Store.docs.imports.map).length]") == [True, True, True])
      cx = await J("Object.values(customEx()).filter(x => x.name === 'Mon exo spécial')")
      check("« Créer le mien » : l'exercice perso existe (jambes) et porte ses séries", len(cx) == 1 and cx[0]["cat"] == "Jambes" and any(e["id"] == cx[0]["id"] for e in legs["ex"]), cx)
      push = [w for w in new if w["name"] == "Push A"][0]
      check("séance : début, durée (1 h 05), note, séries en kg avec RIR", push["end"] - push["start"] == 65 * 60000 and push["notes"].startswith("Séance du jeudi") and [(s["w"], s["r"], s.get("rir")) for s in push["ex"][0]["sets"]] == [(60, 10, None), (80, 8, 2), (80, 7, 1)], push["ex"][0])
      after_lp = await J("Math.max(0, ...exerciseHistory('leg_press', null, null, true).flatMap(h => h.sets.map(e1rm)))")
      check("record recalculé (presse : 150 × 10 compte dans le meilleur 1RM estimé)", abs(after_lp - max(before_lp, 150 * (1 + 10 / 30))) < 1e-9, (before_lp, after_lp))
      await click("[data-act=recupSeeHist]", 400)
      t = await app_txt()
      check("historique : étiquette « importée » sur les séances importées", t.count("importée") == 3 and "mars" in t.lower(), t.count("importée"))
      await shot("i5-historique-importee", ".imptag")
      seen = await J("[...document.querySelectorAll('.imptag')].some(e => { const r = e.getBoundingClientRect(); return r.top > 0 && r.bottom < document.getElementById('nav').getBoundingClientRect().top; })")
      check("la capture montre bien l'étiquette « importée »", seen is True)
      wid = [k for k in await J(WS) if k not in w0][0]
      await A(f"mfRead({json.dumps(wid)})"); await pg.wait_for_timeout(250)
      check("la séance ouverte porte aussi l'étiquette", "importée" in await app_txt())
      await A("ACT.mfBack()")
      dmin = await J(f"wRowHTML(Store.get({json.dumps(wid)}) && Object.assign({{ _id: {json.dumps(wid)} }}, Store.get({json.dumps(wid)}), {{ end: Store.get({json.dumps(wid)}).start }}), {{}})")
      check("durée inconnue : pas de « 0 min » affiché", "0 min" not in dmin, dmin[:200])
      doc = await J("Store.docs.imports")
      check("le lot est gardé (date, nombre, séances, exercice créé) et les choix aussi", doc["lots"][0]["n"] == 3 and len(doc["lots"][0]["ids"]) == 3 and doc["lots"][0]["cx"] == [cx[0]["id"]] and doc["map"].get("running") == rid, doc["lots"][0])

      # ===== 7. doublons : le même fichier une 2e fois =====
      await go_recup(); await upload(p1)
      t = await app_txt()
      check("même fichier une 2e fois : les 3 séances sont des doublons, rien à ajouter", "déjà dans ton historique" in t and "rien à ajouter" in t, t[:300])
      await shot("i6-doublons")
      w1 = await J(WS)
      # fichier en livres, unité écrite dans le fichier
      await go_recup(); await upload(os.path.join(EXD, "series-titre-debut-lbs.csv"))
      t = await app_txt()
      check("fichier en lb : « Poids lus en lb, comme écrit dans le fichier » + conversion", "Poids lus en lb" in t and "écrit dans le fichier" in t and no_one(t) and "185 lb × 5 = 83,91 kg" in t, t)
      await click("[data-act=recupNext]"); s3 = await app_txt(); await click("[data-act=recupAdd]", 500); s4 = await app_txt()
      check("une seule séance : tout est au singulier (étape 3 et résultat)", no_one(s3) and no_one(s4) and "1 séance sera ajoutée" in s3 and "1 séance ajoutée" in s4 and "Elle porte" in s4, (s3[-300:], s4))
      lot2 = await J("S.imp.done.id")
      v = await J(f"Object.values(Store.docs).filter(w => w && w.imp === '{lot2}')[0].ex[0].sets[0].w")
      check("185 lb gardés en kg pleine précision (83,91459845 kg), jamais arrondis", v == 185 * LB, v)
      # doublons partiels : le fichier « point-virgule » contient une séance déjà là (même début à 20 s près)
      txt = ex("series-nom-exercice-pointvirgule.csv")
      await A(f"Store.set('w-' + new Date(2023, 6, 30, 16, 49, 48).getTime(), {{ name: 'Upper', start: new Date(2023, 6, 30, 16, 49, 48).getTime(), end: new Date(2023, 6, 30, 17, 30).getTime(), ex: [], warm: {{}}, notes: '' }})")
      await A(f"recupText({json.dumps(txt)}, 'export.csv')"); await pg.wait_for_timeout(300)
      t = await app_txt()
      check("une séance du fichier déjà là (début à 20 s près) : « 1 séance est déjà dans ton historique : on la laisse »", "1 séance est" in t and "on la laisse" in t and no_one(t) and "1 séance" in t.split("Voici ce qu'on a trouvé")[1][:40], t[:400])
      check("doublons : la note est claire, pas une 2e carte foncée", await pg.locator(".imp .ds-hero").count() == 0)
      await shot("i6b-deja-la")

      # ===== 8. annuler un import =====
      await A("rgGo('compte')"); await pg.wait_for_timeout(250)
      t = await J("document.querySelector('.rgpage').innerText")
      check("Profil : le dernier import et « Annuler cet import »", "Import du" in t and "1 séance" in t and "Annuler cet import" in t, t)
      await shot("i7-profil-annuler", "[data-act=recupUndo]")
      await click(".rgpage [data-act=recupUndo]")
      check("annuler : une question claire avant de retirer", "Annuler cet import ?" in await sheet_txt() and "Tes autres séances ne bougent pas" in await sheet_txt())
      check("annuler : « La séance importée le … sera retirée » au singulier", re.search(r"La séance importée le \d\d/\d\d/\d{4} sera retirée", await sheet_txt()) and no_one(await sheet_txt()), await sheet_txt())
      await shot("i7b-annuler")
      await click("#sheet [data-act=recupUndoOk]", 400)
      check("annulé : la séance du 2e import est retirée, le 1er import reste", await J(f"Object.values(Store.docs).filter(w => w && w.imp === '{lot2}').length") == 0 and await J(f"Object.values(Store.docs).filter(w => w && w.imp === '{lot}').length") == 3)
      await A(f"ACT.recupUndo({{ dataset: {{ v: '{lot}' }} }})"); await pg.wait_for_timeout(200)
      check("annuler : « Les 3 séances importées le … seront retirées » au pluriel", re.search(r"Les 3 séances importées le \d\d/\d\d/\d{4} seront retirées", await sheet_txt()), await sheet_txt())
      await click("#sheet [data-act=recupUndoOk]", 400)
      check("annulé (tout le lot d'un coup) : plus aucune séance importée", await J("Object.values(Store.docs).filter(w => w && w.imp).length") == 0)
      check("annulé : l'exercice créé par l'import est retiré (il ne sert plus)", await J(f"customEx()[{json.dumps(cx[0]['id'])}].deleted") is True)
      check("annulé : les séances d'avant sont toutes là", set(w0) <= set(await J(WS)))
      check("annulé : plus proposé dans le Profil", "Annuler cet import" not in await J("(rgGo('compte'), document.querySelector('.rgpage').innerText)"))

      # un exercice créé par l'import, puis ajouté à un programme : l'annulation ne le retire pas
      await A("S.imp = null; recupText('Date;Exercice;Poids (kg);Reps\\n05/05/2022;Exo de mon carnet;20;8', 'c.csv'); const n = S.imp.plan.names[0]; S.imp.map[n] = { id: null, sure: true, create: { grp: 'jambes' } }; recupCommit()")
      gid = await J("Object.values(customEx()).find(x => x.name === 'Exo de mon carnet' && !x.deleted).id"); lot4 = await J("S.imp.done.id")
      await A(f"const d = clone(Store.get('program', {{}})) || {{}}; d.essai = [{{ id: '{gid}' }}]; Store.set('program', d); recupUndoGo('{lot4}')")
      check("annulé : un exercice créé puis ajouté au programme est gardé", await J(f"!!customEx()['{gid}'].deleted") is False and await J(f"Object.values(Store.docs).filter(w => w && w.imp === '{lot4}').length") == 0)
      await A("const d = clone(Store.get('program', {})); delete d.essai; Store.set('program', d); S.imp = null")

      # ===== 9. « Un tableau » : la personne choisit les colonnes ; ancien codage Windows =====
      raw = ex("tableau-libre.csv").encode("cp1252"); pt = os.path.join(TMP, "mon-tableau.csv"); open(pt, "wb").write(raw)
      await go_recup(); await click("[data-act=recupApps]"); await click("#sheet [data-act=recupSrc][data-v=t]"); await upload(pt)
      t = await app_txt()
      check("un tableau : colonnes devinées, droit à l'aperçu (sans poser de question)", await J("[S.imp.step, !!S.sheet, S.imp.R.reader]") == [2, False, "tableau"] and await J("S.imp.R.cols") == {"date": 0, "exercice": 1, "nbs": 2, "reps": 3, "charge": 4, "note": 5} and "Quelque chose ne va pas ? Corriger" in t, await J("S.imp.R.cols"))
      check("un tableau : 3 séances, 4 séries de 8 lues sur une ligne, exercices français reconnus", "3 séances" in t and await J("S.imp.plan.add[0].ex[0].sets.length") == 4 and await J("['Développé couché', 'Tractions', 'Squat'].map(n => S.imp.map[n].id)") == ["bench_press", "pull_up", "squat"], t[:300])
      await click("[data-act=recupFix]"); t = await app_txt()
      vis = await J("[...document.querySelectorAll('.impcols select')].filter(e => e.checkVisibility()).map(e => e.dataset.k)")
      check("« Corriger » : seulement Date, Exercice, Charge, Reps ; le reste replié", "Quelle colonne contient quoi ?" in t and vis == ["date", "exercice", "charge", "reps"] and "Autres colonnes" in t, vis)
      check("« Corriger » : la ligne repliée dit ce qui est déjà trouvé (nombre de séries, note)", "déjà trouvées : nombre de séries, note" in t, t)
      check("« Corriger » : le formulaire est clair, pas une carte foncée", await pg.locator(".imp .ds-hero").count() == 0)
      ch = await J("[...document.querySelectorAll('.impcols select')].slice(0, 4).map(e => e.selectedOptions[0].textContent)")
      check("« Corriger » : déjà rempli, chaque colonne avec un exemple du fichier (accents justes, ancien codage Windows)", ch == ["Date · 02/09/2022", "Exercice · Développé couché", "Poids (kg) · 70", "Reps · 8"], ch)
      await shot("i8-colonnes")
      check("« Corriger » : rien de changé → pas de « Remettre comme deviné »", await pg.locator("[data-act=recupFixReset]").count() == 0)
      await pg.select_option("select[data-k=date]", ""); await pg.wait_for_timeout(200)
      check("colonne indispensable retirée : ce qui manque est dit et mis en avant, « Voir le résultat » grisé", "Il nous manque la date" in await app_txt() and await J("[...document.querySelectorAll('.impcol.need select')].map(e => e.dataset.k)") == ["date"] and await pg.locator("[data-act=recupColsOk]").is_disabled(), await app_txt())
      # une vraie personne : la liste garde le focus après le choix, le bouton doit quand même se rallumer
      await pg.focus("select[data-k=date]"); await pg.select_option("select[data-k=date]", "0"); await pg.wait_for_timeout(250)
      check("colonne remise : « Voir le résultat » se rallume tout de suite", await pg.locator("[data-act=recupColsOk]").is_enabled())
      await click(".impmore summary"); await pg.select_option("select[data-k=note]", ""); await pg.wait_for_timeout(200)
      check("« Autres colonnes » ouvert par la personne reste ouvert après un choix", await J("document.querySelector('.impmore').open") is True)
      await click("[data-act=recupFixReset]")
      check("« Remettre comme deviné » : tout revient, le bouton disparaît", await J("S.imp.dr.cols") == {"date": 0, "exercice": 1, "nbs": 2, "reps": 3, "charge": 4, "note": 5} and await pg.locator("[data-act=recupFixReset]").count() == 0)
      await pg.select_option("select[data-k=charge]", "3"); await pg.wait_for_timeout(150); await click("[data-act=recupColsBack]")
      check("« ‹ » sans « Voir le résultat » : l'aperçu n'a pas bougé", await J("[S.imp.step, S.imp.fix || null, S.imp.plan.add[0].ex[0].sets[0].w]") == [2, None, 70])

      # ===== 9 bis. fichier d'une appli connue mal deviné : deux colonnes échangées, date 03/04, unité =====
      kn = "Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n" + "\n".join(f'03/04/2024 18:30,"Push",50m,"Bench Press (Barbell)",{o},{r},{w},0,0,"","",{e}' for o, w, r, e in [("W", 40, 10, ""), (1, 80, 8, 8), (2, 82.5, 6, 9)]) + '\n05/04/2024 18:30,"Legs",50m,"Squat (Barbell)",1,5,100,0,0,"","",'
      w_av = await J(WS); await A(f"recupText({json.dumps(kn)}, 'connu.csv')"); await pg.wait_for_timeout(250); t = await app_txt()
      check("fichier connu avec charge et reps inversées : reconnu, droit à l'aperçu", await J("[S.imp.step, S.imp.R.reader]") == [2, "csvSeriesNomExercice"] and "Fichier reconnu" in t and "10 × 40" in t, t[:400])
      ses = "S.imp.plan.add.map(w => [new Date(w.start).getDate(), new Date(w.start).getMonth() + 1, w.name, (w.end - w.start) / 60000, w.ex.map(e => e.sets.map(s => [s.w, s.r, !!s.wu, s.rir ?? null]))])"
      await click("[data-act=recupFix]")
      check("« Corriger » s'ouvre déjà rempli pour un fichier connu", await J("[...document.querySelectorAll('.impcols select')].slice(0, 4).map(e => e.selectedOptions[0].textContent)") == ["Date · 03/04/2024 18:30", "Exercise Name · Bench Press (Barbe", "Weight · 10", "Reps · 40"], await J("[...document.querySelectorAll('.impcols select')].slice(0, 4).map(e => e.selectedOptions[0].textContent)"))
      await pg.select_option("select[data-k=charge]", "6"); await pg.wait_for_timeout(150); await pg.select_option("select[data-k=reps]", "5"); await pg.wait_for_timeout(150)
      await click("[data-act=recupColsOk]")
      v = await J(ses)
      check("les deux colonnes échangées à la main : 80 × 8, et le reste du fichier garde ses règles (échauffement, durée, effort)", v == [[3, 4, "Push", 50, [[[40, 10, True, None], [80, 8, False, 2], [82.5, 6, False, 1]]]], [5, 4, "Legs", 50, [[[100, 5, False, None]]]]], v)
      check("l'aperçu montre le nouveau résultat, toujours rien d'écrit", "82,5 × 6" in await app_txt() and await J(WS) == w_av, await app_txt())
      await click("[data-act=recupFix]"); t = await app_txt()
      check("date 03/04 : lue jour / mois, avec ce que ça donne", "03/04/2024 = 3 avril 2024" in t, t)
      await click("[data-act=recupFixSet][data-k=df][data-v='0']"); t = await app_txt()
      check("date 03/04 : « mois / jour » donne le 4 mars", "03/04/2024 = 4 mars 2024" in t, t)
      await click("[data-act=recupFixSet][data-k=unit][data-v=lb]")
      await shot("i8b-colonnes-corrigees")
      await click("[data-act=recupColsOk]"); v = await J(ses); t = await app_txt()
      check("date et unité corrigées ensemble : 4 mars, 80 lb = 36,29 kg", v[0][:2] == [4, 3] and v[1][:2] == [4, 5] and abs(v[0][4][0][1][0] - 80 * LB) < 1e-12 and "Poids lus en lb" in t and "comme écrit dans le fichier" not in t, (v, t[:300]))
      await click("[data-act=recupFlip]")
      check("« C'était en kg ? » dans l'aperçu : même réglage, un toucher", await J("S.imp.plan.add[0].ex[0].sets[1].w") == 80 and "Poids lus en kg" in await app_txt())
      await click("[data-act=recupFix]"); await click("[data-act=recupFixReset]"); await click("[data-act=recupColsOk]")
      v = await J(ses)
      check("« Remettre comme deviné » puis « Voir le résultat » : exactement la 1re lecture", v[0][:2] == [3, 4] and v[0][4][0][1][:2] == [8, 80] and await J("S.imp.fix") is None, v)
      check("toujours rien d'écrit avant « Ajouter à mon historique »", await J(WS) == w_av)
      # colonne indispensable absente : l'écran s'ouvre tout seul, avec ce qui manque
      await A("recupText('Date;Exercice;Colonne A;Colonne B\\n03/04/2024;Squat;100;5\\n05/04/2024;Squat;105;5', 'mystere.csv')"); await pg.wait_for_timeout(250); t = await app_txt()
      check("chiffres sans nom clair : rien d'inventé, l'écran des colonnes s'ouvre tout seul sur ce qui manque", await J("S.imp.step") == "cols" and "Il nous manque la charge ou les reps" in t and await J("[...document.querySelectorAll('.impcol.need select')].map(e => e.dataset.k)") == ["charge", "reps"] and await pg.locator("[data-act=recupColsOk]").is_disabled(), t)
      await shot("i8c-colonne-manquante")
      await pg.select_option("select[data-k=charge]", "2"); await pg.wait_for_timeout(150); await pg.select_option("select[data-k=reps]", "3"); await pg.wait_for_timeout(150); await click("[data-act=recupColsOk]")
      check("la colonne montrée : l'aperçu arrive (2 séances, 100 × 5)", await J("[S.imp.step, S.imp.plan.add.length, S.imp.plan.add[0].ex[0].sets[0].w, S.imp.plan.add[0].ex[0].sets[0].r]") == [2, 2, 100, 5])
      g = await J("[IMP.read('Jour;Date;Mouvement libre;Reps;Kg\\nLundi;03/04/2024;Squat;5;100').cols, IMP.read('03/04/2024;Squat;5;100\\n05/04/2024;Bench press;5;100').cols]")
      check("devine aussi par le contenu : la vraie colonne de date, les noms d'exercices, un tableau sans titres", g[0] == {"date": 1, "exercice": 2, "reps": 3, "charge": 4} and g[1] == {"date": 0, "exercice": 1}, g)

      # ===== 10. aller-retour : notre « Tableau pour Excel » → notre import =====
      await A("S.imp = null; rgGo('compte')"); await pg.wait_for_timeout(250)
      await pg.locator("[data-act=donCsv]").scroll_into_view_if_needed(); await click("[data-act=donCsv]")
      async with pg.expect_download() as dl: await pg.click("#sheet [data-act=donCsvGo][data-v=seances]")
      d = await dl.value; pc = os.path.join(TMP, d.suggested_filename); await d.save_as(pc)
      rows = list(csv.reader(io.StringIO(open(pc, encoding="utf-8-sig").read()), delimiter=";"))
      check("Tableau pour Excel : une ligne par série, avec début et fin de la séance", rows[0][-2:] == ["Début de la séance", "Fin de la séance"] and all(len(r) == len(rows[0]) for r in rows), rows[0])
      before = await J("workouts().filter(w => !w.live && (w.ex || []).some(e => (e.sets || []).length)).map(w => ({ name: w.name, start: Math.floor(w.start / 1000), end: Math.floor(w.end / 1000), notes: w.notes || '', ex: (w.ex || []).filter(e => (e.sets || []).length).map(e => ({ id: e.id, sets: e.sets.map(s => [Math.round(s.w * 100) / 100, s.r || 0, !!s.wu, s.k || '', s.rir ?? null, s.sec || 0, Math.round((s.km || 0) * 100) / 100, s.rp || null, s.t ? Math.floor(s.t / 60000) : null]) })) })).reverse()")
      await A("Object.keys(Store.docs).filter(k => k.startsWith('w-') && Store.docs[k] && !Store.docs[k].live).forEach(k => Store.del(k))"); await pg.wait_for_timeout(200)
      await go_recup(); await upload(pc, 800)
      check("aller-retour : notre tableau est reconnu tout seul", await J("[S.imp.step, S.imp.R.reader]") == [2, "csvNotreTableau"], await J("[S.imp.step, S.imp.R && S.imp.R.reader]"))
      check("aller-retour : tous les exercices reconnus (rien à vérifier)", await J("S.imp.plan.names.every(n => S.imp.map[n].sure)"))
      await click("[data-act=recupNext]"); await click("[data-act=recupAdd]", 800)
      after = await J("workouts().filter(w => !w.live && (w.ex || []).some(e => (e.sets || []).length)).map(w => ({ name: w.name, start: Math.floor(w.start / 1000), end: Math.floor(w.end / 1000), notes: w.notes || '', ex: (w.ex || []).filter(e => (e.sets || []).length).map(e => ({ id: e.id, sets: e.sets.map(s => [Math.round(s.w * 100) / 100, s.r || 0, !!s.wu, s.k || '', s.rir ?? null, s.sec || 0, Math.round((s.km || 0) * 100) / 100, s.rp || null, s.t ? Math.floor(s.t / 60000) : null]) })) })).reverse()")
      diff = [i for i, (x, y) in enumerate(zip(before, after)) if x != y]
      check(f"aller-retour exact : {len(before)} séances, mêmes débuts, fins, notes, exercices et séries", len(before) == len(after) and len(before) >= 10 and not diff, (len(before), len(after), diff[:2], before[diff[0]] if diff else "", after[diff[0]] if diff else ""))
      # aller-retour avec une technique (rest-pause 6+3+2) et un texte qui ressemble à une formule
      rt = await J("(() => { const w = { name: '-Push', start: new Date(2025, 0, 5, 9, 0, 7).getTime(), end: new Date(2025, 0, 5, 10, 1, 9).getTime(), notes: '=bien', ex: [{ id: 'bench_press', sets: [{ w: 104.3262451, r: 11, rp: [6, 3, 2], k: 'rp', t: new Date(2025, 0, 5, 9, 5).getTime() }] }] };"
        " const t = DON.csvSeances({ 'w-1': w }, id => getEx(id).name, () => 'wr'); const g = IMP.group(IMP.read(t).sets)[0]; const s = g.ex[0].sets[0]; return [g.name, g.notes, g.start === w.start, g.end === w.end, s.k, s.rp, s.r, s.w]; })()")
      check("aller-retour : rest-pause (6+3+2), nom « -Push », note « =bien », charge au centième", rt == ["-Push", "=bien", True, True, "rp", [6, 3, 2], 11, 104.33], rt)

      # ===== 10 bis. gros fichier réaliste : environ 300 séances sur 6 ans, fabriqué ici =====
      import datetime, random
      rnd = random.Random(23); noms = [n for n, _ in GROS]; rows = ["Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE"]
      d0 = datetime.datetime(2020, 1, 6, 18, 0, 0); ns = 0; nl = 0; fort = {}
      for wk in range(312):
        if rnd.random() < 0.04: continue  # semaines sans sport
        t0 = d0 + datetime.timedelta(days=7 * wk + rnd.randrange(0, 6), minutes=rnd.randrange(0, 150)); ns += 1
        for n in rnd.sample(noms, 6):
          base = dict(GROS)[n]
          for k in range(1, 5):
            w = round((base * (0.7 + 0.3 * wk / 312) + rnd.choice([0, 2.5, 5])) * 2) / 2; r = rnd.randrange(5, 13); nl += 1
            fort[n] = max(fort.get(n, 0), w * (1 + r / 30))
            rows.append(f'{t0:%Y-%m-%d %H:%M:%S},"Séance {"ABC"[wk % 3]}",{rnd.randrange(45, 90)}m,"{n}",{k},{w},{r},0,0,"","",')
      pg_f = os.path.join(TMP, "gros-export.csv"); open(pg_f, "w", encoding="utf-8").write("\n".join(rows))
      await A("S.imp = null; rgGo('compte')"); await pg.wait_for_timeout(200)
      avant = await J("Object.fromEntries(Object.keys(Store.docs).filter(k => Store.docs[k] != null && k !== 'imports').sort().map(k => [k, Store.docs[k]]))"); 
      deja = await J("workouts().filter(w => w.imp).length"); ref = await J(RENDUS)
      await go_recup()
      t0 = time.time(); await upload(pg_f, 0); await pg.wait_for_function("S.imp && S.imp.step === 2", timeout=30000); lire = time.time() - t0
      t = await app_txt()
      check(f"gros fichier : {ns} séances et {nl} séries lues", 280 <= ns <= 320 and f"{ns} séances" in t and f"{nl} séries" in t.replace("\u202f", "").replace("\xa0", " "), t[:200])
      check("gros fichier : lu et montré en moins de 3 s", lire < 3, f"{lire:.2f} s")
      await click("[data-act=recupNext]"); bad = await J("S.imp.plan.names.filter(n => !S.imp.map[n].id)")
      check("gros fichier : une proposition pour chaque exercice", bad == [], bad)
      t0 = time.time(); await pg.click("[data-act=recupAdd]"); await pg.wait_for_function("S.imp && S.imp.step === 4", timeout=60000); ajout = time.time() - t0
      check("gros fichier : ajouté en moins de 5 s", ajout < 5, f"{ajout:.2f} s")
      check("gros fichier : toutes les séances sont là", await J("Object.values(Store.docs).filter(w => w && w.imp === S.imp.done.id).length") == ns)
      idsq = await J("S.imp.map['Squat (Barbell)'].id"); mx = await J(f"Math.max(...exerciseHistory('{idsq}', null, null, true).flatMap(h => h.sets.map(e1rm)))")
      check("gros fichier : le record du squat est le plus fort des 6 ans (calculé à part)", mx >= fort["Squat (Barbell)"] - 1e-9, (mx, fort["Squat (Barbell)"]))
      lot3 = await J("S.imp.done.id"); apres = await J(RENDUS)
      print("     temps d'affichage en ms, avant → après l'import :", {k: (ref[k], apres[k]) for k in ref}, f"lecture {lire:.2f} s, ajout {ajout:.2f} s")
      check("gros fichier : l'app reste fluide (chaque écran en moins de 300 ms)", all(v < 300 for v in apres.values()), apres)
      n1 = await J("(ACT.tab({ dataset: { v: 'progress', sub: 'seances' } }), document.querySelectorAll('#app .imptag').length)")
      check("gros fichier : l'historique les montre toutes, étiquetées", n1 == ns + deja, (n1, deja))
      await pg.reload(); await pg.wait_for_timeout(800)
      check("gros fichier : toujours là après avoir rouvert l'app", await J(f"Object.values(Store.docs).filter(w => w && w.imp === '{lot3}').length") == ns)
      t0 = time.time(); nu = await J(f"recupUndoGo('{lot3}')"); annul = time.time() - t0
      fin = await J("Object.fromEntries(Object.keys(Store.docs).filter(k => Store.docs[k] != null && k !== 'imports').sort().map(k => [k, Store.docs[k]]))")
      dif = [k for k in set(avant) | set(fin) if avant.get(k) != fin.get(k)]
      check("gros fichier : annulation complète, tout est exactement comme avant", nu == ns and not [k for k in dif if k != "program"], (nu, f"{annul:.2f} s", dif[:5]))
      if "program" in dif: # variantes créées pour l'import : elles restent (sans effet), le reste du programme ne bouge pas
        a, z = avant.get("program") or {}, fin.get("program") or {}
        check("… et le programme aussi (seules des variantes créées par l'import restent)", all(a.get(k) == z.get(k) for k in set(a) | set(z) if k not in ("customEx", "variants")) and all((z.get("customEx") or {}).get(k) == v for k, v in (a.get("customEx") or {}).items()), [k for k in set(a) | set(z) if a.get(k) != z.get(k)])
      if await J("!!Store.meta"): # app en ligne : marqué à envoyer au compte, comme Store.set / Store.del
        check("en ligne : les séances retirées sont marquées à effacer aussi sur le compte", await J("Object.keys(Store.docs).filter(k => k.startsWith('w-') && Store.docs[k] === null && !Store.meta.dirty[k]).length") == 0 and await J("!!Store.meta.dirty.imports"))

      # ===== 10 bis. (01/01/2027, 2e relecture) ce qui n'est pas touché n'est pas un choix ; les noms du fichier ne sont jamais traduits ; double toucher =====
      csv2 = "Date,Workout Name,Exercise Name,Set Order,Weight,Reps\n" + "\n".join(f"2021-03-06 18:00:00,Retour,{n},1,{w},8" for n, w in [("Dos", 900), ("Lunge (Barbell)", 40), ("Lat Pulldown (Underhand)", 50), ("Rowing (Machine)", 45)])
      o = await J(r"""(() => { const d0 = clone(Store.docs), l = IMP.tableId('lunge'); Store.docs.imports = { map: { [IMP.norm('Lunge (Barbell)')]: l, [IMP.norm('Rowing (Machine)')]: 'f_Rowing_Stationary' }, moi: {}, lots: [] }; S.imp = null; S.tab = 'recup'; recupText(%s, 'x.csv');
        const L = S.imp.map['Lunge (Barbell)'], R = S.imp.map['Rowing (Machine)'], r = { l, ligne: [L.id, L.sure, L.neuf], rame: [R.id, R.sure, R.neuf], texte: recupExRow('Rowing (Machine)', 3) };
        S.imp.exAt = S.imp.plan.names.indexOf('Dos'); S.imp.map['Dos'] = { id: null, sure: true, create: { grp: 'dos' } }; recupCommit(); r.moi = Object.keys(Store.docs.imports.moi); r.map = Store.docs.imports.map; r.encore = recupMatch('Lunge (Barbell)').sure;
        S.imp = null; recupText(%s.replaceAll('18:00', '19:30'), 'y.csv'); S.imp.exAt = S.imp.plan.names.indexOf('Lunge (Barbell)'); ACT.recupExPick({ dataset: { v: l } }); recupCommit(); r.moi2 = Store.docs.imports.moi; r.apres = recupMatch('Lunge (Barbell)').sure;
        Object.keys(Store.docs).forEach(k => delete Store.docs[k]); Object.assign(Store.docs, d0); S.imp = null; S.impItems = null; return r; })()""" % (json.dumps(csv2), json.dumps(csv2)))
      check("« Ajouter » sans toucher une ligne : pas noté comme choix de la personne, redemandé la fois d'après", isinstance(o, dict) and o["ligne"] == [o["l"], False, "f_Barbell_Lunge"] and o["moi"] == ["dos"] and o["map"]["lunge barbell"] == o["l"] and not o["encore"], o)
      check("… ligne touchée, même pour garder le même exercice : son choix, plus redemandé", isinstance(o, dict) and o["moi2"].get("lunge barbell") == o["l"] and o["apres"], o)
      check("… « Rowing (Machine) » gardé sur le rameur : « Plutôt » montre le tirage", isinstance(o, dict) and o["rame"] == ["f_Rowing_Stationary", False, "v_row_neutral_close_machine_appui_poitrine"] and "Comme la dernière fois" in o["texte"] and "Plutôt" in o["texte"], o)
      # une proposition à vérifier, jamais touchée, le reste au 2e import ; touchée, elle devient son choix. Pareil pour les imports faits avant que l'appli ne le note
      csv3 = csv2 + "\n" + "\n".join(f"2021-03-06 18:00:00,Retour,{n},1,40,8" for n in ("Bench Press (Larsen)", "Afundo", "💪", "🏋️"))
      o = await J(r"""(() => { const d0 = clone(Store.docs); Store.docs.imports = { map: {}, moi: {}, lots: [] }; S.imp = null; S.tab = 'recup'; recupText(%s, 'x.csv');
        ['💪', '🏋️', 'Dos'].forEach((n, i) => { S.imp.map[n] = { id: ['squat', 'dips', 'pull_up'][i], sure: true }; }); S.imp.plan.names.forEach(n => { if (!S.imp.map[n].id) S.imp.map[n] = { id: 'squat', sure: true }; });
        recupCommit(); const r = {}, m = x => { const y = recupMatch(x); return [y.id, y.sure]; }; r.intact = ['Bench Press (Larsen)', 'Afundo'].map(m); r.emoji = ['💪', '🏋️'].map(m); r.nt = Store.docs.imports.nt;
        S.imp = null; recupText(%s.replaceAll('18:00', '19:30'), 'y.csv'); S.imp.exAt = S.imp.plan.names.indexOf('Afundo'); ACT.recupExPick({ dataset: { v: 'lunges' } }); recupCommit(); r.touche = m('Afundo'); r.encore = m('Bench Press (Larsen)'); r.nt2 = Object.keys(Store.docs.imports.nt);
        const vieux = (n, id) => { Store.docs.imports = { map: { [recupCle(n)]: id }, moi: {}, lots: [] }; const y = recupMatch(n); return [y.id, y.sure, y.neuf]; };
        r.faux = vieux('Remo (Barra)', 'squat'); r.faux2 = vieux('Levantamento terra', 'f_Bicycling'); r.perso = vieux('Bench Press (Larsen)', 'leg_press'); r.proche = vieux('Bench Press (Larsen)', 'bench_press');
        Object.keys(Store.docs).forEach(k => delete Store.docs[k]); Object.assign(Store.docs, d0); S.imp = null; S.impItems = null; return r; })()""" % (json.dumps(csv3), json.dumps(csv3)))
      # Pendlay (02/01/2027) : « Pendlay Row (Barbell) » allait sur le rowing barre alors que la fiche Pendlay existe
      pen = "Date,Workout Name,Exercise Name,Set Order,Weight,Reps\n2021-04-06 18:00:00,Dos,Pendlay Row (Barbell),1,60,8"
      q = await J(r"""(() => { const d0 = clone(Store.docs), P = 'f_cat_rowing_pendlay_barre', B = 'v_row_neutral_close_rowing_barre_penche', C = %s, k = recupCle('Pendlay Row (Barbell)'), r = {};
        Store.docs.imports = { map: {}, moi: {}, lots: [] }; r.neufs = ['Pendlay Row (Barbell)', 'Barbell Pendlay Row', 'BB Pendlay Row', 'Pendlay Row'].map(x => recupMatchNeuf(x)).every(m => m.id === P && m.sure); r.barre = ['Barbell Row', 'Bent Over Row (Barbell)', 'Rowing barre'].every(x => recupMatchNeuf(x).id === B);
        S.imp = null; S.tab = 'recup'; recupText(C, 'x.csv'); S.imp.map['Pendlay Row (Barbell)'] = { id: B, sure: true }; recupCommit(); // l'ancien import : rowing barre
        const s = () => JSON.stringify(Object.values(Store.docs).filter(w => w && w.imp)), av = s(); r.garde = av.includes(B) && !av.includes(P);
        const m = () => { const y = recupMatch('Pendlay Row (Barbell)'); return [y.id, y.sure, y.neuf || null]; }; r.moi = m(); Store.docs.imports = Object.assign(clone(Store.docs.imports), { moi: {}, map: { [k]: B } }); r.appli = m();
        S.imp = null; recupText(C, 'x.csv'); r.dup = [S.imp.plan.dup.length, S.imp.plan.add.length]; r.pareil = s() === av;
        Object.keys(Store.docs).forEach(x => delete Store.docs[x]); Object.assign(Store.docs, d0); S.imp = null; S.impItems = null; return r; })()""" % json.dumps(pen))
      B, P = "v_row_neutral_close_rowing_barre_penche", "f_cat_rowing_pendlay_barre"
      check("« Pendlay Row » et ses 4 écritures : la fiche Pendlay ; le rowing barre reste le rowing barre", isinstance(q, dict) and q["neufs"] and q["barre"], q)
      check("… déjà importé sur le rowing barre : choix gardé, 2e import vu comme doublon, séance pas modifiée", isinstance(q, dict) and q["garde"] and q["moi"] == [B, True, None] and q["appli"] == [B, False, P] and q["dup"] == [1, 0] and q["pareil"], q)
      # quatre noms imprécis (02/01/2027) : deux vont sur la fiche exacte, deux gardent leur proposition mais à vérifier. Déjà importé : l'exercice d'avant reste, le 2e import est un doublon
      alias = {"Stiff Leg Deadlift (Dumbbell)": ("v_rdl_halteres", "f_cat_souleve_de_terre_jambes_tendues_halteres"), "Back Extension (Machine)": ("back_ext", "f_cat_extension_lombaire_machine_guidee")}
      csv4 = "Date,Workout Name,Exercise Name,Set Order,Weight,Reps\n" + "\n".join(f"2021-05-06 18:00:00,Essai,{x},1,40,8" for x in alias)
      q = await J(r"""(() => { const d0 = clone(Store.docs), V = %s, C = %s, r = { appli: {}, moi: {} }, m = f => x => { const y = f(x); return [y.id, y.sure, y.neuf || null]; }, mn = m(recupMatchNeuf);
        Store.docs.imports = { map: {}, moi: {}, lots: [] }; r.neuf = Object.fromEntries(Object.keys(V).map(x => [x, mn(x).slice(0, 2)]));
        r.doute = ['Walking Lunge', 'Seated Chest Press (Machine)'].map(x => mn(x).slice(0, 2)); r.reste = Object.entries({ 'Walking Lunge (Barbell)': 'v_lunges_fentes_marchees', 'Walking Lunge (Dumbbell)': 'f_cat_fentes_marchees_halteres', 'Chest Press (Machine)': 'chest_press', 'Seated Chest Press (Plate Loaded)': 'f_cat_developpe_couche_machine_a_disques', 'Romanian Deadlift (Dumbbell)': 'v_rdl_halteres', 'Back Extension': 'back_ext' }).filter(([x, id]) => { const y = recupMatchNeuf(x); return y.id !== id || !y.sure; });
        S.imp = null; S.tab = 'recup'; recupText(C, 'x.csv'); Object.keys(V).forEach(x => { S.imp.map[x] = { id: V[x][0], sure: true }; }); recupCommit();
        const s = () => JSON.stringify(Object.values(Store.docs).filter(w => w && w.imp)), av = s(); Object.keys(V).forEach(x => { r.moi[x] = m(recupMatch)(x); });
        Store.docs.imports = Object.assign(clone(Store.docs.imports), { moi: {}, map: Object.fromEntries(Object.keys(V).map(x => [recupCle(x), V[x][0]])) }); Object.keys(V).forEach(x => { r.appli[x] = m(recupMatch)(x); });
        S.imp = null; recupText(C, 'x.csv'); r.dup = [S.imp.plan.dup.length, S.imp.plan.add.length]; r.pareil = s() === av && Object.values(V).every(v => av.includes(v[0]));
        Object.keys(Store.docs).forEach(x => delete Store.docs[x]); Object.assign(Store.docs, d0); S.imp = null; S.impItems = null; return r; })()""" % (json.dumps(alias), json.dumps(csv4)))
      check("« Stiff Leg Deadlift (Dumbbell) », « Back Extension (Machine) » : la fiche exacte ; « Walking Lunge », « Seated Chest Press (Machine) » : même proposition, à vérifier", isinstance(q, dict) and all(q["neuf"][x] == [b, True] for x, (a, b) in alias.items()) and q["doute"] == [["v_lunges_fentes_marchees", False], ["chest_press", False]] and q["reste"] == [], q)
      check("… déjà importés : choix gardé, 2e import vu comme doublon, séance pas modifiée", isinstance(q, dict) and all(q["moi"][x] == [a, True, None] and q["appli"][x] == [a, False, b] for x, (a, b) in alias.items()) and q["dup"] == [1, 0] and q["pareil"], q)
      check("2e import : une proposition jamais touchée reste à vérifier ; deux émojis gardent chacun leur exercice", isinstance(o, dict) and o["intact"] == [["bench_press", False], ["lunges", False]] and o["emoji"] == [["squat", True], ["dips", True]], o)
      check("… touchée : son choix, certaine ; l'autre reste à vérifier", isinstance(o, dict) and o["touche"] == ["lunges", True] and o["encore"] == ["bench_press", False] and "afundo" not in o["nt2"] and "bench press larsen" in o["nt2"], o)
      check("… import d'avant : une proposition fausse de l'appli repasse à vérifier, avec le bon exercice ; sans note, aucun ancien exercice n'est tenu pour sûr", isinstance(o, dict) and o["faux"][1:] == [False, "v_row_neutral_close_rowing_barre_penche"] and o["faux2"][1:] == [False, "f_Barbell_Deadlift"] and o["perso"] == ["leg_press", False, None] and o["proche"][:2] == ["bench_press", False], o)
      if not os.environ.get("PWA"):
        c2 = await b.new_context(viewport={"width": 390, "height": 844}, locale="en-US", bypass_csp=True, has_touch=True); p2 = await c2.new_page(); p2.on("pageerror", lambda e: errs.append(str(e)))
        await p2.add_init_script("localStorage.setItem('muscu_lang', 'en-US'); localStorage.setItem('muscu_onb_hide', '1')"); await p2.goto(f"http://127.0.0.1:{PORT}/{PAGE}"); await p2.wait_for_function("typeof Store !== 'undefined' && Store.loaded && I18N.chain.length"); await p2.wait_for_timeout(1200)
        async def T(sel): await p2.wait_for_timeout(350); return (await p2.inner_text(sel)).replace("\u200c", "")
        await p2.evaluate("c => { S.imp = null; S.tab = 'recup'; recupText(c, 'Dos.csv'); }", csv2); t2 = await T("#app"); await p2.evaluate("ACT.recupNext()"); t3 = await p2.evaluate("[...document.querySelectorAll('.impfrom')].map(e => e.textContent)"); at = await p2.evaluate("S.imp.plan.names.indexOf('Dos')")
        await p2.evaluate("v => ACT.recupEx({ dataset: { v: String(v) } })", at); f1 = await T("#sheet .sheet"); await p2.wait_for_timeout(250); await p2.evaluate("ACT.recupExNew()"); f2 = await T("#sheet .sheet")
        check("en anglais, « Dos » du fichier reste « Dos » : exemple, valeur bizarre, liste, boutons et titre « Créer »", "Example: Dos, 900" in t2 and "Dos, 1984.2 lb" in t2.split("odd value")[-1] and "Dos" in t3 and "“Dos”" in f1 and "“Dos”" in f2.split("\n")[0] and not re.search(r"(Example: |“)Back", t2 + f1 + f2), (f1[:60], f1[-120:], f2[:90], t3))
        await p2.evaluate("() => { S.imp.map['Dos'] = { id: null, sure: true, create: { grp: 'dos' } }; S.imp.exCreate = false; closeSheet(); S.imp.plan.names.forEach(n => { if (!S.imp.map[n].id && !S.imp.map[n].create) S.imp.map[n] = { id: 'squat', sure: true }; }); S.imp.plan.add.forEach(w => { w.ex = w.ex.filter(e => e.name === 'Dos'); }); recupCommit(); render(); }"); t4 = await T("#app")
        check("… et à l'écran de fin", "including Dos 1984.2 lb" in t4 and "Back 1" not in t4, t4[:400])
        dbl = []
        for w in (320, 375, 390):
          await p2.set_viewport_size({"width": w, "height": 700}); await p2.evaluate("c => { S.imp = null; S.tab = 'recup'; recupText(c.replaceAll('18:00', '20:00'), 'z.csv'); ACT.recupNext(); }", csv2); await p2.wait_for_timeout(600)
          for ms in (80, 200, 350):
            bb = await p2.locator("[data-act=recupEx]").first.bounding_box(); av = await p2.evaluate("JSON.stringify(S.imp.map)"); x, y = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
            await p2.mouse.click(x, y); await p2.wait_for_timeout(ms - 30); await p2.mouse.click(x, y); await p2.wait_for_timeout(500)
            dbl.append([w, ms, await p2.locator("#impres").count() == 1, av == await p2.evaluate("JSON.stringify(S.imp.map)")]); await p2.evaluate("closeSheet()"); await p2.wait_for_timeout(450)
        check("double toucher sur une ligne : la feuille reste ouverte, rien n'est choisi (320, 375, 390)", all(x[2] and x[3] for x in dbl), dbl)
        # « Ajouter » touché deux fois : le 2e toucher tombe pile sur un bouton de l'écran de fin (« Annuler cet import », « Voir mon historique »), rien ne part
        dbl = []; pret = "([c, j]) => { S.sheet = null; S.imp = null; S.tab = 'recup'; recupText(c.replaceAll('2021-03-06', '2021-' + j), 'z.csv'); ACT.recupNext(); S.imp.plan.names.forEach(n => { if (!S.imp.map[n].id) S.imp.map[n] = { id: 'squat', sure: true }; }); render(); }"
        for i, (w, cible, ms) in enumerate([(320, "recupUndo", 80), (320, "recupSeeHist", 350), (375, "recupUndo", 200), (390, "recupUndo", 80), (390, "recupSeeHist", 200), (390, "recupUndo", 350)]):
          await p2.set_viewport_size({"width": w, "height": 844}); await p2.evaluate("document.body.style.paddingTop = ''"); await p2.evaluate(pret, [csv2, f"04-1{i}"]); await p2.evaluate("ACT.recupAdd()"); await p2.wait_for_timeout(300)
          y = await p2.evaluate("a => { const e = document.querySelector(`[data-act=${a}]`), r = e && e.getBoundingClientRect(); return r ? r.y + r.height / 2 : -1; }", cible); await p2.evaluate(pret, [csv2, f"05-1{i}"]); await p2.wait_for_timeout(300)
          # le bouton « Ajouter » est amené exactement à cette hauteur
          pos = await p2.evaluate("y => { const e = document.querySelector('[data-act=recupAdd]'), m = () => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }; window.scrollBy(0, m()[1] - y); if (Math.abs(m()[1] - y) > 2) { e.style.position = 'relative'; e.style.top = (y - m()[1]) + 'px'; e.style.zIndex = 9; } return m(); }", y)
          await p2.mouse.click(*pos); await p2.wait_for_timeout(ms - 30); await p2.mouse.click(*pos); await p2.wait_for_timeout(500)
          dbl.append([w, cible, ms, round(y), round(pos[1]), await p2.evaluate("[S.tab, S.imp && S.imp.step, !!S.sheet]")])
        check("« Ajouter » touché deux fois : on reste à l'écran de fin, aucune feuille ne s'ouvre", all(x[3] > 0 and abs(x[3] - x[4]) < 3 and x[5] == ["recup", 4, False] for x in dbl), dbl)
        await c2.close()
        # l'app en allemand et en espagnol : mêmes exercices « certains » qu'en français, mêmes propositions pour les noms du 6e lot ; une variante déjà utilisée garde son nom traduit, un exercice créé garde le sien
        fr = await J(ECHANT); nfr = await J("recupItems().byId.v_bench_press_smith.name")
        for l in ("de-DE", "es-ES"):
          c3 = await b.new_context(viewport={"width": 390, "height": 844}, locale=l, bypass_csp=True); p3 = await c3.new_page(); p3.on("pageerror", lambda e: errs.append(str(e)))
          await p3.add_init_script(f"localStorage.setItem('muscu_lang', '{l}'); localStorage.setItem('muscu_onb_hide', '1')"); await p3.goto(f"http://127.0.0.1:{PORT}/{PAGE}"); await p3.wait_for_function("typeof Store !== 'undefined' && Store.loaded && I18N.chain.length"); await p3.evaluate("I18N.contentReady"); await p3.wait_for_timeout(800)
          o = await p3.evaluate(NOMS7); check(f"app en {l} : les noms du 7e lot donnent les mêmes exercices qu'en français", o == VOULU7, {k: v for k, v in o.items() if v != VOULU7.get(k)})
          o = await p3.evaluate(NOMS6); check(f"app en {l} : les noms du 6e lot donnent les mêmes exercices qu'en français", o == VOULU6, {k: v for k, v in o.items() if v != VOULU6.get(k)})
          o = await p3.evaluate(ECHANT); mal = [(n, fr[n], v) for n, v in o.items() if (v[1] or fr[n][1]) and v != fr[n]]; autres = sum(v != fr[n] for n, v in o.items())
          check(f"app en {l} : sur {len(o)} noms, les mêmes exercices certains qu'en français, et 5 % au plus de propositions différentes", len(o) > 300 and not mal and autres * 20 <= len(o), mal[:8] or (len(o), autres))
          o = await p3.evaluate("""async () => { recupItems(); const v = 'v_bench_press_smith', d = JSON.parse(JSON.stringify(Store.get('program', {}) || {})); d.customEx = Object.assign({}, d.customEx, { [v]: Object.assign({}, recupItems().byId[v], { id: v }) }); Store.set('program', d); const moi = saveCustomEx({ name: 'Dos', like: 'squat' }).id; S.impItems = null;
            S.imp = null; S.tab = 'recup'; recupText('Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps\\n"2019-01-03 18:00:00","S",1h,"Chest Press (Smith)",1,50,8\\n"2019-01-03 18:00:00","S",1h,"Zorglub",1,50,8', 'a.csv');
            S.imp.map = { 'Chest Press (Smith)': { id: v, sure: false }, Zorglub: { id: moi, sure: false } }; S.imp.step = 3; render(); await new Promise(r => setTimeout(r, 500)); return [!!customEx()[v], [...document.querySelectorAll('.impex')].map(e => e.innerText).join(' | ')]; }""")
          check(f"app en {l} : une variante déjà utilisée a son nom traduit, l'exercice créé « Dos » garde le sien", o[0] and nfr not in o[1].replace("\u200c", "") and "Dos" in o[1].replace("\u200c", ""), (nfr, o))
          await c3.close()

      # ===== 11. dans l'app iPhone : sélecteur de l'iPhone =====
      await A("window.MUSCU_EXPO = true; window.MUSCU_FILES = true; window.MUSCU_IMPORT = true; window.__msgs = []; window.ReactNativeWebView = { postMessage: m => window.__msgs.push(JSON.parse(m)) }")
      await go_recup()
      check("iPhone : « Choisir mon fichier » est un bouton (sélecteur de l'iPhone), pas un champ du web", await pg.locator("[data-act=recupPick]").count() >= 1 and await pg.locator("input[data-recup=file]").count() == 0)
      await click("[data-act=recupPick]")
      check("iPhone : le bouton demande le sélecteur à l'app (pickImport)", await J("window.__msgs.some(x => x.type === 'pickImport')"))
      await A(f"recupText({json.dumps(ex('series-titre-debut.csv'))}, 'workouts.csv')"); await pg.wait_for_timeout(300)
      t = await app_txt()
      check("iPhone : le texte du fichier choisi ouvre la même étape 2", "Voici ce qu'on a trouvé" in t and "2 séances" in t, t[:200])
      await A("delete window.MUSCU_IMPORT; delete window.ReactNativeWebView; delete window.MUSCU_EXPO; delete window.MUSCU_FILES")
      # fichier qui n'est pas un tableau / sauvegarde de l'app
      await A("recupText('%PDF-1.7 binaire', 'releve.pdf')"); await pg.wait_for_timeout(250)
      check("PDF : message clair qui dit quoi faire, on reste à l'étape 1", await J("S.imp.step") == 1 and "On ne lit pas encore les PDF ni les images" in await app_txt() and "Choisis plutôt le fichier CSV" in await app_txt())
      # chaque fichier non accepté : dit ce que c'est et quoi faire ; même des virgules dans un fichier binaire ne passent pas pour un tableau
      for nom, contenu, titre in [("seances.xlsx", "PK\u0003\u0004a,b,c\n1,2,3", "Ce tableau n'est pas encore en CSV"), ("export.zip", "PK\u0003\u0004a,b\n1,2", "Ce fichier est compressé"),
                                  ("IMG_12.jpeg", "\u00ff\u00d8a,b\n1,2", "On ne lit pas encore les PDF ni les images"), ("vide.csv", " \n", "Ce fichier est vide"), ("liste.txt", "bonjour tout le monde", "On n'a pas trouvé de séances"), ("contacts.csv", "Nom;Ville\nA;B", "On n'a pas trouvé de séances")]:
        await A(f"recupText({json.dumps(contenu)}, {json.dumps(nom)})"); await pg.wait_for_timeout(120); t = await app_txt()
        check(f"fichier non accepté ({nom}) : « {titre} », et quoi faire", titre in t and await J("S.imp.step") == 1 and any(x in t for x in ["hoisis", "Touche"]), t[:300])
        if nom == "seances.xlsx": await shot("i9-fichier-non-accepte")
      await A("recupText(JSON.stringify(DON.pack(Store.docs)), 'muscu-sauvegarde.json')"); await pg.wait_for_timeout(250)
      check("sauvegarde de l'app : renvoie vers « Restaurer »", "C'est une sauvegarde de l'app" in await app_txt() and "Restaurer" in await app_txt())
      check(f"rien d'illisible sur les {len(SEEN)} écrans regardés, clairs et sombres (contraste, largeur, une seule carte foncée)", not LOW and len(SEEN) >= 30)
      for tag, l in LOW: print("     illisible ou de travers :", tag, l)
      check("aucune erreur JavaScript", not errs, errs[:3])
      # un petit processus de Chrome (rapport de plantage) empêche parfois la fermeture de finir : on n'attend pas plus de 15 s
      try: await asyncio.wait_for(b.close(), 15)
      except Exception: print("(Chrome ne s'est pas fermé tout seul : sans effet sur le résultat)")
      bilan()
  finally: srv.terminate()

def bilan():
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)", flush=True)
  for x in RES["bad"]: print("  -", x, flush=True)
  for x in PROCS: x.terminate()
  os._exit(1 if RES["bad"] else 0)
asyncio.run(main())
