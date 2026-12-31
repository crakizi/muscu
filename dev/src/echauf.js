// ===================== L'ÉCHAUFFEMENT (lot 5 du cahier « la séance et les réglages », 31/12/2026) =====================
// Une ligne en haut de la séance, « Échauffement, 5 min » : Voir (la liste), une croix (caché aujourd'hui). « Lancer » : un mouvement à la fois.
// Elle remplace la case « Échauffement fait ». Les 8 mouvements à la poulie de l'ancienne case sont dans « Ajouter », onglet Poulie.
// Rien n'est écrit dans les exercices de la séance : ni volume, ni record. Ce qu'on AJOUTE reste (document « echauf ») ; le reste ne vaut qu'aujourd'hui.
// Dans la séance en cours : w.wu = { L: [ids du jour], nw: [les nouveaux], was: [la liste d'avant], x: caché, min: durée faite }. Retiré à la fin.
// w.warmDone (déjà là avant) : échauffement fait. Profil : wuOff, wuDur, wuMix, wuManu.
// Moteur commun : l'appli iPhone / Android appelle WUX (mobile/src/data/bridge.ts) et dessine ses propres écrans.
const WU = { dur: 5, durs: [3, 5, 8, 10], max: 8 };
// [exercice, durée (s) ou 0, reps ou 0, côté, zones, famille] ; le geste, la photo et le nom viennent du catalogue
const WU_POOL = [
  ["f_Arm_Circles", 30, 0, "", ["epaules", "pecs", "dos", "bras"], "cercle"],
  ["f_External_Rotation_with_Cable", 0, 12, "bras", ["epaules", "pecs"], "rotation"],
  ["f_External_Rotation_with_Band", 0, 12, "bras", ["epaules", "pecs"], "rotation"],
  ["f_Band_Pull_Apart", 0, 15, "", ["epaules", "pecs", "dos"], "elastique"],
  ["f_Dynamic_Chest_Stretch", 30, 0, "", ["pecs"], "pecs"],
  ["f_Pushups", 0, 8, "", ["pecs", "bras"], "pompes"],
  ["f_Scapular_Pull-Up", 0, 8, "", ["dos"], "traction"],
  ["f_Dynamic_Back_Stretch", 30, 0, "", ["dos"], "dos"],
  ["f_Cat_Stretch", 0, 8, "", ["dos", "tronc", "jambes", "pecs"], "chat"],
  ["f_Elbow_Circles", 30, 0, "", ["bras"], "cercle2"],
  ["f_Wrist_Circles", 30, 0, "", ["bras"], "poignet"],
  ["f_Internal_Rotation_with_Band", 0, 12, "bras", ["epaules"], "rotation2"],
  ["f_Round_The_World_Shoulder_Stretch", 30, 0, "", ["epaules"], "tour"],
  ["f_Knee_Circles", 30, 0, "", ["jambes"], "cercle"],
  ["f_Standing_Hip_Circles", 0, 8, "jambe", ["jambes"], "hanche"],
  ["f_Bodyweight_Squat", 0, 10, "", ["jambes"], "squat"],
  ["f_Butt_Lift_Bridge", 0, 12, "", ["jambes", "tronc"], "pont"],
  ["f_Worlds_Greatest_Stretch", 0, 4, "jambe", ["jambes", "tronc"], "fente"],
  ["f_Front_Leg_Raises", 0, 10, "jambe", ["jambes"], "balance"],
  ["f_Side_Leg_Raises", 0, 10, "jambe", ["jambes"], "balance"],
  ["f_Bodyweight_Walking_Lunge", 0, 8, "jambe", ["jambes"], "fente"],
  ["f_Ankle_Circles", 30, 0, "", ["jambes"], "cheville"],
  ["f_Hip_Circles_prone", 0, 8, "jambe", ["jambes"], "hanche"],
  ["f_Dead_Bug", 0, 8, "", ["tronc"], "gainage"],
  ["f_Inchworm", 0, 6, "", ["tronc", "jambes", "epaules"], "chenille"],
  ["f_Groiners", 0, 8, "", ["jambes", "tronc"], "grimpeur"]
].map(x => ({ id: x[0], t: x[1], r: x[2], s: x[3], z: x[4], f: x[5] }));
const WU_CARDIO = [["f_Rope_Jumping", 60], ["f_Fast_Skipping", 30], ["f_Bicycling_Stationary", 180], ["f_Jogging_Treadmill", 180], ["f_Elliptical_Trainer", 180]].map(x => ({ id: x[0], t: x[1], r: 0, s: "", z: [], f: "cardio" }));
// l'échauffement à la poulie de l'ancienne case : 8 reps légères, un bras à la fois (WARMUP_UPPER, data.js) ; pas de photo
const wuCableN = k => String(WARMUP_UPPER[k][0]).split(" – ")[0].split(" (")[0];
const WU_CABLE = WARMUP_UPPER.map((_, k) => ({ id: "wuc" + k, t: 0, r: 8, s: "bras", z: [], f: "poulie", cable: true }));
const WU_ALL = {}; [WU_POOL, WU_CARDIO, WU_CABLE].forEach(L => L.forEach(x => { WU_ALL[x.id] = x; }));
const WU_ZONE = { Pectoraux: "pecs", Biceps: "bras", Triceps: "bras", "Avant-bras": "bras", Abdos: "tronc", Lombaires: "tronc", Quadriceps: "jambes", Ischios: "jambes", Fessiers: "jambes", Adducteurs: "jambes", Mollets: "jambes", Trapèzes: "dos" };
const wuZoneOf = m => { const g = (MUSCLES[m] || [])[1] || ""; return WU_ZONE[g] || (/^Épaules/.test(g) ? "epaules" : /^Dos/.test(g) ? "dos" : /oiffe/.test(g) ? "epaules" : ""); };

