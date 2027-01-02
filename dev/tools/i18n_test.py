# Test des langues (17/12) — fait échouer la livraison s'il manque un mot.
#  1. Dictionnaires : chaque texte connu existe dans chaque langue prête (avec sa langue de secours : en-GB → en),
#     les repères {0}, {s} sont les mêmes, les pluriels sont bien écrits, et rien n'est identique au français
#     sauf la liste blanche dev/i18n/_identiques.json.
#  2. Écrans : chaque onglet ouvert avec les données d'exemple dans chaque langue prête ; tout texte resté en français = échec.
#  3. Place : sur le plus petit iPhone (375 × 667), aucun texte coupé qui ne l'était pas déjà en français.
# Lancer depuis dev/ après build.py --local :  python3 tools/i18n_test.py   (--dico pour la partie 1 seule, --amis pour Amis seul ; PAGES=8 pages à la fois)
import asyncio, json, os, re, sys
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
I = f"{D}/i18n"; RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  if cond: RES["ok"] += 1; print("OK   " + name)
  else: RES["bad"].append(name); print("FAIL " + name + (f"  ({info})" if info else ""))
def load():
  dicts = {}
  for f in sorted(os.listdir(I)):
    if f.endswith(".json") and not f.startswith("_"):
      dicts.setdefault(f.split(".")[0], {}).update({k: v for k, v in json.load(open(f"{I}/{f}", encoding="utf-8")).items() if not k.startswith("_")})
  return dicts
def ready_langs():
  src = open(f"{D}/src/i18n.js", encoding="utf-8").read()
  return [x for x in re.findall(r'"([a-z]{2}-[A-Z]{2})"', re.search(r"LANGS_READY = \[([^\]]*)\]", src).group(1)) if not x.startswith("fr")]
PH = re.compile(r"\{(\d+|[s-z])(?:\|[^{}]*)?\}")
def part1():
  dicts = load(); same = json.load(open(f"{I}/_identiques.json", encoding="utf-8")); keys = set()
  for code, d in dicts.items(): keys |= set(d)
  # les noms d'exercices écrits dans exnoms.js : un nom français changé sans sa traduction = échec (sinon il resterait en français partout)
  t = open(f"{D}/src/exnoms.js", encoding="utf-8").read()
  noms = {json.loads(v) for b in re.findall(r"const EX_NOM(?:_BASE)? = \{(.*?)\n\};", t, re.S) for v in re.findall(r'":\s*("(?:[^"\\]|\\.)*")', b)}
  check(f"noms d'exercices lus dans exnoms.js ({len(noms)})", len(noms) > 300); keys |= noms
  for lang in ready_langs():
    chain = [dicts[c] for c in [lang, lang.split("-")[0], "en"] if c in dicts]; chain = [d for i, d in enumerate(chain) if d not in chain[:i]]
    ok_same = set(same.get("*", [])) | set(same.get(lang, [])) | set(same.get(lang.split("-")[0], []))
    miss, ph, plu, ident = [], [], [], []
    for k in sorted(keys):
      v = next((d[k] for d in chain if k in d), None)
      if v is None: miss.append(k); continue
      if sorted(set(m.group(1) for m in PH.finditer(k))) != sorted(set(m.group(1) for m in PH.finditer(v))) and not re.search(r"\{\d+\}", k) is None and len(re.findall(r"\{\d+\}", v)) == 0: ph.append(k)
      for m in re.finditer(r"\{\d+\|([^{}]*)\}", v):
        if "other:" not in m.group(1): plu.append(k)
      if v == k and k not in ok_same and re.search(r"[a-zà-ÿ]{3,}", k): ident.append(k)
    check(f"{lang} : chaque texte a sa traduction ({len(keys)} textes)", not miss, f"{len(miss)} manquent : {miss[:8]}")
    if not lang.startswith("en"):  # l'anglais dépanne, mais une langue proposée doit être complète
      own = [dicts[c] for c in [lang, lang.split("-")[0]] if c in dicts]; ang = [k for k in sorted(keys) if not any(k in d for d in own) and k not in ok_same]
      check(f"{lang} : aucun texte retombé sur l'anglais", not ang, f"{len(ang)} : {ang[:5]}")
    check(f"{lang} : pluriels bien écrits (forme other: présente)", not plu, plu[:5])
    check(f"{lang} : aucun texte identique au français hors liste blanche", not ident, f"{len(ident)} : {ident[:10]}")
FEN = {"fen:filtres": "ACT.addEx();S.exFiltOpen=true;renderSheet()",  # les fenêtres, ouvertes en dernier : Ajouter un exercice › Filtres, et Remplacer (pendant une séance)
  "fen:remplacer": "S.tab='workout';if(!liveWorkout())ACT.startW({dataset:{v:'Bras'}});render();rpOpen(0)"}
# « Récupérer mon historique », étape par étape : deux séances, une charge bizarre, une ligne vide, un exercice inconnu
CSV = json.dumps("Date;Exercice;Poids (kg);Reps\n25/05/2022;Zorglub;22,5;8\n26/06/2022;Développé couché;900;5\n26/06/2022;Développé couché;80;8\n;Squat;;\n")
IMPORT = f"S.imp=null;recupText({CSV},'x.csv');"; CREE = "S.imp.plan.names.forEach(n=>{if(!S.imp.map[n].id)S.imp.map[n]={id:null,sure:true,create:{grp:'jambes'}}});ACT.recupAdd();"
FEN.update({"fen:import2": IMPORT, "fen:importcol": IMPORT + "ACT.recupFix()", "fen:import3": IMPORT + "ACT.recupNext()", "fen:importex": IMPORT + "ACT.recupNext();ACT.recupEx({dataset:{v:'0'}})",
  "fen:importrefait": IMPORT + "S.imp.map['Zorglub']={id:'tri_push_uni',sure:false,avant:true,neuf:'f_cat_extension_poulie_haute_barre_droite'};ACT.recupNext()",  # ligne redemandée d'un import refait
  "fen:importfin": IMPORT + "ACT.recupNext();" + CREE, "fen:importannule": IMPORT + "ACT.recupNext();if(S.imp.plan.add.length){" + CREE + "}const L=recupDoc();L.lots[L.lots.length-1].at=+new Date(2021,2,26);Store.set('imports',L);ACT.recupUndo({dataset:{v:recupDoc().lots.slice(-1)[0].id}})",
  "fen:importdeja": IMPORT, "fen:importcompte": "S.imp=null;S.rgO='';rgGo('compte')"})
# « Restaurer » et « Remplacer » : les dates écrites dans ces deux fenêtres, avec trois éléments (le dernier texte finit par « … »)
DON4 = "S.don={docs:{},date:'2021-03-06T12:00:00',add:['w-1'],same:[],diff:['d-2021-03-07','d-2021-03-08','profile','d-2021-03-09']};"
FEN.update({"fen:courses": "S.shop={};openSheet(fridgeShopSheet)", **{"fen:aj" + k: "closeSheet();resetAdd('');S.add.tab='" + k + "';" + x + "openSheet(addSheet)" for k, x in {"search": "S.add.q='zzqx';", "scan": "", "photo": "", "ia": "", "recipes": ""}.items()},
  "fen:etiquette": "closeSheet();resetAdd('');S.add.tab='scan';S.add.scan={step:'label',barcode:'123'};openSheet(addSheet)", "fen:plat": "S.dishSheet='Zorglub';openSheet(dishSheet)", "fen:restaurer": DON4 + "openSheet(donPlanSheet)", "fen:remplacerdon": DON4 + "ACT.donAll()", "fen:restaurer2": DON4 + "S.don.diff=['profile','program','settings'];openSheet(donPlanSheet)", "fen:restaurer3": DON4 + "S.don.diff=['program','settings','profile'];openSheet(donPlanSheet)",
  "fen:restaurer4": DON4.replace("['w-1']", "['w-1','w-2','d-2021-03-27','card-1']") + "S.don.date='2021-03-26T12:00:00';S.don.diff=['d-2021-03-27'];openSheet(donPlanSheet)", "fen:restaurer5": DON4.replace("['w-1']", "['w-1','d-2021-03-27','d-2021-03-28']") + "S.don.diff=['d-2021-03-27'];ACT.donAll()", "fen:restaurer6": DON4.replace("['w-1']", "['w-1','d-2021-03-27']") + "openSheet(donPlanSheet)"})
# Dates en chiffres (01/01/2027) : (texte, ce qui doit s'afficher en en-US, en de-DE). Celles de l'appli suivent le pays, celles tapées par la personne ne changent jamais.
DATES = [(x, x, x) for x in ["Leg day, 03/06/2021", "Leg day, 06/03/2021", "✎ Seat 4, 03/06/2021", "Leg day · 03/06/2021", "03/06/2021, Leg day", "Leg day 03/06/2021", "Leg day (03/06/2021)", "Leg day : 03/06/2021", "03/06/2021 : Leg day", "03/06/2021"]] + [
  ("Import du 06/03/2021 : 2 séances.", "Import from 03/06/2021: 2 workouts.", "Import vom 06.03.2021: 2 Trainings."),
  ("Import du 31/02/2021 : 2 séances.", "Import from 31/02/2021: 2 workouts.", "Import vom 31/02/2021: 2 Trainings."),  # date impossible : telle quelle
  ("Restaurer la sauvegarde du 06/03/2021", "Restore backup from 03/06/2021", "Backup vom 06.03.2021 wiederherstellen"),
  ("journal du 07/03/2021, journal du 08/03/2021", "food log from 03/07/2021, food log from 03/08/2021", "Tagebuch vom 07.03.2021, Tagebuch vom 08.03.2021"),
  ("journal du 07/03/2021…", "food log from 03/07/2021…", "Tagebuch vom 07.03.2021…"),
  ("séance « Leg day, 03/06/2021 » du 06/03/2021", "“Leg day, 03/06/2021” workout from 03/06/2021", "„Leg day, 03/06/2021“-Training vom 06.03.2021"),
  ("séance « Leg day » du 06/03/2021…", "“Leg day” workout from 03/06/2021…", "„Leg day“-Training vom 06.03.2021…"),
  ("séance « Leg day », datée du 06/03/2021", "workout “Leg day”, dated 03/06/2021", None),
  ("Développé couché (barre), 9000 kg le 06/04/2021", "Bench Press (Barbell), 9000 kg on 04/06/2021", None),
  ("La séance importée le 06/04/2021 sera retirée de ton historique, avec ses records.", "The workout imported on 04/06/2021 will be removed from your history, along with its records.", None),
  ("2 séances et 1 jour du journal", "2 workouts and 1 food log day", "2 Trainings und 1 Tagebuchtag"),
  ("1 jour du journal", "1 food log day", "1 Tagebuchtag"), ("2 autres éléments", "2 other items", "2 weitere Elemente"), ("2 séances, 1 jour du journal et 1 autre élément", "2 workouts, 1 food log day and 1 other item", "2 Trainings, 1 Tagebuchtag und 1 weiteres Element"),
  ("de préférence avant le 4/26/2020", "best by 4/26/2020", None), ("De préférence avant le 26/04", None, "Mindestens haltbar bis 26/04"), ("À consommer jusqu'au 26/04", "Use by 26/04", "Zu verbrauchen bis 26/04"),
  ("Remplacer ces 3 éléments ?", "Replace these 3 items?", "Diese 3 Elemente ersetzen?"), ("Remplacer cet élément ?", "Replace this item?", "Dieses Element ersetzen?")]
# Chaque endroit du code qui écrit une date en chiffres doit la mettre juste après « du » ou « le » : c'est à cela que le moteur reconnaît une date de l'appli (i18nTokVal).
CHIFFRES = r"""\$\{(?:recupDate\(|[^{}]*toLocaleDateString\("fr-FR"\)|k\.slice\(10, 12\)\}/)"""
SANS = ["const date = `${k.slice(10, 12)}"]  # le tableau pour Excel, jamais affiché
# Le mot « IA » ne s'écrit pas dans l'app (Vuthy, 23/12/2026) : on dit ce que fait la fonction. Seules exceptions, gardées exprès : la mention des photos créées par ordinateur, le repère officiel « AI » des vitamines, et un titre en attente d'un choix.
IA_GARDE = ["Photo générée par IA pour illustrer le plat", "Une photo réaliste générée pour chaque plat, collation ou recette créé par l'IA", "AI (peu de soleil)", "; AI = apport jugé suffisant)",
  "Bilan IA de la semaine"]  # ce titre attend le choix de Vuthy (01/01/2027)
