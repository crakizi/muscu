# Le mode expert (lot 6 du cahier « la séance et les réglages », 31/12/2026) : src/expert.js (effort en couleur) et src/monteevue.js (montée en charge).
# Chaque bouton des nouveaux écrans est touché pour de vrai ; aucune erreur JavaScript n'est acceptée.
# Lancer : cd dev && python3 build.py --local && PORT=8953 python3 testexpert.py   (captures : SHOTS=<dossier>, DARK=1, PWA=1)
import asyncio, json, os, re, socket, subprocess, sys, time
from testmodifseance import CHROME, D
PWA = bool(os.environ.get("PWA")); PAGE = "dist/index.html" if PWA else "index.local.html"
PORT = int(os.environ.get("PORT", "8952")); SHOTS = os.environ.get("SHOTS", ""); DARK = bool(os.environ.get("DARK"))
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
WIDE = "() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#sheet .pdm *, .svpan *, .xmp, .xmp *, .xmb, .svundo, .rgpage *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map(e => e.className || e.tagName).slice(0, 4); }"
SMALL = "() => [...document.querySelectorAll('#sheet .pdm button, button.svxr, .xmp button, .svundo button')].filter(b => { const r = b.getBoundingClientRect(); return r.height && (r.height < 43.5 || r.width < 35.5); }).map(b => (b.textContent || b.className).trim().slice(0, 20)).slice(0, 5)"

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
      reset = "S.sheet = null; renderSheet(); S.svUndo = null; "
      # tests lisibles sur de vraies charges : développé couché à 82,5 kg, squat à 100
      await pg.evaluate(SEED)
      await A("window.exp = o => { setProfileKeys(Object.assign({ expert: false, xRir: false, xRamp: false, xRampN: 0, xRampQui: 'un', xRampVide: false, xRampK: {}, xRampVu: false }, o || {})); }; window.top_ = (i, w) => { svPend(i, SVR.typePending(svRows(i), 0, 'w', w)); render(); }")

      # ---- éteint : rien de nouveau ----
      await A("exp(); go('Pecs / Dos')"); await pg.wait_for_timeout(250)
      check("éteint : ni pastille, ni bouton, ni panneau", await J("$$('.xrp, .svxr, .xmb, .xmp').length") == 0)

      # ---- Réglages › Séance : l'essentiel dessous, puis la page complète ----
      await A(reset + "S.tab = 'reglages'; S.rgP = 'seance'; render(); scrollTo(0, 0)"); await pg.wait_for_timeout(200)
      ligne = lambda i: f".rglrow[data-id={i}]"
      check("réglages : une seule ligne « Mode expert », éteinte", await J("[$$('.rglrow[data-id=expert]').length, $$('.rglrow[data-id=effort], .rglrow[data-id=montee]').length, $('.rglrow[data-id=expert] .ptog').getAttribute('aria-checked')]") == [1, 0, "false"])
      await tap(ligne("expert") + " .ptog")
      check("le bloc « Mode expert » est tout en haut", await J("$('.rgpage .rglrow').dataset.id") == "expert")
      check("allumé : effort, montée et « Tous les réglages expert », rien de coché d'avance", await J("['effort', 'montee', 'toutexpert'].map(x => $$('.rglrow[data-id=' + x + ']').length).concat([xpOn('xRir'), xpOn('xRamp')])") == [1, 1, 1, False, False])
      await shot("02-reglages")
      await tap(ligne("effort") + " .ptog"); await tap(ligne("montee") + " .ptog"); await tap(ligne("toutexpert"))
      t = await txt(".rgpage"); check("page « Mode expert » : les deux parties, et rien qui ne marche pas encore", all(x in t for x in ["Mode expert", "Effort par série (RIR)", "Montée en charge", "Nombre de séries", "Quels exercices", "Commencer barre vide", "40 · 60 · 70 kg"]) and not re.search("Tempo|Pourcentage|Points de force", t), t); await shot("01-mode-expert")
      await tap(ligne("effort") + " .rgi"); t = await txt(".rgpage"); check("une seule liste de cinq lignes", await J("[$$('.xrl').length, $$('.xrl .xrli').length]") == [1, 5]); check("« Reps en réserve » : les cinq mots", all(x in t for x in ["Aucune", "Une de plus", "Deux de plus", "Trois de plus", "Quatre ou plus", "vise souvent 1 à 3"]), t); await shot("03-les-couleurs")
      await A("S.rgP = 'montee'; S.mtE = 40; render()"); t = await txt(".rgpage"); check("essai à 40 kg : barre vide, puis 30 kg", all(x in t for x in ["20 kg", "barre vide", "30 kg", "5 par côté"]), t); await shot("15-essayer")
      check("deux lignes : pas de 85 %", "85 %" not in t); await tap("[data-act=mtEss][data-v='1']"); check("+ : 42,5 kg", "42,5 kg" in await txt(".xmc")); await A("S.mtE = 82.5; render()"); check("trois lignes : les 85 % sont dits", "85 %" in await txt(".rgpage"))

      # ---- l'effort en couleur ----
      await A("exp({ expert: true, xRir: true }); go('Pecs / Dos'); top_(0, 82.5)"); await pg.wait_for_timeout(250)
      B = "$$('.svblk')[0].querySelectorAll('.xrp')"
      check("buts : 2, 2, 1, pastilles vides", await J(f"[...{B}].map(x => x.textContent + (x.classList.contains('on') ? '!' : ''))") == ["2", "2", "1"])
      await tap(".svblk .svxr[data-act=xrAsk]"); check("« Il t'en restait combien ? »", "Il t'en restait combien ?" in await txt(".pdm")); await shot("05-changer")
      await tap("[data-act=xrSet][data-v='3']"); check("noté 3 : pastille pleine, la série n'est pas cochée", await J(f"[{B}[0].className, L().ex[0].sets.length]") == ["xrp e3 on", 0])
      await tap(".svblk button.svco[data-act=svOk]"); check("cochée : le 3 est gardé avec la série", await J("L().ex[0].sets[0].rir") == 3)
      await tap(".svblk .svxr[data-act=xrAsk]"); await tap("[data-act=xrSet][data-v='3']"); check("retoucher sa réponse l'enlève : « ? », sans rien demander d'autre", await J(f"[L().ex[0].sets[0].rir, {B}[0].textContent]") == [None, "?"])
      await tap(".svblk .svxr[data-act=xrAsk]"); await tap("[data-act=xrInfo]"); check("l'explication, puis retour", "demande-toi" in await txt(".pdm")); await tap(".pdgo"); check("retour à la question", "combien" in await txt(".pdm h2")); await A(reset); await shot("04-dans-la-seance")
      await A("updW(w => { w.rirOn = false; }); render()"); check("« juste aujourd'hui, non » passe avant", await J("$$('.xrp').length") == 0)
      await A("exp({ expert: false, xRir: true }); go('Pecs / Dos')"); check("mode expert éteint : la colonne part, le choix reste", await J("[$$('.xrp').length, profile().xRir]") == [0, True])

      # ---- la montée en charge ----
      await A("exp({ expert: true, xRamp: true }); go('Pecs / Dos'); top_(0, 82.5)"); await pg.wait_for_timeout(250)
      check("un seul bouton, au premier exercice : 40 · 60 · 70", await J("$$('.xmb').map(x => x.textContent.trim())") == ["40 · 60 · 70"]); vol = await J("[nset(), $$('.svstats b')[1].textContent]")
      await tap(".xmb"); check("la bulle, la première fois", "avant 82,5 kg" in await txt(".pdm")); await shot("06-bulle"); await tap("[data-act=mtSee]")
      t = await txt(".xmp"); check("le panneau : charges, reps, disques, « pas comptée »", all(x in t for x in ["40 kg", "10 reps", "10 par côté", "60 kg", "20 par côté", "70 kg", "25 par côté", "pas comptée"]), t); check("trois barres dessinées", await J("$$('.xmd svg').length") == 3); await shot("07-ouverte")
      await tap("[data-act=mtTick]"); check("cochée : verte, jamais comptée, le petit repos part", await J("[$$('.xmp .svok.on').length, nset(), $$('.svstats b')[1].textContent, !!REST.end]") == [1] + vol + [True]); await A("restStop(); setProfileKeys({ wuStats: true }); render()")
      check("même avec « Compter l'échauffement »", await J("[nset(), $$('.svstats b')[1].textContent]") == vol); await A("setProfileKeys({ wuStats: false }); render()")
      await tap("[data-act=mtEdit][data-r='1']"); await shot("11-modifier"); await tap("[data-act=mtStep][data-f=w][data-v='1']"); await tap("[data-act=mtStep][data-f=r][data-v='-1']")
      check("modifiée pour aujourd'hui, rien de gardé", await J("[mtEx(L(), 0).L[1].t, mtEx(L(), 0).L[1].r, Object.keys(profile().xRampK || {}).length]") == ["62,5 kg", 5, 0])
      await tap("[data-act=mtKeep]"); check("gardée seulement en le demandant", await J("Object.values(profile().xRampK)[0].L[1]") == [62.5, 5]); await tap("[data-act=svUndo]"); check("annuler l'oublie", await J("Object.keys(profile().xRampK || {}).length") == 0)
      await tap("[data-act=mtEdit][data-r='1']"); await tap("[data-act=mtRm]"); check("retirée", await J("$$('.xmr').length") == 2); await tap("[data-act=svUndo]"); check("puis revenue", await J("$$('.xmr').length") == 3)
      await tap("[data-act=mtInfo]"); check("le petit i", "À quoi ça sert" in await txt(".pdm")); await shot("12-petit-i"); await tap("[data-act=mtHide]")
      check("cachée, avec les deux boutons", await J("[$$('.xmp, .xmb').length, $$('#svUndo button').map(b => b.textContent)]") == [0, ["Annuler", "Ne plus la montrer"]]); await shot("13-cachee"); await A("S.svUndo = null; render()")
      await A("ACT.svExMenu({ dataset: { i: '0' } })"); check("⋯ : « Remettre la montée »", "Remettre la montée" in await txt(".pdm")); await shot("14-retrouver"); await tap("[data-act=mtBack]"); check("remise et ouverte", await J("$$('.xmp .xmr').length") == 3)
      await tap(".svblk button.svco[data-act=svOk]"); check("première vraie série : la montée s'efface", await J("$$('.xmp, .xmb').length") == 0)
      await A("go('Pecs / Dos'); top_(0, 25)"); check("25 kg : rien, et l'appli le dit", "Pas besoin de montée" in await txt(".xmn")); await shot("09-pas-besoin")
      await A("go('Pecs / Dos'); top_(0, 82.5); ACT.mtTap({ dataset: { i: '0' } }); ACT.mtTick({ dataset: { i: '0', r: '0' } }); restStop(); ACT.svOk({ dataset: { i: '0', r: '0' } })"); await A("ACT.finishW()"); check("séance finie : aucune marque, une seule série", await J("(w => [w.ex.some(e => 'ru' in e), w.ex.reduce((t, e) => t + e.sets.length, 0)])(workouts().sort((a, b) => b.start - a.start)[0])") == [False, 1])
      await A("setProfileKeys({ uW: 'lb' }); go('Pecs / Dos'); top_(0, 185 * 0.45359237)"); check("livres : 185 lb donne 85, 135 et 155 lb, comme les disques", await J("$$('.xmb').map(x => x.textContent.trim())") == ["85 · 135 · 155"])
      # en livres sous un fuseau européen, l'appli pose une fois « Passer en kg ? » (350 ms après le départ) : on attend et on ferme, sinon elle couvre la suite
      await pg.wait_for_timeout(600); await A("S.sheet = null; renderSheet(); setProfileKeys({ uW: 'kg' })")

      # ---- relecture du 31/12 : la barre, la charge qui change, les cas où elle ne sort pas ----
      await A("""window.seule = (ids, plan) => { const d = clone(Store.get('program', {})); d.templates.Essai = { ex: ids, sets: Object.fromEntries(ids.map(i => [i, 3])), plan: plan || {} }; Store.set('program', d); go('Essai'); };
        window.nom = n => Object.keys(EX).find(i => EX[i].name === n); window.L0 = i => { const x = mtEx(L(), i || 0); return x ? x.none || x.L.map(l => (l.on ? 'v' : '') + l.n + (l.side ? ' ' + l.side : '')) : null; }""")
      await A("exp({ expert: true, xRamp: true, xRampVu: true }); setProfileKeys({ bars: { smith: 25 } }); seule([nom('Squat pieds avancés (Smith machine)')]); top_(0, 45)"); check("Smith de 25 kg, série à 45 : on part de la barre", await J("L0()") == ["25 barre vide", "30 2,5 par côté"])
      await tap(".xmb"); check("et le panneau le montre", "barre vide" in await txt(".xmp")); await A("fold()"); await pg.wait_for_timeout(300); await shot("16-smith")
      await A("seule([nom('Développé militaire debout (barre)')]); top_(0, 35)"); check("barre que le catalogue ne nomme pas : la barre droite", await J("L0()") == ["20 barre vide", "25 2,5 par côté"])
      await A("seule([nom('Squat (trap bar)')]); top_(0, 82.5)"); check("barre spéciale : aucun disque annoncé", await J("L0()") == ["40", "60", "70"])
      await A("seule([nom('Squat sumo (haltère)')]); top_(0, 28)"); check("un seul haltère : pas de « un dans chaque main »", await J("L0()") == ["14", "20"])
      await A("go('Pecs / Dos'); top_(0, 82.5); MTX.open(0)"); await tap("[data-act=mtTick]"); await A("restStop(); top_(0, 120)"); check("charge changée après une coche : la ligne faite reste, les autres suivent", await J("mtEx(L(), 0).L.map(l => (l.on ? 'v' : '') + l.n)") == ["v40", "90", "100"])
      await A("pdLater(0); render()"); check("« Faire plus tard » : la montée commencée suit son exercice", await J("(i => [i > 0, mtEx(L(), i).L[0].on])(ids().indexOf('bench_press'))") == [True, True])
      await A("go('Pecs / Dos'); top_(0, 82.5); updW(w => { w.ex[0].ss = 'A'; w.ex[1].ss = 'A'; }); render()"); check("superset : pas de montée", await J("$$('.xmp, .xmb').length") == 0)
      await A("go('Pecs / Dos'); top_(0, 82.5); updW(w => { w.ten = { id: 'bench_press' }; }); render()"); check("« Finir en 10 minutes » : pas de montée", await J("$$('.xmp, .xmb').length") == 0)
      await A("go('Pecs / Dos', w => { w.light = true; })"); check("semaine légère : la montée reste sous la charge du jour", await J("(x => !!x && !!x.L && x.L.length > 0 && x.L.every(l => l.w < svRows(0)[0].vals.w))(mtEx(L(), 0))") is True)
      await A("""go('Pecs / Dos'); top_(0, 82.5); MTX.tick(0, 0); restStop(); const t = Date.now() - 9 * 36e5; updW(w => { w.ex[0].sets.push({ w: 82.5, r: 6, t }); w.start = t - 36e5; });
        window.lid = L()._id; const o = clone(L()); o.touch = t; delete o._id; Store.docs[lid] = o; autoCloseCheck()""")
      check("fermée toute seule : aucune marque de montée", await J("[!!Store.get(lid).live, Store.get(lid).ex.some(e => 'ru' in e)]") == [False, False]); await A("autoReopen(lid); render()"); check("rouverte : la coche est revenue", await J("Object.keys(L().ex[0].ru.D)") == ["0"])
      await A("exp(); seule(['bench_press'], { bench_press: [{ t: 'w', r: [8, 10] }, { t: 'w', r: [8, 10] }, { t: 'n', r: [6, 8] }] })"); check("sans mode expert, deux séries W : sous la charge, jamais sous la barre, aucun bouton", await J("(r => [r[0].vals.w >= 20 && r[0].vals.w < r[1].vals.w && r[1].vals.w < r[2].vals.w, $$('.xmb, .xmp').length])(svRows(0))") == [True, 0])
      await A("const d = clone(Store.get('program', {})); d.progs = { mine: { adv: { rirOn: true } } }; d.active = 'mine'; Store.set('program', d); go('Pecs / Dos')"); check("RIR allumé à la main dans le programme, sans mode expert : la colonne de pastilles", await J("[xpAll(), $$('.svblk')[0].querySelectorAll('.xrp').length]") == [False, 3])
      await pg.evaluate(SEED); await A("setProfileKeys({ bars: {} })")

      # ---- langues, à 320 points ----
      # en portugais, « séries » s'écrit comme en français
      FR = re.compile(r"\b(montée|barre vide|par côté|pas comptée|combien|réserve|séries|Garder|Retirer|chaque main)\b"); FRPT = re.compile(FR.pattern.replace("séries|", "")); VU = "(document.querySelector('#sheet .pdm') || document.querySelector('.rgpage') || document.querySelector('.svlive')).innerText"
      for lg in ["en-US", "en-GB", "es-ES", "es-MX", "de-DE", "it-IT", "pt-BR"]:
        await pg.evaluate(f"() => localStorage.setItem('muscu_lang', '{lg}')"); await pg.reload(); await pg.wait_for_timeout(1800); await pg.set_viewport_size({"width": 320, "height": 640}); await pg.evaluate(SEED); out = []
        await A("setProfileKeys({ expert: true, xRir: true, xRamp: true, xRampVu: false, xRampK: {} }); go('Pecs / Dos'); svPend(0, SVR.typePending(svRows(0), 0, 'w', 82.5)); render()")
        for (n, x) in [("bulle", "ACT.mtTap({ dataset: { i: '0' } })"), ("panneau", "ACT.mtSee()"), ("modifier", "ACT.mtEdit({ dataset: { i: '0', r: '1' } })"), ("info", "ACT.mtInfo({ dataset: { i: '0' } })"), ("effort", "ACT.xrAsk({ dataset: { i: '0', r: '0' } })"), ("reserve", "ACT.xrInfo()"),
                       ("expert", reset + "S.tab = 'reglages'; S.rgP = 'expert'; render()"), ("essai", "S.rgP = 'montee'; render()")]:
          await A(x); await pg.wait_for_timeout(220); t = await J("$('.xmp').innerText" if n == "panneau" else VU); w = await pg.evaluate(WIDE)
          if isinstance(t, str) and (t.startswith("ERREUR") or (FRPT if lg.startswith("pt") else FR).search(t)): out.append((n, t[:260]))
          if w: out.append((n, "dépasse", w))
          if SHOTS and lg in ("de-DE", "en-US"): await pg.screenshot(path=os.path.join(SHOTS, f"L-{lg}-{n}.png"))
        check(f"{lg} : tout est traduit et rien ne dépasse à 320 points", not out, out[:6]); await pg.set_viewport_size({"width": 390, "height": 844})
      check("aucune erreur JavaScript", not errs, errs); await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} en échec"); [print("  -", x) for x in RES["bad"]]
  sys.exit(1 if RES["bad"] else 0)
if __name__ == "__main__": asyncio.run(main())
