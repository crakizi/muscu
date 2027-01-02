// ===================== PENDANT LA SÉANCE (lot 4 du cahier « la séance et les réglages », 30/12/2026) =====================
// « C'est pris ? » (faire plus tard, haltères, autre exercice), « Juste aujourd'hui », le petit carnet, « La prochaine fois »,
// le repos en grand, moins de temps, finir en 10 minutes, les exercices gardés.
// LA RÈGLE : rien ne se perd. Un exercice reporté reste dans la séance (e.put), avec ses séries ; « Remettre » le ramène.
// Rien n'est gardé pour la suite sans qu'on l'ait demandé. Tout ce qui est écrit ici passe par updW ou Store.set.
// Dans la séance en cours : e.put (reporté), e.later (descendu d'un cran), e.cut (séries en moins aujourd'hui), e.kept (vient d'une autre
// séance), e.alw (« Toujours »), e.ss0 (son superset, rangé), w.rests (repos du jour), w.ten (finir en 10 minutes). Retirés à la fin.
// Moteur commun : l'appli iPhone / Android appelle PDX (mobile/src/data/bridge.ts) et dessine ses propres écrans.
const PD = { tenMin: 10, keepDays: 14, setSec: 40, moveSec: 60, times: [30, 45] };
// une variante s'appelle parfois juste « Haltères » : ici, le nom entier de sa fiche (« Développé couché (haltères) »), sauf si la personne l'a renommée
function pdName(id) {
  let n = getEx(id).name; if (n === id) n = exAny(id).name; if (!/^v_/.test(id) || EX[id]) return n; const r = Object.keys(EX_DB).find(k => id.startsWith("v_" + k + "_") && EX_DB[k][2].some(z => varKey(k, z) === id)), z = r && EX_DB[r][2].find(q => varKey(r, q) === id);
  return z && z[1] === n ? (exFicheOf(id) || {}).nom || n : n;
}
// nom raccourci (« Tirage horizontal ») : seulement en français, les autres langues ne connaissent que le nom entier
const pdCut = n => (curLang().startsWith("fr") ? svCut(n) : n);
const pdOn = e => !!e && fsVis(e) && !e.done; // encore à faire aujourd'hui (reporté exclu : fsVis)
const pdMinTxt = m => `${m} min`;

// ---------- « C'est pris ? » : faire plus tard ----------
// l'exercice (ou tout son superset) passe après le suivant. { order, next } ou null s'il est déjà le dernier
function pdLaterInfo(i) {
  const w = liveWorkout(), e = w && w.ex[i]; if (!pdOn(e)) return null;
  const g = sxGroup(w.ex, i), last = Math.max(...g), j = w.ex.findIndex((x, k) => k > last && !g.includes(k) && pdOn(x)); if (j < 0) return null;
  const h = sxGroup(w.ex, j), end = Math.max(...h), rest = w.ex.map((_, k) => k).filter(k => !g.includes(k)), at = rest.indexOf(end) + 1;
  return { order: [...rest.slice(0, at), ...g, ...rest.slice(at)], next: j, nextName: pdName(w.ex[j].id), g };
}
function pdLater(i) {
  const w = liveWorkout(), L = pdLaterInfo(i); if (!L) return null; const id = w._id, name = pdName(w.ex[i].id), n0 = w.ex.length, was = w.ex.map(e => e.id).join(), back = L.order.map((_, k) => L.order.indexOf(k)), mark = L.g.filter(k => !w.ex[k].later);
  if (!setLiveOrder(L.order)) return null; updW(o => { mark.forEach(k => { o.ex[L.order.indexOf(k)].later = true; }); });
  const now = L.order.map(k => w.ex[k].id).join();
  // « Annuler » : l'ordre d'avant, seulement si la séance n'a pas été réorganisée entre-temps ; les séries notées depuis restent
  const undo = () => { const x = liveWorkout(); if (!x || x._id !== id || x.ex.length !== n0 || x.ex.map(e => e.id).join() !== now) return false; if (!setLiveOrder(back)) return false; updW(o => { mark.forEach(k => { delete o.ex[k].later; }); }); return liveWorkout().ex.map(e => e.id).join() === was; };
  return { name, next: L.nextName, undo };
}
// place parmi les exercices à faire : « Reporté, c'est le suivant »
function pdLaterTag(w, i) {
  const e = w.ex[i]; if (!e.later || !pdOn(e) || (e.sets || []).length) return ""; const c = svCur(w); if (c && c.i === i) return "";
  const todo = w.ex.map((x, k) => k).filter(k => pdOn(w.ex[k])), a = c ? todo.indexOf(c.i) : -1; return a >= 0 && todo[a + 1] === i ? "Reporté, c'est le suivant" : "Reporté";
}
// haltères à la place : le même mouvement, faisable dans le lieu du jour, sans risque pour une douleur ; null s'il n'y en a pas
function pdDb(i) {
  const w = liveWorkout(), e = w && w.ex[i]; if (!pdOn(e) || eqKeyOf(e.id) === "halteres") return null;
  const c = rankFor(e.id, w.ex.map(q => q.id), false, lieuDuJour()).list.find(x => eqKeyOf(x.id) === "halteres" && sameMove(e.id, x.id)); if (!c) return null;
  const kg = workTop(c.id) || liveStart(e, c.id) || null; return { id: c.id, name: pdName(c.id), kg, t: kg ? `Environ ${svWTxt(svLb() ? uWSnap(kg) : kg)} par main` : "" };
}
// « Autre exercice » : quatre idées faisables ici, puis la recherche complète (fenêtre Remplacer)
function pdIdeas(i) {
  const v = replaceView(i, false); if (!v) return null; const w = liveWorkout(), e = w.ex[i];
  return { i, id: v.id, name: v.name, lieu: lieuNom(v.lieu, 2), rows: v.sug.slice(0, 4).map(r => { const kg = workTop(r.id) || liveStart(e, r.id), eq = eqKeyOf(r.id), rr = repRange(r.id);
    const t = kg ? `on part à ${svWTxt(svLb() ? uWSnap(kg) : kg)}${eq === "halteres" ? " par main" : ""}` : eq === "corps" ? `ton poids, ${rr[0]} à ${rr[1]} reps` : `${rr[0]} à ${rr[1]} reps`;
    return { id: r.id, name: r.name, img: r.img, t }; }) };
}
// remplacer, avec « Annuler » : la séance et ses exercices tels qu'ils étaient (sauf si une série a été notée depuis)
function pdTake(i, id) {
  const w = liveWorkout(); if (!w || !w.ex[i]) return null; const wid = w._id, ex0 = clone(w.ex), r = replaceTake(i, id); if (!r) return null;
  const sig = fsSig(liveWorkout().ex.map(e => [e.id, (e.sets || []).length]));
  return Object.assign({}, r, { name: pdName(r.id), old: pdName(ex0[i].id), undo: () => { const x = liveWorkout(); if (!x || x._id !== wid || fsSig(x.ex.map(e => [e.id, (e.sets || []).length])) !== sig) return false; updW(o => { o.ex = ex0; }); livePlacesChanged(); return true; } });
}

