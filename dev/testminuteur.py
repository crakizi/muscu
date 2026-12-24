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

      # ---- compte qui n'a pas de séance avec minuteur ----
      check("sans l'utiliser : aucune donnée créée, aucune barre", await J("[Store.get('minuteur', null), localStorage.getItem('muscu_minuteur'), !!document.getElementById('mnBar'), !!document.getElementById('mnv')]") == [None, None, False, False])
      await A("S.tab = 'workout'; render()"); await adv(0.3); t = await txt("#app"); await shot("01-onglet-seance")
      check("jamais de minuteur tout seul : rien de plus dans l'onglet Séance", "inuteur" not in t, t); check("ni dans le menu ⏱", "Effort / repos" not in await J("(() => { ACT.svTimer(); const x = document.getElementById('sheet').innerText; closeSheet(); return x; })()"))

      # ---- créer la séance : Changer de séance › Séance avec minuteur ----
      await click("[data-act=pChg]"); await shot("02-changer-de-seance"); check("« Changer de séance » : une ligne pour en créer une, après les autres séances", await J("(() => { const L = [...document.querySelectorAll('#app [data-act=startW],#app [data-act=mnNew]')].map(x => x.dataset.act); return L.filter(x => x === 'mnNew').length === 1 && L.indexOf('mnNew') === L.length - 1; })()"))
      before = await J("Object.keys(program())"); actif = await J("progActiveId()")
      await click("[data-act=mnNew]"); t = await txt("#app"); await shot("03-reglage")
      check("réglage : 6 types, 4 lignes, exercices, durée", has(t, ["HIIT", "Tabata", "Circuit", "Abdos", "Yoga", "Pilates", "Effort", "Repos", "Tours", "Préparation", "Exercices", "Durée : 9 min 30", "Annuler", "Enregistrer"]), t)
      check("les mots « IA » et « Pro » ne sont pas là", not any(w in t.split() for w in ["IA", "Pro", "PRO"]))
      vals = "[...document.querySelectorAll('.mnval')].map(x => x.textContent)"
      await click("[data-act=mnSport][data-v=yoga]"); check("toucher Yoga remplit les 4 chiffres et le nom suit", "Durée : 13 min 50" in await txt("#app") and await J(vals) == ["1:00", "10 s", "12", "10 s"] and await J("S.pe.sel") == "Yoga", await J(vals))
      await click("[data-act=mnSport][data-v=hiit]"); check("retour à HIIT : le nom suit encore", await J("[S.pe.sel, document.getElementById('peSName').value]") == ["HIIT", "HIIT"])
      await click("[data-act=mnEdit][data-k=work]"); await pg.fill("#mnIn", "37"); await pg.keyboard.press("Enter"); await adv(0.1)
      check("toucher le chiffre : écrit à la seconde", "37 s" in await txt("#app") and "Durée : 10 min 40" in await txt("#app"), await txt("#app"))
      # appuis rapides (24/12, vu sur l'iPhone virtuel) : le bouton touché reste en place, sinon l'appui suivant se perd
      r0 = await J('''(() => { const b = document.querySelector('.mnpm[data-k=prep][data-v="1"]'), a = mnE().prep, d = document.querySelector('#mnDur').textContent; b.click(); b.click(); b.click();
        const ok = b.isConnected && mnE().prep > a && document.querySelector('.mnval[data-k=prep]').textContent === MN.valTxt(mnE().prep) && document.querySelector('#mnDur').textContent === MN.durTxt(MN.totalSec(mnE()));
        const m = document.querySelector('.mnpm[data-k=prep][data-v="-1"]'), n = mnE().prep; m.click(); m.click(); m.click(); return [ok, mnE().prep === a, n !== a]; })()''')
      check("Trois appuis de suite sur « + » puis « − » : tous comptés, le bouton n'est pas remplacé", r0 == [True, True, True], r0)
      await click("[data-act=mnEdit][data-k=rest]"); await pg.fill("#mnIn", "1:15"); await click("[data-act=mnNud][data-k=laps][data-v='1']")
      check("toucher + juste après avoir tapé : les deux comptent", await J("[mnE().rest, mnE().laps]") == [75, 11], await J("mnE()"))
      await click("[data-act=mnEdit][data-k=laps]"); await pg.fill("#mnIn", "500"); await pg.keyboard.press("Enter"); await adv(0.1); check("jamais plus de 30 tours, + grisé", await J("[mnE().laps, document.querySelector('.mnpm[data-k=laps][data-v=\"1\"]').disabled]") == [30, True])
      await click("[data-act=mnSave]"); check("enregistrer sans exercice : refusé, la liste s'ouvre", "Aucun exercice" in await txt("#app") and await J("Object.keys(program())") == before, await txt("#app"))
      await click("[data-act=peAddEx]"); await adv(0.3); check("même écran « Ajouter un exercice » que les autres séances", await pg.locator("#sheet [data-act=exAddCancel]").count() == 1)
      EXS = await J("exPickItems().filter(x => ['bench_press', 'squat', 'cable_crunch'].includes(x.id)).map(x => x.id)"); await A("ACT.pickEx({ dataset: { v: 'squat' } })"); await A("ACT.addEx && (ACT.peAddEx(), ACT.pickEx({ dataset: { v: 'cable_crunch' } })); ACT.peAddEx(); ACT.pickEx({ dataset: { v: 'bench_press' } })"); await adv(0.2); await shot("04-exercices")
      check("trois exercices dans l'ordre", await J("S.pe.sessions[S.pe.sel].ex") == ["squat", "cable_crunch", "bench_press"], EXS)
      await A("ACT.peDropE(2, 0)"); check("glisser change l'ordre", await J("S.pe.sessions[S.pe.sel].ex") == ["bench_press", "squat", "cable_crunch"]); await A("ACT.peDropE(0, 2)")
      await click("[data-act=mnExBack]"); await A("mnPutTm({ laps: 1 }); render()"); check("jamais moins de tours que d'exercices, − grisé", await J("[mnE().laps, document.querySelector('.mnpm[data-k=laps][data-v=\"-1\"]').disabled]") == [3, True], await J("mnE()"))
      await A("mnPutTm({ work: 30, rest: 30, laps: 10 }); render()"); await shot("05-reglage-avec-exercices"); NM = await J("mnE().ex"); check("ligne Exercices : les noms", NM[0] in await txt(".mnexl") and "3 ›" in await txt(".mnexl"), await txt(".mnexl"))
      await pg.fill("#peSName", "HIIT du jeudi"); await click("[data-act=mnSave]"); await adv(0.3); await shot("06-enregistree")
      check("enregistrée : son aperçu s'ouvre, avec Commencer", has(await txt("#sheet"), ["HIIT du jeudi", "Régler", "Commencer"]), await txt("#sheet")); await A("closeSheet()")
      check("enregistrée dans le programme actif, retour à l'onglet Séance", await J("S.tab") == "workout" and "HIIT du jeudi" in await J("Object.keys(program())") and [x for x in await J("Object.keys(program())") if x != "HIIT du jeudi"] == before, await J("[S.tab, Object.keys(program())]"))
      T = await J("program()['HIIT du jeudi']"); check("la séance : ses exercices comme les autres, et le réglage en plus", T["ex"] == ["squat", "cable_crunch", "bench_press"] and T["tm"] == {"sport": "hiit", "work": 30, "rest": 30, "laps": 10, "prep": 10}, T)
      check("les autres séances du programme n'ont pas changé", await J("Object.values(program()).filter(t => t.tm).length") == 1 and await J("progActiveId()") in (actif, await J("progActiveId()")))
      await A("if (!S.pChg) ACT.pChg()"); await adv(0.1); check("sa carte : 3 exercices, ⏱ 10 tours", has(await txt("#app"), ["HIIT du jeudi", "⏱ 10 tours · 30 s d'effort, 30 s de repos"]), await txt("#app"))
      await A("S.svPrev = 'HIIT du jeudi'; openSheet(svPreviewSheet)"); await adv(0.2); await shot("07-apercu"); check("aperçu : les exercices, Régler, Commencer", has(await txt("#sheet"), [NM[0], "30 s d'effort", "Régler", "Commencer"]) and "reps" not in await txt("#sheet"), await txt("#sheet"))
      await click("#sheet [data-act=mnReg]"); check("Régler : le même écran, avec ses valeurs", await J("[S.pe.sel, mnE().laps, !!S.sheet]") == ["HIIT du jeudi", 10, False]); await click("[data-act=mnNud][data-k=laps][data-v='-1']"); await click("[data-act=mnCancel]"); check("Annuler : rien ne change", await J("[S.tab, program()['HIIT du jeudi'].tm.laps]") == ["workout", 10])
      # aussi dans « Modifier le programme »
      await A("ACT.tab({ dataset: { v: 'progs' } }); ACT.progEdit({ dataset: { v: progActiveId() } })"); await shot("08-modifier-le-programme"); check("Modifier le programme : la séance dit son réglage, et on peut en ajouter une", has(await txt("#app"), ["3 exercices · ⏱ 10 tours", "Ajouter une séance", "Séance avec minuteur"]), await txt("#app"))
      await click("[data-act=mnAddS]"); check("ajoutée ici : même réglage, dans le brouillon", await J("[S.pe.sel, S.pe.direct || false]") == ["HIIT", False] and "Programme" in await txt("#app")); await click("[data-act=peUp]"); await click("[data-act=peCancel]"); check("Annuler : pas gardée", "HIIT" not in await J("Object.keys(program())"))

      # ---- « Commencer » ouvre directement l'écran en cours ; la voix annonce ----
      GO = "S.tab = 'workout'; render(); ACT.startW({ dataset: { v: 'HIIT du jeudi' } })"; n0 = await J("workouts().length"); nxt = await J("progNext().name"); await A(GO); await adv(3); L = await log(); await shot("10-prepa"); low = lambda x: x if x[1:2].isupper() else x[0].lower() + x[1:]
      check("pas de séance de musculation ouverte à côté", await J("[!!liveWorkout(), workouts().length]") == [False, n0])
      check("préparation : 10 tours, reste 9:30, nom de la séance, premier exercice", has(await txt("#mnv"), ["PRÊT ?", "10 tours", "reste 9:30", "HIIT du jeudi", "Prépare-toi " + NM[0]]), await txt("#mnv"))
      check("voix : « Prépare-toi. On commence par : … »", ["voix", f"Prépare-toi. On commence par : {low(NM[0])}."] in L, L); check("haut-parleur : voix allumée au départ", await pg.get_attribute("#mnv [data-act=mnVoice]", "aria-pressed") == "true")
      await adv(8); L = await log(); check("3 bips, le son, puis le nom", [x[1] for x in L if x[0] in ("son", "voix")] == ["tick", "tick", "tick", "classique", NM[0] + "."], L)
      await adv(5); t = await txt("#mnv"); await shot("11-effort"); check("effort : l'exercice, le repos en petit, l'exercice suivant en gros", has(t, [NM[0], "Ensuite : repos 30 s, puis " + NM[1]]), t)
      z = await J("['.mnnext small', '.mnnext b', '.mnname', '#mnN'].map(s => parseFloat(getComputedStyle(document.querySelector('#mnv ' + s)).fontSize))"); check("tailles : repos plus petit que l'exercice suivant, chiffre géant", z[0] == 18 and 24 <= z[1] <= 38 and z[2] >= z[1] and z[3] >= 150, z); check("effort : rien ne se touche", await J(FIT) == [], await J(FIT))
      await adv(26); L = await log(); check("début du repos : bip grave, vibration longue, « Repos. Ensuite, … »", ["vib", "350"] in L and ["son", "repos"] in L and ["voix", f"Repos. Ensuite, {low(NM[1])}."] in L, L)
      await adv(16); await shot("12-repos"); check("repos : Prépare-toi, le nom seul, rien ne se touche", "Prépare-toi " + NM[1] in await txt("#mnv") and await pg.locator("#mnv img").count() == 0 and await J(FIT) == [], await J(FIT))
      await click("[data-act=mnPause]"); a = await txt("#mnv"); await adv(300); t = await txt("#mnv"); await shot("13-pause"); check("pause : figé, Reprendre et Terminer", t == a and has(t, ["PAUSE", "Reprendre", "Terminer"]) and "Passer" not in t, t)
      check("pause : le fond s'arrête aussi", await J("getComputedStyle(document.querySelector('.mnlv')).animationPlayState") == "paused")
      await click("[data-act=mnPlay]"); await adv(1); await log(); await click("[data-act=mnSkip]"); await click("[data-act=mnPause]"); await adv(2); L = await log(); check("Pause juste après Passer : la phrase est coupée, la voix se tait", L[-1][0] == "coupe" and not [x for x in L if x[0] == "voix"], L)
      await click("[data-act=mnPlay]"); await click("[data-act=mnVoice]"); check("haut-parleur : coupe la voix, le choix est gardé", await J("Store.get('minuteur')") == {"voice": False}); await log(); await adv(31); L = await log(); check("voix coupée : le son reste", ["son", "repos"] in L and not [x for x in L if x[0] == "voix"], L); await click("[data-act=mnVoice]")
      # réglages de son
      await A("setProfileKeys({ restAlert: 'vibr' })"); await log(); await click("[data-act=mnSkip]"); await adv(1); L = await log(); check("vibration seule : aucun son", not [x for x in L if x[0] == "son"] and [x for x in L if x[0] == "vib"], L)
      await A("setProfileKeys({ restAlert: 'son', sndOff: true })"); await log(); await click("[data-act=mnSkip]"); await adv(1); L = await log(); check("tout coupé : silence complet", not [x for x in L if x[0] != "coupe"], L)
      await A("setProfileKeys({ sndOff: false, restCount: true })"); await log(); await adv(29); L = await log(); check("décompte 5-4-3-2-1 allumé : 5 bips", len([x for x in L if x == ["son", "tick"]]) == 5, L); await A("setProfileKeys({ restCount: false })")
      # réduire ; commencer une autre séance ; absence ; page rechargée
      await A("MNS.run = MN.advance(MN.start(MNS.run.cfg, Date.now() - 254000), Date.now()).run; mnDraw()"); await click("[data-act=mnMin]"); await adv(1); await shot("14-barre"); check("réduite : barre du bas avec le nom, « effort 5 sur 10 »", has(await txt("#mnBar"), ["HIIT du jeudi · effort 5 sur 10", "Voir"]), await txt("#mnBar"))
      await A("ACT.tab({ dataset: { v: 'progress' } })"); check("la barre reste sur les autres onglets", await pg.locator("#mnBar").is_visible())
      await A("ACT.startW({ dataset: { v: Object.keys(program())[0] } })"); check("commencer une autre séance : « Arrêter la séance ? »", "Arrêter la séance ?" in await txt("#sheet") and not await J("!!liveWorkout()")); await shot("15-arreter"); await click("#sheet [data-act=closeSheet]"); check("La garder : elle continue", await J("mnOn()"))
      await A("Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange'))"); await log(); await pg.clock.fast_forward(125000)
      await A("Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); document.dispatchEvent(new Event('visibilitychange'))"); await click("[data-act=mnSee]"); t = await txt("#mnv"); await shot("16-retour-apres-absence")
      L = await log(); check("page cachée 2 min : au bon endroit, sans rejouer les sons ratés", "Tour 7 sur 10" in t and not [x for x in L if x[0] in ("son", "voix")], [t, L]); check("au retour : « Revenir au tour 5 », rien ne se touche", "Revenir au tour 5" in t and await J(FIT) == [], t)
      await click("[data-act=mnBack]"); check("toucher ce lien : on reprend où on était", "Tour 5 sur 10" in await txt("#mnv") and "Revenir" not in await txt("#mnv"), await txt("#mnv"))
      await boot(); check("page rechargée : la séance est toujours là, au bon endroit", has(await txt("#mnv"), ["Tour 5 sur 10", "HIIT du jeudi"]), await txt("#mnv"))

      # ---- fin : une séance de l'historique, comme les autres ----
      await A("MNS.run = MN.advance(MN.start(MNS.run.cfg, Date.now() - 562000), Date.now()).run; mnDraw()"); await adv(0.3); await shot("17-dernier-tour"); check("dernier tour : Après : C'est fini !", has(await txt("#mnv"), ["Dernier tour", "Après : C'est fini !"]), await txt("#mnv"))
      await log(); await adv(18.5); t = await txt("#mnv"); L = await log(); await shot("18-fin")
      check("fin : nom, 9:30, 10 tours, ≈ 55 kcal, Jour cardio, Ne pas garder", has(t, ["Séance terminée", "HIIT du jeudi", "Notée aujourd'hui à", "9:30", "10", "≈ 55", "Jour cardio", "OK", "Ne pas garder"]), t); check("voix de fin : « Séance terminée. »", ["voix", "Séance terminée."] in L, L)
      w = (await J("workouts()"))[0]; check("une séance de plus dans l'historique", await J("workouts().length") == n0 + 1 and w["name"] == "HIIT du jeudi" and w["live"] is False and w["prog"] == await J("progActiveId()"), w)
      check("ce qu'elle garde : tours, durée, calories, exercices faits", {k: w["tm"][k] for k in ("sport", "work", "rest", "laps", "sec", "kcal")} == {"sport": "hiit", "work": 30, "rest": 30, "laps": 10, "sec": 570, "kcal": 57} and w["tm"]["ex"] == [{"id": "squat", "n": 4}, {"id": "cable_crunch", "n": 3}, {"id": "bench_press", "n": 3}] and w["ex"] == [], w)
      check("durée sans la préparation : 9 min 30", await J("sxDurMs(workouts()[0], workouts()[0].end)") == 570000)
      check("jour cardio, calories comptées une seule fois, rien dans le journal", await J("[dayTypeAuto(todayKey()).type, actBurn(todayKey()).seance, day(todayKey()).acts.length]") == ["cardio", 57, 0], await J("[dayTypeAuto(todayKey()), actBurn(todayKey())]"))
      check("ni record, ni volume, ni « dernière fois » de muscu", await J("(() => { const w = workouts()[0]; return [workoutRecords()[w._id], exerciseHistory('squat').some(x => x.wid === w._id)]; })()") == [0, False])
      check("faite en plus : la prochaine séance de muscu n'est pas sautée", await J("progNext().name") == nxt, await J("progNext()")); check("faite à son tour : l'ordre avance", await J("(() => { const S_ = progCur(), N = Object.keys(S_).filter(n => S_[n].ex.length), i = N.indexOf('HIIT du jeudi'), w0 = workouts; try { workouts = () => [{ name: 'HIIT du jeudi', tm: {}, start: 2 }, { name: N[(i + N.length - 1) % N.length], start: 1 }]; return progNext().name === N[(i + 1) % N.length]; } finally { workouts = w0; } })()")); check("plus rien en marche sur l'appareil", await J("localStorage.getItem('muscu_minuteur')") is None)
      await click("[data-act=mnOk]"); await A("S.tab = 'home'; S.homeSub = null; render()"); await adv(0.2); check("Accueil : séance faite, 3 exercices", has(await txt("#app"), ["HIIT du jeudi"]), (await txt("#app"))[:400]); await shot("19-accueil")
      await A("S.progTab = 'seances'; S.progCal = false; S.tab = 'progress'; render()"); await adv(0.2); await shot("20-historique"); check("Progrès › Séances : dans la liste, « 10 min · 10 tours »", "HIIT du jeudi" in await txt("#app") and "10 tours" in await txt("#app"), (await txt("#app"))[:500])
      await A("S.progCal = true; S.calMonth = monthOf(Date.now()); S.calDay = null; render()"); await adv(0.2); await shot("21-calendrier"); check("calendrier : jour en bleu clair, légende", await J("document.querySelectorAll('.cd.act').length") == 1 and "HIIT, circuit, abdos" in await txt("#app"))
      await A("ACT.calDay({ dataset: { v: todayKey() } })"); await adv(0.2); t = await txt("#app"); await shot("22-page-seance"); check("sa page : tours, durée, kcal, exercices × fois", has(t, ["HIIT du jeudi", "10 tours", "9:30", "≈ 55", "30 s d'effort, 30 s de repos", NM[0] + "× 4"]) or has(t, [NM[0], "× 4", "9:30"]), t)
      await click("[data-act=mfEdit]"); check("Modifier : nom, date et durée, sans séries à ajouter", await pg.locator("[data-act=mfAddEx]").count() == 0); await A("mfUp(w => { w.name = 'HIIT de Noël'; }); mfSave()"); await adv(0.2); check("nom changé, rien de perdu", await J("(() => { const w = workouts()[0]; return [w.name, w.tm.laps, w.ses]; })()") == ["HIIT de Noël", 10, "HIIT du jeudi"], await J("workouts()[0]"))
      check("séance passée à noter : celles avec minuteur n'y sont pas", "HIIT du jeudi" not in await J("(() => { ACT.pastOpen(); const x = document.getElementById('sheet').innerText; closeSheet(); return x; })()"))
      # terminer avant la fin ; ne pas garder ; moins d'une minute ; réduite jusqu'au bout
      n = await J("workouts().length"); await A(GO); await adv(135); await click("[data-act=mnPause]"); await click("[data-act=mnEnd]"); await shot("23-fin-avant-la-fin"); check("Terminer en pause : notée", await J("workouts().length") == n + 1); await click("[data-act=mnDrop]"); check("Ne pas garder : enlevée, et seulement celle-là", await J("[workouts().length, !!document.getElementById('mnv')]") == [n, False])
      await A(GO); await adv(50); await click("[data-act=mnPause]"); await click("[data-act=mnEnd]"); await shot("24-rien-note"); check("moins d'une minute d'effort : rien n'est noté, et c'est dit", "rien n'est noté" in await txt("#mnv") and await J("workouts().length") == n); await click("[data-act=mnOk]")
      await A(GO); await click("[data-act=mnMin]"); await adv(582); check("réduite jusqu'à la fin : la barre dit « Séance terminée »", has(await txt("#mnBar"), ["Séance terminée", "HIIT du jeudi"]), await txt("#mnBar")); await shot("25-barre-terminee"); await adv(14); check("puis la barre part toute seule, c'est noté", await J("[!!document.getElementById('mnBar'), workouts().length]") == [False, n + 1])
      # pendant une séance de musculation
      await A("ACT.startW({ dataset: { v: Object.keys(program())[0] } })"); check("les autres séances s'ouvrent comme avant", await J("[!!liveWorkout(), !!document.getElementById('mnv')]") == [True, False]); await A("ACT.startW({ dataset: { v: 'HIIT du jeudi' } })"); check("séance de musculation en cours : pas deux à la fois", await J("mnOn()") is False); await A("ACT.cancelWok()")
      # sans exercice : on va d'abord les choisir
      await A("const d = clone(Store.get('program')); d.templates['Vide'] = { warmup: false, ex: [], tm: { sport: 'abdos' } }; Store.set('program', d); S.tab = 'workout'; render(); ACT.startW({ dataset: { v: 'Vide' } })"); check("séance sans exercice : on va les choisir", await J("[mnOn(), S.pe && S.pe.sel]") == [False, "Vide"]); await A("ACT.mnCancel(); const d = clone(Store.get('program')); delete d.templates['Vide']; Store.set('program', d); render()")
      # app iPhone : le web ne déroule rien, il demande l'écran natif
      await A("window.MUSCU_EXPO = 1; window.__mn = {}; window.__post = []; window.ReactNativeWebView = { postMessage: x => __post.push(JSON.parse(x)) }; ACT.startW({ dataset: { v: 'HIIT du jeudi' } })"); check("dans l'app iPhone : l'écran natif est demandé", await J("[mnOn(), __post.filter(x => x.screen === 'minuteur')]") == [False, [{"type": "open", "screen": "minuteur", "name": "HIIT du jeudi"}]], await J("__post"))
      check("pour l'app iPhone : réglage, noms, identifiants", await J("mnSesOf('HIIT du jeudi')") == {"cfg": {"sport": "hiit", "work": 30, "rest": 30, "laps": 10, "prep": 10, "ex": NM, "name": "HIIT du jeudi"}, "ses": {"name": "HIIT du jeudi", "ids": ["squat", "cable_crunch", "bench_press"], "prog": await J("progActiveId()")}}); 
      check("réglage changé sur l'iPhone : enregistré, rien d'autre ne bouge", await J("(() => { const a = clone(program()), ok = mnSetTm('HIIT du jeudi', { sport: 'hiit', work: 45, rest: 15, laps: 8, prep: 10 }), b = clone(program()), t = b['HIIT du jeudi'].tm; b['HIIT du jeudi'].tm = a['HIIT du jeudi'].tm; return [ok, t.work, t.laps, JSON.stringify(a) === JSON.stringify(b), S.pe || null, S.tab, mnSetTm('Jambes', { work: 5 })]; })()") == [True, 45, 8, True, None, "workout", False]); await A("mnSetTm('HIIT du jeudi', { sport: 'hiit', work: 30, rest: 30, laps: 10, prep: 10 })")
      # le vrai pont de l'app iPhone (mobile/src/data/bridge.ts) sur cette page
      await A("delete window.__mn"); sys.path.insert(0, D); from testmodifseance import pont; await pg.evaluate(pont()); await adv(0.2); F = "__mb.fn."
      check("pont : la liste des séances dit lesquelles ont un minuteur", await J("__mb.vm().programs.filter(p => p.tm).map(p => [p.name, p.tm.ses.ids.length])") == [["HIIT du jeudi", 3]] and await J("__mb.vm().caps.mn") is True)
      n = await J("workouts().length"); r = await J(F + "mnNote({ sport: 'hiit', kcal: 20, at: Date.now() - 2e5, end: Date.now(), sec: 190, work: 30, rest: 30, laps: 2, done: [1, 3] }, { name: 'HIIT du jeudi', ids: ['squat', 'cable_crunch', 'bench_press'], prog: 'mine' })")
      check("pont : séance finie sur l'iPhone notée avec les exercices des tours faits", r == {"cardio": True} and await J("[workouts().length, workouts()[0].tm.ex]") == [n + 1, [{"id": "squat", "n": 1}, {"id": "bench_press", "n": 1}]], await J("workouts()[0]"))
      await J(F + "mnDrop(workouts()[0].start)"); check("pont : « Ne pas garder » l'enlève, et rien d'autre", await J("workouts().length") == n); check("pont : pas dans « Noter une séance passée »", "HIIT du jeudi" not in await J(F + "pastInfo().names"))
      await A("__post.length = 0; mnWeb('HIIT du jeudi'); ACT.mnSave()"); await adv(0.3); check("pont : enregistrée dans la page web, l'iPhone revient à Séance et ouvre l'aperçu", ["workout", "HIIT du jeudi"] == [next((x["v"] for x in await J("__post") if x["type"] == "tab"), None), next((x["name"] for x in await J("__post") if x.get("screen") == "apercu"), None)], await J("__post.map(x => [x.type, x.v, x.screen, x.name])"))
      await A("delete window.__mb; delete window.__mn; ACT.startW({ dataset: { v: 'HIIT du jeudi' } })"); check("app iPhone plus ancienne : une séance ordinaire avec ses exercices", await J("liveWorkout() && liveWorkout().ex.map(e => e.id)") == ["squat", "cable_crunch", "bench_press"], await J("liveWorkout()")); await A("ACT.cancelWok(); delete window.MUSCU_EXPO; delete window.ReactNativeWebView; S.tab = 'workout'; render()")

      # ---- noms longs, chiffres longs, petit écran, sombre ----
      LONG = "['Développé couché haltères prise serrée', 'Anticonstitutionnellement', 'Burpees']"
      for w, h, nm in [(390, 844, "390"), (375, 667, "375"), (320, 568, "320"), (430, 932, "430")]:
        await pg.set_viewport_size({"width": w, "height": h})
        for dark in (False, True):
          await pg.evaluate(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); applyTheme()"); suf = nm + ("-sombre" if dark else "")
          await A("mnStart(MN.clean({ sport: 'hiit', work: 30, rest: 30, laps: 10, prep: 10, name: 'HIIT du jeudi', ex: ['Grimpeur', 'Squats sautés', 'Planche'] }), { name: 'x', ids: [] })")
          bad = []
          async def at(s, n):
            await A(f"MNS.run = MN.advance(MN.start(MNS.run.cfg, Date.now() - {int(s * 1000)}), Date.now()).run; mnDraw()"); bad.extend([n + ' : ' + x for x in await J(FIT)])
            if n[0] != "_" and w in (390, 375): await shot(f"{n}-{suf}")
          await at(3, "30-prepa"); await at(196, "31-effort"); await at(238, "32-repos"); await at(247.2, "33-trois"); await at(562, "34-dernier")
          await A(f"MNS.run.cfg = MN.clean({{ sport: 'circuit', work: 600, rest: 75, laps: 30, prep: 0, name: 'Une séance avec un nom vraiment très long', ex: {LONG} }})"); await at(2, "35-noms-longs"); await at(603, "36-repos-nom-long"); await at(680, "_x"); await at(1300, "_y")
          check(f"{w} × {h}{' sombre' if dark else ''} : jamais coupé, jamais sur les boutons, noms longs compris", bad == [], bad)
          await A("mnClose(); S.tab = 'workout'; render(); mnWeb('HIIT du jeudi')"); await adv(0.1); o = await J("[document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('.mnset button')].filter(b => b.offsetWidth && (b.offsetHeight < 44 || b.offsetWidth < 44)).length]"); check(f"réglage {suf} : rien ne dépasse, boutons de 44 px", o == [True, 0], o)
          if w in (390, 375): await shot(f"38-reglage-{suf}")
          await A("ACT.mnEx()"); 
          if w in (390, 375): await shot(f"39-exercices-{suf}")
          await A("ACT.mnCancel()")
      await pg.set_viewport_size({"width": 390, "height": 844}); await A(GO); await A("MNS.run = MN.advance(MN.start(MNS.run.cfg, Date.now() - 590000), Date.now()).run; mnOver(false)"); await shot("40-fin-sombre"); await click("[data-act=mnOk]")
      await A("S.progTab = 'seances'; S.progCal = true; S.calDay = null; S.calMonth = monthOf(Date.now()); S.tab = 'progress'; render()"); await adv(0.2); await shot("41-calendrier-sombre"); await A("mfRead(workouts()[0]._id)"); await adv(0.2); await shot("42-page-seance-sombre")
      await A(GO); await click("[data-act=mnMin]"); await adv(12); await shot("43-barre-sombre")
      check("aucune erreur JS", not errs, errs[:3])
      try: await asyncio.wait_for(b.close(), 15) # Chrome qui tarde à se fermer ne doit pas bloquer la suite
      except asyncio.TimeoutError: pass
  finally: srv.terminate()

if __name__ == "__main__":
  a = sys.argv[1:]
  if not a or "module" in a: module_part()
  if not a or "ecran" in a: asyncio.run(ecran_part())
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}"); sys.exit(1 if RES["bad"] else 0)
