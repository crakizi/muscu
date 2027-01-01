// ===================== PROFIL SUR UNE PAGE ET « MES PROGRÈS » (lot B du rangement, 31/12/2026) =====================
// Cahier privé « rangement, profil, progrès et communauté » (31/12), maquettes 4 à 8 et 13. Remplace Profil › Moi et Profil › Progrès.
// Clés d'écran inchangées : S.tab "profile" (le profil) et "progress" (Mes progrès) ; tous les anciens liens arrivent au même endroit.
// Contrat avec le lot A (barre du bas, haut des onglets) : openProfil() et openProgres(section), section = force, corps ou seances ;
// le « ‹ » revient à l'onglet d'où l'on vient. Rien n'est écrit dans le stockage : les écrans relisent les mêmes données.
// Chaque page est une liste de blocs (PP_PROFIL, PP_FORCE…) : pour déplacer ou retirer un bloc, on change une ligne.
// Un bloc sans données renvoie "" : pas de carte vide.

// ---------- ouvrir et revenir ----------
const PP_SECS = [["force", "Force"], ["corps", "Corps"], ["seances", "Séances"]];
const ppSecsOn = () => (pfMode() === "nutri" ? PP_SECS.filter(s => s[0] === "corps") : PP_SECS);
// anciennes clés de Progrès : « exos » devient « force »
const ppSec = () => { const s = S.progTab === "exos" ? "force" : S.progTab, L = ppSecsOn(); return L.some(x => x[0] === s) ? s : L[0][0]; };
const PP_SELF = ["profile", "progress"];
// d'où l'on vient, retenu au moment du dessin (donc pour tous les liens, même ceux qui changent S.tab sans ACT.tab) : seulement un vrai
// onglet, ou le profil pour Mes progrès. Au retour d'une sous-page (douleurs, salle, réglages, une séance…), l'origine déjà connue reste ;
// arrivé sur un vrai onglet, on repart de zéro. Relecture du 31/12 : sinon « ‹ » rouvrait la sous-page, en boucle.
const ppReal = k => ["home", "today", "fridge", "workout", "explore"].includes(k) || (!!k && !PP_SELF.includes(k) && NAV_TABS.some(t => t[0] === k));
let PP_LAST = S.tab;
function ppOrig() {
  const k = S.tab, p = PP_LAST, nav = S.ppNav; PP_LAST = k; S.ppNav = false; if (k === p) return;
  if (ppReal(k)) { S.ppTab = k; S.pfOrig = S.pgOrig = null; }
  else if (k === "profile") S.pfOrig = nav ? "home" : ppReal(p) ? p : S.pfOrig || S.ppTab || "home";
  else if (k === "progress") S.pgOrig = nav ? "profile" : ppReal(p) || p === "profile" ? p : S.pgOrig || (S.pfOrig ? "profile" : S.ppTab || "profile");
}
function openProfil() { S.pfSub = null; S.sheet = null; S.tab = "profile"; render(); window.scrollTo(0, 0); }
function openProgres(section) { if (section) S.progTab = section; S.progSub = null; S.sheet = null; S.tab = "progress"; render(); window.scrollTo(0, 0); }
// le bouton Profil de la barre du bas n'est pas un lien depuis un onglet : « ‹ » y mène à l'Accueil
(function () { const tR = tabResolve; tabResolve = function (el) { const v = tR.apply(this, arguments); S.ppNav = PP_SELF.includes(v) && !!(el && el.closest && el.closest("#nav")); return v; }; })();
// la barre allume l'onglet d'où l'on vient (quand on est venu d'un onglet)
// tant que la barre du bas a encore un bouton Profil (avant le lot A), c'est lui qui s'allume ; sans ce bouton, l'onglet d'où l'on vient
(function () { if (typeof NAV_OF !== "object" || !NAV_OF) return; const inBar = () => typeof NAV_TABS === "object" && NAV_TABS.some(t => t[0] === "profile");
  const lit = o => (inBar() ? "profile" : o && o !== "profile" ? NAV_OF[o] || o : "profile");
  Object.defineProperty(NAV_OF, "profile", { enumerable: true, configurable: true, get: () => (S.pfOrig ? lit(S.pfOrig) : "profile") });
  Object.defineProperty(NAV_OF, "progress", { enumerable: true, configurable: true, get: () => (S.pgOrig && S.pgOrig !== "profile" ? lit(S.pgOrig) : NAV_OF.profile) }); })();

