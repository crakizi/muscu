# Scanner de codes-barres : on peut TOUJOURS en sortir (01/01/2027). Deux boutons visibles et touchables, quel que soit le chemin.
# Lancer depuis dev/ : build.py --local, puis  PORT=8765 python3 testscanner.py [dossier des captures]
import asyncio, http.server, os, sys, threading
from playwright.async_api import async_playwright
PORT = os.environ.get("PORT", "8765"); OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Muet(http.server.SimpleHTTPRequestHandler):
  def log_message(self, *a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(("127.0.0.1", int(PORT)), Muet).serve_forever, daemon=True).start()
ok = ko = 0
def t(c, n):
  global ok, ko
  if c: ok += 1
  else: ko += 1; print("ÉCHEC", n)
SEEN = """()=>['#scanClose','#scanClose2'].map(s=>{const b=document.querySelector(s);if(!b)return null;const r=b.getBoundingClientRect(),v=visualViewport,
  h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {w:r.width,h:r.height,txt:b.textContent,touch:h===b,
  vu:r.left>=v.offsetLeft-1&&r.top>=v.offsetTop-1&&r.right<=v.offsetLeft+v.width+1&&r.bottom<=v.offsetTop+v.height+1,large:b.scrollWidth<=b.clientWidth+1}})"""
OPEN = {
  "frigo": "()=>{closeSheet();S.tab='fridge';ACT.fridgeAddOpen({dataset:{}});document.querySelector('#fgAddQ').focus();document.querySelector('[data-act=fridgeScan]').click()}",
  "accueil": "()=>{closeSheet();S.tab='home';render();ACT.scanHub()}",
  "nutrition": "()=>{S.tab='today';render();resetAdd(defaultMeal());S.add.tab='scan';openSheet(addSheet);ACT.scanLive()}",
}
CAM = "{const g=MediaDevices.prototype.getUserMedia;MediaDevices.prototype.getUserMedia=function(c){return g.call(this,c).catch(e=>{window._cam=e.name+' '+e.message;throw e})}}"
GONE = "()=>!document.querySelector('.scanov')"
# la fausse caméra de Chrome disparaît parfois sur un PC chargé (NotFoundError) : l'app se ferme alors avec son message, on rouvre
async def ouvre(pg, js, ms):
  for essai in range(4):
    await pg.evaluate("()=>{window._cam=null}"); await pg.evaluate(js)
    try: await pg.wait_for_selector(".scanov", timeout=10000)
    except Exception:
      if not await pg.evaluate("()=>window._cam"): raise
    await pg.wait_for_timeout(ms)
    if await pg.evaluate("()=>!!document.querySelector('.scanov')&&!window._cam"): return
    print("  (fausse caméra absente, on rouvre)", await pg.evaluate("()=>window._cam")); await pg.evaluate("()=>closeSheet()"); await pg.wait_for_timeout(1500)
  raise RuntimeError("le scanner ne reste pas ouvert")
