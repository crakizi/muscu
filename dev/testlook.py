# Lot 1 du 28/12/2026 : le nouveau look de la séance (liste unique des couleurs, série en cours, superset tour par tour, barre de repos en grand).
# Lancer : cd dev && python3 build.py --local && python3 testlook.py     (PORT=… pour changer de port ; un contrôle en échec = code d'erreur)
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
D = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get("PORT", "8792"))
CHROME = os.environ.get("CHROME") or ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" if sys.platform == "darwin" else "C:/Program Files/Google/Chrome/Application/chrome.exe")
R = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  if cond: R["ok"] += 1; print("OK   " + name)
  else: R["bad"].append(name); print("ÉCHEC " + name, info)

# ---------- 1. la liste unique des couleurs ----------
look = json.load(open(f"{D}/src/look-seance.json", encoding="utf-8")); css = open(f"{D}/src/seancelook.css", encoding="utf-8").read()
check("liste : mêmes noms en clair et en sombre", set(look["clair"]) == set(look["sombre"]))
sans = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
check("reliefs : aucune couleur en dur dans seancelook.css", not re.search(r"#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(", sans), re.findall(r"#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)", sans)[:5])
used = set(re.findall(r"--sk-([A-Za-z0-9]+)", sans))
check("reliefs : chaque couleur utilisée existe dans la liste", used <= set(look["clair"]), sorted(used - set(look["clair"])))
mob = f"{D}/../mobile/src/data/look-seance.json"
check("iPhone : sa copie de la liste est à jour", os.path.exists(mob) and json.load(open(mob, encoding="utf-8")) == {k: v for k, v in look.items() if not k.startswith("_")})

# ---------- 2. règles du superset tour par tour (mêmes cas que l'app iPhone, résultats écrits à la main) ----------
casesP = f"{D}/../mobile/src/data/superset-tours.cases.json"
if os.path.exists(casesP):
  js = open(f"{D}/src/seancerules.js", encoding="utf-8").read() + """
const C = JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8')); const out = [];
for (const c of C.cases) { const ex = c.ex.map(e => { const o = { sets: [] }; for (let k = 0; k < (e.wu || 0); k++) o.sets.push({ wu: true }); for (let k = 0; k < (e.n || 0); k++) o.sets.push({});
    for (const f of ['ss', 'done', 'hidden', 'dropped', 'swapped']) if (e[f]) o[f] = e[f]; return o; });
  const total = k => c.ex[k].total, t = c.t == null ? undefined : c.t, got = {}, exp = {};
  for (const f of ['group', 'end', 'next', 'tours']) if (f in c) { exp[f] = c[f]; got[f] = f === 'group' ? sxGroup(ex, c.i) : f === 'end' ? sxTourEnd(ex, c.i, total, t) : f === 'next' ? sxTourNext(ex, c.i, total, t) : sxTours(ex, c.i, total); }
  out.push([c.nom, got, exp]); }
console.log(JSON.stringify(out));"""
  r = subprocess.run(["node", "-e", js, casesP], capture_output=True, text=True, encoding="utf-8")
  if r.returncode: check("règles : seancerules.js lit les cas communs", False, r.stderr[-500:])
  else:
    res = json.loads(r.stdout); check("règles : au moins 10 cas communs avec l'iPhone", len(res) >= 10, len(res))
    for name, got, exp in res: check("règle (cas commun) : " + name, got == exp, f"{got} ≠ {exp}")
else: check("règles : fichier de cas communs présent (mobile/src/data/superset-tours.cases.json)", False)