// ---------- les données : un seul passage sur les séances terminées ----------
// par exercice, ses séances de la plus ancienne à la plus récente : la série la plus lourde (poids × reps), la meilleure note
// (setScore, comme les records), le volume ; recalculé une fois par affichage (rapide avec 300 exercices et des années de séances)
let PP_C = null, PP_U = null;
(function () { const r0 = render; render = function () { PP_C = PP_U = null; ppOrig(); return r0.apply(this, arguments); }; })();
function ppData() {
  if (PP_C) return PP_C;
  const bw = bwNow(), ex = {}, ws = pgDone().slice().sort((a, b) => a.start - b.start), vu = hjVus(ws);
  ws.forEach(w => (w.ex || []).forEach(e => {
    const ss = statSets(e); if (!ss.length) return;
    const id = vu(e.id), x = ex[id] || (ex[id] = { id, mt: mtOf(id), ss: [] }), mt = x.mt;
    let top = null, best = null, sc = -Infinity, vol = 0;
    // comme les records (mRecView, measure.js) : négatives et partielles ne comptent pas, « 6+3+2 » = sa plus longue mini-série ; le volume garde tout
    ss.forEach(s => { vol += (+s.w || 0) * (+s.r || 0); const y = mRecView(s); if (!y) return;
      const v = setScore(s, mt, bw); if (v > sc || (v === sc && pgMoreReps(y, mRecView(best)))) { sc = v; best = s; }
      if (+y.w > 0 && +y.r > 0 && (!top || +y.w > +top.w || (+y.w === +top.w && +y.r > +mRecView(top).r))) top = s; });
    if (top) x.kg = mt === "wr";
    const last = x.ss[x.ss.length - 1];
    if (last && last.wid === w._id) { last.sets.push(...ss); if (best && (sc > last.sc || (sc === last.sc && pgMoreReps(mRecView(best), mRecView(last.best))))) { last.sc = sc; last.best = best; } if (top && (!last.top || +top.w > +last.top.w)) last.top = top; last.vol += vol; last.n += ss.length; }
    else x.ss.push({ date: w.start, wid: w._id, sets: ss.slice(), top, best, sc, vol, n: ss.length });
  }));
  return (PP_C = { ex, ws, vu });
}
const PP_PER = [["1m", "1 mois", 30], ["3m", "3 mois", 91], ["1a", "1 an", 365]];
const ppPer = k => PP_PER.find(x => x[0] === k) || PP_PER[1];
const ppKg = x => !!x.kg; // un exercice à charge (poids × reps avec des kilos)
const ppEst = x => x.mt === "lest" || x.mt === "assist"; // lesté, assisté : force estimée avec le poids du corps (setScore), toujours écrit
// valeur d'une séance : la charge la plus lourde (poids × reps), sinon la meilleure note (reps, temps, distance, force estimée) ;
// null = rien à comparer (séance sans charge, seulement des partielles…), jamais 0
function ppV(x, s) {
  if (ppKg(x)) return s.top ? +s.top.w : null; if (!s.best) return null;
  return (x.mt === "wr" ? mN(mRecView(s.best).r) : ppEst(x) ? mR1(s.sc) : s.sc) || null;
}
// l'unité des charges, lue une seule fois par affichage (la relire pour chaque ligne prenait la moitié du temps de la recherche)
const ppU = () => PP_U || (PP_U = uW()), ppKgN = kg => (ppU() === "lb" ? +uWVal(kg) : +kg || 0);
// écart entre deux valeurs, comme elles sont affichées (en livres : la différence des deux nombres montrés)
const ppDiff = (x, a, b) => Math.round((ppKg(x) || ppEst(x) ? ppKgN(b) - ppKgN(a) : b - a) * 100) / 100;
// sur la période : la dernière valeur (cur), le départ (old : la dernière séance d'avant la période, sinon la première dedans), le meilleur (best) ;
// d = meilleur moins départ (va avec « best »), dj = dernière moins départ (tableau du profil), pct = d en %, pour comparer kilos, reps, temps et km
function ppStat(x, perKey, now = Date.now()) {
  const since = now - ppPer(perKey)[2] * 864e5, ss = x.ss.map(s => ({ date: s.date, sc: ppV(x, s) })).filter(p => p.sc != null), last = ss[ss.length - 1];
  if (!last) return { cur: null, old: null, best: null, d: null, dj: null, pct: null, pts: [] };
  const inP = ss.filter(p => p.date >= since), before = ss.filter(p => p.date < since).pop(), start = before || inP[0], cur = last.sc;
  const old = start !== last ? start.sc : null, best = inP.length ? Math.max(...inP.map(p => p.sc)) : cur, d = old == null ? null : ppDiff(x, old, best);
  return { cur, old, best, d, dj: old == null ? null : ppDiff(x, old, cur), pct: d == null ? null : (best - old) / old * 100, pts: (before ? [before] : []).concat(inP) };
}
// textes : « 65 kg », « 12 reps », « 1:15 », « 2,5 km » ; écarts « +5 kg », « +3 reps », « +45 s »
const ppW = kg => `${fmtKg(ppKgN(kg))} ${ppU()}`;
const ppTxt = (x, v) => (v == null ? "—" : ppKg(x) || ppEst(x) ? ppW(v) : scoreUnit(v, x.mt === "wr" ? "r" : x.mt));
const ppGap = (x, d, unit = true) => { if (!d) return ""; const a = Math.abs(d); return (d > 0 ? "+" : "−") + (ppKg(x) || ppEst(x) ? fmtKg(a) + (unit ? ` ${ppU()}` : "") : scoreUnit(a, x.mt === "wr" ? "r" : x.mt)); };
const ppVolTxt = v => mVolU(Math.round(v), hcBig); // kilos soulevés : « 12 340 kg »
const ppGapTag = (g, dn) => (g ? `<span class="ppgap${dn ? " dn" : ""}">${g}</span>` : "");
const ppGapHTML = (x, d, unit) => ppGapTag(ppGap(x, d, unit), d < 0);
const ppEstHTML = x => (ppEst(x) ? `<span class="xs mut ppest">Force estimée</span>` : "");
// « 2 h 05 » ; la durée d'une séance importée sans heure de fin ne compte pas
const ppDur = w => (w.imp && !(w.end > w.start) ? 0 : w.end ? sxDurMs(w, w.end) : 0);

