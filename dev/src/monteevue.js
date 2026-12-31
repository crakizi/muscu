// ===================== MONTÉE EN CHARGE : LA VUE (mode expert, lot 6, 31/12/2026, cahier privé « la séance et les réglages ») =====================
// Un petit bouton « 40 · 60 · 70 » à côté du repos ; ouvert, un panneau au-dessus des séries : charge, reps, disques de chaque côté, « pas comptée ».
// Le calcul est dans montee.js (MTE). Éteint au départ (Réglages › Séance › Mode expert).
// JAMAIS COMPTÉE : rien n'est écrit dans « sets ». Tout tient dans ex[i].ru = { id, open, off, back, d, L }, retiré à la fin de la séance :
//   d = lignes cochées ; L = la liste figée (en kg) dès qu'on coche ou qu'on modifie ; off = cachée aujourd'hui ; back = remise par ⋯
// Profil : xRamp (allumée), xRampN (0 auto, 1 à 3), xRampQui ("un" le premier exercice, "gros" tous les gros), xRampVide, xRampK (listes gardées
// par exercice, en kg, seulement si on touche « Garder pour les prochaines fois »), xRampVu (la bulle a été lue).
// L'app iPhone appelle MTX par le pont et dessine seulement (mobile/src/screens/seance/montee.tsx).
const mtN = () => { const n = +profile().xRampN; return [1, 2, 3].includes(n) ? n : 0; };
const mtShow = kg => (svLb() ? uWShow(kg) : kg), mtKg = x => (svLb() ? uWIn(x) : x);
const mtNum = kg => (svLb() ? uWNum(kg) : UNI.num(kg));
const mtCalc = (top, eq, bar, step) => MTE.ramp({ top: mtShow(top), eq, bar: bar == null ? 0 : mtShow(bar), step: mtShow(step), n: mtN(), empty: profile().xRampVide === true, lb: svLb() }).map(x => [mtKg(x.w), x.r]);
const mtRu = e => (e && e.ru && e.ru.id === e.id ? e.ru : {}); // exercice remplacé : l'ancienne montée ne suit pas
const mtVis = e => fsVis(e) && !e.done;