// un mouvement ajouté qui n'est pas dans les listes : le catalogue, léger (30 s, ou 8 reps)
function wuIt(id) { if (WU_ALL[id]) return WU_ALL[id]; const mt = mtOf(id), x = getEx(id), cardio = x.kind === "cardio"; return { id, t: mt === "time" ? (cardio ? 60 : 30) : mt === "dist" ? 180 : 0, r: mt === "time" || mt === "dist" ? 0 : 8, s: "", z: [...new Set((x.prim || []).map(wuZoneOf).filter(Boolean))], f: "autre" }; }
const wuOk = id => !!WU_ALL[id] ? /^wuc/.test(id) ? !!WARMUP_UPPER[+id.slice(3)] : !!EX[id] : !!EX[id] || (!!customEx()[id] && !customEx()[id].deleted);
const wuName = id => (/^wuc/.test(id) ? wuCableN(+id.slice(3)) : pdName(id));
const wuDose = x => (x.t ? (x.t >= 120 ? `${Math.round(x.t / 60)} min` : `${x.t} s`) : x.s ? `${x.r} par ${x.s}` : `${x.r} reps`);
// temps d'un mouvement : l'effort, plus la mise en place
const wuSec = x => (x.t ? x.t + 10 : x.r * 4 * (x.s ? 2 : 1) + 15);
const wuSum = L => L.reduce((s, id) => s + wuSec(wuIt(id)), 0);
const wuMin = L => Math.max(1, Math.round(wuSum(L) / 60));
const wuDur = () => (WU.durs.includes(+profile().wuDur) ? +profile().wuDur : WU.dur);
const wuOn = () => !profile().wuOff;

