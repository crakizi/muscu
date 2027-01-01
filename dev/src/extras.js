// ===================== MINUTEUR DE REPOS + ÉCRAN ALLUMÉ =====================
// Après chaque série validée : compte à rebours flottant, vibration + bip à la fin. Pendant une séance, l'écran reste allumé (Wake Lock).
// Décidé avec Vuthy le 29/11 : une durée de BASE par exercice (gros 2 min 30, petits 1 min 45, échauffement 1 min), réglable dans la
// fiche exercice et gardée dans les données synchronisées (program.rest) ; −15 s / +15 s ne valent que pour le repos en cours.
const COMPOUND = new Set(["squat", "bench_press", "rdl", "leg_press", "hack_squat", "hip_thrust", "pull_up", "lat_pulldown_pron", "row_neutral_close", "row_pron_wide", "incline_press_machine", "chest_press", "db_incline_press", "shoulder_press", "dips", "bulgarian", "lunges", "db_row"]);
// 28/12 (lot 3, Réglages › Séance › Repos) : Court, Normal (au départ) ou Long ; chaque durée se change (profile().restVals), la montée en
// charge aussi. Une durée propre à un exercice (program.rest) ou au programme passe toujours avant.
const REST_PROF = [["court", "Court", { gros: 90, petit: 90, monte: 60 }], ["normal", "Normal", { gros: 150, petit: 105, monte: 60 }], ["long", "Long", { gros: 180, petit: 120, monte: 60 }]];
function restCfg(p = profile()) {
  const v = p.restVals, b = REST_PROF.find(x => x[0] === p.restPro) || REST_PROF[1], n = (x, d) => (+x >= 15 && +x <= 600 ? Math.round(+x) : d);
  const c = v && typeof v === "object" ? { gros: n(v.gros, b[2].gros), petit: n(v.petit, b[2].petit), monte: n(v.monte, b[2].monte) } : Object.assign({}, b[2]);
  const same = REST_PROF.find(x => ["gros", "petit", "monte"].every(k => x[2][k] === c[k])); return Object.assign(c, { prof: same ? same[0] : "perso", nom: same ? same[1] : "À ta façon" });
}
const restWu = () => restCfg().monte; // après une série d'échauffement
// une série cochée : le repos part, sauf si « Il part quand je coche » est coupé (le minuteur de la séance reste là pour le lancer)
function restOnCheck(exId, wu) { if (profile().restAuto !== false) restStart(exId, wu); }
const REST = { end: 0, total: 0, exId: null, iv: null };
// gros (polyarticulaire) ou petit (isolation) ; une variante créée suit son exercice d'origine, sauf le pull-over (isolation)
function restClass(exId) {
  if (COMPOUND.has(exId)) return "gros";
  const x = getEx(exId); if (x && x.parent && COMPOUND.has(x.parent) && !/pull-?over/i.test(exNomCalc(x))) return "gros";
  return "petit";
}
const restBaseOf = exId => restCfg()[restClass(exId)];
function restDefault(exId) { const v = (Store.get("program", {}).rest || {})[exId], b = v > 0 ? v : restBaseOf(exId); return +(typeof progRestOf === "function" ? progRestOf(exId, b) : b) || restBaseOf(exId); }
// durée de base choisie dans la fiche : de 0:30 à 5:00, par pas de 15 s
function setRest(exId, sec) {
  const v = Math.min(300, Math.max(30, Math.round((+sec || 0) / 15) * 15)); const doc = clone(Store.get("program", {}));
  doc.rest = Object.assign({}, doc.rest || {}, { [exId]: v }); if (typeof progPatchLive === "function") progPatchLive(doc, "rest", exId, v); Store.set("program", doc); return v;
}
// Reprise douce des anciennes durées (localStorage « muscu_rest », non synchronisé, venues des ±15 s) : copiées UNE fois par appareil
// dans un document synchronisé à part (« rest-old-… »), sans servir de base (choix de Vuthy : nouvelles durées de départ). Rien n'est supprimé.
function restArchiveOld() {
  try {
    if (localStorage.getItem("muscu_rest_v3")) return; const m = JSON.parse(localStorage.getItem("muscu_rest") || "{}");
    if (Object.keys(m).length) Store.set("rest-old-" + Date.now(), { at: Date.now(), from: navigator.userAgent.slice(0, 80), values: m });
    localStorage.setItem("muscu_rest_v3", "1");
  } catch (e) {}
}
// (appelée juste après Store.init, à la fin de actions.js : avant, le Store n'a pas encore lu les données)
function restStart(exId, warmup) {
  const sec = warmup ? restWu() : restDefault(exId);
  REST.exId = exId; REST.total = sec; REST.end = Date.now() + sec * 1000; REST.done = false; restTick();
  clearInterval(REST.iv); REST.iv = setInterval(restTick, 250);
}
function restStop() { clearInterval(REST.iv); REST.iv = null; REST.end = 0; const el = document.getElementById("restBar"); if (el) el.remove(); }
function restBeep() {
  if (typeof sndRestEnd === "function") return sndRestEnd(); // Profil › Sons et vibrations (sons.js, 19/12) : son choisi, volume, voix
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
  if (typeof profile === "function" && profile().restAlert === "vibr") return; /* fin du repos : vibration seule (Réglages muscu) */
  try { const A = window.AudioContext || window.webkitAudioContext; const ctx = REST.ctx || (REST.ctx = new A());
    [0, 0.25].forEach(t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.18);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2); }); } catch (e) {}
}
function restTick() {
  if (!REST.end) return; let el = document.getElementById("restBar");
  if (typeof svChCur === "function" && svChCur()) { if (el) el.remove(); return; } // le chrono d'une série prend cette place : jamais deux chronos (17/12)
  if (!el) { el = document.createElement("div"); el.id = "restBar"; el.className = "restbar"; document.body.appendChild(el);
    el.addEventListener("click", e => { const b = e.target.closest("[data-r]"); if (!b) return; const k = b.dataset.r;
      if (k === "x") return restStop(); if (k === "m") return ACT.pdBarMenu(); if (k === "u") return ACT.pdBarUndo();
      const d = +k; REST.end += d * 1000; REST.total = Math.max(15, REST.total + d); restTick(); }); } // ±15 s : seulement ce repos
  const left = Math.max(0, Math.round((REST.end - Date.now()) / 1000));
  if (left === 0 && !REST.done) { REST.done = true; restBeep(); const e0 = REST.end; setTimeout(() => { if (REST.end === e0) restStop(); }, 4000); } // un nouveau repos lancé entre-temps reste (19/12)
  const cd = left > 0 && left <= 5 && typeof sndCountOn === "function" && sndCountOn(); if (cd) sndCountTick(left); // décompte 5-4-3-2-1 (sons.js, 19/12)
  const pct = REST.total ? Math.min(100, 100 * (1 - left / REST.total)) : 100;
  el.classList.toggle("over", left === 0); el.classList.toggle("long", left >= 600); // « 10:00 » et plus : un chiffre de plus (theme.css)
  // barre du bas comme l'app iPhone (rest-pill.tsx, 17/12) : « Repos » + gros temps, −15 s / +15 s, « Passer » ; à la fin « C'est reparti ! » + « OK »
  // (avant : « ✕ » pour fermer ; même action, rien d'autre ne change)
  const html = `<div class="restfill"></div><div class="restin"><div class="svrl"><span>${left === 0 ? "C'est reparti !" : "Repos"}</span><b aria-label="Repos, ${left} secondes"${cd ? ` class="restcd" data-n="${left}"` : ""}>${cd ? left : fmtDur(left * 1000)}</b></div>
    ${left === 0 ? "" : `<button data-r="-15" aria-label="Moins 15 secondes">−15 s</button><button data-r="15" aria-label="Plus 15 secondes">+15 s</button>`}<button class="main" data-r="x" aria-label="${left === 0 ? "Fermer" : "Passer le repos"}">${left === 0 ? "OK" : "Passer"}</button></div>${REST.nx && left > 0 ? `<div class="restnx"><span class="grow">Ensuite : <b>${esc(REST.nx)}</b>${REST.pd ? `<small>${esc(REST.pd.t)} passe après</small>` : ""}</span>${REST.pd ? `<button data-r="u">Annuler</button>` : `<button data-r="m" aria-label="Options de ${esc(REST.nx)}">⋯</button>`}</div>` : ""}`;
  if (el._h !== html) { el.innerHTML = html; el._h = html; } // réécrit seulement quand le texte change (le chiffre du décompte garde son animation)
  el.firstChild.style.width = pct + "%"; el.style.setProperty("--rleft", (100 - pct) + "%"); // --rleft : ce qu'il reste (barre en grand de la séance : le fond se vide)
}
// écran allumé pendant la séance
let WAKE = null;
async function wakeSync() {
  const want = !!(typeof liveWorkout === "function" && liveWorkout()) && document.visibilityState === "visible" && (typeof profile !== "function" || profile().keepAwake !== false); /* Réglages muscu */
  try {
    if (want && !WAKE && navigator.wakeLock) { WAKE = await navigator.wakeLock.request("screen"); WAKE.addEventListener("release", () => { WAKE = null; }); }
    else if (!want && WAKE) { await WAKE.release(); WAKE = null; }
  } catch (e) { WAKE = null; }
}
document.addEventListener("visibilitychange", () => { wakeSync(); if (REST.end) restTick(); });

