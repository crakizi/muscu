# La fin de la séance (lot 2 du cahier « la séance et les réglages », 28/12/2026) : src/finseance.js.
# La règle la plus importante : la séance est enregistrée dès qu'on touche « Terminer », avant l'affichage de la carte.
# Lancer : cd dev && python3 build.py --local && PORT=8846 python3 testfinseance.py   (captures : SHOTS=<dossier>)
import asyncio, json, os, socket, subprocess, sys, time
from testmodifseance import CHROME, D, PAGE

PORT = int(os.environ.get("PORT", "8846")); SHOTS = os.environ.get("SHOTS", "")
RES = {"ok": 0, "bad": []}; LOW, SEEN = [], []
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({str(info)[:900]})" if info != "" and not cond else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
# contrastes : comme le contrôle des autres tests, avec en plus les fonds en dégradé du nouveau look (on mesure sur la couleur du haut ET sur celle du bas)
LOOK = r"""() => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (f, b, a) => [0, 1, 2].map(i => f[i] * a + b[i] * (1 - a));
  const lum = c => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const layers = x => { const s = getComputedStyle(x), L = [], c = rgba(s.backgroundColor); if (c[3] > 0) L.push([c, c]); const g = (s.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(rgba); if (s.backgroundImage.includes('gradient') && g.length) L.push([g[0], g[g.length - 1]]); return L; };
  const page = document.body.classList.contains('svlook') ? rgba(getComputedStyle(document.body).getPropertyValue('--sk-page').trim()) : [255, 255, 255]; // le fond du nouveau look est peint derrière la page
  const bgOf = (e, k) => { const st = []; for (let x = e; x; x = x.parentElement) { const L = layers(x); let full = false; L.reverse().forEach(l => { st.push(l[k]); if (l[k][3] >= .99) full = true; }); if (full) break; } let b = page.slice(0, 3); st.reverse().forEach(c => { b = over(c, b, c[3]); }); return b; };
  const roots = document.querySelector('#sheet .fsq') ? [document.querySelector('#sheet .sheet')] : [...document.querySelectorAll('.finp,.fundo,.finbtns,.sdone,.koubli,.cfait')] /* seulement ce que ce lot ajoute */, low = [], W = document.documentElement.clientWidth; let wide = '';
  roots.forEach(root => { const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { const t = n.textContent.trim(), e = n.parentElement; if (!t || !/[\p{L}\p{N}]/u.test(t) || e.closest('option,.banner,[data-act=pastOpen],[aria-hidden=true],:disabled,.svdel,.svnum,svg,.svth')) continue;
      const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (!r.width || !r.height || (e.checkVisibility && !e.checkVisibility())) continue;
      const s = getComputedStyle(e); let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; const c = rgba(s.color), px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.6 && +s.fontWeight >= 700);
      const k = Math.min(...[0, 1].map(q => { const b = bgOf(e, q), f = over(c, b, c[3] * o), l1 = lum(f), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); }));
      if (k < (big ? 3 : 4.5)) low.push(`« ${t.slice(0, 40)} » ${k.toFixed(2)}`); if (r.right > W + 1 && s.textOverflow !== 'ellipsis') wide = t.slice(0, 40); } });
  return { low, wide };
}"""
SMALL = "() => [...document.querySelectorAll('.finp button,.finbtns button,.fundo button,#sheet .fsq button,.sdone button,.koubli button,.cfait button')].filter(b => { const r = b.getBoundingClientRect(); return r.height && (r.height < 43.5 || r.width < 43.5); }).map(b => (b.textContent.trim() || b.getAttribute('aria-label') || '?').slice(0, 30) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height))"
SEED = r"""() => {
  window.st = (t, w, r, o) => Object.assign({ w, r, rir: 2, wu: false, t }, o || {});
  const IDS = program().Bras.ex;
  // une séance « Bras » d'il y a une semaine : les cases de la séance en cours ont des valeurs à proposer
  const t7 = Date.now() - 7 * 864e5; Store.set('w-' + t7, { name: 'Bras', start: t7, end: t7 + 45 * 6e4, live: false, warm: {}, notes: '', ex: IDS.map(id => ({ id, sets: [st(t7 + 6e4, 20, 10), st(t7 + 12e4, 20, 10), st(t7 + 18e4, 20, 9)] })) });
  window.OLD = 'w-' + t7;
  // n : séries faites par exercice ; min : commencée il y a « min » minutes ; la dernière série date de « last » minutes
  window.mk = (n, min, o, last) => { const s = Date.now() - min * 6e4, id = 'w-' + s; let k = 0; const tot = n.reduce((a, b) => a + b, 0), end = Date.now() - (last == null ? 1 : last) * 6e4;
    Store.set(id, Object.assign({ name: 'Bras', start: s, live: true, warm: {}, notes: '', ex: IDS.map((x, i) => ({ id: x, sets: Array.from({ length: n[i] || 0 }, () => st(Math.round(s + (end - s) * (++k / tot)), 22.5, 10)) })) }, o || {}));
    S.tab = 'workout'; S.sheet = null; S.draft = {}; S.fin = null; render(); return id; };
  window.fill = i => updW(o => { o.ex[i].pend = [0, 1, 2].map(() => ({ k: 'n', w: 20, r: 10, rir: null })); o.pendV = 2; }); // kg et reps écrits dans les lignes à faire
  window.done = () => workouts().filter(w => !w.live);
  // toutes les données, sans les marques « supprimé » que la version installable garde pour la synchro (une donnée créée puis retirée y reste notée « null »)
  window.docsNow = () => JSON.stringify(Object.fromEntries(Object.entries(Store.docs).filter(([, v]) => v != null)));
  window.disk = id => { const d = JSON.parse(localStorage.getItem(Store.keys ? Store.keys[0] : 'muscu_v1') || '{}')[id]; return d ? { live: !!d.live, end: d.end || 0, sets: (d.ex || []).reduce((a, e) => a + e.sets.length, 0) } : null; };
  if (typeof setSndKeys === 'function') setSndKeys({ voiceAsked: true });
}"""
FULL, PART = "[3,3,3,3,3,3]", "[3,3,1,0,0,0]"

