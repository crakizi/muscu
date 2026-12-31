// ===================== MONTÉE EN CHARGE : LA VUE (mode expert, lot 6, 31/12/2026, cahier privé « la séance et les réglages ») =====================
// Un petit bouton « 40 · 60 · 70 » à côté du repos ; ouvert, un panneau au-dessus des séries : charge, reps, disques de chaque côté, « pas comptée ».
// Le calcul est dans montee.js (MTE). Éteint au départ (Réglages › Séance › Mode expert).
// JAMAIS COMPTÉE : rien n'est écrit dans « sets ». Tout tient dans ex[i].ru = { id, open, off, back, D, E, et }, retiré à la fin de la séance :
//   D = lignes cochées, par rang { rang: [kg, reps] } : elles seules sont figées, les autres suivent la charge du jour ;
//   E = lignes changées à la main (null = retirée), pour la charge et ; off = cachée aujourd'hui ; back = remise par ⋯
// Profil : xRamp (allumée), xRampN (0 auto, 1 à 3), xRampQui ("un" le premier exercice, "gros" tous les gros), xRampVide, xRampK (listes gardées
// par exercice, { t: charge du jour où elle a été faite, L: [[kg, reps]] }, seulement si on touche « Garder pour les prochaines fois »), xRampVu (la bulle a été lue).
// L'app iPhone appelle MTX par le pont et dessine seulement (mobile/src/screens/seance/montee.tsx).
const mtN = () => { const n = +profile().xRampN; return [1, 2, 3].includes(n) ? n : 0; };
const mtShow = kg => (svLb() ? uWShow(kg) : kg), mtKg = x => (svLb() ? uWIn(x) : x);
const mtNum = kg => (svLb() ? uWNum(kg) : UNI.num(kg));
const mtCalc = (top, eq, bar, step) => MTE.ramp({ top: mtShow(top), eq, bar: bar == null ? 0 : mtShow(bar), step: mtShow(step), n: mtN(), empty: profile().xRampVide === true, lb: svLb() }).map(x => [mtKg(x.w), x.r]);
const mtRu = e => (e && e.ru && e.ru.id === e.id ? e.ru : {}); // exercice remplacé : l'ancienne montée ne suit pas
// la barre qui sert à la montée et aux séries d'échauffement (W), en kg. Le catalogue ne dit pas toujours laquelle (barOf rend null) : c'est la barre
// droite. Barres spéciales et disque tenu en main : null, poids de la barre inconnu, aucun disque annoncé.
const MT_SPEC = /\b(trap|t|long) bar\b|landmine|jammer|safety|multiprise|cambree|viking|poids du corps|disque|plate mover|sissy/;
function mtBarKg(id) {
  const k = barOf(id); if (k) return barKg(k); if (svEqOf(id) !== "barre") return null;
  const x = getEx(id) || {}, t = exNorm(`${String(id).replace(/_/g, " ")} ${exNomCalc(x)} ${x.name || ""}`); return MT_SPEC.test(t) ? null : barKg(/\bez\b/.test(t) ? "ez" : "barre");
}
const mtBarSup = id => !barOf(id); // barre supposée (20 kg par défaut) : si la charge du jour ne la dépasse pas, c'est une barre plus légère, on l'ignore
const mtVis = e => fsVis(e) && !e.done;

