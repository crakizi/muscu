# Décision 3 de la Séance (18/12) : sortir ses données. Profil › Mes données : « Sauvegarder » (un fichier de tout le compte),
# « Restaurer » (le fichier revient sans rien perdre : ce qui manque est ajouté ; ce qui est différent n'est remplacé qu'après une
# question claire) et « Tableau pour Excel » (séances et séries, repas du journal : CSV `;`, virgule décimale, UTF-8 avec BOM).
# L'ancien « Copier une sauvegarde » (texte) reste et se restaure pareil. Dans l'app iPhone, le fichier part au partage iOS
# (message « file » vers l'app) et « Choisir le fichier » ouvre le sélecteur de fichiers de l'iPhone (message « pickFile »).
# Lancer : cd dev && python3 build.py --local && PORT=8822 python3 testdonnees.py   (captures : SHOTS=<dossier>)
#          et l'app telle qu'en ligne : python3 build.py --pwa && PWA=1 PORT=8822 python3 testdonnees.py
import asyncio, csv, io, json, os, re, subprocess, sys, tempfile, time

D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8822")); SHOTS = os.environ.get("SHOTS", "")
PAGE = "dist/index.html" if os.environ.get("PWA") else "index.local.html"  # PWA=1 : l'app telle qu'en ligne (python3 build.py --pwa), stockage + synchro
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP = tempfile.mkdtemp(prefix="testdonnees-")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:400]})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

SEANCES_HEAD = ["Date", "Heure", "Séance", "Exercice", "N°", "Type", "Charge", "Unité", "Reps", "Durée (s)", "Distance (km)", "RIR", "Note de séance", "Début de la séance", "Fin de la séance"]  # 2 colonnes ajoutées le 23/12 (import, testimport.py)
REPAS_HEAD = ["Date", "Heure", "Repas", "Aliment", "Marque", "Quantité (g)", "Calories (kcal)", "Protéines (g)", "Glucides (g)", "Lipides (g)", "Fibres (g)"]