// ---------- choisir : les muscles de la séance, ce qu'il y a dans le lieu du jour ----------
const wuMine = () => { const d = Store.get("echauf", {}) || {}; return (Array.isArray(d.mine) ? d.mine : []).filter(id => typeof id === "string" && wuOk(id)); };
function wuMineSet(L) { Store.set("echauf", Object.assign(clone(Store.get("echauf", {}) || {}), { mine: [...new Set(L)] })); }
function wuZones(w) { const out = []; (w ? w.ex : []).filter(e => fsVis(e)).slice(0, 6).forEach(e => (getEx(e.id).prim || []).forEach(m => { const z = wuZoneOf(m); if (z && !out.includes(z)) out.push(z); })); return out.length ? out : ["epaules", "dos", "jambes", "tronc"]; }
const wuHash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973; };
const wuFree = (() => { let k = "", C = null; return id => { const l = lieuDuJour(), q = l + "|" + JSON.stringify(Store.get("salle", {}) || {}).length; if (q !== k) { k = q; C = salleCtx(l); } return exFaisable(id, null, C); }; })();
// du plus utile au moins utile pour ces muscles ; turn : fait tourner (« Changer les mouvements », « Changer un peu »)
function wuRank(Z, turn) {
  return WU_POOL.map((x, k) => { const s = Z.reduce((t, z, i) => t + (x.z.includes(z) ? (i === 0 ? 3 : i === 1 ? 2 : 1) : 0), 0) / Math.sqrt(x.z.length); return { x, s: s ? s + (turn ? wuHash(turn + x.id + turn) * 4 : 0) - k * 0.001 : 0 }; })
    .filter(q => q.s > 0 && EX[q.x.id] && wuFree(q.x.id)).sort((a, b) => b.s - a.s).map(q => q.x);
}
function wuPick(w) {
  const Z = wuZones(w), goal = wuDur() * 60, mine = wuMine(), n = profile().wuMix ? workouts().filter(x => !x.live && wSes(x) === wSes(w)).length : 0, L = [], fam = new Set(), seen = new Set(), max = Math.max(WU.max, Math.ceil(wuDur() * 1.3)); let t = wuSum(mine);
  const R = wuRank(Z, n ? "t" + n : "");
  for (const z of [...Z, null, 0]) for (const x of R) { // un mouvement par zone d'abord, puis ce qui complète, puis (échauffement long) un deuxième de la même famille
    if (t > goal - 25 || L.length + mine.length >= max) break; if (mine.includes(x.id) || L.includes(x) || (z !== 0 && fam.has(x.f)) || (z && (!x.z.includes(z) || seen.has(z)))) continue;
    if (L.length && t + wuSec(x) > goal + 40) continue; L.push(x); fam.add(x.f); x.z.forEach(q => seen.add(q)); t += wuSec(x); }
  return L.sort((a, b) => WU_POOL.indexOf(a) - WU_POOL.indexOf(b)).sort((a, b) => (b.f === "cercle") - (a.f === "cercle")).map(x => x.id).concat(mine);
}
const wuL = w => { const L = w.wu && Array.isArray(w.wu.L) ? w.wu.L.filter(wuOk) : null; return L && L.length ? L : wuPick(w); };
const wuPut = p => updW(o => { o.wu = Object.assign({}, o.wu || {}, p); Object.keys(o.wu).forEach(k => { if (o.wu[k] == null) delete o.wu[k]; }); });
// montrée : le réglage, la séance du programme (interrupteur « Échauffement auto »), jamais dans une séance passée ou « finir en 10 minutes »
function wuShow(w) { if (!w || w.ten || w.past) return false; if (w.wu && w.wu.force) return true; const P = program()[w.name]; return wuOn() && !(w.wu && w.wu.x) && !!P && P.warmup !== false && w.ex.some(fsVis); }

// ---------- changer ----------
function wuNear(w, id, n) { // à la place de : les mêmes muscles, faisables ici, pas déjà dans la liste
  const L = wuL(w), Z = wuIt(id).z.length ? wuIt(id).z : wuZones(w), R = wuRank(Z, ""), out = R.filter(x => !L.includes(x.id)).slice(0, n);
  if (out.length < n) wuRank(wuZones(w), "").forEach(x => { if (out.length < n && !L.includes(x.id) && !out.includes(x)) out.push(x); }); return out.map(x => x.id);
}
function wuSwap(from, to) { const w = liveWorkout(); if (!w) return; const L = wuL(w), i = L.indexOf(from); if (i < 0 || !wuOk(to)) return; const N = L.slice(); N[i] = to; wuPut({ L: N, nw: null, was: null }); }
// « Changer un peu » : deux mouvements, pour les mêmes muscles ; ceux que la personne a ajoutés ne bougent pas
function wuMixNow() {
  const w = liveWorkout(); if (!w) return false; const L = wuL(w), was = (w.wu && w.wu.was) || L, mine = new Set(wuMine()), old = new Set((w.wu && w.wu.seen) || []), N = L.slice(), nw = []; L.forEach(id => old.add(id));
  const can = L.map((id, i) => i).filter(i => !mine.has(L[i])), k = w.wu && w.wu.k || 0, at = can.length ? [can[(k * 2 + can.length - 1) % can.length], can[(k * 2 + can.length - 2 + can.length) % can.length]].filter((x, i, a) => a.indexOf(x) === i) : [];
  at.forEach(i => { const Z = wuIt(L[i]).z, ok = x => !N.includes(x.id) && !was.includes(x.id), R = wuRank(Z, "").filter(ok), c = R.find(x => !old.has(x.id)) || R[0] || wuRank(wuZones(w), "").find(ok); if (c) { N[i] = c.id; nw.push(c.id); old.add(c.id); } });
  if (!nw.length) return false; wuPut({ L: N, nw, was, k: k + 1, seen: [...old] }); return true;
}
const wuBefore = () => { const w = liveWorkout(); if (w && w.wu && w.wu.was) wuPut({ L: w.wu.was, nw: null, was: null, k: null, seen: null }); };
// ajouter : dans la liste du jour (s'il y a une séance), et gardé pour les prochaines
function wuAdd(ids) { const L = ids.filter(wuOk); if (!L.length) return; const w = liveWorkout(), T = w ? wuL(w) : null; wuMineSet(wuMine().concat(L)); if (w) wuPut({ L: [...new Set(T.concat(L))], nw: null, was: null }); }
function wuMineDel(id) { const w = liveWorkout(), T = w ? wuL(w) : null; wuMineSet(wuMine().filter(x => x !== id)); if (w && T.length > 1) wuPut({ L: T.filter(x => x !== id), nw: null, was: null }); }
// la page « Ajouter » : { chips, rows }
const WU_TABS = [["toi", "Pour toi"], ["mob", "Mobilité"], ["poulie", "Poulie"], ["cardio", "Cardio"]];
function wuAddRows(tab, q) {
  const w = liveWorkout(), have = new Set(w ? wuL(w).concat(wuMine()) : wuMine()), s = String(q || "").trim();
  let L; if (s) { const { items, stats } = exAddData(), cab = WU_CABLE.filter(x => exNorm(wuName(x.id)).includes(exNorm(s))); L = exSearch(items, { q: s, tab: "all" }, stats).slice(0, 24).map(x => x.id).concat(cab.map(x => x.id)); }
  else L = (tab === "cardio" ? WU_CARDIO : tab === "poulie" ? WU_CABLE : tab === "mob" ? WU_POOL : wuRank(wuZones(w), "")).map(x => x.id).filter(id => /^wuc/.test(id) ? wuFree("lat_raise_cable") : wuFree(id));
  L = L.filter(id => wuOk(id) && !have.has(id)); return tab === "toi" && !s ? L.slice(0, 8) : L;
}