// l'exercice peut-il avoir une montée ? En séance, avec une charge, avant la première série de travail, sans échauffement (W) déjà prévu
function mtBase(w, i, xr) {
  const e = w && w.ex[i]; if (!xpOn("xRamp") || !e || !w.live || w.past || w.ten || svEdit() || !mtVis(e) || mtOf(e.id) !== "wr" || (e.sets || []).length) return null;
  if (e.ss && w.ex.filter(x => x.ss === e.ss && mtVis(x)).length > 1) return null; // superset : pas de panneau dans les tours
  const { X, rows } = xr || (() => { const x = svEx(w, i); return { X: x, rows: svRowsOf(x) }; })(); if (X.eq === "corps" || rows.some(r => r.kind === "w")) return null;
  const r = rows[0], top = r && r.vals.w; return top > 0 ? { e, X, top } : null;
}
// proposée d'elle-même : le premier exercice avec une charge (même déjà fait : elle ne saute pas au suivant), ou tous les gros
function mtPick(w, i) {
  if (profile().xRampQui === "gros") return restClass(w.ex[i].id) === "gros";
  return w.ex.findIndex(e => fsVis(e) && mtOf(e.id) === "wr" && svEqOf(e.id) !== "corps") === i;
}
function mtList(b) {
  const R = mtRu(b.e); if (Array.isArray(R.L)) return R.L;
  const K = ((profile().xRampK || {})[b.e.id] || []).filter(x => x[0] > 0 && x[0] < b.top); return K.length ? K : mtCalc(b.top, b.X.eq, b.X.bar && b.X.bar.kg, b.X.step);
}
// un seul haltère tenu : pas de « un dans chaque main »
const mtSolo = id => /goblet|gobelet|à un bras|un bras|une main|unilat|concentr|pull-?over|one.arm|single/i.test(`${id} ${getEx(id).name || ""}`);
const MT_DESS = { 45: 20, 35: 15, 25: 10, 10: 5, 5: 2.5, 2.5: 1.25 }; // disques en livres : la taille du disque en kilos le plus proche
function mtLine(b, [kg, r], on) {
  const bar = b.X.bar && b.X.bar.kg, v = mtShow(kg), o = { w: kg, v, n: mtNum(kg), t: svWTxt(kg), r, on, out: null, side: "" };
  if (b.X.eq === "halteres") o.side = mtSolo(b.e.id) ? "" : "un dans chaque main";
  else if (bar > 0) { const B = mtShow(bar), P = svLb() ? UNI.plates(v, B) : platesFor(v, B); if (P) { o.out = svLb() ? P.out.map(x => MT_DESS[x] || 1.25) : P.out; o.side = P.out.length ? `${UNI.num(P.per)} par côté` : "barre vide"; } }
  return o;
}
const mtTxt = L => `${L.map(x => mtNum(x[0])).join(" · ")} ${svLb() ? "lb" : "kg"}`;
const mtPuis = L => { const n = L.map(x => mtNum(x[0])), z = n.pop(); return `${n.length ? `${n.join(", ")} puis ` : ""}${z} ${svLb() ? "lb" : "kg"}`; };
// ce que montrent les deux applis pour un exercice (null : rien)
function mtEx(w, i, xr) {
  const b = mtBase(w, i, xr); if (!b) return null; const R = mtRu(b.e); if (R.off || (!R.back && !mtPick(w, i))) return null;
  const L = mtList(b), top = svWTxt(b.top), eq = b.X.eq, st = eq === "halteres" ? (svLb() ? 5 : 2) : mtShow(b.X.step);
  if (!L.length) return { none: `${top}, ${eq === "barre" ? "c'est presque la barre vide" : "c'est léger"}. Commence directement.` };
  return { open: !!R.open, vu: profile().xRampVu === true, top, txt: L.map(x => mtNum(x[0])).join(" · "), u: svLb() ? "lb" : "kg", kept: !!(profile().xRampK || {})[b.e.id], st, lo: b.X.bar && b.X.bar.kg > 0 ? mtShow(b.X.bar.kg) : st, hi: mtShow(b.top),
    say: mtSay(L.length, top), L: L.map((x, k) => mtLine(b, x, (R.d || []).includes(k))) };
}
const mtSay = (n, top) => (n === 1 ? `Une série légère pour préparer tes muscles avant ${top}. Elle ne compte pas dans ton volume.` : `${["", "", "Deux", "Trois", "Quatre"][n] || "Quelques"} séries légères pour préparer tes muscles avant ${top}. Elles ne comptent pas dans ton volume.`);
// première ligne du menu ⋯ : la remettre après l'avoir cachée, ou en mettre une sur un autre exercice
function mtMenu(w, i) {
  const b = mtBase(w, i); if (!b) return null; const R = mtRu(b.e), off = !!R.off; if (!off && (R.back || mtPick(w, i))) return null;
  const L = off && R.L && !R.L.length ? mtCalc(b.top, b.X.eq, b.X.bar && b.X.bar.kg, b.X.step) : mtList(b); return L.length ? { t: off ? "Remettre la montée" : "Ajouter une montée", s: mtPuis(L) } : null;
}