// ---------- « Juste aujourd'hui » ----------
// l'exercice du programme que celui-ci remplace aujourd'hui, ou null (gardé pour toujours, ajouté, séance libre…)
function pdDay(w, e) {
  if (!w || !e || e.swapped || e.alw || e.kept || !e.from || e.from === e.id || w.name === "Séance libre") return null; const P = program()[w.name], L = (P && P.ex) || [];
  if (L.includes(e.id)) return null; return L.includes(e.from) ? e.from : null;
}
const PD_EQ = { barre: "Barre", ez: "Barre EZ", halteres: "Haltères", machine: "Machine", poulie: "Poulie", smith: "Smith", corps: "Poids du corps", kettlebell: "Kettlebell" };
const PD_BACK = { barre: "Remettre la barre", ez: "Remettre la barre", halteres: "Remettre les haltères", machine: "Remettre la machine", poulie: "Remettre la poulie" };
function pdDayInfo(i) {
  const w = liveWorkout(), e = w && w.ex[i], from = pdDay(w, e); if (!from) return null; const a = eqKeyOf(from), b = eqKeyOf(e.id), same = a !== b && sameMove(from, e.id) && PD_EQ[a] && PD_EQ[b];
  return { i, id: e.id, from, a: { id: from, t: same ? PD_EQ[a] : pdName(from) }, b: { id: e.id, t: same ? PD_EQ[b] : pdName(e.id) }, back: (same && PD_BACK[a]) || "Remettre l'exercice d'avant", keep: same && b === "halteres" ? "Haltères gardés pour toujours" : `${pdName(e.id)} : gardé pour toujours` };
}
// « Toujours » : le programme prend le remplaçant tout de suite, avec ses séries, reps et repos ; rien n'est demandé à la fin
function pdAlways(i) {
  const w = liveWorkout(), D = pdDayInfo(i); if (!D) return null; const n = w.name, P0 = clone(program()[n]), had = clone((Store.get("program", {}).templates || {})[n] || null), pend = SVR.pendOf(svRows(i)), old = w.ex[i].pend ? clone(w.ex[i].pend) : null;
  const doc = clone(Store.get("program", {})), t = Object.assign({}, P0, { ex: P0.ex.map(x => (x === D.from ? D.id : x)) }); tplCarry(t, D.from, D.id); doc.templates = Object.assign({}, doc.templates || {}, { [n]: t }); Store.set("program", doc);
  updW(o => { o.ex[i].alw = true; o.ex[i].pend = pend; o.pendV = 2; }); const id = w._id, sig = fsSig(program()[n]);
  return { t: D.keep, undo: () => { if (fsSig(program()[n]) !== sig) return false; const d = clone(Store.get("program", {})); if (had) d.templates[n] = had; else delete d.templates[n]; Store.set("program", d);
    const x = liveWorkout(), k = x && x._id === id ? x.ex.findIndex(e => e.id === D.id && e.alw) : -1; if (k >= 0) updW(o => { delete o.ex[k].alw; if (!(o.ex[k].sets || []).length) { if (old) o.ex[k].pend = old; else delete o.ex[k].pend; } }); return true; } };
}
// « Remettre la barre » : l'exercice du programme revient ; ses séries déjà faites aussi. Des séries faites avec le remplaçant restent notées
function pdBack(i) {
  const w = liveWorkout(), D = pdDayInfo(i); if (!D) return null; const e = w.ex[i], j = w.ex.findIndex((x, k) => k < i && x.id === D.from && x.swapped);
  if (!(e.sets || []).length) updW(o => { const x = o.ex[i]; if (j >= 0) { const p = o.ex[j]; delete p.swapped; delete p.done; if (x.ss) p.ss = x.ss; o.ex.splice(i, 1); } else o.ex[i] = Object.assign({ id: D.from, sets: [] }, x.ss ? { ss: x.ss } : {}, x.note ? { note: x.note } : {}); });
  else updW(o => { const x = o.ex[i], p = j >= 0 ? o.ex.splice(j, 1)[0] : { id: D.from, sets: [] }, at = o.ex.indexOf(x); x.done = true; x.dropped = true; delete p.swapped; delete p.done; if (x.ss) { p.ss = x.ss; delete x.ss; } o.ex.splice(at + 1, 0, p); });
  livePlacesChanged(); return { t: D.a.t };
}

// ---------- le petit carnet : réglages de la machine (par lieu) et note ----------
// document « carnet » : { lieux: { salle: { <exercice>: [{ n: "Siège", v: "4" }] } } } ; un réglage vide n'est pas gardé
const PD_SET = ["Siège", "Dossier", "Poignées"], PD_MORE = ["Hauteur", "Repose-pieds", "Boudin", "Butée", "Cran de sécurité"], PD_GRIP = ["serrées", "moyennes", "larges", "neutres"];
function pdSets(id, lieu) { const c = Store.get("carnet", {}) || {}, L = ((c.lieux || {})[lieu || lieuDuJour()] || {})[id]; return Array.isArray(L) ? L.filter(x => x && x.n && x.v != null && x.v !== "") : []; }
function pdSetsSave(id, lieu, list) {
  const c = clone(Store.get("carnet", {}) || {}), L = list.map(x => ({ n: String(x.n || "").trim().slice(0, 30), v: String(x.v == null ? "" : x.v).trim().slice(0, 20) })).filter((x, k, a) => x.n && x.v !== "" && a.findIndex(y => y.n === x.n) === k);
  c.lieux = Object.assign({}, c.lieux || {}); c.lieux[lieu] = Object.assign({}, c.lieux[lieu] || {}); if (L.length) c.lieux[lieu][id] = L; else delete c.lieux[lieu][id]; Store.set("carnet", c);
}
const pdNote = (w, e) => e.note || (e.noteX ? "" : lastNote(e.id, w._id)) || "";
function pdBook(i) { const w = liveWorkout(), e = w && w.ex[i]; if (!e) return null; const lieu = lieuDuJour(); return { i, id: e.id, name: pdName(e.id), lieu, dans: lieuTxt(lieu).dans, sets: pdSets(e.id, lieu), note: pdNote(w, e) }; }
const pdHas = b => !!b && (b.sets.length > 0 || !!b.note);
function pdBookSave(i, id, lieu, sets, note) { const w = liveWorkout(), e = w && w.ex[i]; pdSetsSave(id, lieu, sets); if (!e || e.id !== id) return false; const v = String(note || "").trim().slice(0, 80);
  if (v !== pdNote(w, e)) updW(o => { if (v) { o.ex[i].note = v; delete o.ex[i].noteX; } else { delete o.ex[i].note; o.ex[i].noteX = true; } }); return true; } // noteX : effacée exprès aujourd'hui, l'ancienne ne revient pas dans cette séance

// ---------- « La prochaine fois 65 kg » : dit quand c'est gagné (même règle que le conseil de la fois d'après) ----------
function pdNext(w, i, rows) {
  const e = w.ex[i]; if (!e || mtOf(e.id) !== "wr" || w.light || (typeof isDeload === "function" && isDeload())) return null; const R = rows || svRows(i);
  if (R.some(r => !r.logged && r.kind !== "w")) return null; const s = (e.sets || []).filter(x => !x.wu).map(mRecView).filter(Boolean), plan = SV_PLAN0 ? SV_PLAN0(w)(e.id) : 0; if (!s.length || (!e.cut && s.length < plan)) return null;
  const top = Math.max(...s.map(x => +x.w || 0)), at = s.filter(x => (+x.w || 0) === top), rr = repRange(e.id), hi = rr[1]; if (!cdOn() || !(top > 0) || !at.every(x => (+x.r || 0) >= hi)) return null;
  // même calcul que la séance d'après (charge.js) ; d'abord les reps (gros palier) : la charge ne monte pas encore, rien à annoncer
  const A = cdAdvise(e.id, e.sets, rr, 0, w); if (A.kind !== "up") return null; const kg = A.w; return { kg, txt: svWTxt(svLb() ? uWSnap(kg) : kg), why: at.length < 2 ? `${hi} reps, c'est gagné` : at.length === 2 ? `${hi} reps aux deux séries` : at.length === 3 ? `${hi} reps aux trois séries` : `${hi} reps aux ${at.length} séries` };
}

// ---------- le repos, en grand ----------
// repos du jour (w.rests) : passe avant la durée de l'exercice, jamais écrit dans le programme
const PD_REST = [60, 90, 120, 150, 180];
const pdRestVal = v => Math.min(300, Math.max(30, Math.round(v / 15) * 15));
function pdRestDay(id, v) { updW(o => { o.rests = Object.assign({}, o.rests || {}); if (v == null) delete o.rests[id]; else o.rests[id] = v; if (!Object.keys(o.rests).length) delete o.rests; }); }
function pdRestSet(id, v, day) { v = pdRestVal(v); if (day) { pdRestDay(id, v); return v; } if (liveWorkout() && (liveWorkout().rests || {})[id]) pdRestDay(id, null); return setRest(id, v); }
// « Juste pour aujourd'hui » touché après avoir changé la durée : la durée habituelle d'avant revient, la nouvelle ne vaut que pour la séance
function pdRestFlip(id, day, v, base) { const w = liveWorkout(); if (!w) return; if (day) { if (base != null && pdRestPerm(id) !== base) setRest(id, base); pdRestDay(id, v); } else { pdRestDay(id, null); if (pdRestPerm(id) !== v) setRest(id, v); } }
let pdNoDay = false; const pdRestPerm = id => { pdNoDay = true; try { return restDefault(id); } finally { pdNoDay = false; } };