IA_MOT = re.compile(r"\b(?:IA|AI|KI)\b|\bI\.A\.|intelligence artificielle|inteligencia artificial|inteligência artificial|intelligenza artificiale|artificial intelligence|künstliche.? intelligenz", re.I)
def part_ia():
  def mots(t):  # « ia » en minuscules : un nom dans le code (data-v="ia", iaCtx), pas un texte
    for g in IA_GARDE: t = t.replace(g, "")
    return [t[max(0, m.start() - 40):m.end() + 30] for m in IA_MOT.finditer(t) if m.group() not in ("ia", "ai", "ki")]
  faux = []; fich = [f"{D}/src/{f}" for f in os.listdir(f"{D}/src") if f.endswith((".js", ".html"))]
  for d, _, L in os.walk(f"{D}/../mobile/src"): fich += [os.path.join(d, f) for f in L if f.endswith((".ts", ".tsx")) and ".test." not in f and f not in ("i18n-core.ts",)]
  for f in sorted(fich):
    t = re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group().count("\n"), open(f, encoding="utf-8").read(), flags=re.S)
    for i, l in enumerate(t.split("\n"), 1):
      l = re.sub(r"(^|[\s;,{})])//.*", "", l)
      if f.endswith("nutrition.js"): l = l.replace('"AI"', "")  # colonne « type » des vitamines : apport satisfaisant
      faux += [f"{os.path.basename(f)}:{i} …{x}" for x in mots(l)]
  check(f"code : le mot « IA » n'est écrit nulle part hors des mentions gardées ({len(fich)} fichiers)", not faux, faux[:8])
  dicts = load(); faux = [f"{c} : {k[:60]} → {v[:60]}" for c, d in dicts.items() for k, v in d.items() if not any(g in k for g in IA_GARDE) and (mots(k) or mots(v))]
  check("traductions : pas le mot « IA » non plus (AI, KI…)", not faux, faux[:8])
def part_dates():
  n, faux = 0, []
  for f in sorted(os.listdir(f"{D}/src")):
    if not f.endswith(".js") or f == "i18n.js": continue
    for i, l in enumerate(open(f"{D}/src/{f}", encoding="utf-8"), 1):
      for m in re.finditer(CHIFFRES, l):
        if any(x in l for x in SANS): continue
        n += 1
        if not re.search(r"(^|[ `])(du|le) $", l[:m.start()]): faux.append(f"{f}:{i} …{l[max(0, m.start() - 40):m.end()]}")
      for m in re.finditer(r'toLocaleDateString\("fr-FR"\)|toLocaleDateString\(\)', l):  # une date en chiffres gardée à part (sauf recupDate, suivie ci-dessus)
        if "const recupDate =" not in l and not re.search(r"\$\{[^{}]*$", l[:m.start()]): faux.append(f"{f}:{i} {l.strip()[:80]}")
  check(f"code : chaque date en chiffres suit « du » ou « le » ({n} endroits)", n >= 7 and not faux, faux or n)
def chaine(c): d = {}; [d.update(load().get(x) or {}) for x in {"es-MX": ["es"], "en-GB": ["en"]}.get(c, []) + [c]]; return d  # ce que la personne lit vraiment (le Mexique complète l'espagnol)
def part_noms():
  # un texte qui envoie vers un écran cite son vrai nom : « Réglages › Séance », « Scanner » (sauf les chemins d'autres applis, « ⚙ Réglages »)
  faux, n = [], 0
  for c in load():
    if c.startswith("_"): continue
    d = chaine(c)
    for k, v in d.items():
      for m in re.finditer(r"(?<!⚙ )Réglages((?: › [A-ZÉÀ][^›.,;:()»]*)+)", k):
        noms = [d["Réglages"]]
        for x in m[1].split("›")[1:]:
          w = x.split(); noms.append(next((d[" ".join(w[:j])] for j in range(len(w), 0, -1) if " ".join(w[:j]) in d), "?" + x))
        n += 1
        if not all(x.lower() in v.lower() for x in noms): faux.append(f"{c} : {v[:90]} (attendu {' › '.join(noms)})")
      if k.startswith("Pas trouvé ? Utilise") and not (d["Décrire"] in v and d["Scanner"] in v): faux.append(f"{c} : {v[:90]}")
  check(f"traductions : chaque chemin « Réglages › … » cite le vrai nom des écrans ({n})", n > 80 and not faux, f"{len(faux)} : {faux[:6]}")
  mx = [f"{k[:40]} → {v[:60]}" for k, v in chaine("es-MX").items() if re.search(r"(?<!azúcar )(?<!azúcares )(?<!sal )(?<!grasa )\b[Aa]ñ[aá]d|en [Aa]justes\b|[Aa]justes ›|tus ajustes", v)]
  check("Mexique : « Configuración » et « Agregar », jamais « Ajustes › » ni « Añadir »", not mx, f"{len(mx)} : {mx[:5]}")
CHERCHE = {"matériel à soi": "salleMatSave({nom:'Force'},lieuHabituel());ACT.msOpen();S.ms.onglet='materiel';render();toast('« '+salleNomVu(salleToutes().find(l=>l.perso))+' » est dans ta liste')", "matériel déjà là": "S.msa=msaNouveau({nom:'Force',err:salleMatSave({nom:'Force'},lieuHabituel()).error,pas:'form'});openSheet(msaSheet)", "matériel cherché": "S.msa=msaNouveau({nom:'Force'});openSheet(msaSheet)", "produits de marque": "S.add.tab='search';S.add.q='Force';openSheet(addSheet)", "ajout au frigo": "S.tab='fridge';S.fgq=null;S.fq='Force';fgGo('add')", "frigo, sa fiche": "S.tab='fridge';S.fq='Force';ACT.fridgePick({dataset:{i:'-1'}})", "matériel": "S.msa=msaNouveau({nom:'Force'});openSheet(msaSheet)", "explorer": "S.tab='explore';S.xq='Kilos';render()", "frigo": "S.tab='fridge';S.fgq='Force';render()", "mes progrès": "S.tab='progress';S.progSub=null;S.ppSec='force';S.ppQ='Kilos';render()"}
async def part_formes(b):
  from i18n_page import open_app
  for lang in ready_langs():
    cx, pg = await open_app(b, lang, 375, 667, demo=False, page="dist/index.html"); R = await pg.evaluate(FORMES); await cx.close()
    check(f"{lang} : toutes les formes du frigo traduites (durées, quantités, dates, mois)", not R, R[:6])
async def part_signes(b):  # un nom de la personne avec un emoji ou une flèche reste comme tapé ; « Jeté » du frigo n'est pas le mouvement ; des milliers d'emojis ne bloquent jamais
  from i18n_page import open_app
  for lang in ready_langs():
    cx, pg = await open_app(b, lang, 375, 667, demo=False, page="dist/index.html")
    R = await pg.evaluate("""()=>{const T=x=>i18nTr(x,I18N.chain,I18N.lang,0),o=[];for(const x of ['⭐ Force','Force ⭐','Dos ➜','🔥 Repos 🔥','≈ Force','→ Volume','🧊 Force','‹ Force','pot','pots','janvier','février','mars','mai','juin','août','Viande','produit fini','Comment ça marche','🗄️ Placard','‹ Ajouter','⭐ Dos · mars','⭐ Dos, mai'])if(T(x)!==x)o.push([x,T(x)]);
      if(tSens('Jeté','frigo')===T('Jeté')||tSens('Jeté','frigo')==='Jeté')o.push(['Jeté',tSens('Jeté','frigo')]);
      const t=Date.now();for(const s of ['a'+'😀'.repeat(50000)+'b','a '+'⭐'.repeat(50000)+' b','😀'.repeat(50000),'a'+'😀 '.repeat(20000)+'b'])if(T(s)!==s)o.push('emojis changés');if(Date.now()-t>1500)o.push('lent : '+(Date.now()-t)+' ms');return o}"""); await cx.close()
    check(f"{lang} : noms avec emoji gardés, « Jeté » du frigo à part, 50 000 emojis sans blocage", not R, R)
async def part_service(b):  # réponses du service remplacées par des fausses : jamais un message technique en anglais
  from i18n_page import open_app
  cx, pg = await open_app(b, "es-MX", 375, 667, demo=False, page="dist/index.html")
  R = await pg.evaluate("""async()=>{ACCORD.ok=()=>true;Store.set('settings',{...Store.get('settings',{}),geminiKey:'test'});const o=[];
    for(const [st,corps] of [[400,{error:{message:'API key not valid. Please pass a valid API key.'}}],[401,{error:{message:'Unauthorized'}}],[400,{error:{message:'Bad thing'}}],[200,{candidates:[{content:{parts:[{text:'voila {pas du json}'}]}}]}],[200,{candidates:[{content:{parts:[{text:'rien'}]}}]}]]){
      window.fetch=async()=>new Response(JSON.stringify(corps),{status:st});try{await aiJSON('x');o.push('aucune erreur')}catch(e){const t=aiErr(e);o.push([t,i18nTr(t,I18N.chain,I18N.lang,0)])}}return o}"""); await cx.close()
  cle = "Ta clé Gemini est refusée : vérifie-la dans Réglages › Compte et données."; att = [cle, cle, "Ça n'a pas marché : erreur 400", "Ça n'a pas marché : réponse illisible", "Ça n'a pas marché : réponse illisible"]
  check("service : clé refusée, erreur et réponse illisible en phrases claires et traduites", [r[0] for r in R] == att and all(r[1] and r[1] != r[0] for r in R), R)
async def part_cherche(b):  # le mot cherché reste comme tapé, même s'il existe en français (« Force » : pas « Strength »)
  from i18n_page import open_app
  cx, pg = await open_app(b, "en-GB", 375, 667, page="dist/index.html"); vus = {}
  for nom, js in CHERCHE.items():
    await pg.evaluate("()=>{closeSheet();resetAdd('');" + js + "}"); await pg.wait_for_timeout(300)
    vus[nom] = [x.replace("\u200c", "") for x in (await pg.evaluate("document.body.innerText")).split("\n") if re.search("Force|Strength|Kilos|Volume", x) and not (nom == "mes progrès" and x == "Strength")]  # là, « Strength » est le nom de l'onglet
  await cx.close(); check(f"recherche : le mot tapé reste comme tapé ({len(CHERCHE)} écrans)", all(v and not re.search("Strength|Volume", str(v)) for v in vus.values()), vus)
  cx, pg = await open_app(b, "de-DE", 320, 568, page="dist/index.html"); larges = {}  # un mot de 60 lettres ne dépasse jamais du plus petit écran
  for nom, js in CHERCHE.items():
    await pg.evaluate("()=>{closeSheet();resetAdd('');" + js.replace("Force", "W" * 60).replace("Kilos", "W" * 60) + "}"); await pg.wait_for_timeout(300)
    x = await pg.evaluate("[document.documentElement.scrollWidth,...[...document.querySelectorAll('body *')].filter(e=>e.offsetParent&&/W{60}/.test([...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue).join(''))).map(e=>Math.max(e.getBoundingClientRect().right,e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).textOverflow!=='ellipsis'&&e.clientWidth?999:0))]")
    if len(x) < 2 or max(x) > 321: larges[nom] = x
  await pg.evaluate("()=>{closeSheet();resetAdd('');S.add.tab='search';S.add.q='   ';openSheet(addSheet)}"); vide = await pg.evaluate("!document.querySelector('[data-act=offSearch]')")
  await cx.close(); check(f"recherche : un mot très long ne dépasse pas à 320 points ({len(CHERCHE)} écrans)", not larges, larges); check("recherche faite d'espaces : pas de bouton vide", vide)
async def part_echecs(b):  # « Ça n'a pas marché : … » : la fin aussi est traduite, pour chaque message écrit dans le code
  from i18n_page import open_app
  fins = {"réessaie"}
  for f in ("platform_pwa.js", "platform_claude.js", "nutrition.js", "actions.js", "recipes.js"):
    fins |= set(re.findall(r'throw \{[^}]*message: (?:[\w.?]+ \|\| )?"([^"]+)"', open(f"{D}/src/{f}", encoding="utf-8").read()))
  fins = sorted(x + "500" if x.endswith(" ") else x for x in fins)
  for lang in ready_langs():
    cx, pg = await open_app(b, lang, 375, 667, demo=False, page="dist/index.html")
    R = await pg.evaluate("L=>L.map(m=>{I18N.miss.clear();const t=aiErr({message:m});return [t,i18nTr(t,I18N.chain,I18N.lang,0),i18nTr(m,I18N.chain,I18N.lang,0),m]})", fins); await cx.close()
    faux = [r for r in R if not r[0].startswith("Ça n'a pas marché : ") or r[1] in (None, r[0]) or r[2] in (None, r[3]) or r[3] in r[1]]
    check(f"{lang} : « Ça n'a pas marché : … » traduit jusqu'au bout ({len(fins)} messages)", len(fins) >= 9 and not faux, faux[:4])