// ---------- ce qu'on peut faire (les deux applis) ----------
let mtX = null; // « Annuler » de l'app iPhone
const mtUp = (i, f) => updW(o => { const e = o.ex[i]; if (e) { e.ru = Object.assign({ id: e.id }, mtRu(e)); f(e.ru, e); } });
const mtBackTo = (i, ru0) => updW(o => { const e = o.ex[i]; if (!e) return; if (ru0) e.ru = ru0; else delete e.ru; });
const mtOld = i => { const e = (liveWorkout() || { ex: [] }).ex[i]; return e && e.ru ? clone(e.ru) : null; };
// la liste se fige : une ligne cochée ou modifiée ne bouge plus si la charge du jour change
function mtFix(i, f) { const w = liveWorkout(), b = mtBase(w, i); if (!b) return false; const L = clone(mtList(b)); mtUp(i, R => { if (!Array.isArray(R.L)) R.L = L; R.d = R.d || []; f(R); }); return true; }
const MTX = {
  ex(w, i) { return mtEx(w, i); },
  menu(i) { const w = liveWorkout(); return w ? mtMenu(w, i) : null; },
  open(i) { if (profile().xRampVu !== true) setProfileKeys({ xRampVu: true }); mtUp(i, R => { R.open = true; }); render(); return true; },
  fold(i) { mtUp(i, R => { R.open = false; }); render(); return true; },
  // rend « true » quand la ligne vient d'être cochée : le petit repos peut partir
  tick(i, k) { let on = false; const ok = mtFix(i, R => { const at = R.d.indexOf(k); if (at >= 0) R.d.splice(at, 1); else if (R.L[k]) { R.d.push(k); on = true; } }); if (ok && on && typeof wResume === "function") wResume(); render(); return on; },
  // charge dans l'unité affichée ; pour aujourd'hui seulement
  set(i, k, v, r) { const ok = mtFix(i, R => { if (R.L[k]) R.L[k] = [Math.max(0, mtKg(+v) || 0), Math.max(1, Math.min(30, Math.round(+r) || 1))]; }); render(); return ok; },
  keep(i) { const w = liveWorkout(), b = mtBase(w, i); if (!b) return false; const L = clone(mtList(b)), old = profile().xRampK || null; if (!L.length) return false; mtX = () => setProfileKeys({ xRampK: old }); setProfileKeys({ xRampK: Object.assign({}, old || {}, { [b.e.id]: L }) }); render(); return true; },
  // oublier la liste gardée et reprendre le calcul de l'appli
  calc(i) { const w = liveWorkout(), e = w && w.ex[i]; if (!e) return false; const old = profile().xRampK || {}, ru0 = mtOld(i), K = Object.assign({}, old); delete K[e.id]; mtX = () => { setProfileKeys({ xRampK: old }); mtBackTo(i, ru0); }; setProfileKeys({ xRampK: K }); mtUp(i, R => { delete R.L; delete R.d; }); render(); return true; },
  rm(i, k) { const ru0 = mtOld(i), ok = mtFix(i, R => { R.L.splice(k, 1); R.d = R.d.filter(x => x !== k).map(x => (x > k ? x - 1 : x)); if (!R.L.length) R.off = true; }); mtX = () => mtBackTo(i, ru0); render(); return ok; },
  hide(i) { const ru0 = mtOld(i); mtX = () => mtBackTo(i, ru0); mtUp(i, R => { R.off = true; R.open = false; }); render(); return true; },
  back(i) { mtUp(i, R => { delete R.off; if (R.L && !R.L.length) { delete R.L; delete R.d; } R.back = true; R.open = true; }); if (profile().xRampVu !== true) setProfileKeys({ xRampVu: true }); render(); return true; },
  never() { const old = profile().xRamp; mtX = () => setProfileKeys({ xRamp: old }); setProfileKeys({ xRamp: false }); render(); return true; },
  undo() { const u = mtX; mtX = null; if (u) u(); render(); return !!u; }
};

// ---------- dans la séance (web) ----------
const MT_UP = `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M9 6h9v9"/></svg>`;
const mtRows = (R, act) => R.L.map((x, k) => { const tx = `<b>${esc(x.t)}</b><span>${x.r} reps</span>`; return `<div class="xmr">${act ? `<button class="xmv" data-act="mtEdit" data-i="${act.i}" data-r="${k}" aria-label="${esc(`${x.t}, ${x.r} reps. Modifier`)}">${tx}</button>` : `<span class="xmv">${tx}</span>`}
    ${x.out ? `<span class="xmd">${plateSVG(x.out)}</span>` : ""}<span class="xms">${esc(x.side)}</span>${act ? `<button class="svco" data-act="mtTick" data-i="${act.i}" data-r="${k}" role="checkbox" aria-checked="${x.on}" aria-label="${x.on ? "Série de montée faite. Toucher pour la remettre à faire" : "Cocher cette série de montée"}"><span class="svok${x.on ? " on" : ""}">✓</span></button>` : ""}</div>`; }).join("");