async def seen(pg, n):
  L = await pg.evaluate(SEEN)
  if None in L: print("scanner fermé :", n, await pg.evaluate("()=>[...document.querySelectorAll('.toast')].map(x=>x.textContent).join(' | ')+' · caméra : '+(window._cam||'sans erreur')"))
  for b in L:
    t(b and b["touch"] and b["vu"] and b["large"] and b["h"] >= 44 and b["w"] >= 44, f"{n} : {b}")
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=os.environ.get("CHROME"), args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])
    for w, h in [(320, 568), (390, 844)]:
      for mode in ["light", "dark"]:
        c = await b.new_context(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True, locale="fr-FR", color_scheme=mode, permissions=["camera"])
        pg = await c.new_page(); await pg.add_init_script(CAM); await pg.route('**/unpkg.com/**', lambda r: r.fulfill(path='vendor/zxing.min.js', content_type='text/javascript')); er = []; pg.on("pageerror", lambda e: er.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(900)
        for lg in (["fr-FR", "en-US", "en-GB", "es-ES", "es-MX", "de-DE", "it-IT", "pt-BR"] if mode == "light" else ["fr-FR"]):
          await pg.evaluate("l=>localStorage.setItem('muscu_lang',l)", lg); await pg.reload(); await pg.evaluate("()=>I18N.ready"); await pg.wait_for_timeout(500)
          for k, js in OPEN.items():
            n = f"{k} {w} {mode} {lg}"
            await ouvre(pg, js, 500)
            await seen(pg, n)
            if lg != "fr-FR": t("Retour" not in (await pg.inner_text("#scanClose")), n + " : pas traduit")
            t(await pg.evaluate("()=>!/INPUT|TEXTAREA/.test(document.activeElement.tagName)"), n + " : clavier resté ouvert")
            if OUT and (lg in ("fr-FR", "de-DE")): await pg.screenshot(path=f"{OUT}/{k}-{w}-{mode}-{lg}.png")
            await pg.tap("#scanClose" if k != "accueil" else "#scanClose2"); await pg.wait_for_timeout(150)
            t(await pg.evaluate(GONE), n + " : fermé")
            if k == "frigo": t(await pg.evaluate("()=>!!document.querySelector('#fgAddQ')"), n + " : on retrouve « Ajouter au frigo »")
            if k == "nutrition": t(await pg.evaluate("()=>!!S.sheet"), n + " : la feuille Ajouter est toujours là"); await pg.evaluate("()=>closeSheet()")
        await pg.evaluate("()=>localStorage.setItem('muscu_lang','fr-FR')"); await pg.reload(); await pg.wait_for_timeout(700)
        # clavier ouvert (écran visible de 300 px de haut, décalé) : les deux boutons restent dans ce qu'on voit
        await pg.evaluate("""()=>{const v=visualViewport;window._vv={offsetLeft:0,offsetTop:0,width:innerWidth,height:innerHeight};
          for(const k of Object.keys(_vv))Object.defineProperty(v,k,{configurable:true,get:()=>_vv[k]})}""")
        for k in OPEN:
          await ouvre(pg, OPEN[k], 300)
          await pg.evaluate("()=>{_vv.offsetTop=120;_vv.height=300;visualViewport.dispatchEvent(new Event('resize'))}"); await seen(pg, f"clavier {k} {w} {mode}")
          if OUT and mode == "light": await pg.screenshot(path=f"{OUT}/clavier-{k}-{w}.png")
          await pg.evaluate("()=>{_vv.offsetTop=0;_vv.height=innerHeight;visualViewport.dispatchEvent(new Event('scroll'))}"); await seen(pg, f"clavier refermé {k} {w}")
          await pg.keyboard.press("Escape"); t(await pg.evaluate(GONE), f"Échap {k}"); await pg.evaluate("()=>closeSheet()")
        # fermé avant que la caméra soit prête : elle ne reste pas allumée, et rien ne se rouvre
        await pg.evaluate("""()=>{window._tr=[];const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
          navigator.mediaDevices.getUserMedia=async c=>{await new Promise(r=>setTimeout(r,500));const s=await g(c);_tr.push(...s.getTracks());return s}}""")
        await pg.evaluate(OPEN["frigo"]); await pg.wait_for_selector(".scanov"); await pg.tap("#scanClose"); await pg.wait_for_function("()=>_tr.length>0"); await pg.wait_for_timeout(300)
        t(await pg.evaluate("()=>_tr.length>0&&_tr.every(x=>x.readyState==='ended')"), "caméra éteinte après une fermeture rapide"); t(await pg.evaluate(GONE), "rien ne se rouvre")
        # taper le code marche toujours
        await pg.evaluate("()=>{window._c=null;Scanner.open(x=>{_c=x},'Essai')}"); await pg.wait_for_selector(".scanov")
        await pg.fill("#scanManual", "3017620422003"); await pg.tap("#scanManualOk"); t(await pg.evaluate("()=>_c==='3017620422003'") and await pg.evaluate(GONE), "code tapé")
        t(not er, f"erreurs {er}"); await c.close()
    # iPhone dont la marge du haut vaut 0 (le cas de Vuthy) : app iPhone et raccourci, rien sous l'heure et la batterie ; Safari : pas de trou
    UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148"
    for nom, js, (w, h), lo, hi in [("app", "window.MUSCU_EXPO=true", (393, 852), 62, 90), ("raccourci", "Object.defineProperty(navigator,'standalone',{get:()=>true})", (402, 874), 62, 90),
                                    ("petit iPhone", "window.MUSCU_EXPO=true", (375, 667), 20, 45), ("affichage agrandi", "window.MUSCU_EXPO=true", (320, 693), 62, 90), ("Safari", "0", (393, 852), 0, 20)]:
      c = await b.new_context(viewport={"width": w, "height": h}, screen={"width": w, "height": h}, is_mobile=True, has_touch=True, locale="fr-FR", user_agent=UA, permissions=["camera"])
      pg = await c.new_page(); await pg.add_init_script(CAM); await pg.route('**/unpkg.com/**', lambda r: r.fulfill(path='vendor/zxing.min.js', content_type='text/javascript')); await pg.add_init_script(js); await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(900)
      for k in OPEN:
        await ouvre(pg, OPEN[k], 300); await seen(pg, f"{nom} {k}")
        y = await pg.evaluate("()=>document.querySelector('#scanClose').getBoundingClientRect().top"); t(lo <= y <= hi, f"{nom} {k} : haut du bouton à {y}")
        if OUT and k == "frigo": await pg.screenshot(path=f"{OUT}/iphone-{nom.replace(' ', '-')}.png")
        await pg.tap("#scanClose2"); t(await pg.evaluate(GONE), f"{nom} {k} fermé"); await pg.evaluate("()=>closeSheet()")
      await c.close()
    # téléphone couché : les deux sorties et les trois choix de l'Accueil restent là ; page agrandie deux fois : les deux sorties aussi
    for w, h in [(667, 375), (568, 320)]:
      c = await b.new_context(viewport={"width": w, "height": h}, screen={"width": w, "height": h}, is_mobile=True, has_touch=True, locale="de-DE", permissions=["camera"])
      pg = await c.new_page(); await pg.add_init_script(CAM); await pg.route('**/unpkg.com/**', lambda r: r.fulfill(path='vendor/zxing.min.js', content_type='text/javascript')); await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(900)
      for k in OPEN:
        await ouvre(pg, OPEN[k], 300); await seen(pg, f"couché {k} {w}")
        if k == "accueil": t(await pg.evaluate("()=>{const m=[...document.querySelectorAll('.scanmodes>*')];return m.length===3&&m.every(x=>{const r=x.getBoundingClientRect(),q=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return x.contains(q)&&r.bottom<=innerHeight})}"), f"couché {w} : photo, étiquette et chercher")
        if OUT: await pg.screenshot(path=f"{OUT}/couche-{k}-{w}.png")
        await pg.tap("#scanClose2"); t(await pg.evaluate(GONE), f"couché {k} fermé"); await pg.evaluate("()=>closeSheet()")
      await c.close()
    for w, h in [(320, 568), (390, 844)]:
      c = await b.new_context(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True, locale="fr-FR", permissions=["camera"])
      pg = await c.new_page(); await pg.add_init_script(CAM); await pg.route('**/unpkg.com/**', lambda r: r.fulfill(path='vendor/zxing.min.js', content_type='text/javascript')); await pg.goto(f"http://127.0.0.1:{PORT}/index.local.html"); await pg.wait_for_timeout(900)
      cd = await c.new_cdp_session(pg); await cd.send("Emulation.setPageScaleFactor", {"pageScaleFactor": 2})
      for k in OPEN:
        await ouvre(pg, OPEN[k], 300)
        for x in await pg.evaluate(SEEN): t(x and x["vu"] and x["h"] >= 44, f"agrandi {k} {w} : {x}")
        if OUT: await pg.screenshot(path=f"{OUT}/agrandi-{k}-{w}.png")
        await pg.evaluate("()=>{document.querySelector('#scanClose').click();closeSheet()}")
      await c.close()
    await b.close(); print(f"{ok} OK, {ko} échec(s)"); sys.exit(1 if ko else 0)
asyncio.run(main())