# Amis et Communauté : la page compilée avec AMIS_TEST=1, et un faux serveur dans la page (tools/amis_exemple.js). Un pas = [nom, code] ; on attend entre deux pas.
AID = "__amisId"; COM = "S.tab='amis';S.cmU=null;S.cmFeed=false;S.cmPost=null;S.cmG=null;S.cmGV='';S.cmJoin=null;S.cmStop=null;"; FRI = "S.tab='friends';S.frConfirm=null;S.frMod=null;S.frV="
GRP = COM + f"S.cmT='groupes';S.cmG={AID}(301);"; RELIRE = "FR.cm.t={};"; RD = ";render()"
def SH(nom, v=None): return f"ACT.{nom}({{dataset:{json.dumps(v or {})},disabled:false}})"
ID = lambda n: f"00000000-0000-4000-8000-{n:012d}"
AMIS = [  # « avant » : sans compte, sans Amis, sans profil
  *[(f"amis {t}", COM + f"S.cmT='{t}'" + RD) for t in ("amis", "classement", "defis", "groupes")],
  ("code ouvert", "S.cmCodeOpen=true;S.cmInv=true;S.cmT='amis'" + RD), ("fil", "S.cmFeed=true" + RD), *[(f"publication {n}", COM + f"S.cmPost='{ID(n)}'" + RD) for n in (101, 103, 104, 105, 106, 107, 108)],
  *[(f"ami {n}", COM + f"S.cmU='{ID(n)}'" + RD) for n in (2, 3, 6)], ("défi, arrêter", COM + f"S.cmT='defis';S.cmStop='{ID(501)}'" + RD), ("défi neuf", SH("cmDefiNew", {"v": ID(2)})), ("défi neuf, jours", SH("cmDSet", {"k": "kind", "v": "jours"})),
  *[(f"profil {v or 'moi'}", "S.frSetup=null;" + FRI + f"'{v}'" + RD) for v in ("", "setup", "add", "req", "list", "inbox", "set", "u:" + ID(2), "u:" + ID(3), "vs:" + ID(2), "vs:" + ID(6))],
  ("nutrition d'un ami", FRI + f"'u:{ID(3)}';S.frSec='nutrition'" + RD), ("pseudo pris", FRI + "'setup';S.frPsOk=false;S.frPsIdeas=['alex.fit2']" + RD), ("pseudo libre", "S.frPsOk=true;S.frSetup={ps:'force',name:'Force',city:''}" + RD), ("arrêter Amis", FRI + "'set';S.frConfirm='off'" + RD),
  ("menu d'un ami", SH("frUserMenu", {"v": ID(2)})), ("menu, bloquer", f"S.frConfirm='bl{ID(2)}';renderSheet()"), ("menu, retirer", f"S.frConfirm='rm{ID(2)}';renderSheet()"), ("commentaires", SH("frComments", {"v": ID(101)})), ("répondre", SH("frReply", {"v": ID(201), "n": "Lucas"})),
  ("menu publication", SH("frMenu", {"v": ID(101)})), ("QR", "ACT.frQRShow()"), ("réactions", SH("frPick", {"v": ID(101)})), ("envoyer ma séance", "ACT.cmLnkSend()"), ("bravo", "S.frB={wid:workouts().find(w=>!w.live&&w.end)._id,vis:'friends',photos:[]};openSheet(frBravoSheet)"),
  ("publier", "ACT.frBravoPub()"), ("mes publications", FRI + "''" + RD), ("menu, la mienne", "S.frMenu=frPosts()[0].id;S.frConfirm=null;openSheet(frMenuSheet)"), ("ma naissance", "S.cmBirth='';openSheet(cmAgeSheet)"), ("mon âge", "S.cmBirth='2000-01-15';renderSheet()"),
  ("même repas", "ACT.mpInbox()"), ("à table", "(()=>{const e=(day(todayKey()).entries||[])[0];S.mpT={e:e.id,u:['" + ID(2) + "','" + ID(3) + "'],g:{},me:0};openSheet(mpTableSheet)})()"),
  ("groupe", GRP + RD), ("groupe, défi fini", f"__AMIS.fin=1;{RELIRE}" + RD), ("groupe, défi bientôt", f"__AMIS.fin=0;__AMIS.tot=1;{RELIRE}" + RD), ("groupe, chacun 3", f"__AMIS.tot=0;__AMIS.defi='chacun3';{RELIRE}" + RD), ("groupe, repas", f"__AMIS.defi='repas5';__AMIS.hors=1;{RELIRE}" + RD), ("groupe, le plus", f"__AMIS.defi='plus';{RELIRE}S.cmGDM=true" + RD), ("groupe vide", f"__AMIS.defi=0;__AMIS.meet=0;{RELIRE}" + RD),
  *[(f"groupe {v}", f"S.cmGV='{v}'" + RD) for v in ("menu", "members", "notif", "voit", "edit")], ("groupe, sourdine", f"__AMIS.mute=new Date(Date.now()+864e5).toISOString();S.cmGV='notif';{RELIRE}" + RD), ("groupe, signaler", "S.cmGV='menu';S.cmGRepOk=true" + RD),
  ("groupe, inviter", "S.cmGV='';ACT.cmGInvite()"), ("rendez-vous", "ACT.cmGMeetNew()"), ("défi du groupe", "ACT.cmGDefiNew()"), *[(f"défi du groupe {k}", SH("cmGDSet", {"k": "kind", "v": k})) for k in ("ensemble", "chacun3", "repas5", "plus")],
  ("quitter", "ACT.cmGLeave()"), ("quitter, suite", "ACT.cmGNextAsk()"), ("supprimer", "ACT.cmGDel()"), ("membre", SH("cmGMember", {"v": ID(2)})), ("membre, bloquer", "S.cmGOk='bl';renderSheet()"), ("groupe neuf", "ACT.cmGNew()"), ("lien de groupe", COM + "S.cmT='groupes';S.cmJoin='XNQXPK'" + RD),
  ("simple membre", f"__AMIS.role='member';{RELIRE}" + GRP + RD), ("simple membre, menu", "S.cmGV='menu'" + RD), ("simple membre, quitter", "ACT.cmGLeave()"),
  ("accueil", "S.tab='home'" + RD), ("explorer", "S.tab='explore'" + RD), ("profil", "S.tab='profile'" + RD), ("nutrition", "S.tab='nutrition'" + RD)]
AMIS_VIDE = [*[(f"sans ami, {t}", COM + f"S.cmT='{t}'" + RD) for t in ("amis", "classement", "defis", "groupes")], ("sans ami, mon profil", FRI + "''" + RD), *[(f"sans ami, {v}", FRI + f"'{v}'" + RD) for v in ("list", "inbox", "req")],
  *[(f"Amis éteint, {t}", "frSetSave({friendsOn:false});" + COM + f"S.cmT='{t}'" + RD) for t in ("amis", "classement", "defis", "groupes")], ("trop jeune", "frSetSave({frAge:{no:true,min:16}});S.cmT='amis'" + RD),
  *[(f"sans compte, {t}", "localStorage.removeItem('muscu_sess');" + COM + f"S.cmT='{t}'" + RD) for t in ("amis", "classement", "defis", "groupes")]]
# les phrases courtes du bas de l'écran (toast) et les erreurs, telles que le code les écrit : traduites aussi
def amis_phrases():
  t = "\n".join(open(f"{D}/src/{f}", encoding="utf-8").read() for f in ("friends.js", "friendsview.js", "communaute.js", "mangepareil.js")); L = set()
  for m in re.findall(r'toast\((.*?)\);', t): L |= set(re.findall(r'"([^"]{4,})"', m))
  L |= set(re.findall(r'return "([^"$]{12,})";', t[t.index("function frErr"):t.index("function frErr") + 2200]))
  L -= {"Envoi dès qu'il y a internet", "ils n'ont", "ton ami"}  # morceaux de phrases : les phrases entières sont là
  L |= {f"{a} : {b} plus qu'à dire oui" for a in ("Envoyé", "Envoi dès qu'il y a internet") for b in ("ils n'ont", "\u200cLucas\u200c n'a")} | {"Demande envoyée à \u200cLucas\u200c", "\u200cLucas\u200c est ton ami ✓", "« \u200cForce\u200c » ajoutée à tes séances", "👏 envoyé à \u200cLucas\u200c"}
  return sorted(x for x in L if re.search("[a-zà-ÿ]{3}", x) and " " in x)
PG_ = {}
AMIS_PIEGES = """async()=>{const K=[],ko=(n,x)=>K.push(n+' : '+x),vu=h=>{const e=document.createElement('div');e.innerHTML=h;document.body.append(e);i18nTree(e);const x=e.innerText.replace(/\\u200c/g,'').replace(/\\s+/g,' ');e.remove();return x};
  const P={name:'Force',dur:60,sets:3,vol:1000,ex:[{id:'squat',name:'Squat (barre)',mt:'wr',n:3,best:{w:100,r:5}},{id:'c_x',name:'Repos',mt:'wr',n:3,best:{w:20,r:5}}],recs:[{exId:'c_x',name:'Repos',type:'charge',mt:'wr',w:20,r:5,prev:18},{exId:'squat',name:'Squat (barre)',type:'charge',mt:'wr',w:100,r:5,prev:90}]};
  const fp=frPost,fb=frBuild,ft=CanvasRenderingContext2D.prototype.fillText;let C=[];CanvasRenderingContext2D.prototype.fillText=function(x){C.push(String(x));return ft.apply(this,arguments)};
  try{window.frPost=()=>({kind:'workout',title:'Force',created:Date.now(),payload:P});await frStoryPNG('x');for(const w of ['Force','Repos','🏆 Repos'])if(!C.includes(w))ko('image',w+' absent de '+C.join('|'));
    window.frPost=()=>({kind:'record',title:'Repos',created:Date.now(),payload:P.recs[0]});C=[];await frStoryPNG('x');if(!C.includes('Repos'))ko('image, record',C.join('|'));if(C.some(x=>x.includes('\\u200c')))ko('image','signe invisible');
    const b0=S.frB;S.frB={wid:workouts()[0]._id,photos:[]};window.frBuild=()=>({title:'Force',payload:P});const b=vu(frBravoSheet());S.frB=b0;if(!b.includes('· Repos 20'))ko('fin de séance',b.slice(0,200));
  }finally{window.frPost=fp;window.frBuild=fb;CanvasRenderingContext2D.prototype.fillText=ft}
  const h=vu(homeFriendHTML({kind:'diet',title:'Diète 7 jours',who:'Force',id:'1',uid:'2',created_at:new Date().toISOString()}));if(/Diète/.test(h)||!h.includes('Force'))ko('accueil',h);
  const m=vu(homeFriendHTML({kind:'meal',title:'Déjeuner : Menu 5€, Poulet',who:'Lucas',id:'1',uid:'2',created_at:new Date().toISOString()}));if(/Déjeuner/.test(m)||!m.includes('Menu 5€, Poulet'))ko('accueil, repas',m);
  const s0={id:'00000000-0000-4000-8000-000000000999',owner:'x',name:'Lucas',pseudo:'lucas',summary:'',created_at:new Date().toISOString(),reactions:{}},ib=FR.inbox,cp=S.cmPost,fr0=frFind;window.frFind=()=>s0;
  try{for(const it of ['abc',[null],[{name:{}}],7])for(const k of ['meal','recipe'])for(const ti of ['Déjeuner : Riz',7,null]){Object.assign(s0,{kind:k,title:ti,payload:{items:it,ings:it}});try{frTitre(s0);if(!cmPostPageH(s0.id))ko('publication abîmée','vide')}catch(e){ko('publication abîmée',JSON.stringify(it)+' '+e)}}
    Object.assign(s0,{kind:'workout',title:'Force',payload:{ex:'abc',recs:[null]}});try{frCardH(s0)}catch(e){ko('séance abîmée',String(e))}
    FR.inbox=[{id:'1',kind:'reaction',actor:'x',title:7,emoji:'👏',read:true},{id:'2',kind:'did',actor:'x',title:'constructor',read:true}];try{frInboxH()}catch(e){ko('notification abîmée',String(e))}
  }finally{FR.inbox=ib;S.cmPost=cp;window.frFind=fr0}
  for(const i of ['constructor','__proto__','v_x','v_squat_x','c_x'])if(frEx('Repos',i)===('Repos'))ko('exercice inconnu pris pour le catalogue',i);
  const v=Object.keys(EX_DB).find(r=>(EX_DB[r][2]||[]).length),vx=EX_DB[v][2][0];if(frEx(vx[1],varKey(v,vx))!==vx[1])ko('variante du catalogue',vx[1]);
  const t0=performance.now(),g=i18nTr(frPlat('Menu 5€ '.repeat(10000)),I18N.chain,I18N.lang),ms=performance.now()-t0;if(ms>3000||!g.includes('5€'))ko('texte très long',Math.round(ms)+' ms');
  for(const x of ['Menu 5€','Menu 5 €','Formule 12,50 € midi']){const r=i18nTr(frMot(x),I18N.chain,I18N.lang).replace(/\\u200c/g,'');if(r!==x)ko('prix',r)}
  const e=i18nTr(frMot('Menu 5€')+' · 3,20 €',I18N.chain,I18N.lang).replace(/\\u200c/g,'');if(!e.startsWith('Menu 5€ · ')||(/^en|MX/.test(I18N.lang)&&!/[€]3\\.20|3\\.20/.test(e)))ko('prix à côté',e);return K}"""