// ---------- petits dessins (SVG : rien à charger, le glisser reste possible) ----------
function ppSpark(pts, W = 110, H = 40) {
  if (!pts || pts.length < 2) return `<svg class="ppspark" viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg>`;
  const P = 3, lo = Math.min(...pts.map(p => p.sc)), hi = Math.max(...pts.map(p => p.sc)), n = pts.length, ix = new Map(pts.map((p, i) => [p, i]));
  const x = p => P + ix.get(p) / (n - 1) * (W - 2 * P), y = p => (hi > lo ? H - P - (p.sc - lo) / (hi - lo) * (H - 2 * P) : H / 2);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(p).toFixed(1)} ${y(p).toFixed(1)}`).join(" ");
  return `<svg class="ppspark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d} L${x(pts[pts.length - 1]).toFixed(1)} ${H} L${x(pts[0]).toFixed(1)} ${H} Z" class="ppfill"/><path d="${d}" class="ppline"/></svg>`;
}
function ppBars(vals, hiLast = true, W = 110, H = 40) {
  const n = vals.length, M = Math.max(...vals, 1), bw = (W - (n - 1) * 4) / n;
  return `<svg class="ppbars" viewBox="0 0 ${W} ${H}" aria-hidden="true">${vals.map((v, i) => { const h = Math.max(2, v / M * (H - 2));
    return `<rect x="${(i * (bw + 4)).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="2" class="${hiLast && i === n - 1 ? "on" : ""}"/>`; }).join("")}</svg>`;
}

// ===================== LE PROFIL [4, 5] =====================
// la roue des Réglages est ici tant que les icônes du haut (topIconsHTML, lot A) ne sont pas là
function ppHeadHTML() {
  const me = typeof frMe === "function" && frMe(), name = (me && me.pseudo) || "Mon profil", handle = me && me.handle ? `@${me.handle}` : "";
  const gear = typeof topIconsHTML === "function" || typeof pfGearHTML !== "function" ? "" : pfGearHTML();
  return `<div class="pphd${gear ? " gear" : ""}"><button class="ghost amback" data-act="ppBackProfil" aria-label="Retour">‹</button><span class="pphr"><button class="small ppedit" data-act="rgTo" data-v="infos">Modifier</button>${gear}</span></div>
    <div class="ppid"><span class="ppav">${pfKettle()}</span><div class="b ppname ppfit">${esc(name)}</div>${handle ? `<div class="mut ppat">${esc(handle)}</div>` : ""}</div>`;
}
// trois cases : rang (blason en ombre tant que le rang n'est pas calculé ; rangs cachés : pas de case), poids, objectif
function ppCellsHTML() {
  const p = profile(), tr = typeof weightTrendAt === "function" ? weightTrendAt().trend : null, lw = tr != null ? tr : latestWeight();
  const goal = (RG_GOALS.find(x => x[0] === p.goal) || ["", "—"])[1];
  const c = (act, v, big, l, aria) => `<button class="ppcell" data-act="${act}"${v ? ` data-v="${v}"` : ""} aria-label="${esc(aria)}"><b class="ppfit">${big}</b><span>${l}</span></button>`;
  const rank = typeof rangsHidden === "function" && !rangsHidden() && typeof rgBlason === "function" ? c("rgOpen", "", rgBlason("bois", "shade"), "rang", "Mon rang") : "";
  return `<div class="card ppcells">${rank}${c("quickWeight", "", lw ? esc(uBk(r1(lw))) : "—", "poids", "Mon poids")}${c("rgTo", "objectif", esc(goal), "objectif", "Objectif")}</div>`;
}
// la semaine en barres (8 semaines) : Temps, Séances, Kilos ; nutrition seule : jours notés
const PP_BAR = [["temps", "Temps"], ["seances", "Séances"], ["kilos", "Kilos"]];
function ppWeeksData(n = 8) {
  const mon = weekKey(new Date()), wks = [...Array(n)].map((_, i) => addDays(mon, (i - n + 1) * 7));
  const of = k => wks.findIndex((m, i) => k >= m && (i === n - 1 || k < wks[i + 1]));
  const out = wks.map(m => ({ m, temps: 0, seances: 0, kilos: 0, jours: 0 }));
  ppData().ws.forEach(w => { const i = of(dateKey(new Date(w.start))); if (i < 0) return; const o = out[i]; o.seances++; o.temps += ppDur(w);
    (w.ex || []).forEach(e => { if (mtOf(e.id) === "wr") workSets(e).forEach(s => { o.kilos += (+s.w || 0) * (+s.r || 0); }); }); });
  if (pfMode() !== "muscu") out.forEach(o => { for (let d = 0; d < 7; d++) { const k = addDays(o.m, d); if (k <= todayKey() && ((day(k) || {}).entries || []).length) o.jours++; } });
  return out;
}
function ppWeekBarsHTML() {
  const W = ppWeeksData(), nut = pfMode() === "nutri", k = nut ? "jours" : PP_BAR.some(x => x[0] === S.ppBar) ? S.ppBar : "temps";
  if (!W.some(o => (nut ? o.jours : o.seances))) return ""; // rien de fait en 8 semaines : pas de carte
  const cur = W[W.length - 1][k], big = k === "temps" ? fmtDurH(cur) : k === "kilos" ? ppVolTxt(cur) : k === "seances" ? pgPlural(cur, "séance") : `${cur} jour${cur > 1 ? "s" : ""} noté${cur > 1 ? "s" : ""}`;
  const M = Math.max(...W.map(o => o[k]), 1);
  const bars = W.map((o, i) => `<div class="ppwb"><i style="height:${Math.max(3, o[k] / M * 100).toFixed(1)}%" class="${i === W.length - 1 ? "on" : ""}"></i><span class="xs mut">${parseKey(o.m).getDate()}</span></div>`).join("");
  return `<div class="card ppweeks"><div class="ppbig"><b class="ppfit">${big}</b> <span class="mut">cette semaine</span></div><div class="ppwbars" role="img" aria-label="8 dernières semaines">${bars}</div>
    ${nut ? "" : `<div class="ppchips" role="radiogroup" aria-label="Montrer">${PP_BAR.map(([v, l]) => `<button role="radio" aria-checked="${v === k}" class="${v === k ? "on" : ""}" data-act="ppBar" data-v="${v}">${l}</button>`).join("")}</div>`}</div>`;
}
// « Mes exercices » : avant, aujourd'hui, écart, sur la période choisie (les 3 exercices à charge les plus faits sur la période)
function ppMesExosHTML() {
  if (pfMode() === "nutri") return "";
  const per = ppPer(S.ppPer), since = Date.now() - per[2] * 864e5;
  const L = Object.values(ppData().ex).filter(ppKg).map(x => ({ x, n: x.ss.filter(s => s.date >= since).length })).filter(o => o.n).sort((a, b) => b.n - a.n || b.x.ss[b.x.ss.length - 1].date - a.x.ss[a.x.ss.length - 1].date).slice(0, 3);
  if (!L.length) return "";
  const rows = L.map(({ x }) => { const st = ppStat(x, per[0]);
    return `<button class="pptr" data-act="ppEx" data-v="${esc(x.id)}" aria-label="${esc(getEx(x.id).name)}"><span class="ppn ppfit">${esc(getEx(x.id).name)}</span><span class="mut">${st.old == null ? "—" : fmtKg(uWVal(st.old))}</span><b>${fmtKg(uWVal(st.cur))}</b><span>${ppGapHTML(x, st.dj, false)}</span></button>`; }).join("");
  return `<div class="card pptab"><div class="row between"><h2>Mes exercices</h2><label class="ppper">${per[1]} ▾<select data-ppper="1" aria-label="Période">${PP_PER.map(([k, l]) => `<option value="${k}" ${k === per[0] ? "selected" : ""}>${l}</option>`).join("")}</select></label></div>
    <div class="pptr pptrh xs mut"><span></span><span>Avant</span><span>Auj.</span><span></span></div>${rows}</div>`;
}
const ppAllBtnHTML = () => `<button class="ppall" data-act="ppProgres">Tous mes progrès</button>`;
// « Mes informations » : des cases qu'on touche pour les changer ; chaque case ouvre la même page qu'avant
function ppInfosHTML() {
  const p = profile(), m = pfMode(), cells = [], c = (l, v, act, av, o, miss) => cells.push(`<button class="ppinfo" data-act="${act}"${av != null ? ` data-v="${esc(av)}"` : ""}${o ? ` data-o="${o}"` : ""}><span class="mut ppfit">${l}</span><b class="ppfit">${esc(v)}</b>${miss ? `<span class="ppmiss ppfit">À compléter</span>` : ""}</button>`);
  c("Âge", p.age ? `${p.age} ans` : "À remplir", "rgTo", "infos", "age");
  c("Taille", p.height ? `${rgNum(p.height)} cm` : "À remplir", "rgTo", "infos", "taille");
  if (m !== "nutri") {
    c("Entraînement", ((typeof iaNiv === "function" && iaNiv()) || [])[0] || "À remplir", "rgTo", "entrainement");
    const h = lieuHabituel(); c("Salle", lieuNom(h, 2), "msOpen");
  }
  if (m !== "muscu" && typeof pnState === "function") {
    const s = pnState(), P = PN(), lab = (l, id) => (l.find(x => x[0] === id) || [, id])[1];
    c("Régime", s.diet === "tout" ? "Aucun" : pnLab(lab(P.diets, s.diet)), "tab", "profilnut", "", s.missing.length > 0); // il manque l'âge, la taille, le poids ou le sexe : la page dit quoi
    c("Allergies", s.allergies.length ? s.allergies.map(id => pnLab(lab(s.lists.allergens, id))).join(", ") : "Aucune", "tab", "profilnut");
  }
  if (m !== "nutri") { const n = pains().length; c("Douleurs", n ? `${n} en cours` : "Aucune", "tab", "douleurs"); }
  const nB = typeof bilans === "function" ? bilans().length : 0; c("Bilans", nB ? pgPlural(nB, "bilan") : "Aucun", "blOpen", "");
  c("Check-ins", "Voir", "checkinHist");
  const mode = { h: "Mon appli", r: [{ id: "mode", ic: "list", l: "Je m'en sers pour", v: { nutri: "Nutrition", both: "Les deux", muscu: "Muscu" }[m], seg: true, opts: [["nutri", "Nutrition"], ["both", "Les deux"], ["muscu", "Muscu"]], cur: m, setMode: true }], f: "Ça change ce que tu vois sur l'Accueil et dans le Profil. Tes données sont gardées." };
  return `<h2 class="pph2">Mes informations</h2><div class="card ppinfos">${cells.join("")}</div>
    <div class="rgpage ppmode">${rgSecHTML(mode).replace(/data-act="rglPick" data-id="mode"/g, 'data-act="setAppMode"')}</div>`;
}
const PP_PROFIL = [ppHeadHTML, ppCellsHTML, () => pfNewsHTML(), ppWeekBarsHTML, ppMesExosHTML, ppAllBtnHTML, ppInfosHTML, () => (typeof proRowHTML === "function" ? proRowHTML() : "")];
const ppProfilHTML = () => `${statusBanner()}<div class="pppage">${PP_PROFIL.map(f => f()).join("")}</div>`;

// ===================== MES PROGRÈS [6, 13] =====================
function ppProgHeadHTML() {
  const L = ppSecsOn(), cur = ppSec();
  return `<div class="pphd ppback"><button class="ghost amback" data-act="ppBackProg" aria-label="Retour">‹ <span>Mes progrès</span></button></div>
    ${L.length > 1 ? `<div class="pptabs" role="tablist">${L.map(([k, l]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? "on" : ""}" data-act="ppSec" data-v="${k}">${l}</button>`).join("")}</div>` : `<h1 class="pptitle">Corps</h1>`}`;
}
// ---------- Force ----------
// une ligne = le meilleur de la période et son écart avec le départ, les mêmes chiffres que la page de l'exercice ;
// « Mes meilleurs » compare en pourcentage (kilos, reps, temps et km ne se comparent pas autrement)
const PP_SORT = [["recents", "Récents"], ["faits", "Les plus faits"], ["meilleurs", "Mes meilleurs"]];
const PP_PAGE = 40; // lignes montrées d'abord ; « Voir plus » ajoute la suite (300 exercices restent rapides)
function ppRecRowHTML() {
  const rr = recentRecords(3); if (!pgDone().length) return "";
  return `<button class="card ppcard pgrec pprec" data-act="pgSub" data-v="records"><span class="pptwo"><b>🏆 Mes records</b><span class="xs">${rr.length ? esc(rr.map(r => getEx(r.exId).name).join(" · ")) : "Bats une de tes séries pour le voir ici."}</span></span><span aria-hidden="true">›</span></button>`;
}
function ppForceList() {
  const D = ppData(), all = Object.values(D.ex), q = (S.ppQ || "").trim(), sort = PP_SORT.some(x => x[0] === S.ppSort) ? S.ppSort : "recents", per = ppPer(S.ppPer)[0];
  let L;
  if (q) { // la même recherche que l'ajout d'un exercice (fautes, synonymes, autres langues) ; un exercice perso inconnu de la liste : par son nom
    const { items, stats } = exAddData(), ids = new Set(all.map(x => x.id)), mine = items.filter(x => ids.has(x.id)), known = new Set(mine.map(x => x.id));
    const extra = all.filter(x => !known.has(x.id)).map(x => ({ id: x.id, name: getEx(x.id).name, prim: [], en: [], syn: [] }));
    L = exSearch(mine.concat(extra), { q, tab: "all" }, stats).map(x => D.ex[x.id]).filter(Boolean);
  } else if (sort === "faits") L = all.slice().sort((a, b) => b.ss.length - a.ss.length || b.ss[b.ss.length - 1].date - a.ss[a.ss.length - 1].date);
  else if (sort === "meilleurs") { const d = new Map(all.map(x => [x.id, ppStat(x, per).pct])); L = all.slice().sort((a, b) => (d.get(b.id) ?? -Infinity) - (d.get(a.id) ?? -Infinity) || b.ss[b.ss.length - 1].date - a.ss[a.ss.length - 1].date); }
  else L = all.slice().sort((a, b) => b.ss[b.ss.length - 1].date - a.ss[a.ss.length - 1].date);
  return L;
}
function ppForceRowHTML(x) {
  const st = ppStat(x, ppPer(S.ppPer)[0]), n = getEx(x.id).name;
  return `<button class="card ppxrow" data-act="ppEx" data-v="${esc(x.id)}" aria-label="${esc(n)}"><span class="pptwo"><span class="ppn ppfit">${esc(n)}</span><span class="ppv"><b>${esc(ppTxt(x, st.best))}</b>${ppGapHTML(x, st.d)}</span>${ppEstHTML(x)}</span>${ppSpark(st.pts)}<span class="mut ppchev" aria-hidden="true">›</span></button>`;
}
function ppForceListHTML() {
  const L = ppForceList(), n = S.ppMore || PP_PAGE;
  if (!L.length) return S.ppQ ? `<p class="mut sm ppempty">Aucun exercice trouvé pour « ${esc(recupTel(S.ppQ))} ».</p>` : "";
  return L.slice(0, n).map(ppForceRowHTML).join("") + (L.length > n ? `<button class="ghost ppmore" data-act="ppMore">Voir plus (${L.length - n})</button>` : "");
}
function ppForceHTML() {
  if (!Object.keys(ppData().ex).length) return `<div class="card pgrec"><p class="sm" style="margin:0">Tes exercices apparaîtront ici après ta première séance.</p></div>`; // carte foncée, comme « Records récents » vide avant
  const sort = PP_SORT.some(x => x[0] === S.ppSort) ? S.ppSort : "recents";
  return `${ppRecRowHTML()}<label class="ppq">${rgIc("search")}<input type="search" data-input="ppQ" placeholder="Chercher un exercice" value="${esc(S.ppQ || "")}" autocomplete="off" aria-label="Chercher un exercice"></label>
    <div class="ppchips ppsort" role="radiogroup" aria-label="Ranger">${PP_SORT.map(([v, l]) => `<button role="radio" aria-checked="${v === sort}" class="${v === sort ? "on" : ""}" data-act="ppSort" data-v="${v}">${l}</button>`).join("")}</div>
    <div id="ppList">${ppForceListHTML()}</div>`;
}
const PP_FORCE = [ppForceHTML];
// ---------- Corps ----------
function ppMusclesHTML() { // la carte « Cette semaine » d'avant (corps en couleur), même écran « Détail »
  if (pfMode() === "nutri" || !pgDone().length) return "";
  const wk = pgWeekSummary();
  return `<div class="card pgcard pgweek"><div class="pghead"><h2>Muscles travaillés</h2><span class="mut sm">· ${pgPlural(wk.n, "séance")} · ${pgPlural(wk.sets, "série")}</span>${pgPctHTML(wk.pct)}</div>
    <div class="pgbody"><div class="pgfig" data-act="pgSub" data-v="semaine">${bodyThumbHTML({ colors: pgVolColors(wk.level) })}</div><div class="pgside">${pgLegendHTML()}<button class="ghost hlink pglink" data-act="pgSub" data-v="semaine">Séries par muscle ›</button></div></div></div>`;
}
function ppNotedHTML() { // les chiffres « jours notés » et « d'affilée » de l'en-tête du profil d'avant
  if (pfMode() === "muscu") return ""; const n = Store.ids("d-").filter(k => (Store.get(k)?.entries || []).length).length; if (!n) return "";
  return `<p class="xs mut ppnoted">${n} jour${n > 1 ? "s" : ""} noté${n > 1 ? "s" : ""} · 🔥 ${streakDays()} d'affilée</p>`;
}
const PP_CORPS = [() => bilanCardHTML(), () => `<div class="card"><h2>Poids</h2>${typeof weightLineHTML === "function" ? weightLineHTML() : ""}<canvas id="chW" height="180"></canvas><p class="xs mut">Points = pesées · ligne = tendance lissée (moins sensible à l'eau et au sel).</p></div>`,
  () => `<div class="card"><h2>Calories (14 derniers jours)</h2><canvas id="chK" height="180"></canvas></div>`, ppNotedHTML, ppRepasHTML, ppMusclesHTML, () => photosCardHTML()];