const mtBtnHTML = (R, i) => (R && !R.none && !R.open ? `<button class="svrest xmb" data-act="mtTap" data-i="${i}" aria-label="${esc(`Montée en charge : ${R.txt} ${R.u}. Voir`)}">${MT_UP} <span>${esc(R.txt)}</span></button>` : "");
function mtPanHTML(R, i) {
  if (!R) return ""; if (R.none) return `<div class="xmp xmn"><b>Pas besoin de montée.</b> <span>${esc(R.none)}</span></div>`; if (!R.open) return "";
  return `<div class="xmp"><div class="xmh"><b>Montée en charge</b><button class="xmi" data-act="mtInfo" data-i="${i}" aria-label="Montée en charge, à quoi ça sert"><i>i</i></button><button class="xmf" data-act="mtFold" data-i="${i}" aria-expanded="true" aria-label="Replier la montée en charge"><span>pas comptée</span> ${svChev(true)}</button></div>${mtRows(R, { i })}</div>`;
}
const mtCur = () => { const w = liveWorkout(); return w && S.mtI != null ? mtEx(w, S.mtI) : null; };
function mtBullSheet() { const R = mtCur(); return R && R.L ? `<div class="pdm pdmenu" data-u="muscu"><h2>La montée en charge</h2><p>${esc(R.say)}</p><button class="pdgo" data-act="mtSee">Les voir</button><button class="pdlink" data-act="mtNever">Ne plus proposer</button></div>` : ""; }
const mtInfoSheet = () => `<div class="pdm pdmenu" data-u="muscu"><h2>À quoi ça sert ?</h2><p>Des séries légères pour préparer tes muscles. Elles ne comptent pas dans tes stats.</p><button class="pdgo" data-act="closeSheet">Compris</button><button class="pdlink" data-act="mtHide">La cacher</button></div>`;
const mtRang = k => (k === 0 ? "1re série de montée" : `${k + 1}e série de montée`);
function mtEditSheet() {
  const R = mtCur(), x = R && R.L && R.L[S.mtK]; if (!x) return ""; const st = (a, d, off, l) => `<button data-act="mtStep" data-f="${a}" data-v="${d}" ${off ? "disabled" : ""} aria-label="${l}">${d > 0 ? "+" : "−"}</button>`;
  return `<div class="pdm pdlow" data-u="muscu"><h2>${mtRang(S.mtK)}</h2>
    <div class="pdset xme"><b class="grow">Charge</b>${st("w", -1, x.v <= R.lo, "Moins lourd")}<span>${esc(x.t)}</span>${st("w", 1, x.v >= R.hi, "Plus lourd")}</div><div class="pdset xme"><b class="grow">Reps</b>${st("r", -1, x.r <= 1, "Moins de reps")}<span>${x.r}</span>${st("r", 1, x.r >= 30, "Plus de reps")}</div>
    <p class="xmo">Pour aujourd'hui seulement, sauf si tu les gardes.</p><button class="pdgo" data-act="mtKeep">Garder pour les prochaines fois</button><div class="wutwo"><button class="pdlink" data-act="mtRm">Retirer</button>${R.kept ? `<button class="pdlink" data-act="mtCalcul">Reprendre le calcul de l'appli</button>` : ""}</div></div>`;
}
// message avec « Annuler » (et « Ne plus la montrer »)
const mtMsg = (t, never) => { const u = mtX; mtX = null; svUndoShow(t, () => { if (u) u(); }); if (never) { S.svUndo.more = "Ne plus la montrer"; S.svUndo.moreAct = "mtNever"; render(); } };
Object.assign(ACT, {
  mtTap: el => { S.mtI = +el.dataset.i; if (svSt().focus) svClose(); if (profile().xRampVu === true) MTX.open(S.mtI); else openSheet(mtBullSheet); },
  mtSee: () => { closeSheet(); MTX.open(S.mtI); },
  mtFold: el => { MTX.fold(+el.dataset.i); },
  mtInfo: el => { S.mtI = +el.dataset.i; openSheet(mtInfoSheet); },
  mtHide: () => { closeSheet(); MTX.hide(S.mtI); mtMsg("Montée cachée pour aujourd'hui.", true); },
  mtNever: () => { S.svUndo = null; closeSheet(); rgSave("la montée en charge n'est plus proposée", { xRamp: false }); },
  mtTick: el => { const i = +el.dataset.i, e = (liveWorkout() || { ex: [] }).ex[i]; if (e && MTX.tick(i, +el.dataset.r)) restOnCheck(e.id, true); },
  mtEdit: el => { S.mtI = +el.dataset.i; S.mtK = +el.dataset.r; if (svSt().focus) svClose(); openSheet(mtEditSheet); },
  mtStep: el => { const R = mtCur(), x = R && R.L && R.L[S.mtK], d = +el.dataset.v; if (!x) return; const v = el.dataset.f === "w" ? Math.min(R.hi, Math.max(R.lo, Math.round((x.v + d * R.st) * 100) / 100)) : x.v; MTX.set(S.mtI, S.mtK, v, el.dataset.f === "r" ? x.r + d : x.r); renderSheet(); },
  mtKeep: () => { closeSheet(); if (MTX.keep(S.mtI)) mtMsg("Gardé pour les prochaines fois"); },
  mtCalcul: () => { closeSheet(); if (MTX.calc(S.mtI)) mtMsg("Calcul de l'appli remis"); },
  mtRm: () => { closeSheet(); if (MTX.rm(S.mtI, S.mtK)) mtMsg("Série de montée retirée"); },
  mtBack: el => { closeSheet(); MTX.back(+el.dataset.i); },
  mtEss: el => { S.mtE = Math.max(5, Math.min(svLb() ? 700 : 300, mtEssV() + +el.dataset.v * (svLb() ? 5 : 2.5))); render(); }
});