// l'exercice peut-il avoir une montée ? En séance, avec une charge, avant la première série de travail, sans échauffement (W) déjà prévu
function mtBase(w, i, xr) {
  const e = w && w.ex[i]; if (!xpOn("xRamp") || !e || !w.live || w.past || w.ten || svEdit() || !mtVis(e) || mtOf(e.id) !== "wr" || (e.sets || []).length) return null;
  if (e.ss && w.ex.filter(x => x.ss === e.ss && mtVis(x)).length > 1) return null; // superset : pas de panneau dans les tours
  const { X, rows } = xr || (() => { const x = svEx(w, i); return { X: x, rows: svRowsOf(x) }; })(); if (X.eq === "corps" || rows.some(r => r.kind === "w")) return null;
  const r = rows[0], top = r && r.vals.w; return top > 0 ? { e, X: X.barSup && top <= X.wb ? Object.assign({}, X, { wb: null }) : X, top } : null;
}
// « Tous les gros » : ceux dont le repos est long (restClass), et tous les grands mouvements chargés, d'après leur nom de catalogue. Liste propre à la
// montée : les repos ne bougent pas. Liste complète des noms : docs/domaines/muscu.md § 51.
const MT_OUI = /^(souleve de terre|squat|front squat|hack squat|v squat|presse a cuisses|hip thrust|good morning|developpe|chest press|floor press|spoto press|push press|rowing (penche|barre|yates|pendlay|seal|t bar|poitrine|sur banc|assis|kroc|deux)|tirage (vertical|horizontal)|fentes? (barre|avant|arriere|bulgare|marchees)|split squat|epaule|arrache|jete|thruster|glute drive|rowing (machine iso|haut))/;
const MT_NON = /saute|goblet|cosaque|pistol|une jambe|sur une|unilat|un bras|une main|alterne|landmine|bosu|trx|rebond|chaise|disques? tenu|deplacement|rapide|kettlebell|sac leste|arriere d epaule|corde|a genoux|anti gravite|prise serree puis|viking|\bjm\b|elastique couche|vers le cou|equilibre/;
function mtGros(id) {
  if (restClass(id) === "gros") return true; const eq = svEqOf(id), n = exNorm((getEx(id) || {}).name); if (/^(souleve de terre (trap bar|barre epaisse)|rowing t bar landmine|developpe log)/.test(n)) return true;
  return (["barre", "machine", "halteres"].includes(eq) || (eq === "poulie" && /^(tirage|rowing|developpe)/.test(n))) && MT_OUI.test(n) && !MT_NON.test(n);
}
// proposée d'elle-même : le premier exercice avec une charge (même déjà fait : elle ne saute pas au suivant), ou tous les gros
function mtPick(w, i) {
  if (profile().xRampQui === "gros") return mtGros(w.ex[i].id);
  return w.ex.findIndex(e => fsVis(e) && mtOf(e.id) === "wr" && svEqOf(e.id) !== "corps") === i;
}
// commencée (une ligne cochée) ou remise par ⋯ : elle reste avec son exercice, même s'il est déplacé (« Faire plus tard »)
const mtMine = R => !!R.back || Object.keys(R.D || {}).length > 0;
const mtNear = (t, top) => t > 0 && Math.abs(top - t) <= t * 0.1 + 1e-6; // une liste faite pour 80 kg sert de 72 à 88 kg
const mtSous = (x, top) => !!x && x[0] > 0 && x[0] < top - 1e-6;
// la liste gardée, si elle va avec la charge du jour (sinon le calcul ; elle n'est pas effacée)
function mtGard(b) { const K = (profile().xRampK || {})[b.e.id]; return K && Array.isArray(K.L) && mtNear(K.t, b.top) && K.L.some(x => mtSous(x, b.top)) ? K.L : null; }
const mtApp = b => mtCalc(b.top, b.X.eq, b.X.wb, b.X.step);
// les lignes du jour : { w (kg), r, on, j (rang) } ; une ligne pas faite est toujours sous la charge du jour
function mtList(b) {
  const R = mtRu(b.e), D = R.D || {}, E = mtNear(R.et, b.top) ? R.E || {} : {}, B = mtGard(b) || mtApp(b), n = Math.max(B.length, ...Object.keys(D).concat(Object.keys(E)).map(j => +j + 1)), out = []; let haut = 0;
  for (let j = 0; j < n; j++) {
    if (D[j]) { out.push({ w: D[j][0], r: D[j][1], on: true, j }); haut = Math.max(haut, D[j][0]); }
    else if (j in E && !E[j]) continue; // null : retirée ; 0 : cachée par une ligne cochée qu'on a changée
    else if (mtSous(E[j], b.top)) out.push({ w: E[j][0], r: E[j][1], on: false, j }); // changée à la main ; trop lourde pour la charge du jour : le calcul
    else if (mtSous(B[j], b.top) && B[j][0] > haut + 1e-6) out.push({ w: B[j][0], r: B[j][1], on: false, j }); // plus légère que ce qui est fait : inutile
  }
  const fait = out.filter(x => x.on).map(x => x.w); // toujours de la plus légère à la plus lourde, jamais deux fois la même
  return out.filter(x => x.on || !fait.some(w => Math.abs(w - x.w) < 1e-6)).sort((a, b) => a.w - b.w).filter((x, k, A) => x.on || !k || x.w > A[k - 1].w + 1e-6);
}
// « un dans chaque main » : seulement si le nom dit « haltères », au pluriel
const mtDeux = id => { const n = exNorm((getEx(id) || {}).name); return /halteres/.test(n) && !/un bras|une main|unilat/.test(n); };
const MT_DESS = { 45: 20, 35: 15, 25: 10, 10: 5, 5: 2.5, 2.5: 1.25 }; // disques en livres : la taille du disque en kilos le plus proche
function mtLine(b, { w: kg, r, on }) {
  const bar = b.X.wb, v = mtShow(kg), o = { w: kg, v, n: mtNum(kg), t: svWTxt(kg), r, on, out: null, side: "" };
  if (b.X.eq === "halteres") o.side = mtDeux(b.e.id) ? "un dans chaque main" : "";
  else if (bar > 0) { // une charge que les disques ne font pas juste : rien de dessiné, rien d'annoncé
    const B = mtShow(bar), P = svLb() ? UNI.plates(v, B) : platesFor(v, B); if (P && !(P.rest > 1e-6)) { o.out = svLb() ? P.out.map(x => MT_DESS[x] || 1.25) : P.out; o.side = P.out.length ? `${UNI.num(P.per)} par côté` : "barre vide"; } }
  return o;
}
const mtTxt = L => `${L.map(x => mtNum(x.w)).join(" · ")} ${svLb() ? "lb" : "kg"}`;
const mtPuis = L => { const n = L.map(x => mtNum(x.w)), z = n.pop(); return `${n.length ? `${n.join(", ")} puis ` : ""}${z} ${svLb() ? "lb" : "kg"}`; };
// ce que montrent les deux applis pour un exercice (null : rien)
function mtEx(w, i, xr) {
  const b = mtBase(w, i, xr); if (!b) return null; const R = mtRu(b.e); if (R.off || (!mtMine(R) && !mtPick(w, i))) return null;
  const L = mtList(b), top = svWTxt(b.top), eq = b.X.eq, B = b.X.wb > 0 ? mtShow(b.X.wb) : 0, st = eq === "halteres" ? (svLb() ? 5 : 2) : mtShow(b.X.step);
  if (!L.length) return { none: `${top}, ${B ? "c'est presque la barre vide" : "c'est léger"}. Commence directement.` };
  // chaque ligne a ses bornes : un cran après la précédente, un cran avant la suivante. Elle garde ainsi son rang, et « modifier » change toujours la bonne
  const lo = B || st, hi = mt2(mtShow(b.top) - st), N = L.map(x => mtLine(b, x)); N.forEach((x, k) => { x.lo = k ? Math.max(lo, mt2(N[k - 1].v + st)) : lo; const h = x.on ? 999 : hi; /* déjà faite : la charge du jour ne la borne pas */ x.hi = k < N.length - 1 ? Math.min(h, mt2(N[k + 1].v - st)) : h; });
  return { open: !!R.open, vu: profile().xRampVu === true, top, txt: L.map(x => mtNum(x.w)).join(" · "), u: svLb() ? "lb" : "kg", kept: !!mtGard(b), st, lo, hi, // un cran avant la charge du jour
    say: mtSay(L.length, top), L: N };
}
const mt2 = v => Math.round(v * 100) / 100, mtBorne = (x, v) => (x.lo > x.hi ? x.v : Math.min(x.hi, Math.max(x.lo, v))); // pas de place entre ses voisines : elle ne bouge pas
const mtSay = (n, top) => (n === 1 ? `Une série légère pour préparer tes muscles avant ${top}. Elle ne compte pas dans ton volume.` : `${["", "", "Deux", "Trois", "Quatre"][n] || "Quelques"} séries légères pour préparer tes muscles avant ${top}. Elles ne comptent pas dans ton volume.`);
// première ligne du menu ⋯ : la remettre après l'avoir cachée, ou en mettre une sur un autre exercice
function mtMenu(w, i) {
  const b = mtBase(w, i); if (!b) return null; const R = mtRu(b.e), off = !!R.off; if (!off && (mtMine(R) || mtPick(w, i))) return null;
  const l0 = mtList(b), L = l0.length ? l0 : off ? mtApp(b).map(x => ({ w: x[0] })) : []; return L.length ? { t: off ? "Remettre la montée" : "Ajouter une montée", s: mtPuis(L) } : null;
}

