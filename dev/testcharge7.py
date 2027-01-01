# Le conseil de charge (lot 7 du cahier « la séance et les réglages », 31/12/2026) : src/charge.js.
# Les calculs sont vérifiés dans mobile/src/data/charge.test.ts ; ici les écrans, touchés pour de vrai, dans les 8 langues pour les textes.
# Lancer : cd dev && python3 build.py --local && PORT=8954 python3 testcharge7.py   (captures : SHOTS=<dossier>, DARK=1, PWA=1)
import asyncio, json, os, socket, subprocess, sys, time
from testmodifseance import CHROME, D
PAGE = "dist/index.html" if os.environ.get("PWA") else "index.local.html"
PORT = int(os.environ.get("PORT", "8954")); SHOTS = os.environ.get("SHOTS", ""); DARK = bool(os.environ.get("DARK"))
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:600]})" if info != "" and not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
SEED = r"""() => { const J = 864e5;
  window.IDS = ['bench_press', 'hammer_rope', 'lat_raise_cable', 'cable_crunch', 'tri_oh_cable'];
  const S1 = (w, ...r) => r.map((x, k) => ({ w, r: x, rir: null, wu: false, t: k }));
  window.seed = o => { o = o || {}; S.sheet = null; renderSheet(); S.sv = null; S.svUndo = null; restStop(); workouts().forEach(w => Store.del(w._id));
    Store.set('program', { only: true, templates: { 'Pecs / Dos': { ex: IDS, sets: Object.fromEntries(IDS.map(i => [i, 3])) } }, ranges: Object.fromEntries(IDS.map(i => [i, [6, 8]])) });
    Store.set('profile', Object.assign({ pv: 1 }, o.p)); const put = (d, ex) => { const t = Date.now() - d * J; Store.set('w-' + t, { live: false, name: 'Pecs / Dos', start: t, end: t + 36e5, warm: {}, notes: '', ex }); };
    [3, 6, 9, 12].forEach((d, k) => put(d, [{ id: 'bench_press', sets: S1(o.top || 80, 7, 6, 6) }, { id: 'hammer_rope', sets: k ? S1(47.5, 8, 8, 8) : S1(50, 15, 15, 14) }, { id: 'lat_raise_cable', sets: k ? S1(80, 6, 6, 6) : S1(80, 5, 5, 4) }, { id: 'tri_oh_cable', sets: S1(102.5, 7, 7, 7 + (3 - k)) }]));
    put(35, [{ id: 'cable_crunch', sets: S1(80, 8, 8, 7) }]);
    ACT.startW({ dataset: { v: 'Pecs / Dos' } }); if (o.ss) updW(w => { w.ex[0].ss = 'A'; w.ex[1].ss = 'A'; }); S.tab = 'workout'; S.sheet = null; renderSheet(); render(); };
  uTripAsk = () => null; window.gris = i => svRows(i).filter(r => r.kind !== 'w').map(r => r.vals.w + '×' + r.vals.r).join(' '); if (typeof setSndKeys === 'function') setSndKeys({ voiceAsked: true }); }"""
LINE = "[...document.querySelectorAll('.cdl')].map(x => x.innerText.replace(/\\s+/g, ' ').trim())"
WIDE = "(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#sheet .pdm *, .cdl, .cdl *, .svpan *, .rgpage *, .rgcard *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map(e => e.className + ':' + e.textContent.slice(0, 30)).slice(0, 5); })()"
CUT = "[...document.querySelectorAll('.svprev, .svbox')].filter(e => e.getBoundingClientRect().width && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent).slice(0, 5)"

