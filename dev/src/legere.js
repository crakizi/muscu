// ===================== LA SEMAINE LÉGÈRE (lot 5 du cahier « la séance et les réglages », 31/12/2026) =====================
// On ne dit plus « décharge » mais « semaine légère » : 7 jours, mêmes kilos, moitié moins de séries (ou, au choix, 40 % de kilos en moins).
// Quand la proposer : si je fatigue (fatigue.js, règles inchangées), à date fixe (toutes les 6 semaines), ou jamais. Toujours une proposition : rien ne part seul.
// Document « deload » (déjà là avant) : until, last, hist, snooze ; ajoutés : offW (semaine du programme finie plus tôt), offD (son dernier jour léger), bye (« on repart » déjà vu).
// Profil : slWhen (fat | date | never), slFrom (jour où « À date fixe » a été choisi), slHow (sets | kg).
// Séance : w.light (déjà là avant : « Séance légère » juste aujourd'hui) ; à la fin, une séance faite légère garde w.light = true et ne sert plus de
// repère pour la suite : ni les kilos conseillés, ni « Précédent », ni la durée habituelle, ni le nombre de séries.
// Moteur commun : l'appli iPhone / Android appelle SLX (mobile/src/data/bridge.ts).
const SL = { days: 7, more: 3, weeks: 6, kg: 0.6 };
const slWhen = () => (["date", "never"].includes(profile().slWhen) ? profile().slWhen : "fat");
const slHow = () => (profile().slHow === "kg" ? "kg" : "sets");
const slWhat = () => (slHow() === "kg" ? "40 % de kilos en moins" : "moitié moins de séries");
// séries d'une séance légère ; en « moins de kilos », seuls les exercices sans kilos (reps, durée…) perdent des séries
// 3 séries : 2 puis 1, en alternance dans l'ordre du programme, pour que la séance entière fasse vraiment la moitié (18 → 9)
function slSets(n, id, list) {
  if (slHow() === "kg" && mtOf(id) === "wr") return n;
  const w = liveWorkout(), P = list || ((w && program()[w.name]) || {}).ex || [];
  return n % 2 && P.indexOf(id) % 2 === 1 ? Math.max(1, (n - 1) / 2) : prDeloadSets(n);
}
const slDoc = () => Store.get("deload", {}) || {};
const slWrite = p => { const old = clone(slDoc()), o = Object.assign(clone(old), p); Object.keys(o).forEach(k => { if (o[k] == null) delete o[k]; }); Store.set("deload", o); return () => { Store.set("deload", old); return true; }; };
const slProg = k => { const A = progAdv(), R = progRec(progActiveId()), w = R && R.actAt ? prWeek(R.actAt, k) : null; return !!(A.deload && prDeloadWeek(w, A.every)); };

// ---------- où on en est ----------
// { until, start, day, days, left, prog } pendant une semaine légère, sinon null (la « séance légère » d'aujourd'hui n'en est pas une)
function slNow() {
  const P = slDoc(), t = todayKey(); let start, until, prog = false;
  if (P.until && P.until >= t) { until = P.until; start = P.last && P.last <= t ? P.last : addDays(until, 1 - SL.days); }
  else { const m = weekStartKey(t); if (!slProg(t) || P.offW === m) return null; prog = true; start = m; until = addDays(m, 6); }
  const days = daysBetweenK(start, until) + 1, day = Math.min(days, Math.max(1, daysBetweenK(start, t) + 1)); return { until, start, day, days, left: days - day + 1, prog };
}
// la semaine légère couvrait-elle ce jour-là ? Une séance suit le jour où elle a commencé, même finie après minuit ou fermée toute seule
function slOnDay(k) {
  const P = slDoc(); if (P.until && k <= P.until && k >= (P.last || addDays(P.until, 1 - SL.days))) return true;
  return slProg(k) && (P.offW !== weekStartKey(k) || (!!P.offD && k <= P.offD));
}
// la prochaine date fixe : 6 semaines après la dernière semaine légère (ou après le jour où on l'a demandé)
function slDue() { const P = slDoc(), a = [P.last, profile().slFrom].filter(Boolean).sort().pop(); return a ? addDays(a, SL.weeks * 7) : null; }
function slStart() { const P = slDoc(), t = todayKey(); return slWrite({ until: addDays(t, SL.days - 1), last: t, hist: [...(P.hist || []), t], snooze: null, bye: null }); }
// la sienne et celle du programme en même temps : les deux s'arrêtent d'un coup
function slStop() { const N = slNow(), t = todayKey(), y = addDays(t, -1); if (!N) return null; const m = slProg(t) ? { offW: weekStartKey(t), offD: y } : {}; return slWrite(Object.assign(m, { bye: y }, N.prog ? { last: N.start } : { until: y })); }
function slMore() { const N = slNow(); return N ? slWrite({ until: addDays(N.until, SL.more), last: N.start, bye: null }) : null; }
const slSnooze = () => slWrite({ snooze: addDays(todayKey(), 6) });

