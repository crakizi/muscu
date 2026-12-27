# Pays des aliments : Royaume-Uni et Allemagne (27/12). Le nom français reste la clé des données ; le nom officiel du pays est montré.
# Lancer depuis dev/ après build.py --local : python3 testpays.py
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "tools"))
from i18n_page import CHROME, open_app
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + ("" if cond else f"  ({info})"))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
SH = os.environ.get("SH", os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots", "langues", "")); os.makedirs(SH, exist_ok=True)
# (langue, pays, recherche, mot attendu dans un des 5 premiers noms officiels du pays)
Q = [("en-GB", "GB", "crumpet", "crumpet"), ("en-GB", "GB", "chicken breast", "breast"), ("en-GB", "GB", "wholemeal bread", "wholemeal"), ("en-GB", "GB", "semi skimmed milk", "semi-skimmed"), ("en-GB", "GB", "bacon", "bacon"),
     ("en-GB", "GB", "banana", "bananas"), ("en-GB", "GB", "porrige", "porridge"), ("en-GB", "GB", "poulet", "chicken"), ("en-GB", "GB", "eggs", "eggs"), ("en-GB", "GB", "aubergine", "aubergine"),
     ("fr-FR", "DE", "brötchen", "brötchen"), ("fr-FR", "DE", "broetchen", "brötchen"), ("fr-FR", "DE", "banane", "banane"), ("fr-FR", "DE", "hähnchen brust", "hähnchen brust"), ("fr-FR", "DE", "quark", "quark"),
     ("fr-FR", "DE", "bratwurst", "bratwurst"), ("fr-FR", "DE", "poulet", "hähnchen"), ("fr-FR", "DE", "pomme", "apfel"), ("en-GB", "DE", "chicken", "hähnchen"), ("en-GB", "DE", "kartoffel", "kartoffel"), ("fr-FR", "GB", "pain complet", "wholemeal"), ("fr-FR", "GB", "oeuf", "egg")]
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    async def one(lang):
      out = []; ck = lambda n, c, i="": out.append((f"{lang} : {n}", c, i))
      cx, pg = await open_app(b, lang, demo=False); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
      J = pg.evaluate
      await J("async () => { await alLoad(); await I18N.contentReady; }")
      ck("téléphone français : base française, même si l'appli est en anglais", await J("alCountry()") == "FR")
      if lang != "fr-FR":
        for tag, want in [(lang, lang[-2:]), ("en-CA", {"en-GB": "GB", "en-US": "US"}[lang]), ("es-ES", "ES"), ("de-DE", "DE")]:
          r = await J("t => { Object.defineProperty(navigator, 'language', { value: t, configurable: true }); return alCountry(); }", tag); ck(f"téléphone {tag} → {want}", r == want, r)
      if lang == "fr-FR":
        for tag, want in [("de-AT", "DE"), ("de-CH", "FR"), ("en-IE", "GB"), ("fr-BE", "FR"), ("es-ES", "ES")]:
          r = await J("t => { Object.defineProperty(navigator, 'language', { value: t, configurable: true }); return alCountry(); }", tag); ck(f"téléphone {tag} → {want}", r == want, r)
        await J("Object.defineProperty(navigator, 'language', { value: 'fr-FR', configurable: true })")
      for c in dict.fromkeys(x[1] for x in Q if x[0] == lang):
        await J("async c => { alSet(c); await alLoad(); await alMots(); }", c)
        ck(f"base {c} chargée", await J("AL.state === 'ok' && AL.n > 2000 && AL.doc.pays === " + repr(c.lower())))
        for l, k, q, want in Q:
          if (l, k) != (lang, c): continue
          r = await J("q => { const d = AL.doc, n = d.champs.indexOf('nom'), x = d.champs.indexOf(d.pays === 'de' ? 'de' : 'en'), t = performance.now(), r = searchFoods(q).slice(0, 5); const ms = performance.now() - t; return [r.map(f => (d.aliments.find(a => a[n] === f.name) || [])[x] || f.name), ms]; }", q)
          ck(f"base {c}, « {q} » → {want}", any(want in x.lower() for x in r[0]), r[0]); ck(f"  … « {q} » en moins de 400 ms", r[1] < 400, f"{r[1]:.0f} ms")
        ck(f"base {c} : source et licence sur la fiche", await J("f => !!alInfo(AL.foods[5]).source"))
      if lang.startswith("en"):
        await J("async () => { alSet('GB'); await alLoad(); }"); await J("S.tab = 'today'; render(); ACT.openAdd({ dataset: {} })"); await pg.fill("#q", "chicken breast"); await pg.wait_for_timeout(300)
        t = await pg.inner_text("#qres"); ck("liste britannique en anglais", "hicken" in t and "oulet" not in t, t[:200]); await pg.screenshot(path=SH + f"aliments-royaume-uni-{lang}.png")
        # noté avec la base britannique, puis changement de pays et rechargement : le journal garde ses valeurs et reste en anglais
        av = await J("() => { closeSheet(); const f = AL.foods.find(x => x.id === 'cofid:14-318'); addEntries([makeEntry(f, 100, 'Déjeuner')]); return [f.name, f.unit, f.per100.kcal]; }") if await J("typeof addEntries === 'function'") else None
        if av is None: av = await J("() => { closeSheet(); const f = AL.foods.find(x => x.id === 'cofid:14-318'), d = clone(Store.get('d-' + todayKey(), { entries: [], acts: [] })); d.entries.push(makeEntry(f, 100, 'Déjeuner')); Store.set('d-' + todayKey(), d); return [f.name, f.unit, f.per100.kcal]; }")
        ck("banane britannique : 81 kcal, portion de 100 g", av[1:] == [100, 81], av)
        await J("async () => { alSet('FR'); await alLoad(); S.tab = 'today'; render(); }"); await pg.wait_for_timeout(300)
        t = await pg.inner_text("body"); ck("après un retour à la base française, le journal reste en anglais", "Bananas" in t and av[0] not in t.replace("Bananas", ""), t[:300])
      else:
        await J("alSet('DE'); S.tab = 'profilnut'; render()"); await J("alLoad()"); await J("render()"); await pg.locator(".alcard").scroll_into_view_if_needed(); await pg.wait_for_timeout(200)
        ck("5 pays proposés", await pg.locator(".alcard [data-act=alPays]").count() == 5); ck("ligne de la base allemande", "Max Rubner" in await pg.inner_text(".alcard"), await pg.inner_text(".alcard"))
        ck("rien ne dépasse de l'écran", await J("[...document.querySelectorAll('.alcard .chip')].every(x => x.getBoundingClientRect().right <= innerWidth)")); await pg.screenshot(path=SH + "aliments-pays.png")
        ck("magasins et monnaie du pays", await J("(PN().stores.DE || []).includes('Rewe') && pnCurrency() === 'EUR'")); ck("mots du paquet allemand", await J("fgWords().ddm") == "mindestens haltbar bis")
        await pg.click(".alcard [data-act=alSources]"); await pg.wait_for_timeout(200); t = await pg.inner_text("#sheet"); ck("sources : les deux licences citées", "Open Government Licence v3.0" in t and "CC BY 4.0" in t and "Max Rubner-Institut (2025)" in t)
      ck("aucune erreur", not errs, errs); await cx.close(); return out
    for o in await asyncio.gather(*[one(l) for l in ("fr-FR", "en-GB", "en-US")]):
      for x in o: check(*x)
    await b.close()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs"); sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
