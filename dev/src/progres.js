// ===================== PROGRÈS › EXERCICES (bloc 3, livraison A, 03/12) =====================
// Maquette « progres-finale » validée par Vuthy le 03/12 : 3 cartes (Records récents, Cette semaine, Mes exercices),
// le reste à un tap (« Tous les records › », « Détail › », « Tous mes exercices › »).
// Idées : Liftoff (records récents, records des amis), Caliber (le corps de la semaine en couleur), StrengthLog et Hevy
// (liste des exercices avec 1RM et courbe). En mieux : tout gratuit et sans limite de temps, pas de partie « jeu ».
// Décidé avec Vuthy le 03/12 : semaine = lundi → aujourd'hui, comparée aux MÊMES jours de la semaine d'avant ;
// corps : beaucoup = 10 séries ou plus, un peu = moins de 10, rien = 0 ; les 3 anciennes cartes restent derrière les liens.

// ---------- calculs (sans affichage) ----------
const pgDone = () => workouts().filter(w => !w.live); // la séance en cours ne compte pas (comme workoutRecords et l'Accueil)
// Records datés, dans l'ordre (écran Records, Records récents, badge des séances et tuile de l'Accueil : workoutRecords, core.js).
// Maquette corrigée du 03/12 au soir (maquette-progres-finale-v2, choix de Vuthy) : un record = une vraie série et son type
// écrit en clair (charge max, 1 rep (vrai 1RM), moins d'aide, reps max, volume max (série), durée max, distance max : règles
// dans measure.js, recordKinds). Par exercice et par séance : la meilleure série de chaque type, comparée aux séances d'AVANT
// seulement ; la 1re fois ne compte pas ; une égalité non plus. Une même série qui bat plusieurs records n'a qu'une ligne
// (le 1er type de la liste) ; deux séries différentes = deux lignes. Plus de type « 1RM estimé » ici : il reste pour
// « Mes exercices » et les courbes (best, pts). ws = séances terminées, dans n'importe quel ordre. Sans Store : testable seul.
// à score égal (0 kg × reps : score 0), la série avec le plus de reps est la meilleure (relecture du 03/12) ; ne change pas les records
const pgMoreReps = (a, b) => !!a && (!b || (+a.r || 0) > (+b.r || 0));
const PG_PRI = { charge: 0, one: 0, aid: 1, reps: 2, volume: 3, time: 4, dist: 4 };
const pgLoad = (s, mt) => mt === "assist" ? -(+s.w || 0) : (+s.w || 0); // assisté : moins d'aide = plus lourd
// la meilleure série de la séance pour chaque type (à égalité : le plus de reps, ou la plus lourde)
const PG_BETTER = {
  charge: (a, b) => (+a.w || 0) - (+b.w || 0) || (+a.r || 0) - (+b.r || 0),
  aid: (a, b) => (+b.w || 0) - (+a.w || 0) || (+a.r || 0) - (+b.r || 0),
  reps: (a, b, mt) => (+a.r || 0) - (+b.r || 0) || pgLoad(a, mt) - pgLoad(b, mt),
  volume: (a, b) => (+a.w || 0) * (+a.r || 0) - (+b.w || 0) * (+b.r || 0) || (+a.w || 0) - (+b.w || 0),
  time: (a, b) => (+a.sec || 0) - (+b.sec || 0),
  dist: (a, b) => (+a.km || 0) - (+b.km || 0)
};
// la plus lourde (pour le classement entre amis à la charge max) ; à égalité, le plus de reps
const pgHeavier = (a, b) => !b || PG_BETTER.charge(a, b) > 0;
// o.ru : le même exercice sur deux lignes ne fait qu'un (exreunis.js) ; pgLog pour tous nos écrans, recordLog seul côté Amis
const pgLog = ws => recordLog(ws, { ru: true });
function recordLog(ws, o = {}) {
  const bw = o.bw != null ? o.bw : bwNow(), sets = o.sets || statSets, mtf = o.mt || mtOf, mts = {}, best = {}, ev = [];
  const prior = {}; // par exercice : les maxima des séances d'avant (recordPrior, measure.js)
  const list = ws.slice().sort((a, b) => a.start - b.start), vu = o.ru ? hjVus(list) : id => id;
  list.forEach(w => {
    const top = {};
    (w.ex || []).forEach((e, pos) => {
      const ss = sets(e); if (!ss.length) return; const id = vu(e.id), mt = mts[id] || (mts[id] = mtf(id));
      const t = top[id] || (top[id] = { sc: -Infinity, set: null, pos, all: [] });
      ss.forEach(s => { t.all.push(s); const sc = setScore(s, mt, bw); if (sc > t.sc || (sc === t.sc && pgMoreReps(s, t.set))) { t.sc = sc; t.set = s; } });
    });
    Object.entries(top).forEach(([id, t]) => {
      const b = best[id], mt = mts[id], P = prior[id], lines = [];
      if (P) Object.keys(PG_BETTER).forEach(T => {
        let pick = null, kind = null;
        t.all.forEach(s => { const k = recordKinds(s, P, mt).find(x => (x === "one" ? "charge" : x) === T);
          if (k && (!pick || PG_BETTER[T](s, pick, mt) > 0)) { pick = s; kind = k; } });
        if (pick && !lines.some(l => l.set === pick)) lines.push({ type: kind, set: pick }); // même série : une seule ligne
      });
      lines.forEach(l => ev.push(Object.assign({ exId: id, mt, wid: w._id, date: w.start, pos: t.pos, pri: PG_PRI[l.type], label: recordLabel(l.type, l.set) }, l)));
      const st = b || (best[id] = { sc: -Infinity, set: null, hv: null, wid: null, date: 0, n: 0, last: 0, pts: [] });
      st.n++; st.last = w.start; st.pts.push({ date: w.start, sc: t.sc });
      if (t.sc > st.sc || (t.sc === st.sc && pgMoreReps(t.set, st.set))) Object.assign(st, { sc: t.sc, set: t.set, wid: w._id, date: w.start });
      t.all.forEach(s => { if (+s.w > 0 && pgHeavier(s, st.hv)) st.hv = s; });
    });
    // les maxima ne sont mis à jour qu'après la séance : on compare toujours aux séances d'avant
    Object.entries(top).forEach(([id, t]) => { prior[id] = recordPrior(t.all, prior[id]); });
  });
  return { ev, best, vu, lastWid: list.length ? list[list.length - 1]._id : null };
}
// tous les records, du plus récent au plus ancien ; dans une séance : ordre des exercices, puis l'ordre des types (PG_PRI)
const pgEvSort = (a, b) => b.date - a.date || a.pos - b.pos || a.pri - b.pri;
// les n derniers records, un seul par exercice ; « nouveau » = record de la dernière séance terminée
function recentRecords(n = 3, L = pgLog(pgDone())) {
  const seen = new Set(), out = [];
  L.ev.slice().sort(pgEvSort).forEach(e => {
    if (out.length >= n || seen.has(e.exId)) return; seen.add(e.exId); out.push(Object.assign({}, e, { isNew: e.wid === L.lastWid }));
  });
  return out;
}
// écran Records (livraison B) : « Cette semaine » (depuis lundi), puis un groupe par mois (« Novembre » ; « Décembre 2025 »
// pour une autre année), le plus récent en haut
function recordGroups(L = pgLog(pgDone()), today = todayKey()) {
  const mon = weekKey(parseKey(today)), y = parseKey(today).getFullYear(), out = [];
  L.ev.slice().sort(pgEvSort).forEach(e => {
    const d = new Date(e.date), wk = dateKey(d) >= mon, key = wk ? "week" : `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    let g = out[out.length - 1];
    if (!g || g.key !== key) out.push(g = { key, label: wk ? "Cette semaine" : MOIS_LONG[d.getMonth()] + (d.getFullYear() !== y ? ` ${d.getFullYear()}` : ""), ev: [] });
    g.ev.push(e);
  });
  return out;
}
// la semaine de lundi à aujourd'hui, comparée aux mêmes jours de la semaine d'avant (décidé avec Vuthy le 03/12)
function pgWeekSummary(today = todayKey()) {
  const mon = weekKey(parseKey(today)), pMon = addDays(mon, -7), pDay = addDays(today, -7), done = pgDone(), k = w => dateKey(new Date(w.start));
  const cur = done.filter(w => k(w) >= mon && k(w) <= today), prev = done.filter(w => k(w) >= pMon && k(w) <= pDay);
  const cnt = ws => ws.reduce((t, w) => t + (w.ex || []).reduce((s, e) => s + statSets(e).length, 0), 0); // comme la fiche d'une séance
  const sets = cnt(cur), prevSets = cnt(prev), vol = volumeOf(cur), { big, part } = pgBigVol(cur), level = {};
  // livraison D : un muscle qui a une part dans la liste de l'écran « Cette semaine » prend la couleur de son grand groupe, sinon « rien »
  // (relecture du 03/12 : le corps lit les mêmes chiffres que la liste, plus volumeOf ; ex. 10 développés épaules → latérales 0 → « rien »)
  VOLUME_GROUPS.forEach(g => level[g] = (part[g] || 0) > 0 ? (big[PG_BIG_OF[g]] >= PG_VOL_HI ? "hi" : "mid") : "lo");
  return { n: cur.length, sets, prevN: prev.length, prevSets, pct: prevSets ? Math.round((sets - prevSets) / prevSets * 100) : null, vol, big, part, level };
}
const PG_VOL_HI = 10; // « beaucoup » = le bas de la zone conseillée de 10 à 20 séries par muscle et par semaine
// Bloc 3, livraison D (03/12, réponse de Vuthy : comme la maquette) : grands groupes de l'écran « Cette semaine » = les 18 groupes,
// sauf Dos (largeur + épaisseur) et Épaules (avant + latérales + arrière) réunis ; [nom, [groupes], [noms courts du détail]]
const PG_BIG = [["Pectoraux"], ["Dos", ["Dos – largeur", "Dos – épaisseur"], ["largeur", "épaisseur"]],
  ["Épaules", ["Épaules avant", "Épaules latérales", "Épaules arrière"], ["avant", "latérales", "arrière"]], ["Biceps"], ["Triceps"], ["Avant-bras"], ["Abdos"],
  ["Quadriceps"], ["Ischios"], ["Fessiers"], ["Mollets"], ["Adducteurs"], ["Lombaires"], ["Trapèzes"], ["Coiffe des rotateurs"]].map(([n, gs, short]) => ({ n, gs: gs || [n], short: short || [] }));
const PG_BIG_OF = Object.fromEntries(PG_BIG.flatMap(b => b.gs.map(g => [g, b.n])));
// séries par grand groupe : comme volumeOf (principal = 1 série, secondaire = ½), mais un exercice ne compte qu'une fois par grand
// groupe (un rowing qui travaille l'épaisseur en principal et la largeur en secondaire = 1 série de Dos, pas 1,5) ;
// part = le détail de Dos et d'Épaules : la part de l'exercice va à ses parties de même niveau, à parts égales, pour que le détail
// fasse toujours exactement le total (« Dos 8 : largeur 4 · épaisseur 4 ») ; sub = volumeOf (inchangé)
function pgBigVol(ws) {
  const big = {}, part = {}; PG_BIG.forEach(b => big[b.n] = 0);
  const give = (gs, b, v) => { const ps = [...gs].filter(g => PG_BIG_OF[g] === b); ps.forEach(g => part[g] = (part[g] || 0) + v / ps.length); };
  ws.forEach(w => (w.ex || []).forEach(e => {
    const n = statSets(e).length; if (!n) return; const x = getEx(e.id); if (noMuscleLoad(x)) return;
    const pd = new Set(x.prim.map(m => MUSCLES[m]?.[1]).filter(g => PG_BIG_OF[g]));
    const sd = new Set(x.sec.map(m => MUSCLES[m]?.[1]).filter(g => PG_BIG_OF[g] && !pd.has(g)));
    const prim = new Set([...pd].map(g => PG_BIG_OF[g])), sec = new Set([...sd].map(g => PG_BIG_OF[g]).filter(b => !prim.has(b)));
    prim.forEach(b => { big[b] += n; give(pd, b, n); }); sec.forEach(b => { big[b] += n * 0.5; give(sd, b, n * 0.5); });
  }));
  return { big, part, sub: volumeOf(ws) };
}
// arrondit les parties au dixième ENSEMBLE pour qu'elles fassent le total arrondi (relecture du 03/12 : 0,75 + 0,75 s'affichait
// « 0,8 · 0,8 » sous « 1,5 série ») : vers le bas, puis les dixièmes qui manquent aux plus grands restes (égalité : ordre habituel)
function pgSplit(total, vals) {
  const fl = vals.map(v => Math.floor(v * 10 + 1e-9)); let rest = Math.round(total * 10) - fl.reduce((a, b) => a + b, 0);
  vals.map((v, i) => [v * 10 - fl[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([f, i]) => { if (rest > 0 && f > 1e-9) { fl[i]++; rest--; } });
  return fl.map(x => x / 10);
}
// lignes de l'écran : grands groupes travaillés, du plus au moins travaillé (égalité : ordre habituel) ; le détail des groupes réunis
// (toutes leurs parties, même à 0 : relecture du 03/12, « Épaules arrière » à 0 n'apparaissait nulle part) ; zero = les grands groupes à 0
function pgWeekRows(wk) {
  const rows = PG_BIG.filter(b => wk.big[b.n] > 0).map((b, i) => ({ n: b.n, v: wk.big[b.n], i,
    sub: b.short.length ? pgSplit(wk.big[b.n], b.gs.map(g => (wk.part || {})[g] || 0)).map((v, k) => [b.short[k], v]) : [] }));
  rows.sort((a, b) => b.v - a.v || a.i - b.i);
  return { rows, zero: PG_BIG.filter(b => !(wk.big[b.n] > 0)).map(b => b.n) };
}
// « 12 séries », « 9,5 séries », « 1 série », « 0,5 série »
const pgSeries = v => `${mNum(r1(v))} série${v >= 2 ? "s" : ""}`;
// les exercices les plus faits (nombre de séances terminées, puis le plus récent) : meilleur score et 12 dernières séances
function myExercises(limit, L = pgLog(pgDone())) {
  const out = Object.entries(L.best).map(([id, b]) => ({ id, mt: mtOf(id), n: b.n, last: b.last, best: b.set, sc: b.sc, pts: b.pts.slice(-12) }))
    .sort((a, b) => b.n - a.n || b.last - a.last);
  return limit ? out.slice(0, limit) : out;
}
const agoShort = d => d <= 0 ? "aujourd'hui" : d === 1 ? "hier" : `il y a ${d} j`;
// valeur d'un record = la vraie série, avec « kg » (maquette corrigée du 03/12) : « 120 kg × 6 », « +12,5 kg × 6 »,
// « Aide 20 kg × 8 », « 1:15 », « 6 km » ; « 12 reps » pour un exercice poids × reps noté à 0 kg (jamais « 0 kg × 12 »)
const pgRecVal = (s, mt) => mt === "wr" && !(+s.w > 0) ? mReps(mN(s.r)) : fmtSet(s, mt);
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
// Livraison B : la liste de tous les records partagés par les amis, du plus récent au plus ancien (onglet « Amis » de Records).
function friendRecords() {
  try {
    if (typeof amisOn !== "function" || !amisOn() || typeof FR === "undefined" || !FR.shares) return [];
    const out = [];
    (frFriends() || []).forEach(p => (FR.shares[p.user_id] || []).forEach(s => {
      if (s && s.kind === "record" && s.title) out.push({ s, who: p.pseudo || "Ami", uid: p.user_id });
    }));
    return out.sort((a, b) => String(b.s.created_at || "").localeCompare(String(a.s.created_at || ""))); // tri stable : à égalité, le 1er trouvé
  } catch (e) { return []; }
}
// initiale de l'ami pour la pastille ronde : le 1er caractère entier (un emoji n'est pas coupé en deux, relecture du 03/12)
const pgInitial = w => (Array.from(String(w || "").trim())[0] || "?").toUpperCase();
function friendRecord() { return friendRecords()[0] || null; }
// la série d'un ami vient de son partage (payload proposé { exId, mt, type, w, r, sec, km, e1rm, date }, à valider avec
// sec/amis : docs/domaines/amis.md §10), sinon de son résumé ; son type (« charge max ») seulement s'il est dans le partage
function pgFrVal(f) {
  const p = f.s.payload || {}, mt = p.mt || (p.exId && pgKnownEx(p.exId) ? mtOf(p.exId) : null);
  return mt && (+p.r > 0 || +p.sec > 0 || +p.km > 0) ? pgRecVal(p, mt) : f.s.summary || "";
}
const pgFrKind = f => { const p = f.s.payload || {}; return REC_LABELS[p.type] ? recordLabel(p.type, p) : ""; };
// classement entre amis pour un exercice (maquette corrigée du 03/12 : bascule « Charge max | 1RM estimé ») : toi + chaque ami
// qui a partagé un record de cet exercice (son meilleur). Charge max = la série la plus lourde (« 120 kg × 6 », poids × reps et
// lesté) ; 1RM estimé = calculé (« ≈ 140 kg », poids × reps seulement). Le nom vient du partage si l'exercice n'existe pas ici.
const PG_RANK_MT = ["wr", "lest"];
function friendRanking(exId, by = "charge", frs = friendRecords(), L = recordLog(pgDone())) {
  const mine = L.best[exId], rows = [], fr = {};
  if (by === "e1rm") { if (mine && mine.sc > 0) rows.push({ who: "Toi", me: true, v: mine.sc }); }
  else if (mine && mine.hv) rows.push({ who: "Toi", me: true, v: +mine.hv.w, r: +mine.hv.r || 0, set: mine.hv });
  frs.forEach(f => { const p = f.s.payload || {}; if (p.exId !== exId) return;
    const x = by === "e1rm" ? (+p.e1rm > 0 ? { v: +p.e1rm } : null) : (+p.w > 0 && +p.r > 0 ? { v: +p.w, r: +p.r, set: { w: +p.w, r: +p.r } } : null);
    const cur = fr[f.uid]; if (x && (!cur || x.v > cur.v || (x.v === cur.v && (x.r || 0) > (cur.r || 0)))) fr[f.uid] = Object.assign({ who: f.who }, x); });
  return rows.concat(Object.values(fr)).sort((a, b) => b.v - a.v || (b.r || 0) - (a.r || 0));
}
// exercices qu'on peut classer : ceux des records partagés par les amis (poids × reps, lesté), le plus récent d'abord
// Exercice inconnu chez moi (exercice perso ou variante d'un ami) : son nom et son type viennent du partage (relecture du 03/12)
const pgKnownEx = id => getEx(id).name !== id;
function pgFrExName(id, frs) {
  if (pgKnownEx(id)) return getEx(id).name;
  const f = frs.find(f => (f.s.payload || {}).exId === id); return f ? (f.s.payload.name || f.s.title || null) : null;
}
const pgFrExMt = (id, frs) => pgKnownEx(id) ? mtOf(id) : (((frs.find(f => (f.s.payload || {}).exId === id) || {}).s || {}).payload || {}).mt || "wr";
function pgRankExIds(frs) {
  const out = [];
  frs.forEach(f => { const p = f.s.payload || {}, id = p.exId;
    if (!id || out.includes(id) || !((+p.w > 0 && +p.r > 0) || +p.e1rm > 0) || !pgFrExName(id, frs)) return;
    if (PG_RANK_MT.includes(pgFrExMt(id, frs))) out.push(id); });
  return out;
}
function friendRecordHTML() {
  const f = friendRecord(); if (!f) return "";
  const k = pgFrKind(f);
  return `<div class="pgrow pgfr"><span class="pgav" aria-hidden="true">${esc(pgInitial(f.who))}</span><span class="pgtwo"><span class="pgn">${esc(frMot(f.who))} · ${esc(frTitre(f.s))}</span><span class="pgkind xs">${k ? `${esc(k)} · ` : ""}ami</span></span><span class="pgval">${esc(pgFrVal(f))}</span></div>`;
}
function progExosHTML() {
  const done = pgDone(), L = pgLog(done), rr = recentRecords(3, L), wk = pgWeekSummary(), me = myExercises(3, L), today = todayKey();
  // maquette corrigée du 03/12 : sous le nom, le type en clair et « nouveau » (dernière séance) ou « il y a 5 j » ; la série à droite
  const rec = rr.map(r => { const n = getEx(r.exId).name, v = pgRecVal(r.set, r.mt), when = r.isNew ? "nouveau" : agoShort(daysBetween(dateKey(new Date(r.date)), today));
    return `<div class="pgrow" data-act="pgEx" data-v="${esc(r.exId)}" role="button" tabindex="0" aria-label="${esc(`${n} : ${v}, ${r.label}, ${when}`)}"><span class="pgtwo"><span class="pgn">${esc(n)}</span><span class="pgkind xs">${esc(r.label)} · ${when}</span></span><span class="pgval">${esc(v)}</span></div>`; }).join("");
  const recEmpty = done.length ? "Pas encore de record : bats une de tes séries pour le voir ici." : "Tes records apparaîtront ici après tes premières séances.";
  return `<div class="card pgcard pgrec"><h2>🏆 Records récents</h2>${rec || `<p class="mut sm">${recEmpty}</p>`}${friendRecordHTML()}
      <button class="ghost hlink pglink" data-act="pgSub" data-v="records">Tous les records ›</button></div>
    <div class="card pgcard pgweek"><div class="pghead"><h2>Cette semaine</h2><span class="mut sm">· ${pgPlural(wk.n, "séance")} · ${pgPlural(wk.sets, "série")}</span>${pgPctHTML(wk.pct)}</div>
      <div class="pgbody"><div class="pgfig" data-act="pgSub" data-v="semaine">${bodyThumbHTML({ colors: pgVolColors(wk.level) })}</div><div class="pgside">${pgLegendHTML()}<button class="ghost hlink pglink" data-act="pgSub" data-v="semaine">Détail ›</button></div></div></div>
    <div class="card pgcard pgex"><div class="pghead"><h2>Mes exercices</h2><span class="mut sm">· 1RM estimé (calculé)</span></div>
      ${me.map(pgExRowHTML).join("") || `<p class="mut sm">Enregistre des séances pour voir ta progression.</p>`}
      <button class="ghost hlink pglink" data-act="pgSub" data-v="exos">Tous mes exercices ›</button></div>`;
}
// ---------- sous-écrans (à un tap) : les 3 anciennes cartes y sont gardées telles quelles ----------
const pgHead = t => `<div class="row amhead pghd"><button class="ghost amback" data-act="pgBack" aria-label="Retour">‹</button><h1 style="margin:0">${t}</h1></div>`;
function progExListHTML() {
  const q = exNorm(S.pgQ || ""), all = myExercises(), list = q ? all.filter(x => exNorm(getEx(x.id).name).includes(q)) : all;
  if (!all.length) return `<p class="mut sm">Enregistre des séances pour voir tes exercices ici.</p>`;
  return list.map(pgExRowHTML).join("") || `<p class="mut sm" style="overflow-wrap:anywhere">Aucun exercice trouvé pour « ${esc(recupTel(S.pgQ))} ».</p>`;
}
// ---------- écran Records (livraison B, maquette écrans 3 et 4, corrigée le 03/12 au soir) ----------
// Moi : tous les records groupés (Cette semaine, puis par mois) ; chaque ligne = l'exercice, son type en clair dessous (avec la
// date dans les mois : « charge max · 18 nov. »), la vraie série à droite ; plus de pastille ni de légende. En bas, repliée,
// l'ancienne carte « Records » (29/11 : la meilleure série de chaque exercice ; décidé avec Vuthy le 03/12).
// Amis (Liftoff) : seulement si Amis est actif ET qu'un ami partage un record (règle 3) ; sinon ni onglet ni sélecteur.
const pgDay = t => { const d = new Date(t); return `${d.getDate()} ${MOIS[d.getMonth()]}`; };
const recRowHTML = (e, dated) => { const n = getEx(e.exId).name, v = pgRecVal(e.set, e.mt), day = dated ? pgDay(e.date) : "";
  return `<div class="pgrow" data-act="pgEx" data-v="${esc(e.exId)}" role="button" tabindex="0" aria-label="${esc(`${n} : ${v}, ${e.label}${day ? `, ${day}` : ""}`)}"><span class="pgtwo"><span class="pgn">${esc(n)}</span><span class="pgkind xs">${esc(e.label)}${day ? ` · ${day}` : ""}</span></span><span class="pgval">${esc(v)}</span></div>`; };
function recordsHTML() {
  const frs = friendRecords(), tab = frs.length && S.recTab === "amis" ? "amis" : "moi";
  const seg = frs.length ? `<div class="segtabs" role="tablist">${[["moi", "Moi"], ["amis", "Amis"]].map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? "on" : ""}" data-act="recTab" data-v="${k}">${l}</button>`).join("")}</div>` : "";
  return pgHead("Records") + seg + (tab === "amis" ? recordsFriendsHTML(frs) : recordsMineHTML());
}
function recordsMineHTML() {
  const done = pgDone(), L = pgLog(done), groups = recordGroups(L);
  const empty = done.length ? "Pas encore de record : bats une de tes séries pour le voir ici." : "Tes records apparaîtront ici après tes premières séances.";
  const list = groups.map(g => `<div class="card pgcard pgrecs"><h2>${g.label}</h2>${g.ev.map(e => recRowHTML(e, g.key !== "week")).join("")}</div>`).join("") || `<div class="card"><p class="mut sm">${empty}</p></div>`;
  // ancienne carte « Records » : la meilleure série de chaque exercice (séance en cours exclue, relecture du 03/12)
  const exIds = pgExIds(), live = pgLiveId(), bw = bwNow();
  const recs = exIds.map(id => { const mt = mtOf(id), sc = s => setScore(s, mt, bw), h = exerciseHistory(id, live, undefined, true); const best = h.flatMap(x => x.sets).reduce((b, s) => !b || sc(s) > sc(b) || (sc(s) === sc(b) && pgMoreReps(s, b)) ? s : b, null); return { id, mt, best }; }).filter(x => x.best);
  const old = recs.length ? `<details class="card pgold" ${S.pgOld ? "open" : ""}><summary data-act="pgOld"><b>Ma meilleure série par exercice</b></summary>
      <p class="xs mut" style="margin:6px 0 4px">Ta meilleure série de chaque exercice. Touche un exercice pour voir son historique.</p>
      ${recs.map(x => `<div class="entry" data-act="pgEx" data-v="${esc(x.id)}" role="button" tabindex="0"><span class="sm">${esc(getEx(x.id).name)}</span><span class="sm b">${esc(fmtSet(x.best, x.mt))}${x.mt === "wr" ? ` <span class="mut xs">(1RM estimé ≈ ${r0(e1rm(x.best))})</span>` : ""} <span class="mut">›</span></span></div>`).join("")}</details>` : "";
  return list + old;
}
function recordsFriendsHTML(frs) {
  const today = todayKey(), ago = c => { const t = new Date(c); return isNaN(t) ? "" : ` · ${agoShort(daysBetween(dateKey(t), today))}`; };
  const rows = frs.slice(0, 20).map(f => `<div class="pgrow pgfr"><span class="pgav" aria-hidden="true">${esc(pgInitial(f.who))}</span><span class="pgtwo"><span class="pgn">${esc(frMot(f.who))}</span><span class="pgkind xs">${esc(frTitre(f.s))}${ago(f.s.created_at)}</span></span><span class="pgval">${esc(pgFrVal(f))}</span></div>`).join("");
  const ids = pgRankExIds(frs), ex = ids.includes(S.pgRankEx) ? S.pgRankEx : ids[0], mt = ex ? pgFrExMt(ex, frs) : null;
  const by = mt === "wr" && S.pgRankBy === "e1rm" ? "e1rm" : "charge", rank = ex ? friendRanking(ex, by, frs) : [];
  const priv = "seulement les amis qui partagent (privé par défaut)";
  // « Change d'exercice ▾ » : le texte gris de la maquette ; la liste native s'ouvre par-dessus (sélecteur transparent)
  const pick = ids.length > 1 ? `<label class="pgrankx">Change d'exercice ▾<select data-act="pgRankEx" aria-label="Change d'exercice">${ids.map(id => `<option value="${esc(id)}" ${id === ex ? "selected" : ""}>${esc(frEx(pgFrExName(id, frs), id))}</option>`).join("")}</select></label> · ` : "";
  const toggle = mt === "wr" ? `<div class="row pgrankby" role="group" aria-label="Classer par">${[["charge", "Charge max"], ["e1rm", "1RM estimé"]].map(([k, l]) => `<button class="chip${k === by ? " on" : ""}" aria-pressed="${k === by}" data-act="pgRankBy" data-v="${k}">${l}</button>`).join("")}</div>` : "";
  const rankCard = ex ? `<div class="card pgcard pgrank"><h2>${esc(frEx(pgFrExName(ex, frs), ex))} entre amis</h2>${toggle}
      ${rank.map((r, i) => `<div class="pgrow pgfr${r.me ? " me" : ""}"><span class="pgname">${i + 1}. ${esc(r.me ? r.who : frMot(r.who))}</span><span class="pgval">${esc(by === "e1rm" ? `≈ ${mVolU(r.v, r0)}` : pgRecVal(r.set, mt))}</span></div>`).join("")}
      <p class="xs mut pgpriv">${pick}${pick ? priv : priv[0].toUpperCase() + priv.slice(1)}</p></div>` : "";
  return `<div class="card pgcard"><h2>Derniers records de tes amis</h2>${rows}${ex ? "" : `<p class="xs mut pgpriv">${priv[0].toUpperCase() + priv.slice(1)}</p>`}</div>${rankCard}`;
}
// exercices des séances terminées (la séance en cours n'y est pas) ; id de la séance en cours, à exclure des historiques
const pgExIds = () => { const D = pgDone(), vu = hjVus(D); return [...new Set(D.flatMap(w => (w.ex || []).filter(e => workSets(e).length).map(e => vu(e.id))))]; };
const pgLiveId = () => (workouts().find(w => w.live) || {})._id;
function progSubHTML(sub) {
  if (sub === "records") return recordsHTML();
  if (sub === "semaine") { // écran 5 de la maquette corrigée (livraison D) : séries par grand groupe avec la zone 10-20 en pointillés
    const wk = pgWeekSummary(), { rows, zero } = pgWeekRows(wk), M = Math.max(22, ...rows.map(x => x.v)), pc = v => `${(v / M * 100).toFixed(1)}%`;
    const row = x => `<div class="pgvrow"><div class="pgvtop"><span class="pgvn">${esc(x.n)}</span><b class="pgvv">${pgSeries(x.v)}</b></div>
      <div class="pgvbar" role="img" aria-label="${pgSeries(x.v)}, repère 10 à 20"><i style="width:${pc(x.v)};background:${x.v >= PG_VOL_HI ? "var(--vol-hi)" : "var(--vol-mid)"}"></i><span class="pgz" style="left:${pc(10)}"></span><span class="pgz" style="left:${pc(20)}"></span></div>
      ${x.sub.length ? `<div class="xs mut pgvsub">${x.sub.map(([l, v]) => `${l} ${mNum(r1(v))}`).join(" · ")}</div>` : ""}</div>`;
    return `${pgHead("Cette semaine")}<p class="sm mut" style="margin:0 4px 10px">${pgPlural(wk.n, "séance")} · ${pgPlural(wk.sets, "série")}${wk.pct ? ` · ${pgPctHTML(wk.pct)} vs les mêmes jours de la semaine dernière` : ""}</p>
      <div class="card"><div class="pgbody big"><div class="pgfig">${bodyThumbHTML({ colors: pgVolColors(wk.level) })}</div><div class="pgside">${pgLegendHTML()}</div></div></div>
      <div class="card pgvol" aria-label="Séries par muscle">${rows.length ? rows.map(row).join("")
        + (zero.length ? `<p class="xs mut pgvzero">Pas travaillés cette semaine : ${zero.join(", ")}.</p>` : "")
        + `<p class="xs mut pgvnote">Repère 10 à 20 séries par muscle (pointillés) · un muscle secondaire compte ½ série.</p>`
        : `<p class="sm mut" style="margin:0">${wk.sets ? "Pas encore de série de musculation cette semaine (le cardio et les étirements ne comptent pas ici)." : "Pas encore de série cette semaine."}</p>`}</div>`;
  }
  if (sub === "exos") { // tous mes exercices (recherche) + ancienne carte « Progression par exercice » (courbe Chart.js #chE)
    const exIds = pgExIds(); // séance en cours exclue (la courbe aussi : drawCharts, ui.js)
    if (!S.progEx || !exIds.includes(S.progEx)) S.progEx = exIds[0] || null;
    return `${pgHead("Mes exercices")}<input type="search" class="pgq" data-input="pgQ" placeholder="Rechercher un exercice" value="${esc(S.pgQ || "")}" autocomplete="off" aria-label="Rechercher un exercice">
      <div class="card pgex"><div id="pgList">${progExListHTML()}</div></div>
      <div class="card"><h2>Progression par exercice</h2>${exIds.length ? `<select data-act="progEx">${exIds.map(id => `<option value="${esc(id)}" ${id === S.progEx ? "selected" : ""}>${esc(getEx(id).name)}</option>`).join("")}</select><canvas id="chE" height="180" style="margin-top:8px"></canvas><p class="xs mut">${S.progEx && mtOf(S.progEx) !== "wr" ? `${curveLabel(mtOf(S.progEx))} : ta meilleure série de chaque séance.` : "1RM estimé (formule d'Epley) de ta meilleure série + charge max de chaque séance."}</p>` : `<p class="mut sm">Enregistre des séances pour voir ta progression.</p>`}</div>`;
  }
  return "";
}
// ---------- « ＋ Noter une séance passée » (Progrès › Séances, 04/12, spec accueil-c-revue §7) ----------
// Une séance oubliée se note après coup : choisir le jour (aujourd'hui ou avant) et la séance → elle s'ouvre à cette date (même règle que
// le champ « Date » de la séance, sxMoveDay) ; sa durée part de la durée habituelle de cette séance (« Corriger la durée » si besoin).
const pastBtnHTML = () => `<button class="sec pgpast" data-act="pastOpen">＋ Noter une séance passée</button>`;
function pastSheet() {
  const tk = todayKey(), close = `<button class="ghost" style="width:100%;margin-top:8px" data-act="closeSheet">Annuler</button>`;
  if (liveWorkout()) return `<h2>Noter une séance passée</h2><p class="sm">Termine d'abord ta séance en cours.</p>${close}`;
  const nx = typeof progNext === "function" ? (progNext() || {}).name : null, names = Object.keys(program());
  return `<h2>Noter une séance passée</h2>
    <label for="pastDay">Jour</label><input type="date" id="pastDay" value="${S.pastDay && S.pastDay <= tk ? S.pastDay : addDays(tk, -1)}" max="${tk}" style="width:auto;padding:8px 10px">
    <label style="margin-top:14px">Séance</label>
    <div class="pastl">${names.map(n => `<button class="sec" data-act="pastGo" data-v="${esc(n)}"><span>${esc(seaVu(n))}</span>${n === nx ? `<span class="xs pastnx">prochaine</span>` : ""}</button>`).join("")}</div>${close}`;
}
function pastGo(n, k) {
  const tk = todayKey();
  if (liveWorkout()) { toast("Termine d'abord ta séance en cours"); return false; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(k || "") || k > tk || k < "1970") { toast("Choisis aujourd'hui ou un jour passé"); return false; }
  if (!program()[n]) { toast("Cette séance n'existe plus"); return false; }
  if (S.sheet) closeSheet(); ACT.startW({ dataset: { v: n } }); if (!liveWorkout()) return false;
  // durée de départ = la durée habituelle, aussi pour aujourd'hui (séance oubliée ce matin) ; un jour passé ne prend pas les séries à
  // rattraper (la vraie séance suivante les garde : relecture)
  const min = typeof progSesMin === "function" ? progSesMin(n) : null;
  updW(o => { if (k !== tk) { sxMoveDay(o, k, Date.now()); delete o.extra; } if (min) { o.cut = (o.cut || 0) - min * 60000; o.askOff = Math.max(o.askOff || 0, Date.now()); } });
  ACT.tab({ dataset: { v: "workout" } }); return true;
}
// ---------- actions ----------
Object.assign(ACT, {
  pastOpen: () => { S.pastDay = null; openSheet(pastSheet); },
  pastGo: el => { const inp = document.getElementById("pastDay"); pastGo(el.dataset.v, inp ? inp.value : todayKey()); },
  pgSub: el => { S.progSub = el.dataset.v; S.pgQ = ""; S.recTab = "moi"; S.pgOld = false; render(); window.scrollTo(0, 0); },
  recTab: el => { S.recTab = el.dataset.v; render(); },
  pgRankBy: el => { S.pgRankBy = el.dataset.v; render(); }, // classement entre amis : Charge max | 1RM estimé
  pgOld: () => { S.pgOld = !S.pgOld; setTimeout(render, 0); }, // bloc replié « Ma meilleure série par exercice » (comme pCrea)
  pgBack: () => { S.progSub = null; S.pgQ = ""; render(); window.scrollTo(0, 0); },
  // fiche de l'exercice ouverte directement sur l'onglet Historique (exMuscleSheet remet « ex » à l'appel : on règle après)
  pgEx: el => { const id = el.dataset.v; S.bodyEx = id; const f = exMuscleSheet(id); S.exTab = "hist"; openSheet(f); }
});
// « Change d'exercice » du classement entre amis (comme progEx : blur, sinon render() attend la fin de la saisie)
document.addEventListener("change", ev => {
  const el = ev.target; if (!el || !el.dataset || el.dataset.act !== "pgRankEx") return;
  S.pgRankEx = el.value; el.blur(); render();
});
// recherche de « Tous mes exercices » : seule la liste change (le champ garde le clavier)
document.addEventListener("input", ev => {
  const el = ev.target; if (!el || !el.dataset || el.dataset.input !== "pgQ") return;
  S.pgQ = el.value; const box = document.getElementById("pgList"); if (box) box.innerHTML = progExListHTML();
});
// « Noter une séance passée » : le jour choisi est gardé (un rendu de l'écran pendant le choix ne le remet pas à « hier »)
document.addEventListener("change", ev => { const el = ev.target; if (el && el.id === "pastDay") S.pastDay = el.value; });
document.addEventListener("input", ev => { const el = ev.target; if (el && el.id === "pastDay") S.pastDay = el.value; });