// ---------- ce que ça change, avec de vrais chiffres ----------
const slSecs = (L, k) => L.reduce((s, x) => s + pdSecs(x[k], x.rest), 0);
// { name, sets, light, min, minL } de la prochaine séance ; null sans programme
function slShow(name) {
  const nx = name || (progNext() || {}).name, t = nx && (progCur()[nx] || program()[nx]); if (!t || !(t.ex || []).length) return null;
  const L = t.ex.map(id => { const n = Math.max(1, planSets(t, id)); return { n, l: slSets(n, id, t.ex), rest: restDefault(id) }; }), min = slMin0(nx), r = slSecs(L, "l") / slSecs(L, "n");
  return { name: nx, sets: L.reduce((s, x) => s + x.n, 0), light: L.reduce((s, x) => s + x.l, 0), min, minL: min ? Math.max(5, Math.round(min * r / 5) * 5) : null };
}
let slMin0 = () => null; // la durée habituelle, sans l'allègement (posée plus bas)
// « On repart à 82,5 kg » : le premier gros exercice de la prochaine séance
function slBackKg() { const nx = progNext(), t = nx && progCur()[nx.name]; if (!t) return null; const id = t.ex.find(q => restClass(q) === "gros" && mtOf(q) === "wr") || t.ex.find(q => mtOf(q) === "wr"), s = id ? suggestion(id) : null; return s && s.w > 0 && s.kind !== "light" ? svWTxt(svLb() ? uWSnap(s.w) : s.w) : null; }
// finie depuis moins de 7 jours, pas encore dit, aucune séance normale depuis : { kg }
function slEnd() {
  if (slNow() || liveWorkout()) return null; const P = slDoc(), t = todayKey(), m = weekStartKey(t), pw = addDays(m, -7); let end = P.until && P.until < t ? P.until : null;
  if (slProg(addDays(m, -1)) && P.offW !== pw) { const y = addDays(m, -1); if (!end || y > end) end = y; }
  if (!end || (P.bye && P.bye >= end) || daysBetweenK(end, t) > 7) return null; const t1 = parseKey(addDays(end, 1)).getTime();
  return workouts().some(w => !w.live && w.start >= t1) ? null : { end, kg: slBackKg() };
}

