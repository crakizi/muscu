// ===================== PROFIL : UN ONGLET (lot 1, 29/12/2026, cahier privé « profil, communauté et rangs ») =====================
// Barre du bas : Accueil · Nutrition · Séance · Explorer · Profil (Explorer prend la place de Progrès). Le Profil a trois parties :
// Moi (S.tab "profile"), Progrès (S.tab "progress", l'écran d'avant tel quel) et Communauté (S.tab "amis", la page Amis d'avant).
// Les clés d'onglet ne changent pas : tous les anciens liens (Accueil, séance terminée, récupération…) arrivent au même endroit.
// Moi = la carte (Kettle, nom, rangs), la semaine sur une ligne, la bonne nouvelle de la semaine, puis tout le Profil d'avant.
// Toucher la semaine ouvre le mois (S.pfSub = "mois") : séances, repas notés, records ; toucher un jour l'ouvre dessous.
// « Mon app sert à » : rien de l'autre partie (nutrition seule : pas de lignes de sport ; muscu seule : pas de lignes de nutrition).
// Chargé après langue.js (dernière enveloppe de viewProfile). Rien d'inventé : sans données, la ligne n'existe pas.

NAV_TABS.splice(0, NAV_TABS.length, ["home", "Accueil"], ["nutrition", "Nutrition"], ["workout", "Séance"], ["explore", "Explorer"], ["profile", "Profil"]);
// onglet allumé : tout ce qui vivait dans Progrès ou dans le Profil allume maintenant « Profil »
Object.assign(NAV_OF, { profile: "profile", progress: "profile", amis: "profile", friends: "profile", histw: "profile", modif: "profile", recup: "profile",
  rmuscu: "profile", douleurs: "profile", masalle: "profile", profilnut: "profile", sons: "profile", notifs: "profile", rappel: "profile", unites: "profile" });
// glisser d'un écran à l'autre : dans l'ordre de la barre, puis les trois parties du Profil
if (typeof SWIPE_TABS !== "undefined") SWIPE_TABS.splice(0, SWIPE_TABS.length, "home", "today", "fridge", "workout", "explore", "profile", "progress", "amis");