# ---------- 3. l'écran ----------
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
  time.sleep(1.5)
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME); pg = b.new_page(viewport={"width": 390, "height": 844}, locale="fr-FR"); pg.set_default_timeout(60000); errs = []
    # les données d'exemple supposent qu'on est en journée : entre minuit et 6 h, la séance du jour n'est pas la même (son premier exercice a une
    # série d'échauffement, et les vérifications du superset ne tombent plus sur les mêmes lignes). L'horloge de la page est alors reculée de 6 h.
    if time.localtime().tm_hour < 6: pg.add_init_script("(() => { const D0 = Date, off = -6 * 36e5; window.Date = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + off); } static now() { return D0.now() + off; } }; })()")
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); pg.wait_for_timeout(800)
    pg.evaluate("document.querySelector('.langgo') && document.querySelector('.langgo').click()"); pg.wait_for_timeout(600)
    pg.add_script_tag(path=f"{D}/demo_seed.js"); pg.evaluate("demoSeed()"); pg.reload(); pg.wait_for_timeout(900)
    J = lambda js: pg.evaluate(js)
    def A(js, ms=200): pg.evaluate(js); pg.wait_for_timeout(ms)
    N = lambda sel: pg.locator(sel).count()
    A("(() => { const w = liveWorkout(); if (w) Store.del(w._id); ACT.tab({ dataset: { v: 'today' } }); })()")
    check("le look ne touche pas les autres onglets", not J("document.body.classList.contains('svlook')"))
    A("ACT.tab({ dataset: { v: 'workout' } })")
    check("onglet Séance : le look est posé", J("document.body.classList.contains('svlook')"))
    check("onglet Séance : tout est resté (programme, voir, Commencer, calendrier, Changer de séance)", N(".svpills .pchip") == 1 and N("[data-act=svPreview]") >= 1 and N("[data-act=startW]") >= 1 and N("[data-act=pastOpen]") == 1 and N("[data-act=pChg]") == 1)
    for mode in ("clair", "sombre"):
      A(f"localStorage.setItem('muscu_theme', '{mode}'); applyTheme(); render()")
      got = J("getComputedStyle(document.body).getPropertyValue('--sk-page').trim()")
      check(f"réglage Apparence « {mode} » : la séance prend les couleurs {mode}s de la liste", got.lower() == look[mode]["page"].lower(), got)
    A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); document.querySelector('[data-act=startW]').click()", 500); A("closeSheet()")
    A("restStop()")
    # selon le jour, la séance d'exemple commence par des séries d'échauffement : retirées ici, pour que les lignes soient toujours les mêmes (30/12)
    A("updW(o => { o.ex.forEach((e, i) => { e.pend = SVR.pendOf(svRows(i)).filter(x => x.k !== 'w'); }); o.pendV = 2; }); render()")
    n0 = J("liveWorkout().ex.length"); check("séance commencée", n0 >= 3, n0)
    check("carte : les séries sont dans un panneau", N(".svblk .svpan") == J("liveWorkout().ex.filter(e => !e.hidden).length"))
    check("une seule série en cours s'allume", N(".svrw.cur") == 1 and J("document.querySelector('.svrw.cur').dataset.i + ':' + document.querySelector('.svrw.cur').dataset.r") == "0:0")
    A("document.querySelector('[data-act=svOk][data-i=\"0\"][data-r=\"0\"]').click()", 400)
    check("série cochée : elle passe en « faite », la suivante s'allume", N(".svrw.done") == 1 and J("document.querySelector('.svrw.cur').dataset.r") == "1")
    check("série cochée : le repos part", J("REST.end > 0"))
    pg.wait_for_timeout(300)
    check("barre de repos en grand : « Ensuite : » avec le nom de l'exercice", N("#restBar .restnx") == 1 and J("document.querySelector('#restBar .restnx b').textContent") == J("svShort(liveWorkout(), 0)"))
    check("barre de repos : −15 s, +15 s, Passer, et les trois points (lot 4)", N("#restBar [data-r='-15']") == 1 and N("#restBar [data-r='15']") == 1 and N("#restBar [data-r=x]") == 1 and N("#restBar [data-r=m]") == 1)
    left = J("parseFloat(document.getElementById('restBar').style.getPropertyValue('--rleft'))"); check("barre de repos : le fond se vide (il reste presque tout au début)", 90 <= left <= 100, left)
    A("ACT.tab({ dataset: { v: 'today' } })"); check("autre onglet : la pastille de repos garde son ancien look", not J("document.body.classList.contains('svlook')") and J("getComputedStyle(document.querySelector('#restBar .restnx')).display") == "none")
    A("restStop(); ACT.tab({ dataset: { v: 'workout' } })")
    A("document.querySelector('.svrw.done [data-act=svCell]').click()", 300); check("série faite : on la touche, le pavé revient", N(".svpad") == 1)
    A("ACT.svPadClose()")
    # --- superset : une seule carte, tour par tour ---
    A("ACT.ssAsk({ dataset: { i: '0' } })", 300)
    check("« Superset avec… » : rien de coché d'avance, Relier éteint", N("#sheet .sspick.on") == 0 and J("document.querySelector('#sheet [data-act=ssLink]').disabled"))
    A("document.querySelector('#sheet [data-act=ssPick][data-v=\"1\"]').click()", 250)
    check("« Superset avec… » : un exercice choisi, Relier allumé", N("#sheet .sspick.on") == 1 and not J("document.querySelector('#sheet [data-act=ssLink]').disabled"))
    A("document.querySelector('#sheet [data-act=ssLink]').click()", 400)
    check("superset : une seule carte pour les deux exercices", N(".svss") == 1 and N(".svblk") == J("liveWorkout().ex.filter(e => !e.hidden).length") - 1)
    check("superset : titre « repos après les deux »", "repos après les deux" in J("document.querySelector('.svsst').textContent"))
    t0 = J("svTotalOf(liveWorkout())(0)"); t1 = J("svTotalOf(liveWorkout())(1)")
    check("superset : autant de tours que la plus longue liste de séries", N(".svss .svtour") + N(".svss .svtf") == max(t0, t1), (t0, t1))
    check("superset : la ligne en cours est celle du 2e exercice (le 1er a déjà sa série du tour 1)", J("document.querySelector('.svrw.cur').dataset.i") == "1")
    A("restStop(); document.querySelector('.svss [data-act=svOk][data-i=\"1\"][data-r=\"0\"]').click()", 400)
    check("superset : le tour fini lance le repos", J("REST.end > 0")); A("restStop()")
    check("superset : le tour fini se plie sur une ligne", N(".svss .svtf") == 1 and "Tour 1" in J("document.querySelector('.svss .svtf').textContent"))
    # tour 2 coché à l'envers : pas de repos après la première coche, repos après la deuxième
    A("document.querySelector('.svss [data-act=svOk][data-i=\"1\"][data-r=\"1\"]').click()", 400)
    check("superset : première coche du tour (dans l'autre ordre) : pas de repos", J("!REST.end"))
    check("superset : la ligne à enchaîner s'allume", J("document.querySelector('.svrw.cur').dataset.i + ':' + document.querySelector('.svrw.cur').dataset.r") == "0:1")
    A("document.querySelector('.svss [data-act=svOk][data-i=\"0\"][data-r=\"1\"]').click()", 400)
    check("superset : deuxième coche du tour : le repos part, une seule fois", J("REST.end > 0")); A("restStop()")
    check("superset : deux tours pliés", N(".svss .svtf") == 2)
    A("document.querySelector('.svss .svtf').click()", 300)
    check("tour plié : on le touche, ses lignes reviennent", N(".svss .svtour.fin .svtl") == 2)
    A("document.querySelector('.svss .svtour.fin [data-act=svCell]').click()", 300); check("tour déplié : toucher un chiffre ouvre le pavé", N(".svpad") == 1); A("ACT.svPadClose()")
    A("document.querySelector('.svss .svtour.fin [data-act=ssFold]').click()", 300); check("tour déplié : on le replie", N(".svss .svtour.fin") == 0)
    # + Ajouter un tour ; un exercice avec une série de plus
    a0 = J("[svTotalOf(liveWorkout())(0), svTotalOf(liveWorkout())(1)]")
    A("document.querySelector('.svss [data-act=ssAddTour]').click()", 400)
    a1 = J("[svTotalOf(liveWorkout())(0), svTotalOf(liveWorkout())(1)]"); check("« + Ajouter un tour » : une série de plus à chaque exercice", a1 == [a0[0] + 1, a0[1] + 1], (a0, a1))
    A("svAddRow(0)", 300); m = J("Math.max(svTotalOf(liveWorkout())(0), svTotalOf(liveWorkout())(1))")
    check("une série de plus pour un exercice : le dernier tour n'a qu'une ligne", J("(() => { const t = [...document.querySelectorAll('.svss .svtour')].pop(); return t.querySelectorAll('.svtl').length; })()") == 1 and J("svTotalOf(liveWorkout())(0)") == m)
    check("règle : ce dernier tour à une ligne finit tout seul (repos après lui)", J(f"sxTourEnd(liveWorkout().ex, 0, svTotalOf(liveWorkout()), {m - 1})"))
    # retirer un tour, annuler
    sig = "JSON.stringify(liveWorkout().ex.slice(0, 2).map(e => [e.sets.length, svRows(liveWorkout().ex.indexOf(e)).length]))"
    s0 = J(sig); A("ACT.ssTour({ dataset: { g: '0', t: '2' } })", 300)
    check("« Tour 3 ⋯ » : type de série de chaque exercice et « Retirer ce tour »", N("#sheet [data-act=svNum]") == 2 and N("#sheet [data-act=ssTourDel]") == 1)
    A("document.querySelector('#sheet [data-act=ssTourDel]').click()", 400); s1 = J(sig)
    check("« Retirer ce tour » : une ligne de moins à chaque exercice", json.loads(s1) == [[a, b - 1] for a, b in json.loads(s0)], (s0, s1))
    A("document.querySelector('.svundo button').click()", 400); check("« Annuler » : le tour revient tel quel", J(sig) == s0, J(sig))
    # menu du groupe : chaque exercice garde son menu ; défaire
    A("ACT.ssMenu({ dataset: { i: '0' } })", 300)
    check("⋯ du superset : le menu de chaque exercice, ajouter un exercice, défaire", N("#sheet [data-act=svExMenu]") == 2 and N("#sheet [data-act=ssAsk]") == 1 and N("#sheet [data-act=ssUndo]") == 1)
    A("document.querySelector('#sheet [data-act=ssUndo]').click()", 400)
    check("« Défaire le superset » : deux cartes normales, séries gardées", N(".svss") == 0 and J("liveWorkout().ex.slice(0, 2).every(e => !e.ss && e.sets.length === 2)"))
    # trois exercices ; un membre « Fini » ne bloque pas
    A("ssLinkLive(0, 1); ssLinkLive(0, 2); render()", 300)
    check("trois exercices : « repos après les trois », tours finis pliés en « n séries »", "repos après les trois" in J("document.querySelector('.svsst').textContent"))
    A("updW(o => { o.ex[2].done = true; }); render()", 300)
    check("un exercice « Fini » sort de la carte et ne bloque pas le repos", "repos après les deux" in J("document.querySelector('.svsst').textContent") and J("sxTourEnd(liveWorkout().ex, 1, svTotalOf(liveWorkout()), 2) === (sxWorkN(liveWorkout().ex[0]) > 2)"))
    A("updW(o => { delete o.ex[2].done; o.ex.forEach(e => { delete e.ss; }); }); render()", 300)
    # vieux superset (données d'avant) : lu tel quel
    A("updW(o => { o.ex[0].ss = 'A'; o.ex[1].ss = 'A'; }); render()", 300); check("vieux superset (lettre A enregistrée avant) : lu dans la nouvelle carte", N(".svss[data-ss=A]") == 1)
    # échauffement dans un superset : repos habituel, pas un tour
    A("restStop(); updW(o => { o.ex[0].sets.unshift({ w: 20, r: 10, wu: true, t: Date.now() - 9e5 }); }); render()", 300)
    check("série d'échauffement dans un superset : rangée à part, les tours ne bougent pas", N(".svss .svtf") == 2 and "Échauffement" in J("document.querySelector('.svss .svtour .svtt').textContent"))
    # rien de perdu sur la carte normale
    A("updW(o => { o.ex.forEach(e => { delete e.ss; }); }); render()", 300)
    check("carte normale : numéro (type de série), repos ⏱, ⋯, + Ajouter une série, Retirer", N(".svblk [data-act=svNum]") > 0 and N(".svblk [data-act=svRestAsk]") > 0 and N(".svblk [data-act=svExMenu]") > 0 and N(".svblk [data-act=svAddRow]") > 0 and N(".svblk .svdel") > 0)
    check("« Retirer » reste caché tant qu'on ne glisse pas la ligne", J("getComputedStyle(document.querySelector('.svrw .svdel')).opacity") == "0")
    A("document.querySelector('[data-act=svCell][data-i=\"1\"][data-r=\"0\"]').click()", 300)
    check("pavé : mêmes touches qu'avant (12 + fermer, −, +, →)", N(".svpad .svkey") == 16, N(".svpad .svkey")); A("ACT.svPadClose()")
    # --- retouches du 28/12 au soir : nom court dans les tours, « PDC », « 6 à 8 reps visées », durée arrondie vers le bas ---
    check("carte normale : « N à M reps visées »", bool(re.search(r"\d+ à \d+ reps visées", J("document.querySelector('#app .svblk .svsub').innerText"))), J("document.querySelector('#app .svblk .svsub').innerText"))
    check("durée de l'écran de séance : 9:31 donne « 9 min », la durée gardée ailleurs ne change pas (« 10 min »)", J("[svDurTxt(571000), fmtDurMin(571000), svDurTxt(59000)]") == ["9 min", "10 min", "0 min"], J("[svDurTxt(571000), fmtDurMin(571000), svDurTxt(59000)]"))
    A("updW(o => { o.ex[0] = { id: 'lat_pulldown_pron', sets: [], ss: 'A' }; o.ex[1] = { id: 'dips', sets: [], ss: 'A' }; }); S._svC = null; render()", 300)
    full = J("getEx('lat_pulldown_pron').name")
    check("tour d'un superset : nom court (avant « – »), nom complet gardé pour les lecteurs d'écran", " – " in full and J("document.querySelector('.svss .svtl[data-i=\"0\"] .svtln b').textContent") == full.split(" – ")[0] and full in J("document.querySelector('.svss .svtl[data-i=\"0\"] .svtlx').getAttribute('aria-label')"), full)
    check("« Ensuite : » prend le même nom court", J("svShort(liveWorkout(), 0)") == full.split(" – ")[0])
    check("deux exercices du même superset qui auraient le même nom court : nom complet gardé", J("svShort({ ex: [{ id: 'lat_pulldown_pron', ss: 'A' }, { id: 'lat_pulldown_pron', ss: 'A' }] }, 0)") == full)
    check("poids du corps sans lest : la case montre « PDC »", J("document.querySelector('.svss [data-act=svCell][data-i=\"1\"][data-f=w] .svbox').textContent.trim()") == "PDC" and "poids du corps" in J("document.querySelector('.svss [data-act=svCell][data-i=\"1\"][data-f=w]').getAttribute('aria-label')"))
    A("document.querySelector('.svss [data-act=svOk][data-i=\"1\"]').click()", 400)
    check("« PDC » n'est qu'un affichage : la série validée garde 0 kg de lest", J("liveWorkout().ex[1].sets.length") == 1 and J("liveWorkout().ex[1].sets[0].w") == 0, J("JSON.stringify(liveWorkout().ex[1].sets)"))
    A("restStop(); document.querySelector('.svss [data-act=svCell][data-i=\"1\"][data-f=w]').click()", 300)
    check("« PDC » : le pavé s'ouvre comme avant sur la case", N(".svpad .svkey") == 16); A("ACT.svPadClose()")
    check("carte normale d'un exercice lesté : « PDC » aussi, et un lest tapé s'affiche en chiffres", J("svPdc('lest', 'w', 0) && svPdc('lest', 'w', null) && !svPdc('lest', 'w', 10) && !svPdc('wr', 'w', 0) && !svPdc('lest', 'r', 0)"))
    A("(() => { const w = liveWorkout(); if (w) Store.del(w._id); render(); })()")
    check("aucune erreur JavaScript pendant le test", not errs, errs[:3])
    b.close()
finally:
  srv.terminate()
print(f"\n{R['ok']} OK, {len(R['bad'])} échec(s)"); [print("  -", x) for x in R["bad"]]
sys.exit(1 if R["bad"] else 0)
