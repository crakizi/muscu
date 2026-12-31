# Bloc 3, livraison C (03/12) : fiche exercice › Historique réorganisée (courbe 1M · 3M · 1A · Tout et 1RM estimé · Charge max ·
# Volume, records personnels, meilleure charge par nombre de reps, 2 dernières séances + « Toutes les séances › »).
# Partie module : dev/src/measure.js + exhist.js dans Node, mêmes cas que l'app iPhone (mobile/src/data/history.cases.json).
# Partie écran : l'app web (Playwright), après build.py --local, serveur sur PORT (8765 par défaut).
# Lancer depuis dev/ : python3 testhistoc.py [module] [ecran]   (sans argument : tout)
import asyncio, json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

CASES = json.load(open(os.path.join(D, "..", "mobile", "src", "data", "history.cases.json"), encoding="utf-8"))

def module_part():
  code = "\n".join(open(os.path.join(D, "src", f), encoding="utf-8").read() for f in ["measure.js", "exhist.js"] if os.path.exists(os.path.join(D, "src", f)))
  js = code + "\nconst C = " + json.dumps(CASES) + """;
const NOW = Date.parse(C.now), DAY = 864e5, mg = typeof hcMerge === "function" ? hcMerge : (r => r), rowsOf = k => mg(C.data[k].rows.map(x => ({ date: NOW - x.ago * DAY, sets: x.sets })));
const has = typeof hcCurve === "function";
const out = !has ? null : {
  metrics: Object.keys(C.metrics).map(mt => hcMetrics(mt)), labels: C.labels.map(([met, mt]) => hcMetLabel(met, mt)),
  info: Object.keys(C.metrics).flatMap(mt => hcMetrics(mt).map(met => hcInfoText(met, mt).length)),
  curve: C.curve.map(c => { const d = C.data[c.d], k = hcCurve(rowsOf(c.d), d.mt, d.bw, c.met, c.per, NOW); return [k.pts.map(p => p.v), hcValText(k.cur, d.mt, c.met), hcDeltaText(k.delta, d.mt, c.met)]; }),
  defPer: C.defPer.map(c => hcDefaultPer(mg(c.agos.map(a => ({ date: NOW - a * DAY, sets: [{ w: 50, r: 8 }] }))), NOW)), hasMerge: typeof hcMerge === "function",
  prs: C.prs.map(c => { const d = C.data[c.d]; return hcPRs(rowsOf(c.d), d.mt, d.bw, NOW).map(p => [p.k, p.label, p.val, p.note]); }),
  reps: C.reps.map(c => hcRepBest(rowsOf(c.d), C.data[c.d].mt).map(x => [x.n, x.val, x.one, x.isNew])),
  hasCurve: typeof hcHasCurve !== "function" ? null : C.hasCurve.map(c => hcHasCurve(rowsOf(c.d), C.data[c.d].mt, C.data[c.d].bw)) };
console.log(JSON.stringify(out));"""
  r = subprocess.run([NODE, "-"], input=js, capture_output=True, text=True, encoding="utf-8")
  if r.returncode: print(r.stderr[-800:]); check("measure.js + exhist.js se chargent dans Node", False); return
  o = json.loads(r.stdout)
  if not o: check("exhist.js : hcCurve existe", False); return
  check("hcMerge existe (une ligne par séance)", o.get("hasMerge") is True)
  check("mesures de la courbe", o["metrics"] == list(CASES["metrics"].values()), o["metrics"])
  check("titres des mesures", o["labels"] == [l[2] for l in CASES["labels"]], o["labels"])
  check("explications ⓘ écrites", all(n > 20 for n in o["info"]), o["info"])
  for c, got in zip(CASES["curve"], o["curve"]): check("courbe : " + c["why"], got == [c["vals"], c["cur"], c["delta"]], got)
  for c, got in zip(CASES["defPer"], o["defPer"]): check("période par défaut : " + c["why"], got == c["per"], got)
  for c, got in zip(CASES["prs"], o["prs"]): check("records personnels : " + c["why"], got == c["out"], got)
  for c, got in zip(CASES["reps"], o["reps"]): check("charge par nombre de reps : " + c["why"], got == c["out"], got)
  if o["hasCurve"] is None: check("hcHasCurve existe", False)
  else:
    for c, got in zip(CASES["hasCurve"], o["hasCurve"]): check("courbe à montrer : " + c["why"], got == c["out"], got)