def fr(x, d):  # nombre attendu à la française, écrit ici à la main (pas recopié de l'app)
  from decimal import Decimal, ROUND_HALF_UP
  v = Decimal(repr(float(x))).quantize(Decimal(1).scaleb(-d), rounding=ROUND_HALF_UP)
  s = f"{v:f}"; s = s.rstrip("0").rstrip(".") if "." in s else s
  return s.replace(".", ",")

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
      async def sheet_txt(): return (await pg.inner_text("#sheet .sheet")) if await pg.locator("#sheet .sheet").count() else ""
      async def shot(n):
        if not SHOTS: return
        for dark in (False, True):
          await pg.emulate_media(color_scheme="dark" if dark else "light"); await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); applyTheme()"); await pg.wait_for_timeout(250)
          await pg.screenshot(path=os.path.join(SHOTS, n + ("-sombre" if dark else "-clair") + ".png"))
        await pg.emulate_media(color_scheme="light"); await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme()")
      async def profil():
        await A("if (S.sheet) closeSheet(); ACT.tab({ dataset: { v: 'profile' } })"); await pg.wait_for_timeout(300)
        await pg.locator("[data-act=donSave]").scroll_into_view_if_needed(); await pg.wait_for_timeout(150)
      async def download(sel):
        async with pg.expect_download() as dl: await pg.click(sel)
        d = await dl.value; path = os.path.join(TMP, d.suggested_filename); await d.save_as(path); return d.suggested_filename, path
      DOCS = "Object.fromEntries(Object.keys(Store.docs).filter(k => Store.docs[k] != null).sort().map(k => [k, Store.docs[k]]))"

      await pg.goto(f"http://127.0.0.1:{PORT}/{PAGE}"); await pg.wait_for_timeout(500)
      await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
      await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(700)
      await A("Store.set('settings', Object.assign({}, Store.get('settings', {}), { geminiKey: 'CLE-DE-TEST-123', model: 'm1' }))")
      orig = await J(DOCS)

      # ===== 1. la carte du Profil =====
      await profil()
      t = await J("document.querySelector('[data-act=donSave]').closest('.card').innerText")
      check("Profil : carte « Mes données » avec Sauvegarder, Restaurer, Tableau pour Excel", all(x in t for x in ["Mes données", "Sauvegarder", "Restaurer", "Tableau pour Excel"]), t)
      check("l'ancien « Copier une sauvegarde » (texte) est toujours là", await pg.locator("[data-act=exportData]").count() == 1)
      await shot("d1-profil-mes-donnees")

      # ===== 2. Sauvegarder → un fichier =====
      name, path = await download("[data-act=donSave]")
      raw = open(path, encoding="utf-8").read(); f = json.loads(raw)
      check("fichier « muscu-sauvegarde-AAAA-MM-JJ.json »", name.startswith("muscu-sauvegarde-") and name.endswith(".json"), name)
      check("le fichier dit ce qu'il est (app, type, version, date)", f.get("app") == "muscu" and f.get("type") == "sauvegarde" and f.get("v") == 1 and bool(f.get("date")), {k: f.get(k) for k in ("app", "type", "v", "date")})
      check("la clé IA n'est pas dans le fichier (secret)", "CLE-DE-TEST-123" not in raw and "geminiKey" not in json.dumps(f["docs"].get("settings", {})))
      sans_cle = json.loads(json.dumps(orig)); sans_cle["settings"].pop("geminiKey")
      check("le fichier contient tout le compte (séances, journal, profil, programme…)", f["docs"] == sans_cle, sorted(set(f["docs"]) ^ set(sans_cle))[:5])
      check("au moins 10 séances et 25 jours de journal dans l'exemple", sum(1 for k in f["docs"] if k.startswith("w-")) >= 10 and sum(1 for k in f["docs"] if k.startswith("d-")) >= 25, (sum(1 for k in f["docs"] if k.startswith("w-")), sum(1 for k in f["docs"] if k.startswith("d-"))))

      # ===== 3. Restaurer dans une app vide = identique =====
      await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(600)
      check("app vidée", await J("Store.ids('w-').length") == 0)
      await profil(); await click("[data-act=donRestore]")
      t = await sheet_txt()
      check("« Restaurer » : feuille avec « Choisir le fichier » et l'ancien collage de texte replié", "Choisir le fichier" in t and await pg.locator("#sheet details #impTxt").count() == 1, t)
      await shot("d2-restaurer")
      await pg.set_input_files("#sheet input[data-don=file]", path); await pg.wait_for_timeout(500)
      t = await sheet_txt(); nw = sum(1 for k in f["docs"] if k.startswith("w-"))
      check("le fichier lu : résumé de ce qui sera ajouté", "à ajouter" in t and f"{nw} séance" in t, t)
      await shot("d3-restaurer-resume")
      await click("#sheet [data-act=donAdd]", 500)
      got = await J(DOCS)
      check("sauvegarde → restaurer = identique (sauf la clé IA, jamais dans le fichier)", got == sans_cle, sorted(k for k in set(got) | set(sans_cle) if got.get(k) != sans_cle.get(k))[:5])
      if await J("!!Store.meta"):  # app en ligne (PWA=1) : marqué à envoyer au compte en ligne, comme Store.set
        check("restauré : marqué à synchroniser (envoyé au compte en ligne)", await J("Object.keys(Store.meta.dirty).filter(k => k.startsWith('w-')).length") == nw, (await J("Object.keys(Store.meta.dirty).filter(k => k.startsWith('w-')).length"), nw))
      check("restauré : enregistré sur l'appareil (hors ligne)", await J("Object.keys(JSON.parse(localStorage.getItem('muscu_v1'))).filter(k => k.startsWith('w-')).length") == nw)
      await pg.reload(); await pg.wait_for_timeout(600)
      check("après rechargement (hors ligne) : toujours là", await J(DOCS) == sans_cle)

      # ===== 4. Rien de perdu : fusion, et question claire avant de remplacer =====
      await A("Store.set('settings', Object.assign({}, Store.get('settings', {}), { geminiKey: 'CLE-ACTUELLE' }))")
      day = await J("Store.ids('d-').sort().slice(-3)[0]"); wid = await J("Store.ids('w-').sort()[0]")
      await A(f"const d = clone(Store.get('{day}')); d.entries.push(makeEntry({{ name: 'Pomme ajoutée après', per100: {{ kcal: 52, p: 0.3, c: 14, f: 0.2 }} }}, 150, 'Collation')); Store.set('{day}', d); Store.del('{wid}'); Store.set('w-9999999999999', {{ live: false, name: 'Nouvelle', start: Date.now(), end: Date.now(), ex: [], warm: {{}}, notes: '' }})")
      mine = await J(f"Store.get('{day}')")
      await profil(); await click("[data-act=donRestore]"); await pg.set_input_files("#sheet input[data-don=file]", path); await pg.wait_for_timeout(500)
      t = await sheet_txt()
      check("résumé : 1 à ajouter, 1 différent de ce que tu as", "1 séance" in t and "1 élément différent" in t, t)
      btns = await J("[...document.querySelectorAll('#sheet button')].map(b => b.textContent.trim())")
      check("choix par défaut : « Ajouter ce qui manque » ; « Remplacer aussi… » à part", any(x.startswith("Ajouter ce qui manque") for x in btns) and any(x.startswith("Remplacer aussi") for x in btns), btns)
      await shot("d4-fusion")
      await click("#sheet [data-act=donAdd]", 500)
      check("« Ajouter ce qui manque » : la séance supprimée revient", await J(f"!!Store.get('{wid}')"))
      check("… le jour modifié garde ma version (pomme gardée)", await J(f"Store.get('{day}')") == mine)
      check("… la séance faite après la sauvegarde reste", await J("!!Store.get('w-9999999999999')"))
      check("… la clé IA actuelle reste", await J("Store.get('settings').geminiKey") == "CLE-ACTUELLE")
      await profil(); await click("[data-act=donRestore]"); await pg.set_input_files("#sheet input[data-don=file]", path); await pg.wait_for_timeout(500)
      await click("#sheet [data-act=donAll]", 300)
      t = await sheet_txt()
      check("« Remplacer aussi » : question claire avant (ce qui sera perdu)", "Remplacer" in t and "perdu" in t and await J(f"Store.get('{day}')") == mine, t)
      await shot("d5-remplacer-confirmer")
      await click("#sheet [data-act=donAllOk]", 500)
      check("après confirmation : le jour reprend la version du fichier", await J(f"Store.get('{day}')") == f["docs"][day])
      check("… la séance faite après la sauvegarde reste quand même", await J("!!Store.get('w-9999999999999')"))
      check("… la clé IA actuelle reste quand même", await J("Store.get('settings').geminiKey") == "CLE-ACTUELLE")

      # ===== 5. Ancien texte « Copier une sauvegarde » : se restaure pareil =====
      old_txt = json.dumps(orig)
      await A("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(600)
      await profil(); await click("[data-act=donRestore]"); await A("document.querySelector('#sheet details').open = true")
      await pg.fill("#impTxt", old_txt); await click("#sheet [data-act=importGo]", 400)
      t = await sheet_txt()
      check("texte collé (ancien format) : même résumé avant d'ajouter", "à ajouter" in t, t)
      await click("#sheet [data-act=donAdd]", 500)
      orig = json.loads(old_txt); [orig["settings"].pop(k) for k in list(orig["settings"]) if re.search("key$|token|secret|^spotify", k, re.I)]
      check("ancien texte : tout revient, sauf les clés (24/12 : un fichier piégé pouvait mettre la sienne), et c'est dit", await J(DOCS) == orig and "ne sont pas reprises" in t, t)
      await profil(); await click("[data-act=donRestore]"); await A("document.querySelector('#sheet details').open = true")
      await pg.fill("#impTxt", "pas du json"); await click("#sheet [data-act=importGo]", 400)
      check("texte qui n'est pas une sauvegarde : message clair, rien de changé", "pas une sauvegarde" in (await J("(document.querySelector('.toast') || {}).textContent || ''")) and await J(DOCS) == orig)
      bad = os.path.join(TMP, "autre.json"); open(bad, "w").write('{"hello": 1}')
      await profil(); await click("[data-act=donRestore]"); await pg.set_input_files("#sheet input[data-don=file]", bad); await pg.wait_for_timeout(500)
      check("fichier qui n'est pas une sauvegarde : message clair, rien de changé", "pas une sauvegarde" in (await J("(document.querySelector('.toast') || {}).textContent || ''")) and await J(DOCS) == orig)

      # ===== 6. Tableau pour Excel =====
      await profil(); await click("[data-act=donCsv]")
      t = await sheet_txt()
      check("« Tableau pour Excel » : deux choix (séances et séries, repas du journal)", "Séances et séries" in t and "Repas du journal" in t, t)
      await shot("d6-tableau-excel")
      name, path = await download("#sheet [data-act=donCsvGo][data-v=seances]")
      by = open(path, "rb").read()
      check("séances : fichier « muscu-seances-….csv », UTF-8 avec BOM", name.startswith("muscu-seances-") and name.endswith(".csv") and by[:3] == b"\xef\xbb\xbf", (name, by[:3]))
      rows = list(csv.reader(io.StringIO(by.decode("utf-8-sig")), delimiter=";"))
      check("séances : en-tête attendu, séparateur « ; »", rows[0] == SEANCES_HEAD, rows[0])
      W = sorted([v for k, v in orig.items() if k.startswith("w-") and not v.get("live")], key=lambda w: w["start"])
      n = sum(len(e.get("sets", [])) for w in W for e in w["ex"])
      check("séances : une ligne par série notée", len(rows) - 1 == n, (len(rows) - 1, n))
      check("séances : chaque ligne a toutes les colonnes", all(len(r) == len(SEANCES_HEAD) for r in rows))
      w0 = W[0]; s0 = w0["ex"][0]["sets"][0]; r1 = rows[1]
      import datetime
      d0 = datetime.datetime.fromtimestamp(w0["start"] / 1000)
      check("séances : 1re ligne = 1re série de la 1re séance (date française, nom, charge, unité, reps)",
        r1[0] == d0.strftime("%d/%m/%Y") and r1[2] == w0["name"] and r1[6] == fr(s0["w"], 2) and r1[7] == "kg" and r1[8] == str(s0["r"]), r1)
      check("séances : échauffement écrit en clair", any(r[5] == "Échauffement" for r in rows[1:]) and any(r[5] == "Normale" for r in rows[1:]))
      charges = [r[6] for r in rows[1:] if r[6]]
      check("séances : virgule décimale, jamais de point (ex. 102,5)", all("." not in c for c in charges) and any("," in c for c in charges), [c for c in charges if "," in c][:3])
      check("séances : nom de l'exercice lisible (pas l'identifiant)", any(r[3] == "Squat" or r[3].startswith("Squat") for r in rows[1:]), sorted({r[3] for r in rows[1:]})[:6])
      await profil(); await click("[data-act=donCsv]")
      name, path = await download("#sheet [data-act=donCsvGo][data-v=repas]")
      by = open(path, "rb").read(); rows = list(csv.reader(io.StringIO(by.decode("utf-8-sig")), delimiter=";"))
      E = [(k, e) for k, v in sorted(orig.items()) if k.startswith("d-") for e in v.get("entries", [])]
      check("repas : « muscu-repas-….csv », BOM, en-tête attendu", name.startswith("muscu-repas-") and by[:3] == b"\xef\xbb\xbf" and rows[0] == REPAS_HEAD, rows[0])
      check("repas : une ligne par aliment noté", len(rows) - 1 == len(E), (len(rows) - 1, len(E)))
      k0, e0 = E[0]; r1 = rows[1]
      check("repas : 1re ligne (date, repas, aliment, grammes, kcal, protéines à la française)",
        r1[0] == datetime.date.fromisoformat(k0[2:]).strftime("%d/%m/%Y") and r1[2] == e0["meal"] and r1[3] == e0["name"] and r1[5] == fr(e0["g"], 1) and r1[6] == fr(e0["n"]["kcal"], 0) and r1[7] == fr(e0["n"]["p"], 1), (r1, e0["g"], e0["n"]))

      # ===== 7. Dans l'app iPhone : partage iOS et sélecteur de fichiers (messages vers l'app) =====
      await A("window.MUSCU_EXPO = true; window.MUSCU_FILES = true; window.__msgs = []; window.ReactNativeWebView = { postMessage: m => window.__msgs.push(JSON.parse(m)) }")
      await profil(); await click("[data-act=donSave]")
      m = await J("window.__msgs.filter(x => x.type === 'file')")
      ok = len(m) == 1 and m[0]["name"].endswith(".json") and m[0]["mime"] == "application/json" and json.loads(m[0]["text"])["docs"] == sans_cle
      check("iPhone : « Sauvegarder » envoie le fichier à l'app (partage iOS)", ok, m[0]["name"] if m else m)
      await click("[data-act=donCsv]"); await click("#sheet [data-act=donCsvGo][data-v=seances]")
      m = await J("window.__msgs.filter(x => x.type === 'file').slice(-1)[0]")
      check("iPhone : le tableau aussi (CSV avec BOM)", m and m["name"].endswith(".csv") and m["mime"].startswith("text/csv") and m["text"].startswith("\ufeffDate;"), m and m["name"])
      await profil(); await click("[data-act=donRestore]")
      check("iPhone : « Choisir le fichier » est un bouton (sélecteur de l'iPhone), pas un champ du web", await pg.locator("#sheet [data-act=donPick]").count() == 1 and await pg.locator("#sheet input[data-don=file]").count() == 0)
      await click("#sheet [data-act=donPick]")
      check("iPhone : le bouton demande le sélecteur à l'app", await J("window.__msgs.some(x => x.type === 'pickFile')"))
      await A(f"donRestoreText({json.dumps(json.dumps(f))})"); await pg.wait_for_timeout(300)
      check("iPhone : le texte du fichier choisi ouvre le même résumé", "Tout est déjà dans l'app" in await sheet_txt() or "à ajouter" in await sheet_txt() or "différent" in await sheet_txt(), await sheet_txt())
      check("aucune erreur JavaScript", not errs, errs[:3])
      try: await asyncio.wait_for(b.close(), 15) # Chrome ne finit pas toujours de se fermer (rapport de plantage) : sans effet sur le résultat
      except Exception: # Playwright attendrait encore Chrome en sortant : bilan, puis on quitte
        srv.terminate(); print("(Chrome ne s'est pas fermé tout seul : sans effet sur le résultat)")
        print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)", *[f"  - {x}" for x in RES["bad"]], sep="\n", flush=True); os._exit(1 if RES["bad"] else 0)
  finally: srv.terminate()

asyncio.run(main())
print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)")
for x in RES["bad"]: print("  -", x)
sys.exit(1 if RES["bad"] else 0)
