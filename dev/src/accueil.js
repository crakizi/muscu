// ===================== BLOC 2 · LIVRAISON A (01/12) : barre, Accueil « Aujourd'hui », Explorer, page Amis =====================
// Décidé avec Vuthy le 30/11 (maquettes accueil-valide et accueil-scanner-finir, inventaire de la navigation) :
// barre Accueil · Nutrition · Séance · Progrès · Explorer ; la Cuisine passe dans Nutrition (sélecteur « Journal | Cuisine ») ;
// le Scanner quitte la barre (reste dans « Ajouter » + bouton dans la carte des calories de l'Accueil).
// Les clés d'onglet internes ne changent pas : « Nutrition côté Cuisine » = S.tab "fridge" (tous les anciens liens marchent,
// le pont de l'app iPhone suit S.tab sans traduction). Nouveaux onglets : "explore", "amis". Chargé après theme.js.
// Contenu réel seulement : rien d'inventé (pas de faux amis, pas de fausses diètes) ; une rangée sans contenu n'existe pas.

// ---------- onglets ----------
const NAV_TABS = [["home", "Accueil"], ["nutrition", "Nutrition"], ["workout", "Séance"], ["progress", "Progrès"], ["explore", "Explorer"]];
const NAV_OF = { today: "nutrition", fridge: "nutrition", coach: "home", profile: "home", amis: "home", friends: "home", progs: "workout", rmuscu: "home", douleurs: "home", budget: "nutrition", diete: "nutrition", recettes: "explore" }; // onglet allumé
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
  if (v === "fridge" && /^(recettes|idees)$/.test(S.kTab || "")) { v = "recettes"; S.rcV = "frigo"; S.rcFrom = S.tab; S.kTab = "frigo"; } // les recettes ont quitté la Cuisine (fiche.js)
  if (d.sub && v === "progress") S.progTab = d.sub;
  if (v === "home") S.homeSub = null; // la barre du bas ramène toujours à l'Accueil, pas à « Stats du jour »
  if (v === "progress") S.progSub = null; // la barre du bas et les tuiles ouvrent toujours l'écran principal de Progrès (bloc 3)
  if (d.start && !liveWorkout() && ACT.startW && program()[d.start]) ACT.startW({ dataset: { v: d.start } }); // la séance a pu être renommée ou retirée par une synchro
  return v;
}
function navTabsHTML() {
  const t0 = S.tab === "recette" ? (S.fi && S.fi.from) || "explore" : S.tab, cur = NAV_OF[t0] || t0; // fiche recette : l'onglet d'où elle vient
  // « Je m'en sers pour » (nouvel accueil, § 9, 26/12) : Nutrition seule → pas d'onglet Séance ; Muscu seule → pas d'onglet Nutrition.
  // Explorer et Profil restent pour tous. Les pages restent ouvrables par leurs liens : aucune donnée cachée ni supprimée.
  const M = typeof appMode === "function" ? appMode() : "both", off = M === "nutri" ? "workout" : M === "muscu" ? "nutrition" : "";
  const L = NAV_TABS.filter(([k]) => k !== off), on = cur === off ? (L.some(([k]) => k === "profile") ? "profile" : "home") : cur; // page de l'onglet absent (ouverte depuis le Profil) : Profil allumé
  return L.map(([k, l]) => `<button class="${on === k ? "on" : ""}" data-act="tab" data-v="${k}"><svg viewBox="0 0 24 24">${ICONS[k]}</svg>${l}${k === "workout" && liveWorkout() ? " •" : ""}</button>`).join("");
}
// sélecteur en haut de Nutrition (data-act="tab" : l'app iPhone voit le changement et affiche le Journal natif)
function nutSegHTML(cur) {
  return `<div class="segtabs nseg" role="tablist">${[["today", "Journal"], ["fridge", "Cuisine"]].map(([k, l]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? "on" : ""}" data-act="tab" data-v="${k}">${l}</button>`).join("")}</div>`;
}
(function () {
  const vT = viewTodayN, vK = viewKitchen, r0_ = render;
  const top = (h, cur) => { const sb = statusBanner(); return sb && h.startsWith(sb) ? sb + nutSegHTML(cur) + h.slice(sb.length) : nutSegHTML(cur) + h; }; // le bandeau d'état reste au-dessus, comme sur les autres onglets
  viewTodayN = function () { return top(vT.apply(this, arguments), "today"); };
  viewKitchen = function () { return top(vK.apply(this, arguments), "fridge"); };
  // un repas ajouté à un autre jour depuis l'Accueil emprunte S.day (homeDayAdd) : dès qu'on quitte l'Accueil, tout repart sur aujourd'hui
  render = function () { if (S.homeAddDay && S.tab !== "home") { if (S.day === S.homeAddDay) S.day = todayKey(); S.homeAddDay = null; } if (S.tab === "today" || S.tab === "fridge") nutSideSave(S.tab); czRedirige(); if (!["fridge", "recettes", "recette"].includes(S.tab)) S.czUrgent = false; return r0_.apply(this, arguments); };
})();

// ---------- Accueil : les données (sans HTML, testées dans testaccueil.py) ----------
const JOURS_LONG = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const capFr = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const mealSlot = m => /petit/i.test(m || "") ? "Petit-déj" : /d[ée]j/i.test(m || "") ? "Déjeuner" : /d[îi]n/i.test(m || "") ? "Dîner" : "Collation";
// prochain repas : le plat du plan de repas prévu ce jour de la semaine (pas encore mangé), sinon le repas suivant et sa part
function homeNextMeal(k, T) {
  let M = {}; try { M = mealShares(k, T); } catch (e) {}
  const meal = Object.keys(M).find(m => M[m].kcal > 0); if (!meal) return null;
  let dish = null, vu = null;
  try {
    const m = smPlat(k, meal); // le plat du plan à cette date et à ce moment, pas encore noté (semaine.js)
    if (m) { dish = m.name; vu = platVu(m); }
  } catch (e) {}
  return { meal, kcal: M[meal].kcal, dish, vu };
}
// prochaine séance dans l'ordre du programme (décision du 30/11) : celle après la dernière faite ; séances vides et Séance libre ignorées.
// ~durée = moyenne réelle des 5 dernières de ce nom (rien si jamais faite ; séances de plus de 4 h ignorées : oubliées).
function homeNextSession() {
  if (typeof progNext === "function") return progNext(); // livraison B : programme actif, jours fixes
  const P = program(), names = Object.keys(P).filter(n => n !== "Séance libre" && (P[n].ex || []).length);
  if (!names.length) return null;
  const ws = workouts().filter(w => !w.live), last = ws.find(w => names.includes(wSes(w)));
  const name = names[last ? (names.indexOf(wSes(last)) + 1) % names.length : 0];
  const durs = ws.filter(w => wSes(w) === name && w.end > w.start && sxDurMs(w, w.end) < 4 * 36e5).slice(0, 5).map(w => sxDurMs(w, w.end)); // sans les pauses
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
    return { kind: "live", name: lw.name, title: `Séance en cours · ${seaVu(lw.name)}`, sub: `${done}/${sh.length} exercices · ${lw.paused ? "en pause" : fmtDurH(sxDurMs(lw, Date.now()))}`, btn: "Reprendre" };
  }
  const tw = workouts().find(w => !w.live && dateKey(new Date(w.start)) === k);
  if (tw) { const n = (tw.ex || []).filter(e => workSets(e).length).length; return { kind: "fait", id: tw._id, name: tw.name, title: `Séance faite ✓ · ${seaVu(tw.name)}`, sub: `${n} exercice${n > 1 ? "s" : ""}${tw.end > tw.start ? ` · ${fmtDurH(sxDurMs(tw, tw.end))}` : ""}` }; }
  const nx = homeNextSession(); let type = "muscu";
  try { type = dayTypeInfo(k).type; } catch (e) {}
  if (type === "repos" && !homeAnyPlan(k)) type = "muscu"; // premier lancement, rien de prévu : on propose la prochaine séance
  if (type !== "muscu") { // jour de repos (ou de sport, de cardio) prévu : jamais une ligne vide
    let j = 1; for (; j <= 7; j++) { let t2 = "repos"; try { t2 = dayTypeInfo(addDays(k, j)).type; } catch (e) {} if (t2 === "muscu") break; }
    const when = j > 7 ? "" : j === 1 ? "demain" : JOURS_LONG[parseKey(addDays(k, j)).getDay()];
    const lab = type === "repos" ? "Repos" : `Jour ${((typeof DAY_TYPES !== "undefined" && DAY_TYPES[type]) || ["", type])[1].toLowerCase()}`;
    return { kind: "repos", title: lab, sub: when ? `prochaine séance ${when}${nx ? ` · ${seaVu(nx.name)}` : ""}` : "aucune séance prévue cette semaine", when, next: nx || null };
  }
  if (!nx) return { kind: "vide", title: "Séance", sub: "Ton programme n'a pas encore d'exercice", btn: "Ouvrir" };
  return { kind: "next", name: nx.name, title: `Séance · ${seaVu(nx.name)}`, sub: [`${nx.ex} exercice${nx.ex > 1 ? "s" : ""}`, nx.min ? `~${nx.min} min` : ""].filter(Boolean).join(" · "), btn: "Commencer", start: nx.name };
}
// ---------- Accueil « C revue » (04/12, maquette validée par Vuthy) : la semaine en haut ----------
// États d'un jour : « done » (séance terminée), « sport » (activité notée : sport ou cardio), « miss » (jour passé prévu en muscu, rien
// fait, pas rattrapé par une séance faite un autre jour de la semaine : voir homeMissSet), « » (repos, jours à venir : pas d'état « prévu »). Jamais de jour raté avant la 1re séance terminée (nouvel utilisateur,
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
function homeSport(k) { try { return !!actType(day(k)); } catch (e) { return false; } }
// jour qui compte comme prévu : passé, après la 1re séance terminée (et l'activation d'un programme à jours fixes), prévu en muscu
function homeDue(k, I) {
  if (k >= todayKey() || !I.floor || k < I.floor) return false;
  try { if (progFixedOn(progAdv())) { const R = progRec(progActiveId()); if (R && R.actAt && k < R.actAt) return false; } } catch (e) {}
  return homePlanned(k);
}
// jours ratés de la semaine qui commence le lundi m (choix de Vuthy du 05/12 : « mardi au lieu de mercredi » n'est pas un raté) :
// une séance faite n'importe quel jour passé de la semaine compte pour un jour prévu ; s'il manque D séances (jours prévus passés
// − jours passés avec une séance), seuls les D jours prévus vides les plus récents sont ratés. Calculé une fois par semaine (dans I).
function homeMissSet(m, I) {
  I.ms = I.ms || {}; if (I.ms[m]) return I.ms[m];
  const t = todayKey(), empty = []; let due = 0, done = 0;
  for (let i = 0; i < 7; i++) {
    const x = addDays(m, i); if (x >= t) break;
    const f = (I.by[x] || []).length > 0; if (f) done++;
    if (homeDue(x, I)) { due++; if (!f && !homeSport(x)) empty.push(x); }
  }
  const D = Math.max(0, due - done);
  return (I.ms[m] = new Set(D ? empty.slice(-D) : []));
}
function homeDayState(k, I) {
  I = I || homeIdx();
  if ((I.by[k] || []).length) return "done";
  if (homeSport(k)) return "sport";
  return homeMissSet(weekKey(parseKey(k)), I).has(k) ? "miss" : "";
}
// meal : repas notés ce jour-là (jusqu'à aujourd'hui ; un repas prévu un jour à venir ne compte pas), lu en mode Nutrition
function homeWeek(k = todayKey()) {
  const I = homeIdx(), m = weekKey(parseKey(k)), t = todayKey();
  return JOUR_L.map((l, i) => { const x = addDays(m, i); return { k: x, n: parseKey(x).getDate(), l, state: homeDayState(x, I), today: x === t, wids: I.by[x] || [], meal: x <= t && homeNoted(x) }; });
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
  let p = null; const same = hjSame(e.exId); done.filter(w => w.start < e.date).sort((a, b) => a.start - b.start)
    .forEach(w => (w.ex || []).forEach(x => { if (same(x.id)) p = recordPrior(statSets(x), p); }));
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
  let all = 0;
  try { done = pgDone(); const m = weekKey(parseKey(k)), L = pgLog(done).ev; all = L.length; ev = L.filter(e => dateKey(new Date(e.date)) >= m).sort(pgEvSort); } catch (e) { return { total: 0, all: 0, list: [] }; }
  return { total: ev.length, all, list: ev.slice(0, n).map(e => ({ exId: e.exId, name: getEx(e.exId).name, type: e.type, label: e.label,
    k: dateKey(new Date(e.date)), setTxt: pgRecVal(e.set, e.mt), before: homeRecBefore(e, done) })) };
}
// Séance pas faite (version simple, §5.4) : seulement si Muscu fournit « Passer » (progSkipNext / progUnskip / progSkipInfo) ;
// rien aujourd'hui ni en cours ; pas en « jours fixes » ; le jour raté le plus récent parmi les 6 jours d'avant (au-delà, il
// porterait le même nom qu'aujourd'hui), après la dernière séance terminée, sans « Passer » fait après ce jour-là (un « Passer » appuyé le jour même vise un jour plus ancien).
function homeMissed(k = todayKey()) {
  if (typeof progSkipNext !== "function" || typeof progUnskip !== "function" || typeof progSkipInfo !== "function") return null; // déclarées en const ou en function
  const I = homeIdx();
  if (I.live || (I.by[k] || []).length) return null;
  try { if (progFixedOn(progAdv())) return null; } catch (e) {}
  let sk = null; try { const s = progSkipInfo(); if (s && s.at) sk = dateKey(new Date(s.at)); } catch (e) {}
  for (let i = 1; i <= 6; i++) {
    const x = addDays(k, -i);
    if (I.last && x <= I.last) return null;
    if (homeDayState(x, I) === "miss") return sk && sk > x ? null : { k: x, jour: JOURS_LONG[parseKey(x).getDay()] };
  }
  return null;
}
// aliments à finir vite (même règle que le frigo : 3 jours ou moins), le plus urgent d'abord. Depuis le 25/12 : seulement si la
// personne a choisi « Sur l'Accueil » (Profil › Frigo) ; sinon les messages du frigo restent dans l'onglet Frigo.
function homeFinish() {
  let it = []; try { it = fgCfg().ac ? fridgeUrgent() : []; } catch (e) {}
  if (!it.length) return null;
  const when = i => { const d = expDays(i); return d < 0 ? "date dépassée" : d === 0 ? "aujourd'hui" : d === 1 ? "demain" : `${d} j`; };
  const txt = it.slice(0, 3).map((i, n) => `${n ? i.name : capFr(i.name)} (${when(i)})`).join(", ") + (it.length > 3 ? "…" : "");
  return { n: it.length, txt };
}
// ---------- « Mon app sert à » (05/12, décidé par Vuthy) : Nutrition, Les deux ou Muscu ----------
// Depuis le nouvel accueil (cahier du 29/12, § 9, décision du 26/12) : rien de l'autre partie, ni carte, ni onglet (navTabsHTML), ni message ;
// tout revient avec « Les deux ». Aucune donnée n'est cachée ni supprimée ailleurs (remplace la règle du 05/12 qui gardait les 5 onglets). profile().appMode = "both" | "nutri" | "muscu"
// (absent ou inconnu = "both", donc rien ne change pour un compte existant). Les autres domaines peuvent le lire
// (typeof appMode === "function") ; le futur questionnaire du début le remplira (ses questions : docs/feuille-de-route.md).
const APP_MODES = [["nutri", "🥗 Nutrition"], ["both", "Les deux"], ["muscu", "🏋️ Muscu"]];
function appMode() { const m = profile().appMode; return m === "nutri" || m === "muscu" ? m : "both"; }
// Profil › Mon appli › « Je m'en sers pour » (reglages.js), enregistré au toucher (action setAppMode)
// un jour « noté » = au moins un repas (comme « jours notés » du Profil et la série 🔥 du Journal)
const homeNoted = k => (day(k).entries || []).length > 0;
// Ta semaine en mode Nutrition : jours notés de lundi à aujourd'hui, et calories moyennes par jour avec la règle du Bilan de
// Nutrition (weekIntake : jours d'au moins 800 kcal, pas marqués « mal notés »), mais jusqu'à aujourd'hui seulement (weekIntake lit
// toute la semaine, repas prévus des jours à venir compris) ; dayTotals absent ou aucun jour complet → null (« — »)
function homeNutWeek(k = todayKey()) {
  const m = weekKey(parseKey(k)), ks = [...Array(7)].map((_, i) => addDays(m, i)).filter(x => x <= k);
  let kav = null;
  try { const v = ks.filter(x => !day(x).incomplete).map(x => dayTotals(x).kcal).filter(c => c >= 800); kav = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; } catch (e) {}
  return { jn: ks.filter(homeNoted).length, kav };
}
// Ta semaine en mode Muscu : séries de la semaine, lues chez Muscu (pgWeekSummary, progres.js) ; absente → null (« — »)
function homeSets(k = todayKey()) { try { return typeof pgWeekSummary === "function" ? pgWeekSummary(k).sets : null; } catch (e) { return null; } }
// 3 chiffres de la semaine : poids tendance (flèche sur 7 jours, écart sur 30 jours comme l'ancienne tuile), séances, records
function homeData() {
  const k = todayKey(), M = appMode(); let t = { kcal: 0, p: 0, c: 0, f: 0 }, T = { kcal: 0, p: 0, c: 0, f: 0 };
  try { t = dayTotals(k); T = tDay(k); } catch (e) {}
  const wk = homeWeek(k), recs = homeWeekRecords(k);
  return {
    kcal: { left: Math.round((T.kcal || 0) - (t.kcal || 0)), eaten: Math.round(t.kcal || 0), goal: Math.round(T.kcal || 0) },
    mac: [["p", "Protéines"], ["c", "Glucides"], ["f", "Lipides"]].map(([m, l]) => ({ k: m, l, v: Math.round(t[m] || 0), goal: Math.round(T[m] || 0) })),
    next: homeNextMeal(k, T), sea: homeSession(k), fin: homeFinish(), amis: amisFeed().slice(0, 3),
    week: wk, wnum: Object.assign({ done: wk.reduce((t, d) => t + d.wids.length, 0), plan: homePlanCount(k), rec: recs.total, w: homeWeight(k) },
      M === "nutri" ? homeNutWeek(k) : M === "muscu" ? { sets: homeSets(k) } : {}), recs, miss: homeMissed(k), mode: M
  };
}

// ---------- Accueil : l'écran (maquette accueil-valide, écran 1) ----------
const nbFr = n => Math.round(n).toLocaleString("fr-FR").replace(/ | /g, " ");
function homeRingSVG(eaten, goal) {
  const s = 74, r = 30, c = 2 * Math.PI * r, p = goal ? Math.min(1, eaten / goal) : 0;
  return `<svg class="hring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke-width="9" class="hring-bg"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke-width="9" stroke-linecap="round" class="hring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 ${s / 2} ${s / 2})"/></svg>`;
}
const SCAN_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 9v6M10 9v6M13 9v6M17 9v6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
// Accueil « ★ C revue » (04/12, maquette validée par Vuthy) : semaine, calories, à finir vite, séance du jour, Ta semaine,
// Records de la semaine, Communauté, Explorer l'app. Idées : la semaine en pastilles (Hevy, Liftin'), les records de la semaine
// (Liftoff), le fil des amis (Strava) ; en mieux : un jour raté se rattrape en 1 tap, sans série cassée ni reproche.
const JOUR_C = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
const HOME_ST = { done: "séance faite", sport: "sport", miss: "séance ratée", nut: "repas notés" };
const AM_VERB = { workout: "une séance", recipe: "une recette", meal: "un repas", diet: "une diète", program: "un programme", tip: "une astuce" };
const hDec = n => n.toFixed(1).replace(".", ",");
function homeAgo(iso) {
  const t = Date.parse(iso || ""); if (!t) return "";
  const m = Math.max(0, Math.round((Date.now() - t) / 6e4)), k = dateKey(new Date(t));
  if (m < 60) return m < 2 ? "à l'instant" : `il y a ${m} min`;
  if (k === todayKey()) return `il y a ${Math.round(m / 60)} h`;
  if (k === addDays(todayKey(), -1)) return "hier";
  const d = new Date(t); return `${JOUR_C[d.getDay()]} ${d.getDate()}`;
}
// mode Nutrition : un jour marqué = repas notés (bleu Nutrition), sans séance, sport ni raté ; toucher un jour ouvre son Journal (homeDay)
function homeWeekHTML(W, M) {
  const nu = M === "nutri";
  const days = W.map(d => {
    const st = nu ? (d.meal ? "nut" : "") : d.state;
    const lab = `${JOURS_LONG[parseKey(d.k).getDay()]} ${d.n}`, what = [d.today ? "aujourd'hui" : "", HOME_ST[st] || ""].filter(Boolean).join(", ");
    return `<button class="hday${st ? ` ${st}` : ""}${d.today ? " today" : ""}" data-act="homeDay" data-v="${d.k}" aria-label="${lab}${what ? ` : ${what}` : ""}"${d.today ? ' aria-current="date"' : ""}><span class="hday-l" aria-hidden="true">${d.l}</span><span class="hday-n" aria-hidden="true">${d.n}</span></button>`;
  }).join("");
  // nouvel accueil (§ 1) : semaine fine, sans carte ni légende ; aujourd'hui = cercle ; chaque jour dit son état à VoiceOver (aria-label)
  return `<div class="hwk2"><div class="hweek hw2" role="group" aria-label="Ta semaine">${days}</div>${homeDayBubbleHTML(W, M)}</div>`;
}
// ---------- la carte de séance du nouvel accueil (cahier du 29/12, § 4, lot 1) ----------
// États : prévue (nom, exercices, durée ; flèche = la liste ; « Commencer »), en cours (« Reprendre », la série à cocher vient au lot 2),
// faite (« Bras ✓ », durée, records ; « Partager », « Corriger »), pas faite (« La faire maintenant », « Passer », Annuler comme avant),
// repos (la prochaine séance ; « Bouger » = les programmes hors muscu), aucun programme (« Découvre un programme » → Explorer).
// Le nom de la fonction ne change pas : finseance.js y ajoute devant la carte « …, c'est fait ! » (cfHTML) ; tant qu'elle est là,
// la carte « faite » ne se répète pas.
const HS_CHEV = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// « 4 × 10 » : séries et répétitions de la dernière fois qu'on a fait l'exercice (rien d'inventé : jamais fait = juste le nom)
function homeExLast(id) {
  const same = hjSame(id), w = workouts().find(x => !x.live && (x.ex || []).some(e => same(e.id) && workSets(e).length)); if (!w) return "";
  const s = workSets(hjIn(w, id, same).find(e => workSets(e).length)), r = s.map(x => +x.r || 0).filter(Boolean);
  return r.length ? `${s.length} × ${Math.max(...r)}` : `${s.length} série${s.length > 1 ? "s" : ""}`;
}
function homeSeaList(name) {
  const P = program()[name]; if (!P) return "";
  return `<div class="hs2-list" id="hs2-list">${(P.ex || []).map(x => { const id = typeof x === "string" ? x : x && x.id; if (!id) return ""; const l = homeExLast(id);
    return `<div class="hs2-ex"><span>${esc(getEx(id).name)}</span>${l ? `<span class="hs2-n">${esc(l)}</span>` : ""}</div>`; }).join("")}</div>`;
}
// aucun programme : tout premier jour (rien de noté, aucune séance faite), ou programme sans exercice
function homeNoProg(s) { return s.kind === "vide" || (s.kind === "next" && homeFirstDay()); }
function homeSeaHTML(s, M) {
  const card = (st, body) => `<div class="hsea hs2" data-u="muscu" data-st="${st}">${body}</div>`;
  const go = (lab, extra = "") => `<button class="hs2-go" data-act="tab" data-v="workout"${extra}>${lab}</button>`;
  // sub : un texte, ou des morceaux [« lundi », « Bras », « 55 min »] mis chacun dans son bloc (chacun se traduit seul) ; t2 : petit ✓ à part
  const subH = sub => Array.isArray(sub) ? sub.filter(Boolean).map((x, i) => `${i === 1 && sub.lead ? " : " : i ? ", " : ""}<span>${esc(x)}</span>`).join("") : esc(sub);
  const head = (t, sub, act = 'data-act="tab" data-v="workout"', ok) => `<div class="grow hs2-h" ${act} role="button" tabindex="0"><div class="hs2-t"><span>${esc(t)}</span>${ok ? ' <span class="hs2-ok" aria-label="faite">✓</span>' : ""}</div>${sub && sub.length !== 0 ? `<div class="hs2-s">${subH(sub)}</div>` : ""}</div>`;
  const nx = M ? homeNextSession() : null;
  if (nx && s.kind !== "live" && s.kind !== "fait") { // séance pas faite (version simple) : la carte entière, « Passer » puis Annuler 5 s
    return card("miss", `${head(`Séance de ${M.jour} pas faite`, [seaVu(nx.name), nx.min ? `${nx.min} min` : ""])}<div class="hs2-b"><button class="hs2-go" data-act="tab" data-v="workout" data-start="${esc(nx.name)}">La faire maintenant</button><button class="hs2-sec" data-act="homeSkip">Passer</button></div>`);
  }
  if (s.kind === "live") { const L = homeLiveHTML(card, head); if (L) return L; return card("live", `<div class="hs2-top">${head(s.title, s.sub)}${go("Reprendre")}</div>`); }
  if (s.kind === "fait") {
    const w = workouts().find(x => !x.live && x._id === s.id);
    try { if (typeof cfW === "function" && w && cfW() && cfW()._id === w._id) return ""; } catch (e) {} // la carte « c'est fait ! » est déjà là
    let rec = 0; try { rec = pgLog(pgDone()).ev.filter(e => e.wid === s.id).length; } catch (e) {}
    const sub = [w && w.end > w.start ? fmtDurH(sxDurMs(w, w.end)) : "", rec ? `${rec} record${rec > 1 ? "s" : ""}` : ""];
    const share = ACT.mfShare ? `<button class="hs2-go" data-act="mfShare" data-v="${esc(s.id)}">Partager</button>` : "";
    const fix = ACT.cfFix ? `<button class="hs2-sec" data-act="cfFix" data-v="${esc(s.id)}">Corriger</button>` : "";
    return card("fait", `<div class="hs2-top">${head(seaVu(s.name), sub, `data-act="homeOpenW" data-v="${esc(s.id)}"`, true)}${fix}${share}</div>`);
  }
  if (homeNoProg(s)) {
    let n = 0; try { n = typeof progCatalogCards === "function" ? progCatalogCards().length : 0; } catch (e) {}
    return card("vide", `<div class="hs2-top">${head("Découvre un programme", n > 1 ? `${n} idées pour toi` : "", 'data-act="tab" data-v="explore"')}<button class="hs2-go" data-act="tab" data-v="explore">Voir</button></div>`);
  }
  if (s.kind === "repos") { // « Repos · demain : Jambes, 60 min », la flèche montre ses exercices ; « Bouger » = les programmes hors muscu
    const bouger = NAV_OF.progs ? `<button class="hs2-sec" data-act="tab" data-v="progs">Bouger</button>` : "", n = s.next;
    const sub = s.when && n ? Object.assign([s.when, seaVu(n.name), n.min ? `${n.min} min` : ""], { lead: true }) : s.sub, open = n && S.homeSeaOpen === n.name;
    const fold = n ? `<button class="hs2-fold${open ? " on" : ""}" data-act="homeSeaFold" data-v="${esc(n.name)}" aria-expanded="${!!open}" aria-controls="hs2-list" aria-label="${open ? "Cacher les exercices" : "Voir les exercices"}">${HS_CHEV}</button>` : "";
    return card("repos", `<div class="hs2-top">${head(s.title, sub)}${fold}${bouger}</div>${open ? homeSeaList(n.name) : ""}`);
  }
  // prévue ; les trois points : « Changer de séance » (« Déjà faite ? » et « Reporter à demain » n'existent pas encore côté Muscu : pas de bouton)
  const open = S.homeSeaOpen === s.start, sub = (s.sub || "").replace(/~/g, "").split(" · ");
  const dots = `<button class="hs2-dots" data-act="homeSeaMenu" aria-label="Plus d'options">⋯</button>`;
  return card("next", `<div class="hs2-top">${head(seaVu(s.start), sub)}${dots}<button class="hs2-fold${open ? " on" : ""}" data-act="homeSeaFold" data-v="${esc(s.start)}" aria-expanded="${open}" aria-controls="hs2-list" aria-label="${open ? "Cacher les exercices" : "Voir les exercices"}">${HS_CHEV}</button>${go("Commencer", ` data-start="${esc(s.start)}"`)}</div>${open ? homeSeaList(s.start) : ""}`);
}
// ---------- lot 2 (cahier du 29/12, § 4) : la série à cocher depuis l'Accueil ----------
// Une seule séance partout : la case de l'Accueil lit la ligne « en cours » de l'onglet Séance (svCur, seancetab.js) et le ✓ appelle
// le même svLog (record, repos, son, synchro : rien de recopié). Le repos : la barre de base du bas (−15 s, +15 s, ✕) et, dans la carte,
// « Repos 1:24 · ensuite : 35 kg × 10 » avec « Passer ». Exercice fini : « Curl barre ✓ · ensuite : Dips, 4 × 8 » et « Continuer ».
// Ce que la case ne sait pas faire (chrono, distance, exercice mis de côté) : la carte d'avant, « Reprendre » ouvre l'onglet Séance.
const HL_MT = { wr: 1, lest: 1, assist: 1, r: 1 };
const homeExName = id => (typeof pdName === "function" ? pdName(id) : getEx(id).name); // pendant.js (lot 4 de Muscu) : nom dans la langue
const homeSetTxt = (v, mt) => (mt === "wr" && !(+v.w > 0) ? `— ${typeof svLb === "function" && svLb() ? "lb" : "kg"} × ${v.r || "—"}` // pas encore de charge : « — kg × 8 », le ✓ ouvre − et +
  : typeof fmtSet === "function" ? fmtSet({ w: v.w, r: v.r, wu: false }, mt) : `${v.w} kg × ${v.r}`);
