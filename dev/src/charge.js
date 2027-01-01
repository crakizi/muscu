// ===================== CONSEIL DE CHARGE (séance, lot 7, 31/12/2026 ; cahier du 10/12, « conseil de charge ») =====================
// Une seule écriture des règles : le site s'en sert directement, l'app iPhone par le pont (CDX) ; elle ne fait que dessiner.
// Tout part des séries validées (kilos et reps), jamais du RIR. La première règle qui s'applique gagne :
//   1. reprise après une pause (14 jours : − 10 %, 28 : − 20 %, plus de 90 : − 30 %) ;
//   2. baisser : aucune série de référence n'atteint le bas de la fourchette → 2 % par rep manquante, au plus 10 % ;
//   3. monter : toutes atteignent le haut → 1 palier, 2 si c'était facile, + 10 % au plus si c'était très facile ;
//   4. sinon la même charge, une rep de plus.
// Gros palier (plus de 10 % de la charge : petits haltères), ou réglage « Toujours » : d'abord 2 reps de plus partout, puis la charge.
// Séries de référence : les séries de travail à la charge la plus lourde, la dernière fois (même séance du programme, réglable).
var CHG = (() => {
  const r2 = v => Math.round(v * 100) / 100, E = 1e-6, clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const near = (top, v, st) => r2(top + Math.round((v - top) / st) * st); // le palier le plus proche, compté depuis la charge d'avant
  const RULES = {}; // règle propre à un programme : RULES.nom = x => résultat (ou null : la règle générale) ; aucun programme n'en a encore
  // x : { top, ref (reps des séries de référence), all (reps de chaque série de travail, dans l'ordre), lo, hi, st (palier), min (plancher : la barre), days (pause), tous, rule }
  // → { kind, w, reps (visées, série par série), n (paliers), pct, best }
  function advise(x) {
    const own = x.rule && RULES[x.rule] ? RULES[x.rule](x) : null; if (own) return own;
    const { top, ref, lo, hi } = x, st = x.st > 0 ? x.st : 2.5, min = x.min > 0 && x.min < top + E ? x.min : 0, all = x.all && x.all.length ? x.all : ref;
    const best = Math.max(...ref), low = Math.min(...ref), big = st > top * 0.1 + E, aim = (d, cap) => all.map(r => clamp(r + d, lo, cap)), out = (kind, w, reps, o) => Object.assign({ kind, w: r2(w), reps, best }, o);
    if (x.days >= 14 && top > 0) { const w = Math.max(min, near(top, top * (x.days < 28 ? 0.9 : x.days <= 90 ? 0.8 : 0.7), st)); return w > 0 && w < top - E ? out("back", w, aim(0, hi), { days: x.days }) : out("keep", top, aim(0, hi)); }
    if (best < lo) {
      const miss = lo - best, n = big ? (miss > 2 ? 1 : 0) : clamp(Math.round(top * 0.02 * miss / st), 1, Math.max(1, Math.floor(top * 0.1 / st + E))), w = Math.max(min, top - n * st);
      return top > 0 && n && w > 0 && w < top - E ? out("down", w, aim(1, hi).map(() => lo), { n }) : out("under", top, aim(1, hi));
    }
    if (low >= hi) {
      const extra = low - hi; if ((big || x.tous) && extra < 2) return out("more", top, aim(1, hi + 2), { to: hi + 2 });
      const n = extra <= 2 ? 1 : extra <= 5 ? (2 * st <= top * 0.1 + E ? 2 : 1) : Math.max(1, Math.floor(top * 0.1 / st + E)), w = top + n * st;
      return out("up", w, all.map(() => lo), { up: true, n, pct: top > 0 ? Math.round((w - top) / top * 100) : 0 });
    }
    return out(ref.some(r => r < lo) ? "under" : "keep", top, aim(1, hi));
  }
  // 3 séances de suite sans progrès. H : 4 séances ou plus, la plus récente d'abord : { d (jour), top, best (score), sum (reps à top), n (séries à top) }
  // Pas de progrès : ni le meilleur score, ni une rep de plus à la même charge. Une charge qu'on remonte, ou une pause entre deux, ne compte pas.
  function stalled(H) {
    const L = H.slice(0, 4); if (L.length < 4) return false; const [a, b, c, d] = L, k = 1.005;
    if (L.some((x, i) => i && L[i - 1].d - x.d >= 14)) return false;
    if (Math.max(a.best, b.best, c.best) > d.best * k || a.best > c.best * k) return false;
    return !(Math.abs(a.top - d.top) < 0.01 && a.sum > d.sum && a.n <= d.n);
  }
  // changer de reps : la même force, avec d'autres reps (même formule que le 1RM estimé)
  // moins de reps qu'avant : la charge monte, de 10 % au plus ; sinon jamais plus lourd
  const forReps = (top, r, m, st, min) => { const v = near(top, top * (1 + r / 30) / (1 + m / 30), st), cap = m < r ? top + Math.floor(top * 0.1 / st + E) * st : top; return r2(Math.max(min > 0 && min < top + E ? min : 0, Math.min(cap, v))); };
  const NEXT = [[5, 8], [8, 12], [10, 15], [12, 20]];
  const nextRange = ([lo, hi]) => { const x = NEXT.find(z => z[0] > lo && z[1] > hi); return x || [8, 12]; };
  return { RULES, near, advise, stalled, forReps, nextRange };
})();