// ---------- caché, fait ----------
function wuHide() { const w = liveWorkout(); if (!w) return null; const old = w.wu ? clone(w.wu) : null; updW(o => { o.wu = Object.assign({}, o.wu || {}, { x: 1 }); delete o.wu.force; }); return () => { if (liveWorkout()) updW(o => { if (old) o.wu = old; else delete o.wu; }); }; }
const wuBack = () => { const w = liveWorkout(); if (w && !wuShow(w)) updW(o => { o.wu = Object.assign({}, o.wu || {}, { force: 1 }); delete o.wu.x; }); };
const wuDone = min => updW(o => { o.warmDone = true; o.wu = Object.assign({}, o.wu || {}, { force: o.wu && o.wu.force }); if (min) o.wu.min = min; else delete o.wu.min; if (!o.wu.force) delete o.wu.force; });
const wuRedo = () => updW(o => { delete o.warmDone; if (o.wu) delete o.wu.min; });

// ---------- le minuteur : un mouvement à la fois, jamais deux chronos ----------
// S.wuR = { wid, L, i, end (en marche) | left (en pause, ms) } ; en mémoire seulement
function wuRunNow() { const R = S.wuR, w = liveWorkout(); if (!R || !w || R.wid !== w._id || !R.L[R.i]) { S.wuR = null; return null; } return R; }
const wuLeft = R => Math.max(0, R.left != null ? R.left : R.end - Date.now());
function wuGo() {
  const w = liveWorkout(); if (!w) return false; restStop(); if (svChCur() && svChCur().run) svChStop(true);
  const R = wuRunNow(), L = wuL(w); if (R && R.L.join() === L.join()) { if (R.left != null) { R.end = Date.now() + R.left; R.left = null; } return true; }
  S.wuR = { wid: w._id, L, i: 0, end: Date.now() + wuSec(wuIt(L[0])) * 1000, left: null }; return true;
}
function wuHold(on) { const R = wuRunNow(); if (!R) return; if (on === undefined) on = R.left == null; if (on && R.left == null) R.left = wuLeft(R); else if (!on && R.left != null) { R.end = Date.now() + R.left; R.left = null; } }
// au suivant ; après le dernier : fait
function wuNext() {
  const R = wuRunNow(); if (!R) return "off"; if (R.i + 1 >= R.L.length) { const m = wuMin(R.L); S.wuR = null; wuDone(m); return "fin"; }
  R.i++; R.left = null; R.end = Date.now() + wuSec(wuIt(R.L[R.i])) * 1000; REST.cdLast = 0; return "on";
}
const wuTot = R => wuLeft(R) + wuSum(R.L.slice(R.i + 1)) * 1000;
// le temps est écoulé : on enchaîne tout seul, sauf si la personne préfère toucher (réglage « Minuteur »)
function wuTick() {
  const R = wuRunNow(); if (!R || R.left != null) return ""; const l = wuLeft(R); if (l > 0) { const s = Math.ceil(l / 1000); if (s <= 5 && sndCountOn()) sndCountTick(s); return ""; }
  if (profile().wuManu) { if (!R.rung) { R.rung = R.i + 1; wuBip(); } else if (R.rung !== R.i + 1) { R.rung = R.i + 1; wuBip(); } return "wait"; } wuBip(); return wuNext();
}
function wuBip() { const c = sndCfg(); if (c.off) return; if (c.restVib) vib([200, 100, 200]); if (c.alert === "son") sndPlay(c.sound, sndVol(c)); }