// ---------- juste aujourd'hui (la séance en cours) ----------
function slToday(on) {
  const w = liveWorkout(); if (!w) return null; const id = w._id, was = w.light, P = w.ex.map(e => (e.pend ? clone(e.pend) : null)), real = isDeloadReal2();
  updW(o => { if (on === real) delete o.light; else o.light = on; delete o.slX;
    // les lignes à faire pas encore touchées suivent ; ce qui est commencé, tapé ou choisi à la main reste
    o.ex.forEach(e => { if (Array.isArray(e.pend) && !(e.sets || []).length && !e.cut && !e.kept && !e.alw && e.pend.every(p => p.w == null && p.r == null && p.sec == null && p.km == null)) delete e.pend; }); });
  return () => { const x = liveWorkout(); if (!x || x._id !== id) return false; updW(o => { if (was == null) delete o.light; else o.light = was; o.ex.forEach((e, i) => { if (P[i] && !e.pend && !(e.sets || []).length && w.ex[i] && w.ex[i].id === e.id) e.pend = P[i]; }); }); return true; };
}
const isDeloadReal2 = () => { const w = liveWorkout(); return w ? slOnDay(dateKey(new Date(w.start))) : !!slNow(); };

// ---------- dessin ----------
const slI = lab => `<button class="sli" data-act="slInfo" aria-label="${lab}">i</button>`;
const slX = (act, lab) => `<button class="cfx" data-act="${act}" aria-label="${lab}">✕</button>`;
const slBars = N => `<span class="slbars" aria-hidden="true">${Array.from({ length: N.days }, (_, k) => `<i class="${k < N.day ? "on" : ""}"></i>`).join("")}</span>`;
const slDay = N => `Jour ${N.day} sur ${N.days}`;
// l'accueil : une ligne pour proposer, une petite carte pendant, une carte à la fin. k : Kettle (jamais deux à l'écran)
function slHomeHTML(k) {
  if (liveWorkout()) return ""; const N = slNow(), im = k ? fsImg("content", "cfk") : "";
  if (N) return `<button class="cfait slw" data-u="muscu" data-act="slOpen">${im}<span class="grow"><b>Semaine légère</b><span>${slDay(N)} ›</span>${slBars(N)}</span></button>`;
  if ((deloadAdvice() || {}).advise) return `<div class="cfait sll" data-u="muscu">${im}<div class="grow"><b>Semaine légère</b>${slI("Une semaine légère, explication")}</div><button class="cfgo" data-act="deloadStart">C'est parti</button>${slX("deloadSnooze", "Pas maintenant")}</div>`;
  const E = slEnd(); return E ? `<div class="cfait sle" data-u="muscu">${im}<div class="grow"><b>Semaine légère terminée</b><span>${slEndTxt(E)}</span><button class="cfgo" data-act="slBye" data-v="go">C'est parti</button></div>${slX("slBye", "Fermer")}</div>` : "";
}
const slEndTxt = E => `<span>${slHow() === "kg" ? "Tes kilos reviennent." : "Tes séries reviennent."}</span>${E.kg ? ` <span>On repart à ${esc(E.kg)}.</span>` : ""}`;
const slTiles = () => (slHow() === "kg" ? [["🏋️", "−40 % de kilos"], ["=", "mêmes séries"], ["🔋", "sans forcer"]] : [["🏋️", "mêmes kilos"], ["½", "moitié des séries"], ["⏱", "plus court"]]);
// l'onglet Séance : la grande carte pour proposer, la petite pendant
function slCardHTML(A) {
  if (A.active) return slHomeHTML(true);
  return `<div class="cfait slb" data-u="muscu"><div class="slbt">${fsImg("content", "cfk")}<div class="grow"><b>On se repose un peu ?</b>${slI("Pourquoi une semaine légère")}</div>${slX("deloadSnooze", "Pas maintenant")}</div>
    <div class="slt">${slTiles().map(([i, a]) => `<span><i aria-hidden="true">${i}</i><b>${a}</b></span>`).join("")}</div><button class="cfgo" data-act="deloadStart">Semaine légère</button></div>`;
}
function slInfoSheet() {
  const X = slShow(), A = deloadAdvice(), kg = slHow() === "kg", row = (i, a, b) => `<div class="pdr"><i class="slic" aria-hidden="true">${i}</i><span class="grow"><b>${a}</b><span>${b}</span></span></div>`, why = A && A.why && A.why.length ? A.why : null;
  return `<div class="pdm pdlow" data-u="muscu"><h2>Une semaine légère</h2>${row("🏋️", kg ? "40 % de kilos en moins" : "Mêmes kilos", kg ? "Tu ne forces pas" : "Tu gardes tes charges")}
    ${kg ? row("=", "Mêmes séries", "Ta séance dure pareil") : row("½", "Moitié moins de séries", X && X.light < X.sets ? `${fsPl(X.sets, "série")} deviennent ${X.light}` : "Au moins une par exercice")}
    ${!kg && X && X.min && X.minL < X.min ? row("⏱", "Plus court", `Ta séance de ${fmtDurH(X.min * 6e4)} passe à environ ${fmtDurH(X.minL * 6e4)}`) : ""}
    ${why ? `<p class="slwhy"><b>Pourquoi maintenant :</b> ${why.map(x => `<span>${esc(x)}</span>`).join(", ")}.</p>` : ""}<p>Pendant 7 jours. Après, tout revient comme avant.</p>${slNow() ? "" : `<button class="pdgo" data-act="deloadStart">C'est parti</button>`}</div>`;
}
const slLeftTxt = N => (N.left > 1 ? `Encore ${N.left} jours` : "Dernier jour");
function slOpenSheet() {
  const N = slNow(); if (!N) return ""; const j = JOURS_LONG[parseKey(addDays(N.until, 1)).getDay()];
  return `<div class="pdm pdlow" data-u="muscu"><h2>Semaine légère</h2><p><span>${slLeftTxt(N)}.</span> <span>${slHow() === "kg" ? `Tes kilos reviennent ${j}.` : `Tes séries reviennent ${j}.`}</span></p>${slBars(N)}
    <button class="pdgo" data-act="closeSheet">Continuer</button><button class="pdsec" data-act="deloadStop">Finir plus tôt</button><button class="pdlink" data-act="slMore">Ajouter 3 jours</button></div>`;
}
// dans la séance : un bandeau, une croix
const slBandOn = w => !!w && isDeload() && !w.slX && !w.ten;
const slBandT = w => (w.light && !slOnDay(dateKey(new Date(w.start))) ? "Séance légère" : "Semaine légère");
const slBandHTML = w => (slBandOn(w) ? `<div class="wuline ok slband"><span class="grow"><b>${slBandT(w)}</b><span>Garde 3 reps en réserve</span></span><button class="wux" data-act="slBand" aria-label="Cacher ce message">✕</button></div>` : "");
const slMenuT = () => (isDeload() ? ["Séance normale", "Juste aujourd'hui, toutes tes séries"] : ["Séance légère", `Juste aujourd'hui, ${slWhat()}`]);
const slMenuHTML = w => { if (!w || w.past || w.ten) return ""; const [a, b] = slMenuT(); return `<button data-act="slToday"><span class="wumi">🪶 <span>${a}</span></span><span class="xs mut">${b}</span></button>`; };