// ---------- branché sur l'app ----------
const cdOn = () => profile().cdOff !== true, cdFol = () => cdOn() && profile().cdFolOff !== true; // allumés de base
const cdDay = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const cdNom = w => { const n = wSes(w); return typeof progSesName === "function" ? progSesName((progDocR().progs || {})[progActiveId()], n) : n; }; // une séance renommée dans le programme reste la même
// historique de référence : la même séance du programme, même si l'exercice a été fait depuis dans une autre (jamais les kilos d'une autre séance,
// souvent à d'autres reps) ; toutes les séances si le réglage le dit, en séance libre, ou si elle n'a jamais été faite dans celle-ci.
// Deux programmes peuvent avoir une séance du même nom : celle de CE programme d'abord ; s'il n'a jamais été fait, toutes celles du même nom
function cdHist(H, w) {
  if (profile().cdRef === "all" || !w) return H; const s = cdNom(w); if (!s || s === "Séance libre") return H;
  const id = w.prog || progActiveId(), ids = [id].concat(((progDocR().progs || {})[id] || {}).alias || []);
  const pr = h => Store.get(h.wid).prog, M = H.filter(h => cdNom(Store.get(h.wid)) === s), P = M.find(h => ids.includes(pr(h)));
  if (!P) return M.length ? M : H;
  return M.filter(h => ids.includes(pr(h)) || (!pr(h) && h.date <= P.date)); // sans programme noté : complète le passé, ne passe jamais devant
}
// la plus longue pause depuis la séance de référence, sans l'exercice ni une de ses variantes (les séances légères comptent : on n'a pas arrêté) ;
// une pause déjà finie compte aussi : reprise lundi dans la séance A, la séance B de mercredi part de sa charge à elle, baissée pareil ; finie depuis plus de 4 semaines, elle ne compte plus
function cdPause(exId, last, now) {
  const D = (a, b) => cdDay(b) - cdDay(a); if (D(last, now) < 14) return D(last, now); const root = varRoot(exId); let to = now, gap = 0;
  for (const w of workouts()) { if (w.live || w.start >= now) continue; if (w.start <= last) break; if ((w.ex || []).some(e => (e.id === exId || varRoot(e.id) === root) && workSets(e).length)) { if (D(to, now) <= 28) gap = Math.max(gap, D(w.start, to)); to = w.start; } }
  return D(to, now) <= 28 ? Math.max(gap, D(last, to)) : gap;
}
// séries d'une séance → ce que lisent les règles ; dégressives, partielles et négatives ne servent pas de référence
function cdRef(sets) {
  const W = sets.filter(s => !s.wu && s.k !== "d"), A = W.length ? W : sets, V = A.map(mRecView).filter(Boolean), L = V.length ? V : A, kg = s => +s.w || 0, top = Math.max(...L.map(kg)), at = L.filter(s => kg(s) === top);
  return { top, ref: at.map(s => +s.r || 0), all: A.map(s => +(mRecView(s) || s).r || 0) };
}
const cdMin = (exId, top) => { const b = typeof mtBarKg === "function" ? mtBarKg(exId) : null; return b > 0 && b <= top + 0.5 ? Math.min(b, top) : 0; }; // (45 lb = 20,4 kg : une barre notée 20 kg reste une barre) une charge sous la barre supposée : la barre est plus légère, pas de plancher
// le conseil pour la fois d'après ces séries (aussi « La prochaine fois », pendant.js) ; w : la séance, pour la règle propre à un programme
function cdAdvise(exId, sets, rr, days, w) {
  const R = cdRef(sets), P = w ? program()[wSes(w)] : null;
  return Object.assign({ top: R.top, lo: rr[0], hi: rr[1] }, CHG.advise(Object.assign(R, { lo: rr[0], hi: rr[1], st: incOf(exId, R.top), min: cdMin(exId, R.top), days, tous: profile().cdReps === "tous", rule: P && P.rule })));
}
// une réponse à « 3 séances sans progrès » : garder la cache pour 2 séances ; baisser ou changer de reps, le temps de remonter
const cdOnce = H => H.filter((h, i) => !i || h.wid !== H[i - 1].wid); // un exercice mis deux fois dans une séance ne compte qu'une fois
function cdQuiet(exId, H, w) { const c = (profile().cdStag || {})[exId]; if (!c || (w && c.t === w.start && c.v !== "keep")) return false; /* choix d'aujourd'hui parti (exercice remplacé puis remis) */ return cdOnce(H).filter(h => h.date >= c.t).length < (c.v === "keep" ? 2 : 4); }
function cdStalled(exId, H) { const bw = bwNow(); return CHG.stalled(cdOnce(H).slice(0, 4).map(h => { const R = cdRef(h.sets); return { d: cdDay(h.date), top: R.top, best: Math.max(...h.sets.map(s => setScore(s, "wr", bw))), sum: R.ref.reduce((a, b) => a + b, 0), n: R.ref.length }; })); }
// la séance de référence date de plus de 5 semaines et l'exercice a été fait ailleurs depuis : jamais plus que ce que ces séances récentes
// permettent (même force, avec les reps visées ici), et on ne monte pas. La plus basse des deux charges gagne.
const CD_OLD = 35;
function cdFrais(exId, A, all, h, now) {
  if (all[0].wid === h.wid || cdDay(now) - cdDay(h.date) <= CD_OLD) return A;
  const reps = A.reps.map(r => (A.kind === "up" ? A.hi : Math.min(r, A.hi))), m = Math.max(...reps), days = cdPause(exId, all[0].date, now), k = days < 14 ? 1 : days < 28 ? 0.9 : days <= 90 ? 0.8 : 0.7;
  const cap = Math.max(...all.filter(x => x.date > h.date && cdDay(all[0].date) - cdDay(x.date) <= 28).map(x => { const R = cdRef(x.sets), st = incOf(exId, R.top), v = CHG.forReps(R.top, Math.max(1, ...R.ref), m, st, cdMin(exId, R.top)); return k < 1 ? Math.max(cdMin(exId, v), CHG.near(v, v * k, st)) : v; }));
  if (!(cap > 0)) return A; const w = A.kind === "up" ? A.top : A.w;
  if (cap >= w - 0.01) return A.kind === "up" ? Object.assign({}, A, { kind: "keep", up: false, w, reps }) : A;
  return Object.assign({}, A, { kind: A.kind === "back" && days >= 14 ? "back" : "old", up: false, w: cap, reps, days });
}
// appelée par suggestion() (core.js) pour les exercices en kilos
function cdSug(exId, wid, rr) {
  const [lo, hi] = rr, all = exerciseHistory(exId, wid), w = wid ? Store.get(wid) : null, put = s => { s.text = s.kind === "off" ? "" : sugPill(s).goal; return s; };
  if (!all.length) return put({ w: null, kind: "first", lo, hi }); const H = cdHist(all, w), h = H[0], now = w ? w.start : Date.now();
  if (!cdOn()) { const R = cdRef(h.sets); return put({ w: null, kind: "off", top: R.top, lo, hi, reps: R.all }); }
  const A = cdFrais(exId, cdAdvise(exId, h.sets, rr, cdPause(exId, h.date, now), w), all, h, now), old = all[0].wid !== h.wid && cdDay(now) - cdDay(h.date) > CD_OLD, e = w && w.live ? (w.ex || []).find(x => x.id === exId && x.cdL && x.cdL.id === exId) : null;
  if (e) return put({ kind: "less", w: e.cdL.w, reps: A.reps.map(() => e.cdL.r), r: e.cdL.r, top: A.top, lo, hi });
  if (A.kind === "up" && A.n > 1) { const o = (Store.get(h.wid) || { ex: [] }).ex.find(x => x.id === exId && x.nx > 0); if (o && Math.abs(o.nx - A.w) < 0.05) A.said = true; } // déjà dit par « La prochaine fois » : la petite flèche suffit
  if (w && w.live && !w.past && !old && (A.kind === "keep" || A.kind === "under" || A.kind === "more") && !isDeload() && !cdQuiet(exId, H, w) && cdStalled(exId, H)) A.stag = true; // jamais en semaine légère
  return put(A);
}
const cdKg = v => (typeof svWTxt === "function" ? svWTxt(v) : `${fmtKg(v)} kg`);
const cdWeeks = d => (d < 90 ? `${Math.round(d / 7)} semaines` : `${Math.round(d / 30)} mois`);
// la ligne au-dessus des séries : seulement forte hausse, baisse, reprise, trois séances sans progrès ; plus rien dès la première série de travail
function cdLine(w, i, sug) {
  const e = w && w.ex[i]; if (!e || !w.live || e.done || e.put || !sug || (sug.mt && sug.mt !== "wr") || (e.sets || []).some(s => !s.wu)) return null;
  if (sug.kind === "up") return sug.n > 1 && !sug.said ? { k: "up", ic: "▲", b: cdKg(sug.w), t: `${sug.best} reps au lieu de ${sug.hi} la dernière fois : on monte de ${sug.pct} %` } : null;
  if (sug.kind === "down") return { k: "down", ic: "▼", b: cdKg(sug.w), t: `aucune série n'a atteint ${sug.lo} reps la dernière fois` };
  if (sug.kind === "back") return { k: "back", ic: "↺", b: `Reprise après ${cdWeeks(sug.days)}`, t: `on repart à ${cdKg(sug.w)}` };
  const c = sug.stag ? cdCtx(i) : null; if (!c) return null;
  return { k: "stag", ic: "=", b: "3 séances sans progrès", t: `à ${cdKg(sug.top)}`, no: !(cdLess(c) < c.s.top) }; // no : rien de plus léger (barre vide, plus petits haltères)
}