// ---------- dessin (web) ----------
const wuPic = (id, big) => (/^wuc/.test(id) ? `<span class="svth"><b translate="no">${esc(wuName(id).charAt(0).toUpperCase())}</b></span>` : big ? `<span class="pdbig wubig">${svThumb(id, exImgOf(id))}</span>` : pdTh(id));
function wuLineHTML(w) {
  if (!wuShow(w)) return ""; if (w.warmDone) return `<button class="wuline ok" data-act="wuOpen"><b>✓ ${w.wu && w.wu.min ? `Échauffement fait, ${pdMinTxt(w.wu.min)}` : "Échauffement fait"}</b></button>`;
  return `<div class="wuline"><button class="grow" data-act="wuOpen"><i aria-hidden="true">🔥</i><b>Échauffement</b><span>${pdMinTxt(wuMin(wuL(w)))}</span><u>${wuRunNow() ? "Reprendre" : "Voir"} ›</u></button><button class="wux" data-act="wuHide" aria-label="Cacher l'échauffement aujourd'hui">✕</button></div>`;
}
function wuSheet() {
  const w = liveWorkout(); if (!w) return ""; const L = wuL(w), U = w.wu || {}, nw = U.nw || [];
  return `<div class="pdm pdlow wum" data-u="muscu"><div class="wuh"><h2>Ton échauffement</h2><span>${pdMinTxt(wuMin(L))}</span></div>
    <div class="wul">${L.map(id => `<button class="pdr" data-act="wuAlt" data-v="${esc(id)}" aria-label="${esc(wuName(id))}, ${wuDose(wuIt(id))}. Remplacer">${wuPic(id)}<span class="grow"><b>${esc(wuName(id))}</b><span>${wuDose(wuIt(id))}</span></span>${nw.includes(id) ? `<em class="wunew">nouveau</em>` : ""}</button>`).join("")}
    <button class="wuadd" data-act="wuAddOpen">+ Ajouter</button></div>
    <button class="pdgo" data-act="wuGo">${wuRunNow() ? "Reprendre" : "Lancer"}</button>
    <div class="wutwo"><button class="pdlink" data-act="wuMix">${nw.length ? "Changer encore" : "Changer un peu"}</button>${U.was ? `<button class="pdlink" data-act="wuBefore">Remettre comme avant</button>` : `<button class="pdlink" data-act="${w.warmDone ? "wuRedo" : "wuDoneNow"}">${w.warmDone ? "Pas encore fait" : "C'est déjà fait"}</button>`}</div></div>`;
}
function wuAltSheet() {
  const w = liveWorkout(), id = S.wuA; if (!w || !id) return ""; const mine = wuMine().includes(id), n = esc(wuName(id));
  return `<div class="pdm pdlow wum" data-u="muscu"><h2>À la place</h2><p>${n}</p><div class="wul">${wuNear(w, id, 4).map(v => `<button class="pdr" data-act="wuTake" data-v="${esc(v)}">${wuPic(v)}<span class="grow"><b>${esc(wuName(v))}</b><span>${wuDose(wuIt(v))}</span></span></button>`).join("")}</div>
    <button class="pdsec" data-act="wuOpen">Garder ce mouvement</button>${mine ? `<button class="pdlink" data-act="wuDrop" data-v="${esc(id)}">Ne plus l'ajouter</button>` : ""}</div>`;
}
function wuAddSheet() {
  const A = S.wuP; if (!A) return ""; const n = A.on.length;
  return `<div class="pdm pdpage wuap" data-u="muscu"><div class="pdtop"><button class="pdback" data-act="wuAddBack" aria-label="Retour">${PD_BACKI}</button><h2>Ajouter</h2></div>
    <input id="wuQ" type="search" value="${esc(A.q)}" placeholder="Tractions, corde, gainage…" aria-label="Chercher un mouvement" autocomplete="off">
    <div class="pdchips" id="wuTabs" role="radiogroup" aria-label="Quel genre de mouvement">${WU_TABS.map(([k, t]) => `<button role="radio" aria-checked="${A.tab === k && !A.q}" class="${A.tab === k && !A.q ? "on" : ""}" data-act="wuTab" data-v="${k}">${t}</button>`).join("")}</div>
    <div class="wutiles" id="wuTiles">${wuTilesHTML()}</div><div class="wufoot"><button class="pdgo" id="wuAddB" data-act="wuAddOk" ${n ? "" : "disabled"}>${wuAddLab(n)}</button></div></div>`;
}
const wuAddLab = n => (n > 1 ? `Ajouter ${n} mouvements` : n ? "Ajouter 1 mouvement" : "Ajouter");
function wuTilesHTML() { const A = S.wuP, L = wuAddRows(A.tab, A.q); return L.map(id => { const on = A.on.includes(id); return `<button class="wutile${on ? " on" : ""}" role="checkbox" aria-checked="${on}" data-act="wuPickT" data-v="${esc(id)}">${wuPic(id)}<b>${esc(wuName(id))}</b><span>${wuDose(wuIt(id))}</span><i aria-hidden="true">${on ? "✓" : "+"}</i></button>`; }).join("") || `<p>Rien trouvé ici.</p>`; }
function wuRunSheet() {
  const R = wuRunNow(); if (!R) return ""; const x = wuIt(R.L[R.i]), nx = R.L[R.i + 1], n = R.L.length, manu = !!profile().wuManu && !wuLeft(R);
  return `<div class="pdm pdpage wurun" data-u="muscu"><div class="wurt"><button class="pdback" data-act="wuStop" aria-label="Fermer le minuteur">${PD_X}</button><span>${R.i + 1} sur ${n}</span><b id="wuTot">${svClock(wuTot(R))}</b></div>
    <div class="wuseg" aria-hidden="true">${R.L.map((_, k) => `<i><u style="width:${k < R.i ? 100 : 0}%"></u></i>`).join("")}</div>
    ${wuPic(x.id, true)}<h2>${esc(wuName(x.id))}</h2><p class="wudose">${wuDose(x)}</p><strong id="wuT" role="timer">${svClock(Math.ceil(wuLeft(R) / 1000) * 1000)}</strong>
    <div class="pdr wunx"><span class="grow"><span>${nx ? "Ensuite" : "C'est le dernier"}</span>${nx ? `<b>${esc(wuName(nx))}</b>` : ""}</span><button class="pdsm" data-act="wuSkip">${nx ? "Passer" : "Finir"}</button></div>
    <button class="pdgo" data-act="${manu ? "wuSkip" : "wuHold"}">${manu ? (nx ? "Suivant" : "Finir") : R.left != null ? "Reprendre" : "Pause"}</button></div>`;
}
const wuMenuHTML = w => (w && !w.past && !w.ten ? `<button data-act="wuMenu"><span class="wumi">🔥 <span>Échauffement</span></span><span class="xs mut">Le remettre ou le régler</span></button>` : "");
// message avec deux boutons : « Annuler » et « Ne plus le montrer »
function wuHideMsg(undo) { svUndoShow("Caché pour aujourd'hui. Il revient à la prochaine séance.", undo); S.svUndo.more = "Ne plus le montrer"; render(); }