async def part_amis(b, cut):
  import subprocess; from i18n_page import open_app, _MEM
  F = [f"{D}/dist/{x}" for x in ("index.html", "version.json", "sw.js")]; PG = os.path.normpath(F[0]); avant = [(f, open(f, "rb").read(), os.stat(f)) for f in F]
  try:  # la page d'Amis n'existe que le temps de ce contrôle (gardée en mémoire) : la version publiable est remise telle quelle, avec sa date
    r = subprocess.run([sys.executable, "build.py", "--pwa"], cwd=D, env=dict(os.environ, AMIS_TEST="1", AMIS_TEST_PWA="1", PYTHONUTF8="1"), capture_output=True, text=True, encoding="utf-8"); amis, ver = (open(f, "rb").read() for f in F[:2])
  finally:
    for f, x, d in avant: open(f, "wb").write(x); os.utime(f, ns=(d.st_atime_ns, d.st_mtime_ns))
  VR = os.path.normpath(F[1]); _MEM[PG], _MEM[VR] = amis, ver  # même numéro de version, sinon la page se recharge
  check("Amis : page d'essai compilée", r.returncode == 0 and b"function cmView" in amis, (r.stderr or "")[-300:])
  ex = open(f"{D}/tools/amis_exemple.js", encoding="utf-8").read(); phr = amis_phrases(); fr = {}; sem = asyncio.Semaphore(3)
  async def une(lang):
    async with sem:
      cx, pg = await open_app(b, lang, 375, 667, page="dist/index.html", compte=ex); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:160])); cuts, miss, vus = {}, {}, {}
      await pg.evaluate("frSetSave({friendsOn:true,frAge:{ok:true},frSince:Date.now()});I18N.miss.clear();S.tab='amis';render();frSoon(0)"); await pg.wait_for_timeout(1500)
      for i, (nom, js) in enumerate(AMIS + AMIS_VIDE):
        if i == len(AMIS): await pg.evaluate("closeSheet();__AMIS.seul=1;__AMIS.role='';FR.cm.t={};FR.cm.groups=[];FR.cm.defis=[];FR.list=[];FR.feed=[];FR.inbox=[];frIndex();frSoon(0)"); await pg.wait_for_timeout(900)
        ferme = "" if "renderSheet" in js or "cmGDSet" in js or "cmDSet" in js or "frReply" in js or "cmGNextAsk" in js else "closeSheet();"
        try: await pg.evaluate("()=>{" + (LIBRE if js.endswith("render()") else "document.activeElement?.blur();") + ferme + js + ";window.scrollTo(0,0)}")
        except Exception as e: errs.append(f"{nom} : {str(e)[:160]}"); continue
        if js.endswith("render()") and await pg.evaluate("!!document.querySelector('#vieux')"): errs.append(f"{nom} : écran pas redessiné, c'est la page d'avant qui a été lue")
        await pg.wait_for_timeout(260); cuts[nom] = set(await pg.evaluate(cut.replace("'#app *, nav *'", "'#app *, nav *, #sheet *'"))); vus[nom] = (await pg.evaluate("document.querySelector('#app').innerText+'\\n'+document.querySelector('#sheet').innerText")).replace("\u200c", "")
        for k in await pg.evaluate("[...I18N.miss.keys()].filter(k=>!I18N.dit||!I18N.dit.has(k))"): miss.setdefault(k, nom)
        if os.environ.get("SHOTS") and lang[:2] in os.environ.get("SHOTS_L", "de").split(","): os.makedirs(os.environ["SHOTS"], exist_ok=True); await pg.screenshot(path=f"{os.environ['SHOTS']}/{lang}-{i:02d}.png")
      P = await pg.evaluate("L=>L.map(x=>{I18N.miss.clear();return [x,i18nTr(x,I18N.chain,I18N.lang,0),[...I18N.miss.keys()].filter(k=>!/^\u200c\\S+\u200c$/.test(k)).length]}).filter(r=>r[1]===null||r[1]===r[0]||r[2])", phr) if lang != "fr-FR" else []
      if lang != "fr-FR": PG_[lang] = await pg.evaluate(AMIS_PIEGES)
      await cx.close(); return lang, cuts, miss, errs, vus, P
  R = {r[0]: r for r in await asyncio.gather(*[une(l) for l in ["fr-FR"] + ready_langs()])}; _MEM.pop(PG); _MEM.pop(VR); fr = R["fr-FR"]; norm = lambda s: re.sub(r" : .*", "", s)
  check(f"Amis, français : {len(fr[4])} écrans ouverts sans erreur", not fr[3] and len(fr[4]) == len(AMIS + AMIS_VIDE), fr[3][:4])
  demo = open(f"{D}/demo_seed.js", encoding="utf-8").read() + ex
  for lang in ready_langs():
    _, cuts, miss, errs, vus, P = R[lang]; check(f"{lang}, Amis : aucune erreur", not errs, errs[:3])
    real = {k: v for k, v in miss.items() if not re.fullmatch("[\\W\\d]*(\u200c[^\u200c]+\u200c[\\W\\d]*)+(\\{\\d+\\}[\\W]*)*", k) and k not in ("i", "contact@example.com") and not re.fullmatch("([A-Z] ){5}[A-Z]|.*‌, \\S", k) and not re.search("[\"'`]" + re.sub(r"\\\{\d+\\\}", r"[\\d.,]+", re.escape(k)) + "[\"'`]", demo, re.I)}
    check(f"{lang}, Amis : aucun texte resté en français ({len(vus)} écrans)", not real, f"{len(real)} : {list(real.items())[:40]}"); check(f"{lang}, Amis : phrases du bas de l'écran et erreurs traduites ({len(phr)})", len(phr) > 60 and not P, P[:5])
    new = sorted({f"{t} › {c}" for t in cuts for c in cuts[t] if norm(c) not in {norm(x) for x in fr[1].get(t, set())}}); check(f"{lang}, Amis : aucun texte coupé sur 375 × 667 (en plus du français)", not new, f"{len(new)} : {new[:10]}")
    tape = [n for n, w in (("groupe", "Force"), ("fil", "Force"), ("fil", "Volume"), ("commentaires", "Merci ! Repos demain"), ("commentaires", "Bravo"), ("groupe", "Repos"), ("publication 101", "Repos"), ("publication 108", "Repos"), ("publication 104", "Menu 5€"), ("publication 105", "Menu 5€"), ("même repas", "Menu 5€")) if w not in vus.get(n, "")]
    check(f"{lang}, Amis : ce que les amis écrivent reste comme tapé", not tape, tape)
    brut = [n for n in ("publication 104", "publication 105") if "Blanc de poulet" in vus.get(n, "")]; check(f"{lang}, Amis : un aliment de l'app reste traduit à côté d'un plat écrit par la personne", not brut, brut)
    check(f"{lang}, Amis : exercice créé, plat et prix de la personne (fin de séance, image, accueil)", not PG_[lang], PG_[lang])
# les pages du frigo, sur les données d'exemple
# Un champ qui a encore le curseur empêche l'app de se redessiner : on l'enlève avant d'ouvrir la page suivante, puis on vérifie que l'écran a VRAIMENT été refait (repère « vieux »).
LIBRE = "document.activeElement?.blur();document.querySelector('#app').insertAdjacentHTML('beforeend','<i id=vieux></i>');"
def FRIGO(js): return LIBRE + "closeSheet();S.tab='fridge';S.kTab='frigo';S.fg=null;S.fq='';S.fgq=null;" + js
FG_I = "(z=>(fridgeDoc().items||[]).find(i=>i.qty>0&&(i.zone||'frigo')===z).id)"
FEN.update({"fen:fg " + k: FRIGO(v) for k, v in {"ajouter": "fgGo('add')", "fiche": "fgNew({name:'Skyr nature'})", "fiche autre": "fgNew({name:'Skyr nature'});ACT.fgNewQ({dataset:{v:'autre'}})", "fiche congélo": "fgNew({name:'Poulet',zone:'congel'})", "fiche placard": "fgNew({name:'Riz',zone:'placard'})",
  "mois": "fgGo('mois')", "réglages": "fgGo('regl',{tab:'profile'})", "reste": "fgGo('reste',{id:fgLeft()[0].id,n:1})", "congélo": "S.fgz='congel';render()", "placard": "S.fgz='placard';render()",
  **{f"{g} {z}": f"fgGo('{g}',{{id:{FG_I}('{z}')}})" for z in ("frigo", "congel", "placard") for g in ("item", "edit")}, "sortir": f"fgGo('sortir',{{id:{FG_I}('congel')}})",
  "ranger": "Store.set('shoplist',{items:[{id:'a',name:'yaourt grec',qty:4,got:4,unit:'pc',done:true,tor:true},{id:'b',name:'brocoli',qty:300,got:300,unit:'g',done:true,tor:true,aisle:'surgele'}],log:[]});fgGo('ranger')", "ranger fiche": "ACT.fgStoreEdit({dataset:{v:'a'}})",
  "visite": "S.fgTour=1;render()", "vide": "S.fgTour=null;S.fgz='frigo';Store.set('fridge',{items:[]});render()"}.items()})
FEN.update({"fen:matos": LIBRE + "closeSheet();render();S.msa=msaNouveau({nom:'mollets'});openSheet(msaSheet)", "fen:matos pris": LIBRE + "closeSheet();render();S.msa=msaNouveau({nom:'x',pas:'form',err:salleMatSave({nom:'Haltères'},'salle').error});openSheet(msaSheet)"})
# l'étape « Ton matériel » du questionnaire (tout coché, une case en moins, à la maison avant et après un choix), la question « Déjà noté depuis le frigo ? » et une recette ouverte depuis le frigo
ETAPE = lambda lieu, avant="": LIBRE + "closeSheet();render();" + avant + f"openSheet(()=>salleEtapeMaterielHTML('{lieu}',{{lieu:'{lieu}',onglet:'materiel',rare:false,q:true}}))"
FEN.update({"fen:matos frigo, cherché": FRIGO("S.fq='Zorglub';fgGo('add')"), "fen:matos étape": ETAPE("salle"), "fen:matos étape, un de moins": ETAPE("salle", "{const l=salleToutes().find(l=>salleCoche('salle',l.id));salleSet('salle',l.id,false)};"), "fen:matos étape maison": ETAPE("maison"), "fen:matos étape maison, choisi": ETAPE("maison", "{const l=salleToutes().find(l=>!salleCoche('maison',l.id));salleSet('maison',l.id,true)};"),
  "fen:matos déjà noté": LIBRE + "closeSheet();render();Store.set('fridgelog',{items:[{id:'dup',t:Date.now(),day:todayKey(),act:'mange',name:'skyr',g:150}]});S.fgDupQ=[{log:'dup'}];openSheet(fgDupSheet)",
  "fen:matos recette du frigo": LIBRE + "closeSheet();S.tab='fridge';S.kTab='frigo';S.fg=null;ACT.fiOpen({dataset:{src:'rec',v:recipes()[0].id}})"})
# chaque geste du frigo et de « Ma salle », avec la barre ou le message qu'il affiche (les gestes se suivent : ils changent les données d'exemple)
def _id(n): return "fridgeDoc().items.find(i=>i.name===%s&&i.qty>0).id" % json.dumps(n, ensure_ascii=False)
def _g(act, n, plus=""): return f"ACT.{act}({{dataset:{{v:{_id(n)}{plus}}}}})"
def _courses(*L): return "Store.set('shoplist',{items:" + json.dumps([dict(id="c%d" % i, name=n, qty=q, got=q, unit=u, done=True, tor=True) for i, (n, q, u) in enumerate(L)], ensure_ascii=False) + ",log:[]});ACT.fgStore()"
GESTES = {"fen:geste " + k: LIBRE + "closeSheet();document.querySelectorAll('.toast').forEach(x=>x.remove());S.tab='fridge';S.kTab='frigo';" + v for k, v in {
  "visite 1": "S.fg=null;S.fgTour=1;render()", "visite 2": "S.fgTour=2;render()", "visite 3": "S.fgTour=3;render()", "visite finie": "ACT.fgTourNext()",
  "ajouté tapé": "S.fq='Force';ACT.fridgePick({dataset:{i:'-1'}});ACT.fridgeQtyGo()", "ajouté souvent": "fgGo('add');ACT.fgPickOften({dataset:{n:fgOften()[0].name}});ACT.fridgeQtyGo()", "ajouté plus": "fgGo('add');ACT.fgPlus({dataset:{n:fgOften()[1].name}})",
  "mangé un peu": f"fgGo('item',{{id:{_id('brocoli')}}});ACT.fgHow({{dataset:{{v:'100'}}}});" + _g("fgEat", "brocoli"), "noté": "ACT.fgNote({dataset:{}})", "annulé": "render();ACT.fgUndo({dataset:{}})",
  "ouvert": _g("fgOpened", "lait demi-écrémé"), "fiche ouverte": f"fgGo('item',{{id:{_id('lait demi-écrémé')}}})", "congelé": _g("fgFreeze", "blanc de poulet"), "jour de sortie": _g("fgThawDay", "blanc de poulet"),
  "jour choisi": "S.fg=null;" + _g("fgThawDay", "blanc de poulet") + ";document.querySelector('#fgThawD').value=addDays(todayKey(),4);ACT.fgThawSet({dataset:{}})", "sortie prévue": f"fgGo('item',{{id:{_id('blanc de poulet')}}})", "décongelé": _g("fgThaw", "blanc de poulet"),
  "jeté": _g("fgTrash", "tomates"), "presque fini": "S.fgz='placard';" + _g("fgLvl", "riz basmati", ",l:'presque'"), "placard vide": _g("fgLvl", "lentilles", ",l:'entame'"), "fiche placard": f"fgGo('item',{{id:{_id('thon au naturel')}}})",
  "reste mangé": "S.fg=null;S.fgz='frigo';fgGo('reste',{id:fgLeft()[0].id,n:1});ACT.fgLeftEat({dataset:{v:fgLeft()[0].id}})", "reste jeté": "render();ACT.fgLeftBin({dataset:{v:fgLeft()[0].id}})",
  "modifié, congélo": f"fgGo('edit',{{id:{_id('pommes')}}});document.querySelector('#fiQ').value='2';document.querySelector('#fiZ').value='congel';" + _g("fridgeSave", "pommes"), "supprimé": _g("fridgeDel", "bananes"),
  "ranger 1": _courses(("riz basmati", 500, "g")), "rangé 1": "render();ACT.fgStoreAll()", "ranger 2": _courses(("Poulet", 500, "g"), ("Lait", 2, "pc")), "rangé 2": "render();ACT.fgStoreAll()", "rien à ranger": "fgGo('ranger')",
  "mois, un fini": "Store.set('fridgelog',{items:[{id:'z',t:Date.now(),day:todayKey(),act:'mange',fin:true,name:'skyr',g:100}]});fgGo('mois')", "mois, jetés": "Store.set('fridgelog',{items:[1,2].map(i=>({id:'z'+i,t:Date.now(),day:todayKey(),act:'jete',name:'skyr',g:100,cost:i>1?2:null,cur:'EUR'})).concat([{id:'y',t:1,day:addDays(todayKey().slice(0,7)+'-01',-1),act:'jete',name:'skyr',g:9}])});S.fg=null;fgGo('mois')", "question": "S.fg=null;S.fgAskO=null;render();document.querySelector('#app').innerHTML=fgAskHTML()", "question, oui": "ACT.fgAskOk()",
  "recherche vide": "S.fg=null;S.fgq='zzz';render()", "salle": "S.fgq=null;ACT.msOpen();S.ms.onglet='materiel';salleMatSave({nom:'Zorglub'},lieuHabituel());render();toast('« '+salleNomVu(salleToutes().find(l=>l.perso))+' » est dans ta liste, coché '+lieuNom(lieuHabituel(),2))"}.items()}