// ---------- ce qu'on peut faire (les deux applis) ----------
let mtX = null; // « Annuler » de l'app iPhone
const mtUp = (i, f) => updW(o => { const e = o.ex[i]; if (e) { e.ru = Object.assign({ id: e.id }, mtRu(e)); f(e.ru, e); } });
const mtBackTo = (i, ru0) => updW(o => { const e = o.ex[i]; if (!e) return; if (ru0) e.ru = ru0; else delete e.ru; });
const mtOld = i => { const e = (liveWorkout() || { ex: [] }).ex[i]; return e && e.ru ? clone(e.ru) : null; };
// changer la ligne affichée n° k : f(R, ligne, exercice). « main » : changée à la main, gardée tant que la charge du jour reste proche
// (une ligne peut en cacher d'autres : si on la change ou la retire, elles restent cachées, « 0 », au lieu de réapparaître sous le doigt ; plus rien de coché : elles reviennent)
function mtFix(i, k, main, f) {
  const w = liveWorkout(), b = mtBase(w, i), V = b ? mtList(b) : [], l = V[k]; if (!l) return false;
  mtUp(i, (R, e) => { R.D = R.D || {}; if (main) { if (!mtNear(R.et, b.top)) R.E = {}; R.E = R.E || {}; R.et = b.top; const B = mtGard(b) || mtApp(b); for (let j = 0; j < Math.max(B.length, ...Object.keys(R.E).map(z => +z + 1)); j++) if (!R.D[j] && !V.some(y => y.j === j) && R.E[j] !== null && (mtSous(R.E[j], b.top) || mtSous(B[j], b.top))) R.E[j] = 0; } f(R, l, e, b); }); return true;
}
const MTX = {
  ex(w, i) { return mtEx(w, i); },
  menu(i) { const w = liveWorkout(); return w ? mtMenu(w, i) : null; },
  open(i) { if (profile().xRampVu !== true) setProfileKeys({ xRampVu: true }); mtUp(i, R => { R.open = true; }); render(); return true; },
  fold(i) { mtUp(i, R => { R.open = false; }); render(); return true; },
  // rend « true » quand la ligne vient d'être cochée : le petit repos peut partir
  tick(i, k) { let on = false; const ok = mtFix(i, k, false, (R, l) => { if (l.on) { delete R.D[l.j]; if (!Object.keys(R.D).length && R.E) Object.keys(R.E).forEach(j => { if (R.E[j] === 0) delete R.E[j]; }); } else { R.D[l.j] = [l.w, l.r]; on = true; } }); if (ok && on && typeof wResume === "function") wResume(); render(); return on; },
  // charge dans l'unité affichée ; pour aujourd'hui seulement
  set(i, k, v, r) { const w = liveWorkout(), V = w && mtEx(w, i), ok = !!V && !V.none && mtFix(i, k, true, (R, l) => { const L = V.L[k], n = +v > 0 ? mtBorne(L, +v) : L.v, kg = +v === L.v || n === L.v ? l.w : mtKg(n), x = [kg > 0 ? kg : l.w, Math.max(1, Math.min(30, Math.round(+r) || 1))]; if (l.on) R.D[l.j] = x; else R.E[l.j] = x; }); render(); return ok; },
  // la liste retient la charge du jour où elle est gardée ; les lignes cochées suivent leur nouveau rang
  keep(i) {
    const w = liveWorkout(), b = mtBase(w, i); if (!b) return false; const V = mtList(b), L = V.filter(x => mtSous([x.w], b.top)), old = profile().xRampK || null, ru0 = mtOld(i); if (!L.length) return false;
    mtX = () => { setProfileKeys({ xRampK: old }); mtBackTo(i, ru0); }; setProfileKeys({ xRampK: Object.assign({}, old || {}, { [b.e.id]: { t: b.top, L: L.map(x => [x.w, x.r]) } }) });
    mtUp(i, R => { R.D = {}; delete R.E; delete R.et; L.concat(V.filter(x => !L.includes(x))).forEach((x, k) => { if (x.on) R.D[k] = [x.w, x.r]; }); }); render(); return true;
  },
  // oublier la liste gardée et reprendre le calcul de l'appli
  calc(i) { const w = liveWorkout(), e = w && w.ex[i]; if (!e) return false; const old = profile().xRampK || {}, ru0 = mtOld(i), K = Object.assign({}, old); delete K[e.id]; mtX = () => { setProfileKeys({ xRampK: old }); mtBackTo(i, ru0); }; setProfileKeys({ xRampK: K }); mtUp(i, R => { delete R.E; delete R.et; }); render(); return true; },
  rm(i, k) { const ru0 = mtOld(i), ok = mtFix(i, k, true, (R, l, e, b) => { Object.keys(R.E).forEach(j => { if (R.E[j] === 0) R.E[j] = null; }); R.E[l.j] = null; delete R.D[l.j]; if (!mtList(Object.assign({}, b, { e })).length) R.off = true; }); mtX = () => mtBackTo(i, ru0); render(); return ok; },
  hide(i) { const ru0 = mtOld(i); mtX = () => mtBackTo(i, ru0); mtUp(i, R => { R.off = true; R.open = false; }); render(); return true; },
  back(i) { const b = mtBase(liveWorkout(), i), vide = !!b && !mtList(b).length; mtUp(i, R => { delete R.off; if (vide) { delete R.E; delete R.et; } R.back = true; R.open = true; }); if (profile().xRampVu !== true) setProfileKeys({ xRampVu: true }); render(); return true; },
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
    <div class="pdset xme"><b class="grow">Charge</b>${st("w", -1, x.v <= x.lo, "Moins lourd")}<span>${esc(x.t)}</span>${st("w", 1, x.v + R.st > x.hi + 1e-6, "Plus lourd")}</div><div class="pdset xme"><b class="grow">Reps</b>${st("r", -1, x.r <= 1, "Moins de reps")}<span>${x.r}</span>${st("r", 1, x.r >= 30, "Plus de reps")}</div>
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
  mtTick: el => { const i = +el.dataset.i, e = (liveWorkout() || { ex: [] }).ex[i]; if (e && MTX.tick(i, +el.dataset.r)) { if (typeof sndSetDone === "function") sndSetDone(); /* même son et même vibration qu'une série */ restOnCheck(e.id, true); } },
  mtEdit: el => { S.mtI = +el.dataset.i; S.mtK = +el.dataset.r; if (svSt().focus) svClose(); openSheet(mtEditSheet); },
  mtStep: el => { const R = mtCur(), x = R && R.L && R.L[S.mtK], d = +el.dataset.v; if (!x) return; const v = el.dataset.f === "w" ? mtBorne(x, mt2(x.v + d * R.st)) : x.v; MTX.set(S.mtI, S.mtK, v, el.dataset.f === "r" ? x.r + d : x.r); renderSheet(); },
  mtKeep: () => { closeSheet(); if (MTX.keep(S.mtI)) mtMsg("Gardé pour les prochaines fois"); },
  mtCalcul: () => { closeSheet(); if (MTX.calc(S.mtI)) mtMsg("Calcul de l'appli remis"); },
  mtRm: () => { closeSheet(); if (MTX.rm(S.mtI, S.mtK)) mtMsg("Série de montée retirée"); },
  mtBack: el => { closeSheet(); MTX.back(+el.dataset.i); },
  mtEss: el => { S.mtE = Math.max(5, Math.min(svLb() ? 700 : 300, mtEssV() + +el.dataset.v * (svLb() ? 5 : 2.5))); render(); }
});