// ---------- actions ----------
const wuDraw = () => { const y = ($("#sheet .sheet") || {}).scrollTop || 0; renderSheet(); const s = $("#sheet .sheet"); if (s) s.scrollTop = y; };
Object.assign(ACT, {
  wuOpen: () => { if (liveWorkout()) openSheet(wuSheet); },
  wuMenu: () => { wuBack(); render(); openSheet(wuSheet); },
  wuHide: () => { const u = wuHide(); if (u) wuHideMsg(u); },
  wuNever: () => { S.svUndo = null; const old = !!profile().wuOff; rgSave("l'échauffement n'est plus proposé", { wuOff: true }, null); if (old) render(); },
  wuAlt: el => { S.wuA = el.dataset.v; openSheet(wuAltSheet); },
  wuTake: el => { wuSwap(S.wuA, el.dataset.v); render(); openSheet(wuSheet); },
  wuDrop: el => { wuMineDel(el.dataset.v); render(); openSheet(wuSheet); },
  wuMix: () => { if (!wuMixNow()) toast("Pas d'autre mouvement ici"); render(); wuDraw(); },
  wuBefore: () => { wuBefore(); render(); wuDraw(); },
  wuDoneNow: () => { wuDone(0); closeSheet(); render(); },
  wuRedo: () => { wuRedo(); render(); wuDraw(); },
  wuAddOpen: el => { S.wuP = { tab: liveWorkout() ? "toi" : "mob", q: "", on: [], rg: !!(el && el.dataset.rg) }; openSheet(wuAddSheet); },
  wuAddBack: () => { const rg = S.wuP && S.wuP.rg; S.wuP = null; if (rg || !liveWorkout()) closeSheet(); else openSheet(wuSheet); },
  wuTab: el => { S.wuP.tab = el.dataset.v; S.wuP.q = ""; wuDraw(); },
  wuPickT: el => { const A = S.wuP, v = el.dataset.v, i = A.on.indexOf(v); if (i < 0) A.on.push(v); else A.on.splice(i, 1); wuTilesDraw(); },
  wuAddOk: () => { const A = S.wuP; if (!A || !A.on.length) return; wuAdd(A.on); S.wuP = null; closeSheet(); render(); if (!A.rg && liveWorkout()) openSheet(wuSheet); },
  wuDel: el => { const id = el.dataset.v, old = wuMine(); rgDo(`${wuName(id)} retiré`, () => wuMineDel(id), () => wuMineSet(old)); },
  wuGo: () => { if (wuGo()) { openSheet(wuRunSheet); render(); wuPaint(); } },
  wuStop: () => { wuHold(true); closeSheet(); render(); },
  wuHold: () => { wuHold(); renderSheet(); wuPaint(); },
  wuSkip: () => wuAfter(wuNext())
});
function wuTilesDraw() { const t = $("#wuTiles"), b = $("#wuAddB"); if (!t || !b) return; t.innerHTML = wuTilesHTML(); b.disabled = !S.wuP.on.length; b.textContent = wuAddLab(S.wuP.on.length); }
function wuAfter(r) { if (r === "fin") { closeSheet(); render(); } else if (r === "on") { renderSheet(); wuPaint(); } }
function wuPaint() { const R = S.wuR, t = document.getElementById("wuT"); if (!R || !t) return; const l = wuLeft(R), a = svClock(Math.ceil(l / 1000) * 1000); if (t.textContent !== a) t.textContent = a; const T = document.getElementById("wuTot"), b = svClock(Math.ceil(wuTot(R) / 1000) * 1000); if (T && T.textContent !== b) T.textContent = b;
  const u = document.querySelectorAll(".wuseg u")[R.i]; if (u) u.style.width = `${Math.round(100 - l / (wuSec(wuIt(R.L[R.i])) * 10))}%`; }

