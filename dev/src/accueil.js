// ===================== BLOC 2 · LIVRAISON A (01/12) : barre, Accueil « Aujourd'hui », Explorer, page Amis =====================
// Décidé avec Vuthy le 30/11 (maquettes accueil-valide et accueil-scanner-finir, inventaire de la navigation) :
// barre Accueil · Nutrition · Séance · Progrès · Explorer ; la Cuisine passe dans Nutrition (sélecteur « Journal | Cuisine ») ;
// le Scanner quitte la barre (reste dans « Ajouter » + bouton dans la carte des calories de l'Accueil).
// Les clés d'onglet internes ne changent pas : « Nutrition côté Cuisine » = S.tab "fridge" (tous les anciens liens marchent,
// le pont de l'app iPhone suit S.tab sans traduction). Nouveaux onglets : "explore", "amis". Chargé après theme.js.
// Contenu réel seulement : rien d'inventé (pas de faux amis, pas de fausses diètes) ; une rangée sans contenu n'existe pas.

// ---------- onglets ----------
const NAV_TABS = [["home", "Accueil"], ["nutrition", "Nutrition"], ["workout", "Séance"], ["progress", "Progrès"], ["explore", "Explorer"]];
const NAV_OF = { today: "nutrition", fridge: "nutrition", coach: "home", profile: "home", amis: "home", friends: "home", progs: "workout", rmuscu: "home" }; // onglet allumé
ICONS.nutrition = ICONS.today;
ICONS.explore = '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" fill="none"/><path d="M15.5 8.5l-2 5-5 2 2-5z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/>';
// dernier côté de Nutrition vu (réglage de l'appareil, comme le thème ; pas dans les données synchronisées)
function nutSide() { try { return localStorage.getItem("muscu_nside") === "fridge" ? "fridge" : "today"; } catch (e) { return "today"; } }
function nutSideSave(v) { try { if (localStorage.getItem("muscu_nside") !== v) localStorage.setItem("muscu_nside", v); } catch (e) {} }
// ACT.tab passe par ici : « nutrition » → le dernier côté ; data-sub = sous-onglet (Cuisine, Progrès) ; data-start = démarrer une séance
function tabResolve(el) {
  const d = (el && el.dataset) || {}; let v = d.v;
  if (v === "nutrition") v = nutSide();
  if (v === "amis" && S.tab !== "amis") S.amisFrom = S.tab;
  S.czUrgent = v === "fridge" && d.sub === "recettes" && !!d.urgent; // recettes « à finir vite » d'abord, seulement depuis l'Accueil
  if (d.home) S.day = todayKey(); // depuis l'Accueil ou Explorer : toujours aujourd'hui (pas le jour ouvert dans le Journal)
  if (d.sub && v === "fridge") S.kTab = d.sub;
  if (d.sub && v === "progress") S.progTab = d.sub;
  if (v === "progress") S.progSub = null; // la barre du bas et les tuiles ouvrent toujours l'écran principal de Progrès (bloc 3)
  if (d.start && !liveWorkout() && ACT.startW && program()[d.start]) ACT.startW({ dataset: { v: d.start } }); // la séance a pu être renommée ou retirée par une synchro
  return v;
}
function navTabsHTML() {
  const cur = NAV_OF[S.tab] || S.tab;
  return NAV_TABS.map(([k, l]) => `<button class="${cur === k ? "on" : ""}" data-act="tab" data-v="${k}"><svg viewBox="0 0 24 24">${ICONS[k]}</svg>${l}${k === "workout" && liveWorkout() ? " •" : ""}</button>`).join("");
}
// sélecteur en haut de Nutrition (data-act="tab" : l'app iPhone voit le changement et affiche le Journal natif)
function nutSegHTML(cur) {
  return `<div class="segtabs nseg" role="tablist">${[["today", "Journal"], ["fridge", "Cuisine"]].map(([k, l]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? "on" : ""}" data-act="tab" data-v="${k}">${l}</button>`).join("")}</div>`;
}
(function () {
  const vT = viewTodayN, vK = viewKitchen, r0_ = render;
  viewTodayN = function () { return nutSegHTML("today") + vT.apply(this, arguments); };
  viewKitchen = function () { return nutSegHTML("fridge") + vK.apply(this, arguments); };
  render = function () { if (S.tab === "today" || S.tab === "fridge") nutSideSave(S.tab); if (S.tab !== "fridge") S.czUrgent = false; return r0_.apply(this, arguments); };
})();

// ---------- Accueil : les données (sans HTML, testées dans testaccueil.py) ----------
const JOURS_LONG = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const capFr = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const mealSlot = m => /petit/i.test(m || "") ? "Petit-déj" : /d[ée]j/i.test(m || "") ? "Déjeuner" : /d[îi]n/i.test(m || "") ? "Dîner" : "Collation";
// prochain repas : le plat du plan de repas prévu ce jour de la semaine (pas encore mangé), sinon le repas suivant et sa part
function homeNextMeal(k, T) {
  let M = {}; try { M = mealShares(k, T); } catch (e) {}
  const meal = Object.keys(M).find(m => M[m].kcal > 0); if (!meal) return null;
  let dish = null;
  try {
    const P = Store.get("mealplan", null), wd = JOURS_LONG[parseKey(k).getDay()];
    const pd = (P && P.days || []).find(x => normN(x.day || "") === wd);
    const eaten = new Set((day(k).entries || []).map(e => normN(e.name)));
    const m = pd && (pd.meals || []).find(x => mealSlot(x.meal) === meal && !eaten.has(normN(x.name)));
    if (m) dish = m.name;
  } catch (e) {}
  return { meal, kcal: M[meal].kcal, dish };
}
// prochaine séance dans l'ordre du programme (décision du 30/11) : celle après la dernière faite ; séances vides et Séance libre ignorées.
// ~durée = moyenne réelle des 5 dernières de ce nom (rien si jamais faite ; séances de plus de 4 h ignorées : oubliées).
function homeNextSession() {
  if (typeof progNext === "function") return progNext(); // livraison B : programme actif, jours fixes
  const P = program(), names = Object.keys(P).filter(n => n !== "Séance libre" && (P[n].ex || []).length);
  if (!names.length) return null;
  const ws = workouts().filter(w => !w.live), last = ws.find(w => names.includes(w.name));
  const name = names[last ? (names.indexOf(last.name) + 1) % names.length : 0];
  const durs = ws.filter(w => w.name === name && w.end > w.start && sxDurMs(w, w.end) < 4 * 36e5).slice(0, 5).map(w => sxDurMs(w, w.end)); // sans les pauses
  const min = durs.length ? Math.max(5, Math.round(durs.reduce((a, b) => a + b, 0) / durs.length / 3e5) * 5) : null;
  return { name, ex: P[name].ex.length, min };
}
// « quelque chose est prévu dans la semaine » (semaine type, jour choisi, jours fixes, habitudes) : sinon, au premier lancement,
// l'Accueil propose la prochaine séance plutôt que « Repos »
function homeAnyPlan(k) {
  try {
    const p = profile(); if (Array.isArray(p.weekPlan) && p.weekPlan.some(Boolean)) return true;
    if (day(k).dayType) return true;
    if (typeof progFixedOn === "function" && progFixedOn(progAdv())) return true;
    return guessWeek().includes("muscu");
  } catch (e) { return false; }
}
function homeSession(k) {
  const lw = liveWorkout();
  if (lw) {
    const sh = (lw.ex || []).filter(e => !e.hidden), done = sh.filter(e => workSets(e).length).length;
    return { kind: "live", title: `Séance en cours · ${lw.name}`, sub: `${done}/${sh.length} exercices · ${lw.paused ? "en pause" : fmtDurH(sxDurMs(lw, Date.now()))}`, btn: "Reprendre" };
  }
  const tw = workouts().find(w => !w.live && dateKey(new Date(w.start)) === k);
  if (tw) { const n = (tw.ex || []).filter(e => workSets(e).length).length; return { kind: "fait", title: `Séance faite ✓ · ${tw.name}`, sub: `${n} exercice${n > 1 ? "s" : ""}${tw.end > tw.start ? ` · ${fmtDurH(sxDurMs(tw, tw.end))}` : ""}` }; }
  const nx = homeNextSession(); let type = "muscu";
  try { type = dayTypeInfo(k).type; } catch (e) {}
  if (type === "repos" && !homeAnyPlan(k)) type = "muscu"; // premier lancement, rien de prévu : on propose la prochaine séance
  if (type !== "muscu") { // jour de repos (ou de sport, de cardio) prévu : jamais une ligne vide
    let j = 1; for (; j <= 7; j++) { let t2 = "repos"; try { t2 = dayTypeInfo(addDays(k, j)).type; } catch (e) {} if (t2 === "muscu") break; }
    const when = j > 7 ? "" : j === 1 ? "demain" : JOURS_LONG[parseKey(addDays(k, j)).getDay()];
    const lab = type === "repos" ? "Repos" : `Jour ${((typeof DAY_TYPES !== "undefined" && DAY_TYPES[type]) || ["", type])[1].toLowerCase()}`;
    return { kind: "repos", title: lab, sub: when ? `prochaine séance ${when}${nx ? ` · ${nx.name}` : ""}` : "aucune séance prévue cette semaine" };
  }
  if (!nx) return { kind: "vide", title: "Séance", sub: "Ton programme n'a pas encore d'exercice", btn: "Ouvrir" };
  return { kind: "next", title: `Séance · ${nx.name}`, sub: [`${nx.ex} exercice${nx.ex > 1 ? "s" : ""}`, nx.min ? `~${nx.min} min` : ""].filter(Boolean).join(" · "), btn: "Commencer", start: nx.name };
}
// ---------- Accueil « C revue » (04/12, maquette validée par Vuthy) : la semaine en haut ----------
// États d'un jour : « done » (séance terminée), « sport » (activité notée : sport ou cardio), « miss » (jour passé prévu en muscu, rien
// fait), « » (repos, jours à venir : pas d'état « prévu »). Jamais de jour raté avant la 1re séance terminée (nouvel utilisateur,
// semaine type qu'on vient de régler), ni avant l'activation d'un programme à jours fixes. Lit plannedType et le choix manuel du
// journal, pas dayTypeInfo (que Nutrition fait passer un jour raté en « repos » : la pastille grise ne doit pas en dépendre).
const JOUR_L = ["L", "M", "M", "J", "V", "S", "D"];
// séances terminées par jour (la plus récente d'abord) et date de la 1re séance terminée
function homeIdx() {
  const by = {}; let floor = null, last = null, live = false; // workouts() : la plus récente d'abord
  workouts().forEach(w => { if (w.live) { live = true; return; } if (!w.start) return; const k = dateKey(new Date(w.start)); (by[k] = by[k] || []).push(w._id); floor = k; last = last || k; });
  return { by, floor, last, live };
}
function homeFloor() { return homeIdx().floor; }
// jour prévu en muscu : le type choisi à la main dans le journal, sinon la semaine type (ou les habitudes, ou les jours fixes)
function homePlanned(k) {
  const d = day(k); if (d.dayType && typeof DAY_TYPES !== "undefined" && DAY_TYPES[d.dayType]) return d.dayType === "muscu";
  try { return plannedType(k) === "muscu"; } catch (e) { return false; }
}
function homeDayState(k, I) {
  I = I || homeIdx();
  if ((I.by[k] || []).length) return "done";
  try { if (actType(day(k))) return "sport"; } catch (e) {}
  if (k >= todayKey() || !I.floor || k < I.floor) return "";
  try { if (progFixedOn(progAdv())) { const R = progRec(progActiveId()); if (R && R.actAt && k < R.actAt) return ""; } } catch (e) {}
  return homePlanned(k) ? "miss" : "";
}
function homeWeek(k = todayKey()) {
  const I = homeIdx(), m = weekKey(parseKey(k)), t = todayKey();
  return JOUR_L.map((l, i) => { const x = addDays(m, i); return { k: x, n: parseKey(x).getDate(), l, state: homeDayState(x, I), today: x === t, wids: I.by[x] || [] }; });
}
// séances prévues cette semaine : jours du programme actif (hors jours fixes), sinon les jours prévus en muscu ; un jour raté reste
// dans le total (« 2 / 4 » colle aux pastilles grises) ; jamais moins que les séances faites
function homePlanCount(k = todayKey()) {
  const m = weekKey(parseKey(k)), I = homeIdx(); let plan = 0, done = 0;
  for (let i = 0; i < 7; i++) { const x = addDays(m, i); if (homePlanned(x)) plan++; done += (I.by[x] || []).length; }
  try { const R = progRec(progActiveId()); if (R && R.days && !progFixedOn(progAdv())) plan = R.days; } catch (e) {}
  return Math.max(plan, done);
}
// « Ta semaine » › Poids moy. : moyenne des pesées de lundi à aujourd'hui (1 décimale), écart avec la moyenne de toute la
// semaine d'avant (null s'il manque l'une des deux) ; à l'écran l'écart reste gris (jamais rouge ni vert).
function homeWeight(k = todayKey()) {
  const m = weekKey(parseKey(k)), r1_ = n => Math.round(n * 10) / 10;
  const avg = (a, b) => { const v = []; for (let x = a; x <= b; x = addDays(x, 1)) { const w = +(Store.get("d-" + x)?.weight || 0); if (w) v.push(w); } return v.length ? v.reduce((t, w) => t + w, 0) / v.length : null; };
  const now = avg(m, k), prev = avg(addDays(m, -7), addDays(m, -1));
  return { avg: now == null ? null : r1_(now), diff: now == null || prev == null ? null : r1_(now - prev) };
}
// « Records de la semaine » : les mêmes lignes que l'écran Records (« Cette semaine »), les plus récentes d'abord ;
// before = le meilleur du MÊME type avant cette séance (séances d'avant seulement, comme recordLog).
function homeRecBefore(e, done) {
  let p = null; done.filter(w => w.start < e.date).sort((a, b) => a.start - b.start)
    .forEach(w => (w.ex || []).forEach(x => { if (x.id === e.exId) p = recordPrior(statSets(x), p); }));
  if (!p) return "";
  const t = e.type;
  if (t === "charge" || t === "one") return e.mt === "lest" ? `+${mKg(p.maxW)}` : mKg(p.maxW);
  if (t === "reps") return mReps(p.maxR);
  if (t === "volume") return mKg(p.maxVol);
  if (t === "aid") return p.minAid > 0 ? `aide ${mKg(p.minAid)}` : "sans aide";
  if (t === "time") return fmtSec(p.maxSec);
  if (t === "dist") return `${mNum(p.maxKm)} km`;
  return "";
}
function homeWeekRecords(k = todayKey(), n = 3) {
  let done = [], ev = [];
  try { done = pgDone(); const m = weekKey(parseKey(k)); ev = recordLog(done).ev.filter(e => dateKey(new Date(e.date)) >= m).sort(pgEvSort); } catch (e) { return { total: 0, list: [] }; }
  return { total: ev.length, list: ev.slice(0, n).map(e => ({ exId: e.exId, name: getEx(e.exId).name, type: e.type, label: e.label,
    k: dateKey(new Date(e.date)), setTxt: pgRecVal(e.set, e.mt), before: homeRecBefore(e, done) })) };
}
// Séance pas faite (version simple, §5.4) : seulement si Muscu fournit « Passer » (progSkipNext / progUnskip / progSkipInfo) ;
// rien aujourd'hui ni en cours ; pas en « jours fixes » ; le jour raté le plus récent parmi les 6 jours d'avant (au-delà, il
// porterait le même nom qu'aujourd'hui), après la dernière séance terminée, sans « Passer » fait depuis ce jour-là.
function homeMissed(k = todayKey()) {
  if (typeof progSkipNext !== "function" || typeof progUnskip !== "function" || typeof progSkipInfo !== "function") return null; // déclarées en const ou en function
  const I = homeIdx();
  if (I.live || (I.by[k] || []).length) return null;
  try { if (progFixedOn(progAdv())) return null; } catch (e) {}
  let sk = null; try { const s = progSkipInfo(); if (s && s.at) sk = dateKey(new Date(s.at)); } catch (e) {}
  for (let i = 1; i <= 6; i++) {
    const x = addDays(k, -i);
    if (I.last && x <= I.last) return null;
    if (homeDayState(x, I) === "miss") return sk && sk >= x ? null : { k: x, jour: JOURS_LONG[parseKey(x).getDay()] };
  }
  return null;
}
// aliments à finir vite (même règle que le frigo : 3 jours ou moins), le plus urgent d'abord
function homeFinish() {
  let it = []; try { it = fridgeItems().filter(expSoon).sort((a, b) => expDays(a) - expDays(b)); } catch (e) {}
  if (!it.length) return null;
  const when = i => { const d = expDays(i); return d < 0 ? "périmé" : d === 0 ? "aujourd'hui" : d === 1 ? "demain" : `${d} j`; };
  const txt = it.slice(0, 3).map((i, n) => `${n ? i.name : capFr(i.name)} (${when(i)})`).join(", ") + (it.length > 3 ? "…" : "");
  return { n: it.length, txt };
}
// 3 chiffres de la semaine : poids tendance (flèche sur 7 jours, écart sur 30 jours comme l'ancienne tuile), séances, records
function homeNums(k) {
  const tr = x => { try { return weightTrendAt(x).trend; } catch (e) { return null; } }, r1_ = n => Math.round(n * 10) / 10;
  const now = tr(k), w7 = tr(addDays(k, -7)), w30 = tr(addDays(k, -30));
  const last = now == null ? null : { t: now }, ws = { length: w30 == null ? 0 : 30 };
  const dw7 = now != null && w7 != null ? now - w7 : 0, dw30 = now != null && w30 != null ? now - w30 : null;
  const wk = weekKey(parseKey(k)), mine = workouts().filter(w => !w.live && dateKey(new Date(w.start)) >= wk && dateKey(new Date(w.start)) <= k);
  const plan = homePlanCount(k);
  let rec = 0; try { const R = workoutRecords(); mine.forEach(w => { rec += R[w._id] || 0; }); } catch (e) {}
  return [
    { k: "poids", l: "Poids", v: last ? r1_(last.t) : null, arrow: !last ? "" : dw7 > 0.2 ? "↗" : dw7 < -0.2 ? "↘" : "→", sub: dw30 == null || ws.length < 8 ? "" : `${dw30 > 0 ? "+" : dw30 < 0 ? "−" : ""}${fmtKg(Math.abs(r1_(dw30)))} kg / 30 j`, sub2: "corps" },
    { k: "semaine", l: "Semaine", done: mine.length, plan, sub2: "seances" },
    { k: "records", l: "Records", v: rec, sub2: "exos" }
  ];
}
function homeData() {
  const k = todayKey(); let t = { kcal: 0, p: 0, c: 0, f: 0 }, T = { kcal: 0, p: 0, c: 0, f: 0 };
  try { t = dayTotals(k); T = tDay(k); } catch (e) {}
  const wk = homeWeek(k), recs = homeWeekRecords(k);
  return {
    kcal: { left: Math.round((T.kcal || 0) - (t.kcal || 0)), eaten: Math.round(t.kcal || 0), goal: Math.round(T.kcal || 0) },
    mac: [["p", "Protéines"], ["c", "Glucides"], ["f", "Lipides"]].map(([m, l]) => ({ k: m, l, v: Math.round(t[m] || 0), goal: Math.round(T[m] || 0) })),
    next: homeNextMeal(k, T), sea: homeSession(k), fin: homeFinish(), nums: homeNums(k), amis: amisFeed().slice(0, 3),
    week: wk, wnum: { done: wk.reduce((t, d) => t + d.wids.length, 0), plan: homePlanCount(k), rec: recs.total, w: homeWeight(k) }, recs, miss: homeMissed(k)
  };
}

// ---------- Accueil : l'écran (maquette accueil-valide, écran 1) ----------
const nbFr = n => Math.round(n).toLocaleString("fr-FR").replace(/ | /g, " ");
function homeRingSVG(eaten, goal) {
  const s = 74, r = 30, c = 2 * Math.PI * r, p = goal ? Math.min(1, eaten / goal) : 0;
  return `<svg class="hring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke-width="9" class="hring-bg"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke-width="9" stroke-linecap="round" class="hring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 ${s / 2} ${s / 2})"/></svg>`;
}
const SCAN_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 9v6M10 9v6M13 9v6M17 9v6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
function homeHTML() {
  const H = homeData(), K = H.kcal;
  const ib = (tab, lab) => `<button class="ghost dsh-ib" data-act="tab" data-v="${tab}" aria-label="${lab}" title="${lab}"><svg viewBox="0 0 24 24">${ICONS[tab]}</svg></button>`;
  const big = K.left >= 0 ? `<div class="hcal-big">${nbFr(K.left)}</div><div class="hcal-sub">kcal restantes · ${nbFr(K.eaten)} / ${nbFr(K.goal)}</div>`
    : `<div class="hcal-big">+${nbFr(-K.left)}</div><div class="hcal-sub">kcal en plus · ${nbFr(K.eaten)} / ${nbFr(K.goal)}</div>`;
  const mac = H.mac.map(m => `<div class="hmac"><div>${m.l}</div><div>${m.v}/${m.goal}</div><span class="hbar"><i style="width:${m.goal ? Math.min(100, Math.round(100 * m.v / m.goal)) : 0}%"></i></span></div>`).join("");
  const next = H.next ? `<div class="hcal-next"><span>Prochain repas : <b>${esc(H.next.dish || H.next.meal)}</b>${H.next.dish ? "" : ` · ≈ ${H.next.kcal} kcal`}</span><button data-act="openAdd" data-v="${esc(H.next.meal)}" data-home="1">＋ Noter</button></div>` : "";
  const cal = `<div class="hcal" data-u="nutrition" data-act="tab" data-v="today" data-home="1" role="button" tabindex="0" aria-label="Ouvrir le journal Nutrition">
    <div class="hcal-top"><div class="grow">${big}</div><button class="hcal-scan" data-act="scanHub" data-home="1" aria-label="Scanner un aliment" title="Scanner">${SCAN_SVG}</button>${homeRingSVG(K.eaten, K.goal)}</div>
    <div class="hmacs">${mac}</div>${next}</div>`;
  const s = H.sea;
  const btn = !s.btn ? "" : s.kind === "next" ? `<button data-act="tab" data-v="workout" data-start="${esc(s.start)}">${s.btn}</button>` : `<button data-act="tab" data-v="workout">${s.btn}</button>`;
  const sea = `<div class="hsea hmrow" data-u="muscu" data-act="tab" data-v="workout" role="button" tabindex="0"><div class="grow"><div class="hmrow-t">${esc(s.title)}</div><div class="hmrow-s">${esc(s.sub)}</div></div>${btn}</div>`;
  const fin = H.fin ? `<div class="hfin hmrow" data-u="cuisine"><div class="grow"><div class="hmrow-t">🥬 ${H.fin.n} aliment${H.fin.n > 1 ? "s" : ""} à finir vite</div><div class="hmrow-s">${esc(H.fin.txt)}</div></div><button class="hlink" data-act="tab" data-v="fridge" data-sub="recettes" data-urgent="1">Recettes ›</button></div>` : "";
  const num = c => {
    const v = c.k === "poids" ? (c.v == null ? "—" : `${fmtKg(c.v)} kg ${c.arrow}`) : c.k === "semaine" ? (c.plan ? `${c.done} / ${c.plan}` : `${c.done}`) : `${c.v} 🏆`;
    const sub = c.k === "poids" ? c.sub : c.k === "semaine" ? `séance${(c.plan || c.done) > 1 ? "s" : ""}` : "cette semaine";
    return `<button class="hnum" data-k="${c.k}" data-act="tab" data-v="progress" data-sub="${c.sub2}"><span class="hnum-l">${c.l}</span><span class="hnum-v">${v}</span>${sub ? `<span class="hnum-s">${esc(sub)}</span>` : ""}</button>`;
  };
  const amis = H.amis.length ? `<div class="hamis"><div class="row between"><h3 class="hsec">Tes amis</h3><button class="hlink" data-act="amisOpen">Tout voir ›</button></div>
    <div class="havs">${H.amis.map(a => { const K2 = amKind(a.kind); return `<button class="hav" data-u="${K2[1]}" data-act="amisOpen"><span>${esc(a.who)} · ${esc(a.title || K2[0])}</span></button>`; }).join("")}</div></div>` : "";
  return `${statusBanner()}<div class="row between hhead"><h1>Aujourd'hui</h1><div class="row" style="gap:2px">${ib("coach", "Coach")}${ib("profile", "Profil")}</div></div>
    ${cal}${sea}${fin}<div class="hnums">${H.nums.map(num).join("")}</div>${amis}`;
}

