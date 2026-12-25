# « Ma salle » : les salles connues (nuit du 19/12/2026, décision de Vuthy Q59 A · Q60 A) — src/salleens.js
# Choisir son enseigne (ou « Salle indépendante / autre » + un genre de salle) coche le matériel habituel du lieu « en salle » ;
# les cases changées à la main restent ; une personne sans enseigne garde exactement sa liste d'avant.
# Lancer depuis dev/ : python3 testsallesconnues.py [port] (compile d'abord : python3 build.py --local). Captures : SHOTS=<dossier>.
import asyncio, os, subprocess, sys, time
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8899
SHOTS = os.environ.get("SHOTS", "")
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:400]})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)

# attendus écrits à la main (pas recopiés du code de l'app)
RARES = {"chaines", "sac_frappe", "corde_grimper", "strongman"}
# Basic-Fit = salle de quartier ou à bas prix + ce que son site annonce « dans tous les clubs » (traîneau, box, escalier en plus du type)
BASIC_FIT = {"halteres", "barre", "disques", "barre_ez", "kettlebell", "banc", "rack", "smith", "banc_lombaires", "barre_traction", "barres_dips",
  "medecine_ball", "ballon", "m_dev_couche", "m_dev_epaules", "m_pec_fly", "m_tirage_vertical", "m_tirage_horizontal", "m_presse", "m_leg_ext",
  "m_leg_curl", "m_adducteurs", "m_pupitre", "poulie_double", "m_assiste", "tapis", "velo", "rameur", "elliptique", "traineau", "box", "escalier"}
HOTEL = {"halteres", "banc", "tapis", "velo", "elliptique"}