// ===================== CALCULATEUR DE DISQUES =====================
// Décidé avec Vuthy le 29/11 : barre droite, barre EZ et Smith ; la charge notée compte la barre ; barre dessinée
// (idée d'autres applis) sous le champ kg ; poids des barres réglés une fois (Profil → Séance), Smith sans valeur par défaut.
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
function platesFor(total, bar = 20) {
  const per = Math.round((total - bar) / 2 * 100) / 100; if (per < 0) return null; let r = per; const out = [];
  (typeof platesList === "function" ? platesList() : PLATES).forEach(p => { while (r >= p - 1e-9) { out.push(p); r = Math.round((r - p) * 100) / 100; } }); return { per, out, rest: r }; /* plus petit disque : Réglages muscu (bloc 2) */
}
// exercices de base à la barre droite (le shrug de base se fait aux haltères : sa version barre est une variante)
const BARBELL = new Set(["squat", "bench_press", "rdl", "hip_thrust"]);
const BAR_DEFAULT = { barre: 20, ez: 10, smith: null };
const BAR_LABEL = { barre: "barre", ez: "barre EZ", smith: "barre Smith" };
// type de barre d'un exercice (variantes comprises) d'après son identifiant, son nom et sa photo
function barOf(exId) {
  const x = getEx(exId); if (!x) return null;
  const img = (typeof exImgOf === "function" ? exImgOf(exId) : "") || "", t = `${exId} ${exNomCalc(x)} ${img}`;
  if (/smith/i.test(t)) return "smith";
  if (/(^|[^a-z])ez([^a-z]|$)/i.test(t)) return "ez";
  if (BARBELL.has(exId) || /barbell/i.test(img)) return "barre";
  return null;
}
const barKg = kind => { const b = Object.assign({}, BAR_DEFAULT, profile().bars || {}); const v = b[kind] ?? null; return typeof uBarLb === "function" ? uBarLb(kind, v) : v; }; // livres : barre 45 lb (unites.js)
function setBarKg(kind, kg) {
  const p = Store.get("profile", {});
  Store.set("profile", Object.assign({}, p, { bars: Object.assign({}, BAR_DEFAULT, p.bars || {}, { [kind]: kg }) }));
}
const kgFr = n => String(Math.round(n * 100) / 100).replace(".", ",");
// un côté de la barre : butée, puis les disques du plus lourd au plus léger (hauteur et largeur selon le poids)
const PLATE_DIM = { 25: [14, 56], 20: [13, 52], 15: [11, 46], 10: [9, 40], 5: [8, 32], 2.5: [6, 24], 1.25: [5, 20], 1: [4, 17], 0.5: [3, 14] }; /* 1 et 0,5 kg : Réglages muscu (bloc 2) */
function plateSVG(out) {
  let x = 37; const rects = out.map(p => { const [w, h] = PLATE_DIM[p] || [3, 14]; const r = `<rect class="${p >= 15 ? "pl-h" : "pl-l"}" x="${x}" y="${30 - h / 2}" width="${w}" height="${h}" rx="2"/>`; x += w + 2; return r; }).join("");
  const W = Math.max(120, x + 12);
  return `<svg width="${W}" height="60" viewBox="0 0 ${W} 60" aria-hidden="true"><rect class="pl-bar" x="0" y="27" width="30" height="6" rx="2"/><rect class="pl-stop" x="30" y="20" width="5" height="20" rx="1"/><rect class="pl-bar" x="35" y="28" width="${W - 35}" height="4" rx="2"/>${rects}</svg>`;
}
function plateHTML(total, kind = "barre") {
  total = +String(total).replace(",", "."); if (!(total > 0)) return "";
  const bar = barKg(kind), lab = BAR_LABEL[kind] || "barre";
  if (bar == null) return `<div class="plates xs mut">Règle le poids de la ${lab} dans Réglages › Séance.</div>`;
  if (total < bar) return `<div class="plates xs mut">Moins lourd que la ${lab} (${kgFr(bar)} kg)</div>`;
  const x = platesFor(total, bar), what = x.out.length ? x.out.map(kgFr).join(" + ") : "Barre seule";
  const say = x.out.length ? `Par côté : ${x.out.map(kgFr).join(", ")} kilos, ${lab} de ${kgFr(bar)} kilos` : `${lab} seule`;
  return `<div class="plates" role="img" aria-label="${say}">${plateSVG(x.out)}<div><b>${what}</b><div class="xs mut">${x.out.length ? "par côté · " : ""}${lab} ${kgFr(bar)} kg</div>${x.rest ? `<div class="xs mut">+ ${kgFr(x.rest * 2)} kg impossible avec ces disques</div>` : ""}</div></div>`;
}
// ===================== GLISSER ENTRE LES SECTIONS (comme les onglets de Clash Royale) =====================
// barre du bloc 2 (01/12) : Accueil · Nutrition (Journal, Cuisine) · Séance · Progrès · Explorer
const SWIPE_TABS = ["home", "today", "fridge", "workout", "progress", "explore"];
const SW = { on: false };
function swipeBlocked(t) {
  if (S.sheet || !SWIPE_TABS.includes(S.tab)) return true;
  for (let el = t; el && el !== document.body; el = el.parentElement) {
    if (el.id === "scene3d" || el.tagName === "CANVAS" || el.classList?.contains("navpad") || el.id === "nav") return true;
    if (/INPUT|TEXTAREA|SELECT/.test(el.tagName)) return true;
    const cs = getComputedStyle(el); if (/(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 4) return true;
  }
  return false;
}
function swipeGo(dir) { // dir = +1 → section de droite, -1 → section de gauche
  // sous-écran de Progrès (bloc 3) : glisser vers la droite = « ‹ » (le geste retour de l'iPhone), pas l'onglet Séance
  const back = dir < 0 && S.tab === "progress" && !!S.progSub;
  const i = SWIPE_TABS.indexOf(S.tab), j = i + dir; const app = $("#app");
  if (!back && (j < 0 || j >= SWIPE_TABS.length)) { app.style.transition = "transform .2s"; app.style.transform = ""; return; }
  app.style.transition = "transform .16s ease-in, opacity .16s"; app.style.transform = `translateX(${-dir * 100}%)`; app.style.opacity = ".3";
  setTimeout(() => { if (!back) S.tab = SWIPE_TABS[j]; S.progSub = null; S.pgQ = ""; S.sheet = null; window.scrollTo(0, 0); /* on revient toujours sur l'écran principal de Progrès */
    const ae = document.activeElement; if (ae && ae !== document.body && ae.blur) ae.blur(); /* clavier ouvert (recherche) : sinon render() attend (contre-vérification du 03/12) */
    render();
    app.style.transition = "none"; app.style.transform = `translateX(${dir * 40}%)`; app.style.opacity = ".3";
    requestAnimationFrame(() => requestAnimationFrame(() => { app.style.transition = "transform .2s ease-out, opacity .2s"; app.style.transform = ""; app.style.opacity = ""; })); }, 150);
}
document.addEventListener("touchstart", e => { const tx = e.touches[0]?.clientX ?? 0; const fromEdge = tx < 28 || tx > window.innerWidth - 28;
  if (e.touches.length !== 1 || S.sheet || !SWIPE_TABS.includes(S.tab) || (!fromEdge && swipeBlocked(e.target))) { SW.on = false; return; }
  SW.on = true; SW.drag = false; SW.x = e.touches[0].clientX; SW.y = e.touches[0].clientY; SW.t = performance.now(); SW.dx = 0; }, { passive: true });
document.addEventListener("touchmove", e => { if (!SW.on) return; const dx = e.touches[0].clientX - SW.x, dy = e.touches[0].clientY - SW.y;
  if (!SW.drag) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { SW.on = false; return; } if (Math.abs(dx) > 14 && Math.abs(dx) > 1.3 * Math.abs(dy)) SW.drag = true; else return; }
  e.preventDefault(); const i = SWIPE_TABS.indexOf(S.tab); const edge = (dx > 0 && i === 0) || (dx < 0 && i === SWIPE_TABS.length - 1);
  SW.dx = dx; const app = $("#app"); app.classList.add("swiping"); app.style.transition = "none"; app.style.transform = `translateX(${edge ? dx * 0.2 : dx}px)`; }, { passive: false });
document.addEventListener("touchend", () => { if (!SW.on) return; SW.on = false; const app = $("#app"); app.classList.remove("swiping"); if (!SW.drag) return;
  const v = Math.abs(SW.dx) / Math.max(1, performance.now() - SW.t);
  if (Math.abs(SW.dx) > window.innerWidth * 0.22 || (v > 0.5 && Math.abs(SW.dx) > 40)) swipeGo(SW.dx < 0 ? 1 : -1);
  else { app.style.transition = "transform .2s ease-out"; app.style.transform = ""; } });
// Mac : glisser à deux doigts sur le trackpad
let wheelAcc = 0, wheelLock = 0, wheelT = 0;
document.addEventListener("wheel", e => { if (!SWIPE_TABS.includes(S.tab) || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5 || swipeBlocked(e.target)) return;
  const now = performance.now(); if (now < wheelLock) return; if (now - wheelT > 250) wheelAcc = 0; wheelT = now; wheelAcc += e.deltaX;
  if (Math.abs(wheelAcc) > 140) { wheelLock = now + 700; swipeGo(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; } }, { passive: true });
