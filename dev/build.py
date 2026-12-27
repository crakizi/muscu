import sys, base64, os, shutil, json, hashlib

# Visionneuse 3D de l'app iPhone (fiche exercice) : une page autonome, hors ligne, avec les MÊMES fichiers 3D que l'app web.
#   python3 build.py --viewer  →  dist-viewer/viewer.html + dist-viewer/body2.bin (copiés ensuite dans mobile/assets/viewer/)
if '--viewer' in sys.argv:
  R = lambda f: open(f, encoding='utf-8').read()
  libs = ''.join(f'<script>{R("vendor/" + f)}</script>' for f in ['three.min.js', 'OrbitControls.js'])
  code = '\n'.join(R('src/' + f) for f in ['scene3d.js', 'body3d.js', 'anim.js', 'viewer.js'])
  body_json = R('anatomy/body2.json')
  html = f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Mannequin</title><style>html,body{{margin:0;height:100%;overflow:hidden;-webkit-user-select:none;user-select:none;touch-action:none}}#v{{position:absolute;inset:0}}#v canvas{{display:block}}</style>
{libs}</head><body><div id="v"></div>
<script>const BODY_JSON = {body_json};
{code}</script></body></html>'''
  os.makedirs('dist-viewer', exist_ok=True)
  open('dist-viewer/viewer.html', 'w', encoding='utf-8').write(html)
  shutil.copy('anatomy/body2.bin', 'dist-viewer/body2.bin')
  print('viewer built', round(len(html) / 1024), 'Ko'); sys.exit(0)
target = 'pwa' if '--pwa' in sys.argv else ('local' if '--local' in sys.argv else 'claude')
src='src/'
css=open(src+'style.css').read()
if os.path.exists(src+'theme.css'): css+='\n'+open(src+'theme.css').read()  # design system 2 (inactif sans <html data-ds>)
plat=['comptes.js','moncompte.js','platform_pwa.js','spotify.js'] if target=='pwa' else ['platform_claude.js']
js='\n'.join(open(src+f).read() for f in ['phone.js','i18n.js','unites.js','data.js','exlib.js','exfiches.js','exbesoins.js','extips.js','exsearch.js','measure.js','exhist.js','seanceedit.js','seanceend.js','progrules.js','seancerules.js','coachdata.js','core.js','iactx.js','dishimg.js',*plat,'scene3d.js','body3d.js','anim.js','scanner.js','ui.js','conservation.js','prixpays.js','fridge.js','frigo.js','nutrition.js','nutri2.js','recipes.js','cuisine2.js','moteur.js','semaine.js','fiche.js','extras.js','energy.js','activite.js','program.js','salle.js','photos.js','bilan.js','fatigue.js','actions.js','theme.js','accueil.js','progs.js','seancec.js','reglmuscu.js','progres.js','douleurs.js','conseil.js','remplacer.js','salleimg.js','sallevue.js','salleens.js','sallemat.js','seancerows.js','seancetab.js','aliments.js','profilnut.js','huile.js','ecart.js','complements.js','donnees.js','recuperer.js','sons.js','unitesvue.js','recupvue.js','modifseance.js','frigovue.js','frigogestes.js','monsport.js','langue.js'])
# langues (17/12) : dictionnaires « texte français → texte traduit », dev/i18n/<langue>[.<partie>].json
# (en.json = textes de l'app, dans la page ; en.contenu.json = exercices, fiches, aliments : fichier à part,
#  chargé seulement par qui choisit cette langue, pour garder l'app légère)
I18N_D={}
if os.path.isdir('i18n'):
  for f in sorted(os.listdir('i18n')):
    if f.endswith('.json') and not f.startswith('_') and '.contenu.' not in f: I18N_D.setdefault(f.split('.')[0],{}).update({k:v for k,v in json.load(open('i18n/'+f,encoding='utf-8')).items() if not k.startswith('_')})
I18N_VS={f.split('.')[0]:hashlib.sha256(open('i18n/'+f,'rb').read()).hexdigest()[:10] for f in sorted(os.listdir('i18n')) if '.contenu.' in f} if os.path.isdir('i18n') else {}
js='const I18N_DICTS = '+json.dumps(I18N_D,ensure_ascii=False)+', I18N_V = '+json.dumps(I18N_VS)+';\n'+js
logo=base64.b64encode(open('brand/logo-180.png','rb').read()).decode()
if target=='pwa':
  cfg=json.load(open('pwa_config.json')) if os.path.exists('pwa_config.json') else {"url":"","anon":""}
  import time
  BV=str(int(time.time()))
  js='const BUILD_CFG = '+json.dumps(cfg)+';\nconst BUILD_VERSION = "'+BV+'";\n'+js.replace('https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js','vendor/zxing.min.js')
  libs='<script src="vendor/chart.umd.min.js"></script><script src="vendor/three.min.js"></script><script src="vendor/OrbitControls.js"></script>'
  head='<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icons/icon-180.png"><link rel="icon" href="icons/icon-192.png">'
elif target=='local':
  libs='<script src="vendor/three.min.js"></script><script src="vendor/OrbitControls.js"></script><script src="vendor/chart.umd.min.js"></script>'
  head=f'<link rel="icon" href="data:image/png;base64,{logo}">'
else:
  libs='<script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js"></script><script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script><script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"></script>'
  head=f'<link rel="icon" href="data:image/png;base64,{logo}">'
html=f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Muscu"><meta name="theme-color" content="#1d4ed8">
{head}
<title>Muscu & Nutrition</title>
<style>{css}
#app{{padding-top:calc(12px + env(safe-area-inset-top))}}</style>
{libs}
</head><body><div id="app"></div><nav class="tabs" id="nav"></nav><div id="sheet"></div>
<script>
{js}
</script></body></html>'''
# Règle de sécurité de la page (24/12, docs/securite.md) : seul notre script s'exécute (reconnu à son empreinte), et l'app ne parle qu'aux services listés.
# Un code glissé dans une donnée ne peut donc ni s'exécuter ni envoyer quoi que ce soit ailleurs. Nouveau service = l'ajouter ici ; jamais de
# onclick= dans le HTML. Toujours active en ligne (--pwa) ; en local seulement avec --csp (les autres tests ajoutent leurs propres scripts).
if target=='pwa' or '--csp' in sys.argv:
  assert '\r' not in html, 'retour chariot : empreinte fausse'
  code=html[html.rindex('<script>')+8:html.rindex('</script>')]
  assert code.strip()==js.strip(), 'empreinte prise sur le mauvais script'
  emp=base64.b64encode(hashlib.sha256(code.encode('utf-8')).digest()).decode()
  base=(cfg['url'] if target=='pwa' else '') or ''
  csp='; '.join(["default-src 'none'", f"script-src 'self' 'sha256-{emp}'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https://cdn.jsdelivr.net",
    "font-src 'self' data:", "media-src 'self' data: blob:", ' '.join(["connect-src 'self' blob: data:", base, 'https://generativelanguage.googleapis.com https://gen.pollinations.ai https://world.openfoodfacts.org https://accounts.spotify.com https://api.spotify.com']),
    "worker-src 'self'", "manifest-src 'self'", "frame-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'"])
  html=html.replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="'+csp+'">',1)
