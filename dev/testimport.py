# « Récupérer mon historique » (décision de Vuthy du 23/12/2026) : importer ses séances d'une autre appli (fichier CSV d'export) ou d'un tableau.
# Profil › Mes données › « Récupérer mon historique » : assistant en 3 étapes (option A), fichier reconnu tout seul = étape 1 sautée (B),
# carte « Retrouve tes records d'avant » sur l'historique vide (C). L'import AJOUTE sans écraser, tout en kg, étiquette « importée »,
# « Annuler cet import » pendant 30 jours. Le « Tableau pour Excel » de l'app se relit à l'identique (aller-retour).
# Fichiers d'exemple : dev/exemples-import/ (écrits d'après les colonnes documentées). Mêmes fichiers dans mobile/src/data/import-histo.test.ts.
# Lancer : cd dev && python3 build.py --local && PORT=8823 python3 testimport.py   (captures : SHOTS=<dossier>)
import asyncio, csv, io, json, os, re, subprocess, sys, tempfile, time

D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8823")); SHOTS = os.environ.get("SHOTS", "")
EXD = os.path.join(D, "exemples-import"); CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP = tempfile.mkdtemp(prefix="testimport-"); LB = 0.45359237
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:400]})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
def ex(f): return open(os.path.join(EXD, f), encoding="utf-8").read()