// ---------- moins de temps ----------
const pdSecs = (n, rest) => n * (PD.setSec + rest) + PD.moveSec;
// ce que la séance prévoit : { id, n, rest, big } ; k ramène l'estimation à ta durée habituelle
function pdPlan(name) {
  const t = progCur()[name] || program()[name]; if (!t || !(t.ex || []).length) return null; const dl = isDeload();
  const L = t.ex.map(id => { const n = Math.max(1, planSets(t, id)); return { id, n: dl ? slSets(n, id, t.ex) : n, rest: restDefault(id), big: restClass(id) === "gros" }; }), est = L.reduce((s, x) => s + pdSecs(x.n, x.rest), 0) / 60, min = progSesMin(name) || Math.round(est);
  return { name, L, min, k: Math.min(1.6, Math.max(0.6, min / est)) };
}
const pdMin = (P, L) => Math.round(L.reduce((s, x) => s + (x.n > 0 ? pdSecs(x.n, x.rest) : 0), 0) / 60 * P.k);
// ce qu'on garde pour tenir dans m minutes : les gros exercices d'abord, dans l'ordre du programme ; d'abord moins de séries, puis moins d'exercices
function pdFit(P, m) {
  const L = P.L.map(x => Object.assign({}, x, { was: x.n })), rank = L.map((_, k) => k).sort((a, b) => (L[b].big - L[a].big) || a - b), low = rank.slice().reverse(), top = rank[0], ok = () => pdMin(P, L) <= m;
  for (const k of low) { if (ok()) break; if (k !== top) L[k].n = Math.min(L[k].n, 2); }
  for (const k of low) { if (ok()) break; if (k !== top) L[k].n = 0; }
  while (!ok() && L[top].n > 1) L[top].n--;
  for (const k of rank) while (L[k].n > 0 && L[k].n < L[k].was) { L[k].n++; if (!ok()) { L[k].n--; break; } } // ce qui rentre encore revient
  return L.map((x, k) => Object.assign(x, { top: k === top }));
}
function pdTimes(name) { const P = pdPlan(name); if (!P) return null; return { name, vu: seaVu(name), min: P.min, times: PD.times.filter(m => m <= P.min - 5) }; }
// commencer avec ce qui est gardé : le reste est « reporté », pas retiré. L : [{ id, n }]
function pdStart(name, L) {
  if (liveWorkout()) return false; ACT.startW({ dataset: { v: name } }); const w = liveWorkout(); if (!w || w.name !== name || !L) return !!w; const N = {}; L.forEach(x => { N[x.id] = x.n; });
  const P = w.ex.map((e, i) => { if (e.kept) return null; const n = N[e.id] || 0; if (!n) return { put: true }; const rows = svRows(i), p = SVR.pendOf(rows), k = p.filter(x => x.k !== "w").length; if (k === n) return null;
    let c = 0; const q = p.filter(x => x.k === "w" || c++ < n); while (c < n) { q.push({ k: "n", cp: true }); c++; } return { pend: q }; });
  updW(o => { o.ex.forEach((e, i) => { const x = P[i]; if (!x) return; if (x.put) pdPut(o, e); else { e.pend = x.pend; e.cut = true; o.pendV = 2; } }); }); return true;
}
// reporter un exercice : il sort de son superset le temps du report (rien ne l'attend), et le retrouve avec « Remettre »
function pdPut(o, e) { e.put = true; if (e.ss) { const g = e.ss; e.ss0 = g; delete e.ss; const left = o.ex.filter(x => x.ss === g && fsVis(x)); if (left.length === 1) { left[0].ss0 = g; delete left[0].ss; } } }
function pdPutBack() { updW(o => { o.ex.forEach(e => { delete e.put; if (e.ss0) { e.ss = e.ss0; delete e.ss0; } }); }); livePlacesChanged(); }
const pdPuts = w => (w ? w.ex.filter(e => e.put && !e.hidden && !e.dropped && !e.swapped) : []);

// ---------- finir en 10 minutes ----------
// un seul exercice : celui qui est commencé, sinon le plus gros qui reste ; repos plus court ; les autres reportés
function pdTenPick(w) {
  const left = w.ex.map((e, i) => i).filter(i => pdOn(w.ex[i]) && svRows(i).some(r => !r.logged && r.kind !== "w")); if (!left.length) return null; const c = svCur(w);
  if (c && left.includes(c.i) && (w.ex[c.i].sets || []).length) return c.i; return left.find(i => restClass(w.ex[i].id) === "gros") ?? left[0];
}
const pdShort = r => Math.min(r, Math.max(45, Math.round(r * 0.6 / 15) * 15));
function pdTen() {
  const w = liveWorkout(); if (!w || w.ten) return false; const i = pdTenPick(w); if (i == null) return false; const id = w.ex[i].id, rest = pdShort(restDefault(id)), max = Math.max(1, Math.floor((PD.tenMin * 60 + rest) / (PD.setSec + rest)));
  const p = SVR.pendOf(svRows(i)); let c = 0; const q = p.filter(x => x.k === "w" ? !(w.ex[i].sets || []).length : c++ < max), cut = p.filter(x => x.k !== "w").length > max;
  const todo = w.ex.map((e, k) => pdOn(e) && svRows(k).some(r => !r.logged && r.kind !== "w")); // un exercice déjà fini n'est pas « reporté »
  const back = { rests: w.rests ? clone(w.rests) : null, ex: w.ex.map(e => ({ id: e.id, put: !!e.put, ss: e.ss || null, ss0: e.ss0 || null })), id, pend: w.ex[i].pend ? clone(w.ex[i].pend) : null, cut: !!w.ex[i].cut, plan: p.filter(x => x.k !== "w").length + fsWork(w.ex[i]) };
  updW(o => { o.ten = { end: Date.now() + PD.tenMin * 60000, id, back }; o.ex.forEach((e, k) => { if (k !== i && todo[k]) pdPut(o, e); }); const e = o.ex[i]; if (cut) { e.pend = q; e.cut = true; o.pendV = 2; } o.rests = Object.assign({}, o.rests || {}, { [id]: rest }); });
  livePlacesChanged(); return true;
}
// « Annuler » (la carte du haut) ou « Remettre » : la séance entière revient, les séries faites restent
function pdTenOff() {
  const w = liveWorkout(), T = w && w.ten; if (!T) return false; const B = T.back || { ex: [] };
  updW(o => { delete o.ten; if (B.rests) o.rests = B.rests; else delete o.rests; o.ex.forEach((e, k) => { const b = B.ex[k] && B.ex[k].id === e.id ? B.ex[k] : null; if (b ? !b.put : true) delete e.put; if (b) { if (b.ss) e.ss = b.ss; else if (!b.ss0) delete e.ss; if (b.ss0) e.ss0 = b.ss0; else delete e.ss0; }
    if (e.id === B.id && !e.swapped && Array.isArray(e.pend) && e.cut && !B.cut) { let miss = B.plan - fsWork(e) - e.pend.filter(p => p.k !== "w").length; while (miss-- > 0) e.pend.push({ k: "n", cp: true }); delete e.cut; } }); });
  livePlacesChanged(); return true;
}
// pas montré dans la séance : reporté, ou déjà fini pendant « Finir en 10 minutes » (un seul exercice à l'écran ; tout revient au bilan)
const pdHide = (w, i) => { const e = w.ex[i]; return !!e.put || (!!w.ten && e.id !== w.ten.id && (e.sets || []).length > 0 && !svRows(i).some(r => !r.logged && r.kind !== "w")); };
const pdTenLeft = w => (w && w.ten ? Math.max(0, w.ten.end - Date.now()) : 0);
const pdTenTxt = w => { const l = pdTenLeft(w); return l > 0 ? svClock(l) : "C'est l'heure"; };
function pdTenSub(w) { return `${fsPl(1, "exercice")} sur 1`; }
// « Remettre » : tout revient ; en « finir en 10 minutes », c'est la même chose qu'« Annuler »
function pdRemettre() { const w = liveWorkout(); if (!w) return false; if (w.ten) pdTenOff(); if (pdPuts(liveWorkout()).length) pdPutBack(); return true; }