// ---------- le pont de l'appli iPhone / Android ----------
let wuX = null;
const wuVM = id => ({ id, name: wuName(id), dose: wuDose(wuIt(id)), sec: wuSec(wuIt(id)), img: !/^wuc/.test(id) && exImgOf(id) ? exImg(exImgOf(id), 0) : null });
const WUX = {
  line(w) { return wuShow(w) ? { min: w.warmDone ? (w.wu && w.wu.min) || 0 : wuMin(wuL(w)), done: !!w.warmDone, run: !!wuRunNow() } : null; },
  menu(w) { return !w.past && !w.ten; },
  list() { const w = liveWorkout(); if (!w) return null; const L = wuL(w), U = w.wu || {}; return { min: wuMin(L), L: L.map(id => Object.assign(wuVM(id), { nw: (U.nw || []).includes(id), mine: wuMine().includes(id) })), was: !!U.was, done: !!w.warmDone, run: !!wuRunNow() }; },
  back() { wuBack(); render(); return WUX.list(); },
  hide() { wuX = wuHide(); render(); return !!wuX; },
  undo() { const u = wuX; wuX = null; if (u) u(); render(); return !!u; },
  never() { wuX = null; setProfileKeys({ wuOff: true }); render(); return true; },
  near(id) { const w = liveWorkout(); return w ? wuNear(w, id, 4).map(wuVM) : []; },
  take(from, to) { wuSwap(from, to); render(); return WUX.list(); },
  drop(id) { wuMineDel(id); render(); return WUX.list(); },
  mix() { const ok = wuMixNow(); render(); return ok ? WUX.list() : null; },
  before() { wuBefore(); render(); return WUX.list(); },
  done(on) { if (on) wuDone(0); else wuRedo(); render(); return WUX.list(); },
  rows(tab, q) { return { tabs: WU_TABS, L: wuAddRows(tab, q).map(wuVM) }; },
  add(ids) { wuAdd(ids || []); render(); return WUX.list(); },
  // le minuteur : l'appli compte avec « left » et demande la suite (next) quand c'est fini
  run() { const R = wuRunNow(); return R ? { i: R.i, n: R.L.length, cur: wuVM(R.L[R.i]), next: R.L[R.i + 1] ? wuName(R.L[R.i + 1]) : null, left: wuLeft(R), rest: wuSum(R.L.slice(R.i + 1)) * 1000, paused: R.left != null, manu: !!profile().wuManu } : null; },
  go() { wuGo(); render(); return WUX.run(); },
  hold(on) { wuHold(on); render(); return WUX.run(); },
  next() { const r = wuNext(); if (r === "fin") render(); return WUX.run(); }
};

