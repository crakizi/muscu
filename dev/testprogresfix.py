# Bloc 3, livraison A (03/12) : défauts confirmés par la relecture indépendante (4 relecteurs + contre-vérification).
# Chaque vérification reproduit un défaut (elle échouait avant la correction).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testprogresfix.py
import asyncio, json, os, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8837"))
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# séances à J-n (heure 18 h) ; live = séance en cours (commencée il y a 10 min) ; sets = [w, r] ou [w, r, wu]
SEED = """(spec => { Store.ids('w-').forEach(k => Store.del(k)); const ids = [];
  spec.forEach(([o, ex, live], n) => { const d = new Date(); d.setDate(d.getDate() - o); d.setHours(18, 0, n, 0); const s = live ? Date.now() - 600e3 : d.getTime();
    Store.set('w-' + s, { name: 'T' + n, start: s, end: live ? undefined : s + 3600e3, live: !!live,
      ex: ex.map(([id, sets]) => ({ id, sets: sets.map(([w, r, wu]) => ({ w, r, rir: null, wu: !!wu, t: s })) })) }); ids.push('w-' + s); });
  render(); return ids; })"""
# contraste WCAG entre deux couleurs CSS (calculé par le navigateur)
CONTRAST = """(() => { const rgb = c => { const x = document.createElement('i'); x.style.color = c; document.body.appendChild(x); const v = getComputedStyle(x).color.match(/[\\d.]+/g).slice(0, 3).map(Number); x.remove(); return v; };
  const L = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const v = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  return [Math.round(cr(v('--vol-hi'), v('--vol-mid')) * 100) / 100, Math.round(cr(v('--vol-mid'), v('--vol-lo')) * 100) / 100]; })()"""

def source_part(): # iPhone : l'écran Séance natif suit la même règle pour « Nouveau record »
  B = open(os.path.join(D, "..", "mobile", "src", "data", "bridge.ts"), encoding="utf-8").read()
  C = open(os.path.join(D, "..", "mobile", "src", "screens", "seance", "exercise-card.tsx"), encoding="utf-8").read()
  check("iPhone : record de la séance calculé avec les séries des records (échauffement selon le réglage)", "exerciseHistory(e.id, lw._id, undefined, true)" in B and "typeof statSets === 'function'" in B)
  I = open(os.path.join(D, "..", "mobile", "src", "screens", "seance", "index.tsx"), encoding="utf-8").read()
  check("iPhone : « Nouveau record » = règle de Progrès (liveRecordKind : égalité exclue, séries de la séance comprises, échauffement selon le réglage ; cas communs testés dans measure.test.ts)", "liveRecordKind(v, wu, ex, mt)" in C and "recordLabel(rk, v)" in C)
  check("iPhone : pas de séance d'avant → prior null (jamais de record la 1re fois) ; maxima d'avant par recPrior (record-inject.ts, testé) ; réglage « Échauffement dans les stats » transmis", "var prior = null, dayOther = []" in B and "prior = recPrior(pool)" in B and "prior: prior, dayOther: dayOther" in B and "wuStats:" in B and "recordKindLive(v, ex.prior" in open(os.path.join(D, "..", "mobile", "src", "data", "measure.ts"), encoding="utf-8").read())
  # 06/12 (séance façon Hevy) : le message « 🏆 Nouveau record : charge max ! » est remplacé par le bandeau doré, qui dit toujours le record battu
  check("iPhone : le bandeau du record dit le record battu (« 🏆 Nouveau record ! » + nom · type en clair, ex. charge max)", "label: recordLabel(rk, full)" in I and "🏆 Nouveau record !" in I and "· {banner.label}" in I)

