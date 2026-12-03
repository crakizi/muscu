// ===================== PROGRÈS › EXERCICES (bloc 3, livraison A, 03/12) =====================
// Maquette « progres-finale » validée par Vuthy le 03/12 : 3 cartes (Records récents, Cette semaine, Mes exercices),
// le reste à un tap (« Tous les records › », « Détail › », « Tous mes exercices › »).
// Idées : Liftoff (records récents, records des amis), Caliber (le corps de la semaine en couleur), StrengthLog et Hevy
// (liste des exercices avec 1RM et courbe). En mieux : tout gratuit et sans limite de temps, pas de partie « jeu ».
// Décidé avec Vuthy le 03/12 : semaine = lundi → aujourd'hui, comparée aux MÊMES jours de la semaine d'avant ;
// corps : beaucoup = 10 séries ou plus, un peu = moins de 10, rien = 0 ; les 3 anciennes cartes restent derrière les liens.

// ---------- calculs (sans affichage) ----------
const pgDone = () => workouts().filter(w => !w.live); // la séance en cours ne compte pas (comme workoutRecords et l'Accueil)
// Records datés, dans l'ordre. Même règle que workoutRecords (core.js) : la meilleure série d'un exercice dans une séance
// (setScore : 1RM estimé, force avec le poids du corps, reps, temps, km) bat toutes les séances d'avant ; la 1re fois ne
// compte pas ; une égalité non plus. ws = séances terminées, dans n'importe quel ordre. Sans Store : testable seul.
// à score égal (0 kg × reps : score 0), la série avec le plus de reps est la meilleure (relecture du 03/12) ; ne change pas les records
const pgMoreReps = (a, b) => !!a && (!b || (+a.r || 0) > (+b.r || 0));
function recordLog(ws, o = {}) {
  const bw = o.bw != null ? o.bw : bwNow(), sets = o.sets || statSets, mtf = o.mt || mtOf, mts = {}, best = {}, ev = [];
  const list = ws.slice().sort((a, b) => a.start - b.start);
  list.forEach(w => {
    const top = {};
    (w.ex || []).forEach((e, pos) => {
      const ss = sets(e); if (!ss.length) return; const mt = mts[e.id] || (mts[e.id] = mtf(e.id));
      const t = top[e.id] || (top[e.id] = { sc: -Infinity, set: null, pos });
      ss.forEach(s => { const sc = setScore(s, mt, bw); if (sc > t.sc || (sc === t.sc && pgMoreReps(s, t.set))) { t.sc = sc; t.set = s; } });
    });
    Object.entries(top).forEach(([id, t]) => {
      const b = best[id];
      if (b && t.sc > b.sc + 1e-9) ev.push({ exId: id, mt: mts[id], wid: w._id, date: w.start, set: t.set, value: t.sc, prev: b.sc, pos: t.pos });
      const st = b || (best[id] = { sc: -Infinity, set: null, wid: null, date: 0, n: 0, last: 0, pts: [] });
      st.n++; st.last = w.start; st.pts.push({ date: w.start, sc: t.sc });
      if (t.sc > st.sc || (t.sc === st.sc && pgMoreReps(t.set, st.set))) Object.assign(st, { sc: t.sc, set: t.set, wid: w._id, date: w.start });
    });
  });
  return { ev, best, lastWid: list.length ? list[list.length - 1]._id : null };
}
// les n derniers records, un seul par exercice ; NOUVEAU = record de la dernière séance terminée
function recentRecords(n = 3, L = recordLog(pgDone())) {
  const seen = new Set(), out = [];
  L.ev.slice().sort((a, b) => b.date - a.date || a.pos - b.pos).forEach(e => {
    if (out.length >= n || seen.has(e.exId)) return; seen.add(e.exId); out.push(Object.assign({}, e, { isNew: e.wid === L.lastWid }));
  });
  return out;
}
// la semaine de lundi à aujourd'hui, comparée aux mêmes jours de la semaine d'avant (décidé avec Vuthy le 03/12)
function pgWeekSummary(today = todayKey()) {
  const mon = weekKey(parseKey(today)), pMon = addDays(mon, -7), pDay = addDays(today, -7), done = pgDone(), k = w => dateKey(new Date(w.start));
  const cur = done.filter(w => k(w) >= mon && k(w) <= today), prev = done.filter(w => k(w) >= pMon && k(w) <= pDay);
  const cnt = ws => ws.reduce((t, w) => t + (w.ex || []).reduce((s, e) => s + statSets(e).length, 0), 0); // comme la fiche d'une séance
  const sets = cnt(cur), prevSets = cnt(prev), vol = volumeOf(cur), level = {};
  VOLUME_GROUPS.forEach(g => level[g] = vol[g] >= PG_VOL_HI ? "hi" : vol[g] > 0 ? "mid" : "lo");
  return { n: cur.length, sets, prevN: prev.length, prevSets, pct: prevSets ? Math.round((sets - prevSets) / prevSets * 100) : null, vol, level };
}
const PG_VOL_HI = 10; // « beaucoup » = le bas de la zone conseillée de 10 à 20 séries par muscle et par semaine
// les exercices les plus faits (nombre de séances terminées, puis le plus récent) : meilleur score et 12 dernières séances
function myExercises(limit, L = recordLog(pgDone())) {
  const out = Object.entries(L.best).map(([id, b]) => ({ id, mt: mtOf(id), n: b.n, last: b.last, best: b.set, sc: b.sc, pts: b.pts.slice(-12) }))
    .sort((a, b) => b.n - a.n || b.last - a.last);
  return limit ? out.slice(0, limit) : out;
}
const agoShort = d => d <= 0 ? "aujourd'hui" : d === 1 ? "hier" : `il y a ${d} j`;
// « 120 × 6 », « +12,5 × 6 », « Aide 20 × 8 », « 1:15 », « 15 reps » (maquette : sans « kg »)
const fmtRec = (s, mt) => fmtSet(s, mt).replace(" kg ×", " ×");
// valeur de « Mes exercices » : 1RM estimé entier pour poids × reps, sinon la meilleure série (« +12,5×6 »)
const pgVal = x => x.mt === "wr" ? (x.sc > 0 ? String(r0(x.sc)) : mReps(mN(x.best.r))) : fmtShort(x.best, x.mt);