// ---------- les exercices gardés ----------
// posés sur la séance finie : w.kept = { ex: [{ id, n }], day (ajoutés à la séance de ce jour), later (« Un autre jour »), done (séance qui les a pris), no (oubliés) }
// (case « Garder pour la prochaine fois » d'un exercice pas commencé, « Ce qu'il restait », finseance.js). Sans case cochée : rien.
function pdKeptW() { const now = Date.now(); return workouts().find(w => !w.live && w.kept && Array.isArray(w.kept.ex) && w.kept.ex.length && !w.kept.no && !(w.kept.done && Store.get(w.kept.done)) && now - (w.end || w.start) < PD.keepDays * 864e5) || null; }
function pdKept() {
  const w = pdKeptW(); if (!w) return null; const ex = w.kept.ex.filter(x => EX[x.id] || (customEx()[x.id] && !customEx()[x.id].deleted)); if (!ex.length) return null; const k = todayKey(), eve = dateKey(new Date(w.end || w.start)) === k;
  return { id: w._id, name: w.name, ex, n: ex.length, min: Math.max(1, Math.round(ex.reduce((s, x) => s + pdSecs(x.n, restDefault(x.id)), 0) / 60)), eve, day: w.kept.day === k, later: !!w.kept.later };
}
function pdKeptSet(id, p) { const w = Store.get(id); if (!w || !w.kept) return null; const old = clone(w.kept), o = clone(w); Object.assign(o.kept, p); Object.keys(o.kept).forEach(q => { if (o.kept[q] == null) delete o.kept[q]; }); Store.set(id, o);
  return () => { const x = Store.get(id); if (!x) return false; Store.set(id, Object.assign(clone(x), { kept: old })); return true; }; }
function pdKeptNames(K) { const L = K.ex.map(x => pdCut(pdName(x.id))).map((n, k) => `<span>${esc(k && curLang().startsWith("fr") ? n.charAt(0).toLowerCase() + n.slice(1) : n)}</span>`); return L.length > 1 ? `${L.slice(0, -1).join(", ")} et ${L[L.length - 1]}` : L[0]; } // un <span> par nom : chacun se traduit
// la séance d'aujourd'hui où les mettre (null : jour de repos, ou séance déjà faite) ; en cours : ils s'ajoutent tout de suite
function pdKeptSes() { const w = liveWorkout(); if (w) return w.name; const s = homeSession(todayKey()); return s.kind === "next" ? s.name : null; }
function pdKeptToday(id) {
  const name = pdKeptSes(), K = pdKept(); if (!K || K.id !== id) return null; const w = liveWorkout();
  if (w) { const wid = w._id, back = pdKeptSet(id, { day: null, later: null }); pdKeptAdd(); const n = K.name; return { t: `Ajoutés à la fin de ${seaVu(name)}`, undo: () => { const x = liveWorkout(); if (!x || x._id !== wid || x.ex.some(e => e.kept === n && (e.sets || []).length)) return false; updW(o => { o.ex = o.ex.filter(e => e.kept !== n); }); livePlacesChanged(); return back(); } }; }
  return { t: name ? `Ajoutés à la fin de ${seaVu(name)}` : "Ajoutés à ta séance d'aujourd'hui", undo: pdKeptSet(id, { day: todayKey(), later: null }) };
}
// au départ de la séance (ou tout de suite si elle est en cours) : les exercices gardés arrivent à la fin, avec leurs séries
function pdKeptAdd() {
  const w = liveWorkout(), K = pdKept(); if (!w || !K) return false; const have = new Set(w.ex.filter(fsVis).map(e => e.id)), add = K.ex.filter(x => !have.has(x.id)), more = K.ex.filter(x => have.has(x.id));
  updW(o => { add.forEach(x => o.ex.push({ id: x.id, sets: [], kept: K.name, pend: Array.from({ length: Math.max(1, x.n) }, () => ({ k: "n" })) })); if (add.length) o.pendV = 2; if (more.length) { o.extra = Object.assign({}, o.extra || {}); more.forEach(x => { o.extra[x.id] = (o.extra[x.id] || 0) + x.n; }); } }); // déjà dans la séance : ses séries en plus
  pdKeptSet(K.id, { done: w._id }); return true;
}