// ---------- « 3 séances sans progrès » : la personne choisit ----------
let cdX = null; // « Annuler » du dernier choix
function cdCtx(i) { const w = liveWorkout(), e = w && w.ex[i]; if (!e) return null; const s = suggestion(e.id, w._id), rr = repRange(e.id); return s && s.top > 0 && s.kind !== "off" ? { w, e, s, rr, st: incOf(e.id, s.top), min: cdMin(e.id, s.top) } : null; }
const cdSnap = v => (svLb() ? uWSnap(v) : v);
const cdLess = c => cdSnap(Math.max(c.min, CHG.near(c.s.top, c.s.top * 0.9, c.st)));
function cdReps(c) { const n = CHG.nextRange(c.rr), m = Math.round((n[0] + n[1]) / 2), r = Math.max(...c.s.reps, 1) - 1; return { n, m, w: cdSnap(CHG.forReps(c.s.top, Math.max(1, r), m, c.st, c.min)) }; }
function cdSet(c, v, L) { // le choix, et la charge d'aujourd'hui s'il y en a une
  const old = clone(profile().cdStag || {}), id = c.e.id, back = () => { const m = clone(profile().cdStag || {}); if (old[id]) m[id] = old[id]; else delete m[id]; setProfileKeys({ cdStag: m }); }, /* « Annuler » ne touche que cet exercice */ wid = c.w._id, l0 = c.e.cdL ? clone(c.e.cdL) : null, at = o => (liveWorkout()._id === wid ? o.ex.find(x => x.id === id) : null);
  setProfileKeys({ cdStag: Object.assign({}, old, { [id]: { t: c.w.start, v } }) }); updW(o => { const x = at(o); if (x) { if (L) x.cdL = Object.assign({ id }, L); else delete x.cdL; } });
  return () => { back(); updW(o => { const x = at(o); if (x) { if (l0) x.cdL = l0; else delete x.cdL; } }); };
}
const CDX = {
  // ce que l'écran de séance montre en plus (ajouté à l'exercice envoyé à l'appli iPhone)
  ex(w, i, sug) { return { off: !cdOn(), fol: cdFol(), line: cdLine(w, i, sug) }; },
  // les autres choix : quatre lignes, chacune dit ce qu'elle fait
  choices(i) {
    const c = cdCtx(i); if (!c) return null; const less = cdLess(c), R = cdReps(c), kg = cdKg(c.s.top);
    return { name: pdName(c.e.id), kg, L: [less < c.s.top ? { k: "less", t: "− 10 % et on remonte", s: `Aujourd'hui ${cdKg(less)}, puis on remonte` } : null, { k: "reps", t: "Changer les reps", s: `${R.n[0]} à ${R.n[1]} reps au lieu de ${c.rr[0]} à ${c.rr[1]}, à ${cdKg(R.w)}` },
      { k: "swap", t: "Remplacer l'exercice", s: "Même muscle, autre mouvement" }, { k: "keep", t: `Garder ${kg}`, s: "Je réessaie encore" }].filter(Boolean) };
  },
  // rend la phrase à montrer avec « Annuler » (null : rien à faire)
  pick(i, k) {
    const c = cdCtx(i); if (!c) return null; let t = null, u = null;
    if (k === "less") { const w = cdLess(c); if (!(w < c.s.top)) return null; u = cdSet(c, "less", { w, r: c.rr[1] }); t = `${cdKg(w)} aujourd'hui`; }
    else if (k === "reps") { const R = cdReps(c), id = c.e.id, nm = c.w.name, at = d => ((d.templates || {})[nm] || {}).reps, doc = Store.get("program", {}), r0 = clone((doc.ranges || {})[id] || null), t0 = clone((at(doc) || {})[id] || null);
      const u0 = cdSet(c, "reps", { w: R.w, r: R.m }); setRange(id, R.n[0], R.n[1]);
      u = () => { u0(); const d = clone(Store.get("program", {})), m = Object.assign({}, d.ranges), t = at(d); if (r0) m[id] = r0; else delete m[id]; d.ranges = m; if (t && t0) t[id] = t0; Store.set("program", d); }; t = `${R.n[0]} à ${R.n[1]} reps, à ${cdKg(R.w)}`; }
    else if (k === "keep") { u = cdSet(c, "keep", null); t = `On garde ${cdKg(c.s.top)}`; }
    cdX = u; render(); return t;
  },
  undo() { const u = cdX; cdX = null; if (u) u(); render(); return !!u; }
};