import tempfile; open(os.path.join(tempfile.gettempdir(),'all.js'),'w',encoding='utf-8').write(js)
if target=='pwa':
  d='dist'; os.makedirs(d+'/icons',exist_ok=True); os.makedirs(d+'/vendor',exist_ok=True)
  open(d+'/index.html','w').write(html)
  for f in ['three.min.js','OrbitControls.js','chart.umd.min.js','zxing.min.js']: shutil.copy('vendor/'+f, d+'/vendor/'+f)
  # langues : contenu traduit (fiches, aliments…), un fichier par langue, gardé en cache une fois chargé
  os.makedirs(d+'/i18n',exist_ok=True)
  for f in sorted(os.listdir('i18n')):
    if '.contenu.' in f: json.dump({k:v for k,v in json.load(open('i18n/'+f,encoding='utf-8')).items() if not k.startswith('_')},open(d+'/i18n/'+f,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
  os.makedirs(d+'/anatomy',exist_ok=True)
  for f in ['body2.json','body2.bin','LICENSE.txt']: shutil.copy('anatomy/'+f, d+'/anatomy/'+f)
  # vignettes des exercices (192 px, free-exercise-db, domaine public) : mêmes fichiers que l'app iPhone
  # base d'aliments (lot L2 Nutrition) : un fichier par pays, chargé une fois puis gardé sur l'appareil (IndexedDB, aliments.js)
  os.makedirs(d+'/aliments',exist_ok=True)
  for f in ['fr.json','us.json','es.json']: shutil.copy('aliments/'+f, d+'/aliments/'+f)
  th='../mobile/assets/exthumbs'
  if os.path.isdir(th): shutil.copytree(th, d+'/exthumbs', dirs_exist_ok=True)
  from PIL import Image
  im=Image.open('brand/logo-1024.png').convert('RGBA')
  for s in [180,192,512]: im.resize((s,s),Image.LANCZOS).save(f'{d}/icons/icon-{s}.png')
  # icône "maskable" : logo sur fond plein
  bg=Image.new('RGBA',(512,512),(18,40,110,255)); sm=im.resize((410,410),Image.LANCZOS); bg.paste(sm,(51,51),sm); bg.save(d+'/icons/icon-maskable-512.png')
  json.dump({"name":"Muscu & Nutrition","short_name":"Muscu","start_url":"./","scope":"./","display":"standalone","background_color":"#0b1a3f","theme_color":"#1d4ed8","lang":"fr",
    "icons":[{"src":"icons/icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icons/icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open(d+'/manifest.webmanifest','w'),ensure_ascii=False,indent=1)
  ver=BV
  json.dump({'v':BV},open(d+'/version.json','w'))
  files=['./','index.html','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','vendor/three.min.js','vendor/OrbitControls.js','vendor/chart.umd.min.js','vendor/zxing.min.js']
  open(d+'/sw.js','w').write(f'''const C = "muscu-{ver}";
const FILES = {json.dumps(files)};
self.addEventListener("install", e => {{ e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, {{ cache: "reload" }})))).then(() => self.skipWaiting())); }});
self.addEventListener("activate", e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && !k.startsWith("muscu-anatomy") && !k.startsWith("muscu-photos") && !k.startsWith("muscu-langues")).map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener("fetch", e => {{
  const u = new URL(e.request.url);
  // photos des exercices (free-exercise-db) et vignettes : gardées une fois vues, dans un cache qui survit aux mises à jour (30/11)
  // demandées en CORS (jsdelivr l'autorise) : réponse lisible, on ne garde que les bonnes (jamais une erreur ni une réponse opaque)
  const isPhoto = u.href.startsWith("https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db"), isThumb = u.origin === location.origin && u.pathname.includes("/exthumbs/");
  if (e.request.method === "GET" && (isPhoto || isThumb)) {{
    e.respondWith(caches.open("muscu-photos-1").then(c => c.match(e.request.url).then(hit => hit || fetch(isPhoto ? new Request(e.request.url, {{ mode: "cors", credentials: "omit" }}) : e.request).then(r => {{ if (r.ok) c.put(e.request.url, r.clone()); return r; }})))); return; }}
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith("version.json")) return; // Supabase, IA, Open Food Facts : réseau direct
  if (u.pathname.includes("/aliments/")) return; // base d'aliments : gardée une seule fois, dans IndexedDB (aliments.js), pas en double ici
  if (e.request.mode === "navigate") {{ e.respondWith(fetch(e.request, {{ cache: "no-store" }}).then(r => {{ const cp = r.clone(); caches.open(C).then(c => c.put("index.html", cp)); return r; }}).catch(() => caches.match("index.html"))); return; }}
  // langues : fiches traduites, gardées d'une version de l'app à l'autre (adresse avec empreinte ; l'ancienne copie du même fichier est remplacée)
  if (u.pathname.includes("/i18n/")) {{ e.respondWith(caches.open("muscu-langues-1").then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => {{ if (r.ok) {{ const cp = r.clone(); c.keys().then(ks => Promise.all(ks.filter(k => new URL(k.url).pathname === u.pathname).map(k => c.delete(k)))).then(() => c.put(e.request, cp)); }} return r; }}).catch(() => c.match(e.request, {{ ignoreSearch: true }}).then(o => o || Response.error()))))); return; }}
  // modèle anatomique (2 Mo) : cache séparé qui survit aux mises à jour de l'app
  if (u.pathname.includes("/anatomy/")) {{ e.respondWith(caches.open("muscu-anatomy-1").then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => {{ if (r.ok) c.put(e.request, r.clone()); return r; }})))); return; }}
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {{ const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }})));
}});
''')
  open(d+'/.nojekyll','w').write('')
  print('pwa built', ver)
else:
  open('index.local.html' if target=='local' else 'index.html','w').write(html); print(target,'built')
