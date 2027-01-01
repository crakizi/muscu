# Noms complets des exercices, une seule ligne par exercice, ordre des résultats (cahier du 30/12/2026, lot 1) : src/exnoms.js, src/exsearch.js.
# « Développé couché (haltères) » partout, dans les 8 langues ; identifiants, historique et noms donnés par la personne inchangés ; anciens noms
# toujours trouvés (recherche et import) ; noms longs jamais coupés (360 px, puis texte agrandi).
# Lancer : cd dev && python3 build.py --local && PORT=8861 python3 testnoms.py   (captures : SHOTS=<dossier> ; LANGS=fr-FR,de-DE pour choisir)
import asyncio, json, os, subprocess, sys, time
from testmodifseance import CHROME
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8861")); SHOTS = os.environ.get("SHOTS", "")
LANGS = os.environ.get("LANGS", "fr-FR,en-US,en-GB,es-ES,es-MX,de-DE,it-IT,pt-BR").split(",")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:900] if not cond else str(info)[:90]})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# noms coupés : le texte déborde de sa boîte alors qu'elle cache ce qui dépasse, ou sort de l'écran
COUPE = r"""sel => [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length).filter(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect();
  return (s.overflow !== 'visible' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) || r.right > document.documentElement.clientWidth + 1; }).map(e => e.textContent.trim().slice(0, 80))"""
# paires réunies (EX_PHOTO) : une ligne, celle de la fiche, avec la photo du double ; l'ancien nom affiché de chacun, dans la langue, y mène (5 premiers)
PAIRES = r"""() => { S.exItems = null; const it = exPickItems(), by = {}; it.forEach(x => { by[x.id] = x; }); const un = exUneLigne(it, {}), tr = s => (I18N.chain.find(d => d[s]) || {})[s] || s, bad = [];
  Object.entries(EX_PHOTO).forEach(([k, d]) => { if (un.filter(x => x.id === k || x.id === d).map(x => x.id).join() !== k || by[k].name !== by[d].name || !by[k].img || !exFicheOf(k) || !EX[d]) bad.push(k);
    [k, d].forEach(i => [by[i].name].concat(by[i].anc || []).forEach(n => { if (!exUneLigne(exSearch(it, { q: tr(n), tab: 'all' }, {}), {}).slice(0, 5).some(x => x.id === k)) bad.push(i + ' : ' + tr(n)); }));
    if (exUneLigne(it, { [d]: { n: 1 } }).filter(x => x.id === k || x.id === d).map(x => x.id).join() !== d) bad.push('déjà fait : ' + d); }); return bad; }"""
# du français resté dans une ligne de la liste (mots qui n'existent dans aucune autre de nos langues)
FR = r"/(^|[\s(·,])(haltères?|poulie|barre|couché|assise?|debout|développé|élévations?|tirage|écarté|soulevé|fentes?|mollets?|épaules?|pectoraux|dos|fait \d+ fois|poids du corps|élastique|unilatérale?)(?=$|[\s),·])/i"