// ---------- actions ----------
const slSay = { start: "Semaine légère, pendant 7 jours", stop: "Semaine légère finie, tout revient comme avant", more: "3 jours de plus", snooze: "D'accord, on en reparle dans une semaine" };
const slDo = (k, f) => { const u = f(); closeSheet(); render(); if (u) pdToast(slSay[k], u); };
Object.assign(ACT, {
  deloadStart: () => { if (!slNow()) slDo("start", slStart); },
  deloadStop: () => slDo("stop", slStop),
  deloadSnooze: () => slDo("snooze", slSnooze),
  slMore: () => slDo("more", slMore),
  slOpen: () => { if (slNow()) openSheet(slOpenSheet); },
  slInfo: () => openSheet(slInfoSheet),
  slBye: el => { const E = slEnd(); if (E) slWrite({ bye: E.end }); if (el.dataset.v === "go") { S.tab = "workout"; window.scrollTo(0, 0); } render(); },
  slBand: () => updW(o => { o.slX = 1; }),
  slToday: () => { const on = !isDeload(), u = slToday(on); closeSheet(); render(); if (u) svUndoShow(on ? "Séance légère aujourd'hui" : "Séance normale aujourd'hui", u); },
  slWhen: el => { const v = el.dataset.v; if (v === slWhen()) return; rgSave({ fat: "semaine légère si tu fatigues", date: "semaine légère toutes les 6 semaines", never: "semaine légère jamais proposée" }[v], { slWhen: v, slFrom: v === "date" ? todayKey() : null }); }
});