// ---------- réglages : Séance › Échauffement (reglages.js) ----------
RG_PAGES.echauf = { t: "Échauffement", up: "seance", s: () => { const p = profile(); return [{ r: [
  { id: "wuon", ic: "bolt", l: "Me le proposer", info: "Une ligne en haut de la séance. La croix la cache pour aujourd'hui. Tu la retrouves aussi en touchant le nom de la séance.", on: wuOn(), kw: "échauffement", set: v => rgSave(v ? "l'échauffement est proposé" : "l'échauffement n'est plus proposé", { wuOff: !v }) },
  { id: "wudur", ic: "timer", l: "Durée", v: pdMinTxt(wuDur()), seg: true, opts: WU.durs.map(m => [m, pdMinTxt(m)]), cur: wuDur(), kw: "minutes échauffement", set: v => rgSave(`échauffement de ${v} min`, { wuDur: +v }) },
  { id: "wumix", ic: "turn", l: "Changer les mouvements", info: "Allumé : pas toujours les mêmes d'une séance à l'autre, pour les mêmes muscles. Ceux que tu as ajoutés restent.", on: !!p.wuMix, kw: "varier échauffement", set: v => rgSave(v ? "les mouvements changent" : "toujours les mêmes mouvements", { wuMix: v }) },
  { id: "wuauto", ic: "timer", l: "Le minuteur enchaîne tout seul", on: !p.wuManu, kw: "échauffement automatique", set: v => rgSave(v ? "le minuteur enchaîne" : "le minuteur attend que tu touches", { wuManu: !v }) }] }]; },
  html: s => { const L = wuMine(); return `${s}<h2 class="rgh">Mes mouvements</h2>${L.length ? `<div class="rgcard">${L.map(id => `<div class="rglrow st"><span class="rgl"><b>${esc(wuName(id))}</b><small>${wuDose(wuIt(id))}</small></span><button class="cfx wudel" data-act="wuDel" data-v="${esc(id)}" aria-label="Retirer ${esc(wuName(id))}">✕</button></div>`).join("")}</div>` : rgFoot("Ce que tu ajoutes pendant une séance se range ici, et revient à chaque échauffement.")}<button class="rgbtn wuaddr" data-act="wuAddOpen" data-rg="1">+ Ajouter un mouvement</button>`; } };

// ---------- branchements ----------
(function () {
  // la séance finie ne garde que « échauffement fait », comme avant
  const fw0 = ACT.finishW; ACT.finishW = function () { S.wuR = null; const w = liveWorkout(); if (w && w.wu) updW(o => { delete o.wu; }); return fw0.apply(this, arguments); };
  // une série part (repos ou chrono) : le minuteur de l'échauffement se met en pause, jamais deux chronos
  const rs0 = restStart; restStart = function () { wuHold(true); return rs0.apply(this, arguments); };
  document.addEventListener("input", ev => { if (ev.target.id !== "wuQ" || !S.wuP) return; S.wuP.q = ev.target.value; wuTilesDraw(); $$("#wuTabs button").forEach(b => { const on = !S.wuP.q && b.dataset.v === S.wuP.tab; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); }); });
  setInterval(() => { if (!S.wuR) return; if (!document.getElementById("wuT")) { if (!inExpo()) wuHold(true); return; } const r = wuTick(); if (r === "on" || r === "fin") return wuAfter(r); if (r === "wait") { const b = document.querySelector('.wurun .pdgo[data-act="wuHold"]'); if (b) renderSheet(); } wuPaint(); }, 200);
})();