// ---------- dans la séance (web) ----------
function cdLineHTML(w, i, sug, name) {
  const L = svEdit() ? null : cdLine(w, i, sug); if (!L) return "";
  return `<div class="cdl k-${L.k}" role="status"><i aria-hidden="true">${L.ic}</i><div class="grow">${name ? `<b class="cdn">${esc(name)}</b>` : ""}<p><b>${esc(L.b)}</b>${L.k === "stag" ? " " : ` <i aria-hidden="true">·</i> `}<span>${esc(L.t)}</span></p>${L.k === "stag" ? `<div class="cdb">${L.no ? "" : `<button class="cdgo" data-act="cdLess" data-i="${i}">− 10 % et on remonte</button>`}<button class="cdmo" data-act="cdMore" data-i="${i}">Autres choix</button></div>` : ""}</div></div>`;
}
const cdSheet = () => { const X = CDX.choices(S.cdI); if (!X) return ""; return `<div class="pdm pdlow" data-u="muscu"><h2>3 séances sans progrès</h2><p>${esc(X.name)}</p><div class="cdc">${X.L.map(c => `<button data-act="cdPick" data-v="${c.k}"><b>${esc(c.t)}</b><span>${esc(c.s)}</span></button>`).join("")}</div></div>`; };
const cdDo = (i, k) => { const t = CDX.pick(i, k); if (t) svUndoShow(t, () => CDX.undo()); };
Object.assign(ACT, {
  cdLess: el => { if (svSt().focus) svClose(); cdDo(+el.dataset.i, "less"); },
  cdMore: el => { if (svSt().focus) svClose(); S.cdI = +el.dataset.i; openSheet(cdSheet); },
  cdPick: el => { const k = el.dataset.v; closeSheet(); if (k === "swap") rpOpen(S.cdI); else cdDo(S.cdI, k); },
  cdAv: () => { S.cdAv = !S.cdAv; render(); },
  cdDisc: () => rgGo("seance", "barres")
});