# toutes les formes que le frigo fabrique (durées, quantités, dates, mois) : chacune doit être traduite
FORMES = """()=>{const L=new Set(),a=x=>L.add(x);
for(const d of [1,3,20,75,800])for(const p of ['','≈ ','dure ≈ ','nouvelle date : ≈ '])for(const f of [fgDur,fgDurL])a(p+f(d));
for(const x of ["≈ aujourd'hui","≈ 2 mois · mardi 2 mars",'🍳 Une recette pour le finir · 418 kcal','🍳 Une recette avec ces 3 · 418 kcal','⏳ 2 produits à finir aujourd\\'hui','⏳ 1 produit à finir aujourd\\'hui','? kcal · ? g de protéines · ? g de glucides · ? g de lipides','120 kcal · 1 g de protéines · 5,5 g de glucides · 2 g de lipides','jeté','jetés','jeté · ≈ 2,50 €','Noté : thon, 35 kcal','Enregistré','Enregistré · à finir avant jeudi 1 avril 2027','Thon, ✓ ajouté à ta liste de courses. Ouvrir la fiche'])a(x);
const Z=[],m=(x,s)=>{if(!I18N.chain.some(d=>x+' ['+s+']' in d))Z.push([x+' ['+s+']',null,[]])};
for(const z of ['Frigo','Retour','Profil'])a('‹ '+z);for(const z of ['Courses','Réglages','Ajouter','Ranger mes courses','Cuisine'])m('‹ '+z,'retour');
a('🧊 Frigo');a('❄️ Congélo');FG_START.forEach(x=>a(x[0]));m('🗄️ Placard','frigo');m('produit fini','frigo');m('produits finis','frigo');m('pot','unité');m('pots','unité');m('Viande','rayon');HST_ML.forEach(x=>{m(x,'mois');a('depuis '+x)});MOIS.forEach(x=>m(x,'mois court'));for(const x of Object.values(FRIDGE_CATS))if(x!=='Viande')a(x);
for(const n of ['1 produit coché','3 produits cochés'])for(const x of ["Les dates sont proposées : touche une ligne pour changer.","Touche une ligne pour changer l'endroit ou la date."])a(n+' au magasin. '+x);
for(const w of ["À consommer jusqu'au 01/03",'De préférence avant le 03/02/2026'])for(const x of ['',' · date proposée','. Date dépassée mais pas dangereuse : regarde, sens, goûte avant de jeter.',' · date proposée. Date dépassée mais pas dangereuse : regarde, sens, goûte avant de jeter.'])a(w+x);
for(const n of ['skyr','thon','saumon','brocoli'])for(const q of [0.5,1,2])for(const f of [x=>x,x=>'avant : '+x,x=>x+' · ouvert',x=>'Il restera '+x+', avec la même date.',x=>'Il restera '+x+'.'])a(f(fgAmt(n,q,'pc')));
for(const i of [-400,-2,3,100])for(const p of ['préparé ','depuis ','prévu la veille de ','à sortir la veille de ','À finir avant '])a(p+fgDay(addDays(todayKey(),i)));
for(const n of ['skyr','thon','saumon','kiwi'])for(const q of [0.5,1,3])for(const z of Object.values(FG_AT))for(const e of ['',' ·'])a(fgAmt(n,q,'pc')+' · '+z+e);DRV_MALE.forEach(d=>a(d[5]));
for(const [w,S] of [['par jour, mois par mois',HST_ML.map(x=>tSens(x,'mois'))],['par jour, semaine par semaine',MOIS.map(x=>'semaine du 3 '+x)],['cette semaine',JOUR_C]]){const e=document.createElement('div');e.innerHTML=hstBars(S.map((s,i)=>({l:'',say:s,v:i%2?5000:0})),w);const s=e.firstElementChild.getAttribute('aria-label');if(/\\b(Pas|par|cette|rien|semaine|du|juin|juillet|décembre)\\b|lun\\.|févr|août/.test(s)||/5 000/.test(s))Z.push([s,null,[]])}
for(const q of ['1 portion','3 portions','1,5 portions'])a(q+' au frigo · préparé '+fgDay(addDays(todayKey(),-2)));
for(let m=1;m<13;m++)a('Congelé : thon · à manger avant '+parseKey('2026-'+String(m).padStart(2,'0')+'-01').toLocaleDateString('fr-FR',{month:'long'}));
for(const c of ["À consommer jusqu'au",'De préférence avant','📅 Date exacte','Une recette pour le finir','« {0} » est déjà dans ta liste.','« {0} » est déjà dans ta liste (onglet Matériel).'])a(c);
return Z.concat([...L].map(x=>{I18N.miss.clear();return [x,i18nTr0(x,I18N.chain,I18N.lang,0),[...I18N.miss.keys()].filter(k=>!['{0}','{0}/{1}','? kcal','thon'].includes(k))]}).filter(r=>r[1]===null||r[2].length))}"""
REFAIT = [t for t in FEN if t.startswith(("fen:fg ", "fen:matos"))] + list(GESTES); VUES = {}; FEN.update(GESTES)
ouvre = lambda t: FEN[t] if t in FEN else "S.rgO='';S.rgMo=true;rgGo('" + t[3:] + "')" if t.startswith("rg:") else "S.tab=" + json.dumps(t) + ";render()"  # code qui ouvre l'écran t
# Les noms de recettes, de préparations et de repas favoris restent comme tapés ; ce que l'app écrit (« Favori », aliments proposés, repas de Ma semaine) reste traduit
PLATS = """async()=>{const K=[],V=[],W=ms=>new Promise(r=>setTimeout(r,ms)),net=x=>x.replace(/\\u200c/g,'').replace(/\\s+/g,' ');
  const lu=async(n,oui,sel)=>{await W(60);const e=document.querySelector(sel||'#app'),x=e?net(e.innerText+' | '+[...e.querySelectorAll('[aria-label]')].map(a=>a.getAttribute('aria-label')).join(' | ')+' | '+[...e.querySelectorAll('option')].map(o=>o.textContent).join(' | ')):'';V.push(n);for(const m of oui)if(!x.includes(m))K.push(n+' : « '+m+' » absent de '+x.slice(0,260))};
  const ecran=async(n,f,oui)=>{closeSheet();f();render();await lu(n,oui)},feuille=async(n,f,oui)=>{closeSheet();f();await lu(n,oui,'.sheet')},trad=x=>i18nTr(x,I18N.chain,I18N.lang);
  const poulet=FOODS_BASE.find(f=>/^Blanc de poulet/.test(f.name))||FOODS_BASE[0],riz=FOODS_BASE.find(f=>/^Riz/.test(f.name)),ing=f=>({name:f.name,g:200,per100:f.per100}),t0=todayKey();
  for(const m of ['Force','Repos','Jambes','Favori',poulet.name])if(trad(m)===m)K.push('mot témoin sans traduction : '+m);
  const R={id:'rforce',name:'Force',portions:2,cookedG:null,ings:[ing(poulet),ing(riz)]},per={kcal:400,p:30,c:40,f:8};
  Store.set('recipes',{items:[R]});Store.set('batch',{items:[{id:'b1',name:'Repos',portions:4,left:3,portionG:300,per,date:t0,recipeId:null,used:false}]});
  Store.set('favs',{items:[{id:'f1',name:'Jambes',entries:[makeEntry(poulet,100,'')]},{id:'f2',name:'Favori',entries:[makeEntry(riz,100,'')]},{id:'f3',name:poulet.name+', Force',entries:[makeEntry(poulet,100,''),makeEntry({name:'Force',per100:per},100,'')]},{id:'f4',name:riz.name+', Repos',entries:[makeEntry(riz,100,'')]}]});
  S.day=t0;updDay(d=>{d.entries=[makeEntry(recipeAsFood(R),200,'Déjeuner'),makeEntry({name:'Force',per100:per},100,'Dîner'),makeEntry(poulet,100,'Dîner')]});
  S.add={tab:'recipes',meal:'',q:'',g:100};await feuille('recettes, feuille',()=>openSheet(addSheet),['Force']);
  S.add={tab:'fav',meal:'',q:'',g:100};await feuille('favoris',()=>openSheet(addSheet),['Jambes',trad('Favori'),trad(poulet.name)+', Force',trad(riz.name)+', Repos']);
  S.add={tab:'search',meal:'',q:'',g:100};await feuille('récents',()=>openSheet(addSheet),['Force',trad(poulet.name)]);
  await feuille('portion',()=>openSheet(recipePortionSheet('rforce')),['Force']);
  await feuille('copier un jour',()=>{S.copyFrom=t0;S.copySel=null;openSheet(copyDaySheet)},['Force',trad(poulet.name)]);
  await feuille('ligne du journal',()=>openSheet(editEntrySheet(day(t0).entries[0].id)),['Force']);
  await ecran('journal',()=>{S.tab='today'},['Force',trad(poulet.name)]);
  await ecran('recettes',()=>{S.tab='recettes';S.rcV='toutes'},['Force']);
  await ecran('fiche',()=>{S.tab='recette';S.fi={src:'rec',id:'rforce',from:'recettes',day:t0}},['Force',trad(poulet.name)]);
  await feuille('cuisiner',()=>ACT.fiCookGo(),['Force']);
  await ecran('explorer',()=>{S.tab='explore';S.xq=''},['Force']);
  await ecran('explorer, cherché',()=>{S.tab='explore';S.xq='force'},['Force']);S.xq='';
  const sp=smPlat;window.smPlat=()=>({name:'Force',rid:'rforce'});await ecran('accueil, prochain repas',()=>{S.tab='home'},['Force']);const dm=addDays(t0,1),W0=[{k:dm,l:'M',n:1}];S.homeDayOpen=dm;V.push('bulle');{const e=document.createElement('div');e.innerHTML=homeDayBubbleHTML(W0,'nutri');document.body.append(e);await W(60);if(!net(e.innerText).includes('Force'))K.push('bulle d’un jour à venir : '+net(e.innerText).slice(0,200));e.remove()}S.homeDayOpen=null;window.smPlat=sp;
  const h=document.createElement('div');document.body.append(h);const bout=async(n,x,oui)=>{h.id='bout';h.innerHTML=x;await lu(n,oui,'#bout')};
  await bout('préparations',batchHTML()+batchFormHTML({},(a,l,v)=>''),['Repos','Force']);
  await bout('frigo, reste',fgLeftRow(batchItems()[0])+fgPageLeft({id:'b1'}),['Repos']);
  await bout('avec ce que j’ai',recipesAvailHTML(),['Force']);
  await bout('courses',esc(shopWhy({name:riz.name,srcs:{'rec:rforce':{label:'Force'}}},{})),['Force']);
  const jour=(name,x)=>Object.assign({meal:'Déjeuner',name,kcal:400,p:30,c:40,f:8,ingredients:[{name:poulet.name,g:100}]},x);
  await bout('ma semaine',['Force'].map(n=>esc(platVu(jour(n,{rid:'rforce'})))).join(),['Force']);
  for(const [n,x,oui] of [['idée gardée',{name:'Force',kind:'idee'},false],['repas écrit par une idée',jour('Force',{rid:'n1:0'}),false],['préparation de Ma semaine',{name:'Jambes',portions:2,left:1,used:true,pm:'1:2:3'},false],['aliment du catalogue',{name:poulet.name},false],['récent',{name:'Force',src:'récent',osrc:'recette'},true]])if(platSien(x)!==oui)K.push(n+' : '+platSien(x));
  const P9=poulet.name+', ',long=(n,x)=>{const a=performance.now(),r=net(trad(favVu({name:x,entries:[]}))),ms=performance.now()-a;if(ms>3000)K.push(n+' : '+Math.round(ms)+' ms');return r};long('favori, 3 000 virgules','a, '.repeat(3000)+'Force');long('favori, 3 000 aliments',P9.repeat(3000)+'Force');
  if(long('court',P9+'Force')!==trad(poulet.name)+', Force')K.push('favori court');
  toast('');ACT.czBatchEat({dataset:{v:'b1'}});await W(60);if(!net(document.body.innerText).includes('Repos'))K.push('message « Mangé »');
  const lg=fgLogItems().find(l=>l.name==='Repos'),dt=lg?net(fgDupTxt({log:lg.id})):'';if(!dt.includes('Repos'))K.push('déjà noté depuis le frigo : '+dt);
  const gb=Store.get('batch',null),ligne=day(t0).entries.find(e=>e.name==='Repos');ACT.czBatchDel({dataset:{v:'b1'}});await ecran('préparation supprimée, journal',()=>{S.tab='today'},['Repos']);if(!ligne||!platSien(ligne)||!recentFoods().some(f=>f.name==='Repos'&&platSien(f)))K.push('préparation supprimée');Store.set('batch',gb);
  if(platSien({name:'Jambes',src:'batch',pm:'1:2:3'}))K.push('repas de Ma semaine mangé depuis une préparation');
  if(!platSien({name:'Force',src:'batch',pm:'1:2:3'}))K.push('recette perso préparée pour Ma semaine, préparation supprimée');
  {Store.set('notes',{items:[{id:'n1',text:'🍽️ Jambes\\nIngrédients : 200 g de riz, 100 g de poulet'}]});const id=czRecipes().find(r=>r.kind==='idee');if(!id)K.push('idée gardée pas lue');else if(platSien({name:id.name,src:'batch'}))K.push('idée gardée mangée, préparation supprimée : '+id.name);Store.set('notes',{items:[]})}
  ACT.recEdit({dataset:{v:'rforce'}});await W(60);if(document.querySelector('#recName').value!=='Force')K.push('champ du nom : '+JSON.stringify(document.querySelector('#recName').value));await ACT.recSave();
  for(const k of ['recipes','batch','favs','d-'+t0,'fridgelog','shoplist'])if(JSON.stringify(Store.get(k,null)||'').includes('\\u200c'))K.push('signe invisible enregistré dans '+k);
  h.remove();closeSheet();return [V.length,K]}"""