// ---------- affichage ----------
// hausse en vert, baisse en gris neutre, jamais en rouge (règle 3 du design system) ; rien si 0 % ou sans comparaison
function pgPctHTML(p) {
  if (p == null || !isFinite(p) || p === 0) return "";
  return p > 0 ? `<span class="pgpct" style="color:var(--fn-up)">↑ ${p} %</span>` : `<span class="pgpct" style="color:var(--fn-down)">↓ ${-p} %</span>`;
}
const pgPlural = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;
const pgVar = (name, fb) => { try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb; } catch (e) { return fb; } };
// couleur de chaque muscle selon le niveau de son groupe (jetons --vol-*, clair et sombre)
function pgVolColors(level) {
  const c = { hi: pgVar("--vol-hi", "#303E5C"), mid: pgVar("--vol-mid", "#8296B5"), lo: pgVar("--vol-lo", "#EDF0F6") }, out = {};
  Object.entries(MUSCLES).forEach(([m, v]) => { out[m] = c[level[v[1]] || "lo"]; });
  return out;
}
const pgLegendHTML = () => `<div class="pgleg xs"><span><i class="pgsq" style="background:var(--vol-hi)"></i>beaucoup</span><span><i class="pgsq" style="background:var(--vol-mid)"></i>un peu</span><span><i class="pgsq lo" style="background:var(--vol-lo)"></i>rien</span></div>`;
// mini-courbe (SVG, pas de Chart.js : le glisser entre onglets reste possible) : un point par séance, espacés pareil
function miniCurveSVG(pts) {
  const W = 72, H = 26, P = 3; if (!pts.length) return `<svg class="pgspark" viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg>`;
  const lo = Math.min(...pts.map(p => p.sc)), hi = Math.max(...pts.map(p => p.sc)), n = pts.length;
  const x = i => n > 1 ? P + i / (n - 1) * (W - 2 * P) : W / 2, y = v => hi > lo ? H - P - (v - lo) / (hi - lo) * (H - 2 * P) : H / 2;
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.sc).toFixed(1)}`).join(" ");
  return `<svg class="pgspark" viewBox="0 0 ${W} ${H}" aria-hidden="true">${n > 1 ? `<path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : ""}<circle cx="${x(n - 1).toFixed(1)}" cy="${y(pts[n - 1].sc).toFixed(1)}" r="2.6" fill="var(--accent)"/></svg>`;
}
const pgExRowHTML = x => `<div class="pgrow" data-act="pgEx" data-v="${esc(x.id)}" role="button" tabindex="0" aria-label="${esc(getEx(x.id).name)} : historique"><span class="pgname">${esc(getEx(x.id).name)}</span><span class="pgval mut">${esc(pgVal(x))}</span>${miniCurveSVG(x.pts)}<span class="mut pgchev">›</span></div>`;
// record d'un ami : SEULEMENT si Amis est actif et qu'un ami a partagé un record (règle 3 : pas d'amis inventés).
// Lit ce qui est déjà en mémoire (friends.js, branche sec/amis) : aucun appel réseau depuis Progrès.
function friendRecord() {
  try {
    if (typeof amisOn !== "function" || !amisOn() || typeof FR === "undefined" || !FR.shares) return null;
    let best = null;
    (frFriends() || []).forEach(p => (FR.shares[p.user_id] || []).forEach(s => {
      if (s && s.kind === "record" && s.title && (!best || String(s.created_at || "") > String(best.s.created_at || ""))) best = { s, who: p.pseudo || "Ami" };
    }));
    return best;
  } catch (e) { return null; }
}
function friendRecordHTML() {
  const f = friendRecord(); if (!f) return "";
  return `<div class="pgrow pgfr"><span class="pgav" aria-hidden="true">${esc((f.who[0] || "?").toUpperCase())}</span><span class="pgname">${esc(f.who)} · ${esc(f.s.title)}</span><span class="pgval">${esc(f.s.summary || "")}</span><span class="xs mut">ami</span></div>`;
}
function progExosHTML() {
  const done = pgDone(), L = recordLog(done), rr = recentRecords(3, L), wk = pgWeekSummary(), me = myExercises(3, L), today = todayKey();
  const rec = rr.map(r => `<div class="pgrow" data-act="pgEx" data-v="${esc(r.exId)}" role="button" tabindex="0"><span class="pgname">${esc(getEx(r.exId).name)}</span><span class="pgval">${esc(fmtRec(r.set, r.mt))}</span>${r.isNew ? `<span class="pgnew">NOUVEAU</span>` : `<span class="pgago xs mut">${agoShort(daysBetween(dateKey(new Date(r.date)), today))}</span>`}</div>`).join("");
  const recEmpty = done.length ? "Pas encore de record : bats une de tes séries pour le voir ici." : "Tes records apparaîtront ici après tes premières séances.";
  return `<div class="card pgcard pgrec"><h2>🏆 Records récents</h2>${rec || `<p class="mut sm">${recEmpty}</p>`}${friendRecordHTML()}
      <button class="ghost hlink pglink" data-act="pgSub" data-v="records">Tous les records ›</button></div>
    <div class="card pgcard pgweek"><div class="pghead"><h2>Cette semaine</h2><span class="mut sm">· ${pgPlural(wk.n, "séance")} · ${pgPlural(wk.sets, "série")}</span>${pgPctHTML(wk.pct)}</div>
      <div class="pgbody"><div class="pgfig" data-act="pgSub" data-v="semaine">${bodyThumbHTML({ colors: pgVolColors(wk.level) })}</div><div class="pgside">${pgLegendHTML()}<button class="ghost hlink pglink" data-act="pgSub" data-v="semaine">Détail ›</button></div></div></div>
    <div class="card pgcard pgex"><div class="pghead"><h2>Mes exercices</h2><span class="mut sm">· 1RM estimé</span></div>
      ${me.map(pgExRowHTML).join("") || `<p class="mut sm">Enregistre des séances pour voir ta progression.</p>`}
      <button class="ghost hlink pglink" data-act="pgSub" data-v="exos">Tous mes exercices ›</button></div>`;
}
// ---------- sous-écrans (à un tap) : les 3 anciennes cartes y sont gardées telles quelles ----------
const pgHead = t => `<div class="row amhead pghd"><button class="ghost amback" data-act="pgBack" aria-label="Retour">‹</button><h1 style="margin:0">${t}</h1></div>`;
function progExListHTML() {
  const q = exNorm(S.pgQ || ""), all = myExercises(), list = q ? all.filter(x => exNorm(getEx(x.id).name).includes(q)) : all;
  if (!all.length) return `<p class="mut sm">Enregistre des séances pour voir tes exercices ici.</p>`;
  return list.map(pgExRowHTML).join("") || `<p class="mut sm">Aucun exercice trouvé pour « ${esc(S.pgQ)} ».</p>`;
}
// exercices des séances terminées (la séance en cours n'y est pas) ; id de la séance en cours, à exclure des historiques
const pgExIds = () => [...new Set(pgDone().flatMap(w => (w.ex || []).filter(e => workSets(e).length).map(e => e.id)))];
const pgLiveId = () => (workouts().find(w => w.live) || {})._id;
function progSubHTML(sub) {
  if (sub === "records") { // ancienne carte « Records » (29/11) : la meilleure série de chaque exercice ; un tap = son historique
    const exIds = pgExIds(), live = pgLiveId(); // séance en cours exclue (relecture du 03/12) : comme les 3 cartes et la fiche ouverte au tap
    const bw = bwNow(), recs = exIds.map(id => { const mt = mtOf(id), sc = s => setScore(s, mt, bw), h = exerciseHistory(id, live, undefined, true); const best = h.flatMap(x => x.sets).reduce((b, s) => !b || sc(s) > sc(b) || (sc(s) === sc(b) && pgMoreReps(s, b)) ? s : b, null); return { id, mt, best }; }).filter(x => x.best);
    return `${pgHead("Records")}<p class="xs mut" style="margin:0 4px 8px">Ta meilleure série de chaque exercice. Touche un exercice pour voir son historique.</p>
      <div class="card">${recs.map(x => `<div class="entry" data-act="pgEx" data-v="${esc(x.id)}" role="button" tabindex="0"><span class="sm">${esc(getEx(x.id).name)}</span><span class="sm b">${esc(fmtSet(x.best, x.mt))}${x.mt === "wr" ? ` <span class="mut xs">(1RM ≈ ${r0(e1rm(x.best))})</span>` : ""} <span class="mut">›</span></span></div>`).join("") || `<p class="mut sm">—</p>`}</div>`;
  }
  if (sub === "semaine") { // ancienne carte « Volume » (même tableau de 18 groupes), sur la semaine du lundi à aujourd'hui
    const wk = pgWeekSummary(), vol = wk.vol;
    return `${pgHead("Cette semaine")}<p class="sm mut" style="margin:0 4px 10px">${pgPlural(wk.n, "séance")} · ${pgPlural(wk.sets, "série")}${wk.pct ? ` · ${pgPctHTML(wk.pct)} vs les mêmes jours de la semaine dernière` : ""}</p>
      <div class="card"><div class="pgbody big"><div class="pgfig">${bodyThumbHTML({ colors: pgVolColors(wk.level) })}</div><div class="pgside">${pgLegendHTML()}</div></div></div>
      <div class="card"><h2>Séries par muscle</h2><p class="xs mut">Séries dures par muscle depuis lundi (secondaire = ½). Repère des études : ~10-20 séries/semaine pour l'hypertrophie (Schoenfeld 2017, Pelland 2024).</p>
      <table class="vol">${VOLUME_GROUPS.map(g => { const v = vol[g]; const col = v >= PG_VOL_HI ? "var(--vol-hi)" : "var(--vol-mid)"; /* mêmes couleurs que le corps, jamais de rouge (relecture du 03/12) */
        return `<tr><td style="width:42%">${g}</td><td><div class="bar"><i style="width:${Math.min(100, v / 20 * 100)}%;background:${col}"></i></div></td><td style="width:40px;text-align:right">${r1(v)}</td></tr>`; }).join("")}</table></div>`;
  }
  if (sub === "exos") { // tous mes exercices (recherche) + ancienne carte « Progression par exercice » (courbe Chart.js #chE)
    const exIds = pgExIds(); // séance en cours exclue (la courbe aussi : drawCharts, ui.js)
    if (!S.progEx || !exIds.includes(S.progEx)) S.progEx = exIds[0] || null;
    return `${pgHead("Mes exercices")}<input type="search" class="pgq" data-input="pgQ" placeholder="Rechercher un exercice" value="${esc(S.pgQ || "")}" autocomplete="off" aria-label="Rechercher un exercice">
      <div class="card pgex"><div id="pgList">${progExListHTML()}</div></div>
      <div class="card"><h2>Progression par exercice</h2>${exIds.length ? `<select data-act="progEx">${exIds.map(id => `<option value="${id}" ${id === S.progEx ? "selected" : ""}>${esc(getEx(id).name)}</option>`).join("")}</select><canvas id="chE" height="180" style="margin-top:8px"></canvas><p class="xs mut">${S.progEx && mtOf(S.progEx) !== "wr" ? `${curveLabel(mtOf(S.progEx))} : ta meilleure série de chaque séance.` : "1RM estimé (formule d'Epley) de ta meilleure série + charge max de chaque séance."}</p>` : `<p class="mut sm">Enregistre des séances pour voir ta progression.</p>`}</div>`;
  }
  return "";
}
// ---------- actions ----------
Object.assign(ACT, {
  pgSub: el => { S.progSub = el.dataset.v; S.pgQ = ""; render(); window.scrollTo(0, 0); },
  pgBack: () => { S.progSub = null; S.pgQ = ""; render(); window.scrollTo(0, 0); },
  // fiche de l'exercice ouverte directement sur l'onglet Historique (exMuscleSheet remet « ex » à l'appel : on règle après)
  pgEx: el => { const id = el.dataset.v; S.bodyEx = id; const f = exMuscleSheet(id); S.exTab = "hist"; openSheet(f); }
});
// recherche de « Tous mes exercices » : seule la liste change (le champ garde le clavier)
document.addEventListener("input", ev => {
  const el = ev.target; if (!el || !el.dataset || el.dataset.input !== "pgQ") return;
  S.pgQ = el.value; const box = document.getElementById("pgList"); if (box) box.innerHTML = progExListHTML();
});