// ---------- Explorer (maquette accueil-valide, écran 3) ----------
// Contenu réel : Programmes = « Fait pour moi » (le générateur) + le catalogue quand il existera (livraison B, progCatalogCards) ;
// Recettes = tes recettes et idées gardées, les plus mangées d'abord ; Diètes = rangée absente (aucune diète n'existe encore).
function exploreItems() {
  const prog = [{ u: "muscu", t: "✨ Fait pour moi", s: "Un programme pour ta salle et ton temps", act: "genOpen", q: "programme générateur fait pour moi salle" }];
  if (typeof progCatalogCards === "function") prog.push(...progCatalogCards());
  let rec = []; try { rec = czRecipes(); } catch (e) {}
  const use = {}; try {
    for (let i = 0; i < 90; i++) (day(addDays(todayKey(), -i)).entries || []).forEach(e => { const n = normN(e.name); use[n] = (use[n] || 0) + 1; if (e.recipeId) use["#" + e.recipeId] = (use["#" + e.recipeId] || 0) + 1; });
  } catch (e) {}
  const n = r => (use["#" + r.id] || 0) + (use[normN(r.name)] || 0);
  const recipes_ = rec.map(r => ({ r, n: n(r) })).sort((a, b) => b.n - a.n || a.r.name.localeCompare(b.r.name)).map(({ r }) => ({
    u: "cuisine", t: r.name, s: r.per && r.per.kcal ? `${Math.round(r.per.kcal)} kcal · P ${Math.round(r.per.p)} g` : "", q: r.name + " " + (r.ings || []).map(i => i.name).join(" "),
    act: r.kind === "perso" ? "recPick" : "tab", v: r.kind === "perso" ? r.id : "fridge", sub: r.kind === "perso" ? "" : "recettes" }));
  const diets = typeof dietCards === "function" ? dietCards() : [];
  return [["Programmes", prog], ["Diètes", diets], ["Recettes", recipes_]].filter(([, l]) => l.length);
}
const xCard = c => `<button class="xcard" data-u="${c.u}" data-act="${c.act}"${c.act === "recPick" ? ` data-home="1"` : ""}${c.v ? ` data-v="${esc(c.v)}"` : ""}${c.sub ? ` data-sub="${c.sub}"` : ""}><b>${esc(c.t)}</b>${c.s ? `<span>${esc(c.s)}</span>` : ""}</button>`;
function exploreBodyHTML() {
  const rows = exploreItems(), q = normN(S.xq || "");
  if (q) {
    const hits = rows.map(([h, l]) => [h, l.filter(c => normN(c.t + " " + (c.q || "")).includes(q))]).filter(([, l]) => l.length);
    return hits.length ? hits.map(([h, l]) => `<div class="xrow"><h3 class="hsec">${h}</h3><div class="xgrid">${l.map(xCard).join("")}</div></div>`).join("")
      : `<p class="mut sm" style="margin:12px 4px">Rien trouvé pour « ${esc(S.xq)} ».</p>`;
  }
  return rows.map(([h, l]) => `<div class="xrow"><h3 class="hsec">${h}</h3><div class="xscroll">${l.map(xCard).join("")}</div></div>`).join("");
}
function viewExplore() {
  return `${statusBanner()}<h1>Explorer</h1>
    <div class="xsearch"><input id="xq" type="search" placeholder="Programmes, diètes, recettes…" value="${esc(S.xq || "")}" autocomplete="off" enterkeyhint="search"></div>
    <div id="xres">${exploreBodyHTML()}</div>
    <button class="xamis" data-act="tab" data-v="amis">👥 Amis ›</button>`;
}
document.addEventListener("input", e => { if (e.target && e.target.id === "xq") { S.xq = e.target.value; const r = document.getElementById("xres"); if (r) r.innerHTML = exploreBodyHTML(); } });