const PF_PARTS = [["profile", "Moi"], ["progress", "Progrès"], ["amis", "Communauté"]];
// en-tête commun aux trois parties ; la roue des réglages viendra du chantier de la séance (pfGearHTML, s'il existe)
function pfHeadHTML(cur) {
  return `<div class="row between pfhd"><h1>Profil</h1>${typeof pfGearHTML === "function" ? pfGearHTML() : ""}</div>
    <div class="pfseg" role="tablist">${PF_PARTS.map(([k, l]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? "on" : ""}" data-act="tab" data-v="${k}">${l}</button>`).join("")}</div>`;
}
const pfMode = () => (typeof appMode === "function" ? appMode() : "both");

// ---------- les données (sans HTML, testées dans testprofilonglet.py) ----------
// la semaine en cours, du lundi au dimanche : jour fait = une séance terminée (sport) ou des repas notés (nutrition seule)
function pfWeek(now = new Date()) {
  const mode = pfMode(), lun = weekKey(now), tk = todayKey();
  const ses = {}; workouts().filter(w => !w.live).forEach(w => { ses[dateKey(new Date(w.start))] = 1; });
  return [...Array(7)].map((_, i) => { const k = addDays(lun, i), meals = ((day(k) || {}).entries || []).length > 0;
    return { k, today: k === tk, future: k > tk, done: k > tk ? false : mode === "nutri" ? meals : !!ses[k] }; }); // un repas prévu n'est pas un repas noté
}
// jours notés d'affilée jusqu'à aujourd'hui (ou hier si aujourd'hui n'est pas encore noté)
function pfNotedRun(now = new Date()) {
  const has = k => ((day(k) || {}).entries || []).length > 0; let k = dateKey(now); if (!has(k)) k = addDays(k, -1);
  let n = 0; while (has(k) && n < 400) { n++; k = addDays(k, -1); } return n;
}
// la bonne nouvelle de la semaine, d'après les vraies données : la plus grosse hausse de charge sur un exercice (poids × reps),
// sinon les séances de la semaine, sinon les jours notés d'affilée ; rien du tout = pas de carte
function pfGoodNews(now = new Date()) {
  const mode = pfMode(), lun = parseKey(weekKey(now)).getTime(), done = workouts().filter(w => !w.live);
  if (mode !== "nutri") {
    const wk = done.filter(w => w.start >= lun); let best = null;
    const liveIds = new Set(workouts().filter(w => w.live).map(w => w._id)); // la séance en cours ne compte pas avant « Terminer »
    const ids = [...new Set(wk.flatMap(w => (w.ex || []).map(e => e.id)))].filter(id => mtOf(id) === "wr");
    ids.forEach(id => {
      const top = (ss, f) => ss.filter(f).map(s => (typeof mRecView === "function" ? mRecView(s) : s)).filter(s => s && +s.w > 0 && +s.r > 0).reduce((b, s) => (!b || +s.w > +b.w || (+s.w === +b.w && +s.r > +b.r) ? s : b), null);
      const h = exerciseHistory(id).filter(x => !liveIds.has(x.wid)), cur = top(h.filter(x => x.date >= lun).flatMap(x => x.sets), s => +s.w > 0 && +s.r > 0 && !s.wu);
      const old = top(h.filter(x => x.date < lun).flatMap(x => x.sets), s => +s.w > 0 && +s.r > 0 && !s.wu);
      if (cur && old && +cur.w > +old.w) { const d = Math.round((cur.w - old.w) * 100) / 100; if (!best || d > best.d) best = { kind: "gain", id, d, w: +cur.w, r: +cur.r }; }
    });
    if (best) return best;
    if (wk.length) return { kind: "seances", n: wk.length };
  }
  if (mode !== "muscu") { const n = pfNotedRun(now); if (n >= 2) return { kind: "notes", n }; }
  return null;
}
// un jour du mois : séances (avec leurs records), repas notés, et si un record y a été battu ; un jour à venir n'a rien de noté
function pfDayInfo(k, rec) {
  rec = rec || workoutRecords(); const mode = pfMode(), fut = k > todayKey();
  const ses = mode === "nutri" || fut ? [] : workouts().filter(w => !w.live && dateKey(new Date(w.start)) === k);
  const meals = mode === "muscu" || fut ? [] : ((day(k) || {}).entries || []);
  const named = meals.every(e => e && e.meal), nMeals = named ? new Set(meals.map(e => e.meal)).size : 0; // le repas est facultatif : on ne compte des repas que s'ils sont tous indiqués
  return { ses, meals: meals.length, nMeals, kcal: meals.length ? r0(dayTotals(k).kcal) : 0, recs: ses.reduce((s, w) => s + (rec[w._id] || 0), 0) };
}

// ---------- Moi ----------
const pfKettle = (cls = "") => typeof KETTLE !== "undefined" && KETTLE.content ? `<img class="pfk ${cls}" src="${KETTLE.content.src}" alt="" width="${KETTLE.content.w}" height="${KETTLE.content.h}">` : `<span class="pfk pfk0 ${cls}" aria-hidden="true">👤</span>`;
const PF_DAYS = ["L", "M", "M", "J", "V", "S", "D"];
function pfMeCardHTML() {
  const name = (typeof frMe === "function" && frMe() && frMe().pseudo) || "Ma semaine"; // pas de prénom dans le profil : rien d'inventé
  const wk = pfWeek(), lab = pfMode() === "nutri" ? "repas notés" : "séance faite";
  return `<div class="pfme"><div class="row" style="gap:12px;align-items:center"><span class="pfav">${pfKettle()}</span><div class="grow"><div class="b pfname">${esc(name)}</div>
      <div class="xs mut">${typeof pfRankLineHTML === "function" ? pfRankLineHTML() : ""}</div></div>${typeof pfRankBadgeHTML === "function" ? pfRankBadgeHTML() : ""}</div>
    <button class="pfweek" data-act="pfMois" aria-label="Ouvrir le mois">${wk.map((d, i) => `<span class="pfd${d.done ? " on" : ""}${d.today ? " today" : ""}" aria-label="${fmtDay(d.k)}${d.done ? `, ${lab}` : ""}"><i>${PF_DAYS[i]}</i></span>`).join("")}</button></div>`;
}
function pfNewsHTML() {
  const g = pfGoodNews(); if (!g) return "";
  let big = "", sub = "";
  if (g.kind === "gain") { big = `+${fmtKg(uWVal(g.d))} ${uW()} · ${esc(getEx(g.id).name)}`; sub = `Ton meilleur : ${fmtKg(uWVal(g.w))} ${uW()} × ${g.r}`; }
  else if (g.kind === "seances") { big = `${g.n} séance${g.n > 1 ? "s" : ""} cette semaine`; sub = "Continue comme ça"; }
  else { big = `${g.n} jours notés de suite`; sub = "Tes repas sont à jour"; }
  return `<div class="card pfnews"><div class="row" style="gap:12px;align-items:center">${pfKettle("big")}<div class="grow"><div class="xs pfnl">Cette semaine</div><div class="b pfnb">${big}</div><div class="xs pfns">${sub}</div></div></div></div>`;
}
// « Mon app sert à » : on retire les cartes de l'autre partie (le réglage reste dans « Mon app sert à » pour revenir en arrière)
const PF_SPORT = ["Mon entraînement", "Séance"], PF_NUT = ["Nutrition", "Objectifs selon le jour"];
function pfFilterMode(html) {
  const mode = pfMode(); if (mode === "both") return html;
  const drop = mode === "nutri" ? PF_SPORT : PF_NUT, t = document.createElement("template"); t.innerHTML = html;
  t.content.querySelectorAll(".card").forEach(c => { const h = c.querySelector(":scope > h2"); if (h && drop.includes(h.textContent.trim())) c.remove(); });
  const tile = mode === "nutri" ? "séances" : "jours notés"; // tuile de chiffres de l'autre partie (en-tête du profil)
  t.content.querySelectorAll(".pstats > div").forEach(d => { const sp = d.querySelector("span"); if (sp && sp.textContent.trim() === tile) d.remove(); });
  return t.innerHTML;
}

// ---------- le mois ----------
// le mois le plus ancien : celui de la première séance ou du premier jour avec un repas noté (selon « Mon app sert à »)
function pfOldestMonth(cur = monthOf(Date.now())) {
  const mode = pfMode(), tk = todayKey(), L = [cur];
  if (mode !== "nutri") { const all = workouts().filter(w => !w.live); if (all.length) L.push(monthOf(Math.min(...all.map(w => w.start)))); }
  if (mode !== "muscu") { const k = Store.ids("d-").map(x => x.slice(2)).filter(x => x <= tk && ((day(x) || {}).entries || []).length).sort()[0]; if (k) L.push(k.slice(0, 7)); }
  return L.sort()[0];
}
function pfMoisHTML() {
  const now = new Date(), cur = monthOf(now.getTime()), mk = S.pfMonth = S.pfMonth || cur, tk = todayKey(), mode = pfMode(), rec = workoutRecords();
  const oldest = pfOldestMonth(cur);
  const [y, m] = mk.split("-").map(Number), nd = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const cells = [...Array(off)].map(() => "<span></span>").concat([...Array(nd)].map((_, d) => {
    const k = `${y}-${pad(m)}-${pad(d + 1)}`, I = pfDayInfo(k, rec), any = I.ses.length || I.meals;
    const cl = `pfc${I.ses.length ? " ses" : ""}${I.recs ? " rec" : ""}${k === tk ? " today" : ""}${S.pfDay === k ? " sel" : ""}`;
    const lab = [I.ses.length ? `${I.ses.length} séance${I.ses.length > 1 ? "s" : ""}` : "", I.meals ? "repas notés" : "", I.recs ? "record" : ""].filter(Boolean).join(", ");
    return `<${k > tk ? "span" : "button"} class="${cl}" ${k > tk ? "" : `data-act="pfDay" data-v="${k}"`} aria-label="${fmtDay(k)}${lab ? ", " + lab : ""}"><b>${d + 1}</b>${I.meals ? '<i class="pfdot"></i>' : ""}</${k > tk ? "span" : "button"}>`;
  }));
  const leg = [mode !== "nutri" ? '<span><i class="pfl ses"></i>séance</span>' : "", mode !== "muscu" ? '<span><i class="pfl dot"></i>repas notés</span>' : "", mode !== "nutri" ? '<span><i class="pfl rec"></i>record</span>' : ""].join("");
  let sel = "";
  if (S.pfDay && S.pfDay.startsWith(mk)) {
    const I = pfDayInfo(S.pfDay, rec), d = parseKey(S.pfDay);
    const rows = I.ses.map(w => { const n = rec[w._id] || 0;
      return `<div class="entry" data-act="openHist" data-v="${esc(w._id)}"><span class="pfi" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS.workout}</svg></span><div class="grow"><div class="b">${esc(w.name)}</div><div class="xs mut">${w.imp && !(w.end > w.start) ? "" : fmtDurH(w.end ? sxDurMs(w, w.end) : 0)}${n ? `${w.imp && !(w.end > w.start) ? "" : " · "}${n} record${n > 1 ? "s" : ""}` : ""}</div></div><span class="mut">›</span></div>`; });
    if (I.meals) rows.push(`<div class="entry" data-act="pfMeals" data-v="${S.pfDay}"><span class="pfi" aria-hidden="true">${PF_FORK}</span><div class="grow"><div class="b">${I.nMeals ? `${I.nMeals} repas` : `${I.meals} aliment${I.meals > 1 ? "s" : ""} noté${I.meals > 1 ? "s" : ""}`}</div><div class="xs mut">${I.kcal} kcal</div></div><span class="mut">›</span></div>`);
    sel = `<div class="pfsel"><h2>${capFr(JOURS_LONG[d.getDay()])} ${d.getDate()}</h2>${rows.join("") || `<p class="sm mut" style="margin:0">Rien de noté ce jour-là.</p>`}</div>`;
  }
  return `${statusBanner()}<div class="row pfmh"><button class="ghost amback" data-act="pfBack" aria-label="Retour">‹</button><h1 style="margin:0">${capFr(monthLabel(mk))}</h1></div>
    <div class="pfcal"><div class="row between"><button class="ghost small" data-act="pfNav" data-v="-1" aria-label="Mois précédent" ${mk > oldest ? "" : "disabled"}>‹</button><span></span><button class="ghost small" data-act="pfNav" data-v="1" aria-label="Mois suivant" ${mk < cur ? "" : "disabled"}>›</button></div>
      <div class="pfcg">${PF_DAYS.map(l => `<span class="xs mut">${l}</span>`).join("")}${cells.join("")}</div><div class="pfleg xs mut">${leg}</div></div>
    ${sel || `<p class="xs mut c">Touche un jour pour l'ouvrir.</p>`}`;
}

// ---------- les trois parties ----------
// couverts (repas) ; l'haltère est celle de la barre du bas (ICONS.workout)
const PF_FORK = '<svg viewBox="0 0 24 24"><path d="M7 3v7M5 3v4.5a2 2 0 0 0 4 0V3M7 10.5V21M17 3c-1.8 1-3 3.6-3 6.6V13h3v8"/></svg>';
// la couleur des trois parties et de leurs sous-pages : celle de Progrès, en un seul endroit (theme.js lit DS_UNIV[S.tab])
if (typeof DS_UNIV === "object" && DS_UNIV) Object.assign(DS_UNIV, { profile: "progression", progress: "progression", amis: "progression" });
const PF_SUBS = { mois: () => pfMoisHTML() }; // sous-pages de Moi (S.pfSub) ; rangs.js ajoute « rang » et « rangs »
(function () {
  const vP = viewProfile, vG = viewProgress, vA = typeof viewAmis === "function" ? viewAmis : null, tR = tabResolve;
  viewProfile = function () {
    if (S.tab !== "profile") return vP.apply(this, arguments); // écran de repli d'une sous-page : inchangé
    if (S.pfSub && PF_SUBS[S.pfSub]) return PF_SUBS[S.pfSub](); // sous-pages de Moi : le mois, et les rangs (rangs.js)
    const h = vP.apply(this, arguments), i = h.indexOf("<h1>Profil</h1>");
    const top = pfHeadHTML("profile") + pfMeCardHTML() + pfNewsHTML();
    return pfFilterMode((i >= 0 ? h.slice(0, i) + top + h.slice(i + 15) : top + h).replace('<div class="avatar">👤</div>', ""));
  };
  viewProgress = function () {
    const h = vG.apply(this, arguments); if (S.progSub || S.tab !== "progress") return h; // sous-écrans de Progrès : inchangés (‹ retour)
    const a = '<div class="row between"><h1>Progrès</h1>', i = h.indexOf(a);
    return i >= 0 ? h.slice(0, i) + pfHeadHTML("progress") + '<div class="row between pfsub">' + h.slice(i + a.length) : pfHeadHTML("progress") + h;
  };
  if (vA) viewAmis = function () {
    const h = vA.apply(this, arguments); if (S.tab !== "amis") return h;
    return h.replace(/<div class="row" style="gap:6px;align-items:center"><button class="ghost amback"[^>]*>‹<\/button><h1 style="margin:0">Amis<\/h1><\/div>/, "<span></span>")
      .replace('<div class="row between amhead">', pfHeadHTML("amis") + '<div class="row between amhead">')
      .replace(/<div class="card amempty">[\s\S]*$/, m => amisOn() ? m : `<div class="card amempty pfsoon">${pfKettle("big")}<p><b>La communauté arrive bientôt</b></p><p class="xs mut">Tu pourras partager tes séances et tes recettes avec tes amis.</p></div>`);
  };
  tabResolve = function () { const v = tR.apply(this, arguments); if (v === "profile") S.pfSub = null; return v; };
})();
Object.assign(ACT, {
  pfMois: () => { S.pfSub = "mois"; S.pfMonth = monthOf(Date.now()); S.pfDay = null; render(); window.scrollTo(0, 0); },
  pfBack: () => { S.pfSub = null; S.pfDay = null; render(); window.scrollTo(0, 0); },
  pfNav: el => { const [y, m] = (S.pfMonth || monthOf(Date.now())).split("-").map(Number); S.pfMonth = monthOf(new Date(y, m - 1 + +el.dataset.v, 1).getTime()); S.pfDay = null; render(); },
  pfDay: el => { S.pfDay = S.pfDay === el.dataset.v ? null : el.dataset.v; render(); },
  pfMeals: el => { S.day = el.dataset.v; ACT.tab({ dataset: { v: "today" } }); }
});
// une séance ouverte depuis le mois revient au mois (mfLeave relit S.hw.from)
(function () { const o = ACT.openHist; if (typeof o !== "function") return;
  ACT.openHist = function (el) { const pf = S.tab === "profile"; const r = o.apply(this, arguments); if (pf && S.hw && S.tab === "histw") { S.hw.from = "profile"; } return r; }; })();
// le mois se referme dès qu'on quitte Profil (sauf vers une séance ouverte depuis lui, sa modification ou son partage) : l'app iPhone change S.tab sans tabResolve
(function () { const r0 = render; render = function () { if (S.pfSub && !["profile", "histw", "modif", "partage"].includes(S.tab)) S.pfSub = null; return r0.apply(this, arguments); }; })();
// l'écran suivait le doigt : il se remet en place (comme les pages du frigo, frigovue.js) ; sinon la page restait décalée
const pfSnap = () => { const a = $("#app"); a.style.transition = "transform .2s ease-out"; a.style.transform = ""; };
// geste retour (glisser vers la droite) dans une sous-page de Moi : comme « ‹ », pas l'onglet Explorer (même règle que Progrès)
if (typeof swipeGo === "function") (function () { const sg = swipeGo;
  swipeGo = function (dir) { if (dir < 0 && S.tab === "profile" && S.pfSub) { pfSnap(); (S.pfSub === "rangs" ? ACT.rgBack : ACT.pfBack)(); return; } return sg.apply(this, arguments); }; })();
// « Muscu » seule : la carte Nutrition n'est plus dans Moi, alors « Mon profil nutrition » (régime, allergies) s'ouvre depuis
// l'onglet Nutrition, en bas du Journal et de la Cuisine (accès discret), et son « ‹ » y ramène
const pfPnutHTML = () => `<button class="ghost small pfpnut" data-act="pfPnut">Mon profil nutrition : régime, allergies ›</button>`;
(function () {
  const here = () => pfMode() === "muscu" && (S.tab === "today" || (S.tab === "fridge" && !S.fg));
  const vT = typeof viewTodayN === "function" ? viewTodayN : null, vK = viewKitchen;
  if (vT) viewTodayN = function () { const h = vT.apply(this, arguments); return here() ? h + pfPnutHTML() : h; };
  viewKitchen = function () { const h = vK.apply(this, arguments); return here() ? h + pfPnutHTML() : h; };
  if (typeof viewProfilNut === "function") { const vN = viewProfilNut;
    viewProfilNut = function () { const h = vN.apply(this, arguments), f = S.pnFrom;
      return f === "today" || f === "fridge" ? h.replace('data-act="tab" data-v="profile" aria-label="Retour au profil"', `data-act="tab" data-v="${f}" aria-label="Retour"`) : h; }; }
  // la barre allume « Nutrition » tant que la page vient de là
  const tR = tabResolve; tabResolve = function () { const v = tR.apply(this, arguments); if (v !== "profilnut") S.pnFrom = null; NAV_OF.profilnut = S.pnFrom ? "nutrition" : "profile"; return v; };
})();
ACT.pfPnut = () => { S.pnFrom = S.tab; ACT.tab({ dataset: { v: "profilnut" } }); window.scrollTo(0, 0); };