async def main():
  source_part()
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-gl=swiftshader", "--ignore-gpu-blocklist"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:200]}"
      async def seed(spec): return await J(f"({SEED})({json.dumps(spec)})")
      async def sub(v, wait=450): await pg.evaluate(f"document.activeElement && document.activeElement.blur && document.activeElement.blur(); S.tab = 'progress'; S.progTab = 'exos'; S.sheet = null; S.progSub = {json.dumps(v)}; S.pgQ = ''; S.pgOld = true; /* livraison B : l'ancienne liste est repliée en bas de Records */ render(); window.scrollTo(0, 0)"); await pg.wait_for_timeout(wait)
      base = f"http://localhost:{PORT}/index.local.html"
      await pg.goto(base); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)

      # ===== 1) « Mes exercices » : poids × reps noté à 0 kg → la meilleure série (le plus de reps), pas la 1re =====
      await seed([[9, [["leg_ext", [[0, 8]]]]], [6, [["leg_ext", [[0, 20], [0, 25]]]]], [3, [["leg_ext", [[0, 22]]]]]])
      v = await J("(() => { const x = myExercises().find(x => x.id === 'leg_ext'); return x ? [x.mt, pgVal(x)] : null; })()")
      check("0 kg × reps : Mes exercices montre la meilleure série (25 reps), pas la 1re (8)", isinstance(v, list) and v[0] == "wr" and "25" in v[1], v)

      # ===== 2) toast « Nouveau record » en séance = même règle que les records (égalité, échauffement dans les stats) =====
      async def log_live(past, w, r, wu_stats=False):
        await J(f"profile() && Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}) || {{}}, {{ wuStats: {str(wu_stats).lower()} }}))")
        await seed([[3, [["squat", past]]], [0, [["squat", []]], True]])
        await pg.evaluate("S.tab = 'workout'; S.sheet = null; render()"); await pg.wait_for_timeout(300)
        return await J(f"""(() => {{ window.__toasts = []; const old = window.toast; window.toast = m => {{ window.__toasts.push(m); }};
          const put = (k, val) => {{ let el = document.querySelector('input[data-input=draft][data-i="0"][data-k="' + k + '"]');
            if (!el) {{ el = document.createElement('input'); el.dataset.input = 'draft'; el.dataset.i = '0'; el.dataset.k = k; el.type = 'hidden'; document.body.appendChild(el); }} el.value = val; }};
          put('w', '{w}'); put('r', '{r}'); try {{ ACT.logSet({{ dataset: {{ i: '0' }} }}); }} finally {{ window.toast = old; }}
          return [window.__toasts, liveWorkout().ex[0].sets.length]; }})()""")
      # maquette corrigée du 03/12 au soir : le message suit les nouveaux records (choix de Vuthy) et dit lequel
      rec = lambda t: [m for m in t[0] if "record" in m] if isinstance(t, list) else t
      t = await log_live([[70, 10]], 80, 5)
      check("toast : 80×5 après 70×10 → « 🏆 Nouveau record : charge max ! » (plus lourd, même 1RM estimé)", isinstance(t, list) and t[1] == 1 and rec(t) == ["🏆 Nouveau record : charge max !"], t)
      t = await log_live([[70, 10]], 82.5, 5)
      check("toast : 82,5×5 après 70×10 → « Nouveau record : charge max »", rec(t) == ["🏆 Nouveau record : charge max !"], t)
      t = await log_live([[70, 10]], 60, 12)
      check("toast : 60×12 après 70×10 → « Nouveau record : reps max » (toutes charges confondues)", rec(t) == ["🏆 Nouveau record : reps max !"], t)
      t = await log_live([[70, 10], [60, 12]], 70, 11)
      check("toast : 70×11 après 70×10 et 60×12 → « Nouveau record : volume max (série) »", rec(t) == ["🏆 Nouveau record : volume max (série) !"], t)
      t = await log_live([[100, 5]], 110, 1)
      check("toast : 110×1 après 100×5 → « Nouveau record : 1 rep (vrai 1RM) »", rec(t) == ["🏆 Nouveau record : 1 rep (vrai 1RM) !"], t)
      t = await log_live([[70, 10]], 70, 9)
      check("toast : 70×9 après 70×10 → pas de record", isinstance(t, list) and t[1] == 1 and rec(t) == [], t)
      t = await log_live([[100, 5, True], [90, 5]], 95, 5, True)
      check("toast avec « Échauffement dans les stats » : 95×5 après un échauffement à 100×5 → pas de record", isinstance(t, list) and t[1] == 1 and not any("record" in m for m in t[0]), t)
      await J("Store.set('profile', Object.assign({}, Store.get('profile', {}) || {}, { wuStats: false }))")

      # ===== 3) « Tous les records › » et la courbe de « Tous mes exercices › » : séance en cours exclue (comme les cartes et la fiche) =====
      await seed([[5, [["squat", [[100, 5]]]]], [2, [["squat", [[105, 5]]]]], [0, [["squat", [[200, 5]]], ["lat_raise_db", [[20, 10]]]], True]])
      await sub("records"); t = await pg.inner_text("#app")
      check("Tous les records : le squat montre 105 kg × 5 (pas la série de la séance en cours)", "105 kg × 5" in t and "200 kg" not in t, t[:300])
      check("Tous les records : un exercice fait seulement dans la séance en cours n'y est pas", await pg.locator("#app [data-act=pgEx][data-v=lat_raise_db]").count() == 0)
      await sub("exos", 700)
      opts = await J("[...document.querySelectorAll('select[data-act=progEx] option')].map(o => o.value)")
      check("Tous mes exercices : le menu de la courbe ignore la séance en cours", opts == ["squat"], opts)
      cd = await J("(() => { const c = charts.find(c => c.canvas && c.canvas.id === 'chE'); return c ? c.data.datasets.map(d => d.data) : null; })()")
      check("Tous mes exercices : la courbe ignore la séance en cours (charge max 100 → 105)", isinstance(cd, list) and len(cd) == 2 and cd[1] == [100, 105], cd)

      # ===== 4) glisser dans un sous-écran de Progrès =====
      await sub("records")
      await pg.evaluate("swipeGo(-1)"); await pg.wait_for_timeout(450)
      st = await J("[S.tab, S.progSub, document.querySelectorAll('#app .pptabs').length]")
      check("glisser vers la droite (geste retour) dans un sous-écran → écran principal de Progrès, pas Séance", st == ["progress", None, 1], st)
      await sub("records")
      # rangement du 31/12 : Progrès n'est plus un onglet, le doigt ne peut plus en sortir vers un autre onglet ; seul « ‹ » (ou le geste retour) agit
      check("Progrès : glisser ne change plus d'onglet", await J("!SWIPE_TABS.includes('progress') && !SWIPE_TABS.includes('profile')"))
      await pg.evaluate("raBack()"); await pg.wait_for_timeout(450)
      st = await J("[S.tab, S.progSub, document.querySelectorAll('#app .pptabs').length]")
      check("geste retour dans un sous-écran → écran principal (avec les onglets), pas le sous-écran", st == ["progress", None, 1], st)

      # ===== 5) clavier : Entrée / Espace sur une ligne ouvre la fiche ; lignes de « Tous les records » atteignables =====
      await seed([[5, [["squat", [[100, 5]]]]], [2, [["squat", [[105, 5]]]]]])
      await sub(None)
      await pg.focus("#app .ppxrow"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(400)
      check("Entrée sur une ligne de Force → la page de l'exercice (lot B, 31/12)", await J("S.progSub") == "ex")
      await sub(None)
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      await pg.focus("#app .pprec"); await pg.keyboard.press(" "); await pg.wait_for_timeout(400)
      check("Espace sur « Mes records » → l'écran Records (lot B, 31/12)", await J("S.progSub") == "records")
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)
      await sub("records")
      kb = await J("[...document.querySelectorAll('#app [data-act=pgEx]')].map(e => [e.tabIndex, e.getAttribute('role')])")
      check("Tous les records : chaque ligne est atteignable au clavier (tabindex 0, role button)", isinstance(kb, list) and kb and all(x == [0, "button"] for x in kb), kb)
      await pg.focus("#app [data-act=pgEx]"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(400)
      check("Entrée sur une ligne de Tous les records → la page de l'exercice (lot B, 31/12)", await J("S.progSub") == "ex")
      await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200)

      # ===== 6) menu « Progression par exercice » : la courbe change tout de suite (même si le menu garde le focus) =====
      await seed([[6, [["squat", [[100, 5]]], ["rdl", [[80, 8]]]]], [2, [["squat", [[105, 5]]], ["rdl", [[85, 8]]]]]])
      await sub("exos", 700)
      await pg.focus("select[data-act=progEx]"); await pg.select_option("select[data-act=progEx]", "rdl"); await pg.wait_for_timeout(450)
      cd = await J("(() => { const c = charts.find(c => c.canvas && c.canvas.isConnected && c.canvas.id === 'chE'); return [S.progEx, c ? c.data.datasets[1].data : null]; })()")
      check("changer d'exercice dans le menu → la courbe montre cet exercice (roumain 80 → 85)", cd == ["rdl", [80, 85]], cd)

      # ===== 7) Détail › « Séries par muscle » : pas de rouge, mêmes couleurs que le corps =====
      await seed([[0, [["squat", [[100, 5], [100, 5]]]]]])
      await sub("semaine", 500)
      # livraison D : une barre par grand groupe travaillé (.pgvbar) à la place de l'ancien tableau de 18 groupes
      bars = await J("[...document.querySelectorAll('#app .pgvbar i')].map(i => i.getAttribute('style'))")
      check("Détail : barres aux couleurs du corps (--vol-hi / --vol-mid), jamais --red / --org", isinstance(bars, list) and len(bars) >= 1 and all("--vol-" in s for s in bars) and not any(("--red" in s or "--org" in s or "--grn" in s) for s in bars), bars[:3] if isinstance(bars, list) else bars)

      # ===== 8) contraste des 3 niveaux du corps (≥ 3:1 entre voisins, clair et sombre) =====
      c1 = await J(CONTRAST)
      await pg.evaluate("document.documentElement.classList.add('dark')"); await pg.wait_for_timeout(100)
      c2 = await J(CONTRAST)
      await pg.evaluate("document.documentElement.classList.remove('dark')")
      check("contraste clair : beaucoup / un peu ≥ 3 et un peu / rien ≥ 3", isinstance(c1, list) and c1[0] >= 3 and c1[1] >= 3, c1)
      check("contraste sombre : beaucoup / un peu ≥ 3 et un peu / rien ≥ 3", isinstance(c2, list) and c2[0] >= 3 and c2[1] >= 3, c2)

      # ===== 9) contre-vérification des corrections (03/12) =====
      # a) « Nouveau record » : un seul message par record dans la séance ; avant = 0 kg ; échauffement avec le réglage ; 1re fois
      async def log_seq(past, seq, wu_stats=False, ex="squat"):
        await J(f"Store.set('profile', Object.assign({{}}, Store.get('profile', {{}}) || {{}}, {{ wuStats: {str(wu_stats).lower()} }}))")
        await seed(([[3, [[ex, past]]]] if past else []) + [[0, [[ex, []]], True]])
        await pg.evaluate("S.tab = 'workout'; S.sheet = null; S.draft = {}; render()"); await pg.wait_for_timeout(300)
        return await J(f"""(() => {{ const out = [], old = window.toast; window.toast = m => {{ window.__t.push(m); }};
          const put = (k, val) => {{ let el = document.querySelector('input[data-input=draft][data-i="0"][data-k="' + k + '"]');
            if (!el) {{ el = document.createElement('input'); el.dataset.input = 'draft'; el.dataset.i = '0'; el.dataset.k = k; el.type = 'hidden'; document.body.appendChild(el); }} el.value = val; }};
          try {{ {json.dumps(seq)}.forEach(([w, r, wu]) => {{ window.__t = []; S.draft[0] = Object.assign(S.draft[0] || {{}}, {{ wu: !!wu }});
            put('w', String(w)); put('r', String(r)); ACT.logSet({{ dataset: {{ i: '0' }} }}); out.push(window.__t.some(m => m.includes('record'))); }}); }}
          finally {{ window.toast = old; }} return out; }})()""")
      t = await log_seq([[100, 5]], [[105, 5], [102.5, 5], [105, 5], [110, 5]])
      check("toast : 105×5, 102,5×5, 105×5 puis 110×5 après 100×5 → « Nouveau record » seulement à la 1re et à la dernière", t == [True, False, False, True], t)
      t = await log_seq(None, [[100, 5], [105, 5]])
      check("toast : 1re fois sur l'exercice → jamais de « Nouveau record », même en montant", t == [False, False], t)
      t = await log_seq([[0, 10]], [[10, 5]], ex="leg_ext")
      check("toast : avant seulement à 0 kg, puis 10 kg × 5 → « Nouveau record » (comme Progrès)", t == [True], t)
      t = await log_seq([[100, 5]], [[120, 5, True]], wu_stats=True)
      check("toast avec « Échauffement dans les stats » : échauffement à 120×5 après 100×5 → « Nouveau record » (comme Progrès)", t == [True], t)
      t = await log_seq([[100, 5]], [[120, 5, True]])
      check("toast sans le réglage : échauffement à 120×5 → pas de record", t == [False], t)
      # relecture du 03/12 au soir : 1re séance chronométrée d'un gainage noté autrefois en reps → pas de message (l'écran Records n'en garde aucun)
      await seed([[3, [["f_Plank", [[0, 30]]]]], [0, [["f_Plank", []]], True]])
      await pg.evaluate("S.tab = 'workout'; S.sheet = null; S.draft = {}; render()"); await pg.wait_for_timeout(300)
      t = await J("""(() => { const out = [], old = window.toast; window.toast = m => { window.__t.push(m); };
        try { [45, 60].forEach(sec => { window.__t = []; S.draft[0] = Object.assign(S.draft[0] || {}, { wu: false });
          ACT.logSet({ dataset: { i: '0', sec: String(sec) } }); out.push(window.__t.some(m => m.includes('record'))); }); }
        finally { window.toast = old; } return [out, recordLog(pgDone()).ev.filter(e => e.exId === 'f_Plank').length, liveWorkout().ex[0].sets.map(s => s.sec)]; })()""")
      check("toast : gainage noté autrefois en reps, 1re séance chronométrée 45 s puis 60 s → pas de « Nouveau record » (comme l'écran Records)", isinstance(t, list) and t[0] == [False, False] and t[2] == [45, 60], t)
      await J("Store.set('profile', Object.assign({}, Store.get('profile', {}) || {}, { wuStats: false }))")

      # b) exercice noté à 0 kg : « Tous les records » et la fiche montrent la même série que « Mes exercices » (le plus de reps)
      await seed([[9, [["leg_ext", [[0, 8]]]]], [6, [["leg_ext", [[0, 20], [0, 25]]]]], [3, [["leg_ext", [[0, 22]]]]]])
      await sub("records"); t = await pg.inner_text("#app")
      check("0 kg × reps : Tous les records montre 0 kg × 25 (comme Mes exercices)", "0 kg × 25" in t and "× 22" not in t, t[:300])
      v = await J("(exHistInfo('leg_ext').best || {}).r")
      check("0 kg × reps : la fiche (Historique) montre aussi 25 reps", v == 25, v)

      # c) glisser « retour » pendant la recherche de « Tous mes exercices » (clavier ouvert) → écran principal tout de suite
      await seed([[5, [["squat", [[100, 5]]]]], [2, [["squat", [[105, 5]]]]]])
      await sub("exos", 600)
      await pg.focus("input.pgq"); await pg.keyboard.type("squ"); await pg.wait_for_timeout(200)
      await pg.evaluate("swipeGo(-1)"); await pg.wait_for_timeout(500)
      st = await J("[S.tab, S.progSub, document.querySelectorAll('#app .pptabs').length, !!document.querySelector('#app .pghd')]")
      check("glisser retour avec le clavier ouvert dans la recherche → écran principal de Progrès tout de suite", st == ["progress", None, 1, False], st)

      check("aucune erreur JavaScript", not errs, errs[:3])
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']}/{RES['ok'] + len(RES['bad'])} vérifications OK")
  if RES["bad"]: print("ÉCHECS :", RES["bad"])

asyncio.run(main())