// ---------- le pont de l'appli iPhone / Android ----------
let slU = null;
const slRun = (k, f) => { slU = f(); render(); return slU ? { t: slSay[k] || "", undo: true } : null; };
const SLX = {
  // l'onglet Séance : pendant (now), ou proposée (ask)
  card() { if (liveWorkout()) return null; const N = slNow(); if (N) return { now: Object.assign({}, N, { t: slDay(N), left: slLeftTxt(N), back: `Tes ${slHow() === "kg" ? "kilos" : "séries"} reviennent ${JOURS_LONG[parseKey(addDays(N.until, 1)).getDay()]}.` }) }; return (deloadAdvice() || {}).advise ? { ask: slTiles() } : null; },
  what() { return slWhat(); },
  info() { const X = slShow(), A = deloadAdvice(), kg = slHow() === "kg"; return { kg, sets: X && X.light < X.sets ? { a: X.sets, b: X.light } : null, min: !kg && X && X.min && X.minL < X.min ? { a: fmtDurH(X.min * 6e4), b: fmtDurH(X.minL * 6e4) } : null, why: (A && A.why) || [], on: !!slNow() }; },
  live(w) { const m = w.past || w.ten ? null : slMenuT(); return { band: slBandOn(w) ? slBandT(w) : null, menu: m ? { t: m[0], s: m[1] } : null }; },
  start() { return slNow() ? null : slRun("start", slStart); }, stop() { return slRun("stop", slStop); }, more() { return slRun("more", slMore); }, snooze() { return slRun("snooze", slSnooze); },
  band() { updW(o => { o.slX = 1; }); return true; },
  today() { const on = !isDeload(); slU = slToday(on); render(); return slU ? { t: on ? "Séance légère aujourd'hui" : "Séance normale aujourd'hui", undo: true } : null; },
  undo() { const u = slU; slU = null; const ok = u ? u() !== false : false; render(); return ok; }
};

// ---------- réglages : Séance › Semaine légère (reglages.js) ----------
RG_PAGES.legere = { t: "Semaine légère", up: "seance", s: () => [{ h: "Comment alléger", r: [{ id: "slhow", nu: true, l: "Comment alléger", seg: true, opts: [["sets", "Les séries"], ["kg", "Les kilos"]], cur: slHow(), kw: "décharge deload séries kilos", set: v => { if (v !== slHow()) rgSave(v === "kg" ? "40 % de kilos en moins" : "moitié moins de séries", { slHow: v }); } }], f: slHow() === "kg" ? "40 % de kilos en moins, mêmes séries." : "Moitié moins de séries, mêmes kilos." }],
  html: s => { const N = slNow(), w = slWhen(), d = w === "date" && !N ? slDue() : null; return `<div role="radiogroup" aria-label="Quand te la proposer">${rgCard("slWhen", "fat", w === "fat", "bolt", "Si je fatigue", "Kettle le voit et me demande")}${rgCard("slWhen", "date", w === "date", "cal", "À date fixe", "Toutes les 6 semaines, Kettle me demande")}${rgCard("slWhen", "never", w === "never", "minus", "Jamais", "Je la lance moi-même")}</div>
    ${d ? rgFoot(d > todayKey() ? `La prochaine : ${fmtDay(d)}` : "Elle t'est proposée sur l'accueil.") : ""}${s}<button class="rgbtn wuaddr" data-act="${N ? "slOpen" : "slInfo"}">${N ? `${slLeftTxt(N)} ›` : "En faire une maintenant ›"}</button>`; } };
{ // les deux lignes dans Séance › Pendant la séance
  const s0 = RG_PAGES.seance.s; RG_PAGES.seance.s = () => { const L = s0(); L[0] = Object.assign({}, L[0], { r: L[0].r.concat([
    { id: "echauf", ic: "bolt", l: "Échauffement", v: wuOn() ? pdMinTxt(wuDur()) : "Caché", to: "echauf", kw: "warm up mouvements" },
    { id: "legere", ic: "moon", l: "Semaine légère", v: { fat: "Si je fatigue", date: "Toutes les 6 semaines", never: "Jamais" }[slWhen()], to: "legere", kw: "décharge deload repos fatigue" }]) }); return L; };
}