async def main():
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", accept_downloads=True)
      pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:220]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      async def click(sel, wait=300): await pg.click(sel); await pg.wait_for_timeout(wait)
      async def app_txt(): return await pg.inner_text("#app")
      async def sheet_txt(): return (await pg.inner_text("#sheet .sheet")) if await pg.locator("#sheet .sheet").count() else ""
      async def shot(n):
        if not SHOTS: return
        os.makedirs(SHOTS, exist_ok=True)
        for dark in (False, True):
          await pg.emulate_media(color_scheme="dark" if dark else "light"); await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); applyTheme()"); await pg.wait_for_timeout(250)
          await pg.screenshot(path=os.path.join(SHOTS, n + ("-sombre" if dark else "-clair") + ".png"))
        await pg.emulate_media(color_scheme="light"); await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme()")
      async def upload(path, wait=600):
        await pg.locator("input[data-recup=file]").last.set_input_files(path); await pg.wait_for_timeout(wait)
      async def go_recup():
        await A("if (S.sheet) closeSheet(); S.imp = null; ACT.tab({ dataset: { v: 'profile' } })"); await pg.wait_for_timeout(250)
        await pg.locator("[data-act=recupGo]").first.scroll_into_view_if_needed(); await click("[data-act=recupGo]")
      WS = "Object.keys(Store.docs).filter(k => k.startsWith('w-') && Store.docs[k]).sort()"
      no_ia = lambda t: not re.search(r"\bIA\b", t)

      await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(500)
      await pg.evaluate("localStorage.clear()")
      await pg.add_init_script("window.addEventListener('load', () => { try { if (!sndCfg().voiceAsked) setSndKeys({ voiceAsked: true }); } catch (e) {} })")
      await pg.reload(); await pg.wait_for_timeout(500)

      # ===== 1. porte d'entrée : l'historique vide =====
      await A("ACT.tab({ dataset: { v: 'progress', sub: 'seances' } })"); await pg.wait_for_timeout(300)
      t = await app_txt()
      check("historique vide : carte « Retrouve tes records d'avant »", "Retrouve tes records d'avant" in t and "Récupérer mon historique" in t, t[:300])
      await shot("i0-historique-vide")
      await click("[data-act=recupGo]")
      check("la carte ouvre l'assistant (étape 1)", await J("S.tab") == "recup" and "D'où viennent tes séances ?" in await app_txt())
      await click("[data-act=recupBack]")
      check("« ‹ » ramène à l'historique", await J("[S.tab, S.progTab]") == ["progress", "seances"])
      # l'étape « Tu viens d'une autre appli ? » (prête pour le questionnaire du début)
      h = await J("recupEtapeHTML()")
      check("étape « Tu viens d'une autre appli ? » : 4 réponses", "Tu viens d'une autre appli ?" in h and h.count('data-act="recupEtape"') == 4, h[:200])
      await A("ACT.recupEtape({ dataset: { v: 'b' } })"); await pg.wait_for_timeout(250)
      check("« Oui, … » ouvre l'assistant avec le mode d'emploi de cette appli déplié", await J("[S.tab, S.imp.open]") == ["recup", "b"] and await pg.locator(".imphow ol li").count() == 3)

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
      await A("ACT.tab({ dataset: { v: 'profile' } })"); await pg.wait_for_timeout(250)
      t = await J("document.querySelector('[data-act=donSave]').closest('.card').innerText")
      check("Profil › Mes données : « Récupérer mon historique » à côté de Sauvegarder / Restaurer / Tableau pour Excel", all(x in t for x in ["Sauvegarder", "Restaurer", "Tableau pour Excel", "Récupérer mon historique"]), t)
      await go_recup()
      t = await app_txt()
      check("étape 1 : « D'où viennent tes séances ? » et 5 choix (2 applis, une autre, un tableau, captures)", "D'où viennent tes séances ?" in t and await pg.locator(".impsrcrow").count() == 5, t[:400])
      check("étape 1 : captures, PDF, notes, carnet marqué PRO ; tableaux gratuits", "Captures, PDF, notes, carnet" in t and "PRO" in t and "GRATUIT" in t)
      check("étape 1 : jamais le mot « IA »", no_ia(t), t)
      await shot("i1-etape1")
      await click("[data-act=recupSrc][data-v=a]")
      check("toucher une appli : son mode d'emploi en 3 lignes + « Choisir le fichier »", await pg.locator(".imphow ol li").count() == 3 and "Choisir le fichier" in await pg.inner_text(".imphow"))
      await shot("i1b-mode-emploi")
      await click("[data-act=recupSrc][data-v=p]")
      t = await app_txt()
      check("captures (Pro) : écran « Bientôt », rien de promis, pas le mot « IA »", "Bientôt" in t and "pas encore prête" in t and no_ia(t) and "à tout moment" not in t, t[:300])
      await shot("i1c-bientot")
      await click("[data-act=recupHome]")

      # ===== 4. fichier reconnu → étape 2 directe (aperçu sans écriture) =====
      p1 = os.path.join(EXD, "series-nom-exercice-virgule.csv")
      await upload(p1)
      t = await app_txt()
      check("fichier reconnu tout seul : l'étape 1 est sautée (« Voici ce qu'on a trouvé »)", await J("S.imp.step") == 2 and "Fichier reconnu" in t and "Voici ce qu'on a trouvé" in t, t[:200])
      check("aperçu : 3 séances, période (mars 2021), exercices / reconnus / à vérifier", "3 séances" in t and "mars 2021" in t and "reconnus" in t and "à vérifier" in t, t[:400])
      check("aperçu : unité lue avec un exemple concret et « C'était en lb ? »", "Poids lus en kg" in t and "C'était en lb ?" in t and "× " in t, t)
      check("aperçu : la valeur bizarre (squat 800 kg) est montrée, pas corrigée", "1 valeur bizarre" in t and "800" in t and "on ne corrige rien" in t, t)
      check("aperçu : « Rien n'est encore ajouté » et rien n'est écrit", "Rien n'est encore ajouté" in t and await J(WS) == w0 and await J("Store.docs.imports || null") is None)
      check("aperçu : pas le mot « IA »", no_ia(t))
      await shot("i2-apercu")
      await click("[data-act=recupFlip]")
      t = await app_txt()
      check("« C'était en lb ? » : poids relus en lb, avec la conversion en kg", "Poids lus en lb" in t and "C'était en kg ?" in t and "kg)" in t, t)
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
      i = await J("S.imp.plan.names.indexOf('Mon exo spécial')")
      await A("S.imp.map['Mon exo spécial'] = S.imp.map['Mon exo spécial']")  # rien
      await click("[data-act=recupAdd]", 400)
      check("« Ajouter » sans choix pour un exercice inconnu : on demande d'abord (rien d'inventé)", "Mon exo spécial" in await sheet_txt() and await J(WS) == w0, await sheet_txt())
      await shot("i3b-changer")
      await pg.fill("#impq", "tirage"); await pg.wait_for_timeout(250)
      check("la recherche de la feuille cherche dans tout le catalogue", "Tirage" in await pg.inner_text("#impres"))
      await click("#sheet [data-act=recupExNew]")
      check("« Créer « Mon exo spécial » » : choix du muscle", "Créer « Mon exo spécial »" in await sheet_txt() and "Jambes" in await sheet_txt())
      await click("#sheet [data-act=recupCreate][data-v=jambes]")
      check("la ligne devient « ＋ Créer le mien »", await J("S.imp.map['Mon exo spécial'].create") == {"grp": "jambes"})
      # changer une ligne reconnue : Running → choisi à la main
      j = await J("S.imp.plan.names.indexOf('Running')")
      await A(f"ACT.recupEx({{ dataset: {{ v: '{j}' }} }})"); await pg.wait_for_timeout(300)
      await pg.fill("#impq", "course tapis"); await pg.wait_for_timeout(250)
      rid = await J("document.querySelector('#impres [data-act=recupExPick]').dataset.v")
      await click("#impres [data-act=recupExPick]")
      check("toucher = changer : « Running » → l'exercice choisi", await J("S.imp.map['Running']") == {"id": rid, "sure": True}, rid)
      before_lp = await J("Math.max(0, ...exerciseHistory('leg_press', null, null, true).flatMap(h => h.sets.map(e1rm)))")
      await click("[data-act=recupAdd]", 600)
      if errs: print("ERREURS JS :", errs[:3])

      # ===== 6. ajouté : résultat, étiquette, records =====
      t = await app_txt()
      check("résultat : « 3 séances ajoutées », records retrouvés, courbes, « Annuler cet import (possible 30 jours) »", "3 séances ajoutées" in t and "retrouvé" in t and "Voir mes courbes" in t and "Annuler cet import (possible 30 jours)" in t, t)
      check("résultat : pas le mot « IA »", no_ia(t))
      await shot("i4-resultat")
      lot = await J("S.imp.done.id")
      new = await J(f"Object.keys(Store.docs).filter(k => Store.docs[k] && Store.docs[k].imp === '{lot}').map(k => Store.docs[k])")
      check("3 séances écrites, chacune marquée « importée » (imp = le lot)", len(new) == 3, len(new))
      now_docs = await J("Object.fromEntries(Object.keys(Store.docs).filter(k => k.startsWith('w-') && Store.docs[k]).map(k => [k, Store.docs[k]]))")
      check("rien d'écrasé : toutes les séances d'avant sont là, identiques", all(now_docs.get(k) == orig[k] for k in w0), [k for k in w0 if now_docs.get(k) != orig[k]][:3])
      legs = [w for w in new if w["name"] == "Legs"][0]
      sq = [e for e in legs["ex"] if e["id"] == "squat"][0]
      check("valeur bizarre laissée de côté : pas de squat à 800 kg", [s["w"] for s in sq["sets"]] == [100], sq)
      cx = await J("Object.values(customEx()).filter(x => x.name === 'Mon exo spécial')")
      check("« Créer le mien » : l'exercice perso existe (jambes) et porte ses séries", len(cx) == 1 and cx[0]["cat"] == "Jambes" and any(e["id"] == cx[0]["id"] for e in legs["ex"]), cx)
      push = [w for w in new if w["name"] == "Push A"][0]
      check("séance : début, durée (1 h 05), note, séries en kg avec RIR", push["end"] - push["start"] == 65 * 60000 and push["notes"].startswith("Séance du jeudi") and [(s["w"], s["r"], s.get("rir")) for s in push["ex"][0]["sets"]] == [(60, 10, None), (80, 8, 2), (80, 7, 1)], push["ex"][0])
      after_lp = await J("Math.max(0, ...exerciseHistory('leg_press', null, null, true).flatMap(h => h.sets.map(e1rm)))")
      check("record recalculé (presse : 150 × 10 compte dans le meilleur 1RM estimé)", abs(after_lp - max(before_lp, 150 * (1 + 10 / 30))) < 1e-9, (before_lp, after_lp))
      await click("[data-act=recupSeeHist]", 400)
      t = await app_txt()
      check("historique : étiquette « importée » sur les séances importées", t.count("importée") == 3 and "mars" in t.lower(), t.count("importée"))
      await shot("i5-historique-importee")
      wid = [k for k in await J(WS) if k not in w0][0]
      await A(f"openSheet(histSheet({json.dumps(wid)}))"); await pg.wait_for_timeout(250)
      check("la séance ouverte porte aussi l'étiquette", "importée" in await sheet_txt())
      await A("closeSheet()")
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
      check("fichier en lb : « Poids lus en lb (écrit dans le fichier) » + conversion", "Poids lus en lb" in t and "écrit dans le fichier" in t and "185 lb × 5 = 83,91 kg" in t, t)
      await click("[data-act=recupNext]"); await click("[data-act=recupAdd]", 500)
      lot2 = await J("S.imp.done.id")
      v = await J(f"Object.values(Store.docs).filter(w => w && w.imp === '{lot2}')[0].ex[0].sets[0].w")
      check("185 lb gardés en kg pleine précision (83,91459845 kg), jamais arrondis", v == 185 * LB, v)
      # doublons partiels : le fichier « point-virgule » contient une séance déjà là (même début à 20 s près)
      txt = ex("series-nom-exercice-pointvirgule.csv")
      await A(f"Store.set('w-' + new Date(2023, 6, 30, 16, 49, 48).getTime(), {{ name: 'Upper', start: new Date(2023, 6, 30, 16, 49, 48).getTime(), end: new Date(2023, 6, 30, 17, 30).getTime(), ex: [], warm: {{}}, notes: '' }})")
      await A(f"recupText({json.dumps(txt)}, 'export.csv')"); await pg.wait_for_timeout(300)
      t = await app_txt()
      check("une séance du fichier déjà là (début à 20 s près) : « 1 séance est déjà dans ton historique : on les laisse »", "1 séance est" in t and "on les laisse" in t and "1 séance" in t.split("Voici ce qu'on a trouvé")[1][:40], t[:400])

      # ===== 8. annuler un import =====
      await A("ACT.tab({ dataset: { v: 'profile' } })"); await pg.wait_for_timeout(250)
      t = await J("document.querySelector('[data-act=donSave]').closest('.card').innerText")
      check("Profil : le dernier import et « Annuler cet import »", "Import du" in t and "1 séance" in t and "Annuler cet import" in t, t)
      await shot("i7-profil-annuler")
      await click(".card [data-act=recupUndo]")
      check("annuler : une question claire avant de retirer", "Annuler cet import ?" in await sheet_txt() and "Tes autres séances ne bougent pas" in await sheet_txt())
      await shot("i7b-annuler")
      await click("#sheet [data-act=recupUndoOk]", 400)
      check("annulé : la séance du 2e import est retirée, le 1er import reste", await J(f"Object.values(Store.docs).filter(w => w && w.imp === '{lot2}').length") == 0 and await J(f"Object.values(Store.docs).filter(w => w && w.imp === '{lot}').length") == 3)
      await A(f"ACT.recupUndo({{ dataset: {{ v: '{lot}' }} }})"); await pg.wait_for_timeout(200); await click("#sheet [data-act=recupUndoOk]", 400)
      check("annulé (tout le lot d'un coup) : plus aucune séance importée", await J("Object.values(Store.docs).filter(w => w && w.imp).length") == 0)
      check("annulé : l'exercice créé par l'import est retiré (il ne sert plus)", await J(f"customEx()[{json.dumps(cx[0]['id'])}].deleted") is True)
      check("annulé : les séances d'avant sont toutes là", set(w0) <= set(await J(WS)))
      check("annulé : plus proposé dans le Profil", "Annuler cet import" not in await J("(ACT.tab({ dataset: { v: 'profile' } }), document.querySelector('[data-act=donSave]').closest('.card').innerText)"))

      # ===== 9. « Un tableau » : la personne choisit les colonnes ; ancien codage Windows =====
      raw = ex("tableau-libre.csv").encode("cp1252"); pt = os.path.join(TMP, "mon-tableau.csv"); open(pt, "wb").write(raw)
      await go_recup(); await click("[data-act=recupSrc][data-v=t]"); await upload(pt)
      t = await app_txt()
      check("un tableau : « Quelle colonne contient quoi ? », colonnes devinées", await J("S.imp.step") == "cols" and "Quelle colonne contient quoi ?" in t and await J("S.imp.cols") == {"date": 0, "exercice": 1, "nbs": 2, "reps": 3, "charge": 4, "note": 5}, await J("S.imp.cols"))
      check("ancien codage Windows : les accents sont justes (« Développé couché »)", "Développé couché" in await pg.inner_text(".impcols") or "Développé couché" in await J("S.imp.R._text"))
      await shot("i8-colonnes")
      await pg.select_option("select[data-k=date]", ""); await pg.wait_for_timeout(200)
      check("sans colonne de date : message clair et « Continuer » grisé", "Il faut au moins la date" in await app_txt() and await pg.locator("[data-act=recupColsOk]").is_disabled())
      await pg.select_option("select[data-k=date]", "0"); await pg.wait_for_timeout(200)
      await click("[data-act=recupColsOk]", 400)
      t = await app_txt()
      check("un tableau : 3 séances, 4 séries de 8 lues sur une ligne, exercices français reconnus", "3 séances" in t and await J("S.imp.plan.add[0].ex[0].sets.length") == 4 and await J("['Développé couché', 'Tractions', 'Squat'].map(n => S.imp.map[n].id)") == ["bench_press", "pull_up", "squat"], t[:300])

      # ===== 10. aller-retour : notre « Tableau pour Excel » → notre import =====
      await A("S.imp = null; ACT.tab({ dataset: { v: 'profile' } })"); await pg.wait_for_timeout(250)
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
      check("fichier illisible (PDF) : message clair, on reste à l'étape 1", await J("S.imp.step") == 1 and "On n'a pas pu lire ce fichier" in await app_txt())
      await A("recupText(JSON.stringify(DON.pack(Store.docs)), 'muscu-sauvegarde.json')"); await pg.wait_for_timeout(250)
      check("sauvegarde de l'app : renvoie vers « Restaurer »", "C'est une sauvegarde de l'app" in await app_txt() and "Restaurer" in await app_txt())
      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

asyncio.run(main())
print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)")
for x in RES["bad"]: print("  -", x)
sys.exit(1 if RES["bad"] else 0)