// ---------- Séances ----------
function ppSemaineHTML(meals = false) { // la semaine du profil d'avant : 7 jours, aujourd'hui entouré ; meals = les jours avec des repas notés (Corps)
  const wk = pfWeek().map(d => (meals ? Object.assign(d, { done: !d.future && ppHasMeals(d.k) }) : d)), n = wk.filter(d => d.done).length;
  return `<div class="card ppsem"><div class="row between"><h2>Cette semaine</h2><span class="mut sm">${meals ? `${n} jour${n > 1 ? "s" : ""} noté${n > 1 ? "s" : ""}` : pgPlural(n, "séance")}</span></div><div class="pfweek ppweek">${wk.map((d, i) => `<span class="pfd${d.done ? " on" : ""}${d.today ? " today" : ""}" aria-label="${fmtDay(d.k)}${d.done ? (meals ? ", repas notés" : ", séance faite") : ""}"><i>${PF_DAYS[i]}</i></span>`).join("")}</div></div>`;
}
const ppHasMeals = k => ((day(k) || {}).entries || []).length > 0;
// la semaine et le calendrier des repas notés, dans Corps, quand la page Séances ne les montre pas : nutrition seule, ou aucune séance terminée
function ppRepasHTML() { const m = pfMode(); if (m === "muscu" || (m === "both" && pgDone().length) || !Store.ids("d-").some(k => ppHasMeals(k.slice(2)))) return ""; return ppSemaineHTML(true) + ppCalHTML(true); }
function ppCalHTML(meals = false) { // le calendrier du mois (séances, repas notés, cercle doré pour un record) ; le jour touché s'ouvre dessous
  if (!meals && !pgDone().length) return "";
  if (S.calDay) { S.pfMonth = S.calDay.slice(0, 7); S.pfDay = S.calDay; S.calDay = null; } // lien de l'Accueil (une journée à plusieurs séances)
  return pfMoisHTML().replace(/^[\s\S]*?<div class="row pfmh">[\s\S]*?<\/h1><\/div>/, "").replace('<div class="pfcal">', `<div class="pfcal"><div class="b ppmonth">${capFr(monthLabel(S.pfMonth))}</div>`);
}
function ppListeHTML() { const n = pgDone().length; return (n ? `<h2 class="pph2">${pgPlural(n, "séance")} en tout</h2>` : "") + sessionsListHTML(); }
const PP_SEANCES = [() => ppSemaineHTML(), () => (typeof mfWaitHTML === "function" ? mfWaitHTML() : ""), () => (typeof pastBtnHTML === "function" ? pastBtnHTML() : ""), () => (typeof albumRowHTML === "function" ? albumRowHTML() : ""), () => ppCalHTML(), ppListeHTML];
const PP_OF = { force: PP_FORCE, corps: PP_CORPS, seances: PP_SEANCES };
function ppProgresHTML() { const sec = ppSec(); S.progTab = sec; return `${statusBanner()}<div class="pppage ppprog">${ppProgHeadHTML()}${PP_OF[sec].map(f => f()).join("")}</div>`; }