// ---------- branchements ----------
(function () {
  // quand la proposer
  const da0 = deloadAdvice; deloadAdvice = function () {
    const N = slNow(); if (N) return { active: true, until: N.until }; const P = slDoc(), t = todayKey(), v = slWhen(); if (v === "never" || (P.snooze && P.snooze >= t)) return null;
    if (v === "date") { const d = slDue(); return d && t >= d ? { advise: true, weeks: 0, why: [], date: true } : null; } return da0.apply(this, arguments); };
  // la semaine légère du programme, finie plus tôt
  const pd0 = progDeloadNow; progDeloadNow = function () { const w = liveWorkout(); if ((!w || w.light == null) && slDoc().offW === weekStartKey(todayKey())) return false; return pd0.apply(this, arguments); };
  // les séances légères ne servent pas de repère : kilos conseillés, nombre de séries
  let skip = 0; const only = f => function () { skip++; try { return f.apply(this, arguments); } finally { skip--; } };
  const eh0 = exerciseHistory; exerciseHistory = function () { const L = eh0.apply(this, arguments); if (!skip) return L; const F = L.filter(x => !(Store.get(x.wid) || {}).light); return F.length ? F : L; };
  planSets = only(planSets); workTop = only(workTop); stalled = only(stalled); exDraft = only(exDraft);
  const sg0 = only(suggestion); suggestion = function (id) {
    const s = sg0.apply(this, arguments); if (!s || s.kind === "first" || (s.mt && s.mt !== "wr") || !((s.kind === "off" ? s.top : s.w) > 0) || !isDeload()) return s;
    const top = s.kind === "back" || s.kind === "old" ? s.w : s.top > 0 ? s.top : s.w /* reprise après une pause : on allège la charge de reprise */, kg = slHow() === "kg", b = kg && barOf(id) ? barKg(barOf(id)) || 0 : 0, st = kg ? incOf(id, top) || 2.5 : 1, w = kg ? Math.min(top, Math.max(b, Math.round(top * SL.kg / st) * st)) : top;
    const o = Object.assign({}, s, { w: Math.round(w * 100) / 100, up: false, kind: "light", kg }); o.text = sugPill(o).goal; return o; };
  // la durée : l'habituelle, puis allégée pendant la semaine légère
  const sm0 = only(progSesMin); slMin0 = sm0; progSesMin = function (n) { const m = sm0.apply(this, arguments); if (!m || !isDeload()) return m; const X = slShow(n); return X && X.minL ? X.minL : m; };
  // la séance finie dit si elle était légère ; le bandeau caché ne reste pas
  const fw0 = ACT.finishW; ACT.finishW = function () { const w = liveWorkout(); if (w) { const l = isDeload(); if (l !== !!w.light || w.slX) updW(o => { delete o.slX; if (l) o.light = true; else delete o.light; }); } return fw0.apply(this, arguments); };
  // l'accueil : une petite carte, au-dessus de la séance ; un seul Kettle à la fois
  const hs0 = homeSeaHTML; homeSeaHTML = function () { const h = hs0.apply(this, arguments); return slHomeHTML(!h.includes('class="cfk"')) + h; };
})();