// ---------- dessin ----------
const PD_BOOK = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 3.5v17M12.5 8.5h3.5M12.5 12h3.5"/></svg>';
const PD_I = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const PD_LATER = PD_I('<path d="M5 6l7 6-7 6zM13 6l7 6-7 6z"/>'), PD_SWAP = PD_I('<path d="M4 9h14M14 5l4 4-4 4M20 15H6M10 11l-4 4 4 4"/>'), PD_FIND = PD_I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'), PD_ORD = PD_I('<path d="M4 7h16M4 12h16M4 17h16"/>'), PD_X = PD_I('<path d="M6 6l12 12M18 6L6 18"/>'), PD_SPLIT = PD_I('<path d="M12 20v-7M12 13L6 6M12 13l6-7M6 10V6h4M14 6h4v4"/>'), PD_JOIN = PD_I('<path d="M6 4l6 7 6-7M12 11v9M8.5 16.5L12 20l3.5-3.5"/>'), PD_CHEV = PD_I('<path d="M9 5l7 7-7 7"/>'), PD_BACKI = PD_I('<path d="M15 5l-7 7 7 7"/>');
const pdTh = id => `<span class="svth">${svThumb(id, exImgOf(id))}</span>`;
const pdHead = t => `<div class="pdtop"><button class="pdback" data-act="closeSheet" aria-label="Retour">${PD_BACKI}</button><h2>${esc(t)}</h2></div>`;
// message avec « Annuler », sur n'importe quel écran ; un seul à la fois
let pdToastT = 0, pdUndo = null;
function pdToast(t, undo) {
  $$(".toast, .rgundo").forEach(x => x.remove()); clearTimeout(pdToastT); pdUndo = undo || null; const el = document.createElement("div"); el.className = "toast htoast pdtoast"; el.setAttribute("role", "status");
  el.innerHTML = `<span>${esc(t)}</span>${undo ? `<button data-act="pdUndo">Annuler</button>` : ""}`; document.body.appendChild(el); pdToastT = setTimeout(() => { el.remove(); pdUndo = null; }, 6000);
}
// menu ⋯ d'un exercice : « C'est pris ? » en haut, puis le reste en peu de lignes (tout ce qui existait est dans « Ordre, repos, superset »)
function pdMenuSheet() {
  const i = S.pdI, w = liveWorkout(), e = w && w.ex[i]; if (!e) return ""; const L = pdLaterInfo(i), D = pdDb(i), M = mtMenu(w, i), H = hjInfo(e.id);
  const row = (act, ico, t, s, cl) => `<button class="pdli ${cl || ""}" data-act="${act}" data-i="${i}" ${act === "pdDb" ? `data-v="${esc(D.id)}"` : act === "hjSwap" ? `data-v="${esc(e.id)}"` : ""}><i>${ico}</i><span class="grow"><b>${t}</b>${s ? `<span>${esc(s)}</span>` : ""}</span></button>`;
  return `<div class="pdm pdmenu" data-u="muscu"><h2>${esc(pdName(e.id))}</h2>${M ? `<div class="pdpris">${row("mtBack", MT_UP, M.t, M.s)}</div>` : ""}${L || D ? `<div class="pdpris"><h3>C'est pris ?</h3>${L ? row("pdLater", PD_LATER, "Faire plus tard", `Après ${L.nextName}`) : ""}${D ? row("pdDb", PD_SWAP, "Prendre des haltères", D.t) : ""}</div>` : ""}
    ${row("pdOther", PD_FIND, "Autre exercice")}${row("pdBookPage", PD_BOOK, "Note et réglage")}${row("pdMore", PD_ORD, "Ordre, repos, superset")}${H ? row("hjSwap", H.k === "sep" ? PD_SPLIT : PD_JOIN, H.t, H.s) : ""}${row("svRmEx", PD_X, "Retirer de la séance", "", "pddel")}</div>`;
}
function pdMoreSheet() {
  const i = S.pdI, w = liveWorkout(), e = w && w.ex[i]; if (!e) return ""; const bk = barOf(e.id), row = (act, t) => `<button class="pdli" data-act="${act}" data-i="${i}"><span class="grow"><b>${t}</b></span></button>`;
  return `<div class="pdm pdmenu" data-u="muscu"><h2>${esc(pdName(e.id))}</h2>${row("editW", "Réorganiser")}${row("svRestAsk", "Repos de cet exercice")}${e.ss ? row("ssUnlink", "Retirer du superset") : row("ssAsk", "Ajouter à un superset")}
    ${bk && mtOf(e.id) === "wr" ? row("svBarAsk", `Poids de la ${BAR_LABEL[bk]}${barKg(bk) ? ` : ${svWTxt(barKg(bk))}` : ""}`) : ""}${(e.sets || []).some(s => !s.wu) ? row("exDone", "Exercice fini") : ""}${row("hideAsk", "Ne plus me le proposer")}</div>`;
}
function pdOtherSheet() {
  const v = pdIdeas(S.pdI); if (!v) return "";
  return `<div class="pdm pdpage" data-u="muscu">${pdHead("Autre exercice")}<p>À la place de : ${esc(v.name)}, avec ce qu'il y a ${esc(v.lieu)}.</p>
    ${v.rows.map(r => `<div class="pdr">${pdTh(r.id)}<span class="grow"><b>${esc(r.name)}</b><span>${esc(r.t)}</span></span><button class="pdsm" data-act="pdTake" data-i="${v.i}" data-v="${esc(r.id)}" aria-label="Prendre ${esc(r.name)}">Prendre</button></div>`).join("") || `<p>Aucun autre exercice proche ici.</p>`}
    <button class="pdsec" data-act="pdFind" data-i="${v.i}">Chercher un autre exercice</button></div>`;
}
function pdDaySheet() {
  const D = pdDayInfo(S.pdI); if (!D) return ""; const im = x => `<span class="pdph"><span class="pdimg">${svThumb(x.id, exImgOf(x.id))}</span><b>${esc(x.t)}</b></span>`;
  return `<div class="pdm pdmenu pdday" data-u="muscu"><h2>Exercice remplacé</h2><div class="pdduo">${im(D.a)}<i>${PD_CHEV}</i>${im(D.b)}</div>
    <div class="pdseg" role="radiogroup" aria-label="Garder ce changement"><button role="radio" aria-checked="true" class="on" data-act="closeSheet">Aujourd'hui</button><button role="radio" aria-checked="false" data-act="pdAlways" data-i="${D.i}">Toujours</button></div>
    <button class="pdlink" data-act="pdBack" data-i="${D.i}">${D.back}</button></div>`;
}
function pdBookSheet() {
  const b = pdBook(S.pdI); if (!b) return "";
  return `<div class="pdm pdmenu" data-u="muscu"><h2>Mon carnet</h2><p class="pdbn">${esc(b.name)}</p>${b.sets.map(x => `<div class="pdkv"><span>${esc(x.n)}</span><b>${esc(x.v)}</b></div>`).join("")}${b.note ? `<div class="pdkv pdnote">« ${esc(b.note)} »</div>` : ""}
    <button class="pdsm pdmod" data-act="pdBookPage" data-i="${b.i}">Modifier</button></div>`;
}
// la page du réglage : S.pdB = { i, id, lieu, dans, name, sets: [{ n, v }], note, add }
function pdBookOpen(i) {
  const b = pdBook(i); if (!b) return; const L = PD_SET.map(n => ({ n, v: "" })); b.sets.forEach(x => { const y = L.find(z => z.n === x.n); if (y) y.v = x.v; else L.push({ n: x.n, v: x.v }); });
  S.pdB = Object.assign(b, { sets: L, add: false }); openSheet(pdPageSheet);
}
const pdIsNum = x => x.n !== "Poignées" && (x.v === "" || /^\d{1,3}$/.test(x.v));
function pdPageSheet() {
  const b = S.pdB; if (!b) return ""; const free = PD_MORE.filter(n => !b.sets.some(x => x.n === n));
  const line = (x, k) => { const n = esc(x.n);
    if (x.n === "Poignées") return `<div class="pdset pdgr"><b class="grow">${n}</b><div class="pdchips" role="radiogroup" aria-label="${n}">${PD_GRIP.concat(x.v && !PD_GRIP.includes(x.v) ? [x.v] : []).map(g => `<button role="radio" aria-checked="${x.v === g}" class="${x.v === g ? "on" : ""}" data-act="pdGrip" data-k="${k}" data-v="${esc(g)}">${esc(g)}</button>`).join("")}</div></div>`;
    return pdIsNum(x) ? `<div class="pdset"><b class="grow">${n}</b><button data-act="pdStep" data-k="${k}" data-v="-1" aria-label="${n}, moins 1">−</button><span aria-live="polite">${x.v === "" ? "–" : esc(x.v)}</span><button data-act="pdStep" data-k="${k}" data-v="1" aria-label="${n}, plus 1">+</button></div>` : `<div class="pdset"><b class="grow">${n}</b><span>${esc(x.v)}</span><button data-act="pdClear" data-k="${k}" aria-label="Effacer ${n}">×</button></div>`; };
  return `<div class="pdm pdpage" data-u="muscu">${pdHead("Réglage de la machine")}<p>${esc(b.name)}, ${esc(b.dans)}</p><span class="pdbig">${svThumb(b.id, exImgOf(b.id))}</span>${b.sets.map(line).join("")}
    ${b.add ? `<div class="pdset pdgr"><div class="pdchips">${free.map(n => `<button data-act="pdAddN" data-v="${esc(n)}">${esc(n)}</button>`).join("")}</div><label class="pdown"><input id="pdOwn" maxlength="30" placeholder="Autre réglage" aria-label="Autre réglage"><button data-act="pdAddN">Ajouter</button></label></div>` : `<button class="pdlink" data-act="pdAdd">+ Ajouter un réglage</button>`}
    <label class="pdset pdnt"><b>Note</b><input id="pdNote" maxlength="80" value="${esc(b.note)}" placeholder="ex. prise neutre"></label><button class="pdgo" data-act="pdSave">Enregistrer</button></div>`;
}
const pdKeepNote = () => { const n = $("#pdNote"); if (n && S.pdB) S.pdB.note = n.value; };
function pdRestSheet() {
  const R = S.pdR, w = liveWorkout(); if (!R || !w) return "";
  return `<div class="pdm pdlow" data-u="muscu"><h2 class="pdrt">Repos, ${esc(pdName(R.id))}</h2><div class="pdrest"><button data-act="pdRest" data-v="${R.v - 15}" aria-label="Moins 15 secondes" ${R.v <= 30 ? "disabled" : ""}>−15 s</button><b aria-live="polite">${svRestTxt(R.v)}</b><button data-act="pdRest" data-v="${R.v + 15}" aria-label="Plus 15 secondes" ${R.v >= 300 ? "disabled" : ""}>+15 s</button></div>
    <div class="pdchips pdfive" role="radiogroup" aria-label="Durée du repos">${PD_REST.map(v => `<button role="radio" aria-checked="${v === R.v}" class="${v === R.v ? "on" : ""}" data-act="pdRest" data-v="${v}">${svRestTxt(v)}</button>`).join("")}</div>
    <button class="pdsw" role="switch" aria-checked="${!!R.day}" data-act="pdRestDay"><b class="grow">Juste pour aujourd'hui</b><i class="${R.day ? "on" : ""}"></i></button></div>`;
}
function pdTimeSheet() {
  const T = S.pdT, X = T && pdTimes(T.name); if (!X) return ""; const c = (v, a, b) => `<button role="radio" aria-checked="${T.m === v}" class="${T.m === v ? "on" : ""}" data-act="pdTimeSet" data-v="${v}"><b>${a}</b><span>${b}</span></button>`;
  return `<div class="pdm pdlow" data-u="muscu"><h2>Combien de temps ?</h2><p>${esc(seaVu(X.name))} dure environ ${X.min} min.</p><div class="pdtimes" role="radiogroup" aria-label="Combien de temps ?">${X.times.map(m => c(m, pdMinTxt(m), m === 30 ? "l'essentiel" : "un peu moins")).join("")}${c(0, pdMinTxt(X.min), "tout")}</div>
    <button class="pdgo" data-act="pdTimeGo">Commencer</button></div>`;
}
function pdCutSheet() {
  const T = S.pdT; if (!T || !T.L) return ""; const on = T.L.filter(x => x.n > 0), off = T.L.filter(x => !x.n);
  return `<div class="pdm pdpage" data-u="muscu">${pdHead(`${T.m} minutes`)}<p>Voilà ce que je garderais. Change ce que tu veux.</p>${on.map(x => { const k = T.L.indexOf(x), n = esc(pdName(x.id)), s = x.top ? "le plus important" : x.n < x.was ? `${fsPl(x.was, "série")} d'habitude` : "";
    return `<div class="pdr pdcut">${pdTh(x.id)}<span class="grow"><b>${n}</b>${s ? `<span>${s}</span>` : ""}</span><button data-act="pdCut" data-k="${k}" data-v="-1" aria-label="${n}, une série en moins" ${x.n < 2 ? "disabled" : ""}>−</button><b class="pdn">${x.n}</b><button data-act="pdCut" data-k="${k}" data-v="1" aria-label="${n}, une série en plus" ${x.n > 9 ? "disabled" : ""}>+</button><button class="pdrm" data-act="pdCut" data-k="${k}" data-v="0" aria-label="Reporter ${n}" ${on.length < 2 ? "disabled" : ""}>×</button></div>`; }).join("")}
    ${off.length ? T.add ? `<div class="pdadd">${off.map(x => `<button class="pdr" data-act="pdCutAdd" data-k="${T.L.indexOf(x)}">${pdTh(x.id)}<span class="grow"><b>${esc(pdName(x.id))}</b><span>${fsPl(x.was, "série")} d'habitude</span></span><i>+</i></button>`).join("")}</div>` : `<button class="pdlink" data-act="pdCutMore">+ Remettre un exercice</button>` : ""}
    <div class="pdfoot"><b>Environ ${pdMin(T.P, T.L)} min</b>${off.length ? `<span>${fsPl(off.length, "exercice")} ${off.length > 1 ? "reportés" : "reporté"}</span>` : ""}</div><button class="pdgo" data-act="pdCutGo">C'est bon</button></div>`;
}
function pdWhenSheet() {
  const K = pdKept(); if (!K) return ""; const n = pdKeptSes();
  return `<div class="pdm pdlow" data-u="muscu"><h2>Tu les fais quand ?</h2><p>${pdKeptNames(K)}</p><div class="pdimgs">${K.ex.slice(0, 4).map(x => pdTh(x.id)).join("")}</div>
    ${n ? `<button class="pdgo" data-act="pdWhen" data-v="today">Aujourd'hui, après ${esc(seaVu(n))}</button>` : ""}<button class="${n ? "pdsec" : "pdgo"}" data-act="pdWhen" data-v="later">Un autre jour</button><button class="pdlink" data-act="pdWhen" data-v="no">Laisser tomber</button></div>`;
}
// dans la séance : la carte du haut (finir en 10 minutes), la carte des reportés, le petit titre avant les exercices gardés
const pdTopHTML = w => (w.ten ? `<div class="pdten"><span class="grow" role="timer"><span id="pdTenL">${pdTenLeft(w) > 0 ? "Fin dans" : "Temps écoulé"}</span><b id="pdTen">${pdTenTxt(w)}</b></span><span class="pdtr"><span>${pdTenSub(w)}</span><button data-act="pdTenOff">Annuler</button></span></div>` : "");
function pdPutHTML(w) { const L = pdPuts(w); if (!L.length) return ""; return `<div class="pdputs"><span class="grow"><b>${fsPl(L.length, "exercice")} ${L.length > 1 ? "reportés" : "reporté"}</b><span class="pdnm">${L.map(e => `<u>${esc(pdCut(pdName(e.id)))}</u>`).join(", ")}</span></span><button data-act="pdPutBack">Remettre</button></div>`; }
function pdSepHTML(w, i) { const e = w.ex[i]; if (!e.kept) return ""; const L = w.ex.filter(x => x.kept === e.kept && fsVis(x)); if (L[0] !== e) return "";
  return `<div class="pdsep"><b>Restés de ${esc(seaVu(e.kept))}</b><span>${pdMinTxt(Math.max(1, Math.round(L.reduce((s, x) => s + pdSecs((x.pend || []).filter(p => p.k !== "w").length + fsWork(x), restDefault(x.id)), 0) / 60)))}</span></div>`; }