async def main():
  with socket.socket() as k:
    if k.connect_ex(("127.0.0.1", PORT)) == 0: sys.exit(f"Port {PORT} déjà pris : relancer avec PORT=<un autre>")
  srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
  from playwright.async_api import async_playwright
  try:
    async with async_playwright() as p:
      b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", accept_downloads=True)
      pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
      await pg.add_init_script("window.SHARED = []; navigator.canShare = d => !window.NOSHARE && !!(d && d.files); navigator.share = async d => { SHARED.push({ n: d.files[0].name, t: d.files[0].type, s: d.files[0].size }); };")
      async def J(x):
        try: return json.loads(await pg.evaluate(f"JSON.stringify({x}) ?? 'null'"))
        except Exception as e: return f"ERREUR {str(e)[:260]}"
      async def A(x): return await J(f"(() => {{ {x}; return 1; }})()")
      pg.set_default_timeout(2500)
      async def carte(): # « Ta séance » d'abord, puis « Continuer » : la carte seule (31/12)
        if await pg.locator("[data-act=finNext]").count(): await pg.evaluate("typeof S === 'object' && S.tab === 'fin' && typeof fsNew === 'number' ? new Promise(r => setTimeout(r, Math.max(0, 620 - (performance.now() - fsNew)))) : 0"); await pg.locator("[data-act=finNext]").click(); await pg.wait_for_timeout(150)
      async def click(sel, wait=200):
        if sel in ("[data-act=finShare]", "[data-act=finEnd]"): await carte()
        try: await pg.evaluate("typeof S === 'object' && S.tab === 'fin' && typeof fsNew === 'number' ? new Promise(r => setTimeout(r, Math.max(0, 620 - (performance.now() - fsNew)))) : 0"); await pg.locator(sel).first.click(); await pg.wait_for_timeout(wait)
        except Exception as e: check(f"toucher {sel}", False, str(e)[:120])
      CARD = "(() => { const d = document.createElement('div'); d.innerHTML = S.fin && ckGet(S.fin.id) ? ckPic(S.fin.id) : ''; return %s; })()" # la carte telle qu'elle sera, sans quitter « Ta séance »
      async def card(): return (await pg.evaluate(CARD % "d.textContent")).replace("\u00a0", " ").replace("\u202f", " ")
      async def top(): return await pg.evaluate(CARD % "(d.querySelector('text') || {}).textContent || ''")
      async def has(sel): return await pg.locator(sel).count() > 0 and await pg.locator(sel).first.is_visible()
      async def app(): return (await pg.inner_text("#app")).replace("\u202f", " ").replace("\u00a0", " ")
      async def sheet(): return (await pg.inner_text("#sheet .sheet")).replace("\u00a0", " ").replace("\u202f", " ") if await pg.locator("#sheet .sheet").count() else ""
      async def toast(): return " | ".join(await pg.locator(".toast").all_inner_texts()).replace("\u00a0", " ")
      async def shot(n):
        await pg.mouse.move(1, 1)
        for dark in (False, True):
          await A(f"localStorage.setItem('muscu_theme', '{'sombre' if dark else 'clair'}'); applyTheme(); render(); if (S.sheet) renderSheet()"); await pg.wait_for_timeout(300)
          await pg.evaluate("Promise.race([Promise.allSettled(document.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished)), new Promise(r => setTimeout(r, 3000))]).then(() => 1)")
          r = await pg.evaluate(LOOK); sm = await pg.evaluate(SMALL); tag = f"{n} ({'sombre' if dark else 'clair'})"; SEEN.append(tag)
          low = [x for x in dict.fromkeys(r["low"])]
          if low: LOW.append((tag, low))
          if r["wide"]: LOW.append((tag, "dépasse : " + r["wide"]))
          if sm: LOW.append((tag, "petit : " + ", ".join(sm)))
          if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=os.path.join(SHOTS, n + ("-sombre" if dark else "-clair") + ".png"), timeout=15000)
        await A("localStorage.setItem('muscu_theme', 'clair'); applyTheme(); render(); if (S.sheet) renderSheet()"); await pg.wait_for_timeout(80)
      async def fresh():
        await pg.evaluate("localStorage.clear(); sessionStorage.clear(); localStorage.setItem('muscu_lang', 'fr-FR')"); await pg.reload(); await pg.wait_for_timeout(500); await pg.evaluate(SEED); await pg.wait_for_timeout(80)
      await pg.goto(f"http://127.0.0.1:{PORT}/{PAGE}"); await pg.wait_for_timeout(500); await fresh()

      print("\n===== 1. tout est fait : « Terminer » mène tout droit au bilan, la séance est déjà enregistrée =====")
      await A(f"window.L = mk({FULL}, 44)"); await pg.wait_for_timeout(150)
      t = await app(); check("barre « Tout est fait », avec le compte des séries et « Terminer »", await has(".sdone") and "Tout est fait" in t and "18 séries sur 18" in t and await has(".sdone [data-act=svFinish]"), t[-300:]); await shot("09-tout-est-fait")
      # le toucher et la lecture du disque dans le même geste : rien ne peut s'intercaler (appli quittée, téléphone éteint)
      d = await J("(() => { document.querySelector('.sdone [data-act=svFinish]').click(); return { disk: disk(L), sheet: !!S.sheet, tab: S.tab }; })()")
      check("enregistrée sur l'appareil au moment même du toucher, avant l'affichage", isinstance(d, dict) and d["disk"] and d["disk"]["live"] is False and d["disk"]["end"] > 0 and d["disk"]["sets"] == 18, d)
      check("aucune fenêtre quand il ne reste rien : le bilan tout de suite", isinstance(d, dict) and not d["sheet"] and d["tab"] == "fin", d)
      await pg.wait_for_timeout(250); t = await app()
      check("le bilan : « Ta séance », ce qu'on a fait, photos, petit mot, « Continuer » ; pas encore la carte", all(x in t for x in ["Ta séance", "Bras, 44", "18 séries", "Ajouter des photos", "Continuer"]) and await has(".snmot textarea") and not await has(".fincard") and await pg.locator(".finbtns button").count() == 1, t[:300])
      check("« Qui peut voir » n'est pas montré : Amis est fermé", "Qui peut voir" not in t)
      c = await card()
      check("la carte : nom de l'appli, numéro de séance, durée, séries, kilos", all(x in c for x in ["Séance n° 2", "44 minutes", "18 séries", "soulevés"]) and await J("crNom()") == await top(), c)
      check("rien ne restait : pas de « Ce qu'il restait »", not await has(".frest [data-act=frOpen]") and "Ce qu'il restait" not in t)
      check("« Séance enregistrée » et « Annuler », avec la barre qui se vide", await has(".fundo") and "Séance enregistrée" in t and await has(".fundo [data-act=finUndo]") and await has(".fundo i"), t[-200:]); await shot("13-enregistree-et-annuler")
      await carte(); t = await app(); check("« Continuer » : « Bien joué ! », la carte seule, Partager et Terminé (et « Annuler » jusqu'au bout de ses 10 secondes), rien d'autre", "Bien joué !" in t and await has(".fincard") and await J("[...document.querySelectorAll('.finbtns button')].map(x => x.textContent.trim())") == ["Partager", "Terminé"] and await pg.locator("#app button:not(.fundo button):visible, #app label:visible").count() == 2, t[:300]); await shot("19-carte-seule")
      check("la carte garde Kettle", await pg.locator(".fincard image[data-ill]").count() == 1)
      r = await J("(() => { const u = document.querySelector('.fundo'), c = document.querySelector('.fincard'); if (!u) return null; const a = u.getBoundingClientRect(), b = document.querySelector('.finbtns button').getBoundingClientRect(); return a.bottom <= b.top; })()"); check("« Annuler » reste proposé sur la carte jusqu'au bout des 10 secondes, au-dessus des boutons ; la séance est enregistrée", r is True and await J("[disk(L).live, disk(L).sets]") == [False, 18], r)
      await pg.wait_for_timeout(10300); check("10 secondes après « Terminer », il part ; la carte et la séance restent", not await has(".fundo") and await has(".fincard") and await J("[disk(L).live, disk(L).sets]") == [False, 18])
      await fresh(); await A(f"window.L = mk({FULL}, 44); render(); restStart('dc', false); REST.end = Date.now() + 90000"); e0 = await J("REST.end"); await click("[data-act=svFinish]"); r0 = await J("[REST.end, !!document.getElementById('restBar')]"); await carte(); await pg.wait_for_timeout(500); await click(".fundo [data-act=finUndo]", 500)
      check("« Annuler » depuis la carte : la séance reprend, et le repos en cours aussi, à la bonne seconde", r0 == [0, False] and await J("[!!liveWorkout(), S.tab, REST.end, !!document.getElementById('restBar')]") == [True, "workout", e0, True], [r0, e0, await J("[!!liveWorkout(), S.tab, REST.end, !!document.getElementById('restBar')]")])
      await A("REST.end = Date.now() + 700"); await A("ACT.fsGo()"); await pg.wait_for_timeout(1200); await A("ACT.finUndo()"); await pg.wait_for_timeout(300); check("un repos fini entre-temps ne revient pas", not await has("#restBar") and await J("!!liveWorkout()")); await fresh(); await A(f"window.L = mk({FULL}, 44)"); await A("ACT.fsGo()"); await pg.wait_for_timeout(300)
      await pg.reload(); await pg.wait_for_timeout(500); r = await J("[workouts().filter(w => !w.live).length, !!liveWorkout(), (Store.get(Store.ids('w-').sort().pop()).ex || []).length]")
      check("appli quittée juste après « Terminer » : la séance est dans le profil, plus rien en cours", r == [2, False, 6], r)

      print("\n===== 2. il reste des exercices : une seule petite fenêtre, puis « Annuler » =====")
      await fresh(); await A(f"window.L = mk({PART}, 44, {{ notes: 'épaule ok' }}); S.draft = {{ 3: {{ w: '17.5', r: '12' }} }}; render(); window.B0 = docsNow(); window.D0 = JSON.stringify(S.draft)")
      check("pas de barre « Tout est fait » tant qu'il reste des séries", not await has(".sdone"))
      await click("[data-act=svFinish]"); s = await sheet()
      check("« On s'arrête là ? » dit ce qu'il reste", "On s'arrête là ?" in s and "Il reste 4 exercices." in s, s)
      check("Terminer ressort, puis Finir en 10 minutes et Continuer la séance ; rien à cocher ; pas de bouton sans fonction", await J("[...document.querySelectorAll('#sheet .fsq button')].map(b => b.textContent.trim() + (b.classList.contains('fsmain') ? '*' : ''))") == ["Terminer*", "Finir en 10 minutes", "Continuer la séance"] and await pg.locator("#sheet [role=checkbox], #sheet input").count() == 0, s); await shot("12-on-s-arrete-la")
      await click("#sheet [data-act=closeSheet]"); check("« Continuer la séance » : rien n'a changé", await J("[!!liveWorkout(), docsNow() === B0, S.tab]") == [True, True, "workout"])
      await click("[data-act=svFinish]"); d = await J("(() => { document.querySelector('#sheet [data-act=fsGo]').click(); return { disk: disk(L), sheet: !!S.sheet, tab: S.tab }; })()")
      check("« Terminer » : enregistrée tout de suite, la fenêtre se ferme, le bilan s'affiche", isinstance(d, dict) and d["disk"] and d["disk"]["live"] is False and d["disk"]["sets"] == 7 and not d["sheet"] and d["tab"] == "fin", d)
      await pg.wait_for_timeout(200); check("« Ce qu'il restait » est là, fermé", await has(".frest") and await J("document.querySelector('.frest [data-act=frOpen]').getAttribute('aria-expanded')") == "false" and await pg.locator(".frest [role=checkbox]").count() == 0); await shot("01-page-de-fin")
      await click(".fundo [data-act=finUndo]"); r = await J("({ live: (liveWorkout() || {})._id === L, docs: docsNow() === B0, draft: JSON.stringify(S.draft) === D0, tab: S.tab, n: done().length, card: !!Store.get('card-' + L), notes: (liveWorkout() || {}).notes, diff: (() => { const b = JSON.parse(B0), d = JSON.parse(docsNow()); return [...new Set([...Object.keys(b), ...Object.keys(d)])].filter(k => JSON.stringify(b[k]) !== JSON.stringify(d[k])).map(k => k + ' : ' + JSON.stringify(b[k]).slice(0, 160) + ' → ' + JSON.stringify(d[k]).slice(0, 160)); })() })")
      check("« Annuler » : la séance reprend avec ses séries, ses notes et ses chiffres tapés", isinstance(r, dict) and r["live"] and r["draft"] and r["tab"] == "workout" and r["notes"] == "épaule ok", r)
      check("« Annuler » : tout ce que la fin avait changé revient (séances, records, calories, programme, profil, carte)", isinstance(r, dict) and r["docs"] and r["n"] == 1 and not r["card"], r)
      check("un message le dit : « La séance continue »", "La séance continue" in await toast(), await toast()); await shot("14-apres-annuler")
      await click("[data-act=svFinish]"); await click("#sheet [data-act=fsGo]")
      check("Annuler puis Terminer : une seule séance, pas de doublon", await J("[done().length, Store.ids('w-').length, Store.ids('card-').length]") == [2, 2, 1], await J("[done().length, Store.ids('w-').length, Store.ids('card-').length]"))
      await A("document.querySelector('#sheet [data-act=fsGo]') && document.querySelector('#sheet [data-act=fsGo]').click(); ACT.fsGo && ACT.fsGo(); ACT.fsGo && ACT.fsGo()")
      check("toucher deux fois « Terminer » : toujours une seule séance", await J("[done().length, Store.ids('w-').length]") == [2, 2])
      await pg.wait_for_timeout(10600); check("après 10 secondes, « Annuler » n'est plus proposé ; le bilan reste", not await has(".fundo") and await J("S.tab") == "fin" and await J("typeof ACT.finUndo === 'function' && (ACT.finUndo(), done().length)") == 2)

      print("\n===== 3. « Ce qu'il restait » : rien de coché, pas coché = pas compté =====")
      await fresh(); await A(f"window.L = mk({PART}, 44); window.P0 = JSON.stringify(Store.get('program', null))"); await click("[data-act=svFinish]"); await click("#sheet [data-act=fsGo]"); await click(".frest [data-act=frOpen]")
      L = await J("[...document.querySelectorAll('.frest [role=checkbox]')].map(b => [b.dataset.v, b.getAttribute('aria-checked'), b.textContent.replace(/\\s+/g, ' ').trim()])")
      check("une ligne par chose, toutes les cases vides", isinstance(L, list) and len(L) == 4 and all(x[1] == "false" for x in L), L)
      check("séries manquantes : « 2 séries de …, je les ai faites » ; exercice pas commencé : « garder pour la prochaine fois »", isinstance(L, list) and len(L) == 4 and L[0][0].startswith("done:") and "2 séries de" in L[0][2] and "Je les ai faites" in L[0][2] and all(x[0].startswith("keep:") and "Garder pour la prochaine fois" in x[2] for x in L[1:]), L); await shot("05-ce-qu-il-restait-vide")
      check("rien de coché : 7 séries, rien à rattraper, programme inchangé", await J("[done()[0].ex.reduce((a, e) => a + e.sets.length, 0), !!done()[0].carryOut, JSON.stringify(Store.get('program', null)) === P0]") == [7, False, True])
      e0 = await J("done()[0].end"); await click(".frest [data-v^='done:']")
      check("« je les ai faites » cochée : les 2 séries sont comptées, avec les valeurs de la série d'avant", await J("[done()[0].ex[2].sets.length, done()[0].ex[2].sets[2].w, done()[0].ex[2].sets[2].r, done().length, done()[0].end]") == [3, 22.5, 10, 2, e0], await J("[done()[0].ex[2], done().length, done()[0].end]"))
      check("la carte suit : 9 séries", "9 séries" in (await card()), await card())
      await click(".frest [data-v^='done:']"); check("décochée : elles ne sont plus comptées", await J("[done()[0].ex[2].sets.length, done().length]") == [1, 2])
      k3 = await J("program().Bras.ex[3]"); await click(f".frest [data-v='keep:{k3}']")
      check("« garder pour la prochaine fois » cochée : cet exercice seulement est gardé, avec ses 3 séries (lot 4 : proposé dès le lendemain)", await J("[(done()[0].kept || {}).ex, !!done()[0].carryOut]") == [[{"id": k3, "n": 3}], False], await J("[done()[0].kept, done()[0].carryOut]")); await shot("06-ce-qu-il-restait-coche")
      await click(f".frest [data-v='keep:{k3}']"); check("décochée : plus rien à rattraper", not await J("done()[0].carryOut || done()[0].kept"))
      await click("[data-act=finEnd]"); await A("ACT.startW({ dataset: { v: 'Bras' } })"); check("la séance suivante ne rattrape rien (rien n'était coché)", not await J("liveWorkout().extra && Object.keys(liveWorkout().extra).length"), await J("liveWorkout().extra"))
      # un changement du jour : un exercice ajouté
      await fresh(); await A(f"window.L = mk({FULL}, 44); const w = clone(Store.get(L)); w.ex.push({{ id: 'bench_press', sets: [st(Date.now() - 6e4, 60, 8), st(Date.now() - 3e4, 60, 8)] }}); Store.set(L, w); render()"); await click("[data-act=svFinish]", 300)
      check("tout coché mais un exercice ajouté : pas de fenêtre, le bilan", await J("[!!S.sheet, S.tab]") == [False, "fin"]); await click(".frest [data-act=frOpen]")
      L = await J("[...document.querySelectorAll('.frest [role=checkbox]')].map(b => [b.dataset.v, b.getAttribute('aria-checked'), b.textContent.replace(/\\s+/g, ' ').trim()])")
      check("le changement du jour est proposé, case vide", isinstance(L, list) and len(L) == 1 and L[0][1] == "false" and "ajouté" in L[0][2] and "Garder pour les prochaines fois" in L[0][2], L)
      check("pas coché : valable aujourd'hui seulement, le programme n'a pas l'exercice", "bench_press" not in await J("program().Bras.ex"))
      await click(".frest [role=checkbox]"); check("coché : le programme le garde", "bench_press" in await J("program().Bras.ex") and await J("done().length") == 2, await J("program().Bras.ex"))
      await click(".frest [role=checkbox]"); check("décoché : le programme revient comme avant", "bench_press" not in await J("program().Bras.ex") and await J("done()[0].ex.length") == 7)

      print("\n===== 4. « Déjà fini ? » : tout au début, à la place de l'autre fenêtre =====")
      await fresh(); await A("window.L = mk([1,0,0,0,0,0], 20)"); await click("[data-act=svFinish]"); s = await sheet()
      check("une seule série : « Déjà fini ? », pas « On s'arrête là ? »", "Déjà fini ?" in s and "On s'arrête là" not in s, s)
      check("« Continuer la séance » ressort, puis Terminer quand même, puis Effacer", await J("[...document.querySelectorAll('#sheet .fsq button')].map(b => b.textContent.trim() + (b.classList.contains('fsmain') ? '*' : ''))") == ["Continuer la séance*", "Terminer quand même", "Effacer"] and "Tu as commencé il y a 20 minutes." in s, s); await shot("08-deja-fini")
      await click("#sheet [data-act=fsGo]", 300); check("« Terminer quand même » : le bilan, jamais une deuxième fenêtre", await J("[!!S.sheet, S.tab, done().length]") == [False, "fin", 2], await J("[!!S.sheet, S.tab, done().length]"))
      await fresh(); await A(f"window.L = mk({PART}, 3)"); await click("[data-act=svFinish]"); s = await sheet(); check("moins de 5 minutes : « Déjà fini ? » aussi", "Déjà fini ?" in s and "On s'arrête là" not in s, s)
      await click("#sheet [data-act=fsDrop]", 300); check("« Effacer » : la séance est retirée, sans autre fenêtre", await J("[!!S.sheet, !!liveWorkout(), done().length, S.tab]") == [False, False, 1, "workout"], await J("[!!S.sheet, !!liveWorkout(), done().length, S.tab]"))
      check("« Effacer » se rattrape : un message avec « Annuler »", "effacée" in (await toast()).lower() and await has(".toast [data-act=fsBack]"), await toast())
      await click(".toast [data-act=fsBack]"); check("« Annuler » après « Effacer » : la séance revient avec ses séries", await J("[(liveWorkout() || {})._id === L, (liveWorkout() || { ex: [] }).ex.reduce((a, e) => a + e.sets.length, 0)]") == [True, 7])
      await fresh(); await A(f"window.L = mk({PART}, 6)"); await click("[data-act=svFinish]"); s = await sheet(); check("6 minutes et 7 séries : la fenêtre normale", "On s'arrête là ?" in s, s)

      print("\n===== 5. « Séance oubliée ? » : au retour, à l'heure de la dernière série =====")
      await fresh(); await A(f"window.L = mk({PART}, 240, null, 185); window.LAST = sxLastSet(Store.get(L)); foCheck()"); await pg.wait_for_timeout(200); s = await sheet()
      hm = await J("new Date(LAST).getHours() + ' h ' + String(new Date(LAST).getMinutes()).padStart(2, '0')")
      check("3 h sans série : « Séance oubliée ? », « Terminer à " + str(hm) + " »", "Séance oubliée ?" in s and f"Terminer à {hm}" in s and "Changer l'heure" in s and "Je m'entraîne encore" in s, s); await shot("10-seance-oubliee")
      await click("#sheet [data-act=foStill]"); await A("foCheck()"); await pg.wait_for_timeout(150)
      check("« Je m'entraîne encore » : la séance continue, la question ne revient pas", await J("[!!S.sheet, !!liveWorkout()]") == [False, True])
      await fresh(); await A(f"window.L = mk({PART}, 240, null, 185); window.LAST = sxLastSet(Store.get(L)); foCheck()"); await pg.wait_for_timeout(150); await click("#sheet [data-act=foEnd]", 300)
      check("« Terminer à … » : la séance finit à l'heure de la dernière série, puis le bilan", await J("[Store.get(L).end === LAST, Store.get(L).live, S.tab, !!S.sheet]") == [True, False, "fin", False], await J("[Store.get(L).end, LAST, S.tab]"))
      check("la durée s'arrête là aussi (55 minutes, pas 4 heures)", "55 minutes" in (await card()), await card())
      await fresh(); await A(f"window.L = mk({PART}, 240, null, 185); window.LAST = sxLastSet(Store.get(L)); foCheck()"); await pg.wait_for_timeout(150); await click("#sheet [data-act=foTime]")
      check("« Changer l'heure » : dans la même fenêtre, une heure à régler", await has("#sheet #foAt") and await has("#sheet [data-act=foSet]") and "Séance oubliée ?" in await sheet(), await sheet())
      want = await J("(() => { const d = new Date(LAST + 20 * 6e4); d.setSeconds(0, 0); window.WANT = d.getTime(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); })()")
      
      try: await pg.fill("#foAt", want)
      except Exception as e: check("régler l'heure", False, str(e)[:120])
      await click("#sheet [data-act=foSet]", 300); check("l'heure choisie devient la fin de la séance", await J("[Store.get(L).end === WANT, Store.get(L).live, S.tab]") == [True, False, "fin"], await J("[Store.get(L).end, WANT]"))
      await fresh(); await A(f"window.L = mk({PART}, 170, null, 120); foCheck()"); await pg.wait_for_timeout(150); check("moins de 3 h : pas de question", not await J("!!S.sheet"))
      await fresh(); await A(f"window.L = mk({PART}, 400, null, 310); setProfileKeys({{}}); autoCloseCheck(); render()"); await pg.wait_for_timeout(150)
      check("la fermeture toute seule après 5 h ne change pas", await J("[!!liveWorkout(), !!Store.get(L).auto]") == [False, True] and "fermée toute seule" in await app())

      print("\n===== 6. Kettle voit l'oubli =====")
      await fresh(); await A("window.L = mk([1,0,0,0,0,0], 20); fill(1); fill(2); fill(3); render()"); await pg.wait_for_timeout(150)
      check("rien tant qu'on reste sur l'exercice", not await has(".koubli"))
      await click("[data-act=svOk][data-i='1'][data-r='0']", 750); t = (await pg.inner_text(".koubli")).replace("\u00a0", " ") if await has(".koubli") else ""
      check("on passe à l'exercice suivant avec des séries vides : « Séries 2 et 3 faites ? » et « Cocher »", await has(".koubli") and "Séries 2 et 3 faites ?" in t and await has(".koubli [data-act=koOk]"), t[-300:]); await shot("07-kettle-voit-l-oubli")
      await click(".koubli [data-act=koOk]", 300); check("« Cocher » : les deux séries sont notées avec les valeurs affichées, le message part", await J("[liveWorkout().ex[0].sets.length, liveWorkout().ex[0].sets[2].w, liveWorkout().ex[0].sets[2].r]") == [3, 22.5, 10] and not await has(".koubli"), await J("liveWorkout().ex[0].sets"))
      await click("[data-act=svOk][data-i='2'][data-r='0']", 750); t = (await pg.inner_text(".koubli")).replace("\u00a0", " ") if await has(".koubli") else ""; check("exercice suivant : il le voit pour celui qu'on vient de quitter", await has(".koubli") and "Séries 2 et 3 faites ?" in t, t[-300:])
      await A("koHide()"); await click("[data-act=svOk][data-i='3'][data-r='0']", 750); check("une fois par exercice : il ne redemande pas pour celui déjà demandé", not await J("[...document.querySelectorAll('.koubli')].some(e => e.dataset.i === '1')"))

      print("\n===== 7. « Terminé » ramène à l'accueil, avec « Corriger » pour le reste de la journée =====")
      await fresh(); await A(f"window.L = mk({FULL}, 44)"); await click("[data-act=svFinish]", 300); await click("[data-act=finEnd]", 300); t = await app()
      check("« Terminé » : l'accueil", await J("S.tab") == "home", await J("S.tab"))
      check("carte « Bras, c'est fait ! » avec séries, durée, « Corriger » et une croix", await has(".cfait") and "Bras, c'est fait !" in t and "18 séries, 44 min" in t and await has(".cfait [data-act=cfFix]") and await has(".cfait [data-act=cfClose]"), t[:500]); await shot("11-corriger-sur-l-accueil")
      await click(".cfait [data-act=cfFix]", 300); check("« Corriger » ouvre la séance pour la modifier", await J("!!(S.mf && S.mf.id === L)"), await J("[S.tab, S.mf && S.mf.id]"))
      await A("S.mf = null; S.sheet = null; S.tab = 'home'; render()"); await click(".cfait [data-act=cfClose]"); await A("render()"); check("la croix : la carte part et ne revient pas", not await has(".cfait"))
      await pg.reload(); await pg.wait_for_timeout(500); await A("S.tab = 'home'; render()"); check("après avoir quitté l'appli : toujours partie", not await has(".cfait"))
      await fresh(); await A("S.tab = 'home'; render()"); check("une séance d'un autre jour : pas de carte", not await has(".cfait"))

      print("\n===== 8. Partager ouvre le partage du téléphone =====")
      await fresh(); await A(f"window.L = mk({FULL}, 44)"); await click("[data-act=svFinish]", 600); await click("[data-act=finShare]", 900)
      check("un seul toucher : l'image part au partage du téléphone, sans page entre les deux", await J("[SHARED.length, S.tab, SHARED[0] && SHARED[0].t]") == [1, "fin", "image/png"], await J("[SHARED, S.tab]"))
      check("« Annuler » a disparu dès qu'on a touché Partager", not await has(".fundo"))




      print("\n===== 9. vieilles séances, données hors ligne, séance passée =====")
      await fresh(); await A("""const t = Date.now() - 400 * 864e5; Store.set('w-' + t, { name: 'Bras', start: t, live: false, ex: [{ id: 'bench_press', sets: [{ w: 60, r: 8 }] }] });
        Store.set('w-' + (t + 864e5), { name: 'Vieille', start: t + 864e5, end: t + 864e5 + 36e5, live: false, auto: t, autoEx: [], ex: [] }); Store.set('card-w-' + t, { k: 'avis', t: 'a', at: 1 });
        window.L = mk(""" + FULL + """, 44)""")
      await click("[data-act=svFinish]", 300); check("avec de vieilles séances (sans heure de fin, sans heure de série, ancienne carte) : le bilan s'affiche", await J("S.tab") == "fin" and await has(".finta") and not errs, errs)
      await click("[data-act=finEnd]", 300); check("et l'accueil aussi", await J("S.tab") == "home" and await has(".cfait") and not errs, errs)
      await fresh(); await ctx.set_offline(True); await A(f"window.L = mk({PART}, 44)"); await click("[data-act=svFinish]"); await click("#sheet [data-act=fsGo]", 300)
      check("sans réseau : la séance est enregistrée sur l'appareil et le bilan s'affiche", await J("[disk(L).live, disk(L).sets, S.tab]") == [False, 7, "fin"] and not errs, errs); await ctx.set_offline(False)
      await fresh(); await A(f"window.L = mk({PART}, 44, {{ past: true }})"); await click("[data-act=svFinish]"); await click("#sheet [data-act=fsGo]", 300)
      check("séance d'un jour passé notée après coup : enregistrée, pas de bilan imposé (comme avant)", await J("[done().length, S.tab !== 'fin', !!S.sheet]") == [2, True, False], await J("[done().length, S.tab, !!S.sheet]"))
      await fresh(); await A("ACT.startW({ dataset: { v: 'Séance libre' } }); closeSheet(); S.tab = 'workout'; render()"); await A("const w = clone(liveWorkout()); w.start -= 30 * 6e4; w.ex = [{ id: 'bench_press', sets: [st(Date.now() - 9e5, 60, 8), st(Date.now() - 6e5, 60, 8)] }]; Store.set(w._id, w); closeSheet(); render()")
      await click("[data-act=svFinish]", 300); check("séance libre : pas de fenêtre, pas de « Ce qu'il restait », le bilan", await J("[!!S.sheet, S.tab]") == [False, "fin"] and not await has(".frest"), await J("[!!S.sheet, S.tab]"))

      print("\n===== 9 bis. le pont de l'appli iPhone / Android (mêmes règles, écrans de l'appli) =====")
      await fresh(); await pg.evaluate("window.MUSCU_EXPO = true"); await A(f"window.L = mk({PART}, 44)"); n0 = await J("done().length"); D0 = await J("JSON.stringify([Store.get(L), S.draft, profile(), program()])")
      check("fsAsk : il reste des exercices → « On s'arrête là ? », 4 exercices", (await J("FSX.ask()") or {}).get("k") == "left" and (await J("FSX.ask()"))["n"] == 4, await J("FSX.ask()"))
      r = await J("FSX.go()")
      check("fsGo : enregistrée tout de suite, sur l'appareil, sans ouvrir la page web de fin", isinstance(r, dict) and r.get("ok") and r.get("id") == await J("L") and await J("[done().length, disk(L).live, S.tab !== 'fin']") == [n0 + 1, False, True], r)
      check("les lignes de « Ce qu'il restait » portent la photo de l'exercice (l'app ne montrait qu'une image d'attente)", await J("FSX.state().lines.filter(l => l.id && exImgOf(l.id)).length > 0 && FSX.state().lines.every(l => !l.id || !exImgOf(l.id) || l.img === exImg(exImgOf(l.id), 0))"), [l.get("img") for l in r["lines"]])
      check("fsGo : « Annuler » 10 secondes, et les lignes de « Ce qu'il restait », aucune cochée", isinstance(r, dict) and 8000 < r["undoMs"] <= 10000 and len(r["lines"]) >= 2 and not any(l["on"] for l in r["lines"]), r)
      k = next((l["key"] for l in r["lines"] if l["k"] == "done"), ""); r2 = await J(f"FSX.tog({json.dumps(k)})")
      check("fsTog : « je les ai faites » compte les séries, toujours une seule séance, même fin", isinstance(r2, dict) and any(l["on"] for l in r2["lines"]) and await J("[done().length, disk(L).sets]") == [n0 + 1, 9] and await J("Store.get(L).end === S.fin.end"), [r2, await J("disk(L)")])
      await J(f"FSX.tog({json.dumps(k)})"); check("fsTog, décochée : retour à 7 séries", await J("disk(L).sets") == 7)
      await A("Store.set('card-' + L, { k: 'couv', at: Date.now() })") # la carte rangée par l'appli après la fin
      check("fsUndo : la séance reprend, tout est remis, la carte repart", await J("FSX.undo()") is True and await J("[done().length, !!liveWorkout() && liveWorkout()._id === L, !!Store.get('card-' + L)]") == [n0, True, False] and await J("JSON.stringify([Store.get(L), S.draft, profile(), program()])") == D0, await J("[done().length, !!liveWorkout()]"))
      await J("FSX.go()"); check("Annuler puis Terminer : une seule séance ; après « Partager » ou « Terminé », plus d'« Annuler »", await J("done().length") == n0 + 1 and await J("FSX.lock() && FSX.undo()") is False and await J("FSX.state().undoMs") == 0 and await J("FSX.close() && FSX.state()") is None)
      await fresh(); await pg.evaluate("window.MUSCU_EXPO = true"); await A("window.L = mk([1, 0, 0, 0, 0, 0], 2)"); n0 = await J("done().length")
      check("fsAsk tout au début : « Déjà fini ? » seulement", (await J("FSX.ask()") or {}).get("k") == "early", await J("FSX.ask()"))
      check("fsDrop puis fsBack : effacée, puis revenue comme elle était", await J("FSX.drop() && !liveWorkout() && !Store.get(L)") is True and await J("FSX.back() && liveWorkout()._id === L && liveWorkout().ex[0].sets.length") == 1 and await J("done().length") == n0)
      await fresh(); await pg.evaluate("window.MUSCU_EXPO = true"); await A(f"window.L = mk({PART}, 300, {{}}, 200)"); f = await J("FSX.forgot()")
      check("fsForgot : 3 h sans série → l'heure de la dernière série ; fsGo à cette heure", isinstance(f, dict) and abs(f["t"] - await J("sxLastSet(liveWorkout())")) < 1000 and (await J(f"FSX.go({f['t'] if isinstance(f, dict) else 0})") or {}).get("ok") and await J("Store.get(L).end") == f["t"], f)
      await fresh(); await pg.evaluate("window.MUSCU_EXPO = true"); await A("window.L = mk([1, 0, 0, 0, 0, 0], 30)")
      check("fsForgot : séance récente → rien ; fsStill ne casse rien", await J("FSX.forgot()") is None and await J("FSX.still()") is True)
      m = await J("FSX.miss(0)"); check("fsMiss : séries 2 et 3 de l'exercice d'avant ; fsTick les coche avec leurs valeurs", isinstance(m, dict) and m["nums"] == [2, 3] and await J(f"FSX.tick(0, {json.dumps(m['id'] if isinstance(m, dict) else '')}) && liveWorkout().ex[0].sets.length") == 3 and await J("FSX.miss(0)") is None, m)
      await fresh(); await pg.evaluate("window.MUSCU_EXPO = true"); await A(f"window.L = mk({FULL}, 44)")
      check("tout est coché : fsAsk ne demande rien, allDone donne 18 séries sur 18", (await J("FSX.ask()") or {}).get("k") == "go" and await J("FSX.allDone()") == {"n": 18, "p": 18}, await J("[FSX.ask(), FSX.allDone()]"))
      await pg.evaluate("window.MUSCU_EXPO = false")

      print("\n===== 9 ter. un chiffre énorme n'est jamais noté sans « C'est bon ? » (décision du 18/12) =====")
      huge = "updW(o => { o.ex[%d].pend = [0, 1].map(() => ({ k: 'n', w: 9999, r: 10, rir: null })); o.pendV = 2; }); render()"
      topw = "Math.max(0, ...done().flatMap(w => w.ex.flatMap(e => e.sets.map(s => +s.w || 0))))"; big_card = lambda c: "9 999" in c.replace("\u202f", " ").replace("\u00a0", " ") or "9999" in c
      await fresh(); await A("window.L = mk([1,0,0,0,0,0], 20); fill(1)"); await A(huge % 0); await click("[data-act=svOk][data-i='1'][data-r='0']", 750); await click(".koubli [data-act=koOk]", 300); s = await sheet()
      check("« Cocher » avec 9 999 kg : « C'est bon ? », rien n'est noté", "C'est bon ?" in s and "beaucoup plus que d'habitude" in s and await J("liveWorkout().ex[0].sets.length") == 1, s); await shot("16-cocher-chiffre-enorme")
      await click("#sheet [data-act=fsBigNo]", 300); check("« Corriger » : toujours rien de noté, la case à reprendre s'ouvre", await J("[liveWorkout().ex[0].sets.length, !!S.sheet, !!(S.sv && S.sv.focus) || !!document.querySelector('.svpad')]") == [1, False, True], await J("[liveWorkout().ex[0].sets.length, !!S.sheet]"))
      await fresh(); await A("window.L = mk([1,0,0,0,0,0], 20); fill(1)"); await A(huge % 0); await click("[data-act=svOk][data-i='1'][data-r='0']", 750); await click(".koubli [data-act=koOk]", 300); await click("#sheet [data-act=fsBigOk]", 300)
      check("« Oui, c'est bon » : les deux séries sont notées, une seule question", await J("[liveWorkout().ex[0].sets.map(s => s.w), !!S.sheet]") == [[22.5, 9999, 9999], False], await J("liveWorkout().ex[0].sets"))
      await fresh(); await A(f"window.L = mk({PART}, 44)"); await A(huge % 2); await click("[data-act=svFinish]"); await click("#sheet [data-act=fsGo]", 400); c = await card()
      check("« Terminer » avec 9 999 kg écrits mais pas cochés : ni dans la séance, ni record, ni sur la carte", await J("[Store.get(L).live, " + topw + "]") == [False, 22.5] and not big_card(c), [await J(topw), c])
      await click(".frest [data-act=frOpen]"); await click(".frest [data-v^='done:']", 300); s = await sheet()
      check("« Je les ai faites » avec 9 999 kg : « C'est bon ? », la case reste vide", "C'est bon ?" in s and await J(topw) == 22.5 and await J("document.querySelector(\".frest [data-v^='done:']\").getAttribute('aria-checked')") == "false", s); await shot("17-je-les-ai-faites-chiffre-enorme")
      await click("#sheet [data-act=fsBigNo]", 300); check("« Annuler » : rien n'a changé", await J("[!!S.sheet, disk(L).sets, " + topw + "]") == [False, 7, 22.5])
      await click(".frest [data-v^='done:']", 300); await click("#sheet [data-act=fsBigOk]", 300); check("« Oui, c'est bon » : comptées", await J("[disk(L).sets, " + topw + ", done().length]") == [9, 9999, 2])
      await click(".frest [data-v^='done:']", 300); check("décochée : sans question, et elles repartent", await J("[!!S.sheet, disk(L).sets, " + topw + "]") == [False, 7, 22.5])
      await fresh(); await A("window.L = mk([1,0,0,0,0,0], 2)"); await A(huge % 0); await click("[data-act=svFinish]"); await click("#sheet [data-act=fsGo]", 400); c = await card()
      check("« Déjà fini ? », Terminer quand même : 9 999 kg nulle part", await J("[disk(L).sets, " + topw + "]") == [1, 22.5] and not big_card(c), c)
      await fresh(); await A(f"window.L = mk({PART}, 300, {{}}, 200)"); await A(huge % 2); await A("const z = clone(liveWorkout()); delete z.touch; Store.set(L, z); foCheck()"); await click("#sheet [data-act=foEnd]", 400); c = await card()
      check("« Séance oubliée ? », Terminer à … : 9 999 kg nulle part", await J("[disk(L).sets, " + topw + "]") == [7, 22.5] and not big_card(c), c)
      await fresh(); await pg.evaluate("window.MUSCU_EXPO = true"); await A("window.L = mk([1,0,0,0,0,0], 20)"); await A(huge % 0); m = await J("FSX.tick(0, liveWorkout().ex[0].id)")
      check("appli, « Cocher » : la question revient à l'appli, rien n'est noté avant le oui", isinstance(m, dict) and m["big"]["a"]["v"] == 9999 and await J("liveWorkout().ex[0].sets.length") == 1 and await J("FSX.tick(0, liveWorkout().ex[0].id, true)") is True and await J("liveWorkout().ex[0].sets.length") == 3, m)
      await fresh(); await pg.evaluate("window.MUSCU_EXPO = true"); await A(f"window.L = mk({PART}, 44)"); await A(huge % 2); r = await J("FSX.go()"); k = next((l["key"] for l in r["lines"] if l["k"] == "done"), "") if isinstance(r, dict) else ""
      check("appli, « Terminer » : 9 999 kg nulle part", await J("[disk(L).sets, " + topw + "]") == [7, 22.5], r); r = await J(f"FSX.tog({json.dumps(k)})")
      check("appli, « Je les ai faites » : la question d'abord, la case reste vide", isinstance(r, dict) and r.get("big", {}).get("a", {}).get("v") == 9999 and not any(l["on"] for l in r["lines"]) and await J("disk(L).sets") == 7, r)
      r = await J(f"FSX.tog({json.dumps(k)}, true)"); check("appli, après le oui : comptées", isinstance(r, dict) and "big" not in r and await J("disk(L).sets") == 9, r)
      await pg.evaluate("window.MUSCU_EXPO = false")

      print("\n===== 9 quater. une séance terminée ne se perd jamais ; un exercice remplacé garde ses séries =====")
      await fresh(); await A(f"window.L = mk({PART}, 44)"); L0 = await J("L"); await click("[data-act=svFinish]"); await click("#sheet [data-act=fsGo]", 300); on = await has(".fundo")
      await pg.reload(); await pg.wait_for_timeout(700); check("appli fermée pendant les 10 secondes d'« Annuler » : la séance reste, terminée, avec ses 7 séries", on and await J(f"(() => {{ const w = Store.get('{L0}'); return [w.live, w.ex.reduce((a, e) => a + e.sets.length, 0), !!liveWorkout(), workouts().filter(x => !x.live).length]; }})()") == [False, 7, False, 2])
      await fresh(); await A(f"window.L = mk({PART}, 44)"); L0 = await J("L"); await click("[data-act=svFinish]"); await click("#sheet [data-act=fsGo]", 60); await ctx.set_offline(True); await pg.wait_for_timeout(300); await click("[data-act=finEnd]", 300)
      ok1 = await J("[disk(L).live, disk(L).sets, S.tab]"); await ctx.set_offline(False); await pg.reload(); await pg.wait_for_timeout(700)
      check("réseau coupé juste après « Terminer » : la séance est là, et encore là après réouverture", ok1 == [False, 7, "home"] and await J(f"Store.get('{L0}').ex.reduce((a, e) => a + e.sets.length, 0)") == 7, ok1)
      await fresh(); await A(f"window.L1 = mk({FULL}, 200, null, 150)"); await click("[data-act=svFinish]", 300); await click("[data-act=finEnd]", 200); await A(f"window.L = mk({PART}, 44)"); await click("[data-act=svFinish]"); await click("#sheet [data-act=fsGo]", 300); await click(".fundo [data-act=finUndo]", 300)
      check("deux séances le même jour : « Annuler » sur la 2e ne touche pas la 1re", await J("[disk(L1).live, disk(L1).sets, !!liveWorkout() && liveWorkout()._id === L, done().length]") == [False, 18, True, 2])
      await click("[data-act=svFinish]"); await click("#sheet [data-act=fsGo]", 300); check("puis « Terminer » à nouveau : les deux sont gardées, chacune avec ses séries", await J("[disk(L1).sets, disk(L).sets, disk(L).live, done().length]") == [18, 7, False, 3])
      await fresh(); await A(f"window.L = mk({PART}, 1800, {{}}, 1740)"); L0 = await J("L"); await pg.reload(); await pg.wait_for_timeout(2200)
      check("séance oubliée depuis plus d'un jour : fermée toute seule à sa dernière série, ses 7 séries gardées", await J(f"(() => {{ const w = Store.get('{L0}'); return [!!w.live, w.ex.reduce((a, e) => a + e.sets.length, 0), Math.round((w.end - w.start) / 6e4)]; }})()") == [False, 7, 60], await J(f"(() => {{ const w = Store.get('{L0}'); return w && [w.live, w.end - w.start]; }})()"))
      await fresh(); await A("window.L = mk([3,2,0,0,0,0], 44); window.OLDEX = liveWorkout().ex[1].id; takeAlt(1, 'bench_press'); updW(o => { o.ex[2].sets.push(st(Date.now() - 6e4, 60, 8)); }); render()"); await click("[data-act=svFinish]"); await click("#sheet [data-act=fsGo]", 400)
      check("exercice remplacé après 2 séries : elles restent sur l'ancien, la nouvelle sur le remplaçant", await J("(() => { const e = Store.get(L).ex; return [e[1].id === OLDEX, e[1].sets.length, e[1].swapped, e[2].id, e[2].sets.length]; })()") == [True, 2, True, "bench_press", 1], await J("Store.get(L).ex.slice(0, 3)"))
      check("et dans l'historique (donc les records) de chacun", await J("[exerciseHistory(OLDEX)[0].sets.map(s => s.w), exerciseHistory('bench_press')[0].sets.map(s => s.w)]") == [[22.5, 22.5], [60]], await J("exerciseHistory(OLDEX).slice(0, 1)"))
      check("la carte compte toutes les séries", "6 séries" in await card(), await card()); await click(".frest [data-act=frOpen]"); L = await J("S.fin.lines.map(l => [l.k, l.id, l.t])"); OLDX = await J("OLDEX")
      check("« Ce qu'il restait » : rien sur l'ancien exercice, « … remplacé par … » à garder ou non pour les prochaines fois", isinstance(L, list) and OLDX not in [l[1] for l in L if l[0] in ("done", "keep")] and any(l[0] == "ch" and "remplacé par" in l[2] for l in L), L)
      check("pas coché : juste aujourd'hui", await J("program().Bras.ex[1] === OLDEX")); n = next((k for k, l in enumerate(L) if "remplacé par" in l[2]), 0) if isinstance(L, list) else 0; await pg.locator(".frest [role=checkbox]").nth(n).click(); await pg.wait_for_timeout(300)
      check("coché : pour toujours, le programme prend le remplaçant et la séance ne bouge pas", await J("[program().Bras.ex[1], disk(L).sets, done().length]") == ["bench_press", 6, 2], await J("program().Bras.ex"))

      print("\n===== 9 quinquies. les textes de la carte restent dans la carte, plus aucun rond (31/12) =====")
      COUV = """(() => { const R = [...document.querySelectorAll('.fincard button, .fincard label')].map(x => x.getBoundingClientRect()), C = document.querySelector('.fincard>svg').getBoundingClientRect();
        const T = [...document.querySelectorAll('.fincard>svg text')].map(x => [x.textContent, x.getBoundingClientRect()]).filter(x => x[1].width);
        return { sous: T.filter(([, t]) => R.some(r => t.left < r.right && t.right > r.left && t.top < r.bottom && t.bottom > r.top)).map(x => x[0]), dehors: T.filter(([, t]) => t.right > C.right + 1).map(x => x[0]), petit: Math.round(Math.min(...T.map(x => x[1].height))), textes: T.map(x => x[0]) }; })()"""
      LONG = "Object.keys(EX_DB).filter(i => mtOf(i) === 'wr').sort((a, b) => getEx(b).name.length - getEx(a).name.length)"
      for (w, h) in ((390, 844), (320, 568), (430, 932)):
        await pg.set_viewport_size({"width": w, "height": h}); bad, noms = [], []
        for k in (0, 1, 7, 15):
          await fresh(); nm = await J(f"getEx({LONG}[{k}]).name"); noms.append(nm)
          await A(f"const id = {LONG}[{k}], t = Date.now() - 20 * 864e5; Store.set('w-' + t, {{ name: 'Bras', start: t, end: t + 36e5, live: false, warm: {{}}, notes: '', ex: [{{ id, sets: [st(t + 6e4, 20, 8)] }}] }}); window.L = mk([3,3,1,0,0,0], 44); updW(o => {{ o.ex = [{{ id, sets: [st(Date.now() - 6e4, 32.5, 8), st(Date.now() - 3e4, 32.5, 8)] }}]; }}); ACT.fsGo(); ACT.finNext()"); await pg.wait_for_timeout(250)
          r = await J(COUV); bad += [(nm, r)] if not isinstance(r, dict) or r["sous"] or r["dehors"] else []
        check(f"{w} points : aucun texte ne dépasse, même avec les noms les plus longs", not bad, [bad[:2], noms])
        if w == 390: await shot("18-nom-long")
        await A("S.fin.undo = Date.now() + 9000; render()"); await pg.wait_for_timeout(250); r = await J("(() => { const u = document.querySelector('.fundo'), c = document.querySelector('.fincard'); if (!u) return 'pas de barre'; scrollTo(0, 0); const a = u.getBoundingClientRect(), b = [c, ...c.querySelectorAll('button, label')].map(x => x.getBoundingClientRect()); return [Math.round(a.top), Math.round(Math.max(...b.map(x => x.bottom)))]; })()")
        check(f"{w} points : « Annuler » ne cache ni la carte ni ses boutons", isinstance(r, list) and r[1] <= r[0], r)
        if w == 320: await shot("18-annuler-320")
      await pg.set_viewport_size({"width": 390, "height": 844})
      check("l'image partagée garde toute la largeur (pas de boutons dessus)", await J("crDraw(crCouv(crData(S.fin.id), crOpts()), crOpts(), S.fin.id).items.filter(i => i.t === 't').length") > 5)

      print("\n===== 10. petits écrans et contrastes =====")
      await pg.set_viewport_size({"width": 360, "height": 740}); await fresh(); await A(f"window.L = mk({PART}, 44)"); await click("[data-act=svFinish]"); await shot("12-on-s-arrete-la-360"); await click("#sheet [data-act=fsGo]", 300); await click(".frest [data-act=frOpen]"); await shot("05-ce-qu-il-restait-360")
      ov = await J("(() => { const a = document.querySelector('.finbtns').getBoundingClientRect(), b = [...document.querySelectorAll('.finp > *')].pop().getBoundingClientRect(); return [Math.round(a.top), Math.round(b.bottom), document.documentElement.scrollWidth <= innerWidth]; })()")
      check("360 points : rien ne dépasse en largeur", isinstance(ov, list) and ov[2], ov)
      await pg.set_viewport_size({"width": 390, "height": 844})
      check(f"contrastes, largeurs et boutons d'au moins 44 points sur {len(SEEN)} écrans", not LOW, LOW)
      check("aucune erreur JavaScript", not errs, errs)
      await b.close()
  finally:
    srv.terminate()
  print(f"\n{RES['ok']} OK, {len(RES['bad'])} échec(s)" + ("" if not RES["bad"] else " : " + " | ".join(RES["bad"])))
  sys.exit(1 if RES["bad"] else 0)

if __name__ == "__main__": asyncio.run(main())