// ---------- Amis (maquette accueil-valide, écran 2) ----------
// Le code des Amis (friends.js, branche sec/amis) n'est pas encore fusionné et le serveur n'est pas installé :
// tant que frOn() n'existe pas ou est faux, la page montre un état vide honnête et l'Accueil n'a pas de rangée « Tes amis ».
const AM_KIND = { workout: ["Séance", "muscu"], recipe: ["Recette", "cuisine"], meal: ["Repas", "cuisine"], diet: ["Diète", "nutrition"], program: ["Programme", "muscu"], tip: ["Astuce", "commun"] };
const amKind = k => Object.prototype.hasOwnProperty.call(AM_KIND, k) ? AM_KIND[k] : AM_KIND.tip;
const AM_FILTERS = [["all", "Tout"], ["workout", "Séances"], ["recipe", "Recettes"], ["diet", "Diètes"], ["program", "Programmes"], ["tip", "Astuces"]];
function amisOn() { try { return typeof frOn === "function" && !!frOn() && typeof FR !== "undefined" && typeof frFriends === "function"; } catch (e) { return false; } }
// tous les partages de tous les amis, les plus récents d'abord (adaptateur pour friends.js : FR.shares[uid], frFriends())
function amisFeed() {
  if (!amisOn()) return [];
  const out = [], ppl = frFriends() || [];
  ppl.forEach(p => {
    const l = FR.shares && FR.shares[p.user_id];
    if (!l && typeof frLoadShares === "function") { S._amL = S._amL || {}; if (!S._amL[p.user_id]) { S._amL[p.user_id] = 1; setTimeout(() => frLoadShares(p.user_id), 0); } }
    (l || []).forEach(s => out.push(Object.assign({}, s, { who: p.pseudo, uid: p.user_id })));
  });
  return out.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
}
function viewAmis() {
  const on = amisOn(), all = amisFeed(), f = S.amisF || "all";
  const list = all.filter(s => f === "all" || s.kind === f || (f === "recipe" && s.kind === "meal"));
  const head = `<div class="row between amhead"><div class="row" style="gap:6px;align-items:center"><button class="ghost amback" data-act="amisBack" aria-label="Retour">‹</button><h1 style="margin:0">Amis</h1></div>${on && ACT.frInvite ? `<button class="ghost hlink" data-act="frInvite">＋ Inviter</button>` : ""}</div>`;
  if (!all.length) return `${statusBanner()}${head}<div class="card amempty"><div class="amempty-i">👥</div><p><b>Ajoute un ami avec son code pour voir ses partages</b></p>
    <p class="xs mut">Séances, recettes, diètes, programmes : tu pourras les copier en 1 tap.${on ? "" : " Les Amis ne sont pas encore activés dans l'app : il faut d'abord activer les comptes (on le fera ensemble)."}</p></div>`;
  const card = s => { const K = amKind(s.kind);
    return `<div class="amcard" data-u="${K[1]}">${s.photo ? `<img class="amph" src="${esc(s.photo)}" alt="">` : ""}<div class="row between" style="gap:8px;align-items:center"><div class="grow sm"><span class="amtag">${K[0].toUpperCase()}</span> <b>${esc(s.who)}</b> · ${esc(s.title || "")}${s.summary ? ` · ${esc(s.summary)}` : ""}</div>${s.kind !== "tip" ? `<button class="hlink" data-act="amisCopy" data-v="${esc(s.id)}" data-uid="${esc(s.uid)}">Copier</button>` : ""}</div></div>`; };
  return `${statusBanner()}${head}<div class="chips amchips">${AM_FILTERS.map(([k, l]) => `<button class="chip ${k === f ? "on" : ""}" data-act="amisF" data-v="${k}">${l}</button>`).join("")}</div>
    ${list.map(card).join("") || `<p class="mut sm" style="margin:8px 4px">Rien de ce type pour l'instant.</p>`}`;
}
(function () {
  ["openAdd", "scanHub", "recPick"].forEach(k => { const f0 = ACT[k]; if (typeof f0 !== "function") return; ACT[k] = function (el) { if (el && el.dataset && el.dataset.home) S.day = todayKey(); return f0.apply(this, arguments); }; });
})();
Object.assign(ACT, {
  amisOpen: () => ACT.tab({ dataset: { v: "amis" } }),
  amisBack: () => { const v = S.amisFrom && S.amisFrom !== "amis" ? S.amisFrom : "home"; S.amisFrom = null; ACT.tab({ dataset: { v } }); },
  amisF: el => { S.amisF = el.dataset.v; render(); },
  amisCopy: el => { if (!ACT.frCopy) return; S.frView = el.dataset.uid; ACT.frCopy(el); }
});