async def main():
  from playwright.async_api import async_playwright
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      async def page(lg, w=390):
        c = await b.new_context(viewport={"width": w, "height": 844}, device_scale_factor=2, locale=lg, bypass_csp=True); pg = await c.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
        await pg.add_init_script(f"localStorage.setItem('muscu_lang', '{lg}')")
        await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(600)
        await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await pg.evaluate("demoSeed()"); await pg.reload(); await pg.wait_for_timeout(1500)
        await pg.evaluate("() => I18N.contentReady"); await pg.wait_for_timeout(200)
        return c, pg, errs
      async def shot(pg, n):
        if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=os.path.join(SHOTS, n))
      async def cherche(pg, q):
        await pg.evaluate("q => { S.exItems = null; S.exQ = q; S.exPickFor = null; openSheet(exAddSheet); }", q); await pg.wait_for_timeout(350)

      # ===== 1. les noms, en français =====
      c, pg, errs = await page("fr-FR")
      o = await pg.evaluate(r"""() => { const st = varStubs(), ids = Object.keys(st), it = exPickItems(), un = exUneLigne(it, {}), n = {}; un.forEach(x => (n[x.name] = n[x.name] || []).push(x.id));
        return { nst: ids.length, sans: ids.filter(id => !EX_NOM[id]), court: ids.filter(id => /^(assis|debout|haltères?|poulie|machine|smith|unilatéral|incliné|prise|corde|câble)/i.test(st[id].name)).map(id => st[id].name),
          mauvais: ids.filter(id => st[id].name !== EX_NOM[id]), dbl: Object.entries(n).filter(e => e[1].length > 1).map(e => e.join(' : ')), sub: it.filter(x => x.sub).length, ids: new Set(it.map(x => x.id)).size === it.length,
          perdus: EX_MEME.flat().filter(id => !it.some(x => x.id === id)) }; }""")
      check("chaque variante a son nom complet, jamais un nom court tout seul", o["nst"] > 100 and not o["sans"] and not o["court"] and not o["mauvais"], o)
      check("aucun nom en double dans la liste, plus de « variante de … »", not o["dbl"] and o["sub"] == 0, o["dbl"])
      check("les doubles existent toujours (cachés, jamais effacés), un identifiant par exercice", o["ids"] and not o["perdus"], o["perdus"])

      # ===== 2. variante déjà prise avec l'ancien nom court, nom changé par la personne =====
      o = await pg.evaluate(r"""() => { const id = 'v_shoulder_press_poulies_basses_assis', st = varStubs(), v = Object.keys(st).filter(k => k !== id && st[k].parent === 'bench_press'), a = v[0], m = v[1];
        const cu = k => { let n = ''; EX_DB[st[k].parent][2].forEach(x => { if (exNomId({ parent: st[k].parent, name: x[1] }) === k) n = x[1]; }); return n; };
        const court = cu(a), pr = JSON.parse(JSON.stringify(program())); pr.customEx = pr.customEx || {};
        pr.customEx[a] = { id: a, name: court, parent: 'bench_press', prim: ['pec_mid'], sec: [], focus: ['pec_mid'], cat: 'Pecs', eq: 'halteres' }; pr.customEx[m] = { id: m, name: 'Mon couché à moi', parent: 'bench_press', prim: ['pec_mid'], sec: [], focus: ['pec_mid'], cat: 'Pecs', eq: 'halteres' };
        Store.set('program', pr); const w = { type: 'workout', t: Date.now() - 864e5, start: Date.now() - 864e5, end: Date.now() - 86e6, name: 'Essai', title: 'Essai', session: 'Bras', ex: [{ id: a, sets: [{ w: 24, r: 8, wu: false, t: Date.now() - 863e5 }], done: true }] };
        const avant = JSON.stringify(customEx()[a]), r = { a, court, nom: getEx(a).name, attendu: EX_NOM[a], perso: getEx(m).name, garde: customEx()[a].name === court };
        exPickItems(); exVariants('bench_press'); r.pareil = JSON.stringify(customEx()[a]) === avant; r.liste = exVariants('bench_press').map(x => x.name); r.moi = exPickItems().find(x => x.id === m)?.name;
        S.exItems = null; r.mien = exSearch(exPickItems(), { q: 'mon couché à moi', tab: 'all' }, {})[0]?.id === m;
        return r; }""")
      check("variante déjà prise : son nom complet s'affiche, ce qui est enregistré ne change pas", o["court"] and o["nom"] == o["attendu"] != o["court"] and o["garde"] and o["pareil"], o)
      check("un nom changé par la personne reste le sien, partout", o["perso"] == o["moi"] == "Mon couché à moi" and o["mien"], o)
      check("fiche › Variantes : noms complets", all(len(n.split()) > 1 for n in o["liste"]), o["liste"])

      # ===== 3. anciens noms : recherche et import =====
      o = await pg.evaluate(r"""() => { S.impItems = null; S.exItems = null; const it = exPickItems(), bad = [], imp = [];
        it.filter(x => x.anc).forEach(x => { const n = x.anc[0], g = exJumeaux(x.id), m = recupMatch(n); if (!m.id && recupMots(IMP.norm(n))) imp.push(n); /* « Haltères » seul : ancien nom de plusieurs variantes, rien à proposer */ if (x.va) return;
          if (!exSearch(it, { q: n, tab: 'all' }, {}).slice(0, 12).some(y => y.id === x.id || g.includes(y.id) || (x.meme && y.meme === x.meme))) bad.push(n); });
        return { n: it.filter(x => x.anc).length, bad, imp, dc: recupMatch('Développé couché barre'), sq: recupMatch('Squat barre') }; }""")
      check("les anciens noms trouvent toujours leur exercice (recherche)", o["n"] > 100 and not o["bad"], o["bad"])
      check("… et sont reconnus à l'import", not o["imp"] and o["dc"] == {"id": "bench_press", "sure": True} and o["sq"]["sure"], (o["imp"], o["dc"], o["sq"]))

      # lot 3 (01/01/2027) : matériel entre parenthèses dans le reste de la base ; tous les anciens noms, celui de la fiche compris, trouvés en premier rang
      o = await pg.evaluate(r"""() => { S.exItems = null; const it = exPickItems(), by = {}; it.forEach(x => { by[x.id] = x; }); const ids = Object.keys(EX_NOM_BASE), RX = /\b(haltères?|barre|poulies?|machine|smith|kettlebells?|élastiques?|disque|chaînes|traîneau)\b/i;
        return { n: ids.length, abs: ids.filter(i => !by[i] || by[i].name !== EX_NOM_BASE[i]), hors: ids.filter(i => RX.test(EX_NOM_BASE[i].replace(/\([^)]*\)$/, '').replace('avec élastique', '').replace('Barre au front', ''))), sans: ids.filter(i => !(by[i].anc || []).length),
          perdu: ids.flatMap(i => by[i].anc.filter(n => !exSearch(it, { q: n, tab: 'all' }, {}).slice(0, 3).some(y => y.id === i || (by[i].meme && y.meme === by[i].meme)))) }; }""")
      check("lot 3 : le nouveau nom partout, le matériel entre parenthèses, l'ancien nom toujours trouvé", o["n"] > 200 and not o["abs"] and not o["hors"] and not o["sans"] and not o["perdu"], o)

      # le développé décliné à la Smith était deux fois dans la base : une ligne, deux identifiants, l'historique de chacun intact
      o = await pg.evaluate(r"""() => { const P = 'f_Smith_Machine_Decline_Press', D = 'f_Decline_Smith_Press', t = Date.now() - 864e5, w = { type: 'workout', t, start: t, end: t + 36e5, name: 'Essai', title: 'Essai', session: 'Bras', ex: [{ id: D, sets: [{ w: 60, r: 8, wu: false, t }], done: true }] };
        S.exItems = null; const it = exPickItems(), un = exUneLigne(it, {}).filter(x => x.id === P || x.id === D).map(x => x.id), avant = JSON.stringify(w);
        const q = n => { const l = exSearch(it, { q: n, tab: 'all' }, {}); return l.length > 0 && [P, D].includes(l[0].id); };
        return { un, ids: [P, D].every(i => EX[i]), nom: [getEx(P).name, getEx(D).name], vieux: ['Développé décliné à la Smith', 'Développé décliné à la Smith (machine guidée)', 'Decline Smith Press'].filter(n => !q(n)),
          imp: recupMatch('Développé décliné à la Smith').id, fiche: !!exFicheMeme(D), besoin: [P, D].map(i => JSON.stringify(SALLE_DATA.ex[i])), pareil: (getEx(D), JSON.stringify(w) === avant) && w.ex[0].id === D }; }""")
      check("développé décliné à la Smith : une seule ligne, deux identifiants gardés, anciens noms trouvés", o["un"] == ["f_Smith_Machine_Decline_Press"] and o["ids"] and o["nom"] == ["Développé décliné (Smith machine)"] * 2 and not o["vieux"] and o["imp"] in ("f_Decline_Smith_Press", "f_Smith_Machine_Decline_Press") and o["fiche"] and o["besoin"][0] == o["besoin"][1] is not None and o["pareil"], o)

      o = await pg.evaluate(PAIRES); check("paires réunies : une ligne avec fiche et photo, anciens noms trouvés, celui déjà fait reste montré", not o, o)

      # ===== 4. la ligne de la liste =====
      await cherche(pg, "développé couché")
      rows = await pg.evaluate("() => [...document.querySelectorAll('#sheet .exrow')].slice(0, 12).map(e => [e.dataset.v, e.querySelector('.b').textContent, e.querySelector('.xs').textContent])")
      check("« développé couché » : la barre en premier, puis la variante déjà ajoutée (pas son double)", rows[0][1] == "Développé couché (barre)" and [r[0] for r in rows if r[1] == "Développé couché (haltères)"] == ["v_bench_press_halteres"] and not any("variante" in r[2] for r in rows), rows[:3])
      check("le matériel n'est pas répété sous le nom", not any("(haltères)" in r[1] and "altère" in r[2] or "(barre)" in r[1] and "arre" in r[2] or "(poulie)" in r[1] and "oulie" in r[2] for r in rows), rows)
      await shot(pg, "recherche-fr-FR.png")
      f = await pg.evaluate("() => { const s = exUseStats(), id = Object.keys(s).filter(k => EX[k]).sort((a, b) => s[b].n - s[a].n)[0]; return [id, s[id].n, EX[id].name]; }"); await cherche(pg, f[2])
      l = await pg.evaluate("id => document.querySelector(`#sheet .exrow[data-v='${id}'] .xs`).textContent", f[0]); check("exercice déjà fait : « fait N fois » sous le nom", f"fait {f[1]} fois" in l, (f, l))
      check("aucune erreur (français)", not errs, errs); await c.close()

      # ===== 5. les noms les plus longs, à 360 px puis agrandi de 120 % =====
      c, pg, errs = await page("fr-FR", 360)
      longs = await pg.evaluate("() => { const l = exUneLigne(exPickItems(), {}).filter(x => x.kind === 'muscu').sort((a, b) => b.name.length - a.name.length).slice(0, 3); return l.map(x => [x.id, x.name]); }")
      await pg.evaluate("() => { ACT.startW({ dataset: { v: 'Bras' } }); ACT.tab({ dataset: { v: 'workout' } }); }"); await pg.wait_for_timeout(500)
      # trois exercices au nom très long : un seul, puis deux en superset
      await pg.evaluate("ids => { updW(o => { ids.forEach((id, k) => { o.ex[k] = Object.assign({}, o.ex[k], { id, sets: [] }); delete o.ex[k].ss; }); o.ex[1].ss = o.ex[2].ss = 'A'; }); render(); }", [x[0] for x in longs]); await pg.wait_for_timeout(500)
      for z in ("", "1.3"):
        if z: await pg.set_viewport_size({"width": 300, "height": 700}); await pg.wait_for_timeout(200)  # agrandi de 120 % dans le navigateur = 300 px utiles
        tag = "texte agrandi" if z else "360 px"
        r = await pg.evaluate(COUPE, ".svblk b, .svblk h3, .svblk .svname, .svtln b"); check(f"séance et superset : aucun nom coupé ({tag})", not r, r)
        vus = await pg.evaluate("ns => ns.filter(n => !document.querySelector('#app').textContent.includes(n))", [x[1] for x in longs]); check(f"… et les noms sont écrits en entier ({tag})", not vus, vus)
        await shot(pg, f"seance-longs-{'grand' if z else '360'}.png")
        await pg.evaluate("() => document.querySelector('.svss')?.scrollIntoView({ block: 'start' })"); await pg.wait_for_timeout(150); await shot(pg, f"superset-longs-{'grand' if z else '360'}.png")
        await pg.evaluate("n => { restStart(90); setTimeout(() => { REST.nx = n; restTick(); }, 150); }", longs[0][1]); await pg.wait_for_timeout(500)
        r = await pg.evaluate(COUPE, ".restbar .restnx"); t = await pg.evaluate("() => document.querySelector('.restbar .restnx')?.textContent || ''")
        check(f"« Ensuite : » : le nom en entier, sur plusieurs lignes au besoin ({tag})", longs[0][1] in t and not r, (t, r)); await shot(pg, f"ensuite-{'grand' if z else '360'}.png"); await pg.evaluate("() => restStop()")
        await cherche(pg, longs[0][1]); r = await pg.evaluate(COUPE, "#sheet .exrow .b"); check(f"liste : aucun nom coupé ({tag})", not r, r); await pg.evaluate("() => closeSheet()"); await pg.wait_for_timeout(250)
      check("aucune erreur (noms longs)", not errs, errs); await c.close()

      # ===== 6. les autres langues, et sans réseau =====
      Q = {"en": "bench press", "es": "press de banca", "de": "bankdrücken", "it": "panca piana", "pt": "supino"}
      for lg in LANGS:
        if lg == "fr-FR": continue
        c, pg, errs = await page(lg); await c.set_offline(True)
        await cherche(pg, Q[lg[:2]])
        rows = await pg.evaluate("() => [...document.querySelectorAll('#sheet .exrow')].slice(0, 12).map(e => [e.dataset.v, e.querySelector('.b').textContent, e.querySelector('.xs').textContent])")
        check(f"{lg}, sans réseau : « {Q[lg[:2]]} » donne le développé couché à la barre", rows and rows[0][0] in ("bench_press", "f_Barbell_Bench_Press_-_Medium_Grip"), rows[:3])
        fr = await pg.evaluate("RX => { const rx = eval(RX), l = exUneLigne(exPickItems(), {}).filter(x => x.va || x.mine); return l.filter(x => x.tr === x.name && rx.test(x.name)).map(x => x.name); }", FR)
        check(f"{lg} : nos exercices et leurs variantes ont tous un nom traduit", not fr, (len(fr), fr))
        lf = await pg.evaluate("([RX, rows]) => rows.filter(r => eval(RX).test(r[1] + ' · ' + r[2]))", [FR, rows]); check(f"{lg} : aucune ligne en français", not lf, lf)
        d = await pg.evaluate("() => { const n = {}; exUneLigne(exPickItems(), {}).filter(x => x.va || x.mine).forEach(x => (n[x.tr] = n[x.tr] || []).push(x.name)); return Object.entries(n).filter(e => e[1].length > 1).map(e => e.join(' ← ')); }")
        check(f"{lg} : deux de nos exercices n'ont jamais le même nom", not d, (len(d), d))
        o = await pg.evaluate(PAIRES); check(f"{lg} : paires réunies, les anciens noms y mènent", not o, o)
        await shot(pg, f"recherche-{lg}.png"); check(f"aucune erreur ({lg})", not errs, errs); await c.close()
      await b.close()
  finally: srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}"); sys.exit(1 if RES["bad"] else 0)
if __name__ == "__main__": asyncio.run(main())