// ---------- Réglages › Séance › Mode expert ----------
const mtEssV = () => S.mtE || (svLb() ? 185 : 82.5); // charge d'essai, dans l'unité affichée
const mtEssai = v => { const B = barKg("barre") || (svLb() ? mtKg(45) : 20), top = mtKg(v), b = { e: { id: "" }, top, X: { eq: "barre", wb: B, step: svLb() ? mtKg(5) : 2.5 } }; return { top, b, L: mtApp(b).map(([w, r]) => ({ w, r, on: false })) }; };
const mtRow = dup => ({ id: "montee", ic: "steps", l: "Montée en charge", dup, on: xpOn("xRamp"), kw: "échauffement séries légères barre vide", page: "montee", set: v => rgSave(v ? "la montée en charge est proposée" : "la montée en charge n'est plus proposée", { xRamp: v }) });
XP_MORE.push({ row: mtRow, sec: () => { const on = xpOn("xRamp"), n = mtN(), q = profile().xRampQui === "gros" ? "gros" : "un", E = mtEssai(svLb() ? 185 : 82.5); return { h: "Avant le gros exercice", r: [mtRow(), ...(on ? [
  { id: "monteen", ic: "list", l: "Nombre de séries", v: n ? String(n) : "Auto", seg: true, opts: [["0", "Auto"], ["1", "1"], ["2", "2"], ["3", "3"]], cur: String(n), set: v => rgSave(+v ? `${v} série${+v > 1 ? "s" : ""} de montée` : "nombre de séries automatique", { xRampN: +v }) },
  { id: "monteequi", ic: "halt", l: "Quels exercices", v: q === "gros" ? "Tous les gros" : "Le premier", seg: true, opts: [["un", "Le premier"], ["gros", "Tous les gros"]], cur: q, set: v => rgSave(v === "gros" ? "avant tous les gros exercices" : "avant le premier exercice", { xRampQui: v }) },
  { id: "monteevide", ic: "minus", l: "Commencer barre vide", on: profile().xRampVide === true, set: v => rgSave(v ? "commencer barre vide" : "ne pas commencer barre vide", { xRampVide: v }) }] : [])],
  f: on ? `<span>Avec ${svWTxt(E.top)}</span> : <b>${mtTxt(E.L)}</b>` : "Des séries légères, pas comptées." }; } });