async def part_plats(b):
  sys.path.insert(0, f"{D}/tools"); from i18n_page import open_app
  for lang in ready_langs() + ["fr-FR"]:
    cx, pg = await open_app(b, lang, 375, 667, page="dist/index.html"); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    n, K = await pg.evaluate(PLATS); await cx.close()
    if lang == "fr-FR": K = [k for k in K if not k.startswith("mot témoin")]
    check(f"{lang} : noms de recettes, préparations et favoris comme tapés sur {n} écrans, ceux de l'app traduits", n >= 15 and not K and not errs, (K + errs)[:6])
# Noms de séances et de programmes (01/01/2027) : ceux de la personne restent comme elle les a écrits, ceux de l'app sont traduits (seaVu, progVu : progs.js).
# Le premier contrôle lit le code : un nouveau nom écrit par l'app et oublié dans la liste fait échouer le test.
def noms_app():
  import re
  S, P = set(), set()
  for f in sorted(os.listdir(f"{D}/src")):
    if not f.endswith(".js"): continue
    x = open(f"{D}/src/{f}", encoding="utf-8").read()
    P.update(re.findall(r'progCreate\(\s*"([^"]+)"', x)); P.update(v.replace("${Object.keys(t).length}", "4") for v in re.findall(r'progCreate\(\s*`([^`]+)`', x) if "P.name" not in v)
    S.update(re.findall(r'live: true, name: "([^"]+)"', x)); S.update(re.findall(r'"([^"]+)": \{ warmup: ', x)); S.update(v for v in re.findall(r'(?<![\w$.])(?:w|g)\.name \|\| "([^"]+)"', x))
    if f == "progs.js": P.update(re.findall(r'name: "([^"]+)", src: "perso"', x)); P.update(re.findall(r'name\.trim\(\) \|\| "([^"]+)"', x)); S.update(v.split("${")[0] + "A" for v in re.findall(r'n = `([^`]*\$\{String\.fromCharCode[^`]*)`', x))
  return sorted(S), sorted(P)
def noms_nus(): # un nom de séance ou de programme mis à l'écran sans seaVu / progVu (attributs data-, champs et exercices à part)
  import re
  V = r'(?:(?:w|lw|tw|nx|s|n|h|R|R0|I|I\.next|D\.rmS|B\.next|K|A|P|X|liveWorkout\(\))\.name|B\.next|D\.rmS|r\.name|n|name)'; out = []
  PH = re.compile(r'(?:[Ss]éances? (?:« )?|[Pp]rogramme (?:actif )?: |à la fin de |Aujourd\'hui, après |On finit |Restés de |devient « |min, de |prochaine : |[Rr]etirer (?:la séance )?« |Supprimer « )\$\{(?:esc\()?' + V + r'[ )}|]')
  FI = re.compile(r'\$\{(?:esc\()?' + V + r'\)?\} (?:passée|dure environ|mises à jour|retiré de Mes|fermée toute|aujourd\'hui \?)')
  TI = re.compile(r'(?:esc\(|\$\{|=> )(?:w|lw|tw|nx|h|h\.w|x\.w|doc|Store\.get\(id\)|\(Store\.get\([\w.]+\) \|\| \{\}\)|I|I\.next|liveWorkout\(\))\.name(?: \|\| "Séance")?\)?[}),]')
  for f in sorted(os.listdir(f"{D}/src")):
    if not f.endswith(".js") or f in ("friends.js", "communaute.js", "recuperer.js", "recupvue.js", "frigovue.js"): continue
    for k, l in enumerate(open(f"{D}/src/{f}", encoding="utf-8").read().split("\n"), 1):
      if l.lstrip().startswith("//"): continue
      for m in list(PH.finditer(l)) + list(FI.finditer(l)) + list(TI.finditer(l)):
        if re.search(r'(?:data-[\w-]+|value)="$', l[:m.start()].rstrip("${") ) or re.search(r'(?:data-[\w-]+|value)="\$\{$', l[:m.start()]): continue
        out.append(f"{f}:{k} {l[max(0, m.start() - 30):m.end() + 20]}")
  return out
SEANCES = """async([NS,NP])=>{const K=[],V=[],W=ms=>new Promise(r=>setTimeout(r,ms)),net=x=>x.replace(/\\u200c/g,'').replace(/\\s+/g,' '),trad=x=>i18nTr(x,I18N.chain,I18N.lang),fr=!I18N.chain.length;
  const gen=[2,3,4,5,6].flatMap(d=>genProgram({days:d,minutes:60,prio:[]}).days.map(x=>x.name)),sea=[...new Set([...NS,...gen,...Object.keys(PROGRAM_DEFAULT),...PROG_CAT.flatMap(c=>c.sessions.map(x=>x[0]))])],prg=[...new Set([...NP,...PROG_CAT.map(c=>c.name)])];
  if(sea.length<25||prg.length<7)K.push('liste trop courte : '+sea.length+' et '+prg.length);
  for(const n of sea)if(!seaApp(n)||seaVu(n)!==n)K.push('séance de l’app pas dans la liste : '+n);for(const n of prg)if(!progApp(n)||progVu(n)!==n)K.push('programme de l’app pas dans la liste : '+n);
  const F='Force',G='Favori',J='Jambes',MP='Mon programme';for(const m of [F,G,J,MP])if(trad(m)===m)K.push('mot témoin sans traduction : '+m);
  const mauvais=fr?[]:[F,G].map(trad),mot=(x,m)=>new RegExp('(^|[^\\\\p{L}])'+m+'($|[^\\\\p{L}])','u').test(x);
  const lis=e=>net(e.innerText+' | '+[...e.querySelectorAll('[aria-label]')].map(a=>a.getAttribute('aria-label')).join(' | '));
  const lu=async(n,oui,sel,libre)=>{await W(60);const e=document.querySelector(sel||'#app'),x=e?lis(e):'';V.push(n);for(const m of oui)if(!x.includes(m))K.push(n+' : « '+m+' » absent de '+x.slice(0,240));if(!libre)for(const m of mauvais)if(mot(x,m))K.push(n+' : « '+m+' » en trop dans '+x.slice(Math.max(0,x.indexOf(m)-80),x.indexOf(m)+60))};
  const ecran=async(n,f,oui,libre)=>{closeSheet();f();render();await lu(n,oui,null,libre)},feuille=async(n,f,oui)=>{closeSheet();f();await lu(n,oui,'.sheet')};
  const h=document.createElement('div');document.body.append(h);const bout=async(n,x,oui)=>{h.id='bout';h.innerHTML=x;await lu(n,oui,'#bout')};
  const message=async(n,f,oui)=>{f();await W(60);const x=net(document.body.innerText);V.push(n);for(const m of oui)if(!x.includes(m))K.push('message '+n+' : « '+m+' » absent')};
  const ids=['bench_press','squat','rdl','leg_press'],T=()=>({warmup:true,ex:ids.slice()}),t0=todayKey(),H=864e5,tJ=trad(J),tMP=trad(MP),ma=x=>trad('{s} (ma version)').replace('{s}',x),mv=n=>fr?n+' (ma version)':net(trad(motVu(n)+' (ma version)'));
  const fait=(id,name,start,x)=>Store.set(id,Object.assign({name,start,end:Math.min(start+36e5,Math.max(start,Date.now())),ex:ids.map(i=>({id:i,sets:[{w:60,r:8,t:start+6e5},{w:60,r:8,t:start+12e5}]})),warm:{},notes:''},x));
  Store.set('program',{templates:{[F]:T(),[J]:T()},only:true,active:'p1',progs:{p1:{name:G,src:'perso',days:2,sessions:{[F]:T(),[J]:T()},adv:{},added:1},p2:{name:MP,src:'perso',days:1,sessions:{[J]:T()},adv:{},added:2},p3:{name:G+' (ma version)',src:'perso',days:1,sessions:{[F]:T()},adv:{},added:3}}});
  const avant=JSON.stringify(Store.get('program'));
  if(!fr&&!(mv(G).startsWith(G)&&mv(G)!==G+' (ma version)'))K.push('« ma version » : '+mv(G));
  // avant la séance
  await ecran('onglet Séance',()=>{S.tab='workout';S.pChg=true},[F,G,tJ]);await bout('onglet Séance, ancien',progSeanceHTML(),[F,G,tJ]);
  await feuille('aperçu de la séance',()=>ACT.svPreview({dataset:{v:F}}),[F]);await feuille('combien de temps',()=>{S.pdT={name:F,m:0};openSheet(pdTimeSheet)},[F]);await feuille('séance passée',()=>ACT.pastOpen(),[F,tJ]);
  await ecran('mes programmes',()=>{S.tab='progs';S.pv={v:'list'};S.pCrea=true},[G,F,tMP,mv(G)]);await ecran('retirer un programme',()=>{S.pRm={id:'p3'}},[mv(G)]);await ecran('supprimer un programme',()=>{S.pRm={id:'p3',hard:true}},[mv(G)]);S.pRm=null;
  await ecran('fiche du programme',()=>{S.pv={v:'fiche',id:'p1'}},[G,F,tJ]);await ecran('fiche d’un autre programme',()=>{S.pv={v:'fiche',id:'p2'}},[tMP,tJ,G]);
  await ecran('modifier le programme',()=>{progEditStart('p1');S.peAdvOpen=true;S.pe.adv.fixed=true;S.pe.rmS=F},[F,tJ]);if(document.querySelector('#peName').value!==G)K.push('champ du nom du programme');
  ACT.peSel({dataset:{v:F}});await W(60);if(document.querySelector('#peSName').value!==F)K.push('champ du nom de la séance');S.pe=null;S.pv={v:'list'};
  const B=document.createElement('div');await ecran('accueil, prochaine séance',()=>{S.tab='home';S.homeSeaOpen=null},[F]);
  const nx=homeNextSession();await bout('accueil, autres cartes',homeSeaHTML({kind:'next',name:F,start:F,sub:''})+homeSeaHTML({kind:'repos',title:'Repos',sub:'',when:'lundi',next:nx})+homeSeaHTML({kind:'next',name:F,start:F,sub:''},{jour:'lundi'})+homeDayRows(t0,'muscu').map(r=>esc(r.t)).join(),[F]);
  const dm=addDays(t0,1),W0=[{k:dm,l:'M',n:1}],fp=homeDayFirstPlan;S.homeDayOpen=dm;
  homeDayFirstPlan=()=>true;S.homeMove={from:dm};await bout('déplacer une séance',homeDayBubbleHTML(W0,'muscu'),[F]);const nh=homeNextSession;homeNextSession=()=>({name:J,ex:4,min:50});await bout('déplacer une séance de l’app',homeDayBubbleHTML(W0,'muscu'),[tJ]);homeNextSession=nh;homeNextSession=()=>({name:F,ex:4,min:50});V.push('jours à venir');for(const i of [1,2,3,4,5,6])if(homeDayType(addDays(t0,i))==='muscu'){const x=homeDayRows(addDays(t0,i),'muscu').map(r=>r.t).join();if(!fr&&x.includes(F)&&!x.includes('\\u200c'))K.push('jour à venir')}homeNextSession=nh;S.homeMove=null;S.homeDayOpen=null;homeDayFirstPlan=fp;
  {const P=clone(Store.get('program'));P.templates={[J]:T(),[F]:T()};Store.set('program',P);await ecran('onglet Séance, autres séances',()=>{S.tab='workout';S.pChg=true},[F,tJ]);Store.set('program',JSON.parse(avant))}
  await feuille('séance prévue',()=>ACT.homeDayPlan({dataset:{v:F}}),[F]);await bout('rappel',viewRappel(),[F]);
  // pendant
  ACT.startW({dataset:{v:F}});if(!liveWorkout()||liveWorkout().name!==F)K.push('séance enregistrée sous un autre nom');
  await ecran('séance en cours',()=>{S.tab='workout'},[F]);await feuille('menu de la séance',()=>ACT.svMenu(),[F]);await feuille('modifier la séance',()=>openSheet(editSheet),[F]);await ecran('accueil, séance en cours',()=>{S.tab='home'},[F]);await bout('accueil, ligne',esc(homeSession(t0).title),[F]);
  updW(o=>{o.ex[0].kept=F});await bout('restés de',pdSepHTML(liveWorkout(),0),[F]);if(!fr&&!(pdTimes(F).vu||'').includes('\\u200c'))K.push('durée, iPhone');
  Store.del?Store.del(liveWorkout()._id):Store.set(liveWorkout()._id,Object.assign(clone(liveWorkout()),{live:false,end:Date.now()}));
  // après
  const t=Math.max(Date.now()-2*36e5,new Date().setHours(0,0,0,0));fait('w-1',F,t-9*H,{});fait('w-2',J,t-5*H,{});fait('w-3',F,t,{});
  await ecran('accueil, séance faite',()=>{S.tab='home'},[F]);{const w=clone(Store.get('w-3'));w.fixSeen=true;Store.set('w-3',w)}await ecran('accueil, carte faite',()=>{S.tab='home'},[F]);
  fait('w-4',F,t-H,{kept:{ex:[{id:ids[0],n:2}]}});await bout('exercices gardés',pdHomeHTML(),[F]);{const w=clone(Store.get('w-4'));w.kept.later=true;Store.set('w-4',w)}await bout('exercices gardés, plus tard',pdHomeHTML(),[F]);await feuille('quand les faire',()=>ACT.pdWhenAsk(),[]);
  await ecran('historique, une séance',()=>{S.tab='histw';S.hw={id:'w-3',from:'home',y:0}},[F]);await ecran('historique, séance de l’app',()=>{S.hw={id:'w-2',from:'home',y:0}},[tJ]);await feuille('historique, menu',()=>ACT.mfMenu({dataset:{v:'w-3'}}),[F]);
  await ecran('corriger une séance',()=>ACT.mfEdit({dataset:{v:'w-3'}}),[F]);ACT.mfNote();await W(60);if((document.querySelector('#mfNm')||{}).value!==F)K.push('champ du nom, séance corrigée');closeSheet();ACT.mfQuit();
  await ecran('bilan de la séance',()=>{S.tab='fin';S.fin={id:'w-3'}},[F]);
  for(const [id,nom] of [['w-3',F],['w-2',J]]){const d=Object.assign(crData(id),{n:3}),sans=Object.assign({},d,{ex:d.ex.map(e=>Object.assign({},e,{all:null,year:null}))}),c=crCouv(sans,{}),x=JSON.stringify(c);V.push('carte');if(x.includes('\\u200c'))K.push('signe invisible sur la carte');if(!c.couv.a.includes(nom===J?tJ:F))K.push('carte, « '+nom+' » : '+c.couv.a.join(' / '));if(d.name!==nom)K.push('carte, nom changé')}
  await bout('historique, lignes',wRowHTML(Object.assign({_id:'w-3'},Store.get('w-3')),{}),[F]);await ecran('profil',()=>{S.tab='profile'},[]);
  await bout('jour de l’accueil',homeDayRows(t0,'muscu').map(r=>esc(r.t)).join(),[F]);
  const pg=document.createElement('div');await bout('mes cartes',(()=>{Store.set('card-w-3',{k:'couv',at:1});return albumHTML()})(),[F]);await bout('sauvegarde',esc(donLabel('w-3',Store.get('w-3'))),[F]);
  {const w=clone(Store.get('w-3'));w.auto=Date.now();Store.set('w-3',w)}await bout('séance fermée toute seule',autoClosedHTML(),[F]);
  await message('passée',()=>{homeUndoToast(`${seaVu(F)} passée`,()=>{})},[F]);await message('programme retiré',()=>{ACT.progRmOk({dataset:{v:'p3'}})},[mv(G)]);document.querySelectorAll('.pundo,.toast').forEach(x=>x.remove());S.tab='home';render();await message('programme supprimé',()=>{ACT.progDel({dataset:{v:'p3'}})},[mv(G)]);
  Store.set('program',JSON.parse(avant));
  const tout=JSON.stringify(Store.docs||{});if(tout.includes('\\u200c'))K.push('signe invisible enregistré : '+Object.keys(Store.docs).filter(k=>JSON.stringify(Store.docs[k]).includes('\\u200c')).join());
  if(!Object.keys(program()).includes(F))K.push('nom de séance changé dans le programme');
  h.remove();closeSheet();return [V.length,K]}"""