async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", bypass_csp=True)
      await ctx.add_init_script(f"localStorage.setItem('muscu_lang', localStorage.getItem('muscu_lang') || 'fr-FR'); localStorage.setItem('muscu_theme', '{'sombre' if DARK else 'clair'}')")
      pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:260]}"
      async def tap(sel, wait=250): await pg.locator(sel).first.click(timeout=4000); await pg.wait_for_timeout(wait)
      async def shot(n):
        if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=f"{SHOTS}/{n}.png")
      async def start(o="{}"): await J(f"(seed({o}), 1)"); await pg.wait_for_timeout(300)
      await pg.goto(f"http://127.0.0.1:{PORT}/{PAGE}"); await pg.wait_for_function("typeof Store !== 'undefined' && Store.loaded"); await pg.evaluate(SEED); await start()

      # 1) la ligne au-dessus des séries : quatre cas seulement
      L = await J(LINE)
      check("quatre lignes, une par cas ; rien sur l'exercice qui progresse", L == ["= 3 séances sans progrès à 80 kg − 10 % et on remonte Autres choix", "▲ 55 kg · 15 reps au lieu de 8 la dernière fois : on monte de 10 %", "▼ 77,5 kg · aucune série n'a atteint 6 reps la dernière fois", "↺ Reprise après 5 semaines · on repart à 65 kg"], L)
      check("charges en gris : les mêmes que la ligne", [await J(f"gris({i})") for i in range(4)] == ["80×8 80×7 80×7", "55×6 55×6 55×6", "77.5×6 77.5×6 77.5×6", "65×8 65×8 65×7"])
      check("un seul bouton mis en avant", await pg.locator(".cdl .cdgo").count() == 1); await shot("1-lignes")
      # 2) − 10 % d'un tap, puis Annuler
      await tap(".cdl .cdgo"); check("− 10 % : 72,5 kg aujourd'hui, la ligne s'en va", await J("gris(0)") == "72.5×8 72.5×8 72.5×8" and len(await J(LINE)) == 3); await shot("2-moins-dix")
      await tap(".svundo button"); check("Annuler : tout revient", await J("gris(0)") == "80×8 80×7 80×7" and len(await J(LINE)) == 4)
      # 3) Autres choix : quatre lignes, rien de coché d'avance
      await tap(".cdl .cdmo", 500); t = await J("[...document.querySelectorAll('#sheet .cdc button')].map(b => b.innerText.replace(/\\n+/g, ' | '))")
      check("quatre choix, chacun dit ce qu'il fait", t == ["− 10 % et on remonte | Aujourd'hui 72,5 kg, puis on remonte", "Changer les reps | 8 à 12 reps au lieu de 6 à 8, à 75 kg", "Remplacer l'exercice | Même muscle, autre mouvement", "Garder 80 kg | Je réessaie encore"], t)
      check("rien de coché d'avance", await pg.locator("#sheet .cdc .sel, #sheet .cdc [aria-pressed=true]").count() == 0); await shot("3-choix")
      await tap("#sheet .cdc button:nth-child(2)", 400); check("changer les reps : 75 kg × 10, fourchette 8 à 12", await J("gris(0)") == "75×10 75×10 75×10" and await J("repRange('bench_press')") == [8, 12])
      await tap(".svundo button"); check("Annuler : fourchette 6 à 8", await J("repRange('bench_press')") == [6, 8])
      await tap(".cdl .cdmo", 500); await tap("#sheet .cdc button:nth-child(4)", 400); check("garder : même charge, la ligne s'en va", await J("gris(0)") == "80×8 80×7 80×7" and len(await J(LINE)) == 3)
      await tap(".svundo button"); await tap(".cdl .cdmo", 500); await tap("#sheet .cdc button:nth-child(3)", 600); check("remplacer : la fenêtre des remplaçants s'ouvre", "Remplacer" in (await pg.locator("#sheet").inner_text()), (await pg.locator("#sheet").inner_text())[:200])
      # 4) première série de travail : la ligne a servi ; la charge du jour est suivie
      await start(); await J("(updW(o => { o.ex[0].sets.push({ w: 85, r: 6, t: Date.now() }); }), render(), 1)"); await pg.wait_for_timeout(200)
      check("une série faite : plus de ligne, les suivantes reprennent 85 kg", len(await J(LINE)) == 3 and (await J("gris(0)")).startswith("85×6 85×"), await J("gris(0)"))
      # 4 bis) « Cocher » et « Je les ai faites » (bilan) : enregistré = affiché, série par série (relecture du 31/12)
      REST, DONE = "svRows(%d).filter(r => !r.logged && r.kind !== 'w').map(r => r.vals.w + '×' + r.vals.r)", "%s.ex.find(e => e.id === IDS[%d]).sets.filter(z => !z.wu).slice(1).map(z => z.w + '×' + z.r)"
      CAS = [("− 10 %", 0, "ACT.cdLess({ dataset: { i: '0' } })"), ("reps changées", 0, "CDX.pick(0, 'reps')"), ("charge suivie (85 tapé)", 0, "updW(o => { o.ex[0].pend = [{ k: 'n', w: 85 }, { k: 'n' }, { k: 'n' }]; })"), ("conseil coupé en route", 1, "setProfileKeys({ cdOff: true })")]
      for nom, i, act in CAS:
        for ou in ("Cocher", "bilan"):
          await start(); await J("(updW(o => { o.start -= 40 * 6e4; }), render(), 1)"); await J(f"({act}, render(), 1)"); await pg.wait_for_timeout(200); await tap(f"[data-act=svOk][data-i='{i}'][data-r='0']"); vu = await J(REST % i)
          if ou == "Cocher":
            await tap(f"[data-act=svOk][data-i='{i + 1}'][data-r='0']", 900); await tap(".koubli [data-act=koOk]", 300); fait = await J(DONE % ("liveWorkout()", i))
          else:
            sid = await J("liveWorkout()._id"); await J("(fsGo(), 1)"); await pg.wait_for_timeout(700); await J(f"(fsTogKey('done:' + IDS[{i}]), 1)"); fait = await J(DONE % (f"Store.get('{sid}')", i))
          check(f"{ou}, {nom} : enregistré = affiché", len(vu) == 2 and fait == vu, [vu, fait])
      # 4 ter) messages du bas : jamais l'un sur l'autre, jamais hors de l'écran
      RC = "['.toast', '.koubli .kob', '#svUndo', '#restBar'].map(k => document.querySelector(k)).filter(Boolean).map(x => { const r = x.getBoundingClientRect(); return [x.id || x.className, Math.round(r.top), Math.round(r.bottom)]; }).filter(r => r[2] > r[1])"
      def pile(L, H): return len(L) >= 3 and all(a[1] >= 0 and a[2] <= H for a in L) and all(a[2] <= b[1] + 1 or b[2] <= a[1] + 1 for k, a in enumerate(L) for b in L[k + 1:])
      for w, h in ((390, 844), (375, 667), (360, 640), (320, 568)):
        await pg.set_viewport_size({"width": w, "height": h}); await J("(koHide(), S.svUndo = null, 1)"); await start(); await J("(updW(o => { o.start -= 40 * 6e4; }), render(), 1)")
        await tap("[data-act=svOk][data-i='0'][data-r='0']"); await tap("[data-act=svOk][data-i='1'][data-r='0']", 900); await J("(svUndoShow('72,5 kg aujourd\\'hui', () => {}), toast('🏆 Nouveau record : charge max !'), 1)"); await pg.wait_for_timeout(300); L = await J(RC)
        check(f"{w} px : « Annuler » après le rappel, record en plus : rien ne se recouvre", any("kob" in str(x[0]) for x in L) and pile(L, h), L); await shot(f"7-pile-{w}")
        await J("(openSheet(() => '<div>essai</div>'), 1)"); await pg.wait_for_timeout(350); await J("(closeSheet(), 1)"); await pg.wait_for_timeout(700); L = await J(RC); check(f"{w} px : une fenêtre ouverte puis fermée, « Cocher » reste à l'écran", any("kob" in str(x[0]) for x in L) and pile(L + [["x", 0, 0]], h), L)
        # clavier de chiffres ouvert (relecture du 01/01) : « Cocher » au-dessus de lui, ou gardé jusqu'à sa fermeture s'il n'y a pas la place
        await J("(koHide(), S.svUndo = null, document.querySelectorAll('.toast').forEach(x => x.remove()), 1)"); await start(); await J("(updW(o => { o.start -= 40 * 6e4; }), render(), 1)")
        await tap("[data-act=svOk][data-i='0'][data-r='0']"); await tap("[data-act=svCell][data-i='1'][data-r='0'][data-f='w']", 700); await tap(".svpad [data-act=svKey][data-v='5']", 80); await tap(".svpad [data-act=svKey][data-v='0']", 80); await tap(".svpad [data-act=svNext]", 600); await tap(".svpad [data-act=svNext]", 900)
        VU = "(() => { const b = document.querySelector('.koubli button'); if (!b) return 'absent'; const r = b.getBoundingClientRect(), e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return r.top >= document.querySelector('.svhdr').getBoundingClientRect().bottom && e === b ? 'touchable' : getComputedStyle(b).visibility === 'hidden' ? 'attend' : 'caché'; })()"
        v = await J(VU); check(f"{w} px, clavier ouvert : « Cocher » se touche, ou attend", v == ("touchable" if h > 700 else "attend"), v); await shot(f"7-clavier-{w}")
        if h < 700: await pg.wait_for_timeout(8500); check(f"{w} px : il attend toujours après 8 secondes", await J(VU) == "attend", await J(VU))
        await tap("[data-act=svPadClose]", 900); v = await J(VU); check(f"{w} px, clavier fermé : « Cocher » se touche", v == "touchable", v)
        n = await J("liveWorkout().ex[0].sets.length"); await tap(".koubli button", 300); check(f"{w} px : « Cocher » note les séries oubliées", await J("liveWorkout().ex[0].sets.length") > n and await J(VU) == "absent")
      # séance changée pendant que « Cocher » attend (relecture du 01/01) : il reste sur SON exercice, ou ne dit plus rien
      await pg.set_viewport_size({"width": 320, "height": 568})
      QUI = "(() => { const k = document.querySelector('.koubli'); return k ? [k.querySelector('b').textContent, KO.cur.i, KO.cur.id] : null; })()"
      for nom, geste, attendu in (
        ("mis à plus tard", "updW(o => { const e = o.ex.shift(); e.put = 1; o.ex.push(e); })", None),
        ("repoussé à la fin", "updW(o => { o.ex.push(o.ex.shift()); })", None), ("précédé d'un autre", "updW(o => { o.ex.unshift(o.ex.pop()); })", "1"),
        ("retiré", "updW(o => { o.ex.shift(); })", None),
        ("série 1 décochée", "updW(o => { o.ex[0].sets = []; })", None),
        ("même exercice ajouté avant", "updW(o => { const c = clone(o.ex[0]); c.sets = []; delete c.pend; o.ex.unshift(c); })", "1")):
        await J("(koHide(), S.svUndo = null, 1)"); await start(); await J("(updW(o => { o.start -= 40 * 6e4; }), render(), 1)")
        await tap("[data-act=svOk][data-i='0'][data-r='0']"); await tap("[data-act=svCell][data-i='1'][data-r='0'][data-f='w']", 700); await tap(".svpad [data-act=svNext]", 700); await tap(".svpad [data-act=svNext]", 900)
        a = await J(QUI); cache = await J(VU); idk = a and a[2]; await J(f"({geste}, render(), 1)"); await tap("[data-act=svPadClose]", 900); v = await J(QUI); n = await J("liveWorkout().ex.length")
        bon = v is None if attendu is None else v == [a[0], 1, idk]
        check(f"320 px, en attente puis exercice {nom} : {'plus de rappel' if attendu is None else 'le rappel le suit'}", cache == "attend" and bon, [cache, a, v])
        if v: # « Cocher » note bien dans cet exercice-là, et seulement lui
          av = await J("liveWorkout().ex.map(e => e.sets.length)"); await tap(".koubli button", 300); ap = await J("liveWorkout().ex.map(e => e.sets.length)"); check(f"320 px, exercice {nom} : « Cocher » note dans le bon", [k for k in range(n) if ap[k] != av[k]] == [v[1]], [av, ap])
      # barre de repos + clavier : la ligne touchée finit toujours visible, d'où qu'elle parte (elle restait parfois derrière la barre) ; écran court : entre la barre et le clavier
      for w, h in ((390, 844), (375, 667), (360, 640), (375, 553), (320, 568)):
        await pg.set_viewport_size({"width": w, "height": h}); mal = []
        for y in (100, 200, 270, 315, 340, 420, 520):
          await pg.evaluate("y => { if (svSt().focus) svClose(); if (!document.getElementById('restBar')) restStart(150); const e = document.querySelector(\".svrw[data-i='1'][data-r='0']\"); window.scrollBy(0, e.getBoundingClientRect().top - y); svOpenCell(1, 0, 'r'); }", y); await pg.wait_for_timeout(900)
          v = await pg.evaluate("() => { const r = document.querySelector(\".svrw[data-i='1'][data-r='0']\").getBoundingClientRect(), P = document.querySelector('.svpad').getBoundingClientRect().top, B = document.querySelector('#restBar').getBoundingClientRect(), sous = r.top >= B.bottom, b = sous ? P : Math.min(P, B.top), hd = sous ? B.bottom : document.querySelector('.svhdr').getBoundingClientRect().bottom; return [Math.round(r.top), Math.round(r.bottom), Math.round(b), Math.round(hd)]; }")
          if v[1] > v[2] or v[0] < v[3]: mal.append([y, v])
        check(f"{w} : clavier et repos ouverts, la ligne touchée reste visible", mal == [], mal)
      await pg.evaluate("svClose(); restStop()")
      # fenêtre ouverte pendant un repos : la barre, sur une ligne, ne couvre rien de la fenêtre (elle cachait « OK » et la poignée du 1er exercice), même très haute
      for w, h in ((390, 844), (375, 667), (375, 553), (320, 568)):
        await pg.set_viewport_size({"width": w, "height": h}); await pg.evaluate("restStart(150); ACT.editW()"); await pg.wait_for_timeout(500)
        VF = "(() => { const B = document.querySelector('#restBar').getBoundingClientRect(), F = document.querySelector('#sheet .sheet').getBoundingClientRect(), libre = q => { const e = document.querySelector(q), r = e.getBoundingClientRect(), x = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return e === x || e.contains(x); }; return [B.bottom <= F.top, libre('#sheet [data-act=closeSheet]'), libre('.edith'), libre('#restBar button.main'), [...document.querySelectorAll('#restBar button')].filter(b => b.offsetHeight).every(b => b.getBoundingClientRect().height >= 43.5)]; })()"
        v = await J(VF); await pg.evaluate("openSheet(() => '<button data-act=\"closeSheet\">OK</button><span class=\"edith\">x</span>' + '<p>ligne</p>'.repeat(60))"); await pg.wait_for_timeout(400); g = await J(VF)
        check(f"{w}×{h} : « Réorganiser » pendant un repos, rien n'est caché ; fenêtre très haute aussi", v == [True] * 5 and g == [True] * 5, [v, g]); await pg.evaluate("(closeSheet(), restStop())"); await pg.wait_for_timeout(200)
      # pages entières et menus pendant un repos : la fenêtre va du haut au bas de l'écran (page) ou se centre sous la barre (menu), et le titre commence juste sous la barre (il descendait à 207 points, un grand vide au-dessus)
      for w, h in ((390, 844), (375, 667), (320, 568), (820, 1180)):
        await pg.set_viewport_size({"width": w, "height": h}); mal = []
        for nom, ouvre in (("Autre exercice", "S.pdI = 0; ACT.pdOther({ dataset: { i: '0' } })"), ("Note et réglage", "S.pdI = 0; ACT.pdBookPage({ dataset: { i: '0' } })"), ("Ajouter un échauffement", "ACT.wuOpen(); ACT.wuAddOpen()"), ("30 minutes", "S.pdT = { name: liveWorkout().name, m: 30, add: false }; S.pdT.P = pdPlan(S.pdT.name); S.pdT.L = pdFit(S.pdT.P, 30); openSheet(pdCutSheet)"), ("menu", "ACT.svExMenu({ dataset: { i: '0' } })"), ("menu Ordre", "ACT.svExMenu({ dataset: { i: '0' } }); ACT.pdMore({ dataset: { i: '0' } })")):
          await pg.evaluate("o => { S.sheet = null; renderSheet(); restStart(150); (0, eval)(o); }", ouvre); await pg.wait_for_timeout(450)
          v = await J("(() => { const s = document.querySelector('#sheet .sheet'), t = document.querySelector('#sheet h2'); if (!s || !t) return null; s.scrollTop = 0; const B = document.querySelector('#restBar').getBoundingClientRect(), F = s.getBoundingClientRect(), H = t.getBoundingClientRect(); return { page: !!s.querySelector('.pdpage'), barre: Math.round(B.bottom), titre: Math.round(H.top), haut: Math.round(F.top), bas: Math.round(innerHeight - F.bottom) }; })()")
          if not v or v["titre"] < v["barre"] or (v["page"] and (v["titre"] - v["barre"] > 30 or v["haut"] != 0 or v["bas"] != 0)) or (not v["page"] and v["haut"] < v["barre"]): mal.append([nom, v])
        check(f"{w}×{h} : pages entières et menus pendant un repos, le titre est juste sous la barre, aucun vide", mal == [], mal)
      await pg.evaluate("(closeSheet(), restStop())"); await pg.set_viewport_size({"width": 320, "height": 568})
      # le chrono d'un exercice au nom long : une ligne tant qu'une fenêtre est ouverte ; les boutons ne passent jamais sur le temps, même en allemand
      v = await J("(() => { const e = document.createElement('div'); e.className = 'restbar svchbar'; e.id = 'essaiChrono'; e.innerHTML = '<div class=\"restin\"><div class=\"grow\"><span class=\"svchl\">Étirement de la grenouille (adducteurs, à quatre pattes)</span><div class=\"svchrow\"><b>0:12</b></div></div><button>■</button><button class=\"main\">Fini</button></div>'; document.body.appendChild(e); ACT.editW(); const r = [Math.round(e.getBoundingClientRect().bottom), Math.round(document.querySelector('#sheet .sheet').getBoundingClientRect().top)]; e.remove(); closeSheet(); return r; })()")
      check("320 : chrono d'un exercice au nom long, la fenêtre commence sous la barre", v[0] <= v[1], v); await pg.wait_for_timeout(300)
      LIB = "(() => { const g = document.createRange(); g.selectNodeContents(document.querySelector('#restBar .svrl b')); return Math.round(document.querySelector('#restBar button').getBoundingClientRect().left - g.getBoundingClientRect().right); })()"; mal = []
      for lg, mot in (("fr", "Passer"), ("de", "Überspringen")):
        for w in (320, 360, 390):
          await pg.set_viewport_size({"width": w, "height": 640})
          for ou, ouvre in (("barre seule", "1"), ("fenêtre", "ACT.editW()"), ("clavier", "svOpenCell(1, 0, 'r')")):
            await pg.evaluate("([l, m, o]) => { S.sheet = null; renderSheet(); if (svSt().focus) svClose(); restStart(150); clearInterval(REST.iv); document.documentElement.lang = l; (0, eval)(o); document.querySelector('#restBar button.main').textContent = m; }", [lg, mot, ouvre]); await pg.wait_for_timeout(250); d = await J(LIB)
            if d < 0: mal.append([lg, w, ou, d])
      check("barre de repos : les boutons ne passent pas sur le temps (français et allemand, 320 à 390, avec fenêtre ou clavier)", mal == [], mal)
      await pg.evaluate("(document.documentElement.lang = 'fr', S.sheet = null, renderSheet(), svSt().focus && svClose(), restStop())"); await pg.wait_for_timeout(200)
      # superset et reps en réserve affichées, écran court : la ligne est plus haute que la place, la case touchée reste visible
      await pg.evaluate("updW(w => { w.rirOn = true; w.ex[0].ss = 'A'; w.ex[1].ss = 'A'; }); render()"); mal = []
      for w, h in ((375, 667), (375, 553), (320, 568)):
        await pg.set_viewport_size({"width": w, "height": h})
        for i in (0, 1):
          for y in (100, 300, 500):
            await pg.evaluate("([i, y]) => { if (svSt().focus) svClose(); if (!document.getElementById('restBar')) restStart(150); const e = document.querySelector(`.svrw[data-i='${i}'][data-r='0']`); window.scrollBy(0, e.getBoundingClientRect().top - y); svOpenCell(i, 0, 'r'); }", [i, y]); await pg.wait_for_timeout(900)
            if not await J(f"(() => {{ const e = document.querySelector(\"[data-act=svCell][data-i='{i}'][data-r='0'][data-f=r]\"), r = e.getBoundingClientRect(); return [.1, .5, .9].every(k => {{ const x = document.elementFromPoint((r.left + r.right) / 2, r.top + r.height * k); return e === x || e.contains(x); }}); }})()"): mal.append([w, h, i, y])
      check("superset, reps en réserve, clavier et repos sur écran court : la case touchée reste entièrement visible", mal == [], mal)
      await pg.evaluate("svClose(); restStop(); updW(w => { w.rirOn = false; delete w.ex[0].ss; delete w.ex[1].ss; }); render()")
      # séries enchaînées au clavier sur un petit écran : la ligne reste du même côté de la barre (elle passait tantôt dessous, tantôt dessus, et l'écran sautait)
      await pg.set_viewport_size({"width": 320, "height": 568}); await start(); await tap("[data-act=svCell][data-i='0'][data-r='0'][data-f='w']", 800); cotes = []
      for _ in range(7):
        await tap(".svpad [data-act=svNext]", 900)
        cotes.append(await J("(() => { const f = svSt().focus, B = document.querySelector('#restBar'); if (!f || !B) return null; const r = document.querySelector(`.svrw[data-i='${f.i}'][data-r='${f.row}']`).getBoundingClientRect(), b = B.getBoundingClientRect(), p = document.querySelector('.svpad').getBoundingClientRect().top; return r.top >= b.bottom && r.bottom <= p ? 'dessous' : r.bottom <= b.top ? 'dessus' : 'cachée'; })()"))
      check("320×568, séries au clavier : la ligne reste toujours entre la barre et le clavier", len([c for c in cotes if c]) >= 5 and {c for c in cotes if c} == {"dessous"}, cotes)
      # écran tourné avec le clavier ouvert : la ligne revient à sa place
      await pg.set_viewport_size({"width": 375, "height": 667}); await start(); await J("(restStart(150), svOpenCell(1, 1, 'w'), 1)"); await pg.wait_for_timeout(900)
      for w, h in ((667, 375), (375, 667)): await pg.set_viewport_size({"width": w, "height": h}); await pg.wait_for_timeout(1000)
      v = await J("(() => { const r = document.querySelector(\".svrw[data-i='1'][data-r='1']\").getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), Math.round(document.querySelector('.svhdr').getBoundingClientRect().bottom), Math.round(document.querySelector('#restBar').getBoundingClientRect().top)]; })()"); check("écran tourné puis remis droit, clavier ouvert : la ligne reste visible", v[0] >= v[2] and v[1] <= v[3], v)
      # reps en réserve dans le clavier : 44 points de haut
      v = await J("(updW(w => { w.rirOn = true; }), render(), [...document.querySelectorAll('.svpad .svrir button')].map(b => Math.round(b.getBoundingClientRect().height)))"); check("boutons des reps en réserve : 44 points de haut", len(v) == 5 and min(v) >= 44, v)
      # repos de 10 minutes et plus : le temps ne touche pas le premier bouton
      mal = []
      for w, h in ((320, 568), (340, 640), (360, 640), (375, 667), (390, 844), (400, 844), (430, 932)):
        await pg.set_viewport_size({"width": w, "height": h})
        for lg, mot in (("fr", "Passer"), ("de", "Überspringen")):
          for sec in (150, 754):
            await pg.evaluate("([l, m, s]) => { if (svSt().focus) svClose(); restStart(150); clearInterval(REST.iv); REST.total = s; REST.end = Date.now() + s * 1000; restTick(); document.documentElement.lang = l; document.querySelector('#restBar button.main').textContent = m; }", [lg, mot, sec]); await pg.wait_for_timeout(200)
            d = await J("(() => { const g = document.createRange(); g.selectNodeContents(document.querySelector('#restBar .svrl b')); return Math.round(document.querySelector('#restBar button').getBoundingClientRect().left - g.getBoundingClientRect().right); })()")
            if d < -1: mal.append((w, lg, sec, d))
            if sec > 600 and not (await pg.inner_text('#restBar .svrl b')).startswith('12:3'): mal.append((w, lg, 'pas 12:34'))
      await J("(document.documentElement.lang = 'fr', restStop(), 1)"); check("repos de 2:30 et de 12:34 : le temps ne touche pas les boutons (français, allemand, 320 à 430)", mal == [], mal)
      # tout coché à la main : « Cocher » part tout de suite
      await pg.set_viewport_size({"width": 390, "height": 844}); await start(); await tap("[data-act=svOk][data-i='0'][data-r='0']"); await tap("[data-act=svOk][data-i='1'][data-r='0']", 900); a = await J("!!document.querySelector('.koubli')")
      await tap("[data-act=svOk][data-i='0'][data-r='1']", 400); m = await J("!!document.querySelector('.koubli')"); await tap("[data-act=svOk][data-i='0'][data-r='2']", 400); v = await J("!!document.querySelector('.koubli')")
      check("« Cocher » reste tant qu'il manque une série, et part dès que tout est coché à la main", [a, m, v] == [True, True, False], [a, m, v])
      # « Cocher » revient après « Annuler » : « Faire plus tard » (clavier ouvert ou non, tout de suite ou après ses 8 secondes) et « Terminer »
      KI = "(() => { const k = document.querySelector('.koubli'); return k && k.offsetHeight ? KO.cur.id : null; })()"
      for w, h in ((390, 844), (320, 568)):
        for nom, pave, attendre, geste, annuler in (
          ("faire plus tard", False, 9000, "ACT.pdLater({ dataset: { i: '0' } })", "ACT.svUndo()"), ("faire plus tard, clavier ouvert", True, 700, "ACT.pdLater({ dataset: { i: '0' } })", "ACT.svUndo()"),
          ("terminer", False, 900, "ACT.fsGo()", "ACT.finUndo()"), ("terminer, clavier ouvert", True, 900, "ACT.fsGo()", "ACT.finUndo()")):
          await pg.set_viewport_size({"width": w, "height": h}); await J("(koHide(), KO.parti = null, S.svUndo = null, 1)"); await start(); await J("(updW(o => { o.start -= 40 * 6e4; }), render(), 1)")
          await tap("[data-act=svOk][data-i='0'][data-r='0']")
          if pave: await tap("[data-act=svCell][data-i='1'][data-r='0'][data-f='w']", 700); await tap(".svpad [data-act=svNext]", 700); await tap(".svpad [data-act=svNext]", 900)
          else: await tap("[data-act=svOk][data-i='1'][data-r='0']", 900)
          await pg.evaluate("restStop()"); a = await J("KO.cur && KO.cur.id"); await pg.evaluate(f"(() => {{ {geste}; }})()"); await pg.wait_for_timeout(700)
          if attendre > 5000: await J("(S.svUndo && (S.svUndo.at += 8000), clearTimeout(window._svUndo), 1)")
          await pg.wait_for_timeout(attendre); parti = await J("(KO.cur ? 'là' : 'parti')"); await pg.evaluate(f"(() => {{ {annuler}; }})()"); await pg.wait_for_timeout(700); v = await J(KI)
          check(f"{w} px : « {nom} » puis « Annuler », « Cocher » revient", a == "bench_press" and (parti == "parti" or (pave and h > 700 and "pdLater" in geste)) and v == a, [a, parti, v])  # grand écran, clavier ouvert : il est resté au-dessus du clavier, sans partir
      n = await J("liveWorkout().ex[0].sets.length"); await tap(".koubli button", 300); check("… et il note les séries oubliées", await J("liveWorkout().ex[0].sets.length") > n)
      await J("(KO.parti = { c: { i: 0, id: 'bench_press', T: [1] }, at: Date.now() - 21000 }, koRevient(), 1)"); check("… après 20 secondes, ou s'il n'y a plus rien à cocher : rien ne revient", await J(KI) is None)
      await pg.set_viewport_size({"width": 390, "height": 844})
      # 5) barre vide : rien de plus léger, pas de bouton qui ne fait rien
      await start("{ top: 20 }"); check("barre vide : seulement « Autres choix »", await pg.locator(".cdl .cdgo").count() == 0 and await pg.locator(".cdl .cdmo").count() == 1)
      # 6) superset : une ligne par exercice, avec son nom
      await start("{ ss: 1 }"); L = await J(LINE); check("superset : la ligne dit quel exercice", "Développé couché" in L[0] and "Curl marteau" in L[1], L); await shot("4-superset")
      # 7) réglages
      await start(); await J("(rgGo('seance'), 1)"); await pg.wait_for_timeout(300); check("Séance › Conseil de charge", await pg.get_by_text("Conseil de charge", exact=True).count() >= 1)
      await J("(rgGo('charge'), 1)"); await pg.wait_for_timeout(300); tx = await pg.locator("body").inner_text()
      check("deux interrupteurs, le reste replié", "Proposer une charge" in tx and "Suivre ma série du jour" in tx and "Toutes mes séances" not in tx); await shot("5-reglages")
      await tap("[data-act=cdAv]"); tx = await pg.locator("body").inner_text(); check("Avancé : référence, reps d'abord, plus petit disque", all(x in tx for x in ["Toutes mes séances", "Gros paliers seulement", "Plus petit disque"])); await shot("6-avance")
      await pg.get_by_text("Toujours", exact=True).first.click(); await pg.wait_for_timeout(200); check("« Toujours » est gardé", await J("profile().cdReps") == "tous")
      await tap("[data-act=cdDisc]", 500); check("plus petit disque : ouvre le réglage des barres", await J("S.rg || S.rgP || 1") is not None and "disque" in (await pg.locator("body").inner_text()).lower())
      await start("{ p: { cdOff: true } }"); check("conseil coupé : la dernière séance, aucune ligne", await J(LINE) == [] and await J("gris(1)") == "50×15 50×15 50×14"); await J("(rgGo('charge'), 1)"); await pg.wait_for_timeout(200)
      check("conseil coupé : un seul interrupteur reste", "Suivre ma série du jour" not in await pg.locator("body").inner_text())
      # 8) petit écran et colonne RIR : rien ne dépasse, « 102,5 » et « Précédent » entiers
      for w in (320, 375, 390):
        await pg.set_viewport_size({"width": w, "height": 700})
        for xp in ("{}", "{ p: { expert: true, xRir: true } }", "{ ss: 1 }"):
          await start(xp); W, C = await J(WIDE), await J(CUT); check(f"{w} px {xp} : rien ne dépasse, rien de coupé", W == [] and C == [], [W, C])
        await start(); await pg.wait_for_timeout(200); small = await J("[...document.querySelectorAll('.cdl button')].filter(b => b.getBoundingClientRect().height < 43.5).length"); check(f"{w} px : boutons assez grands", small == 0)
      # 9) langues : aucun texte du conseil resté en français
      await pg.set_viewport_size({"width": 320, "height": 700}); KEY = "/charge|reps|séance|remonte|Reprise|progrès|mouvement|réessaie|Garder|série|choix|Avancé|palier|repart|Coupé|disque/i"
      for lg in await J("LANGS_READY.slice(1)"):
        await pg.evaluate(f"localStorage.setItem('muscu_lang', '{lg}')"); await pg.reload(); await pg.wait_for_function("typeof Store !== 'undefined' && Store.loaded"); await pg.evaluate("I18N.contentReady"); await pg.evaluate(SEED); await pg.wait_for_timeout(300); await J("(I18N.miss.clear(), 1)"); W = []
        for un in ("", "uW: 'lb'"):
          await start("{ p: { %s } }" % un); W += await J(WIDE); await J("(ACT.cdMore({ dataset: { i: '0' } }), 1)"); await pg.wait_for_timeout(350)
          if not await pg.locator("#sheet .cdc").count(): check(f"{lg} {un} : la feuille s'ouvre", False, [await J(LINE), await J("suggestion('bench_press', liveWorkout()._id)"), (await pg.locator("#sheet").inner_text())[:200], errs]); continue
          W += await J(WIDE); await tap("#sheet .cdc button:nth-child(2)"); await pg.wait_for_timeout(100); await tap(".svundo button")
          await J("(ACT.cdLess({ dataset: { i: '0' } }), 1)"); await pg.wait_for_timeout(200)
          await J("[0,1,2,3,4].forEach(i => { const e = liveWorkout().ex[i], s = suggestion(e.id, liveWorkout()._id), x = sugPill(s); i18nTr(x.goal, I18N.chain, I18N.lang); i18nTr(x.why, I18N.chain, I18N.lang); }) || 1")
        await J("(S.cdAv = true, rgGo('charge'), 1)"); await pg.wait_for_timeout(300); W += await J(WIDE); await tap("[data-act=cdAv]"); miss = await J(f"[...I18N.miss.keys()].filter(k => {KEY}.test(k))")
        check(f"{lg} : tout est traduit, rien ne dépasse à 320", miss == [] and W == [], [miss, W])
      check("aucune erreur JavaScript", errs == [], errs); await b.close()
  finally: srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs"); sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