// ===================== UN EXERCICE [7] =====================
const ppSubHead = (t, act = "ppUp", more = "") => `<div class="pphd pghd"><button class="ghost amback" data-act="${act}" aria-label="Retour">‹</button><h1>${esc(t)}</h1>${more}</div>`;
const ppDotsHTML = id => (hjState(id) ? `<button class="svdots" data-act="hjMenu" data-v="${esc(id)}" aria-label="Options de ${esc(getEx(id).name)}">⋯</button>` : ""); // « Séparer » : seulement si l'exercice a deux lignes
const ppDayTxt = t => { const d = new Date(t); return `${JOURS[d.getDay()]} ${hcDay(t, Date.now())}`; }; // « mar. 2 déc. », l'année si ce n'est pas celle-ci
function ppLastHTML(x) {
  const s = x.ss[x.ss.length - 1], ws = s.sets.filter(y => !y.wu), sets = ws.length ? ws : s.sets, bi = sets.indexOf(s.top || s.best);
  const one = y => (x.mt === "wr" ? (+y.w > 0 ? `${fmtKg(uWVal(y.w))} × ${mRepsTxt(y)}` : mRepsS(y)) : fmtShort(y, x.mt));
  return `<div class="card pplast"><div class="xs mut b">La dernière fois, ${ppDayTxt(s.date)}</div><div class="ppsets">${sets.map((y, i) => `<span class="${i === bi ? "on" : ""}">${esc(one(y))}</span>`).join("")}</div></div>`;
}
function ppCurveHTML(x) {
  const per = ppPer(S.ppExPer), st = ppStat(x, per[0]);
  return `<div class="card ppcurve"><div class="ppbig"><b class="ppfit">${esc(ppTxt(x, st.best))}</b> ${ppGapHTML(x, st.d)}</div>${ppEstHTML(x)}${st.pts.length > 1 ? ppSpark(st.pts, 320, 120).replace('class="ppspark"', 'class="ppspark big"') : `<p class="xs mut">Une seule séance : la courbe viendra avec la suivante.</p>`}
    <div class="ppchips" role="radiogroup" aria-label="Période">${PP_PER.map(([k, l]) => `<button role="radio" aria-checked="${k === per[0]}" class="${k === per[0] ? "on" : ""}" data-act="ppExPer" data-v="${k}">${l}</button>`).join("")}</div></div>`;
}
const ppX = id => { const D = ppData(); return D.ex[D.vu(id)]; }; // même exercice sur deux lignes (exreunis.js) : l'une ou l'autre y mène
const ppExRecs = id => pgLog(pgDone()).ev.filter(e => hjKey(e.exId) === hjKey(id)).sort(pgEvSort);
function ppLinksHTML(x) {
  const n = ppExRecs(x.id).length, row = (ic, l, v, act) => `<button class="pplink" data-act="${act}" data-v="${esc(x.id)}">${rgIc(ic)}<b>${l}</b><span class="mut">${v} ›</span></button>`;
  return `<div class="card pplinks">${n ? row("cup", "Mes records", n, "ppRecs") : ""}${row("cal", "Toutes les séances", x.ss.length, "ppSheet")}${row("chart", "Plus de détails", "", "ppPlus")}</div>`;
}
const PP_EX = [ppLastHTML, ppCurveHTML, ppLinksHTML];
function ppExHTML() { const x = ppX(S.ppExId); if (!x) { S.progSub = null; return ppProgresHTML(); } return `${statusBanner()}<div class="pppage">${ppSubHead(getEx(x.id).name, "ppExBack", ppDotsHTML(x.id))}${PP_EX.map(f => f(x)).join("")}</div>`; }
function ppRecsHTML() {
  const id = S.ppExId, L = ppExRecs(id);
  return `${statusBanner()}<div class="pppage">${ppSubHead(`Mes records`)}<p class="sm mut ppsub">${esc(getEx(id).name)}</p><div class="card pgcard pgrecs">${L.map(e => `<div class="pgrow"><span class="pgtwo"><span class="pgn">${esc(e.label)}</span><span class="pgkind xs">${pgDay(e.date)}</span></span><span class="pgval">${esc(pgRecVal(e.set, e.mt))}</span></div>`).join("") || `<p class="mut sm">Pas encore de record.</p>`}</div></div>`;
}