async def part_seances(b):
  sys.path.insert(0, f"{D}/tools"); from i18n_page import open_app
  noms = [list(x) for x in noms_app()]
  nus = noms_nus(); check("code : chaque nom de séance ou de programme à l'écran passe par seaVu ou progVu", not nus, nus[:8])
  for lang in ready_langs() + ["fr-FR"]:
    cx, pg = await open_app(b, lang, 375, 667, page="dist/index.html"); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    n, K = await pg.evaluate(SEANCES, noms); await cx.close()
    if lang == "fr-FR": K = [k for k in K if not k.startswith("mot témoin")]
    check(f"{lang} : noms de séances et de programmes comme tapés sur {n} écrans, ceux de l'app traduits", n >= 35 and not K and not errs, (K + errs)[:8])
# Phrases faites de plusieurs bouts, dont un ou plusieurs peuvent être absents (02/01) : un trou ne remplace jamais « rien », la version courte a sa propre ligne
def _vides():
  sc, rec, nx = "Séance corrigée.", " Ton record « Développé couché »", " Ta prochaine séance devient « Jambes »."
  rap = "Pas de rappel si tu as déjà fait ta séance ce jour-là. Plus de rappel après une semaine sans séance (la relance suffit)."
  L = ["moyenne des 7 derniers jours", "moyenne des 7 derniers jours · pas notés 3 j sur 7", "Dose (g)", "Tes autres séances ne bougent pas.", "4 portion(s) · 520 kcal et P 40 g par portion", "Séance supprimée.", "Séance supprimée." + nx,
       "Ta session a expiré. Reconnecte-toi pour reprendre la synchro : tes données sont toujours là.", "Ta session a expiré. Reconnecte-toi avec", "pour reprendre la synchro : tes données sont toujours là.",
       rap, "Les jours se cochent seuls et suivent ton programme. " + rap, "Développé couché. Sans chiffre, elle ne sera pas gardée.", "Développé couché et d'autres. Sans chiffre, elles ne seront pas gardées."]
  for fin in (".", " (et 1 autre record change).", " (et 2 autres records changent)."):
    for r in (" est retiré", " passe de 800 à 80 kg", " passe de 80 kg × 8 à 82,5 kg × 8"): L += [sc + rec + r + fin, sc + rec + r + fin + nx]
  L += [sc, sc + nx]
  return L + ["Tu dépenses ≈ 2 640 kcal par jour d'après 14 j de repas et 9 pesées" + a + "." + c for a in ("", ", − 15 % pour ton objectif", ", + 10 % pour ton objectif") for c in ("", " C'est ta moyenne : les jours d'entraînement et de repos gardent leur écart.")]
# Quatre restes relevés à la relecture (02/01) : rappel iPhone, muscles sur la carte, « créé par moi », « retiré »
RESTES = """()=>{const K=[],tr=x=>i18nTr(x,I18N.chain,I18N.lang),net=x=>x.replace(/\\u200c/g,'').replace(/\\s+/g,' '),T=()=>({warmup:true,ex:['bench_press','squat']});
  const pr=(a,S)=>Store.set('program',{only:true,templates:S,active:a,progs:{p1:{name:'Force',src:'perso',days:1,sessions:S,adv:{},added:1},p2:{name:'Favori',src:'perso',days:1,sessions:{Jambes:T()},adv:{},added:2},p3:{name:'Jambes',src:'perso',days:1,sessions:{Jambes:T()},adv:{},added:3,removed:true}}});
  const rap=n=>{pr('p1',{[n]:T()});const x=notifData().next;if(net(String(x))!==n)K.push('1. séance suivante : '+x);return net(tr(x+' aujourd’hui ?'))};
  const a=rap('Force'),b=rap('Jambes');if(!a.includes('Force')||a.includes('aujourd'))K.push('1. nom tapé : '+a);if(!b.includes(tr('Jambes'))||b.includes('aujourd'))K.push('1. nom de l’app : '+b);
  const c=net(tr('\\u200csaumon\\u200c, pour demain'));if(!c.includes('saumon')||c.includes('demain'))K.push('1. congélateur : '+c);
  const ex=ids=>ids.map(i=>({id:i,name:exName(i),mt:'wr',g:null,sets:[{w:60,r:8}]})),W=(id,ids)=>{Store.set(id,{name:'Force',start:Date.now()-36e5,end:Date.now(),warm:{},notes:'',ex:ids.map(i=>({id:i,sets:[{w:60,r:8,t:Date.now()},{w:60,r:8,t:Date.now()}]}))});return Object.assign(crData(id),{n:3})};
  const vus=[];for(const [n,ids] of [[1,['squat']],[2,['squat','bench_press']]]){const d=W('w-r'+n,ids),s=Object.assign({},d,{ex:d.ex.map(e=>Object.assign({},e,{all:null,year:null}))}),l=crCouv(s,{}).couv.a[1];vus.push(l);
    if(/pectoraux|jambes|\\bet\\b|épaules|\\[carte\\]/i.test(l)||!l)K.push('2. carte : '+l)}
  for(const m of ['pectoraux','dos','épaules','biceps','triceps','abdos','jambes','et'])if(tr(m+' [carte]').includes('['))K.push('2. muscle sans traduction : '+m);
  closeSheet();S.tab='progs';S.pv={v:'list'};S.pCrea=true;S.pRm=null;render();const e=document.querySelector('#app');i18nTree(e);const x=net([...e.querySelectorAll('.plist .xs')].map(q=>q.textContent).join(' | ')),y=net([...e.querySelectorAll('.pcr .xs')].map(q=>q.textContent).join(' | '));
  if(!x||/moi|créé/.test(x))K.push('3. créé par moi : '+x);if(!y||/retiré/.test(y))K.push('4. retiré : '+y);return [K,[a,b,c,...vus,x,y]]}"""
# Rappels du frigo : ce que la page web envoie, passé dans le vrai code et le vrai dictionnaire de l'app iPhone (notif_texte.mjs)
RAPPELS = """async()=>{await I18N.contentReady;const d=todayKey(),d1=addDays(d,1),d2=addDays(d,2),fr=!I18N.chain.length,nom=r=>FOODS_BASE.find(f=>r.test(f.name)).name,A=nom(/^Blanc de poulet/),B=nom(/^Riz blanc/),C=nom(/^Saumon/),tr=x=>i18nTr(x,I18N.chain,I18N.lang);
  Store.set('recipes',{items:[{id:'rf',name:'Force',portions:2,ings:[]}]});const o=(id,name,x)=>Object.assign({id,name,qty:1},x),m={cat:'viande',zone:'frigo',exp:d1},z={zone:'congel',thaw:d2};
  Store.set('fridge',Object.assign(clone(fridgeDoc()),{items:[o('a','Force',m),o('b',A,m),o('c',B,m),o('d',C,m),o('e','Force',z),o('f',A,z)]}));fgCfgSet({notif:'08:00'});
  const q=notifData();q.off=false;q.sel={rest:false,relance:false,rappel:false};return {d:q,now:Date.now(),sale:JSON.stringify(Store.get('fridge')).includes('\\u200c'),ok:fr||[A,B,C].every(x=>tr(x)!==x),noms:[A,B,C].map(tr)}}"""