// ---------- Réglages › Séance › Conseil de charge ----------
{ const s0 = RG_PAGES.seance.s; RG_PAGES.seance.s = () => s0().map(x => (x.h === "Charges et stats" ? Object.assign({}, x, { r: [{ id: "conseil", ic: "halt", l: "Conseil de charge", v: cdOn() ? "" : "Coupé", to: "charge", kw: "poids proposé suggestion progression stagnation reprise" }, ...x.r] }) : x)); }
RG_PAGES.charge = { t: "Conseil de charge", up: "seance", s: () => [
  { r: [{ id: "cdon", l: "Proposer une charge", on: cdOn(), kw: "conseil de charge gris suggestion", set: v => rgSave(v ? "l'appli propose une charge" : "plus de charge proposée", { cdOff: !v }) }], f: "En gris, d'après tes séances. Tu peux toujours la changer." },
  ...(cdOn() ? [{ r: [{ id: "cdfol", l: "Suivre ma série du jour", on: cdFol(), kw: "séries suivantes même charge", set: v => rgSave(v ? "les séries suivent ta charge du jour" : "les séries gardent la charge proposée", { cdFolOff: !v }) }], f: "Si tu fais une autre charge que celle proposée, les séries suivantes la reprennent." },
    { av: true, h: "Séance de référence", r: [{ id: "cdref", nu: true, l: "Séance de référence", seg: true, opts: [["ses", "La même séance"], ["all", "Toutes mes séances"]], cur: profile().cdRef === "all" ? "all" : "ses", kw: "avancé", set: v => rgSave(v === "all" ? "toutes tes séances" : "la même séance", { cdRef: v }) }], f: "La charge part de ta dernière fois dans cette séance du programme, ou dans n'importe laquelle." },
    { av: true, h: "D'abord les reps, puis la charge", r: [{ id: "cdreps", nu: true, l: "D'abord les reps, puis la charge", seg: true, opts: [["gros", "Gros paliers seulement"], ["tous", "Toujours"]], cur: profile().cdReps === "tous" ? "tous" : "gros", kw: "avancé double progression", set: v => rgSave(v === "tous" ? "d'abord les reps, toujours" : "d'abord les reps, pour les gros paliers", { cdReps: v }) }], f: "Tu fais 2 reps de plus partout avant de monter. Gros palier : plus de 10 % d'un coup, comme avec les petits haltères." },
    { av: true, r: [{ id: "cddisc", l: "Plus petit disque", dup: true, v: uW() === "lb" ? "2,5 lb" : `${fmtKg(plateMinOf())} kg`, act: "cdDisc" }] }] : [])],
  html: () => { const L = rgSecs("charge"), a = L.filter(x => !x.av), b = L.filter(x => x.av), op = !!S.cdAv || b.some(x => x.r.some(r => r.id === S.rgO));
    return `${a.map(rgSecHTML).join("")}${b.length ? `<div class="rgcard"><div class="rglrow" data-act="cdAv" role="button" tabindex="0" aria-expanded="${op}"><span class="rgl"><b>Avancé</b></span><span class="rgch${op ? " op" : ""}" aria-hidden="true">›</span></div></div>${op ? b.map(rgSecHTML).join("") : ""}` : ""}${rgFoot("Le conseil part seulement de tes séries validées.")}`; } };

// ---------- fin de séance ----------
// la charge annoncée par « La prochaine fois » est notée (nx) : la fois d'après, la ligne ne le redit pas ; le choix du jour (cdL) ne reste pas
// (aussi quand la séance se ferme toute seule : autoCloseCheck, seancec.js)
const cdNx = w => (w.ex || []).map((e, i) => { const n = e.ss ? null : pdNext(w, i); return n ? n.kg : 0; });
const cdFin = (ex, N) => ex.forEach((e, i) => { delete e.cdL; if (N[i]) e.nx = N[i]; else delete e.nx; });
(function () { const fw0 = ACT.finishW; ACT.finishW = function () { const w = liveWorkout(); if (w) { const N = cdNx(w); if (N.some(Boolean) || w.ex.some(e => e.cdL || e.nx)) updW(o => cdFin(o.ex, N)); } return fw0.apply(this, arguments); }; })();