PORT = int(os.environ.get("PORT", "8765")); SH = f"{D}/shots/progres/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)

# séances passées du développé couché (bench_press) : mêmes séries que le cas « wr » (il y a 1, 10, 40 et 120 jours)
SEED = """(() => { const t = Date.now(), d = 864e5, W = (id, ago, sets) => Store.set(id, { live: false, name: 'Pecs', start: t - ago * d, end: t - ago * d + 3600e3, warm: {}, notes: '',
    ex: [{ id: 'bench_press', sets: sets.map(([w, r]) => ({ w, r, wu: false, t: t - ago * d })) }] });
  Store.set('profile', Object.assign({}, Store.get('profile', {}), { weight: 80, increment: 2.5, wuStats: false }));
  W('w-c1', 1, [[120, 6], [120, 6], [120, 5]]); W('w-c2', 10, [[90, 12], [100, 8]]); W('w-c3', 40, [[130, 1], [110, 6]]); W('w-c4', 120, [[100, 6], [100, 6]]);
})()"""

# relecture : squat fait deux fois dans la même séance (variante reprise) ; « Échauffement dans les stats » activé ;
# élévations latérales (poids × reps) notées à 0 kg
SEED2 = """(() => { const t = Date.now(), d = 864e5, S = (w, r, wu) => ({ w, r, wu: !!wu, t: t - d });
  Store.set('profile', Object.assign({}, Store.get('profile', {}), { wuStats: true }));
  Store.set('w-s1', { live: false, name: 'Jambes', start: t - 1 * d, end: t - 1 * d + 3600e3, warm: {}, notes: '',
    ex: [{ id: 'squat', sets: [S(60, 10, 1), S(100, 8), S(100, 8)] }, { id: 'leg_press', sets: [S(150, 10)] }, { id: 'squat', sets: [S(105, 6)] }] });
  Store.set('w-s2', { live: false, name: 'Jambes', start: t - 8 * d, end: t - 8 * d + 3600e3, warm: {}, notes: '',
    ex: [{ id: 'squat', sets: [S(60, 10, 1), S(100, 8), S(100, 8), S(100, 8)] }] });
  Store.set('w-s3', { live: false, name: 'Pecs', start: t - 2 * d, end: t - 2 * d + 3600e3, warm: {}, notes: '',
    ex: [{ id: 'lat_raise_db', sets: [S(0, 12), S(0, 10)] }] });
  Store.set('w-s4', { live: false, name: 'Pecs', start: t - 9 * d, end: t - 9 * d + 3600e3, warm: {}, notes: '',
    ex: [{ id: 'lat_raise_db', sets: [S(0, 10), S(0, 10)] }] });
})()"""