// ---------- Réglages › Séance › Mode expert ----------
const mtEssV = () => S.mtE || (svLb() ? 185 : 82.5); // charge d'essai, dans l'unité affichée
const mtEssai = v => { const B = barKg("barre") || (svLb() ? mtKg(45) : 20), top = mtKg(v), b = { e: { id: "" }, top, X: { eq: "barre", bar: { kg: B }, step: svLb() ? mtKg(5) : 2.5 } }; return { top, b, L: mtCalc(top, "barre", B, b.X.step) }; };
const mtRow = dup => ({ id: "montee", ic: "steps", l: "Montée en charge", dup, on: xpOn("xRamp"), kw: "échauffement séries légères barre vide", page: "montee", set: v => rgSave(v ? "la montée en charge est proposée" : "la montée en charge n'est plus proposée", { xRamp: v }) });
XP_MORE.push({ row: mtRow, sec: () => { const on = xpOn("xRamp"), n = mtN(), q = profile().xRampQui === "gros" ? "gros" : "un", E = mtEssai(svLb() ? 185 : 82.5); return { h: "Avant le gros exercice", r: [mtRow(), ...(on ? [
  { id: "monteen", ic: "list", l: "Nombre de séries", v: n ? String(n) : "Auto", seg: true, opts: [["0", "Auto"], ["1", "1"], ["2", "2"], ["3", "3"]], cur: String(n), set: v => rgSave(+v ? `${v} série${+v > 1 ? "s" : ""} de montée` : "nombre de séries automatique", { xRampN: +v }) },
  { id: "monteequi", ic: "halt", l: "Quels exercices", v: q === "gros" ? "Tous les gros" : "Le premier", seg: true, opts: [["un", "Le premier"], ["gros", "Tous les gros"]], cur: q, set: v => rgSave(v === "gros" ? "avant tous les gros exercices" : "avant le premier exercice", { xRampQui: v }) },
  { id: "monteevide", ic: "minus", l: "Commencer barre vide", on: profile().xRampVide === true, set: v => rgSave(v ? "commencer barre vide" : "ne pas commencer barre vide", { xRampVide: v }) }] : [])],
  f: on ? `<span>Avec ${svWTxt(E.top)}</span> : <b>${mtTxt(E.L)}</b>` : "Des séries légères, pas comptées." }; } });
RG_PAGES.montee = { t: "Montée en charge", up: "expert", s: () => (xpAll() ? [{ r: [{ id: "monteenote", l: "Proposer la montée en charge", dup: true, on: xpOn("xRamp"), set: v => mtRow().set(v) }] }] : []), html: s => { const v = mtEssV(), E = mtEssai(v);
  return `<div class="xrlook"><p class="xrq">Essaie avec ta charge, tu vois tout de suite.</p><div class="xmp xmc"><b class="grow">Ma charge</b><button data-act="mtEss" data-v="-1" aria-label="Moins lourd">−</button><span>${esc(svWTxt(E.top))}</span><button data-act="mtEss" data-v="1" aria-label="Plus lourd">+</button></div>
    <div class="xmp"><div class="xmh"><b>Ce que l'appli propose</b><span class="xmf">pas comptée</span></div>${E.L.length ? mtRows({ L: E.L.map(x => mtLine(E.b, x, false)) }) : `<p class="xmz">Pas besoin de montée.</p>`}</div>
    <p class="xrq">Environ la moitié de ta charge, puis les trois quarts. Toujours avec des disques qui existent.</p></div>${s}<button class="xmgo" data-act="rglBack">C'est bon</button>`; } };