RG_PAGES.montee = { t: "Montée en charge", up: "expert", s: () => (xpAll() ? [{ r: [{ id: "monteenote", l: "Proposer la montée en charge", dup: true, on: xpOn("xRamp"), set: v => mtRow().set(v) }] }] : []), html: s => { const v = mtEssV(), E = mtEssai(v);
  return `<div class="xrlook"><p class="xrq">Essaie avec ta charge, tu vois tout de suite.</p><div class="xmp xmc"><b class="grow">Ma charge</b><button data-act="mtEss" data-v="-1" aria-label="Moins lourd">−</button><span>${esc(svWTxt(E.top))}</span><button data-act="mtEss" data-v="1" aria-label="Plus lourd">+</button></div>
    <div class="xmp"><div class="xmh"><b>Ce que l'appli propose</b><span class="xmf">pas comptée</span></div>${E.L.length ? mtRows({ L: E.L.map(x => mtLine(E.b, x)) }) : `<p class="xmz">Pas besoin de montée.</p>`}</div>
    <p class="xrq">${E.L.some(x => x.r === 3) ? "Environ la moitié de ta charge, puis les trois quarts, puis 85 %." : E.L.some(x => x.r === 5) ? "Environ la moitié de ta charge, puis les trois quarts." : "Environ la moitié de ta charge."} Toujours avec des disques qui existent.</p></div>${s}<button class="xmgo" data-act="rglBack">C'est bon</button>`; } };