// ===================== PLUS DE DÉTAILS [8] =====================
// maximum estimé (toujours écrit « estimé », jamais mélangé aux vrais records), kilos soulevés, séries par semaine, meilleure charge par
// nombre de reps, équilibre du corps en radar
function ppWeekly(x, n = 7) {
  const mon = weekKey(new Date()), wks = [...Array(n)].map((_, i) => addDays(mon, (i - n + 1) * 7)), out = wks.map(() => ({ vol: 0, sets: 0 }));
  x.ss.forEach(s => { const k = dateKey(new Date(s.date)); for (let i = n - 1; i >= 0; i--) if (k >= wks[i]) { if (i < n - 1 || k <= todayKey()) { out[i].vol += s.vol; out[i].sets += s.n; } break; } });
  return out;
}
function ppMaxHTML(x) {
  if (!ppKg(x)) return ""; const per = ppPer(S.ppExPer), since = Date.now() - per[2] * 864e5;
  const pts = x.ss.map(s => ({ date: s.date, sc: Math.max(...s.sets.map(e1rm)) })).filter(p => p.sc > 0), inP = pts.filter(p => p.date >= since), before = pts.filter(p => p.date < since).pop();
  if (!pts.length) return ""; const L = (before ? [before] : []).concat(inP), cur = pts[pts.length - 1].sc, d = L.length > 1 ? ppDiff(x, Math.round(L[0].sc), Math.round(cur)) : null;
  return `<button class="card ppdet" data-act="ppCourbe" data-v="${esc(x.id)}"><span class="pptwo"><b>Maximum estimé</b><span class="ppv"><b>${ppW(Math.round(cur))}</b>${ppGapHTML(x, d)}</span></span>${ppSpark(L)}<span class="mut ppchev" aria-hidden="true">›</span></button>`;
}
function ppVolHTML(x) {
  if (!ppKg(x)) return ""; const W = ppWeekly(x), cur = W[W.length - 1].vol, prev = W[W.length - 2].vol; if (!W.some(w => w.vol)) return "";
  const d = prev ? cur - prev : 0, g = Math.round(d) ? (d > 0 ? "+" : "−") + ppVolTxt(Math.abs(d)) : "";
  return `<div class="card ppdet"><span class="pptwo"><b>Kilos soulevés</b><span class="ppv"><b class="ppfit">${ppVolTxt(cur)}</b>${ppGapTag(g, d < 0)}</span><span class="xs mut">cette semaine</span></span>${ppBars(W.map(w => w.vol))}</div>`;
}
function ppSetsHTML(x) {
  const W = ppWeekly(x); if (!W.some(w => w.sets)) return "";
  return `<div class="card ppdet"><span class="pptwo"><b>Séries par semaine</b><span class="ppv"><b>${W[W.length - 1].sets}</b></span><span class="xs mut">cette semaine</span></span>${ppBars(W.map(w => w.sets))}</div>`;
}
function ppRepsHTML(x) {
  // même calcul que l'Historique de la fiche (hcRepBest, exhist.js) : la charge la plus lourde pour N reps OU PLUS
  const rs = hcRepBest(x.ss.slice().reverse(), x.mt); if (!rs.length) return "";
  return `<div class="card ppreps"><h2>Par nombre de reps</h2><p class="xs mut" style="margin:0 0 6px">La plus lourde pour ce nombre de reps ou plus.</p>${rs.map(r => `<div class="row between pprep"><span>${mReps(r.n)}</span><b>${r.val}</b></div>`).join("")}</div>`;
}
// équilibre du corps : séries des 4 dernières semaines, en 6 grandes parties (toutes séances, pas seulement cet exercice)
const PP_RADAR = [["Pecs", ["Pectoraux"]], ["Dos", ["Dos", "Trapèzes"]], ["Épaules", ["Épaules", "Coiffe des rotateurs"]], ["Bras", ["Biceps", "Triceps", "Avant-bras"]], ["Jambes", ["Quadriceps", "Ischios", "Fessiers", "Mollets", "Adducteurs"]], ["Abdos", ["Abdos", "Lombaires"]]];
const PP_ZONE = Object.fromEntries(PP_RADAR.flatMap(([z, gs]) => gs.map(g => [g, z])));
// séries par zone, même règle que pgBigVol (principal = 1 série, secondaire = ½) : une série compte une seule fois par zone, même si
// l'exercice y travaille plusieurs muscles
function ppZones(ws) {
  const v = Object.fromEntries(PP_RADAR.map(([z]) => [z, 0])), of = L => new Set(L.map(m => PP_ZONE[PG_BIG_OF[MUSCLES[m]?.[1]]]).filter(Boolean));
  ws.forEach(w => (w.ex || []).forEach(e => { const n = statSets(e).length, x = getEx(e.id); if (!n || noMuscleLoad(x)) return;
    const prim = of(x.prim); prim.forEach(z => { v[z] += n; }); of(x.sec).forEach(z => { if (!prim.has(z)) v[z] += n / 2; }); }));
  return v;
}
function ppRadarHTML() {
  const ws = pgDone().filter(w => w.start >= Date.now() - 28 * 864e5); if (!ws.length) return "";
  const Z = ppZones(ws), v = PP_RADAR.map(([z]) => Z[z]), M = Math.max(...v, 1), R = 70, C = 100, n = v.length;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
  const ring = f => PP_RADAR.map((_, i) => pt(i, R * f).map(z => z.toFixed(1)).join(",")).join(" ");
  const shape = v.map((x, i) => pt(i, R * Math.max(0.04, x / M)).map(z => z.toFixed(1)).join(",")).join(" ");
  const labs = PP_RADAR.map(([l], i) => { const [x, y] = pt(i, R + 16); return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${l}</text>`; }).join("");
  return `<div class="card ppradar"><h2>Équilibre du corps</h2><p class="xs mut" style="margin:0">Séries des 4 dernières semaines</p>
    <svg viewBox="-14 -6 228 212" role="img" aria-label="${esc(PP_RADAR.map(([l], i) => `${l} ${mNum(r1(v[i]))}`).join(", "))}"><polygon points="${ring(1)}" class="pprg"/><polygon points="${ring(0.5)}" class="pprg"/><polygon points="${shape}" class="pprs"/>${labs}</svg></div>`;
}
const PP_PLUS = [ppMaxHTML, ppVolHTML, ppSetsHTML, ppRepsHTML, () => ppRadarHTML()];
function ppPlusHTML() { const x = ppX(S.ppExId); if (!x) { S.progSub = null; return ppProgresHTML(); } return `${statusBanner()}<div class="pppage">${ppSubHead("Plus de détails")}<p class="sm mut ppsub">${esc(getEx(x.id).name)}</p>${PP_PLUS.map(f => f(x)).join("")}</div>`; }
// la courbe d'avant (« Progression par exercice » : 1RM estimé + charge max, Chart.js) pour cet exercice
function ppCourbeHTML() {
  S.progEx = S.ppExId; const mt = mtOf(S.progEx);
  return `${statusBanner()}<div class="pppage">${ppSubHead("Maximum estimé")}<p class="sm mut ppsub">${esc(getEx(S.progEx).name)}</p><div class="card"><canvas id="chE" height="200"></canvas><p class="xs mut">${mt !== "wr" ? `${curveLabel(mt)} : ta meilleure série de chaque séance.` : "Maximum estimé (formule d'Epley) de ta meilleure série + charge max de chaque séance."}</p></div></div>`;
}
const PP_SUBS = { ex: ppExHTML, exrec: ppRecsHTML, explus: ppPlusHTML, excourbe: ppCourbeHTML };
const PP_UP = { exrec: "ex", explus: "ex", excourbe: "explus" };

// ---------- les vues ----------
(function () {
  const vP = viewProfile, vG = viewProgress;
  viewProfile = function () { if (S.tab !== "profile" || (S.pfSub && PF_SUBS[S.pfSub])) return vP.apply(this, arguments); return ppProfilHTML(); };
  viewProgress = function () {
    if (S.tab !== "progress") return vG.apply(this, arguments);
    if (S.progSub && PP_SUBS[S.progSub]) return PP_SUBS[S.progSub]();
    if (S.progSub) { const h = vG.apply(this, arguments); return h; } // Records, Détail de la semaine, Mes exercices d'avant : inchangés (‹ revient à Mes progrès)
    return ppProgresHTML();
  };
})();
// la recherche garde le clavier ouvert : tant qu'elle a le focus, render() attend (isEditing) ; on la quitte avant de changer d'écran
const ppBlur = () => { const a = document.activeElement; if (a && a.dataset && a.dataset.input === "ppQ") a.blur(); };
const ppGoEx = (id, sub = "ex") => { S.ppExId = id; S.progSub = sub; render(); window.scrollTo(0, 0); };
Object.assign(ACT, {
  ppBackProfil: () => { const o = S.pfOrig || "home"; S.pfSub = null; ACT.tab({ dataset: { v: o } }); },
  ppBackProg: () => { ppBlur(); const o = S.pgOrig || "profile"; S.pgOrig = null; S.progSub = null;
    if (o === "profile") { S.tab = "profile"; render(); window.scrollTo(0, 0); } else ACT.tab({ dataset: { v: o } }); },
  ppProgres: () => openProgres(pfMode() === "nutri" ? "corps" : "force"),
  ppSec: el => { ppBlur(); S.progTab = el.dataset.v; S.progSub = null; S.ppQ = ""; S.ppMore = 0; render(); window.scrollTo(0, 0); },
  ppBar: el => { S.ppBar = el.dataset.v; render(); },
  ppSort: el => { ppBlur(); S.ppSort = el.dataset.v; S.ppMore = 0; render(); },
  ppMore: () => { ppBlur(); S.ppMore = (S.ppMore || PP_PAGE) + PP_PAGE; render(); },
  // toucher un exercice : depuis Mes progrès (liste, records…) le « ‹ » y revient ; depuis un autre écran (profil, Accueil), il revient à cet écran
  ppEx: el => { const id = el.dataset.v; ppBlur(); if (S.sheet) closeSheet();
    if (S.tab !== "progress") { S.ppExFrom = { tab: S.tab }; S.tab = "progress"; } else S.ppExFrom = { sub: S.progSub || null };
    ppGoEx(id); },
  ppExBack: () => { const f = S.ppExFrom || {}; S.ppExFrom = null; S.progSub = f.sub && f.sub !== "ex" && !PP_SUBS[f.sub] ? f.sub : null;
    if (f.tab) { S.tab = f.tab; render(); window.scrollTo(0, 0); return; } render(); window.scrollTo(0, 0); },
  ppUp: () => { S.progSub = PP_UP[S.progSub] || null; render(); window.scrollTo(0, 0); },
  ppExPer: el => { S.ppExPer = el.dataset.v; render(); },
  ppRecs: el => ppGoEx(el.dataset.v, "exrec"),
  ppPlus: el => ppGoEx(el.dataset.v, "explus"),
  ppCourbe: el => ppGoEx(el.dataset.v, "excourbe"),
  ppSheet: el => { const id = el.dataset.v; S.bodyEx = id; const f = exMuscleSheet(id); S.exTab = "hist"; openSheet(f); } // la feuille de l'exercice, onglet Historique
});
// toucher un exercice (records, liste d'avant…) ouvre la page « Un exercice »
ACT.pgEx = el => ACT.ppEx(el);
// période de « Mes exercices » (liste native par-dessus le texte gris)
document.addEventListener("change", ev => { const el = ev.target; if (el && el.dataset && el.dataset.ppper) { S.ppPer = el.value; el.blur(); render(); } });
// la recherche ne redessine que la liste (le clavier reste ouvert)
document.addEventListener("input", ev => { const el = ev.target; if (!el || !el.dataset || el.dataset.input !== "ppQ") return; S.ppQ = el.value; S.ppMore = 0; const b = document.getElementById("ppList"); if (b) { b.innerHTML = ppForceListHTML(); if (typeof i18nTree === "function") try { i18nTree(b); } catch (e) {} } });
// geste retour (glisser vers la droite) : comme « ‹ »
if (typeof swipeGo === "function") (function () { const sg = swipeGo;
  swipeGo = function (dir) { if (dir < 0 && S.tab === "progress" && S.progSub && PP_SUBS[S.progSub]) { pfSnap(); (S.progSub === "ex" ? ACT.ppExBack : ACT.ppUp)(); return; } return sg.apply(this, arguments); }; })();
// un mot trop long rapetisse, il n'est jamais coupé (après la traduction)
function ppFit(root = document) {
  root.querySelectorAll(".pptabs").forEach(t => { const bs = [...t.children]; bs.forEach(b => { b.style.fontSize = ""; }); let f = parseFloat(getComputedStyle(bs[0] || t).fontSize), i = 0;
    while (t.scrollWidth > t.clientWidth + 1 && f > 14 && i++ < 30) { f -= 1; bs.forEach(b => { b.style.fontSize = f + "px"; }); } });
  root.querySelectorAll(".ppfit").forEach(el => { el.style.fontSize = ""; let f = parseFloat(getComputedStyle(el).fontSize), i = 0; while (el.scrollWidth > el.clientWidth + 1 && f > 11 && i++ < 30) { f -= 1; el.style.fontSize = f + "px"; } }); }
(function () { const r0 = render; render = function () { const out = r0.apply(this, arguments); if (S.tab === "profile" || S.tab === "progress") requestAnimationFrame(() => ppFit()); return out; }; })();
if (typeof window !== "undefined") window.addEventListener("resize", () => { if (S.tab === "profile" || S.tab === "progress") ppFit(); });
// la carte foncée du profil : la bonne nouvelle de la semaine (comme avant), sinon les trois cases
if (typeof dsAfter === "function") (function () { const d0 = dsAfter; dsAfter = function () { const r = d0.apply(this, arguments);
  const n = S.tab === "profile" && !S.pfSub && document.querySelector("#app .pfnews");
  if (n && !n.classList.contains("ds-hero")) { document.querySelectorAll("#app .ds-hero").forEach(e => e.classList.remove("ds-hero")); n.classList.add("ds-now", "ds-hero"); void n.offsetHeight; n.classList.remove("ds-now"); }
  return r; }; })();
