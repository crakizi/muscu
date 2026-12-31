// ===================== MODE EXPERT (lot 6, 31/12/2026, cahier privé « la séance et les réglages ») =====================
// Éteint au départ : pour les autres, rien ne change. Allumé (Réglages › Séance), ses réglages s'ouvrent dessous, tous éteints : rien de coché
// d'avance. Les éteindre ne perd rien. Un interrupteur n'existe que si sa fonction marche : tempo, pourcentage du maximum et points de force
// attendent un choix de Vuthy (docs/questions-ouvertes.md). Données : le profil, champs ajoutés seulement (expert, xRir ; la montée : monteevue.js).
// EFFORT EN COULEUR : une pastille à droite de la série. Vide = le but ; pleine = ce qui est noté. On la touche, jamais demandée toute seule.
// Le ✓ ne note rien à la place de la personne. Couleurs : look-seance.json (effort0 à effort4), nulle part ailleurs.
// Jumeau iPhone : mobile/src/screens/seance/effort.tsx ; règle du but : SVR.rirGoal (seancerows.js, seance-rows.ts).
const xpAll = () => profile().expert === true;
const xpOn = k => xpAll() && profile()[k] === true; // lu aussi par progAdv (progs.js) : « Effort par série » vaut pour tous les programmes
const XR = [["Aucune", "Tu as tout donné", "aucune"], ["Une de plus", "Très dur", "une"], ["Deux de plus", "Dur, mais propre", "deux"], ["Trois de plus", "Tu en gardes", "trois"], ["Quatre ou plus", "Facile", "plus"]];
const xrTxt = v => (v >= 4 ? "4+" : String(v)), xrC = v => Math.max(0, Math.min(4, Math.round(v)));
// la pastille se montre-t-elle ? (séance en cours seulement ; « juste aujourd'hui », puis le programme, puis le mode expert : progRirOff)
const xrShow = mt => !svEdit() && !progRirOff() && mt !== "time" && mt !== "dist";

// ---------- dans la séance ----------
function xrPill(i, rows, k) {
  const r = rows[k]; if (r.kind === "w") return `<span class="svxr"></span>`;
  const full = r.rir != null, g = full || r.logged ? null : SVR.rirGoal(rows, k, isDeload()), v = full ? xrC(r.rir) : g;
  const say = full ? `Reps en réserve : ${v === 4 ? "4 ou plus" : v}. Changer` : g != null ? `Reps en réserve, le but : ${g}. Noter` : "Reps en réserve : pas noté. Noter";
  return `<button class="svxr" data-act="xrAsk" data-i="${i}" data-r="${k}" aria-label="${say}"><span class="xrp${v != null ? ` e${v}` : ""}${full ? " on" : ""}">${v != null ? xrTxt(v) : "?"}</span></button>`;
}
const xrList = () => `<div class="xrl">${XR.map(([a, b], v) => `<div class="xrli"><span class="xrp on e${v}">${xrTxt(v)}</span><span class="grow"><b>${a}</b><span>${b}</span></span></div>`).join("")}</div>`;
const XR_Q = "Après une série, demande-toi : combien j'aurais encore pu en faire ?", XR_T = "Pour prendre du muscle, vise souvent 1 à 3.";
function xrSheet() {
  const x = S.xr, w = liveWorkout(); if (!x || !w || !w.ex[x.i]) return ""; const r = svRows(x.i)[x.k]; if (!r) return "";
  const mt = mtOf(w.ex[x.i].id), cur = r.rir != null ? xrC(r.rir) : null;
  return `<div class="pdm pdlow" data-u="muscu"><h2>Il t'en restait combien ?</h2><p><span>${esc(SVR.kindSay(r))}</span>${r.vals.r != null ? `<span class="xrs">${esc(svFmt(r.vals, mt))}</span>` : ""}</p>
    <div class="xrb" role="radiogroup" aria-label="Reps en réserve">${XR.map(([, , t], v) => `<button role="radio" aria-checked="${cur === v}" class="${cur === v ? "sel" : ""}" data-act="xrSet" data-v="${v}" aria-label="${v === 4 ? "4 ou plus" : v} répétitions en réserve"><span class="xrp on e${v}">${xrTxt(v)}</span><b>${t}</b></button>`).join("")}</div>
    <button class="pdlink" data-act="xrInfo">C'est quoi, les reps en réserve ?</button></div>`;
}
const xrInfoSheet = () => `<div class="pdm pdlow" data-u="muscu"><h2>Reps en réserve</h2><p>${XR_Q}</p>${xrList()}<p class="xrt">${XR_T}</p><button class="pdgo" data-act="${S.xr ? "xrBack" : "closeSheet"}">Compris</button></div>`;
Object.assign(ACT, {
  xrAsk: el => { if (svSt().focus) svClose(); S.xr = { i: +el.dataset.i, k: +el.dataset.r }; openSheet(xrSheet); },
  xrInfo: () => openSheet(xrInfoSheet), xrBack: () => openSheet(xrSheet),
  // retoucher sa réponse l'enlève
  xrSet: el => { const x = S.xr, rows = x ? svRows(x.i) : [], r = x && rows[x.k]; S.xr = null; closeSheet(); if (!r) return; const n = +el.dataset.v, v = r.rir != null && xrC(r.rir) === n ? null : n;
    if (r.logged) svUp(o => { const s = o.ex[x.i] && o.ex[x.i].sets[r.idx]; if (s) s.rir = v; }); else svPend(x.i, SVR.typePending(rows, x.k, "rir", v)); render(); }
});

// ---------- Réglages › Séance : le mode expert, l'essentiel juste en dessous, puis la page complète ----------
const XP_MORE = []; // lignes des autres fonctions : { in: "serie" | "avant", ess, row() } (monteevue.js)
const xpRow = dup => ({ id: "expert", ic: "chart", l: "Mode expert", dup, on: xpAll(), kw: "rir rpe reps en réserve effort montée en charge échauffement avancé", info: "Pour ceux qui veulent régler plus. Éteint, rien ne change dans ta séance. Allumé, tu choisis ce que tu veux voir.", set: v => rgSave(v ? "mode expert allumé" : "mode expert éteint", { expert: v }) });
const xrRow = dup => ({ id: "effort", ic: "goal", l: "Effort par série (RIR)", dup, on: xpOn("xRir"), kw: "rpe reps en réserve difficulté", page: "effort", set: v => rgSave(v ? "tu notes tes reps en réserve" : "tu ne notes plus tes reps en réserve", { xRir: v }) });
{ const s0 = RG_PAGES.seance.s; RG_PAGES.seance.s = () => [{ h: "Mode expert", r: [xpRow(), ...(xpAll() ? [xrRow(true), ...XP_MORE.map(x => x.row(true)), { id: "toutexpert", ic: "list", l: "Tous les réglages expert", to: "expert", dup: true }] : [])] }, ...s0()]; } // tout en haut, comme sur la maquette
RG_PAGES.expert = { t: "Mode expert", up: "seance", s: () => [{ r: [xpRow(true)], f: "Rien ne change si c'est éteint." }, ...(xpAll() ? [{ h: "Pendant la série", r: [xrRow()] }, ...XP_MORE.map(x => x.sec())] : [])] };
RG_PAGES.effort = { t: "Reps en réserve", up: "expert", s: () => (xpAll() ? [{ r: [{ id: "effortnote", l: "Noter mes reps en réserve", dup: true, on: xpOn("xRir"), set: v => xrRow().set(v) }] }] : []), html: s => `<div class="xrlook"><p class="xrq">${XR_Q}</p>${xrList()}<p class="xrt">${XR_T}</p></div>${s}` };
