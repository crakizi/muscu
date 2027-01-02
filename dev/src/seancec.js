// ===================== BLOC 2 · LIVRAISON C (01/12) : pause, supersets, séries pas cochées, menu ⋯ de la séance =====================
// Décidé avec Vuthy (01/12, maquettes pause B + D et reglages-experts écran 2) ; règles pures : seancerules.js. Chargé après progs.js.
// Données de la séance (rien de supprimé) : pauses [{ a, b }], paused, cut (« Corriger la durée »), askOff (proposition refusée),
// ex[i].ss (superset), extra { exId: n } (séries à rattraper), rir / light (réglages de cette séance), auto / autoSeen (fermeture à 5 h).
// Modèle de séance : ss { exId: lettre }. « Les garder pour la prochaine fois » : carryOut { exId: n } dans la séance terminée
// (jamais dans le document programme : pas de conflit entre appareils ; la séance suivante du même programme les reprend une fois).

// ---------- durée et pause ----------
const wDurMs = (w, now) => sxDurMs(w, now || Date.now());
const fmtDurMin = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`; };
function wPauseNow(since) { const w = liveWorkout(); if (!w || w.paused) return false; updW(o => { const a = Math.min(Date.now(), since || Date.now()); o.pauses = (o.pauses || []).concat([{ a }]); o.paused = a; }); return true; }
function wResume() { const w = liveWorkout(); if (!w || !w.paused) return false; updW(o => { const p = (o.pauses || []).find(x => !x.b); if (p) p.b = Date.now(); delete o.paused; }); return true; }
function wAskOff() { updW(o => { o.askOff = sxActAsk(o); }); }
// « Corriger la durée » : la durée affichée devient « min » minutes (les pauses restent enlevées)
function wSetDur(min) { if (!(min >= 0)) return; updW(o => { const now = Date.now(); o.cut = (now - o.start - sxPausedMs(o, now)) - Math.round(min) * 60000; }); }
// séance oubliée (décision du 29/11, jamais codée avant) : fermée après 5 h sans activité (Profil › Réglages muscu, 0 = jamais),
// durée arrêtée à la dernière série ; la séance en pause aussi (ses séries sont gardées) ; « Annuler » la rouvre.
// identifiant de cet appareil (navigateur / app), pour savoir qui a touché la séance en dernier
function devId() { try { let v = localStorage.getItem("muscu_dev"); if (!v) { v = "d" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); localStorage.setItem("muscu_dev", v); } return v; } catch (e) { return "d0"; } }
const autoCloseH = () => { const v = (profile().autoClose); return v == null ? 5 : +v; };
function autoCloseCheck() {
  const w = liveWorkout(); if (!w) return false;
  const syncOk = Store.loaded && !Store.offline && !Store.syncing && (Store.mode !== "cloud" || (Store.lastSync && Date.now() - Store.lastSync < 5 * 60000));
  if (!syncOk) return false; // jamais avant d'avoir les dernières séries des autres appareils
  if (w.dev && w.dev !== devId()) return false; // touchée en dernier sur un autre appareil : c'est lui qui la fermera (pas d'écrasement)
  const last = sxAutoClose(w, Date.now(), autoCloseH()); if (last == null) return false;
  if (!(w.ex || []).some(e => (e.sets || []).length)) { Store.del(w._id); if (typeof restStop === "function") restStop(); return true; } // sans série : retirée comme « Abandonner »
  const end = w.paused ? Math.min(last, w.paused) : last; // en pause : arrêtée au début de la pause (la pause reste enlevée)
  const nx = cdNx(w), lg = isDeload(); // nx : la charge annoncée pour la prochaine fois (charge.js) ; semaine légère : notée comme par « Terminer » (legere.js), sinon cette séance servirait de repère pour la suite
  updW(o => { if (lg) o.light = true; /* « Séance normale » (false) reste écrit : « Annuler » la rouvre pareille */ delete o.slX; o.live = false; o.end = end; o.auto = Date.now(); o.autoEx = clone(o.ex || []); // la séance telle quelle, pour « Annuler »
    (o.pauses || []).forEach(p => { if (!p.b) p.b = Math.max(p.a, end); }); delete o.paused;
    cdFin(o.ex || [], nx); o.ex = (o.ex || []).filter(e => (e.sets || []).length); o.ex.forEach(e => { delete e.hidden; delete e.ru; /* montée en charge : gardée dans autoEx seulement */ }); sxSettle(o); /* séance d'un jour passé : fin ce jour-là */ });
  if (typeof restStop === "function") restStop(); return true;
}
const autoClosedW = () => workouts().find(w => !w.live && w.auto && !w.autoSeen && Date.now() - w.auto < 48 * 36e5) || null;
function autoReopen(id) {
  const w = Store.get(id); if (!w || w.live) return false; if (liveWorkout()) { toast("Termine d'abord la séance en cours"); return false; }
  const o = clone(w), now = Date.now(); o.live = true; o.touch = now; o.dev = devId();
  if (o.autoEx) { o.ex = o.autoEx; delete o.autoEx; } // mêmes exercices qu'avant (sans série, retirés compris)
  if (o.end) o.pauses = (o.pauses || []).concat([{ a: o.end, b: now }]); // le temps d'absence n'est pas compté
  delete o.end; delete o.auto; Store.set(id, o); return true;
}
function autoSeen(id) { const w = Store.get(id); if (!w) return; const o = clone(w); o.autoSeen = true; Store.set(id, o); }
setInterval(() => { if (autoCloseCheck()) render(); }, 60000);
Store.on && Store.on(() => { if (!S._acBusy) { S._acBusy = true; try { if (autoCloseCheck()) setTimeout(render, 0); } finally { S._acBusy = false; } } });

// ---------- séries prévues, supersets dans le modèle, séries à rattraper ----------
function sxPlanOf(w) {
  const t = program()[w.name] || {}, inT = id => (t.ex || []).includes(id);
  return id => { const e = (w.ex || []).find(x => x.id === id && !x.swapped), src = inT(id) ? id : e && e.from && inT(e.from) ? e.from : null;
    let n = src ? planSets(t, src) : 0; if (n && isDeload()) n = slSets(n, src);
    if (src && src !== id) n -= (w.ex || []).filter(x => x.swapped && x.id === src).reduce((s, x) => s + (x.sets || []).filter(z => !z.wu).length, 0); // remplacé en cours de route : seulement le reste
    return Math.max(0, n) + ((w.extra && w.extra[id]) || 0); };
}
// les valeurs des séries pas cochées sont celles des lignes affichées (même tableau que l'écran, svRowsOf), jamais le vieux brouillon de la carte :
// il était rempli à l'ouverture et ne suivait ni le conseil de charge, ni la charge du jour (relecture du 31/12)
const uncheckedRows = (w, i) => svL(() => svRowsOf(svEx(w, i)))().filter(r => !r.logged && r.kind !== "w");
const uncheckedSet = (q, t) => Object.assign({ w: q.w, r: q.r, sec: q.sec || undefined, km: q.km || undefined, rir: q.rir ?? null, wu: false, t, filled: true }, q.k ? { k: q.k } : {}, q.rp ? { rp: q.rp.slice() } : {}); // la série à noter
function uncheckedInfo() {
  const w = liveWorkout(); if (!w || w.name === "Séance libre") return null;
  const L = sxUnchecked(w.ex, sxPlanOf(w)); if (!L.length) return null;
  // une série faite passée en dégressive laisse toutes ses lignes à faire : on compte ce qui est affiché
  const RW = L.map(x => uncheckedRows(w, x.i)); L.forEach((x, k) => { x.miss = Math.max(x.miss, RW[k].length); });
  return { n: L.reduce((t, x) => t + x.miss, 0), items: L.map((x, k) => { const mt = mtOf(x.id);
    const good = q => (mt === "time" ? q.sec > 0 : mt === "dist" ? q.km > 0 : q.r > 0 && (mt !== "wr" || q.w > 0));
    const vals = RW[k].map(r => { const q = { w: +r.vals.w || 0, r: +r.vals.r || 0, km: +r.vals.km || 0, sec: +r.vals.sec || 0 };
      if (r.rir != null) q.rir = r.rir; if (r.kind !== "n") q.k = r.kind; if (r.vals.rp) q.rp = r.vals.rp.slice(); q.ok = good(q); return q; }), L1 = vals.filter(q => q.ok), ok = L1.length > 0, f = vals[0] || {};
    // good : valeurs affichées utilisables (jamais « 0 kg × 8 » inventé pour un exercice sans charge connue)
    return Object.assign({}, x, { w: f.w || 0, r: f.r || 0, km: f.km || 0, sec: f.sec || 0, mt, ok, vals, name: getEx(x.id).name, txt: [...new Set(L1.map(q => fmtSet(Object.assign({ wu: false }, q), mt)))].join(" · ") }); }) };
}
// question de fin : un superset ajouté ou retiré compte comme un changement (« Terminer et garder » le met dans le modèle)
(function () {
  const lc0 = liveChanges;
  liveChanges = function () {
    const r = lc0.apply(this, arguments), w = liveWorkout(); if (!w || w.name === "Séance libre") return r;
    const t = program()[w.name]; if (!t) return r;
    // un exercice remplacé garde sa place dans le superset : ce n'est pas un superset « changé » (le remplacement a déjà sa case)
    const sw = Object.assign({}, w.subs || {}); (r ? r.changes : []).forEach(c => { if (c.k === "swap") sw[c.from] = c.id; });
    const tm = {}, T0 = sxTplSS(t); Object.keys(T0).forEach(id => { tm[sw[id] || id] = T0[id]; });
    const live = sxMap(w.ex), d = sxDiff(tm, live, id => getEx(id).name); if (!d.length) return r;
    const A = sxGroups(tm), B = sxGroups(live), ch = [...B.filter(x => !A.includes(x)).map(g => ({ k: "ss", g, add: true, key: "ss+" + g })), ...A.filter(x => !B.includes(x)).map(g => ({ k: "ss", g, add: false, key: "ss-" + g }))]; // même ordre que sxDiff
    const base = r || { changes: [], tpl: t.ex, next: [...new Set(w.ex.filter(e => !e.hidden && !e.dropped && !e.swapped).map(e => e.id))], lines: [] };
    return Object.assign({}, base, { changes: base.changes.concat(ch), lines: (base.lines || []).concat(d.map((l, i) => Object.assign({ key: ch[i].key }, l))), ss: live, ssTpl: tm });
  };
  const fl0 = finishLive;
  // opt (séries pas cochées) : "done" = les marquer faites avec les valeurs affichées, "rm" = les retirer, "keep" = pour la prochaine fois
  finishLive = function (keep, opt) {
    const w = liveWorkout(); if (!w) return fl0.apply(this, arguments); if (Array.isArray(keep) && !keep.length) keep = false; // aucune case cochée
    const U = uncheckedInfo();
    if (U && opt === "done") updW(o => U.items.forEach(x => { const e = o.ex[x.i]; if (!e || !x.ok) return; /* sans valeur affichée : pas noté */ x.vals.forEach(q => { if (q.ok) e.sets.push(uncheckedSet(q, Date.now())); }); }));
    // seulement les séries du plan de base manquées (celles reprises de la dernière fois ne s'accumulent pas)
    if (U && opt === "keep") updW(o => { const c = {}; U.items.forEach(x => { const m = x.miss - ((o.extra && o.extra[x.id]) || 0); if (m > 0) c[x.id] = m; }); if (Object.keys(c).length) o.carryOut = c; else delete o.carryOut; });
    const r = keep ? liveChanges() : null, K = keptOf(r, keep), KS = K.filter(c => c.k === "ss");
    if (KS.length) { S._ssKept = true; const doc = clone(Store.get("program", {})); doc.templates = doc.templates || {}; doc.templates[w.name] = Object.assign({}, program()[w.name], { ss: sxKeep(r, K, keptEx(w, r, K)) }); Store.set("program", doc); }
    return fl0.call(this, keep);
  };
  // séance d'un jour passé terminée (web et iPhone : act('finish') et finishLive passent par ici) : sa fin revient ce jour-là (sxSettle)
  const fw0 = ACT.finishW; ACT.finishW = function () { const w0 = liveWorkout(), id = w0 && w0._id; const r = fw0.apply(this, arguments);
    const o = id ? Store.get(id) : null; if (o && !o.live && o.past) { const c = clone(o); if (sxSettle(c)) Store.set(id, c); } return r; };
  // commencer une séance : ses supersets et les séries à rattraper (une seule fois)
  const sw0 = ACT.startW;
  ACT.startW = function (el) {
    const n = el && el.dataset && el.dataset.v, had = !!liveWorkout(); const r = sw0.apply(this, arguments); const w = liveWorkout();
    if (!had && w && w.name === n) {
      const ss = sxTplSS(program()[n] || {}), carry = carryFor(w);
      if (Object.keys(ss).length || carry) updW(o => { o.ex.forEach(e => { if (ss[e.id]) e.ss = ss[e.id]; }); if (carry) o.extra = carry; });
    }
    return r;
  };
  // une NOUVELLE série notée reprend la séance en pause (pas une correction ni une saisie refusée ; iPhone : act('log'))
  const ls0 = ACT.logSet; ACT.logSet = function () { const n = (w => w ? w.ex.reduce((t, e) => t + (e.sets || []).length, 0) : 0)(liveWorkout()); const r = ls0.apply(this, arguments);
    const w = liveWorkout(); if (w && w.paused && w.ex.reduce((t, e) => t + (e.sets || []).length, 0) > n) wResume(); return r; };
  // séance abandonnée : rien à rendre, la dernière séance terminée garde ses séries à rattraper
})();
// séries à rattraper : celles de la DERNIÈRE séance terminée du même programme (« ma version » et anciens noms compris) et de la
// même séance (renommée comprise) ; une séance faite entre-temps les a déjà reprises (rien n'est écrit dans le programme)
function carryFor(w) {
  const id = w.prog || progActiveId(), R = (progDocR().progs || {})[id] || {}, ids = [id].concat(R.alias || []);
  const last = workouts().find(x => !x.live && x._id !== w._id && (x.prog ? ids.includes(x.prog) : id === "mine") && progSesName(R, wSes(x)) === w.name);
  return last && last.carryOut && Object.keys(last.carryOut).length ? clone(last.carryOut) : null;
}
// supersets du programme avec seulement les changements gardés (tous : ceux de la séance) ; un remplaçant pas gardé rend sa place à l'exercice d'origine
function sxKeep(r, K, ex) { // ex : la liste finale du modèle (un ajout pas gardé ne reste pas dans un superset ; jamais un superset d'un seul exercice)
  const S0 = r.changes.filter(c => c.k === "ss"), KS = K.filter(c => c.k === "ss"), back = {}; r.changes.forEach(c => { if (c.k === "swap" && !K.includes(c)) back[c.id] = c.from; });
  let o = r.ss; if (KS.length < S0.length) {
    let G = sxGroups(r.ssTpl).filter(g => !KS.some(c => !c.add && c.g === g)).map(g => g.split("+"));
    KS.filter(c => c.add).forEach(c => { const ids = c.g.split("+"); G = G.map(x => x.filter(id => !ids.includes(id))).filter(x => x.length > 1); G.push(ids); });
    o = {}; G.forEach((g, i) => g.forEach(id => { o[id] = "ABCDEFGHIJ"[i] || "J"; })); }
  const out = {}; Object.keys(o).forEach(id => { out[back[id] || id] = o[id]; }); return sxTplSS({ ex, ss: out });
}
function carryRestore() { return false; } // (ancien report dans le document programme : plus rien à rendre ; gardé pour le pont iPhone)
// repos après une série : seulement après le dernier exercice du superset (sinon on enchaîne)
// superset tour par tour (28/12) : appelée juste AVANT d'enregistrer la série ; le repos part quand le tour est fini, quel que soit l'ordre
function ssSkipRest(w, i, wu) { if (wu) return false; const e = w.ex[i]; if (!e || !e.ss) return false; const tot = typeof svTotalOf === "function" ? svTotalOf(w) : k => sxWorkN(w.ex[k]) + ((w.ex[k].pend || []).filter(p => p.k !== "w").length), t = sxWorkN(e);
  if (sxTourEnd(w.ex, i, tot, t)) return false; const k = sxTourNext(w.ex, i, tot, t); toast(`Superset : enchaîne ${k != null ? getEx(w.ex[k].id).name : "l'exercice suivant"}`); return true; }
function ssLinkLive(i, j) { updW(o => { if (o.ex[i] && o.ex[j]) sxLink(o.ex, i, j); }); }
function ssUnlinkLive(i) { updW(o => { if (o.ex[i]) sxUnlink(o.ex, i); }); }

// ---------- écran de séance (web) ----------
// bandeau en pause, proposition de pause (D), carte en superset ; la durée « 32 min ▾ » ouvre « Mettre en pause / Corriger la durée » (B)
function sxTopHTML(w) {
  if (w.paused) return `<div class="pbanner" data-u="muscu"><div class="grow"><b>❙❙ Séance en pause · <span id="pbMin">${fmtDurMin(Date.now() - w.paused)}</span></b><div class="xs">le chrono de la séance est arrêté · noter une série reprend toute seule</div></div><button data-act="wResume">Reprendre</button></div>`;
  const A = sxPauseAsk(w, Date.now(), 15);
  if (A) return `<div class="card pask"><b>Pas de série depuis ${A.min} min</b><div class="xs mut">On met la séance en pause ?</div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="grow" data-act="wPauseAsk">Pause depuis ${A.min} min</button><button class="sec grow" data-act="wAskNo">Je continue</button></div></div>`;
  return "";
}
(function () {
  const ec0 = exCard;
  exCard = function (w, e, i) {
    const h = ec0.apply(this, arguments); if (!e.ss) return h;
    const k = sxNextInGroup(w.ex, i), last = sxRestAfter(w.ex, i);
    return `<div class="ssw" data-ss="${esc(e.ss)}"><div class="sstag">⛓ Superset ${esc(e.ss)}${k != null ? ` · puis ${esc(getEx(w.ex[k].id).name)}` : last ? " · repos après celui-ci" : ""}</div>${h}</div>`;
  };
  const lv0 = liveView;
  liveView = function (w) {
    let h = lv0.apply(this, arguments);
    // « 32 min ▾ » : la durée devient un bouton (B) ; « ⋯ » à côté de « Modifier » (C4) ; pause / proposition en haut
    h = h.replace(/<span class="mut" id="wTimer">[^<]*<\/span>/, `<button class="ghost wdur" data-act="durMenu" aria-label="Durée : mettre en pause ou corriger"><span id="wTimer">${w.paused ? "en pause" : fmtDurMin(wDurMs(w))}</span> ▾</button>`);
    h = h.replace('<button class="ghost small wedit" data-act="editW">Modifier</button>', '<button class="ghost small wedit" data-act="editW">Modifier</button><button class="ghost small wmore" data-act="wMore" aria-label="Plus d\'options de la séance">⋯</button>');
    // note de séance et « Abandonner » : dans le menu ⋯ (C4) ; « Terminer la séance » reste en bas
    h = h.replace(/<div class="card"><label>Notes de séance<\/label><textarea id="wNotes"[^>]*>[\s\S]*?<\/textarea>\s*<div class="row" style="margin-top:10px"><button class="danger grow" data-act="cancelW">Abandonner<\/button><button class="grow" data-act="finishAsk">Terminer la séance<\/button><\/div><\/div>/,
      () => `${w.notes ? `<div class="card wnote" data-act="wNote"><div class="xs mut">📝 Note de séance</div><div class="sm">${esc(w.notes)}</div></div>` : ""}<button style="width:100%;margin-bottom:12px" data-act="finishAsk">Terminer la séance</button><div class="wend" aria-hidden="true"></div>`); /* espace : la pilule de repos ne cache jamais « Terminer » */
    const top = sxTopHTML(w); if (top) h = h.replace(/(<div class="xs mut" style="margin:-6px 0 8px">🔥)/, m => top + m);
    return h;
  };
  // minuteur de l'en-tête : durée réelle (pauses enlevées) ; la proposition de pause apparaît toute seule après 15 min
  scheduleTimer = function () {
    clearInterval(window._wt);
    window._wt = setInterval(() => { const w = liveWorkout(), el = $("#wTimer"); if (!w || !el) return; el.textContent = w.paused ? "en pause" : S.wMode === "3d" ? fmtDur(wDurMs(w)) : fmtDurMin(wDurMs(w)); /* Salle 3D : avec les secondes */
      const pm = $("#pbMin"); if (pm && w.paused) pm.textContent = fmtDurMin(Date.now() - w.paused);
      if (S.tab === "workout" && S.wMode !== "3d" && !S.sheet && !isEditing() && (!!sxPauseAsk(w, Date.now(), 15) !== !!document.querySelector(".pask") || !!w.paused !== !!document.querySelector(".pbanner"))) render(); }, 1000);
  };
})();
function durSheet() {
  const w = liveWorkout(); if (!w) return `<h2>Pas de séance en cours</h2><button style="width:100%" data-act="closeSheet">OK</button>`;
  if (S.durFix) return `<h2>Corriger la durée</h2><p class="xs mut">Durée actuelle : ${fmtDurMin(wDurMs(w))} (pauses enlevées)</p>
    <div class="row" style="gap:8px;align-items:center"><input id="durMin" type="number" inputmode="numeric" min="0" max="600" value="${Math.round(wDurMs(w) / 60000)}" style="width:110px"><span>min</span></div>
    <div class="row" style="gap:8px;margin-top:12px"><button class="sec grow" data-act="closeSheet">Annuler</button><button class="grow" data-act="durSave">Enregistrer</button></div>`;
  return `<h2>${fmtDurMin(wDurMs(w))}</h2>
    <button class="sec" style="width:100%;margin-bottom:8px" data-act="${w.paused ? "wResume" : "wPause"}">${w.paused ? "▶ Reprendre la séance" : "❙❙ Mettre en pause"}</button>
    <button class="sec" style="width:100%" data-act="durFix">✎ Corriger la durée</button><button class="ghost" style="width:100%;margin-top:6px" data-act="closeSheet">Fermer</button>`;
}
// menu ⋯ (maquette reglages-experts, écran 2) : pause, note, réglages de cette séance, abandonner (rouge, confirmation)
function moreSheet() {
  const w = liveWorkout(); if (!w) return `<h2>Pas de séance en cours</h2><button style="width:100%" data-act="closeSheet">OK</button>`;
  const v = S.wMoreV || "menu", tg = (k, on) => `<button class="ptog ${on ? "on" : ""}" role="switch" aria-checked="${!!on}" data-act="wToday" data-k="${k}"><i></i></button>`;
  if (v === "note") return `<h2>📝 Note de séance</h2><textarea id="wNoteTa" placeholder="sensations, douleurs, machine prise…">${esc(w.notes || "")}</textarea>
    <div class="row" style="gap:8px;margin-top:10px"><button class="sec grow" data-act="closeSheet">Annuler</button><button class="grow" data-act="wNoteSave">Enregistrer</button></div>`;
  if (v === "today") { const rir = w.rirOn != null ? w.rirOn : progAdv().rir, light = w.light != null ? w.light : isDeload();
    return `<h2>Réglages de cette séance</h2><p class="xs mut">Pour aujourd'hui seulement.</p><div class="plist">
      <div class="prow-in"><div class="grow"><div class="b sm">Noter le RIR</div><div class="xs mut">juste aujourd'hui</div></div>${tg("rir", rir)}</div>
      <div class="prow-in"><div class="grow"><div class="b sm">Séance légère</div><div class="xs mut">${slWhat()}, juste aujourd'hui</div></div>${tg("light", light)}</div></div>
      <button style="width:100%;margin-top:12px" data-act="closeSheet">OK</button>`; }
  return `<div class="wmenu"><button data-act="${w.paused ? "wResume" : "wPause"}">${w.paused ? "▶ Reprendre la séance" : "❙❙ Mettre en pause"}</button>
    <button data-act="wMoreGo" data-v="note">📝 Note de séance</button><button data-act="wMoreGo" data-v="today">⚙︎ Réglages de cette séance ›</button>
    <button class="dangertxt" data-act="cancelW">Abandonner la séance</button></div><button class="ghost" style="width:100%;margin-top:6px" data-act="closeSheet">Fermer</button>`;
}
// « Lier en superset » : choisir un exercice déjà dans la séance (pas de recherche)
function ssBtnHTML(i) { const w = liveWorkout(), e = w && w.ex[i]; if (!e) return ""; return e.ss ? `<button class="ghost small" data-act="ssUnlink" data-i="${i}">⛓ Délier</button>` : `<button class="ghost small" data-act="ssAsk" data-i="${i}">⛓ Superset</button>`; }
function ssSheet() {
  const w = liveWorkout(), i = S.ssFrom; if (!w || !w.ex[i]) return `<h2>Pas de séance en cours</h2><button style="width:100%" data-act="closeSheet">OK</button>`;
  const L = w.ex.map((e, j) => [e, j]).filter(([e, j]) => j !== i && !e.hidden && !e.dropped && !e.swapped && !e.done), sel = S.ssSel || (S.ssSel = {}), n = 1 + L.filter(([e, j]) => sel[j]).length;
  const tot = typeof svTotalOf === "function" ? svTotalOf(w) : () => 0, th = (e) => (typeof svThumb === "function" ? `<span class="svth">${svThumb(e.id, exImgOf(e.id))}</span>` : "");
  return `<div class="sssh" data-u="muscu"><h2>Superset avec…</h2><p class="sssub">${n > 3 ? `Le repos se lance après les ${n}.` : n === 3 ? "Le repos se lance après les trois." : "Le repos se lance après les deux."}</p>
    ${L.map(([e, j]) => { const k = tot(j); return `<button class="sspick ${sel[j] ? "on" : ""}" data-act="ssPick" data-v="${j}" role="checkbox" aria-checked="${!!sel[j]}">${th(e)}<span class="grow"><b>${esc(getEx(e.id).name)}</b><span>${k} série${k > 1 ? "s" : ""}</span></span><i aria-hidden="true">${sel[j] ? "✓" : ""}</i></button>`; }).join("") || `<p class="sm mut">Aucun autre exercice dans la séance.</p>`}
    <button class="ssgo" data-act="ssLink" ${n < 2 ? "disabled" : ""}>Relier</button></div>`;
}
// fenêtre « Terminer la séance ? » : + séries pas cochées (dans la même fenêtre, livraison 5)
(function () {
  const fs0 = finishSheet;
  finishSheet = function () {
    const U = uncheckedInfo(); let h = fs0.apply(this, arguments); if (!U) return h;
    const c = S.finOpt || "keep", one = U.items.length === 1 ? U.items[0] : null;
    const opts = [["done", "Les marquer faites", "avec les valeurs affichées"], ["rm", "Les retirer", "la séance garde tes séries faites"], ["keep", "Les garder pour la prochaine fois", "elles s'ajoutent à ta prochaine séance " + seaVu(liveWorkout().name)]];
    const block = `<div class="finbox"><div class="fint">${U.n} série${U.n > 1 ? "s" : ""} pas cochée${U.n > 1 ? "s" : ""}</div>${U.items.map(x => `<div class="finl xs">${esc(x.name)} : ${x.miss}${x.ok ? ` · ${esc(x.txt)}` : " · pas de valeur (non notée si « faites »)"}</div>`).join("")}
      <div class="finopts">${opts.map(([v, l, d]) => `<button class="finopt ${c === v ? "on" : ""}" data-act="finOpt" data-v="${v}" aria-pressed="${c === v}"><b>${l}</b><span class="xs">${esc(d)}</span></button>`).join("")}</div></div>`;
    return h.replace(/(<h2 style="margin:0">Terminer la séance \?<\/h2><div class="xs mut" style="margin-top:2px">[^<]*<\/div>)/, "$1" + block);
  };
})();
Object.assign(ACT, {
  finishAsk: () => { if (liveChanges() || uncheckedInfo()) { S.finOpt = "keep"; S.finOff = {}; openSheet(finishSheet); } else ACT.finishW(); },
  finishKeep: () => { const w = liveWorkout(), K = w ? finKeys() : []; closeSheet(); if (w && finishLive(K, S.finOpt) && K.length) toast(`Séance enregistrée 💪 · prochaines séances ${seaVu(w.name)} mises à jour`); },
  finishOnly: () => { closeSheet(); finishLive(false, S.finOpt); },
  finOpt: el => { S.finOpt = el.dataset.v; renderSheet(); },
  durMenu: () => { S.durFix = false; openSheet(durSheet); },
  durFix: () => { S.durFix = true; renderSheet(); },
  durSave: () => { const v = parseFloat(($("#durMin") || {}).value); if (!(v >= 0)) { toast("Indique la durée en minutes"); return; } wSetDur(v); closeSheet(); toast(`Durée corrigée : ${fmtDurMin(v * 60000)}`); },
  wPause: () => { wPauseNow(); closeSheet(); render(); },
  wResume: () => { wResume(); closeSheet(); render(); },
  wPauseAsk: () => { const w = liveWorkout(), A = w && sxPauseAsk(w, Date.now(), 15); if (A) { wPauseNow(A.since); toast(`Pause depuis ${A.min} min : enlevées de la durée`); } render(); },
  wAskNo: () => { wAskOff(); render(); },
  wMore: () => { S.wMoreV = "menu"; openSheet(moreSheet); },
  wMoreGo: el => { S.wMoreV = el.dataset.v; renderSheet(); },
  wNote: () => { S.wMoreV = "note"; openSheet(moreSheet); },
  wNoteSave: () => { const v = ($("#wNoteTa") || {}).value || ""; updW(o => { o.notes = v; }); closeSheet(); toast("Note enregistrée"); },
  wToday: el => { const k = el.dataset.k, w = liveWorkout(); if (!w) return; if (k === "light") { slToday(!isDeload()); renderSheet(); return; } const cur = k === "rir" ? (w.rirOn != null ? w.rirOn : progAdv().rir) : (w.light != null ? w.light : isDeload()); updW(o => { o[k === "rir" ? "rirOn" : k] = !cur; }); renderSheet(); },
  ssAsk: el => { S.ssFrom = +el.dataset.i; S.ssSel = {}; openSheet(ssSheet); },
  ssPick: el => { const j = +el.dataset.v; S.ssSel = S.ssSel || {}; S.ssSel[j] = !S.ssSel[j]; renderSheet(); }, // rien de coché d'avance : on choisit, puis « Relier »
  ssLink: () => { const js = Object.keys(S.ssSel || {}).filter(j => S.ssSel[j]).map(Number); if (!js.length) return; js.forEach(j => ssLinkLive(S.ssFrom, j)); S.ssSel = {}; closeSheet(); toast(js.length > 1 ? "Superset créé : repos à la fin de chaque tour" : "Superset créé : repos après les deux"); },
  ssUnlink: el => { ssUnlinkLive(+el.dataset.i); closeSheet(); toast("Superset défait"); },
  autoUndo: el => { if (autoReopen(el.dataset.v)) toast("Séance rouverte"); render(); },
  autoOk: el => { autoSeen(el.dataset.v); render(); }
});
// séance légère aujourd'hui (réglage de cette séance) : la décharge s'applique à la séance en cours
(function () { if (typeof progDeloadNow !== "function") return; const d0 = progDeloadNow; progDeloadNow = function () { const w = liveWorkout(); if (w && w.light != null) return !!w.light; return d0.apply(this, arguments); }; })();
// séance fermée toute seule : petite phrase sur l'onglet Séance, avec « Annuler » pour la reprendre
function autoClosedHTML() { const w = autoClosedW(); if (!w) return ""; return `<div class="card pask"><b>Séance ${esc(seaVu(w.name))} fermée toute seule</b><div class="xs mut">${autoCloseH()} h sans série · durée arrêtée à la dernière série (${fmtDurMin(wDurMs(w))})</div>
  <div class="row" style="gap:8px;margin-top:8px"><button class="sec grow" data-act="autoUndo" data-v="${esc(w._id)}">Annuler</button><button class="grow" data-act="autoOk" data-v="${esc(w._id)}">OK</button></div></div>`; }