async def main():
  srv = None
  if len(sys.argv) <= 1: srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"), args=["--headless=new"])
      pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR"); errs = []
      pg.on("pageerror", lambda e: errs.append(str(e)))
      ev = pg.evaluate
      async def wait(ms=250): await pg.wait_for_timeout(ms)
      async def boot():
        await pg.goto(f"http://localhost:{PORT}/index.local.html"); await wait(500)
        await ev("localStorage.clear()"); await pg.reload(); await wait(500)
        await pg.add_script_tag(path=os.path.join(D, "demo_seed.js")); await ev("demoSeed()"); await pg.reload(); await wait(700)
      async def shot(nom):
        if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, nom + ".png"))
      coches = "new Set(SALLE.lignes.filter(l => salleCoche('salle', l.id)).map(l => l.id))"
      LIGNE = "[...document.querySelectorAll('#msEns .msens b, #msEns .msens .msx, #msEns .msens .mslink')].map(e => e.textContent.trim()).join(' · ')"
      async def cochees(): return set(await ev(f"[...{coches}]"))

      # ---------- 1. les données ----------
      await boot()
      ens = await ev("SALLE_ENS.map(r => ({ id: r[0], nom: r[1], pays: r[2].split(' '), ty: r[3], l: r[4] ? r[4].split(' ') : [] }))")
      lignes = set(await ev("SALLE.lignes.map(l => l.id)")); types = await ev("SALLE_TYPES.map(t => t[0])"); pays = set(await ev("Object.keys(SALLE_PAYS)"))
      check("entre 60 et 100 enseignes, identifiants uniques", 60 <= len(ens) <= 100 and len({e["id"] for e in ens}) == len(ens), len(ens))
      check("chaque enseigne a un type valide", all(e["ty"] in types for e in ens), [e["nom"] for e in ens if e["ty"] not in types])
      check("toutes les lignes de matériel des enseignes existent dans la liste de Ma salle", all(set(e["l"]) <= lignes for e in ens), [(e["nom"], set(e["l"]) - lignes) for e in ens if not set(e["l"]) <= lignes])
      check("tous les pays ont un nom", all(set(e["pays"]) <= pays for e in ens))
      par = {c: sum(1 for e in ens if c in e["pays"]) for c in ["FR", "ES", "DE", "PT", "MA", "US", "GB"]}
      check("au moins 5 enseignes pour la France, l'Espagne, l'Allemagne, le Portugal, le Maroc, les États-Unis, l'Angleterre", all(n >= 5 for n in par.values()), par)
      check("les lignes des types existent aussi", await ev("SALLE_TYPES.every(t => !t[3] || t[3].split(' ').every(l => SALLE.by[l]))"))
      check("aucun type ne coche une ligne rare", await ev("SALLE_TYPES.every(t => !t[3] || t[3].split(' ').every(l => !SALLE.by[l].rare))"))

      # ---------- 2. sans enseigne : exactement comme avant ----------
      sans = await cochees(); ids0 = await ev("[...salleExIds('salle')].sort()")
      check("sans enseigne : tout coché sauf les 4 lignes rares (liste d'avant)", sans == lignes - RARES, sorted(sans ^ (lignes - RARES)))
      check("sans enseigne : « 46 sur 46 »", await ev("salleCompte('salle')") == {"n": 46, "tot": 46})
      check("sans enseigne : rien de noté dans le document « salle »", "e" not in (await ev("Store.get('salle', {})")))
      await ev("salleEnsChoisir('autre', 'complete')")
      check("« Salle indépendante » + grande salle complète = la liste d'avant, mêmes exercices faisables", await cochees() == lignes - RARES and await ev("[...salleExIds('salle')].sort()") == ids0)

      # ---------- 3. choisir une enseigne ----------
      await boot(); maisonDehors = await ev("JSON.stringify(SALLE.lignes.map(l => [salleCoche('maison', l.id), salleCoche('dehors', l.id)]))")
      await ev("salleEnsChoisir('basic-fit')")
      got = await cochees()
      check("Basic-Fit : les lignes cochées attendues (type + site officiel)", got == BASIC_FIT, {"en trop": sorted(got - BASIC_FIT), "manquent": sorted(BASIC_FIT - got)})
      check("Basic-Fit : le hack squat et le développé incliné machine ne sont pas cochés (pas annoncés)", await ev("!salleCoche('salle', 'm_hack') && !salleCoche('salle', 'm_dev_incline')"))
      check("Basic-Fit : le hack squat n'est plus faisable en salle", await ev("exFaisable('hack_squat', 'salle')") is False)
      check("l'enseigne ne touche pas la maison ni dehors (mêmes cases qu'avant le choix)", await ev("JSON.stringify(SALLE.lignes.map(l => [salleCoche('maison', l.id), salleCoche('dehors', l.id)]))") == maisonDehors)
      check("l'enseigne compte comme une réponse : la question du lieu ne s'ouvre plus", await ev("(Store.del('salle'), salleEnsChoisir('basic-fit'), salleQuestionDue())") is False)
      await ev("salleEnsChoisir('autre', 'hotel')")
      check("« Salle indépendante » + petite salle : haltères, banc, tapis, vélo, elliptique", await cochees() == HOTEL)
      check("une enseigne inconnue est refusée", await ev("salleEnsChoisir('nexiste-pas')") is False and await ev("salleEnsChoisir('autre', 'pas-un-type')") is False)

      # ---------- 4. les coches à la main restent ----------
      await boot()
      await ev("salleSet('salle', 'smith', false); salleSet('salle', 'm_hack', true)")   # avant toute enseigne
      await ev("salleEnsChoisir('basic-fit')")
      check("décoché à la main avant (Smith) : reste décoché avec Basic-Fit", await ev("salleCoche('salle', 'smith')") is False)
      check("coché à la main avant (hack squat) : reste coché avec Basic-Fit", await ev("salleCoche('salle', 'm_hack')") is True)
      await ev("salleSet('salle', 'rameur', false)")
      await ev("salleEnsChoisir('autre', 'hotel')")
      check("après un changement d'enseigne : les trois cases à la main gardées (Smith off, hack on, rameur off)", await ev("[salleCoche('salle', 'smith'), salleCoche('salle', 'm_hack'), salleCoche('salle', 'rameur')]") == [False, True, False])
      check("… et les autres suivent la nouvelle enseigne (barre plus cochée, banc coché)", await ev("[salleCoche('salle', 'barre'), salleCoche('salle', 'banc')]") == [False, True])
      await ev("salleEnsChoisir('autre', 'complete')")
      check("de retour en grande salle complète : seules les 3 cases à la main diffèrent de la liste d'avant", await cochees() == (lignes - RARES - {"smith", "rameur"}) | {"m_hack"})

      # ---------- 5. la recherche et l'ordre des pays ----------
      await boot()
      r = await ev("(() => { const L = salleEnsListe('basic', 'FR'); return L.ici.concat(L.autres).map(x => x.nom); })()")
      check("« basic » trouve Basic-Fit (en premier)", r[:1] == ["Basic-Fit"], r)
      check("« BASIC fit », « basicfit », « pure gym », « orange bleue » trouvent la bonne enseigne",
        await ev("['BASIC fit', 'basicfit', 'pure gym', 'orange bleue'].map(q => { const L = salleEnsListe(q, 'FR'); return L.ici.concat(L.autres)[0]?.nom; })") == ["Basic-Fit", "Basic-Fit", "PureGym", "L'Orange Bleue"])
      check("« maroc » montre les salles du Maroc", "City Club" in await ev("(() => { const L = salleEnsListe('maroc', 'FR'); return L.ici.concat(L.autres).map(x => x.nom); })()"))
      check("une recherche sans résultat rend une liste vide", await ev("(() => { const L = salleEnsListe('zzzz', 'FR'); return L.ici.length + L.autres.length; })()") == 0)
      es = await ev("salleEnsListe('', 'ES')")
      check("Espagne : les enseignes d'Espagne d'abord (VivaGym, Basic-Fit), PureGym ensuite", "VivaGym" in [x["nom"] for x in es["ici"]] and "Basic-Fit" in [x["nom"] for x in es["ici"]] and "PureGym" in [x["nom"] for x in es["autres"]])
      check("toutes les enseignes sont dans la liste, une seule fois", len(es["ici"]) + len(es["autres"]) == len(ens))
      check("le pays de la personne : réglage du profil d'abord (ES)", await ev("(Store.set('profile', Object.assign({}, Store.get('profile', {}), { country: 'ES' })), sallePays())") == "ES")
      check("sans réglage : la région du téléphone (fr-FR → FR)", await ev("(Store.set('profile', Object.assign({}, Store.get('profile', {}), { country: '' })), sallePays())") == "FR")

      # ---------- 6. l'écran (Profil › Ma salle, lieu « en salle ») ----------
      await boot(); await ev("ACT.msOpen()"); await wait(300)
      txt = await ev(LIGNE)
      check("Ma salle : la ligne « Ta salle · Choisis ton enseigne… · Choisir › » en haut de la liste", txt == "Ta salle · Choisis ton enseigne : le matériel se coche tout seul · Choisir ›", txt)
      await shot("w1_ma_salle_avant")
      await ev("S.ms.lieu = 'maison'; render()"); await wait(150)
      check("à la maison : pas de ligne d'enseigne", await ev("!document.querySelector('#msEns')"))
      await ev("S.ms.lieu = 'salle'; render()"); await wait(150)
      await pg.click("[data-act=msEnsOpen]"); await wait(250)
      check("« Choisir » ouvre la page « Ton enseigne » (recherche + liste, pays de la personne d'abord)", await ev("document.querySelector('h1').textContent") == "Ton enseigne" and await ev("!!document.querySelector('[data-input=msEnsQ]')") and await ev("document.querySelector('.mslab').textContent") == "France")
      await shot("w2_choisir")
      await pg.click("[data-input=msEnsQ]"); await pg.keyboard.type("basic"); await wait(200)
      check("taper « basic » : Basic-Fit en premier, le champ garde le clavier", await ev("document.querySelector('.msensrow b').textContent") == "Basic-Fit" and await ev("document.activeElement.dataset.input") == "msEnsQ")
      await shot("w3_recherche_basic")
      await pg.click(".msensrow[data-v=basic-fit]"); await wait(300)
      check("toucher Basic-Fit (clavier ouvert) : retour à Ma salle, « Basic-Fit · Matériel habituel coché · Changer »", await ev(LIGNE) == "Basic-Fit · Matériel habituel coché · Changer")
      check("… avec la carte « Vérifie dans ta salle »", "Vérifie dans ta salle" in (await ev("document.querySelector('.msverif')?.textContent || ''")))
      check("… et la liste suit Basic-Fit (« 32 sur 46 »)", await ev("document.querySelector('#msSub').textContent") == "Lieu habituel · 32 sur 46", await ev("document.querySelector('#msSub').textContent"))
      check("gardé dans le document « salle » (synchronisé) : e.id = basic-fit", await ev("Store.get('salle').e.id") == "basic-fit" and await ev("Store.meta ? !!Store.meta.dirty.salle : true"))
      await shot("w4_apres_choix")
      await pg.click(".msverif [data-act=msEnsVu]"); await wait(200)
      check("« OK » ferme la carte, pour de bon", await ev("!document.querySelector('.msverif')") and await ev("Store.get('salle').e.ok") == 1)
      await pg.reload(); await wait(700); await ev("ACT.msOpen()"); await wait(250)
      check("après rechargement (hors ligne) : toujours Basic-Fit, carte fermée", await ev("salleEns().nom") == "Basic-Fit" and await ev("!document.querySelector('.msverif')"))
      await pg.click("[data-act=msEnsOpen]"); await wait(250)
      check("« Changer » : Basic-Fit est marqué dans la liste", await ev("document.querySelector('.msensrow[aria-checked=true] b')?.textContent") == "Basic-Fit")
      await pg.click("[data-act=msEnsAutre]"); await wait(250)
      check("« Salle indépendante / autre » : le choix du genre de salle (5 genres)", await ev("document.querySelectorAll('[data-act=msEnsType]').length") == 5)
      await shot("w5_genre_de_salle")
      await pg.click("[data-act=msEnsType][data-v=hotel]"); await wait(250)
      check("petite salle : « Petite salle (hôtel, résidence, travail) · Salle indépendante… », la carte revient", "Petite salle (hôtel, résidence, travail)" in await ev("document.querySelector('#msEns').textContent") and await ev("!!document.querySelector('.msverif')"))
      await ev("ACT.msEnsOpen()"); await wait(150); await pg.click("[data-act=msEnsFerme]"); await wait(200)
      check("‹ de « Ton enseigne » : retour à Ma salle sans rien changer", await ev("document.querySelector('h1').textContent") == "Ma salle" and await ev("Store.get('salle').e.ty") == "hotel")
      await ev("ACT.msEnsOpen()"); await wait(150); await pg.click("[data-input=msEnsQ]"); await pg.keyboard.type("zzzz"); await wait(150)
      check("recherche sans résultat : une phrase et « Salle indépendante / autre »", await ev("!!document.querySelector('.msensvide') && !!document.querySelector('[data-act=msEnsAutre]')"))
      # sombre
      if SHOTS:
        await boot(); await ev("localStorage.setItem('muscu_theme', 'sombre'); applyTheme(); ACT.msOpen()"); await wait(300); await shot("w1_ma_salle_avant_sombre")
        await ev("ACT.msEnsOpen()"); await wait(200); await shot("w2_choisir_sombre")
        await pg.click("[data-input=msEnsQ]"); await pg.keyboard.type("basic"); await wait(200); await shot("w3_recherche_basic_sombre")
        await pg.click(".msensrow[data-v=basic-fit]"); await wait(300); await shot("w4_apres_choix_sombre")
        await ev("ACT.msEnsOpen(); ACT.msEnsAutre()"); await wait(200); await shot("w5_genre_de_salle_sombre")
        await ev("localStorage.setItem('muscu_theme', 'clair'); applyTheme()")
      check("aucune erreur JS", not errs, errs[:3])
      await b.close()
  finally:
    if srv: srv.terminate()
  print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
  sys.exit(1 if RES["bad"] else 0)
asyncio.run(main())