async def screen_part():
  from playwright.async_api import async_playwright
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=CHROME, headless=True)
    for dark in (False, True):
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, color_scheme="dark" if dark else "light")
      pg = await ctx.new_page(); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(800)
      await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(800)
      await pg.evaluate(SEED)
      if dark: await pg.evaluate("document.documentElement.classList.add('dark')")
      await pg.evaluate("openSheet(exMuscleSheet('bench_press')); ACT.exTab(document.querySelector('.sheet [data-act=exTab][data-v=hist]'))"); await pg.wait_for_timeout(400)
      sfx = " (sombre)" if dark else ""
      txt = await pg.evaluate("document.querySelector('.sheet .extp[data-p=hist]').innerText")
      if not dark:
        check("courbe : 1RM estimé, 3M par défaut, valeur et hausse", "144 kg" in txt and "↑ 9,7 kg" in txt and await pg.evaluate("!!document.querySelector('.sheet [data-act=hcPer][data-v=\"3M\"].on')"), txt[:160])
        check("records personnels : charge max, reps max, volume max série et séance", all(s in txt for s in ["Records personnels", "Charge max", "130 kg", "× 1", "Reps max (série)", "12 reps", "à 90 kg", "Volume max (série)", "1 080 kg", "90 × 12", "Volume max (séance)", "2 040 kg"]), txt)
        check("plus de carte « Record » (remplacée)", not await pg.evaluate("!!document.querySelector('.sheet .hrec')"))
        check("meilleure charge par nombre de reps : 1 rep (vrai 1RM) 130 kg, 6 reps 120 kg nouveau", all(s in txt for s in ["Meilleure charge par nombre de reps", "1 rep", "vrai 1RM", "6 reps", "nouveau"]), txt)
        rows = await pg.evaluate("[...document.querySelectorAll('.sheet .hcses .hrow')].length")
        check("séances : les 2 dernières, puis « Toutes les séances (4) › »", rows == 2 and "Toutes les séances (4) ›" in txt, rows)
        await pg.screenshot(path=SH + "c1-historique-haut.png")
        await pg.evaluate("document.querySelector('.sheet [data-act=hcMet][data-v=vol]').click()"); await pg.wait_for_timeout(200)
        t2 = await pg.evaluate("document.querySelector('.sheet .hccurve').innerText")
        check("mesure Volume : 2 040 kg ↑ 160 kg… sur 3 mois", "2 040 kg" in t2 and "Volume" in t2, t2[:120])
        await pg.evaluate("document.querySelector('.sheet [data-act=hcPer][data-v=\"1M\"]').click()"); await pg.wait_for_timeout(200)
        t3 = await pg.evaluate("document.querySelector('.sheet .hccurve').innerText")
        check("période 1M : volume ↑ 160 kg", "↑ 160 kg" in t3, t3[:120])
        await pg.evaluate("document.querySelector('.sheet [data-act=hcMet][data-v=load]').click()"); await pg.evaluate("document.querySelector('.sheet [data-act=hcPer][data-v=\"3M\"]').click()"); await pg.wait_for_timeout(200)
        t4 = await pg.evaluate("document.querySelector('.sheet .hccurve').innerHTML")
        check("charge max en baisse : ↓ en gris (--fn-down), jamais en rouge", "↓ 10 kg" in t4 and "fn-down" in t4, t4[:300])
        await pg.evaluate("document.querySelector('.sheet [data-act=hcInfo]').click()"); await pg.wait_for_timeout(150)
        t5 = await pg.evaluate("document.querySelector('.sheet .hccurve').innerText")
        check("ⓘ explique la mesure", "la charge la plus lourde" in t5, t5[:200])
        await pg.evaluate("document.querySelector('.sheet [data-act=hcAll]').click()"); await pg.wait_for_timeout(150)
        rows = await pg.evaluate("[...document.querySelectorAll('.sheet .hcses .hrow')].length")
        check("« Toutes les séances › » déplie les 4 séances", rows == 4, rows)
        await pg.evaluate("ACT.exTab(document.querySelector('.sheet [data-act=exTab][data-v=ex]')); ACT.exTab(document.querySelector('.sheet [data-act=exTab][data-v=hist]'))"); await pg.wait_for_timeout(150)
        check("les choix restent en changeant d'onglet", await pg.evaluate("!!document.querySelector('.sheet [data-act=hcMet][data-v=load].on')"))
        await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('bench_press')); ACT.exTab(document.querySelector('.sheet [data-act=exTab][data-v=hist]'))"); await pg.wait_for_timeout(200)
        check("fiche rouverte : 1RM estimé et 3M par défaut", await pg.evaluate("!!document.querySelector('.sheet [data-act=hcMet][data-v=rm].on') && !!document.querySelector('.sheet [data-act=hcPer][data-v=\"3M\"].on')"))
        await pg.evaluate("document.querySelector('.sheet .extp[data-p=hist] .hcreps')?.scrollIntoView()"); await pg.wait_for_timeout(150)
        await pg.screenshot(path=SH + "c2-historique-bas.png")
        # exercice jamais fait : le message d'avant, rien d'autre
        await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('squat')); ACT.exTab(document.querySelector('.sheet [data-act=exTab][data-v=hist]'))"); await pg.wait_for_timeout(200)
        t6 = await pg.evaluate("document.querySelector('.sheet .extp[data-p=hist]').innerText")
        check("exercice jamais fait : message, pas de carte vide", "Pas encore de séance" in t6 and "Records personnels" not in t6, t6[:120])
        # relecture : pastilles de période qui ne sautent pas quand la valeur change de largeur
        await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('bench_press')); ACT.exTab(document.querySelector('.sheet [data-act=exTab][data-v=hist]'))"); await pg.wait_for_timeout(200)
        pos = "(() => { const r = document.querySelector('.sheet [data-act=hcPer][data-v=\"1A\"]').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top - document.querySelector('.sheet .hccurve').getBoundingClientRect().top)]; })()"
        p1 = await pg.evaluate(pos)
        await pg.evaluate("document.querySelector('.sheet [data-act=hcMet][data-v=vol]').click()"); await pg.wait_for_timeout(150)
        p2 = await pg.evaluate(pos)
        await pg.evaluate("document.querySelector('.sheet [data-act=hcPer][data-v=Tout]').click()"); await pg.wait_for_timeout(150)
        p3 = await pg.evaluate(pos)
        check("pastilles de période à la même place (1RM → Volume → Tout)", p1 == p2 == p3, [p1, p2, p3])
        said = await pg.evaluate("document.querySelector('.sheet [data-act=hcPer][data-v=\"1M\"]').getAttribute('aria-label')")
        check("nom lu de la pastille : « 1M, 1 mois » (contient ce qu'on voit)", said == "1M, 1 mois", said)
        await pg.evaluate("document.querySelector('.sheet [data-act=hcMet][data-v=rm]').click()"); await pg.wait_for_timeout(100)
        await pg.evaluate("document.querySelector('.sheet [data-act=hcInfo]').click()"); await pg.wait_for_timeout(100)
        t7 = await pg.evaluate("document.querySelector('.sheet .hccurve').innerText")
        check("ⓘ du 1RM estimé : le vrai 1RM est marqué « (vrai 1RM) » quand tu en as fait un", "marqué « (vrai 1RM) »" in t7 and "ligne « 1 rep »" not in t7, t7[:400])
        # relecture : le même exercice deux fois dans une séance (variante reprise) = une seule séance ; échauffement hors ▲ ＝ ▼
        await pg.evaluate(SEED2); await pg.wait_for_timeout(100)
        await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('squat')); ACT.exTab(document.querySelector('.sheet [data-act=exTab][data-v=hist]'))"); await pg.wait_for_timeout(200)
        t8 = await pg.evaluate("document.querySelector('.sheet .extp[data-p=hist]').innerText")
        n8 = await pg.evaluate("[...document.querySelectorAll('.sheet .hcses .hrow')].length")
        check("exercice deux fois dans la séance : une seule ligne par séance (2 séances, pas 3)", n8 == 2 and "Toutes les séances" not in t8, [n8, t8[-200:]])
        g8 = await pg.evaluate("document.querySelector('.sheet .hcses .hrow .gh')?.className || ''")
        check("échauffement dans les stats : ▲ ＝ ▼ sur les séries de travail seulement (＝)", "eq" in g8, g8)
        await pg.evaluate("document.querySelector('.sheet [data-act=hcMet][data-v=load]').click()"); await pg.wait_for_timeout(150)
        t8b = await pg.evaluate("document.querySelector('.sheet .hccurve').innerText")
        check("même séance : charge max = 105 kg ↑ 5 kg (les deux passages ensemble, pas de fausse baisse)", "105 kg" in t8b and "↑ 5 kg" in t8b and "↓" not in t8b, t8b[:200])
        # relecture : exercice noté à 0 kg : pas de carte de courbe vide
        await pg.evaluate("closeSheet(); openSheet(exMuscleSheet('lat_raise_db')); ACT.exTab(document.querySelector('.sheet [data-act=exTab][data-v=hist]'))"); await pg.wait_for_timeout(200)
        c9 = await pg.evaluate("[!!document.querySelector('.sheet .hccurve'), !!document.querySelector('.sheet .hcprs'), document.querySelector('.sheet .extp[data-p=hist]').innerText.slice(0, 200)]")
        check("exercice noté à 0 kg : pas de carte de courbe vide, les records restent", c9[0] is False and c9[1] is True, c9)
      else:
        await pg.screenshot(path=SH + "c3-historique-sombre.png")
        check("mode sombre : s'affiche", "Records personnels" in txt)
      check("aucune erreur JavaScript" + sfx, not errs, errs[:2])
      await ctx.close()
    await b.close()

if __name__ == "__main__":
  parts = sys.argv[1:] or ["module", "ecran"]
  if "module" in parts: module_part()
  if "ecran" in parts: asyncio.run(screen_part())
  print(f"{RES['ok']} OK, {len(RES['bad'])} échec(s)", RES["bad"])
  sys.exit(1 if RES["bad"] else 0)
