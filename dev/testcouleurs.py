# Couleurs de Progrès (04/12) : après la publication du bloc 3, Progrès › Exercices n'avait plus sa carte foncée bleu ardoise
# (la carte principale du design, posée par dsAfter dans theme.js, cherchait « la carte qui contient un graphique »).
# Règle de Vuthy : « il faut jamais que les thèmes couleurs design disparaissent, toujours adapté selon notre appli ».
# Choix de Vuthy (04/12, première planche) : « Records récents » en foncé sur Progrès › Exercices ; sur « Cette semaine » et
# « Records », la 1re carte en foncé. Le reste comme avant : Corps (carte Poids), Mes exercices (carte de la courbe), Séances (rien).
# Lancer depuis dev/ après `python3 build.py --local` : python3 testcouleurs.py
import asyncio, json, os, re, subprocess, time
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8842")); SH = f"{D}/shots/progres/"; os.makedirs(SH, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((c for c in ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] if os.path.exists(c)), None)
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

SETUP = """(() => { Store.ids('w-').forEach(k => Store.del(k));
  const mon = weekKey(new Date()), T = (k, h) => { const d = parseKey(k); d.setHours(h, 0, 0, 0); return d.getTime(); };
  const W = (o, h, name, ex) => { const k = addDays(mon, o), s = T(k, h); Store.set('w-' + s, { name, start: s, end: s + 3600e3, live: false,
    ex: ex.map(([id, sets]) => ({ id, sets: sets.map(([w, r]) => ({ w, r, rir: null, wu: false, t: s })) })) }); };
  W(-14, 9, 'Haut', [['bench_press', [[80, 8], [80, 8]]], ['lat_pulldown_pron', [[60, 10]]]]);
  W(-7, 9, 'Haut', [['bench_press', [[82.5, 8], [82.5, 7]]], ['lat_pulldown_pron', [[62.5, 10]]]]);
  W(0, 8, 'Haut', [['bench_press', [[85, 6], [85, 6]]], ['lat_pulldown_pron', [[65, 9]]], ['shoulder_press', [[30, 10], [30, 10]]]]);
  render(); return true; })()"""

# état de l'écran : la carte foncée (une seule), sa position parmi les cartes, couleurs calculées pour le contraste
STATE = """(() => { const cards = [...document.querySelectorAll('#app .card')], heros = cards.filter(c => c.classList.contains('ds-hero')), h = heros[0];
  const rgb = c => { const m = c.match(/^color\\(srgb ([\\d.]+) ([\\d.]+) ([\\d.]+)/); if (m) return [m[1], m[2], m[3]].map(x => Math.round(x * 255));
    const n = c.match(/[\\d.]+/g); return n ? n.slice(0, 3).map(Number) : null; };
  const plain = cards.find(c => !c.classList.contains('ds-hero'));
  const txt = h ? [...h.querySelectorAll('h2, .pgn, .pgkind, .pgval, .pglink, .pgleg span, .pprec b, .pprec .xs')].filter(e => e.offsetParent).map(e => ({ t: e.textContent.trim().slice(0, 20), c: rgb(getComputedStyle(e).color) })) : [];
  return { n: heros.length, idx: h ? cards.indexOf(h) : -1, cls: h ? h.className : '', canvas: h ? (h.querySelector('canvas') || {}).id || '' : '',
    title: h ? (h.querySelector('h2') || h).textContent.trim().slice(0, 30) : '', bg: h ? rgb(getComputedStyle(h).backgroundColor) : null,
    plainBg: plain ? rgb(getComputedStyle(plain).backgroundColor) : null, txt,
    sq: h ? [...h.querySelectorAll('.pgsq')].map(e => getComputedStyle(e).boxShadow) : [] }; })()"""
def lum(c):
  f = lambda v: (v / 255) / 12.92 if v / 255 <= 0.03928 else (((v / 255) + 0.055) / 1.055) ** 2.4
  r, g, b = [f(x) for x in c]; return 0.2126 * r + 0.7152 * g + 0.0722 * b
def ratio(a, b): la, lb = sorted([lum(a), lum(b)], reverse=True); return (la + 0.05) / (lb + 0.05)

SCREENS = [("Corps", "S.progTab='corps'; S.progSub=null"), ("Exercices", "S.progTab='exos'; S.progSub=null"), ("Séances", "S.progTab='seances'; S.progSub=null"),
           ("Cette semaine", "S.progTab='exos'; S.progSub='semaine'"), ("Records", "S.progTab='exos'; S.progSub='records'"),
           ("Mes exercices", "S.progTab='exos'; S.progSub='exos'")]