async def part_rappels(b):
  from i18n_page import open_app; import subprocess
  R = []
  for lang in ready_langs() + ["fr-FR"]:
    cx, pg = await open_app(b, lang, 375, 667, page="dist/index.html"); r = await pg.evaluate(RAPPELS); await cx.close(); R.append(dict(r, lang=lang))
  p = subprocess.run(["node", f"{D}/tools/notif_texte.mjs"], input=json.dumps(R), capture_output=True, text=True, encoding="utf-8")
  T = json.loads(p.stdout) if p.returncode == 0 else []; check("rappels du frigo : code de l'app iPhone lancé", len(T) == len(R), p.stderr[-300:])
  for r, n in zip(R, T):
    x = {k["id"]: k["body"] for k in n}; a, b2, c = r["noms"]; matin, v1, v2 = x.get("muscu-frigo-0", ""), x.get("muscu-sortir-0", ""), x.get("muscu-sortir-1", ""); fr = r["lang"] == "fr-FR"
    bon = matin == f"Force, {a}, {b2}…" and v1.startswith("Force, ") and v2.startswith(a + ", ") and v1[5:] == v2[len(a):] and ("demain" in v1) == fr
    check(f"{r['lang']} : rappels du frigo sur iPhone, aliments traduits, nom de la personne comme tapé", bon and r["ok"] and not r["sale"] and len(n) == 3, n); print("     ", [matin, v1, v2])
async def part_restes(b):
  from i18n_page import open_app
  for lang in ready_langs():
    cx, pg = await open_app(b, lang, 375, 667, page="dist/index.html"); K, vu = await pg.evaluate(RESTES); await cx.close()
    check(f"{lang} : rappel de séance, muscles de la carte, « créé par moi » et « retiré » traduits", not K, K); print("     ", vu)
async def part_vides(b):
  from i18n_page import open_app; import glob
  L = _vides()
  src = "\n".join(open(f, encoding="utf-8").read() for f in glob.glob(f"{D}/src/*.js"))
  bouts = ["Séance corrigée.", "autre record change", "autres records changent", "Ta prochaine séance devient", " est retiré", "Séance supprimée.", "pas notés ${", "Ta session a expiré. Reconnecte-toi", "pour reprendre la synchro : tes données sont toujours là.", " et d'autres", "gardent leur écart."]
  check("phrases à bouts facultatifs : ce sont bien celles du code", not [x for x in bouts if x not in src], [x for x in bouts if x not in src])
  for lang in ready_langs():
    cx, pg = await open_app(b, lang, 375, 667)
    bad = await pg.evaluate("L=>L.map(x=>{I18N.miss.clear();const r=i18nTr(x,I18N.chain,I18N.lang);return [x,r,[...I18N.miss.keys()]]}).filter(([x,r,m])=>m.length||(r===x&&x!=='Dose (g)'))", L); await cx.close()
    check(f"{lang} : {len(L)} phrases à bouts facultatifs, traduites en entier", not bad, bad[:3])
async def part23():
  from playwright.async_api import async_playwright
  CHROME = next((c for c in [os.environ.get("CHROME") or "", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"] if os.path.exists(c)), None)
  TABS = ["home", "nutrition", "today", "fridge", "workout", "progress", "explore", "coach", "profile", "progs", "rmuscu", "douleurs", "masalle", "amis", "profilnut", "sons", "notifs", "rappel", "unites", "histw", "modif", "budget", "diete", "recettes", "recette", "recup"] + ["rg:" + x for x in "main seance ecartes repos nutrition semaine sons notifs apparence langue compte aide faq news objectif infos entrainement".split()]  # rg: = une page des Réglages (reglages.js)
  CUT = """(()=>{const out=[];document.querySelectorAll('#app *, nav *, #fgbar *').forEach(e=>{if(e.closest('.fgdemo')||!e.offsetParent&&getComputedStyle(e).position!=='fixed')return;
    const t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue.trim()).join(' ').trim(); if(!t)return; const cs=getComputedStyle(e);
    const clip=(cs.overflow!=='visible'||cs.textOverflow==='ellipsis'); if(clip&&e.scrollWidth>e.clientWidth+1) out.push(e.tagName+'.'+(e.className||'').toString().split(' ')[0]+' : '+t.slice(0,60));
    const r=e.getBoundingClientRect(); if(r.width>0&&r.right>innerWidth+1&&cs.position!=='fixed') out.push('dépasse l\\'écran '+e.tagName+'.'+(e.className||'').toString().split(' ')[0]+' : '+t.slice(0,60));});return out})()"""
  # textes affichés avec une date jour/mois/année (jour après le 12), sauf ce qui vient du fichier de la personne
  JM = """(()=>{const o=[],w=document.createTreeWalker(document.body,4);while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(e&&e.offsetParent&&!e.closest('[translate=no],script,style,textarea')&&/\\b(1[3-9]|2\\d|3[01])\\/\\d\\d\\/\\d{4}/.test(n.nodeValue))o.push(n.nodeValue.trim().slice(0,90))}return o})()"""
  # attendre qu'une image soit vraiment affichée : les mots trop longs rapetissent juste avant (ppFit), un ordinateur chargé peut mettre plus de 200 ms
  IMAGE = "new Promise(r=>{requestAnimationFrame(()=>setTimeout(r));setTimeout(r,8000)})"
  # les écrans sont lus sur la version PUBLIABLE : elle a des boutons que index.local.html n'a pas (produits de marque, connexion…)
  PAGE = "dist/index.html"; src = [f"{D}/{x}/{f}" for x in ("src", "i18n") for f in os.listdir(f"{D}/{x}")]
  neuf = os.path.exists(f"{D}/{PAGE}") and os.path.getmtime(f"{D}/{PAGE}") >= max(os.path.getmtime(f) for f in src)
  check("version publiable à jour (sinon : python3 build.py --pwa)", neuf)
  if not neuf: return
  sys.path.insert(0, f"{D}/tools"); from i18n_page import open_app
  demo = open(f"{D}/demo_seed.js", encoding="utf-8").read(); W = int(os.environ.get("PAGES", "8")); N = 4  # chaque langue est coupée en 4 pages, 8 pages à la fois
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]); sem = asyncio.Semaphore(W)
    async def part(lang, tabs):
      async with sem:
        cx, pg = await open_app(b, lang, 375, 667, page=PAGE); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:160])); cuts = {}; titres = {}
        for t in tabs:
          try: await pg.evaluate(f"(()=>{{closeSheet&&closeSheet();{ouvre(t)};window.scrollTo(0,0)}})()")
          except Exception as e: errs.append(f"{t} ne s'ouvre pas : {str(e)[:120]}"); continue
          await pg.wait_for_timeout(200); await pg.evaluate(IMAGE)
          if t in REFAIT and await pg.evaluate("!!document.querySelector('#vieux')"): errs.append(f"{t} : écran pas redessiné, c'est la page d'avant qui a été lue")
          if t.startswith("fen:fg ") or t in GESTES: titres.setdefault(await pg.evaluate("[...document.querySelectorAll('#app .fgv h1,#app .fgv h2,#app .fgv .fgsegs .on,#fgbar,.toast,#app h1')].map(x=>x.innerText).join(' | ')"), t)
          cuts[t] = set(await pg.evaluate(CUT))
          if lang == "en-US" and t in FEN: errs += [f"{t}, date restée jour/mois : {x}" for x in await pg.evaluate(JM)]
        m = await pg.evaluate("(()=>{const o={};I18N.miss.forEach((v,k)=>o[k]=v);return o})()"); await cx.close()
        if set(tabs) & set(REFAIT): n = len([t for t in tabs if t.startswith("fen:fg ") or t in GESTES]); VUES[(lang, tabs[0])] = (len(titres), n)
        return cuts, m, errs
    if "--plats" in sys.argv: await part_plats(b); await b.close(); return
    if "--seances" in sys.argv: await part_seances(b); await b.close(); return
    if "--restes" in sys.argv: await part_restes(b); await part_rappels(b); await b.close(); return
    if "--vides" in sys.argv: await part_vides(b); await b.close(); return
    if "--frigo" not in sys.argv: await part_amis(b, CUT)
    if "--amis" in sys.argv: await b.close(); return
    await part_signes(b); await part_formes(b) if "--frigo" in sys.argv else await asyncio.sleep(0)
    if "--frigo" not in sys.argv: await part_echecs(b); await part_cherche(b); await part_service(b); await part_formes(b); await part_plats(b); await part_seances(b); await part_vides(b); await part_restes(b); await part_rappels(b)
    for i, lang in enumerate([] if "--frigo" in sys.argv else ["en-US", "de-DE"]):  # dates en chiffres, puis le nom tapé par la personne sur le vrai écran Progrès › Séances
      cx, pg = await open_app(b, lang, 375, 667); faux = []
      for c in DATES:
        got = await pg.evaluate("x=>i18nTr(x,I18N.chain,I18N.lang,0)", c[0])
        if c[i + 1] is not None and got != c[i + 1]: faux.append((c[0], got))
      check(f"{lang} : dates en chiffres, celles de l'appli à la façon du pays, celles de la personne jamais touchées", not faux, faux)
      fr = await pg.evaluate("()=>{const a=window.fgUS;const o=[];for(const us of [false,true]){fgUS=()=>us;for(const k of ['2020-04-26',todayKey().slice(0,4)+'-04-26'])o.push(i18nTr('congelé le '+fgShortDate(k),I18N.chain,I18N.lang,0))}fgUS=a;return o}")
      att = ["frozen on 4/26/2020", "frozen on 04/26", "frozen on 4/26/2020", "frozen on 04/26"] if lang == "en-US" else ["eingefroren am 26/04/2020", "eingefroren am 26/04", "eingefroren am 4/26/2020", "eingefroren am 04/26"]
      check(f"{lang} : frigo, « congelé le » dans le bon ordre, pays France puis États-Unis", fr == att, fr)
      noms2 = ["Leg day, 03/06/2021", "Leg day, 06/03/2021"]; await pg.evaluate("L=>{workouts().filter(w=>!w.live).slice(0,2).map(w=>w._id).forEach((id,i)=>Store.set(id,Object.assign({},Store.get(id),{name:L[i]})));S.tab='progress';S.progSub=null;S.progTab='seances';render()}", noms2); await pg.wait_for_timeout(300)
      t = (await pg.inner_text("#app")).replace("\u200c", ""); check(f"{lang} : Progrès › Séances, deux noms avec une date restent comme tapés", all(n in t for n in noms2), re.findall(r"Leg day.*", t)[:3] or t[:200])
      ph = await pg.evaluate("[[200,200,200],[200,150,200]].map(cuts=>{const b=ecOfferTxt({ex:600,n:3,cuts,used:cuts.reduce((a,b)=>a+b,0)}).body;return i18nTr(b,I18N.chain,I18N.lang)})"); check(f"{lang} : répartir l'écart d'hier, avec et sans « Jusqu'à », traduit en entier", not any("Tu veux" in x or "protéines ne" in x for x in ph), ph); await cx.close()
    langs = ["fr-FR"] + ready_langs(); jobs = [(l, TABS[i::N]) for l in langs for i in range(N)] + [(l, [t for t in FEN if t not in GESTES]) for l in langs] + [(l, list(GESTES)) for l in langs]
    if "--frigo" in sys.argv: jobs = [(l, [t for t in T if t in REFAIT]) for l, T in jobs if set(T) & set(REFAIT)]  # seulement le frigo et « Ma salle »
    res = await asyncio.gather(*[part(*j) for j in jobs]); await b.close()
  R = {l: ({}, {}, []) for l in langs}
  for (l, _), (c, m, e) in zip(jobs, res): R[l][0].update(c); R[l][1].update(m); R[l][2].extend(e)
  fr_cuts, _, fr_errs = R["fr-FR"]
  check("français : aucune erreur", not fr_errs, fr_errs[:3])
  check(f"frigo et « Ma salle » : {len(REFAIT)} pages et gestes vraiment ouverts, dans chaque langue", all(a >= n - 3 for a, n in VUES.values()), VUES)
  # les données de la personne (ses aliments, ses notes, ses recettes) restent comme elle les a écrites
  def user_data(k): return re.search("[\"'`]" + re.sub(r"\\\{\d+\\\}", r"[\\d.,]+", re.escape(k)) + "[\"'`]", demo, re.I) is not None  # le texte entier, pas un mot au milieu d'un autre
  def norm(s): return re.sub(r" : .*", "", s)
  for lang in langs[1:]:
    cuts, miss, errs = R[lang]
    check(f"{lang} : aucune erreur", not errs, errs[:3])
    # « i » = l'icône d'information ; Zorglub et x.csv : le fichier de la personne
    noms = r"(English|Español|Deutsch|Italiano|Français|Português)( \(.+\))?"  # chaque langue s'écrit dans sa langue (Réglages › Langue et unités)
    real = [k for k in miss if k not in ("i", "Zorglub", "x.csv", "{0}/{1}", "? kcal", "½") and not re.fullmatch("(\u200c\\S+\u200c ?)+", k) and not user_data(k) and not re.fullmatch(noms, k)]  # entre deux signes invisibles : un nom du fichier, protégé exprès (recupTel)
    check(f"{lang} : aucun texte resté en français sur les écrans", not real, f"{len(real)} : {real[:12]}")
    new = sorted({f"{t} › {c}" for t in cuts for c in cuts[t] if norm(c) not in {norm(x) for x in fr_cuts.get(t, set())}})
    check(f"{lang} : aucun texte coupé sur 375 × 667 (en plus du français)", not new, f"{len(new)} : {new[:10]}")
part1(); part_dates(); part_ia(); part_noms()
if "--dico" not in sys.argv: asyncio.run(part23())
print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs"); sys.exit(1 if RES["bad"] else 0)