function homeLive(w) {
  if (!w || typeof svCur !== "function" || typeof svRows !== "function") return null;
  let cur = null; try { cur = svCur(w); } catch (e) { return null; }
  if (!cur) return (w.ex || []).length ? { all: true } : null; // séance libre encore vide : « Reprendre »
  const e = w.ex[cur.i]; if (!e) return null; // svCur saute déjà les exercices mis de côté, reportés ou finis
  const mt = mtOf(e.id); if (!HL_MT[mt]) return null;
  const rows = svRows(cur.i), row = rows[cur.row]; if (!row) return null;
  const work = rows.filter(r => r.kind !== "w");
  return { i: cur.i, at: cur.row, e, mt, rows, row, work, n: row.kind === "w" ? 0 : work.indexOf(row) + 1, N: work.length, name: homeExName(e.id) };
}
const homeRestLeft = () => (typeof REST === "object" && REST.end && !REST.done ? Math.max(0, Math.round((REST.end - Date.now()) / 1000)) : 0);
const homeMmSs = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
function homeLiveHTML(card, head) {
  const w = liveWorkout(), L = homeLive(w); if (!L) return "";
  const sea = `data-act="tab" data-v="workout"`;
  if (L.all) return card("live", `<div class="hs2-top">${head(seaVu(w.name), "Toutes les séries sont faites", sea)}<button class="hs2-go" data-act="finishAsk">Terminer</button></div>`);
  const pg = `<div class="hs2-pg" aria-hidden="true">${L.work.map(r => `<i${r.logged ? ' class="on"' : ""}></i>`).join("")}</div>`;
  const nextTxt = () => { const r = L.work.find(x => !x.logged) || L.row; return homeSetTxt(r.vals, L.mt); };
  const F = S.homeFin && S.homeFin.w === w._id ? S.homeFin : null;
  if (F) { // exercice fini : le suivant
    const r0 = L.work[0], ens = r0 && r0.vals.r ? `${L.N} × ${r0.vals.r}` : "";
    return card("fin", `<div class="hs2-top">${head(F.name, Object.assign(["ensuite", L.name, ens], { lead: true }), sea, true)}<button class="hs2-go" data-act="homeCont">Continuer</button></div>`);
  }
  const left = homeRestLeft();
  if (left > 0) return card("rest", `<div class="hs2-top">${head("", "", sea).replace('<div class="hs2-t"><span></span></div>', `<div class="hs2-t"><span>Repos</span> <span class="hs2-rt">${homeMmSs(left)}</span></div><div class="hs2-s"><span>ensuite</span> : <span>${esc(nextTxt())}</span></div>`)}<button class="hs2-sec" data-act="homeRestSkip">Passer</button></div>${pg}`);
  const sub = Object.assign([seaVu(w.name), L.n ? `série ${L.n} sur ${L.N}` : "échauffement"], {});
  const E = S.homeEd && S.homeEd.w === w._id && S.homeEd.i === L.i && S.homeEd.at === L.at ? S.homeEd : null;
  if (E) { // toucher le poids : − et + sur la charge et les répétitions, « Valider »
    const lb = typeof svLb === "function" && svLb(), wTxt = lb && typeof uWNum === "function" ? uWNum(E.v.w) : String(Math.round(E.v.w * 100) / 100).replace(".", ",");
    const st = (f, val, lab, show) => `<div class="hs2-st" data-f="${f}"><button data-act="homeStep" data-f="${f}" data-d="-1" aria-label="Moins">−</button><span><b>${show}</b><small>${lab}</small></span><button data-act="homeStep" data-f="${f}" data-d="1" aria-label="Plus">+</button></div>`;
    const kg = L.mt === "r" ? "" : st("w", E.v.w, lb ? "lb" : "kg", esc(wTxt));
    return card("edit", `${head(L.name, sub, sea)}<div class="hs2-ed">${kg}${st("r", E.v.r, "reps", E.v.r)}</div><button class="hs2-go hs2-val" data-act="homeEdOk">Valider</button>`);
  }
  const big = homeSetTxt(L.row.vals, L.mt);
  return card("set", `${head(L.name, sub, sea)}<div class="hs2-row"><button class="hs2-big" data-act="homeEd" aria-label="${esc(big)} : changer">${esc(big)}</button><button class="hs2-ck" data-act="homeTick" aria-label="Série faite">✓</button></div>${pg}`);
}
// le compte à rebours de la carte « Repos » (la barre du bas a le sien) ; à la fin du repos, la carte revient à la série
setInterval(() => {
  if (typeof S !== "object" || S.tab !== "home" || S.homeSub) return; const el = document.querySelector("#app .hs2-rt"); if (!el) return;
  const left = homeRestLeft(); if (left > 0) el.textContent = homeMmSs(left); else if (!S.sheet) render();
}, 1000);
// ---------- lot 2 (§ 5) : Kettle et sa bulle ----------
// Kettle est à l'écran une seule fois, sur la carte dont il parle (la séance ou la nutrition). Ce n'est pas de l'IA : une liste par ordre
// d'utilité, avec seulement les phrases des maquettes. Le message se choisit à l'ouverture, au retour sur l'Accueil et après une action
// (S.homeKDirty), jamais pendant qu'on regarde. Toucher Kettle ouvre le coach ; tant qu'il est là, l'icône du coach du haut disparaît.
function homeTopSet(id) { // la meilleure série de la dernière fois (charge puis répétitions)
  const same = hjSame(id), w = workouts().find(x => !x.live && (x.ex || []).some(e => same(e.id) && workSets(e).length)); if (!w) return null;
  return workSets(hjIn(w, id, same).find(e => workSets(e).length)).reduce((b, x) => (!b || (+x.w || 0) > (+b.w || 0) || ((+x.w || 0) === (+b.w || 0) && (+x.r || 0) > (+b.r || 0)) ? x : b), null);
}
function homeKCands(H, M) {
  const out = [], s = H.sea, w = liveWorkout();
  if (M !== "nutri" && w) {
    const L = homeLive(w);
    if (S.homeKSet && S.homeKSet.w === w._id) out.push({ k: "set", at: "sea", img: "seance", txt: [`${S.homeKSet.r} reps, propre !`] });
    if (L && !L.all && L.n) out.push({ k: "live", at: "sea", img: "seance", txt: [`Je te suis. Série ${L.n} !`] });
  }
  if (M !== "nutri" && s.kind === "fait" && !(typeof cfW === "function" && cfW())) {
    const fw = workouts().find(x => !x.live && x._id === s.id); let rec = 0; try { rec = pgLog(pgDone()).ev.filter(e => e.wid === s.id).length; } catch (e) {}
    const min = fw && fw.end > fw.start ? Math.round(sxDurMs(fw, fw.end) / 60000) : 0;
    if (min > 0) out.push({ k: "fait", at: "sea", img: "content", txt: [rec ? `${min} minutes et ${rec} record${rec > 1 ? "s" : ""}. Bien joué !` : `${min} minutes. Bien joué !`] });
  }
  if (M !== "nutri" && s.kind === "next" && !H.miss && !homeNoProg(s)) {
    const P = program()[s.start], id0 = P && (P.ex || []).map(x => (typeof x === "string" ? x : x && x.id)).find(Boolean);
    const top = id0 && mtOf(id0) === "wr" ? homeTopSet(id0) : null;
    if (top && +top.w > 0 && +top.r > 0) {
      let v = { w: +top.w, r: +top.r + 1 }; // la même série que celle proposée dans la séance (hausse gagnée, objectif) : Kettle ne la contredit jamais
      try { const r = svRowsOf(svEx({ name: s.start, start: Date.now(), live: true, ex: [{ id: id0, sets: [] }] }, 0)).find(x => x.kind !== "w"); if (r && +r.vals.w > 0 && +r.vals.r > 0) v = r.vals; } catch (e) {}
      out.push({ k: "next", at: "sea", img: "content", txt: [`Jour de ${s.start}.`, `${homeSetTxt(v, "wr")}, tu l'as ?`] });
    }
  }
  if (M !== "muscu" && new Date().getHours() >= 12) {
    const p = H.mac.find(m => m.k === "p"), miss = p && p.goal ? Math.round(p.goal - p.v) : 0;
    if (miss >= 25 && H.kcal.eaten > 0) out.push({ k: "prot", at: "nut", img: "content", txt: [`Il te manque ${miss} g de protéines.`], btn: ["Idée de repas", 'data-act="tab" data-v="fridge" data-sub="recettes"'] });
  }
  return out;
}
function homeKettle(H, M) {
  if (homeHelloHTML(M)) return null; // le tout premier jour, Kettle est dans la carte de bienvenue
  const C = homeKCands(H, M), cur = S.homeK && C.find(c => c.k === S.homeK);
  if (cur && !S.homeKDirty && S.homeKM === M) return cur; // un autre mode (Les deux, Nutrition, Muscu) : on rechoisit
  S.homeKDirty = false; S.homeKM = M; const c = C[0] || null; S.homeK = c ? c.k : null; return c;
}
function homeKettleHTML(c, at) {
  if (!c || c.at !== at) return "";
  const img = typeof fsImg === "function" ? fsImg(c.img, "hk-img") : "";
  return `<div class="hk" data-k="${c.k}"><div class="hk-b" role="status"><p>${c.txt.map(x => `<span>${esc(x)}</span>`).join(" ")}</p>${c.btn ? `<button class="hs2-go" ${c.btn[1]}>${c.btn[0]}</button>` : ""}</div><button class="hk-k" data-act="tab" data-v="coach" aria-label="Kettle : ouvrir le coach">${img}</button></div>`;
}
// selon le mode : Les deux = Séances · Records · Poids moy. ; Nutrition = Jours notés · Kcal moy. · Poids moy. ;
// Muscu = Séances · Records · Séries (de la semaine)
function homeWkHTML(N, M) {
  const W = N.w, d = W.diff, wsub = W.avg == null ? "pas de pesée" : d == null ? uB() : d === 0 ? "=" : `${d > 0 ? "+" : "−"}${hDec(Math.abs(uB() === "lb" ? uBShow(d) : d))} ${uB()}`; // livres : unites.js
  const c = (k, act, l, v, sub) => `<button class="hwk-c" data-k="${k}" ${act}><span class="hwk-l">${l}</span><span class="hwk-v">${v}</span><span class="hwk-s">${sub}</span></button>`;
  const poids = c("poids", 'data-act="tab" data-v="progress" data-sub="corps"', "Poids moy.", W.avg == null ? "—" : hDec(W.avg), wsub);
  if (M === "nutri") return `<h2 class="hsect">Ta semaine</h2><div class="hwk">
    ${c("jours", 'data-act="tab" data-v="today" data-home="1"', "Jours notés", `${N.jn} / 7`, "cette semaine")}
    ${c("kcal", 'data-act="tab" data-v="today" data-home="1"', "Kcal moy.", N.kav == null ? "—" : nbFr(N.kav), "par jour")}
    ${poids}</div>`;
  return `<h2 class="hsect">Ta semaine</h2><div class="hwk">
    ${c("seances", 'data-act="tab" data-v="progress" data-sub="seances"', "Séances", N.plan ? `${N.done} / ${N.plan}` : `${N.done}`, "cette semaine")}
    ${c("records", 'data-act="homeRecs"', "Records", `${N.rec}`, N.rec > 1 || (!N.rec && I18N.chain.length) ? "battus" : "battu")}
    ${M === "muscu" ? c("series", 'data-act="homeSeries"', "Séries", N.sets == null ? "—" : `${N.sets}`, "cette semaine") : poids}</div>`;
}
function homeRecsHTML(R) {
  const head = `<div class="hsech hrecsec"><h2 class="hsect">Records de la semaine</h2>${R.all ? `<button class="hlink" data-act="homeRecs">Tout voir ›</button>` : ""}</div>`;
  if (!R.list.length) return `${head}<p class="hrecs0">Pas encore de record cette semaine : ta prochaine séance peut en apporter un.</p>`;
  return head + `<div class="hrecs">${R.list.map(r => { const d = parseKey(r.k), when = `${JOUR_C[d.getDay()]} ${d.getDate()}`, sub = [r.label, when, r.before ? `avant : ${r.before}` : ""].filter(Boolean).join(" · ");
    // photo de l'exercice avec un petit 🏆 dans son coin (choix de Vuthy, 05/12) ; la 1re lettre dessous se voit si la photo manque ou ne charge pas
    let img = null; try { img = typeof exImgOf === "function" && typeof exThumb === "function" ? exImgOf(r.exId) : null; } catch (e) {}
    const pic = `<span class="hrec-ph" aria-hidden="true"><b>${esc((r.name || "?").charAt(0).toUpperCase())}</b>${img ? `<img src="${esc(exThumb(img))}" alt="" loading="lazy" data-imgko="">` : ""}<span class="hrec-bd">🏆</span></span>`;
    const subH = [r.label, when, r.before ? `avant : ${r.before}` : ""].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join(" · "); // chaque morceau d'un bloc
    return `<div class="hrw" data-act="pgEx" data-v="${esc(r.exId)}" role="button" tabindex="0" aria-label="${esc(`${r.name} : ${r.setTxt}, ${sub}`)}">${pic}<span class="hrec-t"><b>${esc(r.name)}</b><span>${subH}</span></span><span class="hrec-v">${esc(r.setTxt)}</span></div>`; }).join("")}</div>`;
}
// ---------- nouvel accueil (cahier du 29/12, lot 1) : l'ami, les raccourcis, la carte « à finir + ami », « Pour toi » ----------
// L'ami (§ 6) : la dernière chose partagée par un ami, en une ligne avec 👏 ; rien tant que la partie Amis est éteinte (amisOn).
function homeFriendHTML(a) {
  if (!a) return "";
  const K = amKind(a.kind), ago = homeAgo(a.created_at), cheer = typeof frCheer === "function", vu = x => typeof frMot === "function" ? frMot(x) : x, ti = typeof frTitre === "function" ? frTitre(a) : a.title; // ce qu'un ami a écrit n'est jamais traduit
  return `<div class="hfr" data-u="${K[1]}"><span class="hcav" aria-hidden="true">${esc((a.who || "?").charAt(0).toUpperCase())}</span><span class="hcx"><span><b>${esc(vu(a.who))}</b> a partagé ${AM_VERB[a.kind] || AM_VERB.tip}${a.title ? ` : <b>${esc(ti)}</b>` : ""}</span>${ago ? `<span class="hcago">${ago}</span>` : ""}</span>${cheer ? `<button class="hcheer" data-act="homeCheer" data-v="${esc(a.id)}" data-uid="${esc(a.uid)}" aria-label="Encourager ${esc(vu(a.who))}">👏</button>` : ""}</div>`;
}
// § 2 et § 6 : une seule carte, l'aliment à finir (seulement pour qui l'a mis sur l'Accueil, règle du 25/12) puis l'ami ; rien → pas de carte
function homeFinFrHTML(fin, fr) {
  const f = fin ? `<div class="hff-r" data-u="cuisine"><span class="hff-i" aria-hidden="true">🥬</span><span class="grow"><b>${fin.n > 1 ? `${fin.n} aliments à finir vite` : "À finir vite"}</b><span>${esc(fin.txt)}</span></span><button class="hff-b" data-act="tab" data-v="fridge" data-sub="recettes" data-urgent="1">Idées</button></div>` : "";
  const a = homeFriendHTML(fr);
  return f || a ? `<div class="hff">${f}${a}</div>` : "";
}
// § 2 : les raccourcis Rang · Amis · Courses. Le rang ouvre la page des rangs (rangs.js) : blason en ombre, sans nom ni étoiles tant que
// le calcul n'existe pas ; caché si la personne a caché les rangs. Amis : seulement si la partie Amis est ouverte. Courses : la liste de
// courses (Cuisine), pas en mode Muscu seule. Un raccourci qui n'ouvre rien n'apparaît pas ; les autres prennent la largeur.
const HSC_SVG = { amis: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><circle cx="9" cy="8" r="3.2" fill="currentColor"/><circle cx="16.5" cy="9" r="2.6" fill="currentColor" opacity=".7"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5z" fill="currentColor"/><path d="M14.5 19c0-1.9-.6-3.5-1.7-4.6 1-.6 2.2-.9 3.4-.9 2.8 0 5 1.9 5 5.5z" fill="currentColor" opacity=".7"/></svg>',
  courses: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M3 4h2.2l2.3 10.2a1.5 1.5 0 0 0 1.5 1.2h8.3a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="19.5" r="1.6" fill="currentColor"/><circle cx="17" cy="19.5" r="1.6" fill="currentColor"/></svg>' };
function homeShortcutsHTML(M) {
  const L = [];
  if (typeof rgBlason === "function" && ACT.rgOpen && !(typeof rangsHidden === "function" && rangsHidden()))
    L.push(`<button class="hsc-c hsc-rang" data-act="rgOpen" aria-label="Mon rang">${rgBlason("bois", "shade hsc-bl")}<b>Rang</b></button>`);
  if (amisOn()) L.push(`<button class="hsc-c" data-act="amisOpen"><span class="hsc-ic" data-k="amis">${HSC_SVG.amis}</span><b>Amis</b></button>`);
  if (M !== "muscu") L.push(`<button class="hsc-c" data-act="tab" data-v="fridge" data-sub="courses"><span class="hsc-ic" data-k="courses">${HSC_SVG.courses}</span><b>Courses</b></button>`);
  return L.length ? `<div class="hsc" data-n="${L.length}">${L.join("")}</div>` : "";
}
// § 2 : « Pour toi », qui défile de gauche à droite. Seulement du vrai, pris dans Explorer : les recettes (jamais une recette interdite
// par le profil), les diètes, les programmes ; selon le mode. Rien à montrer → pas de rangée.
function homeForYou(M) {
  let rows = []; try { rows = exploreItems(); } catch (e) {}
  const get = h => ((rows.find(r => r[0] === h) || [, []])[1]).filter(c => !c.non);
  const rec = M === "muscu" ? [] : get("Recettes").filter(c => c.act === "fiOpen").slice(0, 3), di = M === "muscu" ? [] : get("Diètes").slice(0, 2);
  const pr = M === "nutri" ? [] : get("Programmes").filter(c => c.act !== "genOpen").slice(0, 3);
  const out = []; for (let i = 0; i < 3; i++) [rec[i], pr[i], di[i]].forEach(c => c && out.push(c));
  return out.slice(0, 6);
}
const HPT_IC = { cuisine: "🥗", muscu: "🏋️", nutrition: "📋" };
function homeForYouHTML(M) {
  const L = homeForYou(M); if (!L.length) return "";
  return `<h2 class="hsect">Pour toi</h2><div class="hpt" role="list">${L.map(c => `<button class="hptc" role="listitem" data-u="${c.u}" data-act="${c.act}"${c.v ? ` data-v="${esc(c.v)}"` : ""}${c.sub ? ` data-sub="${c.sub}"` : ""}><span class="hptc-i" aria-hidden="true">${HPT_IC[c.u] || "✨"}</span><span class="hptc-x"><b>${esc(c.vu || c.t)}</b>${c.s ? `<span>${esc(c.s)}</span>` : ""}</span></button>`).join("")}</div>`;
}
// § 9 : le tout premier jour (rien de noté, aucune séance faite) : deux choses à faire, pas une page vide. « Plus tard » : plus rien ce jour-là.
function homeFirstDay() {
  try { if (homeIdx().floor || liveWorkout()) return false; for (let i = 0; i < 60; i++) if (homeNoted(addDays(todayKey(), -i))) return false; return true; } catch (e) { return false; }
}
function homeHelloHTML(M) {
  if (M === "muscu" || !homeFirstDay()) return "";
  let later = ""; try { later = localStorage.getItem("muscu_hello") || ""; } catch (e) {}
  if (later === todayKey()) return "";
  const img = typeof fsImg === "function" ? `<button class="hk-k" data-act="tab" data-v="coach" aria-label="Kettle : ouvrir le coach">${fsImg("content", "hhk")}</button>` : "";
  return `<div class="hhello"><div class="grow"><p>Bienvenue ! On commence par ton premier repas ?</p><div class="hhello-b"><button class="hs2-go" data-act="openAdd" data-home="1">Ajouter</button><button class="hs2-sec" data-act="homeHello">Plus tard</button></div></div>${img}</div>`;
}
// ---------- Stats du jour (05/12, maquette S2 + écran « Voir plus », choix A de Vuthy : 3 cases même sans pas) ----------
// Les chiffres viennent d'activite.js (actSource, actBurn, actAvg) : jamais de chiffre inventé (pas absents = « — ») ;
// les calories brûlées sont montrées, jamais ajoutées à ce qu'on peut manger (règle MacroFactor : ajustement du lundi).
const hstPct = (v, max) => max > 0 ? Math.max(0, Math.min(100, Math.round(100 * v / max))) : 0;
const hstBar = pc => `<span class="hst-bar" aria-hidden="true"><i style="width:${pc}%"></i></span>`;
function hstAgo(at) { const m = Math.max(1, Math.round((Date.now() - at) / 60000)); return m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : ""; }
function hstSrcHTML(S0, screen, montre) {
  const a = S0.at ? hstAgo(S0.at) : "";
  const t = S0.kind === "sante" ? `Depuis Santé${screen && montre ? " (montre)" : ""}${a ? ` · ${a}` : ""}`
    : S0.kind === "main" ? `Pas saisis à la main${screen ? " · Santé bientôt (Profil)" : ""}` : "";
  return `<div class="hst-src">${t ? esc(t) : `<button class="hst-add" data-act="statsAddSteps">＋ Ajouter mes pas</button>`}</div>`;
}
// durée habituelle d'une séance (moyenne des 5 dernières du même nom, sans les pauses), sinon 60 min
function hstUsualMin(name) {
  const d = workouts().filter(w => !w.live && wSes(w) === name && w.end > w.start && sxDurMs(w, w.end) < 4 * 36e5).slice(0, 5).map(w => sxDurMs(w, w.end) / 60000);
  return d.length ? d.reduce((a, b) => a + b, 0) / d.length : 60;
}
// 3e case : séance(s) du jour, en cours (même commencée la veille), sport noté, jour sans séance, ou séance prévue pas encore faite
function hstSeance(R, sea) {
  if (R.done) return { v: String(R.min), l: "min · séance", pc: 100, say: `séance : ${R.min} min` };
  const lw = typeof liveWorkout === "function" ? liveWorkout() : null;
  if (R.live || lw) { const min = R.live ? R.min : Math.round(sxDurMs(lw, Date.now()) / 60000); return { v: String(min), l: "min · en cours", pc: hstPct(min, hstUsualMin(lw && lw.name)), say: `séance en cours : ${min} min` }; }
  if (R.sportMin > 0) return { v: String(R.sportMin), l: "min · sport", pc: 100, say: `sport : ${R.sportMin} min` };
  if (sea && sea.kind === "repos") { const v = sea.title === "Repos" ? "Repos" : (sea.title || "Repos").replace(/^Jour /, "").replace(/^./, c => c.toUpperCase()); return { v, l: "aujourd'hui", pc: 0, say: `${v} aujourd'hui` }; }
  const m = /~(\d+) min/.exec((sea && sea.sub) || "");
  return { v: "0", l: `min · séance${m ? ` / ~${m[1]}` : ""}`, pc: 0, say: "séance pas encore faite" };
}
// mode Nutrition (« Mon app sert à ») : 2 cases, pas et kcal brûlées, sans la case séance
function homeStatsHTML(sea, M) { // lot 3 : les 3 stats choisies ; toucher une stat ouvre sa feuille
  const R = actBurn(todayKey()), mine = hstMine(M), cols = mine.map(x => [x, hstStat(x, R, sea)]);
  return `<section class="hstat" aria-labelledby="hst-t"><div class="hsech"><h2 class="hsect" id="hst-t">Stats du jour</h2><button class="hst-pen" data-act="statsOpen" aria-label="Choisir mes stats" title="Choisir mes stats"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg></button><button class="hlink" data-act="statsOpen">Voir plus ›</button></div>
    <div class="hst-card" role="group" aria-label="Stats du jour">${cols.map(([k, o]) => `<button class="hst-c" data-k="${k}" data-act="hstSheet" aria-label="${esc(o.say)}"><span class="hst-i" aria-hidden="true">${o.ic}</span><span class="hst-v">${esc(o.v)}</span><span class="hst-l">${esc(o.l)}</span>${hstBar(o.pc)}</button>`).join("")}</div>
    ${hstSrcHTML(R.src, false)}</section>`;
}
// ----- l'écran « Voir plus » (S.homeSub = "stats", période S.statsPer) -----
const HST_ML = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
// moyenne des pas des jours FINIS de la liste (jours notés seulement) ; s'il n'y en a pas, les pas d'aujourd'hui (today : vrai)
function hstAvg(ks) {
  const t = todayKey(), st = k => actSource(k).steps, v = ks.filter(k => k < t).map(st).filter(x => x > 0);
  if (v.length) return { v: v.reduce((a, b) => a + b, 0) / v.length, today: false };
  const n = ks.includes(t) ? st(t) : 0; return { v: n, today: n > 0 };
}
const hstSub = (a, per) => a.today ? `aujourd'hui ${nbFr(a.v)} pas` : a.v ? `${per} ${nbFr(a.v)} / ${per === "moyenne" ? "jour" : "j"}` : `rien de noté ${per === "ce mois" ? "ce mois" : "cette semaine"}`;
function hstBars(items, what) {
  const mx = Math.max(1, ...items.map(i => i.v || 0));
  const tr = x => I18N.chain.length ? i18nTr(x, I18N.chain, I18N.lang, 1) : x; // la phrase lue à voix haute se compose morceau par morceau dans la langue
  const say = items.filter(i => !i.fut).map(i => `${tr(i.say)} ${tr(i.v ? nbFr(i.v) : "rien")}`).join(", ");
  return `<div class="hst-bars" role="img" aria-label="${esc(t(`Pas ${what} : {0}`, say))}" style="grid-template-columns:repeat(${items.length},minmax(0,1fr))">${items.map(i => `<div class="hst-bc${i.on ? " on" : ""}"><i class="${i.v ? "" : "z"}" style="height:${i.v ? Math.max(6, Math.round(100 * i.v / mx)) : 4}px"></i><span>${esc(i.l)}</span></div>`).join("")}</div>`;
}
function hstChart(per) {
  const t = todayKey(), m0 = weekKey(parseKey(t));
  if (per === "semaine") { // 6 dernières semaines, moyenne par jour des jours notés
    const W = [...Array(6)].map((_, i) => addDays(m0, -7 * (5 - i)));
    const A = W.map(m => hstAvg([...Array(7)].map((_, j) => addDays(m, j)).filter(k => k <= t)));
    return { title: "Pas par jour · semaines", sub: hstSub(A[5], "cette sem."),
      bars: hstBars(W.map((m, i) => { const d = parseKey(m); return { l: `${d.getDate()}/${d.getMonth() + 1}`, say: `semaine du ${d.getDate()} ${MOIS[d.getMonth()]}`, v: A[i].v, on: i === 5 }; }), "par jour, semaine par semaine") };
  }
  if (per === "mois") { // 6 derniers mois
    const d0 = parseKey(t), M = [...Array(6)].map((_, i) => new Date(d0.getFullYear(), d0.getMonth() - 5 + i, 1));
    const A = M.map(x => { const ks = []; for (const d = new Date(x); d.getMonth() === x.getMonth(); d.setDate(d.getDate() + 1)) { const k = dateKey(d); if (k <= t) ks.push(k); } return hstAvg(ks); });
    return { title: "Pas par jour · mois", sub: hstSub(A[5], "ce mois"),
      bars: hstBars(M.map((x, i) => ({ l: tSens(MOIS[x.getMonth()], "mois court"), say: tSens(HST_ML[x.getMonth()], "mois"), v: A[i].v, on: i === 5 })), "par jour, mois par mois") };
  }
  const ks = [...Array(7)].map((_, i) => addDays(m0, i)), a = hstAvg(ks.filter(k => k <= t));
  return { title: "Pas · cette semaine", sub: hstSub(a, "moyenne"),
    bars: hstBars(ks.map((k, i) => ({ l: JOUR_L[i], say: JOUR_C[parseKey(k).getDay()], v: k <= t ? actSource(k).steps : 0, on: k === t, fut: k > t })), "cette semaine") };
}
function hstKcal(per) {
  if (per === "jour") {
    const t = todayKey(), R = actBurn(t), rows = [["Ton corps au repos (depuis minuit)", R.base + R.dig, `digestion comprise : ${nbFr(R.dig)} kcal`]];
    if (R.mode === "montre") rows.push(["Activité de la montre", R.montre]);
    else {
      const done = workouts().filter(w => !w.live && dateKey(new Date(w.start)) === t), acts = day(t).acts || [];
      rows.push([R.steps ? "Pas" : "Pas (pas encore notés)", R.pas],
        [done.length > 1 ? `Séances (${done.length})` : done.length ? `Séance ${seaVu(done[0].name)}` : R.live ? "Séance en cours (comptée à la fin)" : "Séance", R.seance]);
      if (R.sport) rows.push([`Sport (${[...new Set(acts.map(a => String(a.type || "").toLowerCase()))].filter(Boolean).join(", ") || "noté"})`, R.sport]);
    }
    return { title: "Calories brûlées aujourd'hui", sub: "", rows, total: R.total };
  }
  const n = per === "mois" ? 30 : 7, A = actAvg(n), rows = [["Ton corps au repos", A.base + A.dig, `digestion comprise : ${nbFr(A.dig)} kcal`]];
  if (A.montre) rows.push(["Activité de la montre", A.montre]);
  rows.push(["Pas", A.pas], ["Séances", A.seance]); if (A.sport) rows.push(["Sport", A.sport]);
  return { title: "Calories brûlées par jour", sub: `moyenne des ${n} derniers jours${A.withSteps < n ? ` · pas notés ${A.withSteps} j sur ${n}` : ""}`, rows, total: A.total };
}
function hstDepHTML() {
  const p = profile(), T = targets(), ad = T.adaptive && T.adaptive.ok;
  const how = p.manualKcal ? "Ton objectif est réglé à la main (Profil) : il ne change pas tout seul."
    : !ad && p.autoAdjust === false ? "Estimation de départ (ton corps au repos × ton activité habituelle). Les propositions du lundi sont coupées dans tes réglages."
    : !ad ? "Estimation de départ (ton corps au repos × ton activité habituelle). Avec tes pesées et tes repas notés, le bilan du lundi te proposera un objectif plus juste."
    : p.autoAdjust === false ? "Calculée avec ton poids et ce que tu manges. Les propositions du lundi sont coupées dans tes réglages."
    : "Calculée avec ton poids et ce que tu manges. Le bilan du <b>lundi</b> te proposera un nouvel objectif si besoin : rien ne change sans ton accord.";
  return `<div class="hst-dep"><div class="hst-dt">Ta dépense de la semaine</div><div class="hst-dv">≈ ${nbFr(T.tdee)} kcal / jour</div><p class="hst-ds">${how}${appMode() === "muscu" ? "" : " Les calories brûlées ne s'ajoutent pas à ce que tu peux manger."}</p></div>`;
}
function statsScreenHTML() {
  const per = ["jour", "semaine", "mois"].includes(S.statsPer) ? S.statsPer : "jour", C = hstChart(per), K = hstKcal(per), R = actBurn(todayKey());
  const seg = `<div class="segtabs" role="tablist" aria-label="Période">${[["jour", "Jour"], ["semaine", "Semaine"], ["mois", "Mois"]].map(([k, l]) => `<button role="tab" aria-selected="${k === per}" class="${k === per ? "on" : ""}" data-act="statsPer" data-v="${k}">${l}</button>`).join("")}</div>`;
  const rows = [...K.rows.map(([l, v, s]) => `<div class="hst-row"><span>${esc(l)}${s ? `<small class="hst-rs">${esc(s)}</small>` : ""}</span><span><b>${nbFr(v)}</b> kcal</span></div>`),
    `<div class="hst-row"><span class="hst-tot">Total</span><span><b>${nbFr(K.total)}</b> kcal</span></div>`].join("");
  return `<div class="hst-scr"><div class="row amhead pghd"><button class="ghost amback" data-act="statsBack" aria-label="Retour">‹</button><h1 style="margin:0">Stats du jour</h1></div>${seg}${per === "jour" ? hstRangeHTML() : ""}
    <div class="hst-hero"><div class="hst-hh"><b>${esc(C.title)}</b><span>${esc(C.sub)}</span></div>${C.bars}</div>
    <div class="hst-kc"><h2 class="hst-kt"><span aria-hidden="true">🔥</span> ${esc(K.title)}</h2>${K.sub ? `<p class="hst-ks">${esc(K.sub)}</p>` : ""}${rows}</div>
    ${hstDepHTML()}${hstSrcHTML(R.src, true, R.mode === "montre")}</div>`;
}
// ---------- la carte nutrition du nouvel accueil (§ 3) ----------
// Calories restantes en grand ; l'anneau en parts de couleur (protéines, glucides, lipides mangés, sur l'objectif du jour) ; trois barres
// fines P, G, L sans chiffres : les toucher montre le détail ; toucher la carte ouvre Nutrition. Trois icônes sans texte (ajouter, scanner,
// photo du plat) : la voix n'existe pas encore, son icône n'est pas là ; aucune étiquette PRO, rien de bloqué.
// Diète ou semaine de repas suivie : le plat prévu (sa photo seulement si on l'a déjà, jamais fabriquée ici) et « Noter ».
function homeMacRingSVG(H) {
  const s = 84, r = 33, c = 2 * Math.PI * r, goal = H.kcal.goal || 0, kc = { p: 4, c: 4, f: 9 };
  const parts = H.mac.map(m => ({ k: m.k, v: (m.v || 0) * kc[m.k] })), tot = parts.reduce((a, p) => a + p.v, 0);
  const scale = goal > 0 ? Math.min(1, tot / goal) / (tot || 1) : 0; let off = 0;
  const arcs = parts.map(p => { const L = c * p.v * scale; const a = L > 0.5 ? `<circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke-width="10" class="hn2-arc" data-k="${p.k}" stroke-dasharray="${L} ${c - L}" stroke-dashoffset="${-off}" transform="rotate(-90 ${s / 2} ${s / 2})"/>` : ""; off += L; return a; }).join("");
  return `<svg class="hring hn2-ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke-width="10" class="hring-bg"/>${arcs}</svg>`;
}
const HN2_IC = {
  add: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  photo: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.6-2h5.4l1.6 2h2.2A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.2" stroke="currentColor" stroke-width="2" fill="none"/></svg>' };
// Les initiales P, G, L dans la langue affichée (portugais : P, C, G), prises dans le texte « P … g · G … g · L … g » déjà traduit partout.
// Langue pas encore chargée au premier dessin : l'Accueil se redessine une fois dès qu'elle est prête.
let homeMacWait = "";
function homeMacLetters() {
  const fr = ["P", "G", "L"]; if (typeof I18N !== "object" || I18N.lang.startsWith("fr")) return fr;
  if (!I18N.chain.length) { if (homeMacWait !== I18N.lang && I18N.ready) { homeMacWait = I18N.lang; I18N.ready.then(ok => { homeMacWait = ""; if (ok && S.tab === "home" && !S.sheet) render(); }); } return fr; }
  const L = t("P {0} g · G {1} g · L {2} g", 1, 1, 1).split(" · ").map(x => x.trim().charAt(0)); return L.length === 3 && L.every(Boolean) ? L : fr;
}
function homeNutHTML(H) {
  const K = H.kcal, open = !!S.homeMacs;
  const big = K.left >= 0 ? `<div class="hcal-big">${nbFr(K.left)}</div><div class="hcal-sub">kcal restantes</div>` : `<div class="hcal-big">+${nbFr(-K.left)}</div><div class="hcal-sub">kcal en plus</div>`;
  const [lp, lc, lf] = homeMacLetters(), L0 = { p: lp, c: lc, f: lf }, pct = m => m.goal ? Math.min(100, Math.round(100 * m.v / m.goal)) : 0;
  const bars = `<button class="hn2-macs" data-act="homeMacs" aria-expanded="${open}" aria-controls="hn2-det" aria-label="Protéines, glucides, lipides : voir le détail">${H.mac.map(m => `<span class="hn2-m" data-k="${m.k}"><b aria-hidden="true">${L0[m.k]}</b><span class="hn2-bar" aria-hidden="true"><i style="width:${pct(m)}%"></i></span></span>`).join("")}</button>`;
  const det = open ? `<div class="hn2-det" id="hn2-det">${H.mac.map(m => `<span data-k="${m.k}"><b>${esc(m.l)}</b>${m.v} / ${m.goal} g</span>`).join("")}<span><b>Mangé</b>${nbFr(K.eaten)} / ${nbFr(K.goal)} kcal</span></div>` : "";
  let img = ""; const d = H.next && H.next.dish;
  try { const k = d && typeof dishKey === "function" ? dishKey(d) : ""; if (k && typeof DI === "object" && DI.urls && DI.urls[k]) img = `<img class="hn2-dish-img" src="${esc(DI.urls[k])}" alt="" data-imgko="dish" data-v="${esc(k)}">`; } catch (e) {}
  const dish = d ? `<div class="hcal-next hn2-dish">${img}<span class="grow"><span class="hn2-dl">${esc(H.next.meal)}</span><b>${esc(H.next.vu || d)}</b></span><button data-act="openAdd" data-v="${esc(H.next.meal)}" data-home="1">＋ Noter</button></div>` : "";
  const ic = `<div class="hn2-ic"><button class="hn2-add" data-act="openAdd" data-home="1" aria-label="Ajouter un aliment" title="Ajouter">${HN2_IC.add}</button><button data-act="scanHub" data-home="1" aria-label="Scanner un aliment" title="Scanner">${SCAN_SVG}</button>${typeof addSheet === "function" ? `<button data-act="homePhoto" data-home="1" aria-label="Photo du plat" title="Photo du plat">${HN2_IC.photo}</button>` : ""}</div>`;
  return `<div class="hcal hn2" data-u="nutrition" data-act="tab" data-v="today" data-home="1" role="button" tabindex="0" aria-label="Ouvrir le journal Nutrition">
    <div class="hcal-top"><div class="grow">${big}</div>${homeMacRingSVG(H)}</div>${bars}${det}${dish}${ic}</div>`;
}
// Ordre du nouvel accueil (cahier du 29/12, § 2, lot 1) : en haut, la semaine, (le tout premier jour : bienvenue), la nutrition, la séance,
// les raccourcis, Stats du jour, la carte « à finir + ami », « Pour toi », Ta semaine, les records. Kettle et sa bulle (lot 2) et la cloche
// (lot 3) viendront ; d'ici là, l'icône du coach reste en haut (on n'ouvre le coach que d'ici). « Explorer l'app » est retirée (accord de
// Vuthy, 29/12). Selon « Je m'en sers pour » : rien de l'autre partie (§ 9).
function homeHTML() {
  if (S.homeSub === "stats") return `${statusBanner()}${statsScreenHTML()}`;
  const H = homeData(), M = H.mode, nu = M !== "muscu", mu = M !== "nutri";
  const ib = (tab, lab) => `<button class="ghost dsh-ib" data-act="tab" data-v="${tab}" aria-label="${lab}" title="${lab}"><svg viewBox="0 0 24 24">${ICONS[tab]}</svg></button>`;
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
  const sea = mu ? homeSeaHTML(H.sea, H.miss) : ""; // « c'est fait ! » (finseance.js) et les exercices gardés (pendant.js) ont déjà leur Kettle : pas un deuxième
  const K = /class="cfk"/.test(sea) ? null : homeKettle(H, M), kOn = !!K || !!homeHelloHTML(M); // Kettle à l'écran : on ouvre le coach en le touchant, plus d'icône en haut
  return `${statusBanner()}<div class="row between hhead"><div class="hhead-t"><h1>Aujourd'hui</h1><span class="hdate">${esc(date)}</span></div><div class="row hhead-ic">${ICONS.coach && !kOn ? ib("coach", "Coach") : ""}${typeof topIconsHTML === "function" ? topIconsHTML() : homeBellHTML(M)}</div></div>
    ${homeWeekHTML(H.week, M)}${homeHelloHTML(M)}${nu ? homeKettleHTML(K, "nut") + homeNutHTML(H) : ""}${mu ? homeKettleHTML(K, "sea") + sea : ""}${homeShortcutsHTML(M)}${homeStatsHTML(H.sea, M)}${homeFinFrHTML(nu ? H.fin : null, H.amis[0])}${homeForYouHTML(M)}${homeWkHTML(H.wnum, M)}${mu ? homeRecsHTML(H.recs) : ""}`;
}
// « Passer » : un petit message « Annuler » pendant 5 s, un seul à la fois
let homeToastT = 0;
let homeUndoFn = null; // « Annuler » : par défaut, la séance passée revient (homeSkip) ; sinon la fonction donnée (lot 3 : déplacer)
function homeUndoToast(msg, fn) {
  homeUndoFn = fn || null;
  $$(".toast").forEach(x => x.remove()); clearTimeout(homeToastT);
  const t = document.createElement("div"); t.className = "toast htoast"; t.setAttribute("role", "status");
  t.innerHTML = `<span>${esc(msg)}</span><button data-act="homeUndo">Annuler</button>`; document.body.appendChild(t);
  homeToastT = setTimeout(() => t.remove(), 5000);
}
Object.assign(ACT, {
  // toucher un jour : 1 séance → sa fiche ; plusieurs → le calendrier de Progrès sur ce jour ; sinon le Journal à ce jour-là
  // mode Nutrition : toujours le Journal de ce jour-là (la semaine n'y montre que les repas)
  homeDay: el => { const k = el.dataset.v; S.homeMove = null; S.homeDayOpen = S.homeDayOpen === k ? null : k; render(); homeDayFocus(k); }, // lot 3 : la bulle sous le jour
  homeOpenW: el => mfRead(el.dataset.v), // carte « faite » : la fiche de la séance
  homeSeaFold: el => { S.homeSeaOpen = S.homeSeaOpen === el.dataset.v ? null : el.dataset.v; render(); }, // la liste des exercices de la séance prévue
  homeMacs: () => { S.homeMacs = !S.homeMacs; render(); }, // les barres P, G, L : le détail en grammes
  homePhoto: () => { S.day = todayKey(); S.sheet = null; resetAdd(defaultMeal()); S.add.tab = "photo"; openSheet(addSheet); }, // icône photo : « Photo du plat »
  homeHello: () => { try { localStorage.setItem("muscu_hello", todayKey()); } catch (e) {} render(); }, // tout premier jour : « Plus tard »
  // lot 2 : la série à cocher. ✓ = le même svLog que l'onglet Séance ; sans charge connue, il ouvre d'abord le − et +
  homeTick: () => {
    const w = liveWorkout(), L = homeLive(w); if (!L || L.all) return;
    if (!(L.row.vals.r > 0) || (L.mt === "wr" && !(L.row.vals.w > 0))) return ACT.homeEd();
    const n0 = (w.ex[L.i].sets || []).length; S.homeEd = null; S.homeFin = null;
    svLog(L.i, L.at);
    const w2 = liveWorkout(); if (!w2 || (w2.ex[L.i].sets || []).length <= n0) return; // pas noté (« C'est bon ? » ouvert) : rien d'autre
    S.homeKSet = { w: w2._id, r: L.row.vals.r }; S.homeK = "set"; S.homeKDirty = false;
    if (!svRows(L.i).some(r => !r.logged && r.kind !== "w")) { S.homeFin = { w: w2._id, i: L.i, name: L.name }; S.homeKSet = null; S.homeKDirty = true; }
    render();
  },
  homeEd: () => { const w = liveWorkout(), L = homeLive(w); if (!L || L.all) return; const v = L.row.vals; S.homeEd = { w: w._id, i: L.i, at: L.at, v: { w: +v.w || 0, r: +v.r || 0 } }; render(); },
  homeStep: el => {
    const E = S.homeEd, w = liveWorkout(); if (!E || !w || !w.ex[E.i]) return; const d = +el.dataset.d;
    if (el.dataset.f === "r") E.v.r = Math.max(1, E.v.r + d);
    else { let st = 2.5; try { st = svEx(w, E.i).step || 2.5; } catch (e) {} E.v.w = Math.max(0, Math.round((E.v.w + d * st) * 100) / 100); }
    render();
  },
  homeEdOk: () => { // les nouvelles valeurs vont dans la ligne à faire, comme si on les tapait dans l'onglet Séance (svPend)
    const E = S.homeEd, w = liveWorkout(); S.homeEd = null; if (!E || !w || !w.ex[E.i]) return render();
    const X = svEx(w, E.i); let rows = svRowsOf(X); if (!rows[E.at] || rows[E.at].logged) return render();
    let pend = rows[E.at].vals.w !== E.v.w && X.mt !== "r" ? SVR.typePending(rows, E.at, "w", E.v.w) : undefined;
    if (pend) rows = svRowsOf(X, undefined, pend);
    if (rows[E.at].vals.r !== E.v.r) pend = SVR.typePending(rows, E.at, "r", E.v.r);
    if (pend) svPend(E.i, pend); else render();
  },
  homeCont: () => { S.homeFin = null; S.homeKDirty = true; render(); }, // exercice fini : « Continuer »
  homeRestSkip: () => { try { restStop(); } catch (e) {} S.homeKDirty = true; render(); }, // repos : « Passer »
  homeSeaMenu: () => openSheet(() => `<div data-u="muscu"><h2 style="margin:0 0 12px">Séance du jour</h2><button class="row hsm-r" data-act="homeSeaChg">⇄&nbsp; Changer de séance</button></div>`),
  homeSeaChg: () => { closeSheet(); S.pChg = true; ACT.tab({ dataset: { v: "workout" } }); },
  homeSkip: () => { let r = null; try { r = progSkipNext(); } catch (e) {} render(); if (r) homeUndoToast(`${seaVu(r.name)} passée`); },
  homeUndo: () => { $$(".htoast").forEach(x => x.remove()); clearTimeout(homeToastT); const f = homeUndoFn; homeUndoFn = null; try { if (f) f(); else progUnskip(); } catch (e) {} render(); },
  homeRecs: () => { ACT.tab({ dataset: { v: "progress", sub: "exos" } }); S.progSub = "records"; S.recTab = "moi"; render(); },
  homeSeries: () => { ACT.tab({ dataset: { v: "progress", sub: "exos" } }); S.progSub = "semaine"; render(); }, // mode Muscu : Progrès › Cette semaine
  // « Mon app sert à » (Profil) : enregistré au toucher, sans bouton ; l'Accueil suit au prochain affichage
  setAppMode: el => {
    const v = el.dataset.v, m = APP_MODES.find(([k]) => k === v); if (!m) return;
    Store.set("profile", Object.assign({}, Store.get("profile", {}), { appMode: v }));
    toast(`Accueil : ${v === "both" ? "Nutrition et Muscu" : m[1].replace(/^\S+ /, "")}`);
  },
  homeCheer: el => { try { frCheer(el.dataset.uid, el.dataset.v); } catch (e) {} },
  // Stats du jour : l'écran « Voir plus », sa période, et « ＋ Ajouter mes pas » (Suivi du jour, toujours aujourd'hui)
  statsOpen: () => { if (S.sheet) closeSheet(); S.hstSheet = null; S.homeSub = "stats"; window.scrollTo(0, 0); render(); },
  statsBack: () => { S.homeSub = null; render(); window.scrollTo(0, 0); },
  statsPer: el => { S.statsPer = el.dataset.v; render(); },
  statsAddSteps: () => { S.day = todayKey(); openSheet(dailySheet); }
});
// glisser (swipeGo, extras.js) : sur « Stats du jour », vers la droite = « ‹ » (comme les sous-écrans de Progrès) ;
// quitter l'Accueil en glissant ferme « Stats du jour » : au retour, c'est l'Accueil (relecture du 05/12)
if (typeof swipeGo === "function") {
  const hstSwipe0 = swipeGo;
  swipeGo = function (dir) {
    if (S.tab === "home" && S.homeSub) {
      if (dir < 0) { const app = $("#app"); app.style.transition = "transform .16s ease-in, opacity .16s"; app.style.transform = "translateX(100%)"; app.style.opacity = ".3";
        setTimeout(() => { ACT.statsBack(); app.style.transition = "none"; app.style.transform = "translateX(-40%)";
          requestAnimationFrame(() => requestAnimationFrame(() => { app.style.transition = "transform .2s ease-out, opacity .2s"; app.style.transform = ""; app.style.opacity = ""; })); }, 150);
        return; }
      S.homeSub = null;
    }
    return hstSwipe0.apply(this, arguments);
  };
}

// ---------- Explorer (maquette accueil-valide, écran 3) ----------
// Contenu réel : Programmes = « Fait pour moi » (le générateur) + le catalogue quand il existera (livraison B, progCatalogCards) ;
// Diètes = « Faite pour moi » (Créer ma diète) ; Recettes = avec mon frigo, puis tes recettes et idées gardées, les plus mangées d'abord ;
// Programmes. Aucune fausse diète toute faite (25/12). Chaque recette ouvre la même fiche (fiche.js).
function exploreItems() {
  const prog = [{ u: "muscu", t: "✨ Fait pour moi", s: "Un programme pour ta salle et ton temps", act: "genOpen", q: "programme générateur fait pour moi salle" }];
  if (typeof progCatalogCards === "function") prog.push(...progCatalogCards());
  let rec = []; try { rec = czRecipes(); } catch (e) {}
  const use = {}; try {
    for (let i = 0; i < 90; i++) (day(addDays(todayKey(), -i)).entries || []).forEach(e => { const n = normN(e.name); use[n] = (use[n] || 0) + 1; if (e.recipeId) use["#" + e.recipeId] = (use["#" + e.recipeId] || 0) + 1; });
  } catch (e) {}
  const n = r => (use["#" + r.id] || 0) + (use[normN(r.name)] || 0);
  const recipes_ = rec.map(r => ({ r, n: n(r) })).sort((a, b) => b.n - a.n || a.r.name.localeCompare(b.r.name)).map(({ r }) => [r, pnJuge(r)]).map(([r, J]) => ({
    u: "cuisine", t: r.name, vu: platVu(r), non: J.etat === "interdit", s: J.etat === "interdit" ? pnRaison(J) : [r.per && r.per.kcal ? `${Math.round(r.per.kcal)} kcal · P ${nq(r.per.p)} g` : "", J.etat === "verifier" ? "allergènes à vérifier" : ""].filter(Boolean).join(" · "), q: r.name + " " + (r.ings || []).map(i => i.name).join(" "),
    act: "fiOpen", v: r.id }));
  const nf = typeof fiFrigo === "function" && fiFrigo() ? rec.filter(r => { if (pnJuge(r).etat === "interdit") return false; const A = czAvail(r.ings); return A.n && !A.miss.length; }).length : -1;
  if (nf >= 0) recipes_.unshift({ u: "cuisine", t: "🧊 Avec mon frigo", s: nf > 1 ? `${nf} recettes possibles` : nf === 1 ? "1 recette possible" : "Ce que tu peux cuisiner", act: "kTab", v: "recettes", q: "avec mon frigo recette" });
  recipes_.splice(nf >= 0 ? 1 : 0, 0, { u: "cuisine", t: "💡 Nouvelles idées", s: "Des recettes pour tes objectifs", act: "kTab", v: "idees", q: "nouvelles idées recette" });
  const diets = typeof dietCards === "function" ? dietCards() : [];
  return [["Diètes", diets], ["Recettes", recipes_], ["Programmes", prog]].filter(([, l]) => l.length);
}
const xCard = c => `<button class="xcard" data-u="${c.u}" data-act="${c.act}"${c.act === "recPick" ? ` data-home="1"` : ""}${c.v ? ` data-v="${esc(c.v)}"` : ""}${c.sub ? ` data-sub="${c.sub}"` : ""}><b>${esc(c.vu || c.t)}</b>${c.s ? `<span>${esc(c.s)}</span>` : ""}</button>`;
function exploreBodyHTML() {
  const rows = exploreItems(), q = normN(S.xq || ""); // recette interdite par le profil (c.non) : jamais proposée ; cherchée par son nom, elle est en bas avec la raison
  if (q) {
    const hits = rows.map(([h, l]) => [h, l.filter(c => normN(c.t + " " + (c.q || "")).includes(q)).sort((a, b) => !!a.non - !!b.non)]).filter(([, l]) => l.length);
    return hits.length ? hits.map(([h, l]) => `<div class="xrow"><h3 class="hsec">${h}</h3><div class="xgrid">${l.map(xCard).join("")}</div></div>`).join("")
      : `<p class="mut sm" style="margin:12px 4px;overflow-wrap:anywhere">Rien trouvé pour « ${esc(recupTel(S.xq))} ».</p>`;
  }
  const all = { Recettes: ["rcAll", ""], Programmes: ["tab", "progs"] }, n = (rows.find(r => r[0] === "Recettes") || [, []])[1].filter(c => c.act === "fiOpen").length;
  return rows.map(([h, l]) => `<div class="xrow"><div class="xhd"><h3 class="hsec">${h}</h3>${all[h] ? `<button class="xall" data-act="${all[h][0]}"${all[h][1] ? ` data-v="${all[h][1]}"` : ""} aria-label="Tout voir : ${h.toLowerCase()}">Tout voir ›</button>` : ""}</div><div class="xscroll">${l.filter(c => !c.non).slice(0, h === "Recettes" ? 10 : 30).map(xCard).join("")}</div></div>`).join("")
    + `<button class="xfav" data-act="rcAll"><span class="grow"><b>⭐ Mes favoris et mes recettes</b><span>${n ? (n === 1 ? "1 recette" : `${n} recettes`) : "Crée ta première recette"}</span></span><span aria-hidden="true">›</span></button>`;
}
function viewExplore() {
  return `${statusBanner()}${typeof tabHeadHTML === "function" ? tabHeadHTML("Explorer") : "<h1>Explorer</h1>"}
    <div class="xsearch"><input id="xq" type="search" placeholder="Programmes, diètes, recettes…" value="${esc(S.xq || "")}" autocomplete="off" enterkeyhint="search"></div>
    <div id="xres">${exploreBodyHTML()}</div>`; // plus de lien « Amis » (rangement lot A, 31/12) : l'onglet Communauté est dans la barre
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
    return `<div class="amcard" data-u="${K[1]}">${s.photo ? `<img class="amph" src="${esc(s.photo)}" alt="">` : ""}<div class="row between" style="gap:8px;align-items:center"><div class="grow sm"><span class="amtag">${K[0].toUpperCase()}</span> <b>${esc(typeof frMot === "function" ? frMot(s.who) : s.who)}</b> · ${esc(typeof frTitre === "function" ? frTitre(s) : s.title || "")}${s.summary ? ` · ${esc(s.summary)}` : ""}</div>${s.kind !== "tip" ? `<button class="hlink" data-act="amisCopy" data-v="${esc(s.id)}" data-uid="${esc(s.uid)}">Copier</button>` : ""}</div></div>`; };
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
// Kettle : un nouveau message au retour sur l'Accueil (jamais pendant qu'on le regarde)
if (ACT.tab && !ACT.__homeK) { const t0 = ACT.tab; ACT.__homeK = 1; ACT.tab = function (el) { if (el && el.dataset && el.dataset.v === "home") S.homeKDirty = true; S.homeDayOpen = null; S.homeMove = null; return t0.apply(this, arguments); }; }
// ---------- lot 3 (cahier du 29/12, § 5) : la cloche ----------
// Elle ne s'ouvre que si on la touche : une feuille « À voir » monte avec ce qui attend ; une ligne ouvre la bonne page. Le chiffre rouge
// part dès qu'on a ouvert la feuille. Une ligne touchée (ou « Tout marquer comme vu ») disparaît de la cloche, sur tous les appareils
// (Store, synchronisé). Ce qui est réglé (aliment fini, séance rattrapée) disparaît tout seul. Jamais d'offre seule.
// Sources : les aliments à finir vite (seulement si activé), la séance pas faite ; les autres domaines peuvent ajouter les leurs avec
// une fonction homeBellMore(M) qui rend [{ id, ic, t, s, act: 'data-act="…" …' }] (ex. Amis : une demande d'ami, quand Amis sera ouvert).
const homeObj = x => (x && typeof x === "object" && !Array.isArray(x) ? x : {}), homeArr = x => (Array.isArray(x) ? x : []); // données abîmées : comme s'il n'y avait rien
const homeBellSt = () => { const b = homeObj(Store.get("homeBell", {})); return Object.assign({}, b, { vu: Object.assign({}, homeObj(b.vu)), fait: Object.assign({}, homeObj(b.fait)) }); };
function homeBellSave(st) { const old = Date.now() - 60 * 864e5; ["vu", "fait"].forEach(k => Object.keys(st[k]).forEach(id => { if (st[k][id] < old) delete st[k][id]; })); Store.set("homeBell", st); } // on oublie après 60 jours
// Un aliment vu à l'avance revient une fois le jour où il faut le finir (« :j »). all : tout, sans couper les aliments à 5.
function homeBellItems(M, all) {
  M = M || appMode(); const out = [], st = homeBellSt();
  if (M !== "muscu") { let it = []; try { it = fgCfg().ac ? fridgeUrgent() : []; } catch (e) {}
    const idOf = i => `fin:${i.id || i.name}:${i.exp || ""}${expDays(i) <= 0 ? ":j" : ""}`;
    it = it.filter(i => !st.fait[idOf(i)]); (all ? it : it.slice(0, 5)).forEach(i => { const d = expDays(i), w = d < 0 ? "date dépassée" : d === 0 ? "à finir aujourd'hui" : d === 1 ? "à finir demain" : `à finir dans ${d} jours`;
      out.push({ id: idOf(i), ic: typeof fgIcon === "function" ? fgIcon(i.name, i.cat) : "🥬", t: capFr(i.name), s: w, act: 'data-act="tab" data-v="fridge" data-sub="recettes" data-urgent="1"' }); }); }
  if (M !== "nutri") { const m = homeMissed(); if (m) out.push({ id: `miss:${m.k}`, ic: "🏋️", t: t("Séance de {0} pas faite", t(m.jour)), s: "tu peux la rattraper", act: 'data-act="tab" data-v="workout"' }); }
  if (typeof homeBellMore === "function") { try { out.push(...(homeBellMore(M) || [])); } catch (e) {} }
  return out.filter(x => x && x.id && !st.fait[x.id]);
}
const homeBellNew = M => { const st = homeBellSt(); return homeBellItems(M).filter(x => !st.vu[x.id]).length; };
function homeBellHTML(M) { // rien à voir : pas de cloche (elle n'ouvrirait rien)
  if (!homeBellItems(M).length) return "";
  const n = homeBellNew(M);
  return `<button class="ghost dsh-ib hbell" data-act="homeBell" aria-label="${n ? `À voir : ${n}` : "À voir"}" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>${n ? `<span class="hbell-n" aria-hidden="true">${n > 9 ? "9+" : n}</span>` : ""}</button>`;
}
function homeBellSheet() {
  const L = homeBellItems();
  const rows = L.map(x => `<button class="hbl-r" data-act="homeBellGo" data-id="${esc(x.id)}"><span class="hbl-i" aria-hidden="true">${x.ic}</span><span class="grow"><b>${esc(x.t)}</b><span>${esc(x.s)}</span></span><span class="hbl-c" aria-hidden="true">›</span></button>`).join("");
  return `<div class="hbl"><h2>À voir</h2>${L.length ? `<div class="hbl-l">${rows}</div><button class="hbl-all" data-act="homeBellAll">Tout marquer comme vu</button>` : `<p class="hbl-0">Rien à voir pour l'instant.</p>`}</div>`;
}
Object.assign(ACT, {
  homeBell: () => { // ouvrir = vu : le chiffre rouge part
    const st = homeBellSt(), L = homeBellItems(); L.forEach(x => { st.vu[x.id] = Date.now(); }); homeBellSave(st);
    openSheet(homeBellSheet); render();
  },
  homeBellGo: el => {
    const id = el.dataset.id, x = homeBellItems().find(y => y.id === id); const st = homeBellSt(); st.fait[id] = Date.now(); homeBellSave(st);
    closeSheet(); if (!x) return render();
    const b = document.createElement("div"); b.innerHTML = `<button ${x.act}></button>`; const t = b.firstChild; const a = t.dataset.act;
    if (ACT[a]) ACT[a](t); else render();
  },
  homeBellAll: () => { const st = homeBellSt(); homeBellItems(null, true).forEach(x => { st.fait[x.id] = Date.now(); }); homeBellSave(st); closeSheet(); render(); }
});
// ---------- lot 3 (cahier du 29/12, § 8) : toucher un jour ----------
// Une bulle posée sous le jour, avec deux boutons. Rien ne bouge derrière ; toucher à côté la ferme (un fond transparent par-dessus
// l'écran). Jour passé : la séance (une ligne par séance ou sport), les repas ; « Ajouter un repas », « Modifier la séance » (la page
// qui existe, modifseance.js). Rien de noté : « Rien de noté ce jour-là », sans reproche ; « Ajouter un repas », « Ajouter une séance »
// (la feuille « Noter une séance passée » de Progrès, sur ce jour). Jour à venir : la séance prévue, l'objectif du jour ; « Déplacer la
// séance » (on touche le nouveau jour, puis « Déplacer » ; « Jambes passe à dimanche », Annuler), « Prévoir un repas ».
// Déplacer = le type du jour (choix manuel du Journal) : l'ancien jour passe en repos, le nouveau en muscu ; Annuler remet les deux.
// Le jour annoncé doit être celui où l'Accueil proposera vraiment cette séance (progNext) : programme « dans l'ordre » seulement (en
// jours fixes, chaque séance est liée à son jour de la semaine), et sans sauter par-dessus une autre séance prévue (sinon c'est elle qui
// deviendrait la prochaine). Aucun jour libre : pas de « Déplacer ».
const homeDayLong = k => { const d = parseKey(k); return `${JOURS_LONG[d.getDay()]} ${d.getDate()} ${MOIS_LONG[d.getMonth()].toLowerCase()}`; };
const homeDayType = k => { try { return dayTypeInfo(k).type; } catch (e) { return "repos"; } };
const homeDayPlanned = k => homeDayType(k) === "muscu" && !(homeIdx().by[k] || []).length;
function homeMoveDays(k, W) { // les jours où cette séance peut aller : { ok : libres, taken : déjà pris, à côté (on le dit) }
  const out = { ok: [], taken: [] }, tk = todayKey(); if (!(k > tk) || !homeDayPlanned(k) || !homeNextSession()) return out;
  try { if (progFixedOn(progAdv())) return out; } catch (e) { return out; }
  const ks = W.map(d => d.k), i = ks.indexOf(k); if (i < 0) return out;
  [-1, 1].forEach(s => { for (let j = i + s; j >= 0 && j < ks.length && ks[j] > tk; j += s) { if (homeDayPlanned(ks[j])) { out.taken.push(ks[j]); break; } out.ok.push(ks[j]); } });
  return out;
}
function homeDayRows(k, M) {
  const R = [], tk = todayKey();
  if (M !== "nutri") {
    let rl = []; try { rl = pgLog(pgDone()).ev; } catch (e) {}
    (homeIdx().by[k] || []).forEach(id => { const w = Store.get(id); if (!w) return;
      const sets = (w.ex || []).reduce((n, e) => n + workSets(e).length, 0), rec = rl.filter(e => e.wid === id).length;
      const min = w.end > w.start ? Math.round(sxDurMs(w, w.end) / 60000) : 0;
      R.push({ k: "w", id, t: seaVu(w.name), s: [min ? `${min} min` : "", `${sets} série${sets > 1 ? "s" : ""}`, rec ? `${rec} record${rec > 1 ? "s" : ""}` : ""].filter(Boolean).join(", "), act: `data-act="homeDayW" data-v="${esc(id)}"` }); });
    homeArr(day(k).acts).forEach(a => R.push({ k: "a", t: a.type || "Sport", s: a.min ? `${a.min} min` : "" }));
    if (k === tk) { // aujourd'hui : la séance en cours, sinon celle prévue
      const s = homeSession(k);
      if (s.kind === "live") R.push({ k: "p", t: seaVu(s.name), s: "Séance en cours", act: 'data-act="homeDaySea"' });
      else if (s.kind === "next" && !homeNoProg(s)) { const nx = homeNextSession(); R.push(homeDayPlanRow(nx)); }
    }
  }
  // dans l'app iPhone, le Journal natif s'ouvre toujours sur aujourd'hui : la ligne d'un autre jour n'y mène pas (elle ouvrirait le mauvais jour)
  const jOk = x => x === tk || !window.ReactNativeWebView;
  if (M !== "muscu" && k <= tk && (day(k).entries || []).length) {
    const T = dayTotals(k); R.push({ k: "n", t: `${nbFr(Math.round(T.kcal || 0))} kcal`, s: `${Math.round(T.p || 0)} g de protéines`, act: jOk(k) ? `data-act="homeDayJ" data-v="${k}"` : "" });
  }
  if (k > tk) {
    if (M !== "nutri" && homeDayType(k) === "muscu") { const nx = homeNextSession(), first = homeDayFirstPlan(k);
      R.push({ k: "p", t: first && nx ? seaVu(nx.name) : "Séance prévue", s: first && nx && nx.min ? `prévue, environ ${nx.min} min` : "prévue", act: "" }); if (first && nx) R[R.length - 1] = homeDayPlanRow(nx); }
    if (M !== "muscu") { // le repas déjà prévu : noté d'avance, ou le plat de la semaine de repas
      const j = jOk(k) ? `data-act="homeDayJ" data-v="${k}"` : "";
      if (homeArr(day(k).entries).length) R.push({ k: "n", t: `${nbFr(Math.round(dayTotals(k).kcal || 0))} kcal`, s: "repas déjà prévu", act: j });
      ["Petit-déj", "Déjeuner", "Dîner", "Collation"].forEach(m => { let p = null; try { p = smPlat(k, m); } catch (e) {} if (p && p.name) R.push({ k: "n", t: p.name, vu: platVu(p), s: m, act: "" }); });
    }
    if (M !== "muscu") { let T = null; try { T = dayTargets(k); } catch (e) {} if (T && T.kcal) R.push({ k: "o", t: `${nbFr(Math.round(T.kcal))} kcal`, s: "objectif de ce jour-là", act: jOk(k) ? `data-act="homeDayJ" data-v="${k}"` : "" }); }
  }
  return R;
}
// la séance prévue : la toucher ouvre son détail (une feuille avec ses exercices)
function homeDayPlanRow(nx) { return { k: "p", t: seaVu(nx.name), s: nx.min ? `prévue, environ ${nx.min} min` : "prévue", act: `data-act="homeDayPlan" data-v="${esc(nx.name)}"` }; }
// le premier jour de muscu à venir (aujourd'hui compris s'il n'y a rien de fait) : c'est lui qui porte la « prochaine séance »
function homeDayFirstPlan(k) { const tk = todayKey(); for (let i = 0; i < 14; i++) { const x = addDays(tk, i); if (!i) { const s = homeSession(x); if (s.kind === "live" || (s.kind === "next" && !homeNoProg(s))) return x === k; continue; } if (homeDayType(x) === "muscu") return x === k; } return false; }
function homeDayBubbleHTML(W, M) {
  const k = S.homeDayOpen; if (!k || S.tab !== "home") return "";
  const i = W.findIndex(d => d.k === k); if (i < 0) return "";
  const tk = todayKey(), fut = k > tk, arrow = `style="--hdx:${((i + .5) / 7 * 100).toFixed(2)}%"`, bg = `<button class="hdb-bg" data-act="homeDayX" aria-label="Fermer" tabindex="-1"></button>`;
  const btn = (lab, act, main) => `<button class="${main ? "hs2-go" : "hs2-sec"}" ${act}>${lab}</button>`;
  const mv = S.homeMove && S.homeMove.from === k ? S.homeMove : null;
  if (mv) { // déplacer : on touche le nouveau jour (seulement les jours à venir de la semaine affichée)
    const nm = homeDayFirstPlan(k) && homeNextSession() ? seaDans(homeNextSession().name) : t("la séance");
    const D = homeMoveDays(k, W), days = W.map(d => { const ok = D.ok.includes(d.k) || D.taken.includes(d.k); return `<button class="hdb-d${d.k === mv.to ? " on" : ""}${d.k === k ? " from" : ""}" data-act="homeMoveTo" data-v="${d.k}"${ok ? "" : " disabled"} aria-label="${esc(homeDayLong(d.k))}"><span>${d.l}</span><b>${d.n}</b></button>`; }).join("");
    const taken = mv.to && !D.ok.includes(mv.to);
    return `${bg}<div class="hdb" role="dialog" tabindex="-1" aria-label="${esc(t("Déplacer {0}", nm))}" ${arrow}><b class="hdb-t">${esc(t("Déplacer {0}", nm))}</b><p class="hdb-s">${taken ? "Ce jour a déjà une séance : choisis-en un autre." : "Touche le nouveau jour."}</p><div class="hdb-w">${days}</div><div class="hdb-b">${btn("Annuler", 'data-act="homeMoveX"')}${btn("Déplacer", `data-act="homeMoveOk"${mv.to && !taken ? "" : " disabled"}`, true)}</div></div>`;
  }
  const R = homeDayRows(k, M);
  const rows = R.length ? R.map(r => { const inner = `<span class="hdb-dot" data-k="${r.k}" aria-hidden="true"></span><span class="grow"><b>${esc(r.vu || r.t)}</b>${r.s ? `<span>${esc(r.s)}</span>` : ""}</span>`;
    return r.act ? `<button class="hdb-r" ${r.act}>${inner}<span class="hdb-c" aria-hidden="true">›</span></button>` : `<div class="hdb-r">${inner}</div>`; }).join("") : `<p class="hdb-s">${fut ? "Rien de prévu ce jour-là." : "Rien de noté ce jour-là."}</p>`;
  const B = [], ws = R.filter(r => r.k === "w"), noted = R.some(r => r.k !== "p");
  // jour sans repas noté : le Journal de ce jour reste à un toucher (dans l'app iPhone, seulement aujourd'hui)
  const jour = !fut && M !== "muscu" && !R.some(r => r.k === "n") && (k === tk || !window.ReactNativeWebView) ? `<button class="hdb-j" data-act="homeDayJ" data-v="${k}">Voir le Journal</button>` : "";
  if (fut) {
    if (M !== "nutri" && homeMoveDays(k, W).ok.length) B.push(btn("Déplacer la séance", `data-act="homeMove" data-v="${k}"`, !B.length));
    if (M !== "muscu") B.push(btn("Prévoir un repas", `data-act="homeDayAdd" data-v="${k}"`, !B.length));
  } else {
    if (M !== "muscu") B.push(btn("Ajouter un repas", `data-act="homeDayAdd" data-v="${k}"`, !noted));
    if (M !== "nutri" && !liveWorkout() && ws.length < 2) B.push(ws.length ? btn("Modifier la séance", `data-act="homeDayEdit" data-v="${esc(ws[0].id)}"`) : btn("Ajouter une séance", `data-act="homeDayPast" data-v="${k}"`, !noted && !B.length));
  }
  return `${bg}<div class="hdb" role="dialog" tabindex="-1" aria-label="${esc(homeDayLong(k))}" ${arrow}><b class="hdb-t">${esc(capFr(homeDayLong(k)))}</b>${rows}${jour}${B.length ? `<div class="hdb-b">${B.join("")}</div>` : ""}</div>`;
}
// le focus va dans la bulle quand elle s'ouvre ou change, et revient au jour quand elle se ferme (lecteurs d'écran, clavier) ; Échap la ferme
function homeDayFocus(k) { const e = (S.homeMove && S.homeMove.to && document.querySelector("#app .hdb-d.on")) || document.querySelector("#app .hdb") || (k && document.querySelector(`#app .hday[data-v="${k}"]`)); if (e) e.focus({ preventScroll: true }); }
document.addEventListener("keydown", ev => { if (ev.key === "Escape" && S.homeDayOpen && S.tab === "home" && !S.sheet) { ev.preventDefault(); ACT.homeDayX(); } });
function homeDaySet(k, t) { const d = clone(day(k)); if (t) d.dayType = t; else delete d.dayType; saveDay(k, d); }
Object.assign(ACT, {
  homeDayX: () => { const k = S.homeDayOpen; S.homeDayOpen = null; S.homeMove = null; render(); homeDayFocus(k); },
  homeDaySea: () => { S.homeDayOpen = null; ACT.tab({ dataset: { v: "workout" } }); },
  homeDayPlan: el => { const n = el.dataset.v, m = (homeNextSession() || {}).min; S.homeDayOpen = null; render(); openSheet(() => `<div data-u="muscu"><h2 style="margin:0">${esc(seaVu(n))}</h2>${m ? `<p class="hdb-s">${esc(`prévue, environ ${m} min`)}</p>` : ""}${homeSeaList(n)}</div>`); },
  homeDayW: el => { S.homeDayOpen = null; mfRead(el.dataset.v); },
  homeDayEdit: el => { S.homeDayOpen = null; mfOpen(el.dataset.v); },
  homeDayJ: el => { S.homeDayOpen = null; S.homeAddDay = null; S.day = el.dataset.v; ACT.tab({ dataset: { v: "today" } }); },
  // la feuille d'ajout s'ouvre ici, sur ce jour (S.day) : sans passer par le Journal, qui sur l'iPhone s'ouvre toujours sur aujourd'hui
  homeDayAdd: el => { const k = el.dataset.v; S.homeDayOpen = null; S.day = k; S.homeAddDay = k === todayKey() ? null : k; render(); ACT.openAdd({ dataset: {} }); },
  homeDayPast: el => { S.homeDayOpen = null; S.pastDay = el.dataset.v; render(); openSheet(pastSheet); },
  homeMove: el => { S.homeMove = { from: el.dataset.v, to: null }; render(); homeDayFocus(); },
  homeMoveTo: el => { if (!S.homeMove || el.disabled) return; S.homeMove.to = el.dataset.v; render(); homeDayFocus(); },
  homeMoveX: () => { S.homeMove = null; render(); homeDayFocus(); },
  homeMoveOk: () => {
    const m = S.homeMove; if (!m || !m.to) return;
    if (!homeMoveDays(m.from, homeWeek()).ok.includes(m.to)) return; // jour déjà pris : on en choisit un autre
    const was = { [m.from]: day(m.from).dayType, [m.to]: day(m.to).dayType };
    const nm = homeDayFirstPlan(m.from) && homeNextSession() ? seaDans(homeNextSession().name) : t("La séance");
    homeDaySet(m.from, "repos"); homeDaySet(m.to, "muscu");
    S.homeMove = null; S.homeDayOpen = null; S.homeKDirty = true; render();
    homeUndoToast(t("{0} passe à {1}", nm, t(JOURS_LONG[parseKey(m.to).getDay()])), () => { Object.keys(was).forEach(k => homeDaySet(k, was[k])); });
  }
});
// ---------- lot 3 (cahier du 29/12, § 7) : les feuilles des stats, l'eau, ranger ses stats ----------
// Trois stats sur l'accueil, au départ : pas, calories brûlées, eau. Les autres : sommeil, poids, séance. Toucher une stat ouvre sa
// feuille en bas : la journée, la moyenne, un bouton d'ajout pour l'eau, « Toutes mes stats » et « Mettre une autre stat à la place ».
// La page « Stats du jour » (Voir plus, le crayon) garde Jour / Semaine / Mois ; en haut, « Sur ton accueil » et « Les autres » : on range
// en glissant la poignée ; la toucher sans glisser propose « Monter » et « Descendre » (lecteurs d'écran, clavier). Rien de payant.
// L'eau (nouvelle) : la liste des ajouts du jour en ml (day(k).eau), pour pouvoir « Annuler le dernier » ; objectif 2 L (8 verres).
const HST_ALL = ["pas", "kcal", "eau", "sommeil", "poids", "seance"];
const HST_EAU_GOAL = 2000;
const hstEauL = d => (Array.isArray(d.eau) ? d.eau.filter(x => +x > 0) : +d.eau > 0 ? [+d.eau] : []); // la liste du jour, même abîmée
const hstEau = k => hstEauL(day(k)).reduce((a, b) => a + +b, 0);
const hstL = ml => `${(Math.round(ml / 10) / 100).toLocaleString("fr-FR")} L`;
const hstH = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`; };
const HST_DEF = ["pas", "kcal", "eau"];
// en Nutrition seule, son propre rangement (« homeStatsNutri ») : la séance n'y est pas, le choix des deux autres modes ne doit pas la perdre
const hstRead = (key, M) => { const own = M === "nutri" ? Store.get(key + "Nutri", null) : null, v = Array.isArray(own) ? own : Store.get(key, null); return Array.isArray(v) ? v.filter((x, i) => v.indexOf(x) === i) : null; };
function hstMine(M) { // les 3 stats de l'accueil, dans l'ordre choisi ; jamais la séance en mode Nutrition seule
  M = M || appMode(); const ok = x => HST_ALL.includes(x) && !(M === "nutri" && x === "seance");
  const L = (hstRead("homeStats", M) || HST_DEF).filter(ok);
  HST_ALL.filter(ok).forEach(x => { if (L.length < 3 && !L.includes(x)) L.push(x); });
  return L.slice(0, 3);
}
function hstOrder(M) { // l'accueil d'abord, puis « Les autres » dans l'ordre rangé
  M = M || appMode(); const m = hstMine(M), ok = x => HST_ALL.includes(x) && !m.includes(x) && !(M === "nutri" && x === "seance");
  const o = (hstRead("homeStatsOrder", M) || []).filter(ok); HST_ALL.filter(ok).forEach(x => { if (!o.includes(x)) o.push(x); });
  return m.concat(o);
}
// la dernière vraie pesée (jamais le poids par défaut de latestWeight) ; null sans pesée
function hstPesee() { const t = todayKey(), ks = Store.ids("d-").map(x => x.slice(2)).filter(k => k <= t).sort(); for (let i = ks.length - 1; i >= 0; i--) { const w = +day(ks[i]).weight; if (w > 0) return w; } return null; }
// une stat : icône, valeur, petit texte, part de l'objectif (barre), phrase pour VoiceOver
function hstStat(x, R, sea) {
  const t = todayKey(), d = day(t);
  if (x === "pas") { const no = !R.src.hasSteps; return { ic: "👣", v: no ? "—" : nbFr(R.steps), l: `pas · / ${nbFr(ACT_STEP_GOAL)}`, pc: no ? 0 : hstPct(R.steps, ACT_STEP_GOAL), say: no ? "pas non notés" : `${nbFr(R.steps)} pas` }; }
  if (x === "kcal") return { ic: "🔥", v: nbFr(R.total), l: "kcal · brûlées", pc: hstPct(R.total, targets().tdee), say: `${nbFr(R.total)} kcal brûlées` };
  if (x === "eau") { const ml = hstEau(t); return { ic: "💧", v: ml ? hstL(ml) : "—", l: "d'eau", pc: hstPct(ml, HST_EAU_GOAL), say: ml ? `${hstL(ml)} d'eau` : "eau non notée" }; }
  if (x === "sommeil") return { ic: "😴", v: d.sleep ? hstH(d.sleep) : "—", l: "de sommeil", pc: d.sleep ? hstPct(d.sleep, 8) : 0, say: d.sleep ? `${hstH(d.sleep)} de sommeil` : "sommeil non noté" };
  if (x === "poids") { const w = hstPesee(), wt = w ? uBTxt(w) : "—"; return { ic: "⚖️", v: wt, l: w ? "dernière pesée" : "pas de pesée", pc: 0, say: w ? `dernière pesée ${wt}` : "pas de pesée" }; }
  const sc = hstSeance(R, sea); return { ic: "🏋️", v: sc.v, l: sc.l, pc: sc.pc, say: sc.say };
}
// la feuille d'une stat
function hstWeek(f) { const t = todayKey(), m0 = weekKey(parseKey(t)); return [...Array(7)].map((_, i) => { const k = addDays(m0, i); return { k, l: JOUR_L[i], v: k <= t ? f(k) || 0 : 0, on: k === t, fut: k > t, say: JOUR_C[parseKey(k).getDay()] }; }); }
function hstMiniBars(W, fmt) {
  const mx = Math.max(1, ...W.map(i => i.v));
  return `<div class="hsh-bars" role="img" aria-label="${esc(W.filter(i => !i.fut).map(i => `${i.say} ${i.v ? fmt(i.v) : "rien"}`).join(", "))}">${W.map(i => `<div class="hsh-bc${i.on ? " on" : ""}"><i style="height:${i.v ? Math.max(6, Math.round(100 * i.v / mx)) : 3}%"></i><span>${i.l}</span></div>`).join("")}</div>`;
}
const hstAvgOf = W => { const v = W.filter(i => !i.fut && !i.on && i.v > 0).map(i => i.v); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
const hstRow = (l, v) => `<div class="hsh-r"><span>${esc(l)}</span><b>${esc(v)}</b></div>`;
function hstSheetHTML() {
  const x = S.hstSheet, R = actBurn(todayKey()), t = todayKey(), H = hstStat(x, R, homeSession(t));
  if (S.hstSwap) { // « Mettre une autre stat à la place »
    const mine = hstMine(), other = hstOrder().filter(y => !mine.includes(y));
    return `<div class="hsh"><h2>Mettre une autre stat à la place</h2>${other.map(y => { const o = hstStat(y, R, homeSession(t)); return `<button class="hsh-pick" data-act="hstSwapTo" data-v="${y}"><span aria-hidden="true">${o.ic}</span><span class="grow"><b>${esc(o.v)}</b> ${esc(o.l)}</span></button>`; }).join("")}<button class="hsh-all" data-act="hstSwapX">Annuler</button></div>`;
  }
  let body = "", top = `<div class="hsh-top"><div><b class="hsh-v">${esc(H.v)}</b> <span class="hsh-l">${esc(H.l)}</span></div><span class="hsh-ic" aria-hidden="true">${H.ic}</span></div>`;
  if (x === "eau") {
    const ml = hstEau(t), n = Math.min(8, Math.floor(ml / 250));
    top = `<div class="hsh-top"><div><b class="hsh-v">${ml ? hstL(ml) : "0 L"}</b> <span class="hsh-l">aujourd'hui</span></div><span class="hsh-ic" aria-hidden="true">💧</span></div>`;
    body = `<div class="hsh-cups" role="img" aria-label="${n} verres sur 8">${[...Array(8)].map((_, i) => `<i${i < n ? ' class="on"' : ""}></i>`).join("")}</div>
      <div class="hsh-b"><button class="hs2-go" data-act="hstEau" data-v="250">+ 250 ml</button><button class="hs2-go" data-act="hstEau" data-v="500">+ 500 ml</button></div>
      ${ml ? `<button class="hsh-all" data-act="hstEauUndo">Annuler le dernier</button>` : ""}`;
  } else if (x === "pas") {
    const W = hstWeek(k => actSource(k).steps), a = hstAvgOf(W);
    top = `<div class="hsh-top"><div><b class="hsh-v">${esc(H.v)}</b> <span class="hsh-l">pas aujourd'hui</span></div><span class="hsh-ic" aria-hidden="true">👣</span></div>`;
    body = hstMiniBars(W, v => `${nbFr(v)} pas`) + hstRow("Moyenne de la semaine", a ? `${nbFr(a)} pas` : "—") + hstSrcHTML(R.src, false);
  } else if (x === "kcal") {
    const K = hstKcal("jour");
    body = K.rows.map(([l, v]) => hstRow(l.replace(" (depuis minuit)", ""), `${nbFr(v)}`)).join("") + (appMode() === "muscu" ? "" : `<p class="hsh-note">Elles ne s'ajoutent pas à ce que tu peux manger.</p>`);
  } else if (x === "sommeil") {
    const W = hstWeek(k => day(k).sleep), a = hstAvgOf(W);
    top = `<div class="hsh-top"><div><b class="hsh-v">${day(t).sleep ? hstH(day(t).sleep) : "—"}</b> <span class="hsh-l">cette nuit</span></div><span class="hsh-ic" aria-hidden="true">😴</span></div>`;
    body = hstMiniBars(W, hstH) + hstRow("Moyenne de la semaine", a ? hstH(a) : "—") + `<button class="hsh-all" data-act="hstDaily">${day(t).sleep ? "Changer" : "Noter mon sommeil"}</button>`;
  } else if (x === "poids") {
    body = `<button class="hsh-all" data-act="hstDaily">Noter mon poids</button>`;
  } else {
    body = hstRow("Aujourd'hui", `${H.v} ${H.l}`);
  }
  return `<div class="hsh" data-k="${x}">${top}${body}<button class="hsh-all" data-act="statsOpen">Toutes mes stats</button><button class="hsh-swap" data-act="hstSwap">Mettre une autre stat à la place</button></div>`;
}
// la page Stats du jour, onglet Jour : ranger ses stats
function hstRangeHTML() {
  const R = actBurn(todayKey()), sea = homeSession(todayKey()), L = hstOrder();
  const row = (x, i) => { const o = hstStat(x, R, sea); return `<div class="hsr" data-k="${x}" data-i="${i}"><span class="hsr-i" aria-hidden="true">${o.ic}</span><span class="grow"><b>${esc(o.v)}</b><span>${esc(o.l)}</span></span><button class="hsr-h" data-act="hstMoveAsk" data-v="${x}" aria-label="${esc(t("Déplacer : {0}", t(o.say)))}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>`; };
  return `<div class="hsr-sec"><h2 class="hsr-t">Sur ton accueil</h2><div class="hsr-l">${L.slice(0, 3).map(row).join("")}</div><h2 class="hsr-t">Les autres</h2><div class="hsr-l">${L.slice(3).map((x, i) => row(x, i + 3)).join("")}</div>${L.join() === hstDef().join() ? "" : `<button class="hsh-all" data-act="hstReset">Rangement d'origine</button>`}</div>`;
}
const hstDef = M => HST_ALL.filter(x => !((M || appMode()) === "nutri" && x === "seance"));
function hstSaveOrder(L) { const n = appMode() === "nutri" ? "Nutri" : ""; Store.set("homeStats" + n, L.slice(0, 3)); Store.set("homeStatsOrder" + n, L); }
Object.assign(ACT, {
  hstSheet: el => { S.hstSheet = el.dataset.k; S.hstSwap = false; openSheet(hstSheetHTML); },
  hstEau: el => { const t = todayKey(), d = clone(day(t)); d.eau = hstEauL(d).concat(+el.dataset.v); saveDay(t, d); openSheet(hstSheetHTML); render(); },
  hstEauUndo: () => { const t = todayKey(), d = clone(day(t)); d.eau = hstEauL(d).slice(0, -1); saveDay(t, d); openSheet(hstSheetHTML); render(); },
  hstDaily: () => { S.day = todayKey(); closeSheet(); ACT.openDaily(); },
  hstSwap: () => { S.hstSwap = true; openSheet(hstSheetHTML); },
  hstSwapX: () => { S.hstSwap = false; openSheet(hstSheetHTML); },
  hstSwapTo: el => { const L = hstMine(), i = L.indexOf(S.hstSheet); if (i >= 0) L[i] = el.dataset.v; const O = hstOrder(); hstSaveOrder(L.concat(O.filter(x => !L.includes(x)))); S.hstSwap = false; S.hstSheet = el.dataset.v; closeSheet(); render(); },
  hstReset: () => { hstSaveOrder(hstDef()); render(); },
  hstMoveAsk: el => { if (window._hstDragged && performance.now() - window._hstDragged < 400) return; const x = el.dataset.v, L = hstOrder(), i = L.indexOf(x);
    openSheet(() => `<div class="hsh"><h2>Déplacer</h2>${i > 0 ? `<button class="hsh-all" data-act="hstMove" data-v="${x}" data-d="-1">Monter</button>` : ""}${i < L.length - 1 ? `<button class="hsh-all" data-act="hstMove" data-v="${x}" data-d="1">Descendre</button>` : ""}<button class="hsh-swap" data-act="closeSheet">Annuler</button></div>`); },
  hstMove: el => { const L = hstOrder(), i = L.indexOf(el.dataset.v), j = i + +el.dataset.d; if (i < 0 || j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; hstSaveOrder(L); closeSheet(); render(); }
});
// glisser la poignée : la ligne suit le doigt ; lâchée, elle prend la place la plus proche (les 3 premières vont sur l'accueil)
// S.dragging pendant tout le geste : une synchro qui arrive attend (render, ui.js). Un seul doigt : les autres sont ignorés.
(function () {
  let g = null;
  const free = () => { const c = g; g = null; S.dragging = false; c.r.style.transform = ""; c.r.classList.remove("drag"); return c; };
  const wake = () => setTimeout(() => { if (pendingRender && !S.dragging) render(); }, 60); // après le toucher : il doit encore ouvrir « Monter / Descendre »
  document.addEventListener("pointerdown", ev => {
    const h = ev.target.closest && ev.target.closest(".hsr-h"); if (!h || ev.button > 0) return;
    if (g) { if (g.r.isConnected) return; free(); }
    const r = h.closest(".hsr"); g = { r, x: r.dataset.k, y0: ev.clientY, on: false, id: ev.pointerId }; S.dragging = true;
    try { h.setPointerCapture(ev.pointerId); } catch (e) { /* déjà relâché */ }
  });
  document.addEventListener("pointermove", ev => {
    if (!g || ev.pointerId !== g.id) return; const dy = ev.clientY - g.y0;
    if (!g.on && Math.abs(dy) > 6) { g.on = true; g.r.classList.add("drag"); }
    if (g.on) { g.r.style.transform = `translateY(${dy}px)`; ev.preventDefault(); }
  }, { passive: false });
  document.addEventListener("pointerup", ev => {
    if (!g || ev.pointerId !== g.id) return;
    if (!g.on) { free(); wake(); return; }
    const m = e => { const b = e.getBoundingClientRect(); return b.top + b.height / 2; }, mid = m(g.r);
    const others = [...document.querySelectorAll(".hsr")].filter(r => r !== g.r).map(r => ({ k: r.dataset.k, m: m(r) }));
    const c = free(); window._hstDragged = performance.now();
    hstSaveOrder(others.filter(o => o.m < mid).map(o => o.k).concat(c.x, others.filter(o => o.m >= mid).map(o => o.k))); render();
  });
  const stop = ev => { if (!g || (ev && ev.pointerId !== undefined && ev.pointerId !== g.id)) return; if (g.on) window._hstDragged = performance.now(); free(); wake(); };
  document.addEventListener("pointercancel", stop); document.addEventListener("lostpointercapture", stop); window.addEventListener("blur", () => stop());
})();