async def main():
  srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME)
      for mode in ("clair", "sombre"):
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(f"try{{localStorage.setItem('muscu_theme', {mode!r})}}catch(e){{}}")
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await pg.wait_for_timeout(1200); await pg.evaluate(SETUP)
        st = {}
        for name, js in SCREENS:
          await pg.evaluate("S.tab='progress'; " + js + "; render(); window.scrollTo(0,0)"); await pg.wait_for_timeout(500)
          st[name] = await pg.evaluate(STATE)
          if name in ("Exercices", "Cette semaine", "Records"): await pg.screenshot(path=f"{SH}couleurs-{name.lower().replace(' ', '-').replace('è', 'e')}-{mode}.png")
        m = f"[{mode}] "
        # avant la publication, ces cartes étaient déjà foncées : rien ne change
        check(m + "Corps : la carte Poids reste foncée", st["Corps"]["n"] == 1 and st["Corps"]["canvas"] == "chW", st["Corps"]["title"])
        check(m + "Séances : pas de carte foncée (comme avant)", st["Séances"]["n"] == 0)
        check(m + "Mes exercices : la carte de la courbe reste foncée", st["Mes exercices"]["n"] == 1 and st["Mes exercices"]["canvas"] == "chE", st["Mes exercices"]["title"])
        # choix de Vuthy du 04/12
        e = st["Exercices"]; check(m + "Exercices : « Records récents » est la carte foncée", e["n"] == 1 and "pgrec" in e["cls"] and e["idx"] == 0, e["title"])
        s = st["Cette semaine"]; check(m + "Cette semaine : la 1re carte (le corps) est foncée", s["n"] == 1 and s["idx"] == 0, s["cls"])
        r = st["Records"]; check(m + "Records : la 1re carte est foncée", r["n"] == 1 and r["idx"] == 0, r["title"])
        for name in ("Exercices", "Cette semaine", "Records"):
          x = st[name]
          check(m + f"{name} : la carte foncée a vraiment une autre couleur que les autres cartes", x["bg"] and x["plainBg"] and x["bg"] != x["plainBg"], f"{x['bg']} / {x['plainBg']}")
          low = [(t["t"], round(ratio(t["c"], x["bg"]), 2)) for t in x["txt"] if t["c"] and x["bg"] and ratio(t["c"], x["bg"]) < 4.5]
          check(m + f"{name} : tout le texte de la carte foncée se lit (contraste ≥ 4,5)", x["txt"] and not low, low or len(x["txt"]))
        # légende du corps sur la carte foncée : chaque carré a un contour (sinon « beaucoup » se confond avec le fond)
        check(m + "Cette semaine : les carrés de la légende ont un contour sur le foncé", len(s["sq"]) == 3 and all(v != "none" for v in s["sq"]), s["sq"])
        # sans séance : Records garde sa 1re carte foncée (le message « Tes records apparaîtront ici »)
        await pg.evaluate("Store.ids('w-').forEach(k => Store.del(k)); S.tab='progress'; S.progTab='exos'; S.progSub='records'; render()"); await pg.wait_for_timeout(300)
        x = await pg.evaluate(STATE); check(m + "Records sans séance : la carte du message est foncée", x["n"] == 1 and x["idx"] == 0, x["title"])
        await pg.evaluate("S.progSub=null; render()"); await pg.wait_for_timeout(300)
        x = await pg.evaluate(STATE); check(m + "Exercices sans séance : « Records récents » reste foncée", x["n"] == 1 and "pgrec" in x["cls"], x["title"])
        # la carte est foncée dès l'affichage (avant : sur Progrès seulement, elle passait du blanc au foncé en ~0,2 s à chaque
        # ouverture, texte déjà blanc → illisible pendant ce temps ; Nutrition et Séance s'affichaient déjà foncées tout de suite)
        await pg.evaluate(SETUP)
        for name, js in [("Exercices", "S.progTab='exos'; S.progSub=null"), ("Corps", "S.progTab='corps'; S.progSub=null"), ("Records", "S.progTab='exos'; S.progSub='records'")]:
          await pg.evaluate("S.tab='home'; S.progSub=null; render()"); await pg.wait_for_timeout(400)
          now = await pg.evaluate("S.tab='progress'; " + js + "; render(); (() => { const h = document.querySelector('#app .ds-hero'); return h ? getComputedStyle(h).backgroundColor : '-'; })()")
          await pg.wait_for_timeout(600)
          end = await pg.evaluate("(() => { const h = document.querySelector('#app .ds-hero'); return h ? getComputedStyle(h).backgroundColor : '-'; })()")
          check(m + f"{name} : la carte foncée l'est dès l'affichage (pas de passage du blanc au foncé)", now == end and end != "-", f"{now} → {end}")
        check(m + "aucune erreur JavaScript", not errs, errs[:2])
        await ctx.close()
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} FAIL"); [print("  -", n) for n in RES["bad"]]
asyncio.run(main())