// en-tête d'une carte : le carnet, « Juste aujourd'hui », « Reporté » ; sous les séries : « La prochaine fois »
const pdBookBtn = i => { const h = pdHas(pdBook(i)); return `<button class="pdbook" data-act="pdBook" data-i="${i}" aria-label="Mon carnet${h ? "" : ", vide"}">${PD_BOOK}${h ? `<i></i>` : ""}</button>`; };
const pdTags = (w, i) => { const l = pdLaterTag(w, i); return `${pdDay(w, w.ex[i]) ? `<button class="pdtag" data-act="pdDay" data-i="${i}">Juste aujourd'hui ${svChev()}</button>` : ""}${l ? `<span class="pdlt">${l}</span>` : ""}`; };
const pdNextHTML = (w, i, rows) => { const N = pdNext(w, i, rows); return N ? `<div class="pdnext" role="status"><span class="grow"><span>${esc(N.why)}</span><b>La prochaine fois</b></span><strong>${esc(N.txt)}</strong></div>` : ""; };
// l'accueil : le soir, une ligne dans la carte ; le lendemain, le personnage ; après « Un autre jour », une ligne discrète
function pdHomeHTML() {
  const K = liveWorkout() ? null : pdKept(); if (!K || K.day || K.eve) return ""; const n = fsPl(K.n, "exercice"), x = `<button class="cfx" data-act="pdWhen" data-v="no" aria-label="Oublier ces exercices">✕</button>`;
  if (K.later) return `<div class="pdwait" data-u="muscu"><span class="grow"><b>${n} ${K.n > 1 ? "t'attendent" : "t'attend"}</b><span>${K.min} min, de ${esc(seaVu(K.name))}</span></span><button class="pdsee" data-act="pdWhenAsk">Voir</button>${x}</div>`;
  return `<div class="cfait pdk" data-u="muscu">${fsImg("content", "cfk")}<div class="grow"><b>On finit ${esc(seaVu(K.name))} ?</b><span>${n}, ${K.min} min</span><button class="cfgo" data-act="pdWhenAsk">${K.n > 1 ? "On les fait" : "On le fait"}</button></div>${x}</div>`;
}
const pdEveHTML = () => { const K = pdKept(); return K && K.eve && !K.day && !liveWorkout() ? `<button class="pdeve" data-act="pdWhenAsk">${fsPl(K.n, "exercice")} ${K.n > 1 ? "gardés" : "gardé"} pour plus tard ›</button>` : ""; };
// la durée, avant de partir : un bouton seulement s'il y a plus court à proposer
const pdDurHTML = (name, min) => { const T = min ? pdTimes(name) : null; return T && T.times.length ? `<button class="pddur" data-act="pdTime" data-v="${esc(name)}" aria-label="Environ ${min} minutes. Moins de temps ?">~${min} min ${svChev()}</button>` : ""; };

// après un changement fait depuis la barre de repos : le repos continue, « Ensuite » se met à jour, « Annuler » est dans la barre
function pdBar(name, undo) { S._svC = null; const w = liveWorkout(), c = w && svCur(w); REST.nx = c ? svShort(w, c.i) : ""; REST.pd = undo ? { t: name, undo } : null; if (REST.end) restTick(); }
const pdSay = (t, undo, bar) => { if (bar && REST.end) pdBar(bar, undo); else { if (REST.end) pdBar("", null); svUndoShow(t, undo); } };

// ---------- actions ----------
Object.assign(ACT, {
  pdUndo: () => { const u = pdUndo; pdUndo = null; $$(".pdtoast").forEach(x => x.remove()); if (u) u(); render(); koRevient(); },
  pdBarMenu: () => { const w = liveWorkout(); S._svC = null; const c = w && svCur(w); if (!c) return; S.pdFromBar = true; svExMenuOpen(c.i, true); },
  pdBarUndo: () => { const u = REST.pd; REST.pd = null; if (u) u.undo(); pdBar("", null); render(); koRevient(); },
  pdLater: el => { const bar = S.pdFromBar, st = svSt(); closeSheet(); if (st.focus) svClose(); const r = pdLater(+el.dataset.i); render(); if (r) pdSay(`${r.name} passe après ${r.next}`, r.undo, bar && r.name); },
  pdDb: el => pdTakeAsk(+el.dataset.i, el.dataset.v),
  pdTake: el => pdTakeAsk(+el.dataset.i, el.dataset.v),
  pdOther: el => { S.pdI = +el.dataset.i; openSheet(pdOtherSheet); },
  pdFind: el => rpOpen(+el.dataset.i),
  pdMore: el => { S.pdI = +el.dataset.i; openSheet(pdMoreSheet); },
  pdDay: el => { S.pdI = +el.dataset.i; if (pdDayInfo(S.pdI)) openSheet(pdDaySheet); },
  pdAlways: el => { const r = pdAlways(+el.dataset.i); closeSheet(); render(); if (r) svUndoShow(r.t, r.undo); },
  pdBack: el => { const st = svSt(); if (st.focus) svClose(); const r = pdBack(+el.dataset.i); closeSheet(); render(); if (r) toast(`${r.t} : c'est remis`); },
  pdBook: el => { S.pdI = +el.dataset.i; if (pdHas(pdBook(S.pdI))) openSheet(pdBookSheet); else pdBookOpen(S.pdI); },
  pdBookPage: el => pdBookOpen(+el.dataset.i),
  pdStep: el => { pdKeepNote(); const x = S.pdB.sets[+el.dataset.k], d = +el.dataset.v; x.v = x.v === "" ? (d > 0 ? "1" : "") : +x.v + d < 0 ? "" : String(Math.min(999, +x.v + d)); renderSheet(); },
  pdGrip: el => { pdKeepNote(); const x = S.pdB.sets[+el.dataset.k]; x.v = x.v === el.dataset.v ? "" : el.dataset.v; renderSheet(); },
  pdClear: el => { pdKeepNote(); S.pdB.sets[+el.dataset.k].v = ""; renderSheet(); },
  pdAdd: () => { pdKeepNote(); S.pdB.add = true; renderSheet(); },
  pdAddN: el => { pdKeepNote(); const n = (el.dataset.v || ($("#pdOwn") || {}).value || "").trim().slice(0, 30); if (!n) return; if (!S.pdB.sets.some(x => x.n === n)) S.pdB.sets.push({ n, v: "1" }); S.pdB.add = false; renderSheet(); },
  pdSave: () => { pdKeepNote(); const b = S.pdB; S.pdB = null; closeSheet(); if (b) { pdBookSave(b.i, b.id, b.lieu, b.sets, b.note); render(); } },
  pdRest: el => { const R = S.pdR; if (!R) return; R.v = pdRestSet(R.id, +el.dataset.v, R.day); renderSheet(); render(); },
  pdRestDay: () => { const R = S.pdR; if (!R) return; R.day = !R.day; pdRestFlip(R.id, R.day, R.v, R.base); renderSheet(); render(); },
  pdTime: el => { S.pdT = { name: el.dataset.v, m: 0 }; openSheet(pdTimeSheet); },
  pdTimeSet: el => { S.pdT.m = +el.dataset.v; renderSheet(); },
  pdTimeGo: () => { const T = S.pdT; if (!T) return; if (!T.m) { closeSheet(); S.tab = "workout"; pdStart(T.name, null); render(); window.scrollTo(0, 0); return; } T.P = pdPlan(T.name); T.L = pdFit(T.P, T.m); T.add = false; openSheet(pdCutSheet); },
  pdCut: el => { const x = S.pdT.L[+el.dataset.k], d = +el.dataset.v; x.n = d ? Math.min(10, Math.max(1, x.n + d)) : 0; renderSheet(); },
  pdCutMore: () => { S.pdT.add = true; renderSheet(); },
  pdCutAdd: el => { const x = S.pdT.L[+el.dataset.k]; x.n = Math.min(2, x.was); S.pdT.add = false; renderSheet(); },
  pdCutGo: () => { const T = S.pdT; S.pdT = null; closeSheet(); if (!T) return; S.tab = "workout"; pdStart(T.name, T.L); render(); window.scrollTo(0, 0); },
  pdTen: () => { const st = svSt(); if (st.focus) svClose(); closeSheet(); if (pdTen()) { render(); window.scrollTo(0, 0); } },
  pdTenOff: () => { pdTenOff(); render(); },
  pdPutBack: () => { pdRemettre(); render(); },
  pdWhenAsk: () => { if (pdKept()) openSheet(pdWhenSheet); },
  pdWhen: el => { const K = pdKept(), v = el.dataset.v; closeSheet(); if (!K) return;
    if (v === "today") { const r = pdKeptToday(K.id); render(); if (r) pdToast(r.t, r.undo); }
    else if (v === "later") { const u = pdKeptSet(K.id, { later: Date.now(), day: null }); render(); pdToast(K.n > 1 ? "Gardés pour un autre jour" : "Gardé pour un autre jour", u); }
    else { const u = pdKeptSet(K.id, { no: Date.now() }); render(); pdToast(K.n > 1 ? "Oubliés, on n'en parle plus" : "Oublié, on n'en parle plus", u); } },
});
// remplacer d'un toucher ; des séries déjà notées : la même question qu'avant (elles restent notées)
function pdTakeAsk(i, id) {
  const w = liveWorkout(), e = w && w.ex[i]; if (!e) return; const bar = S.pdFromBar, n = (e.sets || []).length, st = svSt();
  const go = () => { closeSheet(); if (st.focus) svClose(); const r = pdTake(i, id); render(); if (r) pdSay(r.added ? `${r.name} ajouté sous ${r.old}` : `Remplacé par ${r.name}`, r.undo, ""); if (bar && REST.end) pdBar("", null); };
  if (!n) { go(); return; }
  S.varGo = go; openSheet(() => `<h2>${n > 1 ? `Tes ${n} séries de ${esc(pdName(e.id))} restent notées.` : `Ta série de ${esc(pdName(e.id))} reste notée.`}</h2><p class="sm mut">On continue avec ${esc(exAny(id).name)} ?</p>
    <div class="row"><button class="sec grow" data-act="closeSheet">Annuler</button><button class="grow" data-act="varGo">Continuer</button></div>`);
}

// ---------- le pont de l'appli iPhone / Android ----------
// les « Annuler » restent dans la page (pdX) : l'appli n'en garde que le texte
let pdX = null;
const pdRun = (r, t) => { pdX = r && r.undo ? r.undo : null; render(); return r ? { t: t || r.t || "", undo: !!pdX } : null; };
const PDX = {
  undo() { const u = pdX; pdX = null; const ok = u ? u() !== false : false; render(); return ok; },
  menu(i) { const L = pdLaterInfo(i), D = pdDb(i); const w = liveWorkout(), e = w && w.ex[i]; return { later: L ? L.nextName : null, db: D, ru: MTX.menu(i), hj: e ? hjInfo(e.id) : null }; },
  hj(i) { const w = liveWorkout(), e = w && w.ex[i], r = e ? hjSwap(e.id) : null; if (r) render(); return r ? r.said : null; }, // « Séparer » ou « Réunir les historiques » (exreunis.js)
  later(i) { const r = pdLater(i); return pdRun(r, r && `${r.name} passe après ${r.next}`); },
  ideas(i) { const v = pdIdeas(i); return v ? Object.assign(v, { rows: v.rows.map(r => Object.assign(r, { img: r.img ? exImg(r.img, 0) : null })) }) : null; },
  take(i, id) { const r = pdTake(i, id); return pdRun(r, r && (r.added ? `${r.name} ajouté sous ${r.old}` : `Remplacé par ${r.name}`)); },
  day(i) { const D = pdDayInfo(i), im = x => Object.assign({}, x, { img: exImgOf(x.id) ? exImg(exImgOf(x.id), 0) : null }); return D ? Object.assign(D, { a: im(D.a), b: im(D.b) }) : null; },
  always(i) { return pdRun(pdAlways(i)); },
  back(i) { const r = pdBack(i); return pdRun(r, r && `${r.t} : c'est remis`); },
  book(i) { const b = pdBook(i); return b ? Object.assign(b, { base: PD_SET, more: PD_MORE, grips: PD_GRIP }) : null; },
  bookSave(i, id, lieu, sets, note) { const ok = pdBookSave(i, id, lieu, sets || [], note); render(); return ok; },
  rest(i) { const w = liveWorkout(), e = w && w.ex[i]; return e ? { id: e.id, name: pdName(e.id), v: restDefault(e.id), base: pdRestPerm(e.id), day: !!(w.rests && w.rests[e.id]), list: PD_REST } : null; },
  restSet(id, v, day) { const x = pdRestSet(id, v, day); render(); return x; },
  restFlip(id, day, v, base) { pdRestFlip(id, day, v, base); render(); return true; },
  times(name) { return pdTimes(name); },
  fit(name, m) { const P = pdPlan(name); return P ? { min: m, k: P.k, set: PD.setSec, move: PD.moveSec, L: pdFit(P, m).map(x => ({ id: x.id, name: pdName(x.id), img: exImgOf(x.id) ? exImg(exImgOf(x.id), 0) : null, n: x.n, was: x.was, rest: x.rest, top: x.top })) } : null; },
  start(name, L) { const ok = pdStart(name, L || null); render(); return ok; },
  ten() { const ok = pdTen(); render(); return ok; },
  tenOff() { const ok = pdTenOff(); render(); return ok; },
  putBack() { const ok = pdRemettre(); render(); return ok; },
  // ce que l'écran de séance montre en plus (ajouté à la séance envoyée à l'appli)
  live(w) { return { ten: w.ten ? { end: w.ten.end } : null, puts: pdPuts(w).map(e => pdCut(pdName(e.id))) }; },
  ex(w, i) { const e = w.ex[i], s = pdSepHTML(w, i), N = fsVis(e) ? pdNext(w, i) : null; return { put: pdHide(w, i), tag: !!pdDay(w, e), later: pdLaterTag(w, i), book: pdHas(pdBook(i)), next: N ? { txt: N.txt, why: N.why } : null, sep: s ? { name: e.kept, vu: seaVu(e.kept), min: +(s.match(/<span>(\d+)/) || [])[1] || 0 } : null }; },
  dur(name) { const T = pdTimes(name); return T && T.times.length ? T.min : null; }
};

// ---------- branchements ----------
(function () {
  const su0 = svUndoShow; svUndoShow = function () { $$(".toast").forEach(x => x.remove()); return su0.apply(this, arguments); }; // un seul message à la fois
  svExMenuOpen = function (i, bar) { if (!bar) S.pdFromBar = false; S.pdI = i; openSheet(pdMenuSheet); };
  ACT.svRestAsk = el => { const w = liveWorkout(), e = w && w.ex[+el.dataset.i]; if (!e) return; S.pdR = { id: e.id, v: restDefault(e.id), base: pdRestPerm(e.id), day: !!(w.rests && w.rests[e.id]) }; openSheet(pdRestSheet); };
  // le repos du jour passe devant la durée de l'exercice
  const rd0 = restDefault; restDefault = function (id) { if (!pdNoDay) { const w = liveWorkout(), v = w && w.rests && w.rests[id]; if (v > 0) return v; } return rd0.apply(this, arguments); };
  // un nouveau repos : plus d'« Annuler » de l'ancien dans la barre
  const rs0 = restStart; restStart = function () { REST.pd = null; return rs0.apply(this, arguments); };
  // une série notée : l'exercice n'est plus « reporté »
  const sl0 = svLog; svLog = function (i) { const r = sl0.apply(this, arguments), w = liveWorkout(); if (w && w.ex[i] && w.ex[i].later && (w.ex[i].sets || []).length) updW(o => { delete o.ex[i].later; }); return r; };
  // « Ce qu'il restait » : le temps qui manque n'est pas un choix à garder (séries en moins, superset défait par un report, exercices gardés)
  const fl0 = fsLines; fsLines = function (w, U, r) {
    const cut = new Set(), kept = new Set(); let ss = false; (w.ex || []).forEach(e => { if (e.cut || e.alw) cut.add(e.id); if (e.kept) kept.add(e.id); if (e.ss0) ss = true; });
    return fl0.apply(this, arguments).filter(l => l.k !== "ch" || !((/^sets/.test(l.ch) && cut.has(l.id)) || (l.id && kept.has(l.id)) || (ss && /^ss[+-]/.test(l.ch)))); };
  // la séance finie ne garde aucune de ces marques
  const fw0 = ACT.finishW; ACT.finishW = function () { const w = liveWorkout(), M = ["put", "later", "cut", "alw", "ss0", "noteX", "ru"]; if (w && (w.ten || w.rests || (w.ex || []).some(e => M.some(k => k in e)))) updW(o => { delete o.ten; delete o.rests; o.ex.forEach(e => { if (e.ss0) e.ss = e.ss0; M.forEach(k => { delete e[k]; }); }); }); return fw0.apply(this, arguments); };
  // au départ : les exercices gardés pour aujourd'hui
  const sw0 = ACT.startW; ACT.startW = function () { const had = !!liveWorkout(), r = sw0.apply(this, arguments), K = !had && liveWorkout() ? pdKept() : null; if (K && K.day) pdKeptAdd(); return r; };
  // la prochaine séance compte les exercices gardés pour aujourd'hui (Accueil, onglet Séance, appli)
  const pn0 = progNext; progNext = function () { const nx = pn0.apply(this, arguments), K = nx && !liveWorkout() ? pdKept() : null; return K && K.day ? Object.assign({}, nx, { ex: nx.ex + K.n, min: nx.min ? nx.min + K.min : nx.min }) : nx; };
  // l'accueil : les petites cartes, au-dessus de la séance ; la durée devient un bouton
  const hs0 = homeSeaHTML; homeSeaHTML = function (s) {
    let h = hs0.apply(this, arguments); const eve = pdEveHTML(), K = pdHomeHTML();
    if (eve) h = h.includes('class="cfgo" data-act="cfFix"') ? h.replace(/(<button class="cfgo" data-act="cfFix")/, () => eve + '<button class="cfgo" data-act="cfFix"') : `<div class="pdwait" data-u="muscu">${eve}</div>` + h;
    if (s && s.kind === "next") { const m = String(s.sub).match(/~(\d+) min/), b = m ? pdDurHTML(s.name, +m[1]) : ""; if (b && h.includes('data-st="next"')) h = h.replace(`<span>${m[1]} min</span>`, () => b.replace(`>~${m[1]} min`, `>${m[1]} min`)); } // nouvel accueil (31/12) : « 6 exercices, 55 min ⌄ »
    return K + h; };
  // le temps qui reste, chaque seconde
  setInterval(() => { const el = document.getElementById("pdTen"), w = el && liveWorkout(); if (!w || !w.ten) return; el.textContent = pdTenTxt(w); if (pdTenLeft(w) <= 0) { const l = document.getElementById("pdTenL"); if (l) l.textContent = "Temps écoulé"; } }, 1000);
  // glisser l'en-tête d'un exercice vers la gauche : « Faire plus tard »
  let d = null; const end = () => { if (!d) return; const c = d; d = null; c.b.style.transform = ""; c.b.classList.remove("pdgl"); if (!c.on) return; S._svNoClick = Date.now(); window._pdNoClick = performance.now(); if (c.dx < -90) { S.pdFromBar = false; ACT.pdLater({ dataset: { i: c.i } }); } };
  document.addEventListener("pointerdown", ev => { const h = ev.target.closest && ev.target.closest(".svblk:not(.svss) > .svexh"), b = h && h.querySelector(".svdots"); if (!b || svEdit() || !pdLaterInfo(+b.dataset.i)) return; d = { b: h.parentElement, i: +b.dataset.i, x: ev.clientX, y: ev.clientY, dx: 0, on: false }; });
  document.addEventListener("pointermove", ev => { if (!d) return; const x = ev.clientX - d.x, y = ev.clientY - d.y; if (!d.on) { if (Math.abs(y) > 12) { d = null; return; } if (x > -14 || Math.abs(x) < Math.abs(y) * 1.5) return; d.on = true; d.b.classList.add("pdgl"); } d.dx = Math.min(0, Math.max(-140, x)); d.b.style.transform = `translateX(${d.dx}px)`; });
  document.addEventListener("pointerup", end); document.addEventListener("pointercancel", () => { if (d) d.dx = 0; end(); });
  document.addEventListener("click", ev => { if (window._pdNoClick && performance.now() - window._pdNoClick < 300 && ev.target.closest && ev.target.closest(".svexh")) { ev.stopPropagation(); ev.preventDefault(); } }, true);
})();
