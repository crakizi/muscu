# Minuteur effort / repos (24/12) : règles (dev/src/minuteurrules.js) et écrans (dev/src/minuteur.js).
# Partie module : dans Node, mêmes cas que l'app iPhone (mobile/src/data/minuteur.cases.json).
# Partie écran : l'app web (Playwright, heure simulée), après build.py --local.
# Lancer depuis dev/ : python3 testminuteur.py [module] [ecran]   (sans argument : tout)
# Captures (390 × 844, 375 × 667, clair et sombre) : SHOTS=/chemin/ python3 testminuteur.py (aucune sans SHOTS)
import asyncio, json, os, socket, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__)); SH = os.environ.get("SHOTS", ""); SH = SH and SH.rstrip("/") + "/"
if SH: os.makedirs(SH, exist_ok=True)
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
CASES = os.path.join(D, "..", "mobile", "src", "data", "minuteur.cases.json")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" and not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
def has(t, L): return all(x in t for x in L)
def free_port():
  s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p

def module_part():
  js = open(os.path.join(D, "src", "minuteurrules.js"), encoding="utf-8").read() + "\nconst C = " + open(CASES, encoding="utf-8").read() + """;
const T0 = 1800000000000, ms = s => T0 + Math.round(s * 1000), cfg = k => MN.clean(C.cfg[k]), out = [];
const ok = (n, a, b) => out.push([n, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a) + " / attendu " + JSON.stringify(b)]);
const play = (c, ops) => { let r = MN.start(cfg(c), T0), t = 0; for (const [op, at] of ops) { t = at; if (op === "many") for (let x = 0; x <= at; x += 0.2) r = MN.advance(r, ms(x)).run;
  r = op === "pause" ? MN.pause(r, ms(at)) : op === "go" ? MN.resume(r, ms(at)) : op === "skip" ? MN.skip(r, ms(at)) : op === "end" ? MN.finish(r, ms(at)) : MN.advance(r, ms(at)).run; } return { r, t }; };
const pick = (o, k) => Object.fromEntries(k.map(x => [x, x === "frac" ? Math.round(o[x] * 1e4) / 1e4 : o[x]]));
C.clean.forEach(c => ok("réglage : " + c.why, MN.clean(c.in), c.got));
C.total.forEach(c => { const k = MN.clean({ sport: c.sport }), s = MN.totalSec(k); ok("tout prêt : " + c.sport, [s, MN.durTxt(s), MN.kcalTxt(MN.kcalOf(c.sport, 70, s))], [c.sec, c.txt, "≈ " + c.kcal + " kcal"]); });
C.runs.forEach(c => { const { r, t } = play(c.cfg, c.ops); if (c.view) ok("chrono : " + c.why, pick(MN.view(r, ms(t)), Object.keys(c.view)), c.view); if ("over" in c) ok("fin : " + c.why, r.over, ms(c.over));
  if ("act" in c) { const a = MN.actOf(r, 70); ok("noté : " + c.why, a && c.act ? pick(a, Object.keys(c.act)) : a, c.act); } });
C.passed.forEach(c => ok("étapes passées : " + c.why, MN.advance(play(c.cfg, c.ops).r, ms(c.at)).passed, c.got));
C.next.forEach(c => { const k = cfg(c.cfg), s = MN.stepsOf(k)[c.i]; ok("sous le chiffre : " + c.why, [MN.nextOf(k, c.i), s.k === "work" ? MN.exAt(k, s.lap) : ""], [c.got, c.ex]); });
ok("phrases de la voix", C.say.map(c => MN.sayOf(cfg(c.cfg), c.i)), C.say.map(c => c.got));
C.voice.forEach(c => ok("voix : " + c.why, MN.voiceOn(c.a[4], c.a[1], c.a[2], c.a[3], c.a[0]), c.got));
C.beep.forEach(c => ok("bips : " + c.why, MN.beepAt(...c.a), c.got));
C.kcal.forEach(c => ok("calories : " + c.why, MN.kcalOf(...c.a), c.got));
ok("− et +", C.nudge.map(c => MN.nudge(c[0], c[1], c[2])), C.nudge.map(c => c[3])); ok("temps tapé", C.parse.map(c => MN.parse(c[0])), C.parse.map(c => c[1]));
ok("textes", [C.val.map(c => MN.valTxt(c[0])), C.clock.map(c => MN.clock(c[0]))], [C.val.map(c => c[1]), C.clock.map(c => c[1])]);
console.log(JSON.stringify(out));"""
  r = subprocess.run([NODE, "-e", js], capture_output=True, text=True)
  if r.returncode: check("minuteurrules.js se charge dans Node", False, r.stderr[-600:]); return
  for n, k, i in json.loads(r.stdout): check(n, k, i)

SPY = """window.__log = []; const L = (k, v) => __log.push([k, v]);
sndPlay = n => L('son', n); sndSay = t => L('voix', t); navigator.vibrate = p => { L('vib', JSON.stringify(p)); return true; }; speechSynthesis.cancel = () => L('coupe', 1);"""

async def ecran_part():
  from playwright.async_api import async_playwright
  port = free_port(); srv = subprocess.Popen(["python3", "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      cx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg = await cx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x): return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
      async def A(x): await pg.evaluate(f"(() => {{ {x} }})()")
      async def click(sel): await pg.click(sel); await pg.clock.run_for(60)
      async def shot(n):
        if SH: await A("document.querySelectorAll('.toast').forEach(x => x.remove()); if (window.MNS && MNS.v === 'run') mnDraw()"); await pg.screenshot(path=SH + n + ".png")
      async def adv(s): await pg.clock.run_for(int(s * 1000))
      async def txt(sel): return " ".join((await pg.inner_text(sel)).split()) if await pg.locator(sel).count() else ""
      async def log(clear=True):
        r = await J("window.__log"); 
        if clear: await A("window.__log.length = 0")
        return r
      async def boot(): await pg.reload(); await pg.clock.run_for(500); await A(SPY)
      # rien ne dépasse et rien ne se touche : nom, chiffre, ligne du bas, boutons
      FIT = """(() => { const q = s => { const e = document.querySelector('#mnv ' + s); return e ? e.getBoundingClientRect() : null; }, W = innerWidth, H = innerHeight, bad = [];
        const n = q('.mnnum b'), nx = q('.mnnext'), bt = q('.mnbtns'), nm = q('.mnname'), tg = q('.mntag');
        if (bt.bottom > H) bad.push('boutons hors écran'); if (nx.bottom > bt.top + 1) bad.push('texte sur les boutons'); if (n.bottom > nx.top + 14) bad.push('chiffre sur la suite ' + (n.bottom - nx.top)); if (n.top < (nm || tg).bottom - 14) bad.push('chiffre sur le nom ' + ((nm || tg).bottom - n.top));
        if (n.left < 0 || n.right > W) bad.push('chiffre trop large'); document.querySelectorAll('#mnv [data-fit]').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) bad.push('mot coupé ' + e.textContent); if (e.offsetHeight > parseFloat(e.style.fontSize) * 2.2 + 6) bad.push('plus de 2 lignes ' + e.textContent); });
        return bad; })()"""
      noon = 1798113720000 # jeudi 24/12/2026, 18 h 42 (heure du Mac du test : le jour se lit dans l'app)
      await pg.clock.install(time=noon / 1000 - 5); await pg.clock.pause_at(noon / 1000); await pg.goto(f"http://127.0.0.1:{port}/index.local.html"); await pg.evaluate("localStorage.clear()"); await boot()
      await pg.add_script_tag(path=f"{D}/demo_seed.js"); await A("demoSeed()"); await A("setProfileKeys({ weight: 70 }); const d = clone(day(todayKey())); d.weight = 70; d.acts = []; saveDay(todayKey(), d);"); await boot()
      tk = await J("todayKey()")

      # ---- compte qui n'utilise pas le minuteur ----
      check("sans l'utiliser : aucune donnée créée, aucune barre", await J("[Store.get('minuteur', null), localStorage.getItem('muscu_minuteur'), !!document.getElementById('mnBar'), !!document.getElementById('mnv')]") == [None, None, False, False])
      # ---- entrée dans l'onglet Séance ----
      await A("S.tab = 'workout'; render()"); await adv(0.3); await shot("01-entree")
      check("onglet Séance : une ligne, après « Changer de séance » et avant « Programme fait pour moi »", await J("(() => { const L = [...document.querySelectorAll('#app .svline')].map(x => x.dataset.act), i = L.indexOf('mnOpen'); return i > 0 && L[i - 1] === 'pChg' && L[i + 1] === 'genOpen'; })()"))
      await click("[data-act=mnOpen]")
      # ---- réglage ----
      t = await txt("#mnv"); await shot("02-reglage-hiit")
      check("réglage : 6 sports, 4 lignes, durée, Démarrer", all(x in t for x in ["HIIT", "Tabata", "Circuit", "Abdos", "Yoga", "Pilates", "Effort", "Repos", "Tours", "Préparation", "Durée : 9 min 30", "Démarrer"]), t)
      check("les mots « IA » et « Pro » ne sont pas là", not any(w in t.split() for w in ["IA", "Pro", "PRO"]))
      await click("[data-act=mnSport][data-v=yoga]"); check("toucher Yoga remplit les 4 chiffres", "Durée : 13 min 50" in await txt("#mnv") and await J("[...document.querySelectorAll('.mnval')].map(x => x.textContent)") == ["1:00", "10 s", "12", "10 s"])
      await shot("03-reglage-yoga")
      await click("[data-act=mnSport][data-v=hiit]"); await click("[data-act=mnEdit][data-k=work]"); await pg.fill("#mnIn", "37"); await pg.keyboard.press("Enter")
      check("toucher le chiffre : écrit à la seconde", "37 s" in await txt("#mnv") and "Durée : 10 min 40" in await txt("#mnv"), await txt("#mnv"))
      await click("[data-act=mnEdit][data-k=rest]"); await pg.fill("#mnIn", "1:15"); await click("[data-act=mnNud][data-k=laps][data-v='1']")
      check("toucher + juste après avoir tapé : les deux comptent", await J("[MNS.cfg.rest, MNS.cfg.laps]") == [75, 11], await J("MNS.cfg"))
      await click("[data-act=mnEdit][data-k=laps]"); await pg.fill("#mnIn", "500"); await pg.keyboard.press("Enter"); check("jamais plus de 30 tours, + grisé", await J("[MNS.cfg.laps, document.querySelector('.mnpm[data-k=laps][data-v=\"1\"]').disabled]") == [30, True])
      await click("[data-act=mnX]"); check("fermer sans démarrer : rien d'enregistré", await J("[Store.get('minuteur', null), !!document.getElementById('mnv')]") == [None, False])

      # ---- sans exercice (la suite des étapes), sons et bips ----
      await click("[data-act=mnOpen]"); await click("[data-act=mnGo]"); await adv(2.6); await shot("04-prepa-sans-exercice")
      t = await txt("#mnv"); check("préparation : PRÊT ?, 10 tours, reste 9:30, Ensuite : Effort, tour 1", all(x in t for x in ["PRÊT ?", "10 tours", "reste 9:30", "Ensuite : Effort, tour 1", "Pause", "Passer"]), t)
      await log(); await adv(7.7); L = await log()
      check("fin de préparation : 3 bips, puis le son choisi et la vibration, sans voix (réglage éteint)", [x for x in L if x[0] != "coupe"] == [["son", "tick"], ["vib", "40"]] * 3 + [["vib", "[120,80,120]"], ["son", "classique"]], L)
      await adv(186); await shot("05-effort-sans-exercice"); t = await txt("#mnv")
      check("effort : Tour 4 sur 10, 24, reste 6:24, Ensuite : Repos, 30 s", all(x in t for x in ["Tour 4 sur 10", "EFFORT", " 24 ", "reste 6:24", "Ensuite : Repos, 30 s"]), t); check("effort : rien ne se touche", await J(FIT) == [], await J(FIT))
      await log(); await adv(24); L = await log(); check("début du repos : un seul bip plus grave et une vibration longue", [x for x in L if x[0] != "coupe"] == [["vib", "350"], ["son", "repos"]], L)
      await adv(18); await shot("06-repos-sans-exercice"); check("repos : Ensuite : Effort, tour 5", has(await txt("#mnv"), ["REPOS", " 12 ", "Ensuite : Effort, tour 5"]), await txt("#mnv"))
      # pause, reprise, terminer
      await click("[data-act=mnPause]"); await adv(300); t = await txt("#mnv"); await shot("07-pause")
      check("pause : figé, Reprendre et Terminer, plus de Passer", all(x in t for x in ["PAUSE", " 12 ", "Reprendre", "Terminer"]) and "Passer" not in t, t)
      check("pause : le fond s'arrête aussi", await J("getComputedStyle(document.querySelector('.mnlv')).animationPlayState") == "paused")
      await click("[data-act=mnPlay]"); await adv(1); check("reprendre : repart de 12", " 11 " in await txt("#mnv"), await txt("#mnv"))
      # réduire : barre du bas sur tous les onglets
      await click("[data-act=mnMin]"); await adv(12); await shot("08-barre-seance"); check("réduit : barre du bas « HIIT · effort 5 sur 10 »", "HIIT · effort 5 sur 10" in await txt("#mnBar") and "Voir" in await txt("#mnBar"), await txt("#mnBar"))
      await A("ACT.tab({ dataset: { v: 'progress' } })"); check("la barre reste sur les autres onglets", await pg.locator("#mnBar").is_visible())
      # un seul chrono
      await A("restStart('squat', false)"); check("série cochée pendant le minuteur : le repos ne démarre pas", await J("[REST.end, !!document.getElementById('restBar')]") == [0, False])
      # absence de plusieurs minutes
      await A("Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange'))"); await log(); await pg.clock.fast_forward(125000)
      await A("Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); document.dispatchEvent(new Event('visibilitychange'))"); await click("[data-act=mnSee]"); t = await txt("#mnv"); await shot("09-retour-apres-absence")
      L = await log(); check("page cachée 2 min : au bon endroit, sans rejouer les sons ratés", "Tour 7 sur 10" in t and not [x for x in L if x[0] in ("son", "voix")], [t, L])
      check("au retour : « Revenir au tour 5 »", "Revenir au tour 5" in t, t); check("lien visible : rien ne se touche", await J(FIT) == [], await J(FIT))
      await click("[data-act=mnBack]"); check("toucher ce lien : on reprend où on était", "Tour 5 sur 10" in await txt("#mnv") and "Revenir" not in await txt("#mnv"), await txt("#mnv"))
      # rechargement de la page
      await boot(); check("page rechargée : le minuteur est toujours là, au bon endroit", "Tour 5 sur 10" in await txt("#mnv"), await txt("#mnv"))
      # dernier tour puis fin
      await A("const r = MNS.run, S = MN.stepsOf(r.cfg); MNS.run = Object.assign({}, r, { i: S.length - 1, end: Date.now() + 18000, held: null, work: 270000, rest: 270000, laps: 9 }); mnDraw()"); await adv(0.3); await shot("10-dernier-tour-sans-exercice")
      check("dernier tour : Après : C'est fini !", "Dernier tour" in await txt("#mnv") and "Après : C'est fini !" in await txt("#mnv"), await txt("#mnv"))
      await adv(18.5); t = await txt("#mnv"); await shot("11-fin")
      check("fin : 9:30, 10 tours, ≈ 55 kcal, Noté aujourd'hui, Jour cardio, Ne pas garder", all(x in t for x in ["HIIT terminé", "Noté aujourd'hui à", "9:30", "10", "≈ 55", "Jour cardio", "OK", "Ne pas garder"]), t)
      a = await J("day(todayKey()).acts"); check("noté dans les activités du jour, champs ajoutés seulement", len(a) == 1 and {k: a[0][k] for k in ("type", "min", "kcal", "src", "work", "rest", "laps", "sec")} == {"type": "HIIT", "min": 9.5, "kcal": 57, "src": "minuteur", "work": 30, "rest": 30, "laps": 10, "sec": 570}, a)
      check("jamais une séance de muscu ; jour cardio", await J("[workouts().filter(w => dateKey(new Date(w.start)) === todayKey()).length, dayTypeAuto(todayKey()).type]") == [0, "cardio"])
      check("plus rien en marche sur l'appareil", await J("localStorage.getItem('muscu_minuteur')") is None)
      await click("[data-act=mnOk]"); check("OK ferme l'écran", await J("!!document.getElementById('mnv')") is False)
      # ---- ancienne version : elle ne lit que type, min, kcal ----
      check("lisible par une ancienne version : type en texte, min et kcal en nombres", await J("(() => { const a = day(todayKey()).acts[0]; return [typeof a.type, typeof a.min, typeof a.kcal, actType({ acts: [{ type: a.type, min: a.min, kcal: a.kcal }] })]; })()") == ["string", "number", "number", "cardio"])
      # ---- Progrès › Séances ----
      n0 = await J("workouts().length"); await A("S.progTab = 'seances'; S.progCal = true; S.calMonth = null; S.calDay = null; S.tab = 'progress'; S.calMonth = monthOf(Date.now()); render()"); await adv(0.3); t = await txt("#app"); await shot("12-progres-calendrier")
      check("calendrier : jour en bleu clair, légende, ligne HIIT", await J("document.querySelectorAll('.cd.act').length") >= 1 and "minuteur, cardio, sport" in t and "9 min 30 · 10 tours" in t and "≈ 55 kcal" in t, t[-300:])
      check("il ne compte pas dans les séances", await J("workouts().length") == n0)
      await A("S.tab = 'today'; S.day = todayKey(); openSheet(dailySheet)"); check("suivi du jour : « HIIT · 9 min 30 » et une minute ronde dans la pastille", "HIIT · 9 min 30" in await txt("#sheet") and ".5 min" not in await txt("#app"), await txt("#sheet")); await A("closeSheet()")

      # ---- avec exercices : la voix ----
      await A("S.tab = 'workout'; render(); ACT.mnOpen()"); await click("[data-act=mnEx]"); await pg.fill("#mnExIn", "Grimpeur"); await pg.keyboard.press("Enter"); await pg.fill("#mnExIn", "Squats sautés"); await click("#mnv .mnadd [data-act=mnExAdd]"); await pg.type("#mnExIn", "Planche"); await adv(0.2); await shot("13-exercices")
      check("exercices : deux dans la liste, un champ, des propositions de l'app", await J("[MNS.cfg.ex, document.querySelectorAll('#mnSug button').length > 0]") == [["Grimpeur", "Squats sautés"], True], await J("MNS.cfg.ex"))
      await click("#mnv .mnfoot [data-act=mnExBack]"); check("OK ajoute aussi ce qui est tapé", await J("MNS.cfg.ex") == ["Grimpeur", "Squats sautés", "Planche"] and "Grimpeur, Squats sautés, Planche" in await txt("#mnv")); await shot("14-reglage-avec-exercices")
      await log(); await click("[data-act=mnGo]"); await adv(3); L = await log(); check("voix : « Prépare-toi. On commence par : grimpeur. »", ["voix", "Prépare-toi. On commence par : grimpeur."] in L, L); await shot("15-prepa")
      check("préparation : Prépare-toi, Grimpeur", "Prépare-toi Grimpeur" in await txt("#mnv"), await txt("#mnv")); check("haut-parleur : voix allumée au départ avec des exercices", await pg.get_attribute("#mnv [data-act=mnVoice]", "aria-pressed") == "true")
      await adv(8); L = await log(); check("3 bips, le son, puis « Grimpeur. »", [x[1] for x in L if x[0] in ("son", "voix")] == ["tick", "tick", "tick", "classique", "Grimpeur."], L)
      await adv(5); t = await txt("#mnv"); await shot("16-effort"); check("effort : l'exercice, le repos en petit, l'exercice suivant en gros", "Grimpeur" in t and "Ensuite : repos 30 s, puis Squats sautés" in t, t)
      z = await J("['.mnnext small', '.mnnext b', '.mnname', '#mnN'].map(s => parseFloat(getComputedStyle(document.querySelector('#mnv ' + s)).fontSize))"); check("tailles : repos 18, suivant 38, nom 50, chiffre géant", z[0] == 18 and z[1] == 38 and z[2] == 50 and z[3] >= 190, z); check("effort avec exercices : rien ne se touche", await J(FIT) == [], await J(FIT))
      await adv(26); L = await log(); check("début du repos : « Repos. Ensuite, squats sautés. »", ["voix", "Repos. Ensuite, squats sautés."] in L, L)
      await adv(16); await shot("17-repos"); check("repos : Prépare-toi, Squats sautés, plus gros (54)", "Prépare-toi Squats sautés" in await txt("#mnv") and await J("parseFloat(document.querySelector('#mnv .mnnext b').style.fontSize)") == 54, await txt("#mnv")); check("repos : rien ne se touche", await J(FIT) == [], await J(FIT))
      await adv(11.2); await shot("18-trois-dernieres-secondes"); check("3 dernières secondes : le chiffre grossit, rien ne se touche", await J(FIT) == [], await J(FIT))
      # Passer et Pause coupent la phrase
      await adv(5); await log(); await click("[data-act=mnSkip]"); await click("[data-act=mnPause]"); await adv(2); L = await log(); check("Pause juste après Passer : la phrase est coupée, la voix se tait", L[-1][0] == "coupe" and not [x for x in L if x[0] == "voix"], L)
      await click("[data-act=mnPlay]"); await click("[data-act=mnVoice]"); check("haut-parleur : coupe la voix, le choix est gardé", await J("[Store.get('minuteur').voice, document.querySelector('#mnv [data-act=mnVoice]').getAttribute('aria-pressed')]") == [False, "false"])
      await log(); await adv(31); L = await log(); check("voix coupée : le son reste", ["son", "classique"] in L and not [x for x in L if x[0] == "voix"], L); await click("[data-act=mnVoice]")
      # réglages de son
      await A("setProfileKeys({ restAlert: 'vibr' })"); await log(); await click("[data-act=mnSkip]"); await adv(1); L = await log(); check("vibration seule : aucun son", not [x for x in L if x[0] == "son"] and [x for x in L if x[0] == "vib"], L)
      await A("setProfileKeys({ restAlert: 'son', sndOff: true })"); await log(); await click("[data-act=mnSkip]"); await adv(1); L = await log(); check("tout coupé : silence complet", not [x for x in L if x[0] != "coupe"], L)
      await A("setProfileKeys({ sndOff: false, restCount: true })"); await log(); await adv(29); L = await log(); check("décompte 5-4-3-2-1 allumé : 5 bips", len([x for x in L if x == ["son", "tick"]]) == 5, L); await A("setProfileKeys({ restCount: false })")
      # terminer avant la fin ; ne pas garder
      n = await J("day(todayKey()).acts.length"); await click("[data-act=mnPause]"); await click("[data-act=mnEnd]"); await shot("19-fin-avant-la-fin"); check("Terminer en pause : noté", await J("day(todayKey()).acts.length") == n + 1, await txt("#mnv"))
      await click("[data-act=mnDrop]"); check("Ne pas garder : enlevé, et seulement celui-là", await J("day(todayKey()).acts.length") == n and await J("!!document.getElementById('mnv')") is False)
      check("derniers réglages gardés par sport", await J("[Store.get('minuteur').last, mnCfgOf('hiit').ex.length, mnCfgOf('yoga').work]") == ["hiit", 3, 60])
      # moins d'une minute d'effort
      await A("ACT.mnOpen()"); await click("[data-act=mnGo]"); await adv(50); await click("[data-act=mnPause]"); await click("[data-act=mnEnd]"); await shot("20-rien-note"); check("moins d'une minute d'effort : rien n'est noté, et c'est dit", "rien n'est noté" in await txt("#mnv") and await J("day(todayKey()).acts.length") == n, await txt("#mnv")); await click("[data-act=mnOk]")
      # réduit jusqu'au bout
      await A("ACT.mnOpen()"); await click("[data-act=mnSport][data-v=tabata]"); await click("[data-act=mnGo]"); await click("[data-act=mnMin]"); await adv(242); check("réduit jusqu'à la fin : la barre dit « Tabata terminé »", "Tabata terminé" in await txt("#mnBar"), await txt("#mnBar")); await shot("21-barre-terminee")
      await click("[data-act=mnSee]"); await adv(15); check("Voir ouvre la fin : 3:50, 8 tours, ≈ 25", has(await txt("#mnv"), ["3:50", "8", "≈ 25"]), await txt("#mnv")); await click("[data-act=mnDrop]")

      await A("ACT.mnOpen()"); await click("[data-act=mnGo]"); await click("[data-act=mnMin]"); await adv(260); check("sans toucher Voir : la barre part toute seule, c'est noté", await J("[!!document.getElementById('mnBar'), day(todayKey()).acts.length]") == [False, n + 1])

      # ---- pendant une séance de muscu ----
      await A("ACT.startW({ dataset: { v: Object.keys(program())[0] } }); S.tab = 'workout'; render(); restStart(liveWorkout().ex[0].id, false)"); await adv(0.5); check("repos en cours", await J("REST.end > 0"))
      await click("[data-act=svTimer]"); check("menu ⏱ : « Effort / repos… »", "Effort / repos…" in await txt("#sheet"), await txt("#sheet")); await shot("22-menu-minuteur"); await click("#sheet [data-act=mnOpen]"); await click("[data-act=mnGo]")
      check("démarrer : le repos s'arrête", await J("[REST.end, !!document.getElementById('restBar'), S.sheet]") == [0, False, None])
      await click("[data-act=mnMin]"); await A("svRestStart(60)"); check("lancer un autre chrono : « Arrêter le minuteur ? »", "Arrêter le minuteur ?" in await txt("#sheet")); await shot("23-arreter"); await click("#sheet [data-act=closeSheet]"); check("Le garder : il continue", await J("mnOn()"))
      await adv(150); await A("svRestStart(60)"); await click("#sheet [data-act=mnStopYes]"); check("Arrêter : noté, puis le repos demandé démarre", await J("[mnOn(), REST.end > 0, !!document.getElementById('mnBar')]") == [False, True, False])
      a = (await J("day(todayKey()).acts"))[-1]; check("pendant une séance de muscu : 0 kcal en plus (déjà dans la séance)", a["kcal"] == 0 and a["inW"] == 1, a); await A("restStop(); ACT.cancelWok()")

      # ---- noms longs, chiffres longs, petit écran, sombre ----
      LONG = "['Développé couché haltères prise serrée', 'Anticonstitutionnellement', 'Burpees']"
      for w, h, nm in [(390, 844, "390"), (375, 667, "375"), (320, 568, "320"), (430, 932, "430")]:
        await pg.set_viewport_size({"width": w, "height": h})
        for dark in (False, True):
          await pg.evaluate(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); applyTheme()"); suf = nm + ("-sombre" if dark else "")
          await A(f"MNS.cfg = MN.clean({{ sport: 'hiit', work: 30, rest: 30, laps: 10, prep: 10, ex: ['Grimpeur', 'Squats sautés', 'Planche'] }}); mnStart(MNS.cfg)")
          bad = []
          async def at(s, n):
            await A(f"MNS.run = MN.advance(MN.start(MNS.run.cfg, Date.now() - {int(s * 1000)}), Date.now()).run; mnDraw()"); bad.extend([n + ' : ' + x for x in await J(FIT)])
            if n[0] != "_" and w in (390, 375): await shot(f"{n}-{suf}")
          await at(3, "30-prepa"); await at(196, "31-effort"); await at(238, "32-repos"); await at(247.2, "33-trois"); await at(562, "34-dernier")
          await A(f"MNS.run.cfg = MN.clean({{ sport: 'circuit', work: 600, rest: 75, laps: 30, prep: 0, ex: {LONG} }})"); await at(2, "35-noms-longs"); await at(603, "36-repos-nom-long"); await at(680, "_x"); await at(1300, "_y")
          await A("MNS.run.cfg = MN.clean({ sport: 'yoga', ex: [] })"); await at(12, "37-une-minute"); await at(72, "_z")
          check(f"{w} × {h}{' sombre' if dark else ''} : jamais coupé, jamais sur les boutons, noms longs compris", bad == [], bad)
          await A("mnClose(); ACT.mnOpen()"); await adv(0.1); o = await J("[document.querySelector('.mngo').getBoundingClientRect().bottom <= innerHeight, document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('#mnv button')].filter(b => b.offsetWidth && (b.offsetHeight < 44 || b.offsetWidth < 44)).length]"); check(f"{w} × {h}{' sombre' if dark else ''} : réglage, Démarrer visible, boutons d'au moins 44 px", o == [True, True, 0], o)
          if w in (390, 375): await shot(f"38-reglage-{suf}")
          await A("mnClose()")
      await pg.set_viewport_size({"width": 390, "height": 844})
      await A("ACT.mnOpen()"); await click("[data-act=mnGo]"); await A("MNS.run = Object.assign({}, MNS.run, { work: 300000, rest: 270000, laps: 10 }); MNS.run.over = Date.now(); mnOver(false)"); await shot("39-fin-sombre"); await click("[data-act=mnOk]")
      await A("S.progTab = 'seances'; S.progCal = true; S.calDay = null; S.calMonth = monthOf(Date.now()); S.tab = 'progress'; render()"); await adv(0.2); await shot("40-calendrier-sombre")
      await A("S.tab = 'workout'; render(); ACT.mnOpen()"); await click("[data-act=mnGo]"); await click("[data-act=mnMin]"); await adv(12); await shot("41-barre-sombre"); await pg.keyboard.press("Escape")
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally: srv.terminate()

if __name__ == "__main__":
  a = sys.argv[1:]
  if not a or "module" in a: module_part()
  if not a or "ecran" in a: asyncio.run(ecran_part())
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}"); sys.exit(1 if RES["bad"] else 0)
